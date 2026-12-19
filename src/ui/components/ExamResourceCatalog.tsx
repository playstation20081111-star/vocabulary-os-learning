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
  return (
    <section className="card stack exam-catalog">
      <div><h2 className="card-title">{t.title}</h2><p className="card-desc">{t.hint}</p></div>
      <label className="exam-search"><Search size={18} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
      <div className="exam-resource-list">
        {resources.length === 0 && <p className="muted">{t.empty}</p>}
        {(expanded || query.trim() ? resources : resources.slice(0, 6)).map(resource => (
          <a key={resource.id} href={resource.url} target="_blank" rel="noopener noreferrer" className="exam-resource" aria-label={t.open + ' ' + resource.name + ' ' + (resource.year ?? '')}>
            <span><strong>{resource.name}</strong><small>{resource.region}{resource.year ? ' · ' + resource.year : ''}{resource.variant ? ' · ' + t.variant + ' ' + resource.variant : ''}</small></span>
            <ExternalLink size={16} />
          </a>
        ))}
      </div>
      {!query.trim() && <button type="button" className="btn" onClick={() => setExpanded(value => !value)}>{expanded ? t.less : t.more}</button>}
      <p className="muted">{t.note}</p>
    </section>
  );
}
