import { useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@app/AuthContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';

export function GuestMergeModal() {
  const {
    pendingGuestMerge,
    confirmGuestMerge,
    keepRemoteOnly,
    cancelGuestMerge,
    lastMergeReport,
    clearMergeReport,
  } = useAuth();
  const { language } = useI18n();
  const copy = getPlatformCopy(language);
  const [busy, setBusy] = useState(false);

  if (pendingGuestMerge) {
    const { preview } = pendingGuestMerge;
    const rows = [
      {
        label: copy.merge.decks,
        local: preview.local.decks,
        remote: preview.remote.decks,
        merged: preview.merged.decks,
      },
      {
        label: copy.merge.entries,
        local: preview.local.entries,
        remote: preview.remote.entries,
        merged: preview.merged.entries,
      },
      {
        label: copy.merge.courseUnits,
        local: preview.local.courseUnits,
        remote: preview.remote.courseUnits,
        merged: preview.merged.courseUnits,
      },
      {
        label: copy.merge.sessions,
        local: preview.local.sessions,
        remote: preview.remote.sessions,
        merged: preview.merged.sessions,
      },
      {
        label: copy.merge.attempts,
        local: preview.local.nmtAttempts + preview.local.examAttempts,
        remote: preview.remote.nmtAttempts + preview.remote.examAttempts,
        merged: preview.merged.nmtAttempts + preview.merged.examAttempts,
      },
      {
        label: copy.merge.streak,
        local: preview.local.currentStreak,
        remote: preview.remote.currentStreak,
        merged: preview.merged.currentStreak,
      },
    ];

    return (
      <div className="glass-backdrop" role="dialog" aria-modal="true" aria-labelledby="merge-modal-title">
        <div className="glass-modal-panel wide">
          <div className="glass-sheet-header">
            <div>
              <h2 id="merge-modal-title" className="glass-sheet-title">
                {copy.merge.title}
              </h2>
              <p className="glass-sheet-sub">{copy.merge.subtitle}</p>
            </div>
            <ShieldCheck size={24} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          </div>

          <div className="merge-table-wrap">
            <table className="merge-table">
              <thead>
                <tr>
                  <th />
                  <th>{copy.merge.localColumn}</th>
                  <th>{copy.merge.accountColumn}</th>
                  <th className="merged-col">{copy.merge.mergedColumn}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.local}</td>
                    <td>{row.remote}</td>
                    <td className="merged-col">{row.merged}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.duplicatesPrevented > 0 && (
            <div className="meta-inline" style={{ marginBottom: 10 }}>
              <span>{copy.merge.duplicatesPrevented}:</span>
              <strong className="tabular-nums">{preview.duplicatesPrevented}</strong>
            </div>
          )}

          <div className="glass-alert info">
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{copy.merge.safetyNote}</span>
          </div>

          <div className="sheet-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await cancelGuestMerge();
                setBusy(false);
              }}
            >
              {copy.merge.cancelAction}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await keepRemoteOnly();
                setBusy(false);
              }}
            >
              {copy.merge.keepAccountAction}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await confirmGuestMerge();
                setBusy(false);
              }}
            >
              {copy.merge.mergeAction}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (lastMergeReport) {
    return (
      <div className="glass-backdrop" role="dialog" aria-modal="true" aria-labelledby="merge-report-title">
        <div className="glass-modal-panel">
          <div className="glass-sheet-header">
            <div>
              <h2 id="merge-report-title" className="glass-sheet-title">
                {copy.merge.reportTitle}
              </h2>
              <p className="glass-sheet-sub">
                {copy.merge.entries}: <strong className="tabular-nums">{lastMergeReport.totalEntries}</strong>
                {' · '}
                {copy.merge.courseUnits}: <strong className="tabular-nums">{lastMergeReport.totalCourseUnits}</strong>
                {' · '}
                {copy.merge.duplicatesPrevented}: <strong className="tabular-nums">{lastMergeReport.duplicatesPrevented}</strong>
              </p>
            </div>
            <CheckCircle2 size={24} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn btn-primary" onClick={clearMergeReport}>
              {copy.merge.reportDismiss}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
