// Bedtime, waking them, and being poorly (js/world.js): tucked in, they sleep soundly; from their usual time up, you can wake them; run
// down, they wake with a cold, stay in bed with it, and get over it sooner for being looked after.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sim = require('../tools/simulate.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = seed => World.create({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }],
});
const quiet = fn => { const log = console.log; console.log = () => {}; try { return fn(); } finally { console.log = log; } };
// (to bed at ten, rested enough to sleep the night through)
const toBed = (S, t) => { World.advance(S, t); World.force(S, 'needs', { rest: 0.7, clean: 0.9, fed: 0.8 }, t); World.force(S, 'sleep', {}, t); };

test('waking them: not before their usual time, and never from a nap; after it, they’re up', () => {
  const S = make(), bed = T0 + 14 * HOUR; toBed(S, bed);
  const due = World.status(S).wakeAt;
  assert.equal(World.localMin(due, 0), World.localMin(S.activity.wakeAt, 0), 'rested, they’re up at their time');
  const early = World.wake(S, due - 20 * MIN);
  assert.equal(early.ok, false); assert.equal(early.reason, 'early'); assert.equal(early.at, due);
  // (sleeping in: woken, they're up, and say so)
  S.activity.wakeAt = due + 2 * HOUR;
  const r = World.wake(S, due + 30 * MIN);
  assert.ok(r.ok && r.text, 'woken'); assert.ok(r.events.some(e => e.type === 'wake' && e.woken));
  assert.equal(S.activity.kind, r.ill ? 'poorly' : 'idle');
  assert.ok(S.memory.log.some(e => e.type === 'woken'));
  assert.equal(World.wake(S, due + 40 * MIN).reason, 'awake');
  // (a nap's let be)
  const N = make(2); N.schedule.meals.lunch = '14:30'; World.advance(N, T0 + 5 * HOUR); World.force(N, 'nap', {}, T0 + 5 * HOUR);
  assert.equal(World.wake(N, T0 + 5 * HOUR + 10 * MIN).reason, 'nap');
});

test('dropping off in the day, worn out, is a nap of two or three hours, not the night', () => {
  let dozed = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const S = make(seed), t = T0 + 5 * HOUR; World.advance(S, t);
    World.force(S, 'needs', { rest: 0.01 }, t);
    World.advance(S, t + 30 * MIN);
    if (S.activity.kind !== 'asleep') continue;
    dozed++; assert.ok(S.activity.nap, 'a nap');
    assert.ok(S.activity.wakeAt - S.activity.since <= 200 * MIN, `asleep till ${World.localMin(S.activity.wakeAt, 0) / 60}`);
    World.advance(S, t + 4 * HOUR); assert.notEqual(S.activity.kind, 'asleep', 'up by the afternoon');
  }
  assert.ok(dozed >= 3, `${dozed} of 5 dropped off`);
});

test('tucked in: once, in their first while in bed; attention, and up at their time; left untucked, a little attention goes', () => {
  const S = make(), bed = T0 + 14 * HOUR; toBed(S, bed);
  assert.ok(World.status(S).tuck, 'waiting to be tucked in');
  World.force(S, 'needs', { attention: 0.4 }, bed);
  const r = World.tuckIn(S, bed + 10 * MIN);
  assert.ok(r.ok && r.text); assert.equal(r.streak, 1);
  assert.ok(S.needs.attention > 0.45, `attention ${S.needs.attention}`);
  assert.equal(World.status(S).tuck, false);
  assert.equal(World.tuckIn(S, bed + 20 * MIN).ok, false, 'once a night');
  // (two nights running)
  World.advance(S, bed + DAY - HOUR); toBed(S, bed + DAY);
  assert.equal(World.tuckIn(S, bed + DAY + 5 * MIN).streak, 2);
  // (tired, they'd sleep in; tucked in, they're up at their time)
  let late = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const W = make(seed); World.advance(W, bed); World.force(W, 'needs', { rest: 0.2 }, bed); World.force(W, 'sleep', {}, bed);
    const due = World.status(W).wakeAt; if (W.activity.wakeAt > due) late++;
    World.tuckIn(W, bed + 5 * MIN); assert.ok(W.activity.wakeAt <= due);
  }
  assert.ok(late > 0, 'some would have slept in');
  // (the window passes: untucked, and the streak's gone)
  const U = make(3); toBed(U, bed); U.flags.tuckStreak = 4;
  const ev = World.advance(U, bed + HOUR);
  assert.ok(ev.some(e => e.type === 'untucked')); assert.equal(U.flags.tuckStreak, 0);
  assert.equal(World.tuckIn(U, bed + HOUR).ok, false, 'too late');
});

