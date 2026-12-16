// Poorly, and you go to them (js/world.js): how they are, from sorry for themselves to pampered; what they'd like; the cream, now or soon;
// the telly or a book, offered; and the tissues and the mess, cleared for them quietly, and noticed.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, MIN, DAY } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = seed => World.create({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }, { type: 'manners' }],
});
// (poorly, in bed, awake, at t)
const poorly = (seed, t) => { const S = make(seed); World.advance(S, t, { present: true }); World.force(S, 'ill', {}, t); World.force(S, 'needs', { fed: 0.9, attention: 0.5 }, t); return S; };
// (marked, and tender with it)
const sore = (S, t) => { S.marks = { cheekR: 0.6, cheekL: 0.5 }; S.flags.markedAt = t; S.flags.tenderH = 12; S.flags.salve = null; };
const t = T0 + 2 * HOUR;

test('poorly, and you go to them: left to it, they’re sorry for themselves; looked after, pampered', () => {
  const S = poorly(1, t);
  S.ill.since = t - 6 * HOUR; S.ill.cared = 0; World.force(S, 'needs', { attention: 0.05 }, t);
  const a = World.illTalk(S, t); assert.ok(a.ok && a.text); assert.equal(a.mood, 'sorry'); assert.equal(a.want, true);
  S.ill.cared = 3; S.ill.last = t; World.force(S, 'needs', { attention: 0.9 }, t);
  assert.equal(World.illTalk(S, t + MIN).mood, 'pampered');
  S.ill.cared = 1; S.ill.last = t - 3 * HOUR; World.force(S, 'needs', { attention: 0.5 }, t + MIN);
  assert.equal(World.illTalk(S, t + 2 * MIN).mood, 'grotty');
  // (not poorly: there's nothing of the sort to say)
  const W = make(2); World.advance(W, t, { present: true });
  assert.equal(World.illTalk(W, t).reason, 'notIll');
});

test('anything they’d like: the cream, sore; soup, hungry; a book or the telly; a cuddle; or just you. Not asked again for a while', () => {
  const S = poorly(1, t); sore(S, t);
  const c = World.illWant(S, t); assert.ok(c.ok && c.text); assert.equal(c.what, 'cream');
  assert.equal(World.illWant(S, t + 10 * MIN).reason, 'asked', 'asked a moment ago');
  assert.equal(World.illTalk(S, t + 10 * MIN).want, false);
  // (seen to, and hungry: soup)
  S.flags.salve = t + 10 * MIN; World.force(S, 'needs', { fed: 0.4 }, t + 10 * MIN);
  const t2 = t + World.ILL_WANT_GAP + 11 * MIN;
  assert.equal(World.illWant(S, t2).what, 'soup');
  // (fed: a hot drink; had one, nothing by the bed: a book; a book there: the telly; both, and short of you: a cuddle; cuddled, all set: just you)
  const B = poorly(3, t); World.force(B, 'needs', { fed: 0.95, attention: 0.9 }, t); B.ill.wokeAt = t + DAY;
  assert.equal(World.illWant(B, t).what, 'drink');
  const d = World.illDrink(B, t + MIN); assert.ok(d.ok && d.text); assert.ok(B.room.mug);
  assert.equal(World.illDrink(B, t + 5 * MIN).reason, 'drinking');
  const at = h => { const x = t + h * HOUR; World.advance(B, x, { present: true }); B.ill.drinkAt = x; World.force(B, 'needs', { fed: 0.95 }, x); return x; };
  assert.equal(World.illWant(B, at(2)).what, 'book');
  B.room.book = { slot: 1, read: 0, of: 400, at: 'bedside' };
  const t4 = at(4); B.pastime = null;     // (not at the book just now)
  assert.equal(World.illWant(B, t4).what, 'tv');
  B.room.tv = 'bed'; const t6 = at(6); World.force(B, 'needs', { attention: 0.3 }, t6);
  assert.equal(World.illWant(B, t6).what, 'cuddle');
  const t8 = at(8); World.force(B, 'needs', { attention: 0.95 }, t8);
  const y = World.illWant(B, t8); assert.equal(y.what, 'you'); assert.ok(y.text);
  // (grounded: not the telly)
  const G = poorly(4, t); World.force(G, 'needs', { fed: 0.95, attention: 0.95 }, t); G.room.book = { slot: 1, read: 0, of: 400, at: 'bedside' }; G.flags.groundedUntil = t + 30 * HOUR;
  assert.notEqual(World.illWant(G, t).what, 'tv');
});

