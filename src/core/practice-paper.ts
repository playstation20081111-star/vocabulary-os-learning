import { ExamPaperSchema, type ExamPaper } from './exam-papers';

const passages = [
  'The town library will open at ten on Saturday instead of nine. A workshop on repairing bicycles starts at eleven in the courtyard. Visitors should bring a small tool kit if they have one.',
  'Maya missed the early bus because she had left her notebook at home. She walked to the next stop and caught a later bus. She arrived at the museum before the guided tour began.',
  'A group of students measured the temperature in two classrooms. The room facing south was warmer in the afternoon. They repeated the measurements for five days before writing their report.',
  'The café offers a discount when customers bring their own cups. It also lends reusable cups for a small deposit. Customers get the deposit back when they return the cup.',
];

const reading: Array<[number, string, string[], number, string]> = [
  [0, 'When does the library open on Saturday?', ['At nine', 'At ten', 'At eleven', 'At noon'], 1, 'The notice states it opens at ten instead of nine.'],
  [0, 'Where is the workshop?', ['In the courtyard', 'At the bus stop', 'In a café', 'At the museum'], 0, 'The workshop starts in the courtyard.'],
  [0, 'What may visitors bring?', ['A report', 'A reusable cup', 'A small tool kit', 'A notebook'], 2, 'Visitors should bring a small tool kit if they have one.'],
  [0, 'What is the workshop about?', ['Writing reports', 'Repairing bicycles', 'Cooking', 'Reading aloud'], 1, 'It is described as a workshop on repairing bicycles.'],
  [1, 'Why did Maya miss the early bus?', ['She was ill', 'She forgot her notebook', 'The tour was cancelled', 'She took the wrong train'], 1, 'She had left her notebook at home.'],
  [1, 'How did Maya reach the next stop?', ['She walked', 'She cycled', 'She drove', 'She ran a race'], 0, 'The text says she walked to the next stop.'],
  [1, 'Where was the guided tour?', ['At the library', 'At school', 'At the museum', 'At the café'], 2, 'She arrived at the museum before the tour began.'],
  [1, 'Did Maya miss the guided tour?', ['Yes, by an hour', 'Yes, it was over', 'No, she arrived before it began', 'The text does not say'], 2, 'She arrived before the guided tour began.'],
  [2, 'What did the students measure?', ['Noise', 'Temperature', 'Room size', 'Light colour'], 1, 'They measured the temperature in two classrooms.'],
  [2, 'Which room was warmer in the afternoon?', ['The north-facing room', 'Both equally', 'The south-facing room', 'The café'], 2, 'The room facing south was warmer in the afternoon.'],
  [2, 'How long did they repeat the measurements?', ['Two days', 'Five days', 'One week', 'A month'], 1, 'They repeated them for five days.'],
  [2, 'What did they do after measuring?', ['Wrote a report', 'Opened a library', 'Repaired bicycles', 'Caught a bus'], 0, 'They repeated measurements before writing their report.'],
  [3, 'What earns a discount?', ['Returning a receipt', 'Bringing a cup', 'Buying a book', 'Paying a deposit'], 1, 'Customers get a discount when they bring their own cups.'],
  [3, 'What does the café lend?', ['Bicycles', 'Books', 'Reusable cups', 'Tool kits'], 2, 'The café lends reusable cups for a small deposit.'],
  [3, 'When is the deposit returned?', ['When the cup is returned', 'Before ordering', 'The next month', 'When a book is borrowed'], 0, 'Customers get it back when they return the cup.'],
  [3, 'What is the main idea?', ['A museum tour', 'Ways to reuse cups at a café', 'A classroom experiment', 'A library timetable'], 1, 'All sentences explain discounts and lending for reusable cups.'],
];

