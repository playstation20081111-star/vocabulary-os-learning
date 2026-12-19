import { useEffect, useState } from 'react';
import { ArrowRight, GraduationCap, Layers, Sparkles } from 'lucide-react';
import type { CefrLevel, UiLanguage } from '@contracts/models';
import type { CourseGoal } from '@core/curriculum';
import { getRecommendedPackIds } from '@core/starter-packs';
import { saveCoursePlan } from '@app/course-progress';
import {
  hasCompletedOnboarding,
  installStarterPacks,
  markOnboardingCompleted,
} from '@app/starter-seeder';
import { useApp } from '@app/ServicesContext';

const copy = {
  ru: {
    kicker: 'Быстрый старт',
    title: 'Настроим английский под вас',
    subtitle: 'Выберите уровень и цель — мы сразу добавим нужные слова и первый урок. Без таблиц и импорта.',
    langLabel: 'Язык интерфейса и переводов',
    levelLabel: 'Ваш текущий уровень',
    goalLabel: 'Главная цель',
    paceLabel: 'Темп в день',
    min: 'мин',
    goals: {
      balanced: 'Для себя (всё сразу)',
      conversation: 'Разговорный',
      nmt: 'Подготовка к НМТ',
      work: 'Работа и карьера',
    },
    levels: {
      A1: 'A1 · С нуля',
      A2: 'A2 · Базовый',
      B1: 'B1 · Средний',
      B2: 'B2 · Выше среднего',
    },
    next: 'Далее',
    back: 'Назад',
    startLesson: 'Начать первый урок',
    startCards: 'Учить готовые слова',
    skip: 'Пропустить',
    preparing: 'Добавляем готовые наборы…',
    readyTitle: 'Всё готово!',
    readyDesc: 'Мы добавили стартовые наборы слов в ваш словарь и настроили план обучения.',
  },
  uk: {
    kicker: 'Швидкий старт',
    title: 'Налаштуємо англійську під вас',
    subtitle: 'Оберіть рівень і ціль — ми одразу додамо потрібні слова та перший урок. Без таблиць та імпорту.',
    langLabel: 'Мова інтерфейсу та перекладів',
    levelLabel: 'Ваш поточний рівень',
    goalLabel: 'Головна ціль',
    paceLabel: 'Темп на день',
    min: 'хв',
    goals: {
      balanced: 'Для себе (усе одразу)',
      conversation: 'Розмовна',
      nmt: 'Підготовка до НМТ',
      work: 'Робота й кар’єра',
    },
    levels: {
      A1: 'A1 · З нуля',
      A2: 'A2 · Базовий',
      B1: 'B1 · Середній',
      B2: 'B2 · Вище середнього',
    },
    next: 'Далі',
    back: 'Назад',
    startLesson: 'Почати перший урок',
    startCards: 'Вчити готові слова',
    skip: 'Пропустити',
    preparing: 'Додаємо готові набори…',
    readyTitle: 'Усе готово!',
    readyDesc: 'Ми додали стартові набори слів до вашого словника й налаштували план навчання.',
  },
  en: {
    kicker: 'Quick setup',
    title: 'Personalise your English',
    subtitle: 'Pick your level and goal — we will load ready-made vocabulary and your first lesson immediately.',
    langLabel: 'Interface & translation language',
    levelLabel: 'Your current level',
    goalLabel: 'Main goal',
    paceLabel: 'Daily pace',
    min: 'min',
    goals: {
      balanced: 'General English',
      conversation: 'Conversation',
      nmt: 'NMT Exam Prep',
      work: 'Work & Career',
    },
    levels: {
      A1: 'A1 · Beginner',
      A2: 'A2 · Elementary',
      B1: 'B1 · Intermediate',
      B2: 'B2 · Upper-Intermediate',
    },
    next: 'Continue',
    back: 'Back',
    startLesson: 'Start first lesson',
    startCards: 'Practice words now',
    skip: 'Skip',
    preparing: 'Adding starter packs…',
    readyTitle: 'You are all set!',
    readyDesc: 'Curated vocabulary packs are ready in your dictionary and your study plan is configured.',
  },
} as const;

const LEVELS: Array<'A1' | 'A2' | 'B1' | 'B2'> = ['A1', 'A2', 'B1', 'B2'];
const GOALS: CourseGoal[] = ['balanced', 'conversation', 'nmt', 'work'];
const PACES = [5, 10, 15, 20];

