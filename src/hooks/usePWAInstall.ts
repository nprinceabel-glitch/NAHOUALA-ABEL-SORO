import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Global singleton capture BEFORE React mounts so early browser `beforeinstallprompt` events are NEVER missed
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
let globalListenersBound = false;
const promptSubscribers = new Set<() => void>();

function notifySubscribers() {
  promptSubscribers.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber error
    }
  });
}

export function initGlobalPWAInstallCapture(): void {
  if (typeof window === 'undefined' || globalListenersBound) return;
  globalListenersBound = true;

  const checkStandalone = () => {
    globalIsInstalled =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://');
  };
  checkStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    notifySubscribers();
  });

  try {
    window.matchMedia('(display-mode: standalone)').addEventListener('change', () => {
      checkStandalone();
      notifySubscribers();
    });
  } catch {
    // older browsers ignore
  }
}

// Initialize immediately on module import
initGlobalPWAInstallCapture();

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => globalIsInstalled);
  const [isEmbeddedInIframe, setIsEmbeddedInIframe] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isWindows, setIsWindows] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    initGlobalPWAInstallCapture();

    const syncFromGlobal = () => {
      setDeferredPrompt(globalDeferredPrompt);
      const standaloneNow =
        globalIsInstalled ||
        window.matchMedia?.('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
        document.referrer.includes('android-app://');
      setIsInstalled(standaloneNow);
    };

    syncFromGlobal();
    promptSubscribers.add(syncFromGlobal);

    try {
      setIsEmbeddedInIframe(window.self !== window.top);
    } catch {
      setIsEmbeddedInIframe(true);
    }

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAndroidDevice = /android/.test(userAgent);
    const isIOSDevice =
      /iphone|ipad|ipod/.test(userAgent) ||
      (typeof navigator !== 'undefined' &&
        ((navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
          /ipad/.test(userAgent)));

    const isDesktopDevice = !isAndroidDevice && !isIOSDevice;
    const isWin = /windows|win32|win64/.test(userAgent);
    const isAppleMac = /macintosh|mac os x/.test(userAgent) && !isIOSDevice;

    setIsAndroid(isAndroidDevice);
    setIsIOS(isIOSDevice);
    setIsDesktop(isDesktopDevice);
    setIsWindows(isWin);
    setIsMac(isAppleMac);

    return () => {
      promptSubscribers.delete(syncFromGlobal);
    };
  }, []);

  const install = async () => {
    const promptToUse = deferredPrompt || globalDeferredPrompt;
    if (!promptToUse) return false;
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      if (outcome === 'accepted') {
        globalIsInstalled = true;
        globalDeferredPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
        notifySubscribers();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const downloadDesktopShortcut = (targetUrl?: string, appTitle: string = 'GES-E-PRO Gestion Église') => {
    const url = targetUrl || (typeof window !== 'undefined' ? window.location.href : '');
    const shortcutContent = `[InternetShortcut]\r\nURL=${url}\r\nIconIndex=0\r\nHotKey=0\r\n[{000214A0-0000-0000-C000-000000000046}]\r\nProp3=19,0\r\n`;

    const blob = new Blob([shortcutContent], { type: 'application/x-mswinurl;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${appTitle}.url`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isEmbeddedInIframe,
    isAndroid,
    isIOS,
    isDesktop,
    isWindows,
    isMac,
    install,
    downloadDesktopShortcut,
  };
}
