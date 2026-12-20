import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { SyncState } from '@contracts/models';
import { auth } from './firebase';
import {
  buildMergePreview,
  hasMeaningfulLocalData,
  mergeUserDataSnapshots,
  type MergePreview,
  type UserDataSnapshot,
} from './cloud-merge';
import {
  fetchRemoteSnapshot,
  getMergedUids,
  markUidMerged,
  pushSnapshotToCloud,
  readLocalSnapshot,
  writeLocalSnapshot,
} from './cloud-sync';
import { useApp } from './ServicesContext';

const WELCOME_AUTH_DISMISSED_KEY = 'aura.auth.welcome.dismissed.v1';

function markWelcomeAuthDismissed(): void {
  try {
    window.localStorage.setItem(WELCOME_AUTH_DISMISSED_KEY, '1');
  } catch {
    // Authentication still works when persistent browser storage is unavailable.
  }
}

export interface AuthErrorInfo {
  code: string;
  message: string;
  kind:
    | 'provider_disabled'
    | 'unauthorized_domain'
    | 'popup_blocked'
    | 'invalid_credentials'
    | 'email_in_use'
    | 'weak_password'
    | 'network'
    | 'unknown';
}

export interface PendingGuestMerge {
  user: User;
  local: UserDataSnapshot;
  remote: UserDataSnapshot;
  preview: MergePreview;
}

export interface MergeSummaryReport {
  mergedAt: string;
  totalEntries: number;
  totalDecks: number;
  totalCourseUnits: number;
  duplicatesPrevented: number;
  streakDays: number;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  isGuest: boolean;
  syncState: SyncState;
  lastSyncedAt: string | null;
  syncError: string | null;
  authSheetOpen: boolean;
  openAuthSheet: () => void;
  closeAuthSheet: () => void;
  pendingGuestMerge: PendingGuestMerge | null;
  lastMergeReport: MergeSummaryReport | null;
  clearMergeReport: () => void;
  signInWithGoogle: () => Promise<AuthErrorInfo | null>;
  signInWithApple: () => Promise<AuthErrorInfo | null>;
  signInWithEmail: (email: string, password: string) => Promise<AuthErrorInfo | null>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<AuthErrorInfo | null>;
  sendPasswordReset: (email: string) => Promise<AuthErrorInfo | null>;
  resendVerificationEmail: () => Promise<AuthErrorInfo | null>;
  refreshAuthUser: () => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  confirmGuestMerge: () => Promise<void>;
  keepRemoteOnly: () => Promise<void>;
  cancelGuestMerge: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(error: unknown): AuthErrorInfo {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : 'auth/unknown';
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (code === 'auth/unauthorized-domain') {
    return { code, message: rawMessage, kind: 'unauthorized_domain' };
  }
  if (
    code === 'auth/operation-not-allowed' ||
    (code === 'auth/invalid-credential' && rawMessage.includes('apple'))
  ) {
    return { code, message: rawMessage, kind: 'provider_disabled' };
  }
  if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return { code, message: rawMessage, kind: 'popup_blocked' };
  }
  if (code === 'auth/email-already-in-use') {
    return { code, message: rawMessage, kind: 'email_in_use' };
  }
  if (code === 'auth/weak-password') {
    return { code, message: rawMessage, kind: 'weak_password' };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return { code, message: rawMessage, kind: 'invalid_credentials' };
  }
  if (code === 'auth/network-request-failed') {
    return { code, message: rawMessage, kind: 'network' };
  }
  return { code, message: rawMessage, kind: 'unknown' };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { services, storageReady, dataVersion, refreshData, pwa } = useApp();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [pendingGuestMerge, setPendingGuestMerge] = useState<PendingGuestMerge | null>(null);
  const [lastMergeReport, setLastMergeReport] = useState<MergeSummaryReport | null>(null);

  const syncingRef = useRef(false);
  const initialHydratedUidRef = useRef<string | null>(null);
  const skipNextAutoSyncRef = useRef(false);

