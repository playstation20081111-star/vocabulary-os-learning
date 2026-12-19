import { getTenseGuide, getTenseWorkbook, type WorkbookItem } from './tense-workbook';
import { EXTRA_GRAMMAR_EXAMPLES } from './grammar-extra-examples';

type Rule = { formula: string; examples: readonly string[] };
// Brackets mark the target form and a deliberately incorrect alternative.
const rules: Record<string, Rule> = {
  'future-going-to': { formula: 'S + am/is/are going to + V', examples: [
    'I [am going to|going to] cook tonight.', 'She is going to [visit|visits] her aunt.', 'They [are going to|is going to] travel in June.', '[Are|Do] you going to study later?',
  ] },
  'passive-voice': { formula: 'S + be (in the required tense) + V3 · by + agent', examples: [
    'The door [was closed|was close] by the guard.', 'These books [are printed|are print] locally.', 'The letter [has been sent|has been send] today.', 'The road will be [repaired|repair] next month.',
  ] },
  'reported-speech': { formula: 'S + said (that) + clause · S + asked + if/wh-clause', examples: [
    'She said that she [was|am] tired.', 'He asked where I [lived|did I live].', 'They told me [to wait|waited] outside.', 'She asked [if|that] I was ready.',
  ] },
  'present-perfect-continuous-advanced': { formula: 'have/has + V3 (result) · have/has been + V-ing (duration)', examples: [
    'I have [written|wrote] three pages.', 'She has been [working|worked] for an hour.', 'We have [finished|finish] the report.', 'They have been [waiting|waited] since noon.',
  ] },
  'modal-perfect': { formula: 'must/might/should/could + have + V3', examples: [
    'He must have [forgotten|forgot] the meeting.', 'You should have [called|call] earlier.', 'She might have [left|leave] already.', 'We could have [helped|help] you.',
  ] },
  'pronouns-and-be': { formula: 'S + am/is/are + complement', examples: [
    'I [am|is] ready.', 'My friends [are|is] here.', 'She [is|am] a doctor.', '[Are|Is] you hungry?',
  ] },
  'articles-and-plurals': { formula: 'a/an + singular noun · the + specific noun · plural noun', examples: [
    'She has [an|a] umbrella.', 'I saw a dog. [The|An] dog was wet.', 'There are three [boxes|boxs] here.', 'He bought [a|an] useful book.',
  ] },
  'there-is-are': { formula: 'There is + singular · There are + plural', examples: [
    'There [is|are] a book on the desk.', 'There [are|is] two chairs here.', 'There [was|were] a storm last night.', '[Are|Is] there any shops nearby?',
  ] },
  'can-requests': { formula: 'S + can + V · Can + S + V?', examples: [
    'She can [swim|swims] well.', '[Can|Do] you help me, please?', 'He [cannot|does not can] drive.', 'Can they [come|comes] tomorrow?',
  ] },
  'prepositions-of-place': { formula: 'in + enclosed space · on + surface · at + point', examples: [
    'The milk is [in|on] the closed fridge.', 'The keys are [on|at] the table.', 'Meet me [at|on] the entrance.', 'The picture hangs [on|in] the wall.',
  ] },
  'countable-quantifiers': { formula: 'many/few + plural · much/little + uncountable noun', examples: [
    'How [many|much] books are there?', 'How [much|many] water do you need?', 'We have a [few|little] apples left.', 'Add a [little|few] milk.',
  ] },
  'comparatives-superlatives': { formula: 'comparative + than · the + superlative', examples: [
    'This route is [shorter|shortest] than that one.', 'It is the [most useful|more useful] of the three.', 'This task is [better|gooder] than the last one.', 'She is the [tallest|taller] in the team.',
  ] },
  'must-have-to': { formula: 'S + must + V · S + have/has to + V', examples: [
    'You must [wear|to wear] a seat belt.', 'He [has to|have to] leave early.', 'We [have to|has to] show our tickets.', 'You [must not|do not must] touch the wires.',
  ] },
  'used-to': { formula: 'used to + V · be used to + noun/V-ing', examples: [
    'I used to [walk|walking] to school.', 'She is used to [getting|get] up early.', 'We [used to|use to] live here.', 'Did you [use to|used to] play tennis?',
  ] },
  'conditionals-zero-first': { formula: 'If + present, present · If + present, will + V', examples: [
    'If ice melts, it [turns|turn] to water.', 'If it rains tomorrow, we [will stay|would stayed] home.', 'If you heat water, it [boils|boil].', 'If she calls, I will [answer|answered].',
  ] },
  'second-conditional': { formula: 'If + past simple, would + V', examples: [
    'If I had time, I [would travel|will travelled].', 'If she [knew|knows] the answer, she would tell us.', 'If we lived closer, we [would meet|will met] more often.', 'What would you do if you [found|finds] a wallet?',
  ] },
  'third-conditional': { formula: 'If + had + V3, would have + V3', examples: [
    'If we had left earlier, we [would have caught|would caught] the train.', 'If she [had studied|has studied], she would have passed.', 'I would have called if I [had known|have knew].', 'If it had rained, they [would have stayed|will have stayed] inside.',
  ] },
  'conditionals-second-third': { formula: 'If + past, would + V · If + had + V3, would have + V3', examples: [
    'If I were rich, I [would travel|will travelled].', 'If he had studied, he [would have passed|would passed].', 'She would move if she [had|has] a choice.', 'If we had waited, we [would have missed|would missed] the bus.',
  ] },
  'modal-deduction': { formula: 'must/might/cannot + V · modal + have + V3', examples: [
    'The lights are on. They [must|must to] be home.', 'She is abroad, so that [cannot|does not can] be her.', 'It [might|might to] rain later.', 'He is late. He may have [missed|miss] the bus.',
  ] },
  'relative-clauses': { formula: 'person + who · thing + which · defining clause + that', examples: [
    'The person [who|which] called is my tutor.', 'This book, [which|that] is new, is useful.', 'The café [that|who] we visited was quiet.', 'My aunt, [who|which] lives in Kyiv, is visiting.',
  ] },
  'defining-relative-clauses': { formula: 'noun + who/which/that + defining clause', examples: [
    'The student [who|which] won is here.', 'The film [that|who] we watched was short.', 'The book [which|who] you lent me is good.', 'The teacher [who|which] helped us is absent.',
  ] },
  'gerund-infinitive': { formula: 'enjoy/suggest + V-ing · decide + to + V', examples: [
    'She enjoys [reading|to read] novels.', 'They decided [to leave|leaving] early.', 'He suggested [taking|to take] a taxi.', 'We hope [to finish|finishing] today.',
  ] },
  'gerund-infinitive-patterns': { formula: 'verb + V-ing / verb + to + V', examples: [
    'I avoid [driving|to drive] at night.', 'She agreed [to help|helping] us.', 'He finished [writing|to write] the letter.', 'They plan [to travel|travelling] in June.',
  ] },
  'articles-advanced': { formula: 'zero article + general noun · the + specific noun', examples: [
    '[Music|The music] is a universal language.', 'She enjoys [music|a music] in general.', 'She studies [biology|the biology] at university.', 'We crossed [the Alps|Alps] in June.',
  ] },
  'wish-and-if-only': { formula: 'wish + past simple · wish + had + V3', examples: [
    'I wish I [knew|know] the answer now.', 'She wishes she [had left|has left] earlier yesterday.', 'If only we [had|have] more time now.', 'I wish I had [seen|saw] the show.',
  ] },
  'causative-have': { formula: 'have/get + object + V3', examples: [
    'I had my car [repaired|repair] yesterday.', 'She gets her hair [cut|cutting] every month.', 'We will have the windows [cleaned|clean] tomorrow.', 'He is having his photo [taken|take].',
  ] },
  'participle-clauses': { formula: 'V-ing / V3 / having + V3, + main clause', examples: [
    '[Walking|Walked] home, she saw a fox.', '[Built|Building] in 1900, the house needs work.', '[Having finished|Having finish] the task, he left.', '[Feeling|Felt] tired, they stopped.',
  ] },
  'advanced-passive': { formula: 'It is said that… · S + is believed to + V', examples: [
    'It is believed [that|to] the bridge is safe.', 'The author is thought [to have left|having left] already.', 'The results are expected [to arrive|arriving] soon.', 'It was reported [that|for] the road was closed.',
  ] },
  'noun-clauses': { formula: 'question word/if/whether + S + V', examples: [
    'Do you know where she [lives|does live]?', 'I wonder [whether|what does] he is ready.', 'Tell me what you [need|do need].', 'We asked why they [left|did left] early.',
  ] },
  'discourse-markers': { formula: 'contrast: however · result: therefore · addition: moreover', examples: [
    'It was raining. [However|Therefore], we went out anyway.', 'The road was closed. [Therefore|Although], we took a train.', 'The room is bright. [Moreover|Despite], it is quiet.', '[Although|However] it was cold, we walked.',
  ] },
  'advanced-ellipsis': { formula: 'auxiliary + subject · one/ones · omitted repeated phrase', examples: [
    'I like the blue pen. Do you want the red [one|ones]?', 'She can swim, and so [can|does] I.', 'They work late, but we [do not|are not].', 'These shoes are cheaper than the black [ones|one].',
  ] },
  'advanced-fronting': { formula: 'fronted element + clause · limiting phrase + inversion', examples: [
    'This book, I [recommend|recommends] to everyone.', 'Only then [did she|she did] understand.', 'Into the room [came|come] the teacher.', 'That final question, we [discussed|discusses] yesterday.',
  ] },
  'mixed-conditionals': { formula: 'If + had + V3, would + V · If + past, would have + V3', examples: [
    'If I had slept, I [would feel|will felt] better now.', 'If she were careful, she [would have noticed|would noticed] yesterday.', 'If we had moved, we [would live|would lived] abroad now.', 'If he were taller, he [would have reached|would reached] it.',
  ] },
  'inversion': { formula: 'negative adverb + auxiliary + S + V', examples: [
    'Rarely [have I|I have] seen such care.', 'Never [did she|she did] expect a reply.', 'Only then [did we|we did] understand.', 'Not until Friday [was it|it was] ready.',
  ] },
  'cleft-sentences': { formula: 'It was X that… · What + clause + is…', examples: [
    'It was Maya [who|which] found the key.', '[What|That what] matters is the evidence.', 'It was yesterday [that|what] we met.', 'What I need [is|are] a little time.',
  ] },
  'subjunctive': { formula: 'suggest/recommend/insist + that + S + base V', examples: [
    'They recommended that he [attend|attends] the meeting.', 'I suggest that she [be|is] informed.', 'They insisted that we [leave|leaves] at once.', 'The teacher requested that he [submit|submits] the form.',
  ] },
  'register-and-hedging': { formula: 'may/might + V · results suggest that…', examples: [
    'The results may [suggest|suggests] a link.', 'The evidence [appears|appear] to support the claim.', 'It is [possible|certainly] that the sample was small.', 'The change might [reflect|reflects] a wider trend.',
  ] },
};

