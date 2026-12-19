import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { OFFICIAL_EXAMS, gradeOfficialExam, officialExamChoices, type OfficialExam } from '@core/official-exams';
import { listOfficialAttempts, saveOfficialAttempt, type OfficialAttempt } from '@app/course-progress';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { title: 'Official NMT practice', hint: 'Open the official booklet and enter your answers here. The timer runs while you practise.', start: 'Start', pdf: 'Open booklet', question: 'Question', check: 'Check answer', next: 'Next', finish: 'Finish', correct: 'Correct', wrong: 'Correct answer', time: 'Elapsed', result: 'Result', history: 'Recent attempts', back: 'Back', error: 'Could not save the result. Try again.' },
  ru: { title: 'Практика по демоверсиям НМТ', hint: 'Откройте официальный буклет и вводите ответы здесь. Время продолжает идти во время практики.', start: 'Начать', pdf: 'Открыть буклет', question: 'Задание', check: 'Проверить', next: 'Далее', finish: 'Завершить', correct: 'Верно', wrong: 'Правильный ответ', time: 'Прошло', result: 'Результат', history: 'Последние попытки', back: 'Назад', error: 'Не удалось сохранить результат. Повторите попытку.' },
  uk: { title: 'Практика за демоверсіями НМТ', hint: 'Відкрийте офіційний буклет і вводьте відповіді тут. Час триває під час практики.', start: 'Почати', pdf: 'Відкрити буклет', question: 'Завдання', check: 'Перевірити', next: 'Далі', finish: 'Завершити', correct: 'Правильно', wrong: 'Правильна відповідь', time: 'Минуло', result: 'Результат', history: 'Останні спроби', back: 'Назад', error: 'Не вдалося зберегти результат. Спробуйте ще раз.' },
} as const;

function duration(seconds: number) {
  return Math.floor(seconds / 60).toString().padStart(2, '0') + ':' + (seconds % 60).toString().padStart(2, '0');
}

export function OfficialExamPractice() {
  const { language } = useI18n();
  const { dataVersion, refreshData } = useApp();
  const t = copy[language];
  const [exam, setExam] = useState<OfficialExam | null>(null);
  const [started, setStarted] = useState(0);
  const [now, setNow] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<OfficialAttempt | null>(null);
  const [history, setHistory] = useState<OfficialAttempt[]>([]);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { void listOfficialAttempts().then(setHistory).catch(() => undefined); }, [dataVersion]);
  useEffect(() => {
    if (!exam || result) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [exam, result]);

  const start = (item: OfficialExam) => {
    const time = Date.now();
    setExam(item); setStarted(time); setNow(time); setIndex(0); setSelected('');
    setAnswers({}); setChecked(false); setResult(null); setError(false);
  };
  const finish = async () => {
    if (!exam || saving) return;
    setSaving(true); setError(false);
    const attempt: OfficialAttempt = {
      id: globalThis.crypto?.randomUUID?.() ?? 'attempt-' + started + '-' + Math.random().toString(36).slice(2), examId: exam.id,
      startedAt: new Date(started).toISOString(), completedAt: new Date().toISOString(),
      score: gradeOfficialExam(exam, answers).filter(answer => answer.isCorrect).length,
      total: exam.answers.length,
    };
    try {
      await saveOfficialAttempt(attempt);
      setResult(attempt);
      setHistory(current => [attempt, ...current]);
      refreshData();
    } catch { setError(true); } finally { setSaving(false); }
  };
  if (exam && result) return <section className="card stack">
    <h2 className="card-title">{t.result} · {result.score} / {result.total}</h2>
    <p>{t.time} · {duration(Math.max(0, Math.floor((Date.parse(result.completedAt) - started) / 1000)))}</p>
    <button type="button" className="btn" onClick={() => { setExam(null); setResult(null); }}>{t.back}</button>
  </section>;
  if (exam) return <section className="card stack">
    <div className="row-between"><h2 className="card-title">{exam.title}</h2><span className="status-pill">{t.time} {duration(Math.max(0, Math.floor((now - started) / 1000)))}</span></div>
    <a className="btn" href={exam.pdfUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />{t.pdf}</a>
    <h3>{t.question} {index + 1} / {exam.answers.length}</h3>
    <div className="lesson-token-row">
      {officialExamChoices(index).map(letter => <button key={letter} type="button"
        className={'btn ' + (selected === letter ? 'btn-primary' : '')} disabled={checked}
        aria-pressed={selected === letter} onClick={() => setSelected(letter)}>{letter}</button>)}
    </div>
    {checked && <p role="status">{selected === exam.answers[index] ? t.correct : t.wrong + ' · ' + exam.answers[index]}</p>}
    {error && <p role="alert">{t.error}</p>}
    {!checked ? <button type="button" className="btn btn-primary" disabled={!selected} onClick={() => {
      setAnswers(current => ({ ...current, [index]: selected })); setChecked(true);
    }}>{t.check}</button> : index + 1 < exam.answers.length ? (
      <button type="button" className="btn btn-primary" onClick={() => { setIndex(value => value + 1); setSelected(''); setChecked(false); }}>{t.next}</button>
    ) : <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void finish()}>{t.finish}</button>}
    <button type="button" className="btn" onClick={() => setExam(null)}>{t.back}</button>
  </section>;
  return <section className="card stack">
    <div><h2 className="card-title">{t.title}</h2><p className="card-desc">{t.hint}</p></div>
    {OFFICIAL_EXAMS.map(item => <div className="row-between" key={item.id}>
      <strong>{item.title}</strong>
      <div className="row">
        <a className="btn btn-sm" href={item.pdfUrl} target="_blank" rel="noopener noreferrer">{t.pdf}<ExternalLink size={14} /></a>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => start(item)}>{t.start}</button>
      </div>
    </div>)}
    {history.length > 0 && <div className="stack"><h3>{t.history}</h3>
      {history.slice(0, 10).map(attempt => <p key={attempt.id} className="muted">
        {OFFICIAL_EXAMS.find(item => item.id === attempt.examId)?.title ?? attempt.examId} · {attempt.score}/{attempt.total} · {new Date(attempt.completedAt).toLocaleDateString(language)}
      </p>)}
    </div>}
  </section>;
}
