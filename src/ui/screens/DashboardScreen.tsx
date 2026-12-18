import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileUp,
  Flame,
  GraduationCap,
  Layers,
  Target,
} from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { StatTile } from '@ui/components/StatTile';

export function DashboardScreen() {
  const {
    setRoute,
    setRequestedStudyMode,
    services,
    storageReady,
    dataVersion,
    settings,
  } = useApp();
  const { dict } = useI18n();
  const [stats, setStats] = useState<StatsSummary | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!storageReady || !services.storage || !services.core) {
        return;
      }
      const nowIso = new Date().toISOString();
      const [entries, dailyProgress, studySessions, mistakeRecords] =
        await Promise.all([
          services.storage.listEntries(),
          services.storage.listDailyProgress(),
          services.storage.listStudySessions(),
          services.storage.listMistakes(false),
        ]);
      if (!active) return;
      const computed = services.core.stats.computeStatsSummary({
        entries,
        dailyProgress,
        studySessions,
        mistakeRecords,
        settings,
        nowIso,
      });
      setStats(computed);
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage, services.core, storageReady, dataVersion, settings]);

  const dueNow = stats?.dueNowCount ?? 0;
  const streak = stats?.streakDays ?? 0;
  const totalEntries = stats?.totalEntries ?? 0;
  const accuracy =
    stats?.accuracyPercent !== null && stats?.accuracyPercent !== undefined
      ? `${stats.accuracyPercent}%`
      : dict.common.noDataDash;

  const todayReviews = stats?.todayProgress.reviewedCount ?? 0;
  const todayNew = stats?.todayProgress.newLearnedCount ?? 0;
  const todayMinutes = Math.floor((stats?.todayProgress.studySeconds ?? 0) / 60);

  const reviewPct = Math.min(
    100,
    Math.round((todayReviews / Math.max(1, settings.dailyGoals.dailyReviewTarget)) * 100)
  );
  const newPct = Math.min(
    100,
    Math.round((todayNew / Math.max(1, settings.dailyGoals.dailyNewWordsTarget)) * 100)
  );
  const minPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, settings.dailyGoals.dailyMinutesTarget)) * 100)
  );

  const readinessRows = [
    {
      label: dict.dashboard.moduleUiPwa,
      ready: true,
      activeText: dict.dashboard.statusActive,
    },
    {
      label: dict.dashboard.moduleStorage,
      ready: services.availability.storage && storageReady,
      activeText: dict.dashboard.statusConnected,
    },
    {
      label: dict.dashboard.moduleCore,
      ready: services.availability.core,
      activeText: dict.dashboard.statusConnected,
    },
    {
      label: dict.dashboard.moduleImportExport,
      ready: services.availability.importExport,
      activeText: dict.dashboard.statusConnected,
    },
  ];

  const launchStudyMode = (mode: 'flashcards' | 'error_review') => {
    setRequestedStudyMode(mode);
    setRoute('study');
  };

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.dashboard.title}</h1>
          <p className="page-subtitle">{dict.dashboard.subtitle}</p>
        </div>
      </div>

      <section className="grid-stats">
        <StatTile label={dict.dashboard.dueNow} value={dueNow} icon={<Clock size={16} />} />
        <StatTile label={dict.dashboard.streakDays} value={streak} icon={<Flame size={16} />} />
        <StatTile
          label={dict.dashboard.totalEntries}
          value={totalEntries}
          icon={<BookOpen size={16} />}
        />
        <StatTile label={dict.dashboard.accuracy} value={accuracy} icon={<Target size={16} />} />
      </section>

      <div className="grid-2">
        <section className="card stack">
          <h2 className="card-title">{dict.dashboard.todayGoalsTitle}</h2>

          <div className="field-group">
            <div className="row-between">
              <span className="field-label">{dict.dashboard.reviewsGoal}</span>
              <span className="muted">
                {todayReviews} / {settings.dailyGoals.dailyReviewTarget}
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${reviewPct}%` }} />
            </div>
          </div>

          <div className="field-group">
            <div className="row-between">
              <span className="field-label">{dict.dashboard.newWordsGoal}</span>
              <span className="muted">
                {todayNew} / {settings.dailyGoals.dailyNewWordsTarget}
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${newPct}%` }} />
            </div>
          </div>

          <div className="field-group">
            <div className="row-between">
              <span className="field-label">{dict.dashboard.minutesGoal}</span>
              <span className="muted">
                {todayMinutes} / {settings.dailyGoals.dailyMinutesTarget}
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${minPct}%` }} />
            </div>
          </div>
        </section>

        <section className="card stack">
          <h2 className="card-title">{dict.dashboard.quickActionsTitle}</h2>
          <div className="stack" style={{ gap: '10px' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => launchStudyMode('flashcards')}
            >
              <BookOpen size={17} />
              <span>{dict.dashboard.actionStartSrs}</span>
            </button>
            <button type="button" className="btn" onClick={() => setRoute('nmt')}>
              <GraduationCap size={17} />
              <span>{dict.dashboard.actionStartNmt}</span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setRoute('import-export')}
            >
              <FileUp size={17} />
              <span>{dict.dashboard.actionImportWords}</span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => launchStudyMode('error_review')}
            >
              <AlertCircle size={17} />
              <span>{dict.dashboard.actionReviewMistakes}</span>
            </button>
          </div>
        </section>
      </div>

      {totalEntries === 0 ? (
        <EmptyState
          icon={<BookOpen size={24} />}
          title={dict.dashboard.emptyTitle}
          description={dict.dashboard.emptyDescription}
          actions={
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRoute('import-export')}
              >
                {dict.common.goToImport}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setRoute('library')}
              >
                {dict.common.goToLibrary}
              </button>
            </>
          }
        />
      ) : null}

      <section className="card stack">
        <div className="row">
          <Layers size={18} />
          <h2 className="card-title" style={{ margin: 0 }}>
            {dict.dashboard.systemReadinessTitle}
          </h2>
        </div>
        <div className="grid-2">
          {readinessRows.map((row) => (
            <div
              key={row.label}
              className="row-between"
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{row.label}</span>
              <span className={`status-pill ${row.ready ? 'success' : 'warning'}`}>
                {row.ready ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                <span>{row.ready ? row.activeText : dict.dashboard.statusAwaitingCodex}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
