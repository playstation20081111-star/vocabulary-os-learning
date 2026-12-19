import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Headphones,
  GraduationCap,
  Keyboard,
  Languages,
  Layers,
  ListChecks,
  Volume2,
} from 'lucide-react';
import type { Deck, StudyMode, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { getSpeechDiagnostics, speakEnglish, type SpeechDiagnostics } from '@app/speech';
import { useI18n } from '@ui/i18n';
import {
  StudySessionRunner,
  type ActiveQuizFormat,
} from '@ui/components/StudySessionRunner';
import { StarterPacksCard } from '@ui/components/StarterPacksCard';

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
    tone: 'blue' | 'cyan' | 'teal' | 'emerald' | 'amber' | 'red';
    badge?: string;
  }> = [
    {
      id: 'spelling',
      title: dict.study.modes.spellingTitle,
      desc: dict.study.modes.spellingDesc,
      icon: <Keyboard size={20} />,
      tone: 'cyan',
    },
    {
      id: 'translate_ru_en',
      title: dict.study.modes.translateRuTitle,
      desc: dict.study.modes.translateRuDesc,
      icon: <Languages size={20} />,
      tone: 'teal',
    },
    {
      id: 'translate_uk_en',
      title: dict.study.modes.translateUkTitle,
      desc: dict.study.modes.translateUkDesc,
      icon: <Languages size={20} />,
      tone: 'emerald',
    },
    {
      id: 'listening',
      title: dict.study.modes.listeningTitle,
      desc: dict.study.modes.listeningDesc,
      icon: <Headphones size={20} />,
      tone: 'blue',
    },
    {
      id: 'quiz_multiple_choice',
      title: dict.study.modes.quizzesTitle,
      desc: dict.study.modes.quizzesDesc,
      icon: <ListChecks size={20} />,
      tone: 'amber',
    },
    {
      id: 'error_review',
      title: dict.study.modes.mistakesTitle,
      desc: dict.study.modes.mistakesDesc,
      icon: <AlertTriangle size={20} />,
      tone: 'red',
      badge: `${unresolvedMistakeEntryIds.length}`,
    },
  ];

  const sessionOptionsLabel =
    dict.nav.study === 'Study'
      ? 'Session options & speech'
      : dict.nav.study === 'Тренування'
      ? 'Налаштування сесії та вимова'
      : 'Настройки сессии и озвучка';

  return (
    <div className="stack lg-page-calm">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{dict.study.title}</h1>
          <p className="page-subtitle">{dict.study.subtitle}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRoute('nmt')}>
          <GraduationCap size={16} />
          <span>{dict.nav.nmt}</span>
        </button>
      </header>

      {entriesLoaded && allEntries.length === 0 ? (
        <div className="stack lg-enter lg-enter-1" style={{ gap: 16 }}>
          <StarterPacksCard />
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRoute('import-export')}
            >
              {dict.common.goToImport}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setRoute('course')}
            >
              {dict.nav.study === 'Study'
                ? 'Open course'
                : dict.nav.study === 'Тренування'
                ? 'Відкрити курс'
                : 'Открыть курс'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Single dominant Flashcards CTA */}
          <section className="lg-hero-spotlight lg-enter lg-enter-1">
            <div className="row-between" style={{ flexWrap: 'wrap', gap: 16 }}>
              <div className="row" style={{ gap: 14, flex: '1 1 260px', minWidth: 0 }}>
                <span className="lg-icon-badge lg-icon-lg blue">
                  <Layers size={23} />
                </span>
                <div className="stack" style={{ gap: 3, minWidth: 0 }}>
                  <span className="lg-hero-kicker tabular-nums">
                    {dict.study.dueCountLabel}: {scopedDueCount}
                  </span>
                  <h2 className="lg-hero-title" style={{ fontSize: 'clamp(1.22rem, 2.5vw, 1.55rem)' }}>
                    {dict.study.modes.flashcardsTitle}
                  </h2>
                  <p className="lg-hero-desc" style={{ fontSize: '0.88rem' }}>
                    {dict.study.modes.flashcardsDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={allEntries.length === 0}
                onClick={() => startSession('flashcards')}
              >
                {dict.common.start}
              </button>
            </div>
          </section>

          {launchError && <div className="glass-alert warning">{launchError}</div>}

          {/* Clean 2-col practice mode grid */}
          <div className="bento-2 lg-enter lg-enter-2">
            {modes.map((mode) => {
              const disabled =
                allEntries.length === 0 ||
                (mode.id === 'error_review' && unresolvedMistakeEntryIds.length === 0);
              return (
                <button
                  key={mode.id}
                  type="button"
                  className="lg-mode-tile"
                  disabled={disabled}
                  onClick={() => startSession(mode.id)}
                >
                  <div className="row-between" style={{ width: '100%', gap: 12 }}>
                    <span className={`lg-icon-badge ${mode.tone}`}>{mode.icon}</span>
                    {mode.badge && unresolvedMistakeEntryIds.length > 0 && (
                      <span className="meta-inline tabular-nums" style={{ fontWeight: 700, color: 'var(--status-danger)' }}>
                        {mode.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 660, color: 'var(--text-primary)' }}>
                      {mode.title}
                    </div>
                    <div className="meta-inline" style={{ marginTop: 2 }}>
                      {mode.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Progressive disclosure: Deck, Limit, Quiz format & Speech check */}
          <details className="lg-disclosure lg-enter lg-enter-3">
            <summary>
              <span className="row" style={{ gap: 10 }}>
                <Volume2 size={17} style={{ color: 'var(--text-muted)' }} />
                <span>{sessionOptionsLabel}</span>
              </span>
            </summary>
            <div className="lg-disclosure-body stack" style={{ gap: 14 }}>
              <div className="bento-3" style={{ gap: 10 }}>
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

              <div className="stack" style={{ gap: 8, paddingTop: 6, borderTop: '1px solid var(--inset-divider)' }}>
                <span className="field-label">{dict.study.speechLabTitle}</span>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="glass-input"
                    style={{ flex: '1 1 200px' }}
                    value={speechText}
                    onChange={(e) => setSpeechText(e.target.value)}
                    placeholder={dict.study.speechLabPlaceholder}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleSpeakTest('uk')}
                  >
                    <Volume2 size={14} />
                    <span>{dict.study.speakUk}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleSpeakTest('us')}
                  >
                    <Volume2 size={14} />
                    <span>{dict.study.speakUs}</span>
                  </button>
                </div>
                <div className="meta-inline">
                  UK: {diagnostics.ukVoiceName ?? dict.study.voiceUnavailable} · US:{' '}
                  {diagnostics.usVoiceName ?? dict.study.voiceUnavailable}
                  {speechStatusMsg ? ` · ${speechStatusMsg}` : ''}
                </div>
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
