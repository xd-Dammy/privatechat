const CACHE_NAME = 'privatechat-shell-v22';
const RUNTIME_CACHE = 'privatechat-runtime-v1'; // libraries, fonts and chat photos, kept for offline use

// App shell: saved on install so the app opens with no network.
const SHELL_FILES = [
  './',
  './index.html',
  './app.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Third-party files the app needs to even start. Saved the first time they load.
// Firestore / Auth / Realtime Database / Cloudinary upload calls are NEVER touched here.
function isLibraryRequest(url) {
  return (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'))
      || url.hostname === 'cdn.tailwindcss.com'
      || url.hostname === 'cdnjs.cloudflare.com';
}
function isChatImage(request, url) {
  return url.hostname === 'res.cloudinary.com' && request.destination === 'image';
}

self.addEventListener('install', (event) => {
  // cache: 'reload' = fetch from the server, never from the browser's own HTTP cache,
  // so a new version really contains the new files.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(SHELL_FILES.map((f) => cache.add(new Request(f, { cache: 'reload' })).catch(() => {})))
    )
  );
  self.skipWaiting();
});

// The page can ask a waiting worker to take over right away.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// App files (HTML/JS/CSS): ask the server first so people always get the newest version. If the
// network is offline or slower than timeoutMs, use the saved copy so the app still opens at once.
async function networkFirst(request, cacheName, matchOpts, timeoutMs) {
  const cache = await caches.open(cacheName);
  const req = request.mode === 'navigate' ? request : new Request(request, { cache: 'no-cache' });
  const fresh = fetch(req).then((res) => {
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  });
  fresh.catch(() => {}); // avoid unhandled rejection when the saved copy wins
  try {
    return await Promise.race([
      fresh,
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), timeoutMs))
    ]);
  } catch (_) {
    const cached = await cache.match(request, matchOpts);
    if (cached) return cached;
    try { return await fresh; } catch (e) { return new Response('', { status: 504, statusText: 'Offline' }); }
  }
}

// Answer from the saved copy at once, and refresh the saved copy in the background.
async function staleWhileRevalidate(request, cacheName, matchOpts) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, matchOpts);
  const network = fetch(request).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  if (cached) return cached;
  const res = await network;
  return res || new Response('', { status: 504, statusText: 'Offline' });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
    return res;
  } catch (_) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (isLibraryRequest(url)) {
      event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
    } else if (isChatImage(req, url)) {
      event.respondWith(cacheFirst(req, RUNTIME_CACHE));
    }
    return; // everything else (Firebase data, auth, uploads) goes straight to the network
  }

  // Sign-in redirect pages (see vercel.json) must always hit the network.
  if (url.pathname.startsWith('/__/')) return;

  // App shell: newest from the server when online (4 s limit), saved copy when offline/slow.
  // ignoreSearch so app.html?chat=... also opens offline.
  event.respondWith(networkFirst(req, CACHE_NAME, { ignoreSearch: true }, 4000));
});

// ---------- Push notifications (sent by api/notify.js through Firebase Cloud Messaging) ----------
self.addEventListener('push', (event) => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch (_) {}
  const d = Object.assign({}, p.data || {}, p.notification ? { title: p.notification.title, body: p.notification.body } : {});
  const title = d.title || 'Private Chat';
  event.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = wins.some((c) => c.visibilityState === 'visible');
    // The app on screen already shows new messages and calls. iPhone, however, requires every push to
    // show a notification (or it cancels the subscription), so only skip this on other devices.
    const ios = /iPhone|iPad|iPod/.test(self.navigator.userAgent);
    if (visible && !ios) return;
    await self.registration.showNotification(title, {
      body: d.body || '',
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: d.tag || 'privatechat',
      renotify: true,
      data: { url: d.url || './app.html' }
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || './app.html', self.location.href).href;
  event.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if ('focus' in c) {
        await c.focus();
        if ('navigate' in c) { try { await c.navigate(url); } catch (_) {} }
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(url);
  })());
});
