export interface ServerVersionPayload {
  version: string;
  buildId: string;
  builtAt: string;
  serverBootId?: string;
  env?: 'production' | 'development';
}

export interface AppUpdateState {
  currentVersion: string;
  currentBuildId: string;
  latestVersion: string;
  latestBuildId: string;
  builtAt?: string;
  updateAvailable: boolean;
  needsServiceWorkerRefresh: boolean;
  isChecking: boolean;
  isApplying: boolean;
  lastCheckedAt: Date | null;
  lastError?: string | null;
  swStatus?: 'active' | 'waiting' | 'installing' | 'none' | 'unsupported';
  serverEnv?: 'production' | 'development';
}

const RELOAD_TARGET_KEY = 'ges_sw_reload_target_v1';
const RELOAD_TS_KEY = 'ges_sw_reload_ts_v1';
const SEEN_BOOT_KEY = 'ges_last_seen_boot_id_v1';

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);

    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

class AppUpdateServiceManager {
  private updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
  private registration: ServiceWorkerRegistration | null = null;
  private initialBootId: string | null = null;
  private controllerListenerAttached = false;
  private lifecycleListenersAttached = false;
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private isApplyingNow = false;

  private state: AppUpdateState = {
    currentVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
    currentBuildId: typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '2.7.2-local',
    latestVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.7.2',
    latestBuildId: typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '2.7.2-local',
    updateAvailable: false,
    needsServiceWorkerRefresh: false,
    isChecking: false,
    isApplying: false,
    lastCheckedAt: null,
    lastError: null,
    swStatus: typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'none' : 'unsupported',
  };

  public getState(): AppUpdateState {
    return { ...this.state };
  }

  public setUpdateSWCallback(fn: (reloadPage?: boolean) => Promise<void>): void {
    this.updateSWFn = fn;
  }

  public recordDiagnosticError(message: string): void {
    this.state = {
      ...this.state,
      lastError: message,
      swStatus: 'unsupported',
    };
    this.emitUpdateStatus();
  }