test('a cold: run down, they wake with one far more often; looked after, they’re cared for; left alone, they mind', () => {
  // (colds a day, over six runs of up to four weeks: neglected, the bond ends sooner, so by the day)
  const colds = policy => {
    let n = 0, days = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) { const S = quiet(() => Sim.run(policy, 28, 'overt', seed)); n += S.memory.log.filter(e => e.type === 'fellIll').length; days += (S.clock.t - S.created) / DAY; }
    return { n, days, rate: n / days };
  };
  const kept = colds('attentive'), left = colds('neglect');
  assert.ok(kept.n >= 1 && left.n >= 2 && left.rate > 3 * kept.rate, `attentive ${kept.n} in ${kept.days.toFixed(0)} days, neglected ${left.n} in ${left.days.toFixed(0)}`);
  // (pushed to it: woken run down, a cold)
  const S = make(); toBed(S, T0 + 14 * HOUR); S.flags.rundown = 1000;
  const due = World.status(S).wakeAt; S.activity.wakeAt = due + 2 * HOUR;
  const r = World.wake(S, due + 10 * MIN);
  assert.ok(r.ok && r.ill && S.ill, 'woke with a cold'); assert.ok(r.events.some(e => e.type === 'fellIll'));
  assert.equal(S.activity.kind, 'poorly');
});

test('poorly: the rules wait, and the bratting, and answering for things; no bath, game or chore; looked after, sooner better', () => {
  const S = make(), t = T0 + 2 * HOUR; World.advance(S, t);
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, t);
  const b = S.breaches.find(x => x.status === 'known'); assert.ok(b);
  World.force(S, 'ill', {}, t);
  assert.ok(World.status(S).ill); assert.equal(S.activity.kind, 'poorly');
  for (const k of ['bath', 'play']) assert.equal(World.care(S, k, t).reason, 'poorly');
  assert.equal(World.chore(S, 'tidy', 'tell', t).reason, 'poorly');
  assert.throws(() => World.consequence(S, 'warning', [b.id], t), /poorly/);
  // (fed: soup, an hour apart counts, and it ends sooner; not before eighteen hours)
  World.force(S, 'needs', { fed: 0.2 }, t);
  const until = S.ill.until, m = World.care(S, 'meal', t + 5 * MIN, 'soup');
  assert.ok(m.ok && m.nursed); assert.equal(S.ill.until, until - 3 * HOUR);
  World.force(S, 'needs', { fed: 0.2 }, t + 10 * MIN);
  assert.ok(!World.care(S, 'meal', t + 10 * MIN, 'soup').nursed, 'an hour apart');
  assert.ok(World.care(S, 'cuddle', t + 70 * MIN).nursed);
  // (all of it: no bratting, no rules broken, and what they'd done keeps, a day and more)
  const ev = World.advance(S, S.ill.until - 5 * MIN);
  assert.ok(S.clock.t - b.knownAt > DAY);
  assert.ok(!ev.some(e => e.type === 'brat' || e.type === 'breach'), ev.filter(e => e.type === 'brat' || e.type === 'breach').map(e => e.type).join());
  assert.equal(b.status, 'known', 'not let slide');
  // (over it: up, and glad of you; the breach a day from now to answer for)
  const after = World.advance(S, S.ill.until + HOUR), better = after.find(e => e.type === 'better');
  assert.ok(better && better.cared >= 2 && better.text); assert.equal(S.ill, null);
  assert.ok(S.memory.log.some(e => e.type === 'nursed'));
  assert.equal(b.knownAt, better.t);
  // (looked after or not, it lasts eighteen hours)
  const Q = make(4); World.advance(Q, t); World.force(Q, 'ill', {}, t); Q.ill.until = Q.ill.since + 19 * HOUR;
  assert.ok(World.care(Q, 'cuddle', t + HOUR).nursed); assert.equal(Q.ill.until, Q.ill.since + 18 * HOUR);
});

