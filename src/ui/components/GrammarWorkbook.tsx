import { useMemo, useState } from 'react';
import { getGrammarWorkbook, normalizeWorkbookAnswer } from '@core/grammar-workbook';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { title: 'Topic practice', choice: 'Choose the correct form', write: 'Fill in the gap', order: 'Put the words in order', correct: 'Correct the sentence', check: 'Check answer', right: 'Correct', wrong: 'Review the sentence', next: 'Next exercise', done: 'Practice complete', again: 'Practise again', answer: 'Your answer' },
  ru: { title: 'Практика по теме', choice: 'Выберите форму', write: 'Заполните пропуск', order: 'Соберите предложение', correct: 'Исправьте предложение', check: 'Проверить', right: 'Верно', wrong: 'Проверьте предложение', next: 'Следующее упражнение', done: 'Практика завершена', again: 'Повторить', answer: 'Ваш ответ' },
  uk: { title: 'Практика з теми', choice: 'Оберіть форму', write: 'Заповніть пропуск', order: 'Складіть речення', correct: 'Виправте речення', check: 'Перевірити', right: 'Правильно', wrong: 'Перевірте речення', next: 'Наступна вправа', done: 'Практику завершено', again: 'Повторити', answer: 'Ваша відповідь' },
} as const;
function shuffled(length: number, seed: string) {
  const values = Array.from({ length }, (_, i) => i);
  let n = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 17);
  for (let i = length - 1; i > 0; i--) {
    n = (n * 1664525 + 1013904223) >>> 0;
    const j = n % (i + 1);
    [values[i], values[j]] = [values[j]!, values[i]!];
  }
  if (length > 1 && values.every((value, index) => value === index)) values.reverse();
  return values;
}
export function GrammarWorkbook({ lessonId }: { lessonId: string }) {
  const { language } = useI18n();
  const t = copy[language];
  const items = useMemo(() => getGrammarWorkbook(lessonId), [lessonId]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [tokens, setTokens] = useState<number[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [checked, setChecked] = useState(false);
  const item = items[index];
  function advance() {
    setIndex(i => i + 1); setAnswer(''); setTokens([]); setChecked(false);
  }
  function reset() {
    setIndex(0); setAnswer(''); setTokens([]); setResults([]); setChecked(false);
  }
  if (index >= items.length) return <section className="stack workbook">
    <h3>{t.done} · {results.filter(Boolean).length} / {items.length}</h3>
    <button type="button" className="btn" onClick={reset}>{t.again}</button>
  </section>;
  if (!item) return null;
  const words = item.sentence.split(/\s+/);
  const order = shuffled(words.length, item.id);
  const options = shuffled(item.options.length, item.id);
  const value = item.kind === 'order' ? tokens.map(i => words[i]).join(' ') : answer;
  const isRight = normalizeWorkbookAnswer(value) === normalizeWorkbookAnswer(item.answer);
  return <section className="stack workbook">
    <div className="row-between"><h3>{t.title}</h3><span className="status-pill">{index + 1} / {items.length}</span></div>
    <div className="lesson-progress" role="progressbar" aria-valuenow={index} aria-valuemin={0} aria-valuemax={items.length}>
      <span style={{ width: (index / items.length * 100) + '%' }} />
    </div>
    <strong>{t[item.kind]}</strong>
    {item.cue && item.kind !== 'order' && <p className="muted">
      {item.form === 'positive' ? language === 'ru' ? 'Утверждение' : language === 'uk' ? 'Ствердження' : 'Affirmative'
        : item.form === 'negative' ? language === 'ru' ? 'Отрицание' : language === 'uk' ? 'Заперечення' : 'Negative'
          : language === 'ru' ? 'Вопрос' : language === 'uk' ? 'Питання' : 'Question'} · {item.cue}
    </p>}
    {item.prompt && <p className="lesson-passage">{item.prompt}</p>}
    {item.kind === 'choice' ? <div className="course-options">
      {options.map(i => <button type="button" className={'course-option ' + (answer === item.options[i] ? 'selected' : '')}
        aria-pressed={answer === item.options[i]} disabled={checked} key={i} onClick={() => setAnswer(item.options[i] ?? '')}>{item.options[i]}</button>)}
    </div> : item.kind === 'order' ? <>
      <div className="lesson-token-row">{tokens.map(i => <button className="btn" type="button" key={i} disabled={checked}
        onClick={() => setTokens(current => current.filter(n => n !== i))}>{words[i]}</button>)}</div>
      <div className="lesson-token-row">{order.map(i => <button className="btn" type="button" key={i} disabled={tokens.includes(i) || checked}
        onClick={() => setTokens(current => [...current, i])}>{words[i]}</button>)}</div>
    </> : <input className="input" aria-label={t.answer} value={answer} disabled={checked} onChange={event => setAnswer(event.target.value)} />}
    {checked && <p role="status">{isRight ? t.right : t.wrong} · {item.sentence}</p>}
    {checked ? <button type="button" className="btn btn-primary" onClick={advance}>{t.next}</button>
      : <button type="button" className="btn btn-primary" disabled={!value.trim() || (item.kind === 'order' && tokens.length !== words.length)}
        onClick={() => { setChecked(true); setResults(current => [...current, isRight]); }}>{t.check}</button>}
  </section>;
}
