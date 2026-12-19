import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Flame, Layers, Mic, Volume2 } from 'lucide-react';
import { getGrammarLesson, gradeGrammarAnswer, type CourseUnit } from '@core/curriculum';
import { getCourseLessonMaterial, gradeCourseCheck, type CourseCheckQuestion } from '@core/course-materials';
import { normalizeEnglish } from '@core/index';
import { getGrammarExplanation } from '@core/grammar-explanations';
import { buildCourseUnitVocabRecords } from '@core/starter-packs';
import { completeCourseUnit, getCourseCheckpoint, saveCourseCheckpoint } from '@app/course-progress';
import { speakEnglish } from '@app/speech';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getGrammarGuide } from '@core/grammar-workbook';
import { GrammarWorkbook } from '@ui/components/GrammarWorkbook';
import { getTenseNote } from '@core/tense-notes';
import { toLocalDateKey } from '@core/streak';

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const labels = {
  en: {
    back: 'Course path',
    theory: 'Grammar',
    words: 'Vocabulary',
    listen: 'Listening',
    read: 'Reading',
    write: 'Writing',
    speak: 'Speaking',
    check: 'Check answer',
    retry: 'Try again',
    next: 'Continue',
    finish: 'Finish lesson',
    done: 'Lesson completed!',
    savedWords: 'words added to your dictionary',
    streakUpdated: 'Counted toward streak & daily goal',
    practiceWords: 'Practice words now',
    writeTask: 'Write the example sentence from memory, then check it.',
    reveal: 'Show answer',
    speakTask: 'Say the sentence aloud and compare with the audio.',
    record: 'Check with microphone',
    listeningMic: 'Listening…',
    heard: 'You said:',
    micUnsupported: 'Voice check is not supported in this browser — say it aloud and mark complete.',
    practiced: 'I practised aloud',
    error: 'Could not save progress. Try again.',
    correct: 'Correct!',
    incorrect: 'Not quite — try again',
    listenTask: 'Listen carefully, then choose the right answer.',
    orderTitle: 'Build the sentence',
    alphabetTitle: 'English alphabet',
    alphabetPrompt: 'Which letter is called “bee”?',
    alphabetHint: 'B is pronounced “bee”.',
    wordCheckTitle: 'Quick word check',
    pickTranslation: 'Choose the right meaning for',
  },
  ru: {
    back: 'План курса',
    theory: 'Грамматика',
    words: 'Слова',
    listen: 'Аудирование',
    read: 'Чтение',
    write: 'Письмо',
    speak: 'Говорение',
    check: 'Проверить',
    retry: 'Попробовать снова',
    next: 'Далее',
    finish: 'Завершить урок',
    done: 'Урок завершён!',
    savedWords: 'слов добавлено в словарь для повторения',
    streakUpdated: 'Засчитано в серию и дневную цель',
    practiceWords: 'Повторить слова сейчас',
    writeTask: 'Напишите пример по памяти и проверьте. Можно подсмотреть образец.',
    reveal: 'Показать ответ',
    speakTask: 'Произнесите фразу вслух и сравните с озвучкой.',
    record: 'Проверить через микрофон',
    listeningMic: 'Слушаю…',
    heard: 'Распознано:',
    micUnsupported: 'Браузер не поддерживает проверку голоса — произнесите вслух и отметьте.',
    practiced: 'Я произнёс(ла) вслух',
    error: 'Не удалось сохранить прогресс. Повторите попытку.',
    correct: 'Верно!',
    incorrect: 'Не совсем — попробуйте ещё раз',
    listenTask: 'Прослушайте фразу и выберите правильный ответ.',
    orderTitle: 'Соберите предложение',
    alphabetTitle: 'Английский алфавит',
    alphabetPrompt: 'Какая буква произносится как «би» (bee)?',
    alphabetHint: 'Буква B произносится как «би» (bee).',
    wordCheckTitle: 'Проверка всех слов урока',
    pickTranslation: 'Выберите перевод для слова',
  },
  uk: {
    back: 'План курсу',
    theory: 'Граматика',
    words: 'Слова',
    listen: 'Аудіювання',
    read: 'Читання',
    write: 'Письмо',
    speak: 'Говоріння',
    check: 'Перевірити',
    retry: 'Спробувати ще раз',
    next: 'Далі',
    finish: 'Завершити урок',
    done: 'Урок завершено!',
    savedWords: 'слів додано до словника для повторення',
    streakUpdated: 'Зараховано до серії та денної цілі',
    practiceWords: 'Повторити слова зараз',
    writeTask: 'Напишіть приклад з пам’яті та перевірте. Можна підглянути зразок.',
    reveal: 'Показати відповідь',
    speakTask: 'Промовте фразу вголос і порівняйте з озвученням.',
    record: 'Перевірити через мікрофон',
    listeningMic: 'Слухаю…',
    heard: 'Розпізнано:',
    micUnsupported: 'Браузер не підтримує перевірку голосу — промовте вголос і позначте.',
    practiced: 'Я промовив/промовила вголос',
    error: 'Не вдалося зберегти прогрес. Спробуйте ще раз.',
    correct: 'Правильно!',
    incorrect: 'Не зовсім — спробуйте ще раз',
    listenTask: 'Прослухайте фразу й оберіть правильну відповідь.',
    orderTitle: 'Складіть речення',
    alphabetTitle: 'Англійська абетка',
    alphabetPrompt: 'Яка літера вимовляється як «бі» (bee)?',
    alphabetHint: 'Літера B вимовляється як «бі» (bee).',
    wordCheckTitle: 'Перевірка всіх слів уроку',
    pickTranslation: 'Оберіть переклад для слова',
  },
} as const;

