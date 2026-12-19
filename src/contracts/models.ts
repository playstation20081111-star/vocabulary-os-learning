import { z } from 'zod';

export const UiLanguageSchema = z.enum(['ru', 'uk', 'en']);
export type UiLanguage = z.infer<typeof UiLanguageSchema>;

export const TranslationLanguageSchema = z.enum(['ru', 'uk', 'both']);
export type TranslationLanguage = z.infer<typeof TranslationLanguageSchema>;

export const AccentPreferenceSchema = z.enum(['uk', 'us']);
export type AccentPreference = z.infer<typeof AccentPreferenceSchema>;

export const ThemeModeSchema = z.enum(['system', 'light', 'dark']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const EntryKindSchema = z.enum([
  'word',
  'phrasal_verb',
  'idiom',
  'sentence',
  'collocation',
]);
export type EntryKind = z.infer<typeof EntryKindSchema>;

export const PartOfSpeechSchema = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'phrase',
  'other',
]);
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>;

export const CefrLevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
export type CefrLevel = z.infer<typeof CefrLevelSchema>;

export const SrsStatusSchema = z.enum(['new', 'learning', 'review', 'mastered']);
export type SrsStatus = z.infer<typeof SrsStatusSchema>;

export const ReviewRatingSchema = z.enum(['again', 'hard', 'good', 'easy']);
export type ReviewRating = z.infer<typeof ReviewRatingSchema>;

export const StudyModeSchema = z.enum([
  'flashcards',
  'spelling',
  'translate_ru_en',
  'translate_uk_en',
  'listening',
  'quiz_multiple_choice',
  'quiz_matching',
  'quiz_cloze',
  'error_review',
  'nmt_use_of_english',
  'nmt_vocabulary',
  'nmt_matching',
  'nmt_mock',
]);
export type StudyMode = z.infer<typeof StudyModeSchema>;

export const NmtTopicSchema = z.enum([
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
  'general',
]);
export type NmtTopic = z.infer<typeof NmtTopicSchema>;

export const VocabExampleSchema = z.object({
  id: z.string().min(1),
  english: z.string().min(1),
  translationRu: z.string().optional(),
  translationUk: z.string().optional(),
  highlight: z.string().optional(),
});
export type VocabExample = z.infer<typeof VocabExampleSchema>;

export const SrsStateSchema = z.object({
  status: SrsStatusSchema,
  easeFactor: z.number().min(1.3).max(5.0),
  intervalDays: z.number().min(0),
  repetitions: z.number().int().min(0),
  lapses: z.number().int().min(0),
  dueAt: z.string().min(1),
  lastReviewedAt: z.string().optional(),
});
export type SrsState = z.infer<typeof SrsStateSchema>;

export const VocabEntrySchema = z.object({
  id: z.string().min(1),
  deckId: z.string().min(1),
  kind: EntryKindSchema,
  english: z.string().trim().min(1),
  englishNormalized: z.string().trim().min(1),
  translations: z.object({
    ru: z.array(z.string().trim().min(1)),
    uk: z.array(z.string().trim().min(1)),
  }),
  ipa: z.object({
    uk: z.string().optional(),
    us: z.string().optional(),
    general: z.string().optional(),
  }),
  partOfSpeech: PartOfSpeechSchema,
  cefr: CefrLevelSchema.optional(),
  nmtTopic: NmtTopicSchema.optional(),
  examples: z.array(VocabExampleSchema),
  audio: z
    .object({
      ukUrl: z.string().optional(),
      usUrl: z.string().optional(),
    })
    .optional(),
  synonyms: z.array(z.string().trim().min(1)),
  antonyms: z.array(z.string().trim().min(1)),
  collocations: z.array(z.string().trim().min(1)),
  notes: z.string().optional(),
  tags: z.array(z.string().trim().min(1)),
  srs: SrsStateSchema,
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type VocabEntry = z.infer<typeof VocabEntrySchema>;

export const DeckSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  description: z.string().optional(),
  isNmt: z.boolean(),
  nmtTopic: NmtTopicSchema.optional(),
  defaultTargetLang: TranslationLanguageSchema.optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type Deck = z.infer<typeof DeckSchema>;

export const ReviewLogSchema = z.object({
  id: z.string().min(1),
  entryId: z.string().min(1),
  deckId: z.string().min(1),
  mode: StudyModeSchema,
  rating: ReviewRatingSchema.optional(),
  isCorrect: z.boolean(),
  responseTimeMs: z.number().int().min(0).optional(),
  userAnswer: z.string().optional(),
  expectedAnswer: z.string().optional(),
  reviewedAt: z.string().min(1),
});
export type ReviewLog = z.infer<typeof ReviewLogSchema>;

export const StudySessionSchema = z.object({
  id: z.string().min(1),
  mode: StudyModeSchema,
  deckId: z.string().optional(),
  startedAt: z.string().min(1),
  endedAt: z.string().optional(),
  totalItems: z.number().int().min(0),
  completedItems: z.number().int().min(0),
  correctItems: z.number().int().min(0),
});
export type StudySession = z.infer<typeof StudySessionSchema>;

export const MistakeRecordSchema = z.object({
  id: z.string().min(1),
  entryId: z.string().min(1),
  deckId: z.string().min(1),
  mode: StudyModeSchema,
  errorCount: z.number().int().min(1),
  lastMistakeAt: z.string().min(1),
  resolved: z.boolean(),
  resolvedAt: z.string().optional(),
  lastWrongAnswer: z.string().optional(),
});
export type MistakeRecord = z.infer<typeof MistakeRecordSchema>;

export const NmtQuestionFormatSchema = z.enum([
  'use_of_english_cloze',
  'vocabulary_context',
  'matching',
]);
export type NmtQuestionFormat = z.infer<typeof NmtQuestionFormatSchema>;

export const NmtQuestionSchema = z.object({
  id: z.string().min(1),
  entryId: z.string().min(1),
  format: NmtQuestionFormatSchema,
  topic: NmtTopicSchema,
  prompt: z.string().min(1),
  contextSentence: z.string().optional(),
  options: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
    })
  ),
  correctOptionId: z.string().min(1),
  explanation: z.string().optional(),
});
export type NmtQuestion = z.infer<typeof NmtQuestionSchema>;