test('the cream, said you’d bring it soon: brought in time, a little trust; let go by, a little let-down; better, or not sore, dropped', () => {
  const S = poorly(1, t); sore(S, t);
  assert.ok(World.creamSoon(S, t).ok); assert.ok(S.flags.creamOwed);
  World.advance(S, t + 30 * MIN, { present: true });
  const c0 = S.rel.comfort, r = World.salve(S, t + 40 * MIN, {});
  assert.ok(r.ok && r.owed && r.text); assert.equal(S.flags.creamOwed, null); assert.ok(S.rel.comfort > c0);
  // (not brought)
  const L = poorly(2, t); sore(L, t); World.creamSoon(L, t);
  World.advance(L, t + 30 * MIN, { present: true });
  const c1 = L.rel.comfort, ev = World.advance(L, t + World.CREAM_SOON + 10 * MIN, { present: true });
  const x = ev.find(e => e.type === 'creamLapsed'); assert.ok(x && x.text); assert.equal(L.flags.creamOwed, null); assert.ok(L.rel.comfort < c1);
  // (not sore any more: nothing owed)
  const N = poorly(3, t); sore(N, t); World.creamSoon(N, t); N.flags.tenderH = 0;
  World.advance(N, t + 10 * MIN, { present: true }); assert.equal(N.flags.creamOwed, null);
  // (nothing to put it on)
  const M = poorly(4, t); assert.equal(World.creamSoon(M, t).reason, 'noMarks');
});

test('the telly or a book, offered and wanted: as good as asked for, taken up there and then', () => {
  const S = poorly(1, t);
  const r = World.illHelp(S, 'book', t, { book: 2, offered: true });
  assert.ok(r.ok && r.asked && r.text); assert.equal(S.room.book.slot, 2); assert.equal(S.pastime && S.pastime.what, 'reading');
  // (suggested, in bed, they sometimes ask you to stay; never with you already)
  let asked = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const T = poorly(seed, t); T.room.tv = 'bed'; World.force(T, 'needs', { attention: 0.2, fed: 0.9 }, t);
    const s = World.suggest(T, 'tv', t, { agreed: true }); if (s.ok && s.join) { asked++; assert.equal(s.started, 'tv'); }
  }
  assert.ok(asked > 0, 'some ask you to stay');
});

test('tissues pile up while they’re poorly in bed; cleared quietly, with the mess and the washing-up, they notice, and it’s looking after them', () => {
  const S = poorly(1, t); S.ill.wokeAt = t + 3 * HOUR;     // (no dozing off, for now)
  World.advance(S, t + 3 * HOUR, { present: true });
  assert.ok(S.room.tissues >= 3, 'a few an hour'); assert.ok(S.room.tissues <= World.TISSUE_MAX);
  S.room.dishes = 2; S.room.mess = 0.5; S.ill.last = t; World.force(S, 'needs', { attention: 0.4 }, t + 3 * HOUR);
  const now = t + 3 * HOUR;
  const a = World.clearUp(S, 'tissues', now); assert.ok(a.ok && a.n >= 3); assert.equal(S.room.tissues, 0);
  assert.ok(World.clearUp(S, 'dishes', now).ok); assert.equal(S.room.dishes, 0);
  assert.ok(World.clearUp(S, 'mess', now).ok); assert.ok(S.room.mess < 0.2);
  assert.equal(World.clearUp(S, 'tissues', now).reason, 'tidy', 'nothing left to clear');
  assert.deepEqual(S.flags.tidiedFor.what, ['tissues', 'dishes', 'mess']);
  // (noticed, a few minutes on: thanks, warmth, looked after)
  const c0 = S.rel.comfort, cared = S.ill.cared, ev = World.advance(S, now + 25 * MIN, { present: true }), n = ev.find(e => e.type === 'noticedTidy');
  assert.ok(n && n.text); assert.equal(S.flags.tidiedFor, null); assert.ok(S.rel.comfort > c0); assert.equal(S.ill.cared, cared + 1);
  assert.ok(S.memory.log.some(e => e.type === 'tidiedForThem'));
  // (well: the mess and the washing-up are theirs, and to talk about; their own tidying takes the tissues left)
  const W = make(2); World.advance(W, t, { present: true }); W.room.mess = 0.5; W.room.tissues = 3;
  assert.equal(World.clearUp(W, 'mess', t).reason, 'notIll');
  World.force(W, 'needs', { fun: 0.9, fed: 0.9, rest: 0.9 }, t); World.chore(W, 'tidy', 'help', t);
  assert.equal(W.room.tissues, 0);
});

