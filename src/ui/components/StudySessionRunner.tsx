import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  ClozeQuestion,
  MatchingPair,
  MultipleChoiceQuestion,
  SentenceBuilderQuestion,
  WrittenCheckResult,
} from '@contracts/core';
import type { ReviewRating, StudyMode, VocabEntry } from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { speakEnglish } from '@app/speech';
import { useI18n } from '@ui/i18n';

export type ActiveQuizFormat =
  | 'multiple_choice_en_native'
  | 'multiple_choice_native_en'
  | 'matching'
  | 'cloze'
  | 'sentence_builder';

interface StudySessionRunnerProps {
  mode: StudyMode;
  quizFormat?: ActiveQuizFormat;
  queue: VocabEntry[];
  allEntries: VocabEntry[];
  onExit: () => void;
  onRestart: () => void;
}

function getPromptTranslations(
  entry: VocabEntry,
  lang: 'ru' | 'uk' | 'both'
): string[] {
  if (lang === 'ru') return entry.translations.ru;
  if (lang === 'uk') return entry.translations.uk;
  const combined = [...entry.translations.ru, ...entry.translations.uk];
  return [...new Set(combined)];
}

export function StudySessionRunner({
  mode,
  quizFormat = 'multiple_choice_en_native',
  queue,
  allEntries,
  onExit,
  onRestart,
}: StudySessionRunnerProps) {
  const { services, settings, refreshData } = useApp();
  const { dict } = useI18n();

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [writtenResult, setWrittenResult] = useState<WrittenCheckResult | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [mistakeResolvedBanner, setMistakeResolvedBanner] = useState(false);

  // Sentence builder state
  const [chosenTokenIndices, setChosenTokenIndices] = useState<number[]>([]);
  const [sentenceChecked, setSentenceChecked] = useState<boolean | null>(null);

  // Matching round state
  const [matchPairs, setMatchPairs] = useState<MatchingPair[]>([]);
  const [matchRightPool, setMatchRightPool] = useState<MatchingPair[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState<Record<string, boolean>>({});
  const [matchRoundErrorCount, setMatchRoundErrorCount] = useState(0);

  // Session tracking
  const [completedCount, setCompletedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const sessionIdRef = useRef<string>(crypto.randomUUID());
  const sessionStartMsRef = useRef<number>(Date.now());
  const cardStartMsRef = useRef<number>(Date.now());

  const currentEntry = queue[index] ?? null;
  const isMatchingMode = mode === 'quiz_matching' || (mode === 'quiz_multiple_choice' && quizFormat === 'matching');

  // Initialize matching round if matching mode
  useEffect(() => {
    if (!isMatchingMode || !services.core) return;
    const pairs = services.core.exercises.generateMatchingRound(
      queue,
      settings.translationLanguage,
      Math.min(6, queue.length)
    );
    setMatchPairs(pairs);
    setMatchRightPool([...pairs].sort((a, b) => a.right.localeCompare(b.right)));
    setMatchedIds([]);
    setSelectedLeftId(null);
    setMatchMistakes({});
    setMatchRoundErrorCount(0);
  }, [isMatchingMode, queue, services.core, settings.translationLanguage]);

  // Reset per-card state when index changes
  useEffect(() => {
    setFlipped(false);
    setTypedInput('');
    setWrittenResult(null);
    setSelectedOptionId(null);
    setChosenTokenIndices([]);
    setSentenceChecked(null);
    setMistakeResolvedBanner(false);
    cardStartMsRef.current = Date.now();
  }, [index, mode, quizFormat]);

  // Auto-play audio in listening mode or when autoPlayAudio enabled
  useEffect(() => {
    if (!currentEntry || finished || isMatchingMode) return;
    if (mode === 'listening' || settings.autoPlayAudio) {
      const customUrl =
        settings.accent === 'uk'
          ? currentEntry.audio?.ukUrl
          : currentEntry.audio?.usUrl;
      void speakEnglish(currentEntry.english, settings.accent, customUrl);
    }
  }, [currentEntry, finished, isMatchingMode, mode, settings.autoPlayAudio, settings.accent]);

  const mcQuestion: MultipleChoiceQuestion | null = useMemo(() => {
    if (!currentEntry || !services.core) return null;
    if (
      mode === 'quiz_multiple_choice' &&
      (quizFormat === 'multiple_choice_en_native' ||
        quizFormat === 'multiple_choice_native_en')
    ) {
      try {
        return services.core.exercises.generateMultipleChoiceQuestion(
          currentEntry,
          allEntries,
          quizFormat === 'multiple_choice_en_native'
            ? 'en_to_native'
            : 'native_to_en',
          settings.translationLanguage
        );
      } catch {
        return null;
      }
    }
    return null;
  }, [currentEntry, services.core, mode, quizFormat, allEntries, settings.translationLanguage]);

  const clozeQuestion: ClozeQuestion | null = useMemo(() => {
    if (!currentEntry || !services.core) return null;
    if (
      mode === 'quiz_cloze' ||
      (mode === 'quiz_multiple_choice' && quizFormat === 'cloze')
    ) {
      return services.core.exercises.generateClozeQuestion(currentEntry, allEntries);
    }
    return null;
  }, [currentEntry, services.core, mode, quizFormat, allEntries]);

  const sentenceQuestion: SentenceBuilderQuestion | null = useMemo(() => {
    if (!currentEntry || !services.core) return null;
    if (mode === 'quiz_multiple_choice' && quizFormat === 'sentence_builder') {
      return services.core.exercises.generateSentenceBuilder(
        currentEntry,
        settings.translationLanguage
      );
    }
    return null;
  }, [currentEntry, services.core, mode, quizFormat, settings.translationLanguage]);

  const finalizeSession = useCallback(
    async (finalCompleted: number, finalCorrect: number) => {
      if (!services.storage) {
        setFinished(true);
        return;
      }
      const nowIso = new Date().toISOString();
      await services.storage.saveStudySession({
        id: sessionIdRef.current,
        mode,
        deckId: queue[0]?.deckId,
        startedAt: new Date(sessionStartMsRef.current).toISOString(),
        endedAt: nowIso,
        totalItems: isMatchingMode ? matchPairs.length : queue.length,
        completedItems: finalCompleted,
        correctItems: finalCorrect,
      });
      refreshData();
      setFinished(true);
    },
    [services.storage, mode, queue, isMatchingMode, matchPairs.length, refreshData]
  );

  const recordOutcome = useCallback(
    async (
      entry: VocabEntry,
      rating: ReviewRating,
      isCorrect: boolean,
      userAnswer?: string
    ) => {
      if (!services.storage || !services.core) return;
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.slice(0, 10);
      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - cardStartMsRef.current) / 1000)
      );
      const wasNew = entry.srs.status === 'new';
      const updatedSrs = services.core.srs.review(entry.srs, rating, nowIso);

      await services.storage.saveEntry({
        ...entry,
        srs: updatedSrs,
        updatedAt: nowIso,
      });

      await services.storage.addReviewLog({
        id: crypto.randomUUID(),
        entryId: entry.id,
        deckId: entry.deckId,
        mode,
        rating,
        isCorrect,
        responseTimeMs: elapsedSec * 1000,
        userAnswer,
        expectedAnswer: entry.english,
        reviewedAt: nowIso,
      });

      if (!isCorrect) {
        await services.storage.recordMistake(
          entry.id,
          entry.deckId,
          mode,
          userAnswer,
          nowIso
        );
      } else if (mode === 'error_review') {
        await services.storage.resolveMistake(entry.id, nowIso);
        setMistakeResolvedBanner(true);
      }

      await services.storage.incrementDailyProgress(todayDate, {
        reviewedCount: 1,
        newLearnedCount: wasNew ? 1 : 0,
        correctCount: isCorrect ? 1 : 0,
        studySeconds: elapsedSec,
      });
    },
    [services.storage, services.core, mode]
  );

  const advanceOrFinish = useCallback(
    async (nextCompleted: number, nextCorrect: number) => {
      if (index + 1 >= queue.length) {
        await finalizeSession(nextCompleted, nextCorrect);
      } else {
        setIndex((i) => i + 1);
      }
    },
    [index, queue.length, finalizeSession]
  );

  const handleFlashcardRate = useCallback(
    async (rating: ReviewRating) => {
      if (!currentEntry) return;
      const isCorrect = rating !== 'again';
      await recordOutcome(currentEntry, rating, isCorrect);
      const nextCompleted = completedCount + 1;
      const nextCorrect = correctCount + (isCorrect ? 1 : 0);
      setCompletedCount(nextCompleted);
      setCorrectCount(nextCorrect);
      await advanceOrFinish(nextCompleted, nextCorrect);
    },
    [currentEntry, recordOutcome, completedCount, correctCount, advanceOrFinish]
  );

  // Keyboard shortcuts for Flashcards on Windows 11
  useEffect(() => {
    if (mode !== 'flashcards' || finished || !currentEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        void speakEnglish(currentEntry.english, settings.accent);
      } else if (flipped) {
        if (e.key === '1') void handleFlashcardRate('again');
        if (e.key === '2') void handleFlashcardRate('hard');
        if (e.key === '3') void handleFlashcardRate('good');
        if (e.key === '4') void handleFlashcardRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, finished, currentEntry, flipped, settings.accent, handleFlashcardRate]);

  const handleCheckWritten = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEntry || !services.core || writtenResult) return;
    const accepted = [currentEntry.english, ...currentEntry.synonyms];
    const result = services.core.exercises.checkWrittenAnswer(typedInput, accepted);
    setWrittenResult(result);
    await recordOutcome(
      currentEntry,
      result.isCorrect ? 'good' : 'again',
      result.isCorrect,
      typedInput.trim()
    );
    setCompletedCount((c) => c + 1);
    if (result.isCorrect) setCorrectCount((c) => c + 1);
  };

  const handleSelectOption = async (
    optionId: string,
    isCorrect: boolean,
    label: string
  ) => {
    if (!currentEntry || selectedOptionId !== null) return;
    setSelectedOptionId(optionId);
    await recordOutcome(
      currentEntry,
      isCorrect ? 'good' : 'again',
      isCorrect,
      label
    );
    setCompletedCount((c) => c + 1);
    if (isCorrect) setCorrectCount((c) => c + 1);
  };

  const handleCheckSentence = async () => {
    if (!currentEntry || !sentenceQuestion || sentenceChecked !== null) return;
    const built = chosenTokenIndices
      .map((idx) => sentenceQuestion.shuffledTokens[idx] ?? '')
      .join(' ');
    const expected = sentenceQuestion.correctTokens.join(' ');
    const ok = built === expected;
    setSentenceChecked(ok);
    await recordOutcome(currentEntry, ok ? 'good' : 'again', ok, built);
    setCompletedCount((c) => c + 1);
    if (ok) setCorrectCount((c) => c + 1);
  };

  const handleMatchRightClick = async (rightEntryId: string) => {
    if (!selectedLeftId || matchedIds.includes(rightEntryId)) return;
    const entry = queue.find((item) => item.id === selectedLeftId);
    if (!entry) return;

    if (selectedLeftId === rightEntryId) {
      const nextMatched = [...matchedIds, rightEntryId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      const hadError = Boolean(matchMistakes[rightEntryId]);
      await recordOutcome(entry, hadError ? 'hard' : 'good', !hadError);
      const nextCompleted = completedCount + 1;
      const nextCorrect = correctCount + (hadError ? 0 : 1);
      setCompletedCount(nextCompleted);
      setCorrectCount(nextCorrect);
      if (nextMatched.length >= matchPairs.length) {
        await finalizeSession(nextCompleted, nextCorrect);
      }
    } else {
      setMatchMistakes((prev) => ({ ...prev, [selectedLeftId]: true }));
      setMatchRoundErrorCount((c) => c + 1);
      setSelectedLeftId(null);
    }
  };

  if (finished) {
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - sessionStartMsRef.current) / 1000)
    );
    const accuracy =
      completedCount > 0 ? Math.round((correctCount / completedCount) * 100) : 0;

    return (
      <section className="card stack" style={{ maxWidth: 640, margin: '0 auto' }}>
        <h2 className="card-title" style={{ fontSize: '1.3rem' }}>
          {dict.study.session.summaryTitle}
        </h2>
        <div className="grid-2">
          <div className="stat-tile">
            <span className="stat-label">{dict.study.session.summaryCompleted}</span>
            <span className="stat-value">{completedCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">{dict.study.session.summaryCorrect}</span>
            <span className="stat-value">{correctCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">{dict.study.session.summaryAccuracy}</span>
            <span className="stat-value">{accuracy}%</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">{dict.study.session.summaryTime}</span>
            <span className="stat-value">{elapsedSeconds}s</span>
          </div>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn btn-primary" onClick={onRestart}>
            <RotateCcw size={16} />
            <span>{dict.study.session.restartSession}</span>
          </button>
          <button type="button" className="btn" onClick={onExit}>
            {dict.study.session.backToHub}
          </button>
        </div>
      </section>
    );
  }

  if (isMatchingMode) {
    return (
      <div className="stack" style={{ gap: '16px' }}>
        <div className="row-between">
          <span className="status-pill info">
            {dict.study.session.progressLabel}: {matchedIds.length} / {matchPairs.length}
          </span>
          <button type="button" className="btn btn-sm" onClick={onExit}>
            {dict.study.session.exitSession}
          </button>
        </div>

        <p className="muted">{dict.study.session.matchPrompt}</p>
        {matchRoundErrorCount > 0 ? (
          <div className="muted">
            {dict.study.mistakesCountLabel}: {matchRoundErrorCount}
          </div>
        ) : null}

        <div className="grid-2">
          <div className="stack">
            {matchPairs.map((pair) => {
              const isMatched = matchedIds.includes(pair.entryId);
              const isSelected = selectedLeftId === pair.entryId;
              return (
                <button
                  key={pair.entryId}
                  type="button"
                  disabled={isMatched}
                  className={`option-btn ${
                    isMatched ? 'correct' : isSelected ? 'selected' : ''
                  }`}
                  onClick={() => setSelectedLeftId(pair.entryId)}
                >
                  <span>{pair.left}</span>
                </button>
              );
            })}
          </div>
          <div className="stack">
            {matchRightPool.map((pair) => {
              const isMatched = matchedIds.includes(pair.entryId);
              return (
                <button
                  key={pair.entryId}
                  type="button"
                  disabled={isMatched || !selectedLeftId}
                  className={`option-btn ${isMatched ? 'correct' : ''}`}
                  onClick={() => void handleMatchRightClick(pair.entryId)}
                >
                  <span>{pair.right}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!currentEntry) {
    return null;
  }

  const intervals = services.core?.srs.previewIntervals(currentEntry.srs);
  const promptTranslations =
    mode === 'translate_ru_en'
      ? currentEntry.translations.ru
      : mode === 'translate_uk_en'
      ? currentEntry.translations.uk
      : getPromptTranslations(currentEntry, settings.translationLanguage);

  const ipaDisplay =
    settings.accent === 'uk'
      ? currentEntry.ipa.uk || currentEntry.ipa.general || currentEntry.ipa.us
      : currentEntry.ipa.us || currentEntry.ipa.general || currentEntry.ipa.uk;

  return (
    <div className="stack" style={{ gap: '16px', maxWidth: 740, margin: '0 auto', width: '100%' }}>
      <div className="row-between">
        <span className="status-pill info">
          {dict.study.session.progressLabel}: {index + 1} / {queue.length}
        </span>
        <div className="row">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              void speakEnglish(
                currentEntry.english,
                settings.accent,
                settings.accent === 'uk'
                  ? currentEntry.audio?.ukUrl
                  : currentEntry.audio?.usUrl
              )
            }
          >
            <Volume2 size={15} />
            <span>{settings.accent.toUpperCase()}</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={onExit}>
            {dict.study.session.exitSession}
          </button>
        </div>
      </div>

      {/* FLASHCARDS + SRS */}
      {mode === 'flashcards' ? (
        <div className="flashcard-stage">
          <div className="stack" style={{ gap: '10px' }}>
            <div className="row">
              <span className="status-pill info">
                {dict.library.kinds[currentEntry.kind]}
              </span>
              {currentEntry.cefr ? (
                <span className="status-pill">{currentEntry.cefr}</span>
              ) : null}
            </div>
            <div className="flashcard-word">{currentEntry.english}</div>
            {settings.showIpa && ipaDisplay ? (
              <div className="muted" style={{ fontFamily: 'var(--font-mono)' }}>
                /{ipaDisplay.replace(/^\/|\/$/g, '')}/
              </div>
            ) : null}
            {settings.showExamplesOnFront && currentEntry.examples[0] ? (
              <div className="muted">{currentEntry.examples[0].english}</div>
            ) : null}
          </div>

          {flipped ? (
            <div
              className="stack"
              style={{
                paddingTop: '14px',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              {currentEntry.translations.ru.length > 0 &&
              settings.translationLanguage !== 'uk' ? (
                <div>
                  <strong>RU:</strong> {currentEntry.translations.ru.join('; ')}
                </div>
              ) : null}
              {currentEntry.translations.uk.length > 0 &&
              settings.translationLanguage !== 'ru' ? (
                <div>
                  <strong>UK:</strong> {currentEntry.translations.uk.join('; ')}
                </div>
              ) : null}
              {currentEntry.examples.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'var(--bg-surface-alt)',
                    fontSize: '0.9rem',
                  }}
                >
                  <div>{ex.english}</div>
                  {ex.translationRu || ex.translationUk ? (
                    <div className="muted">
                      {ex.translationRu ?? ex.translationUk}
                    </div>
                  ) : null}
                </div>
              ))}
              {currentEntry.notes ? (
                <div className="muted">{currentEntry.notes}</div>
              ) : null}

              {intervals ? (
                <div className="srs-rating-grid" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="srs-btn again"
                    onClick={() => void handleFlashcardRate('again')}
                  >
                    <span>{dict.study.session.rateAgain}</span>
                    <small>
                      {intervals.againMinutes} {dict.study.session.minutesShort}
                    </small>
                  </button>
                  <button
                    type="button"
                    className="srs-btn hard"
                    onClick={() => void handleFlashcardRate('hard')}
                  >
                    <span>{dict.study.session.rateHard}</span>
                    <small>
                      {intervals.hardDays} {dict.study.session.daysShort}
                    </small>
                  </button>
                  <button
                    type="button"
                    className="srs-btn good"
                    onClick={() => void handleFlashcardRate('good')}
                  >
                    <span>{dict.study.session.rateGood}</span>
                    <small>
                      {intervals.goodDays} {dict.study.session.daysShort}
                    </small>
                  </button>
                  <button
                    type="button"
                    className="srs-btn easy"
                    onClick={() => void handleFlashcardRate('easy')}
                  >
                    <span>{dict.study.session.rateEasy}</span>
                    <small>
                      {intervals.easyDays} {dict.study.session.daysShort}
                    </small>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="stack" style={{ gap: '8px' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setFlipped(true)}
              >
                {dict.study.session.showAnswer}
              </button>
              <span className="muted" style={{ textAlign: 'center', fontSize: '0.78rem' }}>
                {dict.study.session.flipHint}
              </span>
            </div>
          )}
        </div>
      ) : null}

      {/* WRITTEN RECALL: SPELLING, TRANSLATE RU/UK->EN, LISTENING, ERROR REVIEW */}
      {mode === 'spelling' ||
      mode === 'translate_ru_en' ||
      mode === 'translate_uk_en' ||
      mode === 'listening' ||
      mode === 'error_review' ? (
        <form className="flashcard-stage" onSubmit={(e) => void handleCheckWritten(e)}>
          <div className="stack" style={{ gap: '10px' }}>
            {mode === 'listening' ? (
              <div className="row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void speakEnglish(currentEntry.english, settings.accent)}
                >
                  <Volume2 size={18} />
                  <span>{dict.study.session.playAudioAgain}</span>
                </button>
              </div>
            ) : (
              <div className="flashcard-word" style={{ fontSize: '1.4rem' }}>
                {promptTranslations.join('; ') || currentEntry.english}
              </div>
            )}

            {mode !== 'listening' && settings.showIpa && ipaDisplay ? (
              <div className="muted" style={{ fontFamily: 'var(--font-mono)' }}>
                /{ipaDisplay.replace(/^\/|\/$/g, '')}/
              </div>
            ) : null}
          </div>

          <input
            type="text"
            className="input"
            autoFocus
            disabled={writtenResult !== null}
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={dict.study.session.typeAnswerPlaceholder}
          />

          {writtenResult ? (
            <div className="stack" style={{ gap: '10px' }}>
              <div className="row">
                <span
                  className={`status-pill ${
                    writtenResult.isCorrect ? 'success' : 'warning'
                  }`}
                >
                  {writtenResult.isCorrect ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <XCircle size={14} />
                  )}
                  <span>
                    {writtenResult.isCorrect
                      ? dict.study.session.correctBadge
                      : dict.study.session.incorrectBadge}
                  </span>
                </span>
                {mistakeResolvedBanner ? (
                  <span className="status-pill success">
                    {dict.study.session.mistakeResolved}
                  </span>
                ) : null}
              </div>

              <div className="diff-strip">
                {writtenResult.charDiffs.map((item, idx) => (
                  <span key={idx} className={`diff-char ${item.status}`}>
                    {item.char === ' ' ? '␣' : item.char}
                  </span>
                ))}
              </div>

              <div>
                <strong>{dict.study.session.expectedLabel}:</strong> {currentEntry.english}
                {promptTranslations.length > 0 ? ` — ${promptTranslations.join('; ')}` : ''}
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void advanceOrFinish(completedCount, correctCount)}
              >
                {dict.common.next}
              </button>
            </div>
          ) : (
            <button type="submit" className="btn btn-primary">
              {dict.study.session.checkAnswer}
            </button>
          )}
        </form>
      ) : null}

      {/* MULTIPLE CHOICE & CLOZE QUIZZES */}
      {(mode === 'quiz_multiple_choice' || mode === 'quiz_cloze') &&
      !isMatchingMode &&
      quizFormat !== 'sentence_builder' ? (
        <div className="flashcard-stage">
          {clozeQuestion && (mode === 'quiz_cloze' || quizFormat === 'cloze') ? (
            <>
              <div className="flashcard-word" style={{ fontSize: '1.25rem' }}>
                {clozeQuestion.sentenceWithGap}
              </div>
              <div className="stack" style={{ gap: '8px' }}>
                {clozeQuestion.options.map((opt) => {
                  const chosen = selectedOptionId === opt.id;
                  const cls =
                    selectedOptionId === null
                      ? ''
                      : opt.isCorrect
                      ? 'correct'
                      : chosen
                      ? 'wrong'
                      : '';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={selectedOptionId !== null}
                      className={`option-btn ${cls}`}
                      onClick={() =>
                        void handleSelectOption(opt.id, opt.isCorrect, opt.label)
                      }
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : mcQuestion ? (
            <>
              <div className="flashcard-word" style={{ fontSize: '1.5rem' }}>
                {mcQuestion.prompt}
              </div>
              <div className="stack" style={{ gap: '8px' }}>
                {mcQuestion.options.map((opt) => {
                  const chosen = selectedOptionId === opt.id;
                  const cls =
                    selectedOptionId === null
                      ? ''
                      : opt.isCorrect
                      ? 'correct'
                      : chosen
                      ? 'wrong'
                      : '';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={selectedOptionId !== null}
                      className={`option-btn ${cls}`}
                      onClick={() =>
                        void handleSelectOption(opt.id, opt.isCorrect, opt.label)
                      }
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="notice-banner warning">{dict.study.noCardsForMode}</div>
          )}

          {selectedOptionId !== null ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void advanceOrFinish(completedCount, correctCount)}
            >
              {dict.common.next}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* SENTENCE BUILDER */}
      {mode === 'quiz_multiple_choice' && quizFormat === 'sentence_builder' ? (
        <div className="flashcard-stage">
          {sentenceQuestion ? (
            <>
              <div className="stack" style={{ gap: '6px' }}>
                <span className="muted">{dict.study.session.sentencePrompt}</span>
                <div className="flashcard-word" style={{ fontSize: '1.3rem' }}>
                  {sentenceQuestion.prompt}
                </div>
              </div>

              <div
                style={{
                  minHeight: 54,
                  padding: '10px',
                  borderRadius: '12px',
                  border: '1px dashed var(--border-strong)',
                  background: 'var(--bg-surface-alt)',
                }}
                className="chip-pool"
              >
                {chosenTokenIndices.map((tokIdx, pos) => (
                  <button
                    key={`${tokIdx}-${pos}`}
                    type="button"
                    className="token-chip"
                    disabled={sentenceChecked !== null}
                    onClick={() =>
                      setChosenTokenIndices((prev) =>
                        prev.filter((_, i) => i !== pos)
                      )
                    }
                  >
                    {sentenceQuestion.shuffledTokens[tokIdx]}
                  </button>
                ))}
              </div>

              <div className="chip-pool">
                {sentenceQuestion.shuffledTokens.map((tok, tokIdx) => {
                  const used = chosenTokenIndices.includes(tokIdx);
                  return (
                    <button
                      key={`${tok}-${tokIdx}`}
                      type="button"
                      disabled={used || sentenceChecked !== null}
                      className="token-chip"
                      style={{ opacity: used ? 0.35 : 1 }}
                      onClick={() =>
                        setChosenTokenIndices((prev) => [...prev, tokIdx])
                      }
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>

              {sentenceChecked === null ? (
                <div className="row">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setChosenTokenIndices([])}
                  >
                    {dict.study.session.clearTokens}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={
                      chosenTokenIndices.length !==
                      sentenceQuestion.shuffledTokens.length
                    }
                    onClick={() => void handleCheckSentence()}
                  >
                    {dict.study.session.checkAnswer}
                  </button>
                </div>
              ) : (
                <div className="stack" style={{ gap: '8px' }}>
                  <span
                    className={`status-pill ${
                      sentenceChecked ? 'success' : 'warning'
                    }`}
                  >
                    {sentenceChecked
                      ? dict.study.session.correctBadge
                      : `${dict.study.session.expectedLabel}: ${sentenceQuestion.correctTokens.join(' ')}`}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      void advanceOrFinish(completedCount, correctCount)
                    }
                  >
                    {dict.common.next}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="notice-banner warning">{dict.study.noCardsForMode}</div>
          )}
        </div>
      ) : null}
    </div>
  );
}
