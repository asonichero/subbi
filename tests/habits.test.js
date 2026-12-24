// Habits as house rules (js/world.js, js/rules.js): water in place of cleanliness, a proper lunch, and no screens in bed.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Lines = require('../js/lines.js'), Discipline = require('../js/discipline.js'), Rules = require('../js/rules.js');
const { HOUR, MIN, DAY } = World;
const MON = Date.UTC(2026, 0, 5, 7, 0);      // (a Monday, seven in the morning, tz 0; they're met the evening before)
const at = (h, m, d) => MON - 7 * HOUR + (d || 0) * DAY + h * HOUR + (m || 0) * MIN;
const MEALS = { breakfast: '07:30', lunch: '12:30', dinner: '18:30' };
const make = (o, seed) => World.create(Object.assign({
  now: MON - 12 * HOUR, tz: 0, seed: seed || 5, title: 'Sir', schedule: { wake: '07:00', bed: '23:00', meals: MEALS },
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: [],
}, o));
const runTo = (S, until, present) => { const ev = []; for (let t = S.clock.t + 5 * MIN; t < until + 5 * MIN; t += 5 * MIN) ev.push(...World.advance(S, Math.min(t, until), { present: !!present })); return ev; };
const said = (key, text, S) => Lines.SUB.any[key].some(x => text === x || text.startsWith(x.split('{')[0])) || ((S && Lines.SUB[S.sub.style][key]) || []).includes(text);
const breachesOf = (S, type) => S.breaches.filter(b => b.type === type);
const work = mode => ({ schedule: { wake: '07:00', bed: '23:00', meals: MEALS, work: { from: '09:00', to: '17:00', mode } } });

test('water: they sip through the day and refill the bottle; what they’ve drunk counts from the morning; how they’re keeping up is hidden', () => {
  let total = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const S = make(null, seed); runTo(S, at(20));
    const W = World.water(S); total += W.drunk;
    assert.ok(W.h > World.HEADACHE, `seed ${seed}: kept up, ${W.h}`); assert.ok(W.bottle >= 0 && W.bottle <= 1);
    assert.ok(!('water' in S.needs), 'not a need on show');
    runTo(S, at(8, 0, 1)); assert.ok(World.water(S).drunk < 1, 'a fresh day');
  }
  assert.ok(total / 6 >= 1, `about a bottle or more by evening without a rule: ${(total / 6).toFixed(2)}`);
});

test('the water rule: a bottle by lunch, another by dinner; short, the bottle shows it (or they pour it away); kept, it’s kept', () => {
  let kept = 0, broke = 0, bottle = 0;
  for (let seed = 1; seed <= 14; seed++) {
    const S = make({ rules: [{ type: 'water' }] }, seed); const ev = runTo(S, at(19));
    const rule = S.rules[0];
    kept += ev.filter(e => e.type === 'kept' && e.rule === rule.id).length;
    for (const b of breachesOf(S, 'water')) { broke++; const e = S.evidence.find(x => x.breach === b.id); if (e) { bottle++; assert.equal(e.kind, 'fullBottle'); } else assert.equal(b.how, 'hidden'); }
  }
  assert.ok(kept >= 10, `kept ${kept} of 28 checks`); assert.ok(broke >= 2, `broken ${broke}`); assert.ok(bottle >= 1, 'the bottle as evidence');
  // (found: the bottle, tapped)
  for (let seed = 1; seed <= 30; seed++) {
    const S = make({ rules: [{ type: 'water' }] }, seed); runTo(S, at(13));
    const e = S.evidence.find(x => x.kind === 'fullBottle'); if (!e) continue;
    const f = World.find(S, e.id, S.clock.t); assert.ok(f.known); return;
  }
  assert.fail('no bottle left to find in 30 days');
});

