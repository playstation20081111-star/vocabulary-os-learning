import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Download,
  HardDrive,
  Smartphone,
  Volume2,
} from 'lucide-react';
import type {
  AccentPreference,
  ThemeMode,
  TranslationLanguage,
  UiLanguage,
} from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { getSpeechDiagnostics, speakEnglish, type SpeechDiagnostics } from '@app/speech';
import {
  downloadReminderIcs,
  getNotificationPermissionState,
  requestNotificationPermission,
  type BrowserNotificationSupport,
} from '@pwa/reminders';
import { useI18n } from '@ui/i18n';

export function SettingsScreen() {
  const { settings, updateSettings, pwa } = useApp();
  const { dict } = useI18n();

  const [notifPerm, setNotifPerm] = useState<BrowserNotificationSupport>(() =>
    getNotificationPermissionState()
  );
  const [voices, setVoices] = useState<SpeechDiagnostics>(() =>
    getSpeechDiagnostics()
  );

  useEffect(() => {
    const refresh = () => setVoices(getSpeechDiagnostics());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh);
    }
    return undefined;
  }, []);

  const toggleDay = (dayIdx: number) => {
    const exists = settings.reminders.daysOfWeek.includes(dayIdx);
    const nextDays = exists
      ? settings.reminders.daysOfWeek.filter((d) => d !== dayIdx)
      : [...settings.reminders.daysOfWeek, dayIdx].sort((a, b) => a - b);
    updateSettings({
      reminders: { ...settings.reminders, daysOfWeek: nextDays },
    });
  };

  const notifLabel =
    notifPerm === 'granted'
      ? dict.settings.notificationStateGranted
      : notifPerm === 'denied'
      ? dict.settings.notificationStateDenied
      : notifPerm === 'default'
      ? dict.settings.notificationStateDefault
      : dict.settings.notificationStateUnsupported;

  const voiceText = (status: SpeechDiagnostics['ukStatus'], name: string | null) => {
    if (status === 'exact') return `${dict.study.voiceFound}${name ? ` (${name})` : ''}`;
    if (status === 'fallback') return `${dict.study.voiceFallback}${name ? ` (${name})` : ''}`;
    return dict.study.voiceUnavailable;
  };

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.settings.title}</h1>
          <p className="page-subtitle">{dict.settings.subtitle}</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card stack">
          <h2 className="card-title">{dict.settings.interfaceSectionTitle}</h2>

          <div className="field-group">
            <label className="field-label">{dict.settings.uiLanguageLabel}</label>
            <select
              className="select"
              value={settings.uiLanguage}
              onChange={(e) =>
                updateSettings({ uiLanguage: e.target.value as UiLanguage })
              }
            >
              <option value="ru">{dict.languages.ru}</option>
              <option value="uk">{dict.languages.uk}</option>
              <option value="en">{dict.languages.en}</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">{dict.settings.translationLanguageLabel}</label>
            <select
              className="select"
              value={settings.translationLanguage}
              onChange={(e) =>
                updateSettings({
                  translationLanguage: e.target.value as TranslationLanguage,
                })
              }
            >
              <option value="both">{dict.languages.both}</option>
              <option value="ru">{dict.languages.ru}</option>
              <option value="uk">{dict.languages.uk}</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">{dict.settings.accentLabel}</label>
            <select
              className="select"
              value={settings.accent}
              onChange={(e) =>
                updateSettings({ accent: e.target.value as AccentPreference })
              }
            >
              <option value="uk">{dict.accents.uk}</option>
              <option value="us">{dict.accents.us}</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">{dict.settings.themeLabel}</label>
            <select
              className="select"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}
            >
              <option value="system">{dict.themes.system}</option>
              <option value="light">{dict.themes.light}</option>
              <option value="dark">{dict.themes.dark}</option>
            </select>
          </div>
        </section>

        <section className="card stack">
          <h2 className="card-title">{dict.settings.goalsSectionTitle}</h2>

          <div className="field-group">
            <label className="field-label">{dict.settings.dailyReviewsLabel}</label>
            <input
              type="number"
              min={1}
              max={500}
              className="input"
              value={settings.dailyGoals.dailyReviewTarget}
              onChange={(e) =>
                updateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    dailyReviewTarget: Math.max(1, Number(e.target.value) || 20),
                  },
                })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label">{dict.settings.dailyNewLabel}</label>
            <input
              type="number"
              min={0}
              max={200}
              className="input"
              value={settings.dailyGoals.dailyNewWordsTarget}
              onChange={(e) =>
                updateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    dailyNewWordsTarget: Math.max(0, Number(e.target.value) || 0),
                  },
                })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label">{dict.settings.dailyMinutesLabel}</label>
            <input
              type="number"
              min={1}
              max={240}
              className="input"
              value={settings.dailyGoals.dailyMinutesTarget}
              onChange={(e) =>
                updateSettings({
                  dailyGoals: {
                    ...settings.dailyGoals,
                    dailyMinutesTarget: Math.max(1, Number(e.target.value) || 15),
                  },
                })
              }
            />
          </div>

          <h3 className="card-title" style={{ marginTop: 8 }}>
            {dict.settings.studyPrefsTitle}
          </h3>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.autoPlayAudio}
              onChange={(e) => updateSettings({ autoPlayAudio: e.target.checked })}
            />
            <span>{dict.settings.autoPlayAudioLabel}</span>
          </label>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.showIpa}
              onChange={(e) => updateSettings({ showIpa: e.target.checked })}
            />
            <span>{dict.settings.showIpaLabel}</span>
          </label>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.showExamplesOnFront}
              onChange={(e) =>
                updateSettings({ showExamplesOnFront: e.target.checked })
              }
            />
            <span>{dict.settings.showExamplesFrontLabel}</span>
          </label>
        </section>
      </div>

      <div className="grid-2">
        <section className="card stack">
          <div className="row">
            <Bell size={18} />
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.settings.remindersSectionTitle}
            </h2>
          </div>

          <label className="row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.reminders.enabled}
              onChange={(e) =>
                updateSettings({
                  reminders: { ...settings.reminders, enabled: e.target.checked },
                })
              }
            />
            <span>{dict.settings.remindersEnableLabel}</span>
          </label>

          <div className="field-group">
            <label className="field-label">{dict.settings.reminderTimeLabel}</label>
            <input
              type="time"
              className="input"
              value={settings.reminders.timeLocal}
              onChange={(e) =>
                updateSettings({
                  reminders: {
                    ...settings.reminders,
                    timeLocal: e.target.value || '19:00',
                  },
                })
              }
            />
          </div>

          <div className="field-group">
            <span className="field-label">{dict.settings.reminderDaysLabel}</span>
            <div className="row">
              {dict.common.daysShort.map((label, idx) => {
                const active = settings.reminders.daysOfWeek.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                    onClick={() => toggleDay(idx)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="row-between">
            <span className="muted">{dict.settings.notificationPermissionLabel}: {notifLabel}</span>
            {notifPerm === 'default' ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  void requestNotificationPermission().then((res) => setNotifPerm(res))
                }
              >
                {dict.settings.notificationPermissionButton}
              </button>
            ) : null}
          </div>

          <button
            type="button"
            className="btn"
            onClick={() =>
              downloadReminderIcs(
                settings.reminders,
                `${dict.app.name} — ${dict.nav.study}`,
                dict.app.subtitle
              )
            }
          >
            <CalendarPlus size={17} />
            <span>{dict.settings.downloadIcsButton}</span>
          </button>
          <span className="muted">{dict.settings.icsHint}</span>
        </section>

        <section className="card stack">
          <div className="row">
            <Smartphone size={18} />
            <h2 className="card-title" style={{ margin: 0 }}>
              {dict.settings.pwaSectionTitle}
            </h2>
          </div>

          <div className="row-between">
            <span className="muted">{dict.settings.pwaStatusLabel}</span>
            <span className={`status-pill ${pwa.isStandalone ? 'success' : 'info'}`}>
              {pwa.isStandalone ? dict.settings.pwaInstalled : dict.settings.pwaBrowserMode}
            </span>
          </div>

          <div className="row-between">
            <span className="muted">{dict.settings.storagePersistLabel}</span>
            <span
              className={`status-pill ${
                pwa.storagePersisted === true
                  ? 'success'
                  : pwa.storagePersisted === false
                  ? 'warning'
                  : ''
              }`}
            >
              <HardDrive size={13} />
              <span>
                {pwa.storagePersisted === true
                  ? dict.settings.storagePersistedYes
                  : pwa.storagePersisted === false
                  ? dict.settings.storagePersistedNo
                  : dict.settings.storagePersistedUnknown}
              </span>
            </span>
          </div>

          {pwa.storagePersisted !== true ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void pwa.requestPersistence()}
            >
              {dict.settings.requestPersistButton}
            </button>
          ) : null}

          {pwa.canInstallPrompt ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void pwa.promptInstall()}
            >
              <Download size={17} />
              <span>{dict.settings.installWindowsButton}</span>
            </button>
          ) : (
            <p className="card-desc">{dict.settings.installWindowsGuide}</p>
          )}

          <div
            className="stack"
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              gap: '6px',
            }}
          >
            <strong>{dict.settings.installIosGuideTitle}</strong>
            <ol style={{ margin: 0, paddingLeft: '18px', color: 'var(--text-secondary)', lineHeight: 1.55, fontSize: '0.88rem' }}>
              {dict.settings.installIosSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <section className="card stack">
        <div className="row">
          <Volume2 size={18} />
          <h2 className="card-title" style={{ margin: 0 }}>
            {dict.settings.voiceDiagnosticsTitle}
          </h2>
        </div>
        <div className="grid-2">
          <div className="row-between">
            <div>
              <div className="field-label">{dict.settings.voiceUkStatus}</div>
              <div className="muted">{voiceText(voices.ukStatus, voices.ukVoiceName)}</div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void speakEnglish('schedule', 'uk')}
            >
              <Volume2 size={15} />
              <span>UK</span>
            </button>
          </div>
          <div className="row-between">
            <div>
              <div className="field-label">{dict.settings.voiceUsStatus}</div>
              <div className="muted">{voiceText(voices.usStatus, voices.usVoiceName)}</div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void speakEnglish('schedule', 'us')}
            >
              <Volume2 size={15} />
              <span>US</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
