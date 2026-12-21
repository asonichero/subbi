// Corner time, done properly (js/world.js): hands on their head, bare if you say so and their terms allow it; watched, what they get up to,
// a few seconds at a time, for attitude or because it's got hard to hold; called on it, their answer, and yours (a reminder, more time,
// a day called, or back over your knee for a top-up); still, a check-in; unwatched, relaxing, or slipping off altogether.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Discipline = require('../js/discipline.js'), Sub = require('../js/sub.js'), Memory = require('../js/memory.js'), Rng = require('../js/rng.js'), Sim = require('../tools/simulate.js');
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
// (a spanking, light enough to fit, then corner time after it)
function spankedThenCorner(seed, minutes) {
  const S = make(seed); World.tick(S, S.clock.t + 2 * HOUR); World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t);
  const { scene } = World.consequence(S, World.known(S).map(b => b.id), 'spanking', { implement: 'hand' }, S.clock.t);
  const out = World.spanked(S, Sim.spank(S, scene, 0.5, 1, Rng.create(seed)), S.clock.t);
  World.followUp(S, out.aftercare, 'corner', { minutes: minutes || 15 }, S.clock.t);
  return { S, out, A: S.activity };
}
const sour = S => Object.assign(S.rel, { resentment: 0.35, defiance: 0.8, compliance: 0 });
const calm = S => Object.assign(S.rel, { resentment: 0, defiance: 0.1, compliance: 0.8 });
// (the next time from t they're up to something, of the kind asked, if any)
const find = (S, t, pred) => { for (; S.activity.kind === 'corner' && t < S.activity.until; t += 1000) { const x = World.cornerAct(S, t); if (x && (!pred || pred(x))) return t; } return null; };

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
  // (calm, compliant, and rested: much stiller)
  const C = make(5); calm(C); const B = corner(C, { minutes: 20 }); C.needs.rest = 0.9;
  let still = 0, rest = 0; for (let t = B.since; t < B.until; t += 1000) if (World.cornerAct(C, t)) still++;
  for (const k in seen) rest += seen[k];
  assert.ok(still < rest, `${still} < ${rest}`);
});

test('it gets hard to hold: their arms tire the longer they’re up, a sore seat tells, and tiredness; a calm sub fidgets for it later on, all the same', () => {
  const S = make(11); const A = corner(S, { minutes: 20 }); S.needs.rest = 0.9;
  const early = World.cornerStrain(S, A, A.since + MIN), late = World.cornerStrain(S, A, A.since + 15 * MIN);
  assert.ok(early.arms === 0 && late.arms > 0.9 && late.part === 'arms' && late.strain > early.strain, JSON.stringify([early, late]));
  Object.assign(S, { marks: { cheekL: 0.6, cheekR: 0.6 } }); Object.assign(S.flags, { tender: true, tenderH: 3, markedAt: S.clock.t });
  assert.ok(World.cornerStrain(S, A, A.since + MIN).seat > 0.5, 'sore');
  S.needs.rest = 0.1; assert.ok(World.cornerStrain(S, A, A.since + MIN).tired > 0.9, 'worn out');
  // (calm and compliant, rested: still at first; later, their arms)
  const C = make(5); calm(C); const B = corner(C, { minutes: 20 }); C.needs.rest = 0.9;
  const strained = (a, b) => { let n = 0; for (let t = a; t < b; t += 1000) { const x = World.cornerAct(C, t); if (x && x.cause === 'strain') n++; } return n; };
  assert.equal(strained(B.since, B.since + 2 * MIN), 0);
  assert.ok(strained(B.since + 12 * MIN, B.until) > 0);
});

