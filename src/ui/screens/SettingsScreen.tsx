import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Download,
  HardDrive,
  Smartphone,
  UserRound,
  Volume2,
} from 'lucide-react';
import type {
  AccentPreference,
  ThemeMode,
  TranslationLanguage,
  UiLanguage,
} from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { useAuth } from '@app/AuthContext';
import { getSpeechDiagnostics, speakEnglish, type SpeechDiagnostics } from '@app/speech';
import {
  downloadReminderIcs,
  getNotificationPermissionState,
  requestNotificationPermission,
  type BrowserNotificationSupport,
} from '@pwa/reminders';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { LiquidToggle } from '@ui/components/LiquidToggle';

export function SettingsScreen() {
  const { settings, updateSettings, pwa, setRoute } = useApp();
  const { user, syncState, openAuthSheet } = useAuth();
  const { dict, language } = useI18n();
  const p = getPlatformCopy(language);

  const [notifPerm, setNotifPerm] = useState<BrowserNotificationSupport>(() =>
    getNotificationPermissionState()
  );
  const [voices, setVoices] = useState<SpeechDiagnostics>(() => getSpeechDiagnostics());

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

  const syncText =
    syncState === 'synced'
      ? p.sync.synced
      : syncState === 'syncing'
      ? p.sync.syncing
      : syncState === 'offline'
      ? p.sync.offline
      : syncState === 'unverified'
      ? p.sync.unverified
      : syncState === 'error'
      ? p.sync.error
      : p.sync.localOnly;

  const moreNotifLabel =
    language === 'ru'
      ? 'Расписание и виды уведомлений'
      : language === 'uk'
      ? 'Розклад і види сповіщень'
      : 'Schedule & notification types';
  const cardsDisplayLabel =
    language === 'ru'
      ? 'Отображение карточек'
      : language === 'uk'
      ? 'Відображення карток'
      : 'Flashcard display';

  return (
    <div className="stack lg-page-calm">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{dict.settings.title}</h1>
          <p className="page-subtitle">{dict.settings.subtitle}</p>
        </div>
      </header>

      {/* Account banner */}
      <section className="lg-inset-group lg-enter lg-enter-1">
        <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 12, paddingBlock: 14 }}>
          <div className="lg-row-lead">
            <span className="account-avatar" style={{ width: 44, height: 44, fontSize: '1.05rem' }}>
              {user ? (user.displayName || user.email || 'A').slice(0, 1).toUpperCase() : <UserRound size={19} />}
            </span>
            <div className="lg-row-text">
              <strong style={{ fontSize: '0.98rem' }}>
                {user ? user.displayName || user.email || p.nav.account : p.auth.guestMode}
              </strong>
              <span className="meta-inline">
                <span className={`sync-indicator-dot ${syncState}`} aria-hidden="true" />
                <span>{syncText}</span>
              </span>
            </div>
          </div>
          <button
            type="button"
            className={user ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
            onClick={() => (user ? setRoute('account') : openAuthSheet())}
          >
            {user ? p.nav.account : p.auth.signIn}
          </button>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="lg-enter lg-enter-1">
        <h2 className="lg-section-label">{dict.settings.interfaceSectionTitle}</h2>
        <div className="lg-inset-group">
          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span className="lg-row-title">{dict.settings.themeLabel}</span>
            <div className="segmented">
              {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`segmented-btn ${settings.theme === mode ? 'active' : ''}`}
                  onClick={() => updateSettings({ theme: mode })}
                >
                  {dict.themes[mode]}
                </button>
              ))}
            </div>
          </div>

          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span className="lg-row-title">{dict.settings.uiLanguageLabel}</span>
            <div className="segmented">
              {(['ru', 'uk', 'en'] as UiLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`segmented-btn ${settings.uiLanguage === lang ? 'active' : ''}`}
                  onClick={() => updateSettings({ uiLanguage: lang })}
                >
                  {dict.languages[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span className="lg-row-title">{dict.settings.translationLanguageLabel}</span>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 165 }}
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

          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span className="lg-row-title">{dict.settings.accentLabel}</span>
            <div className="segmented">
              {(['uk', 'us'] as AccentPreference[]).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  className={`segmented-btn ${settings.accent === acc ? 'active' : ''}`}
                  onClick={() => updateSettings({ accent: acc })}
                >
                  {dict.accents[acc]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Daily Goals */}
      <section className="lg-enter lg-enter-2">
        <h2 className="lg-section-label">{dict.settings.goalsSectionTitle}</h2>
        <div className="lg-inset-group">
          <div className="lg-inset-row">
            <span className="lg-row-title">{dict.settings.dailyReviewsLabel}</span>
            <input
              type="number"
              min={1}
              max={500}
              className="glass-input tabular-nums"
              style={{ width: 84, textAlign: 'right' }}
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

          <div className="lg-inset-row">
            <span className="lg-row-title">{dict.settings.dailyNewLabel}</span>
            <input
              type="number"
              min={0}
              max={200}
              className="glass-input tabular-nums"
              style={{ width: 84, textAlign: 'right' }}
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

          <div className="lg-inset-row">
            <span className="lg-row-title">{dict.settings.dailyMinutesLabel}</span>
            <input
              type="number"
              min={1}
              max={240}
              className="glass-input tabular-nums"
              style={{ width: 84, textAlign: 'right' }}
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
        </div>
      </section>

      {/* Notifications (primary toggle visible, full schedule tucked cleanly) */}
      <section className="lg-enter lg-enter-2">
        <h2 className="lg-section-label">
          <span className="row" style={{ gap: 6 }}>
            <Bell size={13} />
            <span>{p.notifications.sectionTitle}</span>
          </span>
        </h2>
        <div className="lg-inset-group">
          <LiquidToggle
            id="notif-daily"
            label={p.notifications.dailyLabel}
            checked={settings.reminders.enabled}
            onChange={(v) =>
              updateSettings({
                reminders: { ...settings.reminders, enabled: v },
              })
            }
          />
          <details className="lg-inline-disclosure">
            <summary>{moreNotifLabel}</summary>
            <div className="lg-inline-disclosure-body">
              <LiquidToggle
                id="notif-goal"
                label={p.notifications.goalCompletedLabel}
                hint={p.notifications.goalCompletedHint}
                checked={settings.reminders.goalCompletedEnabled !== false}
                onChange={(v) =>
                  updateSettings({
                    reminders: { ...settings.reminders, goalCompletedEnabled: v },
                  })
                }
              />
              <LiquidToggle
                id="notif-risk"
                label={p.notifications.streakRiskLabel}
                hint={p.notifications.streakRiskHint}
                checked={Boolean(settings.reminders.streakRiskEnabled)}
                onChange={(v) =>
                  updateSettings({
                    reminders: { ...settings.reminders, streakRiskEnabled: v },
                  })
                }
              />
              <LiquidToggle
                id="notif-record"
                label={p.notifications.streakRecordLabel}
                hint={p.notifications.streakRecordHint}
                checked={settings.reminders.streakRecordEnabled !== false}
                onChange={(v) =>
                  updateSettings({
                    reminders: { ...settings.reminders, streakRecordEnabled: v },
                  })
                }
              />

              <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                <span className="lg-row-title">{dict.settings.reminderTimeLabel}</span>
                <input
                  type="time"
                  className="glass-input tabular-nums"
                  style={{ width: 124 }}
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

              <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                <span className="lg-row-title">{p.notifications.streakRiskTimeLabel}</span>
                <input
                  type="time"
                  className="glass-input tabular-nums"
                  style={{ width: 124 }}
                  value={settings.reminders.streakRiskTimeLocal ?? '21:00'}
                  onChange={(e) =>
                    updateSettings({
                      reminders: {
                        ...settings.reminders,
                        streakRiskTimeLocal: e.target.value || '21:00',
                      },
                    })
                  }
                />
              </div>

              <div className="lg-inset-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                <span className="lg-row-title">{dict.settings.reminderDaysLabel}</span>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {dict.common.daysShort.map((label, idx) => {
                    const active = settings.reminders.daysOfWeek.includes(idx);
                    return (
                      <button
                        key={label}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => toggleDay(idx)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                <span className="lg-row-sub">
                  {dict.settings.notificationPermissionLabel}: <strong>{notifLabel}</strong>
                </span>
                <div className="row" style={{ gap: 8 }}>
                  {notifPerm === 'default' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        void requestNotificationPermission().then((res) => setNotifPerm(res))
                      }
                    >
                      {dict.settings.notificationPermissionButton}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      downloadReminderIcs(
                        settings.reminders,
                        `${dict.app.name} — ${dict.nav.study}`,
                        dict.app.subtitle
                      )
                    }
                  >
                    <CalendarPlus size={15} />
                    <span>{dict.settings.downloadIcsButton}</span>
                  </button>
                </div>
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* Collapsible Advanced Sections */}
      <div className="stack lg-enter lg-enter-3" style={{ gap: 10 }}>
        <details className="lg-disclosure">
          <summary>{cardsDisplayLabel}</summary>
          <div className="lg-disclosure-body" style={{ padding: 0 }}>
            <LiquidToggle
              id="toggle-autoplay"
              label={dict.settings.autoPlayAudioLabel}
              checked={settings.autoPlayAudio}
              onChange={(v) => updateSettings({ autoPlayAudio: v })}
            />
            <LiquidToggle
              id="toggle-ipa"
              label={dict.settings.showIpaLabel}
              checked={settings.showIpa}
              onChange={(v) => updateSettings({ showIpa: v })}
            />
            <LiquidToggle
              id="toggle-examples"
              label={dict.settings.showExamplesFrontLabel}
              checked={settings.showExamplesOnFront}
              onChange={(v) => updateSettings({ showExamplesOnFront: v })}
            />
          </div>
        </details>

        <details className="lg-disclosure">
          <summary>
            <span className="row" style={{ gap: 8 }}>
              <Smartphone size={16} style={{ color: 'var(--text-muted)' }} />
              <span>{dict.settings.pwaSectionTitle}</span>
            </span>
          </summary>
          <div className="lg-disclosure-body" style={{ padding: 0 }}>
            <div className="lg-inset-row">
              <span className="lg-row-title">{dict.settings.pwaStatusLabel}</span>
              <span className="meta-inline">
                {pwa.isStandalone ? dict.settings.pwaInstalled : dict.settings.pwaBrowserMode}
              </span>
            </div>

            <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
              <span className="lg-row-lead">
                <span className="lg-icon-badge lg-icon-sm emerald">
                  <HardDrive size={15} />
                </span>
                <span className="lg-row-title">{dict.settings.storagePersistLabel}</span>
              </span>
              <span
                className="meta-inline"
                style={{
                  color: pwa.storagePersisted === true ? 'var(--status-success)' : 'var(--text-primary)',
                  fontWeight: 600,
                }}
              >
                {pwa.storagePersisted === true
                  ? dict.settings.storagePersistedYes
                  : pwa.storagePersisted === false
                  ? dict.settings.storagePersistedNo
                  : dict.settings.storagePersistedUnknown}
              </span>
            </div>

            {(pwa.storagePersisted !== true || pwa.canInstallPrompt) && (
              <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {pwa.storagePersisted !== true && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void pwa.requestPersistence()}
                  >
                    {dict.settings.requestPersistButton}
                  </button>
                )}
                {pwa.canInstallPrompt && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void pwa.promptInstall()}
                  >
                    <Download size={15} />
                    <span>{dict.settings.installWindowsButton}</span>
                  </button>
                )}
              </div>
            )}

            <div className="lg-inset-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
              <strong style={{ fontSize: '0.88rem' }}>{dict.settings.installIosGuideTitle}</strong>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  fontSize: '0.85rem',
                }}
              >
                {dict.settings.installIosSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </details>

        <details className="lg-disclosure">
          <summary>
            <span className="row" style={{ gap: 8 }}>
              <Volume2 size={16} style={{ color: 'var(--text-muted)' }} />
              <span>{dict.settings.voiceDiagnosticsTitle}</span>
            </span>
          </summary>
          <div className="lg-disclosure-body" style={{ padding: 0 }}>
            <div className="lg-inset-row">
              <div className="lg-row-text">
                <span className="lg-row-title">{dict.settings.voiceUkStatus}</span>
                <span className="lg-row-sub">{voiceText(voices.ukStatus, voices.ukVoiceName)}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void speakEnglish('schedule', 'uk')}
              >
                <Volume2 size={14} />
                <span>UK</span>
              </button>
            </div>
            <div className="lg-inset-row">
              <div className="lg-row-text">
                <span className="lg-row-title">{dict.settings.voiceUsStatus}</span>
                <span className="lg-row-sub">{voiceText(voices.usStatus, voices.usVoiceName)}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void speakEnglish('schedule', 'us')}
              >
                <Volume2 size={14} />
                <span>US</span>
              </button>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
