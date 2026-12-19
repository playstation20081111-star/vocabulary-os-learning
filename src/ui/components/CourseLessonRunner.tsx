import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Volume2 } from 'lucide-react';
import { getGrammarLesson, gradeGrammarAnswer, type CourseUnit } from '@core/curriculum';
import { getCourseLessonMaterial, gradeCourseCheck, type CourseCheckQuestion } from '@core/course-materials';
import { normalizeEnglish } from '@core/index';
import { getGrammarExplanation } from '@core/grammar-explanations';
import { completeCourseUnit, getCourseCheckpoint, saveCourseCheckpoint } from '@app/course-progress';
import { speakEnglish } from '@app/speech';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getGrammarGuide } from '@core/grammar-workbook';
import { GrammarWorkbook } from '@ui/components/GrammarWorkbook';
import { getTenseNote } from '@core/tense-notes';

const labels = {
  en: { back: 'Course path', theory: 'Grammar', words: 'Vocabulary', listen: 'Listening', read: 'Reading', write: 'Writing', speak: 'Speaking', check: 'Check answer', next: 'Continue', finish: 'Finish lesson', done: 'Lesson completed', writeTask: 'Write the example sentence from memory, then check it.', reveal: 'Show example', speakTask: 'Say the example aloud. Compare your pronunciation with the recording, then mark your practice complete.', practiced: 'I practised aloud', error: 'Could not save progress. Try again.', correct: 'Correct', incorrect: 'Review the answer', listenTask: 'Listen, then answer the question.' },
  ru: { back: 'План курса', theory: 'Грамматика', words: 'Слова', listen: 'Аудирование', read: 'Чтение', write: 'Письмо', speak: 'Говорение', check: 'Проверить', next: 'Далее', finish: 'Завершить урок', done: 'Урок завершён', writeTask: 'Напишите пример по памяти и проверьте его.', reveal: 'Показать пример', speakTask: 'Произнесите пример вслух. Сравните произношение с озвучкой и отметьте практику.', practiced: 'Я произнёс(ла) вслух', error: 'Не удалось сохранить прогресс. Повторите попытку.', correct: 'Верно', incorrect: 'Проверьте ответ', listenTask: 'Прослушайте и ответьте на вопрос.' },
  uk: { back: 'План курсу', theory: 'Граматика', words: 'Слова', listen: 'Аудіювання', read: 'Читання', write: 'Письмо', speak: 'Говоріння', check: 'Перевірити', next: 'Далі', finish: 'Завершити урок', done: 'Урок завершено', writeTask: 'Напишіть приклад з пам’яті та перевірте його.', reveal: 'Показати приклад', speakTask: 'Промовте приклад уголос. Порівняйте вимову з озвученням і позначте практику.', practiced: 'Я промовив/промовила вголос', error: 'Не вдалося зберегти прогрес. Спробуйте ще раз.', correct: 'Правильно', incorrect: 'Перевірте відповідь', listenTask: 'Прослухайте й дайте відповідь.' },
} as const;

function orderedOptions(seed: string) {
  const offset = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3;
  return [0, 1, 2].map(index => (index + offset) % 3);
}

