import { useMemo, useState } from 'react';
import { ArrowLeft, Headphones, Mic, PenLine, Volume2 } from 'lucide-react';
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
import { normalizeEnglish } from '@core/index';

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function TextbookScreen() {
  const { setRoute, settings, selectedGrammarLessonId, setSelectedGrammarLessonId } = useApp();
  const { language } = useI18n();
  const copy = getCourseCopy(language);
  const initialLesson = getGrammarLesson(selectedGrammarLessonId ?? '');
  const [level, setLevel] = useState<CefrLevel>(initialLesson?.level ?? 'A1');
  const [writing, setWriting] = useState('');
  const [writeChecked, setWriteChecked] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [micUnsupported, setMicUnsupported] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [lessonTab, setLessonTab] = useState<'theory' | 'practice'>('theory');

  const lessons = useMemo(() => GRAMMAR_LESSONS.filter((lesson) => lesson.level === level), [level]);
  const selectedLesson = getGrammarLesson(selectedGrammarLessonId ?? '') ?? lessons[0];
  const guide = selectedLesson ? getGrammarGuide(selectedLesson.id) : undefined;
  const audioAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const readerTabs =
    language === 'ru'
      ? {
          theory: 'Теория',
          practice: 'Практика',
          check: 'Проверить',
          reveal: 'Показать пример',
          clear: 'Очистить',
          matched: 'Отлично! Совпадает с образцом.',
          keepTrying: 'Сравните ваш вариант с образцом:',
          micBtn: 'Проверить голосом',
          listening: 'Слушаю…',
          heard: 'Распознано:',
          noMic: 'Распознавание речи не поддерживается браузером — просто повторите фразу вслух.',
        }
      : language === 'uk'
      ? {
          theory: 'Теорія',
          practice: 'Практика',
          check: 'Перевірити',
          reveal: 'Показати приклад',
          clear: 'Очистити',
          matched: 'Чудово! Збігається зі зразком.',
          keepTrying: 'Порівняйте свій варіант зі зразком:',
          micBtn: 'Перевірити голосом',
          listening: 'Слухаю…',
          heard: 'Розпізнано:',
          noMic: 'Розпізнавання мовлення не підтримується браузером — просто повторіть фразу вголос.',
        }
      : {
          theory: 'Theory',
          practice: 'Practice',
          check: 'Check',
          reveal: 'Show example',
          clear: 'Clear',
          matched: 'Great! Matches the example.',
          keepTrying: 'Compare your sentence with the example:',
          micBtn: 'Check with mic',
          listening: 'Listening…',
          heard: 'You said:',
          noMic: 'Speech recognition is unavailable in this browser — say it aloud and compare.',
        };

  const chooseLesson = (id: string) => {
    setSelectedGrammarLessonId(id);
    setWriting('');
    setWriteChecked(false);
    setHeardText('');
    setMicUnsupported(false);
    setLessonTab('theory');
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

  const checkSpeech = () => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setMicUnsupported(true);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = settings.accent === 'uk' ? 'en-GB' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setHeardText('');
      setMicUnsupported(false);
      setMicBusy(true);
      rec.onresult = (event) => {
        setHeardText(event.results?.[0]?.[0]?.transcript ?? '');
      };
      rec.onerror = () => setMicBusy(false);
      rec.onend = () => setMicBusy(false);
      rec.start();
    } catch {
      setMicBusy(false);
      setMicUnsupported(true);
    }
  };

  return (
    <div className="stack lg-page-calm textbook-screen">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{copy.textbookTitle}</h1>
          <p className="page-subtitle">{copy.textbookDescription}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRoute('course')}>
          <ArrowLeft size={16} />
          <span>{copy.backToCourse}</span>
        </button>
      </header>

      {/* Clean CEFR level pill bar */}
      <div className="lg-level-strip lg-enter lg-enter-1" role="tablist" aria-label={copy.levelFilter}>
        {CEFR_LEVELS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={level === item}
            className={`lg-level-chip ${level === item ? 'active' : ''}`}
            onClick={() => changeLevel(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="textbook-layout lg-enter lg-enter-2">
        <aside className="card textbook-index" style={{ padding: 14 }}>
          <label className="field-group textbook-mobile-topic">
            <span className="field-label">{copy.chooseLesson}</span>
            <select
              className="select"
              value={selectedLesson?.id ?? ''}
              onChange={(event) => chooseLesson(event.target.value)}
            >
              {lessons.map((lesson) => (
                <option value={lesson.id} key={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
          </label>
          <nav className="textbook-topic-list" aria-label={copy.chooseLesson}>
            {lessons.length === 0 ? <p className="meta-inline">{copy.noLessons}</p> : null}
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
          <article className="stack textbook-content" style={{ gap: 16 }}>
            <section className="card stack" style={{ padding: 'clamp(20px, 3.5vw, 30px)', gap: 18 }}>
              <div className="stack" style={{ gap: 6 }}>
                <span className="meta-inline" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                  {selectedLesson.level}
                </span>
                <h2
                  className="lg-hero-title"
                  style={{ fontSize: 'clamp(1.3rem, 2.8vw, 1.75rem)', margin: 0 }}
                >
                  {selectedLesson.title}
                </h2>
              </div>

              <div className="lg-tab-bar" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonTab === 'theory'}
                  className={`lg-tab-btn ${lessonTab === 'theory' ? 'active' : ''}`}
                  onClick={() => setLessonTab('theory')}
                >
                  {readerTabs.theory}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lessonTab === 'practice'}
                  className={`lg-tab-btn ${lessonTab === 'practice' ? 'active' : ''}`}
                  onClick={() => setLessonTab('practice')}
                >
                  {readerTabs.practice}
                </button>
              </div>

              {lessonTab === 'theory' ? (
                <div className="lg-reader-article lg-enter">
                  <h3>{copy.explanation}</h3>
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                    {getGrammarExplanation(selectedLesson.id, language)}
                  </p>
                  {getTenseNote(selectedLesson.id, language) && (
                    <p style={{ color: 'var(--text-secondary)', margin: '10px 0 0' }}>
                      {getTenseNote(selectedLesson.id, language)}
                    </p>
                  )}

                  {guide && (
                    <>
                      <h3>
                        {language === 'ru' ? 'Формулы' : language === 'uk' ? 'Формули' : 'Forms'}
                      </h3>
                      {guide.formulas.map((formula) => (
                        <div className="lg-formula-pill" key={formula}>
                          {formula}
                        </div>
                      ))}
                      {guide.signals && (
                        <p className="meta-inline" style={{ marginTop: 8 }}>
                          {language === 'ru'
                            ? 'Маркеры времени'
                            : language === 'uk'
                            ? 'Маркери часу'
                            : 'Time expressions'}{' '}
                          · {guide.signals}
                        </p>
                      )}
                    </>
                  )}

                  <h3>{copy.example}</h3>
                  {getGrammarExamples(selectedLesson.id).map((example) => (
                    <blockquote key={example}>{example}</blockquote>
                  ))}

                  {getGrammarErrors(selectedLesson.id).length > 0 && (
                    <details className="grammar-errors" style={{ marginTop: 14 }}>
                      <summary>
                        {language === 'ru'
                          ? 'Типичные ошибки'
                          : language === 'uk'
                          ? 'Типові помилки'
                          : 'Common errors'}
                      </summary>
                      {getGrammarErrors(selectedLesson.id).map((pair) => (
                        <p key={pair.correct}>
                          <del>{pair.incorrect}</del> → <strong>{pair.correct}</strong>
                        </p>
                      ))}
                    </details>
                  )}

                  <div className="row" style={{ marginTop: 22, gap: 10, flexWrap: 'wrap' }}>
                    {audioAvailable && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void playExample()}
                        disabled={audioBusy}
                      >
                        <Volume2 size={15} />
                        <span>{copy.playExample}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setLessonTab('practice')}
                    >
                      {readerTabs.practice}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="stack lg-enter" style={{ gap: 22 }}>
                  <GrammarWorkbook key={selectedLesson.id} lessonId={selectedLesson.id} />

                  <div className="lg-inset-group">
                    <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div className="lg-row-lead">
                        <span className="lg-icon-badge lg-icon-sm blue">
                          <Headphones size={15} />
                        </span>
                        <div className="lg-row-text">
                          <span className="lg-row-title">{copy.listening}</span>
                          <span className="lg-row-sub">{selectedLesson.example}</span>
                        </div>
                      </div>
                      {audioAvailable && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void playExample()}
                          disabled={audioBusy}
                        >
                          <Volume2 size={14} />
                          <span>{copy.playExample}</span>
                        </button>
                      )}
                    </div>

                    <div className="lg-inset-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                      <div className="lg-row-lead">
                        <span className="lg-icon-badge lg-icon-sm teal">
                          <PenLine size={15} />
                        </span>
                        <span className="lg-row-title">{copy.writingPrompt}</span>
                      </div>
                      <textarea
                        className="textarea"
                        value={writing}
                        onChange={(event) => {
                          setWriting(event.target.value);
                          setWriteChecked(false);
                        }}
                        placeholder={copy.writingHint}
                        rows={2}
                      />
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!writing.trim()}
                          onClick={() => setWriteChecked(true)}
                        >
                          {readerTabs.check}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setWriteChecked(true)}
                        >
                          {readerTabs.reveal}
                        </button>
                        {writing && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setWriting('');
                              setWriteChecked(false);
                            }}
                          >
                            {readerTabs.clear}
                          </button>
                        )}
                      </div>
                      {writeChecked && (
                        <div className="lg-word-example" role="status">
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>
                            {writing.trim() &&
                            normalizeEnglish(writing) === normalizeEnglish(selectedLesson.example)
                              ? readerTabs.matched
                              : readerTabs.keepTrying}
                          </div>
                          <div>{selectedLesson.example}</div>
                        </div>
                      )}
                    </div>

                    <div className="lg-inset-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                      <div className="lg-row-lead">
                        <span className="lg-icon-badge lg-icon-sm amber">
                          <Mic size={15} />
                        </span>
                        <div className="lg-row-text">
                          <span className="lg-row-title">{copy.speakingPrompt}</span>
                          <span className="lg-row-sub">{selectedLesson.example}</span>
                        </div>
                      </div>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        {audioAvailable && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void playExample()}
                            disabled={audioBusy}
                          >
                            <Volume2 size={14} />
                            <span>{copy.playExample}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={micBusy}
                          onClick={checkSpeech}
                        >
                          <Mic size={14} />
                          <span>{micBusy ? readerTabs.listening : readerTabs.micBtn}</span>
                        </button>
                      </div>
                      {heardText && (
                        <p className="meta-inline" role="status">
                          {readerTabs.heard} <strong>{heardText}</strong>
                        </p>
                      )}
                      {micUnsupported && <p className="meta-inline">{readerTabs.noMic}</p>}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </article>
        ) : null}
      </div>
    </div>
  );
}
