import type { UiLanguage } from '../contracts/models';

const OPENERS: Record<UiLanguage, readonly string[]> = {
  en: [
    'A little practice today makes the next lesson easier.',
    'Small, steady steps build lasting English skills.',
    'You can make useful progress in just a few minutes.',
    'One focused review can bring a word back to mind.',
    'Your English grows each time you use it.',
    'A short session is a good way to keep your rhythm.',
    'Today is a good day to revisit something you learned.',
    'Regular practice helps new language stick.',
    'Every review gives your memory another useful cue.',
    'A calm start is enough to make progress.',
  ],
  ru: [
    'Небольшое занятие сегодня облегчит следующий урок.',
    'Регулярные небольшие шаги помогают закрепить английский.',
    'Даже за несколько минут можно продвинуться вперёд.',
    'Короткое повторение поможет вспомнить знакомое слово.',
    'Английский становится увереннее с каждой практикой.',
    'Небольшой урок поможет сохранить привычный ритм.',
    'Сегодня удобно вернуться к уже изученной теме.',
    'Регулярная практика помогает запоминать новые выражения.',
    'Каждое повторение даёт памяти ещё одну подсказку.',
    'Спокойного начала достаточно, чтобы продвинуться.',
  ],
  uk: [
    'Невелике заняття сьогодні полегшить наступний урок.',
    'Регулярні невеликі кроки допомагають закріпити англійську.',
    'Навіть за кілька хвилин можна просунутися вперед.',
    'Коротке повторення допоможе згадати знайоме слово.',
    'Англійська стає впевненішою з кожною практикою.',
    'Невеликий урок допоможе зберегти звичний ритм.',
    'Сьогодні зручно повернутися до вже вивченої теми.',
    'Регулярна практика допомагає запам’ятовувати нові вислови.',
    'Кожне повторення дає пам’яті ще одну підказку.',
    'Спокійного початку достатньо, щоб просунутися.',
  ],
};

const NEXT_STEPS: Record<UiLanguage, readonly string[]> = {
  en: [
    'Review a few words now.',
    'Try one short grammar question.',
    'Read an example aloud and notice its rhythm.',
    'Practise for five minutes, then take a break.',
    'Choose one phrase and use it in your own sentence.',
  ],
  ru: [
    'Повторите несколько слов.',
    'Решите одно короткое задание по грамматике.',
    'Прочитайте пример вслух и прислушайтесь к ритму.',
    'Позанимайтесь пять минут, а затем сделайте перерыв.',
    'Выберите выражение и составьте с ним своё предложение.',
  ],
  uk: [
    'Повторіть кілька слів.',
    'Виконайте одне коротке завдання з граматики.',
    'Прочитайте приклад уголос і прислухайтеся до ритму.',
    'Позаймайтеся п’ять хвилин, а потім зробіть перерву.',
    'Оберіть вислів і складіть із ним власне речення.',
  ],
};

export const STUDY_REMINDER_VARIANTS = 50;

export function getStudyReminderMessageByIndex(
  language: UiLanguage,
  index: number
): string {
  if (!Number.isFinite(index)) {
    throw new RangeError('Reminder index must be a finite number');
  }
  const normalized = ((Math.trunc(index) % STUDY_REMINDER_VARIANTS) + STUDY_REMINDER_VARIANTS) % STUDY_REMINDER_VARIANTS;
  const opener = OPENERS[language][Math.floor(normalized / NEXT_STEPS[language].length)];
  const nextStep = NEXT_STEPS[language][normalized % NEXT_STEPS[language].length];
  if (!opener || !nextStep) throw new RangeError('Reminder index is out of range');
  return `${opener} ${nextStep}`;
}

export function getStudyReminderMessage(
  language: UiLanguage,
  date: Date = new Date()
): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Reminder date is invalid');
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  return getStudyReminderMessageByIndex(language, dayNumber);
}
