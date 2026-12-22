// Subbi: the service worker. Everything the app needs is cached on install, so it opens offline and installs as an app. Cache first; a new
// VERSION replaces the old cache, and the app (js/ui/app.js's keepFresh) loads it at its first quiet moment. The save stays in the browser's
// storage. With notifications on, the push server pings this phone at the times it was given (and nothing else): what's due is shown from
// what the page left here (js/notestore.js), and tapping it opens the app.
importScripts('js/notestore.js');
const VERSION = 'subbi-m2-150';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/subbi-pixel.otf', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png',
  'js/rng.js', 'js/pain.js', 'js/talk.js', 'js/sub.js', 'js/needs.js', 'js/memory.js', 'js/rules.js', 'js/snap.js', 'js/puzzle.js', 'js/race.js', 'js/brat.js', 'js/discipline.js', 'js/lines.js',
  'js/world.js', 'js/save.js', 'js/correction.js', 'js/notify.js', 'js/notestore.js', 'js/ui/pix.js', 'js/ui/figure.js', 'js/ui/avatar.js', 'js/ui/icons.js', 'js/ui/room.js', 'js/ui/scene.js',
  'js/ui/dialogue.js', 'js/ui/creator.js', 'js/ui/spank.js', 'js/ui/check.js', 'js/ui/cuddle.js', 'js/ui/sound.js', 'js/ui/drawing.js', 'js/ui/snap.js', 'js/ui/puzzle.js', 'js/ui/race.js', 'js/ui/app.js'];
// (fetched afresh, past the browser's own cache, so a new version never keeps an old file)
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
// (a ping: whatever's due by now, each with their face as it'll be (drawn by the page as you left), under its own kind, so a newer one of a kind takes the place of an older. A ping always shows something,
// or the phone may stop letting them through: one that's early by this phone's clock shows the next to come; one with nothing left (the app
// was opened, and the call to stop them didn't get there) shows the last again, quietly, unless the app's open)
const EARLY = 15 * 60000;
async function pinged() {
  const now = Date.now(), reg = self.registration;
  let xs = await self.NoteStore.due(now);
  if (!xs.length) xs = await self.NoteStore.next(now + EARLY);
  if (xs.length) return Promise.all(xs.map(x => reg.showNotification(x.title, { body: x.body, tag: x.tag, icon: x.icon || 'icons/icon-192.png', badge: 'icons/badge-96.png', timestamp: x.at, data: { kind: x.kind } })));
  const open = await self.clients.matchAll({ type: 'window' });
  if (open.some(c => c.visibilityState === 'visible')) return;
  const shown = await reg.getNotifications(), n = shown[shown.length - 1];
  if (n) return reg.showNotification(n.title, { body: n.body, tag: n.tag, icon: n.icon, badge: n.badge, timestamp: n.timestamp, data: n.data, silent: true });
}
self.addEventListener('push', e => { e.waitUntil(pinged().catch(() => {})); });
// (tapped: the app, brought to the front if it's open, or opened)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    return c ? c.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