test('poorly, left alone: they get over it, and remember you weren’t there; a week’s grace before the next', () => {
  const S = make(), t = T0 + 2 * HOUR; World.advance(S, t);
  World.force(S, 'ill', {}, t);
  World.advance(S, S.ill.until - 5 * MIN);
  const res = S.rel.resentment, ev = World.advance(S, S.ill.until + 5 * MIN), better = ev.find(e => e.type === 'better');
  assert.ok(better && better.text, 'over it'); assert.equal(better.cared, 0);
  assert.ok(S.rel.resentment > res + 0.03, `resentment ${res} → ${S.rel.resentment}`); assert.ok(S.memory.log.some(e => e.type === 'leftIll'));
  // (straight after: not again, however run down)
  World.advance(S, S.clock.t + 12 * HOUR); World.force(S, 'sleep', {}, S.clock.t); S.flags.rundown = 1000;
  World.force(S, 'wake', {}, S.clock.t + MIN); assert.equal(S.ill, null, 'a week’s grace');
});

test('tucked in, poorly: it counts as looking after them; and they stay in bed, not up to wash', () => {
  const S = make(); toBed(S, T0 + 14 * HOUR);
  World.force(S, 'ill', {}, S.clock.t);
  const r = World.tuckIn(S, S.clock.t + 5 * MIN);
  assert.ok(r.ok && r.nursed); assert.equal(S.ill.cared, 1);
  const ev = World.advance(S, World.status(S).wakeAt + HOUR), w = ev.find(e => e.type === 'wake');
  assert.ok(w && w.ill && !w.washed); assert.equal(S.activity.kind, 'poorly');
});

// (poorly: the telly brought round to the bed, and a book by it)
const withBoth = S => { S.room.tv = 'bed'; S.room.book = { slot: 1, read: 0, of: 400, at: 'bedside' }; };
test('poorly, in bed: a book or the telly from bed, to pass the time, dozing off now and then; grounded, only a book; it keeps them from being bored stiff', () => {
  let dozed = 0;
  for (const seed of [1, 2, 3]) {
    const S = make(seed), t = T0 + 2 * HOUR; World.advance(S, t);
    World.force(S, 'ill', {}, t); World.force(S, 'needs', { fun: 0.6, fed: 0.9 }, t); withBoth(S);
    const seen = new Set(); let at = 0, n = 0;
    for (let k = 1; k <= 72; k++) {
      World.advance(S, t + k * 10 * MIN);
      if (S.activity.kind === 'asleep') { assert.ok(S.activity.nap, 'a doze, not the night'); dozed++; continue; }
      n++; assert.equal(S.activity.kind, 'poorly', 'in bed all day');
      if (S.pastime) { at++; seen.add(S.pastime.what); assert.equal(S.pastime.at, 'inBed'); assert.ok(S.pastime.ill); }
    }
    assert.ok([...seen].every(w => ['reading', 'tv'].includes(w)) && seen.size, [...seen].join());
    assert.ok(at / n > 0.4, `at something ${Math.round(100 * at / n)}% of the day`);
    assert.ok(S.needs.fun > 0.3, `fun ${S.needs.fun.toFixed(2)} after twelve hours`);
  }
  assert.ok(dozed > 0, 'they doze off in the day');
  // (grounded: only a book)
  const G = make(4), t = T0 + 2 * HOUR; World.advance(G, t); World.force(G, 'ill', {}, t); withBoth(G); G.flags.groundedUntil = t + 2 * DAY;
  const what = new Set(); for (let k = 1; k <= 72; k++) { World.advance(G, t + k * 10 * MIN); if (G.pastime) what.add(G.pastime.what); }
  assert.deepEqual([...what], ['reading']);
  // (to sleep: the book's put down, the telly off)
  World.advance(G, t + 13 * HOUR + 30 * MIN); assert.equal(G.activity.kind, 'asleep'); assert.equal(G.pastime, null);
});

