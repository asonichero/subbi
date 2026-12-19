// Talking it over (js/world.js): how their day's been, what's still to do, and anything they need to tell you; asked again at bedtime.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Discipline = require('../js/discipline.js'), Rules = require('../js/rules.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const RULES = [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }, { type: 'manners' }, { type: 'treats' },
  { type: 'tidy', params: { time: '21:00' } }, { type: 'chores', params: { time: '19:00' } }, { type: 'shower', params: { time: '22:00' } }];
const make = (seed, rules) => World.create({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: rules || RULES,
});
// (up and free, in a settled mood: nothing in the way of a talk)
const free = (S, t) => { World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.sulkUntil = 0; S.pending = []; };
// (rested enough not to have turned in already, worn out, before you send them)
const toBed = (S, t) => { World.force(S, 'needs', { rest: 0.7, clean: 0.9, fed: 0.8 }, S.clock.t); World.advance(S, t); World.force(S, 'sleep', {}, t); };
const unknownBreach = (S, how) => { World.force(S, 'breach', { type: 'treats', how: how || 'evidence' }, S.clock.t); return S.breaches[S.breaches.length - 1]; };

test('how’s your day been: what they’ve done, from the day itself, and nothing they’ve let slip; what’s still to do, by its time', () => {
  const S = make(); free(S, T0 + 3 * HOUR);
  World.force(S, 'needs', { fed: 0.2, clean: 0.2 }, S.clock.t);
  World.care(S, 'meal', S.clock.t); free(S, S.clock.t + 30 * MIN); World.care(S, 'bath', S.clock.t); World.force(S, 'mess', { mess: 0.8 }, S.clock.t); World.chore(S, 'tidy', 'help', S.clock.t);
  World.force(S, 'chores', { dishes: 3 }, S.clock.t); unknownBreach(S);
  const r = World.dayTalk(S, S.clock.t);
  assert.ok(r.ok && r.opener);
  const said = r.done.join(' ');
  for (const x of ['You ran me a bath.', 'You made me a meal.', 'We tidied up.']) assert.ok(said.includes(x), `${x} in: ${said}`);
  assert.ok(!/treat/i.test(said + r.todoText.join(' ')), 'what they’ve let slip isn’t in it');
  // (the washing-up by seven, the sink not empty; not the shower, bathed; not the room, tidied)
  assert.deepEqual(r.todo.map(x => x.what), ['dishes']);
  assert.equal(r.todoText[0], 'The washing-up’s still to do, by seven.');
  // (three hours apart; and it's talk: attention)
  assert.equal(World.dayTalk(S, S.clock.t + HOUR).reason, 'soon'); assert.equal(World.status(S).dayTalk, false);
  free(S, S.clock.t + 3 * HOUR + MIN); assert.equal(World.status(S).dayTalk, true);
  // (not asleep, poorly or sulking)
  S.flags.sulkUntil = S.clock.t + HOUR; assert.equal(World.dayTalk(S, S.clock.t).reason, 'sulking'); S.flags.sulkUntil = 0;
  World.force(S, 'ill', {}, S.clock.t); assert.equal(World.dayTalk(S, S.clock.t).reason, 'poorly');
});

test('still to do: the shower not had, the room by its time, what they said they’d do; and once the time’s gone, it isn’t still to do', () => {
  const S = make(); free(S, T0 + 3 * HOUR);
  S.flags.washedDay = -1; World.force(S, 'mess', { mess: 0.8 }, S.clock.t); World.force(S, 'chores', { dishes: 0 }, S.clock.t);
  World.force(S, 'answer', { next: 'later' }); World.chore(S, 'bed', 'tell', S.clock.t);
  const r = World.dayTalk(S, S.clock.t), what = r.todo.map(x => x.what);
  assert.deepEqual(what.sort(), ['bed', 'shower', 'tidy'], what.join());
  assert.ok(r.todoText.join(' ').includes('I said I’d make the bed.'));
  assert.ok(r.todoText.join(' ').includes('I haven’t had my shower yet. That’s by ten.'));
  // (at half past ten: the shower's time has gone, so it's a breach, or kept; it isn't still to do)
  const L = make(2); free(L, T0 + 14.5 * HOUR); L.flags.washedDay = -1;
  assert.ok(!World.dayTalk(L, L.clock.t).todo.some(x => x.what === 'shower'));
});