test('their forehead: how hot they are says roughly how long’s left', () => {
  const S = poorly(1, t);
  S.ill.until = t + 30 * HOUR; assert.equal(World.illFeel(S, t).band, 'hot');
  S.ill.until = t + 14 * HOUR; assert.equal(World.illFeel(S, t + MIN).band, 'warm');
  S.ill.until = t + 6 * HOUR; const c = World.illFeel(S, t + 2 * MIN); assert.equal(c.band, 'cooler'); assert.ok(c.text);
  S.ill.until = t + 2 * HOUR; assert.equal(World.illFeel(S, t + 3 * MIN).band, 'nearly');
});

test('on the mend: restless, they ask to get up; too soon, they’re not up to it; up, the sofa with a blanket, the telly back on its unit', () => {
  const S = poorly(1, t); S.room.tv = 'bed'; S.ill.wokeAt = t + DAY;
  assert.equal(World.illUp(S, t).reason, 'notYet');
  S.ill.until = t + 6 * HOUR;
  assert.equal(World.illTalk(S, t + MIN).mood, 'restless');
  // (left a while, they ask)
  let asked = null;
  for (let k = 1; k <= 24 && !asked; k++) { World.advance(S, t + k * 10 * MIN, { present: true }); asked = S.pending.find(p => p.kind === 'request' && p.what === 'illUp'); }
  assert.ok(asked && asked.text, 'they ask to get up');
  const now = S.clock.t, r = World.illUp(S, now + MIN);
  assert.ok(r.ok && r.asked && r.tvBack && r.text); assert.ok(S.ill.up); assert.equal(S.room.tv, null); assert.equal(S.activity.kind, 'poorly');
  assert.equal(World.illTalk(S, now + 2 * MIN).mood, 'up');
  assert.ok(!S.pending.some(p => p.what === 'illUp'));
  // (the telly, from the sofa)
  const s = World.suggest(S, 'tv', now + 3 * MIN, { agreed: true }); assert.ok(s.ok); assert.equal(S.pastime.at, 'sofa'); assert.ok(S.pastime.ill);
  const n0 = S.room.tissues; World.advance(S, now + 40 * MIN, { present: true }); assert.equal(S.room.tissues, n0, 'no tissues piling by an empty bed');
  // (not now: they take it, and ask again later)
  const N = poorly(2, t); N.ill.until = t + 5 * HOUR; const no = World.illUp(N, t, { no: true }); assert.ok(no.ok && no.no && no.text); assert.ok(!N.ill.up);
});

