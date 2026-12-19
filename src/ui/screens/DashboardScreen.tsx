import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  FileUp,
  Flame,
  GraduationCap,
  Target,
} from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import type { VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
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
  const [featuredEntry, setFeaturedEntry] = useState<VocabEntry | null>(null);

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
      const featured = [...entries].sort(
        (a, b) => a.srs.dueAt.localeCompare(b.srs.dueAt) || a.english.localeCompare(b.english)
      )[0] ?? null;
      setFeaturedEntry(featured);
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

  const launchStudyMode = (mode: 'flashcards' | 'error_review') => {
    setRequestedStudyMode(mode);
    setRoute('study');
  };

  const featuredTranslations =
    settings.translationLanguage === 'ru'
      ? featuredEntry?.translations.ru
      : settings.translationLanguage === 'uk'
        ? featuredEntry?.translations.uk
        : [...(featuredEntry?.translations.ru ?? []), ...(featuredEntry?.translations.uk ?? [])];
  const featuredTranslation = featuredTranslations?.slice(0, 2).join(' · ');
  const featuredIpa = settings.accent === 'uk'
    ? featuredEntry?.ipa.uk || featuredEntry?.ipa.general
    : featuredEntry?.ipa.us || featuredEntry?.ipa.general;

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.dashboard.title}</h1>
          <p className="page-subtitle">{dict.dashboard.subtitle}</p>
        </div>
      </div>

      <section className="aura-word-card" aria-label={dict.dashboard.dailyVocabulary}>
        <div className="aura-word-content">
          <div className="aura-word-kicker">{dict.dashboard.dailyVocabulary}</div>
          {featuredEntry ? (
            <>
              <h2 className="aura-word-title">{featuredEntry.english}</h2>
              {featuredTranslation ? (
                <p className="aura-word-translation">{featuredTranslation}</p>
              ) : null}
              {featuredIpa ? <span className="aura-word-ipa">/{featuredIpa}/</span> : null}
            </>
          ) : (
            <>
              <h2 className="aura-word-title">{dict.dashboard.auraEmptyTitle}</h2>
              <p className="aura-word-translation">{dict.dashboard.auraEmptyDescription}</p>
            </>
          )}
        </div>
        <div className="aura-word-footer">
          <span className="aura-word-hint">
            {featuredEntry ? dict.dashboard.auraWordHint : ''}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (featuredEntry) launchStudyMode('flashcards');
              else setRoute('import-export');
            }}
          >
            {featuredEntry ? dict.dashboard.auraStudyAction : dict.dashboard.auraImportAction}
          </button>
        </div>
      </section>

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

    </div>
  );
}