test('the first day, met part way through it: taken as on track, not held to water they’d no chance to drink', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const S = World.create({ now: at(16, 30), tz: 0, seed, title: 'Sir', schedule: { wake: '07:00', bed: '23:00', meals: MEALS },
      sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: [{ type: 'water' }] });
    runTo(S, at(19), true); assert.equal(breachesOf(S, 'water').length, 0, `seed ${seed}`);
  }
});

test('thirsty: a headache, a little brattier; a glass of water from you; told to drink some, they do, and think of it more', () => {
  const S = make(); runTo(S, at(10), true); const p0 = World.status(S).pressure;
  World.force(S, 'thirst', {}, S.clock.t);
  const st = World.status(S); assert.ok(st.headache && st.bottle === 0); assert.ok(st.pressure > p0, 'brattier');
  const r = World.care(S, 'water', S.clock.t + MIN); assert.ok(r.ok); assert.ok(said('care_waterThirsty', r.text), r.text);
  assert.ok(World.water(S).h > 0.4 && !World.status(S).headache);
  const d0 = World.water(S).drunk, dn = World.drinkNow(S, S.clock.t + 2 * MIN);
  assert.ok(dn.ok && Lines.YOU.water_drinkNow.includes(dn.say) && said('water_drank', dn.text)); assert.ok(World.water(S).drunk >= d0 + 0.5);
});

test('proud: the second bottle done, or a proper lunch made, they sometimes page you; a well done means more than a nod', () => {
  let proud = 0, answered = false;
  for (let seed = 1; seed <= 16; seed++) {
    const S = make({ rules: [{ type: 'water' }], sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], traits: { needy: 0.9 } } }, seed);
    const ev = runTo(S, at(21)), pg = ev.filter(e => e.type === 'page' && e.what === 'proud');
    proud += pg.length;
    if (pg.length && !answered) {
      assert.ok(said('page_proudWater', pg[0].text), pg[0].text);
      const p = S.pending.find(x => x.kind === 'page' && x.what === 'proud'), a0 = S.needs.attention;
      const r = World.answerPage(S, p.id, 'praise', S.clock.t); assert.ok(r.ok && Lines.YOU.page_proudPraise.includes(r.say) && said('page_proudThanks', r.text));
      assert.ok(S.needs.attention > a0 + 0.05); answered = true;
    }
  }
  assert.ok(proud >= 3 && answered, `${proud} proud pages`);
});

test('asked about water: a rule broken today, they own up or fib; a fib the bottle shows up is a lie; nothing to hide, the truth', () => {
  let owned = 0, fibs = 0, lies = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = make({ rules: [{ type: 'water' }] }, seed); runTo(S, at(13), true);
    const b = breachesOf(S, 'water').find(x => x.status === 'unknown'); if (!b) continue;
    S.rel.desire = 1;
    assert.ok(World.canAsk(S, 'water', S.clock.t));
    const r = World.askHabit(S, 'water', S.clock.t); assert.ok(r.ok && Lines.YOU.ask_water.includes(r.ask));
    assert.ok(!World.canAsk(S, 'water', S.clock.t), 'once a day');
    if (r.answer === 'owned') { owned++; assert.equal(b.status, 'known'); assert.ok(b.ownedAsked && r.drink); assert.ok(said('water_owned', r.text)); }
    else {
      fibs++; assert.equal(r.answer, 'fib'); assert.ok(b.denied); assert.ok(said('water_fib', r.text));
      const e = S.evidence.find(x => x.breach === b.id);
      if (e) { const f = World.find(S, e.id, S.clock.t); if (f.lie) lies++; }
    }
  }
  assert.ok(owned >= 1 && fibs >= 1, `owned ${owned}, fibbed ${fibs}`); assert.ok(lies >= 1, 'a fib shown up');
  // (no rule, no breach: the truth)
  const N = make(null, 3); runTo(N, at(15), true);
  const n = World.askHabit(N, 'water', N.clock.t); assert.ok(n.ok && ['short', 'fine'].includes(n.answer));
  assert.ok(said(n.answer === 'short' ? 'water_short' : World.water(N).drunk >= 2 ? 'water_lots' : 'water_fine', n.text), n.text);
});

