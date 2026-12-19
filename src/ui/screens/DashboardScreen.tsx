import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  GraduationCap,
  Layers,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import { getCoursePath } from '@core/curriculum';
import {
  getCourseCheckpoint,
  getCoursePlan,
  getLocalProfile,
  listCompletedCourseUnits,
  type CoursePlan,
} from '@app/course-progress';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useAuth } from '@app/AuthContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { GlassSurface } from '@ui/components/GlassSurface';
import { HeroAtmosphere } from '@ui/components/HeroAtmosphere';
import { GoalRing } from '@ui/components/GoalRing';

const copy = {
  en: {
    greeting: 'Welcome back',
    firstGreeting: 'Welcome',
    subtitle: 'Your daily English workspace — clear, calm, and ready.',
    next: 'Continue learning',
    start: 'Start lesson',
    resume: 'Resume lesson',
    completed: 'Lessons completed',
    allDone: 'Course complete',
    review: 'Open course',
    allDoneText: 'Revisit any lesson to keep your momentum strong.',
    quick: 'Quick practice',
    library: 'Vocabulary',
    libraryDesc: 'Words, IPA & examples',
    study: 'Practice',
    studyDesc: 'Flashcards & drills',
    reviewDue: 'Review due',
    reviewDesc: 'Cards ready right now',
    exams: 'Exams',
    examsDesc: 'NMT papers & timer',
    today: 'Today at a glance',
    due: 'Due now',
    minutes: 'Minutes',
    accuracy: 'Accuracy',
    error: 'Some progress could not be loaded. Reopen the page to try again.',
  },
  ru: {
    greeting: 'С возвращением',
    firstGreeting: 'Добро пожаловать',
    subtitle: 'Спокойное пространство для ежедневной практики английского.',
    next: 'Продолжить обучение',
    start: 'Начать урок',
    resume: 'Продолжить урок',
    completed: 'Пройдено уроков',
    allDone: 'Курс завершён',
    review: 'Открыть курс',
    allDoneText: 'Возвращайтесь к любому уроку для закрепления.',
    quick: 'Быстрая практика',
    library: 'Словарь',
    libraryDesc: 'Слова, IPA и примеры',
    study: 'Тренировки',
    studyDesc: 'Карточки и упражнения',
    reviewDue: 'Повторить слова',
    reviewDesc: 'Карточки готовы к повтору',
    exams: 'Экзамены',
    examsDesc: 'Варианты НМТ и таймер',
    today: 'Сегодня',
    due: 'К повтору',
    minutes: 'Минуты',
    accuracy: 'Точность',
    error: 'Не удалось загрузить часть прогресса. Откройте страницу заново.',
  },
  uk: {
    greeting: 'З поверненням',
    firstGreeting: 'Ласкаво просимо',
    subtitle: 'Спокійний простір для щоденної практики англійської.',
    next: 'Продовжити навчання',
    start: 'Почати урок',
    resume: 'Продовжити урок',
    completed: 'Пройдено уроків',
    allDone: 'Курс завершено',
    review: 'Відкрити курс',
    allDoneText: 'Повертайтеся до будь-якого уроку для закріплення.',
    quick: 'Швидка практика',
    library: 'Словник',
    libraryDesc: 'Слова, IPA і приклади',
    study: 'Тренування',
    studyDesc: 'Картки та вправи',
    reviewDue: 'Повторити слова',
    reviewDesc: 'Картки готові до повтору',
    exams: 'Іспити',
    examsDesc: 'Варіанти НМТ і таймер',
    today: 'Сьогодні',
    due: 'До повтору',
    minutes: 'Хвилини',
    accuracy: 'Точність',
    error: 'Не вдалося завантажити частину прогресу. Відкрийте сторінку знову.',
  },
} as const;

