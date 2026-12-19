import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Headphones, PencilLine, Volume2 } from 'lucide-react';
import type { CefrLevel } from '@contracts/models';
import {
  CEFR_LEVELS,
  GRAMMAR_LESSONS,
  PLACEMENT_QUESTIONS,
  getCoursePath,
  gradePlacement,
  type CourseGoal,
} from '@core/curriculum';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';

const GOALS: readonly CourseGoal[] = ['balanced', 'conversation', 'nmt', 'work'];

export function CourseScreen() {
  const { setRoute, setSelectedGrammarLessonId } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const [startLevel, setStartLevel] = useState<CefrLevel>('A1');
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('C2');
  const [goal, setGoal] = useState<CourseGoal>('balanced');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [placementLevel, setPlacementLevel] = useState<CefrLevel | null>(null);

  const path = useMemo(
    () => getCoursePath(startLevel, targetLevel, goal),
    [startLevel, targetLevel, goal]
  );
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

  return (
    <div className="stack course-screen">
      <header className="page-header">
        <div>
          <h1 className="page-title">{copy.title}</h1>
          <p className="page-subtitle">{copy.subtitle}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openTextbook()}>
          <BookOpen size={17} />
          <span>{copy.openTextbook}</span>
        </button>
      </header>

      <section className="card stack course-placement">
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

      <section className="card stack">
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

      <section className="stack course-path">
        <div className="row-between">
          <h2 className="section-title">{copy.pathTitle}</h2>
          <span className="status-pill">{startLevel} → {targetLevel}</span>
        </div>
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
                    <span className="course-unit-level">{unit.lessonIds.length} {copy.lessonCount.toLocaleLowerCase(language)}</span>
                  </div>
                  <p className="muted"><strong>{copy.outcome}:</strong> {unit.outcome}</p>
                  <div className="course-skill-grid">
                    {([
                      ['vocabulary', unit.practice.vocabulary, <BookOpen size={14} />],
                      ['listening', unit.practice.listening, <Headphones size={14} />],
                      ['reading', unit.practice.reading, <BookOpen size={14} />],
                      ['writing', unit.practice.writing, <PencilLine size={14} />],
                      ['speaking', unit.practice.speaking, <Volume2 size={14} />],
                    ] as const).map(([key, description, icon]) => (
                      <div className="course-skill" key={key}>
                        <div className="course-skill-label">{icon}<span>{copy[key]}</span></div>
                        <p>{description}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => openTextbook(unit.lessonIds[0])}
                  >
                    {copy.openTextbook}<ArrowRight size={15} />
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
