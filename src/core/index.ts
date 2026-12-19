import type {
  CoreServices, IExerciseEngine, INmtEngine, ISrsEngine, IStatsService,
  IVocabFilterService, MultipleChoiceQuestion, NmtBuildOptions, NmtQuestionSet,
} from '../contracts/core';
import type { NmtAttempt, NmtQuestion, ReviewRating, SrsState, TranslationLanguage, VocabEntry } from '../contracts/models';

const DAY = 86_400_000;
const iso = (time: number): string => new Date(time).toISOString();
const parseTime = (value: string): number => {
  const result = Date.parse(value);
  if (!Number.isFinite(result)) throw new RangeError(`Invalid ISO date: ${value}`);
  return result;
};

export function normalizeEnglish(text: string): string {
  return text.normalize('NFKC').toLocaleLowerCase('en').trim()
    .replace(/[’‘`]/g, "'").replace(/[‐‑‒–—]/g, '-')
    .replace(/\s+/g, ' ').replace(/[.!?]+$/g, '').trim();
}

function makeSrs(): ISrsEngine {
  const interval = (state: SrsState, rating: ReviewRating): number => {
    if (rating === 'again') return 0;
    if (state.repetitions === 0) return rating === 'easy' ? 4 : rating === 'hard' ? 1 : 1;
    if (state.repetitions === 1) return rating === 'easy' ? 6 : rating === 'hard' ? 2 : 3;
    const factor = rating === 'hard' ? Math.max(1.3, state.easeFactor - 0.15)
      : rating === 'easy' ? state.easeFactor + 0.15 : state.easeFactor;
    return Math.max(1, Math.round(state.intervalDays * factor));
  };
  return {
    createInitialState(nowIso = new Date().toISOString()): SrsState {
      parseTime(nowIso);
      return { status: 'new', easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: nowIso };
    },
    review(currentState, rating, nowIso = new Date().toISOString()): SrsState {
      const now = parseTime(nowIso);
      if (!Number.isFinite(currentState.easeFactor) || currentState.easeFactor < 1.3 || currentState.easeFactor > 5 || currentState.repetitions < 0) {
        throw new RangeError('Invalid SRS state');
      }
      if (rating === 'again') return { ...currentState, status: 'learning', intervalDays: 0, repetitions: 0,
        lapses: currentState.lapses + 1, easeFactor: Math.max(1.3, currentState.easeFactor - 0.2), dueAt: iso(now + 10 * 60_000), lastReviewedAt: nowIso };
      const days = interval(currentState, rating);
      const easeFactor = Math.min(5, Math.max(1.3, currentState.easeFactor + (rating === 'easy' ? 0.15 : rating === 'hard' ? -0.15 : 0)));
      const repetitions = currentState.repetitions + 1;
      return { ...currentState, status: days >= 21 ? 'mastered' : days > 1 ? 'review' : 'learning', easeFactor,
        intervalDays: days, repetitions, dueAt: iso(now + days * DAY), lastReviewedAt: nowIso };
    },
    previewIntervals(currentState, nowIso = new Date().toISOString()) {
      parseTime(nowIso);
      return { againMinutes: 10, hardDays: interval(currentState, 'hard'), goodDays: interval(currentState, 'good'), easyDays: interval(currentState, 'easy') };
    },
    isDue(state, nowIso = new Date().toISOString()) { return parseTime(state.dueAt) <= parseTime(nowIso); },
  };
}

function unique(values: string[]): string[] { return [...new Set(values.map(v => v.trim()).filter(Boolean))]; }
function nativeValues(entry: VocabEntry, lang: TranslationLanguage): string[] {
  return unique([...(lang !== 'uk' ? entry.translations.ru : []), ...(lang !== 'ru' ? entry.translations.uk : [])]);
}
function randomIndex(length: number): number { return Math.floor(Math.random() * length); }
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) { const j = randomIndex(i + 1); [copy[i], copy[j]] = [copy[j]!, copy[i]!]; }
  return copy;
}
function charDiff(user: string, expected: string) {
  const rows = Array.from({ length: user.length + 1 }, () => Array<number>(expected.length + 1).fill(0));
  for (let i = 0; i <= user.length; i++) rows[i]![0] = i;
  for (let j = 0; j <= expected.length; j++) rows[0]![j] = j;
  for (let i = 1; i <= user.length; i++) for (let j = 1; j <= expected.length; j++) {
    rows[i]![j] = user[i - 1] === expected[j - 1] ? rows[i - 1]![j - 1]! : 1 + Math.min(rows[i - 1]![j]!, rows[i]![j - 1]!, rows[i - 1]![j - 1]!);
  }
  const diffs: Array<{ char: string; status: 'match' | 'missing' | 'extra' | 'wrong' }> = [];
  let i = user.length, j = expected.length;
  while (i || j) {
    if (i && j && user[i - 1] === expected[j - 1]) { diffs.unshift({ char: expected[j - 1]!, status: 'match' }); i--; j--; }
    else if (i && j && rows[i]![j] === rows[i - 1]![j - 1]! + 1) { diffs.unshift({ char: user[i - 1]!, status: 'wrong' }); i--; j--; }
    else if (i && rows[i]![j] === rows[i - 1]![j]! + 1) { diffs.unshift({ char: user[i - 1]!, status: 'extra' }); i--; }
    else { diffs.unshift({ char: expected[j - 1]!, status: 'missing' }); j--; }
  }
  return { diffs, distance: rows[user.length]![expected.length]! };
}

const exercises: IExerciseEngine = {
  checkWrittenAnswer(userInput, acceptedAnswers) {
    const normalizedUser = normalizeEnglish(userInput);
    const expectedAnswers = unique(acceptedAnswers.map(normalizeEnglish));
    const expected = expectedAnswers[0] ?? '';
    const exact = expectedAnswers.includes(normalizedUser);
    const { diffs, distance } = charDiff(normalizedUser, expected);
    const similarity = expected.length ? Math.max(0, 1 - distance / Math.max(expected.length, normalizedUser.length, 1)) : 0;
    return { isCorrect: exact, normalizedUser, expected, similarity, charDiffs: diffs };
  },
  generateMultipleChoiceQuestion(targetEntry, distractorPool, direction, translationLang): MultipleChoiceQuestion {
    const answer = direction === 'en_to_native' ? nativeValues(targetEntry, translationLang)[0] : targetEntry.english;
    if (!answer) throw new Error('Target entry has no translation for the selected language');
    const candidates = unique(distractorPool.filter(e => e.id !== targetEntry.id).map(e => direction === 'en_to_native' ? nativeValues(e, translationLang)[0] ?? '' : e.english)
      .filter(v => v && normalizeEnglish(v) !== normalizeEnglish(answer)));
    if (candidates.length < 3) throw new Error('At least three distinct distractors are required');
    const options = shuffle([answer, ...shuffle(candidates).slice(0, 3)]).map((label, i) => ({ id: `option-${i + 1}`, label, isCorrect: label === answer }));
    return { entryId: targetEntry.id, prompt: direction === 'en_to_native' ? targetEntry.english : nativeValues(targetEntry, translationLang)[0] ?? '', options };
  },
  generateMatchingRound(entries, translationLang, pairCount = 5) {
    if (!Number.isInteger(pairCount) || pairCount < 1) throw new RangeError('pairCount must be a positive integer');
    const seen = new Set<string>();
    return shuffle(entries.flatMap(entry => {
      const right = nativeValues(entry, translationLang)[0];
      if (!right || seen.has(normalizeEnglish(right))) return [];
      seen.add(normalizeEnglish(right)); return [{ entryId: entry.id, left: entry.english, right }];
    })).slice(0, pairCount);
  },
  generateClozeQuestion(targetEntry, distractorPool) {
    const escaped = targetEntry.english.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordGap = new RegExp(`\\b${escaped}\\b`, 'i');
    const fallbackGap = new RegExp(escaped, 'i');
    const examples = targetEntry.examples.filter(
      (example) => wordGap.test(example.english) || normalizeEnglish(example.english).includes(normalizeEnglish(targetEntry.english))
    );
    if (!examples.length) return null;
    const example = examples[0]!;
    const sentenceWithGap = wordGap.test(example.english)
      ? example.english.replace(wordGap, '_____')
      : example.english.replace(fallbackGap, '_____');
    const choices = unique([targetEntry.english, ...shuffle(distractorPool.map(e => e.english).filter(v => normalizeEnglish(v) !== normalizeEnglish(targetEntry.english))).slice(0, 3)]);
    if (choices.length < 2) return null;
    return { entryId: targetEntry.id, sentenceWithGap, blankAnswer: targetEntry.english, fullSentence: example.english,
      options: shuffle(choices).map((label, i) => ({ id: `option-${i + 1}`, label, isCorrect: normalizeEnglish(label) === normalizeEnglish(targetEntry.english) })) };
  },
  generateSentenceBuilder(entry, translationLang) {
    const example = entry.examples.find(item => item.english.trim().split(/\s+/).length > 1);
    if (!example) return null;
    const correctTokens = example.english.trim().split(/\s+/);
    if (new Set(correctTokens.map(normalizeEnglish)).size < 2) return null;
    return { entryId: entry.id, prompt: nativeValues(entry, translationLang)[0] ?? entry.english, shuffledTokens: shuffle(correctTokens), correctTokens };
  },
};

function createNmt(): INmtEngine {
  function build(
    entries: VocabEntry[],
    options: NmtBuildOptions,
    mode: NmtQuestionSet['mode'],
    format: NmtQuestion['format'],
    allowTranslationFallback: boolean
  ): NmtQuestionSet {
    if (!Number.isInteger(options.questionCount) || options.questionCount < 1) {
      throw new RangeError('questionCount must be positive');
    }
    const topicFiltered = entries.filter(
      (entry) => !options.topic || entry.nmtTopic === options.topic
    );
    const withExample = shuffle(
      topicFiltered.filter((entry) =>
        entry.examples.some((ex) =>
          normalizeEnglish(ex.english).includes(normalizeEnglish(entry.english))
        )
      )
    );
    const withoutExample = allowTranslationFallback
      ? shuffle(
          topicFiltered.filter(
            (entry) =>
              !withExample.some((x) => x.id === entry.id) &&
              (entry.translations.ru.length > 0 ||
                entry.translations.uk.length > 0 ||
                entry.synonyms.length > 0 ||
                Boolean(entry.notes))
          )
        )
      : [];

    const eligible = [...withExample, ...withoutExample];
    const questions: NmtQuestion[] = [];
    for (const entry of eligible) {
      if (questions.length >= options.questionCount) break;
      const contextObj = entry.examples.find((ex) =>
        normalizeEnglish(ex.english).includes(normalizeEnglish(entry.english))
      );
      const answer = entry.english;
      const candidates = unique([
        answer,
        ...shuffle(
          entries.filter((e) => e.id !== entry.id).map((e) => e.english)
        ).slice(0, 3),
      ]);
      if (candidates.length < 2) continue;

      const optionsList = shuffle(candidates).map((label, i) => ({
        id: `option-${i + 1}`,
        label,
      }));
      const topic = entry.nmtTopic ?? options.topic ?? 'general';
      const escaped = answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordGap = new RegExp(`\\b${escaped}\\b`, 'i');

      let prompt: string;
      let contextSentence: string | undefined;
      if (contextObj) {
        const gapped = wordGap.test(contextObj.english)
          ? contextObj.english.replace(wordGap, '_____')
          : contextObj.english.replace(new RegExp(escaped, 'i'), '_____');
        prompt =
          format === 'use_of_english_cloze'
            ? gapped
            : format === 'matching'
            ? gapped
            : gapped;
        contextSentence = contextObj.english;
      } else {
        const meaning = [
          ...entry.translations.uk,
          ...entry.translations.ru,
          ...entry.synonyms,
          entry.notes ?? '',
        ]
          .filter(Boolean)
          .slice(0, 2)
          .join(' / ');
        prompt = meaning;
      }

      const explanationParts = [
        entry.translations.uk.length ? `UK: ${entry.translations.uk.join(', ')}` : '',
        entry.translations.ru.length ? `RU: ${entry.translations.ru.join(', ')}` : '',
        entry.synonyms.length ? `Syn: ${entry.synonyms.join(', ')}` : '',
        entry.notes ?? '',
      ].filter(Boolean);

      questions.push({
        id: `nmt-${entry.id}-${questions.length + 1}`,
        entryId: entry.id,
        format,
        topic,
        prompt,
        contextSentence,
        options: optionsList,
        correctOptionId: optionsList.find(
          (o) => normalizeEnglish(o.label) === normalizeEnglish(answer)
        )!.id,
        explanation: explanationParts.join(' · ') || undefined,
      });
    }
    return {
      id: `set-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      mode,
      topic: options.topic,
      timeLimitMinutes: options.timeLimitMinutes,
      questions,
    };
  }
  return {
    buildUseOfEnglishSet: (entries, options) =>
      build(entries, options, 'nmt_use_of_english', 'use_of_english_cloze', false),
    buildVocabularyContextSet: (entries, options) =>
      build(entries, options, 'nmt_vocabulary', 'vocabulary_context', true),
    buildMatchingSet: (entries, options) =>
      build(entries, options, 'nmt_matching', 'matching', true),
    buildMockExam(entries, options) {
      const set = build(entries, options, 'nmt_mock', 'vocabulary_context', true);
      return {
        ...set,
        questions: set.questions.map((q, i) => ({
          ...q,
          format: i % 2 ? 'matching' : 'vocabulary_context',
        })),
      };
    },
    gradeAttempt(questionSet, userAnswers, startedAt, completedAt): NmtAttempt {
      if (parseTime(completedAt) < parseTime(startedAt)) {
        throw new RangeError('completedAt precedes startedAt');
      }
      const answers = questionSet.questions.map((question) => {
        const selectedOptionId = userAnswers[question.id] ?? null;
        return {
          questionId: question.id,
          entryId: question.entryId,
          selectedOptionId,
          correctOptionId: question.correctOptionId,
          isCorrect: selectedOptionId === question.correctOptionId,
        };
      });
      return {
        id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        mode: questionSet.mode,
        topic: questionSet.topic,
        startedAt,
        completedAt,
        score: answers.filter((a) => a.isCorrect).length,
        maxScore: answers.length,
        answers,
      };
    },
  };
}