  public setRegistration(reg: ServiceWorkerRegistration | undefined): void {
    if (!reg) return;
    this.registration = reg;
    this.attachControllerChangeListener();
    this.updateSwStatusFromRegistration(reg);

    // Listen for a new installing worker
    reg.addEventListener('updatefound', () => {
      this.updateSwStatusFromRegistration(reg);
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        this.updateSwStatusFromRegistration(reg);
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
        }
      });
    });

    // Check immediately if a worker is already waiting
    if (reg.waiting && navigator.serviceWorker.controller) {
      this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
    }
  }

  private updateSwStatusFromRegistration(reg?: ServiceWorkerRegistration | null): void {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      this.state.swStatus = 'unsupported';
      return;
    }
    if (!reg) {
      this.state.swStatus = navigator.serviceWorker.controller ? 'active' : 'none';
      return;
    }
    if (reg.waiting) this.state.swStatus = 'waiting';
    else if (reg.installing) this.state.swStatus = 'installing';
    else if (reg.active || navigator.serviceWorker.controller) this.state.swStatus = 'active';
    else this.state.swStatus = 'none';
  }

  public notifyNeedRefresh(): void {
    this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
  }

  public startAutoMonitoring(): void {
    if (typeof window === 'undefined' || this.lifecycleListenersAttached) return;
    this.lifecycleListenersAttached = true;

    this.attachControllerChangeListener();

    // Initial version check right after mount (surfaces update banner without hijacking boot navigation)
    setTimeout(() => {
      this.checkForUpdates(false, false);
    }, 1500);

    // Check whenever installed PWA returns from background / gains focus / reconnects
    const onResume = () => {
      if (document.visibilityState === 'visible') {
        this.checkForUpdates(false, false);
      }
    };

    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', () => this.checkForUpdates(false, false));
    window.addEventListener('online', () => this.checkForUpdates(false, false));

    // Periodic check every 60 seconds while online and visible
    if (this.checkInterval) clearInterval(this.checkInterval);
    this.checkInterval = setInterval(() => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        this.checkForUpdates(false, false);
      }
    }, 60_000);
  }

  private attachControllerChangeListener(): void {
    if (
      typeof navigator === 'undefined' ||
      !('serviceWorker' in navigator) ||
      this.controllerListenerAttached
    ) {
      return;
    }
    this.controllerListenerAttached = true;

    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      // Notify UI that a new service worker is active instead of forcing an unprompted page reload
      if (!this.isApplyingNow) {
        this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
      }
    });

    navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
      if (event.data?.type === 'GES_SW_ACTIVATED') {
        if (!this.isApplyingNow) {
          this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
        }
      }
    });
  }

  private navigateFresh(): void {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('_u', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  }

  public handleServerVersionHint(serverInfo?: ServerVersionPayload | null): void {
    if (!serverInfo || !serverInfo.buildId) return;
    this.evaluateServerVersion(serverInfo, false);
  }

  private canAutoReloadForTarget(targetId: string): boolean {
    try {
      if (typeof window !== 'undefined' && window.location.search.includes('_u=')) {
        return false;
      }
      const lastTarget = sessionStorage.getItem(RELOAD_TARGET_KEY);
      const lastTs = Number(sessionStorage.getItem(RELOAD_TS_KEY) || '0');
      const withinCooldown = Date.now() - lastTs < 45_000;
      if (withinCooldown) return false;
      if (lastTarget && lastTarget === targetId) return false;
      return true;
    } catch {
      return false;
    }
  }

  private recordReloadAttempt(targetId: string): void {
    try {
      sessionStorage.setItem(RELOAD_TARGET_KEY, targetId);
      sessionStorage.setItem(RELOAD_TS_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }

  private clearReloadGuard(): void {
    try {
      sessionStorage.removeItem(RELOAD_TARGET_KEY);
      sessionStorage.removeItem(RELOAD_TS_KEY);
    } catch {
      // ignore
    }
  }

  private evaluateServerVersion(serverInfo: ServerVersionPayload, allowStartupAutoReload: boolean): boolean {
    const serverVersion = serverInfo.version || this.state.currentVersion;
    const serverBuildId = serverInfo.buildId || this.state.currentBuildId;
    const serverBootId = serverInfo.serverBootId || serverBuildId;

    if (!this.initialBootId) {
      this.initialBootId = serverBootId;
      try {
        localStorage.setItem(SEEN_BOOT_KEY, serverBootId);
      } catch {
        // ignore
      }
    }

    const isVersionChanged =
      Boolean(serverVersion) &&
      Boolean(this.state.currentVersion) &&
      serverVersion !== this.state.currentVersion;

    const hasExactClientBuildId =
      Boolean(this.state.currentBuildId) && !this.state.currentBuildId.endsWith('-local');

    const isBuildMismatch =
      serverInfo.env === 'production' &&
      hasExactClientBuildId &&
      Boolean(serverBuildId) &&
      serverBuildId !== this.state.currentBuildId;

    const isUpdate =
      isVersionChanged ||
      isBuildMismatch ||
      this.state.needsServiceWorkerRefresh;

    this.state = {
      ...this.state,
      latestVersion: serverVersion,
      latestBuildId: serverBuildId,
      builtAt: serverInfo.builtAt,
      serverEnv: serverInfo.env,
      updateAvailable: isUpdate,
      lastCheckedAt: new Date(),
      lastError: null,
    };

    this.emitUpdateStatus();

    // Only auto-reload if explicitly requested by caller AND never inside an embedded iframe
    const isEmbeddedIframe = (() => {
      try {
        return typeof window !== 'undefined' && window.self !== window.top;
      } catch {
        return true;
      }
    })();

    if (
      isUpdate &&
      !isEmbeddedIframe &&
      (isVersionChanged || isBuildMismatch) &&
      allowStartupAutoReload &&
      typeof performance !== 'undefined' &&
      performance.now() < 12000 &&
      this.canAutoReloadForTarget(serverBuildId)
    ) {
      this.applyUpdateAndReload(true);
    }

    return isUpdate;
  }

  private markUpdateAvailable(latestVersion: string, latestBuildId: string, swNeedRefresh: boolean): void {
    this.state = {
      ...this.state,
      latestVersion: latestVersion || this.state.latestVersion,
      latestBuildId: latestBuildId || this.state.latestBuildId,
      needsServiceWorkerRefresh: this.state.needsServiceWorkerRefresh || swNeedRefresh,
      updateAvailable: true,
      lastCheckedAt: new Date(),
    };
    this.emitUpdateStatus();
  }

  private emitUpdateStatus(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ges-app-update-status', {
          detail: this.getState(),
        })
      );
    }
  }

  public async checkForUpdates(manual = false, allowStartupAutoReload = false): Promise<AppUpdateState> {
    if (typeof window === 'undefined') return this.getState();

    this.state = { ...this.state, isChecking: true, lastError: null };
    if (manual) this.emitUpdateStatus();

    try {
      // 1. Trigger browser Service Worker update check across all registrations (with strict timeout)
      if ('serviceWorker' in navigator) {
        const registrations = await withTimeout(
          navigator.serviceWorker.getRegistrations(),
          1500,
          [] as readonly ServiceWorkerRegistration[]
        );
        for (const reg of registrations) {
          this.registration = reg;
          await withTimeout(reg.update().then(() => true).catch(() => false), 1500, false);
          this.updateSwStatusFromRegistration(reg);
          if (reg.waiting && navigator.serviceWorker.controller) {
            this.markUpdateAvailable(this.state.latestVersion, this.state.latestBuildId, true);
          }
        }
      }

      // 2. Fetch uncached server version metadata
      if (navigator.onLine) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const abortTimer = controller ? setTimeout(() => controller.abort(), 4500) : null;
        try {
          const res = await fetch(`/api/app/version?t=${Date.now()}`, {
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              Pragma: 'no-cache',
            },
            signal: controller?.signal,
          });
          if (res.ok) {
            const data = (await res.json()) as ServerVersionPayload & { success?: boolean };
            if (data && data.buildId) {
              this.evaluateServerVersion(data, allowStartupAutoReload);
            }
          } else {
            this.state.lastError = `Serveur indisponible (code ${res.status})`;
          }
        } finally {
          if (abortTimer) clearTimeout(abortTimer);
        }
      } else if (manual) {
        this.state.lastError = 'Appareil hors-ligne : reconnectez-vous à Internet pour vérifier les nouvelles versions.';
      }
    } catch {
      if (manual) {
        this.state.lastError = 'Impossible de joindre le serveur de mise à jour pour le moment.';
      }
    } finally {
      this.state = {
        ...this.state,
        isChecking: false,
        lastCheckedAt: new Date(),
      };
      this.emitUpdateStatus();
    }

    return this.getState();
  }

  private async postMessageWithAck(worker: ServiceWorker, message: Record<string, unknown>, timeoutMs = 600): Promise<void> {
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          resolve();
        }
      };
      const timer = setTimeout(finish, timeoutMs);
      try {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
          clearTimeout(timer);
          finish();
        };
        worker.postMessage(message, [channel.port2]);
      } catch {
        clearTimeout(timer);
        finish();
      }
    });
  }

  /**
   * Forces activation of any waiting Service Worker, clears HTTP/Workbox static caches
   * (without touching localStorage or IndexedDB user data!), and reloads cleanly.
   * Uses strict timeouts on every browser API so updates NEVER freeze on Android/iOS/Desktop.
   */
  public async applyUpdateAndReload(autoTriggered = false): Promise<void> {
    if (typeof window === 'undefined' || this.isApplyingNow) return;
    this.isApplyingNow = true;
    this.state = { ...this.state, isApplying: true, lastError: null };
    this.emitUpdateStatus();

    // Safety fallback: never stay locked if browser blocks navigation for any reason
    const unlockSafetyTimer = setTimeout(() => {
      this.isApplyingNow = false;
      this.state = { ...this.state, isApplying: false };
      this.emitUpdateStatus();
    }, 5000);

    if (!autoTriggered) {
      this.clearReloadGuard();
    }
    const targetId = this.state.latestBuildId || `reload-${Date.now()}`;
    this.recordReloadAttempt(targetId);

    try {
      if ('serviceWorker' in navigator) {
        let hadWaiting = false;
        const registrations = await withTimeout(
          navigator.serviceWorker.getRegistrations(),
          1200,
          [] as readonly ServiceWorkerRegistration[]
        );

        // 1. Check for waiting SW & activate it cleanly
        const controllerChanged = new Promise<void>((resolve) => {
          let resolved = false;
          const finish = () => {
            if (!resolved) {
              resolved = true;
              navigator.serviceWorker.removeEventListener('controllerchange', finish);
              resolve();
            }
          };
          navigator.serviceWorker.addEventListener('controllerchange', finish);
          setTimeout(finish, 900);
        });

        for (const reg of registrations) {
          await withTimeout(reg.update().then(() => true).catch(() => false), 1000, false);
          if (reg.waiting) {
            hadWaiting = true;
            await this.postMessageWithAck(reg.waiting, { type: 'SKIP_WAITING' }, 500);
          }
          if (reg.active) {
            await this.postMessageWithAck(reg.active, { type: 'CLEAR_ALL_CACHES' }, 500);
          }
        }

        if (hadWaiting) {
          await controllerChanged;
        }

        // 2. Trigger vite-plugin-pwa update callback if waiting SW exists
        if (this.updateSWFn && this.state.needsServiceWorkerRefresh) {
          await withTimeout(this.updateSWFn(false).catch(() => {}), 1000, undefined);
        }

        // 3. Unregister old/stuck Service Workers on manual update/repair when online so next load installs fresh SW
        if (navigator.onLine && !autoTriggered) {
          const currentRegs = await withTimeout(
            navigator.serviceWorker.getRegistrations(),
            1200,
            [] as readonly ServiceWorkerRegistration[]
          );
          await withTimeout(
            Promise.all(currentRegs.map((r) => r.unregister().catch(() => false))),
            1200,
            []
          );
        }
      }

      // 4. Clear CacheStorage static asset caches (localStorage & IndexedDB user data remain 100% untouched!)
      if ('caches' in window) {
        const cacheNames = await withTimeout(caches.keys(), 1000, [] as string[]);
        await withTimeout(
          Promise.all(cacheNames.map((name) => caches.delete(name).catch(() => false))),
          1500,
          []
        );
      }

      // 5. Prime fresh HTTP entry response before redirecting so Chrome/Safari PWA doesn't serve old HTTP cache
      if (navigator.onLine) {
        await withTimeout(
          fetch(`/?_u=${Date.now()}`, {
            cache: 'reload',
            credentials: 'same-origin',
            headers: {
              Accept: 'text/html',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
          })
            .then(() => undefined)
            .catch(() => undefined),
          1400,
          undefined
        );
      }
    } catch {
      // Proceed to reload anyway — localStorage & IndexedDB are untouched
    } finally {
      clearTimeout(unlockSafetyTimer);
      // 6. Cache-busted navigation that works reliably on Android PWA, iOS Home Screen, Desktop & iFrames
      this.navigateFresh();
      // Only fall back to location.assign after 3.5s if WebView blocked replace()
      setTimeout(() => {
        try {
          if (document.visibilityState === 'visible') {
            this.isApplyingNow = false;
            this.state = { ...this.state, isApplying: false };
            this.emitUpdateStatus();
          }
        } catch {
          // ignore
        }
      }, 3500);
    }
  }

  public getRepairUrl(): string {
    if (typeof window === 'undefined') return '/api/app/update-repair';
    return `${window.location.origin}/api/app/update-repair`;
  }
}

export const appUpdateService = new AppUpdateServiceManager();
