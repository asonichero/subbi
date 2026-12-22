// Their schedule (js/world.js): up, three meals, winding down, bed, work (out, or from home while you're at work) and the review day;
// filled in when not given, checked in order through their day, changed later, and an older save's filled in.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Save = require('../js/save.js');
const { HOUR, MIN } = World;
const MON = Date.UTC(2026, 0, 5, 7, 0);      // (a Monday, seven in the morning, tz 0; they're met the evening before)
const make = (schedule, seed) => World.create({
  now: MON - 12 * HOUR, tz: 0, seed: seed || 5, title: 'Sir', schedule,
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Red', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }],
});
const runTo = (S, until, present) => { const ev = []; for (let t = S.clock.t + 15 * MIN; t <= until; t += 15 * MIN) ev.push(...World.advance(S, t, { present: !!present })); return ev; };

test('their day, filled in: breakfast half an hour after they’re up, lunch, dinner, winding down an hour before bed, the review on Sunday evening', () => {
  const S = make({ wake: '07:00', bed: '23:00', work: null });
  assert.deepEqual(S.schedule.meals, { breakfast: '07:30', lunch: '12:30', dinner: '18:30' });
  assert.equal(S.schedule.wind, '22:00');
  assert.deepEqual(S.schedule.review, { day: 0, time: '19:00' });
  // (a night owl’s day, up in the afternoon and to bed after midnight: spread through it, in order)
  const N = make({ wake: '14:00', bed: '05:00', work: null }), rel = t => ((World.localMin(Date.UTC(2026, 0, 1, +t.slice(0, 2), +t.slice(3)), 0) - 14 * 60) + 1440) % 1440;
  const order = [N.schedule.meals.breakfast, N.schedule.meals.lunch, N.schedule.meals.dinner, N.schedule.wind].map(rel);
  assert.ok(order.every((x, i) => i === 0 || x > order[i - 1]), 'in order through their day: ' + JSON.stringify(N.schedule));
  assert.ok(order[3] < 15 * 60, 'winding down before bed');
});

test('their day, checked: the meals in order, winding down after dinner and before bed', () => {
  assert.throws(() => make({ wake: '07:00', bed: '23:00', meals: { breakfast: '13:00', lunch: '12:30' } }), /Breakfast comes once/);
  assert.throws(() => make({ wake: '07:00', bed: '23:00', meals: { dinner: '23:30' } }), /Breakfast comes once/);
  assert.throws(() => make({ wake: '07:00', bed: '23:00', wind: '18:00' }), /Winding down comes after dinner/);
  assert.throws(() => make({ wake: '07:00', bed: '23:00', wind: '23:30' }), /Winding down comes after dinner/);
  assert.throws(() => make({ wake: '07:00', bed: '23:00', meals: { lunch: '1pm' } }), /hh:mm/);
  assert.equal(make({ wake: '07:00', bed: '23:00', review: { day: 9 } }).schedule.review.day, 0, 'no such day: Sunday');
});

test('changed later: what isn’t changed is kept; winding down keeps to an hour before bed unless it was set', () => {
  const S = make({ wake: '07:00', bed: '23:00', work: null });
  World.editSchedule(S, { meals: { lunch: '13:00' }, review: { day: 6 } }, MON);
  assert.deepEqual(S.schedule.meals, { breakfast: '07:30', lunch: '13:00', dinner: '18:30' });
  assert.deepEqual(S.schedule.review, { day: 6, time: '19:00' });
  World.editSchedule(S, { bed: '22:30' }, MON); assert.equal(S.schedule.wind, '21:30', 'moved with bed');
  World.editSchedule(S, { wind: '21:00' }, MON); World.editSchedule(S, { bed: '23:00' }, MON); assert.equal(S.schedule.wind, '21:00', 'set, so kept');
  assert.throws(() => World.editSchedule(S, { meals: { dinner: '06:00' } }, MON), /Breakfast comes once/);
  assert.equal(S.schedule.meals.dinner, '18:30', 'refused: nothing changed');
  World.editSchedule(S, { work: { from: '09:00', to: '17:00', mode: 'home' } }, MON); assert.equal(S.schedule.work.mode, 'home');
});

test('working from home: at the desk while you’re at work, not out of the door; done for the day at its end', () => {
  const S = make({ wake: '07:00', bed: '23:00', work: { from: '09:00', to: '17:00', mode: 'home' } });
  const ev = runTo(S, MON + 3 * HOUR);
  assert.equal(S.activity.kind, 'working'); assert.ok(ev.some(e => e.type === 'working'));
  assert.ok(!ev.some(e => e.type === 'out'), 'not out');
  assert.equal(World.fromHome(S), true);
  const ev2 = runTo(S, MON + 10 * HOUR + 30 * MIN);
  assert.ok(ev2.some(e => e.type === 'workDone'), 'done for the day');
  assert.ok(!ev2.some(e => e.type === 'home'), 'not home from work: never gone');
  assert.notEqual(S.activity.kind, 'working');
});

test('working from home: hungry at the desk, a quick bite there; missing you more slowly than a day at home', () => {
  const S = make({ wake: '07:00', bed: '23:00', work: { from: '09:00', to: '17:00', mode: 'home' } });
  runTo(S, MON + 3 * HOUR); S.needs.fed = 0.1;
  const ev = runTo(S, MON + 3 * HOUR + 30 * MIN);
  assert.ok(ev.some(e => e.type === 'fended'), 'ate something'); assert.equal(S.activity.kind, 'working', 'and back to it');
  const H = make({ wake: '07:00', bed: '23:00', work: null });
  runTo(S, MON + 4 * HOUR); runTo(H, MON + 4 * HOUR);
  S.needs.attention = H.needs.attention = 0.8; S.needs.fed = H.needs.fed = 0.9;
  runTo(S, MON + 6 * HOUR); runTo(H, MON + 6 * HOUR);
  assert.ok(S.needs.attention > H.needs.attention, `working ${S.needs.attention} > at home ${H.needs.attention}`);
});

test('at home and not working while you’re at work: their own day, neither out nor at the desk', () => {
  const S = make({ wake: '07:00', bed: '23:00', work: { from: '09:00', to: '17:00', mode: 'free' } });
  const ev = runTo(S, MON + 5 * HOUR);
  assert.equal(S.schedule.work.mode, 'free');
  assert.ok(!ev.some(e => e.type === 'out' || e.type === 'working'), 'neither out nor working');
});

test('an older save (v6): its day filled in from when they’re up and in bed, work out as before', () => {
  const S = make({ wake: '06:30', bed: '22:30', work: { from: '08:00', to: '16:00' } }), o = JSON.parse(Save.toJSON(S));
  o.v = o.state.v = 6; o.state.schedule = { wake: '06:30', bed: '22:30', work: { from: '08:00', to: '16:00', days: [1, 2, 3, 4, 5] } };
  const B = Save.fromJSON(JSON.stringify(o));
  assert.equal(B.v, World.V);
  assert.deepEqual(B.schedule.meals, { breakfast: '07:00', lunch: '12:30', dinner: '18:30' });
  assert.equal(B.schedule.wind, '21:30'); assert.equal(B.schedule.work.mode, 'out');
});