test('anything you need to tell me: owned up, it’s known and less serious; said nothing, it stays said, and comes out as a lie if it’s found', () => {
  let owned = 0, denied = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = make(seed); free(S, T0 + 3 * HOUR); const b = unknownBreach(S);
    World.dayTalk(S, S.clock.t); const c = World.confide(S, S.clock.t);
    assert.ok(c.ok); assert.equal(World.confide(S, S.clock.t).ok, false, 'once a talk');
    const mine = c.owned.find(o => o.breach === b.id);
    if (mine) {
      owned++; assert.equal(b.status, 'known'); assert.ok(b.ownedAsked); assert.ok(!S.evidence.some(e => e.breach === b.id));
      const rule = S.rules.find(r => r.id === b.rule), plain = Object.assign({}, b, { ownedAsked: false, how: 'caught' });
      assert.ok(Math.abs(Discipline.severity(plain, rule) - Discipline.severity(b, rule) - 0.3) < 1e-9);
      assert.ok(mine.text.includes('I took a treat without asking'), mine.text);
    } else {
      denied++; assert.ok(b.denied); assert.ok(c.text || c.owned.length); assert.equal(b.status, 'unknown');
      // (asked again later in the day: it stays said)
      free(S, S.clock.t + 3 * HOUR + MIN); World.dayTalk(S, S.clock.t); World.confide(S, S.clock.t); assert.equal(b.status, 'unknown');
      // (and found, for certain: a lie as well)
      const e = S.evidence.find(x => x.breach === b.id); e.proof = 1;
      const f = World.find(S, e.id, S.clock.t);
      assert.ok(f.known && f.lie); assert.ok(S.breaches.some(x => x.id === f.lie && x.rule === 'honesty' && x.status === 'known'));
    }
  }
  assert.ok(owned > 5 && denied > 5, `owned ${owned}, denied ${denied}`);
});

test('said nothing, and never found out: the lie worked, and they’re a little slyer for it', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const S = make(seed); free(S, T0 + 3 * HOUR); const b = unknownBreach(S, 'hidden');
    World.dayTalk(S, S.clock.t); const c = World.confide(S, S.clock.t); if (c.owned.length) continue;
    const covert = S.sub.resist.covert; World.advance(S, S.clock.t + 3 * DAY);
    assert.equal(b.status, 'missed'); assert.ok(S.memory.log.some(e => e.type === 'lieWorked')); assert.ok(S.sub.resist.covert > covert);
    return;
  }
  assert.fail('every one owned up');
});

test('at bedtime, tucked in: likelier to own up, the more nights running; and what they said nothing about earlier can come out, not as a lie', () => {
  const rate = (bedtime, streak) => {
    let n = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const S = make(seed); free(S, T0 + 13 * HOUR); Object.assign(S.rel, { comfort: 0.4, submission: 0.4, defiance: 0.2, resentment: 0.1 }); S.sub.resist.covert = 0.4;
      unknownBreach(S);
      if (bedtime) { toBed(S, T0 + 14 * HOUR); S.flags.tuckStreak = streak; World.tuckIn(S, S.clock.t + 5 * MIN); n += World.confide(S, S.clock.t, { bedtime: true }).owned.length; }
      else { World.dayTalk(S, S.clock.t); n += World.confide(S, S.clock.t).owned.length; }
    }
    return n;
  };
  const day = rate(false), night = rate(true, 0), nights = rate(true, 7);
  assert.ok(night > day && nights > night, `day ${day}, bedtime ${night}, a week of bedtimes ${nights}, of 80`);
  // (not without being tucked in; once a night)
  const S = make(); free(S, T0 + 13 * HOUR); toBed(S, T0 + 14 * HOUR);
  assert.equal(World.confide(S, S.clock.t, { bedtime: true }).ok, false);
  World.tuckIn(S, S.clock.t + 5 * MIN); assert.ok(World.confide(S, S.clock.t, { bedtime: true }).ok); assert.equal(World.confide(S, S.clock.t, { bedtime: true }).ok, false);
  // (said nothing in the day; owned up to at bedtime, it's said so, and no lie is held against them)
  let earlier = 0;
  for (let seed = 1; seed <= 80 && !earlier; seed++) {
    const W = make(seed); free(W, T0 + 10 * HOUR); W.sub.resist.covert = 0; Object.assign(W.rel, { comfort: 0.9, submission: 0.9, defiance: 0, resentment: 0 });
    const b = unknownBreach(W); World.dayTalk(W, W.clock.t);
    if (World.confide(W, W.clock.t).owned.length) continue;
    toBed(W, T0 + 14 * HOUR); W.flags.tuckStreak = 7; World.tuckIn(W, W.clock.t + 5 * MIN);
    const c = World.confide(W, W.clock.t, { bedtime: true });
    const o = c.owned.find(x => x.breach === b.id); if (!o) continue;
    earlier++; assert.equal(b.status, 'known'); assert.ok(!b.denied);
    assert.ok(!W.breaches.some(x => x.rule === 'honesty')); assert.ok(/earlier|before|sleep on it/.test(o.text), o.text);
  }
  assert.ok(earlier, 'one owned up at bedtime to what they’d said nothing about');
});

