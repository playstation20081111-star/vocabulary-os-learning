import { useMemo, useState } from 'react';
import { ArrowLeft, Headphones, Volume2 } from 'lucide-react';
import type { CefrLevel } from '@contracts/models';
import { CEFR_LEVELS, GRAMMAR_LESSONS, getGrammarLesson } from '@core/curriculum';
import { useApp } from '@app/ServicesContext';
import { speakEnglish } from '@app/speech';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';
import { getGrammarExplanation } from '@core/grammar-explanations';
import { getGrammarErrors, getGrammarExamples, getGrammarGuide } from '@core/grammar-workbook';
import { GrammarWorkbook } from '@ui/components/GrammarWorkbook';
import { getTenseNote } from '@core/tense-notes';

export function TextbookScreen() {
  const { setRoute, settings, selectedGrammarLessonId, setSelectedGrammarLessonId } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const initialLesson = getGrammarLesson(selectedGrammarLessonId ?? '');
  const [level, setLevel] = useState<CefrLevel>(initialLesson?.level ?? 'A1');
  const [writing, setWriting] = useState('');
  const [audioBusy, setAudioBusy] = useState(false);

  const lessons = useMemo(() => GRAMMAR_LESSONS.filter((lesson) => lesson.level === level), [level]);
  const selectedLesson = getGrammarLesson(selectedGrammarLessonId ?? '') ?? lessons[0];
  const guide = selectedLesson ? getGrammarGuide(selectedLesson.id) : undefined;
  const audioAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const chooseLesson = (id: string) => {
    setSelectedGrammarLessonId(id);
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
                {getTenseNote(selectedLesson.id, language) && <p>{getTenseNote(selectedLesson.id, language)}</p>}
                {guide && <>
                  <h3>{language === 'ru' ? 'Формулы' : language === 'uk' ? 'Формули' : 'Forms'}</h3>
                  {guide.formulas.map(formula => <p className="grammar-formula" key={formula}>{formula}</p>)}
                  <small>{language === 'ru' ? 'S — подлежащее, V — глагол, V3 — третья форма.' : language === 'uk' ? 'S — підмет, V — дієслово, V3 — третя форма.' : 'S = subject, V = verb, V3 = past participle.'}</small>
                  {guide.signals && <p>{language === 'ru' ? 'Частые указатели времени' : language === 'uk' ? 'Часті покажчики часу' : 'Common time expressions'} · {guide.signals}</p>}
                </>}
                <h3>{copy.example}</h3>
                {getGrammarExamples(selectedLesson.id).map(example => <blockquote key={example}>{example}</blockquote>)}
                {getGrammarErrors(selectedLesson.id).length > 0 && <details className="grammar-errors">
                  <summary>{language === 'ru' ? 'Типичные ошибки' : language === 'uk' ? 'Типові помилки' : 'Common errors'}</summary>
                  {getGrammarErrors(selectedLesson.id).map(pair => <p key={pair.correct}>
                    <del>{pair.incorrect}</del> → <strong>{pair.correct}</strong>
                  </p>)}
                </details>}
              </div>
            </section>

            <section className="card stack"><GrammarWorkbook key={selectedLesson.id} lessonId={selectedLesson.id} /></section>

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