test('a proper lunch, you at work and them home: proper or crisps, as the rule decides; crisps leave the packet; proper, kept; without the rule, as before', () => {
  let scrappy = 0, proper = 0, packets = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const S = make(Object.assign({ rules: [{ type: 'lunch' }] }, work('free')), seed); runTo(S, at(12)); S.needs.fed = 0.5; S.flags.ateAt = at(9);
    const ev = runTo(S, at(13, 30)), L = S.flags.lunchToday;
    assert.ok(L && L.day != null, `seed ${seed}: lunch had`);
    if (L.scrappy) {
      scrappy++; assert.equal(L.dish, 'crisps and a biscuit');
      const b = breachesOf(S, 'lunch')[0]; assert.ok(b && !b.light, 'broken, and not for less');
      if (S.evidence.some(e => e.breach === b.id && e.kind === 'crisps')) packets++;
      const f = ev.find(e => e.type === 'fended'); assert.ok(said('lunch_scrappy', f.text), f.text);
    } else { proper++; assert.ok(ev.some(e => e.type === 'kept')); assert.equal(breachesOf(S, 'lunch').length, 0); }
  }
  assert.ok(scrappy >= 2 && proper >= 8, `scrappy ${scrappy}, proper ${proper}`); assert.ok(packets >= 1, 'the crisp packet');
  // (no rule: never crisps for lunch)
  for (let seed = 1; seed <= 10; seed++) {
    const N = make(work('free'), seed); runTo(N, at(12)); N.needs.fed = 0.5; N.flags.ateAt = at(9); runTo(N, at(13, 30));
    assert.ok(!N.flags.lunchToday.scrappy);
  }
});

test('a proper lunch, you home: left waiting on a page, crisps count for less, and they say so', () => {
  let found = false;
  for (let seed = 1; seed <= 40 && !found; seed++) {
    const S = make({ rules: [{ type: 'lunch' }] }, seed); runTo(S, at(12)); S.needs.fed = 0.5; S.flags.ateAt = at(9);
    const ev = runTo(S, at(13, 30)); if (!S.flags.lunchToday || !S.flags.lunchToday.scrappy) continue;
    found = true;
    const b = breachesOf(S, 'lunch')[0]; assert.ok(b && b.light, 'partly your doing');
    const f = ev.find(e => e.type === 'fended'); assert.ok(said('lunch_scrappyWaited', f.text), f.text);
    const rule = S.rules[0], light = Discipline.severity(b, rule, {}), full = Discipline.severity(Object.assign({}, b, { light: false }), rule, {});
    assert.ok(light < full, `weighs less: ${light} < ${full}`);
  }
  assert.ok(found, 'a scrappy lunch after a page left unanswered, in 40 days');
});

test('a proper lunch, both of you out at work: had there; scrappy, they come home starving, and the biscuits give it away (or not); asked, own up or fib', () => {
  let home = 0, biscuits = 0, asked = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = make(Object.assign({ rules: [{ type: 'lunch' }] }, work('out')), seed); runTo(S, at(16));
    const L = S.flags.lunchToday; assert.ok(L && L.work, `seed ${seed}: had at work`);
    if (!L.scrappy) { assert.equal(breachesOf(S, 'lunch').length, 0); continue; }
    assert.equal(breachesOf(S, 'lunch').length, 0, 'nothing known of it yet');
    runTo(S, at(17, 30), true); home++;
    const b = breachesOf(S, 'lunch')[0]; assert.ok(b, 'broken, once home');
    if (S.evidence.some(e => e.breach === b.id && e.kind === 'snacks')) biscuits++;
    if (b.status === 'unknown' && World.canAsk(S, 'lunch', S.clock.t)) {
      const r = World.askHabit(S, 'lunch', S.clock.t); asked++;
      assert.ok(r.ok && Lines.YOU.ask_lunch.includes(r.ask) && ['owned', 'fib'].includes(r.answer));
    }
  }
  assert.ok(home >= 2 && biscuits >= 1 && asked >= 1, `home ${home}, biscuits ${biscuits}, asked ${asked}`);
});

