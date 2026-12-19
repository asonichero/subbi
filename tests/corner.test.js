// Corner time, done properly (js/world.js): hands on their head, bare if you say so and their terms allow it; watched, what they get up to,
// a few seconds at a time, to call them on (more time); unwatched, relaxing, or slipping off altogether.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Discipline = require('../js/discipline.js'), Sub = require('../js/sub.js');
const { MIN, HOUR, CORNER } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, limits) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits: Object.assign({ consequences: ['warning', 'lines', 'corner', 'spanking'] }, limits) },
  rules: [{ type: 'manners' }] });
function corner(S, o) {
  World.tick(S, S.clock.t + 2 * HOUR); World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t);
  // (taken, not refused: as they are once they're in the corner)
  const R = Object.assign({}, S.rel); Object.assign(S.rel, { defiance: 0, resentment: 0 });
  World.consequence(S, World.known(S).map(b => b.id), 'corner', Object.assign({ minutes: 10 }, o), S.clock.t);
  Object.assign(S.rel, R);
  assert.equal(S.activity.kind, 'corner');
  return S.activity;
}
const sour = S => Object.assign(S.rel, { resentment: 0.35, defiance: 0.8, compliance: 0 });

test('bare in the corner, if you say so and their terms allow it; it weighs a little more', () => {
  assert.equal(corner(make(), { bare: true }).bare, true);
  assert.equal(corner(make(), {}).bare, undefined);
  const no = make(3, { bare: false }); assert.equal(Sub.allows(no.sub, 'corner', 'bare'), false); assert.equal(corner(no, { bare: true }).bare, undefined);
  assert.ok(Discipline.weight('corner', { minutes: 10, bare: true }) > Discipline.weight('corner', { minutes: 10 }));
});

test('watched, they get up to things now and then, a few seconds at a time; the same whenever it’s asked', () => {
  const S = make(5); sour(S); const A = corner(S, { minutes: 20 }), seen = {};
  for (let t = A.since; t < A.until; t += 1000) { const x = World.cornerAct(S, t); if (x) seen[x.act] = (seen[x.act] || 0) + 1; }
  assert.ok(Object.keys(seen).length >= 2, JSON.stringify(seen));
  const t = A.since + 7 * MIN + 3000; assert.deepEqual(World.cornerAct(S, t), World.cornerAct(S, t));
  // (calm, compliant, and spent after a spanking: much stiller)
  const C = make(5); Object.assign(C.rel, { resentment: 0, defiance: 0.1, compliance: 0.8 }); C.needs.rest = 0.9; const B = corner(C, { minutes: 20 });
  let calm = 0, rest = 0; for (let t = B.since; t < B.until; t += 1000) if (World.cornerAct(C, t)) calm++;
  for (const k in seen) rest += seen[k];
  assert.ok(calm < rest, `${calm} < ${rest}`);
});

test('called on it: two more minutes, and they settle; still, nothing; never more than ten minutes more', () => {
  const S = make(7); sour(S); const A = corner(S, { minutes: 20 }), until = A.until;
  let t = A.since + 20000; while (!World.cornerAct(S, t)) t += 1000;
  // (still, a moment before: nothing)
  let s = t - 1000; while (World.cornerAct(S, s)) s -= 1000;
  if (s > S.clock.t) assert.equal(World.cornerCall(S, s).ok, false);
  const r = World.cornerCall(S, t);
  assert.ok(r.ok && r.added === 2 && r.text, JSON.stringify(r)); assert.equal(S.activity.until, until + 2 * MIN);
  assert.equal(World.cornerAct(S, t + 10000), null, 'settled for a while');
  for (let n = 0; n < 40 && S.activity.kind === 'corner'; n++) { t += 1000; while (S.activity.kind === 'corner' && !World.cornerAct(S, t)) t += 1000; if (S.activity.kind === 'corner') World.cornerCall(S, t); }
  assert.ok(S.activity.kind !== 'corner' || S.activity.added <= CORNER.addMax);
});

