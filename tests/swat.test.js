// A playful swat in passing (js/world.js swat): how they take it, by how they are; never in the corner; over and over, it wears thin.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, limits) => World.create({
  now: T0, tz: 0, seed: seed || 5, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }],
});
const free = S => { S.needs.fed = 1; World.advance(S, T0 + 2 * HOUR); S.activity = { kind: 'idle', since: S.clock.t }; S.flags.sulkUntil = 0; S.pending = []; return S.clock.t; };

test('warm and well: a yelp and a grin, or, in the mood to play, an invitation; over and over, enough', () => {
  const hows = {};
  for (let seed = 1; seed <= 30; seed++) {
    const S = make(seed), t = free(S); S.flags.playUrge = 0.5;
    Object.assign(S.rel, { resentment: 0, defiance: 0.2, comfort: 0.8, submission: 0.7, desire: 0.9 });
    const r = World.swat(S, t); assert.ok(r.ok && r.text, JSON.stringify(r)); hows[r.how] = (hows[r.how] || 0) + 1;
    if (r.how === 'bid') { const p = S.pending.find(x => x.id === r.request); assert.ok(p && p.kind === 'request' && p.what === 'scene'); }
  }
  assert.ok(hows.bid >= 8 && hows.giggle >= 6, JSON.stringify(hows));
  const S = make(3), t = free(S); S.flags.playUrge = 0; const res = S.rel.resentment;
  const seq = [0, 1, 2, 3].map(i => World.swat(S, t + i * MIN).how);
  assert.deepEqual(seq, ['giggle', 'again', 'again', 'enough']); assert.ok(S.rel.resentment > res);
  // (spread out, it's fresh each time)
  assert.equal(World.swat(S, t + 30 * MIN).how, 'giggle');
});

test('sour, sulking, guarded, tender or hurt: taken as they are', () => {
  let S = make(1), t = free(S); S.rel.resentment = 0.5; const r0 = S.rel.resentment;
  assert.equal(World.swat(S, t).how, 'sour'); assert.ok(S.rel.resentment > r0);
  S = make(1); t = free(S); S.flags.sulkUntil = t + HOUR; assert.equal(World.swat(S, t).how, 'sour');
  S = make(1); t = free(S); S.rel.desire = World.GUARDED - 0.05; S.rel.resentment = 0; assert.equal(World.swat(S, t).how, 'guarded');
  S = make(1); t = free(S); S.marks = { left: 0.4, right: 0.4 }; S.flags.tender = true; S.flags.markedAt = t - HOUR; S.rel.resentment = 0;
  assert.equal(World.swat(S, t).how, 'sore', 'warm and tender: told off for it');
  S.rel.desire = (World.WARM + World.GUARDED) / 2; assert.equal(World.swat(S, t + 20 * MIN).how, 'smarts');
  S = make(1); t = free(S); S.rel.desire = (World.WARM + World.GUARDED) / 2; S.rel.resentment = 0; assert.equal(World.swat(S, t).how, 'startled');
});

test('never in the corner, at their lines, or if a spanking isn’t in their terms: an ordinary tap', () => {
  let S = make(1), t = free(S); S.activity = { kind: 'corner', since: t, until: t + 10 * MIN };
  assert.equal(World.swat(S, t).ok, false); assert.equal(S.flags.swats, undefined);
  S.activity = { kind: 'lines', since: t, until: t + 10 * MIN }; assert.equal(World.swat(S, t).ok, false);
  S = make(1, { consequences: ['warning', 'lines', 'corner'] }); t = free(S); assert.equal(World.swat(S, t).ok, false);
  // (at the hob, though, it's a swat: hands full, never an invitation)
  S = make(1); t = free(S); S.flags.playUrge = 0.9; S.activity = { kind: 'eating', since: t, until: t + 30 * MIN, own: true, cooked: t + 15 * MIN };
  const r = World.swat(S, t); assert.ok(r.ok && r.how !== 'bid');
});
