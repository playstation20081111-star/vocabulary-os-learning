import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  GraduationCap,
  Link2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { NmtQuestionSet } from '@contracts/core';
import type { NmtAttempt, NmtTopic, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { ExamResourceCatalog } from '@ui/components/ExamResourceCatalog';
import { ExamWorkspace } from '@ui/components/ExamWorkspace';
import { StarterPacksCard } from '@ui/components/StarterPacksCard';

const NMT_TOPICS: NmtTopic[] = [
  'general',
  'education',
  'technology',
  'environment',
  'health',
  'society',
  'culture_media',
  'work_career',
  'travel_world',
  'daily_life',
  'grammar_use_of_english',
  'phrasal_idioms',
];

type NmtModeId =
  | 'nmt_use_of_english'
  | 'nmt_vocabulary'
  | 'nmt_matching'
  | 'nmt_mock';

export function NmtPrepScreen() {
  const { setRoute, services, storageReady, dataVersion, refreshData } = useApp();
  const { dict, language } = useI18n();

  const [selectedTopic, setSelectedTopic] = useState<NmtTopic | 'all'>('all');
  const [questionCount, setQuestionCount] = useState(12);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [attempts, setAttempts] = useState<NmtAttempt[]>([]);
  const [buildWarning, setBuildWarning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'official' | 'generator' | 'history'>('official');

  // Active exam runner state
  const [activeSet, setActiveSet] = useState<NmtQuestionSet | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [gradedAttempt, setGradedAttempt] = useState<NmtAttempt | null>(null);
  const startedAtRef = useRef<string>('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!storageReady || !services.storage) return;
      const [allEntries, attemptList] = await Promise.all([
        services.storage.listEntries(),
        services.storage.listNmtAttempts(20),
      ]);
      if (!active) return;
      setEntries(allEntries);
      setAttempts(attemptList);
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage, storageReady, dataVersion]);

  const finishExam = useCallback(async () => {
    if (!activeSet || !services.core || !services.storage || gradedAttempt) return;
    const completedAt = new Date().toISOString();
    const attempt = services.core.nmt.gradeAttempt(
      activeSet,
      answers,
      startedAtRef.current,
      completedAt
    );
    await services.storage.saveNmtAttempt(attempt);

    const todayDate = completedAt.slice(0, 10);
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.parse(completedAt) - Date.parse(startedAtRef.current)) / 1000)
    );
    await services.storage.incrementDailyProgress(todayDate, {
      reviewedCount: attempt.maxScore,
      correctCount: attempt.score,
      studySeconds: elapsedSeconds,
    });

    for (const ans of attempt.answers) {
      if (!ans.isCorrect) {
        const entry = entries.find((e) => e.id === ans.entryId);
        if (entry) {
          await services.storage.recordMistake(
            entry.id,
            entry.deckId,
            activeSet.mode,
            ans.selectedOptionId ?? undefined,
            completedAt
          );
        }
      }
    }

    setGradedAttempt(attempt);
    setSecondsLeft(null);
    refreshData();
  }, [activeSet, services.core, services.storage, gradedAttempt, answers, entries, refreshData]);

  // Timer tick when running timed exam
  useEffect(() => {
    if (!activeSet || gradedAttempt || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      void finishExam();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSet, gradedAttempt, secondsLeft, finishExam]);

  const startNmtMode = (mode: NmtModeId) => {
    if (!services.core) return;
    setBuildWarning(null);
    const options = {
      topic: selectedTopic === 'all' ? undefined : selectedTopic,
      questionCount,
      timeLimitMinutes: mode === 'nmt_mock' ? timeLimitMinutes : undefined,
    };

    const set =
      mode === 'nmt_use_of_english'
        ? services.core.nmt.buildUseOfEnglishSet(entries, options)
        : mode === 'nmt_vocabulary'
        ? services.core.nmt.buildVocabularyContextSet(entries, options)
        : mode === 'nmt_matching'
        ? services.core.nmt.buildMatchingSet(entries, options)
        : services.core.nmt.buildMockExam(entries, options);

    if (set.questions.length === 0) {
      setBuildWarning(dict.nmt.insufficientQuestions);
      return;
    }

    startedAtRef.current = new Date().toISOString();
    setActiveSet(set);
    setCurrentIdx(0);
    setAnswers({});
    setGradedAttempt(null);
    setSecondsLeft(mode === 'nmt_mock' ? timeLimitMinutes * 60 : null);
  };

  if (activeSet && gradedAttempt) {
    const pct =
      gradedAttempt.maxScore > 0
        ? Math.round((gradedAttempt.score / gradedAttempt.maxScore) * 100)
        : 0;
    return (
      <div className="stack" style={{ gap: '18px' }}>
        <div className="card stack">
          <div className="row-between">
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.nmt.runner.scoreTitle}
            </h2>
            <span className="status-pill info">
              {gradedAttempt.score} / {gradedAttempt.maxScore} ({pct}%)
            </span>
          </div>
          <p className="muted">{language === 'ru' ? 'Затрачено времени' : language === 'uk' ? 'Витрачено часу' : 'Time spent'} · {Math.max(0, Math.round((Date.parse(gradedAttempt.completedAt) - Date.parse(gradedAttempt.startedAt)) / 1000))} s</p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => {
              setActiveSet(null);
              setGradedAttempt(null);
            }}
          >
            {dict.nmt.runner.backToNmt}
          </button>
        </div>

        <h3 className="card-title">{dict.nmt.runner.reviewAnswers}</h3>
        <div className="stack">
          {activeSet.questions.map((q, idx) => {
            const ans = gradedAttempt.answers.find((a) => a.questionId === q.id);
            const selectedLabel =
              q.options.find((o) => o.id === ans?.selectedOptionId)?.label ??
              dict.nmt.runner.notAnswered;
            const correctLabel =
              q.options.find((o) => o.id === q.correctOptionId)?.label ?? '';

            return (
              <article key={q.id} className="card stack" style={{ gap: '8px' }}>
                <div className="row-between">
                  <strong>
                    {dict.nmt.runner.questionOf} {idx + 1}
                  </strong>
                  <span
                    className={`status-pill ${ans?.isCorrect ? 'success' : 'warning'}`}
                  >
                    {ans?.isCorrect ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <XCircle size={14} />
                    )}
                    <span>
                      {ans?.isCorrect
                        ? dict.study.session.correctBadge
                        : dict.study.session.incorrectBadge}
                    </span>
                  </span>
                </div>
                <div>{q.prompt}</div>
                <div className="muted">
                  {dict.nmt.runner.yourChoice}: <strong>{selectedLabel}</strong> ·{' '}
                  {dict.nmt.runner.correctChoice}: <strong>{correctLabel}</strong>
                </div>
                {q.explanation ? <div className="muted">{q.explanation}</div> : null}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeSet) {
    const question = activeSet.questions[currentIdx];
    if (!question) return null;
    const selectedOpt = answers[question.id] ?? null;

    const formatTimer = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    return (
      <div className="stack" style={{ gap: '16px', maxWidth: 760, margin: '0 auto', width: '100%' }}>
        <div className="row-between">
          <span className="status-pill info">
            {dict.nmt.runner.questionOf} {currentIdx + 1} / {activeSet.questions.length}
          </span>
          <div className="row">
            {secondsLeft !== null ? (
              <span className="status-pill warning">
                <Clock size={14} />
                <span>
                  {dict.nmt.runner.timeRemaining}: {formatTimer(secondsLeft)}
                </span>
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveSet(null)}
            >
              {dict.common.cancel}
            </button>
          </div>
        </div>

        <div className="row" style={{ gap: '6px' }}>
          {activeSet.questions.map((q, idx) => {
            const answered = Boolean(answers[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                className={`btn btn-sm ${
                  idx === currentIdx ? 'btn-primary' : answered ? '' : ''
                }`}
                style={{
                  minWidth: 38,
                  padding: '0 8px',
                  borderColor: answered && idx !== currentIdx ? 'var(--accent-primary)' : undefined,
                }}
                onClick={() => setCurrentIdx(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="flashcard-stage">
          <div className="stack" style={{ gap: '8px' }}>
            <span className="status-pill">{dict.nmt.topics[question.topic]}</span>
            <div className="flashcard-word" style={{ fontSize: '1.25rem' }}>
              {question.prompt}
            </div>
          </div>

          <div className="stack" style={{ gap: '8px' }}>
            {question.options.map((opt, optIdx) => (
              <button
                key={opt.id}
                type="button"
                className={`option-btn ${selectedOpt === opt.id ? 'selected' : ''}`}
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [question.id]: opt.id }))
                }
              >
                <span>
                  <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt.label}
                </span>
              </button>
            ))}
          </div>

          <div className="row-between">
            <button
              type="button"
              className="btn"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              {dict.common.back}
            </button>

            <div className="row">
              {currentIdx + 1 < activeSet.questions.length ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setCurrentIdx((i) =>
                      Math.min(activeSet.questions.length - 1, i + 1)
                    )
                  }
                >
                  {dict.common.next}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void finishExam()}
                >
                  {dict.nmt.runner.finishAttempt}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const nmtSections: Array<{
    id: NmtModeId;
    title: string;
    desc: string;
    icon: React.ReactNode;
    tone: 'blue' | 'cyan' | 'teal' | 'amber';
  }> = [
    {
      id: 'nmt_use_of_english',
      title: dict.nmt.sections.useOfEnglishTitle,
      desc: dict.nmt.sections.useOfEnglishDesc,
      icon: <CheckSquare size={20} />,
      tone: 'blue',
    },
    {
      id: 'nmt_vocabulary',
      title: dict.nmt.sections.vocabContextTitle,
      desc: dict.nmt.sections.vocabContextDesc,
      icon: <Sparkles size={20} />,
      tone: 'cyan',
    },
    {
      id: 'nmt_matching',
      title: dict.nmt.sections.matchingTitle,
      desc: dict.nmt.sections.matchingDesc,
      icon: <Link2 size={20} />,
      tone: 'teal',
    },
    {
      id: 'nmt_mock',
      title: dict.nmt.sections.mockExamTitle,
      desc: dict.nmt.sections.mockExamDesc,
      icon: <Clock size={20} />,
      tone: 'amber',
    },
  ];

  const tabLabels =
    language === 'ru'
      ? { official: 'Официальные', generator: 'Генератор', history: 'История' }
      : language === 'uk'
      ? { official: 'Офіційні', generator: 'Генератор', history: 'Історія' }
      : { official: 'Official', generator: 'Generator', history: 'History' };

  const modeLabel = (mode: string) => {
    switch (mode) {
      case 'nmt_use_of_english':
        return dict.nmt.sections.useOfEnglishTitle;
      case 'nmt_vocabulary':
        return dict.nmt.sections.vocabContextTitle;
      case 'nmt_matching':
        return dict.nmt.sections.matchingTitle;
      case 'nmt_mock':
        return dict.nmt.sections.mockExamTitle;
      default:
        return mode.replace(/_/g, ' ');
    }
  };

  const genOptionsLabel =
    language === 'ru'
      ? 'Тема, количество вопросов и таймер'
      : language === 'uk'
      ? 'Тема, кількість питань і таймер'
      : 'Topic, count & timer';

  return (
    <div className="stack lg-page-calm">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{dict.nmt.title}</h1>
          <p className="page-subtitle">{dict.nmt.subtitle}</p>
        </div>
      </header>

      <nav className="lg-tab-bar lg-enter lg-enter-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'official'}
          className={`lg-tab-btn ${activeTab === 'official' ? 'active' : ''}`}
          onClick={() => setActiveTab('official')}
        >
          {tabLabels.official}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'generator'}
          className={`lg-tab-btn ${activeTab === 'generator' ? 'active' : ''}`}
          onClick={() => setActiveTab('generator')}
        >
          {tabLabels.generator}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`lg-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          {tabLabels.history}
          {attempts.length > 0 ? ` (${attempts.length})` : ''}
        </button>
      </nav>

      {activeTab === 'official' && (
        <div className="stack lg-enter" style={{ gap: 20 }}>
          <ExamWorkspace />
          <ExamResourceCatalog />
        </div>
      )}

      {activeTab === 'generator' && (
        <div className="stack lg-enter" style={{ gap: 16 }}>
          {entries.length < 2 ? (
            <div className="stack" style={{ gap: 16 }}>
              <StarterPacksCard compact />
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveTab('official')}
                >
                  {tabLabels.official}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setRoute('import-export')}
                >
                  {dict.common.goToImport}
                </button>
              </div>
            </div>
          ) : (
            <>
              {buildWarning && <div className="glass-alert warning">{buildWarning}</div>}

              <div className="bento-2">
                {nmtSections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    className="lg-mode-tile"
                    onClick={() => startNmtMode(sec.id)}
                  >
                    <span className={`lg-icon-badge ${sec.tone}`}>{sec.icon}</span>
                    <div>
                      <div style={{ fontSize: '0.98rem', fontWeight: 660, color: 'var(--text-primary)' }}>
                        {sec.title}
                      </div>
                      <div className="meta-inline" style={{ marginTop: 2 }}>
                        {sec.desc}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <details className="lg-disclosure">
                <summary>
                  <span>
                    {genOptionsLabel} · {questionCount} / {timeLimitMinutes} {dict.nmt.minutesUnit}
                  </span>
                </summary>
                <div className="lg-disclosure-body bento-3" style={{ gap: 10 }}>
                  <div className="field-group">
                    <label className="field-label">{dict.nmt.topicFilter}</label>
                    <select
                      className="select"
                      value={selectedTopic}
                      onChange={(e) => setSelectedTopic(e.target.value as NmtTopic | 'all')}
                    >
                      <option value="all">{dict.nmt.allTopics}</option>
                      {NMT_TOPICS.map((topic) => (
                        <option key={topic} value={topic}>
                          {dict.nmt.topics[topic]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label className="field-label">{dict.nmt.questionCountLabel}</label>
                    <select
                      className="select"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                    >
                      {[5, 10, 12, 16, 20, 32].map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label className="field-label">{dict.nmt.timerLabel}</label>
                    <select
                      className="select"
                      value={timeLimitMinutes}
                      onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                    >
                      {[10, 15, 25, 45, 60].map((mins) => (
                        <option key={mins} value={mins}>
                          {mins} {dict.nmt.minutesUnit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </details>
            </>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <section className="stack lg-enter" style={{ gap: 12 }}>
          {attempts.length === 0 ? (
            <EmptyState
              icon={<GraduationCap size={26} />}
              title={dict.nmt.emptyTitle}
              description={dict.nmt.emptyDescription}
              actions={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveTab('official')}
                >
                  {tabLabels.official}
                </button>
              }
            />
          ) : (
            <div className="lg-inset-group">
              {attempts.map((a) => (
                <div key={a.id} className="lg-inset-row">
                  <div className="lg-row-text">
                    <span className="lg-row-title">{modeLabel(a.mode)}</span>
                    <span className="lg-row-sub">
                      {new Date(a.completedAt).toLocaleString()}
                      {a.topic ? ` · ${dict.nmt.topics[a.topic]}` : ''}
                    </span>
                  </div>
                  <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                    {a.score} / {a.maxScore}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