test('called on it, they answer, and it’s yours: a reminder adds nothing; more time is two minutes, ten at most; the second time, back over your knee too', () => {
  const S = make(7); sour(S); const A = corner(S, { minutes: 20 }), until = A.until;
  let t = find(S, A.since + 20000);
  // (still, a moment before: a check-in, not a call)
  let s = t - 1000; while (World.cornerAct(S, s)) s -= 1000;
  if (s > S.clock.t) assert.equal(World.cornerCall(S, s).reason, 'still');
  const r = World.cornerCall(S, t);
  assert.ok(r.ok && r.text && ['sorry', 'sour', 'hurts', 'plea'].includes(r.answer), JSON.stringify(r));
  assert.deepEqual(r.can, ['remind', 'extend', 'call']); assert.equal(S.activity.until, until, 'nothing more, yet');
  const x = World.cornerChoose(S, 'extend', t + 500);
  assert.ok(x.ok && x.added === 2 && x.text, JSON.stringify(x)); assert.equal(S.activity.until, until + 2 * MIN);
  assert.equal(World.cornerChoose(S, 'extend', t + 600).reason, 'stale', 'once');
  assert.equal(World.cornerAct(S, t + 10000), null, 'settled for a while');
  t = find(S, t + 1000); const r2 = World.cornerCall(S, t);
  assert.ok(r2.can.includes('escalate'), 'the second time');
  const y = World.cornerChoose(S, 'remind', t + 500); assert.ok(y.ok && y.text); assert.equal(S.activity.until, until + 2 * MIN, 'a reminder adds nothing');
  for (let n = 0; n < 60 && S.activity.kind === 'corner'; n++) {
    t = find(S, t + 1000); if (t == null) break;
    const c = World.cornerCall(S, t); if (!c.can.includes('extend')) { assert.ok(S.activity.added >= CORNER.addMax); break; }
    World.cornerChoose(S, 'extend', t + 100);
  }
  assert.ok(S.activity.kind !== 'corner' || S.activity.added <= CORNER.addMax);
});

test('still as they should be, a check-in: how they’re holding up, and yours to leave them to it or call it a day', () => {
  const S = make(5); calm(S); const A = corner(S, { minutes: 15 }); S.needs.rest = 0.9;
  let t = A.since + 30000; while (World.cornerAct(S, t)) t += 1000;
  const r = World.cornerCheck(S, t);
  assert.ok(r.ok && r.text && r.how === 'fine' && r.left >= 14, JSON.stringify(r)); assert.deepEqual(r.can, ['on', 'call']);
  assert.ok(World.cornerChoose(S, 'on', t + 500).ok); assert.equal(S.activity.kind, 'corner');
  assert.equal(World.cornerChoose(S, 'extend', t + 600).ok, false, 'nothing to answer for');
  // (later, their arms: they say so)
  t = A.since + 14 * MIN; while (World.cornerAct(S, t)) t += 1000;
  const h = World.cornerCheck(S, t); assert.ok(['arms', 'holding'].includes(h.how), h.how);
});

test('what it was, read right or wrong: a day called for what had got too much is kind; for attitude, it’s worked; more time for what they couldn’t help stings', () => {
  // (late, worn out, and calm: hard to hold, really)
  const G = make(5); calm(G); const A = corner(G, { minutes: 20 }); World.tick(G, A.since + 10 * MIN); G.needs.rest = 0.15;
  let t = find(G, G.clock.t, x => x.cause === 'strain'); assert.ok(t, 'strained');
  World.cornerCall(G, t); assert.equal(G.activity.pend.cause, 'strain');
  const c0 = G.rel.comfort, x = World.cornerChoose(G, 'call', t + 500);
  assert.ok(x.ok && x.genuine && x.aftercare && x.served && x.served.early && x.text, JSON.stringify(x));
  assert.ok(G.rel.comfort > c0); assert.notEqual(G.activity.kind, 'corner'); assert.ok(G.pending.some(p => p.id === x.aftercare), 'aftercare next');
  assert.equal(Memory.count(G.memory, 'cornerEased'), 1);
  // (early, rested and sour: attitude, and a day called teaches them it works)
  const B = make(7); sour(B); const A2 = corner(B, { minutes: 20 }); Object.assign(B.rel, { compliance: 0.3 }); B.needs.rest = 0.9;
  t = find(B, A2.since + 15000); World.cornerCall(B, t); assert.equal(B.activity.pend.cause, 'attitude');
  const k0 = B.rel.compliance, s0 = B.flags.spoil || 0, y = World.cornerChoose(B, 'call', t + 500);
  assert.ok(y.ok && !y.genuine); assert.ok(B.rel.compliance < k0 && B.flags.spoil > s0, 'it worked');
  // (more time for what they couldn't help: they mind)
  const E = make(5); calm(E); const A3 = corner(E, { minutes: 20 }); World.tick(E, A3.since + 10 * MIN); E.needs.rest = 0.15;
  t = find(E, E.clock.t, x => x.cause === 'strain'); World.cornerCall(E, t);
  const r0 = E.rel.resentment, z = World.cornerChoose(E, 'extend', t + 500);
  assert.ok(z.ok && z.genuine && z.added === 2); assert.ok(E.rel.resentment > r0); assert.equal(Memory.count(E.memory, 'cornerHard'), 1);
});

