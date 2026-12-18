import Papa from 'papaparse';
import {
  BackupBundleSchema, EntryKindSchema, PartOfSpeechSchema, VocabEntrySchema,
  type EntryKind, type VocabEntry,
} from '../contracts/models';
import type {
  ColumnMapping, ExportRequest, ExportResult, IImportExportService, ImportExecutionRequest,
  ImportFormat, ImportIssue, VocabColumnField,
} from '../contracts/import-export';
import type { IVocabularyStorage } from '../contracts/storage';
import { createCoreServices } from '../core';

type Row = Record<string, unknown>;
const norm = (value: string): string => value.trim().toLocaleLowerCase().replace(/[\s_-]+/g, '');
const aliases: Record<string, VocabColumnField> = {
  english: 'english', en: 'english', word: 'english', term: 'english', expression: 'english',
  translationru: 'translationRu', russian: 'translationRu', ru: 'translationRu', перевод: 'translationRu',
  translationuk: 'translationUk', ukrainian: 'translationUk', uk: 'translationUk', переклад: 'translationUk',
  ipa: 'ipaGeneral', ipauk: 'ipaUk', ipaus: 'ipaUs', partofspeech: 'partOfSpeech', pos: 'partOfSpeech', kind: 'kind',
  example: 'exampleEnglish', exampleenglish: 'exampleEnglish', exampleru: 'exampleRu', exampleuk: 'exampleUk',
  synonyms: 'synonyms', antonyms: 'antonyms', collocations: 'collocations', tags: 'tags', cefr: 'cefr', nmt_topic: 'nmtTopic', nmttopic: 'nmtTopic', notes: 'notes',
};
function suggest(headers: string[]): ColumnMapping {
  const result: ColumnMapping = {};
  for (const header of headers) result[header] = aliases[norm(header)] ?? (header.toLocaleLowerCase().includes('translation') ? 'translationRu' : 'ignore');
  return result;
}
function asText(value: unknown): string { return value === undefined || value === null ? '' : String(value).trim(); }
function splitList(value: unknown): string[] { return asText(value).split(/[|;\n]/).map(v => v.trim()).filter(Boolean); }
function valueFor(row: Row, field: VocabColumnField, mapping: ColumnMapping): string {
  const key = Object.entries(mapping).find(([, mapped]) => mapped === field)?.[0];
  return key ? asText(row[key]) : '';
}
function parseTxt(
  source: string,
  delimiter?: string
): Array<{ english: string; translationRu: string; translationUk: string }> {
  const cleanedSource = source.replace(/^\uFEFF/, '').replace(/(?:\r?\n)+$/, '');
  if (!cleanedSource.trim()) return [];
  const lines = cleanedSource.split(/\r?\n/);
  const explicit = delimiter ? [delimiter] : ['\t', '|', ';', ' — ', ' - ', ' – ', '—', '–', '-'];
  let chosen = '';
  for (const candidate of explicit) {
    if (
      lines.filter((line) => line.includes(candidate)).length >
      lines.filter((line) => !!chosen && line.includes(chosen)).length
    ) {
      chosen = candidate;
    }
  }
  const safePerLine = ['\t', '|', ';', ' — ', ' - ', ' – '];

  return lines.map((line) => {
    const clean = line.trim();
    if (!clean) return { english: '', translationRu: '', translationUk: '' };

    const lineDelim = delimiter
      ? line.includes(delimiter)
        ? delimiter
        : ''
      : safePerLine.find((d) => line.includes(d)) ?? (chosen && line.includes(chosen) ? chosen : '');

    if (!lineDelim) {
      return { english: clean, translationRu: '', translationUk: '' };
    }
    const parts = line.split(lineDelim).map((p) => p.trim());
    if (parts.length >= 3 && (lineDelim === '\t' || lineDelim === '|' || lineDelim === ';')) {
      return {
        english: parts[0] ?? '',
        translationRu: parts[1] ?? '',
        translationUk: parts.slice(2).join(' | '),
      };
    }
    const index = line.indexOf(lineDelim);
    return {
      english: line.slice(0, index).trim(),
      translationRu: line.slice(index + lineDelim.length).trim(),
      translationUk: '',
    };
  });
}
async function sourceText(source: File | ArrayBuffer | string): Promise<string | ArrayBuffer> {
  if (typeof source === 'string' || source instanceof ArrayBuffer) return source;
  return source.arrayBuffer();
}
async function rawRows(source: File | ArrayBuffer | string, format: ImportFormat, options: { sheetName?: string; delimiter?: string } = {}): Promise<{ rows: Row[]; headers: string[]; sheetNames?: string[] }> {
  const raw = await sourceText(source);
  if (format === 'txt') {
    const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    const rows = parseTxt(text, options.delimiter);
    return { rows, headers: ['english', 'translationRu', 'translationUk'] };
  }
  if (format === 'json') {
    const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (Array.isArray(data)) return { rows: data.filter((value): value is Row => typeof value === 'object' && value !== null) as Row[], headers: Object.keys((data[0] as Row | undefined) ?? {}) };
    if (typeof data === 'object' && data !== null && 'entries' in data) {
      const backup = BackupBundleSchema.parse(data);
      return { rows: backup.entries as unknown as Row[], headers: Object.keys(backup.entries[0] ?? {}), sheetNames: [] };
    }
    throw new Error('JSON must contain an array of entries or a Vocabulary OS backup');
  }
  if (format === 'csv') {
    const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    const parsed = Papa.parse<Row>(text.replace(/^\uFEFF/, ''), { header: true, skipEmptyLines: 'greedy', dynamicTyping: false });
    if (parsed.errors.length) throw new Error(parsed.errors.map(issue => issue.message).join('; '));
    return { rows: parsed.data, headers: parsed.meta.fields ?? [] };
  }
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(raw, { type: typeof raw === 'string' ? 'string' : 'array', cellDates: false });
  const sheetName = options.sheetName && workbook.SheetNames.includes(options.sheetName) ? options.sheetName : workbook.SheetNames[0];
  if (!sheetName) throw new Error('Workbook contains no sheets');
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Sheet not found: ${sheetName}`);
  const rows = XLSX.utils.sheet_to_json<Row>(sheet, { defval: '', raw: false });
  return { rows, headers: rows.length ? Object.keys(rows[0]!) : [], sheetNames: workbook.SheetNames };
}

function newEntry(row: Row, mapping: ColumnMapping, request: ImportExecutionRequest, now: string, rowNumber: number): VocabEntry {
  const field = (name: VocabColumnField) => valueFor(row, name, mapping);
  const english = (field('english') || asText(row.english) || asText(row.word)).trim();
  if (!english) throw Object.assign(new Error('English text is required'), { field: 'english' });
  const kindRaw = field('kind') || request.defaultKind || 'word';
  const posRaw = field('partOfSpeech') || 'other';
  if (!EntryKindSchema.safeParse(kindRaw).success) throw Object.assign(new Error('Invalid entry kind'), { field: 'kind' });
  if (!PartOfSpeechSchema.safeParse(posRaw).success) throw Object.assign(new Error('Invalid part of speech'), { field: 'partOfSpeech' });
  const id = globalThis.crypto?.randomUUID?.() ?? `import-${Date.now()}-${rowNumber}-${Math.random().toString(36).slice(2)}`;
  const ru = field('translationRu'), uk = field('translationUk');
  const exampleEnglish = field('exampleEnglish');
  const entry: VocabEntry = {
    id, deckId: request.deckId, kind: kindRaw as EntryKind, english,
    englishNormalized: createCoreServices().filter.normalizeEnglish(english),
    translations: { ru: splitList(ru), uk: splitList(uk) },
    ipa: { general: field('ipaGeneral'), uk: field('ipaUk'), us: field('ipaUs') }, partOfSpeech: posRaw as VocabEntry['partOfSpeech'],
    ...(field('cefr') ? { cefr: field('cefr') as VocabEntry['cefr'] } : {}),
    ...(field('nmtTopic') ? { nmtTopic: field('nmtTopic') as VocabEntry['nmtTopic'] } : request.defaultNmtTopic ? { nmtTopic: request.defaultNmtTopic } : {}),
    examples: exampleEnglish ? [{ id: `example-${id}`, english: exampleEnglish, ...(field('exampleRu') ? { translationRu: field('exampleRu') } : {}), ...(field('exampleUk') ? { translationUk: field('exampleUk') } : {}) }] : [],
    synonyms: splitList(field('synonyms')), antonyms: splitList(field('antonyms')), collocations: splitList(field('collocations')),
    ...(field('notes') ? { notes: field('notes') } : {}), tags: splitList(field('tags')),
    srs: { status: 'new', easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: now }, createdAt: now, updatedAt: now,
  };
  return VocabEntrySchema.parse(entry);
}

export function createImportExportService(): IImportExportService {
  return {
    detectFormat(fileName, mimeType) {
      const extension = fileName.toLocaleLowerCase().split('.').pop();
      if (extension === 'txt') return 'txt'; if (extension === 'csv' || extension === 'tsv') return 'csv';
      if (extension === 'json') return 'json'; if (extension === 'xlsx' || extension === 'xls') return 'xlsx';
      if (mimeType?.includes('json')) return 'json'; if (mimeType?.includes('csv') || mimeType?.includes('tab-separated')) return 'csv'; return null;
    },
    async previewFile(source, fileName, options = {}) {
      const format = this.detectFormat(fileName) ?? 'txt';
      const parsed = await rawRows(source, format, options);
      const headers = parsed.headers;
      let isBackupBundle = false;
      if (format === 'json') {
        const text = await sourceText(source);
        try { const root: unknown = JSON.parse((typeof text === 'string' ? text : new TextDecoder().decode(text)).replace(/^\uFEFF/, '')); isBackupBundle = typeof root === 'object' && root !== null && 'app' in root && root.app === 'vocabulary-os'; } catch { /* rawRows reports invalid JSON */ }
      }
      return { format, totalRows: parsed.rows.length, headers, sampleRows: parsed.rows.slice(0, 10).map(row => Object.fromEntries(headers.map(h => [h, asText(row[h])]))),
        suggestedMapping: suggest(headers), ...(parsed.sheetNames ? { sheetNames: parsed.sheetNames, selectedSheet: options.sheetName ?? parsed.sheetNames[0] } : {}),
        isBackupBundle };
    },
    async importEntries(request, storage, onProgress) {
      const started = Date.now(), format = request.format ?? this.detectFormat(request.fileName);
      if (!format) throw new Error(`Unsupported import format: ${request.fileName}`);
      const parsed = await rawRows(request.source, format, { sheetName: request.sheetName, delimiter: request.delimiter });
      const mapping = request.columnMapping ?? suggest(parsed.headers);
      if (format === 'json') {
        const sourceValue = await sourceText(request.source);
        const jsonText = typeof sourceValue === 'string' ? sourceValue : new TextDecoder().decode(sourceValue);
        const root: unknown = JSON.parse(jsonText.replace(/^\uFEFF/, ''));
        const backup = typeof root === 'object' && root !== null && 'app' in root && root.app === 'vocabulary-os'
          ? BackupBundleSchema.safeParse(root) : null;
        if (backup && !backup.success) throw new Error(`Invalid backup bundle: ${backup.error.issues[0]?.message ?? 'schema validation failed'}`);
        if (backup?.success) {
        await storage.restoreBackupBundle(backup.data, request.backupRestoreMode ?? 'merge');
        return { importedCount: backup.data.entries.length, updatedCount: 0, skippedCount: 0, errorCount: 0, issues: [], deckId: request.deckId, durationMs: Date.now() - started, restoredBackup: true };
        }
      }
      let deckId = request.deckId;
      if (!(await storage.getDeck(deckId))) {
        const now = new Date().toISOString(); deckId = deckId || `deck-${Date.now()}`;
        await storage.saveDeck({ id: deckId, title: request.newDeckTitle?.trim() || 'Imported vocabulary', isNmt: false, createdAt: now, updatedAt: now });
      }
      const issues: ImportIssue[] = [];
      const seen = new Set<string>();
      const initialEntries = await storage.listEntries({ deckId });
      for (const existing of initialEntries) seen.add(existing.englishNormalized);
      let importedCount = 0, updatedCount = 0, skippedCount = 0, errorCount = 0, processedRows = 0;
      const validEntries: VocabEntry[] = [];
      for (let i = 0; i < parsed.rows.length; i++) {
        const row = parsed.rows[i]!; processedRows++; const rowNumber = format === 'txt' ? i + 1 : i + 2;
        if (!Object.values(row).some(value => asText(value))) { skippedCount++; issues.push({ rowNumber, code: 'empty_row', message: 'Empty row skipped' }); continue; }
        try {
          const parsedEntry = format === 'json' ? VocabEntrySchema.safeParse(row) : null;
          const entry = parsedEntry?.success
            ? { ...parsedEntry.data, deckId, englishNormalized: createCoreServices().filter.normalizeEnglish(parsedEntry.data.english) }
            : newEntry(row, mapping, { ...request, deckId }, new Date().toISOString(), rowNumber);
          if (!entry.english) throw Object.assign(new Error('English text is required'), { field: 'english' });
          if (format !== 'txt' && !entry.translations.ru.length && !entry.translations.uk.length) throw Object.assign(new Error('At least one translation is required'), { field: 'translations' });
          if (seen.has(entry.englishNormalized)) {
            if (request.duplicateStrategy === 'skip') { skippedCount++; continue; }
            if (request.duplicateStrategy === 'duplicate') { validEntries.push({ ...entry, id: `${entry.id}-duplicate-${rowNumber}` }); importedCount++; continue; }
            validEntries.push(entry); updatedCount++; continue;
          }
          seen.add(entry.englishNormalized); validEntries.push(entry); importedCount++;
        } catch (error) {
          const field = typeof error === 'object' && error && 'field' in error ? String(error.field) : undefined;
          const message = error instanceof Error ? error.message : 'Invalid row';
          errorCount++;
          issues.push({ rowNumber, ...(field ? { field } : {}), code: field === 'english' ? 'missing_english' : field === 'translations' ? 'missing_translation' : 'invalid_schema', message });
        }
      }
      if (request.duplicateStrategy === 'duplicate') {
        for (let offset = 0; offset < validEntries.length; offset += 300) {
          const chunk = validEntries.slice(offset, offset + 300); for (const entry of chunk) await storage.saveEntry(entry);
          onProgress?.({ processedRows: Math.min(parsed.rows.length, offset + chunk.length), totalRows: parsed.rows.length, importedCount, updatedCount, skippedCount, errorCount });
        }
      } else {
        const result = await storage.bulkUpsertEntries(validEntries, processed => onProgress?.({ processedRows: Math.min(parsed.rows.length, processed), totalRows: parsed.rows.length, importedCount, updatedCount, skippedCount, errorCount }));
        // Existing records can have appeared between preview and commit; report actual writes.
        importedCount = Math.min(importedCount, result.insertedCount); updatedCount = Math.max(updatedCount, result.updatedCount);
      }
      onProgress?.({ processedRows: parsed.rows.length, totalRows: parsed.rows.length, importedCount, updatedCount, skippedCount, errorCount });
      return { importedCount, updatedCount, skippedCount, errorCount, issues, deckId, durationMs: Date.now() - started };
    },
    async exportVocabulary(storage: IVocabularyStorage, request: ExportRequest): Promise<ExportResult> {
      const nowIso = request.nowIso ?? new Date().toISOString();
      if (request.format === 'json_backup') {
        const bundle = await storage.exportBackupBundle(nowIso); const text = JSON.stringify(bundle, null, 2);
        return { blob: new Blob([text], { type: 'application/json;charset=utf-8' }), fileName: `vocabulary-os-backup-${nowIso.slice(0, 10)}.json`, count: bundle.entries.length };
      }
      const entries = await storage.listEntries(request.deckId ? { deckId: request.deckId } : undefined);
      if (request.format === 'txt') {
        const body = entries.map(entry => `${entry.english}\t${[...entry.translations.ru, ...entry.translations.uk].join(' / ')}`).join('\n');
        return { blob: new Blob([body], { type: 'text/plain;charset=utf-8' }), fileName: 'vocabulary.txt', count: entries.length };
      }
      const rows = entries.map(entry => ({ english: entry.english, translation_ru: entry.translations.ru.join(' | '), translation_uk: entry.translations.uk.join(' | '), ipa: entry.ipa.general ?? '', ipa_uk: entry.ipa.uk ?? '', ipa_us: entry.ipa.us ?? '', part_of_speech: entry.partOfSpeech, kind: entry.kind, examples: entry.examples.map(e => e.english).join(' | '), tags: entry.tags.join(' | '), nmt_topic: entry.nmtTopic ?? '', cefr: entry.cefr ?? '', notes: entry.notes ?? '' }));
      if (request.format === 'csv') return { blob: new Blob(['\uFEFF', Papa.unparse(rows)], { type: 'text/csv;charset=utf-8' }), fileName: 'vocabulary.csv', count: entries.length };
      const XLSX = await import('xlsx');
      const worksheet = XLSX.utils.json_to_sheet(rows); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, 'Vocabulary');
      const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      return { blob: new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName: 'vocabulary.xlsx', count: entries.length };
    },
  };
}
