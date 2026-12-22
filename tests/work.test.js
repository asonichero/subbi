// Working hours (js/world.js): on their working days they go out to work, as you do; back when it's over. Attention drains slower; nothing
// happens at home while it's empty; a chore that comes due while they're out is seen to when they're home.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, DAY, MIN } = World;
const MON = Date.UTC(2026, 0, 5, 7, 0);      // (a Monday, seven in the morning, tz 0; they're met the evening before, on the Sunday)
const WORK = { from: '09:00', to: '17:00' };
const make = (work, seed, rules, at) => World.create({
  now: at || MON - 12 * HOUR, tz: 0, seed: seed || 5, title: 'Sir', schedule: { wake: '07:00', bed: '23:00', work },
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: rules || [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }],
});
const runTo = (S, until, present) => { const ev = []; for (let t = S.clock.t + 15 * MIN; t <= until; t += 15 * MIN) ev.push(...World.advance(S, t, { present: !!present })); return ev; };

test('their day, checked: weekdays by default; work after they’re up, and over an hour before bed', () => {
  assert.deepEqual(make(WORK).schedule.work, { from: '09:00', to: '17:00', days: [1, 2, 3, 4, 5], mode: 'out' });
  assert.equal(make(null).schedule.work, null);
  assert.throws(() => make({ from: '17:00', to: '09:00' }), /finish after it starts/);
  assert.throws(() => make({ from: '06:00', to: '14:00' }), /before {theyre} up/);
  assert.throws(() => make({ from: '14:00', to: '22:30' }), /an hour or more before {their} bedtime/);
  assert.throws(() => make({ from: '09:00', to: '17:00', days: [] }), /Which days/);
  // (changed later: on, and off again)
  const S = make(null); World.editYou(S, { work: WORK }, MON + HOUR); assert.equal(S.schedule.work.to, '17:00');
  World.editYou(S, { work: null }, MON + HOUR); assert.equal(S.schedule.work, null);
});

test('off to work on a weekday, home when it’s over; at home at the weekend', () => {
  const S = make(WORK), ev = runTo(S, MON + 2 * HOUR + 15 * MIN);
  const out = ev.find(e => e.type === 'out'); assert.ok(out, 'gone to work');
  assert.equal(S.activity.kind, 'out'); assert.equal(World.status(S).out, Date.UTC(2026, 0, 5, 17, 0)); assert.equal(S.pastime, null);
  const home = runTo(S, Date.UTC(2026, 0, 5, 17, 15)).find(e => e.type === 'home'); assert.ok(home); assert.ok(['idle', 'eating'].includes(S.activity.kind), 'home, and free (or cooking their dinner)');
  // (Saturday: home all day)
  const W = make(WORK); const sat = runTo(W, Date.UTC(2026, 0, 10, 13, 0));
  assert.ok(!sat.filter(e => e.t >= Date.UTC(2026, 0, 10)).some(e => e.type === 'out'), 'no work on Saturday');
  assert.equal(sat.filter(e => e.type === 'out').length, 5, 'Monday to Friday');
});

test('at work: nothing happens at home, and they can’t be looked after or corrected till they’re back', () => {
  const S = make(WORK, 3, [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'treats' }, { type: 'manners' }]);
  runTo(S, Date.UTC(2026, 0, 5, 9, 15)); assert.equal(S.activity.kind, 'out');
  const mess = S.room.mess, dishes = S.room.dishes;
  const ev = runTo(S, Date.UTC(2026, 0, 5, 16, 45));
  for (const k of ['fended', 'brat', 'breach', 'pastime', 'washed', 'nap', 'request']) assert.ok(!ev.some(e => e.type === k), `nothing at home: ${k}`);
  assert.equal(S.room.mess, mess); assert.equal(S.room.dishes, dishes);
  assert.deepEqual(World.care(S, 'cuddle', S.clock.t), { ok: false, reason: 'out' });
  assert.equal(World.chore(S, 'tidy', 'tell', S.clock.t).reason, 'out');
  assert.equal(World.dayTalk(S, S.clock.t).reason, 'out');
  assert.throws(() => World.consequence(S, [], 'lines', { count: 10 }, S.clock.t), /at work/);
});

test('attention drains slower at work than left at home; hunger too, for lunch there', () => {
  const W = make(WORK), H = make(null);
  for (const S of [W, H]) { runTo(S, Date.UTC(2026, 0, 5, 9, 0)); Object.assign(S.needs, { attention: 0.9, fed: 0.9, fun: 0.9 }); runTo(S, Date.UTC(2026, 0, 5, 16, 30)); }
  assert.ok(W.needs.attention > H.needs.attention + 0.2, `attention: at work ${W.needs.attention.toFixed(2)}, at home ${H.needs.attention.toFixed(2)}`);
  assert.ok(W.needs.fed > 0.4, `fed after a day at work: ${W.needs.fed.toFixed(2)}`);
});

test('a chore come due while they’re out is seen to once they’re home; up, they page you before they go', () => {
  let judged = 0, checked = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const S = make(WORK, seed, [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'tidy', params: { time: '12:00' } }]);
    const rule = S.rules.find(r => r.type === 'tidy');
    const ev = runTo(S, Date.UTC(2026, 0, 5, 17, 30));
    const at = ev.filter(e => (e.type === 'kept' || e.type === 'breach') && e.rule === rule.id);
    assert.equal(at.length, 1, 'judged once'); assert.ok(at[0].t >= Date.UTC(2026, 0, 5, 17, 0), 'when they’re home, not at noon'); judged++;
    const up = ev.find(e => e.type === 'page' && e.what === 'up'), out = ev.find(e => e.type === 'out');
    if (up && out && up.t < out.t) checked++;
  }
  assert.equal(judged, 6); assert.equal(checked, 6, 'the morning page comes before work');
});

test('a save from before working hours: nobody goes out; asked how their day’s been, work comes first', () => {
  const S = make(null); delete S.schedule.work;
  assert.ok(!runTo(S, Date.UTC(2026, 0, 5, 12, 0)).some(e => e.type === 'out'));
  const W = make(WORK); runTo(W, Date.UTC(2026, 0, 5, 17, 30)); if (W.activity.kind === 'eating') runTo(W, W.activity.until + 15 * MIN); W.flags.sulkUntil = 0;
  const r = World.dayTalk(W, W.clock.t); assert.ok(r.ok, r.reason); assert.match(r.done[0], /work/);
});

test('the day you meet, they’ve taken off', () => {
  const S = make(WORK, 5, null, MON); assert.ok(!runTo(S, Date.UTC(2026, 0, 5, 12, 0)).some(e => e.type === 'out'));
  assert.ok(runTo(S, Date.UTC(2026, 0, 6, 10, 0)).some(e => e.type === 'out'), 'to work the next day');
});

test('the sandbox: off out for so many hours, and home again', () => {
  const S = make(null, 5, null, MON); World.advance(S, MON + HOUR);
  // (at breakfast, made themselves at the half hour: done first)
  if (S.activity.kind === 'eating') World.advance(S, S.activity.until + MIN);
  World.force(S, 'out', { hours: 2 }, S.clock.t); assert.equal(S.activity.kind, 'out');
  runTo(S, MON + 3 * HOUR + 15 * MIN); assert.equal(S.activity.kind, 'idle');
  World.force(S, 'out', { hours: 5 }, S.clock.t); World.force(S, 'out', { on: false }, S.clock.t); assert.equal(S.activity.kind, 'idle');
});
