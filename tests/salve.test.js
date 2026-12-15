// Their marks, looked at and seen to (js/world.js): marks fade as they always have, and sitting on them stings for the evening, not the next
// day: the tenderness goes well before the marks do. Told to show you, they let you, grumble, or refuse; the cream eases it for four hours,
// and the marks and the tenderness both go twice as fast for those hours, there or as the spanking ends; and sore, not seen to, with you
// there, they may ask for it.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Rng = require('../js/rng.js'), Sim = require('../tools/simulate.js');
const { HOUR, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 12, 0);
const make = seed => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'repetition', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] });
const RED = { cheekL: 0.8, cheekR: 0.75, sitspotL: 0.6, sitspotR: 0.6, thighsL: 0.1, thighsR: 0.1 };
const marked = (seed, mk) => { const S = make(seed); World.tick(S, T0 + MIN); World.force(S, 'marks', mk || RED, S.clock.t); return S; };

const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} against ${b}`);
test('tender for the evening, not the next day; the cream eases it for four hours, and the marks and the tenderness go twice as fast while it’s working', () => {
  const A = marked(), B = marked(); let t = A.clock.t;
  const RB = World.marksReport(B, t);
  assert.equal(World.status(A).sore, true);
  near((RB.tenderTill - t) / HOUR, World.tenderFor(0.8), 'tender for as long as their reddest is worth');
  assert.ok(RB.tenderTill - t > 5 * HOUR && RB.tenderTill - t < 7 * HOUR, 'red: about six hours'); assert.ok(RB.seenTill - t > 20 * HOUR, 'and to be seen for about a day');
  const r = World.salve(A, t); assert.ok(r.ok); assert.equal(r.until, t + World.SALVE_HOURS * HOUR);
  assert.equal(World.status(A).sore, false); assert.equal(World.status(A).salved, true);
  const RA = World.marksReport(A, t);
  near((RB.seenTill - RA.seenTill) / HOUR, World.SALVE_HOURS * (World.SALVE_HEAL - 1), 'the report: faded from sight four hours sooner for it');
  near((RA.tenderTill - t) / HOUR, World.tenderFor(0.8) / World.SALVE_HEAL, 'and tender for half as long');
  World.tick(A, t + 3 * HOUR); World.tick(B, t + 3 * HOUR);
  assert.equal(World.status(A).sore, false, 'three hours on, still eased');
  near(A.marks.cheekL / RED.cheekL, Math.exp(-6 / 8), 'three hours of cream, six hours’ fading'); near(B.marks.cheekL / RED.cheekL, Math.exp(-3 / 8), 'without it, three');
  World.tick(A, t + 4.5 * HOUR); World.tick(B, t + 4.5 * HOUR);
  assert.equal(World.status(A).sore, false, 'the cream worn off, and the tenderness gone with it'); assert.equal(World.status(A).marks, true, 'though the marks still show');
  assert.equal(World.status(B).sore, true, 'without it, still tender');
  near(A.marks.cheekL / B.marks.cheekL, Math.exp(-4 / 8), 'four hours ahead');
  World.tick(A, t + 9 * HOUR); World.tick(B, t + 9 * HOUR); near(A.marks.cheekL / B.marks.cheekL, Math.exp(-4 / 8), 'and then fading as ever');
  assert.equal(World.status(B).sore, false, 'nine hours on, not tender without it either'); assert.equal(World.status(B).marks, true);
  // (more before it's worn off: four hours from then)
  const C = marked(); World.salve(C, t); World.tick(C, t + 3 * HOUR); assert.equal(World.salve(C, t + 3 * HOUR).again, true);
  World.tick(C, t + 7 * HOUR); assert.equal(World.status(C).salved, false); near(C.marks.cheekL / RED.cheekL, Math.exp(-14 / 8), 'seven hours of cream');
  assert.equal(World.salve(make(), t).reason, 'noMarks', 'nothing to put it on');
});

test('light, and nothing lingers: a handful of swats over their clothes leaves a flush that fades, not a seat sore to sit on', () => {
  const L = marked(4, { cheekL: 0.09, cheekR: 0.08 }), t = L.clock.t, R = World.marksReport(L, t);
  assert.ok(R.level === 'faint' && !R.tender); assert.equal(World.status(L).sore, false, 'not sore');
  assert.ok(World.MARK_SORE > 0.09 && World.MARK_SORE <= 0.3, 'the line: under pink');
  // (and light on top of tender: still tender, while the marks last)
  const T = marked(5, { cheekL: 0.4 }); assert.equal(World.status(T).sore, true);
  World.force(T, 'marks', { cheekL: 0.12 }, t); assert.equal(World.status(T).sore, true, 'what was there before still is');
  // (an old save, from before the line: as it was, tender while marked)
  const O = marked(6, { cheekL: 0.1 }); delete O.flags.tender; delete O.flags.tenderH; assert.equal(World.status(O).sore, true);
  // (a save from before the hours: as long as the marks as they are now are worth)
  const P = marked(7); delete P.flags.tenderH; near((World.marksReport(P, P.clock.t).tenderTill - P.clock.t) / HOUR, World.tenderFor(0.8), 'from the marks');
});

test('the tenderness goes first, long before the marks; cream on partway takes the rest of it in half the time', () => {
  const C = marked(), D = marked(), t = C.clock.t, R = World.marksReport(C, t);
  assert.ok(R.tenderTill < R.seenTill, 'tender for less long than they show');
  const tc = t + 2 * HOUR; World.tick(C, tc); World.tick(D, tc);
  const left = (World.marksReport(C, tc).tenderTill - tc) / HOUR; near(left, World.tenderFor(0.8) - 2, 'two hours of it gone');
  World.salve(C, tc); near((World.marksReport(C, tc).tenderTill - tc) / HOUR, left / 2, 'the rest of it in half the time');
  World.tick(D, R.tenderTill + 10 * MIN); assert.equal(World.status(D).sore, false, 'without it, gone when it said'); assert.equal(World.status(D).marks, true, 'the marks still there');
  World.tick(D, R.seenTill + 10 * MIN); assert.equal(World.status(D).marks, false, 'then faded from sight, and gone');
  // (lighter, sooner: just past the line, a couple of hours; at their reddest, still not into the next day)
  const lo = World.tenderFor(World.MARK_SORE), hi = World.tenderFor(1); assert.ok(lo > 1.5 && lo < 2.5, 'just past the line: ' + lo); assert.ok(hi > 6 && hi < 8, 'at the reddest: ' + hi);
  assert.equal(World.tenderFor(World.MARK_SORE - 0.01), 0, 'under the line: none');
});

test('a new spanking over the cream: sore again; cream as the spanking ends: seen to', () => {
  for (const salve of [false, true]) {
    const S = marked(4); World.salve(S, S.clock.t);
    World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t + 10 * MIN);
    const { scene } = World.consequence(S, World.known(S).map(b => b.id), 'spanking', { implement: 'hand' }, S.clock.t + 10 * MIN);
    const res = Sim.spank(S, scene, 0.9, 1, Rng.create(4)); res.salve = salve;
    World.spanked(S, res, S.clock.t + 15 * MIN); S.clock.t += 15 * MIN;
    assert.equal(World.status(S).sore, !salve, salve ? 'cream as it ended' : 'freshly marked over the cream');
    if (salve) assert.ok(S.memory.log.some(e => e.type === 'salve' && e.d.during));
  }
});

test('told to show you: they let you, and it settles them; grumbling is back-talk; refusing is a rule broken to your face', () => {
  const S = marked(); let t = S.clock.t;
  World.force(S, 'answer', { next: 'does' }); const st = S.needs.structure;
  const r = World.checkMarks(S, t); assert.ok(r.ok); assert.equal(r.answer, 'does'); assert.ok(r.text && r.said);
  assert.equal(r.report.level, 'red'); assert.deepEqual(r.report.where, ['cheeks', 'sit spots']);
  assert.ok(r.report.seenTill > t + 20 * HOUR && r.report.seenTill < t + 30 * HOUR, 'red: visible for about a day');
  assert.ok(S.needs.structure > st, 'it settles them');
  // (again straight away: nothing more for it)
  World.force(S, 'answer', { next: 'does' }); const st2 = S.needs.structure; World.checkMarks(S, t + MIN); assert.ok(S.needs.structure <= st2 + 1e-9);
  // (with attitude: the manners rule; refused: the told rule, and bratting to deal with)
  World.force(S, 'answer', { next: 'attitude' }); const a = World.checkMarks(S, t + 2 * MIN);
  assert.equal(a.answer, 'attitude'); assert.equal(S.breaches.find(b => b.id === a.breach).type, 'manners');
  World.force(S, 'answer', { next: 'refuses' }); const n = World.checkMarks(S, t + 3 * MIN);
  assert.equal(n.answer, 'refuses'); assert.ok(!n.report, 'no look');
  assert.ok(S.pending.some(p => p.id === n.brat)); assert.ok(S.breaches.some(b => b.type === 'told' && b.status === 'known'));
  // (offered the cream, or asked for it: no question of refusing)
  World.force(S, 'answer', { next: 'refuses' }); assert.equal(World.checkMarks(S, t + 4 * MIN, { offer: true }).answer, 'offer');
  assert.equal(World.checkMarks(S, t + 5 * MIN, { asked: true }).answer, 'asked');
});

test('nothing to look at, or not now: no marks, asleep', () => {
  const S = make(); World.tick(S, T0 + MIN); assert.equal(World.checkMarks(S, S.clock.t).reason, 'noMarks');
  const N = marked(); N.marks = { cheekL: 1 }; World.advance(N, T0 + 14 * HOUR); assert.equal(N.activity.kind, 'asleep');
  assert.equal(World.checkMarks(N, N.clock.t).reason, 'asleep');
});

test('how they look, as they fade: red, pink, faint, then gone', () => {
  const S = marked(5, { cheekL: 0.9, cheekR: 0.9 }); const seen = [];
  for (let h = 0; h < 40; h += 0.5) { World.tick(S, T0 + MIN + h * HOUR); const r = World.marksReport(S, S.clock.t); if (seen[seen.length - 1] !== r.level) seen.push(r.level); }
  assert.deepEqual(seen, ['red', 'pink', 'faint', 'none']);
});

test('sore and not seen to, with you there: they ask; not now, and they don’t ask again for a while; seen to, it’s dropped', () => {
  const S = marked(6); Object.assign(S.rel, { comfort: 0.9, defiance: 0 });
  let p = null, t = S.clock.t;
  for (let i = 1; i <= 48 && !p; i++) { World.tick(S, t + i * 5 * MIN); p = S.pending.find(x => x.kind === 'request' && x.what === 'salve'); }
  assert.ok(p, 'asked within four hours'); assert.ok(p.t - t >= 45 * MIN, 'not straight away'); assert.ok(p.text);
  assert.equal(World.answer(S, p.id, false, S.clock.t).what, 'salve');
  t = S.clock.t; for (let i = 1; i <= 30; i++) World.tick(S, t + i * 5 * MIN);
  assert.ok(!S.pending.some(x => x.what === 'salve'), 'not again within a couple of hours');
  // (asked again later, then seen to: the asking's done)
  World.force(S, 'request', { what: 'salve' }, S.clock.t); assert.ok(S.pending.some(x => x.what === 'salve'));
  World.checkMarks(S, S.clock.t, { asked: true }); World.salve(S, S.clock.t, { asked: true });
  assert.ok(!S.pending.some(x => x.what === 'salve'));
  // (gone without being seen to: dropped too)
  World.force(S, 'request', { what: 'salve' }, S.clock.t); S.marks = {}; World.tick(S, S.clock.t + 5 * MIN);
  assert.ok(!S.pending.some(x => x.what === 'salve'));
});
