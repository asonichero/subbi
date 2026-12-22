// Subbi: the save. The world (js/world.js) is plain JSON. Here it's written out with a version (and moved forward when the version changes),
// kept on the device, and exported or imported as a file for a backup. An import is checked as a new sub would be: it's refused unless the
// sub is an adult and has a name and a word.
//
//   Save.toJSON(S) → text · Save.fromJSON(text) → S (throws if it isn't a Subbi save, or is refused) · Save.store(storage?, key?) → { load(), save(S), clear() }
//   (key: another slot, kept apart from the real save: the sandbox's is Save.SANDBOX)
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const KEY = 'subbi.save', SANDBOX = 'subbi.sandbox';
// (each step moves a save from one version to the next)
const MIGRATE = {
  // 1 → 2: the sub's phone has gone. The rule at meals is the telly's now, and staying up leaves the telly's signs, not the phone's.
  1: S => {
    const type = x => (x && x.type === 'phone' ? Object.assign(x, { type: 'telly' }) : x);
    (S.rules || []).forEach(type); (S.breaches || []).forEach(type);
    if (S.memory && S.memory.log) S.memory.log.forEach(e => type(e.d));
    const R = use('Rules', './rules.js'), bed = (S.rules || []).find(r => r.type === 'bedtime');
    for (const e of S.evidence || []) if (e.kind === 'phoneLog') { e.kind = 'lateTelly'; e.text = R.fill(R.evidence({ type: 'bedtime' }, 'tv').text, bed ? bed.params : {}); }
    S.v = 2; return S;
  },
};
// (2 → 3: doing as they're told fades now, and counts toward keeping the rules; a sub from before starts where a new one would, at least)
MIGRATE[2] = S => {
  const p = S.sub || {}, m = p.meters && p.meters.compliance != null ? p.meters.compliance : 0.4;
  if (S.rel) S.rel.compliance = Math.max(S.rel.compliance || 0, Math.round(500 * m) / 1000);
  S.v = 3; return S;
};
// (3 → 4: the chores. The sink holds a count of meals now, not just dirty or clean; the bed's made or not; there's a plant to keep; and
// what you've asked of them is kept)
MIGRATE[3] = S => {
  const R = S.room || (S.room = {});
  R.dishes = R.dishes === true ? 1 : typeof R.dishes === 'number' ? R.dishes : 0;
  if (!R.bed) R.bed = 'made';
  if (!R.plant) R.plant = { water: 1, health: 1, dead: 0, reminded: 0 };
  if (!Array.isArray(S.told)) S.told = [];
  S.v = 4; return S;
};
// (4 → 5: their feelings for you start high now, since they came with them, and what you do wears them down or keeps them. A sub from
// before starts where a new one would, at least)
MIGRATE[4] = S => {
  const Sub = use('Sub', './sub.js');
  if (S.rel) S.rel.desire = Math.max(S.rel.desire || 0, Sub.FEELINGS_START);
  S.v = 5; return S;
};
// (5 → 6: their word is Red, for everyone. Kisses are one term, with intimacy under it: on if they've been kissed on the lips (kissing
// properly wasn't remembered apart from that). Implements in their terms at all: the hairbrush and the spoon both, as one term, and the
// paddle and the belt neither agreed nor for later are off limits)
MIGRATE[5] = S => {
  const p = S.sub || {}, L = p.limits || (p.limits = {});
  p.word = 'Red';
  const kisses = Array.isArray(L.kisses) ? L.kisses.length > 0 : L.kisses !== false;
  L.kisses = kisses; L.intimacy = kisses && !!(S.flags && S.flags.firstKiss);
  const now = (L.implements || []).filter(k => k !== 'hand'), later = L.later || [];
  if ((now.length || later.length) && (L.consequences || []).includes('spanking')) {
    L.implements = ['hand', 'hairbrush', 'spoon'].concat(now.filter(k => k === 'paddle' || k === 'belt'));
    L.off = ['paddle', 'belt'].filter(k => !now.includes(k) && !later.includes(k));
  } else L.off = [];
  S.v = 6; return S;
};
// (6 → 7: their schedule has mealtimes, winding down and the day you look over their week, filled in from when they're up and in bed;
// work, out as before)
MIGRATE[6] = S => {
  const World = use('World', './world.js'), C = S.schedule || { wake: '07:30', bed: '23:30', work: null };
  try { S.schedule = World.schedule(Object.assign({}, C, { work: C.work ? Object.assign({ mode: 'out' }, C.work) : null })); }
  catch (e) { S.schedule = World.schedule({ wake: C.wake || '07:30', bed: C.bed || '23:30', work: null }); }
  S.v = 7; return S;
};
// 7 → 8: the check-in rule has gone: their morning page does its job now (js/world.js's pages). Taken out, with its breaches, settled or
// not, and anything of it still open; what they remember of it stays. The pager's check-ins are their morning pages.
MIGRATE[7] = S => {
  const gone = new Set((S.rules || []).filter(r => r.type === 'checkin').map(r => r.id));
  S.rules = (S.rules || []).filter(r => !gone.has(r.id));
  const was = new Set((S.breaches || []).filter(b => gone.has(b.rule)).map(b => b.id));
  S.breaches = (S.breaches || []).filter(b => !was.has(b.id));
  S.evidence = (S.evidence || []).filter(e => !was.has(e.breach));
  S.pending = (S.pending || []).filter(p => !(p.breach && was.has(p.breach)));
  if (S.flags && S.flags.dueOut) S.flags.dueOut = S.flags.dueOut.filter(id => !gone.has(id));
  S.inbox = (S.inbox || []).map(m => (m.kind === 'checkin' ? Object.assign({}, m, { kind: 'up' }) : m));
  S.v = 8; return S;
};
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
function store(storage, key) {
  const K = key || KEY, mem = {}, S = storage || (typeof localStorage !== 'undefined' ? localStorage : { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } });
  return {
    load() { const t = S.getItem(K); return t ? fromJSON(t) : null; },
    save(state) { S.setItem(K, toJSON(state)); },
    clear() { S.removeItem(K); },
  };
}

const api = { KEY, SANDBOX, toJSON, fromJSON, store };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Save = api;
})(typeof window !== 'undefined' ? window : globalThis);