test('poorly: sat with them in bed at the telly or a book, it’s looking after them; better while you’re there, they get up and carry on on the sofa', () => {
  const Lines = require('../js/lines.js');
  const S = make(), t = T0 + 2 * HOUR; World.advance(S, t); World.force(S, 'ill', {}, t); withBoth(S);
  // (only what can be done from bed; low as they are with it, the telly's welcome)
  for (const k of ['games', 'cards', 'drawing', 'puzzle']) assert.equal(World.suggest(S, k, t).reason, 'poorly');
  World.force(S, 'needs', { fun: 0.1, clean: 0.1, fed: 0.6 }, t);
  const r = World.suggest(S, 'tv', t + MIN, { together: true });
  assert.ok(r.ok, r.reason); assert.equal(S.pastime.at, 'inBed'); assert.ok(S.pastime.ill);
  assert.ok(Lines.SUB.any.suggest_yesIll.includes(r.text) || r.fav, r.text);
  assert.ok(World.joinable(S, t + MIN), 'there’s room for you');
  const until = S.ill.until, f = World.focusStart(S, 25, t + 2 * MIN);
  assert.ok(f.ok && f.nursed); assert.equal(S.ill.until, until - 3 * HOUR); assert.ok(S.focus.ill); assert.equal(S.activity.kind, 'poorly');
  const fun = S.needs.fun, rest = S.needs.rest, ev = World.advance(S, t + 30 * MIN, { present: true }), e = ev.find(x => x.type === 'focus');
  assert.ok(e && e.how === 'done' && e.ill, 'the whole time, in bed');
  assert.ok(e.more || Lines.SUB.any.focus_done_ill.includes(e.text), e.text);
  assert.ok(S.needs.fun > fun + 0.2, `fun ${fun.toFixed(2)} → ${S.needs.fun.toFixed(2)}`); assert.ok(S.needs.rest > rest - 0.01, `not tiring: rest ${rest.toFixed(3)} → ${S.needs.rest.toFixed(3)}`);
  // (a book, an hour on: and over it while you're there, up, and on with it on the sofa, you still with them)
  World.advance(S, t + 2 * HOUR, { present: true }); World.force(S, 'pastime', { what: 'reading' }, t + 2 * HOUR);
  assert.equal(S.pastime.at, 'inBed');
  assert.ok(World.focusStart(S, 45, t + 2 * HOUR).nursed);
  S.ill.until = t + 2 * HOUR + 10 * MIN;
  const ev2 = World.advance(S, t + 2 * HOUR + 15 * MIN, { present: true });
  assert.ok(ev2.some(x => x.type === 'better')); assert.equal(S.activity.kind, 'idle');
  assert.equal(S.pastime.what, 'reading'); assert.equal(S.pastime.at, 'sofa'); assert.ok(!S.pastime.ill);
  assert.ok(S.focus && !S.focus.ill, 'still together');
  World.advance(S, t + 2 * HOUR + 50 * MIN, { present: true }); assert.equal(S.focus, null);
});

