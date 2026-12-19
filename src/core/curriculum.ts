import type { CefrLevel } from '../contracts/models';

export const CEFR_LEVELS: readonly CefrLevel[] = [
  'A1', 'A2', 'B1', 'B2', 'C1', 'C2',
];

export type CourseGoal = 'balanced' | 'conversation' | 'nmt' | 'work';

export interface CourseUnit {
  id: string;
  level: CefrLevel;
  title: string;
  outcome: string;
  lessonIds: string[];
  practice: {
    vocabulary: string;
    listening: string;
    reading: string;
    writing: string;
    speaking: string;
  };
  goals: CourseGoal[];
}

export interface GrammarLesson {
  id: string;
  level: CefrLevel;
  title: string;
  explanation: string;
  example: string;
  prompt: string;
  options: [string, string, string];
  answerIndex: 0 | 1 | 2;
  feedback: string;
}

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  prompt: string;
  options: [string, string, string];
  answerIndex: 0 | 1 | 2;
}

export interface PlacementResult {
  correct: number;
  total: number;
  estimatedLevel: CefrLevel;
  message: 'quick_estimate';
}

export interface GrammarAnswerResult {
  lessonId: string;
  isCorrect: boolean;
  correctAnswer: string;
  feedback: string;
}

const skills = (
  vocabulary: string,
  listening: string,
  reading: string,
  writing: string,
  speaking: string
) => ({ vocabulary, listening, reading, writing, speaking });

