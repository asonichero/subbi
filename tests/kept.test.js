// Doing well, shown (js/world.js): a rule kept is an event, for the summary and the Lately list; and for a couple of hours after, it's
// something to praise them for (World.praiseDue), which counts for more just then.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, rules) => World.create({
  now: T0, tz: 0, seed: seed || 5, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: rules || [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }, { type: 'chores', params: { chore: 'washing-up', time: '19:00' } }, { type: 'manners' }],
});

test('a rule kept is an event, with the rule, as well as a memory', () => {
  let kept = 0, mem = 0;
  for (const seed of [1, 2, 3]) {
    const S = make(seed), ev = [];
    for (let t = T0 + HOUR; t <= T0 + 3 * DAY; t += HOUR) ev.push(...World.advance(S, t, { present: false }));
    const k = ev.filter(e => e.type === 'kept'); kept += k.length;
    for (const e of k) assert.ok(S.rules.some(r => r.id === e.rule), 'it names a rule of yours');
    mem += S.memory.log.filter(e => e.type === 'kept').length;
  }
  assert.ok(kept > 0, `kept: ${kept}`); assert.equal(kept, mem, 'one event for every rule kept');
});

test('something to praise them for: a rule kept or a thing done as asked, for two hours, till you praise them; and praise counts for more', () => {
  const S = make(); World.advance(S, T0 + 2 * HOUR); let t = S.clock.t;
  assert.equal(World.praiseDue(S, t).type, 'checkin', 'checked in on time, at nine');
  World.advance(S, T0 + 4 * HOUR); assert.equal(World.praiseDue(S, S.clock.t), null, 'two hours on, it’s gone');
  const rule = S.rules.find(r => r.type === 'chores');
  World.advance(S, Date.UTC(2026, 0, 5, 18, 55)); S.needs.fed = 1; World.force(S, 'chores', { dishes: 0 });
  World.advance(S, Date.UTC(2026, 0, 5, 20, 0)); t = S.clock.t;
  const pd = World.praiseDue(S, t);
  assert.ok(pd, 'the washing-up rule kept, with the sink clear'); assert.equal(pd.rule, rule.id); assert.equal(pd.type, 'chores');
  // (not while they're sulking or asleep)
  S.flags.sulkUntil = t + HOUR; assert.equal(World.praiseDue(S, t), null); S.flags.sulkUntil = 0;
  // (praised: done, and for half as much again)
  const att = S.needs.attention; const r = World.care(S, 'praise', t + 10 * MIN);
  assert.ok(r.ok); assert.ok(r.effect > 0.9, `praise counted for more: ${r.effect}`); assert.ok(S.needs.attention > att);
  assert.equal(World.praiseDue(S, t + 10 * MIN), null, 'praised, there’s nothing more to praise for that');
  // (done as you asked, too)
  World.force(S, 'chores', { mess: 0.8 }); World.force(S, 'answer', { next: 'does' }); World.chore(S, 'tidy', 'tell', t + 3 * HOUR);
  assert.deepEqual(World.praiseDue(S, t + 3 * HOUR), { what: 'tidy', t: t + 3 * HOUR });
  // (asking before a treat isn't for praising: answering them is)
  const T = make(4, [{ type: 'treats' }]); World.advance(T, T0 + HOUR); T.memory.log.push({ t: T.clock.t, type: 'kept', d: { rule: T.rules[0].id }, s: 0.15 });
  assert.equal(World.praiseDue(T, T.clock.t), null);
});
