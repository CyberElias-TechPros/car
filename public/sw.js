// App-shell cache for repeat visits (PWA). API calls are never cached.
const CACHE = 'delgra-autos-v3';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/','/manifest.webmanifest','/cars/hero.webp'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (u.pathname.startsWith('/api/') || e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

self.addEventListener('push', (e) => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {} const opts = { body: d.body || 'Delgra Autos update', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '#/buyer' } }; e.waitUntil(self.registration.showNotification(d.title || 'Delgra Autos', opts)); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); const u = (e.notification.data && e.notification.data.url) || '#/'; e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) { c.navigate(u); return c.focus(); } } if (clients.openWindow) return clients.openWindow(u); })); });