test('no screens in bed: in bed waiting to be tucked in, on the handheld or not; tucked in, the glow gives them away; asleep first, it’s on the pillow', () => {
  let screens = 0, caught = 0, pillow = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const S = make({ rules: [{ type: 'screens' }] }, seed); runTo(S, at(23, 10));
    if (!World.status(S).tuck) continue;
    if (!World.status(S).handheld) { const r = World.tuckIn(S, S.clock.t); assert.ok(r.ok && !r.screen); continue; }
    screens++;
    if (seed % 2) {
      const b0 = S.breaches.length, r = World.tuckIn(S, S.clock.t); caught++;
      assert.ok(r.ok && r.screen && r.screen.breach && Lines.YOU.tuck_screenRule.includes(r.screen.say) && said('tuck_screenCaught', r.screen.text));
      assert.equal(S.breaches.length, b0 + 1); assert.equal(S.breaches[b0].status, 'known'); assert.ok(!World.status(S).handheld);
    } else {
      runTo(S, at(8, 0, 1)); const b = breachesOf(S, 'screens')[0]; assert.ok(b, 'broken, asleep playing it');
      if (S.evidence.some(e => e.breach === b.id && e.kind === 'handheld')) pillow++;
    }
  }
  assert.ok(screens >= 3 && caught >= 1, `on it ${screens} nights, caught ${caught}`); void pillow;
  // (no rule: switched off when you come, and nothing broken)
  for (let seed = 1; seed <= 30; seed++) {
    const N = make(null, seed); runTo(N, at(23, 10)); if (!World.status(N).handheld) continue;
    const r = World.tuckIn(N, N.clock.t); assert.ok(r.screen && !r.screen.breach && said('tuck_screenOff', r.screen.text)); assert.equal(N.breaches.length, 0); return;
  }
  assert.fail('never on the handheld in bed without the rule, in 30 nights');
});

test('the new rules are in the library, with their whys', () => {
  for (const k of ['water', 'lunch', 'screens']) { const T = Rules.TYPES[k]; assert.ok(T && T.label && T.why && T.evidence); }
  assert.equal(Rules.label(Rules.make('screens', {}, 0)), 'No screens in bed');
});

test('owed: caught out while still tender, a spanking once they’ve healed; it keeps till then, then it’s back to answer for, a day to give it', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }] }); runTo(S, at(21, 30), true);
  // (just spanked: marked and tender for some hours)
  S.marks = { cheekL: 0.7, cheekR: 0.7 }; S.flags.markedAt = S.clock.t; S.flags.tender = true; S.flags.tenderH = 6;
  const b = World.force(S, 'breach', { type: 'bedtime', how: 'caught' }, S.clock.t + MIN) && S.breaches[S.breaches.length - 1];
  assert.equal(b.status, 'known');
  const r = World.defer(S, [b.id], S.clock.t + 2 * MIN);
  assert.ok(r.ok && Lines.YOU.defer.includes(r.say)); assert.ok(said('deferred', r.text)); assert.equal(b.status, 'owed');
  assert.equal(World.status(S).owed, 1);
  // (overnight: still owed while tender, never slid; healed, back on the list)
  const ev = runTo(S, at(10, 0, 1), true);
  assert.equal(b.status, 'known', b.status); assert.ok(b.owed && b.dueAt); assert.ok(ev.some(e => e.type === 'owedDue' && e.breach === b.id));
  // (given: a spanking, as any)
  S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null;
  const c = World.consequence(S, [b.id], 'spanking', { implement: 'hand' }, S.clock.t); assert.ok(c.scene && S.scene.ids.includes(b.id));
  // (not tender: nothing to defer)
  const N = make(); runTo(N, at(20), true); World.addRule(N, 'bedtime', { params: { time: '23:00' } }); World.force(N, 'breach', { type: 'bedtime', how: 'caught' }, N.clock.t);
  assert.equal(World.defer(N, [N.breaches[N.breaches.length - 1].id], N.clock.t).reason, 'notTender');
});

