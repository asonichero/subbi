// The paddle and the belt, counted (js/world.js, js/correction.js, js/discipline.js): a stroke a tap, as many as you set, and each a full one,
// so a dozen at Firm takes most to the edge; the hand and the hairbrush as they were.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Correction = require('../js/correction.js'), Discipline = require('../js/discipline.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = seed => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'],
    limits: { consequences: ['warning', 'lines', 'spanking'], implements: ['hand', 'hairbrush', 'paddle', 'belt'] } },
  rules: [{ type: 'manners' }] });
const give = (S, o) => {
  World.tick(S, S.clock.t + 2 * World.HOUR); World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t);
  return World.consequence(S, World.known(S).map(b => b.id), 'spanking', o, S.clock.t);
};

test('the paddle and the belt are counted, as many as you set; the hand isn’t', () => {
  assert.deepEqual(give(make(), { implement: 'paddle' }).scene.counted.n, Discipline.DETAILS.spanking.strokes[2]);
  assert.equal(give(make(), { implement: 'belt', strokes: 100 }).scene.counted.n, Discipline.DETAILS.spanking.strokes[1], 'no more than the most');
  assert.equal(give(make(), { implement: 'paddle', strokes: 8 }).scene.counted.n, 8);
  assert.equal(give(make(), { implement: 'hand' }).scene.counted, null);
  // (sour, and there's attitude in the count)
  const S = make(); Object.assign(S.rel, { resentment: 0.4, defiance: 0.8 });
  const sour = give(S, { implement: 'paddle' }).scene.counted.attitude, calm = give(make(), { implement: 'paddle' }).scene.counted.attitude;
  assert.ok(sour > calm, `${sour} > ${calm}`);
});

test('more strokes weigh more, before it’s given; the hand as it was', () => {
  const w = n => Discipline.weight('spanking', { implement: 'paddle', strokes: n });
  assert.ok(w(6) < w(12) && w(12) < w(30), `${w(6)} < ${w(12)} < ${w(30)}`);
  assert.equal(Discipline.weight('spanking', { implement: 'hand' }), 2.6);
});

test('counted, each stroke is a full one: a dozen or so at Firm, bare, to the edge', () => {
  const edge = counted => {
    const S = make(2); World.tick(S, T0 + 2 * World.HOUR);
    const rng = Rng.create(2), c = Correction.create({ profile: S.sub, rel: S.rel, position: 'otk', implement: 'paddle', clothes: { top: 'down', bottoms: 'down', under: 'down' },
      marks: {}, rng, voice: Lines.voice(World.ctx(S, { rng })), covers: false, counted, warm: 1 });
    let n = 0;
    for (let t = 0; t < 300 && n < 80 && c.distress() < 1 && !c.st.word; t += 1 / 30) { if (!c.swing && c.st.phase === 'turn' && !c.st.ending && c.strike()) n++; c.update(1 / 30); }
    return n;
  };
  const yes = edge(true), no = edge(false);
  assert.ok(yes >= 6 && yes <= 18, `counted: ${yes} strokes`); assert.ok(no > yes * 1.5, `uncounted: ${no}`);
});

test('over the arm of the sofa: the belt always, anything else if you’d rather; a correction starts with the hand across your knee', () => {
  assert.equal(give(make(), { implement: 'belt' }).scene.position, 'arm');
  assert.equal(give(make(), { implement: 'paddle', position: 'arm' }).scene.position, 'arm');
  assert.equal(give(make(), { implement: 'paddle' }).scene.position, 'otk');
  assert.equal(give(make(), { implement: 'hand', position: 'arm' }).scene.position, 'otk');
  assert.ok(!Correction.WHERE.belt.includes('otk') && Correction.WHERE.paddle.includes('arm') && Correction.WHERE.hand.includes('arm') && Correction.WHERE.spoon.includes('arm'));
  const g = give(make(), { implement: 'belt' }), c = Correction.create(Object.assign({}, g.scene, { rng: Rng.create(1), voice: Lines.voice({}), warm: 1 }));
  assert.equal(c.st.position, 'arm'); assert.equal(c.st.implement, 'belt');
});

test('the belt lands across both at once: as much on each, whichever side', () => {
  const S = make(4); World.tick(S, T0 + 2 * World.HOUR);
  const c = Correction.create({ profile: S.sub, rel: S.rel, position: 'arm', implement: 'belt', clothes: { top: 'down', bottoms: 'down', under: 'down' }, marks: {},
    rng: Rng.create(4), voice: Lines.voice({}), covers: false, counted: true, side: 'R', warm: 1 });
  c.set({ side: 'R' });
  for (let t = 0, n = 0; t < 60 && n < 3; t += 1 / 30) { if (!c.swing && c.st.phase === 'turn' && !c.st.ending && c.strike()) n++; c.update(1 / 30); }
  for (let i = 0; i < 30; i++) c.update(1 / 30);
  assert.ok(c.marks.cheekR > 0.1, `marked: ${c.marks.cheekR}`); assert.ok(Math.abs(c.marks.cheekR - c.marks.cheekL) < 1e-9, `${c.marks.cheekR} = ${c.marks.cheekL}`);
});

test('the view over the arm draws, with each kind of bottoms, up and down', () => {
  const Scene = require('../js/ui/scene.js');
  for (const bottomsStyle of ['trousers', 'skirt', 'shorts']) for (const C of [{ bottoms: 'up', under: 'up' }, { bottoms: 'down', under: 'down' }]) {
    const F = Scene.frame({ bottomsStyle }, 'f', { t: 1, position: 'arm', clothes: Object.assign({ top: 'down' }, C), marks: { thighsL: 0.5 }, implement: 'belt', area: 'thighs', swing: { phase: 'contact', t: 0, side: 'L' } });
    assert.equal(F.data.length, F.w * F.h * 4);
    assert.ok(F.contact && F.contact[1] === Scene.A_ARM && F.contact[0] < 135, 'across both, on the backs of the thighs');
  }
});