export function getGrammarGuide(id: string) {
  const tense = getTenseGuide(id);
  if (tense) return { formulas: [tense.positive, tense.negative, tense.question], signals: tense.times };
  const rule = rules[id];
  return rule ? { formulas: rule.formula.split(' · '), signals: '' } : undefined;
}
export function getGrammarExamples(id: string): string[] {
  if (getTenseGuide(id)) return getTenseWorkbook(id).slice(0, 4).map(item => item.sentence);
  return rules[id]?.examples.map(example => parseExample(example).sentence) ?? [];
}
export function getGrammarErrors(id: string): Array<{ incorrect: string; correct: string }> {
  if (getTenseGuide(id)) return [];
  return (rules[id]?.examples ?? []).map(parseExample).map(example => ({
    incorrect: example.incorrect, correct: example.sentence,
  }));
}

function parseExample(example: string) {
  const match = /\[([^|\]]+)\|([^\]]+)\]/.exec(example);
  if (!match) throw new Error('Invalid grammar example');
  const answer = match[1] ?? '';
  const wrong = match[2] ?? '';
  const before = example.slice(0, match.index);
  const after = example.slice(match.index + match[0].length);
  return { answer, wrong, sentence: before + answer + after,
    gap: before + '___' + after, incorrect: before + wrong + after };
}

