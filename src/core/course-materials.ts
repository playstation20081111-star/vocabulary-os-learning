import { COURSE_UNITS } from './curriculum';

export interface CourseVocabularyItem {
  english: string;
  ru: string;
  uk: string;
  example: string;
}

export interface CourseCheckQuestion {
  id: string;
  prompt: string;
  options: readonly [string, string, string];
  answerIndex: 0 | 1 | 2;
  explanation: string;
}

export interface CourseLessonMaterial {
  unitId: string;
  vocabulary: readonly [CourseVocabularyItem, CourseVocabularyItem, CourseVocabularyItem];
  listeningText: string;
  listeningCheck: CourseCheckQuestion;
  readingText: string;
  readingCheck: CourseCheckQuestion;
}

export interface CourseCheckResult {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
}

const words = (items: readonly [string, string, string, string][]): CourseLessonMaterial['vocabulary'] =>
  items.map(([english, ru, uk, example]) => ({ english, ru, uk, example })) as unknown as CourseLessonMaterial['vocabulary'];

const check = (
  id: string,
  prompt: string,
  options: readonly [string, string, string],
  answerIndex: 0 | 1 | 2,
  explanation: string
): CourseCheckQuestion => ({ id, prompt, options, answerIndex, explanation });

/** Original short listening and reading activities for every course unit. */
export const COURSE_LESSON_MATERIALS: readonly CourseLessonMaterial[] = [
  {
    unitId: 'a1-starting-from-zero',
    vocabulary: words([
      ['letter', 'буква', 'літера', 'The first letter of my name is A.'],
      ['sound', 'звук', 'звук', 'Listen to the sound in “cat”.'],
      ['spell', 'произносить по буквам', 'вимовляти по літерах', 'Can you spell your name?'],
    ]),
    listeningText: 'Hello. My name is Alex. A-L-E-X. Nice to meet you.',
    listeningCheck: check('listen', 'How do you spell the name?', ['A-L-E-X', 'A-L-I-C-E', 'A-L-E-C'], 0, 'The speaker spells the name A-L-E-X.'),
    readingText: 'Hi! I am Alex. I am from Kyiv. I speak Ukrainian, and I am learning English.',
    readingCheck: check('read', 'Which language is Alex learning?', ['English', 'Spanish', 'Polish'], 0, 'The text says Alex is learning English.'),
  },
  {
    unitId: 'a1-first-steps',
    vocabulary: words([
      ['meet', 'встречать(ся)', 'зустрічати(ся)', 'I meet a new classmate today.'],
      ['from', 'из, родом из', 'з, родом із', 'I am from Odesa.'],
      ['classmate', 'одноклассник', 'однокласник', 'My classmate is called Eva.'],
    ]),
    listeningText: 'Hi, I’m Eva. I’m from Odesa. What’s your name? I’m Mark. Nice to meet you.',
    listeningCheck: check('listen', 'Where is Eva from?', ['Odesa', 'Kyiv', 'Lviv'], 0, 'Eva says, “I’m from Odesa.”'),
    readingText: 'This is Mark. He is twelve. He lives with his family in a small town. His new classmate is Eva.',
    readingCheck: check('read', 'Who is Mark’s new classmate?', ['Eva', 'His brother', 'His teacher'], 0, 'The final sentence names Eva as Mark’s new classmate.'),
  },
  {
    unitId: 'a1-daily-life',
    vocabulary: words([
      ['usually', 'обычно', 'зазвичай', 'I usually have breakfast at seven.'],
      ['leave', 'уходить, покидать', 'виходити, залишати', 'We leave home at eight.'],
      ['after', 'после', 'після', 'I read after dinner.'],
    ]),
    listeningText: 'I usually get up at seven. I have breakfast, and then I leave for school at eight.',
    listeningCheck: check('listen', 'When does the speaker leave for school?', ['At eight', 'At seven', 'At nine'], 0, 'The speaker says they leave at eight.'),
    readingText: 'Lena gets up at half past six. She walks to school with her sister. After school, she does her homework and plays chess.',
    readingCheck: check('read', 'What does Lena do after school?', ['She does homework and plays chess.', 'She goes swimming.', 'She watches a film.'], 0, 'Both activities are stated in the last sentence.'),
  },
  {
    unitId: 'a1-here-and-now',
    vocabulary: words([
      ['borrow', 'одолжить', 'позичити', 'Can I borrow your pen?'],
      ['looking for', 'искать', 'шукати', 'I am looking for room five.'],
      ['near', 'рядом', 'поруч', 'The library is near the café.'],
    ]),
    listeningText: 'Excuse me, I’m looking for the library. It is near the main entrance, next to the café.',
    listeningCheck: check('listen', 'Where is the library?', ['Near the entrance, next to the café', 'Behind the station', 'On the second floor'], 0, 'The directions say it is near the entrance and next to the café.'),
    readingText: 'The students are working in pairs now. Mia is writing the answers. Tom is checking the map, and their teacher is helping another group.',
    readingCheck: check('read', 'What is Tom doing?', ['Checking the map', 'Writing the answers', 'Helping the teacher'], 0, 'The text says Tom is checking the map.'),
  },
  {
    unitId: 'a1-past-and-plans',
    vocabulary: words([
      ['yesterday', 'вчера', 'учора', 'We watched a film yesterday.'],
      ['visited', 'посетил(и)', 'відвідав/відвідали', 'I visited my aunt last week.'],
      ['tomorrow', 'завтра', 'завтра', 'We will meet tomorrow.'],
    ]),
    listeningText: 'Yesterday we visited the science museum. Tomorrow we will meet our friends at the park.',
    listeningCheck: check('listen', 'Where will they meet tomorrow?', ['At the park', 'At the museum', 'At school'], 0, 'The speaker plans to meet friends at the park tomorrow.'),
    readingText: 'On Saturday, Ben played football with his cousins. It rained in the afternoon, so they went home. They plan to play again next weekend.',
    readingCheck: check('read', 'Why did Ben and his cousins go home?', ['It rained.', 'They were late.', 'The game was over.'], 0, 'They went home because it rained.'),
  },
  {
    unitId: 'a2-stories',
    vocabulary: words([
      ['arrive', 'прибывать', 'прибувати', 'The train arrived at noon.'],
      ['while', 'пока, в то время как', 'поки, у той час як', 'I read while I waited.'],
      ['experience', 'опыт, переживание', 'досвід, враження', 'It was a new experience for me.'],
    ]),
    listeningText: 'We arrived in Kraków on Friday. While we were looking for the hotel, it started to snow.',
    listeningCheck: check('listen', 'What happened while they looked for the hotel?', ['It started to snow.', 'They missed the train.', 'The hotel called.'], 0, 'The speaker says it started to snow during the search.'),
    readingText: 'Nadia has travelled by train many times, but she had never travelled overnight. Last month she took a night train to Prague and slept through most of the journey.',
    readingCheck: check('read', 'What was new for Nadia?', ['Travelling overnight', 'Travelling by train', 'Visiting a city'], 0, 'She had never travelled overnight before.'),
  },
  {
    unitId: 'a2-future-plans',
    vocabulary: words([
      ['arrangement', 'договорённость', 'домовленість', 'We have an arrangement to meet at six.'],
      ['probably', 'вероятно', 'ймовірно', 'It will probably be sunny.'],
      ['decide', 'решать', 'вирішувати', 'I decided to take the bus.'],
    ]),
    listeningText: 'I’m meeting Sam at six. We are going to see the new film. I think we will get some food afterwards.',
    listeningCheck: check('listen', 'What are they planning to do first?', ['See a film', 'Cook dinner', 'Visit a museum'], 0, 'They are going to see the new film first.'),
    readingText: 'The weather forecast says it may rain tomorrow. We have already booked a table inside, so the weather will not change our dinner plan.',
    readingCheck: check('read', 'Where is the table?', ['Inside', 'On the terrace', 'By the river'], 0, 'The text says they booked a table inside.'),
  },
  {
    unitId: 'a2-describing',
    vocabulary: words([
      ['crowded', 'многолюдный', 'людний', 'The market is crowded on Saturdays.'],
      ['quiet', 'тихий', 'тихий', 'This street is quieter at night.'],
      ['although', 'хотя', 'хоча', 'Although it is small, the café is popular.'],
    ]),
    listeningText: 'The old town is busier than the village, although the village is more peaceful.',
    listeningCheck: check('listen', 'Which place is more peaceful?', ['The village', 'The old town', 'Both are equally busy'], 0, 'The speaker describes the village as more peaceful.'),
    readingText: 'The Riverside Hotel is smaller than the Central Hotel, but it is closer to the beach. Guests who want a quiet holiday often choose it.',
    readingCheck: check('read', 'Why do some guests choose Riverside?', ['It is closer to the beach and quieter.', 'It is the largest hotel.', 'It is in the city centre.'], 0, 'The passage gives its location and quieter atmosphere as reasons.'),
  },
  {
    unitId: 'a2-practical-english',
    vocabulary: words([
      ['available', 'доступный, свободный', 'доступний, вільний', 'Is a table available at seven?'],
      ['receipt', 'чек', 'чек', 'Could I have the receipt, please?'],
      ['platform', 'платформа', 'платформа', 'The train leaves from platform three.'],
    ]),
    listeningText: 'Could I have two tickets to Bristol, please? The next train leaves from platform three in ten minutes.',
    listeningCheck: check('listen', 'Which platform does the train leave from?', ['Three', 'Two', 'Ten'], 0, 'The announcement names platform three.'),
    readingText: 'The café takes card or cash. Please order at the counter. Your table number is printed on the receipt.',
    readingCheck: check('read', 'Where should a customer order?', ['At the counter', 'At the table', 'By phone'], 0, 'The notice says to order at the counter.'),
  },
  {
    unitId: 'b1-narratives',
    vocabulary: words([
      ['suddenly', 'внезапно', 'раптом', 'Suddenly, the lights went out.'],
      ['realise', 'понимать, осознавать', 'усвідомлювати', 'I realised I had left my bag.'],
      ['meanwhile', 'тем временем', 'тим часом', 'Meanwhile, the team waited outside.'],
    ]),
    listeningText: 'I was cycling home when I suddenly heard a noise. I stopped and realised that my back tyre was flat.',
    listeningCheck: check('listen', 'What problem did the speaker notice?', ['A flat tyre', 'A lost key', 'A broken light'], 0, 'The speaker noticed the back tyre was flat.'),
    readingText: 'When the guests arrived, the cook had already prepared dinner. She had been working since early morning, but she still welcomed everyone with a smile.',
    readingCheck: check('read', 'How long had the cook been working?', ['Since early morning', 'For one hour', 'Since the guests arrived'], 0, 'The passage says she had been working since early morning.'),
  },
  {
    unitId: 'b1-life-experience',
    vocabulary: words([
      ['improve', 'улучшать(ся)', 'покращувати(ся)', 'My listening has improved.'],
      ['recently', 'недавно', 'нещодавно', 'I have recently started a new course.'],
      ['so far', 'пока что', 'досі, поки що', 'We have read three chapters so far.'],
    ]),
    listeningText: 'I have been learning to cook for six months. So far, I have tried twelve new recipes.',
    listeningCheck: check('listen', 'How many recipes has the speaker tried?', ['Twelve', 'Six', 'Twenty'], 0, 'The speaker says twelve new recipes.'),
    readingText: 'Oleh has worked at the community centre since September. He has organised two events and has been helping new volunteers every week.',
    readingCheck: check('read', 'What has Oleh been doing every week?', ['Helping new volunteers', 'Organising two events', 'Learning to cook'], 0, 'The last clause says he helps new volunteers every week.'),
  },
  {
    unitId: 'b1-grammar-in-use',
    vocabulary: words([
      ['require', 'требовать', 'вимагати', 'The job requires clear writing.'],
      ['report', 'сообщать; отчёт', 'повідомляти; звіт', 'The results were reported yesterday.'],
      ['unless', 'если не', 'якщо не', 'You will miss the bus unless you hurry.'],
    ]),
    listeningText: 'The guide said the museum was closed. If we arrive before noon tomorrow, we can visit the garden instead.',
    listeningCheck: check('listen', 'What can they visit tomorrow?', ['The garden', 'The museum', 'The station'], 0, 'The guide suggests visiting the garden.'),
    readingText: 'The school introduced a recycling scheme last year. Students were asked to separate paper and plastic. If everyone takes part, less waste will be sent to landfill.',
    readingCheck: check('read', 'What will happen if everyone takes part?', ['Less waste will go to landfill.', 'The scheme will close.', 'Students will stop recycling.'], 0, 'The final sentence states the expected result.'),
  },
  {
    unitId: 'b1-opinions',
    vocabulary: words([
      ['benefit', 'преимущество, польза', 'перевага, користь', 'One benefit is saving time.'],
      ['however', 'однако', 'однак', 'The route is shorter; however, it is steeper.'],
      ['recommend', 'рекомендовать', 'рекомендувати', 'I recommend the earlier train.'],
    ]),
    listeningText: 'I recommend the train. It costs more than the bus; however, it is faster and more reliable.',
    listeningCheck: check('listen', 'Why does the speaker prefer the train?', ['It is faster and more reliable.', 'It is cheaper.', 'It leaves later.'], 0, 'The speaker gives speed and reliability as reasons.'),
    readingText: 'Some students prefer online lessons because they save travel time. Others find it harder to concentrate at home. A good choice depends on how a student learns best.',
    readingCheck: check('read', 'What is the writer’s conclusion?', ['The best option depends on the learner.', 'Online lessons are always better.', 'Travel time does not matter.'], 0, 'The final sentence says the choice depends on the learner.'),
  },
  {
    unitId: 'b2-tense-system',
    vocabulary: words([
      ['by the time', 'к тому времени как', 'на той час як', 'By the time we arrived, the talk had begun.'],
      ['ongoing', 'продолжающийся', 'тривалий', 'The team is reviewing the ongoing project.'],
      ['deadline', 'крайний срок', 'кінцевий термін', 'We must finish before the deadline.'],
    ]),
    listeningText: 'By next Friday, we will have completed the survey. We have been collecting responses for three weeks.',
    listeningCheck: check('listen', 'How long have they been collecting responses?', ['Three weeks', 'One week', 'Until next Friday'], 0, 'The speaker says the collection has lasted three weeks.'),
    readingText: 'At nine yesterday, the researchers were checking the final data. They had reviewed every response before the report was submitted. By Monday, the team will have published the summary.',
    readingCheck: check('read', 'What had happened before the report was submitted?', ['Every response had been reviewed.', 'The summary had been published.', 'The team had started the survey.'], 0, 'The second sentence gives the earlier completed action.'),
  },
  {
    unitId: 'b2-passive-and-reporting',
    vocabulary: words([
      ['conduct', 'проводить', 'проводити', 'The survey was conducted in May.'],
      ['claim', 'утверждать; утверждение', 'стверджувати; твердження', 'The report claims that air quality improved.'],
      ['evidence', 'доказательства', 'докази', 'The evidence was collected carefully.'],
    ]),
    listeningText: 'The report says that the trial was conducted in three cities. It also notes that the results were reviewed by an independent team.',
    listeningCheck: check('listen', 'Who reviewed the results?', ['An independent team', 'Three city councils', 'The participants'], 0, 'The speaker says an independent team reviewed the results.'),
    readingText: 'The council announced that the bridge would reopen in June. Engineers had inspected the structure, and a safety report was published on the council website.',
    readingCheck: check('read', 'Where was the safety report published?', ['On the council website', 'In a newspaper', 'At the station'], 0, 'The passage names the council website.'),
  },
  {
    unitId: 'b2-complex-clauses',
    vocabulary: words([
      ['despite', 'несмотря на', 'попри', 'Despite the delay, the team finished.'],
      ['whereas', 'тогда как', 'тоді як', 'The first plan is cheap, whereas the second is fast.'],
      ['outcome', 'результат', 'результат', 'The outcome depends on the evidence.'],
    ]),
    listeningText: 'If the team had tested the equipment earlier, it would have found the fault. Despite the setback, the launch is still planned for Friday.',
    listeningCheck: check('listen', 'When is the launch still planned?', ['Friday', 'Monday', 'It has been cancelled'], 0, 'The speaker says the launch is still planned for Friday.'),
    readingText: 'The first proposal reduces costs, whereas the second improves access. Although both have advantages, the committee chose the second because it benefits more residents.',
    readingCheck: check('read', 'Why did the committee choose the second proposal?', ['It benefits more residents.', 'It is cheaper.', 'It is shorter to write.'], 0, 'The final clause explains the committee’s decision.'),
  },
  {
    unitId: 'b2-nmt',
    vocabulary: words([
      ['infer', 'делать вывод', 'робити висновок', 'We can infer the cause from the final paragraph.'],
      ['distractor', 'отвлекающий вариант', 'відволікальний варіант', 'A distractor may repeat words from the text.'],
      ['support', 'подтверждать; поддержка', 'підтверджувати; підтримка', 'Which detail supports your answer?'],
    ]),
    listeningText: 'The passage never states the conclusion directly. We infer it from the contrast between the first and final paragraphs.',
    listeningCheck: check('listen', 'How do listeners find the conclusion?', ['By comparing contrasting details', 'By choosing the longest answer', 'By ignoring the final paragraph'], 0, 'The speaker says to infer it from the contrast.'),
    readingText: 'The article notes that the new route is longer but more dependable in winter. The best answer is supported by that contrast, not by a repeated keyword in a distractor.',
    readingCheck: check('read', 'What should support an answer?', ['Evidence from the passage', 'The longest option', 'A repeated keyword alone'], 0, 'The passage explicitly says to use supporting evidence.'),
  },
  {
    unitId: 'c1-precision',
    vocabulary: words([
      ['sustain', 'поддерживать, сохранять', 'підтримувати, зберігати', 'The project has sustained public interest.'],
      ['ultimately', 'в конечном счёте', 'зрештою', 'Ultimately, the evidence was inconclusive.'],
      ['extent', 'степень, масштаб', 'ступінь, міра', 'The extent of the change remains unclear.'],
    ]),
    listeningText: 'The programme has been operating for a decade. By the end of this year, it will have supported more than five thousand learners.',
    listeningCheck: check('listen', 'How long has the programme been operating?', ['A decade', 'A year', 'Five years'], 0, 'The speaker says it has operated for a decade.'),
    readingText: 'The findings suggest a sustained improvement, although the extent of the effect varies between regions. Researchers have continued to collect data to distinguish long-term change from short-term variation.',
    readingCheck: check('read', 'Why are researchers still collecting data?', ['To separate lasting change from short-term variation', 'To prove every region is identical', 'To end the programme'], 0, 'The final clause gives the purpose.'),
  },
  {
    unitId: 'c1-advanced-grammar',
    vocabulary: words([
      ['had it not been for', 'если бы не', 'якби не', 'Had it not been for the warning, we would have missed the turn.'],
      ['rarely', 'редко', 'рідко', 'Rarely do the two accounts agree.'],
      ['consequence', 'последствие', 'наслідок', 'Every decision has a consequence.'],
    ]),
    listeningText: 'Had the team consulted residents earlier, the design might have been different. Rarely does a project change this much after approval.',
    listeningCheck: check('listen', 'What could have changed if consultation happened earlier?', ['The design', 'The residents', 'The approval date'], 0, 'The speaker says the design might have been different.'),
    readingText: 'Had the agency published the data sooner, independent analysts could have reviewed it before the decision. Only after the report appeared did the debate begin in earnest.',
    readingCheck: check('read', 'When did the debate begin?', ['After the report appeared', 'Before the data was collected', 'During the agency’s meeting'], 0, 'The final sentence places the debate after publication.'),
  },
  {
    unitId: 'c1-academic-communication',
    vocabulary: words([
      ['indicate', 'указывать', 'вказувати', 'The data indicate a possible change.'],
      ['limitation', 'ограничение', 'обмеження', 'The small sample is a limitation.'],
      ['plausible', 'правдоподобный', 'правдоподібний', 'That is a plausible explanation.'],
    ]),
    listeningText: 'The results may indicate a link, but the small sample limits how confidently we can generalise.',
    listeningCheck: check('listen', 'What limits the conclusion?', ['The small sample', 'A large survey', 'A lack of interest'], 0, 'The speaker explicitly mentions the small sample.'),
    readingText: 'The authors propose a plausible explanation for the trend. They acknowledge, however, that the study’s regional focus limits the extent to which the findings can be generalised.',
    readingCheck: check('read', 'What limitation do the authors identify?', ['The study focuses on one region.', 'The trend is not described.', 'The explanation is impossible.'], 0, 'The text says the regional focus limits generalisation.'),
  },
  {
    unitId: 'c1-nmt',
    vocabulary: words([
      ['subtle', 'тонкий, едва заметный', 'тонкий, ледь помітний', 'The writer makes a subtle distinction.'],
      ['qualify', 'уточнять, ограничивать утверждение', 'уточнювати твердження', 'The final clause qualifies the claim.'],
      ['implication', 'подразумеваемое значение', 'підтекст, наслідок', 'The implication is not stated directly.'],
    ]),
    listeningText: 'The speaker’s qualification is easy to miss: the policy may help in cities, provided that local services are adequately funded.',
    listeningCheck: check('listen', 'What condition does the speaker add?', ['Local services must be funded.', 'The policy must end.', 'Only rural areas qualify.'], 0, 'The condition is adequate funding for local services.'),
    readingText: 'The author concedes that costs will rise initially, yet argues that long-term savings are likely. This qualification narrows the claim: the proposal is not immediately cheaper.',
    readingCheck: check('read', 'What does the qualification clarify?', ['The proposal costs more at first.', 'The proposal has no long-term value.', 'The author rejects the proposal.'], 0, 'The passage clarifies that costs rise initially.'),
  },
  {
    unitId: 'c2-style',
    vocabulary: words([
      ['convey', 'передавать, выражать', 'передавати, висловлювати', 'The wording conveys respect.'],
      ['register', 'стиль общения, регистр', 'стиль мовлення, регістр', 'Choose a formal register for the letter.'],
      ['tactful', 'тактичный', 'тактовний', 'A tactful reply can disagree politely.'],
    ]),
    listeningText: '“I wonder if we might revisit that point” sounds more tactful and less direct than “You are wrong.”',
    listeningCheck: check('listen', 'Which expression is more tactful?', ['I wonder if we might revisit that point.', 'You are wrong.', 'That is nonsense.'], 0, 'The speaker identifies the first expression as tactful.'),
    readingText: 'In a formal email, the writer asks whether the recipient could clarify one detail. The same request to a close friend might be shorter and more direct; audience shapes register.',
    readingCheck: check('read', 'What shapes the register?', ['The audience', 'The email length alone', 'The time of day'], 0, 'The final clause states that audience shapes register.'),
  },
  {
    unitId: 'c2-rhetoric',
    vocabulary: words([
      ['underscore', 'подчёркивать', 'підкреслювати', 'The opening example underscores the main point.'],
      ['concession', 'уступка', 'поступка', 'The writer makes a concession before disagreeing.'],
      ['compelling', 'убедительный', 'переконливий', 'Her evidence is compelling.'],
    ]),
    listeningText: 'The speaker first concedes that the plan is expensive, then underscores its long-term value with evidence from three years of use.',
    listeningCheck: check('listen', 'What does the speaker do after the concession?', ['Presents evidence of long-term value', 'Changes the subject', 'Withdraws the plan'], 0, 'The speaker follows the concession with evidence.'),
    readingText: 'The essay begins with a concession to the opposing view, then turns to a compelling example. This structure acknowledges complexity while keeping the writer’s central argument clear.',
    readingCheck: check('read', 'Why does the essay use a concession?', ['To acknowledge complexity before advancing its argument', 'To abandon its position', 'To avoid giving evidence'], 0, 'The final sentence explains the rhetorical purpose.'),
  },
  {
    unitId: 'c2-grammar-control',
    vocabulary: words([
      ['insist', 'настаивать', 'наполягати', 'They insist that every claim be checked.'],
      ['ambiguity', 'двусмысленность', 'двозначність', 'The editor removed an ambiguity.'],
      ['precision', 'точность', 'точність', 'Precision matters in legal writing.'],
    ]),
    listeningText: 'The editor insisted that the final statement be precise, because its original wording allowed two interpretations.',
    listeningCheck: check('listen', 'Why did the editor ask for a more precise statement?', ['The original wording had two interpretations.', 'The statement was too short.', 'The meeting was delayed.'], 0, 'The reason given is ambiguity.'),
    readingText: 'The sentence “They saw her duck” is ambiguous without context: duck may name a bird or describe an action. A precise rewrite makes the intended meaning explicit.',
    readingCheck: check('read', 'What makes the sentence ambiguous?', ['The word “duck” has two possible meanings.', 'It has no verb.', 'It uses a future tense.'], 0, 'The passage explains two meanings of “duck”.'),
  },
  {
    unitId: 'c2-proficiency',
    vocabulary: words([
      ['synthesise', 'обобщать и соединять идеи', 'синтезувати ідеї', 'The report synthesises evidence from several studies.'],
      ['counterargument', 'контраргумент', 'контраргумент', 'Address the strongest counterargument.'],
      ['coherent', 'связный, последовательный', 'зв’язний, послідовний', 'A coherent talk links each point clearly.'],
    ]),
    listeningText: 'Both sources agree that access improved. However, one attributes the change to funding, while the other stresses local leadership.',
    listeningCheck: check('listen', 'What different explanations do the sources give?', ['Funding and local leadership', 'Weather and transport', 'Cost and timing'], 0, 'The speaker contrasts funding with local leadership.'),
    readingText: 'A strong synthesis identifies agreement and difference, then supports a clear conclusion. It does not simply list source summaries; it shows how the evidence relates to the question.',
    readingCheck: check('read', 'What should a synthesis do?', ['Explain how evidence from sources relates to the question', 'List sources without connecting them', 'Replace evidence with opinion'], 0, 'The passage defines synthesis as connecting evidence to the question.'),
  },
];