test('dozing off in front of the telly, it’s left on; switched off quietly, they notice when they wake', () => {
  let found = false;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const S = poorly(seed, t); S.room.tv = 'bed'; World.force(S, 'needs', { rest: 0.3 }, t);
    World.force(S, 'pastime', { what: 'tv' }, t); if (S.pastime) S.pastime.ill = true;
    for (let k = 1; k <= 36 && !S.room.tvOn; k++) { World.advance(S, t + k * 10 * MIN, { present: true }); if (S.pastime && S.pastime.what !== 'tv') break; if (!S.pastime && !S.room.tvOn && S.activity.kind === 'poorly') { World.force(S, 'pastime', { what: 'tv' }, S.clock.t); if (S.pastime) S.pastime.ill = true; } }
    if (!S.room.tvOn) continue;
    found = true; assert.equal(S.activity.kind, 'asleep'); assert.ok(S.activity.nap);
    const c = World.clearUp(S, 'telly', S.clock.t + MIN); assert.ok(c.ok); assert.equal(S.room.tvOn, false);
    const ev = World.advance(S, S.activity.wakeAt + 30 * MIN, { present: true }), n = ev.find(e => e.type === 'noticedTidy');
    assert.ok(n && /telly/i.test(n.text), n && n.text);
    break;
  }
  assert.ok(found, 'one of them dozed off at the telly');
});

test('better, they remember it some days on: what they liked best; left alone, that it was lonely', () => {
  const S = poorly(1, t); S.ill.wokeAt = t + DAY;
  World.force(S, 'needs', { fed: 0.4 }, t); World.care(S, 'meal', t, 'soup');
  World.force(S, 'needs', { fed: 0.4 }, t + 2 * HOUR); World.care(S, 'meal', t + 2 * HOUR, 'soup');
  World.illCuddleStart(S, t + 4 * HOUR); World.illCuddleEnd(S, t + 4 * HOUR + 10 * MIN, 'getOn');
  World.force(S, 'ill', { on: false }, t + 5 * HOUR);
  const R = S.flags.remember; assert.ok(R); assert.equal(R.kind, 'nursed'); assert.equal(R.thing, 'all that soup');
  assert.ok(R.due >= t + 5 * HOUR + 2 * DAY && R.due <= t + 5 * HOUR + 5 * DAY);
  // (some days on: brought forward, to spare a week's neglect in the test)
  const u = t + 6 * HOUR; R.due = u + HOUR; R.until = u + 3 * DAY;
  let said = null;
  for (let k = 1; k <= 72 && !said; k++) { const ev = World.advance(S, u + k * 10 * MIN, { present: true }); said = ev.find(e => e.type === 'remembered'); }
  assert.ok(said && /soup/.test(said.text), said && said.text); assert.equal(S.flags.remember, null);
  // (left to it)
  const L = poorly(2, t); World.force(L, 'ill', { on: false }, t + 20 * HOUR);
  assert.equal(L.flags.remember.kind, 'leftIll');
});

test('with you at the telly, or cuddled up, they still ask; what they asked for waits till after, and getting up takes the telly to the sofa, you too', () => {
  let S = null, asked = null;
  for (let seed = 1; seed <= 8 && !asked; seed++) {
    S = poorly(seed, t); S.room.tv = 'bed'; S.ill.wokeAt = t + DAY; S.room.book = null;
    World.force(S, 'pastime', { what: 'tv' }, t); S.pastime.ill = true;
    assert.ok(World.focusStart(S, 60, t + MIN, { joined: true }).ok);
    for (let k = 1; k <= 5 && !asked; k++) { World.advance(S, t + MIN + k * 10 * MIN, { present: true }); asked = S.pending.find(p => p.kind === 'request' && p.what === 'illBook'); }
  }
  assert.ok(asked, 'they ask for a book while you watch with them');
  const now = S.clock.t, r = World.illHelp(S, 'book', now + MIN, { book: 1 });
  assert.ok(r.ok && r.asked && r.later && !r.join); assert.ok(S.focus, 'still watching together'); assert.equal(S.pastime.what, 'tv');
  // (on the mend: up, and the telly with them, and you)
  S.ill.until = now + 5 * HOUR;
  const u = World.illUp(S, now + 2 * MIN); assert.ok(u.ok && u.tvBack);
  assert.ok(S.focus, 'still together'); assert.equal(S.pastime.what, 'tv'); assert.equal(S.pastime.at, 'sofa');
});
