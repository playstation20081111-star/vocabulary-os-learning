import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CircleHelp, Layers, Sparkles } from 'lucide-react';
import type { StatsSummary } from '@contracts/core';
import { getCoursePath } from '@core/curriculum';
import { getCourseCheckpoint, getCoursePlan, listCompletedCourseUnits, type CoursePlan } from '@app/course-progress';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const copy = {
  en: {
    eyebrow: 'YOUR LEARNING SPACE', title: 'English, one lesson at a time',
    subtitle: 'Pick up your course or choose a way to practise.',
    next: 'NEXT LESSON', start: 'Start lesson', resume: 'Continue lesson', completed: 'Lessons completed',
    allDone: 'Course complete', review: 'Explore course', allDoneText: 'Revisit any lesson to keep practising.',
    quick: 'Practice & resources', library: 'Vocabulary', libraryDesc: 'Your words and flashcards',
    study: 'Practice', studyDesc: 'Review and test your knowledge',
    reviewDue: 'Review due words', reviewDesc: 'Start a flashcard session',
    exams: 'Exams', examsDesc: 'Official papers and timed practice',
    today: 'Today', due: 'Words due', minutes: 'Minutes studied', accuracy: 'Answer accuracy',
    error: 'Some progress could not be loaded. Please reopen the page to try again.',
  },
  ru: {
    eyebrow: 'ПРОСТРАНСТВО ОБУЧЕНИЯ', title: 'Английский, урок за уроком',
    subtitle: 'Продолжите курс или выберите способ практики.',
    next: 'СЛЕДУЮЩИЙ УРОК', start: 'Начать урок', resume: 'Продолжить урок', completed: 'Уроков завершено',
    allDone: 'Курс завершён', review: 'Открыть курс', allDoneText: 'Вернитесь к любому уроку для повторения.',
    quick: 'Практика и материалы', library: 'Словарь', libraryDesc: 'Ваши слова и карточки',
    study: 'Тренировки', studyDesc: 'Повторение и проверка знаний',
    reviewDue: 'Повторить слова', reviewDesc: 'Начать повторение карточек',
    exams: 'Экзамены', examsDesc: 'Официальные варианты и таймер',
    today: 'Сегодня', due: 'Слов к повторению', minutes: 'Минут занятий', accuracy: 'Точность ответов',
    error: 'Не удалось загрузить часть прогресса. Откройте страницу заново.',
  },
  uk: {
    eyebrow: 'ПРОСТІР НАВЧАННЯ', title: 'Англійська, урок за уроком',
    subtitle: 'Продовжте курс або виберіть спосіб практики.',
    next: 'НАСТУПНИЙ УРОК', start: 'Почати урок', resume: 'Продовжити урок', completed: 'Уроків завершено',
    allDone: 'Курс завершено', review: 'Відкрити курс', allDoneText: 'Поверніться до будь-якого уроку для повторення.',
    quick: 'Практика й матеріали', library: 'Словник', libraryDesc: 'Ваші слова й картки',
    study: 'Тренування', studyDesc: 'Повторення й перевірка знань',
    reviewDue: 'Повторити слова', reviewDesc: 'Почати повторення карток',
    exams: 'Іспити', examsDesc: 'Офіційні варіанти й таймер',
    today: 'Сьогодні', due: 'Слів до повторення', minutes: 'Хвилин занять', accuracy: 'Точність відповідей',
    error: 'Не вдалося завантажити частину прогресу. Відкрийте сторінку знову.',
  },
} as const;