export function getGrammarWorkbook(id: string): WorkbookItem[] {
  if (getTenseGuide(id)) return getTenseWorkbook(id);
  const rule = rules[id];
  if (!rule) return [];
  const examples = [...rule.examples, ...(EXTRA_GRAMMAR_EXAMPLES[id] ?? [])].map(parseExample);
  const plan: Array<[number, WorkbookItem['kind']]> = [
    [0, 'choice'], [1, 'choice'], [2, 'choice'], [3, 'write'], [4, 'write'],
    [5, 'write'], [6, 'order'], [7, 'order'], [8, 'correct'], [9, 'correct'],
  ];
  return plan.map(([exampleIndex, kind], index) => {
    const example = examples[exampleIndex];
    if (!example) throw new Error('Incomplete grammar examples: ' + id);
    return {
      id: id + '-' + index, kind, sentence: example.sentence,
      prompt: kind === 'correct' ? example.incorrect : kind === 'order' ? '' : example.gap,
      answer: kind === 'order' || kind === 'correct' ? example.sentence : example.answer,
      options: [example.answer, example.wrong],
    };
  });
}

export function normalizeWorkbookAnswer(value: string): string {
  return value.normalize('NFKC').toLowerCase().trim().replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ').replace(/[.!?]+$/g, '').trim();
}