export const GRAMMAR_LESSONS: readonly GrammarLesson[] = [
  {
    id: 'present-simple', level: 'A1', title: 'Present Simple',
    explanation: 'Use it for routines, facts, and repeated actions. Add -s or -es with he, she, and it.',
    example: 'Mia studies English every day.',
    prompt: 'Mia ___ English every day.', options: ['study', 'studies', 'is study'], answerIndex: 1,
    feedback: 'With a third-person singular subject, Present Simple takes -s: studies.',
  },
  {
    id: 'present-continuous', level: 'A1', title: 'Present Continuous',
    explanation: 'Use am/is/are + verb-ing for an action happening now or around this period.',
    example: 'They are having lunch right now.',
    prompt: 'They ___ lunch right now.', options: ['have', 'are having', 'has'], answerIndex: 1,
    feedback: 'Right now signals an action in progress: are + having.',
  },
  {
    id: 'past-simple', level: 'A1', title: 'Past Simple',
    explanation: 'Use it for a completed event at a finished time in the past. Regular verbs take -ed; irregular verbs have their own form.',
    example: 'We visited Lviv last summer.',
    prompt: 'We ___ Lviv last summer.', options: ['visit', 'visited', 'have visit'], answerIndex: 1,
    feedback: 'Last summer is a finished past time, so use visited.',
  },
  {
    id: 'future-will', level: 'A2', title: 'Future Simple with will',
    explanation: 'Use will + base verb for predictions, decisions made now, and promises.',
    example: 'I think the lesson will be useful.',
    prompt: 'I think she ___ the answer.', options: ['knows', 'will know', 'knowing'], answerIndex: 1,
    feedback: 'A prediction uses will + the base form: will know.',
  },
  {
    id: 'present-perfect', level: 'A2', title: 'Present Perfect',
    explanation: 'Use have/has + past participle for experience or a past action connected to now. Do not use it with a finished time such as yesterday.',
    example: 'I have finished the first unit.',
    prompt: 'They ___ already ___ the exercise.', options: ['have / finished', 'did / finished', 'has / finish'], answerIndex: 0,
    feedback: 'Use have + the past participle finished with they.',
  },
  {
    id: 'past-continuous', level: 'B1', title: 'Past Continuous',
    explanation: 'Use was/were + verb-ing for an action in progress at a past moment, often interrupted by a shorter event.',
    example: 'I was reading when the phone rang.',
    prompt: 'At eight yesterday, we ___ dinner.', options: ['were having', 'have had', 'had'], answerIndex: 0,
    feedback: 'At eight describes an action in progress at a past moment: were having.',
  },
  {
    id: 'present-perfect-continuous', level: 'B1', title: 'Present Perfect Continuous',
    explanation: 'Use have/has been + verb-ing to emphasize duration or an activity continuing up to now.',
    example: 'Sam has been studying for two hours.',
    prompt: 'She ___ English since September.', options: ['has been learning', 'is learned', 'learns'], answerIndex: 0,
    feedback: 'Since September connects a continuing activity with now: has been learning.',
  },
  {
    id: 'past-perfect', level: 'B1', title: 'Past Perfect',
    explanation: 'Use had + past participle for an event that happened before another past event.',
    example: 'The class had started before I arrived.',
    prompt: 'By the time we arrived, the film ___.', options: ['started', 'had started', 'has started'], answerIndex: 1,
    feedback: 'The film started before the later past event: had started.',
  },
  {
    id: 'future-going-to', level: 'B1', title: 'Future with going to',
    explanation: 'Use be going to for plans and predictions supported by present evidence.',
    example: 'Look at those clouds. It is going to rain.',
    prompt: 'We ___ visit our tutor on Friday; it is booked.', options: ['are going to', 'will have', 'went to'], answerIndex: 0,
    feedback: 'A plan arranged before speaking uses are going to visit.',
  },
  {
    id: 'passive-voice', level: 'B1', title: 'Passive voice',
    explanation: 'Form the passive with be + past participle. Use it when the action or result matters more than the agent.',
    example: 'The results are published every Friday.',
    prompt: 'The final test ___ by the teacher yesterday.', options: ['checked', 'was checked', 'has check'], answerIndex: 1,
    feedback: 'Past Simple passive is was/were + past participle: was checked.',
  },
  {
    id: 'conditionals-zero-first', level: 'B1', title: 'Zero and First Conditionals',
    explanation: 'Zero conditional describes general truths. First conditional describes a real future possibility: if + present, will + base verb.',
    example: 'If water reaches 100°C, it boils. If it rains, we will stay inside.',
    prompt: 'If you practise regularly, you ___ more confident.', options: ['become', 'will become', 'would became'], answerIndex: 1,
    feedback: 'A real future possibility uses present simple in the if-clause and will in the result.',
  },
  {
    id: 'reported-speech', level: 'B1', title: 'Reported speech',
    explanation: 'When the reporting verb is in the past, move the reported tense one step back when the context requires it.',
    example: '“I am tired,” Leo said. → Leo said he was tired.',
    prompt: '“I live here,” Ana said. → Ana said she ___ there.', options: ['lives', 'lived', 'has lived'], answerIndex: 1,
    feedback: 'Present Simple commonly shifts to Past Simple after said: lived.',
  },
  {
    id: 'conditionals-second-third', level: 'B2', title: 'Second and Third Conditionals',
    explanation: 'Second conditional imagines an unreal present or future. Third conditional imagines a different past.',
    example: 'If I had more time, I would travel. If we had left earlier, we would have caught the train.',
    prompt: 'If he had studied, he ___ the exam.', options: ['would pass', 'would have passed', 'will pass'], answerIndex: 1,
    feedback: 'A past unreal result uses would have + past participle.',
  },
  {
    id: 'modal-deduction', level: 'B2', title: 'Modals of deduction',
    explanation: 'Use must for a strong positive deduction, might/may/could for possibility, and can’t for a strong negative deduction.',
    example: 'The lights are on, so they must be home.',
    prompt: 'She has a key and knows the code. She ___ be the owner.', options: ['must', 'can’t', 'would'], answerIndex: 0,
    feedback: 'The evidence supports a strong positive deduction: must be.',
  },
  {
    id: 'relative-clauses', level: 'B2', title: 'Relative clauses',
    explanation: 'Use defining clauses to identify a noun. Use non-defining clauses to add extra information, with commas.',
    example: 'The student who won the prize thanked her teacher.',
    prompt: 'The book, ___ was published last year, became a bestseller.', options: ['which', 'that', 'who'], answerIndex: 0,
    feedback: 'A non-defining clause about a thing uses which; do not use that after a comma.',
  },
  {
    id: 'gerund-infinitive', level: 'B2', title: 'Gerunds and infinitives',
    explanation: 'Some verbs take an -ing form and others take to + infinitive. The chosen form can change the meaning.',
    example: 'She enjoys reading, but she decided to study linguistics.',
    prompt: 'They suggested ___ the meeting until Friday.', options: ['to postpone', 'postponing', 'postpone'], answerIndex: 1,
    feedback: 'Suggest is followed by a gerund: suggested postponing.',
  },
  {
    id: 'future-perfect', level: 'B2', title: 'Future Perfect',
    explanation: 'Use will have + past participle for an action completed before a future deadline.',
    example: 'By June, I will have completed the course.',
    prompt: 'By the time you call, we ___ the lesson.', options: ['will have finished', 'finish', 'had finished'], answerIndex: 0,
    feedback: 'A completion before a future point uses will have + past participle.',
  },
  {
    id: 'future-continuous', level: 'B2', title: 'Future Continuous',
    explanation: 'Use will be + verb-ing for an action that will be in progress at a future time.',
    example: 'This time tomorrow, we will be flying to London.',
    prompt: 'At 9 p.m. tonight, I ___ for my exam.', options: ['will be revising', 'revise', 'will have revised'], answerIndex: 0,
    feedback: 'An action in progress at a future moment uses will be + verb-ing.',
  },
  {
    id: 'future-perfect-continuous', level: 'C1', title: 'Future Perfect Continuous',
    explanation: 'Use will have been + verb-ing to emphasize duration up to a future point.',
    example: 'By May, she will have been working here for ten years.',
    prompt: 'By noon, they ___ for six hours.', options: ['will have been travelling', 'will travel', 'have travelled'], answerIndex: 0,
    feedback: 'Duration up to a future point uses will have been + verb-ing.',
  },
  {
    id: 'past-perfect-continuous', level: 'C1', title: 'Past Perfect Continuous',
    explanation: 'Use had been + verb-ing to emphasize an activity continuing before another past event.',
    example: 'He had been waiting for an hour when the bus arrived.',
    prompt: 'They were tired because they ___ all night.', options: ['had been driving', 'have driven', 'were drive'], answerIndex: 0,
    feedback: 'The activity continued before the past result: had been driving.',
  },
  {
    id: 'present-perfect-continuous-advanced', level: 'C1', title: 'Perfect aspect and duration',
    explanation: 'Choose Present Perfect for a result or completed quantity; choose Present Perfect Continuous to foreground the activity or duration.',
    example: 'I have written three pages. I have been writing for an hour.',
    prompt: 'The focus is how long the activity lasted: I ___ for an hour.', options: ['have been writing', 'have written', 'wrote'], answerIndex: 0,
    feedback: 'A duration-focused activity uses have been + verb-ing.',
  },
  {
    id: 'mixed-conditionals', level: 'C1', title: 'Mixed conditionals',
    explanation: 'Mixed conditionals connect an unreal past condition with a present result, or a general condition with a past result.',
    example: 'If I had taken that job, I would live abroad now.',
    prompt: 'If she had saved more, she ___ less worried now.', options: ['would be', 'would have been', 'will be'], answerIndex: 0,
    feedback: 'The past condition has a present result: would be.',
  },
  {
    id: 'inversion', level: 'C1', title: 'Inversion for emphasis',
    explanation: 'Formal emphasis can invert the subject and auxiliary after a negative or limiting adverbial at the start.',
    example: 'Rarely have I seen such careful work.',
    prompt: 'Only after the lesson ___ the rule.', options: ['I understood', 'did I understand', 'I did understood'], answerIndex: 1,
    feedback: 'A fronted limiting phrase triggers auxiliary-subject inversion: did I understand.',
  },
  {
    id: 'cleft-sentences', level: 'C2', title: 'Cleft sentences',
    explanation: 'Cleft structures place focus on one part of a sentence: It was X that… / What matters is…',
    example: 'It was the final paragraph that changed her mind.',
    prompt: '___ matters most is the evidence.', options: ['What', 'That what', 'Which'], answerIndex: 0,
    feedback: 'What-clause clefts use what as the fused relative: What matters most…',
  },
  {
    id: 'subjunctive', level: 'C2', title: 'Mandative subjunctive',
    explanation: 'In formal recommendations and demands, use that + subject + base verb in American English and formal registers.',
    example: 'The committee recommended that he attend the meeting.',
    prompt: 'They insisted that every applicant ___ the form.', options: ['complete', 'completes', 'completed'], answerIndex: 0,
    feedback: 'The mandative subjunctive uses the base form after that: complete.',
  },
  {
    id: 'register-and-hedging', level: 'C2', title: 'Register, stance, and hedging',
    explanation: 'Advanced writing adjusts certainty and formality to the audience. Hedging presents a claim with appropriate caution.',
    example: 'The findings may suggest a link, although further research is needed.',
    prompt: 'Which phrase signals cautious interpretation?', options: ['proves beyond doubt', 'may suggest', 'is always'], answerIndex: 1,
    feedback: 'May suggest marks a cautious, appropriately hedged claim.',
  },
  {
    id: 'pronouns-and-be', level: 'A1', title: 'Personal pronouns and be',
    explanation: 'Use I am, you/we/they are, and he/she/it is. Subject pronouns usually come before the verb.',
    example: 'They are ready. She is a student.',
    prompt: 'My brother ___ at home.', options: ['are', 'is', 'am'], answerIndex: 1,
    feedback: 'My brother is third-person singular, so use is.',
  },
  {
    id: 'articles-and-plurals', level: 'A1', title: 'Articles and plural nouns',
    explanation: 'Use a/an with one nonspecific countable noun, the for a known noun, and usually add -s for plural nouns.',
    example: 'I saw a dog. The dog had two puppies.',
    prompt: 'She has ___ umbrella.', options: ['a', 'an', 'the'], answerIndex: 1,
    feedback: 'Umbrella begins with a vowel sound, so use an.',
  },
  {
    id: 'there-is-are', level: 'A1', title: 'There is and there are',
    explanation: 'Use there is with a singular noun and there are with plural nouns to say that something exists.',
    example: 'There is a library nearby. There are two cafés on this street.',
    prompt: 'There ___ three books on the desk.', options: ['is', 'are', 'be'], answerIndex: 1,
    feedback: 'Three books is plural, so use there are.',
  },
  {
    id: 'can-requests', level: 'A1', title: 'Can for ability and requests',
    explanation: 'Use can + base verb for ability and simple requests. Can does not take -s with he or she.',
    example: 'Can you help me? She can swim.',
    prompt: 'He can ___ very fast.', options: ['runs', 'running', 'run'], answerIndex: 2,
    feedback: 'After can, use the base form run.',
  },
  {
    id: 'prepositions-of-place', level: 'A1', title: 'Prepositions of place',
    explanation: 'Use in for an enclosed space, on for a surface, and at for a point or location.',
    example: 'The keys are on the table. She is at the station.',
    prompt: 'The milk is ___ the fridge.', options: ['in', 'on', 'at'], answerIndex: 0,
    feedback: 'Use in for something inside an enclosed space.',
  },
  {
    id: 'countable-quantifiers', level: 'A2', title: 'Countable nouns and quantifiers',
    explanation: 'Use many/few with plural countable nouns and much/little with uncountable nouns.',
    example: 'How many apples? How much water?',
    prompt: 'How ___ chairs do we need?', options: ['much', 'many', 'little'], answerIndex: 1,
    feedback: 'Chairs are countable and plural, so use many.',
  },
  {
    id: 'comparatives-superlatives', level: 'A2', title: 'Comparatives and superlatives',
    explanation: 'Use a comparative to compare two things and a superlative for the highest degree in a group.',
    example: 'This route is shorter. It is the shortest route.',
    prompt: 'This is ___ film I have seen this year.', options: ['more funny', 'the funniest', 'funniest than'], answerIndex: 1,
    feedback: 'Use the + superlative when comparing one item with a whole group.',
  },
  {
    id: 'must-have-to', level: 'A2', title: 'Must and have to',
    explanation: 'Both express obligation. Must often states the speaker’s rule; have to often describes an external requirement.',
    example: 'You must wear a seat belt. I have to catch the 8:00 train.',
    prompt: 'At this school, students ___ wear an ID badge.', options: ['has to', 'have to', 'must to'], answerIndex: 1,
    feedback: 'With plural students, use have to; must never takes to.',
  },
  {
    id: 'used-to', level: 'B1', title: 'Used to and be used to',
    explanation: 'Used to + base verb describes a past habit. Be used to + noun or -ing means something is familiar.',
    example: 'I used to walk to school. I am used to getting up early.',
    prompt: 'She ___ live near the sea, but she moved.', options: ['used to', 'is used to', 'use to'], answerIndex: 0,
    feedback: 'Used to + base verb describes a former situation.',
  },
  {
    id: 'second-conditional', level: 'B1', title: 'Second conditional',
    explanation: 'Use if + Past Simple and would + base verb for an imagined or unlikely present/future situation.',
    example: 'If I had more time, I would learn Japanese.',
    prompt: 'If he ___ closer, he would visit more often.', options: ['lives', 'lived', 'will live'], answerIndex: 1,
    feedback: 'The second conditional uses Past Simple in the if-clause.',
  },
  {
    id: 'third-conditional', level: 'B2', title: 'Third conditional',
    explanation: 'Use if + Past Perfect and would have + past participle to imagine a different past result.',
    example: 'If we had left earlier, we would have caught the train.',
    prompt: 'If I had known, I ___ you.', options: ['would tell', 'would have told', 'told'], answerIndex: 1,
    feedback: 'The imagined past result uses would have + past participle.',
  },
  {
    id: 'modal-perfect', level: 'B2', title: 'Modal verbs about the past',
    explanation: 'Modal + have + past participle expresses past possibility, deduction, regret, or criticism.',
    example: 'She might have missed the bus. You should have called.',
    prompt: 'The lights are off; they ___ gone home.', options: ['must have', 'must had', 'must to have'], answerIndex: 0,
    feedback: 'Past deduction uses must have + past participle.',
  },
  {
    id: 'defining-relative-clauses', level: 'B1', title: 'Defining relative clauses',
    explanation: 'Use who for people, which for things, and that for people or things in defining clauses.',
    example: 'The book that you lent me is excellent.',
    prompt: 'A mechanic is someone ___ repairs cars.', options: ['who', 'where', 'whose'], answerIndex: 0,
    feedback: 'Use who for the person performing the action.',
  },
  {
    id: 'gerund-infinitive-patterns', level: 'B1', title: 'Gerunds and infinitives',
    explanation: 'Some verbs take an -ing form and others take to + infinitive. Learn the pattern with each verb.',
    example: 'I enjoy reading. They decided to leave.',
    prompt: 'We decided ___ the earlier train.', options: ['taking', 'to take', 'take'], answerIndex: 1,
    feedback: 'Decide is followed by to + infinitive.',
  },
  {
    id: 'articles-advanced', level: 'B2', title: 'Articles and generic reference',
    explanation: 'Use zero article for plural or uncountable nouns in general statements; use the for a specific reference.',
    example: 'Education matters. The education she received was excellent.',
    prompt: '___ information in this report is out of date.', options: ['An', 'The', '—'], answerIndex: 1,
    feedback: 'The phrase refers to specific information in this report.',
  },
  {
    id: 'wish-and-if-only', level: 'B2', title: 'Wish and if only',
    explanation: 'Use wish + Past Simple for an unreal present and wish + Past Perfect for regret about the past.',
    example: 'I wish I had more time. She wishes she had accepted the offer.',
    prompt: 'I wish I ___ that comment yesterday.', options: ['did not make', 'had not made', 'would not make'], answerIndex: 1,
    feedback: 'For a past regret, use wish + Past Perfect.',
  },
  {
    id: 'causative-have', level: 'B2', title: 'Causative have and get',
    explanation: 'Have/get + object + past participle describes arranging for someone else to do a service.',
    example: 'We had the windows cleaned. He got his phone repaired.',
    prompt: 'I had my laptop ___ yesterday.', options: ['repair', 'repaired', 'repairing'], answerIndex: 1,
    feedback: 'The causative structure uses object + past participle.',
  },
  {
    id: 'participle-clauses', level: 'C1', title: 'Participle clauses',
    explanation: 'Participle clauses can shorten clauses when their subject is the same as the main clause subject.',
    example: 'Having finished the report, she sent it to her manager.',
    prompt: '___ the instructions, he assembled the desk.', options: ['Read', 'Having read', 'Has read'], answerIndex: 1,
    feedback: 'Having + past participle shows an action completed before the main action.',
  },
  {
    id: 'advanced-passive', level: 'C1', title: 'Advanced passive reporting',
    explanation: 'Reporting verbs can use it + passive + that-clause, or subject + passive + infinitive.',
    example: 'It is believed that the site is ancient. The site is believed to be ancient.',
    prompt: 'The scientist is believed ___ a new element.', options: ['to discover', 'to have discovered', 'discovering'], answerIndex: 1,
    feedback: 'Use the perfect infinitive for a discovery that happened before the report.',
  },
  {
    id: 'noun-clauses', level: 'C1', title: 'Noun clauses and embedded questions',
    explanation: 'Embedded questions use statement word order and can function as the object of a verb or preposition.',
    example: 'Could you tell me where the station is?',
    prompt: 'Do you know ___?', options: ['where is the station', 'where the station is', 'where does the station'], answerIndex: 1,
    feedback: 'Embedded questions use subject before verb: where the station is.',
  },
  {
    id: 'discourse-markers', level: 'C1', title: 'Discourse markers and cohesion',
    explanation: 'Choose linking expressions according to their meaning: contrast, cause, result, addition, or concession.',
    example: 'The plan is ambitious; nevertheless, it is achievable.',
    prompt: 'The evidence was limited. ___, the team continued the study.', options: ['Nevertheless', 'Because', 'For example'], answerIndex: 0,
    feedback: 'Nevertheless introduces a contrast or concession.',
  },
  {
    id: 'advanced-ellipsis', level: 'C2', title: 'Ellipsis and substitution',
    explanation: 'Ellipsis avoids repeating information; substitution uses words such as one, do, or so in its place.',
    example: 'I preferred the blue design, but my colleague chose the red one.',
    prompt: '“Will they agree?” “I think ___.”', options: ['so', 'it', 'that'], answerIndex: 0,
    feedback: 'Think so substitutes for the clause that they will agree.',
  },
  {
    id: 'advanced-fronting', level: 'C2', title: 'Fronting and information structure',
    explanation: 'Fronting moves known or important information to the beginning to shape emphasis and cohesion.',
    example: 'This question, we can return to later.',
    prompt: '___ I disagree with is the proposed deadline.', options: ['What', 'Which', 'That what'], answerIndex: 0,
    feedback: 'What introduces the focused clause: What I disagree with…',
  },
];

