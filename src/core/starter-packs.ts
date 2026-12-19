import type {
  CefrLevel,
  Deck,
  EntryKind,
  NmtTopic,
  PartOfSpeech,
  UiLanguage,
  VocabEntry,
} from '../contracts/models';
import { getCourseLessonMaterial } from './course-materials';
import { normalizeEnglish } from './index';

export type StarterPackId =
  | 'starter-a1'
  | 'starter-a2'
  | 'starter-b1'
  | 'starter-b2'
  | 'starter-phrasal'
  | 'starter-nmt';

export interface StarterPackMeta {
  id: StarterPackId;
  title: Record<UiLanguage, string>;
  description: Record<UiLanguage, string>;
  level: CefrLevel;
  isNmt: boolean;
  nmtTopic: NmtTopic;
  tone: 'blue' | 'teal' | 'emerald' | 'amber';
  count: number;
}

interface RawStarterItem {
  en: string;
  ru: string[];
  uk: string[];
  ipa: string;
  pos: PartOfSpeech;
  kind?: EntryKind;
  cefr: CefrLevel;
  topic: NmtTopic;
  ex: string;
  exRu: string;
  exUk: string;
  syn?: string[];
  col?: string[];
}

export const COURSE_VOCAB_DECK_ID = 'aura-course-words';

export const COURSE_VOCAB_DECK_TITLE: Record<UiLanguage, string> = {
  ru: 'Слова из курса AURA',
  uk: 'Слова з курсу AURA',
  en: 'AURA Course Words',
};

