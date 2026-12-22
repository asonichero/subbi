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
  rules: rules || [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'tidy', params: { time: '09:00' } }, { type: 'chores', params: { chore: 'washing-up', time: '19:00' } }, { type: 'manners' }],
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

test('a reminder to praise them, not praised in a while: a rule kept or a thing done as asked, for two hours; put away; and praise counts for more', () => {
  const S = make(); World.advance(S, T0 + 2 * HOUR); let t = S.clock.t;
  assert.equal(World.praiseDue(S, t).type, 'tidy', 'the room tidy, at nine');
  World.advance(S, T0 + 4 * HOUR); assert.equal(World.praiseDue(S, S.clock.t), null, 'two hours on, it’s gone');
  const rule = S.rules.find(r => r.type === 'chores');
  World.advance(S, Date.UTC(2026, 0, 5, 18, 55)); S.needs.fed = 1; World.force(S, 'chores', { dishes: 0 });
  World.advance(S, Date.UTC(2026, 0, 5, 20, 0)); t = S.clock.t;
  // (bratting while you were away, still to deal with: nothing to praise till then)
  assert.ok(S.pending.some(p => p.kind === 'brat')); assert.equal(World.praiseDue(S, t), null);
  S.pending = S.pending.filter(p => p.kind !== 'brat');
  const pd = World.praiseDue(S, t);
  assert.ok(pd, 'the washing-up rule kept, with the sink clear'); assert.equal(pd.rule, rule.id); assert.equal(pd.type, 'chores');
  // (not while they're sulking or asleep)
  S.flags.sulkUntil = t + HOUR; assert.equal(World.praiseDue(S, t), null); S.flags.sulkUntil = 0;
  // (praised: done, and for half as much again)
  const att = S.needs.attention; const r = World.care(S, 'praise', t + 10 * MIN);
  assert.ok(r.ok); assert.ok(r.effect > 0.9, `praise counted for more: ${r.effect}`); assert.ok(S.needs.attention > att);
  assert.equal(World.praiseDue(S, t + 10 * MIN), null, 'praised, there’s nothing more to praise for that');
  // (done as you asked, too: but only as a reminder, once you've not praised them in a while. Fed, and not sulking, so free when you ask)
  S.needs.fed = 1; World.advance(S, t + 2 * HOUR); S.flags.sulkUntil = 0; World.force(S, 'chores', { mess: 0.8 }); World.force(S, 'answer', { next: 'does' });
  const told = World.chore(S, 'tidy', 'tell', t + 2 * HOUR); assert.ok(told.started);
  assert.equal(World.praiseDue(S, t + 2 * HOUR), null, 'praised two hours ago: no need of a reminder');
  // (once it's done, as long as it takes)
  World.advance(S, told.until); S.flags.sulkUntil = 0; const x = told.until + 5 * MIN;
  S.last.praise -= 8 * HOUR;                     // (as if it had been a while)
  const clear = () => { for (const b of S.breaches) if (b.status === 'known') b.status = 'excused'; S.pending = S.pending.filter(p => p.kind !== 'brat'); };
  clear(); assert.deepEqual(World.praiseDue(S, x), { what: 'tidy', t: told.until });
  // (put away: not now, nor for as long again)
  assert.equal(World.hushPraise(S, x).until, x + 8 * HOUR); assert.equal(World.praiseDue(S, x), null);
  S.flags.praiseHush = 0; assert.ok(World.praiseDue(S, x), 'only that held it back');
  // (not with something still to answer for: a kept rule doesn't outweigh it)
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, x); assert.equal(World.praiseDue(S, x), null);
  // (asking before a treat isn't for praising: answering them is)
  const T = make(4, [{ type: 'treats' }]); World.advance(T, T0 + HOUR); T.memory.log.push({ t: T.clock.t, type: 'kept', d: { rule: T.rules[0].id }, s: 0.15 });
  assert.equal(World.praiseDue(T, T.clock.t), null);
});
