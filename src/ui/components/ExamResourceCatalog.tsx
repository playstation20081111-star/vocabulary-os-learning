import { useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { filterExamResources } from '@core/exam-resources';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { title: 'Official exam materials', hint: 'Browse published papers and sample tests on the official sites.', search: 'Search exam, country or year', empty: 'No matching materials.', variant: 'Variant', open: 'Open official source', note: 'Published PDFs and external practice sites open in a new tab. Availability and formats vary.', more: 'Show all materials', less: 'Show less' },
  ru: { title: 'Официальные материалы экзаменов', hint: 'Опубликованные варианты и образцы на сайтах организаторов.', search: 'Экзамен, страна или год', empty: 'Ничего не найдено.', variant: 'Вариант', open: 'Открыть официальный источник', note: 'PDF и внешние тренажёры открываются в новой вкладке. Форматы и доступность различаются.', more: 'Все материалы', less: 'Свернуть' },
  uk: { title: 'Офіційні матеріали іспитів', hint: 'Опубліковані варіанти й зразки на сайтах організаторів.', search: 'Іспит, країна або рік', empty: 'Нічого не знайдено.', variant: 'Варіант', open: 'Відкрити офіційне джерело', note: 'PDF і зовнішні тренажери відкриваються в новій вкладці. Формати й доступність різняться.', more: 'Усі матеріали', less: 'Згорнути' },
} as const;

export function ExamResourceCatalog() {
  const { language } = useI18n();
  const t = copy[language];
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const resources = filterExamResources(query);
  const visible = expanded || query.trim() ? resources : resources.slice(0, 5);
  return (
    <section className="stack" style={{ gap: 10 }}>
      <h2 className="lg-section-label">{t.title}</h2>
      <div className="lg-search-wrap" style={{ flex: 'none' }}>
        <Search size={16} />
        <input
          type="search"
          className="lg-search-input"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t.search}
          aria-label={t.search}
        />
      </div>
      {resources.length === 0 ? (
        <p className="meta-inline" style={{ paddingInline: 6 }}>{t.empty}</p>
      ) : (
        <div className="lg-inset-group">
          {visible.map(resource => (
            <a
              key={resource.id}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="lg-inset-row lg-inset-row-btn"
              style={{ textDecoration: 'none', color: 'inherit' }}
              aria-label={t.open + ' ' + resource.name + ' ' + (resource.year ?? '')}
            >
              <span className="lg-row-text">
                <span className="lg-row-title">{resource.name}</span>
                <span className="lg-row-sub">
                  {resource.region}
                  {resource.year ? ' · ' + resource.year : ''}
                  {resource.variant ? ' · ' + t.variant + ' ' + resource.variant : ''}
                </span>
              </span>
              <ExternalLink size={16} className="lg-chevron" />
            </a>
          ))}
        </div>
      )}
      {!query.trim() && resources.length > 5 && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => setExpanded(value => !value)}
        >
          {expanded ? t.less : t.more}
        </button>
      )}
    </section>
  );
}
