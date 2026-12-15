// Talking it through (js/world.js): upset with you for a full day, you can ask what's wrong. They tell you what it is (the hardest thing
// they're holding against you), you say sorry for that and promise to do better; it's trust, not the grudge cleared. The promise runs a
// week: broken, it costs more than the talk gave, and it's what they bring up next; kept, a little more trust.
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
// (upset with you from noon on Monday, and the day after at one: awake, and a full day of it)
const upset = (S, rel) => {
  const t = T0 + 4 * HOUR; World.advance(S, t, { present: true });
  World.force(S, 'rel', Object.assign({ resentment: 0.6, comfort: 0.6 }, rel), t);
  return t;
};
const tomorrow = (S, t, needs) => { const now = t + DAY + HOUR; World.advance(S, now, { present: true }); World.force(S, 'needs', Object.assign({ attention: 0.6 }, needs), now); World.force(S, 'rel', { resentment: 0.6 }, now); return now; };

test('talking it through: only once they’ve been upset with you a full day', () => {
  const S = make(), t = upset(S);
  World.advance(S, t + HOUR, { present: true });
  assert.equal(World.canTalkThrough(S, t + HOUR), false, 'upset, but not a day of it');
  assert.equal(World.talkThrough(S, t + HOUR).ok, false);
  World.advance(S, t + 12 * HOUR, { present: true });
  assert.equal(World.status(S).talkThrough, false, 'nor half a day');
  const now = tomorrow(S, t);
  assert.notEqual(S.activity.kind, 'asleep');
  assert.equal(World.status(S).talkThrough, true, 'a full day');
  // (not upset enough: it's not there)
  const L = make(); const t2 = upset(L, { resentment: 0.3 }); World.advance(L, t2 + DAY + HOUR, { present: true });
  assert.equal(World.canTalkThrough(L, t2 + DAY + HOUR), false);
  assert.ok(World.talkThrough(S, now).ok);
});

test('what it is is what weighs most; sorry for that, a promise for it, and trust, with the grudge left as it was (it mends from there, tests/mend.test.js)', () => {
  const S = make(), t = upset(S);
  Memory.add(S.memory, t, 'dealBroken', { what: 'cards' }, 0.4);
  Memory.add(S.memory, t + 2 * HOUR, 'unfair', { kind: 'spanking' }, 0.9);
  const now = tomorrow(S, t), before = Object.assign({}, S.rel);
  const r = World.talkThrough(S, now);
  assert.ok(r.ok); assert.equal(r.cause, 'unfair');
  for (const k of ['ask', 'why', 'sorry', 'promise', 'thanks']) assert.ok(typeof r[k] === 'string' && r[k].length > 5, k);
  assert.match(r.why, /spanking/i, 'they name it');
  assert.match(r.ask, /\?/, 'you ask');
  assert.equal(r.nothing, undefined, 'not guarded: they say');
  assert.ok(Math.abs(S.rel.comfort - before.comfort - 0.04) < 0.002, 'trust');
  assert.equal(S.rel.resentment, before.resentment, 'the grudge is as it was');
  assert.equal(S.flags.promise.cause, 'unfair'); assert.equal(S.flags.promise.until, now + 7 * DAY);
  assert.ok(S.memory.log.some(e => e.type === 'talkedThrough' && e.d.cause === 'unfair'));
  assert.equal(World.canTalkThrough(S, now + HOUR), false, 'a day before it can be asked again');
});

test('a promise broken: it costs more than the talk gave, and it’s what they bring up next time; kept a week, a little more trust', () => {
  const S = make(), t = upset(S);
  Memory.add(S.memory, t, 'harsh', { kind: 'corner' }, 0.6);
  let now = tomorrow(S, t);
  const r = World.talkThrough(S, now); assert.equal(r.cause, 'harsh'); assert.match(r.why, /corner/);
  const c = S.rel.comfort;
  // (the same again, within the week)
  Memory.add(S.memory, now + 2 * HOUR, 'harsh', { kind: 'lines' }, 0.6);
  const ev = World.advance(S, now + 3 * HOUR, { present: true });
  const b = ev.find(e => e.type === 'promiseBroken');
  assert.ok(b && b.text, 'broken, and said'); assert.equal(b.cause, 'harsh');
  assert.equal(S.flags.promise, null); assert.ok(S.rel.comfort < c - 0.04, 'more than the talk gave');
  // (the next time: the broken promise, and the same promise again)
  now = tomorrow(S, now);
  const r2 = World.talkThrough(S, now);
  assert.equal(r2.cause, 'promiseBroken'); assert.equal(S.flags.promise.cause, 'harsh');
  // (kept: to the end of the week with nothing the same)
  const K = make(3), tk = upset(K); Memory.add(K.memory, tk, 'leftIll', {}, 0.6);
  const nk = tomorrow(K, tk); assert.equal(World.talkThrough(K, nk).cause, 'leftIll');
  K.flags.promise.until = nk + 2 * HOUR; const ck = K.rel.comfort;
  const ev2 = World.advance(K, nk + 3 * HOUR, { present: true });
  assert.ok(ev2.some(e => e.type === 'promiseKept'));
  assert.equal(K.flags.promise, null); assert.ok(K.rel.comfort > ck);
});

test('guarded, it’s “nothing” till you ask again; with nothing to name, lonely or not sure, and no promise when they can’t say', () => {
  const G = make(), tg = upset(G, { comfort: 0.3 }); Memory.add(G.memory, tg, 'unfair', { kind: 'warning' }, 0.8);
  const rg = World.talkThrough(G, tomorrow(G, tg));
  assert.ok(rg.nothing && rg.press, 'nothing, then asked again'); assert.equal(rg.cause, 'unfair');
  // (nothing they can name, and you've not been around)
  // (a sulk left unanswered over the day would be something: here, there's been none)
  const calm = M => { M.log = M.log.filter(e => e.type !== 'bratHandled'); };
  const A = make(2), ta = upset(A); const na = tomorrow(A, ta, { attention: 0.2 }); calm(A.memory);
  const ra = World.talkThrough(A, na); assert.equal(ra.cause, 'alone'); assert.equal(A.flags.promise.cause, 'alone');
  // (and nothing at all: they can't say; you thank them, and there's no promise to make)
  const U = make(4), tu = upset(U); const nu = tomorrow(U, tu), cu = U.rel.comfort; calm(U.memory);
  const ru = World.talkThrough(U, nu);
  assert.equal(ru.cause, 'unsure'); assert.equal(ru.promise, null); assert.equal(U.flags.promise, null);
  assert.ok(Math.abs(U.rel.comfort - cu - 0.02) < 0.002, 'a little trust');
});

test('the sandbox’s clean slate forgets a broken promise and the promise made', () => {
  const S = make(), t = upset(S); Memory.add(S.memory, t, 'unfair', { kind: 'lines' }, 0.8);
  const now = tomorrow(S, t); World.talkThrough(S, now);
  Memory.add(S.memory, now + HOUR, 'unfair', { kind: 'lines' }, 0.8); World.advance(S, now + 2 * HOUR, { present: true });
  assert.ok(S.memory.log.some(e => e.type === 'promiseBroken'));
  World.force(S, 'scrub', {}, now + 2 * HOUR);
  assert.ok(!S.memory.log.some(e => e.type === 'promiseBroken' || e.type === 'unfair'));
  assert.equal(S.flags.promise, null); assert.equal(S.flags.resentSince, null);
});