test('calendar: the week’s rules kept or broken, up and to bed on time, only what you know of; an older save filled in', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'water' }] }); runTo(S, at(10, 0, 3), true);
  const c = World.calendar(S, 0);
  assert.equal(c.days.length, 7); assert.ok(c.days.includes(c.today)); assert.equal((c.from + 3) % 7, 0);
  assert.ok(c.rows.some(r => r.key === 'up')); assert.ok(c.rows.every(r => c.cells[r.key].length === 7));
  const marks = c.rows.flatMap(r => c.cells[r.key]).filter(Boolean);
  assert.ok(marks.length && marks.every(m => World.CAL_MARKS.includes(m)), JSON.stringify(marks));
  // (a breach you haven't found doesn't show; found, it does)
  const rule = S.rules.find(r => r.type === 'water');
  World.force(S, 'breach', { type: 'water', how: 'hidden' }, S.clock.t); const b = S.breaches[S.breaches.length - 1];
  const day = c.days.indexOf(c.today), cell = () => World.calendar(S, 0).cells['r:' + rule.id][day];
  assert.notEqual(cell(), 'broken'); b.status = 'known'; assert.equal(cell(), 'broken'); b.status = 'dealt'; assert.notEqual(cell(), 'broken');
  // (an older save, with no calendar: filled in from its breaches)
  delete S.calendar; assert.ok(World.calendar(S, 0).rows.length); assert.ok(S.calendar.days);
});

test('review: on the review day they ask; graded on what wasn’t answered; maintenance from it settles the week; leaving a poor one costs', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'water' }] });
  S.schedule.review = { day: 0, time: '19:00' };
  // (to Sunday evening, six days in: they ask)
  const ev = [];
  for (let h = 12; h <= 6 * 24 + 19; h += 6) { ev.push(...runTo(S, Math.min(at(h % 24, 0, Math.floor(h / 24)), at(19, 30, 6)), true)); for (const k of Object.keys(S.needs)) S.needs[k] = Math.max(S.needs[k], 0.75); if (S.bond.status === 'talk') S.bond.status = 'together'; }
  ev.push(...runTo(S, at(19, 30, 6), true));
  assert.ok(ev.some(e => e.type === 'page' && e.what === 'review'), S.bond.status + ' ' + S.activity.kind);
  assert.ok(S.pending.some(p => p.kind === 'review'));
  S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null;
  // (a poor week: things left open)
  const water = S.rules.find(r => r.type === 'water');
  for (let i = 0; i < 6; i++) { World.force(S, 'breach', { type: 'water', how: 'caught' }, S.clock.t - i * HOUR); }
  const o = World.reviewOpen(S, S.clock.t + MIN);
  assert.ok(o.ok); assert.equal(o.report.grade, 'poor'); assert.ok(o.report.unanswered >= 5);
  assert.deepEqual(o.opts, ['maintenance', 'talk', 'leave']); assert.ok(said(o.expect ? 'review_poorExpect' : 'review_poor', o.text));
  const a = World.reviewAnswer(S, 'maintenance', S.clock.t + 2 * MIN); assert.ok(a.maintenance);
  const m = World.maintain(S, S.clock.t + 3 * MIN); assert.ok(m.ok, JSON.stringify(m)); assert.ok(m.sev >= 2, String(m.sev)); assert.ok(S.scene.review.length >= 5);
  const ids = S.scene.review.slice();
  World.spanked(S, { hits: 40, peak: 0.6, outcome: 'done', marks: { cheekL: 0.4, cheekR: 0.4 }, defiance: { from: 0.3, to: 0.1 }, moves: [] }, S.clock.t + 10 * MIN);
  assert.ok(ids.every(id => ['dealt', 'slid', 'excused'].includes(S.breaches.find(b => b.id === id).status)));
  assert.ok(!S.pending.some(p => p.kind === 'review'));
  // (a good week: praise; no maintenance on offer)
  const G = make({ rules: [{ type: 'water' }] }); runTo(G, at(19, 0, 4), true); World.force(G, 'review', {}, G.clock.t);
  G.breaches.forEach(b => { if (b.status === 'known') b.status = 'dealt'; });
  const g = World.reviewOpen(G, G.clock.t + MIN);
  if (g.report.grade === 'good') { assert.ok(!g.opts.includes('maintenance')); const p = World.reviewAnswer(G, 'praise', G.clock.t + 2 * MIN); assert.ok(said('review_praised', p.text)); }
  // (left waiting six hours: it lapses)
  const L = make({ rules: [{ type: 'water' }] }); runTo(L, at(12, 0, 1), true); World.force(L, 'review', {}, L.clock.t);
  const lev = runTo(L, L.clock.t + 7 * HOUR, true); assert.ok(lev.some(e => e.type === 'reviewLapsed')); assert.ok(!L.pending.some(p => p.kind === 'review'));
});

