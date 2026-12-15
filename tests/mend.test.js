// Mending what's between you (js/world.js): a grudge talked through eases over a day, down to MEND_TO, unless something adds to it; a
// correction you got wrong, owned within the hour (or at the next day's check-in, for less); checking in the day after play; letting them
// choose what you do together; and keeping your word (deals, laters, promises) counting in your favour.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Memory = require('../js/memory.js');
const { HOUR, DAY } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = seed => World.create({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }, { type: 'manners' }],
});
const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= (e || 0.002), `${msg || ''} ${a} vs ${b}`);
// (an hour at a time, kept company: attention up, so nothing else adds to the grudge)
const keep = (S, from, hours) => { let t = from; for (let i = 0; i < hours; i++) { t += HOUR; World.advance(S, t, { present: true }); World.force(S, 'needs', { attention: 0.8, fun: 0.7, fed: 0.8 }, t); S.pending = S.pending.filter(p => p.kind !== 'brat'); S.flags.sulkUntil = 0; } return t; };
const upsetDay = S => {
  const t = T0 + 4 * HOUR; World.advance(S, t, { present: true }); World.force(S, 'rel', { resentment: 0.6, comfort: 0.6 }, t);
  const now = t + DAY + HOUR; World.advance(S, now, { present: true }); World.force(S, 'needs', { attention: 0.6 }, now); World.force(S, 'rel', { resentment: 0.6 }, now);
  return now;
};

test('talked through, the grudge eases a quarter a day down to 0.1; after that it’s yours to see off', () => {
  const S = make(), now = upsetDay(S);
  assert.ok(World.talkThrough(S, now).ok); assert.ok(S.flags.mend, 'mending');
  assert.ok(World.status(S).mending);
  let t = keep(S, now, 24);
  near(S.rel.resentment, 0.35, 0.01, 'a day: down a quarter');
  t = keep(S, t, 24);
  near(S.rel.resentment, World.MEND_TO, 0.005, 'two days: down to 0.1');
  assert.equal(S.flags.mend, null, 'and the mend is done');
  const r = S.rel.resentment; t = keep(S, t, 24);
  assert.ok(S.rel.resentment > r - 0.05, 'after that, only the slow fade');
});

test('anything that adds to it while it’s mending ends the mend', () => {
  const S = make(), now = upsetDay(S);
  World.talkThrough(S, now);
  let t = keep(S, now, 6); const r = S.rel.resentment;
  assert.ok(r < 0.6 - 0.05);
  World.force(S, 'rel', { resentment: r + 0.05 }, t);
  t = keep(S, t, 1);
  assert.equal(S.flags.mend, null, 'ended');
  t = keep(S, t, 12);
  assert.ok(S.rel.resentment > r + 0.02, 'only the slow fade from there');
});

test('a correction you got wrong: owned within the hour, most of the grudge it added goes, and it isn’t held against you', () => {
  const S = make(), t = T0 + 4 * HOUR;
  World.advance(S, t, { present: true }); World.force(S, 'rel', { resentment: 0.1, comfort: 0.6, defiance: 0, submission: 0.6 }, t);
  // (lines for nothing at all: unwarranted)
  const r = World.consequence(S, [], 'lines', { count: 20 }, t);
  assert.equal(r.verdict, 'unwarranted');
  const e = Memory.last(S.memory, 'unfair'); assert.ok(e.d.res > 0.1, 'what it added is remembered'); assert.ok(e.d.com > 0);
  assert.ok(World.canOwnUp(S, t));
  S.activity = { kind: 'idle', since: t }; S.pending = [];
  const before = Object.assign({}, S.rel), o = World.ownUp(S, t + 10 * 60e3);
  assert.ok(o.ok); assert.equal(o.was, 'unfair'); assert.ok(o.say && o.text);
  near(before.resentment - S.rel.resentment, 0.75 * e.d.res, 0.003, 'most of it back');
  assert.ok(S.rel.comfort > before.comfort);
  assert.ok(e.d.owned, 'owned'); assert.equal(World.canOwnUp(S, t + 20 * 60e3), false, 'once');
  // (not held against you: it's not what they'd bring up, talking it through)
  assert.ok(!S.memory.log.some(x => x.type === 'unfair' && !x.d.owned));
  // (and after the hour, it's too late to own it this way)
  const L = make(2); World.advance(L, t, { present: true });
  Memory.add(L.memory, t, 'harsh', { kind: 'corner', res: 0.05, com: 0.02 }, 0.6);
  assert.ok(World.canOwnUp(L, t + 30 * 60e3));
  World.advance(L, t + 2 * HOUR, { present: true });
  assert.equal(World.canOwnUp(L, t + 2 * HOUR), false);
});