const language: Array<[string, string[], number, string]> = [
  ['She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 1, 'Present Simple with he/she/it takes -s/-es: goes.'],
  ['Listen! The birds ___.', ['sing', 'are singing', 'sang', 'have sang'], 1, '“Listen!” signals an action happening right now: are singing.'],
  ['We ___ the museum yesterday.', ['visit', 'visited', 'have visit', 'visiting'], 1, '“Yesterday” is a finished past time: Past Simple (visited).'],
  ['By the time I arrived, the lesson ___.', ['starts', 'has started', 'had started', 'will start'], 2, 'An action finished before another past event uses Past Perfect: had started.'],
  ['If it rains tomorrow, we ___ at home.', ['stayed', 'will stay', 'would stayed', 'had stayed'], 1, 'First Conditional: If + Present Simple, will + verb.'],
  ['She enjoys ___ novels.', ['read', 'to read', 'reading', 'reads'], 2, 'The verb “enjoy” is always followed by a gerund (-ing).'],
  ['There are ___ apples in the basket.', ['much', 'several', 'little', 'a little'], 1, '“Apples” is plural countable, so use “several”.'],
  ['The letters ___ every morning.', ['deliver', 'are delivered', 'is delivering', 'has deliver'], 1, 'Plural passive in Present Simple: are delivered.'],
  ['The woman ___ helped us is a teacher.', ['which', 'whose', 'who', 'where'], 2, 'Use “who” for people in a defining relative clause.'],
  ['I have lived here ___ 2020.', ['for', 'since', 'during', 'by'], 1, 'Use “since” with a starting point in time (2020).'],
  ['This is the ___ route to the station.', ['short', 'shorter than', 'shortest', 'more short'], 2, 'Superlative with “the” for a short adjective: shortest.'],
  ['He asked me where I ___.', ['live', 'did live', 'lived', 'am live'], 2, 'Reported question: statement word order + backshift to Past Simple.'],
  ['If I had known, I ___ you.', ['would call', 'would have called', 'will call', 'called'], 1, 'Third Conditional: If + Past Perfect, would have + V3.'],
  ['The report must ___ by Friday.', ['finish', 'be finished', 'finishing', 'has finished'], 1, 'Modal passive: must + be + past participle.'],
  ['Only later ___ the mistake.', ['I noticed', 'did I notice', 'I did noticed', 'have I notice'], 1, 'Negative/restrictive fronting “Only later” requires inversion: did I notice.'],
  ['The evidence may ___ a different conclusion.', ['suggest', 'suggests', 'suggested', 'suggesting'], 0, 'Modal verb “may” is followed by the bare infinitive: suggest.'],
];

export const ORIGINAL_PRACTICE_PAPER: ExamPaper = ExamPaperSchema.parse({
  version: 1,
  id: 'original-english-01',
  title: 'English practice · Reading and Use of English',
  durationMinutes: 60,
  questions: [
    ...reading.map(([p, prompt, options, answer, explanation], i) => ({
      id: 'r' + (i + 1),
      kind: 'choice',
      passage: passages[p],
      prompt,
      options,
      answer,
      explanation,
    })),
    ...language.map(([prompt, options, answer, explanation], i) => ({
      id: 'l' + (i + 1),
      kind: 'choice',
      prompt,
      options,
      answer,
      explanation,
    })),
  ],
});

const passages2 = [
  'Night trains across Central Europe have become popular again because travellers want lower emissions and central arrivals. Most routes now offer quiet cabins and free Wi-Fi, although booking early is advised during summer.',
  'A local community garden started on an empty lot behind the bus station. Volunteers built wooden beds, planted herbs, and share the harvest every Friday evening with neighbours who stop by.',
];

const paper2Questions: Array<{ passage?: string; prompt: string; options: string[]; answer: number; explanation: string }> = [
  { passage: passages2[0], prompt: 'Why are night trains becoming popular again?', options: ['They are always free', 'Lower emissions and central arrivals', 'They never stop', 'Only summer routes exist'], answer: 1, explanation: 'The first sentence mentions lower emissions and central arrivals.' },
  { passage: passages2[0], prompt: 'What should travellers do for summer trips?', options: ['Avoid Wi-Fi', 'Book early', 'Bring sleeping bags', 'Take taxis only'], answer: 1, explanation: '“Booking early is advised during summer.”' },
  { passage: passages2[0], prompt: 'Which feature is mentioned on most routes?', options: ['Swimming pools', 'Quiet cabins', 'Cinema cars', 'Free meals'], answer: 1, explanation: 'Most routes offer quiet cabins and free Wi-Fi.' },
  { passage: passages2[1], prompt: 'Where was the community garden created?', options: ['On a rooftop', 'Behind the bus station', 'Inside a school', 'Next to a river'], answer: 1, explanation: 'It started on an empty lot behind the bus station.' },
  { passage: passages2[1], prompt: 'When is the harvest shared?', options: ['Monday morning', 'Wednesday noon', 'Friday evening', 'Sunday night'], answer: 2, explanation: '“share the harvest every Friday evening”.' },
  { passage: passages2[1], prompt: 'Who built the wooden beds?', options: ['Local builders', 'Volunteers', 'The mayor', 'Train passengers'], answer: 1, explanation: 'The passage says volunteers built the wooden beds.' },
  { prompt: 'I am looking forward ___ you next week.', options: ['to see', 'seeing', 'to seeing', 'see'], answer: 2, explanation: '“Look forward to” is followed by a gerund (-ing): to seeing.' },
  { prompt: 'She ___ English for three years before she moved abroad.', options: ['has studied', 'had been studying', 'studies', 'is studying'], answer: 1, explanation: 'Duration before a past event uses Past Perfect Continuous: had been studying.' },
  { prompt: 'Despite ___ tired, he finished the presentation.', options: ['of feeling', 'feeling', 'he felt', 'to feel'], answer: 1, explanation: '“Despite” is followed directly by a noun or gerund (no “of”).' },
  { prompt: 'We will miss the train ___ we leave right now.', options: ['if', 'unless', 'although', 'because'], answer: 1, explanation: '“Unless” means “if not”.' },
  { prompt: 'That cannot be Anna’s coat; ___ is dark blue.', options: ['her', 'she', 'hers', 'herself'], answer: 2, explanation: 'Standalone possessive pronoun: hers.' },
  { prompt: 'Hardly ___ the door when the phone rang.', options: ['I had opened', 'had I opened', 'I opened', 'did I opened'], answer: 1, explanation: 'Inversion after “Hardly”: had + subject + V3.' },
  { prompt: 'The manager suggested ___ the deadline by two days.', options: ['to extend', 'extending', 'extend', 'extended'], answer: 1, explanation: '“Suggest” takes a gerund (-ing) or a that-clause.' },
  { prompt: 'If I ___ taller, I would play basketball more often.', options: ['am', 'was', 'were', 'had been'], answer: 2, explanation: 'In Second Conditional, “were” is the standard form for all subjects.' },
  { prompt: 'He is responsible ___ updating the website.', options: ['on', 'for', 'of', 'at'], answer: 1, explanation: 'Fixed preposition: responsible for something.' },
  { prompt: 'By next June, they ___ the new bridge.', options: ['will finish', 'will have finished', 'finish', 'have finished'], answer: 1, explanation: 'Completion before a future deadline uses Future Perfect: will have finished.' },
  { prompt: 'She gave me ___ useful advice before the interview.', options: ['a', 'an', 'some', 'many'], answer: 2, explanation: '“Advice” is uncountable in English: use “some” (never “an/a”).' },
  { prompt: 'The cake ___ by my grandmother yesterday.', options: ['baked', 'was baked', 'is baked', 'has baked'], answer: 1, explanation: 'Past Simple passive: was baked.' },
  { prompt: 'Neither Liam ___ Maya knew the answer.', options: ['or', 'nor', 'and', 'but'], answer: 1, explanation: 'Correlative pair: neither ... nor.' },
  { prompt: 'Could you tell me what time ___?', options: ['does the film start', 'the film starts', 'starts the film', 'did the film start'], answer: 1, explanation: 'Indirect questions use normal statement word order.' },
];

export const NMT_PRACTICE_PAPER_2: ExamPaper = ExamPaperSchema.parse({
  version: 1,
  id: 'nmt-mock-02',
  title: 'NMT Practice #2 · Reading & Use of English',
  durationMinutes: 40,
  questions: paper2Questions.map((q, i) => ({
    id: 'p2-' + (i + 1),
    kind: 'choice',
    ...q,
  })),
});

const paper3Questions: Array<{ prompt: string; options: string[]; answer: number; explanation: string }> = [
  { prompt: 'We ran ___ milk, so I went to the shop.', options: ['away from', 'out of', 'into', 'over'], answer: 1, explanation: '“Run out of” means to finish the supply of something.' },
  { prompt: 'Please do not put ___ your exam revision.', options: ['on', 'off', 'away', 'up'], answer: 1, explanation: '“Put off” means to postpone.' },
  { prompt: 'She turned ___ the invitation because she was travelling.', options: ['down', 'up', 'into', 'on'], answer: 0, explanation: '“Turn down” means to refuse or reject.' },
  { prompt: 'I came ___ an interesting article about memory.', options: ['across', 'over', 'down', 'along'], answer: 0, explanation: '“Come across” means to find by chance.' },
  { prompt: 'He decided to give ___ coffee for a month.', options: ['in', 'up', 'away', 'off'], answer: 1, explanation: '“Give up” means to stop doing a habit.' },
  { prompt: 'We need to figure ___ why the test failed.', options: ['in', 'on', 'out', 'off'], answer: 2, explanation: '“Figure out” means to understand or solve.' },
  { prompt: 'I am interested ___ learning more about architecture.', options: ['on', 'at', 'in', 'with'], answer: 2, explanation: 'Fixed preposition: interested in.' },
  { prompt: 'They arrived ___ the airport twenty minutes before boarding.', options: ['to', 'at', 'in', 'on'], answer: 1, explanation: 'Use “arrive at” for specific buildings/stations/airports.' },
  { prompt: 'The final decision depends ___ the budget.', options: ['from', 'of', 'on', 'in'], answer: 2, explanation: 'Fixed preposition: depend on.' },
  { prompt: 'We should take advantage ___ free online materials.', options: ['of', 'from', 'for', 'with'], answer: 0, explanation: 'Fixed collocation: take advantage of.' },
  { prompt: 'The noise prevented me ___ concentrating.', options: ['to', 'of', 'from', 'for'], answer: 2, explanation: 'Pattern: prevent someone from doing something.' },
  { prompt: 'I apologise ___ being late to the meeting.', options: ['for', 'about', 'of', 'to'], answer: 0, explanation: 'Fixed pattern: apologise for + -ing/noun.' },
  { prompt: 'This essay is very different ___ your first draft.', options: ['than', 'from', 'of', 'with'], answer: 1, explanation: 'Standard British/NMT pattern: different from.' },
  { prompt: 'If you had woken up earlier, you ___ the bus.', options: ['will catch', 'would catch', 'would have caught', 'caught'], answer: 2, explanation: 'Third Conditional result clause: would have + V3.' },
  { prompt: 'She speaks ___ clearly that everyone understands.', options: ['such', 'so', 'too', 'very'], answer: 1, explanation: 'Use “so + adverb + that” (such is used with nouns).' },
  { prompt: 'The film was ___ boring that we left halfway through.', options: ['such', 'so', 'too', 'enough'], answer: 1, explanation: 'Use “so + adjective + that”.' },
];

export const NMT_PRACTICE_PAPER_3: ExamPaper = ExamPaperSchema.parse({
  version: 1,
  id: 'nmt-focus-phrasal',
  title: 'NMT Focus · Phrasal Verbs & Prepositions',
  durationMinutes: 25,
  questions: paper3Questions.map((q, i) => ({
    id: 'p3-' + (i + 1),
    kind: 'choice',
    ...q,
  })),
});

export const BUILT_IN_PRACTICE_PAPERS: readonly ExamPaper[] = [
  ORIGINAL_PRACTICE_PAPER,
  NMT_PRACTICE_PAPER_2,
  NMT_PRACTICE_PAPER_3,
];