const unit = (
  id: string,
  level: CefrLevel,
  title: string,
  outcome: string,
  lessonIds: string[],
  practice: CourseUnit['practice'],
  goals: CourseGoal[] = ['balanced']
): CourseUnit => ({ id, level, title, outcome, lessonIds, practice, goals });

export const COURSE_UNITS: readonly CourseUnit[] = [
  unit('a1-starting-from-zero', 'A1', 'Letters and first words', 'Spell your name and introduce yourself in English.', ['pronouns-and-be', 'articles-and-plurals'], skills('Learn letters and common greetings.', 'Listen to names spelled aloud.', 'Read a short introduction.', 'Write your name and where you are from.', 'Introduce yourself aloud.')),
  unit('a1-first-steps', 'A1', 'First conversations', 'Introduce yourself, ask simple questions, and exchange everyday information.', ['present-simple'], skills('Learn greetings, numbers, and personal details.', 'Listen for names, numbers, and familiar words.', 'Read a short personal profile.', 'Write a five-line introduction.', 'Introduce yourself and ask two follow-up questions.'), ['balanced', 'conversation']),
  unit('a1-daily-life', 'A1', 'Daily life', 'Describe routines, preferences, family, and familiar places.', ['present-simple', 'present-continuous', 'there-is-are'], skills('Build vocabulary for routines, family, food, and places.', 'Identify routine verbs in a short dialogue.', 'Read a simple daily schedule.', 'Write about a normal weekday.', 'Describe your day using time expressions.')),
  unit('a1-here-and-now', 'A1', 'Here and now', 'Talk about what people are doing and ask for practical help.', ['present-continuous', 'can-requests', 'prepositions-of-place'], skills('Practise common action verbs and classroom phrases.', 'Follow short instructions and requests.', 'Read a simple notice or message.', 'Write a short request for help.', 'Ask for directions and clarification.')),
  unit('a1-past-and-plans', 'A1', 'Past events and plans', 'Share a simple past event and make a basic plan.', ['past-simple', 'future-will'], skills('Learn common irregular verbs and time phrases.', 'Listen for when an event happened.', 'Read a short weekend story.', 'Write three sentences about yesterday.', 'Talk about a simple plan for tomorrow.')),

  unit('a2-stories', 'A2', 'Stories and experiences', 'Describe a sequence of past events and personal experiences.', ['past-simple', 'past-continuous', 'present-perfect'], skills('Extend vocabulary for travel and experiences.', 'Notice the order of events in a story.', 'Read a short travel account.', 'Write a paragraph about an experience.', 'Retell a short story in order.')),
  unit('a2-future-plans', 'A2', 'Plans and predictions', 'Distinguish a plan from a spontaneous decision or prediction.', ['future-will', 'future-going-to'], skills('Learn phrases for plans, arrangements, and predictions.', 'Listen for future intentions.', 'Read a simple event plan.', 'Write a message arranging a meeting.', 'Explain a plan and a prediction.')),
  unit('a2-describing', 'A2', 'People, places, and comparisons', 'Describe and compare people, places, and familiar experiences.', ['relative-clauses', 'countable-quantifiers', 'comparatives-superlatives'], skills('Practise adjectives and comparison language.', 'Listen for details in descriptions.', 'Read two short place descriptions.', 'Write a comparison of two places.', 'Recommend a place and give a reason.')),
  unit('a2-practical-english', 'A2', 'Practical English', 'Handle common situations in shops, transport, and everyday services.', ['modal-deduction', 'must-have-to'], skills('Learn practical requests and service vocabulary.', 'Identify key information in announcements.', 'Read signs, menus, and short instructions.', 'Write a brief booking or enquiry.', 'Role-play a request and a polite response.'), ['balanced', 'conversation']),

  unit('b1-narratives', 'B1', 'Narratives and time', 'Connect past events and describe actions in progress or completed earlier.', ['past-continuous', 'past-perfect', 'used-to'], skills('Build vocabulary for events and feelings.', 'Track changes of scene in a story.', 'Read a graded narrative and identify its timeline.', 'Write a story with a clear beginning and ending.', 'Retell an event using past time forms.')),
  unit('b1-life-experience', 'B1', 'Experience and progress', 'Discuss experience, duration, and recent changes.', ['present-perfect', 'present-perfect-continuous', 'gerund-infinitive-patterns'], skills('Learn collocations for study, work, and progress.', 'Listen for duration and result.', 'Read a short biography.', 'Write about a skill you have developed.', 'Explain what you have done and how long you have done it.')),
  unit('b1-grammar-in-use', 'B1', 'Grammar in context', 'Use conditionals, passive voice, and reported speech in everyday contexts.', ['passive-voice', 'conditionals-zero-first', 'reported-speech', 'second-conditional', 'defining-relative-clauses'], skills('Practise topic vocabulary and common verb patterns.', 'Listen for what happened and who said it.', 'Read a short explanation or report.', 'Rewrite a short message in reported speech.', 'Explain a likely result using a conditional.'), ['balanced', 'nmt']),
  unit('b1-opinions', 'B1', 'Opinions and decisions', 'Support an opinion, compare options, and make a clear recommendation.', ['conditionals-zero-first'], skills('Learn phrases for agreement and disagreement.', 'Listen for a speaker’s reasons.', 'Read a short opinion text.', 'Write a paragraph with a reason and example.', 'Give a one-minute opinion with a conclusion.'), ['balanced', 'conversation']),

  unit('b2-tense-system', 'B2', 'The twelve-tense system', 'Choose tense and aspect to express time, duration, completion, and emphasis.', ['present-simple', 'present-continuous', 'present-perfect', 'present-perfect-continuous', 'past-simple', 'past-continuous', 'past-perfect', 'past-perfect-continuous', 'future-will', 'future-continuous', 'future-perfect', 'future-perfect-continuous'], skills('Study time markers and tense collocations.', 'Distinguish finished events from ongoing processes.', 'Read a multi-paragraph account and map its timeline.', 'Write a short narrative using three time frames.', 'Explain why you chose each tense.'), ['balanced', 'nmt']),
  unit('b2-passive-and-reporting', 'B2', 'Passive and reported forms', 'Use passive structures and reported speech to foreground information.', ['passive-voice', 'reported-speech', 'articles-advanced', 'causative-have'], skills('Learn reporting verbs and process vocabulary.', 'Listen for emphasis and agent choice.', 'Read a short news report.', 'Rewrite active statements as a report.', 'Summarize a process without overusing the agent.'), ['balanced', 'work']),
  unit('b2-complex-clauses', 'B2', 'Complex clauses', 'Use conditionals, relative clauses, and verb patterns accurately.', ['conditionals-second-third', 'relative-clauses', 'gerund-infinitive', 'third-conditional', 'modal-perfect', 'wish-and-if-only'], skills('Practise linking words and verb patterns.', 'Listen for cause, contrast, and concession.', 'Read a text with embedded clauses.', 'Write a balanced argument with complex sentences.', 'Explain a hypothetical choice and its consequence.')),
  unit('b2-nmt', 'B2', 'Exam and academic skills', 'Use context, collocations, and grammar to solve exam-style tasks.', ['modal-deduction', 'future-perfect', 'future-continuous'], skills('Review high-frequency academic vocabulary.', 'Listen and take concise notes.', 'Read for gist and specific evidence.', 'Write a short formal response.', 'Explain an answer using evidence from context.'), ['nmt', 'balanced', 'work']),

  unit('c1-precision', 'C1', 'Precision and aspect', 'Select aspect to express duration, completion, and relevance precisely.', ['future-perfect-continuous', 'past-perfect-continuous', 'present-perfect-continuous-advanced', 'participle-clauses'], skills('Build precise collocations and word families.', 'Infer attitude from emphasis and timing.', 'Read an extended article and identify the writer’s claims.', 'Edit a paragraph for tense consistency.', 'Describe a long-running project precisely.')),
  unit('c1-advanced-grammar', 'C1', 'Advanced grammar choices', 'Use mixed conditionals and inversion for clear, controlled emphasis.', ['mixed-conditionals', 'inversion'], skills('Practise formal connectors and nuanced modifiers.', 'Listen for contrast and implied meaning.', 'Read a formal argument and map its logic.', 'Write a conditional analysis.', 'Present a counterfactual and its present result.')),
  unit('c1-academic-communication', 'C1', 'Academic communication', 'Hedge claims, summarize evidence, and connect complex ideas.', ['register-and-hedging', 'advanced-passive', 'noun-clauses', 'discourse-markers'], skills('Learn academic collocations and cautious language.', 'Listen for claims, evidence, and qualification.', 'Compare two short arguments.', 'Write a sourced-style summary in your own words.', 'Present a claim with a qualification.'), ['balanced', 'work']),
  unit('c1-nmt', 'C1', 'Advanced exam practice', 'Work accurately with dense contexts, paraphrase, and distractors.', ['mixed-conditionals', 'inversion', 'modal-deduction'], skills('Review precision vocabulary and fixed expressions.', 'Listen for paraphrased details.', 'Read a dense text and identify inference.', 'Write concise answers with clear support.', 'Explain why a distractor does not fit.'), ['balanced', 'nmt']),

  unit('c2-style', 'C2', 'Style and register', 'Adjust grammar and vocabulary to audience, purpose, and level of formality.', ['register-and-hedging', 'cleft-sentences', 'advanced-ellipsis'], skills('Compare formal, neutral, and informal expressions.', 'Notice register shifts in authentic speech.', 'Read two versions of the same message.', 'Rewrite a message for a different audience.', 'Explain how wording changes tone.'), ['balanced', 'work']),
  unit('c2-rhetoric', 'C2', 'Rhetoric and emphasis', 'Use cleft structures, inversion, and discourse choices deliberately.', ['cleft-sentences', 'inversion', 'advanced-fronting'], skills('Study idioms and high-level collocations in context.', 'Listen for rhetorical emphasis.', 'Read a persuasive text and identify its strategy.', 'Write a short persuasive passage.', 'Deliver a structured argument with signposting.'), ['balanced', 'conversation']),
  unit('c2-grammar-control', 'C2', 'Nuance and grammatical control', 'Choose subtle structures without changing intended meaning.', ['subjunctive', 'mixed-conditionals', 'future-perfect-continuous'], skills('Build precise word-family and collocation knowledge.', 'Infer implied meaning and stance.', 'Read a demanding text and summarize its nuance.', 'Edit for precision, cohesion, and tone.', 'Paraphrase a complex idea for a new audience.')),
  unit('c2-proficiency', 'C2', 'Proficiency and mastery', 'Integrate all four skills in extended, precise, and audience-aware communication.', ['cleft-sentences', 'subjunctive', 'register-and-hedging'], skills('Review personal weak spots from real practice.', 'Listen to extended material and produce a concise summary.', 'Read and compare complex viewpoints.', 'Write a polished response and revise it.', 'Give a clear, nuanced presentation and respond to questions.')),
];