function orderedOptions(seed: string) {
  const offset = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3;
  return [0, 1, 2].map((index) => (index + offset) % 3);
}

function similarityRatio(a: string, b: string): number {
  const wordsA = normalizeEnglish(a).split(/\s+/).filter(Boolean);
  const wordsB = normalizeEnglish(b).split(/\s+/).filter(Boolean);
  if (wordsB.length === 0) return 0;
  const setA = new Set(wordsA);
  const matched = wordsB.filter((w) => setA.has(w)).length;
  return matched / wordsB.length;
}

export function CourseLessonRunner({
  unit,
  onBack,
  onComplete,
}: {
  unit: CourseUnit;
  onBack: () => void;
  onComplete: () => void;
}) {
  const { language } = useI18n();
  const { settings, services, refreshData, setRoute, setRequestedStudyMode } = useApp();
  const t = labels[language];
  const material = getCourseLessonMaterial(unit.id);
  const grammar = unit.lessonIds.flatMap((id) => {
    const lesson = getGrammarLesson(id);
    return lesson ? [lesson] : [];
  });

  const [step, setStep] = useState(0);
  const [restored, setRestored] = useState(false);
  const [checkpointError, setCheckpointError] = useState(false);
  const [retryCheckpoint, setRetryCheckpoint] = useState(0);
  const [retryLoad, setRetryLoad] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [writing, setWriting] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [practiced, setPracticed] = useState(false);
  const [error, setError] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [tokens, setTokens] = useState<number[]>([]);

  // Quiz ALL 3 words in the lesson sequentially
  const [wordQuizIdx, setWordQuizIdx] = useState(0);
  const [correctChecks, setCorrectChecks] = useState(0);
  const [totalChecks, setTotalChecks] = useState(0);
  const [savedVocabCount, setSavedVocabCount] = useState(0);
  const [elapsedSecFinal, setElapsedSecFinal] = useState(0);

  // Optional SpeechRecognition feedback
  const [micListening, setMicListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [micUnsupported, setMicUnsupported] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const introCount = unit.id === 'a1-starting-from-zero' ? 1 : 0;
  const lessonStep = step - introCount;
  const alphabetIntro = introCount === 1 && step === 0;
  const total = introCount + grammar.length * 2 + 5;

  useEffect(() => {
    let active = true;
    void getCourseCheckpoint(unit.id)
      .then((checkpoint) => {
        if (!active) return;
        if (checkpoint && checkpoint.step < total) setStep(checkpoint.step);
        setCheckpointError(false);
        setRestored(true);
      })
      .catch(() => {
        if (active) setCheckpointError(true);
      });
    return () => {
      active = false;
    };
  }, [unit.id, total, retryLoad]);

  useEffect(() => {
    if (!restored || finished) return;
    let active = true;
    void saveCourseCheckpoint(unit.id, step)
      .then(() => {
        if (active) {
          setCheckpointError(false);
          if (step > 0) refreshData();
        }
      })
      .catch(() => {
        if (active) setCheckpointError(true);
      });
    return () => {
      active = false;
    };
  }, [restored, finished, unit.id, step, retryCheckpoint, refreshData]);

  const grammarLesson =
    lessonStep >= 0 && lessonStep < grammar.length * 2 && lessonStep % 2 === 0
      ? grammar[Math.floor(lessonStep / 2)]
      : undefined;
  const orderingLesson =
    lessonStep >= 0 && lessonStep < grammar.length * 2 && lessonStep % 2 === 1
      ? grammar[Math.floor(lessonStep / 2)]
      : undefined;
  const activity = lessonStep - grammar.length * 2;
  const orderWords = orderingLesson?.example.split(/\s+/) ?? [];
  const orderCorrect =
    normalizeEnglish(tokens.map((index) => orderWords[index] ?? '').join(' ')) ===
    normalizeEnglish(orderingLesson?.example ?? '');

  // Build question for ALL 3 lesson words
  const wordQuestion: CourseCheckQuestion | undefined = material
    ? (() => {
        const target = material.vocabulary[wordQuizIdx] ?? material.vocabulary[0];
        const options = material.vocabulary.map((word) =>
          language === 'uk' ? word.uk : language === 'ru' ? word.ru : word.example
        ) as [string, string, string];
        return {
          id: `vocabulary-${wordQuizIdx}`,
          prompt: `${t.pickTranslation}: “${target.english}”`,
          options,
          answerIndex: wordQuizIdx as 0 | 1 | 2,
          explanation: target.example,
        };
      })()
    : undefined;

  const alphabetQuestion: CourseCheckQuestion = {
    id: 'alphabet',
    prompt: t.alphabetPrompt,
    options: ['A', 'B', 'D'],
    answerIndex: 1,
    explanation: t.alphabetHint,
  };

  const question = alphabetIntro
    ? alphabetQuestion
    : activity === 0
    ? wordQuestion
    : activity === 1
    ? material?.listeningCheck
    : activity === 2
    ? material?.readingCheck
    : undefined;

  const options = grammarLesson?.options ?? question?.options;
  const result =
    checked && selected !== null
      ? grammarLesson
        ? gradeGrammarAnswer(grammarLesson.id, selected)
        : question
        ? gradeCourseCheck(question, selected)
        : undefined
      : undefined;

  const example = grammar[0]?.example ?? material?.readingText ?? '';
  const writeMatch = similarityRatio(writing, example);
  const writePassed = writeMatch >= 0.85 || normalizeEnglish(writing) === normalizeEnglish(example);

  const speak = async (text: string) => {
    setAudioError(false);
    try {
      await speakEnglish(text, settings.accent);
    } catch {
      setAudioError(true);
    }
  };

  const startMicCheck = () => {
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
      setTranscript('');
      setMicUnsupported(false);
      setMicListening(true);
      rec.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript ?? '';
        setTranscript(text);
        if (similarityRatio(text, example) >= 0.5) {
          setPracticed(true);
        }
      };
      rec.onerror = () => setMicListening(false);
      rec.onend = () => setMicListening(false);
      rec.start();
    } catch {
      setMicListening(false);
      setMicUnsupported(true);
    }
  };

  const handleCheck = () => {
    setChecked(true);
    if (grammarLesson && selected !== null) {
      const r = gradeGrammarAnswer(grammarLesson.id, selected);
      if (r) {
        setTotalChecks((c) => c + 1);
        if (r.isCorrect) setCorrectChecks((c) => c + 1);
      }
    } else if (question && selected !== null) {
      const r = gradeCourseCheck(question, selected);
      if (r) {
        setTotalChecks((c) => c + 1);
        if (r.isCorrect) setCorrectChecks((c) => c + 1);
      }
    } else if (orderingLesson) {
      setTotalChecks((c) => c + 1);
      if (orderCorrect) setCorrectChecks((c) => c + 1);
    }
  };

  const next = () => {
    if (activity === 0 && material && wordQuizIdx < material.vocabulary.length - 1) {
      setWordQuizIdx((i) => i + 1);
      setSelected(null);
      setChecked(false);
      return;
    }
    setStep((value) => value + 1);
    setWordQuizIdx(0);
    setSelected(null);
    setChecked(false);
    setTokens([]);
    setAudioError(false);
  };

  const finish = async () => {
    setSaving(true);
    setError(false);
    try {
      const nowIso = new Date().toISOString();
      const elapsedSeconds = Math.max(30, Math.round((Date.now() - startedAtRef.current) / 1000));
      setElapsedSecFinal(elapsedSeconds);

      await completeCourseUnit(unit.id);

      let insertedVocab = 0;
      if (services.storage) {
        // 1. Save lesson vocabulary automatically into the user's SRS dictionary
        const records = buildCourseUnitVocabRecords(unit.id, unit.level, language, nowIso);
        if (records) {
          const existingDeck = await services.storage.getDeck(records.deck.id);
          if (!existingDeck) {
            await services.storage.saveDeck(records.deck);
          }
          const res = await services.storage.bulkUpsertEntries(records.entries);
          insertedVocab = res.insertedCount;
          setSavedVocabCount(res.insertedCount > 0 ? res.insertedCount : records.entries.length);
        }

        // 2. Record real StudySession & DailyProgress so Streak, GoalRing, and Stats update immediately
        const itemsDone = Math.max(1, totalChecks || total);
        const correctDone = Math.max(0, Math.min(itemsDone, correctChecks || itemsDone));
        await services.storage.saveStudySession({
          id: globalThis.crypto?.randomUUID?.() ?? `course-${unit.id}-${Date.now()}`,
          mode: 'quiz_multiple_choice',
          deckId: records?.deck.id,
          startedAt: new Date(startedAtRef.current).toISOString(),
          endedAt: nowIso,
          totalItems: itemsDone,
          completedItems: itemsDone,
          correctItems: correctDone,
        });

        await services.storage.incrementDailyProgress(toLocalDateKey(new Date()), {
          reviewedCount: itemsDone,
          newLearnedCount: insertedVocab,
          correctCount: correctDone,
          studySeconds: elapsedSeconds,
        });
      }

      refreshData();
      setFinished(true);
      onComplete();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  if (!material || grammar.length === 0) return <p role="alert">{t.error}</p>;

  if (!restored && checkpointError) {
    return (
      <div className="notice-banner warning" role="alert">
        <p>{t.error}</p>
        <button type="button" className="btn" onClick={() => setRetryLoad((value) => value + 1)}>
          {t.retry}
        </button>
        <button type="button" className="btn" onClick={onBack}>
          {t.back}
        </button>
      </div>
    );
  }

  if (!restored) {
    return (
      <div className="screen-loading" role="status">
        <span />
      </div>
    );
  }

  if (finished) {
    const mins = Math.max(1, Math.round(elapsedSecFinal / 60));
    return (
      <section className="card stack lg-page-calm" style={{ alignItems: 'flex-start', padding: 'clamp(22px, 4vw, 34px)' }}>
        <span className="lg-icon-badge lg-icon-lg emerald">
          <Check size={24} />
        </span>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title">{t.done}</h1>
          <p className="page-subtitle">{unit.title}</p>
        </div>

        <div className="lg-inset-group" style={{ width: '100%' }}>
          <div className="lg-inset-row">
            <span className="lg-row-lead">
              <span className="lg-icon-badge lg-icon-sm amber">
                <Flame size={15} />
              </span>
              <span className="lg-row-title">{t.streakUpdated}</span>
            </span>
            <span className="status-pill success">{mins} min</span>
          </div>
          {savedVocabCount > 0 && (
            <div className="lg-inset-row">
              <span className="lg-row-lead">
                <span className="lg-icon-badge lg-icon-sm blue">
                  <Layers size={15} />
                </span>
                <span className="lg-row-title">
                  +{savedVocabCount} {t.savedWords}
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setRequestedStudyMode('flashcards');
              setRoute('study');
            }}
          >
            {t.practiceWords}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            {t.back}
          </button>
        </div>
      </section>
    );
  }

  const title = alphabetIntro
    ? t.alphabetTitle
    : grammarLesson
    ? t.theory
    : orderingLesson
    ? t.orderTitle
    : [t.words, t.listen, t.read, t.write, t.speak][activity];

  return (
    <div className="stack lg-page-calm lesson-runner">
      <button type="button" className="lesson-back" onClick={onBack}>
        <ArrowLeft size={16} />
        {t.back}
      </button>

      <header className="stack" style={{ gap: 8 }}>
        <span className="meta-inline tabular-nums">
          {unit.level} · {step + 1} / {total}
        </span>
        <div
          className="lesson-progress"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={0}
          aria-valuemax={total}
        >
          <span style={{ width: `${(step / total) * 100}%` }} />
        </div>
        <h1 className="page-title">{unit.title}</h1>
      </header>

      {checkpointError && (
        <div className="notice-banner warning" role="alert">
          <p>{t.error}</p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setRetryCheckpoint((value) => value + 1)}
          >
            {t.retry}
          </button>
        </div>
      )}

      <section className="card stack" style={{ gap: 14 }}>
        <div className="row-between">
          <h2 className="section-title">{title}</h2>
          {activity === 0 && material && (
            <span className="status-pill">
              {wordQuizIdx + 1} / {material.vocabulary.length}
            </span>
          )}
        </div>

        {alphabetIntro && (
          <>
            <p style={{ fontSize: '1.08rem', letterSpacing: '0.08em', lineHeight: 1.7 }}>
              A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() =>
                void speak('A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z')
              }
            >
              <Volume2 size={17} />
              <span>{t.listen}</span>
            </button>
          </>
        )}

        {grammarLesson && (
          <>
            <h3 style={{ margin: 0 }}>{grammarLesson.title}</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              {getGrammarExplanation(grammarLesson.id, language)}
            </p>
            {getTenseNote(grammarLesson.id, language) && (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                {getTenseNote(grammarLesson.id, language)}
              </p>
            )}
            {getGrammarGuide(grammarLesson.id)?.formulas.map((formula) => (
              <div className="lg-formula-pill" key={formula}>
                {formula}
              </div>
            ))}
            <blockquote>{grammarLesson.example}</blockquote>
            <p className="textbook-prompt">{grammarLesson.prompt}</p>
          </>
        )}

        {orderingLesson && (
          <>
            <p className="lesson-passage">{orderingLesson.title}</p>
            <div className="lesson-token-row" aria-label={t.orderTitle}>
              {tokens.map((index) => (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  key={index}
                  disabled={checked}
                  onClick={() => setTokens((current) => current.filter((item) => item !== index))}
                >
                  {orderWords[index]}
                </button>
              ))}
            </div>
            <div className="lesson-token-row">
              {orderWords
                .map((word, index) => ({ word, index }))
                .reverse()
                .map(({ word, index }) => (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    key={index}
                    disabled={tokens.includes(index) || checked}
                    onClick={() => setTokens((current) => [...current, index])}
                  >
                    {word}
                  </button>
                ))}
            </div>
            {checked && (
              <p role="status" className="textbook-feedback">
                <strong>{orderCorrect ? t.correct : t.incorrect}</strong>
                {!orderCorrect ? ` · ${orderingLesson.example}` : ''}
              </p>
            )}
          </>
        )}

        {activity === 0 && (
          <>
            <div className="lg-inset-group">
              {material.vocabulary.map((word, i) => (
                <div
                  key={word.english}
                  className="lg-inset-row"
                  style={{
                    background: i === wordQuizIdx ? 'var(--accent-primary-soft)' : undefined,
                  }}
                >
                  <div className="lg-row-text">
                    <span className="lg-row-title">{word.english}</span>
                    <span className="lg-row-sub">
                      {language === 'uk' ? word.uk : language === 'ru' ? word.ru : word.example}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={word.english}
                    onClick={() => void speak(word.example)}
                  >
                    <Volume2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {activity === 1 && (
          <>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t.listenTask}</p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => void speak(material.listeningText)}
            >
              <Volume2 size={17} />
              <span>{t.listen}</span>
            </button>
          </>
        )}

        {activity === 2 && <p className="lesson-passage">{material.readingText}</p>}

        {question && <p className="textbook-prompt">{question.prompt}</p>}

        {options && (
          <div className="course-options">
            {(question ? orderedOptions(unit.id + question.id) : [0, 1, 2]).map((index) => (
              <button
                type="button"
                key={index}
                className={`course-option ${selected === index ? 'selected' : ''}`}
                aria-pressed={selected === index}
                disabled={checked}
                onClick={() => setSelected(index)}
              >
                {options[index]}
              </button>
            ))}
          </div>
        )}

        {result && (
          <p role="status" className="textbook-feedback">
            <strong>{result.isCorrect ? t.correct : t.incorrect}</strong>{' '}
            {'feedback' in result ? result.feedback : result.explanation}
          </p>
        )}

        {activity === 3 && (
          <>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t.writeTask}</p>
            <textarea
              className="textarea"
              value={writing}
              onChange={(event) => setWriting(event.target.value)}
              rows={3}
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!writing.trim()}
                onClick={() => setRevealed(true)}
              >
                {t.check}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRevealed(true)}
              >
                {t.reveal}
              </button>
            </div>
            {revealed && (
              <div className="stack" style={{ gap: 6 }}>
                <p role="status" style={{ margin: 0 }}>
                  <strong>{writePassed ? t.correct : `${Math.round(writeMatch * 100)}%`}</strong>
                </p>
                <blockquote>{example}</blockquote>
              </div>
            )}
          </>
        )}

        {activity === 4 && (
          <>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t.speakTask}</p>
            <blockquote>{example}</blockquote>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void speak(example)}>
                <Volume2 size={16} />
                <span>{t.listen}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={micListening}
                onClick={startMicCheck}
              >
                <Mic size={16} />
                <span>{micListening ? t.listeningMic : t.record}</span>
              </button>
            </div>
            {transcript && (
              <p className="meta-inline" role="status">
                {t.heard} <strong>{transcript}</strong>
              </p>
            )}
            {micUnsupported && <p className="meta-inline">{t.micUnsupported}</p>}
            <label className="row" style={{ gap: 8, cursor: 'pointer', marginTop: 4 }}>
              <input
                type="checkbox"
                checked={practiced}
                onChange={(event) => setPracticed(event.target.checked)}
              />
              <span>{t.practiced}</span>
            </label>
          </>
        )}

        {audioError && (
          <p role="alert" className="meta-inline">
            {language === 'ru'
              ? 'Озвучка недоступна в этом браузере.'
              : language === 'uk'
              ? 'Озвучення недоступне в цьому браузері.'
              : 'Speech is unavailable in this browser.'}
          </p>
        )}
        {error && (
          <p role="alert" className="glass-alert warning">
            {t.error}
          </p>
        )}

        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          {orderingLesson && !checked ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={tokens.length !== orderWords.length}
              onClick={handleCheck}
            >
              {t.check}
            </button>
          ) : options && !checked ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected === null}
              onClick={handleCheck}
            >
              {t.check}
            </button>
          ) : activity === 4 ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!practiced || saving}
              onClick={() => void finish()}
            >
              {t.finish}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                (activity === 3 && !revealed) ||
                Boolean(result && !result.isCorrect) ||
                Boolean(orderingLesson && !orderCorrect)
              }
              onClick={() => {
                if (result && !result.isCorrect) return;
                next();
              }}
            >
              <span>{t.next}</span>
              <ArrowRight size={16} />
            </button>
          )}

          {result && !result.isCorrect && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setChecked(false);
                setSelected(null);
              }}
            >
              {t.retry}
            </button>
          )}

          {orderingLesson && checked && !orderCorrect && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setChecked(false);
                setTokens([]);
              }}
            >
              {t.retry}
            </button>
          )}
        </div>
      </section>

      {grammarLesson && (
        <details className="lg-disclosure">
          <summary>
            <span>
              {language === 'ru'
                ? 'Дополнительные упражнения по теме'
                : language === 'uk'
                ? 'Додаткові вправи з теми'
                : 'Extra topic exercises'}
            </span>
          </summary>
          <div className="lg-disclosure-body">
            <GrammarWorkbook key={grammarLesson.id} lessonId={grammarLesson.id} />
          </div>
        </details>
      )}
    </div>
  );
}