test('still to do, made sure of: reminded of the shower, they can still have it in time; told to have it now, it’s a chore like any', () => {
  let inTime = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const S = make(seed); free(S, T0 + 10 * HOUR); S.flags.washedDay = -1; S.flags.willWash = false;
    World.dayTalk(S, S.clock.t); const m = World.remindDay(S, ['shower', 'tidy'], S.clock.t);
    assert.ok(m.ok && m.text); assert.equal(S.flags.reminded.tidy, S.flags.reminded.shower);
    free(S, T0 + 13.9 * HOUR);
    const ev = World.advance(S, T0 + 14.5 * HOUR);
    if (ev.some(e => e.type === 'washed')) { inTime++; assert.ok(!S.breaches.some(b => b.type === 'shower')); }
  }
  assert.ok(inTime >= 8, `${inTime} of 20 had it in time`);
  // (not reminded: none do)
  for (let seed = 1; seed <= 5; seed++) {
    const S = make(seed); free(S, T0 + 13.9 * HOUR); S.flags.washedDay = -1; S.flags.willWash = false;
    World.advance(S, T0 + 14.5 * HOUR); assert.ok(S.breaches.some(b => b.type === 'shower'));
  }
  // (told to have it now)
  const S = make(); free(S, T0 + 10 * HOUR); S.flags.washedDay = -1; World.force(S, 'needs', { clean: 0.2 }, S.clock.t);
  World.force(S, 'answer', { next: 'does' }); const r = World.chore(S, 'shower', 'tell', S.clock.t);
  assert.ok(r.did && r.text); assert.ok(S.needs.clean > 0.9); assert.equal(World.dayTalk(S, S.clock.t).done[0].split('. ')[0], 'I had my shower');
  // (said later, and not had: what's left is the evidence)
  const L = make(3); free(L, T0 + 10 * HOUR); L.flags.washedDay = -1; World.force(L, 'answer', { next: 'later' }); World.chore(L, 'shower', 'tell', L.clock.t);
  L.flags.nextAnswer = null; L.rel.compliance = 0; L.rel.defiance = 1; L.sub.traits.tidy = 0;
  const ev = World.advance(L, L.clock.t + HOUR);
  assert.ok(ev.some(e => e.type === 'didAsked' && e.what === 'shower') || L.evidence.some(e => e.kind === 'toldShower'));
  // (at a meal, the washing-up or the tidying by now, it's once they've done)
  for (let i = 0; i < 3 && ['eating', 'chore'].includes(L.activity.kind); i++) World.advance(L, L.activity.until + MIN);
  assert.equal(World.chore(L, 'shower', 'tell', L.clock.t, {}).ok, true);
  assert.throws(() => World.chore(L, 'shower', 'help', L.clock.t));
  assert.equal(Rules.evidence(Rules.TOLD, 'shower').kind, 'toldShower');
});
