// GES-E-PRO Service Worker Extension for Reliable Live Updates, Offline Fallback & Background Notifications
const NAV_SHELL_CACHE = 'ges-nav-shell-v3';
const ALLOWED_CACHE_PREFIXES = [
  'workbox-precache',
  'ges-nav-shell-v3',
  'google-fonts-cache',
  'gstatic-fonts-cache',
  'images-assets-cache',
];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map((name) => {
            const shouldKeep = ALLOWED_CACHE_PREFIXES.some((prefix) => name.startsWith(prefix));
            return shouldKeep ? Promise.resolve(false) : caches.delete(name);
          })
        );
      } catch {
        // ignore cache cleanup error
      }

      await self.clients.claim();
    })()
  );
});

// Network-First Navigation Handler (runs BEFORE Workbox precache NavigationRoute)
// Guarantees online installed PWAs ALWAYS receive the newest HTML without getting stuck on cached index.html,
// while still falling back to the cached offline shell when there is no Internet connection.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') {
    return;
  }

  // In Vite development mode (dev-sw.js), never intercept or cache navigation HTML
  if (self.location && self.location.pathname && self.location.pathname.includes('dev-sw.js')) {
    return;
  }

  let reqUrl;
  try {
    reqUrl = new URL(event.request.url);
  } catch {
    return;
  }

  if (reqUrl.origin !== self.location.origin) {
    return;
  }

  const p = reqUrl.pathname;
  if (
    p === '/api' ||
    p.startsWith('/api/') ||
    p.startsWith('/update-repair') ||
    p === '/sw.js' ||
    p === '/dev-sw.js' ||
    p === '/sw-custom.js' ||
    p === '/registerSW.js' ||
    p === '/version.json' ||
    p.startsWith('/workbox-')
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 15000) : null;
      try {
        const target = `${reqUrl.pathname}${reqUrl.search}`;
        const networkResponse = await fetch(target, {
          cache: 'no-store',
          credentials: 'same-origin',
          redirect: 'follow',
          headers: {
            Accept: 'text/html,application/xhtml+xml',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          },
          signal: controller ? controller.signal : undefined,
        });
        if (timer) clearTimeout(timer);

        const contentType = networkResponse.headers.get('content-type') || '';
        if (networkResponse.ok && contentType.includes('text/html') && !networkResponse.redirected) {
          try {
            const cache = await caches.open(NAV_SHELL_CACHE);
            await cache.put('/', networkResponse.clone());
            await cache.put('/index.html', networkResponse.clone());
          } catch {
            // ignore cache write quota errors
          }
          return networkResponse;
        }

        if (networkResponse.status >= 200 && networkResponse.status < 500) {
          return networkResponse;
        }
      } catch {
        if (timer) clearTimeout(timer);
      }

      // Offline / boot fallback: serve latest saved HTML shell or Workbox precached index.html
      try {
        const shellCache = await caches.open(NAV_SHELL_CACHE);
        const cachedRoot = (await shellCache.match('/')) || (await shellCache.match('/index.html'));
        if (cachedRoot) return cachedRoot;

        const anyCached =
          (await caches.match(event.request, { ignoreSearch: true })) ||
          (await caches.match('/index.html')) ||
          (await caches.match('/'));
        if (anyCached) return anyCached;
      } catch {
        // ignore cache read error
      }

      return new Response(
        '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="4"><title>GES-E-PRO — Chargement</title></head><body style="font-family:sans-serif;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center"><div><h2>Connexion au serveur en cours...</h2><p>L\'application démarre. Patientez quelques secondes ou appuyez sur Réessayer.</p><button onclick="location.reload()" style="padding:10px 18px;border-radius:10px;border:0;background:#f59e0b;color:#0f172a;font-weight:bold;cursor:pointer">Réessayer</button></div></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    })()
  );
});

// Notification Click Handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = event.action;
  const notifData = event.notification.data || {};

  if (action === 'stop') {
    fetch('/api/alarms/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alarmId: notifData.alarmId || 'current' }),
    }).catch(() => {});

    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: 'STOP_ALL_ALARMS',
            alarmId: notifData.alarmId,
          });
        });
      })
    );
    return;
  }

  const targetUrl = new URL('/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.postMessage({
            type: 'ALARM_OPEN_REQUESTED',
            payload: notifData,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Message communication from client to service worker
self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ ok: true });
    }
  }

  if (msg.type === 'CLEAR_ALL_CACHES') {
    event.waitUntil(
      caches
        .keys()
        .then((names) => Promise.all(names.map((name) => caches.delete(name))))
        .then(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ cleared: true });
          }
        })
        .catch(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ cleared: false });
          }
        })
    );
  }

  if (msg.type === 'CLOSE_ALARM_NOTIFICATIONS') {
    self.registration.getNotifications({ tag: 'ges-pastoral-alarm' }).then((notifications) => {
      notifications.forEach((n) => n.close());
    });
  }
});
