// Come and sit with me (js/world.js): a cuddle on your lap, for as long as you're there; kisses within their terms, on the lips only with
// the trust for it; dozing off on you, and carried to bed; asking to get up; and nothing of their own taking them off it meanwhile.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sub = require('../js/sub.js');
const { MIN, HOUR } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, limits) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits: Object.assign({ consequences: ['warning', 'lines', 'corner', 'spanking'] }, limits) } });
// (warm, trusting, fond: the way in to a kiss on the lips)
const close = S => Object.assign(S.rel, { comfort: 0.8, desire: 0.9, submission: 0.7, resentment: 0, defiance: 0.1 });
// (a while on your lap, the app open, a couple of seconds at a time)
function sit(S, mins, from) { let t = from; const ev = []; for (; t < from + mins * MIN; t += 20000) ev.push(...World.tick(S, t)); return { t, ev }; }
function start(S, at) { World.tick(S, at); S.pastime = null; const r = World.cuddleStart(S, at); assert.ok(r.ok, JSON.stringify(r)); return r; }

test('asked, they come; sour and wary, they may not; their terms say which kisses', () => {
  const S = make(); close(S); const t = T0 + 3 * HOUR;
  start(S, t);
  assert.ok(S.cuddle); assert.equal(World.cuddleStart(S, t + 1000).reason, 'already');
  let no = 0; for (let k = 1; k <= 12; k++) { const W = make(k); Object.assign(W.rel, { resentment: 0.5, desire: 0.2, defiance: 0.8 }); World.tick(W, t); W.pastime = null; if (World.cuddleStart(W, t).reason === 'no') no++; }
  assert.ok(no >= 6, `${no} of 12 said no`);
  const L = make(3, { kisses: ['forehead'] }); assert.deepEqual(L.sub.limits.kisses, ['forehead']);
  assert.equal(Sub.allows(L.sub, 'kiss', 'cheek'), false); assert.equal(Sub.allows(make().sub, 'kiss', 'lips'), true);
  close(L); start(L, t); assert.equal(World.cuddleDo(L, 'cheek', t + 5000).reason, 'terms'); assert.ok(World.cuddleDo(L, 'forehead', t + 6000).ok);
});

test('a kiss on the lips waits for trust: till then they turn their cheek to it', () => {
  const S = make(); const t = T0 + 3 * HOUR; Object.assign(S.rel, { comfort: 0.4 }); start(S, t);
  const a = World.cuddleDo(S, 'lips', t + 10000); assert.equal(a.turned, true); assert.equal(a.kissed, 'cheek');
  const W = make(); close(W); start(W, t);
  const b = World.cuddleDo(W, 'lips', t + 10000); assert.equal(b.kissed, 'lips'); assert.equal(b.first, true);
  assert.notEqual(World.cuddleDo(W, 'lips', t + 90000).first, true);
});

test('it gives attention and some trust while you stay; closing the app ends it, at the time you went', () => {
  const S = make(); close(S); S.needs.attention = 0.2; S.rel.comfort = 0.5; const t = T0 + 3 * HOUR;
  start(S, t); const a0 = S.needs.attention;
  const { t: t1 } = sit(S, 20, t);
  assert.ok(S.needs.attention > a0, `${S.needs.attention} > ${a0}`); assert.ok(S.rel.comfort > 0.5 && S.rel.comfort <= 0.5 + World.CUDDLE.comfortMax + 0.01);
  const ev = World.advance(S, t1 + HOUR, { present: false });
  assert.equal(S.cuddle, null); const e = ev.find(x => x.type === 'cuddleEnded'); assert.ok(e && e.how === 'left'); assert.ok(Math.abs(e.mins - 20) <= 1, e.mins);
});

test('on your lap, nothing of their own takes them off: no pastime, no nap, no fending for themselves; hungry, they ask', () => {
  const S = make(4); close(S); const t = T0 + 5 * HOUR; S.needs.fed = 0.5; S.needs.fun = 0.9; S.needs.rest = 0.9;
  start(S, t);
  const { ev } = sit(S, 25, t);
  assert.ok(S.cuddle); assert.equal(S.activity.kind, 'idle'); assert.equal(S.pastime, null);
  assert.ok(!ev.some(e => e.type === 'fended' || e.type === 'nap' || e.type === 'brat'), ev.map(e => e.type).join());
  S.needs.fed = 0.2; const w = World.tick(S, S.clock.t + 60000).find(e => e.type === 'cuddleWants');
  assert.ok(w && w.why === 'hungry', JSON.stringify(w)); assert.equal(S.cuddle.wants.why, 'hungry');
  // (a little longer: once; hungry, not twice)
  assert.equal(World.cuddleAnswer(S, false, S.clock.t + 1000).longer, true); assert.equal(S.cuddle.wants, null);
  S.cuddle.quietUntil = 0; World.tick(S, S.clock.t + 60000); assert.equal(S.cuddle.wants.why, 'hungry');
  const up = World.cuddleAnswer(S, false, S.clock.t + 1000); assert.equal(up.how, 'theyUp'); assert.equal(S.cuddle, null);
});

test('tired, they doze off on you; late, carried to bed, it’s for the night and they’re tucked in; by day, a nap', () => {
  const S = make(6); close(S); const eve = Date.UTC(2026, 0, 5, 21, 40);
  World.tick(S, eve); S.needs.rest = 0.1; S.needs.fed = 0.9; S.pastime = null; if (S.activity.kind !== 'idle') S.activity = { kind: 'idle', since: eve };
  assert.ok(World.cuddleStart(S, eve).ok);
  let t = eve; while (S.cuddle && !S.cuddle.dozing && t < eve + 90 * MIN) { t += 20000; World.tick(S, t); }
  assert.ok(S.cuddle && S.cuddle.dozing, 'dozed off');
  assert.equal(World.cuddleDo(S, 'hold', t + 1000).reason, 'dozing'); assert.ok(World.cuddleDo(S, 'hair', t + 2000).ok);
  const r = World.cuddleEnd(S, t + 3000, 'carry');
  assert.equal(r.night, true); assert.equal(S.activity.kind, 'asleep'); assert.ok(!S.activity.nap); assert.equal(S.flags.tuck.done, true);
  const D = make(6); close(D); const day = T0 + 6 * HOUR; World.tick(D, day); D.pastime = null; D.needs.rest = 0.1;
  assert.ok(World.cuddleStart(D, day).ok); D.cuddle.dozing = day;
  World.cuddleEnd(D, day + 1000, 'carry'); assert.equal(D.activity.kind, 'asleep'); assert.equal(D.activity.nap, true);
});
