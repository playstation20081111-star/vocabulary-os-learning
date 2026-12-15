import type {
  CefrLevel,
  DailyProgress,
  EntryKind,
  MistakeRecord,
  NmtAttempt,
  NmtQuestion,
  NmtTopic,
  ReviewRating,
  SrsState,
  SrsStatus,
  StudySession,
  TranslationLanguage,
  UserSettings,
  VocabEntry,
} from './models';

export interface SrsIntervalPreview {
  againMinutes: number;
  hardDays: number;
  goodDays: number;
  easyDays: number;
}

export interface ISrsEngine {
  createInitialState(nowIso?: string): SrsState;
  review(currentState: SrsState, rating: ReviewRating, nowIso?: string): SrsState;
  previewIntervals(currentState: SrsState, nowIso?: string): SrsIntervalPreview;
  isDue(state: SrsState, nowIso?: string): boolean;
}

export interface CharDiffItem {
  char: string;
  status: 'match' | 'missing' | 'extra' | 'wrong';
}

export interface WrittenCheckResult {
  isCorrect: boolean;
  normalizedUser: string;
  expected: string;
  similarity: number;
  charDiffs: CharDiffItem[];
}

export interface ExerciseOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface MultipleChoiceQuestion {
  entryId: string;
  prompt: string;
  promptSubtitle?: string;
  options: ExerciseOption[];
}

export interface MatchingPair {
  entryId: string;
  left: string;
  right: string;
}

export interface ClozeQuestion {
  entryId: string;
  sentenceWithGap: string;
  blankAnswer: string;
  fullSentence: string;
  options: ExerciseOption[];
}

export interface SentenceBuilderQuestion {
  entryId: string;
  prompt: string;
  shuffledTokens: string[];
  correctTokens: string[];
}

export interface IExerciseEngine {
  checkWrittenAnswer(userInput: string, acceptedAnswers: string[]): WrittenCheckResult;
  generateMultipleChoiceQuestion(
    targetEntry: VocabEntry,
    distractorPool: VocabEntry[],
    direction: 'en_to_native' | 'native_to_en',
    translationLang: TranslationLanguage
  ): MultipleChoiceQuestion;
  generateMatchingRound(
    entries: VocabEntry[],
    translationLang: TranslationLanguage,
    pairCount?: number
  ): MatchingPair[];
  generateClozeQuestion(
    targetEntry: VocabEntry,
    distractorPool: VocabEntry[]
  ): ClozeQuestion | null;
  generateSentenceBuilder(
    entry: VocabEntry,
    translationLang: TranslationLanguage
  ): SentenceBuilderQuestion | null;
}

export interface NmtBuildOptions {
  topic?: NmtTopic;
  questionCount: number;
  timeLimitMinutes?: number;
}

export interface NmtQuestionSet {
  id: string;
  mode: 'nmt_use_of_english' | 'nmt_vocabulary' | 'nmt_matching' | 'nmt_mock';
  topic?: NmtTopic;
  timeLimitMinutes?: number;
  questions: NmtQuestion[];
}

export interface INmtEngine {
  buildUseOfEnglishSet(entries: VocabEntry[], options: NmtBuildOptions): NmtQuestionSet;
  buildVocabularyContextSet(entries: VocabEntry[], options: NmtBuildOptions): NmtQuestionSet;
  buildMatchingSet(entries: VocabEntry[], options: NmtBuildOptions): NmtQuestionSet;
  buildMockExam(entries: VocabEntry[], options: NmtBuildOptions): NmtQuestionSet;
  gradeAttempt(
    questionSet: NmtQuestionSet,
    userAnswers: Record<string, string | null>,
    startedAt: string,
    completedAt: string
  ): NmtAttempt;
}

export interface StatsSummary {
  totalEntries: number;
  newCount: number;
  learningCount: number;
  reviewCount: number;
  masteredCount: number;
  dueNowCount: number;
  unresolvedMistakesCount: number;
  totalSessionsCount: number;
  totalStudyMinutes: number;
  accuracyPercent: number | null;
  streakDays: number;
  todayProgress: DailyProgress;
  dailyReviewCompletionPercent: number;
  dailyNewCompletionPercent: number;
  dailyMinutesCompletionPercent: number;
  last7Days: DailyProgress[];
}

export interface StatsInput {
  entries: VocabEntry[];
  dailyProgress: DailyProgress[];
  studySessions: StudySession[];
  mistakeRecords: MistakeRecord[];
  settings: UserSettings;
  nowIso?: string;
}

export interface IStatsService {
  computeStatsSummary(input: StatsInput): StatsSummary;
}

export interface VocabFilterQuery {
  deckId?: string;
  search?: string;
  kind?: EntryKind | 'all';
  srsStatus?: SrsStatus | 'all';
  cefr?: CefrLevel | 'all';
  nmtTopic?: NmtTopic | 'all';
  tag?: string;
  onlyDue?: boolean;
  nowIso?: string;
  limit?: number;
  offset?: number;
}

export interface IVocabFilterService {
  normalizeEnglish(text: string): string;
  filterEntries(entries: VocabEntry[], query: VocabFilterQuery): VocabEntry[];
}

export interface CoreServices {
  srs: ISrsEngine;
  exercises: IExerciseEngine;
  nmt: INmtEngine;
  stats: IStatsService;
  filter: IVocabFilterService;
}