const stats: IStatsService = { computeStatsSummary(input) {
  const now = parseTime(input.nowIso ?? new Date().toISOString());
  const today = iso(now).slice(0, 10);
  const progressMap = new Map(input.dailyProgress.map(p => [p.date, p]));
  const todayProgress = progressMap.get(today) ?? { date: today, reviewedCount: 0, newLearnedCount: 0, correctCount: 0, studySeconds: 0 };
  const days = Array.from({ length: 7 }, (_, i) => { const date = iso(Date.parse(`${today}T00:00:00.000Z`) - (6 - i) * DAY).slice(0, 10); return progressMap.get(date) ?? { date, reviewedCount: 0, newLearnedCount: 0, correctCount: 0, studySeconds: 0 }; });
  let streakDays = 0; for (let d = 0; ; d++) { const date = iso(Date.parse(`${today}T00:00:00.000Z`) - d * DAY).slice(0, 10); if ((progressMap.get(date)?.reviewedCount ?? 0) < 1) break; streakDays++; }
  const totalReviewed = input.dailyProgress.reduce((sum, p) => sum + p.reviewedCount, 0);
  const totalCorrect = input.dailyProgress.reduce((sum, p) => sum + p.correctCount, 0);
  const pct = (value: number, goal: number) => goal ? Math.min(100, Math.round(value / goal * 100)) : 0;
  return { totalEntries: input.entries.length, newCount: input.entries.filter(e => e.srs.status === 'new').length,
    learningCount: input.entries.filter(e => e.srs.status === 'learning').length, reviewCount: input.entries.filter(e => e.srs.status === 'review').length,
    masteredCount: input.entries.filter(e => e.srs.status === 'mastered').length, dueNowCount: input.entries.filter(e => parseTime(e.srs.dueAt) <= now).length,
    unresolvedMistakesCount: input.mistakeRecords.filter(m => !m.resolved).length, totalSessionsCount: input.studySessions.length,
    totalStudyMinutes: Math.round(input.dailyProgress.reduce((sum, p) => sum + p.studySeconds, 0) / 60), accuracyPercent: totalReviewed ? Math.round(totalCorrect / totalReviewed * 100) : null,
    streakDays, todayProgress, dailyReviewCompletionPercent: pct(todayProgress.reviewedCount, input.settings.dailyGoals.dailyReviewTarget),
    dailyNewCompletionPercent: pct(todayProgress.newLearnedCount, input.settings.dailyGoals.dailyNewWordsTarget), dailyMinutesCompletionPercent: pct(todayProgress.studySeconds / 60, input.settings.dailyGoals.dailyMinutesTarget), last7Days: days };
} };

