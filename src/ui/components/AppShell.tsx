import type React from 'react';
import {
  BarChart3,
  BookOpen,
  Home,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    setRoute,
    storageInitializationFailed,
    retryStorageInitialization,
    pwa,
    reminderBannerActive,
    reminderMessage,
    dismissReminderBanner,
  } = useApp();
  const { dict, language } = useI18n();

  const courseCopy = getCourseCopy(language);
  const navItems: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: dict.nav.dashboard, icon: <Home size={19} /> },
    { id: 'course', label: courseCopy.navLabel, icon: <Waypoints size={19} /> },
    { id: 'library', label: dict.nav.library, icon: <BookOpen size={19} /> },
    { id: 'study', label: dict.nav.study, icon: <Sparkles size={19} /> },
    { id: 'stats', label: dict.nav.stats, icon: <BarChart3 size={19} /> },
  ];

  const mobileTabs: AppRoute[] = ['dashboard', 'course', 'library', 'study', 'stats'];
  const activeRoute = route === 'textbook' ? 'course'
    : route === 'nmt' ? 'study'
    : route === 'import-export' ? 'library'
    : route === 'settings' ? 'stats'
    : route;

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div>
          <div className="sidebar-brand sidebar-brand-compact">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <div className="sidebar-brand-title">{dict.app.name}</div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${activeRoute === item.id ? 'active' : ''}`}
                onClick={() => setRoute(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-brand-mobile">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <span className="topbar-brand-label">{dict.app.name}</span>
          </div>
        </header>

        {reminderBannerActive ? (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notice-banner info row-between">
              <span>{reminderMessage ?? dict.app.reminderBannerTitle}</span>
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
              className={`bottom-nav-item ${activeRoute === item.id ? 'active' : ''}`}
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
