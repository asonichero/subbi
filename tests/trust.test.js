// Trust, earned (js/world.js): the paddle and the belt, agreed for later, come into the terms only once there's trust, and only when they
// say yes. Their word used with one takes it back to later. And across your knee, now, where Subbi's one view is (js/correction.js).
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sub = require('../js/sub.js'), Correction = require('../js/correction.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const { HOUR, DAY } = World;
const T0 = Date.UTC(2026, 0, 5, 12, 0);
const make = (later, seed) => World.create({ now: T0, tz: 0, seed: seed || 4, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'],
    limits: { consequences: ['warning', 'lines', 'corner', 'spanking'], implements: ['hairbrush'], later: later || ['paddle', 'belt'] } },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] });
// (a fortnight and more together, spankings seen through, trust high, feelings warm: and the clock at midday, them about)
function earned(S, days, seen) {
  S.created -= (days || 15) * DAY; S.memory.counts.spanking = seen || 3; Object.assign(S.rel, { comfort: 0.8, desire: 0.9, resentment: 0, submission: 0.6, defiance: 0.2 });
}
const ahead = (S, k) => World.trustAhead(S).find(a => a.implement === k);

test('agreed for later: in their terms in principle, not yet to be given; the paddle and the belt only', () => {
  const S = make(['paddle', 'belt', 'hairbrush']);
  assert.deepEqual(S.sub.limits.later, ['paddle', 'belt']); assert.deepEqual(S.sub.limits.implements, ['hand', 'hairbrush']);
  assert.equal(Sub.allows(S.sub, 'spanking', 'paddle'), false);
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, T0);
  assert.throws(() => World.consequence(S, World.known(S).map(b => b.id), 'spanking', { implement: 'paddle' }, S.clock.t), /terms/);
  const none = World.create({ now: T0, tz: 0, seed: 1, title: 'Sir', sub: { name: 'Sam', age: 30, word: 'Kettle', reasons: ['habits'], limits: { consequences: ['warning', 'lines'], later: ['paddle'] } }, rules: [] });
  assert.deepEqual(none.sub.limits.later, [], 'no spanking in their terms: nothing for later either');
});

test('not ready at first: what’s still to come, step by step; ready once it’s all there', () => {
  const S = make(); let a = ahead(S, 'paddle');
  assert.equal(a.ready, false); assert.deepEqual(a.steps.filter(x => !x.ok).map(x => x.what), ['together', 'seen', 'trust'], 'a new sub: time together, spankings seen through, and more trust');
  assert.equal(World.trust(S, 'paddle', S.clock.t).reason, 'notReady');
  earned(S); a = ahead(S, 'paddle'); assert.ok(a.ready, JSON.stringify(a.steps));
  assert.equal(World.status(S).trust, 'paddle');
  // (the belt: a fortnight with the paddle first, as it was agreed too)
  const b = ahead(S, 'belt'); assert.equal(b.ready, false); assert.ok(b.steps.some(x => x.what === 'after' && !x.ok));
  // (their word lately, or anything unfair: it waits)
  S.memory.log.push({ t: S.clock.t - DAY, type: 'unfair', d: {}, s: 0.8 }); assert.equal(ahead(S, 'paddle').ready, false);
});

test('raised: yes, it’s in their terms; not yet, it waits a week; put off, the same', () => {
  let yes = 0, notYet = 0;
  for (let seed = 1; seed <= 24 && (!yes || !notYet); seed++) {
    const S = make(['paddle'], seed); earned(S); Object.assign(S.rel, { comfort: 0.62, submission: 0.3, defiance: 0.4 });
    const r = World.trust(S, 'paddle', S.clock.t); assert.ok(r.ok); assert.ok(r.text && !/[{}]/.test(r.text), r.text);
    if (r.yes) {
      yes++; assert.ok(Sub.allows(S.sub, 'spanking', 'paddle')); assert.deepEqual(S.sub.limits.later, []); assert.equal(S.flags.trust.paddle, S.clock.t);
      assert.equal(ahead(S, 'paddle').have, true); assert.equal(World.status(S).trust, null);
    } else {
      notYet++; assert.equal(Sub.allows(S.sub, 'spanking', 'paddle'), false); assert.equal(ahead(S, 'paddle').waiting, true); assert.equal(ahead(S, 'paddle').ready, false);
      S.clock.t += 7 * DAY + HOUR; assert.equal(ahead(S, 'paddle').ready, true, 'asked again after a week');
    }
  }
  assert.ok(yes && notYet, `yes ${yes}, not yet ${notYet}`);
  const P = make(['paddle']); earned(P); assert.ok(World.trust(P, 'paddle', P.clock.t, { putOff: true }).putOff); assert.equal(ahead(P, 'paddle').ready, false);
});

test('the belt alone, agreed without the paddle: no fortnight with the paddle first', () => {
  const S = make(['belt']); earned(S, 30, 6); Object.assign(S.rel, { comfort: 0.8 });
  assert.ok(!ahead(S, 'belt').steps.some(x => x.what === 'after')); assert.ok(ahead(S, 'belt').ready);
});

test('their word, with the paddle: it goes back to later, and isn’t raised again for a fortnight', () => {
  const S = make(['paddle']); earned(S); Object.assign(S.rel, { comfort: 0.95, submission: 0.9, defiance: 0 });
  let r; for (let i = 0; i < 6 && !(r && r.yes); i++) { S.flags.trustAsked = {}; r = World.trust(S, 'paddle', S.clock.t); }
  assert.ok(r.yes, 'said yes');
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t);
  const g = World.consequence(S, World.known(S).map(b => b.id), 'spanking', { implement: 'paddle' }, S.clock.t);
  const c = Correction.create(Object.assign({}, g.scene, { rng: Rng.create(2), voice: Lines.voice(World.ctx(S, {})) }));
  assert.equal(c.st.implement, 'paddle', 'across the knee');
  c.run(true); for (let i = 0; i < 60; i++) c.update(1 / 30); c.callWord(); for (let i = 0; i < 120 && !c.result; i++) c.update(1 / 30);
  assert.equal(c.result.outcome, 'word');
  const out = World.spanked(S, c.result, S.clock.t);
  assert.equal(out.withdrawn, 'paddle'); assert.deepEqual(S.sub.limits.later, ['paddle']); assert.equal(Sub.allows(S.sub, 'spanking', 'paddle'), false);
  S.clock.t += 8 * DAY; assert.equal(ahead(S, 'paddle').waiting, true, 'not after a week, this time');
});

test('the sandbox: ready now, agreed for later first if it wasn’t', () => {
  const S = make([]); World.force(S, 'trust', { implement: 'belt' }, S.clock.t);
  assert.deepEqual(S.sub.limits.later, ['belt']); assert.equal(World.status(S).trust, 'belt');
  assert.throws(() => World.force(S, 'trust', { implement: 'hairbrush' }, S.clock.t), /No such/);
});