const filter: IVocabFilterService = {
  normalizeEnglish,
  filterEntries(entries, query) {
    const needle = query.search ? query.search.trim().toLocaleLowerCase() : '';
    const filtered = entries.filter(entry => (!query.deckId || entry.deckId === query.deckId) && (!query.kind || query.kind === 'all' || entry.kind === query.kind)
      && (!query.srsStatus || query.srsStatus === 'all' || entry.srs.status === query.srsStatus) && (!query.cefr || query.cefr === 'all' || entry.cefr === query.cefr)
      && (!query.nmtTopic || query.nmtTopic === 'all' || entry.nmtTopic === query.nmtTopic) && (!query.tag || entry.tags.some(t => t.toLocaleLowerCase() === query.tag!.toLocaleLowerCase()))
      && (!query.onlyDue || parseTime(entry.srs.dueAt) <= parseTime(query.nowIso ?? new Date().toISOString()))
      && (!needle || [entry.english, ...entry.translations.ru, ...entry.translations.uk, ...entry.tags].some(value => value.toLocaleLowerCase().includes(needle))));
    const offset = Math.max(0, query.offset ?? 0); return filtered.slice(offset, query.limit === undefined ? undefined : offset + Math.max(0, query.limit));
  },
};

export function createCoreServices(): CoreServices { return { srs: makeSrs(), exercises, nmt: createNmt(), stats, filter }; }
export {
  collectActiveDateKeys,
  computeDailyGoalStatus,
  computeStreakSummary,
  isoToLocalDateKey,
  toLocalDateKey,
  type CourseCompletionLike,
  type DailyGoalStatus,
  type ExamAttemptLike,
  type StreakComputationInput,
  type StreakSummary,
} from './streak';