export const PLACEMENT_QUESTIONS: readonly PlacementQuestion[] = [
  { id: 'a1-1', level: 'A1', prompt: 'She ___ a student.', options: ['is', 'are', 'be'], answerIndex: 0 },
  { id: 'a1-2', level: 'A1', prompt: 'I ___ coffee every morning.', options: ['drink', 'drinks', 'drinking'], answerIndex: 0 },
  { id: 'a2-1', level: 'A2', prompt: 'We ___ the museum last Saturday.', options: ['visit', 'visited', 'have visit'], answerIndex: 1 },
  { id: 'a2-2', level: 'A2', prompt: 'There isn’t ___ milk left.', options: ['many', 'much', 'few'], answerIndex: 1 },
  { id: 'b1-1', level: 'B1', prompt: 'If I ___ more time, I would learn Italian.', options: ['have', 'had', 'will have'], answerIndex: 1 },
  { id: 'b1-2', level: 'B1', prompt: 'The email ___ yesterday.', options: ['sent', 'was sent', 'has send'], answerIndex: 1 },
  { id: 'b2-1', level: 'B2', prompt: 'By next June, she ___ her degree.', options: ['will finish', 'will have finished', 'finished'], answerIndex: 1 },
  { id: 'b2-2', level: 'B2', prompt: 'If they had left earlier, they ___ the train.', options: ['would catch', 'would have caught', 'will catch'], answerIndex: 1 },
  { id: 'c1-1', level: 'C1', prompt: 'Rarely ___ such a convincing argument.', options: ['I have heard', 'have I heard', 'I heard'], answerIndex: 1 },
  { id: 'c1-2', level: 'C1', prompt: 'The findings ___ indicate a link, but the evidence is limited.', options: ['may', 'must to', 'are'], answerIndex: 0 },
  { id: 'c2-1', level: 'C2', prompt: 'It was the final paragraph ___ changed her mind.', options: ['what', 'that', 'who'], answerIndex: 1 },
  { id: 'c2-2', level: 'C2', prompt: 'The panel recommended that he ___ the report.', options: ['revises', 'revised', 'revise'], answerIndex: 2 },
];

