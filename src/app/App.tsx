import { AppProvider, useApp } from './ServicesContext';
import { I18nProvider } from '@ui/i18n';
import { AppShell } from '@ui/components/AppShell';
import { DashboardScreen } from '@ui/screens/DashboardScreen';
import { LibraryScreen } from '@ui/screens/LibraryScreen';
import { StudyHubScreen } from '@ui/screens/StudyHubScreen';
import { NmtPrepScreen } from '@ui/screens/NmtPrepScreen';
import { ImportExportScreen } from '@ui/screens/ImportExportScreen';
import { StatsScreen } from '@ui/screens/StatsScreen';
import { SettingsScreen } from '@ui/screens/SettingsScreen';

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
        <RoutedScreen />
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
