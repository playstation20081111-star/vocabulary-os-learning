import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check } from 'lucide-react';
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
import { useEffect } from 'react';

const GOALS: readonly CourseGoal[] = ['balanced', 'conversation', 'nmt', 'work'];

export function CourseScreen() {
  const { setRoute, setSelectedGrammarLessonId, selectedCourseUnitId, setSelectedCourseUnitId } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const [startLevel, setStartLevel] = useState<CefrLevel>('A1');
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('C2');
  const [goal, setGoal] = useState<CourseGoal>('balanced');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [placementLevel, setPlacementLevel] = useState<CefrLevel | null>(null);
  const [activeUnit, setActiveUnit] = useState<CourseUnit | null>(
    () => COURSE_UNITS.find(unit => unit.id === selectedCourseUnitId) ?? null
  );
  const [completed, setCompleted] = useState<string[]>([]);
  const [progressError, setProgressError] = useState(false);
  const [planReady, setPlanReady] = useState(false);
  const [planError, setPlanError] = useState(false);
  useEffect(() => {
    let active = true;
    void getCoursePlan().then(plan => {
      if (!active) return;
      setStartLevel(plan.startLevel);
      setTargetLevel(plan.targetLevel);
      setGoal(plan.goal);
      setPlanReady(true);
    }).catch(() => { if (active) setPlanError(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!planReady) return;
    let active = true;
    void saveCoursePlan({ id: 'current', startLevel, targetLevel, goal })
      .then(() => { if (active) setPlanError(false); })
      .catch(() => { if (active) setPlanError(true); });
    return () => { active = false; };
  }, [planReady, startLevel, targetLevel, goal]);
  const reloadProgress = () => {
    void listCompletedCourseUnits()
      .then(rows => { setCompleted(rows.map(row => row.unitId)); setProgressError(false); })
      .catch(() => setProgressError(true));
  };
  useEffect(() => { reloadProgress(); }, []);

  const path = useMemo(
    () => getCoursePath(startLevel, targetLevel, goal),
    [startLevel, targetLevel, goal]
  );
  const nextUnit = path.find(unit => !completed.includes(unit.id));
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
  if (activeUnit) return <CourseLessonRunner unit={activeUnit} onBack={() => {
    setActiveUnit(null);
    setSelectedCourseUnitId(null);
  }} onComplete={() => { setSelectedCourseUnitId(null); reloadProgress(); }} />;

  return (
    <div className="stack course-screen">
      <header className="page-header">
        <div>
          <h1 className="page-title">{copy.title}</h1>
          <p className="page-subtitle">{copy.subtitle}</p>
        </div>
        <button type="button" className="btn" onClick={() => openTextbook()}>
          <BookOpen size={17} />
          <span>{copy.openTextbook}</span>
        </button>
      </header>

      {nextUnit && !progressError && <section className="course-next-panel">
        <div>
          <span className="home-eyebrow">{language === 'ru' ? 'СЛЕДУЮЩИЙ УРОК' : language === 'uk' ? 'НАСТУПНИЙ УРОК' : 'NEXT LESSON'}</span>
          <h2>{nextUnit.title}</h2>
          <p>{nextUnit.outcome}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openUnit(nextUnit)}>
          {language === 'ru' ? 'Начать урок' : language === 'uk' ? 'Почати урок' : 'Start lesson'} <ArrowRight size={16} />
        </button>
      </section>}

      <details className="card course-placement">
        <summary className="course-level-summary">{copy.placementTitle}</summary>
      <section className="stack">
        <div>
          <h2 className="card-title">{copy.placementTitle}</h2>
          <p className="card-desc">{copy.placementDescription}</p>
        </div>
        {placementQuestion ? (
          <fieldset className="course-question course-question-current" key={placementQuestion.id}>
            <legend>
              <span className="course-question-number">{questionIndex + 1} / {PLACEMENT_QUESTIONS.length}</span>
              <span>{placementQuestion.prompt}</span>
            </legend>
            <div className="course-options">
              {placementQuestion.options.map((option, optionIndex) => (
                <button
                  type="button"
                  key={option}
                  className={`course-option ${answers[placementQuestion.id] === optionIndex ? 'selected' : ''}`}
                  aria-pressed={answers[placementQuestion.id] === optionIndex}
                  onClick={() => setAnswers((current) => ({ ...current, [placementQuestion.id]: optionIndex }))}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div className="row-between course-placement-footer">
          {placementLevel ? (
            <p className="course-result" role="status">
              <Check size={17} />
              {copy.result}: <strong>{placementLevel}</strong>
            </p>
          ) : <span className="muted">{copy.answerAll}</span>}
          <div className="row">
            <button
              type="button"
              className="btn"
              disabled={questionIndex === 0}
              onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}
            >
              {copy.previousQuestion}
            </button>
            {questionIndex < PLACEMENT_QUESTIONS.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={answers[placementQuestion?.id ?? ''] === undefined}
                onClick={() => setQuestionIndex((index) => Math.min(PLACEMENT_QUESTIONS.length - 1, index + 1))}
              >
                {copy.nextQuestion}<ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={Object.keys(answers).length !== PLACEMENT_QUESTIONS.length}
                onClick={checkPlacement}
              >
                {copy.checkPlacement}<ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </section>
      </details>

      <details className="card course-placement">
        <summary className="course-level-summary">{language === 'ru' ? 'Настроить курс' : language === 'uk' ? 'Налаштувати курс' : 'Customize course'}</summary>
      <section className="stack">
        <div className="course-selectors">
          <label className="field-group">
            <span className="field-label">{copy.startLevel}</span>
            <select
              className="select"
              value={startLevel}
              onChange={(event) => {
                const next = event.target.value as CefrLevel;
                setStartLevel(next);
                if (CEFR_LEVELS.indexOf(targetLevel) < CEFR_LEVELS.indexOf(next)) setTargetLevel(next);
              }}
            >
              {CEFR_LEVELS.map((level) => <option value={level} key={level}>{level}</option>)}
            </select>
          </label>
          <label className="field-group">
            <span className="field-label">{copy.targetLevel}</span>
            <select
              className="select"
              value={targetLevel}
              onChange={(event) => setTargetLevel(event.target.value as CefrLevel)}
            >
              {CEFR_LEVELS.filter((level) => CEFR_LEVELS.indexOf(level) >= CEFR_LEVELS.indexOf(startLevel))
                .map((level) => <option value={level} key={level}>{level}</option>)}
            </select>
          </label>
          <div className="field-group">
            <span className="field-label">{copy.goal}</span>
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
        </div>
      </section>
      <CourseProgressTransfer onImported={reloadProgress} />
      </details>

      {planError && <p className="notice-banner warning" role="alert">
        {language === 'ru' ? 'Не удалось загрузить или сохранить настройки курса.' : language === 'uk' ? 'Не вдалося завантажити або зберегти налаштування курсу.' : 'Could not load or save course settings.'}
      </p>}

      <section className="stack course-path">
        <div className="row-between">
          <h2 className="section-title">{copy.pathTitle}</h2>
          <span className="status-pill">{startLevel} → {targetLevel}</span>
        </div>
        {progressError && <p role="alert" className="muted">{language === 'ru' ? 'Не удалось загрузить прогресс курса.' : language === 'uk' ? 'Не вдалося завантажити прогрес курсу.' : 'Could not load course progress.'}</p>}
        {CEFR_LEVELS.filter((level) => path.some((unit) => unit.level === level)).map((level) => (
          <details className="card course-level" key={level} open={level === startLevel}>
            <summary className="course-level-summary">
              <span className="course-level-badge">{level}</span>
              <span>{path.filter((unit) => unit.level === level).length} {copy.lessonCount.toLocaleLowerCase(language)}</span>
            </summary>
            <div className="course-unit-grid">
              {path.filter((unit) => unit.level === level).map((unit) => (
                <article className="course-unit" key={unit.id}>
                  <div className="row-between">
                    <h3>{unit.title}</h3>
                    {completed.includes(unit.id) && <Check size={18} aria-label={language === 'ru' ? 'Завершено' : language === 'uk' ? 'Завершено' : 'Completed'} />}
                  </div>
                  <p className="muted"><strong>{copy.outcome}:</strong> {unit.outcome}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openUnit(unit)}
                  >
                    {completed.includes(unit.id) ? copy.startPractice : language === 'ru' ? 'Начать урок' : language === 'uk' ? 'Почати урок' : 'Start lesson'}<ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
