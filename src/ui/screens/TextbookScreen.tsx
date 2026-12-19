import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Headphones, Volume2 } from 'lucide-react';
import type { CefrLevel } from '@contracts/models';
import { CEFR_LEVELS, GRAMMAR_LESSONS, gradeGrammarAnswer, getGrammarLesson } from '@core/curriculum';
import { useApp } from '@app/ServicesContext';
import { speakEnglish } from '@app/speech';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';
import { getGrammarExplanation } from '@core/grammar-explanations';

export function TextbookScreen() {
  const { setRoute, settings, selectedGrammarLessonId, setSelectedGrammarLessonId } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const initialLesson = getGrammarLesson(selectedGrammarLessonId ?? '');
  const [level, setLevel] = useState<CefrLevel>(initialLesson?.level ?? 'A1');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [checkedAnswer, setCheckedAnswer] = useState<number | null>(null);
  const [writing, setWriting] = useState('');
  const [audioBusy, setAudioBusy] = useState(false);

  const lessons = useMemo(() => GRAMMAR_LESSONS.filter((lesson) => lesson.level === level), [level]);
  const selectedLesson = getGrammarLesson(selectedGrammarLessonId ?? '') ?? lessons[0];
  const answerResult = selectedLesson && checkedAnswer !== null
    ? gradeGrammarAnswer(selectedLesson.id, checkedAnswer)
    : undefined;
  const audioAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const chooseLesson = (id: string) => {
    setSelectedGrammarLessonId(id);
    setSelectedAnswer(null);
    setCheckedAnswer(null);
    setWriting('');
  };

  const changeLevel = (nextLevel: CefrLevel) => {
    setLevel(nextLevel);
    const nextLesson = GRAMMAR_LESSONS.find((lesson) => lesson.level === nextLevel);
    chooseLesson(nextLesson?.id ?? '');
  };

  const playExample = async () => {
    if (!selectedLesson) return;
    setAudioBusy(true);
    try {
      await speakEnglish(selectedLesson.example, settings.accent);
    } finally {
      setAudioBusy(false);
    }
  };

  return (
    <div className="stack textbook-screen">
      <header className="page-header">
        <div>
          <h1 className="page-title">{copy.textbookTitle}</h1>
          <p className="page-subtitle">{copy.textbookDescription}</p>
        </div>
        <button type="button" className="btn" onClick={() => setRoute('course')}>
          <ArrowLeft size={16} />{copy.backToCourse}
        </button>
      </header>

      <div className="textbook-layout">
        <aside className="card textbook-index">
          <label className="field-group">
            <span className="field-label">{copy.levelFilter}</span>
            <select className="select" value={level} onChange={(event) => changeLevel(event.target.value as CefrLevel)}>
              {CEFR_LEVELS.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </label>
          <label className="field-group textbook-mobile-topic">
            <span className="field-label">{copy.chooseLesson}</span>
            <select
              className="select"
              value={selectedLesson?.id ?? ''}
              onChange={(event) => chooseLesson(event.target.value)}
            >
              {lessons.map((lesson) => <option value={lesson.id} key={lesson.id}>{lesson.title}</option>)}
            </select>
          </label>
          <h2 className="card-title">{copy.chooseLesson}</h2>
          <nav className="textbook-topic-list" aria-label={copy.chooseLesson}>
            {lessons.length === 0 ? <p className="muted">{copy.noLessons}</p> : null}
            {lessons.map((lesson) => (
              <button
                type="button"
                key={lesson.id}
                className={`textbook-topic ${selectedLesson?.id === lesson.id ? 'active' : ''}`}
                aria-current={selectedLesson?.id === lesson.id ? 'page' : undefined}
                onClick={() => chooseLesson(lesson.id)}
              >
                {lesson.title}
              </button>
            ))}
          </nav>
        </aside>

        {selectedLesson ? (
          <article className="stack textbook-content">
            <section className="card stack">
              <div className="row-between">
                <div>
                  <span className="course-level-badge">{selectedLesson.level}</span>
                  <h2 className="card-title textbook-lesson-title">{selectedLesson.title}</h2>
                </div>
              </div>
              <div className="textbook-reading">
                <h3>{copy.explanation}</h3>
                <p>{getGrammarExplanation(selectedLesson.id, language)}</p>
                <h3>{copy.example}</h3>
                <blockquote>{selectedLesson.example}</blockquote>
              </div>
            </section>

            <section className="card stack">
              <h3 className="card-title">{copy.question}</h3>
              <p className="textbook-prompt">{selectedLesson.prompt}</p>
              <div className="textbook-answer-options">
                {selectedLesson.options.map((option, index) => (
                  <button
                    type="button"
                    className={`course-option ${selectedAnswer === index ? 'selected' : ''}`}
                    key={option}
                    aria-pressed={selectedAnswer === index}
                    onClick={() => { setSelectedAnswer(index); setCheckedAnswer(null); }}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <div className="row-between">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={selectedAnswer === null}
                  onClick={() => setCheckedAnswer(selectedAnswer)}
                >
                  {copy.checkAnswer}
                </button>
                {answerResult ? (
                  <p className={`textbook-feedback ${answerResult.isCorrect ? 'correct' : 'incorrect'}`} role="status">
                    {answerResult.isCorrect ? <Check size={16} /> : null}
                    <strong>{answerResult.isCorrect ? copy.correct : copy.incorrect}</strong>
                    <span>{copy.feedback}: {answerResult.feedback}</span>
                  </p>
                ) : null}
              </div>
            </section>

            <div className="textbook-practice-grid">
              <section className="card stack">
                <h3 className="card-title"><Headphones size={17} /> {copy.listening}</h3>
                <p className="card-desc">{copy.playExample}: {selectedLesson.example}</p>
                {audioAvailable ? (
                  <button type="button" className="btn btn-sm" onClick={() => void playExample()} disabled={audioBusy}>
                    <Volume2 size={15} />{copy.playExample}
                  </button>
                ) : <p className="muted">{copy.audioUnavailable}</p>}
              </section>
              <section className="card stack">
                <h3 className="card-title">{copy.writingPrompt}</h3>
                <p className="card-desc">{copy.writingTask}</p>
                <textarea
                  className="textarea"
                  value={writing}
                  onChange={(event) => setWriting(event.target.value)}
                  placeholder={copy.writingHint}
                  rows={4}
                />
              </section>
              <section className="card stack">
                <h3 className="card-title">{copy.speakingPrompt}</h3>
                <p className="card-desc">{selectedLesson.example}</p>
                <p className="muted">{copy.selfCheck}</p>
              </section>
            </div>

            <div className="row">
              <button type="button" className="btn" onClick={() => setRoute('library')}>
                {copy.reviewWords}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setRoute('study')}>
                {copy.startPractice}
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </div>
  );
}
