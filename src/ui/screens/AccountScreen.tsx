import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  LogOut,
  RefreshCw,
  Settings,
  UserRound,
} from 'lucide-react';
import { getLocalProfile, saveLocalProfile } from '@app/course-progress';
import { useApp } from '@app/ServicesContext';
import { useAuth } from '@app/AuthContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';
import { ConfirmSheet } from '@ui/components/ConfirmSheet';

export function AccountScreen() {
  const { language } = useI18n();
  const { setRoute, streak, dataVersion, refreshData } = useApp();
  const {
    user,
    syncState,
    lastSyncedAt,
    syncError,
    openAuthSheet,
    syncNow,
    signOut,
    resendVerificationEmail,
    refreshAuthUser,
  } = useAuth();
  const copy = getPlatformCopy(language);

  const [name, setName] = useState('');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void getLocalProfile()
      .then((profile) => {
        if (active) {
          setName(profile?.name ?? '');
          setReady(true);
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  async function saveProfile() {
    try {
      await saveLocalProfile({ id: 'local', name });
      setStatus('saved');
      refreshData();
    } catch {
      setStatus('error');
    }
  }

  const syncStatusText =
    syncState === 'synced'
      ? copy.sync.synced
      : syncState === 'syncing'
      ? copy.sync.syncing
      : syncState === 'offline'
      ? copy.sync.offline
      : syncState === 'unverified'
      ? copy.sync.unverified
      : syncState === 'error'
      ? copy.sync.error
      : copy.sync.localOnly;

  const providerLabel = user?.providerData
    .map((p) =>
      p.providerId === 'google.com'
        ? 'Google / Gmail'
        : p.providerId === 'apple.com'
        ? 'Apple'
        : 'Email'
    )
    .join(' · ');

  return (
    <div className="stack account-screen" style={{ gap: 20 }}>
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{copy.account.title}</h1>
          <p className="page-subtitle">{copy.account.subtitle}</p>
        </div>
      </header>

      {/* Apple ID style centered profile card */}
      <section className="lg-hero-spotlight lg-enter lg-enter-1" style={{ textAlign: 'center', justifyItems: 'center' }}>
        {!user ? (
          <>
            <span className="lg-icon-badge lg-icon-lg blue" style={{ width: 68, height: 68, borderRadius: '50%' }}>
              <UserRound size={30} />
            </span>
            <div className="stack" style={{ gap: 4, maxWidth: 460 }}>
              <h2 className="lg-hero-title" style={{ fontSize: '1.45rem' }}>
                {copy.account.signInPromptTitle}
              </h2>
              <p className="lg-hero-desc">{copy.account.signInPromptBody}</p>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={openAuthSheet}>
                {copy.auth.signIn} / {copy.auth.signUp}
              </button>
              <span className="meta-inline">
                <CloudOff size={15} />
                <span>{syncStatusText}</span>
              </span>
            </div>
          </>
        ) : (
          <>
            <span className="account-avatar" style={{ width: 72, height: 72, fontSize: '1.85rem' }}>
              {(user.displayName || user.email || 'A').slice(0, 1).toUpperCase()}
            </span>
            <div className="stack" style={{ gap: 4 }}>
              <h2 className="lg-hero-title" style={{ fontSize: '1.5rem' }}>
                {user.displayName || user.email || copy.nav.account}
              </h2>
              <div className="meta-inline" style={{ justifyContent: 'center' }}>
                {user.email && <span>{user.email}</span>}
                {providerLabel && <span>· {providerLabel}</span>}
              </div>
            </div>

            {!user.emailVerified && (
              <div className="glass-alert warning" role="alert" style={{ flexDirection: 'column', gap: 10, textAlign: 'left', width: '100%' }}>
                <div className="row" style={{ gap: 8 }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{copy.auth.verifyEmailBanner}</span>
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      await resendVerificationEmail();
                      setVerificationSent(true);
                    }}
                  >
                    {copy.auth.resendVerification}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void refreshAuthUser()}
                  >
                    {copy.auth.iAlreadyVerified}
                  </button>
                  {verificationSent && (
                    <span className="meta-inline" style={{ color: 'var(--status-success)' }}>
                      {copy.auth.verificationSent}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="row" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={syncState === 'syncing' || syncState === 'offline' || !user.emailVerified}
                onClick={() => void syncNow()}
              >
                <RefreshCw size={14} />
                <span>{syncState === 'error' ? copy.sync.retry : copy.sync.syncNow}</span>
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setSignOutOpen(true)}
              >
                <LogOut size={15} />
                <span>{copy.auth.signOut}</span>
              </button>
            </div>
          </>
        )}
      </section>

      {/* Honest Cloud Sync Inset Row */}
      {user && (
        <section className="lg-inset-group lg-enter lg-enter-2">
          <div className="lg-inset-row" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div className="lg-row-lead">
              <span
                className={`lg-icon-badge lg-icon-sm ${
                  syncState === 'synced' ? 'emerald' : syncState === 'offline' || syncState === 'unverified' ? 'amber' : 'blue'
                }`}
              >
                {syncState === 'synced' ? (
                  <CheckCircle2 size={16} />
                ) : syncState === 'offline' || syncState === 'unverified' ? (
                  <CloudOff size={16} />
                ) : (
                  <Cloud size={16} />
                )}
              </span>
              <div className="lg-row-text">
                <span className="lg-row-title">{syncStatusText}</span>
                <span className="lg-row-sub">
                  {copy.sync.lastSynced}:{' '}
                  {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : copy.sync.neverSynced}
                </span>
                {syncError && (
                  <span className="lg-row-sub" style={{ color: 'var(--status-danger)' }}>
                    {syncError}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="lg-inset-row">
            <span className="lg-row-sub">
              {syncState === 'offline' ? copy.sync.offlineHint : copy.sync.cloudConnectedHint}
            </span>
          </div>
        </section>
      )}

      {/* Quick Navigation Inset Group */}
      <section className="lg-inset-group lg-enter lg-enter-2">
        <button
          type="button"
          className="lg-inset-row lg-inset-row-btn"
          onClick={() => setRoute('stats')}
        >
          <span className="lg-row-lead">
            <span className="lg-icon-badge lg-icon-sm amber">
              <Flame size={16} />
            </span>
            <span className="lg-row-text">
              <span className="lg-row-title tabular-nums">
                {copy.streak.current}: {streak.currentStreak} {copy.streak.daysShort}
              </span>
              <span className="lg-row-sub">
                {copy.streak.longest}: {streak.longestStreak} {copy.streak.daysShort} ·{' '}
                {copy.streak.activeDaysTotal}: {streak.activeDatesCount}
              </span>
            </span>
          </span>
          <BarChart3 size={17} className="lg-chevron" />
        </button>

        <button
          type="button"
          className="lg-inset-row lg-inset-row-btn"
          onClick={() => setRoute('settings')}
        >
          <span className="lg-row-lead">
            <span className="lg-icon-badge lg-icon-sm slate">
              <Settings size={16} />
            </span>
            <span className="lg-row-title">{copy.account.openSettings}</span>
          </span>
        </button>
      </section>

      {/* Local Profile Inset Form */}
      <section className="lg-enter lg-enter-3">
        <h2 className="lg-section-label">{copy.account.localProfileTitle}</h2>
        <form
          className="card stack"
          style={{ gap: 12 }}
          onSubmit={(event) => {
            event.preventDefault();
            void saveProfile();
          }}
        >
          <p className="liquid-toggle-hint" style={{ margin: 0 }}>
            {copy.account.localProfileHint}
          </p>
          <label className="field-group">
            <span className="field-label">{copy.account.localNameLabel}</span>
            <input
              className="glass-input"
              maxLength={60}
              value={name}
              disabled={!ready}
              onChange={(event) => {
                setName(event.target.value);
                setStatus(null);
              }}
            />
          </label>
          <div className="row" style={{ gap: 10 }}>
            <button className="btn btn-primary btn-sm" disabled={!ready} type="submit">
              {language === 'ru' ? 'Сохранить' : language === 'uk' ? 'Зберегти' : 'Save'}
            </button>
            {status && (
              <span className="meta-inline" role={status === 'error' ? 'alert' : 'status'}>
                {status === 'saved'
                  ? language === 'ru' ? 'Сохранено' : language === 'uk' ? 'Збережено' : 'Saved'
                  : language === 'ru' ? 'Ошибка сохранения' : language === 'uk' ? 'Помилка збереження' : 'Error'}
              </span>
            )}
          </div>
        </form>
      </section>

      <ConfirmSheet
        open={signOutOpen}
        title={copy.account.signOutConfirmTitle}
        description={
          syncState === 'syncing' || syncState === 'error'
            ? `${copy.account.unsyncedWarning} ${copy.account.signOutConfirmBody}`
            : copy.account.signOutConfirmBody
        }
        confirmLabel={copy.auth.signOut}
        cancelLabel={copy.confirm.cancelLabel}
        tone="danger"
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          void signOut();
        }}
      />
    </div>
  );
}
