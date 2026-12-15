import { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileUp, ShieldCheck } from 'lucide-react';
import type { DuplicateStrategy, ExportFormat, ImportFormat } from '@contracts/import-export';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { ModulePendingNotice } from '@ui/components/ModulePendingNotice';

function detectExtFormat(fileName: string): ImportFormat | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'txt') return 'txt';
  if (ext === 'csv' || ext === 'tsv') return 'csv';
  if (ext === 'json') return 'json';
  if (ext === 'xlsx') return 'xlsx';
  return null;
}

export function ImportExportScreen() {
  const { services, settings, updateSettings } = useApp();
  const { dict } = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>('update');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const missingModules = useMemo(() => {
    const missing: string[] = [];
    if (!services.availability.importExport) missing.push('src/import-export');
    if (!services.availability.storage) missing.push('src/storage');
    return missing;
  }, [services.availability]);

  const detectedFormat: ImportFormat | null = selectedFile
    ? services.importExport?.detectFormat(selectedFile.name, selectedFile.type) ??
      detectExtFormat(selectedFile.name)
    : null;

  const isReady = services.availability.importExport && services.availability.storage;

  const handleFilePicked = (file: File | null) => {
    setSelectedFile(file);
    setStatusMessage(null);
  };

  const handleRunImport = async () => {
    if (!selectedFile || !services.importExport || !services.storage) return;
    const result = await services.importExport.importEntries(
      {
        source: selectedFile,
        fileName: selectedFile.name,
        format: detectedFormat ?? undefined,
        deckId: 'default',
        duplicateStrategy,
      },
      services.storage
    );
    setStatusMessage(
      `+${result.importedCount} / ~${result.updatedCount} / !${result.errorCount}`
    );
  };

  const handleExport = async (format: ExportFormat) => {
    if (!services.importExport || !services.storage) return;
    const nowIso = new Date().toISOString();
    const res = await services.importExport.exportVocabulary(services.storage, {
      format,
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

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.importExport.title}</h1>
          <p className="page-subtitle">{dict.importExport.subtitle}</p>
        </div>
      </div>

      <ModulePendingNotice missingModules={missingModules} />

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

          <div className="field-group">
            <label className="field-label">{dict.importExport.duplicateStrategyLabel}</label>
            <select
              className="select"
              value={duplicateStrategy}
              onChange={(e) => setDuplicateStrategy(e.target.value as DuplicateStrategy)}
            >
              <option value="update">{dict.importExport.strategyUpdate}</option>
              <option value="skip">{dict.importExport.strategySkip}</option>
              <option value="duplicate">{dict.importExport.strategyDuplicate}</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={!isReady || !selectedFile || !detectedFormat}
            onClick={() => void handleRunImport()}
          >
            {dict.importExport.runImportButton}
          </button>

          {statusMessage ? (
            <div className="notice-banner info">{statusMessage}</div>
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

          <div className="row-between" style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-surface-alt)' }}>
            <span className="muted">{dict.importExport.lastBackupLabel}</span>
            <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              {settings.lastBackupAt
                ? new Date(settings.lastBackupAt).toLocaleString()
                : dict.importExport.neverBackedUp}
            </span>
          </div>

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
        </section>
      </div>

      <section className="card stack">
        <h2 className="card-title">{dict.importExport.formatRulesTitle}</h2>
        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          <li>{dict.importExport.formatTxtRule}</li>
          <li>{dict.importExport.formatCsvRule}</li>
          <li>{dict.importExport.formatJsonRule}</li>
          <li>{dict.importExport.formatXlsxRule}</li>
        </ul>
      </section>
    </div>
  );
}