test('back over your knee: their time waits; the same thing, weighed with the spanking before, fair for attitude, harsh for what they couldn’t help; then back to finish, or that’s enough, and aftercare', () => {
  for (const want of ['attitude', 'strain']) {
    const { S, out, A } = spankedThenCorner(3, 15);
    if (want === 'attitude') Object.assign(S.rel, { resentment: 0.35, defiance: 0.8, compliance: 0.2 }); else { calm(S); S.needs.rest = 0.15; }
    let t = find(S, A.since + 20000); World.cornerCall(S, t); World.cornerChoose(S, 'remind', t + 200);
    t = find(S, t + 1000, x => x.cause === want); assert.ok(t, want);
    const r = World.cornerCall(S, t); assert.ok(r.can.includes('escalate'));
    const x = World.cornerChoose(S, 'escalate', t + 500);
    assert.ok(x.ok && x.held && x.scene && x.text, JSON.stringify(x)); assert.ok(S.scene && S.scene.topUp); assert.equal(x.scene.warm, 0.75, 'still warm from before');
    assert.equal(World.cornerAct(S, t + 20000), null, 'over your knee');
    const until = S.activity.until; World.tick(S, until + 2 * MIN); assert.equal(S.activity.kind, 'corner', 'their time waits');
    const n0 = S.pending.length, o = World.spanked(S, Sim.spank(S, x.scene, 0.4, 1, Rng.create(9)), S.clock.t);
    assert.ok(o.topUp && o.aftercare === out.aftercare); assert.equal(S.pending.length, n0, 'its aftercare is the corner’s');
    assert.equal(o.verdict, want === 'attitude' ? 'fair' : 'harsh', `${o.weight} for ${o.severity}`);
    if (want === 'strain') assert.ok(Memory.count(S.memory, 'harsh') >= 1);
    // (back to the wall, the rest of their time from where they left it; then done, and aftercare)
    const held = S.activity.held, b = World.cornerBack(S, true, S.clock.t + 1000);
    assert.ok(b.ok && b.back && b.text); assert.equal(S.activity.until, until + (S.clock.t - held)); assert.equal(S.activity.held, null);
    World.tick(S, S.activity.until + 1000);
    assert.ok(S.pending.some(p => p.id === out.aftercare), 'aftercare once it’s done');
  }
  // (that's enough: done now, and aftercare; their word in it, the same)
  const { S, out, A } = spankedThenCorner(4, 15); Object.assign(S.rel, { resentment: 0.35, defiance: 0.8, compliance: 0.2 });
  let t = find(S, A.since + 20000); World.cornerCall(S, t); World.cornerChoose(S, 'remind', t + 200);
  t = find(S, t + 1000); World.cornerCall(S, t); const x = World.cornerChoose(S, 'escalate', t + 500);
  const res = Sim.spank(S, x.scene, 0.4, 1, Rng.create(9)); res.outcome = 'word';
  const o = World.spanked(S, res, S.clock.t); assert.ok(o.word && o.topUp);
  const b = World.cornerBack(S, true, S.clock.t + 1000);
  assert.ok(b.ok && !b.back && b.aftercare === out.aftercare, 'after their word, that’s enough'); assert.notEqual(S.activity.kind, 'corner');
  assert.ok(S.pending.some(p => p.id === out.aftercare));
});

