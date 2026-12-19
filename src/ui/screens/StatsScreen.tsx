import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Settings,
} from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import type { MistakeRecord, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { EmptyState } from '@ui/components/EmptyState';
import { StatTile } from '@ui/components/StatTile';
import { GoalRing } from '@ui/components/GoalRing';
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
    streak,
    goalStatus,
  } = useApp();
  const { dict, language } = useI18n();
  const p = getPlatformCopy(language);
  const [examAttempts, setExamAttempts] = useState<PaperAttempt[] | null>(null);

  useEffect(() => {
    let active = true;
    void listPaperAttempts()
      .then((items) => {
        if (active) setExamAttempts(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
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

  const isAllEmpty =
    stats !== null &&
    stats.totalSessionsCount === 0 &&
    stats.totalEntries === 0 &&
    mistakes.length === 0 &&
    streak.activeDatesCount === 0 &&
    (!examAttempts || examAttempts.length === 0);

  return (
    <div className="stack lg-page-calm">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{dict.stats.title}</h1>
          <p className="page-subtitle">{dict.stats.subtitle}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRoute('settings')}>
          <Settings size={15} />
          <span>{dict.nav.settings}</span>
        </button>
      </header>

      {isAllEmpty ? (
        <EmptyState
          icon={<BarChart3 size={26} />}
          title={dict.stats.emptyTitle}
          description={dict.stats.emptyDescription}
          actions={
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRoute('course')}
              >
                {dict.common.start}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRoute('import-export')}
              >
                {dict.common.goToImport}
              </button>
            </>
          }
        />
      ) : (
        <>
          <div className="bento-2 lg-enter lg-enter-1">
            <section className="lg-bento-card">
              <div className="row" style={{ gap: 14 }}>
                <span className="aura-streak-flame">
                  <Flame size={24} />
                </span>
                <div>
                  <div className="aura-streak-value">
                    {streak.currentStreak}{' '}
                    <small style={{ fontSize: '0.9rem', fontWeight: 600 }}>{p.streak.daysShort}</small>
                  </div>
                  <div className="meta-inline">
                    {p.streak.current} ·{' '}
                    {streak.isActiveToday ? p.streak.activeToday : p.streak.notActiveToday}
                  </div>
                </div>
              </div>

              <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                <span className="meta-inline">
                  <Award size={15} style={{ color: 'var(--accent-primary)' }} />
                  <span>
                    {p.streak.longest}: <strong className="tabular-nums">{streak.longestStreak}</strong>{' '}
                    {p.streak.daysShort}
                  </span>
                </span>
                <span className="meta-inline">
                  {p.streak.activeDaysTotal}:{' '}
                  <strong className="tabular-nums">{streak.activeDatesCount}</strong>
                </span>
              </div>
            </section>

            <section className="lg-bento-card">
              <div className="row" style={{ gap: 18, alignItems: 'center' }}>
                <GoalRing
                  percent={goalStatus.overallPercent}
                  done={goalStatus.isGoalMet}
                  label={p.streak.dailyGoalProgress}
                />
                <div className="stack" style={{ gap: 5, minWidth: 0, flex: 1 }}>
                  <strong style={{ fontSize: '0.98rem', fontWeight: 680 }}>
                    {goalStatus.isGoalMet ? p.streak.dailyGoalMet : p.streak.dailyGoalProgress}
                  </strong>
                  <span className="meta-inline tabular-nums">
                    {dict.dashboard.reviewsGoal}: {goalStatus.reviewsDone}/{goalStatus.reviewsTarget}
                  </span>
                  <span className="meta-inline tabular-nums">
                    {dict.dashboard.minutesGoal}: {goalStatus.minutesDone}/{goalStatus.minutesTarget}m
                  </span>
                </div>
              </div>
            </section>
          </div>

          <section className="grid-stats lg-enter lg-enter-2">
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

          {examAttempts && examAttempts.length > 0 && (
            <section className="lg-enter lg-enter-2">
              <h2 className="lg-section-label">
                {language === 'ru' ? 'Экзамены' : language === 'uk' ? 'Іспити' : 'Exams'}
              </h2>
              <div className="lg-inset-group">
                <div className="lg-inset-row">
                  <span className="lg-row-title">
                    {language === 'ru'
                      ? 'Завершённые попытки'
                      : language === 'uk'
                      ? 'Завершені спроби'
                      : 'Completed attempts'}
                  </span>
                  <strong className="tabular-nums">{examAttempts.length}</strong>
                </div>
                <div className="lg-inset-row">
                  <span className="lg-row-title">
                    {language === 'ru'
                      ? 'Правильные ответы'
                      : language === 'uk'
                      ? 'Правильні відповіді'
                      : 'Correct answers'}
                  </span>
                  <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                    {examAttempts.reduce((sum, item) => sum + item.score, 0)} /{' '}
                    {examAttempts.reduce((sum, item) => sum + item.total, 0)}
                  </strong>
                </div>
              </div>
            </section>
          )}

          <div className="bento-2 lg-enter lg-enter-3">
            <section className="card stack">
              <h2 className="card-title" style={{ margin: 0 }}>{dict.stats.activity7DaysTitle}</h2>
              <div className="bar-chart">
                {last7Days.map((day) => {
                  const heightPx =
                    day.reviewedCount > 0
                      ? Math.max(12, Math.round((day.reviewedCount / maxReviewed) * 92))
                      : 5;
                  return (
                    <div key={day.date} className="bar-col">
                      <span className="meta-inline tabular-nums" style={{ fontSize: '0.72rem' }}>
                        {day.reviewedCount}
                      </span>
                      <div
                        className={`bar-pillar ${day.reviewedCount > 0 ? 'filled' : ''}`}
                        style={{ height: `${heightPx}px` }}
                      />
                      <span className="meta-inline tabular-nums" style={{ fontSize: '0.7rem' }}>
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card stack">
              <h2 className="card-title" style={{ margin: 0 }}>{dict.stats.statusBreakdownTitle}</h2>
              <div className="stack" style={{ gap: 14, marginTop: 4 }}>
                {(['new', 'learning', 'review', 'mastered'] as const).map((statusKey) => {
                  const count =
                    statusKey === 'new'
                      ? stats?.newCount ?? 0
                      : statusKey === 'learning'
                      ? stats?.learningCount ?? 0
                      : statusKey === 'review'
                      ? stats?.reviewCount ?? 0
                      : stats?.masteredCount ?? 0;
                  const total = Math.max(1, stats?.totalEntries ?? 0);
                  const pct = stats && stats.totalEntries > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={statusKey} className="lg-srs-row">
                      <div className="row-between">
                        <span className="meta-inline">{dict.library.statuses[statusKey]}</span>
                        <strong className="tabular-nums" style={{ fontSize: '0.88rem' }}>
                          {count} ({pct}%)
                        </strong>
                      </div>
                      <div className="lg-srs-track">
                        <div className={`lg-srs-fill ${statusKey}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {mistakes.length > 0 && (
            <section className="card stack">
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                <h2 className="card-title" style={{ margin: 0 }}>
                  {dict.stats.mistakesTitle}
                </h2>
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
              </div>

              <div className="lg-inset-group">
                {mistakes.map(({ record, entry }) => (
                  <div
                    key={record.id}
                    className="lg-inset-row"
                    style={{ flexWrap: 'wrap', gap: 10 }}
                  >
                    <div className="lg-row-text">
                      <span className="lg-row-title">{entry?.english ?? record.entryId}</span>
                      <span className="lg-row-sub">
                        {dict.stats.mistakeErrorsCount}: {record.errorCount}
                        {record.lastWrongAnswer ? ` · "${record.lastWrongAnswer}"` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => void handleResolveMistake(record.entryId)}
                    >
                      <CheckCircle2 size={14} />
                      <span>{dict.stats.resolveMistakeButton}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
