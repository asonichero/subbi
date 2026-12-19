// Come and sit with me (js/world.js): a cuddle on your lap, for as long as you're there; kisses within their terms, on the lips only with
// the trust for it and once the cuddle's mood is far enough along; stroking, holding and kissing properly, going on till you stop; dozing
// off on you, and carried to bed; asking to get up; and nothing of their own taking them off it meanwhile.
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

// (forehead, cheek, forehead…: n kisses, every gap ms; → the kiss that opened the lips, if one did)
function kisses(S, t, n, gap) { let opened = null; for (let k = 0; k < n; k++) { const r = World.cuddleDo(S, k % 2 ? 'cheek' : 'forehead', t + (k + 1) * gap); if (r.opened && !opened) opened = Object.assign({ at: k }, r); } return opened; }
test('a peck on the lips any time, unless they’re hurt with you; wanting more, once settled and with the trust for it', () => {
  const S = make(); const t = T0 + 3 * HOUR; Object.assign(S.rel, { comfort: 0.4 }); start(S, t);
  // (a peck from the start, even before there's the trust for more)
  const p0 = World.cuddleDo(S, 'lips', t + 2000); assert.equal(p0.kissed, 'lips'); assert.ok(!p0.turned); assert.equal(p0.first, true);
  assert.equal(kisses(S, t + 2000, 14, 4000), null); assert.equal(S.cuddle.open.lips, false);
  assert.ok(S.cuddle.mood.desire <= World.MOOD.shy, S.cuddle.mood.desire); assert.ok(S.cuddle.mood.comfort >= World.MOOD.lips, S.cuddle.mood.comfort);
  // (hurt with you: a cheek turned to it)
  const H = make(); start(H, t); H.rel.resentment = 0.3;
  const a = World.cuddleDo(H, 'lips', t + 2000); assert.equal(a.turned, true); assert.equal(a.kissed, 'cheek');
  const W = make(); close(W); start(W, t);
  const o = kisses(W, t + 2000, 14, 4000); assert.ok(o && o.opened === 'lips' && o.at <= 10, JSON.stringify(o)); assert.ok(o.text);
  const b = World.cuddleDo(W, 'lips', t + 70000); assert.equal(b.kissed, 'lips'); assert.equal(b.first, true);
  assert.notEqual(World.cuddleDo(W, 'lips', t + 90000).first, true);
  // (too close together, they count for less)
  const Q = make(); close(Q); start(Q, t); kisses(Q, t, 6, 1000); const P = make(); close(P); start(P, t); kisses(P, t, 6, 4000);
  assert.ok(Q.cuddle.mood.comfort < P.cuddle.mood.comfort && Q.cuddle.mood.desire < P.cuddle.mood.desire, JSON.stringify([Q.cuddle.mood, P.cuddle.mood]));
});

test('stroking and holding go on till you stop, and settle them; all the way settled, kissing properly is open, till they come up for air', () => {
  const W = make(5); close(W); const t = T0 + 3 * HOUR; Object.assign(W.needs, { rest: 0.95, fed: 0.95, fun: 0.9 }); start(W, t);
  assert.equal(World.cuddleDo(W, 'deep', t + 1000).reason, 'notYet');
  const h = World.cuddleDo(W, 'hair', t + 2000); assert.equal(h.on, true); assert.ok(W.cuddle.on.hair);
  let { t: t1 } = sit(W, 2, t + 2000); assert.ok(W.cuddle.mood.comfort >= 0.4, W.cuddle.mood.comfort);
  // (stopped: and it fades)
  assert.equal(World.cuddleDo(W, 'hair', t1).on, false); const c0 = W.cuddle.mood.comfort; ({ t: t1 } = sit(W, 3, t1)); assert.ok(W.cuddle.mood.comfort < c0 - 0.05, `${W.cuddle.mood.comfort} < ${c0}`);
  // (the lips opened with kisses, then held and stroked till they're settled all the way)
  for (let k = 0; !W.cuddle.open.lips; k++) { assert.ok(k < 12, 'the lips opened'); World.cuddleDo(W, k % 2 ? 'cheek' : 'forehead', t1 += 4000); }
  assert.equal(W.cuddle.open.deep, false);
  World.cuddleDo(W, 'hair', t1); World.cuddleDo(W, 'hold', t1 + 500);
  let open = null; for (let n = 0; n < 40 && !open; n++) { t1 += 20000; open = World.tick(W, t1).find(e => e.type === 'cuddleOpen'); }
  assert.ok(open && open.what === 'deep' && open.text, JSON.stringify(open)); assert.equal(W.cuddle.open.deep, true);
  const d = World.cuddleDo(W, 'deep', t1 + 1000); assert.equal(d.on, true); assert.equal(d.kissed, 'deep'); assert.equal(d.expr, 'kiss');
  let air = null; for (let n = 0; n < 12 && !air; n++) { t1 += 20000; air = World.tick(W, t1).find(e => e.type === 'cuddleBreath'); }
  assert.ok(air && air.text); assert.equal(W.cuddle.on.deep, 0); assert.equal(W.cuddle.kisses.deep, 1);
  assert.ok(W.cuddle.on.hair && W.cuddle.on.hold, 'still stroking and holding');
  // (wary of you, it all goes slower)
  const G = make(5); close(G); Object.assign(G.rel, { resentment: 0.6, comfort: 0.2 }); World.tick(G, t); G.pastime = null; assert.ok(World.cuddleStart(G, t, { asked: true }).ok); kisses(G, t, 6, 4000);
  assert.ok(G.cuddle.mood.comfort < 0.5 * W.cuddle.mood.comfort || G.cuddle.mood.comfort < 0.25, G.cuddle.mood.comfort);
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
  assert.equal(World.cuddleDo(S, 'cheek', t + 1000).reason, 'dozing'); assert.ok(World.cuddleDo(S, 'hair', t + 2000).ok); assert.equal(World.cuddleDo(S, 'hold', t + 2500).on, true);
  const r = World.cuddleEnd(S, t + 3000, 'carry');
  assert.equal(r.night, true); assert.equal(S.activity.kind, 'asleep'); assert.ok(!S.activity.nap); assert.equal(S.flags.tuck.done, true);
  const D = make(6); close(D); const day = T0 + 6 * HOUR; World.tick(D, day); D.pastime = null; D.needs.rest = 0.1;
  assert.ok(World.cuddleStart(D, day).ok); D.cuddle.dozing = day;
  World.cuddleEnd(D, day + 1000, 'carry'); assert.equal(D.activity.kind, 'asleep'); assert.equal(D.activity.nap, true);
});