test('a top-up after corner time on its own: a spanking for the same thing, weighed with the corner; never finished, the corner ends where it was', () => {
  const S = make(7); sour(S); const A = corner(S, { minutes: 10 }); Object.assign(S.rel, { compliance: 0.2 }); S.needs.rest = 0.9;
  let t = find(S, A.since + 20000); World.cornerCall(S, t); World.cornerChoose(S, 'remind', t + 200);
  t = find(S, t + 1000, x => x.cause === 'attitude'); World.cornerCall(S, t);
  const x = World.cornerChoose(S, 'escalate', t + 500); assert.ok(x.ok && x.held); assert.equal(x.scene.warm, 0, 'from cold');
  const id = A.after.id, ids = A.after.ids; assert.ok(ids.length >= 1);
  const o = World.spanked(S, Sim.spank(S, x.scene, 0.4, 1, Rng.create(9)), S.clock.t);
  assert.ok(o.topUp && ['fair', 'lenient'].includes(o.verdict), `${o.verdict}: ${o.weight} for ${o.severity}`);
  assert.equal(S.breaches.find(b => b.id === ids[0]).dealt.kind, 'spanking', 'the same thing, dealt with again, together');
  World.cornerBack(S, false, S.clock.t + 1000); assert.ok(S.pending.some(p => p.id === id));
  // (the app gone partway through one: nothing more to it, and the corner's over)
  const C = make(7); sour(C); const B = corner(C, { minutes: 10 }); C.needs.rest = 0.9;
  t = find(C, B.since + 20000); World.cornerCall(C, t); World.cornerChoose(C, 'remind', t + 200);
  t = find(C, t + 1000); World.cornerCall(C, t); World.cornerChoose(C, 'escalate', t + 500);
  assert.ok(World.cancelScene(C)); assert.equal(C.activity.held, null);
  World.tick(C, C.clock.t + 1000); assert.notEqual(C.activity.kind, 'corner'); assert.ok(C.pending.some(p => p.id === B.after.id));
});

test('unwatched, a restless sub relaxes; back in sight, either they’ve straightened up or it’s there to call (three more minutes, if you give them more)', () => {
  let relaxed = 0, caught = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const S = make(seed); sour(S); S.needs.rest = 0.2; const A = corner(S, { minutes: 30 });
    World.advance(S, A.since + 12 * MIN, { present: false });
    if (S.activity.kind !== 'corner' || !S.activity.relaxed) continue;
    relaxed++;
    const t = S.clock.t + 1000; World.tick(S, t);
    if (!S.activity.relaxed) continue;
    const before = S.activity.until, r = World.cornerCall(S, t + 500);
    assert.ok(r.ok && r.relaxed, JSON.stringify(r)); assert.equal(S.activity.relaxed, null);
    World.cornerChoose(S, 'extend', t + 600); assert.equal(S.activity.until - before, 3 * MIN); caught++;
  }
  assert.ok(relaxed >= 6, `relaxed ${relaxed}`); assert.ok(caught >= 1, `caught ${caught}`);
});

test('out of the corner while you weren’t looking: refusing a consequence, found if you’re back before their time’s up, else theirs to own up to; a calm sub doesn’t, and watched, no one does', () => {
  let slipped = 0, found = 0, calmed = 0, watched = 0;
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
    World.advance(C, D.until + MIN, { present: false }); if (slips(C).length) calmed++;
    const W = make(seed); sour(W); const E = corner(W, { minutes: 30 });
    for (let t = E.since; t <= E.until + MIN; t += 30000) if (World.tick(W, t).some(x => x.type === 'cornerLeft')) watched++;
    if (slips(W).length) watched++;
  }
  assert.ok(slipped >= 2, `slipped ${slipped}`); assert.ok(found >= 1, `found ${found}`); assert.ok(calmed <= 1, `calm ${calmed}`); assert.equal(watched, 0);
});

test('seen through: served, with how often you called them on it', () => {
  const S = make(9); sour(S); const A = corner(S, { minutes: 5, bare: true });
  let t = A.since + 20000; while (t < A.until && !World.cornerAct(S, t)) t += 1000;
  if (t < A.until) World.cornerCall(S, t);
  let e = null; for (let u = t; !e && u < A.until + 20 * MIN; u += 30000) e = World.tick(S, u).find(x => x.type === 'served');
  assert.ok(e && e.corner && e.corner.bare === true, JSON.stringify(e && e.corner));
  assert.equal(e.corner.calls, t < A.until ? 1 : 0);
});