test('together: ten minutes tidying, the desk in blocks, a walk, winding down; leaving early gives less, and nothing checks it', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }] }); runTo(S, at(17, 0), true);
  S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.sulkUntil = 0; S.focus = null;
  // (tidying: the mess cleared thing by thing, done with you)
  S.room.mess = 0.8;
  const r = World.togetherStart(S, 'tidy', 10, S.clock.t); assert.ok(r.ok, JSON.stringify(r)); assert.ok(said('together_tidy', r.text));
  assert.equal(S.activity.kind, 'chore'); assert.equal(S.focus.what, 'tidy');
  const att = S.needs.attention, ev = runTo(S, S.clock.t + 10 * MIN, true);
  assert.ok(!S.focus); assert.ok(S.room.mess < 0.2); assert.ok(ev.some(e => e.type === 'focus' && e.what === 'tidy' && e.how === 'done'));
  assert.ok(S.today.chores.some(c => c.what === 'tidy' && c.with));
  // (nothing to tidy)
  S.room.dishes = 0; S.room.mess = 0; S.activity = { kind: 'idle', since: S.clock.t };
  assert.equal(World.togetherStart(S, 'tidy', 10, S.clock.t).reason, 'tidy');
  // (the desk: two blocks with a break; leave halfway, half of it)
  const d = World.togetherStart(S, 'desk', 55, S.clock.t); assert.ok(d.ok, JSON.stringify(d)); assert.equal(S.focus.blocks, 2);
  const br = World.deskBreak(S.focus); assert.equal(br[1] - br[0], 5 * MIN);
  runTo(S, S.clock.t + 20 * MIN, true); const e = World.focusLeave(S, S.clock.t, null, false);
  assert.ok(e.f > 0.3 && e.f < 0.45, String(e.f)); assert.ok(!S.pastime);
  // (a walk: out for half an hour, back refreshed)
  S.activity = { kind: 'idle', since: S.clock.t }; S.needs.fun = 0.3;
  const w = World.walk(S, S.clock.t); assert.ok(w.ok, JSON.stringify(w)); assert.equal(S.activity.kind, 'out');
  const wev = runTo(S, S.clock.t + 35 * MIN, false); assert.equal(S.activity.kind === 'out', false);
  assert.ok(wev.some(x => x.type === 'walkBack')); assert.ok(S.needs.fun > 0.3);
  // (too late for one)
  runTo(S, at(22, 30), true); S.activity = { kind: 'idle', since: S.clock.t }; S.focus = null;
  assert.equal(World.walk(S, S.clock.t).reason, 'late');
  // (winding down: only in their last hour)
  assert.ok(World.woundDown(S, S.clock.t).ok);
});