export const NmtAnswerRecordSchema = z.object({
  questionId: z.string().min(1),
  entryId: z.string().min(1),
  selectedOptionId: z.string().nullable(),
  correctOptionId: z.string().min(1),
  isCorrect: z.boolean(),
});
export type NmtAnswerRecord = z.infer<typeof NmtAnswerRecordSchema>;

export const NmtAttemptSchema = z.object({
  id: z.string().min(1),
  mode: z.enum([
    'nmt_use_of_english',
    'nmt_vocabulary',
    'nmt_matching',
    'nmt_mock',
  ]),
  topic: NmtTopicSchema.optional(),
  startedAt: z.string().min(1),
  completedAt: z.string().min(1),
  score: z.number().int().min(0),
  maxScore: z.number().int().min(1),
  answers: z.array(NmtAnswerRecordSchema),
});
export type NmtAttempt = z.infer<typeof NmtAttemptSchema>;

export const DailyProgressSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reviewedCount: z.number().int().min(0),
  newLearnedCount: z.number().int().min(0),
  correctCount: z.number().int().min(0),
  studySeconds: z.number().int().min(0),
});
export type DailyProgress = z.infer<typeof DailyProgressSchema>;

export const DailyGoalSettingsSchema = z.object({
  dailyReviewTarget: z.number().int().min(1).max(500),
  dailyNewWordsTarget: z.number().int().min(0).max(200),
  dailyMinutesTarget: z.number().int().min(1).max(240),
});
export type DailyGoalSettings = z.infer<typeof DailyGoalSettingsSchema>;

export const NotificationEventTypeSchema = z.enum([
  'daily',
  'goalCompleted',
  'streakRisk',
  'streakRecord',
]);
export type NotificationEventType = z.infer<typeof NotificationEventTypeSchema>;

export const ReminderSettingsSchema = z.object({
  enabled: z.boolean(),
  timeLocal: z.string().regex(/^\d{2}:\d{2}$/),
  daysOfWeek: z.array(z.number().int().min(0).max(6)),
  lastNotifiedDate: z.string().optional(),
  goalCompletedEnabled: z.boolean().optional(),
  streakRiskEnabled: z.boolean().optional(),
  streakRiskTimeLocal: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  streakRecordEnabled: z.boolean().optional(),
  lastNotifiedByType: z
    .object({
      daily: z.string().optional(),
      goalCompleted: z.string().optional(),
      streakRisk: z.string().optional(),
      streakRecord: z.string().optional(),
    })
    .optional(),
});
export type ReminderSettings = z.infer<typeof ReminderSettingsSchema>;

export const StreakStateSchema = z.object({
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
  lastActiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  updatedAtIso: z.string().min(1),
});
export type StreakState = z.infer<typeof StreakStateSchema>;

