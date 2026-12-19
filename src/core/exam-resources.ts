export interface ExamResource {
  id: string;
  name: string;
  region: string;
  year?: number;
  variant?: number;
  url: string;
}

const archive = 'https://lv.testportal.gov.ua/wp-content/arhiv/';
const znoFiles: ReadonlyArray<readonly [number, string]> = [
  [2021, '2021/2021_eng.pdf'], [2020, '2020/2020_eng.pdf'],
  [2019, '2019/2019_eng.pdf'], [2018, '2018/2018_eng.pdf'],
  [2017, '2017/2017/eng.pdf'], [2016, '2016/2016_eng.pdf'],
  [2015, '2015/2015_eng.pdf'], [2014, '2014/2014_eng.pdf'],
  [2013, '2013/2013_eng.pdf'], [2012, '2012/2012-eng.pdf'],
  [2011, '2011/2011_eng.pdf'], [2010, '2010/2010-eng.pdf'],
  [2009, '2009/2009-eng.pdf'],
];

export const EXAM_RESOURCES: readonly ExamResource[] = [
  {
    id: 'nmt-2026-demo',
    name: 'НМТ / NMT · demonstration paper',
    region: 'Ukraine',
    year: 2026,
    url: 'https://testportal.gov.ua/wp-content/uploads/2026/01/NMT-2026_anglijska-mova_demo.pdf',
  },
  {
    id: 'nmt-archive',
    name: 'НМТ / ZNO · official English archive',
    region: 'Ukraine',
    url: 'https://lv.testportal.gov.ua/?page_id=229',
  },
  ...[2025, 2024, 2023].flatMap(year => [1, 2].map(variant => ({
    id: 'nmt-' + year + '-' + variant, name: 'НМТ / NMT', region: 'Ukraine',
    year, variant, url: archive + year + '/' + year + '_eng-' + variant + '.pdf',
  }))),
  ...znoFiles.map(([year, file]) => ({
    id: 'zno-' + year, name: 'ЗНО / ZNO', region: 'Ukraine', year,
    url: year === 2021 ? 'https://testportal.gov.ua/anglijska-mova-2021/' : archive + file,
  })),
  { id: 'ielts', name: 'IELTS', region: 'International', url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions' },
  { id: 'toefl', name: 'TOEFL iBT', region: 'International / USA', url: 'https://www.ets.org/toefl/test-takers/ibt/prepare.html' },
  { id: 'toeic', name: 'TOEIC', region: 'International / USA', url: 'https://www.ets.org/toeic/test-takers/prepare.html' },
  { id: 'cambridge', name: 'Cambridge A2 Key', region: 'UK / International', url: 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/key/preparation/' },
  { id: 'cambridge-all', name: 'Cambridge B1–C2', region: 'UK / International', url: 'https://www.cambridgeenglish.org/learning-english/exam-preparation/' },
  { id: 'eiken', name: 'EIKEN', region: 'Japan', url: 'https://www.eiken.or.jp/eiken/en/downloads/index.html' },
  { id: 'pte', name: 'PTE Academic', region: 'International / Australia', url: 'https://www.pearsonpte.com/pte-academic/preparation/ai-practice/' },
  { id: 'sat', name: 'SAT Reading and Writing', region: 'USA', url: 'https://satsuite.collegeboard.org/practice/student-question-bank/reading-writing' },
];

export function filterExamResources(query: string): ExamResource[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return EXAM_RESOURCES.filter(resource => {
    const aliases = resource.region.includes('Ukraine') ? 'Украина Україна' :
      resource.region.includes('Japan') ? 'Япония Японія' :
      resource.region.includes('UK') ? 'Британия Британія Великобритания' :
      resource.region.includes('USA') ? 'США Америка' : 'международный міжнародний';
    const searchable = [resource.name, resource.region, resource.year, resource.variant, aliases].join(' ').toLocaleLowerCase();
    return terms.every(term => searchable.includes(term));
  });
}
