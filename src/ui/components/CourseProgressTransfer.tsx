import { useRef, useState } from 'react';
import { exportCourseProgress, mergeCourseProgress } from '@app/course-progress';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { export: 'Export course progress', import: 'Import course progress', success: 'Progress imported.', error: 'Could not transfer progress.' },
  ru: { export: 'Экспорт прогресса курса', import: 'Импорт прогресса курса', success: 'Прогресс импортирован.', error: 'Не удалось перенести прогресс.' },
  uk: { export: 'Експорт прогресу курсу', import: 'Імпорт прогресу курсу', success: 'Прогрес імпортовано.', error: 'Не вдалося перенести прогрес.' },
} as const;

export function CourseProgressTransfer({ onImported }: { onImported: () => void }) {
  const { language } = useI18n();
  const { refreshData } = useApp();
  const t = copy[language];
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const download = async () => {
    try {
      const json = await exportCourseProgress();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aura-course-progress.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('');
    } catch { setMessage(t.error); }
  };
  return <div className="stack">
    <div className="row">
      <button type="button" className="btn" onClick={() => void download()}>{t.export}</button>
      <button type="button" className="btn" onClick={() => input.current?.click()}>{t.import}</button>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        void file.text().then(mergeCourseProgress).then(() => { setMessage(t.success); refreshData(); onImported(); }).catch(() => setMessage(t.error));
      }} />
    </div>
    {message && <p role="status">{message}</p>}
  </div>;
}
