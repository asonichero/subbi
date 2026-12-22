// Intimacy (js/world.js): under the term only; a hidden drive; bids, theirs and yours, and either can say not now; the fade, by day an
// afternoon in bed (the room left, the bed unmade) and by night tucked in; going again; going without, and what it pushes them to.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Lines = require('../js/lines.js');
const { MIN, HOUR, DAY } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, limits, traits) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], traits: traits || {}, limits: Object.assign({ consequences: ['warning', 'lines', 'corner', 'spanking'], intimacy: true }, limits) } });
const close = S => Object.assign(S.rel, { comfort: 0.8, desire: 0.9, submission: 0.7, resentment: 0, defiance: 0.1 });
function sit(S, mins, from) { let t = from; const ev = []; for (; t < from + mins * MIN; t += 20000) ev.push(...World.tick(S, t)); return { t, ev }; }
function start(S, at) { World.tick(S, at); S.pastime = null; S.activity = { kind: 'idle', since: at }; const r = World.cuddleStart(S, at); assert.ok(r.ok, JSON.stringify(r)); return r; }
const said = (key, text) => (Lines.SUB.any[key] || []).some(x => text && text.replace(/\{[^}]+\}/g, '').length && x.split('{')[0] && text.startsWith(x.split('{')[0]));

test('off with the term: no drive, no bids, nothing mentions it', () => {
  const S = make(3, { intimacy: false }); close(S); const t = T0 + 4 * HOUR; World.tick(S, t);
  assert.equal(World.status(S).drive, null); assert.equal(World.intimacyReady(S, t), 'terms');
  start(S, t); assert.equal(World.cuddleDo(S, 'bed', t + 2000).reason, 'terms');
});

test('your bid in a cuddle: yes with drive, not right now without; then the afternoon in bed, the bed unmade, and up again', () => {
  const S = make(); close(S); const t = T0 + 5 * HOUR; start(S, t);
  S.drive.v = 0.2; let r = World.cuddleDo(S, 'bed', t + 2000);
  assert.ok(r.no); assert.ok(S.cuddle, 'still cuddled up'); assert.equal(World.cuddleDo(S, 'bed', t + 4000).reason, 'soon', 'not straight away');
  S.drive.v = 0.9; S.cuddle.bedNo = 0; r = World.cuddleDo(S, 'bed', t + 6000);
  assert.ok(r.bed); assert.equal(r.how, 'bed'); assert.ok(!S.cuddle);
  S.room.bed = 'made'; const rest = S.needs.rest;
  const f = World.intimacy(S, t + 7000, { from: 'cuddle' }); assert.ok(f.ok, JSON.stringify(f)); assert.equal(f.night, false);
  assert.equal(S.activity.kind, 'out'); assert.ok(S.activity.abed); assert.equal(S.room.bed, 'unmade');
  assert.ok(S.drive.v < 0.7); assert.ok(S.needs.rest < rest); assert.ok(S.flags.firstNight);
  const ev = World.tick(S, t + 7000 + 50 * MIN);
  assert.ok(ev.some(e => e.type === 'abedBack')); assert.ok(!S.activity.abed);
  assert.ok(S.memory.log.some(e => e.type === 'intimacy'));
});

test('theirs in a cuddle: wanting more full a while, with drive; not now costs a pout and settles it', () => {
  const S = make(); close(S); const t = T0 + 5 * HOUR; start(S, t);
  S.drive.v = 0.9; S.cuddle.mood.desire = 1; S.cuddle.on.deep = t;
  let got = null, tt = t;
  for (let k = 0; k < 30 && !got; k++) { tt += 10000; S.cuddle.mood.desire = 1; S.cuddle.breathAt = tt + HOUR; const ev = World.tick(S, tt); got = ev.find(e => e.type === 'cuddleWants' && e.why === 'more'); }
  assert.ok(got, 'they asked'); assert.ok((tt - t) / 1000 <= 120, String((tt - t) / 1000));
  const a = World.cuddleAnswer(S, false, tt + 1000); assert.ok(a.longer); assert.ok(S.cuddle.mood.desire <= 0.3); assert.ok(S.drive.turned);
  // (low drive: no ask at all)
  const L = make(4); close(L); start(L, t); L.drive.v = 0.2;
  let none = true; for (let k = 0, u = t; k < 30; k++) { u += 10000; L.cuddle.mood.desire = 1; if (World.tick(L, u).some(e => e.why === 'more')) none = false; }
  assert.ok(none);
});

