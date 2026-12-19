import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { CefrLevel } from '@contracts/models';
import {
  CEFR_LEVELS,
  COURSE_UNITS,
  GRAMMAR_LESSONS,
  PLACEMENT_QUESTIONS,
  getCoursePath,
  gradePlacement,
  type CourseGoal,
  type CourseUnit,
} from '@core/curriculum';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';
import { CourseLessonRunner } from '@ui/components/CourseLessonRunner';
import { getCoursePlan, listCompletedCourseUnits, saveCoursePlan } from '@app/course-progress';
import { CourseProgressTransfer } from '@ui/components/CourseProgressTransfer';

const GOALS: readonly CourseGoal[] = ['balanced', 'conversation', 'nmt', 'work'];

export function CourseScreen() {
  const {
    setRoute,
    setSelectedGrammarLessonId,
    selectedCourseUnitId,
    setSelectedCourseUnitId,
    dataVersion,
    refreshData,
    updateSettings,
  } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const [startLevel, setStartLevel] = useState<CefrLevel>('A1');
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('C2');
  const [goal, setGoal] = useState<CourseGoal>('balanced');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [placementLevel, setPlacementLevel] = useState<CefrLevel | null>(null);
  const [activeUnit, setActiveUnit] = useState<CourseUnit | null>(
    () => COURSE_UNITS.find((unit) => unit.id === selectedCourseUnitId) ?? null
  );
  const [completed, setCompleted] = useState<string[]>([]);
  const [progressError, setProgressError] = useState(false);
  const [planReady, setPlanReady] = useState(false);
  const [planError, setPlanError] = useState(false);
  const [openTool, setOpenTool] = useState<'none' | 'placement' | 'plan'>('none');
  const hydratedPlanKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void getCoursePlan()
      .then((plan) => {
        if (!active) return;
        hydratedPlanKeyRef.current = `${plan.startLevel}:${plan.targetLevel}:${plan.goal}`;
        setStartLevel(plan.startLevel);
        setTargetLevel(plan.targetLevel);
        setGoal(plan.goal);
        setPlanReady(true);
        setPlanError(false);
      })
      .catch(() => {
        if (active) setPlanError(true);
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  useEffect(() => {
    if (!planReady) return;
    const planKey = `${startLevel}:${targetLevel}:${goal}`;
    if (hydratedPlanKeyRef.current === planKey) return;
    hydratedPlanKeyRef.current = planKey;

    let active = true;
    void saveCoursePlan({ id: 'current', startLevel, targetLevel, goal })
      .then(() => {
        if (!active) return;
        setPlanError(false);
        updateSettings({});
        refreshData();
      })
      .catch(() => {
        if (active) setPlanError(true);
      });
    return () => {
      active = false;
    };
  }, [planReady, startLevel, targetLevel, goal, updateSettings, refreshData]);

  const reloadProgress = useCallback(() => {
    void listCompletedCourseUnits()
      .then((rows) => {
        setCompleted(rows.map((row) => row.unitId));
        setProgressError(false);
      })
      .catch(() => setProgressError(true));
  }, []);
  useEffect(() => {
    reloadProgress();
  }, [reloadProgress, dataVersion]);

  const path = useMemo(
    () => getCoursePath(startLevel, targetLevel, goal),
    [startLevel, targetLevel, goal]
  );
  const nextUnit = path.find((unit) => !completed.includes(unit.id));
  const totalCompleted = path.filter((unit) => completed.includes(unit.id)).length;
  const totalPct = path.length > 0 ? Math.round((totalCompleted / path.length) * 100) : 0;

  const goalLabels: Record<CourseGoal, string> = {
    balanced: copy.goalBalanced,
    conversation: copy.goalConversation,
    nmt: copy.goalNmt,
    work: copy.goalWork,
  };
  const placementQuestion = PLACEMENT_QUESTIONS[questionIndex];

  const openTextbook = (lessonId?: string) => {
    const firstLessonId = lessonId ?? GRAMMAR_LESSONS.find((lesson) => lesson.level === startLevel)?.id;
    setSelectedGrammarLessonId(firstLessonId ?? null);
    setRoute('textbook');
  };

  const checkPlacement = () => {
    if (Object.keys(answers).length !== PLACEMENT_QUESTIONS.length) return;
    const result = gradePlacement(answers);
    setPlacementLevel(result.estimatedLevel);
    setStartLevel(result.estimatedLevel);
    if (CEFR_LEVELS.indexOf(targetLevel) < CEFR_LEVELS.indexOf(result.estimatedLevel)) {
      setTargetLevel(result.estimatedLevel);
    }
  };

  const openUnit = (unit: CourseUnit) => {
    setSelectedCourseUnitId(unit.id);
    setActiveUnit(unit);
  };

  if (activeUnit) {
    return (
      <CourseLessonRunner
        unit={activeUnit}
        onBack={() => {
          setActiveUnit(null);
          setSelectedCourseUnitId(null);
        }}
        onComplete={() => {
          setSelectedCourseUnitId(null);
          reloadProgress();
        }}
      />
    );
  }

  return (
    <div className="stack lg-page-calm course-screen">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{copy.title}</h1>
          <p className="page-subtitle">
            {startLevel} → {targetLevel} · {totalCompleted}/{path.length} ({totalPct}%)
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openTextbook()}>
          <BookOpen size={16} />
          <span>{copy.openTextbook}</span>
        </button>
      </header>

      <div className="lg-tab-bar lg-enter lg-enter-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={openTool === 'none'}
          className={`lg-tab-btn ${openTool === 'none' ? 'active' : ''}`}
          onClick={() => setOpenTool('none')}
        >
          {copy.pathTitle}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={openTool === 'placement'}
          className={`lg-tab-btn ${openTool === 'placement' ? 'active' : ''}`}
          onClick={() => setOpenTool('placement')}
        >
          {copy.placementTitle}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={openTool === 'plan'}
          className={`lg-tab-btn ${openTool === 'plan' ? 'active' : ''}`}
          onClick={() => setOpenTool('plan')}
        >
          <span className="row" style={{ gap: 6, justifyContent: 'center' }}>
            <SlidersHorizontal size={14} />
            <span>{language === 'ru' ? 'План' : language === 'uk' ? 'План' : 'Plan'}</span>
          </span>
        </button>
      </div>

      {planError && (
        <p className="glass-alert warning" role="alert">
          {language === 'ru'
            ? 'Не удалось загрузить или сохранить настройки курса.'
            : language === 'uk'
            ? 'Не вдалося завантажити або зберегти налаштування курсу.'
            : 'Could not load or save course settings.'}
        </p>
      )}

      {progressError && (
        <p role="alert" className="glass-alert warning">
          {language === 'ru'
            ? 'Не удалось загрузить прогресс курса.'
            : language === 'uk'
            ? 'Не вдалося завантажити прогрес курсу.'
            : 'Could not load course progress.'}
        </p>
      )}

      {openTool === 'none' && (
        <>
          {nextUnit && !progressError && (
            <section className="lg-hero-spotlight lg-enter lg-enter-2">
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 16 }}>
                <div className="stack" style={{ gap: 4, flex: '1 1 260px', minWidth: 0 }}>
                  <span className="lg-hero-kicker">
                    <Sparkles size={13} />
                    <span>
                      {nextUnit.level} ·{' '}
                      {language === 'ru'
                        ? 'Следующий урок'
                        : language === 'uk'
                        ? 'Наступний урок'
                        : 'Next lesson'}
                    </span>
                  </span>
                  <h2 className="lg-hero-title" style={{ fontSize: 'clamp(1.22rem, 2.5vw, 1.55rem)' }}>
                    {nextUnit.title}
                  </h2>
                  <p className="lg-hero-desc" style={{ fontSize: '0.9rem' }}>
                    {nextUnit.outcome}
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => openUnit(nextUnit)}>
                  <span>
                    {language === 'ru' ? 'Начать' : language === 'uk' ? 'Почати' : 'Start'}
                  </span>
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="lg-progress-bar">
                <span className={totalPct >= 100 ? 'done' : ''} style={{ width: `${totalPct}%` }} />
              </div>
            </section>
          )}

          <section className="stack lg-enter lg-enter-3" style={{ gap: 10 }}>
            {CEFR_LEVELS.filter((level) => path.some((unit) => unit.level === level)).map((level) => {
              const levelUnits = path.filter((unit) => unit.level === level);
              const doneInLevel = levelUnits.filter((u) => completed.includes(u.id)).length;
              const levelPct = Math.round((doneInLevel / levelUnits.length) * 100);
              const isComplete = doneInLevel === levelUnits.length;

              return (
                <details
                  className="lg-roadmap-level"
                  key={level}
                  open={level === (nextUnit?.level ?? startLevel)}
                >
                  <summary className="lg-roadmap-summary">
                    <span className={`lg-level-pill ${isComplete ? 'complete' : ''}`}>
                      {level}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row-between" style={{ marginBottom: 6, gap: 8 }}>
                        <strong style={{ fontSize: '0.95rem' }}>
                          {doneInLevel}/{levelUnits.length} {copy.lessonCount.toLocaleLowerCase(language)}
                        </strong>
                        <span className="meta-inline tabular-nums">{levelPct}%</span>
                      </div>
                      <div className="lg-progress-bar" style={{ height: 4 }}>
                        <span
                          className={isComplete ? 'done' : ''}
                          style={{ width: `${levelPct}%` }}
                        />
                      </div>
                    </div>
                    <ChevronDown size={18} className="lg-chevron" />
                  </summary>

                  <div className="lg-roadmap-list">
                    {levelUnits.map((unit, idx) => {
                      const isDone = completed.includes(unit.id);
                      const isCurrent = nextUnit?.id === unit.id;
                      return (
                        <article className="lg-roadmap-item" key={unit.id}>
                          <span
                            className={`lg-roadmap-node ${
                              isDone ? 'done' : isCurrent ? 'current' : ''
                            }`}
                          >
                            {isDone ? <Check size={13} /> : idx + 1}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 640 }}>
                              {unit.title}
                            </h3>
                            <p className="meta-inline" style={{ margin: '2px 0 0' }}>
                              {unit.outcome}
                            </p>
                          </div>
                          <button
                            type="button"
                            className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => openUnit(unit)}
                          >
                            <span>
                              {isDone
                                ? copy.startPractice
                                : language === 'ru'
                                ? 'Открыть'
                                : language === 'uk'
                                ? 'Відкрити'
                                : 'Open'}
                            </span>
                            <ArrowRight size={14} />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </section>
        </>
      )}

      {openTool === 'placement' && (
        <section className="card stack lg-enter" style={{ gap: 18 }}>
          <div>
            <h2 className="card-title">{copy.placementTitle}</h2>
            <p className="card-desc">{copy.placementDescription}</p>
          </div>
          <div className="lg-progress-bar" style={{ height: 5 }}>
            <span
              style={{
                width: `${Math.round(((questionIndex + 1) / PLACEMENT_QUESTIONS.length) * 100)}%`,
              }}
            />
          </div>
          {placementQuestion && (
            <fieldset className="course-question course-question-current" key={placementQuestion.id}>
              <legend>
                <span className="course-question-number tabular-nums">
                  {questionIndex + 1} / {PLACEMENT_QUESTIONS.length}
                </span>
                <span>{placementQuestion.prompt}</span>
              </legend>
              <div className="course-options">
                {placementQuestion.options.map((option, optionIndex) => (
                  <button
                    type="button"
                    key={option}
                    className={`course-option ${
                      answers[placementQuestion.id] === optionIndex ? 'selected' : ''
                    }`}
                    aria-pressed={answers[placementQuestion.id] === optionIndex}
                    onClick={() =>
                      setAnswers((current) => ({ ...current, [placementQuestion.id]: optionIndex }))
                    }
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="row-between course-placement-footer" style={{ flexWrap: 'wrap', gap: 10 }}>
            {placementLevel ? (
              <p className="course-result" role="status">
                <Check size={17} />
                {copy.result}: <strong>{placementLevel}</strong>
              </p>
            ) : (
              <span className="meta-inline">{copy.answerAll}</span>
            )}
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={questionIndex === 0}
                onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}
              >
                {copy.previousQuestion}
              </button>
              {questionIndex < PLACEMENT_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={answers[placementQuestion?.id ?? ''] === undefined}
                  onClick={() =>
                    setQuestionIndex((index) => Math.min(PLACEMENT_QUESTIONS.length - 1, index + 1))
                  }
                >
                  {copy.nextQuestion}
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={Object.keys(answers).length !== PLACEMENT_QUESTIONS.length}
                  onClick={checkPlacement}
                >
                  {copy.checkPlacement}
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {openTool === 'plan' && (
        <div className="stack lg-enter" style={{ gap: 16 }}>
          <section className="lg-inset-group">
            <div className="lg-inset-row">
              <span className="lg-row-title">{copy.startLevel}</span>
              <select
                className="select"
                style={{ width: 'auto', minWidth: 100 }}
                value={startLevel}
                onChange={(event) => {
                  const next = event.target.value as CefrLevel;
                  setStartLevel(next);
                  if (CEFR_LEVELS.indexOf(targetLevel) < CEFR_LEVELS.indexOf(next)) {
                    setTargetLevel(next);
                  }
                }}
              >
                {CEFR_LEVELS.map((level) => (
                  <option value={level} key={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg-inset-row">
              <span className="lg-row-title">{copy.targetLevel}</span>
              <select
                className="select"
                style={{ width: 'auto', minWidth: 100 }}
                value={targetLevel}
                onChange={(event) => setTargetLevel(event.target.value as CefrLevel)}
              >
                {CEFR_LEVELS.filter(
                  (level) => CEFR_LEVELS.indexOf(level) >= CEFR_LEVELS.indexOf(startLevel)
                ).map((level) => (
                  <option value={level} key={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg-inset-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
              <span className="lg-row-title">{copy.goal}</span>
              <div className="course-goals" role="group" aria-label={copy.goal}>
                {GOALS.map((item) => (
                  <button
                    type="button"
                    className={`course-goal ${goal === item ? 'selected' : ''}`}
                    aria-pressed={goal === item}
                    key={item}
                    onClick={() => setGoal(item)}
                  >
                    {goalLabels[item]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <details className="lg-disclosure">
            <summary>
              <span>
                {language === 'ru'
                  ? 'Перенос прогресса курса'
                  : language === 'uk'
                  ? 'Перенесення прогресу курсу'
                  : 'Transfer course progress'}
              </span>
              <ChevronDown size={16} className="lg-chevron" />
            </summary>
            <div className="lg-disclosure-body">
              <CourseProgressTransfer onImported={reloadProgress} />
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