test('they ask about you: now and then at a page, never more than once in eight hours, and not with the setting off', () => {
  const S = make(); runTo(S, at(7, 0), true);
  let asked = 0, last = null; const t0 = S.clock.t;
  for (let i = 0; i < 40; i++) {
    const t = t0 + i * 9 * HOUR; World.advance(S, t, { present: true }); S.flags.sulkUntil = 0; S.bond.status = 'together';
    S.pending.push({ id: 'pg' + i, kind: 'page', what: 'up', t, text: 'Up.' });
    const r = World.answerPage(S, 'pg' + i, 'morning', t);
    if (r.ask) { asked++; assert.equal(r.ask.key, 'slept'); assert.ok(said('askYou_slept', r.ask.text)); if (last != null) assert.ok(t - last >= World.ASK_YOU_GAP); last = t; }
  }
  assert.ok(asked >= 5 && asked <= 25, String(asked));
  const y = World.youAnswer(S, 'eaten', false, S.clock.t); assert.ok(said('askYou_eatenNo', y.text));
  // (off: never)
  World.editYou(S, { askAboutYou: false });
  const t1 = S.clock.t; for (let i = 0; i < 20; i++) { const t = t1 + i * 9 * HOUR; World.advance(S, t, { present: true }); S.pending.push({ id: 'q' + i, kind: 'page', what: 'up', t, text: 'Up.' }); assert.ok(!World.answerPage(S, 'q' + i, 'morning', t).ask); }
});

test('a nap woken gently: rested enough, glad of it; too soon, groggy and brattier for an hour', () => {
  for (const [rest, groggy] of [[0.3, true], [0.5, false]]) {
    const S = make(); const t = at(15, 0, 1); runTo(S, t);
    S.ill = null; S.activity = { kind: 'idle', since: S.clock.t }; S.needs.rest = 0.3;
    World.force(S, 'nap', {}, S.clock.t);
    assert.equal(S.activity.nap, true);
    S.needs.rest = rest;
    const r = World.wakeNap(S, S.clock.t);
    assert.equal(r.ok, true); assert.equal(r.groggy, groggy);
    assert.equal(S.activity.kind, 'idle');
    assert.ok(typeof r.text === 'string' && r.text.length);
    if (groggy) assert.ok(S.flags.groggyUntil > S.clock.t);
    else assert.ok(!S.flags.groggyUntil);
  }
  // (not a nap: the night's sleep is woken as before)
  const S = make(); runTo(S, at(23, 30, 1));
  if (S.activity.kind === 'asleep' && !S.activity.nap) assert.equal(World.wakeNap(S, S.clock.t).reason, 'notNap');
});

test('a late night earns a lie-in, kept when tucked in; woken from it, they’re groggy', () => {
  const S = make(); runTo(S, at(20, 0, 1));
  S.ill = null; S.needs.rest = 0.8; S.pastime = null; S.activity = { kind: 'idle', since: S.clock.t };
  // (two hours past their bed: an hour and a half's lie-in)
  const t = S.clock.t; S.schedule.bed = '22:00';
  World.force(S, 'sleep', {}, t + 4 * 60 * MIN);
  assert.equal(S.activity.kind, 'asleep');
  assert.equal(S.activity.lie, 90);
  const usualUp = World.status(S).wakeAt;
  assert.equal(S.activity.wakeAt - usualUp >= 90 * MIN, true);
  const r = World.wake(S, usualUp + 5 * MIN);
  assert.equal(r.ok, true); assert.equal(r.lieIn, true);
  assert.ok(S.flags.groggyUntil > usualUp);
});