test('checking in the day after play: a little trust for asking, and what’s left of a fair one eases', () => {
  const S = make(), eve = T0 + 12 * HOUR;      // (eight in the evening)
  World.advance(S, eve, { present: true });
  Memory.add(S.memory, eve, 'spanking', { verdict: 'fair', hits: 30, outcome: 'done' }, 0.7);
  World.force(S, 'rel', { resentment: 0.3, comfort: 0.5 }, eve);
  assert.equal(World.canCheckIn(S, eve + HOUR), null, 'not the same day');
  // (late that night, still not: it's the next day once they've slept on it)
  const late = T0 + 18 * HOUR; World.advance(S, late, { present: true });
  assert.equal(World.canCheckIn(S, late), null);
  const next = T0 + DAY + 2 * HOUR; World.advance(S, next, { present: true }); S.activity = { kind: 'idle', since: next };
  World.force(S, 'rel', { resentment: 0.3, comfort: 0.5 }, next);
  assert.equal(World.canCheckIn(S, next), 'yesterday'); assert.ok(World.status(S).checkIn);
  const c = World.checkIn(S, next);
  assert.ok(c.ok); assert.equal(c.how, 'fair'); assert.equal(c.wrong, false); assert.ok(c.ask.includes('yesterday')); assert.ok(c.text && c.reply);
  near(S.rel.resentment, 0.26, 0.002, 'eased'); near(S.rel.comfort, 0.52, 0.002, 'trust');
  assert.equal(World.canCheckIn(S, next + HOUR), null, 'asked, and that’s it');
  // (a scene where their word was used: more for asking)
  const W = make(3); World.advance(W, eve, { present: true }); Memory.add(W.memory, eve, 'scene', { id: 'late', word: true }, 0.4);
  World.advance(W, next, { present: true }); W.activity = { kind: 'idle', since: next }; World.force(W, 'rel', { resentment: 0.3 }, next);
  const cw = World.checkIn(W, next); assert.equal(cw.how, 'word'); near(W.rel.resentment, 0.25, 0.002);
});

test('checking in on one that felt unfair: they say so, and you own it (for less, a day on) or stand by it', () => {
  const S = make(), eve = T0 + 12 * HOUR, next = T0 + DAY + 2 * HOUR;
  World.advance(S, eve, { present: true });
  Memory.add(S.memory, eve, 'unfair', { kind: 'spanking', res: 0.2, com: 0.06 }, 0.9);
  Memory.add(S.memory, eve, 'spanking', { verdict: 'unwarranted', hits: 30, outcome: 'done' }, 0.7);
  World.advance(S, next, { present: true }); S.activity = { kind: 'idle', since: next }; World.force(S, 'rel', { resentment: 0.4 }, next);
  const c = World.checkIn(S, next);
  assert.equal(c.how, 'unfair'); assert.equal(c.wrong, true); assert.equal(c.reply, null);
  const before = S.rel.resentment, o = World.ownUp(S, next + 60e3, { late: true });
  assert.ok(o.ok && o.late); near(before - S.rel.resentment, 0.4 * 0.2, 0.002, 'less than straight away');
  assert.equal(World.ownUp(S, next + 2 * 60e3, { late: true }).ok, false, 'once');
  // (stood by)
  const B = make(4); World.advance(B, eve, { present: true });
  Memory.add(B.memory, eve, 'harsh', { kind: 'spanking', res: 0.05, com: 0.02 }, 0.7);
  Memory.add(B.memory, eve, 'spanking', { verdict: 'harsh', hits: 40, outcome: 'done' }, 0.7);
  World.advance(B, next, { present: true }); B.activity = { kind: 'idle', since: next }; World.force(B, 'rel', { resentment: 0.4 }, next);
  assert.equal(World.checkIn(B, next).how, 'harsh');
  const rb = B.rel.resentment, s = World.standBy(B, next + 60e3);
  assert.ok(s.ok && s.say && s.text); assert.equal(B.rel.resentment, rb);
  // (owned already, at the time: they say it helped)
  const O = make(6); World.advance(O, eve, { present: true });
  Memory.add(O.memory, eve, 'harsh', { kind: 'spanking', res: 0.05, com: 0.02, owned: eve + 60e3 }, 0.7);
  Memory.add(O.memory, eve, 'spanking', { verdict: 'harsh', hits: 40, outcome: 'done' }, 0.7);
  World.advance(O, next, { present: true }); O.activity = { kind: 'idle', since: next };
  assert.equal(World.checkIn(O, next).how, 'owned');
});

