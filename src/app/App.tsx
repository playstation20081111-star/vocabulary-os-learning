import { lazy, Suspense } from 'react';
import { AppProvider, useApp } from './ServicesContext';
import { I18nProvider } from '@ui/i18n';
import { AppShell } from '@ui/components/AppShell';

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
  import('@ui/screens/AccountScreen').then(module => ({ default: module.AccountScreen }))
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

function AppContent() {
  const { settings } = useApp();
  return (
    <I18nProvider language={settings.uiLanguage}>
      <AppShell>
        <Suspense fallback={<div className="screen-loading" role="status"><span aria-hidden="true" /></div>}>
          <RoutedScreen />
        </Suspense>
      </AppShell>
    </I18nProvider>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
