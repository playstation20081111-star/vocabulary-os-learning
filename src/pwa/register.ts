import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaStatus {
  isOffline: boolean;
  isIos: boolean;
  isStandalone: boolean;
  canInstallPrompt: boolean;
  needRefresh: boolean;
  offlineReady: boolean;
  storagePersisted: boolean | null;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  applyUpdate: () => Promise<void>;
  dismissRefresh: () => void;
  requestPersistence: () => Promise<boolean>;
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleMobile = /iPhone|iPad|iPod/i.test(ua);
  const isIpadOsDesktopUa =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isAppleMobile || isIpadOsDesktopUa;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(nav.standalone) ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

let swUpdater: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swInitialized = false;

export function usePwaStatus(): PwaStatus {
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(detectStandalone);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    if (navigator.storage?.persisted) {
      navigator.storage
        .persisted()
        .then((persisted) => setStoragePersisted(persisted))
        .catch(() => setStoragePersisted(null));
    }

    if (!swInitialized && import.meta.env.PROD) {
      swInitialized = true;
      swUpdater = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
      });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return 'unavailable' as const;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
    return result.outcome;
  }, [deferredPrompt]);

  const applyUpdate = useCallback(async () => {
    if (swUpdater) {
      await swUpdater(true);
    }
  }, []);

  const dismissRefresh = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  const requestPersistence = useCallback(async () => {
    if (!navigator.storage?.persist) return false;
    try {
      const granted = await navigator.storage.persist();
      setStoragePersisted(granted);
      return granted;
    } catch {
      return false;
    }
  }, []);

  return {
    isOffline,
    isIos: detectIos(),
    isStandalone,
    canInstallPrompt: deferredPrompt !== null,
    needRefresh,
    offlineReady,
    storagePersisted,
    promptInstall,
    applyUpdate,
    dismissRefresh,
    requestPersistence,
  };
}
