// The first evening's test (js/world.js firstTest): once, in front of you, something small against a rule you'll see — a treat, or
// manners — so you've something to deal with while the guide's there to say how. Never when they're asleep, out, or there's no such rule.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, DAY } = World;
const T0 = Date.UTC(2026, 0, 4, 18, 0); // (a Sunday evening: the day you met)
const make = (rules, seed) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: rules || [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }, { type: 'treats' }] });

test('the first test: treats if there’s that rule, caught in front of you, said in their own words', () => {
  const S = make(), evs = World.firstTest(S, T0 + 10 * 60e3);
  assert.equal(evs.length, 1); const e = evs[0];
  assert.equal(e.type, 'breach'); assert.equal(e.how, 'caught'); assert.ok(e.first);
  const b = S.breaches.find(x => x.id === e.breach), r = S.rules.find(x => x.id === e.rule);
  assert.equal(r.type, 'treats'); assert.equal(b.status, 'known'); assert.equal(b.how, 'caught');
  assert.ok(typeof e.text === 'string' && e.text.length > 0, 'a line of their own');
  assert.ok(World.known(S).some(x => x.id === b.id), 'there to be corrected');
});

test('manners when there are no treats to be had; nothing at all with no rule it would fit', () => {
  const S = make([{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }]);
  const [e] = World.firstTest(S, T0 + 10 * 60e3); assert.equal(S.rules.find(x => x.id === e.rule).type, 'manners');
  const N = make([{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }]);
  assert.equal(World.firstTestRule(N), null); assert.deepEqual(World.firstTest(N, T0 + 10 * 60e3), []);
  assert.equal(N.breaches.length, 0);
});

test('only ever once', () => {
  const S = make(); World.firstTest(S, T0 + 10 * 60e3);
  const n = S.breaches.length; assert.deepEqual(World.firstTest(S, T0 + HOUR), []); assert.equal(S.breaches.length, n);
});

test('not while they’re asleep: it waits till they’re up', () => {
  const S = make(); World.advance(S, T0 + 9 * HOUR); // (three in the morning)
  assert.equal(S.activity.kind, 'asleep');
  assert.deepEqual(World.firstTest(S, T0 + 9 * HOUR), []); assert.ok(!S.flags.firstTest, 'still to come');
  World.advance(S, T0 + DAY - 4 * HOUR);
  assert.notEqual(S.activity.kind, 'asleep'); assert.equal(World.firstTest(S, T0 + DAY - 4 * HOUR).length, 1);
});