test('not when it couldn’t be: tired, after a correction waiting on aftercare, hurt with you, out', () => {
  const S = make(); close(S); const t = T0 + 5 * HOUR; World.tick(S, t); S.activity = { kind: 'idle', since: t };
  S.needs.rest = 0.2; assert.equal(World.intimacyReady(S, t), 'tired'); S.needs.rest = 0.8;
  S.pending.push({ id: 'ac', kind: 'aftercare', t }); assert.equal(World.intimacyReady(S, t), 'aftercare'); S.pending = [];
  S.rel.resentment = 0.4; assert.equal(World.intimacyReady(S, t), 'close'); S.rel.resentment = 0;
  assert.equal(World.intimacyReady(S, t), null);
});

test('by night: tucked in after; going again with drive and energy, till it stops of its own accord', () => {
  const S = make(); close(S); const t = T0 + 15 * HOUR;
  World.tick(S, t); S.activity = { kind: 'idle', since: t }; S.drive.v = 1; S.needs.rest = 0.95;
  let n = 0, r = World.intimacy(S, t, { from: 'cuddle' });
  assert.ok(r.ok && r.night, JSON.stringify(r)); assert.equal(S.activity.kind, 'asleep'); n++;
  while (r.ok && r.again && n < 10) { r = World.intimacy(S, t + n * MIN, { from: 'again' }); if (r.ok) n++; }
  assert.ok(n >= 1 && n <= 4, String(n)); assert.ok(S.drive.v < 0.75);
});

test('drive builds through the day with the trait and what they’ve come to expect; full and unmet a day, it pushes them and their feelings dip', () => {
  const lo = make(5, {}, { drive: 0.1 }), hi = make(5, {}, { drive: 0.9 });
  for (const S of [lo, hi]) close(S);
  const t = T0 + 2 * HOUR; World.tick(lo, t); World.tick(hi, t); lo.drive.v = 0; hi.drive.v = 0;
  World.tick(lo, t + 10 * HOUR); World.tick(hi, t + 10 * HOUR);
  assert.ok(hi.drive.v > lo.drive.v * 2, `${hi.drive.v} vs ${lo.drive.v}`);
  // (expectation: once a day for a fortnight, near the top)
  const E = make(6); World.tick(E, T0 + MIN); for (let d = 0; d < 21; d++) E.drive.times.push(T0 - d * DAY);
  assert.ok(World.expectation(E, T0) > 0.8, String(World.expectation(E, T0)));
  // (going without)
  const W = make(7); close(W); World.tick(W, t); const p0 = World.pressure(W), d0 = W.rel.desire;
  World.force(W, 'driveDay', {}, t);
  World.tick(W, t + 30 * MIN);
  assert.ok(World.pressure(W) > p0 + 0.03, `${World.pressure(W)} vs ${p0}`);
  World.tick(W, t + 6 * HOUR);
  assert.ok(W.drive.dipped >= 0.002, 'feelings dip: ' + W.drive.dipped); assert.ok(W.drive.dipped <= 0.08);
  // (and it ends the next time)
  W.activity = { kind: 'idle', since: W.clock.t }; W.needs.rest = 0.9; W.pending = []; W.flags.sulkUntil = 0; close(W);
  assert.ok(World.intimacy(W, W.clock.t, {}).ok); assert.equal(World.status(W).drive.without, -1);
});

test('at tuck-in: their ask now and then at high drive, never at low; yours answered by drive', () => {
  let asks = 0;
  for (let k = 1; k <= 30; k++) {
    const S = make(k); close(S); const t = T0 + 15 * HOUR; World.tick(S, t);
    if (S.activity.kind !== 'asleep') { S.activity = { kind: 'idle', since: t }; World.force(S, 'sleep', {}, t); }
    S.drive.v = 1; S.needs.rest = 0.9;
    if (!S.flags.tuck) continue;
    const r = World.tuckIn(S, S.clock.t); if (r.ok && r.bid) asks++;
  }
  assert.ok(asks >= 5 && asks <= 22, String(asks));
  const S = make(2); close(S); const t = T0 + 15 * HOUR; World.tick(S, t); S.activity = { kind: 'idle', since: t }; World.force(S, 'sleep', {}, t);
  S.drive.v = 0.2; S.needs.rest = 0.9; const a = World.intimacyAsk(S, S.clock.t); assert.ok(a.ok && !a.yes, JSON.stringify(a));
  S.drive.v = 0.8; assert.ok(World.intimacyAsk(S, S.clock.t).yes);
});
