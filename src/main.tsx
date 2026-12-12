import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {registerSW} from 'virtual:pwa-register';
import {ThemeService} from './services/themeService';
import { I18nProvider } from './lib/i18n';
import { appUpdateService } from './services/appUpdateService';
import { initGlobalPWAInstallCapture } from './hooks/usePWAInstall';
import { AppErrorBoundary } from './components/AppErrorBoundary';

try {
  initGlobalPWAInstallCapture();
} catch {
  // Ignore non-critical PWA capture errors in restricted iframes
}

// Remove temporary update cache-buster query param after reload
if (typeof window !== 'undefined' && window.location.search.includes('_u=')) {
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('_u');
    window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  } catch {
    // ignore URL error
  }
}

// Recover cleanly if a stale cached HTML tries to import a replaced asset bundle
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      const key = 'ges_preload_recover_ts';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem(key, String(Date.now()));
        appUpdateService.applyUpdateAndReload(true);
      }
    } catch {
      appUpdateService.applyUpdateAndReload(true);
    }
  });
}

// Initialize Theme on startup
try {
  ThemeService.init();
} catch {
  // Ignore storage restrictions on initial boot
}

if (import.meta.env.DEV) {
  // In Vite development mode, proactively unregister any stale Service Workers & dev caches
  // so HMR/prebundled React chunks never mismatch cached index.html
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)))
      )
      .catch(() => {});
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('workbox-') || name.startsWith('ges-nav-shell'))
            .map((name) => caches.delete(name).catch(() => false))
        )
      )
      .catch(() => {});
  }
} else {
  // Production: Register PWA service worker with non-disruptive update detection
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      appUpdateService.setRegistration(registration);
      if (registration) {
        registration.update().catch(() => {});
      }
    },
    onRegisterError(error) {
      console.warn('[PWA] Service Worker registration warning:', error);
      appUpdateService.recordDiagnosticError(
        error instanceof Error ? error.message : 'Service Worker non disponible sur ce navigateur'
      );
    },
    onOfflineReady() {
      console.info('Application GES-E-PRO prête pour un fonctionnement 100% hors-ligne.');
    },
    onNeedRefresh() {
      console.info('Nouvelle mise à jour disponible.');
      appUpdateService.notifyNeedRefresh();
    },
  });

  appUpdateService.setUpdateSWCallback(updateSW);
  appUpdateService.startAutoMonitoring();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
