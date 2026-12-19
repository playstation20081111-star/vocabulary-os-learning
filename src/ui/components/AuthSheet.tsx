import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Mail, X } from 'lucide-react';
import { useAuth, type AuthErrorInfo } from '@app/AuthContext';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import type { UiLanguage } from '@contracts/models';

type AuthTab = 'signin' | 'signup' | 'reset';

export function AuthSheet() {
  const {
    authSheetOpen,
    closeAuthSheet,
    signInWithGoogle,
    signInWithApple,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useAuth();
  const { settings, updateSettings } = useApp();
  const { language } = useI18n();
  const copy = getPlatformCopy(language);

  const [tab, setTab] = useState<AuthTab>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isUnauthorizedDomain, setIsUnauthorizedDomain] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) closeAuthSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authSheetOpen, busy, closeAuthSheet]);

  if (!authSheetOpen) return null;

  const isLoopbackIp =
    typeof window !== 'undefined' && window.location.hostname === '127.0.0.1';
  const localhostUrl =
    typeof window !== 'undefined' && isLoopbackIp
      ? `${window.location.protocol}//localhost${window.location.port ? `:${window.location.port}` : ''}${window.location.pathname}${window.location.search}${window.location.hash}`
      : null;

  const translateAuthError = (err: AuthErrorInfo, provider: 'google' | 'apple' | 'email') => {
    if (err.kind === 'unauthorized_domain') {
      setIsUnauthorizedDomain(true);
      const host = typeof window !== 'undefined' ? window.location.host : '';
      const base = isLoopbackIp
        ? copy.auth.unauthorizedDomainLocalhostHint
        : copy.auth.unauthorizedDomainNotice;
      return host ? `${base} (${host})` : base;
    }
    setIsUnauthorizedDomain(false);
    if (err.kind === 'provider_disabled') {
      if (provider === 'apple') return copy.auth.appleSetupNotice;
      if (provider === 'email') return copy.auth.emailSetupNotice;
      return `${err.code}: ${err.message}`;
    }
    if (err.kind === 'popup_blocked') return copy.auth.popupBlockedNotice;
    if (err.kind === 'invalid_credentials') return copy.auth.invalidCredsNotice;
    if (err.kind === 'email_in_use') return copy.auth.emailInUseNotice;
    if (err.kind === 'weak_password') return copy.auth.weakPasswordNotice;
    if (err.kind === 'network') return copy.auth.networkErrorNotice;
    return copy.auth.unknownErrorNotice;
  };

  async function handleGoogle() {
    setBusy(true);
    setErrorMsg(null);
    setIsUnauthorizedDomain(false);
    setInfoMsg(null);
    const err = await signInWithGoogle();
    if (err) setErrorMsg(translateAuthError(err, 'google'));
    setBusy(false);
  }

  async function handleApple() {
    setBusy(true);
    setErrorMsg(null);
    setIsUnauthorizedDomain(false);
    setInfoMsg(null);
    const err = await signInWithApple();
    if (err) setErrorMsg(translateAuthError(err, 'apple'));
    setBusy(false);
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setIsUnauthorizedDomain(false);
    setInfoMsg(null);
    if (tab === 'signin') {
      const err = await signInWithEmail(email, password);
      if (err) setErrorMsg(translateAuthError(err, 'email'));
    } else if (tab === 'signup') {
      const err = await signUpWithEmail(email, password, displayName);
      if (err) setErrorMsg(translateAuthError(err, 'email'));
    } else {
      const err = await sendPasswordReset(email);
      if (err) setErrorMsg(translateAuthError(err, 'email'));
      else setInfoMsg(copy.auth.resetSent);
    }
    setBusy(false);
  }

  return (
    <div
      className="glass-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) closeAuthSheet();
      }}
    >
      <div className="glass-modal-panel">
        <div className="glass-sheet-header">
          <div>
            <div className="segmented" style={{ marginBottom: 12 }} role="group" aria-label="Language">
              {(['ru', 'uk', 'en'] as UiLanguage[]).map((lang) => (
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
            <h2 id="auth-sheet-title" className="glass-sheet-title">
              {copy.auth.sheetTitle}
            </h2>
            <p className="glass-sheet-sub">{copy.auth.sheetSubtitle}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label={copy.confirm.cancelLabel}
            disabled={busy}
            onClick={closeAuthSheet}
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-provider-stack">
          <button
            type="button"
            className="auth-provider-btn"
            disabled={busy}
            onClick={() => void handleGoogle()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.6-5 6.8-5z"
              />
            </svg>
            <span>{copy.auth.googleButton}</span>
          </button>

          <button
            type="button"
            className="auth-provider-btn apple"
            disabled={busy}
            onClick={() => void handleApple()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
            <span>{copy.auth.appleButton}</span>
          </button>
        </div>

        <div className="auth-divider">{copy.auth.orDivider}</div>

        <div className="segmented" style={{ width: '100%', marginBottom: 12 }} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signin'}
            className={`segmented-btn ${tab === 'signin' ? 'active' : ''}`}
            onClick={() => { setTab('signin'); setErrorMsg(null); setInfoMsg(null); }}
          >
            {copy.auth.emailTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            className={`segmented-btn ${tab === 'signup' ? 'active' : ''}`}
            onClick={() => { setTab('signup'); setErrorMsg(null); setInfoMsg(null); }}
          >
            {copy.auth.signUpTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'reset'}
            className={`segmented-btn ${tab === 'reset' ? 'active' : ''}`}
            onClick={() => { setTab('reset'); setErrorMsg(null); setInfoMsg(null); }}
          >
            {copy.auth.resetTab}
          </button>
        </div>

        <form className="auth-form" onSubmit={(e) => void handleEmailSubmit(e)}>
          {tab === 'signup' && (
            <input
              type="text"
              className="glass-input"
              placeholder={copy.auth.displayNamePlaceholder}
              value={displayName}
              maxLength={80}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          )}
          <input
            type="email"
            className="glass-input"
            placeholder={copy.auth.emailPlaceholder}
            value={email}
            required
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
          />
          {tab !== 'reset' && (
            <input
              type="password"
              className="glass-input"
              placeholder={copy.auth.passwordPlaceholder}
              value={password}
              required
              minLength={6}
              autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {errorMsg && (
            <div className="glass-alert danger" role="alert" style={{ flexDirection: 'column', gap: 10 }}>
              <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{errorMsg}</span>
              </div>
              {isUnauthorizedDomain && localhostUrl && (
                <a className="btn btn-secondary btn-sm" href={localhostUrl} style={{ alignSelf: 'flex-start' }}>
                  {copy.auth.openLocalhostButton}
                </a>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="glass-alert success" role="status">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{infoMsg}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Mail size={16} />
            <span>
              {tab === 'signin'
                ? copy.auth.submitSignIn
                : tab === 'signup'
                ? copy.auth.submitSignUp
                : copy.auth.submitReset}
            </span>
          </button>
        </form>

        <div className="sheet-actions" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={closeAuthSheet}
            style={{ width: '100%' }}
          >
            {copy.auth.continueAsGuest}
          </button>
        </div>

        <p className="liquid-toggle-hint" style={{ marginTop: 12, textAlign: 'center' }}>
          {copy.auth.iosRedirectNote}
        </p>
      </div>
    </div>
  );
}