test('unwatched, a restless sub relaxes; back in sight, either they’ve straightened up or it’s there to call (three more minutes)', () => {
  let relaxed = 0, caught = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const S = make(seed); sour(S); S.needs.rest = 0.2; const A = corner(S, { minutes: 30 });
    World.advance(S, A.since + 12 * MIN, { present: false });
    if (S.activity.kind !== 'corner' || !S.activity.relaxed) continue;
    relaxed++;
    const t = S.clock.t + 1000; World.tick(S, t);
    if (!S.activity.relaxed) continue;
    const before = S.activity.until, r = World.cornerCall(S, t + 500);
    assert.ok(r.ok && r.relaxed, JSON.stringify(r)); assert.equal(S.activity.until - before, 3 * MIN); assert.equal(S.activity.relaxed, null); caught++;
  }
  assert.ok(relaxed >= 6, `relaxed ${relaxed}`); assert.ok(caught >= 1, `caught ${caught}`);
});

test('out of the corner while you weren’t looking: refusing a consequence, found if you’re back before their time’s up, else theirs to own up to; a calm sub doesn’t, and watched, no one does', () => {
  let slipped = 0, found = 0, calm = 0, watched = 0;
  const slips = S => S.breaches.filter(b => b.rule === 'defied' && b.what === 'corner');
  for (let seed = 1; seed <= 30; seed++) {
    // (away till after: it looks served, and the slip's on the list but not known)
    const S = make(seed); sour(S); const A = corner(S, { minutes: 30 });
    const ev = World.advance(S, A.until + MIN, { present: false });
    assert.ok(!ev.some(x => x.type === 'cornerLeft')); assert.ok(ev.some(x => x.type === 'served' && x.kind === 'corner'), 'their time up, as ever');
    if (slips(S).length) { slipped++; assert.ok(slips(S).every(b => b.status === 'unknown' && b.left >= 1)); }
    // (back with five minutes to go: if they slipped out, you find them out of it)
    const F = make(seed); sour(F); const B = corner(F, { minutes: 30 });
    World.advance(F, B.until - 5 * MIN, { present: false });
    const out = F.activity.slipped, ev2 = World.tick(F, B.until - 5 * MIN + 1000), e = ev2.find(x => x.type === 'cornerLeft');
    if (out) { found++; assert.ok(e && e.left >= 1 && e.text); assert.ok(F.breaches.some(b => b.id === e.breach && b.status === 'known')); assert.notEqual(F.activity.kind, 'corner'); }
    else assert.ok(!e && F.activity.kind === 'corner');
    const C = make(seed); Object.assign(C.rel, { resentment: 0, defiance: 0.1, compliance: 0.8, submission: 0.7 }); const D = corner(C, { minutes: 30 });
    World.advance(C, D.until + MIN, { present: false }); if (slips(C).length) calm++;
    const W = make(seed); sour(W); const E = corner(W, { minutes: 30 });
    for (let t = E.since; t <= E.until + MIN; t += 30000) if (World.tick(W, t).some(x => x.type === 'cornerLeft')) watched++;
    if (slips(W).length) watched++;
  }
  assert.ok(slipped >= 2, `slipped ${slipped}`); assert.ok(found >= 1, `found ${found}`); assert.ok(calm <= 1, `calm ${calm}`); assert.equal(watched, 0);
});

test('seen through: served, with how often you called them on it', () => {
  const S = make(9); sour(S); const A = corner(S, { minutes: 5, bare: true });
  let t = A.since + 20000; while (t < A.until && !World.cornerAct(S, t)) t += 1000;
  if (t < A.until) World.cornerCall(S, t);
  let e = null; for (let u = t; !e && u < A.until + 20 * MIN; u += 30000) e = World.tick(S, u).find(x => x.type === 'served');
  assert.ok(e && e.corner && e.corner.bare === true, JSON.stringify(e && e.corner));
  assert.equal(e.corner.calls, t < A.until ? 1 : 0);
});
