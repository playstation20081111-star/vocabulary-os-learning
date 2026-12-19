import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, FileUp, GraduationCap, Home, LibraryBig, Menu, Settings, Sparkles, UserRound, Waypoints, X } from 'lucide-react';
import { useApp, type AppRoute } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getCourseCopy } from '@ui/i18n/course-copy';

export function AppShell({ children }: { children: ReactNode }) {
  const { route, setRoute, storageInitializationFailed, retryStorageInitialization,
    pwa, reminderBannerActive, reminderMessage, dismissReminderBanner } = useApp();
  const { dict, language } = useI18n();
  const courseCopy = getCourseCopy(language);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const moreLabel = language === 'ru' ? 'Ещё' : language === 'uk' ? 'Ще' : 'More';
  const learnLabel = language === 'ru' ? 'Обучение' : language === 'uk' ? 'Навчання' : 'Learning';
  const workspaceLabel = language === 'ru' ? 'Моё пространство' : language === 'uk' ? 'Мій простір' : 'Workspace';
  const navItems: Array<{ id: AppRoute; label: string; icon: ReactNode }> = [
    { id: 'dashboard', label: dict.nav.dashboard, icon: <Home size={19} /> },
    { id: 'course', label: courseCopy.navLabel, icon: <Waypoints size={19} /> },
    { id: 'library', label: dict.nav.library, icon: <BookOpen size={19} /> },
    { id: 'study', label: dict.nav.study, icon: <Sparkles size={19} /> },
    { id: 'nmt', label: dict.nav.nmt, icon: <GraduationCap size={19} /> },
    { id: 'textbook', label: courseCopy.textbookTitle, icon: <LibraryBig size={19} /> },
    { id: 'account', label: language === 'ru' ? 'Аккаунт' : language === 'uk' ? 'Акаунт' : 'Account', icon: <UserRound size={19} /> },
    { id: 'import-export', label: dict.nav.importExport, icon: <FileUp size={19} /> },
    { id: 'settings', label: dict.nav.settings, icon: <Settings size={19} /> },
  ];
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
    return <button key={item.id} type="button"
      className={'sidebar-nav-item ' + (route === item.id || (route === 'stats' && item.id === 'account') ? 'active' : '')}
      aria-current={route === item.id ? 'page' : undefined}
      onClick={() => navigate(item.id)}>{item.icon}<span>{item.label}</span></button>;
  }
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={learnLabel}>
        <div className="sidebar-brand">
          <img className="brand-mark" src="/favicon.svg" alt="" />
          <div className="sidebar-brand-title">{dict.app.name}</div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-group-label">{learnLabel}</div>
          {navItems.filter(item => ['dashboard', 'course', 'study', 'nmt', 'textbook'].includes(item.id)).map(navButton)}
          <div className="nav-group-label">{workspaceLabel}</div>
          {navItems.filter(item => ['library', 'account', 'import-export', 'settings'].includes(item.id)).map(navButton)}
        </nav>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-brand-mobile">
            <img className="brand-mark" src="/favicon.svg" alt="" />
            <span className="topbar-brand-label">{dict.app.name}</span>
          </div>
        </header>
        {reminderBannerActive && <div className="main-content" style={{ paddingBottom: 0 }}>
          <div className="notice-banner info row-between">
            <span>{reminderMessage ?? dict.app.reminderBannerTitle}</span>
            <div className="row">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => {
                dismissReminderBanner(); navigate('study');
              }}>{dict.app.reminderBannerAction}</button>
              <button type="button" className="btn btn-sm" onClick={dismissReminderBanner}>{dict.common.close}</button>
            </div>
          </div>
        </div>}
        {storageInitializationFailed && <div className="main-content" style={{ paddingBottom: 0 }}>
          <div className="notice-banner warning row-between" role="alert">
            <span>{dict.app.storageInitializationFailed}</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={retryStorageInitialization}>
              {dict.app.retryStorageInitialization}
            </button>
          </div>
        </div>}
        {pwa.needRefresh && <div className="main-content" style={{ paddingBottom: 0 }}>
          <div className="notice-banner info row-between">
            <span>{dict.app.updateAvailable}</span>
            <div className="row">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void pwa.applyUpdate()}>{dict.app.updateAction}</button>
              <button type="button" className="btn btn-sm" onClick={pwa.dismissRefresh}>{dict.app.dismissAction}</button>
            </div>
          </div>
        </div>}
        <main key={route} className="main-content route-content">{children}</main>
      </div>
      <nav className="bottom-nav" aria-label={learnLabel}>
        {navItems.filter(item => mobileTabs.includes(item.id)).map(item => (
          <button key={item.id} type="button" className={'bottom-nav-item ' + (route === item.id ? 'active' : '')}
            aria-current={route === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>
            {item.icon}<span>{item.label}</span>
          </button>
        ))}
        <button ref={menuButton} type="button" className={'bottom-nav-item ' + (!mobileTabs.includes(route) || menuOpen ? 'active' : '')}
          aria-expanded={menuOpen} aria-controls="mobile-more-menu" onClick={() => setMenuOpen(value => !value)}>
          {menuOpen ? <X size={19} /> : <Menu size={19} />}<span>{moreLabel}</span>
        </button>
      </nav>
      {menuOpen && <div className="mobile-menu-layer">
        <button className="mobile-menu-dismiss" type="button" aria-label={dict.common.close} onClick={() => setMenuOpen(false)} />
        <nav id="mobile-more-menu" className="mobile-more-menu" aria-label={moreLabel}>
          {navItems.filter(item => !mobileTabs.includes(item.id)).map(navButton)}
        </nav>
      </div>}
    </div>
  );
}
