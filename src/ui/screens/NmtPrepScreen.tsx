import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Clock, GraduationCap, Link2, Sparkles } from 'lucide-react';
import type { NmtAttempt, NmtTopic } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { ModulePendingNotice } from '@ui/components/ModulePendingNotice';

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

export function NmtPrepScreen() {
  const { setRoute, services } = useApp();
  const { dict } = useI18n();

  const [selectedTopic, setSelectedTopic] = useState<NmtTopic | 'all'>('all');
  const [questionCount, setQuestionCount] = useState(12);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [attempts, setAttempts] = useState<NmtAttempt[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!services.storage) {
        setAttempts([]);
        return;
      }
      const list = await services.storage.listNmtAttempts(20);
      if (active) setAttempts(list);
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage]);

  const missingModules = useMemo(() => {
    const missing: string[] = [];
    if (!services.availability.core) missing.push('src/core');
    if (!services.availability.storage) missing.push('src/storage');
    return missing;
  }, [services.availability]);

  const nmtSections = [
    {
      id: 'nmt_use_of_english',
      title: dict.nmt.sections.useOfEnglishTitle,
      desc: dict.nmt.sections.useOfEnglishDesc,
      icon: <CheckSquare size={20} />,
    },
    {
      id: 'nmt_vocabulary',
      title: dict.nmt.sections.vocabContextTitle,
      desc: dict.nmt.sections.vocabContextDesc,
      icon: <Sparkles size={20} />,
    },
    {
      id: 'nmt_matching',
      title: dict.nmt.sections.matchingTitle,
      desc: dict.nmt.sections.matchingDesc,
      icon: <Link2 size={20} />,
    },
    {
      id: 'nmt_mock',
      title: dict.nmt.sections.mockExamTitle,
      desc: dict.nmt.sections.mockExamDesc,
      icon: <Clock size={20} />,
    },
  ];

  const isEngineReady = services.availability.core && services.availability.storage;

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.nmt.title}</h1>
          <p className="page-subtitle">{dict.nmt.subtitle}</p>
        </div>
      </div>

      <ModulePendingNotice missingModules={missingModules} />

      <section className="card">
        <div className="grid-3">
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
              {[10, 12, 16, 20, 32].map((count) => (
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
      </section>

      <div className="grid-2">
        {nmtSections.map((sec) => (
          <article key={sec.id} className="card stack" style={{ justifyContent: 'space-between' }}>
            <div className="stack" style={{ gap: '8px' }}>
              <div className="row" style={{ color: 'var(--accent-primary)' }}>
                {sec.icon}
                <h2 className="card-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
                  {sec.title}
                </h2>
              </div>
              <p className="card-desc">{sec.desc}</p>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!isEngineReady}
              >
                {dict.common.start}
              </button>
            </div>
          </article>
        ))}
      </div>

      <section className="stack">
        <h2 className="card-title">{dict.nmt.attemptsHistoryTitle}</h2>
        {attempts.length === 0 ? (
          <EmptyState
            icon={<GraduationCap size={24} />}
            title={dict.nmt.emptyTitle}
            description={dict.nmt.emptyDescription}
            actions={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRoute('import-export')}
              >
                {dict.common.goToImport}
              </button>
            }
          />
        ) : (
          <div className="stack">
            {attempts.map((a) => (
              <div key={a.id} className="card row-between">
                <div>
                  <strong>{a.mode}</strong>
                  <div className="muted">{a.completedAt}</div>
                </div>
                <span className="status-pill info">
                  {a.score} / {a.maxScore}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
