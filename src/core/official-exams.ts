export interface OfficialExam {
  id: string;
  title: string;
  pdfUrl: string;
  answers: string;
}

// Answer keys from the official demonstration booklets. Questions remain in the source PDF.
export const OFFICIAL_EXAMS: readonly OfficialExam[] = [
  {
    id: 'nmt-demo-2026', title: 'NMT 2026 · Demo',
    pdfUrl: 'https://testportal.gov.ua/wp-content/uploads/2026/01/NMT-2026_anglijska-mova_demo.pdf',
    answers: 'BDCEG AACCD AFCBGE EBGDHA DABAD BCADB'.replace(/\s/g, ''),
  },
  {
    id: 'nmt-demo-2024', title: 'NMT 2024 · Demo',
    pdfUrl: 'https://testportal.gov.ua/wp-content/uploads/2024/02/NMT_2024-Angl_mova-Demo_sajt.pdf',
    answers: 'EGHCB CABCD DGCEFB GEAHDC ACBAB BDBAB'.replace(/\s/g, ''),
  },
  {
    id: 'nmt-demo-2023', title: 'NMT 2023 · Demo',
    pdfUrl: 'https://testportal.gov.ua/wp-content/uploads/2023/03/NMT_2023_Anglijska-mova_demo-1.pdf',
    answers: 'FECH A CABDC FBEADH CFAHEB ABACB CABCD'.replace(/\s/g, ''),
  },
];

export function officialExamChoices(index: number): readonly string[] {
  if (!Number.isInteger(index) || index < 0 || index >= 32) return [];
  return (index < 5 || (index >= 10 && index < 22) ? 'ABCDEFGH' : 'ABCD').split('');
}

export function gradeOfficialExam(exam: OfficialExam, answers: Readonly<Record<number, string>>) {
  return [...exam.answers].map((correct, index) => ({
    number: index + 1,
    correct,
    selected: answers[index] ?? null,
    isCorrect: answers[index] === correct,
  }));
}
