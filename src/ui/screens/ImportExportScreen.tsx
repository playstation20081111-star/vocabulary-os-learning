import { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileUp,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  ColumnMapping,
  DuplicateStrategy,
  ExportFormat,
  ImportExecutionResult,
  ImportFormat,
  ImportPreviewResult,
  ImportProgress,
  VocabColumnField,
} from '@contracts/import-export';
import type { Deck } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const COLUMN_FIELD_OPTIONS: VocabColumnField[] = [
  'ignore',
  'english',
  'translationRu',
  'translationUk',
  'ipaGeneral',
  'ipaUk',
  'ipaUs',
  'partOfSpeech',
  'kind',
  'exampleEnglish',
  'exampleRu',
  'exampleUk',
  'synonyms',
  'antonyms',
  'collocations',
  'tags',
  'cefr',
  'nmtTopic',
  'notes',
];

export function ImportExportScreen() {
  const { services, storageReady, dataVersion, refreshData, settings, updateSettings } =
    useApp();
  const { dict } = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [duplicateStrategy, setDuplicateStrategy] =
    useState<DuplicateStrategy>('update');
  const [backupRestoreMode, setBackupRestoreMode] = useState<'merge' | 'replace'>(
    'merge'
  );
  const [targetDeckId, setTargetDeckId] = useState<string>('default');
  const [newDeckTitle, setNewDeckTitle] = useState<string>('');
  const [exportDeckId, setExportDeckId] = useState<string>('all');

  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [importResult, setImportResult] = useState<ImportExecutionResult | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [clearDoneMsg, setClearDoneMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDecks() {
      if (!storageReady || !services.storage) return;
      const list = await services.storage.listDecks();
      if (!active) return;
      setDecks(list);
      if (list.length > 0 && targetDeckId === 'default') {
        setTargetDeckId(list[0]!.id);
      }
    }
    void loadDecks();
    return () => {
      active = false;
    };
  }, [services.storage, storageReady, dataVersion, targetDeckId]);

  const detectedFormat: ImportFormat | null = selectedFile
    ? services.importExport?.detectFormat(selectedFile.name, selectedFile.type) ?? null
    : null;

  const loadPreview = async (file: File, sheetName?: string) => {
    if (!services.importExport) return;
    setErrorMessage(null);
    setImportResult(null);
    setClearDoneMsg(null);
    try {
      const prev = await services.importExport.previewFile(file, file.name, {
        sheetName,
      });
      setPreview(prev);
      setColumnMapping(prev.suggestedMapping);
      if (prev.selectedSheet) setSelectedSheet(prev.selectedSheet);
    } catch (err) {
      setPreview(null);
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const handleFilePicked = (file: File | null) => {
    setSelectedFile(file);
    setPreview(null);
    setImportResult(null);
    setProgress(null);
    setErrorMessage(null);
    if (file) {
      void loadPreview(file);
    }
  };

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet);
    if (selectedFile) {
      void loadPreview(selectedFile, sheet);
    }
  };

  const handleRunImport = async () => {
    if (!selectedFile || !services.importExport || !services.storage || !detectedFormat) {
      return;
    }
    setIsImporting(true);
    setErrorMessage(null);
    setImportResult(null);
    setProgress(null);

    try {
      const deckId =
        targetDeckId === '__new__'
          ? `deck-${crypto.randomUUID().slice(0, 8)}`
          : targetDeckId;

      const result = await services.importExport.importEntries(
        {
          source: selectedFile,
          fileName: selectedFile.name,
          format: detectedFormat,
          deckId,
          newDeckTitle:
            targetDeckId === '__new__'
              ? newDeckTitle.trim() || dict.library.deckDefaultName
              : dict.library.deckDefaultName,
          sheetName: selectedSheet || undefined,
          columnMapping,
          duplicateStrategy,
          backupRestoreMode,
        },
        services.storage,
        (p) => setProgress(p)
      );
      setImportResult(result);
      refreshData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setIsImporting(false);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (!services.importExport || !services.storage) return;
    const nowIso = new Date().toISOString();
    const res = await services.importExport.exportVocabulary(services.storage, {
      format,
      deckId:
        format !== 'json_backup' && exportDeckId !== 'all'
          ? exportDeckId
          : undefined,
      nowIso,
    });
    const url = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (format === 'json_backup') {
      updateSettings({ lastBackupAt: nowIso });
    }
  };

  const handleClearAll = async () => {
    if (!services.storage) return;
    if (!window.confirm(dict.importExport.clearAllConfirm)) return;
    await services.storage.clearAllData();
    setPreview(null);
    setSelectedFile(null);
    setImportResult(null);
    setClearDoneMsg(dict.importExport.clearAllDone);
    refreshData();
  };

  const isReady = Boolean(
    storageReady && services.importExport && services.storage
  );

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.importExport.title}</h1>
          <p className="page-subtitle">{dict.importExport.subtitle}</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card stack">
          <div className="row">
            <FileUp size={19} />
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.importExport.importSectionTitle}
            </h2>
          </div>
          <p className="card-desc">{dict.importExport.importSectionDesc}</p>

          <input
            ref={inputRef}
            type="file"
            accept=".txt,.csv,.tsv,.json,.xlsx"
            style={{ display: 'none' }}
            onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
          />

          <div
            className="dropzone"
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilePicked(e.dataTransfer.files?.[0] ?? null);
            }}
          >
            <FileSpreadsheet size={28} style={{ color: 'var(--accent-primary)' }} />
            <strong>{dict.importExport.dropzoneTitle}</strong>
            <span className="muted">{dict.importExport.dropzoneHint}</span>
          </div>

          {selectedFile ? (
            <div
              className="stack"
              style={{
                padding: '12px',
                borderRadius: '10px',
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                gap: '6px',
              }}
            >
              <div className="row-between">
                <span className="muted">{dict.importExport.selectedFileLabel}</span>
                <strong>{selectedFile.name}</strong>
              </div>
              <div className="row-between">
                <span className="muted">{dict.importExport.fileSizeLabel}</span>
                <span>{Math.max(1, Math.round(selectedFile.size / 1024))} KB</span>
              </div>
              <div className="row-between">
                <span className="muted">{dict.importExport.detectedFormatLabel}</span>
                <span className={`status-pill ${detectedFormat ? 'info' : 'warning'}`}>
                  {detectedFormat
                    ? detectedFormat.toUpperCase()
                    : dict.importExport.unknownFormat}
                </span>
              </div>
            </div>
          ) : null}

          {preview?.isBackupBundle ? (
            <div className="stack" style={{ gap: '10px' }}>
              <div className="notice-banner info">
                {dict.importExport.backupDetectedTitle}
              </div>
              <div className="field-group">
                <label className="field-label">
                  {dict.importExport.backupRestoreModeLabel}
                </label>
                <select
                  className="select"
                  value={backupRestoreMode}
                  onChange={(e) =>
                    setBackupRestoreMode(e.target.value as 'merge' | 'replace')
                  }
                >
                  <option value="merge">{dict.importExport.backupMerge}</option>
                  <option value="replace">{dict.importExport.backupReplace}</option>
                </select>
              </div>
            </div>
          ) : (
            <>
              {preview?.sheetNames && preview.sheetNames.length > 1 ? (
                <div className="field-group">
                  <label className="field-label">
                    {dict.importExport.sheetSelectLabel}
                  </label>
                  <select
                    className="select"
                    value={selectedSheet}
                    onChange={(e) => handleSheetChange(e.target.value)}
                  >
                    {preview.sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="field-group">
                <label className="field-label">{dict.importExport.targetDeckLabel}</label>
                <select
                  className="select"
                  value={targetDeckId}
                  onChange={(e) => setTargetDeckId(e.target.value)}
                >
                  {decks.length === 0 ? (
                    <option value="default">{dict.library.deckDefaultName}</option>
                  ) : null}
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                  <option value="__new__">
                    {dict.importExport.createNewDeckOption}
                  </option>
                </select>
              </div>

              {targetDeckId === '__new__' ? (
                <input
                  className="input"
                  value={newDeckTitle}
                  onChange={(e) => setNewDeckTitle(e.target.value)}
                  placeholder={dict.importExport.newDeckNamePlaceholder}
                />
              ) : null}

              <div className="field-group">
                <label className="field-label">
                  {dict.importExport.duplicateStrategyLabel}
                </label>
                <select
                  className="select"
                  value={duplicateStrategy}
                  onChange={(e) =>
                    setDuplicateStrategy(e.target.value as DuplicateStrategy)
                  }
                >
                  <option value="update">{dict.importExport.strategyUpdate}</option>
                  <option value="skip">{dict.importExport.strategySkip}</option>
                  <option value="duplicate">
                    {dict.importExport.strategyDuplicate}
                  </option>
                </select>
              </div>
            </>
          )}

          <button
            type="button"
            className="btn btn-primary"
            disabled={!isReady || !selectedFile || !detectedFormat || isImporting}
            onClick={() => void handleRunImport()}
          >
            {dict.importExport.runImportButton}
          </button>

          {isImporting && progress ? (
            <div className="stack" style={{ gap: '6px' }}>
              <div className="row-between muted">
                <span>{dict.importExport.importingProgress}</span>
                <span>
                  {progress.processedRows} / {progress.totalRows}
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${
                      progress.totalRows > 0
                        ? Math.round(
                            (progress.processedRows / progress.totalRows) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ) : null}

          {errorMessage ? (
            <div className="notice-banner warning">{errorMessage}</div>
          ) : null}
        </section>

        <section className="card stack">
          <div className="row">
            <ShieldCheck size={19} />
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.importExport.exportSectionTitle}
            </h2>
          </div>
          <p className="card-desc">{dict.importExport.exportSectionDesc}</p>

          <div
            className="row-between"
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'var(--bg-surface-alt)',
            }}
          >
            <span className="muted">{dict.importExport.lastBackupLabel}</span>
            <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              {settings.lastBackupAt
                ? new Date(settings.lastBackupAt).toLocaleString()
                : dict.importExport.neverBackedUp}
            </span>
          </div>

          {decks.length > 0 ? (
            <div className="field-group">
              <label className="field-label">
                {dict.importExport.exportDeckScopeLabel}
              </label>
              <select
                className="select"
                value={exportDeckId}
                onChange={(e) => setExportDeckId(e.target.value)}
              >
                <option value="all">{dict.library.filterAllDecks}</option>
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="stack" style={{ gap: '10px' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!isReady}
              onClick={() => void handleExport('json_backup')}
            >
              <Download size={16} />
              <span>{dict.importExport.exportJsonBackup}</span>
            </button>
            <button
              type="button"
              className="btn"
              disabled={!isReady}
              onClick={() => void handleExport('csv')}
            >
              <Download size={16} />
              <span>{dict.importExport.exportCsv}</span>
            </button>
            <button
              type="button"
              className="btn"
              disabled={!isReady}
              onClick={() => void handleExport('xlsx')}
            >
              <Download size={16} />
              <span>{dict.importExport.exportXlsx}</span>
            </button>
            <button
              type="button"
              className="btn"
              disabled={!isReady}
              onClick={() => void handleExport('txt')}
            >
              <Download size={16} />
              <span>{dict.importExport.exportTxt}</span>
            </button>
          </div>

          <div
            className="stack"
            style={{
              marginTop: 8,
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
              gap: '8px',
            }}
          >
            <span className="field-label">{dict.importExport.dangerZoneTitle}</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={!isReady}
              onClick={() => void handleClearAll()}
            >
              <Trash2 size={15} />
              <span>{dict.importExport.clearAllButton}</span>
            </button>
            {clearDoneMsg ? (
              <div className="notice-banner info">{clearDoneMsg}</div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Preview & Column Mapping */}
      {preview && !preview.isBackupBundle ? (
        <section className="card stack">
          <div className="row-between">
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.importExport.previewTitle}
            </h2>
            <span className="status-pill info">
              {dict.importExport.previewRowsCount}: {preview.totalRows}
            </span>
          </div>

          {preview.headers.length > 0 ? (
            <div className="stack" style={{ gap: '8px' }}>
              <span className="field-label">
                {dict.importExport.columnMappingTitle}
              </span>
              <div className="grid-3">
                {preview.headers.map((header) => (
                  <div key={header} className="field-group">
                    <label className="muted" style={{ fontFamily: 'var(--font-mono)' }}>
                      {header}
                    </label>
                    <select
                      className="select"
                      value={columnMapping[header] ?? 'ignore'}
                      onChange={(e) =>
                        setColumnMapping((prev) => ({
                          ...prev,
                          [header]: e.target.value as VocabColumnField,
                        }))
                      }
                    >
                      {COLUMN_FIELD_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {dict.importExport.columnFields[opt]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {preview.sampleRows.length > 0 ? (
            <div className="stack" style={{ gap: '6px' }}>
              <span className="field-label">{dict.importExport.samplePreviewTitle}</span>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {preview.headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.sampleRows.slice(0, 5).map((row, idx) => (
                      <tr key={idx}>
                        {preview.headers.map((h) => (
                          <td key={h}>{row[h] ?? ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Import Result & Issues */}
      {importResult ? (
        <section className="card stack">
          <h2 className="card-title" style={{ margin: 0 }}>
            {dict.importExport.importResultTitle}
          </h2>
          <div className="grid-stats">
            <div className="stat-tile">
              <span className="stat-label">{dict.importExport.importedLabel}</span>
              <span className="stat-value">{importResult.importedCount}</span>
            </div>
            <div className="stat-tile">
              <span className="stat-label">{dict.importExport.updatedLabel}</span>
              <span className="stat-value">{importResult.updatedCount}</span>
            </div>
            <div className="stat-tile">
              <span className="stat-label">{dict.importExport.skippedLabel}</span>
              <span className="stat-value">{importResult.skippedCount}</span>
            </div>
            <div className="stat-tile">
              <span className="stat-label">{dict.importExport.errorsLabel}</span>
              <span className="stat-value">{importResult.errorCount}</span>
            </div>
          </div>

          {importResult.issues.length > 0 ? (
            <div className="stack" style={{ gap: '6px' }}>
              <span className="field-label">{dict.importExport.issuesListTitle}</span>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{dict.importExport.rowPrefix}</th>
                      <th>Code</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importResult.issues.slice(0, 30).map((issue, idx) => (
                      <tr key={idx}>
                        <td>{issue.rowNumber}</td>
                        <td>{issue.code}</td>
                        <td>{issue.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="card stack">
        <h2 className="card-title">{dict.importExport.formatRulesTitle}</h2>
        <ul
          style={{
            margin: 0,
            paddingLeft: '20px',
            color: 'var(--text-secondary)',
            lineHeight: 1.7,
          }}
        >
          <li>{dict.importExport.formatTxtRule}</li>
          <li>{dict.importExport.formatCsvRule}</li>
          <li>{dict.importExport.formatJsonRule}</li>
          <li>{dict.importExport.formatXlsxRule}</li>
        </ul>
      </section>
    </div>
  );
}
