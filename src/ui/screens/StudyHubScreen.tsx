import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Headphones,
  GraduationCap,
  Keyboard,
  Languages,
  Layers,
  ListChecks,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { Deck, StudyMode, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { getSpeechDiagnostics, speakEnglish, type SpeechDiagnostics } from '@app/speech';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import {
  StudySessionRunner,
  type ActiveQuizFormat,
} from '@ui/components/StudySessionRunner';

export function StudyHubScreen() {
  const {
    setRoute,
    services,
    storageReady,
    dataVersion,
    requestedStudyMode,
    setRequestedStudyMode,
    settings,
  } = useApp();
  const { dict } = useI18n();

  const [decks, setDecks] = useState<Deck[]>([]);
  const [allEntries, setAllEntries] = useState<VocabEntry[]>([]);
  const [dueEntries, setDueEntries] = useState<VocabEntry[]>([]);
  const [unresolvedMistakeEntryIds, setUnresolvedMistakeEntryIds] = useState<
    string[]
  >([]);

  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [sessionLimit, setSessionLimit] = useState<number>(20);
  const [quizFormat, setQuizFormat] = useState<ActiveQuizFormat>(
    'multiple_choice_en_native'
  );

  const [activeMode, setActiveMode] = useState<StudyMode | null>(null);
  const [activeQueue, setActiveQueue] = useState<VocabEntry[]>([]);
  const [sessionGeneration, setSessionGeneration] = useState(0);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [entriesLoaded, setEntriesLoaded] = useState(false);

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
    async function load() {
      if (!storageReady || !services.storage) return;
      const nowIso = new Date().toISOString();
      const [loadedDecks, entries, due, mistakes] = await Promise.all([
        services.storage.listDecks(),
        services.storage.listEntries(),
        services.storage.listDueEntries(nowIso),
        services.storage.listMistakes(true),
      ]);
      if (!active) return;
      setDecks(loadedDecks);
      setAllEntries(entries);
      setDueEntries(due);
      setUnresolvedMistakeEntryIds([...new Set(mistakes.map((m) => m.entryId))]);
      setEntriesLoaded(true);
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage, storageReady, dataVersion]);

  const startSession = useCallback(
    (mode: StudyMode) => {
      if (!services.core) return;
      setLaunchError(null);
      const scoped =
        selectedDeckId === 'all'
          ? allEntries
          : allEntries.filter((e) => e.deckId === selectedDeckId);

      let candidates: VocabEntry[] = [];

      if (mode === 'flashcards') {
        const scopedDue =
          selectedDeckId === 'all'
            ? dueEntries
            : dueEntries.filter((e) => e.deckId === selectedDeckId);
        candidates = scopedDue.length > 0 ? scopedDue : scoped;
      } else if (mode === 'translate_ru_en') {
        candidates = scoped.filter((e) => e.translations.ru.length > 0);
      } else if (mode === 'translate_uk_en') {
        candidates = scoped.filter((e) => e.translations.uk.length > 0);
      } else if (mode === 'error_review') {
        candidates = allEntries.filter((e) =>
          unresolvedMistakeEntryIds.includes(e.id)
        );
      } else if (mode === 'quiz_multiple_choice') {
        if (
          quizFormat === 'multiple_choice_en_native' ||
          quizFormat === 'multiple_choice_native_en'
        ) {
          const hasSelectedTranslation = (entry: VocabEntry) =>
            settings.translationLanguage === 'ru'
              ? entry.translations.ru.length > 0
              : settings.translationLanguage === 'uk'
              ? entry.translations.uk.length > 0
              : entry.translations.ru.length > 0 || entry.translations.uk.length > 0;
          const validPool = scoped.filter(hasSelectedTranslation);
          const distinctAnswers = new Set(
            validPool
              .map((entry) =>
                quizFormat === 'multiple_choice_en_native'
                  ? settings.translationLanguage === 'ru'
                    ? entry.translations.ru[0]
                    : settings.translationLanguage === 'uk'
                    ? entry.translations.uk[0]
                    : entry.translations.ru[0] ?? entry.translations.uk[0]
                  : services.core!.filter.normalizeEnglish(entry.english)
              )
              .filter(Boolean)
              .map((value) => services.core!.filter.normalizeEnglish(value!))
          );
          candidates = distinctAnswers.size >= 4 ? validPool : [];
        } else if (quizFormat === 'matching') {
          const validPool = scoped.filter((entry) =>
            settings.translationLanguage === 'ru'
              ? entry.translations.ru.length > 0
              : settings.translationLanguage === 'uk'
              ? entry.translations.uk.length > 0
              : entry.translations.ru.length > 0 || entry.translations.uk.length > 0
          );
          const answers = validPool.map((entry) =>
            settings.translationLanguage === 'ru'
              ? entry.translations.ru[0]
              : settings.translationLanguage === 'uk'
              ? entry.translations.uk[0]
              : entry.translations.ru[0] ?? entry.translations.uk[0]
          ).filter(Boolean);
          candidates = new Set(answers.map((value) => services.core!.filter.normalizeEnglish(value!))).size >= 2 ? validPool : [];
        } else if (quizFormat === 'cloze') {
          candidates = scoped.filter(
            (e) =>
              services.core?.exercises.generateClozeQuestion(e, scoped) !== null
          );
        } else if (quizFormat === 'sentence_builder') {
          candidates = scoped.filter(
            (e) =>
              services.core?.exercises.generateSentenceBuilder(e, 'both') !== null
          );
        }
      } else {
        candidates = scoped;
      }

      if (candidates.length === 0) {
        setLaunchError(dict.study.noCardsForMode);
        return;
      }

      setActiveQueue(candidates.slice(0, sessionLimit));
      setSessionGeneration((generation) => generation + 1);
      setActiveMode(mode);
    },
    [
      services.core,
      settings.translationLanguage,
      selectedDeckId,
      allEntries,
      dueEntries,
      unresolvedMistakeEntryIds,
      quizFormat,
      sessionLimit,
      dict.study.noCardsForMode,
    ]
  );

  // Handle deep-link launch from Dashboard / Stats
  useEffect(() => {
    if (!requestedStudyMode || !storageReady || !entriesLoaded) return;
    if (allEntries.length > 0) {
      startSession(requestedStudyMode);
    }
    setRequestedStudyMode(null);
  }, [requestedStudyMode, storageReady, entriesLoaded, allEntries.length, startSession, setRequestedStudyMode]);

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

  if (activeMode && activeQueue.length > 0) {
    return (
      <StudySessionRunner
        key={sessionGeneration}
        mode={activeMode}
        quizFormat={quizFormat}
        queue={activeQueue}
        allEntries={allEntries}
        onExit={() => setActiveMode(null)}
        onRestart={() => startSession(activeMode)}
      />
    );
  }

  const scopedDueCount =
    selectedDeckId === 'all'
      ? dueEntries.length
      : dueEntries.filter((e) => e.deckId === selectedDeckId).length;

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
      badge: `${dict.study.dueCountLabel}: ${scopedDueCount}`,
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
      badge: `${dict.study.mistakesCountLabel}: ${unresolvedMistakeEntryIds.length}`,
    },
  ];

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.study.title}</h1>
          <p className="page-subtitle">{dict.study.subtitle}</p>
        </div>
        <button type="button" className="btn" onClick={() => setRoute('nmt')}>
          <GraduationCap size={16} />{dict.nav.nmt}
        </button>
      </div>

      <section className="card">
        <div className="grid-3">
          <div className="field-group">
            <label className="field-label">{dict.study.deckScopeLabel}</label>
            <select
              className="select"
              value={selectedDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
            >
              <option value="all">{dict.study.allDecksScope}</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">{dict.study.sessionLimitLabel}</label>
            <select
              className="select"
              value={sessionLimit}
              onChange={(e) => setSessionLimit(Number(e.target.value))}
            >
              {[10, 20, 30, 50].map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">{dict.study.quizFormatLabel}</label>
            <select
              className="select"
              value={quizFormat}
              onChange={(e) => setQuizFormat(e.target.value as ActiveQuizFormat)}
            >
              <option value="multiple_choice_en_native">
                {dict.study.quizFormats.multiple_choice_en_native}
              </option>
              <option value="multiple_choice_native_en">
                {dict.study.quizFormats.multiple_choice_native_en}
              </option>
              <option value="matching">{dict.study.quizFormats.matching}</option>
              <option value="cloze">{dict.study.quizFormats.cloze}</option>
              <option value="sentence_builder">
                {dict.study.quizFormats.sentence_builder}
              </option>
            </select>
          </div>
        </div>
      </section>

      {launchError ? (
        <div className="notice-banner warning">{launchError}</div>
      ) : null}

      <div className="grid-2">
        {modes.map((mode) => (
          <article
            key={mode.id}
            className="card stack"
            style={{ justifyContent: 'space-between' }}
          >
            <div className="stack" style={{ gap: '8px' }}>
              <div className="row-between">
                <div className="row" style={{ color: 'var(--accent-primary)' }}>
                  {mode.icon}
                  <h2
                    className="card-title"
                    style={{ margin: 0, color: 'var(--text-primary)' }}
                  >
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
                disabled={
                  allEntries.length === 0 ||
                  (mode.id === 'error_review' &&
                    unresolvedMistakeEntryIds.length === 0)
                }
                onClick={() => startSession(mode.id)}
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

      {allEntries.length === 0 ? (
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
