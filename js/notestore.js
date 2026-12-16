// Subbi: the notifications to come, kept on this phone (IndexedDB), for the service worker to show when the push server pings. The page
// writes them as you leave (js/notify.js works them out) and clears them when you're back; a ping carries nothing, so the service worker
// shows what's due by the clock. Used by the page and by sw.js alike.
//   NoteStore.put(items) (all of them, in place of any before) · NoteStore.clear() · NoteStore.due(now) → the ones due, taken out ·
//   NoteStore.next(until) → the first still to come, by then, taken out (for a ping that's come before its time by this phone's clock)
(function (root) {
'use strict';
const DB = 'subbi-notify', STORE = 'items', EARLY = 30000;
function open() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
// (one transaction, done when it's committed)
async function tx(mode, fn) {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const t = db.transaction(STORE, mode), st = t.objectStore(STORE); let out;
      Promise.resolve(fn(st)).then(v => { out = v; });
      t.oncomplete = () => ok(out); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
}
const all = st => new Promise((ok, no) => { const r = st.getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => no(r.error); });
const put = items => tx('readwrite', st => { st.clear(); for (const x of items || []) st.put(x); });
const clear = () => tx('readwrite', st => { st.clear(); });
// (due by now, or within half a minute: shown once, so taken out as they're read)
const due = now => tx('readwrite', async st => {
  const xs = (await all(st)).filter(x => x.at <= now + EARLY).sort((a, b) => a.at - b.at);
  for (const x of xs) st.delete(x.id);
  return xs;
});
const next = until => tx('readwrite', async st => {
  const x = (await all(st)).filter(y => y.at <= until).sort((a, b) => a.at - b.at)[0];
  if (x) st.delete(x.id);
  return x ? [x] : [];
});
const api = { put, clear, due, next };
root.NoteStore = api;
})(typeof self !== 'undefined' ? self : globalThis);
