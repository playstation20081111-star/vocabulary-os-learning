import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  FileUp,
  GraduationCap,
  Home,
  LibraryBig,
  Menu,
  Settings,
  Sparkles,
  UserRound,
  Waypoints,
  X,
} from 'lucide-react';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { NotificationCenter } from './NotificationCenter';

interface AppShellProps {
  children: ReactNode;
  headerActions?: ReactNode;
  sidebarFooter?: ReactNode;
}

export function AppShell({ children, headerActions, sidebarFooter }: AppShellProps) {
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
  const platformCopy = getPlatformCopy(language);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const moreLabel = platformCopy.nav.more;
  const learnLabel = language === 'ru' ? 'Обучение' : language === 'uk' ? 'Навчання' : 'Learning';
  const moreGroupLabel =
    language === 'ru' ? 'Ещё' : language === 'uk' ? 'Ще' : 'More';

  const navItems: Array<{ id: AppRoute; label: string; icon: ReactNode }> = [
    { id: 'dashboard', label: dict.nav.dashboard, icon: <Home size={19} /> },
    { id: 'course', label: courseCopy.navLabel, icon: <Waypoints size={19} /> },
    { id: 'study', label: dict.nav.study, icon: <Sparkles size={19} /> },
    { id: 'library', label: dict.nav.library, icon: <BookOpen size={19} /> },
    { id: 'nmt', label: dict.nav.nmt, icon: <GraduationCap size={19} /> },
    { id: 'textbook', label: courseCopy.textbookTitle, icon: <LibraryBig size={19} /> },
    { id: 'stats', label: dict.nav.stats, icon: <BarChart3 size={19} /> },
    { id: 'import-export', label: dict.nav.importExport, icon: <FileUp size={19} /> },
    { id: 'account', label: platformCopy.nav.account, icon: <UserRound size={19} /> },
    { id: 'settings', label: dict.nav.settings, icon: <Settings size={19} /> },
  ];

  const currentLabel = navItems.find((item) => item.id === route)?.label ?? dict.nav.stats;
  const studioLabel = language === 'ru' ? 'Студия английского' : language === 'uk' ? 'Студія англійської' : 'English learning studio';

  const primarySidebarIds: AppRoute[] = ['dashboard', 'course', 'study', 'library', 'nmt'];
  const secondarySidebarIds: AppRoute[] = ['textbook', 'stats', 'settings'];
  const mobileTabs: AppRoute[] = ['dashboard', 'course', 'library', 'study'];

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  function navigate(id: AppRoute) {
    setRoute(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function navButton(item: (typeof navItems)[number]) {
    const isActive =
      route === item.id || (item.id === 'library' && route === 'import-export');
    return (
      <button
        key={item.id}
        type="button"
        className={'sidebar-nav-item ' + (isActive ? 'active' : '')}
        aria-current={route === item.id ? 'page' : undefined}
        onClick={() => navigate(item.id)}
      >
        {item.icon}
        <span>{item.label}</span>
      </button>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={learnLabel}>
        <div className="sidebar-brand">
          <img className="brand-mark" src="/favicon.svg" alt="" />
          <div><div className="sidebar-brand-title">{dict.app.name}</div><div className="sidebar-brand-sub">{studioLabel}</div></div>
        </div>
        <nav className="sidebar-nav">
          {navItems
            .filter((item) => primarySidebarIds.includes(item.id))
            .map(navButton)}
          <div className="nav-group-label" style={{ marginTop: 14 }}>
            {moreGroupLabel}
          </div>
          {navItems
            .filter((item) => secondarySidebarIds.includes(item.id))
            .map(navButton)}
        </nav>
        {sidebarFooter && <div className="sidebar-footer">{sidebarFooter}</div>}
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-brand-mobile">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <span className="topbar-brand-label">{dict.app.name}</span>
          </div>
          <div className="topbar-location"><span>{dict.app.name}</span><span aria-hidden="true">/</span><strong>{currentLabel}</strong></div>
          {headerActions && <div className="topbar-utilities">{headerActions}</div>}
        </header>

        <div className="main-content" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <NotificationCenter />
        </div>

        {reminderBannerActive && (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notification-glass-card">
              <div className="notification-glass-title">
                {reminderMessage ?? dict.app.reminderBannerTitle}
              </div>
              <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    dismissReminderBanner();
                    navigate('study');
                  }}
                >
                  {dict.app.reminderBannerAction}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={dismissReminderBanner}
                >
                  {dict.common.close}
                </button>
              </div>
            </div>
          </div>
        )}

        {storageInitializationFailed && (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="glass-alert warning row-between" role="alert">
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
        )}

        {pwa.needRefresh && (
          <div className="main-content" style={{ paddingBottom: 0 }}>
            <div className="notification-glass-card">
              <span>{dict.app.updateAvailable}</span>
              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void pwa.applyUpdate()}
                >
                  {dict.app.updateAction}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={pwa.dismissRefresh}
                >
                  {dict.app.dismissAction}
                </button>
              </div>
            </div>
          </div>
        )}

        <main key={route} className="main-content route-content">
          {children}
        </main>
      </div>

      <nav className="bottom-nav" aria-label={learnLabel}>
        {navItems
          .filter((item) => mobileTabs.includes(item.id))
          .map((item) => (
            <button
              key={item.id}
              type="button"
              className={'bottom-nav-item ' + (route === item.id ? 'active' : '')}
              aria-current={route === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        <button
          ref={menuButton}
          type="button"
          className={
            'bottom-nav-item ' + (!mobileTabs.includes(route) || menuOpen ? 'active' : '')
          }
          aria-expanded={menuOpen}
          aria-controls="mobile-more-menu"
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
          <span>{moreLabel}</span>
        </button>
      </nav>

      {menuOpen && (
        <div className="mobile-menu-layer">
          <button
            className="mobile-menu-dismiss"
            type="button"
            aria-label={dict.common.close}
            onClick={() => setMenuOpen(false)}
          />
          <nav id="mobile-more-menu" className="mobile-more-menu" aria-label={moreLabel}>
            {navItems.filter((item) => !mobileTabs.includes(item.id)).map(navButton)}
          </nav>
        </div>
      )}
    </div>
  );
}
