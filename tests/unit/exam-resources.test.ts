import { describe, expect, it } from 'vitest';
import { EXAM_RESOURCES, filterExamResources } from '../../src/core/exam-resources';

describe('official exam resource catalog', () => {
  it('links the current NMT demonstration paper and official archive', () => {
    expect(EXAM_RESOURCES).toContainEqual(expect.objectContaining({
      id: 'nmt-2026-demo',
      year: 2026,
      url: 'https://testportal.gov.ua/wp-content/uploads/2026/01/NMT-2026_anglijska-mova_demo.pdf',
    }));
    expect(EXAM_RESOURCES).toContainEqual(expect.objectContaining({
      id: 'nmt-archive',
      url: 'https://lv.testportal.gov.ua/?page_id=229',
    }));
  });

  it('finds papers by year and localized country name', () => {
    expect(filterExamResources('2026 Украина').map(({ id }) => id)).toContain('nmt-2026-demo');
    expect(filterExamResources('2025').map(({ id }) => id)).toEqual([
      'nmt-2025-1',
      'nmt-2025-2',
    ]);
  });

  it('keeps the official international exam resources searchable', () => {
    expect(filterExamResources('Japan')).toContainEqual(
      expect.objectContaining({ id: 'eiken', name: 'EIKEN' })
    );
    expect(filterExamResources('IELTS').map(({ id }) => id)).toContain('ielts');
    expect(filterExamResources('no-such-test')).toEqual([]);
  });
});
