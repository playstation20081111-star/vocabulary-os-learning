import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, BarChart3, CheckCircle2, Clock, Layers, Settings } from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import type { MistakeRecord, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { StatTile } from '@ui/components/StatTile';
import { listPaperAttempts, type PaperAttempt } from '@storage/exam-papers';

export function StatsScreen() {
  const {
    setRoute,
    setRequestedStudyMode,
    services,
    storageReady,
    dataVersion,
    refreshData,
    settings,
  } = useApp();
  const { dict, language } = useI18n();
  const [examAttempts, setExamAttempts] = useState<PaperAttempt[] | null>(null);
  useEffect(() => {
    let active = true;
    void listPaperAttempts().then(items => { if (active) setExamAttempts(items); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [mistakes, setMistakes] = useState<
    Array<{ record: MistakeRecord; entry: VocabEntry | undefined }>
  >([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!storageReady || !services.storage || !services.core) return;
      const [entries, dailyProgress, studySessions, mistakeRecords] =
        await Promise.all([
          services.storage.listEntries(),
          services.storage.listDailyProgress(),
          services.storage.listStudySessions(),
          services.storage.listMistakes(false),
        ]);
      if (!active) return;
      setStats(
        services.core.stats.computeStatsSummary({
          entries,
          dailyProgress,
          studySessions,
          mistakeRecords,
          settings,
          nowIso: new Date().toISOString(),
        })
      );
      const unresolved = mistakeRecords.filter((m) => !m.resolved);
      const entryMap = new Map(entries.map((e) => [e.id, e]));
      setMistakes(
        unresolved.map((record) => ({
          record,
          entry: entryMap.get(record.entryId),
        }))
      );
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage, services.core, storageReady, dataVersion, settings]);

  const last7Days = useMemo(() => {
    if (stats?.last7Days && stats.last7Days.length === 7) {
      return stats.last7Days;
    }
    const emptyDays: Array<{ date: string; reviewedCount: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      emptyDays.push({
        date: d.toISOString().slice(0, 10),
        reviewedCount: 0,
      });
    }
    return emptyDays;
  }, [stats]);

  const maxReviewed = Math.max(1, ...last7Days.map((d) => d.reviewedCount));

  const handleResolveMistake = async (entryId: string) => {
    if (!services.storage) return;
    await services.storage.resolveMistake(entryId, new Date().toISOString());
    refreshData();
  };

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.stats.title}</h1>
          <p className="page-subtitle">{dict.stats.subtitle}</p>
        </div>
        <button type="button" className="btn" onClick={() => setRoute('settings')}>
          <Settings size={16} />{dict.nav.settings}
        </button>
      </div>

      <section className="grid-stats">
        <StatTile
          label={dict.stats.totalSessions}
          value={stats?.totalSessionsCount ?? 0}
          icon={<Layers size={16} />}
        />
        <StatTile
          label={dict.stats.totalMinutes}
          value={stats?.totalStudyMinutes ?? 0}
          icon={<Clock size={16} />}
        />
        <StatTile
          label={dict.dashboard.accuracy}
          value={
            stats?.accuracyPercent !== null && stats?.accuracyPercent !== undefined
              ? `${stats.accuracyPercent}%`
              : dict.common.noDataDash
          }
          icon={<BarChart3 size={16} />}
        />
        <StatTile
          label={dict.stats.unresolvedMistakes}
          value={stats?.unresolvedMistakesCount ?? 0}
          icon={<AlertCircle size={16} />}
        />
      </section>

      {examAttempts && examAttempts.length > 0 && <section className="card stack">
        <h2 className="card-title">{language === 'ru' ? 'Экзамены' : language === 'uk' ? 'Іспити' : 'Exams'}</h2>
        <div className="row-between">
          <span>{language === 'ru' ? 'Завершённые попытки' : language === 'uk' ? 'Завершені спроби' : 'Completed attempts'}</span>
          <strong>{examAttempts.length}</strong>
        </div>
        <div className="row-between">
          <span>{language === 'ru' ? 'Правильные ответы' : language === 'uk' ? 'Правильні відповіді' : 'Correct answers'}</span>
          <strong>{examAttempts.reduce((sum, item) => sum + item.score, 0)} / {examAttempts.reduce((sum, item) => sum + item.total, 0)}</strong>
        </div>
      </section>}

      <div className="grid-2">
        <section className="card stack">
          <h2 className="card-title">{dict.stats.activity7DaysTitle}</h2>
          <div className="bar-chart">
            {last7Days.map((day) => {
              const heightPx =
                day.reviewedCount > 0
                  ? Math.max(10, Math.round((day.reviewedCount / maxReviewed) * 86))
                  : 4;
              return (
                <div key={day.date} className="bar-col">
                  <span className="muted" style={{ fontSize: '0.72rem' }}>
                    {day.reviewedCount}
                  </span>
                  <div
                    className={`bar-pillar ${day.reviewedCount > 0 ? 'filled' : ''}`}
                    style={{ height: `${heightPx}px` }}
                  />
                  <span className="muted" style={{ fontSize: '0.72rem' }}>
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card stack">
          <h2 className="card-title">{dict.stats.statusBreakdownTitle}</h2>
          <div className="stack" style={{ gap: '10px' }}>
            {(['new', 'learning', 'review', 'mastered'] as const).map(
              (statusKey) => {
                const count =
                  statusKey === 'new'
                    ? stats?.newCount ?? 0
                    : statusKey === 'learning'
                    ? stats?.learningCount ?? 0
                    : statusKey === 'review'
                    ? stats?.reviewCount ?? 0
                    : stats?.masteredCount ?? 0;
                return (
                  <div key={statusKey} className="row-between">
                    <span>{dict.library.statuses[statusKey]}</span>
                    <strong>{count}</strong>
                  </div>
                );
              }
            )}
          </div>
        </section>
      </div>

      <section className="card stack">
        <div className="row-between">
          <h2 className="card-title" style={{ margin: 0 }}>
            {dict.stats.mistakesTitle}
          </h2>
          {mistakes.length > 0 ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setRequestedStudyMode('error_review');
                setRoute('study');
              }}
            >
              {dict.stats.practiceMistakesButton}
            </button>
          ) : null}
        </div>

        {mistakes.length === 0 ? (
          <p className="card-desc">{dict.stats.mistakesEmpty}</p>
        ) : (
          <div className="stack" style={{ gap: '8px' }}>
            {mistakes.map(({ record, entry }) => (
              <div
                key={record.id}
                className="row-between"
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'var(--bg-surface-alt)',
                }}
              >
                <div>
                  <strong>{entry?.english ?? record.entryId}</strong>
                  <div className="muted">
                    {dict.stats.mistakeErrorsCount}: {record.errorCount} ·{' '}
                    {record.mode}
                    {record.lastWrongAnswer ? ` · "${record.lastWrongAnswer}"` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void handleResolveMistake(record.entryId)}
                >
                  <CheckCircle2 size={14} />
                  <span>{dict.stats.resolveMistakeButton}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {!stats ||
      (stats.totalSessionsCount === 0 &&
        stats.totalEntries === 0 &&
        mistakes.length === 0) ? (
        <EmptyState
          icon={<BarChart3 size={24} />}
          title={dict.stats.emptyTitle}
          description={dict.stats.emptyDescription}
          actions={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRoute('study')}
            >
              {dict.common.start}
            </button>
          }
        />
      ) : null}
    </div>
  );
}