export function getCoursePath(
  startLevel: CefrLevel,
  targetLevel: CefrLevel,
  goal: CourseGoal = 'balanced'
): CourseUnit[] {
  const start = CEFR_LEVELS.indexOf(startLevel);
  const target = CEFR_LEVELS.indexOf(targetLevel);
  if (start < 0 || target < start) {
    throw new RangeError('Target level must be at or above the starting level');
  }
  return COURSE_UNITS.filter((item) => {
    const levelIndex = CEFR_LEVELS.indexOf(item.level);
    return levelIndex >= start && levelIndex <= target;
  }).sort((left, right) => {
    const leftGoal = left.goals.includes(goal) ? 0 : 1;
    const rightGoal = right.goals.includes(goal) ? 0 : 1;
    return CEFR_LEVELS.indexOf(left.level) - CEFR_LEVELS.indexOf(right.level) || leftGoal - rightGoal;
  });
}

export function gradePlacement(
  answers: Readonly<Record<string, number | undefined>>
): PlacementResult {
  const correct = PLACEMENT_QUESTIONS.filter(
    (question) => answers[question.id] === question.answerIndex
  ).length;
  const estimatedIndex = Math.min(CEFR_LEVELS.length - 1, Math.floor(correct / 2));
  return {
    correct,
    total: PLACEMENT_QUESTIONS.length,
    estimatedLevel: CEFR_LEVELS[estimatedIndex] ?? 'A1',
    message: 'quick_estimate',
  };
}

export function getLessonsForLevel(level: CefrLevel): GrammarLesson[] {
  return GRAMMAR_LESSONS.filter((lesson) => lesson.level === level);
}

export function getGrammarLesson(id: string): GrammarLesson | undefined {
  return GRAMMAR_LESSONS.find((lesson) => lesson.id === id);
}

export function gradeGrammarAnswer(
  lessonId: string,
  answerIndex: number
): GrammarAnswerResult | undefined {
  const lesson = getGrammarLesson(lessonId);
  if (!lesson) return undefined;
  return {
    lessonId,
    isCorrect: Number.isInteger(answerIndex) && answerIndex === lesson.answerIndex,
    correctAnswer: lesson.options[lesson.answerIndex],
    feedback: lesson.feedback,
  };
}