export function DashboardScreen() {
  const {
    setRoute,
    setRequestedStudyMode,
    setSelectedCourseUnitId,
    services,
    storageReady,
    dataVersion,
    settings,
    streak,
    goalStatus,
  } = useApp();
  const { user } = useAuth();
  const { language } = useI18n();
  const t = copy[language];
  const p = getPlatformCopy(language);

  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [completed, setCompleted] = useState<string[] | null>(null);
  const [plan, setPlan] = useState<CoursePlan | null>(null);
  const [localName, setLocalName] = useState('');
  const [hasCheckpoint, setHasCheckpoint] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void getLocalProfile()
      .then((profile) => setLocalName(profile?.name?.trim() ?? ''))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!storageReady || !services.storage || !services.core) return;
    const storage = services.storage;
    const core = services.core;
    let active = true;
    async function load() {
      try {
        const [rows, savedPlan, entries, dailyProgress, studySessions, mistakeRecords] =
          await Promise.all([
            listCompletedCourseUnits(),
            getCoursePlan(),
            storage.listEntries(),
            storage.listDailyProgress(),
            storage.listStudySessions(),
            storage.listMistakes(false),
          ]);
        const nextUnit = getCoursePath(
          savedPlan.startLevel,
          savedPlan.targetLevel,
          savedPlan.goal
        ).find((unit) => !rows.some((row) => row.unitId === unit.id));
        const checkpoint = nextUnit ? await getCourseCheckpoint(nextUnit.id) : null;
        if (!active) return;
        setCompleted(rows.map((row) => row.unitId));
        setPlan(savedPlan);
        setHasCheckpoint(Boolean(checkpoint && checkpoint.step > 0));
        setStats(
          core.stats.computeStatsSummary({
            entries,
            dailyProgress,
            studySessions,
            mistakeRecords,
            settings,
            nowIso: new Date().toISOString(),
          })
        );
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [storageReady, services.storage, services.core, dataVersion, settings]);

  const course = plan ? getCoursePath(plan.startLevel, plan.targetLevel, plan.goal) : [];
  const next =
    completed === null ? undefined : course.find((unit) => !completed.includes(unit.id));
  const count =
    completed === null ? 0 : course.filter((unit) => completed.includes(unit.id)).length;
  const coursePct = course.length > 0 ? Math.round((count / course.length) * 100) : 0;

  const displayName = user?.displayName?.trim() || localName || '';
  const avatarChar = (displayName || user?.email || '').slice(0, 1).toUpperCase();

  const shortcuts: Array<{
    route: AppRoute;
    title: string;
    description: string;
    icon: typeof BookOpen;
    tone: 'blue' | 'teal' | 'amber';
  }> = [
    {
      route: 'study',
      title:
        stats && stats.dueNowCount > 0
          ? `${t.reviewDue} · ${stats.dueNowCount}`
          : t.study,
      description: stats && stats.dueNowCount > 0 ? t.reviewDesc : t.studyDesc,
      icon: Layers,
      tone: 'blue',
    },
    {
      route: 'library',
      title: t.library,
      description: stats ? `${stats.totalEntries} · ${t.libraryDesc}` : t.libraryDesc,
      icon: BookOpen,
      tone: 'teal',
    },
    {
      route: 'nmt',
      title: t.exams,
      description: t.examsDesc,
      icon: GraduationCap,
      tone: 'amber',
    },
  ];

  function openLesson() {
    setSelectedCourseUnitId(next?.id ?? null);
    setRoute('course');
  }

  function openShortcut(route: AppRoute) {
    if (route === 'study' && (stats?.dueNowCount ?? 0) > 0) {
      setRequestedStudyMode('flashcards');
    }
    setRoute(route);
  }

  return (
    <div className="stack lg-page-calm learning-home">
      {/* 1. Minimal greeting */}
      <header className="lg-dash-header lg-enter">
        <div style={{ minWidth: 0 }}>
          <h1 className="lg-dash-greet">
            {(() => {
              const isNew =
                count === 0 &&
                streak.currentStreak === 0 &&
                (stats?.totalSessionsCount ?? 0) === 0;
              const hello = isNew ? t.firstGreeting : t.greeting;
              return displayName ? `${hello}, ${displayName}` : hello;
            })()}
          </h1>
          {plan && (
            <p className="lg-dash-sub">
              {plan.startLevel} → {plan.targetLevel} · {count}/{course.length} {t.completed.toLowerCase()}
            </p>
          )}
        </div>
        <button
          type="button"
          className="lg-dash-avatar"
          onClick={() => setRoute('account')}
          aria-label={p.nav.account}
        >
          {avatarChar || <UserRound size={20} />}
        </button>
      </header>

      {failed && (
        <div className="glass-alert warning" role="alert">
          {t.error}
        </div>
      )}

      {/* Primary lesson */}
      {completed !== null && (
        <section className="learning-hero lg-enter lg-enter-1">
          <HeroAtmosphere />
          <div className="hero-illustration" aria-hidden="true">
            <img src="/aura-glass-sculpture.png" alt="" />
          </div>
          <div className="learning-hero-content">
            <span className="hero-kicker"><Sparkles size={15} /> {next ? t.next : t.allDone}</span>
            <h2>{next?.title ?? t.allDone}</h2>
            <p>{next?.outcome ?? t.allDoneText}</p>
            <button type="button" className="hero-action" onClick={openLesson}>
              {next ? (hasCheckpoint ? t.resume : t.start) : t.review}<ArrowRight size={18} />
            </button>
          </div>
          {course.length > 0 && (
            <GlassSurface className="hero-progress-glass">
              <div className="hero-progress">
                <span>{t.completed}</span><strong>{count} <small>/ {course.length}</small></strong>
                <div className="lesson-progress" role="progressbar" aria-label={t.completed} aria-valuenow={count} aria-valuemin={0} aria-valuemax={course.length}>
                  <span style={{ width: `${coursePct}%` }} />
                </div>
              </div>
            </GlassSurface>
          )}
        </section>
      )}

      {/* 3. Calm 2-card glance: Streak + Daily Goal Ring */}
      <div className="bento-2 lg-enter lg-enter-2">
        <button
          type="button"
          className="lg-bento-card"
          onClick={() => setRoute('stats')}
          style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }}
        >
          <div className="row-between" style={{ width: '100%', gap: 12 }}>
            <div className="row" style={{ gap: 14 }}>
              <span className="aura-streak-flame">
                <Flame size={22} />
              </span>
              <div>
                <div className="aura-streak-value">
                  {streak.currentStreak}{' '}
                  <small style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                    {p.streak.daysShort}
                  </small>
                </div>
                <div className="aura-streak-label">
                  {streak.isActiveToday ? p.streak.activeToday : p.streak.notActiveToday}
                </div>
              </div>
            </div>
            <ChevronRight size={18} className="lg-chevron" />
          </div>
        </button>

        <button
          type="button"
          className="lg-bento-card"
          onClick={() => setRoute('stats')}
          style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }}
        >
          <div className="row" style={{ gap: 16, alignItems: 'center', width: '100%' }}>
            <GoalRing
              percent={goalStatus.overallPercent}
              done={goalStatus.isGoalMet}
              label={p.streak.dailyGoalProgress}
              size={64}
            />
            <div className="stack" style={{ gap: 4, minWidth: 0, flex: 1 }}>
              <div className="row" style={{ gap: 6 }}>
                {goalStatus.isGoalMet && (
                  <CheckCircle2 size={15} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                )}
                <strong style={{ fontSize: '0.96rem', fontWeight: 680 }}>
                  {goalStatus.isGoalMet ? p.streak.dailyGoalMet : p.streak.dailyGoalProgress}
                </strong>
              </div>
              <div className="meta-inline tabular-nums">
                {goalStatus.reviewsDone}/{goalStatus.reviewsTarget} · {goalStatus.minutesDone}/{goalStatus.minutesTarget}m
              </div>
            </div>
            <ChevronRight size={18} className="lg-chevron" />
          </div>
        </button>
      </div>

      {/* 4. One quiet inset group for next actions */}
      <section className="lg-enter lg-enter-3">
        <div className="lg-inset-group">
          {shortcuts.map(({ route, title, description, icon: Icon, tone }) => (
            <button
              type="button"
              className="lg-inset-row lg-inset-row-btn"
              key={route}
              onClick={() => openShortcut(route)}
            >
              <span className="lg-row-lead">
                <span className={`lg-icon-badge lg-icon-sm ${tone}`}>
                  <Icon size={17} />
                </span>
                <span className="lg-row-text">
                  <span className="lg-row-title">{title}</span>
                  <span className="lg-row-sub">{description}</span>
                </span>
              </span>
              <ChevronRight size={17} className="lg-chevron" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
