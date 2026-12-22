// Night (js/world.js): lights out, and, now and then, opened in the small hours, they're up in bed with their handheld game; talked about,
// screens off, both of you, with nothing to settle.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Lines = require('../js/lines.js');
const { HOUR, DAY, MIN } = World;
const MON = Date.UTC(2026, 0, 5, 7, 0);      // (a Monday, seven in the morning, tz 0; they're met the evening before)
const at = (d, h, m) => MON - 7 * HOUR + d * DAY + h * HOUR + (m || 0) * MIN;      // (d days on from Monday, on the clock)
const make = seed => World.create({
  now: MON - 12 * HOUR, tz: 0, seed: seed || 5, title: 'Sir', schedule: { wake: '07:00', bed: '23:00' },
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: [],
});
// (looked in on at two in the morning, d nights on: in bed for the night by then, unless they've a cold)
const look = (S, d, h) => { World.advance(S, at(d, h == null ? 2 : h), { present: false }); return World.nightOpen(S, S.clock.t); };
const has = (list, text) => list.some(x => (typeof x === 'string' ? x : x.t) === text);

test('the small hours, looked in on: about one night in four they’re up with their handheld, decided once a night', () => {
  let nights = 0, caught = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const S = make(seed); const r = look(S, 1); if (S.activity.kind !== 'asleep' || S.activity.nap || S.ill) continue;
    nights++; if (r.caught) { caught++; assert.ok(World.status(S).nightOwl); continue; }
    assert.equal(World.nightOpen(S, S.clock.t + 10 * MIN).caught, false, 'looked again the same night: no');
    assert.equal(World.nightOpen(S, S.clock.t + 70 * MIN).caught, false, 'nor later that night');
  }
  assert.ok(nights >= 80, `${nights} nights`);
  assert.ok(caught >= nights * 0.12 && caught <= nights * 0.4, `${caught} of ${nights}`);
});

test('never within a fortnight of the last time', () => {
  const S = make(); World.advance(S, at(1, 2), { present: false });
  let soon = 0, later = 0;
  for (let i = 0; i < 40; i++) {
    S.flags.nightLooked = null; S.flags.nightOwl = null; S.flags.nightOwlAt = S.clock.t - 13 * DAY;
    if (World.nightOpen(S, S.clock.t).caught) soon++;
    S.flags.nightLooked = null; S.flags.nightOwl = null; S.flags.nightOwlAt = S.clock.t - 15 * DAY;
    if (World.nightOpen(S, S.clock.t).caught) later++;
  }
  assert.equal(soon, 0); assert.ok(later >= 4 && later <= 20, `${later} of 40`);
});

test('not outside the small hours, nor napping, poorly, just gone to bed, or waiting to be tucked in; and looking then doesn’t use up the night', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const S = make(seed);
    assert.equal(look(S, 1, 0).caught, false, 'midnight'); assert.equal(look(S, 1, 5).caught, false, 'five'); assert.equal(S.flags.nightLooked, undefined, 'the night not used up');
    const P = make(seed); World.advance(P, at(1, 1), { present: false });
    if (P.activity.kind === 'asleep') {
      P.ill = { since: at(1, 0), until: at(3, 0), cared: 0, last: 0 }; assert.equal(World.nightOpen(P, at(1, 2)).caught, false, 'poorly'); P.ill = null;
      P.activity.since = at(1, 1, 30); assert.equal(World.nightOpen(P, at(1, 2)).caught, false, 'just in bed'); assert.equal(P.flags.nightLooked, undefined);
      P.activity.since = at(1, 0); P.flags.tuck = { from: at(1, 1, 50), until: at(1, 2, 30), done: false }; assert.equal(World.nightOpen(P, at(1, 2)).caught, false, 'to be tucked in');
      P.flags.tuck = null; P.activity.nap = true; assert.equal(World.nightOpen(P, at(1, 2)).caught, false, 'a nap');
    }
  }
});

test('up with it, left: put away a while later, back to sleep; nothing remembered, nothing broken', () => {
  const S = make(); World.advance(S, at(1, 2), { present: false });
  const b0 = S.breaches.length, r0 = S.needs.rest; World.force(S, 'nightOwl', { mins: 30 }, S.clock.t);
  assert.ok(World.status(S).nightOwl && S.activity.kind === 'asleep'); assert.ok(S.needs.rest < r0, 'tired for it');
  World.advance(S, at(1, 2, 40), { present: false });
  assert.ok(!World.status(S).nightOwl && S.activity.kind === 'asleep'); assert.equal(S.breaches.length, b0); assert.ok(!S.memory.log.some(e => e.type === 'lateNight'));
  assert.equal(World.nightTalk(S, 'fair', S.clock.t).ok, false, 'asleep again: nothing to say');
});

test('talked about: you’re up on yours too; screens off, both of you, nothing to settle; remembered, and the morning may say so', () => {
  let said = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const S = make(seed); World.advance(S, at(1, 2), { present: false }); if (S.ill) continue;
    World.force(S, 'nightOwl', {}, S.clock.t);
    const b0 = S.breaches.length, p0 = S.pending.length, c0 = S.rel.comfort;
    const r = World.nightTalk(S, seed % 2 ? 'first' : 'fair', S.clock.t + MIN);
    assert.ok(r.ok && Lines.YOU.night_deal.includes(r.say) && has(Lines.SUB.any.night_deal, r.text));
    if (seed % 2) assert.ok(has(Lines.SUB.any.night_caught, r.caught), 'asked first: and you’re on yours'); else assert.equal(r.caught, null);
    assert.ok(!World.status(S).nightOwl && S.activity.kind === 'asleep'); assert.equal(S.breaches.length, b0, 'nothing broken'); assert.ok(S.pending.length <= p0, 'nothing to answer for');
    assert.ok(S.rel.comfort >= c0); assert.ok(S.memory.log.some(e => e.type === 'lateNight'));
    // (the morning's page: sometimes sheepish about it; and only the morning after)
    const ev = World.advance(S, at(1, 9), { present: false }), up = ev.find(e => e.type === 'page' && e.what === 'up');
    if (up && has(Lines.SUB.any.page_upNight, up.text)) said++;
    assert.equal(S.flags.lateNight, null);
  }
  assert.ok(said >= 2, `the morning said so ${said} times`);
});
