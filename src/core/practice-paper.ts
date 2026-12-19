import { ExamPaperSchema } from './exam-papers';

const passages = [
  'The town library will open at ten on Saturday instead of nine. A workshop on repairing bicycles starts at eleven in the courtyard. Visitors should bring a small tool kit if they have one.',
  'Maya missed the early bus because she had left her notebook at home. She walked to the next stop and caught a later bus. She arrived at the museum before the guided tour began.',
  'A group of students measured the temperature in two classrooms. The room facing south was warmer in the afternoon. They repeated the measurements for five days before writing their report.',
  'The café offers a discount when customers bring their own cups. It also lends reusable cups for a small deposit. Customers get the deposit back when they return the cup.',
];
const reading: Array<[number, string, string[], number]> = [
  [0, 'When does the library open on Saturday?', ['At nine', 'At ten', 'At eleven', 'At noon'], 1],
  [0, 'Where is the workshop?', ['In the courtyard', 'At the bus stop', 'In a café', 'At the museum'], 0],
  [0, 'What may visitors bring?', ['A report', 'A reusable cup', 'A small tool kit', 'A notebook'], 2],
  [0, 'What is the workshop about?', ['Writing reports', 'Repairing bicycles', 'Cooking', 'Reading aloud'], 1],
  [1, 'Why did Maya miss the early bus?', ['She was ill', 'She forgot her notebook', 'The tour was cancelled', 'She took the wrong train'], 1],
  [1, 'How did Maya reach the next stop?', ['She walked', 'She cycled', 'She drove', 'She ran a race'], 0],
  [1, 'Where was the guided tour?', ['At the library', 'At school', 'At the museum', 'At the café'], 2],
  [1, 'Did Maya miss the guided tour?', ['Yes, by an hour', 'Yes, it was over', 'No, she arrived before it began', 'The text does not say'], 2],
  [2, 'What did the students measure?', ['Noise', 'Temperature', 'Room size', 'Light colour'], 1],
  [2, 'Which room was warmer in the afternoon?', ['The north-facing room', 'Both equally', 'The south-facing room', 'The café'], 2],
  [2, 'How long did they repeat the measurements?', ['Two days', 'Five days', 'One week', 'A month'], 1],
  [2, 'What did they do after measuring?', ['Wrote a report', 'Opened a library', 'Repaired bicycles', 'Caught a bus'], 0],
  [3, 'What earns a discount?', ['Returning a receipt', 'Bringing a cup', 'Buying a book', 'Paying a deposit'], 1],
  [3, 'What does the café lend?', ['Bicycles', 'Books', 'Reusable cups', 'Tool kits'], 2],
  [3, 'When is the deposit returned?', ['When the cup is returned', 'Before ordering', 'The next month', 'When a book is borrowed'], 0],
  [3, 'What is the main idea?', ['A museum tour', 'Ways to reuse cups at a café', 'A classroom experiment', 'A library timetable'], 1],
];
const language: Array<[string, string[], number]> = [
  ['She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 1],
  ['Listen! The birds ___.', ['sing', 'are singing', 'sang', 'have sang'], 1],
  ['We ___ the museum yesterday.', ['visit', 'visited', 'have visit', 'visiting'], 1],
  ['By the time I arrived, the lesson ___.', ['starts', 'has started', 'had started', 'will start'], 2],
  ['If it rains tomorrow, we ___ at home.', ['stayed', 'will stay', 'would stayed', 'had stayed'], 1],
  ['She enjoys ___ novels.', ['read', 'to read', 'reading', 'reads'], 2],
  ['There are ___ apples in the basket.', ['much', 'several', 'little', 'a little'], 1],
  ['The letters ___ every morning.', ['deliver', 'are delivered', 'is delivering', 'has deliver'], 1],
  ['The woman ___ helped us is a teacher.', ['which', 'whose', 'who', 'where'], 2],
  ['I have lived here ___ 2020.', ['for', 'since', 'during', 'by'], 1],
  ['This is the ___ route to the station.', ['short', 'shorter than', 'shortest', 'more short'], 2],
  ['He asked me where I ___.', ['live', 'did live', 'lived', 'am live'], 2],
  ['If I had known, I ___ you.', ['would call', 'would have called', 'will call', 'called'], 1],
  ['The report must ___ by Friday.', ['finish', 'be finished', 'finishing', 'has finished'], 1],
  ['Only later ___ the mistake.', ['I noticed', 'did I notice', 'I did noticed', 'have I notice'], 1],
  ['The evidence may ___ a different conclusion.', ['suggest', 'suggests', 'suggested', 'suggesting'], 0],
];
export const ORIGINAL_PRACTICE_PAPER = ExamPaperSchema.parse({
  version: 1, id: 'original-english-01', title: 'English practice · Reading and Use of English',
  durationMinutes: 60,
  questions: [
    ...reading.map(([p, prompt, options, answer], i) => ({ id: 'r' + (i + 1), kind: 'choice', passage: passages[p], prompt, options, answer })),
    ...language.map(([prompt, options, answer], i) => ({ id: 'l' + (i + 1), kind: 'choice', prompt, options, answer })),
  ],
});
