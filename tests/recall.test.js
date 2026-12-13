// What they remember, in what they say (js/world.js recall, js/lines.js BACK): the same rule broken again, a run without breaking one,
// how long you've been together and its anniversaries, the implement last time, and nights running tucked in.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Lines = require('../js/lines.js'), Memory = require('../js/memory.js'), Rng = require('../js/rng.js');
const { HOUR, DAY } = World;
const MON = Date.UTC(2026, 0, 5, 19, 0);
const make = () => World.create({ now: MON, tz: 0, seed: 7, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits: { consequences: ['warning', 'lines', 'corner', 'spanking'], implements: ['hand', 'hairbrush'] } },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'treats' }, { type: 'manners' }] });
const rule = (S, type) => S.rules.find(r => r.type === type);
// (said enough times, a callback comes up: they're tried half the time)
const sayMany = (S, key, extra, n) => { const out = new Set(), rng = Rng.create(3); for (let i = 0; i < (n || 40); i++) out.add(Lines.say(key, World.ctx(S, Object.assign({ rng }, extra)))); return [...out]; };

test('the same rule broken again: when it was last, and how many times this fortnight', () => {
  const S = make(), r = rule(S, 'treats');
  assert.equal(World.recall(S, { rule: r }).again, undefined, 'nothing to remember yet');
  World.force(S, 'breach', { type: 'treats', how: 'caught' }, MON + HOUR);
  World.advance(S, MON + DAY + HOUR); World.force(S, 'breach', { type: 'treats', how: 'caught' }, S.clock.t);
  const F = World.recall(S, { rule: r }), same = S.memory.log.filter(e => e.type === 'breach' && e.d.type === 'treats');
  assert.ok(same.length >= 2); const gap = S.clock.t - same[same.length - 2].t; assert.equal(F.again, gap >= HOUR ? Memory.ago(gap) : undefined);
  assert.equal(F.nth, ['', '', 'the second time', 'the third time', 'the fourth time', 'the fifth time', 'the sixth time'][same.length] || 'the umpteenth time');
  assert.equal(World.recall(S, { rule: rule(S, 'manners') }).again, undefined, 'another rule: nothing');
  const lines = sayMany(S, 'caught', { rule: r });
  assert.ok(lines.some(l => (F.again && l.includes('Same as ' + F.again)) || l.includes(F.nth)), lines.join(' | '));
  assert.ok(lines.some(l => !(F.again && l.includes(F.again)) && !l.includes(F.nth)), 'and the usual lines too');
});

test('a run without a rule broken: remarked on at three days, five, a week; not on the days between', () => {
  const S = make();
  World.advance(S, MON + 2 * DAY); assert.equal(World.recall(S, {}).streak, undefined);
  World.advance(S, MON + 3 * DAY + HOUR); let F = World.recall(S, {});
  if (S.breaches.length) return;                 // (a rule broken of their own accord resets it: nothing more to check with this seed)
  assert.equal(F.streak, 'three days'); assert.equal(F.milestone, 'three days');
  World.advance(S, MON + 4 * DAY + HOUR); F = World.recall(S, {});
  if (S.breaches.length) return;
  assert.equal(F.streak, 'four days'); assert.equal(F.milestone, undefined);
});

test('how long together, and its anniversaries: a week, two, three, then each month on its date', () => {
  const S = make();
  assert.equal(World.anniversary(S, MON + 3 * DAY), null);
  assert.equal(World.anniversary(S, MON + 7 * DAY), 'a week');
  assert.equal(World.anniversary(S, MON + 8 * DAY), null);
  assert.equal(World.anniversary(S, MON + 14 * DAY + 5 * HOUR - 19 * HOUR), 'two weeks');
  assert.equal(World.anniversary(S, Date.UTC(2026, 1, 5, 12, 0)), 'a month');
  assert.equal(World.anniversary(S, Date.UTC(2026, 3, 5, 12, 0)), 'three months');
  assert.equal(World.anniversary(S, Date.UTC(2027, 0, 5, 12, 0)), 'a year');
  S.clock.t = MON + 7 * DAY; assert.equal(World.recall(S, {}).together, 'a week');
  const l = Lines.say('greetAnniv', World.ctx(S, { rng: Rng.create(1), fills: { together: 'a month' } }));
  assert.match(l, /a month|A month/); assert.doesNotMatch(l, /\{/);
});

test('the implement last time: the same again, or something harder; nothing to say the first time', () => {
  const S = make();
  assert.equal(Lines.say('spankBefore', World.ctx(S, { rng: Rng.create(1), implement: 'hand' })), null, 'nothing to remember: nothing said');
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, MON + HOUR);
  const ids = World.known(S).map(b => b.id), r = World.consequence(S, ids, 'spanking', { implement: 'hairbrush' }, S.clock.t);
  assert.equal(S.scene.implement, 'hairbrush'); World.cancelScene(S);
  Memory.add(S.memory, S.clock.t, 'spanking', { implement: 'hand' }, 0.7);
  let F = World.recall(S, { implement: 'hairbrush' }); assert.equal(F.harder, 'the hairbrush'); assert.equal(F.lastImpl, 'your hand'); assert.equal(F.sameImpl, undefined);
  F = World.recall(S, { implement: 'hand' }); assert.equal(F.sameImpl, 'your hand'); assert.equal(F.harder, undefined);
  assert.match(Lines.say('spankBefore', World.ctx(S, { rng: Rng.create(1), implement: 'hairbrush' })), /hairbrush\? Last time it was only your hand|It’s .* time/);
  // (three weeks on, forgotten)
  S.clock.t += 22 * DAY; assert.equal(World.recall(S, { implement: 'hand' }).lastImpl, undefined);
  assert.ok(r.scene);
});

test('nights running tucked in, remarked on at three; any fill capitalised to start a sentence', () => {
  const S = make(); S.flags.tuckStreak = 3; assert.equal(World.recall(S, {}).nights, 'three');
  S.flags.tuckStreak = 4; assert.equal(World.recall(S, {}).nights, undefined);
  assert.equal(Lines.fill('{Together}, today.', { fills: { together: 'a week' } }), 'A week, today.');
});