  const runInitialSyncForUser = useCallback(
    async (activeUser: User) => {
      if (!services.storage || !storageReady) return;
      if (pwa.isOffline) {
        setSyncState('offline');
        return;
      }
      if (!activeUser.emailVerified) {
        setSyncState('unverified');
        return;
      }
      if (syncingRef.current) return;
      syncingRef.current = true;
      setSyncState('syncing');
      setSyncError(null);

      try {
        const [localSnap, remoteResult] = await Promise.all([
          readLocalSnapshot(services.storage),
          fetchRemoteSnapshot(activeUser.uid),
        ]);

        const alreadyMerged = getMergedUids().includes(activeUser.uid);
        const localHasData = hasMeaningfulLocalData(localSnap);

        if (!remoteResult.exists || !remoteResult.snapshot) {
          // Brand-new cloud account: upload local guest data seamlessly and mark merged
          const mergedSnap: UserDataSnapshot = {
            ...localSnap,
            displayName: localSnap.displayName || activeUser.displayName || '',
          };
          await pushSnapshotToCloud(activeUser, mergedSnap);
          markUidMerged(activeUser.uid);
          setLastSyncedAt(new Date().toISOString());
          setSyncState('synced');
          if (localHasData) {
            setLastMergeReport({
              mergedAt: new Date().toISOString(),
              totalEntries: mergedSnap.entries.length,
              totalDecks: mergedSnap.decks.length,
              totalCourseUnits: mergedSnap.courseCompleted.length,
              duplicatesPrevented: 0,
              streakDays: mergedSnap.streak.currentStreak,
            });
          }
          return;
        }

        const remoteSnap = remoteResult.snapshot;
        if (!alreadyMerged && localHasData) {
          // Show explicit confirmation dialog comparing local vs cloud counts before merging!
          const preview = buildMergePreview(localSnap, remoteSnap);
          setPendingGuestMerge({
            user: activeUser,
            local: localSnap,
            remote: remoteSnap,
            preview,
          });
          setSyncState('local');
          return;
        }

        // Standard safe merge & hydrate (e.g. returning user across devices)
        const { merged } = mergeUserDataSnapshots(localSnap, remoteSnap);
        skipNextAutoSyncRef.current = true;
        await writeLocalSnapshot(services.storage, merged);
        await pushSnapshotToCloud(activeUser, merged);
        markUidMerged(activeUser.uid);
        refreshData();
        setLastSyncedAt(new Date().toISOString());
        setSyncState('synced');
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        setSyncError(msg);
        setSyncState('error');
      } finally {
        syncingRef.current = false;
      }
    },
    [services.storage, storageReady, pwa.isOffline, refreshData]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        initialHydratedUidRef.current = null;
        setPendingGuestMerge(null);
        setSyncState(pwa.isOffline ? 'offline' : 'local');
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, [pwa.isOffline]);

  useEffect(() => {
    if (!authReady || !storageReady || !user) return;
    if (initialHydratedUidRef.current === user.uid) return;
    initialHydratedUidRef.current = user.uid;
    void runInitialSyncForUser(user);
  }, [authReady, storageReady, user, runInitialSyncForUser]);

  const syncNow = useCallback(async () => {
    if (!user || !services.storage || !storageReady) return;
    if (pwa.isOffline) {
      setSyncState('offline');
      return;
    }
    if (!user.emailVerified) {
      setSyncState('unverified');
      return;
    }
    if (pendingGuestMerge) return;
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncState('syncing');
    setSyncError(null);
    try {
      const localSnap = await readLocalSnapshot(services.storage);
      const remoteResult = await fetchRemoteSnapshot(user.uid);
      const toPush =
        remoteResult.exists && remoteResult.snapshot
          ? mergeUserDataSnapshots(localSnap, remoteResult.snapshot).merged
          : localSnap;
      if (remoteResult.exists && remoteResult.snapshot) {
        skipNextAutoSyncRef.current = true;
        await writeLocalSnapshot(services.storage, toPush);
        refreshData();
      }
      await pushSnapshotToCloud(user, toPush);
      setLastSyncedAt(new Date().toISOString());
      setSyncState('synced');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      setSyncError(msg);
      setSyncState('error');
    } finally {
      syncingRef.current = false;
    }
  }, [user, services.storage, storageReady, pwa.isOffline, pendingGuestMerge, refreshData]);

  // Debounced auto-push on meaningful local data changes when signed in, verified, and online
  useEffect(() => {
    if (!authReady || !storageReady || !user || !user.emailVerified || pwa.isOffline) return;
    if (pendingGuestMerge) return;
    if (initialHydratedUidRef.current !== user.uid) return;
    if (dataVersion <= 1) return;
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (!services.storage || syncingRef.current) return;
      syncingRef.current = true;
      setSyncState('syncing');
      void readLocalSnapshot(services.storage)
        .then((snap) => pushSnapshotToCloud(user, snap))
        .then(() => {
          setLastSyncedAt(new Date().toISOString());
          setSyncState('synced');
          setSyncError(null);
        })
        .catch((error) => {
          setSyncError(error instanceof Error ? error.message : String(error));
          setSyncState('error');
        })
        .finally(() => {
          syncingRef.current = false;
        });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [authReady, storageReady, user, pwa.isOffline, dataVersion, pendingGuestMerge, services.storage]);

  // Update offline status reactively and auto-sync when reconnecting online
  const wasOfflineRef = useRef(pwa.isOffline);
  useEffect(() => {
    const wasOffline = wasOfflineRef.current;
    wasOfflineRef.current = pwa.isOffline;

    if (pwa.isOffline) {
      setSyncState('offline');
      return;
    }
    if (user) {
      if (!user.emailVerified) {
        setSyncState('unverified');
      } else if (wasOffline || syncState === 'offline') {
        if (storageReady && !pendingGuestMerge) {
          void syncNow();
        } else {
          setSyncState('local');
        }
      }
    } else {
      setSyncState('local');
    }
  }, [pwa.isOffline, user, syncState, storageReady, pendingGuestMerge, syncNow]);

  const confirmGuestMerge = useCallback(async () => {
    if (!pendingGuestMerge || !services.storage) return;
    const { user: targetUser, local, remote } = pendingGuestMerge;
    setSyncState('syncing');
    setSyncError(null);
    try {
      const { merged, duplicatesPrevented } = mergeUserDataSnapshots(local, remote);
      skipNextAutoSyncRef.current = true;
      await writeLocalSnapshot(services.storage, merged);
      await pushSnapshotToCloud(targetUser, merged);
      markUidMerged(targetUser.uid);
      setPendingGuestMerge(null);
      setLastSyncedAt(new Date().toISOString());
      setSyncState('synced');
      setLastMergeReport({
        mergedAt: new Date().toISOString(),
        totalEntries: merged.entries.length,
        totalDecks: merged.decks.length,
        totalCourseUnits: merged.courseCompleted.length,
        duplicatesPrevented,
        streakDays: merged.streak.currentStreak,
      });
      refreshData();
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : String(error));
      setSyncState('error');
    }
  }, [pendingGuestMerge, services.storage, refreshData]);

