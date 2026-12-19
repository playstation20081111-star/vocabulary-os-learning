import { lazy, Suspense } from 'react';
import { Flame, UserRound } from 'lucide-react';
import { AppProvider, useApp } from './ServicesContext';
import { AuthProvider, useAuth } from './AuthContext';
import { I18nProvider } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { AppShell } from '@ui/components/AppShell';
import { AuthSheet } from '@ui/components/AuthSheet';
import { GuestMergeModal } from '@ui/components/GuestMergeModal';
import { OnboardingModal } from '@ui/components/OnboardingModal';
import { ErrorBoundary } from '@ui/components/ErrorBoundary';

const DashboardScreen = lazy(() =>
  import('@ui/screens/DashboardScreen').then((module) => ({
    default: module.DashboardScreen,
  }))
);
const CourseScreen = lazy(() =>
  import('@ui/screens/CourseScreen').then((module) => ({
    default: module.CourseScreen,
  }))
);
const TextbookScreen = lazy(() =>
  import('@ui/screens/TextbookScreen').then((module) => ({
    default: module.TextbookScreen,
  }))
);
const LibraryScreen = lazy(() =>
  import('@ui/screens/LibraryScreen').then((module) => ({
    default: module.LibraryScreen,
  }))
);
const StudyHubScreen = lazy(() =>
  import('@ui/screens/StudyHubScreen').then((module) => ({
    default: module.StudyHubScreen,
  }))
);
const NmtPrepScreen = lazy(() =>
  import('@ui/screens/NmtPrepScreen').then((module) => ({
    default: module.NmtPrepScreen,
  }))
);
const ImportExportScreen = lazy(() =>
  import('@ui/screens/ImportExportScreen').then((module) => ({
    default: module.ImportExportScreen,
  }))
);
const StatsScreen = lazy(() =>
  import('@ui/screens/StatsScreen').then((module) => ({
    default: module.StatsScreen,
  }))
);
const SettingsScreen = lazy(() =>
  import('@ui/screens/SettingsScreen').then((module) => ({
    default: module.SettingsScreen,
  }))
);
const AccountScreen = lazy(() =>
  import('@ui/screens/AccountScreen').then((module) => ({
    default: module.AccountScreen,
  }))
);

function RoutedScreen() {
  const { route } = useApp();
  switch (route) {
    case 'dashboard':
      return <DashboardScreen />;
    case 'course':
      return <CourseScreen />;
    case 'textbook':
      return <TextbookScreen />;
    case 'library':
      return <LibraryScreen />;
    case 'study':
      return <StudyHubScreen />;
    case 'nmt':
      return <NmtPrepScreen />;
    case 'import-export':
      return <ImportExportScreen />;
    case 'stats':
      return <StatsScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'account':
      return <AccountScreen />;
  }
}

function getSyncLabel(
  syncState: ReturnType<typeof useAuth>['syncState'],
  copy: ReturnType<typeof getPlatformCopy>
): string {
  switch (syncState) {
    case 'synced':
      return copy.sync.synced;
    case 'syncing':
      return copy.sync.syncing;
    case 'offline':
      return copy.sync.offline;
    case 'unverified':
      return copy.sync.unverified;
    case 'error':
      return copy.sync.error;
    default:
      return copy.sync.localOnly;
  }
}

function AppContent() {
  const { settings, streak, setRoute } = useApp();
  const { user, syncState, openAuthSheet } = useAuth();
  const copy = getPlatformCopy(settings.uiLanguage);
  const initial = (user?.displayName || user?.email || 'A').slice(0, 1).toUpperCase();
  const syncLabel = getSyncLabel(syncState, copy);

  const headerActions = (
    <>
      <button
        type="button"
        className={`streak-chip ${streak.currentStreak > 0 ? '' : 'inactive'}`}
        onClick={() => setRoute('stats')}
        aria-label={`${copy.streak.current}: ${streak.currentStreak}`}
      >
        <Flame size={15} />
        <span className="streak-count">{streak.currentStreak}</span>
      </button>
      <button
        type="button"
        className="account-trigger-btn"
        onClick={() => (user ? setRoute('account') : openAuthSheet())}
        aria-label={user ? copy.account.title : copy.auth.signIn}
      >
        {user ? (
          <span className="account-avatar" aria-hidden="true">
            {initial}
          </span>
        ) : (
          <UserRound size={15} />
        )}
        <span className="hide-xs">{user ? (user.displayName || copy.nav.account) : copy.auth.signIn}</span>
        <span className={`sync-indicator-dot ${syncState}`} title={syncLabel} aria-hidden="true" />
      </button>
    </>
  );

  const sidebarFooter = (
    <button
      type="button"
      className="sidebar-sync-btn"
      onClick={() => (user ? setRoute('account') : openAuthSheet())}
    >
      <span className="account-avatar" aria-hidden="true">
        {user ? initial : <UserRound size={14} />}
      </span>
      <span className="sidebar-sync-meta">
        <span className="sidebar-sync-name">
          {user ? (user.displayName || user.email || copy.nav.account) : copy.auth.signIn}
        </span>
        <span className="sidebar-sync-status">
          <span className={`sync-indicator-dot ${syncState}`} aria-hidden="true" />
          <span>{syncLabel}</span>
        </span>
      </span>
    </button>
  );

  return (
    <I18nProvider language={settings.uiLanguage}>
      <AppShell headerActions={headerActions} sidebarFooter={sidebarFooter}>
        <Suspense
          fallback={
            <div className="screen-loading" role="status">
              <span aria-hidden="true" />
            </div>
          }
        >
          <RoutedScreen />
        </Suspense>
      </AppShell>
      <AuthSheet />
      <GuestMergeModal />
      <OnboardingModal />
    </I18nProvider>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