test('the sandbox’s cold comes as colds do: on waking for the day, whatever the time it’s asked for; and it can be called off', () => {
  // (asked for in the night: they sleep on, and wake with it)
  const S = make(), bed = T0 + 14 * HOUR; toBed(S, bed);
  assert.deepEqual(World.force(S, 'ill', { next: true }, bed + 10 * MIN), [], 'nothing yet');
  assert.equal(S.activity.kind, 'asleep'); assert.equal(S.ill, null);
  const ev = World.advance(S, World.status(S).wakeAt + 10 * MIN), w = ev.find(e => e.type === 'wake');
  assert.ok(w && w.ill && w.fellIll); assert.ok(ev.some(e => e.type === 'fellIll' && e.text)); assert.equal(S.activity.kind, 'poorly');
  // (asked for mid-morning, a week's grace or not: up and about all day, and it's the next morning)
  const D = make(2), t = T0 + 2 * HOUR; World.advance(D, t); D.flags.wellAt = t - DAY;
  World.force(D, 'ill', { next: true }, t);
  World.advance(D, t + 8 * HOUR); assert.equal(D.ill, null); assert.notEqual(D.activity.kind, 'poorly');
  World.force(D, 'sleep', {}, t + 12 * HOUR); World.force(D, 'wake', {}, t + 13 * HOUR);
  assert.ok(D.ill); assert.equal(D.activity.kind, 'poorly');
  // (called off before it comes)
  const C = make(3); World.advance(C, t); World.force(C, 'ill', { next: true }, t); World.force(C, 'ill', { on: false }, t + MIN);
  C.flags.wellAt = t; World.force(C, 'sleep', {}, t + 12 * HOUR); World.force(C, 'wake', {}, t + 13 * HOUR);
  assert.equal(C.ill, null);
});

test('the sandbox’s clean slate: the bad memories forgotten, and what they left; the good ones, and their terms, kept', () => {
  const S = make(), t = T0 + 2 * HOUR; World.advance(S, t);
  const M = S.memory, Memory = require('../js/memory.js');
  for (const [type, s] of [['unfair', 0.9], ['harsh', 0.7], ['word', 0.9], ['red', 0.7], ['unfair', 0.8], ['unfair', 0.8], ['praise', 0.3]]) Memory.add(M, t, type, {}, s);
  World.force(S, 'rel', { resentment: 0.6, desire: 0.3 }, t); S.flags.sulkUntil = t + HOUR;
  World.advance(S, t + 10 * MIN, { present: true });
  assert.equal(S.bond.status, 'talk', 'three unfair in a week: a talk'); assert.ok(S.pending.some(p => p.kind === 'talk'));
  const terms = JSON.stringify(S.sub.limits);
  const ev = World.force(S, 'scrub', {}, t + 15 * MIN), e = ev.find(x => x.type === 'scrubbed');
  assert.ok(e && e.n === 7 && e.talk, JSON.stringify(e));
  for (const k of ['unfair', 'harsh', 'word', 'red', 'talkRaised']) { assert.equal(Memory.count(M, k), 0, k); assert.ok(!M.counts[k] && M.firsts[k] == null, k); }
  assert.ok(Memory.count(M, 'praise') >= 1, 'the good kept');
  assert.equal(S.rel.resentment, 0); assert.ok(S.rel.desire >= 0.8); assert.ok(!(S.flags.sulkUntil > S.clock.t));
  assert.equal(S.bond.status, 'together'); assert.equal(S.bond.probation, 0); assert.ok(!S.pending.some(p => p.kind === 'talk'));
  assert.equal(JSON.stringify(S.sub.limits), terms);
  // (and it holds: nothing to raise a talk over, and scenes aren't off for a word or a red)
  World.advance(S, t + 2 * HOUR, { present: true }); assert.equal(S.bond.status, 'together');
});

