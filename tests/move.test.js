// Moved partway (js/correction.js, js/world.js): up off your knee and over the arm of the sofa for the paddle or the belt, counted, with what's
// built kept; and, the count done, back across your knee to finish with the hand. Their word with the paddle in your hand sends the paddle back.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Correction = require('../js/correction.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const T0 = Date.UTC(2026, 0, 5, 8, 0), DT = 1 / 30;
const make = (implements, seed) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'],
    limits: { consequences: ['warning', 'lines', 'spanking'], implements: implements || ['hand', 'hairbrush', 'paddle', 'belt'] } },
  rules: [{ type: 'manners' }] });
const give = (S, o) => {
  World.tick(S, S.clock.t + 2 * World.HOUR); World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t);
  return World.consequence(S, World.known(S).map(b => b.id), 'spanking', o, S.clock.t);
};
const open = (g, seed) => Correction.create(Object.assign({}, g.scene, { rng: Rng.create(seed || 1), voice: Lines.voice({}), clothes: { top: 'down', bottoms: 'down', under: 'down' }, counted: !!g.scene.counted, covers: false }));
const run = (c, secs, each) => { for (let t = 0; t < secs && !c.result; t += DT) { if (each) each(c); c.update(DT); } };
const strikes = (c, n) => { let k = 0; run(c, 60, x => { if (k < n && !x.swing && !x.st.act && x.strike()) k++; }); return k; };

test('across your knee, then over the arm for the paddle, counted: what’s built stays built, and each stroke is a full one', () => {
  const S = make(), g = give(S, { implement: 'hand' }), c = open(g);
  assert.deepEqual(c.counts(), ['paddle', 'belt']);
  assert.equal(typeof g.scene.attitude, 'number', 'what attitude there’d be in a count, for later');
  strikes(c, 20); run(c, 1);
  const warm = c.distress(), marks = c.marks.cheekL + c.marks.cheekR;
  assert.ok(warm > 0.1, `warmed up: ${warm}`);
  // (not where the paddle can't go, nor the hand over the arm)
  assert.equal(c.move('arm', 'hand', { counted: false }), false);
  assert.ok(c.move('arm', 'paddle', { counted: true }));
  assert.equal(c.phase().key, 'moving'); assert.equal(c.strike(), false, 'nothing lands while they move');
  assert.equal(c.dress({ bottoms: 'up' }), false, 'nor do their clothes change partway over');
  run(c, Correction.MOVE_TIME + 0.2);
  assert.equal(c.st.position, 'arm'); assert.equal(c.st.implement, 'paddle'); assert.equal(c.st.counted, true);
  assert.ok(c.distress() > warm * 0.5, 'still warm from your knee'); assert.ok(c.marks.cheekL + c.marks.cheekR >= marks - 1e-9, 'the marks kept');
  // (a stroke is a full one now: it climbs faster than a smack did)
  const d0 = c.distress(); strikes(c, 3); assert.ok(c.distress() > d0, 'the paddle tells');
  // (the count done, back across your knee for the hand)
  assert.ok(c.move('otk', 'hand', { counted: false })); run(c, Correction.MOVE_TIME + 0.2);
  assert.equal(c.st.position, 'otk'); assert.equal(c.st.implement, 'hand'); assert.equal(c.st.counted, false);
  strikes(c, 4); c.end(); run(c, 20);
  const R = c.result; assert.equal(R.outcome, 'done');
  assert.deepEqual(R.moves.map(m => [m.position, m.implement, m.counted]), [['arm', 'paddle', true], ['otk', 'hand', false]]);
  assert.ok(R.implements.includes('paddle') && R.implements.includes('hand'));
  // (settled: weighed as the paddle, remembered as the paddle)
  const out = World.spanked(S, R, S.clock.t);
  assert.ok(out.weight >= 2.1, `the paddle's weight: ${out.weight}`);
  assert.equal(S.memory.log.filter(e => e.type === 'spanking').pop().d.implement, 'paddle');
});

test('the paddle, counted where they are; not what their terms leave out', () => {
  const c = open(give(make(), { implement: 'hand' }));
  assert.ok(c.move('otk', 'paddle', { counted: true })); run(c, 1);
  assert.equal(c.st.position, 'otk'); assert.equal(c.st.implement, 'paddle'); assert.equal(c.st.counted, true);
  const d = open(give(make(['hand', 'hairbrush']), { implement: 'hand' }));
  assert.deepEqual(d.counts(), []); assert.equal(d.move('arm', 'belt', { counted: true }), false);
});

test('their word with the paddle in your hand: it’s the paddle that goes back to later, not the hand it started with', () => {
  const S = make(), g = give(S, { implement: 'hand' }), c = open(g);
  strikes(c, 4); run(c, 0.5);
  assert.ok(c.move('arm', 'paddle', { counted: true })); run(c, Correction.MOVE_TIME + 0.2);
  strikes(c, 2); c.callWord(); run(c, 3);
  const R = c.result; assert.equal(R.outcome, 'word'); assert.equal(R.implement, 'paddle');
  const out = World.spanked(S, R, S.clock.t);
  assert.equal(out.withdrawn, 'paddle'); assert.ok(!S.sub.limits.implements.includes('paddle') && S.sub.limits.implements.includes('belt'));
});