const A1_ITEMS: RawStarterItem[] = [
  { en: 'morning', ru: ['утро'], uk: ['ранок'], ipa: '/ˈmɔːnɪŋ/', pos: 'noun', cefr: 'A1', topic: 'daily_life', ex: 'I drink coffee every morning.', exRu: 'Я пью кофе каждое утро.', exUk: 'Я п’ю каву щоранку.' },
  { en: 'always', ru: ['всегда'], uk: ['завжди'], ipa: '/ˈɔːlweɪz/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'She always arrives on time.', exRu: 'Она всегда приходит вовремя.', exUk: 'Вона завжди приходить вчасно.' },
  { en: 'sometimes', ru: ['иногда'], uk: ['іноді'], ipa: '/ˈsʌmtaɪmz/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'Sometimes we walk to work.', exRu: 'Иногда мы ходим на работу пешком.', exUk: 'Іноді ми ходимо на роботу пішки.' },
  { en: 'never', ru: ['никогда'], uk: ['ніколи'], ipa: '/ˈnevə/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'He never forgets a birthday.', exRu: 'Он никогда не забывает о дне рождения.', exUk: 'Він ніколи не забуває про день народження.' },
  { en: 'today', ru: ['сегодня'], uk: ['сьогодні'], ipa: '/təˈdeɪ/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'Today is warm and sunny.', exRu: 'Сегодня тепло и солнечно.', exUk: 'Сьогодні тепло і сонячно.' },
  { en: 'yesterday', ru: ['вчера'], uk: ['вчора'], ipa: '/ˈjestədeɪ/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'We met yesterday afternoon.', exRu: 'Мы встретились вчера днём.', exUk: 'Ми зустрілися вчора вдень.' },
  { en: 'tomorrow', ru: ['завтра'], uk: ['завтра'], ipa: '/təˈmɒrəʊ/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'Call me tomorrow morning.', exRu: 'Позвони мне завтра утром.', exUk: 'Зателефонуй мені завтра вранці.' },
  { en: 'busy', ru: ['занятой'], uk: ['зайнятий'], ipa: '/ˈbɪzi/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'I am very busy this week.', exRu: 'Я очень занят на этой неделе.', exUk: 'Я дуже зайнятий цього тижня.' },
  { en: 'ready', ru: ['готовый'], uk: ['готовий'], ipa: '/ˈredi/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'Are you ready to go?', exRu: 'Ты готов идти?', exUk: 'Ти готовий іти?' },
  { en: 'early', ru: ['ранний', 'рано'], uk: ['ранній', 'рано'], ipa: '/ˈɜːli/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'We got up early on Sunday.', exRu: 'В воскресенье мы встали рано.', exUk: 'У неділю ми встали рано.' },
  { en: 'late', ru: ['поздний', 'поздно'], uk: ['пізній', 'пізно'], ipa: '/leɪt/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'Sorry I am late.', exRu: 'Извини, я опоздал.', exUk: 'Вибач, я запізнився.' },
  { en: 'cheap', ru: ['дешёвый'], uk: ['дешевий'], ipa: '/tʃiːp/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'The bus ticket is cheap.', exRu: 'Билет на автобус дешёвый.', exUk: 'Квиток на автобус дешевий.' },
  { en: 'expensive', ru: ['дорогой'], uk: ['дорогий'], ipa: '/ɪkˈspensɪv/', pos: 'adjective', cefr: 'A1', topic: 'daily_life', ex: 'This hotel is too expensive.', exRu: 'Этот отель слишком дорогой.', exUk: 'Цей готель занадто дорогий.' },
  { en: 'easy', ru: ['лёгкий', 'простой'], uk: ['легкий', 'простий'], ipa: '/ˈiːzi/', pos: 'adjective', cefr: 'A1', topic: 'education', ex: 'The first task is easy.', exRu: 'Первое задание простое.', exUk: 'Перше завдання просте.' },
  { en: 'difficult', ru: ['трудный', 'сложный'], uk: ['важкий', 'складний'], ipa: '/ˈdɪfɪkəlt/', pos: 'adjective', cefr: 'A1', topic: 'education', ex: 'New grammar can feel difficult at first.', exRu: 'Новая грамматика сначала кажется сложной.', exUk: 'Нова граматика спочатку здається складною.' },
  { en: 'important', ru: ['важный'], uk: ['важливий'], ipa: '/ɪmˈpɔːtənt/', pos: 'adjective', cefr: 'A1', topic: 'general', ex: 'Sleep is very important.', exRu: 'Сон очень важен.', exUk: 'Сон дуже важливий.' },
  { en: 'different', ru: ['другой', 'разный'], uk: ['інший', 'різний'], ipa: '/ˈdɪfrənt/', pos: 'adjective', cefr: 'A1', topic: 'general', ex: 'We like different music.', exRu: 'Нам нравится разная музыка.', exUk: 'Нам подобається різна музика.' },
  { en: 'together', ru: ['вместе'], uk: ['разом'], ipa: '/təˈɡeðə/', pos: 'adverb', cefr: 'A1', topic: 'daily_life', ex: 'Let us study together.', exRu: 'Давай учиться вместе.', exUk: 'Давай вчитися разом.' },
  { en: 'near', ru: ['рядом', 'возле'], uk: ['поруч', 'біля'], ipa: '/nɪə/', pos: 'preposition', cefr: 'A1', topic: 'travel_world', ex: 'The café is near the station.', exRu: 'Кафе находится рядом с вокзалом.', exUk: 'Кафе розташоване поруч із вокзалом.' },
  { en: 'between', ru: ['между'], uk: ['між'], ipa: '/bɪˈtwiːn/', pos: 'preposition', cefr: 'A1', topic: 'general', ex: 'Sit between Anna and Leo.', exRu: 'Сядь между Анной и Лео.', exUk: 'Сядь між Анною та Лео.' },
  { en: 'understand', ru: ['понимать'], uk: ['розуміти'], ipa: '/ˌʌndəˈstænd/', pos: 'verb', cefr: 'A1', topic: 'education', ex: 'Do you understand this word?', exRu: 'Ты понимаешь это слово?', exUk: 'Ти розумієш це слово?' },
  { en: 'remember', ru: ['помнить'], uk: ['пам’ятати'], ipa: '/rɪˈmembə/', pos: 'verb', cefr: 'A1', topic: 'education', ex: 'I remember her phone number.', exRu: 'Я помню её номер телефона.', exUk: 'Я пам’ятаю її номер телефону.' },
  { en: 'forget', ru: ['забывать'], uk: ['забувати'], ipa: '/fəˈɡet/', pos: 'verb', cefr: 'A1', topic: 'daily_life', ex: 'Do not forget your umbrella.', exRu: 'Не забудь свой зонт.', exUk: 'Не забудь свою парасольку.' },
  { en: 'buy', ru: ['покупать'], uk: ['купувати'], ipa: '/baɪ/', pos: 'verb', cefr: 'A1', topic: 'daily_life', ex: 'I need to buy fresh bread.', exRu: 'Мне нужно купить свежий хлеб.', exUk: 'Мені треба купити свіжий хліб.' },
  { en: 'pay', ru: ['платить'], uk: ['платити'], ipa: '/peɪ/', pos: 'verb', cefr: 'A1', topic: 'daily_life', ex: 'Can I pay by card?', exRu: 'Можно оплатить картой?', exUk: 'Можна оплатити карткою?' },
  { en: 'help', ru: ['помогать', 'помощь'], uk: ['допомагати', 'допомога'], ipa: '/help/', pos: 'verb', cefr: 'A1', topic: 'general', ex: 'Thank you for your help.', exRu: 'Спасибо за помощь.', exUk: 'Дякую за допомогу.' },
  { en: 'ask', ru: ['спрашивать', 'просить'], uk: ['питати', 'просити'], ipa: '/ɑːsk/', pos: 'verb', cefr: 'A1', topic: 'general', ex: 'Feel free to ask a question.', exRu: 'Не стесняйтесь задать вопрос.', exUk: 'Не соромтеся поставити запитання.' },
  { en: 'answer', ru: ['отвечать', 'ответ'], uk: ['відповідати', 'відповідь'], ipa: '/ˈɑːnsə/', pos: 'verb', cefr: 'A1', topic: 'education', ex: 'Please answer in full sentences.', exRu: 'Пожалуйста, отвечай полными предложениями.', exUk: 'Будь ласка, відповідай повними реченнями.' },
  { en: 'travel', ru: ['путешествовать'], uk: ['подорожувати'], ipa: '/ˈtrævəl/', pos: 'verb', cefr: 'A1', topic: 'travel_world', ex: 'They love to travel by train.', exRu: 'Они любят путешествовать поездом.', exUk: 'Вони люблять подорожувати потягом.' },
  { en: 'weather', ru: ['погода'], uk: ['погода'], ipa: '/ˈweðə/', pos: 'noun', cefr: 'A1', topic: 'daily_life', ex: 'What is the weather like today?', exRu: 'Какая сегодня погода?', exUk: 'Яка сьогодні погода?' },
  { en: 'friend', ru: ['друг', 'подруга'], uk: ['друг', 'подруга'], ipa: '/frend/', pos: 'noun', cefr: 'A1', topic: 'daily_life', ex: 'My best friend lives nearby.', exRu: 'Мой лучший друг живёт рядом.', exUk: 'Мій найкращий друг живе поруч.' },
  { en: 'question', ru: ['вопрос'], uk: ['питання'], ipa: '/ˈkwestʃən/', pos: 'noun', cefr: 'A1', topic: 'education', ex: 'That is a great question.', exRu: 'Это отличный вопрос.', exUk: 'Це чудове питання.' },
  { en: 'ticket', ru: ['билет'], uk: ['квиток'], ipa: '/ˈtɪkɪt/', pos: 'noun', cefr: 'A1', topic: 'travel_world', ex: 'Keep your ticket until the exit.', exRu: 'Сохраняй билет до выхода.', exUk: 'Зберігай квиток до виходу.' },
  { en: 'excuse me', ru: ['извините', 'простите'], uk: ['вибачте', 'перепрошую'], ipa: '/ɪkˈskjuːz miː/', pos: 'phrase', kind: 'sentence', cefr: 'A1', topic: 'daily_life', ex: 'Excuse me, where is the exit?', exRu: 'Извините, где выход?', exUk: 'Вибачте, де вихід?' },
  { en: 'of course', ru: ['конечно'], uk: ['звичайно'], ipa: '/əv ˈkɔːs/', pos: 'phrase', kind: 'collocation', cefr: 'A1', topic: 'daily_life', ex: 'Of course you can join us.', exRu: 'Конечно, ты можешь присоединиться.', exUk: 'Звичайно, ти можеш приєднатися.' },
  { en: 'a little', ru: ['немного'], uk: ['трохи'], ipa: '/ə ˈlɪtl/', pos: 'phrase', kind: 'collocation', cefr: 'A1', topic: 'general', ex: 'I speak a little Spanish.', exRu: 'Я немного говорю по-испански.', exUk: 'Я трохи говорю іспанською.' },
];

const A2_ITEMS: RawStarterItem[] = [
  { en: 'airport', ru: ['аэропорт'], uk: ['аеропорт'], ipa: '/ˈeəpɔːt/', pos: 'noun', cefr: 'A2', topic: 'travel_world', ex: 'We reached the airport two hours early.', exRu: 'Мы приехали в аэропорт за два часа.', exUk: 'Ми приїхали до аеропорту за дві години.' },
  { en: 'luggage', ru: ['багаж'], uk: ['багаж'], ipa: '/ˈlʌɡɪdʒ/', pos: 'noun', cefr: 'A2', topic: 'travel_world', ex: 'My luggage is very light.', exRu: 'Мой багаж очень лёгкий.', exUk: 'Мій багаж дуже легкий.' },
  { en: 'schedule', ru: ['расписание', 'график'], uk: ['розклад', 'графік'], ipa: '/ˈʃedjuːl/', pos: 'noun', cefr: 'A2', topic: 'work_career', ex: 'Check the train schedule online.', exRu: 'Проверь расписание поездов онлайн.', exUk: 'Перевір розклад поїздів онлайн.' },
  { en: 'receipt', ru: ['чек', 'квитанция'], uk: ['чек', 'квитанція'], ipa: '/rɪˈsiːt/', pos: 'noun', cefr: 'A2', topic: 'daily_life', ex: 'Please keep the receipt.', exRu: 'Пожалуйста, сохраните чек.', exUk: 'Будь ласка, збережіть чек.' },
  { en: 'discount', ru: ['скидка'], uk: ['знижка'], ipa: '/ˈdɪskaʊnt/', pos: 'noun', cefr: 'A2', topic: 'daily_life', ex: 'Students get a twenty percent discount.', exRu: 'Студенты получают скидку 20 процентов.', exUk: 'Студенти отримують знижку 20 відсотків.' },
  { en: 'borrow', ru: ['одолжить (взять)'], uk: ['позичити (взяти)'], ipa: '/ˈbɒrəʊ/', pos: 'verb', cefr: 'A2', topic: 'daily_life', ex: 'Can I borrow your charger?', exRu: 'Можно одолжить твою зарядку?', exUk: 'Можна позичити твою зарядку?' },
  { en: 'lend', ru: ['одолжить (дать)'], uk: ['позичити (дати)'], ipa: '/lend/', pos: 'verb', cefr: 'A2', topic: 'daily_life', ex: 'I can lend you this book.', exRu: 'Я могу одолжить тебе эту книгу.', exUk: 'Я можу позичити тобі цю книгу.' },
  { en: 'choose', ru: ['выбирать'], uk: ['обирати'], ipa: '/tʃuːz/', pos: 'verb', cefr: 'A2', topic: 'general', ex: 'Choose the best option.', exRu: 'Выберите лучший вариант.', exUk: 'Оберіть найкращий варіант.' },
  { en: 'decide', ru: ['решать'], uk: ['вирішувати'], ipa: '/dɪˈsaɪd/', pos: 'verb', cefr: 'A2', topic: 'general', ex: 'We need to decide tonight.', exRu: 'Нам нужно решить сегодня вечером.', exUk: 'Нам потрібно вирішити сьогодні ввечері.' },
  { en: 'explain', ru: ['объяснять'], uk: ['пояснювати'], ipa: '/ɪkˈspleɪn/', pos: 'verb', cefr: 'A2', topic: 'education', ex: 'Could you explain that again?', exRu: 'Не могли бы вы объяснить это ещё раз?', exUk: 'Чи не могли б ви пояснити це ще раз?' },
  { en: 'promise', ru: ['обещать'], uk: ['обіцяти'], ipa: '/ˈprɒmɪs/', pos: 'verb', cefr: 'A2', topic: 'daily_life', ex: 'I promise to call when I arrive.', exRu: 'Обещаю позвонить, когда приеду.', exUk: 'Обіцяю зателефонувати, коли приїду.' },
  { en: 'invite', ru: ['приглашать'], uk: ['запрошувати'], ipa: '/ɪnˈvaɪt/', pos: 'verb', cefr: 'A2', topic: 'daily_life', ex: 'Did you invite your neighbours?', exRu: 'Ты пригласил соседей?', exUk: 'Ти запросив сусідів?' },
  { en: 'repair', ru: ['чинить', 'ремонтировать'], uk: ['лагодити', 'ремонтувати'], ipa: '/rɪˈpeə/', pos: 'verb', cefr: 'A2', topic: 'daily_life', ex: 'He knows how to repair bicycles.', exRu: 'Он умеет чинить велосипеды.', exUk: 'Він уміє лагодити велосипеди.' },
  { en: 'comfortable', ru: ['удобный'], uk: ['зручний'], ipa: '/ˈkʌmftəbəl/', pos: 'adjective', cefr: 'A2', topic: 'daily_life', ex: 'These shoes are very comfortable.', exRu: 'Эта обувь очень удобная.', exUk: 'Це взуття дуже зручне.' },
  { en: 'crowded', ru: ['многолюдный'], uk: ['людний'], ipa: '/ˈkraʊdɪd/', pos: 'adjective', cefr: 'A2', topic: 'travel_world', ex: 'The subway is crowded at nine.', exRu: 'В девять часов метро переполнено.', exUk: 'О дев’ятій годині метро переповнене.' },
  { en: 'quiet', ru: ['тихий', 'спокойный'], uk: ['тихий', 'спокійний'], ipa: '/ˈkwaɪət/', pos: 'adjective', cefr: 'A2', topic: 'daily_life', ex: 'I prefer a quiet library.', exRu: 'Я предпочитаю тихую библиотеку.', exUk: 'Я надаю перевагу тихій бібліотеці.' },
  { en: 'safe', ru: ['безопасный'], uk: ['безпечний'], ipa: '/seɪf/', pos: 'adjective', cefr: 'A2', topic: 'society', ex: 'This neighbourhood feels safe.', exRu: 'Этот район кажется безопасным.', exUk: 'Цей район здається безпечним.' },
  { en: 'health', ru: ['здоровье'], uk: ['здоров’я'], ipa: '/helθ/', pos: 'noun', cefr: 'A2', topic: 'health', ex: 'Good habits protect your health.', exRu: 'Хорошие привычки берегут здоровье.', exUk: 'Гарні звички бережуть здоров’я.' },
  { en: 'advice', ru: ['совет'], uk: ['порада'], ipa: '/ədˈvaɪs/', pos: 'noun', cefr: 'A2', topic: 'daily_life', ex: 'She gave me useful advice.', exRu: 'Она дала мне полезный совет.', exUk: 'Вона дала мені корисну пораду.' },
  { en: 'probably', ru: ['вероятно', 'наверное'], uk: ['ймовірно', 'мабуть'], ipa: '/ˈprɒbəbli/', pos: 'adverb', cefr: 'A2', topic: 'general', ex: 'It will probably rain tonight.', exRu: 'Вечером, вероятно, пойдёт дождь.', exUk: 'Увечері, ймовірно, піде дощ.' },
  { en: 'actually', ru: ['на самом деле'], uk: ['насправді'], ipa: '/ˈæktʃuəli/', pos: 'adverb', cefr: 'A2', topic: 'general', ex: 'Actually, I already know him.', exRu: 'На самом деле я его уже знаю.', exUk: 'Насправді я його вже знаю.' },
  { en: 'already', ru: ['уже'], uk: ['вже'], ipa: '/ɔːlˈredi/', pos: 'adverb', cefr: 'A2', topic: 'general', ex: 'I have already finished my lunch.', exRu: 'Я уже пообедал.', exUk: 'Я вже пообідав.' },
  { en: 'yet', ru: ['ещё не', 'уже (в вопросах)'], uk: ['ще не', 'вже (у питаннях)'], ipa: '/jet/', pos: 'adverb', cefr: 'A2', topic: 'general', ex: 'Have you watched the film yet?', exRu: 'Ты уже посмотрел этот фильм?', exUk: 'Ти вже подивився цей фільм?' },
  { en: 'although', ru: ['хотя'], uk: ['хоча'], ipa: '/ɔːlˈðəʊ/', pos: 'conjunction', cefr: 'A2', topic: 'grammar_use_of_english', ex: 'Although it was cold, we went outside.', exRu: 'Хотя было холодно, мы вышли на улицу.', exUk: 'Хоча було холодно, ми вийшли надвір.' },
  { en: 'because of', ru: ['из-за'], uk: ['через'], ipa: '/bɪˈkɒz əv/', pos: 'preposition', kind: 'collocation', cefr: 'A2', topic: 'grammar_use_of_english', ex: 'The match stopped because of the rain.', exRu: 'Матч остановили из-за дождя.', exUk: 'Матч зупинили через дощ.' },
  { en: 'look forward to', ru: ['ждать с нетерпением'], uk: ['чекати з нетерпінням'], ipa: '/lʊk ˈfɔːwəd tuː/', pos: 'verb', kind: 'phrasal_verb', cefr: 'A2', topic: 'daily_life', ex: 'I look forward to seeing you.', exRu: 'С нетерпением жду встречи с тобой.', exUk: 'З нетерпінням чекаю зустрічі з тобою.' },
];

const B1_ITEMS: RawStarterItem[] = [
  { en: 'achieve', ru: ['достигать', 'добиваться'], uk: ['досягати'], ipa: '/əˈtʃiːv/', pos: 'verb', cefr: 'B1', topic: 'work_career', ex: 'Consistent practice helps you achieve fluency.', exRu: 'Регулярная практика помогает достичь беглости.', exUk: 'Регулярна практика допомагає досягти вільності.', syn: ['reach', 'accomplish'] },
  { en: 'improve', ru: ['улучшать', 'улучшаться'], uk: ['покращувати', 'покращуватися'], ipa: '/ɪmˈpruːv/', pos: 'verb', cefr: 'B1', topic: 'education', ex: 'Your speaking will improve quickly.', exRu: 'Твоя речь быстро улучшится.', exUk: 'Твоє мовлення швидко покращиться.' },
  { en: 'encourage', ru: ['поощрять', 'поддерживать'], uk: ['заохочувати', 'підтримувати'], ipa: '/ɪnˈkʌrɪdʒ/', pos: 'verb', cefr: 'B1', topic: 'education', ex: 'Teachers should encourage curiosity.', exRu: 'Учителя должны поощрять любознательность.', exUk: 'Вчителі мають заохочувати допитливість.' },
  { en: 'manage', ru: ['справляться', 'управлять'], uk: ['справлятися', 'керувати'], ipa: '/ˈmænɪdʒ/', pos: 'verb', cefr: 'B1', topic: 'work_career', ex: 'She managed to finish before noon.', exRu: 'Ей удалось закончить до полудня.', exUk: 'Їй вдалося закінчити до полудня.' },
  { en: 'avoid', ru: ['избегать'], uk: ['уникати'], ipa: '/əˈvɔɪd/', pos: 'verb', cefr: 'B1', topic: 'general', ex: 'Try to avoid common spelling mistakes.', exRu: 'Старайся избегать частых орфографических ошибок.', exUk: 'Намагайся уникати частих помилок.' },
  { en: 'afford', ru: ['позволить себе'], uk: ['дозволити собі'], ipa: '/əˈfɔːd/', pos: 'verb', cefr: 'B1', topic: 'daily_life', ex: 'We cannot afford a new car yet.', exRu: 'Мы пока не можем позволить себе новую машину.', exUk: 'Ми поки не можемо дозволити собі нове авто.' },
  { en: 'depend on', ru: ['зависеть от'], uk: ['залежати від'], ipa: '/dɪˈpend ɒn/', pos: 'verb', kind: 'collocation', cefr: 'B1', topic: 'general', ex: 'Our trip depends on the weather.', exRu: 'Наша поездка зависит от погоды.', exUk: 'Наша поїздка залежить від погоди.' },
  { en: 'realise', ru: ['осознавать', 'понимать'], uk: ['усвідомлювати', 'розуміти'], ipa: '/ˈrɪəlaɪz/', pos: 'verb', cefr: 'B1', topic: 'general', ex: 'I suddenly realised my mistake.', exRu: 'Я вдруг осознал свою ошибку.', exUk: 'Я раптом усвідомив свою помилку.' },
  { en: 'reliable', ru: ['надёжный'], uk: ['надійний'], ipa: '/rɪˈlaɪəbəl/', pos: 'adjective', cefr: 'B1', topic: 'work_career', ex: 'He is a reliable colleague.', exRu: 'Он надёжный коллега.', exUk: 'Він надійний колега.' },
  { en: 'confident', ru: ['уверенный'], uk: ['впевнений'], ipa: '/ˈkɒnfɪdənt/', pos: 'adjective', cefr: 'B1', topic: 'education', ex: 'She feels confident speaking aloud.', exRu: 'Она уверенно чувствует себя, говоря вслух.', exUk: 'Вона впевнено почувається, говорячи вголос.' },
  { en: 'environment', ru: ['окружающая среда', 'среда'], uk: ['довкілля', 'середовище'], ipa: '/ɪnˈvaɪrənmənt/', pos: 'noun', cefr: 'B1', topic: 'environment', ex: 'Recycling helps protect the environment.', exRu: 'Переработка помогает беречь окружающую среду.', exUk: 'Переробка допомагає берегти довкілля.' },
  { en: 'opportunity', ru: ['возможность', 'шанс'], uk: ['можливість', 'шанс'], ipa: '/ˌɒpəˈtjuːnəti/', pos: 'noun', cefr: 'B1', topic: 'work_career', ex: 'This course is a great opportunity.', exRu: 'Этот курс — отличная возможность.', exUk: 'Цей курс — чудова можливість.' },
  { en: 'solution', ru: ['решение'], uk: ['рішення'], ipa: '/səˈluːʃən/', pos: 'noun', cefr: 'B1', topic: 'technology', ex: 'We found a simple solution.', exRu: 'Мы нашли простое решение.', exUk: 'Ми знайшли просте рішення.' },
  { en: 'challenge', ru: ['вызов', 'сложная задача'], uk: ['виклик', 'складне завдання'], ipa: '/ˈtʃælɪndʒ/', pos: 'noun', cefr: 'B1', topic: 'work_career', ex: 'Moving abroad was a big challenge.', exRu: 'Переезд за границу стал большим вызовом.', exUk: 'Переїзд за кордон став великим викликом.' },
  { en: 'habit', ru: ['привычка'], uk: ['звичка'], ipa: '/ˈhæbɪt/', pos: 'noun', cefr: 'B1', topic: 'health', ex: 'Make reading a daily habit.', exRu: 'Сделай чтение ежедневной привычкой.', exUk: 'Зроби читання щоденною звичкою.' },
  { en: 'experience', ru: ['опыт', 'впечатление'], uk: ['досвід', 'враження'], ipa: '/ɪkˈspɪəriəns/', pos: 'noun', cefr: 'B1', topic: 'work_career', ex: 'Do you have experience in teaching?', exRu: 'У тебя есть опыт преподавания?', exUk: 'Чи маєш ти досвід викладання?' },
  { en: 'opinion', ru: ['мнение'], uk: ['думка'], ipa: '/əˈpɪnjən/', pos: 'noun', cefr: 'B1', topic: 'society', ex: 'In my opinion, both plans work.', exRu: 'По моему мнению, оба плана хороши.', exUk: 'На мою думку, обидва плани добрі.' },
  { en: 'however', ru: ['однако', 'тем не менее'], uk: ['однак', 'проте'], ipa: '/haʊˈevə/', pos: 'adverb', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'The task was long; however, it was clear.', exRu: 'Задание было длинным, однако понятным.', exUk: 'Завдання було довгим, однак зрозумілим.' },
  { en: 'meanwhile', ru: ['тем временем'], uk: ['тим часом'], ipa: '/ˈmiːnwaɪl/', pos: 'adverb', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'Meanwhile, the team prepared the slides.', exRu: 'Тем временем команда готовила слайды.', exUk: 'Тим часом команда готувала слайди.' },
  { en: 'unless', ru: ['если не'], uk: ['якщо не'], ipa: '/ənˈles/', pos: 'conjunction', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'We will leave unless you call.', exRu: 'Мы уйдём, если ты не позвонишь.', exUk: 'Ми підемо, якщо ти не зателефонуєш.' },
  { en: 'benefit', ru: ['преимущество', 'польза'], uk: ['перевага', 'користь'], ipa: '/ˈbenɪfɪt/', pos: 'noun', cefr: 'B1', topic: 'health', ex: 'Walking brings many health benefits.', exRu: 'Прогулки приносят много пользы для здоровья.', exUk: 'Прогулянки приносять багато користі для здоров’я.' },
  { en: 'purpose', ru: ['цель', 'назначение'], uk: ['мета', 'призначення'], ipa: '/ˈpɜːpəs/', pos: 'noun', cefr: 'B1', topic: 'general', ex: 'What is the main purpose of this app?', exRu: 'Какова главная цель этого приложения?', exUk: 'Яка головна мета цього застосунку?' },
  { en: 'reduce', ru: ['сокращать', 'уменьшать'], uk: ['скорочувати', 'зменшувати'], ipa: '/rɪˈdjuːs/', pos: 'verb', cefr: 'B1', topic: 'environment', ex: 'Try to reduce plastic waste.', exRu: 'Старайся сокращать пластиковые отходы.', exUk: 'Намагайся скорочувати пластикові відходи.' },
  { en: 'recommend', ru: ['рекомендовать'], uk: ['рекомендувати'], ipa: '/ˌrekəˈmend/', pos: 'verb', cefr: 'B1', topic: 'culture_media', ex: 'I strongly recommend this podcast.', exRu: 'Я очень рекомендую этот подкаст.', exUk: 'Я дуже рекомендую цей подкаст.' },
  { en: 'increase', ru: ['увеличивать', 'рост'], uk: ['збільшувати', 'зростання'], ipa: '/ɪnˈkriːs/', pos: 'verb', cefr: 'B1', topic: 'society', ex: 'Regular review increases recall.', exRu: 'Регулярное повторение усиливает запоминание.', exUk: 'Регулярне повторення посилює запам’ятовування.' },
  { en: 'suddenly', ru: ['внезапно', 'вдруг'], uk: ['раптом', 'несподівано'], ipa: '/ˈsʌdənli/', pos: 'adverb', cefr: 'B1', topic: 'general', ex: 'Suddenly the lights went out.', exRu: 'Внезапно погас свет.', exUk: 'Раптом згасло світло.' },
];

const B2_ITEMS: RawStarterItem[] = [
  { en: 'sustainable', ru: ['устойчивый', 'экологичный'], uk: ['сталий', 'екологічний'], ipa: '/səˈsteɪnəbəl/', pos: 'adjective', cefr: 'B2', topic: 'environment', ex: 'Cities need sustainable transport.', exRu: 'Городам нужен устойчивый транспорт.', exUk: 'Містам потрібен сталий транспорт.' },
  { en: 'crucial', ru: ['решающий', 'крайне важный'], uk: ['вирішальний', 'надважливий'], ipa: '/ˈkruːʃəl/', pos: 'adjective', cefr: 'B2', topic: 'general', ex: 'Timing is crucial in exams.', exRu: 'Время играет решающую роль на экзаменах.', exUk: 'Час відіграє вирішальну роль на іспитах.' },
  { en: 'inevitable', ru: ['неизбежный'], uk: ['неминучий'], ipa: '/ɪnˈevɪtəbəl/', pos: 'adjective', cefr: 'B2', topic: 'society', ex: 'Change is inevitable in technology.', exRu: 'Перемены в технологиях неизбежны.', exUk: 'Зміни в технологіях неминучі.' },
  { en: 'significant', ru: ['значительный'], uk: ['значний'], ipa: '/sɪɡˈnɪfɪkənt/', pos: 'adjective', cefr: 'B2', topic: 'education', ex: 'She made significant progress this term.', exRu: 'Она сделала значительный прогресс за этот семестр.', exUk: 'Вона зробила значний прогрес за цей семестр.' },
  { en: 'relevant', ru: ['актуальный', 'уместный'], uk: ['актуальний', 'доречний'], ipa: '/ˈreləvənt/', pos: 'adjective', cefr: 'B2', topic: 'work_career', ex: 'Include only relevant experience.', exRu: 'Указывай только релевантный опыт.', exUk: 'Вказуй лише релевантний досвід.' },
  { en: 'contribute', ru: ['вносить вклад'], uk: ['робити внесок'], ipa: '/kənˈtrɪbjuːt/', pos: 'verb', cefr: 'B2', topic: 'society', ex: 'Everyone can contribute to the discussion.', exRu: 'Каждый может внести вклад в обсуждение.', exUk: 'Кожен може зробити внесок в обговорення.' },
  { en: 'persuade', ru: ['убеждать'], uk: ['переконувати'], ipa: '/pəˈsweɪd/', pos: 'verb', cefr: 'B2', topic: 'society', ex: 'The data persuaded the committee.', exRu: 'Данные убедили комиссию.', exUk: 'Дані переконали комісію.' },
  { en: 'assume', ru: ['предполагать'], uk: ['припускати'], ipa: '/əˈsjuːm/', pos: 'verb', cefr: 'B2', topic: 'general', ex: 'Do not assume without checking.', exRu: 'Не предполагай без проверки.', exUk: 'Не припускай без перевірки.' },
  { en: 'maintain', ru: ['поддерживать', 'сохранять'], uk: ['підтримувати', 'зберігати'], ipa: '/meɪnˈteɪn/', pos: 'verb', cefr: 'B2', topic: 'health', ex: 'It takes effort to maintain a streak.', exRu: 'Нужны усилия, чтобы сохранять серию.', exUk: 'Потрібні зусилля, щоб зберігати серію.' },
  { en: 'overcome', ru: ['преодолевать'], uk: ['долати'], ipa: '/ˌəʊvəˈkʌm/', pos: 'verb', cefr: 'B2', topic: 'general', ex: 'He overcame his fear of speaking.', exRu: 'Он преодолел страх говорить.', exUk: 'Він подолав страх говорити.' },
  { en: 'consequence', ru: ['последствие'], uk: ['наслідок'], ipa: '/ˈkɒnsɪkwəns/', pos: 'noun', cefr: 'B2', topic: 'society', ex: 'Every choice has a consequence.', exRu: 'У каждого выбора есть последствия.', exUk: 'Кожен вибір має наслідки.' },
  { en: 'evidence', ru: ['доказательства'], uk: ['докази'], ipa: '/ˈevɪdəns/', pos: 'noun', cefr: 'B2', topic: 'education', ex: 'Support your answer with evidence.', exRu: 'Подкрепляй ответ доказательствами.', exUk: 'Підкріплюй відповідь доказами.' },
  { en: 'approach', ru: ['подход', 'приближаться'], uk: ['підхід', 'наближатися'], ipa: '/əˈprəʊtʃ/', pos: 'noun', cefr: 'B2', topic: 'work_career', ex: 'We need a calmer approach to learning.', exRu: 'Нам нужен более спокойный подход к учёбе.', exUk: 'Нам потрібен спокійніший підхід до навчання.' },
  { en: 'impact', ru: ['влияние', 'воздействие'], uk: ['вплив'], ipa: '/ˈɪmpækt/', pos: 'noun', cefr: 'B2', topic: 'technology', ex: 'Phones have a huge impact on focus.', exRu: 'Телефоны сильно влияют на концентрацию.', exUk: 'Телефони сильно впливають на концентрацію.' },
  { en: 'drawback', ru: ['недостаток', 'минус'], uk: ['недолік', 'мінус'], ipa: '/ˈdrɔːbæk/', pos: 'noun', cefr: 'B2', topic: 'general', ex: 'The main drawback is the high price.', exRu: 'Главный недостаток — высокая цена.', exUk: 'Головний недолік — висока ціна.' },
  { en: 'furthermore', ru: ['более того', 'кроме того'], uk: ['більше того', 'окрім того'], ipa: '/ˌfɜːðəˈmɔː/', pos: 'adverb', cefr: 'B2', topic: 'grammar_use_of_english', ex: 'It is fast; furthermore, it works offline.', exRu: 'Он быстрый; более того, работает офлайн.', exUk: 'Він швидкий; більше того, працює офлайн.' },
  { en: 'nevertheless', ru: ['тем не менее'], uk: ['проте', 'утім'], ipa: '/ˌnevəðəˈles/', pos: 'adverb', cefr: 'B2', topic: 'grammar_use_of_english', ex: 'It rained; nevertheless, we enjoyed the hike.', exRu: 'Шёл дождь; тем не менее поход нам понравился.', exUk: 'Йшов дощ; проте похід нам сподобався.' },
  { en: 'efficient', ru: ['эффективный', 'экономный'], uk: ['ефективний'], ipa: '/ɪˈfɪʃənt/', pos: 'adjective', cefr: 'B2', topic: 'technology', ex: 'Spaced repetition is an efficient method.', exRu: 'Интервальное повторение — эффективный метод.', exUk: 'Інтервальне повторення — ефективний метод.' },
  { en: 'flexible', ru: ['гибкий'], uk: ['гнучкий'], ipa: '/ˈfleksəbəl/', pos: 'adjective', cefr: 'B2', topic: 'work_career', ex: 'Many teams offer flexible hours.', exRu: 'Многие команды предлагают гибкий график.', exUk: 'Багато команд пропонують гнучкий графік.' },
  { en: 'acknowledge', ru: ['признавать'], uk: ['визнавати'], ipa: '/əkˈnɒlɪdʒ/', pos: 'verb', cefr: 'B2', topic: 'society', ex: 'She acknowledged the feedback calmly.', exRu: 'Она спокойно приняла обратную связь.', exUk: 'Вона спокійно прийняла зворотний зв’язок.' },
];

const PHRASAL_ITEMS: RawStarterItem[] = [
  { en: 'give up', ru: ['сдаваться', 'бросать'], uk: ['здаватися', 'кидати'], ipa: '/ɡɪv ˈʌp/', pos: 'verb', kind: 'phrasal_verb', cefr: 'A2', topic: 'phrasal_idioms', ex: 'Never give up after one mistake.', exRu: 'Никогда не сдавайся после одной ошибки.', exUk: 'Ніколи не здавайся після однієї помилки.' },
  { en: 'find out', ru: ['узнать', 'выяснить'], uk: ['дізнатися', 'з’ясувати'], ipa: '/faɪnd ˈaʊt/', pos: 'verb', kind: 'phrasal_verb', cefr: 'A2', topic: 'phrasal_idioms', ex: 'Let us find out what happened.', exRu: 'Давай выясним, что произошло.', exUk: 'Давай з’ясуємо, що сталося.' },
  { en: 'pick up', ru: ['подобрать', 'подхватить', 'выучить'], uk: ['підібрати', 'підхопити'], ipa: '/pɪk ˈʌp/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'You can pick up phrases from stories.', exRu: 'Можно запоминать фразы из историй.', exUk: 'Можна запам’ятовувати фрази з історій.' },
  { en: 'look after', ru: ['заботиться о', 'присматривать'], uk: ['доглядати за'], ipa: '/lʊk ˈɑːftə/', pos: 'verb', kind: 'phrasal_verb', cefr: 'A2', topic: 'phrasal_idioms', ex: 'She looks after her little brother.', exRu: 'Она присматривает за младшим братом.', exUk: 'Вона доглядає за молодшим братом.' },
  { en: 'run out of', ru: ['закончиться (о запасе)'], uk: ['закінчитися (про запас)'], ipa: '/rʌn ˈaʊt əv/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'We ran out of coffee.', exRu: 'У нас закончился кофе.', exUk: 'У нас закінчилася кава.' },
  { en: 'put off', ru: ['откладывать'], uk: ['відкладати'], ipa: '/pʊt ˈɒf/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'Do not put off studying until midnight.', exRu: 'Не откладывай учёбу до полуночи.', exUk: 'Не відкладай навчання до опівночі.' },
  { en: 'turn down', ru: ['отклонить', 'убавить звук'], uk: ['відхилити', 'зробити тихіше'], ipa: '/tɜːn ˈdaʊn/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B2', topic: 'phrasal_idioms', ex: 'She turned down the job offer.', exRu: 'Она отклонила предложение о работе.', exUk: 'Вона відхилила пропозицію про роботу.' },
  { en: 'come across', ru: ['случайно наткнуться'], uk: ['випадково натрапити'], ipa: '/kʌm əˈkrɒs/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'I came across a great idiom today.', exRu: 'Сегодня я случайно наткнулся на классную идиому.', exUk: 'Сьогодні я випадково натрапив на класну ідіому.' },
  { en: 'figure out', ru: ['разобраться', 'понять'], uk: ['розібратися', 'зрозуміти'], ipa: '/ˈfɪɡər aʊt/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'We will figure it out step by step.', exRu: 'Мы разберёмся шаг за шагом.', exUk: 'Ми розберемося крок за кроком.' },
  { en: 'carry on', ru: ['продолжать'], uk: ['продовжувати'], ipa: '/ˈkæri ɒn/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'Carry on reading the next paragraph.', exRu: 'Продолжай читать следующий абзац.', exUk: 'Продовжуй читати наступний абзац.' },
  { en: 'set up', ru: ['создать', 'настроить'], uk: ['створити', 'налаштувати'], ipa: '/set ˈʌp/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'Set up a daily reminder at seven.', exRu: 'Настрой ежедневное напоминание на семь.', exUk: 'Налаштуй щоденне нагадування на сьому.' },
  { en: 'get along with', ru: ['ладить с'], uk: ['ладнати з'], ipa: '/ɡet əˈlɒŋ wɪð/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'I get along well with my classmates.', exRu: 'Я хорошо лажу с одноклассниками.', exUk: 'Я добре ладнаю з однокласниками.' },
  { en: 'break down', ru: ['сломаться', 'разбить на части'], uk: ['зламатися', 'розділити на частини'], ipa: '/breɪk ˈdaʊn/', pos: 'verb', kind: 'phrasal_verb', cefr: 'B1', topic: 'phrasal_idioms', ex: 'Break down big goals into small steps.', exRu: 'Разбивай большие цели на маленькие шаги.', exUk: 'Розбивай великі цілі на маленькі кроки.' },
  { en: 'take off', ru: ['взлетать', 'снимать одежду'], uk: ['злітати', 'знімати одяг'], ipa: '/teɪk ˈɒf/', pos: 'verb', kind: 'phrasal_verb', cefr: 'A2', topic: 'phrasal_idioms', ex: 'The plane takes off at 6 a.m.', exRu: 'Самолёт взлетает в шесть утра.', exUk: 'Літак злітає о шостій ранку.' },
  { en: 'piece of cake', ru: ['проще простого'], uk: ['дуже легко'], ipa: '/piːs əv ˈkeɪk/', pos: 'phrase', kind: 'idiom', cefr: 'B1', topic: 'phrasal_idioms', ex: 'After practice, the test felt like a piece of cake.', exRu: 'После практики тест показался проще простого.', exUk: 'Після практики тест здався дуже легким.' },
  { en: 'once in a blue moon', ru: ['очень редко'], uk: ['дуже рідко'], ipa: '/wʌns ɪn ə bluː ˈmuːn/', pos: 'phrase', kind: 'idiom', cefr: 'B2', topic: 'phrasal_idioms', ex: 'We eat fast food once in a blue moon.', exRu: 'Мы едим фастфуд очень редко.', exUk: 'Ми їмо фастфуд дуже рідко.' },
  { en: 'break the ice', ru: ['разрядить обстановку'], uk: ['розрядити атмосферу'], ipa: '/breɪk ði ˈaɪs/', pos: 'phrase', kind: 'idiom', cefr: 'B2', topic: 'phrasal_idioms', ex: 'A quick joke helped break the ice.', exRu: 'Короткая шутка помогла разрядить обстановку.', exUk: 'Короткий жарт допоміг розрядити атмосферу.' },
  { en: 'on the same page', ru: ['мыслить одинаково'], uk: ['бути на одній хвилі'], ipa: '/ɒn ðə seɪm ˈpeɪdʒ/', pos: 'phrase', kind: 'idiom', cefr: 'B2', topic: 'phrasal_idioms', ex: 'Let us make sure we are on the same page.', exRu: 'Давай убедимся, что мы понимаем друг друга одинаково.', exUk: 'Переконаймося, що ми на одній хвилі.' },
  { en: 'hit the road', ru: ['отправиться в путь'], uk: ['вирушати в дорогу'], ipa: '/hɪt ðə ˈrəʊd/', pos: 'phrase', kind: 'idiom', cefr: 'B2', topic: 'phrasal_idioms', ex: 'It is late — time to hit the road.', exRu: 'Уже поздно — пора отправляться в путь.', exUk: 'Уже пізно — час вирушати в дорогу.' },
  { en: 'call it a day', ru: ['закончить на сегодня'], uk: ['закінчити на сьогодні'], ipa: '/kɔːl ɪt ə ˈdeɪ/', pos: 'phrase', kind: 'idiom', cefr: 'B2', topic: 'phrasal_idioms', ex: 'Great session! Let us call it a day.', exRu: 'Отличная сессия! На сегодня хватит.', exUk: 'Чудова сесія! На сьогодні досить.' },
];

const NMT_ITEMS: RawStarterItem[] = [
  { en: 'in addition', ru: ['кроме того'], uk: ['крім того'], ipa: '/ɪn əˈdɪʃən/', pos: 'phrase', kind: 'collocation', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'In addition, the ticket includes breakfast.', exRu: 'Кроме того, билет включает завтрак.', exUk: 'Крім того, квиток включає сніданок.' },
  { en: 'as a result', ru: ['в результате'], uk: ['у результаті'], ipa: '/æz ə rɪˈzʌlt/', pos: 'phrase', kind: 'collocation', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'As a result, sales doubled.', exRu: 'В результате продажи удвоились.', exUk: 'У результаті продажі подвоїлися.' },
  { en: 'in spite of', ru: ['несмотря на'], uk: ['незважаючи на'], ipa: '/ɪn ˈspaɪt əv/', pos: 'preposition', kind: 'collocation', cefr: 'B2', topic: 'grammar_use_of_english', ex: 'In spite of the storm, the event continued.', exRu: 'Несмотря на шторм, мероприятие продолжилось.', exUk: 'Незважаючи на шторм, захід продовжився.' },
  { en: 'on the other hand', ru: ['с другой стороны'], uk: ['з іншого боку'], ipa: '/ɒn ði ˈʌðə hænd/', pos: 'phrase', kind: 'collocation', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'On the other hand, online study saves time.', exRu: 'С другой стороны, онлайн-обучение экономит время.', exUk: 'З іншого боку, онлайн-навчання економить час.' },
  { en: 'for instance', ru: ['например'], uk: ['наприклад'], ipa: '/fɔːr ˈɪnstəns/', pos: 'phrase', kind: 'collocation', cefr: 'B1', topic: 'grammar_use_of_english', ex: 'Many sports, for instance tennis, build speed.', exRu: 'Многие виды спорта, например теннис, развивают скорость.', exUk: 'Багато видів спорту, наприклад теніс, розвивають швидкість.' },
  { en: 'be responsible for', ru: ['отвечать за'], uk: ['відповідати за'], ipa: '/bi rɪˈspɒnsəbəl fɔː/', pos: 'verb', kind: 'collocation', cefr: 'B1', topic: 'work_career', ex: 'She is responsible for the final report.', exRu: 'Она отвечает за итоговый отчёт.', exUk: 'Вона відповідає за підсумковий звіт.' },
  { en: 'take advantage of', ru: ['воспользоваться'], uk: ['скористатися'], ipa: '/teɪk ədˈvɑːntɪdʒ əv/', pos: 'verb', kind: 'collocation', cefr: 'B2', topic: 'education', ex: 'Take advantage of free practice tests.', exRu: 'Воспользуйся бесплатными пробными тестами.', exUk: 'Скористайся безкоштовними пробними тестами.' },
  { en: 'make progress', ru: ['делать успехи'], uk: ['робити успіхи'], ipa: '/meɪk ˈprəʊɡres/', pos: 'verb', kind: 'collocation', cefr: 'B1', topic: 'education', ex: 'You make progress when you review daily.', exRu: 'Ты делаешь успехи, когда повторяешь ежедневно.', exUk: 'Ти робиш успіхи, коли повторюєш щодня.' },
  { en: 'pay attention to', ru: ['обращать внимание на'], uk: ['звертати увагу на'], ipa: '/peɪ əˈtenʃən tuː/', pos: 'verb', kind: 'collocation', cefr: 'B1', topic: 'education', ex: 'Pay attention to prepositions in gaps.', exRu: 'Обращай внимание на предлоги в пропусках.', exUk: 'Звертай увагу на прийменники у пропусках.' },
  { en: 'solve a problem', ru: ['решить проблему'], uk: ['вирішити проблему'], ipa: '/sɒlv ə ˈprɒbləm/', pos: 'verb', kind: 'collocation', cefr: 'B1', topic: 'general', ex: 'Teamwork helps solve a problem faster.', exRu: 'Командная работа помогает решить проблему быстрее.', exUk: 'Командна робота допомагає вирішити проблему швидше.' },
  { en: 'research', ru: ['исследование'], uk: ['дослідження'], ipa: '/rɪˈsɜːtʃ/', pos: 'noun', cefr: 'B2', topic: 'education', ex: 'Recent research highlights sleep quality.', exRu: 'Недавнее исследование подчёркивает качество сна.', exUk: 'Нещодавнє дослідження підкреслює якість сну.' },
  { en: 'pollution', ru: ['загрязнение'], uk: ['забруднення'], ipa: '/pəˈluːʃən/', pos: 'noun', cefr: 'B1', topic: 'environment', ex: 'Air pollution affects big cities.', exRu: 'Загрязнение воздуха влияет на крупные города.', exUk: 'Забруднення повітря впливає на великі міста.' },
  { en: 'renewable', ru: ['возобновляемый'], uk: ['відновлюваний'], ipa: '/rɪˈnjuːəbəl/', pos: 'adjective', cefr: 'B2', topic: 'environment', ex: 'Solar is a renewable energy source.', exRu: 'Солнечная энергия — возобновляемый источник.', exUk: 'Сонячна енергія — відновлюване джерело.' },
  { en: 'volunteer', ru: ['волонтёр', 'помогать добровольно'], uk: ['волонтер'], ipa: '/ˌvɒlənˈtɪə/', pos: 'noun', cefr: 'B1', topic: 'society', ex: 'She works as a volunteer on weekends.', exRu: 'По выходным она работает волонтёром.', exUk: 'На вихідних вона працює волонтером.' },
  { en: 'heritage', ru: ['наследие'], uk: ['спадщина'], ipa: '/ˈherɪtɪdʒ/', pos: 'noun', cefr: 'B2', topic: 'culture_media', ex: 'Museums preserve cultural heritage.', exRu: 'Музеи сохраняют культурное наследие.', exUk: 'Музеї зберігають культурну спадщину.' },
  { en: 'broadcast', ru: ['транслировать', 'эфир'], uk: ['транслювати', 'ефір'], ipa: '/ˈbrɔːdkɑːst/', pos: 'verb', cefr: 'B2', topic: 'culture_media', ex: 'The concert was broadcast live.', exRu: 'Концерт транслировали в прямом эфире.', exUk: 'Концерт транслювали в прямому ефірі.' },
  { en: 'innovative', ru: ['инновационный'], uk: ['інноваційний'], ipa: '/ˈɪnəvətɪv/', pos: 'adjective', cefr: 'B2', topic: 'technology', ex: 'Students built an innovative device.', exRu: 'Студенты создали инновационное устройство.', exUk: 'Студенти створили інноваційний пристрій.' },
  { en: 'deadline', ru: ['крайний срок'], uk: ['кінцевий термін', 'дедлайн'], ipa: '/ˈdedlaɪn/', pos: 'noun', cefr: 'B1', topic: 'work_career', ex: 'We met the deadline with ease.', exRu: 'Мы легко уложились в срок.', exUk: 'Ми легко вклалися в термін.' },
  { en: 'qualified', ru: ['квалифицированный'], uk: ['кваліфікований'], ipa: '/ˈkwɒlɪfaɪd/', pos: 'adjective', cefr: 'B2', topic: 'work_career', ex: 'They hired a qualified engineer.', exRu: 'Они наняли квалифицированного инженера.', exUk: 'Вони найняли кваліфікованого інженера.' },
  { en: 'nutrition', ru: ['питание'], uk: ['харчування'], ipa: '/njuːˈtrɪʃən/', pos: 'noun', cefr: 'B2', topic: 'health', ex: 'Balanced nutrition supports energy.', exRu: 'Сбалансированное питание поддерживает энергию.', exUk: 'Збалансоване харчування підтримує енергію.' },
];

const PACK_ITEMS: Record<StarterPackId, RawStarterItem[]> = {
  'starter-a1': A1_ITEMS,
  'starter-a2': A2_ITEMS,
  'starter-b1': B1_ITEMS,
  'starter-b2': B2_ITEMS,
  'starter-phrasal': PHRASAL_ITEMS,
  'starter-nmt': NMT_ITEMS,
};

export const STARTER_PACKS: readonly StarterPackMeta[] = [
  {
    id: 'starter-a1',
    title: {
      ru: 'Базовый A1 · Первые слова',
      uk: 'Базовий A1 · Перші слова',
      en: 'Essential A1 · First Words',
    },
    description: {
      ru: 'Частые слова и фразы на каждый день с примерами и озвучкой.',
      uk: 'Часті слова та фрази на щодень із прикладами та озвученням.',
      en: 'High-frequency daily words and phrases with examples.',
    },
    level: 'A1',
    isNmt: false,
    nmtTopic: 'daily_life',
    tone: 'blue',
    count: A1_ITEMS.length,
  },
  {
    id: 'starter-a2',
    title: {
      ru: 'Уверенный A2 · Повседневность',
      uk: 'Впевнений A2 · Повсякденність',
      en: 'Everyday A2 · Daily Life',
    },
    description: {
      ru: 'Поездки, покупки, общение и нужные связки для диалога.',
      uk: 'Поїздки, покупки, спілкування та потрібні зв’язки для діалогу.',
      en: 'Travel, shopping, everyday talk, and key connectors.',
    },
    level: 'A2',
    isNmt: false,
    nmtTopic: 'travel_world',
    tone: 'teal',
    count: A2_ITEMS.length,
  },
  {
    id: 'starter-b1',
    title: {
      ru: 'Активный B1 · Общение и работа',
      uk: 'Активний B1 · Спілкування і робота',
      en: 'Active B1 · Work & Dialogue',
    },
    description: {
      ru: 'Лексика для уверенных историй, учёбы, мнений и работы.',
      uk: 'Лексика для впевнених історій, навчання, думок і роботи.',
      en: 'Core words for stories, study, opinions, and work.',
    },
    level: 'B1',
    isNmt: false,
    nmtTopic: 'work_career',
    tone: 'emerald',
    count: B1_ITEMS.length,
  },
  {
    id: 'starter-b2',
    title: {
      ru: 'Сильный B2 · Учёба и экзамены',
      uk: 'Сильний B2 · Навчання та іспити',
      en: 'Strong B2 · Study & Exams',
    },
    description: {
      ru: 'Выразительные глаголы, прилагательные и академическая база.',
      uk: 'Виразні дієслова, прикметники та академічна база.',
      en: 'Expressive verbs, adjectives, and exam-ready vocabulary.',
    },
    level: 'B2',
    isNmt: true,
    nmtTopic: 'education',
    tone: 'blue',
    count: B2_ITEMS.length,
  },
  {
    id: 'starter-phrasal',
    title: {
      ru: 'Фразовые глаголы и идиомы',
      uk: 'Фразові дієслова та ідіоми',
      en: 'Phrasal Verbs & Idioms',
    },
    description: {
      ru: 'Живой английский, который реально встречается в речи и фильмах.',
      uk: 'Жива англійська, яка реально трапляється в мовленні та фільмах.',
      en: 'Natural everyday English from real speech and media.',
    },
    level: 'B1',
    isNmt: true,
    nmtTopic: 'phrasal_idioms',
    tone: 'amber',
    count: PHRASAL_ITEMS.length,
  },
  {
    id: 'starter-nmt',
    title: {
      ru: 'НМТ · Главная лексика и связки',
      uk: 'НМТ · Головна лексика та зв’язки',
      en: 'NMT · Core Vocabulary & Linkers',
    },
    description: {
      ru: 'Слова, коллокации и вводные конструкции для Reading и Use of English.',
      uk: 'Слова, колокації та вставні конструкції для Reading і Use of English.',
      en: 'Collocations, linkers, and topics for NMT Reading & Use of English.',
    },
    level: 'B2',
    isNmt: true,
    nmtTopic: 'grammar_use_of_english',
    tone: 'teal',
    count: NMT_ITEMS.length,
  },
];

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getRecommendedPackIds(
  startLevel: CefrLevel,
  goal: 'balanced' | 'conversation' | 'nmt' | 'work'
): StarterPackId[] {
  const picks = new Set<StarterPackId>();
  if (startLevel === 'A1') {
    picks.add('starter-a1');
    picks.add('starter-a2');
  } else if (startLevel === 'A2') {
    picks.add('starter-a1');
    picks.add('starter-a2');
    picks.add('starter-phrasal');
  } else if (startLevel === 'B1') {
    picks.add('starter-b1');
    picks.add('starter-phrasal');
  } else {
    picks.add('starter-b2');
    picks.add('starter-phrasal');
  }

  if (goal === 'nmt') {
    picks.add('starter-nmt');
    picks.add('starter-b2');
  } else if (goal === 'conversation') {
    picks.add('starter-phrasal');
  } else if (goal === 'work') {
    picks.add('starter-b1');
    picks.add('starter-b2');
  }

  return Array.from(picks);
}

export function buildStarterPackRecords(
  packId: StarterPackId,
  language: UiLanguage,
  nowIso = new Date().toISOString()
): { deck: Deck; entries: VocabEntry[] } {
  const meta = STARTER_PACKS.find((p) => p.id === packId);
  if (!meta) throw new Error(`Unknown starter pack: ${packId}`);
  const items = PACK_ITEMS[packId];

  const deck: Deck = {
    id: meta.id,
    title: meta.title[language],
    description: meta.description[language],
    isNmt: meta.isNmt,
    nmtTopic: meta.nmtTopic,
    defaultTargetLang: language === 'uk' ? 'uk' : language === 'ru' ? 'ru' : 'both',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const entries: VocabEntry[] = items.map((item) => {
    const normalized = normalizeEnglish(item.en);
    const id = `${meta.id}:${slugifyId(item.en)}`;
    return {
      id,
      deckId: meta.id,
      kind: item.kind ?? 'word',
      english: item.en,
      englishNormalized: normalized,
      translations: {
        ru: item.ru,
        uk: item.uk,
      },
      ipa: {
        general: item.ipa,
      },
      partOfSpeech: item.pos,
      cefr: item.cefr,
      nmtTopic: item.topic,
      examples: [
        {
          id: `${id}:ex1`,
          english: item.ex,
          translationRu: item.exRu,
          translationUk: item.exUk,
        },
      ],
      synonyms: item.syn ?? [],
      antonyms: [],
      collocations: item.col ?? [],
      tags: ['builtin', meta.level, item.topic],
      srs: {
        status: 'new',
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        lapses: 0,
        dueAt: nowIso,
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  return { deck, entries };
}

export function buildCourseUnitVocabRecords(
  unitId: string,
  level: CefrLevel,
  language: UiLanguage,
  nowIso = new Date().toISOString()
): { deck: Deck; entries: VocabEntry[] } | null {
  const material = getCourseLessonMaterial(unitId);
  if (!material) return null;

  const deck: Deck = {
    id: COURSE_VOCAB_DECK_ID,
    title: COURSE_VOCAB_DECK_TITLE[language],
    description:
      language === 'ru'
        ? 'Слова, автоматически сохранённые из пройденных уроков курса.'
        : language === 'uk'
        ? 'Слова, автоматично збережені з пройдених уроків курсу.'
        : 'Words automatically saved from completed course lessons.',
    isNmt: false,
    nmtTopic: 'general',
    defaultTargetLang: language === 'uk' ? 'uk' : language === 'ru' ? 'ru' : 'both',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const entries: VocabEntry[] = material.vocabulary.map((word) => {
    const id = `${COURSE_VOCAB_DECK_ID}:${slugifyId(word.english)}`;
    return {
      id,
      deckId: COURSE_VOCAB_DECK_ID,
      kind: word.english.includes(' ') ? 'collocation' : 'word',
      english: word.english,
      englishNormalized: normalizeEnglish(word.english),
      translations: {
        ru: [word.ru],
        uk: [word.uk],
      },
      ipa: {},
      partOfSpeech: 'other',
      cefr: level,
      nmtTopic: 'general',
      examples: [
        {
          id: `${id}:ex1`,
          english: word.example,
        },
      ],
      synonyms: [],
      antonyms: [],
      collocations: [],
      tags: ['course', unitId, level],
      srs: {
        status: 'new',
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        lapses: 0,
        dueAt: nowIso,
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  return { deck, entries };
}