export function OnboardingModal() {
  const {
    services,
    storageReady,
    settings,
    updateSettings,
    refreshData,
    setRoute,
    setRequestedStudyMode,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [lang, setLang] = useState<UiLanguage>(settings.uiLanguage);
  const [level, setLevel] = useState<'A1' | 'A2' | 'B1' | 'B2'>('A1');
  const [goal, setGoal] = useState<CourseGoal>('balanced');
  const [minutes, setMinutes] = useState(10);
  const [busy, setBusy] = useState(false);

  const t = copy[lang];

  useEffect(() => {
    if (!storageReady || !services.storage) return;
    if (hasCompletedOnboarding()) return;
    let active = true;
    void services.storage.countEntries().then((count) => {
      if (!active) return;
      if (count > 0) {
        markOnboardingCompleted();
        return;
      }
      setOpen(true);
    });
    return () => {
      active = false;
    };
  }, [storageReady, services.storage]);

  if (!open) return null;

  async function applySetup() {
    if (!services.storage) {
      markOnboardingCompleted();
      setOpen(false);
      return;
    }
    setBusy(true);
    try {
      const targetLevel: CefrLevel =
        goal === 'nmt'
          ? 'B2'
          : level === 'A1'
          ? 'B1'
          : level === 'A2'
          ? 'B2'
          : 'C1';

      updateSettings({
        uiLanguage: lang,
        translationLanguage: lang === 'uk' ? 'uk' : lang === 'ru' ? 'ru' : 'both',
        dailyGoals: {
          dailyReviewTarget: minutes >= 15 ? 20 : 12,
          dailyNewWordsTarget: minutes >= 15 ? 10 : 6,
          dailyMinutesTarget: minutes,
        },
      });

      await saveCoursePlan({
        id: 'current',
        startLevel: level,
        targetLevel,
        goal,
      });

      const packs = getRecommendedPackIds(level, goal);
      await installStarterPacks(services.storage, packs, lang);
      markOnboardingCompleted();
      refreshData();
      setStep(3);
    } finally {
      setBusy(false);
    }
  }

  function skipWithStarter() {
    markOnboardingCompleted();
    if (services.storage) {
      void installStarterPacks(services.storage, ['starter-a1', 'starter-a2'], lang).then(() => {
        refreshData();
      });
    }
    setOpen(false);
  }

  return (
    <div className="glass-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="glass-modal-panel stack" style={{ maxWidth: 500, gap: 18 }}>
        <div className="row-between">
          <span className="lg-hero-kicker">
            <Sparkles size={13} />
            <span>{t.kicker}</span>
          </span>
          {step < 3 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={skipWithStarter}>
              {t.skip}
            </button>
          )}
        </div>

        {step === 1 && (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <h2 className="lg-hero-title" style={{ fontSize: '1.45rem', margin: 0 }}>
                {t.title}
              </h2>
              <p className="meta-inline" style={{ fontSize: '0.92rem', lineHeight: 1.45 }}>
                {t.subtitle}
              </p>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span className="field-label">{t.langLabel}</span>
              <div className="bento-3" style={{ gap: 8 }}>
                {([
                  ['ru', 'Русский'],
                  ['uk', 'Українська'],
                  ['en', 'English'],
                ] as const).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    className={`course-option ${lang === code ? 'selected' : ''}`}
                    style={{ textAlign: 'center', padding: '10px 8px' }}
                    onClick={() => {
                      setLang(code);
                      updateSettings({ uiLanguage: code });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span className="field-label">{t.levelLabel}</span>
              <div className="bento-2" style={{ gap: 8 }}>
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={`course-option ${level === lv ? 'selected' : ''}`}
                    onClick={() => setLevel(lv)}
                  >
                    {t.levels[lv]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setStep(2)}
            >
              <span>{t.next}</span>
              <ArrowRight size={17} />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="stack" style={{ gap: 8 }}>
              <span className="field-label">{t.goalLabel}</span>
              <div className="bento-2" style={{ gap: 8 }}>
                {GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`course-option ${goal === g ? 'selected' : ''}`}
                    onClick={() => setGoal(g)}
                  >
                    {t.goals[g]}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span className="field-label">{t.paceLabel}</span>
              <div className="bento-4" style={{ gap: 8 }}>
                {PACES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`course-option ${minutes === m ? 'selected' : ''}`}
                    style={{ textAlign: 'center', padding: '10px 8px' }}
                    onClick={() => setMinutes(m)}
                  >
                    {m} {t.min}
                  </button>
                ))}
              </div>
            </div>

            <div className="row" style={{ gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => setStep(1)}
              >
                {t.back}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={() => void applySetup()}
              >
                <span>{busy ? t.preparing : t.next}</span>
                {!busy && <ArrowRight size={17} />}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="stack" style={{ gap: 8, alignItems: 'flex-start' }}>
              <span className="lg-icon-badge lg-icon-lg emerald">
                <Sparkles size={22} />
              </span>
              <h2 className="lg-hero-title" style={{ fontSize: '1.45rem', margin: 0 }}>
                {t.readyTitle}
              </h2>
              <p className="meta-inline" style={{ fontSize: '0.94rem', lineHeight: 1.5 }}>
                {t.readyDesc}
              </p>
            </div>

            <div className="stack" style={{ gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  setOpen(false);
                  setRoute('course');
                }}
              >
                <GraduationCap size={17} />
                <span>{t.startLesson}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={() => {
                  setOpen(false);
                  setRequestedStudyMode('flashcards');
                  setRoute('study');
                }}
              >
                <Layers size={17} />
                <span>{t.startCards}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
