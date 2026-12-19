import { useEffect, useState } from 'react';
import { BarChart3, Settings, UserRound } from 'lucide-react';
import { getLocalProfile, saveLocalProfile } from '@app/course-progress';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const copy = {
  en: { title: 'Account', local: 'Local profile', description: 'Your profile is stored on this device.', name: 'Display name', save: 'Save profile', saved: 'Profile saved', stats: 'Stats', settings: 'Settings', error: 'Could not access the local profile. Try again.' },
  ru: { title: 'Аккаунт', local: 'Локальный профиль', description: 'Профиль хранится на этом устройстве.', name: 'Имя', save: 'Сохранить профиль', saved: 'Профиль сохранён', stats: 'Статистика', settings: 'Настройки', error: 'Не удалось открыть профиль. Повторите попытку.' },
  uk: { title: 'Акаунт', local: 'Локальний профіль', description: 'Профіль зберігається на цьому пристрої.', name: 'Ім’я', save: 'Зберегти профіль', saved: 'Профіль збережено', stats: 'Статистика', settings: 'Налаштування', error: 'Не вдалося відкрити профіль. Спробуйте ще раз.' },
} as const;

export function AccountScreen() {
  const { language } = useI18n();
  const { setRoute } = useApp();
  const t = copy[language];
  const [name, setName] = useState('');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);
  useEffect(() => {
    let active = true;
    void getLocalProfile().then(profile => {
      if (active) { setName(profile?.name ?? ''); setReady(true); }
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);
  async function save() {
    try {
      await saveLocalProfile({ id: 'local', name });
      setStatus('saved');
    } catch { setStatus('error'); }
  }
  return <div className="stack account-screen">
    <header className="page-header"><div><h1 className="page-title">{t.title}</h1><p className="page-subtitle">{t.description}</p></div></header>
    <section className="card stack">
      <div className="row"><span className="shortcut-icon"><UserRound size={22} /></span><h2 className="card-title">{t.local}</h2></div>
      <form className="stack" onSubmit={event => { event.preventDefault(); void save(); }}>
        <label className="field-group"><span className="field-label">{t.name}</span>
          <input className="input" maxLength={60} value={name} disabled={!ready}
            onChange={event => { setName(event.target.value); setStatus(null); }} />
        </label>
        <div className="row"><button className="btn btn-primary" disabled={!ready} type="submit">{t.save}</button>
          {status && <span role={status === 'error' ? 'alert' : 'status'}>{status === 'saved' ? t.saved : t.error}</span>}
        </div>
      </form>
    </section>
    <div className="row">
      <button type="button" className="btn btn-sm" onClick={() => setRoute('stats')}><BarChart3 size={16} />{t.stats}</button>
      <button type="button" className="btn btn-sm" onClick={() => setRoute('settings')}><Settings size={16} />{t.settings}</button>
    </div>
  </div>;
}
