// Subbi: the save. The world (js/world.js) is plain JSON. Here it's written out with a version (and moved forward when the version changes),
// kept on the device, and exported or imported as a file for a backup. An import is checked as a new sub would be: it's refused unless the
// sub is an adult and has a name and a word.
//
//   Save.toJSON(S) → text · Save.fromJSON(text) → S (throws if it isn't a Subbi save, or is refused) · Save.store(storage?) → { load(), save(S), clear() }
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const KEY = 'subbi.save';
// (each step moves a save from one version to the next: none yet)
const MIGRATE = {};
function toJSON(S) { return JSON.stringify({ app: 'subbi', v: S.v, saved: S.clock.t, state: S }); }
function fromJSON(text) {
  let o; try { o = JSON.parse(text); } catch (e) { throw new Error('That isn’t a Subbi save.'); }
  if (!o || o.app !== 'subbi' || !o.state || typeof o.state !== 'object') throw new Error('That isn’t a Subbi save.');
  let S = o.state;
  const World = use('World', './world.js');
  while (S.v < World.V) { const m = MIGRATE[S.v]; if (!m) throw new Error('That save is too old to open.'); S = m(S); }
  if (S.v > World.V) throw new Error('That save is from a newer Subbi.');
  const p = S.sub || {};
  if (!(Math.floor(+p.age) >= 18)) throw new Error('A sub must be an adult: 18 or over.');
  if (!p.name || !p.word) throw new Error('That save is missing the sub’s name or word.');
  for (const k of ['clock', 'needs', 'rel', 'rules', 'breaches', 'memory', 'bond']) if (!S[k]) throw new Error('That save is damaged.');
  return S;
}
// (the device's storage: localStorage in a browser, or anything with getItem/setItem/removeItem; in memory otherwise)
function store(storage) {
  const mem = {}, S = storage || (typeof localStorage !== 'undefined' ? localStorage : { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } });
  return {
    load() { const t = S.getItem(KEY); return t ? fromJSON(t) : null; },
    save(state) { S.setItem(KEY, toJSON(state)); },
    clear() { S.removeItem(KEY); },
  };
}

const api = { KEY, toJSON, fromJSON, store };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Save = api;
})(typeof window !== 'undefined' ? window : globalThis);
