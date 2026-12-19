import type React from 'react';
import {
  BarChart3,
  BookOpen,
  FileUp,
  GraduationCap,
  Home,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AccentPreference, UiLanguage } from '@contracts/models';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

const LANGUAGES: UiLanguage[] = ['ru', 'uk', 'en'];
const ACCENTS: AccentPreference[] = ['uk', 'us'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    setRoute,
    services,
    settings,
    updateSettings,
    storageInitializationFailed,
    retryStorageInitialization,
    pwa,
    reminderBannerActive,
    dismissReminderBanner,
  } = useApp();
  const { dict } = useI18n();

  const navItems: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: dict.nav.dashboard, icon: <Home size={19} /> },
    { id: 'library', label: dict.nav.library, icon: <BookOpen size={19} /> },
    { id: 'study', label: dict.nav.study, icon: <Sparkles size={19} /> },
    { id: 'nmt', label: dict.nav.nmt, icon: <GraduationCap size={19} /> },
    { id: 'import-export', label: dict.nav.importExport, icon: <FileUp size={19} /> },
    { id: 'stats', label: dict.nav.stats, icon: <BarChart3 size={19} /> },
    { id: 'settings', label: dict.nav.settings, icon: <Settings size={19} /> },
  ];

  const mobileTabs: AppRoute[] = ['dashboard', 'library', 'study', 'nmt', 'stats'];

  const allModulesConnected =
    services.availability.core &&
    services.availability.storage &&
    services.availability.importExport;

  const cycleTheme = () => {
    const next =
      settings.theme === 'dark'
        ? 'light'
        : settings.theme === 'light'
        ? 'system'
        : 'dark';
    updateSettings({ theme: next });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div>
          <div className="sidebar-brand">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <div>
              <div className="sidebar-brand-title">{dict.app.name}</div>
              <div className="sidebar-brand-sub">{dict.app.subtitle}</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${route === item.id ? 'active' : ''}`}
                onClick={() => setRoute(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className={`status-pill ${pwa.isOffline ? 'warning' : 'success'}`}>
            {pwa.isOffline ? <WifiOff size={14} /> : <Wifi size={14} />}
            <span>{pwa.isOffline ? dict.app.offlineBadge : dict.app.onlineBadge}</span>
          </div>
          <div className={`status-pill ${allModulesConnected ? 'success' : 'info'}`}>
            <span>
              {allModulesConnected ? dict.app.stageBadgeReady : dict.app.stageBadgePending}
            </span>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-brand-mobile">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <span className="topbar-brand-label">{dict.app.name}</span>
          </div>

          <div className="topbar-controls">
            <div className="segmented" role="group" aria-label={dict.settings.uiLanguageLabel}>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`segmented-btn ${settings.uiLanguage === lang ? 'active' : ''}`}
                  onClick={() => updateSettings({ uiLanguage: lang })}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="segmented accent-switcher" role="group" aria-label={dict.settings.accentLabel}>
              {ACCENTS.map((acc) => (
                <button
                  key={acc}
                  type="button"
                  className={`segmented-btn ${settings.accent === acc ? 'active' : ''}`}
                  onClick={() => updateSettings({ accent: acc })}
                >
                  {acc === 'uk' ? dict.accents.ukShort : dict.accents.usShort}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={cycleTheme}
              title={`${dict.settings.themeLabel}: ${dict.themes[settings.theme]}`}
              aria-label={dict.settings.themeLabel}
            >
              {settings.theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setRoute('import-export')}
              title={dict.nav.importExport}
              aria-label={dict.nav.importExport}
            >
              <FileUp size={16} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setRoute('settings')}
              title={dict.nav.settings}
              aria-label={dict.nav.settings}
            >
              <Settings size={16} />
            </button>
          </div>
        </header>

        {reminderBannerActive ? (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notice-banner info row-between">
              <span>{dict.app.reminderBannerTitle}</span>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    dismissReminderBanner();
                    setRoute('study');
                  }}
                >
                  {dict.app.reminderBannerAction}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={dismissReminderBanner}
                >
                  {dict.common.close}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {storageInitializationFailed ? (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notice-banner warning row-between" role="alert">
              <span>{dict.app.storageInitializationFailed}</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={retryStorageInitialization}
              >
                {dict.app.retryStorageInitialization}
              </button>
            </div>
          </div>
        ) : null}

        {pwa.needRefresh ? (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notice-banner info row-between">
              <span>{dict.app.updateAvailable}</span>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void pwa.applyUpdate()}
                >
                  {dict.app.updateAction}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={pwa.dismissRefresh}
                >
                  {dict.app.dismissAction}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <main className="main-content">{children}</main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navItems
          .filter((item) => mobileTabs.includes(item.id))
          .map((item) => (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-item ${route === item.id ? 'active' : ''}`}
              onClick={() => setRoute(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
      </nav>
    </div>
  );
}