  const keepRemoteOnly = useCallback(async () => {
    if (!pendingGuestMerge || !services.storage) return;
    const { user: targetUser, remote } = pendingGuestMerge;
    setSyncState('syncing');
    setSyncError(null);
    try {
      skipNextAutoSyncRef.current = true;
      await writeLocalSnapshot(services.storage, remote);
      markUidMerged(targetUser.uid);
      setPendingGuestMerge(null);
      setLastSyncedAt(new Date().toISOString());
      setSyncState('synced');
      refreshData();
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : String(error));
      setSyncState('error');
    }
  }, [pendingGuestMerge, services.storage, refreshData]);

  const cancelGuestMerge = useCallback(async () => {
    setPendingGuestMerge(null);
    initialHydratedUidRef.current = null;
    await firebaseSignOut(auth);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthErrorInfo | null> => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      markWelcomeAuthDismissed();
      setAuthSheetOpen(false);
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    }
  }, []);

  const signInWithApple = useCallback(async (): Promise<AuthErrorInfo | null> => {
    try {
      const provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
      await signInWithPopup(auth, provider);
      markWelcomeAuthDismissed();
      setAuthSheetOpen(false);
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthErrorInfo | null> => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        markWelcomeAuthDismissed();
        setAuthSheetOpen(false);
        return null;
      } catch (error) {
        return mapFirebaseAuthError(error);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<AuthErrorInfo | null> => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification resend remains available inside Account screen
        }
        markWelcomeAuthDismissed();
        setAuthSheetOpen(false);
        return null;
      } catch (error) {
        return mapFirebaseAuthError(error);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthErrorInfo | null> => {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return null;
      } catch (error) {
        return mapFirebaseAuthError(error);
      }
    },
    []
  );

  const resendVerificationEmail = useCallback(async (): Promise<AuthErrorInfo | null> => {
    if (!auth.currentUser) return null;
    try {
      await sendEmailVerification(auth.currentUser);
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    const updated = auth.currentUser;
    setUser(updated);
    if (updated.emailVerified) {
      initialHydratedUidRef.current = updated.uid;
      await runInitialSyncForUser(updated);
    }
  }, [runInitialSyncForUser]);

  const signOut = useCallback(async () => {
    setPendingGuestMerge(null);
    initialHydratedUidRef.current = null;
    await firebaseSignOut(auth);
  }, []);

  const openAuthSheet = useCallback(() => setAuthSheetOpen(true), []);
  const closeAuthSheet = useCallback(() => {
    markWelcomeAuthDismissed();
    setAuthSheetOpen(false);
  }, []);
  const clearMergeReport = useCallback(() => setLastMergeReport(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      user,
      isGuest: !user,
      syncState,
      lastSyncedAt,
      syncError,
      authSheetOpen,
      openAuthSheet,
      closeAuthSheet,
      pendingGuestMerge,
      lastMergeReport,
      clearMergeReport,
      signInWithGoogle,
      signInWithApple,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshAuthUser,
      signOut,
      syncNow,
      confirmGuestMerge,
      keepRemoteOnly,
      cancelGuestMerge,
    }),
    [
      authReady,
      user,
      syncState,
      lastSyncedAt,
      syncError,
      authSheetOpen,
      openAuthSheet,
      closeAuthSheet,
      pendingGuestMerge,
      lastMergeReport,
      clearMergeReport,
      signInWithGoogle,
      signInWithApple,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshAuthUser,
      signOut,
      syncNow,
      confirmGuestMerge,
      keepRemoteOnly,
      cancelGuestMerge,
    ]
  );

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
