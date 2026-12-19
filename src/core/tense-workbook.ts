type TenseId = 'present-simple' | 'present-continuous' | 'present-perfect' | 'present-perfect-continuous'
  | 'past-simple' | 'past-continuous' | 'past-perfect' | 'past-perfect-continuous'
  | 'future-will' | 'future-continuous' | 'future-perfect' | 'future-perfect-continuous';
type Form = 'positive' | 'negative' | 'question';
export interface TenseGuide {
  positive: string; negative: string; question: string; times: string;
}
export interface WorkbookItem {
  id: string; kind: 'choice' | 'write' | 'order' | 'correct'; prompt: string; answer: string;
  options: string[]; sentence: string;
  cue?: string; form?: Form;
}
const guides: Record<TenseId, TenseGuide> = {
  'present-simple': { positive: 'S + V / V-s', negative: 'S + do/does not + V', question: 'Do/Does + S + V?', times: 'every day · usually · often' },
  'present-continuous': { positive: 'S + am/is/are + V-ing', negative: 'S + am/is/are not + V-ing', question: 'Am/Is/Are + S + V-ing?', times: 'now · at the moment' },
  'present-perfect': { positive: 'S + have/has + V3', negative: 'S + have/has not + V3', question: 'Have/Has + S + V3?', times: 'already · yet · ever · since' },
  'present-perfect-continuous': { positive: 'S + have/has been + V-ing', negative: 'S + have/has not been + V-ing', question: 'Have/Has + S + been + V-ing?', times: 'for · since · all morning' },
  'past-simple': { positive: 'S + V2 / V-ed', negative: 'S + did not + V', question: 'Did + S + V?', times: 'yesterday · last week · ago' },
  'past-continuous': { positive: 'S + was/were + V-ing', negative: 'S + was/were not + V-ing', question: 'Was/Were + S + V-ing?', times: 'at 8 yesterday · while · when' },
  'past-perfect': { positive: 'S + had + V3', negative: 'S + had not + V3', question: 'Had + S + V3?', times: 'before · by the time' },
  'past-perfect-continuous': { positive: 'S + had been + V-ing', negative: 'S + had not been + V-ing', question: 'Had + S + been + V-ing?', times: 'for an hour before · since' },
  'future-will': { positive: 'S + will + V', negative: 'S + will not + V', question: 'Will + S + V?', times: 'tomorrow · I think · probably' },
  'future-continuous': { positive: 'S + will be + V-ing', negative: 'S + will not be + V-ing', question: 'Will + S + be + V-ing?', times: 'this time tomorrow · at 8 tomorrow' },
  'future-perfect': { positive: 'S + will have + V3', negative: 'S + will not have + V3', question: 'Will + S + have + V3?', times: 'by Friday · by the time' },
  'future-perfect-continuous': { positive: 'S + will have been + V-ing', negative: 'S + will not have been + V-ing', question: 'Will + S + have been + V-ing?', times: 'for two hours by noon' },
};
const verbs = [
  ['write', 'writes', 'wrote', 'written', 'writing', 'She', 'the report'],
  ['read', 'reads', 'read', 'read', 'reading', 'They', 'the news'],
  ['study', 'studies', 'studied', 'studied', 'studying', 'Maya', 'English'],
  ['make', 'makes', 'made', 'made', 'making', 'We', 'dinner'],
  ['take', 'takes', 'took', 'taken', 'taking', 'Daniel', 'the train'],
  ['paint', 'paints', 'painted', 'painted', 'painting', 'I', 'the door'],
  ['build', 'builds', 'built', 'built', 'building', 'The students', 'a model'],
  ['send', 'sends', 'sent', 'sent', 'sending', 'You', 'the message'],
  ['learn', 'learns', 'learned', 'learned', 'learning', 'My brother', 'new words'],
  ['prepare', 'prepares', 'prepared', 'prepared', 'preparing', 'The teachers', 'the lesson'],
] as const;
const time: Record<TenseId, readonly string[]> = {
  'present-simple': ['every morning', 'on Mondays', 'after school', 'every evening', 'on weekdays', 'every spring', 'in class every week', 'every Friday', 'before dinner', 'each month'],
  'present-continuous': ['right now', 'at the moment', 'now', 'at present', 'right now', 'today', 'at the moment', 'now', 'today', 'right now'],
  'present-perfect': ['already', 'today', 'this week', 'already', 'today', 'this month', 'so far', 'already', 'this year', 'today'],
  'present-perfect-continuous': ['for an hour', 'since Monday', 'for two years', 'since six', 'for a while', 'all morning', 'for two days', 'since noon', 'for a month', 'since breakfast'],
  'past-simple': ['yesterday', 'last Monday', 'in 2022', 'last night', 'yesterday morning', 'last spring', 'last week', 'two days ago', 'last month', 'yesterday'],
  'past-continuous': ['at nine yesterday', 'when I called', 'at noon yesterday', 'when it rained', 'at six yesterday', 'when we arrived', 'at ten yesterday', 'when the phone rang', 'at midnight', 'when class began'],
  'past-perfect': ['before the meeting began', 'before we arrived', 'by Monday', 'before the guests arrived', 'before the strike', 'before the rain began', 'by Friday', 'before I called', 'before the test', 'before class started'],
  'past-perfect-continuous': ['for an hour before lunch', 'for days before the trip', 'since Monday when the test began', 'for an hour before they arrived', 'for months before the move', 'since dawn when it rained', 'for weeks before the fair', 'for an hour before I called', 'for a year before the exam', 'since morning before class ended'],
  'future-will': ['tomorrow', 'next week', 'next term', 'tonight', 'on Friday', 'next month', 'next year', 'later', 'tomorrow', 'next Monday'],
  'future-continuous': ['at nine tomorrow', 'at noon tomorrow', 'this time next week', 'at six tonight', 'at eight tomorrow', 'this time tomorrow', 'at ten tomorrow', 'at noon tomorrow', 'at midnight', 'at three tomorrow'],
  'future-perfect': ['by Friday', 'by next week', 'by June', 'by six', 'by tomorrow', 'by next month', 'by Friday', 'by noon', 'by next year', 'by Monday'],
  'future-perfect-continuous': ['for an hour by noon', 'for two hours by lunch', 'for a year by June', 'for an hour by six', 'for a week by Friday', 'for two days by Monday', 'for a month by May', 'for an hour by noon', 'for a year by June', 'for two hours by three'],
};
export function getTenseGuide(id: string): TenseGuide | undefined {
  return Object.prototype.hasOwnProperty.call(guides, id) ? guides[id as TenseId] : undefined;
}
function verbPhrase(id: TenseId, v: typeof verbs[number], form: Form) {
  const [base, third, past, pp, ing, subject] = v;
  const thirdSingular = ['She', 'Maya', 'Daniel', 'My brother'].includes(subject);
  const be = subject === 'I' ? 'am' : thirdSingular ? 'is' : 'are';
  const was = subject === 'I' || thirdSingular ? 'was' : 'were';
  const have = thirdSingular ? 'has' : 'have';
  const simple = id === 'present-simple' || id === 'past-simple';
  if (simple) {
    const aux = id === 'past-simple' ? 'did' : thirdSingular ? 'does' : 'do';
    if (form === 'question') return { before: aux, after: base };
    if (form === 'negative') return { before: aux + ' not ' + base, after: '' };
    return { before: id === 'past-simple' ? past : thirdSingular ? third : base, after: '' };
  }
  const parts: Record<Exclude<TenseId, 'present-simple' | 'past-simple'>, [string, string]> = {
    'present-continuous': [be, ing], 'present-perfect': [have, pp],
    'present-perfect-continuous': [have, 'been ' + ing],
    'past-continuous': [was, ing], 'past-perfect': ['had', pp],
    'past-perfect-continuous': ['had', 'been ' + ing],
    'future-will': ['will', base], 'future-continuous': ['will', 'be ' + ing],
    'future-perfect': ['will', 'have ' + pp], 'future-perfect-continuous': ['will', 'have been ' + ing],
  };
  const [aux, tail] = parts[id as keyof typeof parts];
  if (form === 'question') return { before: aux, after: tail };
  return { before: aux + (form === 'negative' ? ' not ' : ' ') + tail, after: '' };
}
export function getTenseWorkbook(id: string): WorkbookItem[] {
  if (!getTenseGuide(id)) return [];
  const tense = id as TenseId;
  return verbs.map((v, i) => {
    const form: Form = i < 4 ? 'positive' : i < 7 ? 'negative' : 'question';
    const [base, third, past, , , subject, object] = v;
    const phrase = verbPhrase(tense, v, form);
    const when = time[tense][i] ?? '';
    // Sentence-final position keeps adverbs unambiguous in the gap.
    const suffix = when === 'already' ? 'already' : when;
    const questionSubject = subject.replace(/^(She|They|We|You|The|My)\b/, word => word.toLowerCase());
    const questionAux = phrase.before[0]!.toUpperCase() + phrase.before.slice(1);
    const sentence = form === 'question'
      ? questionAux + ' ' + questionSubject + ' ' + phrase.after + ' ' + object + ' ' + suffix + '?'
      : subject + ' ' + phrase.before + ' ' + object + ' ' + suffix + '.';
    const prompt = form === 'question'
      ? '___ ' + questionSubject + ' ' + phrase.after + ' ' + object + ' ' + suffix + '?'
      : subject + ' ___ ' + object + ' ' + suffix + '.';
    const answer = phrase.before;
    const aux = answer.split(' ')[0]!;
    const wrongAux: Record<string, string> = { do: 'does', does: 'do', did: 'does', am: 'is', is: 'are', are: 'is',
      was: 'were', were: 'was', has: 'have', have: 'has', had: 'has', will: 'would' };
    const wrong = form === 'positive' && tense === 'present-simple' ? (answer === third ? base : third)
      : form === 'positive' && tense === 'past-simple' ? (past === base ? third : base)
      : answer.replace(new RegExp('^' + aux + '\\b'), wrongAux[aux] ?? 'does');
    const kind = i % 3 === 0 ? 'choice' : i % 3 === 1 ? 'write' : 'order';
    return { id: id + '-' + i, kind, prompt: kind === 'order' ? '' : prompt,
      answer: kind === 'order' ? sentence : answer, options: [answer, wrong], sentence, cue: base, form };
  });
}
