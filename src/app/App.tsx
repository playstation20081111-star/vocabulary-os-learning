import { lazy, Suspense } from 'react';
import { AppProvider, useApp } from './ServicesContext';
import { I18nProvider } from '@ui/i18n';
import { AppShell } from '@ui/components/AppShell';

const DashboardScreen = lazy(() =>
  import('@ui/screens/DashboardScreen').then((module) => ({
    default: module.DashboardScreen,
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

function RoutedScreen() {
  const { route } = useApp();
  switch (route) {
    case 'dashboard':
      return <DashboardScreen />;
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