test('what would you like to do: they choose (their favourite, more often than not), once a day; not what they’ve lost, grounded', () => {
  const S = make(), t = T0 + 4 * HOUR;
  World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pending = []; S.flags.sulkUntil = 0;
  assert.ok(World.canChoose(S, t));
  const r = World.letChoose(S, t);
  assert.ok(r.ok && r.what && r.text && r.ask);
  assert.equal(World.canChoose(S, t + HOUR), false, 'once a day');
  let favs = 0, lost = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const X = make(seed); World.advance(X, t, { present: true }); X.activity = { kind: 'idle', since: t }; X.pending = []; X.flags.sulkUntil = 0;
    if (seed > 15) X.flags.groundedUntil = t + DAY;
    const x = World.letChoose(X, t); if (!x.ok) continue;
    if (x.fav) favs++;
    if (seed > 15 && ['a film', 'video games'].includes(x.what)) lost++;
  }
  assert.ok(favs >= 8, 'often their favourite: ' + favs); assert.equal(lost, 0);
  // (after a strict week: a little less grudge too)
  const K = make(7); World.advance(K, t, { present: true }); K.activity = { kind: 'idle', since: t }; K.pending = []; K.flags.sulkUntil = 0;
  for (let i = 0; i < 4; i++) Memory.add(K.memory, t - i * DAY, 'consequence', { kind: 'lines', verdict: 'fair' }, 0.5);
  World.force(K, 'rel', { resentment: 0.3 }, t);
  const k = World.letChoose(K, t); assert.ok(k.strict); near(K.rel.resentment, 0.26, 0.002);
});

test('keeping your word: a deal kept and a later followed through count in your favour', () => {
  const S = make(), t = T0 + 4 * HOUR;
  World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pending = []; S.flags.sulkUntil = 0;
  World.force(S, 'rel', { resentment: 0.3 }, t);
  S.flags.owed = { what: 'cards', until: t + 6 * HOUR };
  const c = World.care(S, 'play', t, { pastime: 'cards' });
  assert.ok(c.owed); near(S.rel.resentment, 0.28, 0.002); assert.ok(Memory.last(S.memory, 'dealKept'));
  // (a later, come back to)
  const L = make(2); World.advance(L, t, { present: true }); L.activity = { kind: 'idle', since: t }; L.pending = []; L.flags.sulkUntil = 0;
  World.force(L, 'brat', { act: 'sass', playful: true }, t);
  const p = L.pending.find(x => x.kind === 'brat'); assert.ok(p);
  World.handleBrat(L, p.id, 'later', t);
  World.force(L, 'rel', { resentment: 0.3 }, t);
  const res0 = L.rel.resentment; World.handleBrat(L, p.id, 'play', t + HOUR);
  assert.ok(Memory.last(L.memory, 'laterKept'), 'kept'); assert.ok(L.rel.resentment <= res0 - 0.01);
});