const MATERIALS_BY_UNIT = new Map(COURSE_LESSON_MATERIALS.map((material) => [material.unitId, material]));

export function getCourseLessonMaterial(unitId: string): CourseLessonMaterial | undefined {
  return MATERIALS_BY_UNIT.get(unitId);
}

export function gradeCourseCheck(
  question: CourseCheckQuestion,
  selectedIndex: number
): CourseCheckResult | undefined {
  if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= question.options.length) {
    return undefined;
  }
  return {
    isCorrect: selectedIndex === question.answerIndex,
    correctAnswer: question.options[question.answerIndex],
    explanation: question.explanation,
  };
}

export function validateCourseMaterials(): string[] {
  const issues: string[] = [];
  const unitIds = new Set(COURSE_UNITS.map((unit) => unit.id));
  for (const unit of COURSE_UNITS) {
    if (!MATERIALS_BY_UNIT.has(unit.id)) issues.push(`Missing lesson material: ${unit.id}`);
  }
  for (const material of COURSE_LESSON_MATERIALS) {
    if (!unitIds.has(material.unitId)) issues.push(`Unknown course unit: ${material.unitId}`);
    if (material.vocabulary.length !== 3 || material.vocabulary.some((item) => !item.english || !item.ru || !item.uk || !item.example)) {
      issues.push(`Invalid vocabulary in ${material.unitId}`);
    }
    for (const question of [material.listeningCheck, material.readingCheck]) {
      if (new Set(question.options).size !== question.options.length || !question.explanation) {
        issues.push(`Invalid ${question.id} check in ${material.unitId}`);
      }
    }
  }
  return issues;
}