export function CourseLessonRunner({ unit, onBack, onComplete }: {
  unit: CourseUnit;
  onBack: () => void;
  onComplete: () => void;
}) {
  const { language } = useI18n();
  const { settings } = useApp();
  const t = labels[language];
  const material = getCourseLessonMaterial(unit.id);
  const grammar = unit.lessonIds.flatMap(id => {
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
  const introCount = unit.id === 'a1-starting-from-zero' ? 1 : 0;
  const lessonStep = step - introCount;
  const alphabetIntro = introCount === 1 && step === 0;
  const total = introCount + grammar.length * 2 + 5;
  useEffect(() => {
    let active = true;
    void getCourseCheckpoint(unit.id).then(checkpoint => {
      if (!active) return;
      if (checkpoint && checkpoint.step < total) setStep(checkpoint.step);
      setCheckpointError(false);
      setRestored(true);
    }).catch(() => {
      if (active) setCheckpointError(true);
    });
    return () => { active = false; };
  }, [unit.id, total, retryLoad]);
  useEffect(() => {
    if (!restored || finished) return;
    let active = true;
    void saveCourseCheckpoint(unit.id, step)
      .then(() => { if (active) setCheckpointError(false); })
      .catch(() => { if (active) setCheckpointError(true); });
    return () => { active = false; };
  }, [restored, finished, unit.id, step, retryCheckpoint]);
  const grammarLesson = lessonStep >= 0 && lessonStep < grammar.length * 2 && lessonStep % 2 === 0 ? grammar[Math.floor(lessonStep / 2)] : undefined;
  const orderingLesson = lessonStep >= 0 && lessonStep < grammar.length * 2 && lessonStep % 2 === 1 ? grammar[Math.floor(lessonStep / 2)] : undefined;
  const activity = lessonStep - grammar.length * 2;
  const orderWords = orderingLesson?.example.split(/\s+/) ?? [];
  const orderCorrect = normalizeEnglish(tokens.map(index => orderWords[index] ?? '').join(' ')) === normalizeEnglish(orderingLesson?.example ?? '');
  const wordQuestion: CourseCheckQuestion | undefined = material ? {
    id: 'vocabulary',
    prompt: material.vocabulary[0].english,
    options: material.vocabulary.map(word => language === 'uk' ? word.uk : language === 'ru' ? word.ru : word.example) as [string, string, string],
    answerIndex: 0,
    explanation: material.vocabulary[0].example,
  } : undefined;
  const alphabetQuestion: CourseCheckQuestion = {
    id: 'alphabet', prompt: 'Which letter is called “bee”?', options: ['A', 'B', 'D'],
    answerIndex: 1, explanation: 'B is pronounced “bee”.',
  };
  const question = alphabetIntro ? alphabetQuestion : activity === 0 ? wordQuestion : activity === 1 ? material?.listeningCheck : activity === 2 ? material?.readingCheck : undefined;
  const options = grammarLesson?.options ?? question?.options;
  const result = checked && selected !== null
    ? grammarLesson ? gradeGrammarAnswer(grammarLesson.id, selected)
      : question ? gradeCourseCheck(question, selected) : undefined
    : undefined;
  const example = grammar[0]?.example ?? material?.readingText ?? '';
  const speak = async (text: string) => {
    setAudioError(false);
    try { await speakEnglish(text, settings.accent); } catch { setAudioError(true); }
  };
  const next = () => {
    setStep(value => value + 1);
    setSelected(null);
    setChecked(false);
    setTokens([]);
    setAudioError(false);
  };
  const finish = async () => {
    setSaving(true);
    setError(false);
    try {
      await completeCourseUnit(unit.id);
      setFinished(true);
      onComplete();
    } catch { setError(true); }
    finally { setSaving(false); }
  };
  if (!material || grammar.length === 0) return <p role="alert">{t.error}</p>;
  if (!restored && checkpointError) return <div className="notice-banner warning" role="alert">
    <p>{t.error}</p>
    <button type="button" className="btn" onClick={() => setRetryLoad(value => value + 1)}>
      {language === 'ru' ? 'Повторить' : language === 'uk' ? 'Спробувати знову' : 'Retry'}
    </button>
    <button type="button" className="btn" onClick={onBack}>{t.back}</button>
  </div>;
  if (!restored) return <div className="screen-loading" role="status"><span /></div>;
  if (finished) return (
    <section className="card stack">
      <Check size={26} />
      <h1 className="page-title">{t.done}</h1>
      <button type="button" className="btn btn-primary" onClick={onBack}>{t.back}</button>
    </section>
  );
  const orderTitle = language === 'ru' ? 'Соберите предложение' : language === 'uk' ? 'Складіть речення' : 'Build the sentence';
  const title = alphabetIntro ? (language === 'ru' ? 'Английский алфавит' : language === 'uk' ? 'Англійська абетка' : 'English alphabet') : grammarLesson ? t.theory : orderingLesson ? orderTitle : [t.words, t.listen, t.read, t.write, t.speak][activity];
  return (
    <div className="stack lesson-runner">
      <button type="button" className="lesson-back" onClick={onBack}><ArrowLeft size={16} />{t.back}</button>
      <header className="stack">
        <span className="muted">{unit.level} · {step + 1} / {total}</span>
        <div className="lesson-progress" role="progressbar" aria-valuenow={step} aria-valuemin={0} aria-valuemax={total}>
          <span style={{ width: (step / total * 100) + '%' }} />
        </div>
        <h1 className="page-title">{unit.title}</h1>
      </header>
      {checkpointError && <div className="notice-banner warning" role="alert">
        <p>{t.error}</p>
        <button type="button" className="btn btn-sm" onClick={() => setRetryCheckpoint(value => value + 1)}>
          {language === 'ru' ? 'Повторить' : language === 'uk' ? 'Спробувати знову' : 'Retry'}
        </button>
      </div>}
      <section className="card stack">
        <h2 className="section-title">{title}</h2>
        {alphabetIntro && <>
          <p>A B C D E F G H I J K L M N O P Q R S T U V W X Y Z</p>
          <button type="button" className="btn" onClick={() => void speak('A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z')}><Volume2 size={17} />{t.listen}</button>
          <p className="textbook-prompt">{alphabetQuestion.prompt}</p>
        </>}
        {grammarLesson && <>
          <h3>{grammarLesson.title}</h3>
          <p>{getGrammarExplanation(grammarLesson.id, language)}</p>
          {getTenseNote(grammarLesson.id, language) && <p>{getTenseNote(grammarLesson.id, language)}</p>}
          {getGrammarGuide(grammarLesson.id)?.formulas.map(formula => <p className="grammar-formula" key={formula}>{formula}</p>)}
          <blockquote>{grammarLesson.example}</blockquote>
          <p className="textbook-prompt">{grammarLesson.prompt}</p>
        </>}
        {orderingLesson && <>
          <p className="lesson-passage">{orderingLesson.title}</p>
          <div className="lesson-token-row" aria-label={orderTitle}>
            {tokens.map(index => <button type="button" className="btn" key={index} disabled={checked}
              onClick={() => setTokens(current => current.filter(item => item !== index))}>{orderWords[index]}</button>)}
          </div>
          <div className="lesson-token-row">
            {orderWords.map((word, index) => ({ word, index })).reverse().map(({ word, index }) =>
              <button type="button" className="btn" key={index} disabled={tokens.includes(index) || checked}
                onClick={() => setTokens(current => [...current, index])}>{word}</button>
            )}
          </div>
          {checked && <p role="status">{orderCorrect ? t.correct : t.incorrect + ' · ' + orderingLesson.example}</p>}
        </>}
        {activity === 0 && <><div className="lesson-word-list">
          {material.vocabulary.map(word => <div key={word.english} className="lesson-word">
            <div><strong>{word.english}</strong><p>{language === 'uk' ? word.uk : language === 'ru' ? word.ru : word.example}</p>
              {language !== 'en' && <small>{word.example}</small>}</div>
            <button type="button" className="icon-btn" aria-label={word.english} onClick={() => void speak(word.example)}><Volume2 size={18} /></button>
          </div>)}
        </div><p className="textbook-prompt">{question?.prompt}</p></>}
        {activity === 1 && <>
          <p>{t.listenTask}</p>
          <button type="button" className="btn" onClick={() => void speak(material.listeningText)}><Volume2 size={17} />{t.listen}</button>
        </>}
        {activity === 2 && <p className="lesson-passage">{material.readingText}</p>}
        {question && <p className="textbook-prompt">{question.prompt}</p>}
        {options && <div className="course-options">
          {(question ? orderedOptions(unit.id + question.id) : [0, 1, 2]).map(index =>
            <button type="button" key={index} className={'course-option ' + (selected === index ? 'selected' : '')}
              aria-pressed={selected === index} disabled={checked}
              onClick={() => setSelected(index)}>{options[index]}</button>
          )}
        </div>}
        {result && <p role="status" className="textbook-feedback">
          <strong>{result.isCorrect ? t.correct : t.incorrect}</strong> {'feedback' in result ? result.feedback : result.explanation}
        </p>}
        {activity === 3 && <>
          <p>{t.writeTask}</p>
          <textarea className="textarea" value={writing} onChange={event => setWriting(event.target.value)} rows={4} />
          <button type="button" className="btn" disabled={!writing.trim()} onClick={() => setRevealed(true)}>{t.check}</button>
          {revealed && <><p role="status">{normalizeEnglish(writing) === normalizeEnglish(example) ? t.correct : t.incorrect}</p><blockquote>{example}</blockquote></>}
        </>}
        {activity === 4 && <>
          <p>{t.speakTask}</p><blockquote>{example}</blockquote>
          <button type="button" className="btn" onClick={() => void speak(example)}><Volume2 size={17} />{t.listen}</button>
          <label><input type="checkbox" checked={practiced} onChange={event => setPracticed(event.target.checked)} /> {t.practiced}</label>
        </>}
        {audioError && <p role="alert">{language === 'ru' ? 'Озвучка недоступна.' : language === 'uk' ? 'Озвучення недоступне.' : 'Speech is unavailable.'}</p>}
        {error && <p role="alert">{t.error}</p>}
        {orderingLesson && !checked ? (
          <button type="button" className="btn btn-primary" disabled={tokens.length !== orderWords.length} onClick={() => setChecked(true)}>{t.check}</button>
        ) : options && !checked ? (
          <button type="button" className="btn btn-primary" disabled={selected === null} onClick={() => setChecked(true)}>{t.check}</button>
        ) : activity === 4 ? (
          <button type="button" className="btn btn-primary" disabled={!practiced || saving} onClick={() => void finish()}>{t.finish}</button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={(activity === 3 && !revealed) || Boolean(result && !result.isCorrect) || Boolean(orderingLesson && !orderCorrect)} onClick={() => { if (result && !result.isCorrect) return; next(); }}>
            {t.next}<ArrowRight size={16} />
          </button>
        )}
        {result && !result.isCorrect && <button type="button" className="btn" onClick={() => { setChecked(false); setSelected(null); }}>{t.check}</button>}
        {orderingLesson && checked && !orderCorrect && <button type="button" className="btn" onClick={() => { setChecked(false); setTokens([]); }}>{t.check}</button>}
      </section>
      {grammarLesson && <details className="card course-placement">
        <summary>{language === 'ru' ? '10 упражнений по теме' : language === 'uk' ? '10 вправ з теми' : '10 topic exercises'}</summary>
        <GrammarWorkbook key={grammarLesson.id} lessonId={grammarLesson.id} />
      </details>}
    </div>
  );
}