export function DashboardScreen() {
  const { setRoute, setRequestedStudyMode, setSelectedCourseUnitId, services, storageReady, dataVersion, settings } = useApp();
  const { language } = useI18n();
  const t = copy[language];
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [completed, setCompleted] = useState<string[] | null>(null);
  const [plan, setPlan] = useState<CoursePlan | null>(null);
  const [hasCheckpoint, setHasCheckpoint] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!storageReady || !services.storage || !services.core) return;
    const storage = services.storage;
    const core = services.core;
    let active = true;
    async function load() {
      try {
        const [rows, savedPlan, entries, dailyProgress, studySessions, mistakeRecords] = await Promise.all([
          listCompletedCourseUnits(), getCoursePlan(), storage.listEntries(), storage.listDailyProgress(),
          storage.listStudySessions(), storage.listMistakes(false),
        ]);
        const nextUnit = getCoursePath(savedPlan.startLevel, savedPlan.targetLevel, savedPlan.goal)
          .find(unit => !rows.some(row => row.unitId === unit.id));
        const checkpoint = nextUnit ? await getCourseCheckpoint(nextUnit.id) : null;
        if (!active) return;
        setCompleted(rows.map(row => row.unitId));
        setPlan(savedPlan);
        setHasCheckpoint(Boolean(checkpoint && checkpoint.step > 0));
        setStats(core.stats.computeStatsSummary({ entries, dailyProgress, studySessions, mistakeRecords, settings, nowIso: new Date().toISOString() }));
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    return () => { active = false; };
  }, [storageReady, services.storage, services.core, dataVersion, settings]);

  const course = plan ? getCoursePath(plan.startLevel, plan.targetLevel, plan.goal) : [];
  const next = completed === null ? undefined : course.find(unit => !completed.includes(unit.id));
  const count = completed === null ? 0 : course.filter(unit => completed.includes(unit.id)).length;
  const shortcuts: Array<{ route: AppRoute; title: string; description: string; icon: typeof BookOpen }> = [
    { route: 'library', title: t.library, description: t.libraryDesc, icon: BookOpen },
    { route: 'study', title: stats && stats.dueNowCount > 0 ? t.reviewDue + ' · ' + stats.dueNowCount : t.study,
      description: stats && stats.dueNowCount > 0 ? t.reviewDesc : t.studyDesc, icon: Layers },
    { route: 'nmt', title: t.exams, description: t.examsDesc, icon: CircleHelp },
  ];
  function openLesson() {
    setSelectedCourseUnitId(next?.id ?? null);
    setRoute('course');
  }
  function openShortcut(route: AppRoute) {
    if (route === 'study' && (stats?.dueNowCount ?? 0) > 0) setRequestedStudyMode('flashcards');
    setRoute(route);
  }

  return (
    <div className="learning-home">
      <header className="home-heading">
        <span className="home-eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </header>
      {failed && <p className="notice-banner warning" role="alert">{t.error}</p>}
      {completed !== null && (
        <section className="learning-hero">
          <div className="hero-illustration" aria-hidden="true">
            <img src="/aura-glass-book.svg" alt="" />
          </div>
          <div className="learning-hero-content">
            <span className="hero-kicker"><Sparkles size={15} /> {next ? t.next : t.allDone}</span>
            <h2>{next?.title ?? t.allDone}</h2>
            <p>{next?.outcome ?? t.allDoneText}</p>
            <button type="button" className="hero-action" onClick={openLesson}>
              {next ? hasCheckpoint ? t.resume : t.start : t.review}
              <ArrowRight size={18} />
            </button>
          </div>
          <div className="hero-progress">
            <span>{t.completed}</span><strong>{count} <small>/ {course.length}</small></strong>
            <div className="lesson-progress" role="progressbar" aria-label={t.completed} aria-valuenow={count} aria-valuemin={0} aria-valuemax={course.length}>
              <span style={{ width: (count / course.length * 100) + '%' }} />
            </div>
          </div>
        </section>
      )}
      <section className="home-section">
        <h2>{t.quick}</h2>
        <div className="home-shortcuts">
          {shortcuts.map(({ route, title, description, icon: Icon }) => (
            <button type="button" className="home-shortcut" key={route} onClick={() => openShortcut(route)}>
              <span className="shortcut-icon"><Icon size={21} /></span>
              <span><strong>{title}</strong><small>{description}</small></span>
              <ArrowRight className="shortcut-arrow" size={17} />
            </button>
          ))}
        </div>
      </section>
      {stats && <section className="home-section">
        <h2>{t.today}</h2>
        <div className="home-metrics">
          <div><span>{t.due}</span><strong>{stats.dueNowCount}</strong></div>
          <div><span>{t.minutes}</span><strong>{Math.floor(stats.todayProgress.studySeconds / 60)}</strong></div>
          <div><span>{t.accuracy}</span><strong>{stats.accuracyPercent === null ? '—' : stats.accuracyPercent + '%'}</strong></div>
        </div>
      </section>}
    </div>
  );
}
