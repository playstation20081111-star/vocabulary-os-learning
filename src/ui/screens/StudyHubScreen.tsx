import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Headphones,
  Keyboard,
  Languages,
  Layers,
  ListChecks,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { StudyMode } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { getSpeechDiagnostics, speakEnglish, type SpeechDiagnostics } from '@app/speech';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { ModulePendingNotice } from '@ui/components/ModulePendingNotice';

export function StudyHubScreen() {
  const { setRoute, services } = useApp();
  const { dict } = useI18n();

  const [dueCount, setDueCount] = useState(0);
  const [mistakesCount, setMistakesCount] = useState(0);
  const [speechText, setSpeechText] = useState('schedule');
  const [speechStatusMsg, setSpeechStatusMsg] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<SpeechDiagnostics>(() =>
    getSpeechDiagnostics()
  );

  useEffect(() => {
    const refreshVoices = () => setDiagnostics(getSpeechDiagnostics());
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () =>
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    }
    return undefined;
  }, []);

  useEffect(() => {
    let active = true;
    async function loadCounts() {
      if (!services.storage) {
        setDueCount(0);
        setMistakesCount(0);
        return;
      }
      const [due, mistakes] = await Promise.all([
        services.storage.listDueEntries(new Date().toISOString()),
        services.storage.listMistakes(true),
      ]);
      if (!active) return;
      setDueCount(due.length);
      setMistakesCount(mistakes.length);
    }
    void loadCounts();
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

  const modes: Array<{
    id: StudyMode;
    title: string;
    desc: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'flashcards',
      title: dict.study.modes.flashcardsTitle,
      desc: dict.study.modes.flashcardsDesc,
      icon: <Layers size={20} />,
      badge: `${dict.study.dueCountLabel}: ${dueCount}`,
    },
    {
      id: 'spelling',
      title: dict.study.modes.spellingTitle,
      desc: dict.study.modes.spellingDesc,
      icon: <Keyboard size={20} />,
    },
    {
      id: 'translate_ru_en',
      title: dict.study.modes.translateRuTitle,
      desc: dict.study.modes.translateRuDesc,
      icon: <Languages size={20} />,
    },
    {
      id: 'translate_uk_en',
      title: dict.study.modes.translateUkTitle,
      desc: dict.study.modes.translateUkDesc,
      icon: <Languages size={20} />,
    },
    {
      id: 'listening',
      title: dict.study.modes.listeningTitle,
      desc: dict.study.modes.listeningDesc,
      icon: <Headphones size={20} />,
    },
    {
      id: 'quiz_multiple_choice',
      title: dict.study.modes.quizzesTitle,
      desc: dict.study.modes.quizzesDesc,
      icon: <ListChecks size={20} />,
    },
    {
      id: 'error_review',
      title: dict.study.modes.mistakesTitle,
      desc: dict.study.modes.mistakesDesc,
      icon: <AlertTriangle size={20} />,
      badge: `${dict.study.mistakesCountLabel}: ${mistakesCount}`,
    },
  ];

  const handleSpeakTest = async (accent: 'uk' | 'us') => {
    const res = await speakEnglish(speechText, accent);
    if (!res.ok) {
      setSpeechStatusMsg(dict.study.voiceUnavailable);
    } else if (res.usedFallbackVoice) {
      setSpeechStatusMsg(dict.study.voiceFallback);
    } else {
      setSpeechStatusMsg(dict.study.voiceFound);
    }
  };

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.study.title}</h1>
          <p className="page-subtitle">{dict.study.subtitle}</p>
        </div>
      </div>

      <ModulePendingNotice missingModules={missingModules} />

      <div className="grid-2">
        {modes.map((mode) => (
          <article key={mode.id} className="card stack" style={{ justifyContent: 'space-between' }}>
            <div className="stack" style={{ gap: '8px' }}>
              <div className="row-between">
                <div className="row" style={{ color: 'var(--accent-primary)' }}>
                  {mode.icon}
                  <h2 className="card-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
                    {mode.title}
                  </h2>
                </div>
                {mode.badge ? <span className="status-pill">{mode.badge}</span> : null}
              </div>
              <p className="card-desc">{mode.desc}</p>
            </div>

            <div className="row" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!services.availability.core || !services.availability.storage}
              >
                {dict.common.start}
              </button>
            </div>
          </article>
        ))}
      </div>

      <section className="card stack">
        <div className="row">
          <Volume2 size={18} />
          <h2 className="card-title" style={{ margin: 0 }}>
            {dict.study.speechLabTitle}
          </h2>
        </div>
        <p className="card-desc">{dict.study.speechLabDesc}</p>

        <div className="row">
          <input
            type="text"
            className="input"
            style={{ flex: '1 1 240px' }}
            value={speechText}
            onChange={(e) => setSpeechText(e.target.value)}
            placeholder={dict.study.speechLabPlaceholder}
          />
          <button
            type="button"
            className="btn"
            onClick={() => void handleSpeakTest('uk')}
          >
            <Volume2 size={16} />
            <span>{dict.study.speakUk}</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void handleSpeakTest('us')}
          >
            <Volume2 size={16} />
            <span>{dict.study.speakUs}</span>
          </button>
        </div>

        <div className="row muted">
          <span>
            UK: {diagnostics.ukVoiceName ?? dict.study.voiceUnavailable} · US:{' '}
            {diagnostics.usVoiceName ?? dict.study.voiceUnavailable}
          </span>
          {speechStatusMsg ? (
            <span className="status-pill info">{speechStatusMsg}</span>
          ) : null}
        </div>
      </section>

      {!services.availability.core || dueCount === 0 ? (
        <EmptyState
          icon={<Sparkles size={24} />}
          title={dict.study.emptyTitle}
          description={dict.study.emptyDescription}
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
      ) : null}
    </div>
  );
}