test('poorly, with nothing by the bed: a book asked for soon, the telly later; nothing to do till then; seen to, it’s looking after them', () => {
  const S = make(6), t = T0 + 2 * HOUR; World.advance(S, t); World.force(S, 'ill', {}, t); S.room.book = null; S.room.tv = null;
  World.force(S, 'needs', { fun: 0.6, fed: 0.9 }, t);
  // (nothing to pass the time: no pastime, and they ask for a book first)
  let p = null, k = 0;
  for (; k < 12 && !p; k++) { const ev = World.advance(S, t + (k + 1) * 10 * MIN); assert.equal(S.pastime, null, 'nothing to do from bed'); p = S.pending.find(x => x.kind === 'request'); if (p) assert.ok(ev.some(e => e.type === 'request' && e.what === 'illBook')); }
  assert.ok(p && p.what === 'illBook' && p.text, 'asked for a book within two hours');
  assert.equal(World.suggest(S, 'reading', t + 2 * HOUR).reason, 'noBook'); assert.equal(World.suggest(S, 'tv', t + 2 * HOUR).reason, 'noTv');
  // (brought: by the bed, they take it up, and would like you there; it's looking after them)
  const until = S.ill.until, r = World.illHelp(S, 'book', t + 2 * HOUR, { book: 2 });
  assert.ok(r.ok && r.asked && r.nursed && r.join); assert.equal(r.started, 'reading');
  assert.equal(S.room.book.slot, 2); assert.equal(S.pastime.what, 'reading'); assert.equal(S.pastime.at, 'inBed'); assert.ok(S.pastime.ill);
  assert.equal(S.ill.until, until - 3 * HOUR); assert.ok(!S.pending.some(x => x.kind === 'request'));
  // (the telly next, a while on)
  let q = null; for (let j = 1; j <= 48 && !q; j++) { World.advance(S, t + 2 * HOUR + j * 10 * MIN); q = S.pending.find(x => x.kind === 'request'); }
  assert.ok(q && q.what === 'illTv' && !q.grounded, 'asked for the telly');
  // (not now: not again for a few hours)
  const now = q.t + MIN, no = World.illHelp(S, 'tv', now, { no: true }); assert.ok(no.ok && no.no && no.text);
  World.advance(S, now + 2 * HOUR); assert.ok(!S.pending.some(x => x.what === 'illTv'), 'not again so soon');
});

test('the telly, unasked: a surprise that waits for them; grounded, it’s yours to give: over, or held till they’re better, and back after', () => {
  const S = make(7), t = T0 + 2 * HOUR; World.advance(S, t); World.force(S, 'ill', {}, t); S.room.tv = null; S.pending = [];
  const c = S.rel.desire, r = World.illHelp(S, 'tv', t + MIN);
  assert.ok(r.ok && !r.asked && !r.started, 'only moved'); assert.equal(S.room.tv, 'bed'); assert.ok(S.rel.desire > c, 'touched you went to the trouble');
  assert.equal(World.illHelp(S, 'tv', t + 2 * MIN).reason, 'already');
  // (grounded: reminded, they take it, with no grudge, and don't ask for the telly again while they are)
  const G = make(8); World.advance(G, t); World.force(G, 'ill', {}, t); G.room.tv = null; G.flags.groundedUntil = t + 20 * HOUR;
  World.force(G, 'request', { what: 'illTv' }, t + MIN);
  const p = G.pending.find(x => x.what === 'illTv'); assert.ok(p && p.text);
  const res = G.rel.resentment, no = World.illHelp(G, 'tv', t + 2 * MIN, { no: true });
  assert.ok(no.ok && no.grounded && no.text); assert.equal(G.rel.resentment, res, 'no grudge');
  World.advance(G, t + 10 * HOUR); assert.ok(!G.pending.some(x => x.what === 'illTv'), 'not while grounded');
  // (held over: the grounding waits till they're better, and the telly goes back)
  const H = make(9); World.advance(H, t); World.force(H, 'ill', {}, t); H.room.tv = null; H.flags.groundedUntil = t + 20 * HOUR;
  const h = World.illHelp(H, 'tv', t + HOUR, { grounding: 'pause' });
  assert.ok(h.ok && h.grounding === 'pause'); assert.ok(!(H.flags.groundedUntil > t + HOUR)); assert.equal(H.flags.groundPaused, 19 * HOUR);
  H.ill.until = t + 5 * HOUR; const ev = World.advance(H, t + 5 * HOUR + 10 * MIN), b = ev.find(e => e.type === 'better');
  assert.ok(b && b.tvBack && b.regrounded); assert.equal(H.room.tv, null); assert.equal(H.flags.groundedUntil, b.regrounded);
  assert.ok(Math.abs(H.flags.groundedUntil - (H.flags.wellAt + 19 * HOUR)) < MIN, 'what was left of it, from when they’re better');
  // (over: no grounding after)
  const L = make(10); World.advance(L, t); World.force(L, 'ill', {}, t); L.room.tv = null; L.flags.groundedUntil = t + 20 * HOUR;
  World.illHelp(L, 'tv', t + HOUR, { grounding: 'lift' }); L.ill.until = t + 5 * HOUR; World.advance(L, t + 5 * HOUR + 10 * MIN);
  assert.ok(!(L.flags.groundedUntil > L.clock.t)); assert.ok(!L.flags.groundPaused);
});

