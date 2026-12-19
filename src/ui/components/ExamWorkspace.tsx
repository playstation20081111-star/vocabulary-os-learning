import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileUp, Play } from 'lucide-react';
import { OFFICIAL_EXAMS, officialExamChoices } from '@core/official-exams';
import { isPaperAnswerCorrect, parseExamPaper } from '@core/exam-papers';
import { BUILT_IN_PRACTICE_PAPERS, ORIGINAL_PRACTICE_PAPER } from '@core/practice-paper';
import { clearPaperDraft, completePaperAttempt, listPaperAttempts, listPapers, loadPaperDraft, savePaperDraft, savePdfPaper, saveStructuredPaper,
  type PaperAttempt, type PaperDraft, type StoredPaper } from '@storage/exam-papers';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { title: 'Exam workspace', hint: 'Read questions, navigate freely and review answers after submission.', original: 'Original practice · 32 questions', start: 'Start', import: 'Import a test', file: 'Choose JSON or PDF', pdfKey: 'PDF answer key (A–H)', official: 'Official PDF key', custom: 'Custom key', download: 'Download JSON example', error: 'Could not import or save. Check the file format and answer key.', fetchError: 'Could not load the official PDF. Download it and import it using its matching key.', time: 'Time left', question: 'Question', submit: 'Submit test', confirm: 'Submit now? Unanswered questions count as incorrect.', yes: 'Submit', cancel: 'Cancel', back: 'Back to exams', result: 'Result', correct: 'Correct answer', unanswered: 'Unanswered', history: 'Attempts', open: 'Load official PDF', viewer: 'Open PDF separately', duration: 'Duration in minutes' },
  ru: { title: 'Экзаменационная практика', hint: 'Читайте задания, переходите между ними и проверяйте ответы после завершения.', original: 'Авторский вариант · 32 задания', start: 'Начать', import: 'Импорт теста', file: 'Выбрать JSON или PDF', pdfKey: 'Ключ ответов PDF (A–H)', official: 'Ключ официального PDF', custom: 'Свой ключ', download: 'Скачать пример JSON', error: 'Не удалось импортировать или сохранить. Проверьте файл и ключ.', fetchError: 'Не удалось загрузить PDF. Скачайте его и импортируйте с соответствующим ключом.', time: 'Осталось', question: 'Задание', submit: 'Завершить тест', confirm: 'Завершить тест? Пропуски будут засчитаны как ошибки.', yes: 'Завершить', cancel: 'Отмена', back: 'К экзаменам', result: 'Результат', correct: 'Правильный ответ', unanswered: 'Без ответа', history: 'Попытки', open: 'Загрузить официальный PDF', viewer: 'Открыть PDF отдельно', duration: 'Длительность в минутах' },
  uk: { title: 'Екзаменаційна практика', hint: 'Читайте завдання, переходьте між ними й перевіряйте відповіді після завершення.', original: 'Авторський варіант · 32 завдання', start: 'Почати', import: 'Імпорт тесту', file: 'Вибрати JSON або PDF', pdfKey: 'Ключ відповідей PDF (A–H)', official: 'Ключ офіційного PDF', custom: 'Власний ключ', download: 'Завантажити приклад JSON', error: 'Не вдалося імпортувати або зберегти. Перевірте файл і ключ.', fetchError: 'Не вдалося завантажити PDF. Завантажте його й імпортуйте з відповідним ключем.', time: 'Залишилось', question: 'Завдання', submit: 'Завершити тест', confirm: 'Завершити тест? Пропуски вважатимуться помилками.', yes: 'Завершити', cancel: 'Скасувати', back: 'До іспитів', result: 'Результат', correct: 'Правильна відповідь', unanswered: 'Без відповіді', history: 'Спроби', open: 'Завантажити офіційний PDF', viewer: 'Відкрити PDF окремо', duration: 'Тривалість у хвилинах' },
} as const;
const builtInPapers: StoredPaper[] = BUILT_IN_PRACTICE_PAPERS.map((paper) => ({
  kind: 'structured',
  id: paper.id,
  title: paper.title,
  paper,
}));
const original: StoredPaper = builtInPapers[0]!;
const draftCopy = {
  en: { resume: 'Resume unfinished test', discard: 'Discard attempt', discardConfirm: 'Discard saved answers?' },
  ru: { resume: 'Продолжить тест', discard: 'Удалить попытку', discardConfirm: 'Удалить сохранённые ответы?' },
  uk: { resume: 'Продовжити тест', discard: 'Видалити спробу', discardConfirm: 'Видалити збережені відповіді?' },
} as const;
function formatTime(seconds: number) {
  return Math.floor(seconds / 60).toString().padStart(2, '0') + ':' + (seconds % 60).toString().padStart(2, '0');
}
function officialPdf(item: (typeof OFFICIAL_EXAMS)[number], file: Blob): StoredPaper & { kind: 'pdf' } {
  return { kind: 'pdf', id: item.id, title: item.title, file, durationMinutes: 60,
    answers: item.answers, choices: [...item.answers].map((_, i) => officialExamChoices(i).join('')) };
}
function downloadExample() {
  const blob = new Blob([JSON.stringify({ ...ORIGINAL_PRACTICE_PAPER, questions: ORIGINAL_PRACTICE_PAPER.questions.slice(0, 2) }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = 'exam-example.json'; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExamWorkspace() {
  const { language } = useI18n();
  const t = copy[language];
  const [papers, setPapers] = useState<StoredPaper[]>([]);
  const [history, setHistory] = useState<PaperAttempt[]>([]);
  const [active, setActive] = useState<StoredPaper | null>(null);
  const [keyId, setKeyId] = useState('');
  const [key, setKey] = useState('');
  const [minutes, setMinutes] = useState(60);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [started, setStarted] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<PaperAttempt | null>(null);
  const [draft, setDraft] = useState<PaperDraft | null>(null);
  const [discardConfirm, setDiscardConfirm] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const submitting = useRef(false);
  const reload = useCallback(async () => {
    const [p, h] = await Promise.all([listPapers(), listPaperAttempts()]);
    setPapers(p); setHistory(h);
  }, []);
  useEffect(() => { void reload().catch(() => setError(t.error)); }, [reload, t.error]);
  useEffect(() => {
    void loadPaperDraft().then(value => setDraft(value ?? null)).catch(() => setError(t.error)).finally(() => setLoaded(true));
  }, [t.error]);
  useEffect(() => {
    if (!active || result || submitting.current) return;
    void savePaperDraft({ id: 'current', paper: active, started, index, answers }).catch(() => setError(t.error));
  }, [active, result, started, index, answers, t.error]);
  useEffect(() => {
    if (active?.kind !== 'pdf') { setPdfUrl(''); return; }
    const url = URL.createObjectURL(active.file);
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [active]);
  const count = active?.kind === 'structured' ? active.paper.questions.length : active?.answers.length ?? 0;
  const question = active?.kind === 'structured' ? active.paper.questions[index] : undefined;
  const answerId = question?.id ?? String(index);
  function start(paper: StoredPaper) {
    const now = Date.now();
    setActive(paper); setStarted(now);
    setRemaining((paper.kind === 'structured' ? paper.paper.durationMinutes : paper.durationMinutes) * 60);
    setIndex(0); setAnswers({}); setResult(null); setConfirm(false); setError(''); submitting.current = false;
  }
  function resume(saved: PaperDraft) {
    const duration = (saved.paper.kind === 'structured' ? saved.paper.paper.durationMinutes : saved.paper.durationMinutes) * 60;
    setActive(saved.paper); setStarted(saved.started); setIndex(saved.index); setAnswers(saved.answers);
    setRemaining(Math.max(0, duration - Math.floor((Date.now() - saved.started) / 1000)));
    setResult(null); setConfirm(false); setError(''); setDraft(null); submitting.current = false;
  }
  const submit = useCallback(async () => {
    if (!active || submitting.current) return;
    submitting.current = true;
    const total = active.kind === 'structured' ? active.paper.questions.length : active.answers.length;
    const score = active.kind === 'structured'
      ? active.paper.questions.filter(q => isPaperAnswerCorrect(q, answers[q.id])).length
      : [...active.answers].filter((letter, i) => answers[String(i)] === letter).length;
    const attempt: PaperAttempt = {
      id: globalThis.crypto?.randomUUID?.() ?? 'attempt-' + Date.now() + '-' + Math.random(),
      paperId: active.id, title: active.title, completedAt: new Date().toISOString(),
      elapsedSeconds: Math.max(0, Math.floor((Date.now() - started) / 1000)), score, total, answers,
    };
    try {
      await completePaperAttempt(attempt);
      setResult(attempt); setConfirm(false); setError('');
      setHistory(current => [attempt, ...current]);
    } catch { setError(t.error); submitting.current = false; }
  }, [active, answers, started, t.error]);
  useEffect(() => {
    if (!active || result) return;
    const duration = (active.kind === 'structured' ? active.paper.durationMinutes : active.durationMinutes) * 60;
    const tick = () => setRemaining(Math.max(0, duration - Math.floor((Date.now() - started) / 1000)));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [active, result, started]);
  useEffect(() => {
    if (active && !result && remaining === 0 && !submitting.current && !error) void submit();
  }, [active, result, remaining, submit, error]);
  async function importFile(file: File) {
    setBusy(true); setError('');
    try {
      if (file.size > 25_000_000) throw new Error('size');
      if (file.name.toLowerCase().endsWith('.json')) {
        await saveStructuredPaper(parseExamPaper(await file.text()));
      } else if (file.name.toLowerCase().endsWith('.pdf')) {
        const selected = OFFICIAL_EXAMS.find(item => item.id === keyId);
        if (selected) await savePdfPaper(officialPdf(selected, file));
        else {
          const clean = key.toUpperCase().replace(/\s/g, '');
          await savePdfPaper({ kind: 'pdf', id: 'pdf-' + Date.now(), title: file.name.replace(/\.pdf$/i, ''),
            file, durationMinutes: minutes, answers: clean, choices: [...clean].map(() => 'ABCDEFGH') });
        }
      } else throw new Error('format');
      await reload();
    } catch { setError(t.error); } finally { setBusy(false); }
  }
  async function openOfficial(id: string) {
    const item = OFFICIAL_EXAMS.find(exam => exam.id === id);
    if (!item) return;
    setBusy(true); setError('');
    try {
      const stored = papers.find(p => p.id === id && p.kind === 'pdf');
      if (stored) { start(stored); return; }
      const response = await fetch(item.pdfUrl);
      if (!response.ok) throw new Error('download');
      const paper = officialPdf(item, await response.blob());
      await savePdfPaper(paper); await reload(); start(paper);
    } catch { setKeyId(id); setError(t.fetchError); } finally { setBusy(false); }
  }
  if (active && result) return <section className="card stack exam-workspace">
    <h2>{t.result} · {result.score} / {result.total}</h2>
    <p>{formatTime(result.elapsedSeconds)}</p>
    <div className="exam-review-list">
      {Array.from({ length: count }, (_, i) => {
        const q = active.kind === 'structured' ? active.paper.questions[i] : undefined;
        const selected = result.answers[q?.id ?? String(i)];
        const correct = q ? q.answer : active.kind === 'pdf' ? active.answers[i] : '';
        const isCorrect = q ? isPaperAnswerCorrect(q, selected) : selected === correct;
        return <div className="exam-review-item" key={i}>
          <strong>{t.question} {i + 1} · {isCorrect ? '✓' : '×'}</strong>
          {q && <p>{q.prompt}</p>}
          <p>{t.correct}: {q?.kind === 'choice' ? q.options[q.answer] : Array.isArray(correct) ? correct.join(' / ') : correct}</p>
          {selected === undefined && <small>{t.unanswered}</small>}
          {q?.explanation && <p>{q.explanation}</p>}
        </div>;
      })}
    </div>
    <button className="btn" type="button" onClick={() => { setActive(null); setResult(null); }}>{t.back}</button>
  </section>;
  if (active) return <section className="card stack exam-workspace">
    <div className="row-between"><h2 className="card-title">{active.title}</h2><span className="status-pill">{t.time} {formatTime(remaining)}</span></div>
    <div className={'exam-runner-layout ' + (active.kind === 'pdf' ? 'has-pdf' : '')}>
      {active.kind === 'pdf' && pdfUrl && <div className="exam-pdf">
        <object data={pdfUrl} type="application/pdf" aria-label={active.title}><a href={pdfUrl} target="_blank" rel="noreferrer">{t.viewer}</a></object>
        <a href={pdfUrl} target="_blank" rel="noreferrer" className="btn btn-sm">{t.viewer}</a>
      </div>}
      <div className="stack">
        <h3>{t.question} {index + 1} / {count}</h3>
        {question?.passage && <p className="lesson-passage">{question.passage}</p>}
        {question?.image && <img className="exam-question-image" src={question.image} alt={t.question + ' ' + (index + 1)} />}
        {question && <p className="textbook-prompt">{question.prompt}</p>}
        {question?.kind === 'text' ? <input className="input" aria-label={t.question}
          value={String(answers[answerId] ?? '')} onChange={event => setAnswers(current => ({ ...current, [answerId]: event.target.value }))} />
        : <div className="course-options">
          {(question?.kind === 'choice' ? question.options : active.kind === 'pdf' ? [...(active.choices[index] ?? '')] : []).map((option, i) => {
            const value = question?.kind === 'choice' ? i : option;
            return <button type="button" key={i} className={'course-option ' + (answers[answerId] === value ? 'selected' : '')}
              aria-pressed={answers[answerId] === value} onClick={() => setAnswers(current => ({ ...current, [answerId]: value }))}>{option}</button>;
          })}
        </div>}
        <div className="exam-number-grid" aria-label={t.question}>
          {Array.from({ length: count }, (_, i) => {
            const id = active.kind === 'structured' ? active.paper.questions[i]?.id ?? String(i) : String(i);
            return <button key={i} type="button" className={'exam-number ' + (index === i ? 'current ' : '') + (answers[id] !== undefined ? 'answered' : '')}
              aria-current={index === i ? 'step' : undefined} onClick={() => setIndex(i)}>{i + 1}</button>;
          })}
        </div>
        {error && <p role="alert">{error}</p>}
        {confirm ? <div className="row"><span>{t.confirm}</span><button type="button" className="btn btn-primary" onClick={() => void submit()}>{t.yes}</button>
          <button type="button" className="btn" onClick={() => setConfirm(false)}>{t.cancel}</button></div>
          : <div className="row"><button type="button" className="btn btn-primary" onClick={() => setConfirm(true)}>{t.submit}</button>
            <button type="button" className="btn" onClick={() => {
              setDraft({ id: 'current', paper: active, started, index, answers });
              setConfirm(false); setActive(null);
            }}>{t.back}</button></div>}
      </div>
    </div>
  </section>;
  const builtInIds = new Set(builtInPapers.map((p) => p.id));
  const library = [...builtInPapers, ...papers.filter((p) => !builtInIds.has(p.id))];
  const officialPending = OFFICIAL_EXAMS.filter((item) => !papers.some((p) => p.id === item.id));
  return (
    <div className="stack" style={{ gap: 16 }}>
      {error && <p className="glass-alert warning" role="alert">{error}</p>}

      {draft && (
        <section className="lg-inset-group">
          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div className="lg-row-lead">
              <span className="lg-icon-badge lg-icon-sm amber">
                <Play size={15} />
              </span>
              <div className="lg-row-text">
                <span className="lg-row-title">{draft.paper.title}</span>
                <span className="lg-row-sub">{draftCopy[language].resume}</span>
              </div>
            </div>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => resume(draft)}>
                {draftCopy[language].resume}
              </button>
              {discardConfirm ? (
                <>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      void clearPaperDraft()
                        .then(() => { setDraft(null); setDiscardConfirm(false); })
                        .catch(() => setError(t.error));
                    }}
                  >
                    {t.yes}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDiscardConfirm(false)}>
                    {t.cancel}
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDiscardConfirm(true)}>
                  {draftCopy[language].discard}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="lg-section-label">{t.title}</h2>
        <div className="lg-inset-group">
          {library.map(paper => (
            <div className="lg-inset-row" key={paper.id} style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="lg-row-lead">
                <span className="lg-icon-badge lg-icon-sm blue">
                  <Play size={15} />
                </span>
                <div className="lg-row-text">
                  <span className="lg-row-title">
                    {paper.id === original.id ? t.original : paper.title}
                  </span>
                  <span className="lg-row-sub tabular-nums">
                    {paper.kind === 'structured'
                      ? `${paper.paper.questions.length} · ${paper.paper.durationMinutes} min`
                      : `${paper.answers.length} · ${paper.durationMinutes} min`}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!loaded || !!draft}
                onClick={() => start(paper)}
              >
                <Play size={14} />
                <span>{t.start}</span>
              </button>
            </div>
          ))}

          {officialPending.map(item => (
            <div className="lg-inset-row" key={item.id} style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="lg-row-text">
                <span className="lg-row-title">{item.title}</span>
              </div>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || !loaded || !!draft}
                  onClick={() => void openOfficial(item.id)}
                >
                  {t.open}
                </button>
                <a
                  href={item.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  {t.viewer}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <details className="lg-disclosure">
        <summary>
          <span className="row" style={{ gap: 10 }}>
            <FileUp size={16} style={{ color: 'var(--accent-primary)' }} />
            <span>{t.import}</span>
          </span>
        </summary>
        <div className="lg-disclosure-body stack" style={{ gap: 12 }}>
          <label className="field-group">
            <span className="field-label">{t.official}</span>
            <select className="select" value={keyId} onChange={event => setKeyId(event.target.value)}>
              <option value="">{t.custom}</option>
              {OFFICIAL_EXAMS.map(item => (
                <option key={item.id} value={item.id}>{item.title}</option>
              ))}
            </select>
          </label>
          {!keyId && (
            <div className="bento-2" style={{ gap: 10 }}>
              <label className="field-group">
                <span className="field-label">{t.pdfKey}</span>
                <input className="input" value={key} onChange={event => setKey(event.target.value)} />
              </label>
              <label className="field-group">
                <span className="field-label">{t.duration}</span>
                <input
                  className="input tabular-nums"
                  type="number"
                  min={1}
                  max={600}
                  value={minutes}
                  onChange={event => setMinutes(Number(event.target.value))}
                />
              </label>
            </div>
          )}
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <label className="btn btn-primary btn-sm file-picker">
              <FileUp size={15} />
              <span>{t.file}</span>
              <input
                type="file"
                accept=".json,.pdf,application/json,application/pdf"
                disabled={busy}
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file) void importFile(file);
                  event.target.value = '';
                }}
              />
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={downloadExample}>
              <Download size={15} />
              <span>{t.download}</span>
            </button>
          </div>
        </div>
      </details>

      {history.length > 0 && (
        <details className="lg-disclosure">
          <summary>
            <span>{t.history} ({history.length})</span>
          </summary>
          <div className="lg-disclosure-body" style={{ padding: 0 }}>
            {history.slice(0, 20).map(item => (
              <div className="lg-inset-row" key={item.id}>
                <div className="lg-row-text">
                  <span className="lg-row-title">{item.title}</span>
                  <span className="lg-row-sub tabular-nums">{formatTime(item.elapsedSeconds)}</span>
                </div>
                <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                  {item.score}/{item.total}
                </strong>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
