import { I18nProvider } from '@ui/i18n';
import { AppProvider, useApp } from './ServicesContext';
import { AuthProvider } from './AuthContext';

function AppRoot() {
  const { settings } = useApp();

  return (
    <I18nProvider language={settings.uiLanguage}>
      <main>
        <h1>AURA ENGLISH</h1>
        <p>Core app is running. UI layer has been removed and is ready to rebuild from scratch.</p>
      </main>
    </I18nProvider>
  );
}

export function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <AppRoot />
      </AuthProvider>
    </AppProvider>
  );
}