test('poorly: soup turned down, gratefully, when it’s more than they’re missing; a cuddle in bed lasts while you’re there', () => {
  const S = make(), t = T0 + 2 * HOUR; World.advance(S, t, { present: true });
  World.force(S, 'ill', {}, t);
  // (not hungry enough for a bowl: thanks, but not yet; nothing's nursed)
  World.force(S, 'needs', { fed: 0.8 }, t);
  const no = World.care(S, 'meal', t, 'soup'); assert.equal(no.ok, false); assert.equal(no.reason, 'soupLater'); assert.ok(no.text);
  assert.equal(S.ill.cared, 0);
  World.force(S, 'needs', { fed: 0.5 }, t); assert.ok(World.care(S, 'meal', t + MIN, 'soup').ok);
  // (a cuddle: for as long as you stay; it's looking after them, an hour of it again; attention comes while it lasts)
  const C = make(2); World.advance(C, t, { present: true }); World.force(C, 'ill', {}, t);
  World.force(C, 'needs', { attention: 0.2, fun: 0.3 }, t);
  const r = World.illCuddleStart(C, t); assert.ok(r.ok && r.nursed && r.text); assert.ok(C.illCuddle);
  assert.equal(World.illCuddleStart(C, t + MIN).reason, 'already');
  World.advance(C, t + 70 * MIN, { present: true });
  assert.ok(C.needs.attention > 0.4, 'attention while it lasts'); assert.equal(C.ill.cared, 2, 'an hour on, looked after again');
  // ("I need to get on": a cuddle's care, given, and it's over)
  const a = C.needs.attention, e = World.illCuddleEnd(C, t + 75 * MIN, 'getOn');
  assert.equal(e.how, 'getOn'); assert.ok(e.text); assert.equal(e.mins, 75); assert.equal(C.illCuddle, null); assert.ok(C.needs.attention > a);
  // (the app left: over at the time you went, nothing more)
  const L = make(3); World.advance(L, t, { present: true }); World.force(L, 'ill', {}, t);
  World.illCuddleStart(L, t); World.advance(L, t + 10 * MIN, { present: true });
  const ev = World.advance(L, t + 2 * HOUR, { present: false }), x = ev.find(y => y.type === 'illCuddle');
  assert.ok(x); assert.equal(x.how, 'left'); assert.equal(L.illCuddle, null);
  // (no time together at the telly while you're cuddled up)
  const F = make(4); World.advance(F, t, { present: true }); World.force(F, 'ill', {}, t); F.room.tv = 'bed';
  World.force(F, 'pastime', { what: 'tv' }, t); World.illCuddleStart(F, t);
  assert.equal(World.focusStart(F, 15, t + MIN).reason, 'cuddling');
});