export const SyncStateSchema = z.enum([
  'local',
  'offline',
  'unverified',
  'syncing',
  'synced',
  'error',
]);
export type SyncState = z.infer<typeof SyncStateSchema>;

export const AuthProviderKindSchema = z.enum(['google', 'apple', 'password']);
export type AuthProviderKind = z.infer<typeof AuthProviderKindSchema>;

export const UserSettingsSchema = z.object({
  id: z.literal('default'),
  uiLanguage: UiLanguageSchema,
  translationLanguage: TranslationLanguageSchema,
  accent: AccentPreferenceSchema,
  theme: ThemeModeSchema,
  autoPlayAudio: z.boolean(),
  showIpa: z.boolean(),
  showExamplesOnFront: z.boolean(),
  dailyGoals: DailyGoalSettingsSchema,
  reminders: ReminderSettingsSchema,
  lastBackupAt: z.string().optional(),
  updatedAt: z.string().min(1),
});
export type UserSettings = z.infer<typeof UserSettingsSchema>;

export const CourseProgressRecordSchema = z.object({
  unitId: z.string().min(1),
  completedAt: z.string().min(1),
});
export type CourseProgressRecord = z.infer<typeof CourseProgressRecordSchema>;

export const CourseCheckpointRecordSchema = z.object({
  unitId: z.string().min(1),
  step: z.number().int().min(0).max(500),
  updatedAt: z.string().min(1),
});
export type CourseCheckpointRecord = z.infer<typeof CourseCheckpointRecordSchema>;

export const CourseGoalSchema = z.enum(['balanced', 'conversation', 'nmt', 'work']);
export type CourseGoalKind = z.infer<typeof CourseGoalSchema>;

export const CoursePlanRecordSchema = z
  .object({
    id: z.literal('current'),
    startLevel: CefrLevelSchema,
    targetLevel: CefrLevelSchema,
    goal: CourseGoalSchema,
  })
  .refine(
    (plan) =>
      CefrLevelSchema.options.indexOf(plan.targetLevel) >=
      CefrLevelSchema.options.indexOf(plan.startLevel)
  );
export type CoursePlanRecord = z.infer<typeof CoursePlanRecordSchema>;

export const OfficialAttemptRecordSchema = z.object({
  id: z.string().min(1),
  examId: z.string().min(1),
  startedAt: z.string().min(1),
  completedAt: z.string().min(1),
  score: z.number().int().min(0),
  total: z.number().int().positive(),
});
export type OfficialAttemptRecord = z.infer<typeof OfficialAttemptRecordSchema>;

export const LocalProfileRecordSchema = z.object({
  id: z.literal('local'),
  name: z.string().trim().max(60),
});
export type LocalProfileRecord = z.infer<typeof LocalProfileRecordSchema>;

export const CourseBackupBundleSchema = z.object({
  completed: z.array(CourseProgressRecordSchema),
  checkpoints: z.array(CourseCheckpointRecordSchema),
  examAttempts: z.array(OfficialAttemptRecordSchema),
  plan: CoursePlanRecordSchema,
  profile: LocalProfileRecordSchema.nullable().optional(),
});
export type CourseBackupBundle = z.infer<typeof CourseBackupBundleSchema>;

export const BackupBundleSchema = z.object({
  schemaVersion: z.literal(1),
  app: z.literal('vocabulary-os'),
  exportedAt: z.string().min(1),
  decks: z.array(DeckSchema),
  entries: z.array(VocabEntrySchema),
  reviewLogs: z.array(ReviewLogSchema),
  studySessions: z.array(StudySessionSchema),
  mistakeRecords: z.array(MistakeRecordSchema),
  nmtAttempts: z.array(NmtAttemptSchema),
  dailyProgress: z.array(DailyProgressSchema),
  settings: UserSettingsSchema,
  course: CourseBackupBundleSchema.optional(),
});
export type BackupBundle = z.infer<typeof BackupBundleSchema>;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  id: 'default',
  uiLanguage: 'ru',
  translationLanguage: 'both',
  accent: 'uk',
  theme: 'system',
  autoPlayAudio: false,
  showIpa: true,
  showExamplesOnFront: false,
  dailyGoals: {
    dailyReviewTarget: 20,
    dailyNewWordsTarget: 10,
    dailyMinutesTarget: 15,
  },
  reminders: {
    enabled: false,
    timeLocal: '19:00',
    daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
  },
  updatedAt: new Date(0).toISOString(),
};
