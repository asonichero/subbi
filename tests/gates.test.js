// Implements, opening (js/world.js): the paddle and the belt, agreed for later, open from them alone (what they've taken well, and how they
// are), a rung at a time. Past it, they may bid for it as a correction starts, or as a role calls for it; offer it partway through the one
// that takes them past; or it's yours to pick, and the first time, you ask. Their yes, however it comes, is for good.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sub = require('../js/sub.js'), Correction = require('../js/correction.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 12, 0);
const make = (later, seed, implements) => World.create({ now: T0, tz: 0, seed: seed || 4, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'],
    limits: { consequences: ['warning', 'lines', 'corner', 'spanking'], implements: implements || ['hairbrush'], later: later || ['paddle', 'belt'] } },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] });
const WARM = { comfort: 0.8, desire: 0.9, resentment: 0, submission: 0.7, defiance: 0.1 };
// (spankings remembered, taken well or not: a fair one with the hairbrush, say)
const took = (S, n, d) => { for (let i = 0; i < n; i++) S.memory.log.push({ t: S.clock.t - (30 - i) * DAY, type: 'spanking', d: Object.assign({ verdict: 'fair', outcome: 'done', implement: 'hairbrush', hits: 30 }, d), s: 0.7 }); S.flags.took = null; };
const ahead = (S, k) => World.gates(S).find(a => a.implement === k);
const failing = (S, k) => ahead(S, k).steps.filter(x => !x.ok).map(x => x.what);
const breachNow = S => { World.tick(S, S.clock.t + 2 * HOUR); S.activity = { kind: 'idle', since: S.clock.t }; World.force(S, 'breach', { type: 'manners', how: 'caught' }, S.clock.t); return World.known(S).map(b => b.id); };
// (a spanking played out: a few, and that's enough)
function played(g, seed, word) {
  const c = Correction.create(Object.assign({}, g.scene, { rng: Rng.create(seed || 2), voice: Lines.voice({}), clothes: { top: 'down', bottoms: 'down', under: 'down' }, covers: false, warm: 1 }));
  let k = 0; for (let t = 0; t < 30 && !c.result && k < 6; t += 1 / 30) { if (!c.swing && !c.st.act && c.strike()) k++; c.update(1 / 30); }
  if (word) c.callWord(); else c.end();
  for (let i = 0; i < 600 && !c.result; i++) c.update(1 / 30);
  return c.result;
}

test('agreed for later: in their terms in principle, not to be given yet; the paddle and the belt only', () => {
  const S = make(['paddle', 'belt', 'hairbrush']);
  assert.deepEqual(S.sub.limits.later, ['paddle', 'belt']); assert.deepEqual(S.sub.limits.implements, ['hand', 'hairbrush']);
  assert.equal(Sub.allows(S.sub, 'spanking', 'paddle'), false);
  World.force(S, 'breach', { type: 'manners', how: 'caught' }, T0);
  assert.throws(() => World.consequence(S, World.known(S).map(b => b.id), 'spanking', { implement: 'paddle' }, S.clock.t), /terms/);
  const none = World.create({ now: T0, tz: 0, seed: 1, title: 'Sir', sub: { name: 'Sam', age: 30, word: 'Kettle', reasons: ['habits'], limits: { consequences: ['warning', 'lines'], later: ['paddle'] } }, rules: [] });
  assert.deepEqual(none.sub.limits.later, [], 'no spanking in their terms: nothing for later either');
});

test('a ladder: the paddle once the hairbrush has been taken well four times, with trust, warm, and calm; the belt waits for the paddle', () => {
  const S = make(); Object.assign(S.rel, WARM);
  let a = ahead(S, 'paddle');
  assert.equal(a.ready, false); assert.deepEqual(failing(S, 'paddle'), ['taken']);
  assert.deepEqual([a.steps[0].of, a.steps[0].need, a.steps[0].have], [['hairbrush'], 4, 0]);
  // (their word, red, a harsh one or an unwarranted one: not taken well)
  took(S, 1, { outcome: 'word' }); took(S, 1, { verdict: 'harsh' }); took(S, 1, { verdict: 'unwarranted' });
  assert.equal(ahead(S, 'paddle').steps[0].have, 0);
  took(S, 3); assert.equal(ahead(S, 'paddle').steps[0].have, 3); assert.equal(ahead(S, 'paddle').ready, false);
  took(S, 1); a = ahead(S, 'paddle'); assert.ok(a.ready, JSON.stringify(a.steps)); assert.deepEqual(World.gateOpen(S), ['paddle']);
  // (the belt: the paddle first, as it's for later too)
  assert.ok(failing(S, 'belt').includes('after'));
  // (trust not there, feelings not warm, or a grudge: it waits)
  S.rel.comfort = 0.5; assert.deepEqual(failing(S, 'paddle'), ['trust']); S.rel.comfort = 0.8;
  S.rel.resentment = 0.3; assert.deepEqual(failing(S, 'paddle'), ['warm']); S.rel.resentment = 0;
  // (their word lately, or anything unfair: it waits a fortnight)
  S.memory.log.push({ t: S.clock.t - DAY, type: 'unfair', d: {}, s: 0.8 }); assert.deepEqual(failing(S, 'paddle'), ['calm']);
  S.clock.t += 15 * DAY; assert.ok(ahead(S, 'paddle').ready);
});

test('a rung missing from their terms: as many again for each; the hand alone, the paddle is eight with it', () => {
  const S = make(['belt']); Object.assign(S.rel, WARM);
  assert.deepEqual([ahead(S, 'belt').steps[0].of, ahead(S, 'belt').steps[0].need], [['hairbrush'], 8]);
  assert.ok(!failing(S, 'belt').includes('after'), 'no paddle for later to wait for');
  const H = make(['paddle'], 4, []); Object.assign(H.rel, WARM);
  assert.deepEqual([ahead(H, 'paddle').steps[0].of, ahead(H, 'paddle').steps[0].need], [['hand'], 8]);
  took(H, 8, { implement: 'hand' }); assert.ok(ahead(H, 'paddle').ready);
  // (the paddle theirs: the belt's four with it)
  const P = make(['belt'], 4, ['hairbrush', 'paddle']); Object.assign(P.rel, WARM, { comfort: 0.8 });
  assert.deepEqual([ahead(P, 'belt').steps[0].of, ahead(P, 'belt').steps[0].need], [['paddle'], 4]);
  took(P, 4); assert.equal(ahead(P, 'belt').ready, false, 'the hairbrush doesn’t count for the belt, once there’s the paddle');
  took(P, 4, { implement: 'paddle' }); assert.equal(failing(P, 'belt').join(), '', 'and the belt needs more trust than the paddle');
  P.rel.comfort = 0.7; assert.deepEqual(failing(P, 'belt'), ['trust']);
});

test('taken well counts as it happens: a correction, a scene, a forfeit; an older save’s from what they remember', () => {
  const S = make(); Object.assign(S.rel, WARM); took(S, 2);
  assert.equal(ahead(S, 'paddle').steps[0].have, 2, 'seeded from memory');
  const g = World.consequence(S, breachNow(S), 'spanking', { implement: 'hairbrush' }, S.clock.t);
  const res = played(g); assert.equal(res.outcome, 'done');
  const out = World.spanked(S, res, S.clock.t);
  assert.equal(ahead(S, 'paddle').steps[0].have, ['fair', 'lenient'].includes(out.verdict) ? 3 : 2, out.verdict);
});

test('picked the first time, asked first: yes, it’s theirs for good; not yet, it waits a week', () => {
  let yes = 0, notYet = 0;
  for (let seed = 1; seed <= 30 && (!yes || !notYet); seed++) {
    const S = make(['paddle'], seed); Object.assign(S.rel, WARM, { comfort: 0.6, submission: 0.2, defiance: 0.5 }); took(S, 4);
    assert.equal(World.consent(make(['paddle']), 'paddle', T0).reason, 'notReady');
    const r = World.consent(S, 'paddle', S.clock.t); assert.ok(r.ok); assert.ok(r.text && !/[{}]/.test(r.text), r.text);
    if (r.yes) {
      yes++; assert.ok(Sub.allows(S.sub, 'spanking', 'paddle')); assert.deepEqual(S.sub.limits.later, []); assert.equal(S.flags.trust.paddle, S.clock.t);
      assert.equal(ahead(S, 'paddle').have, true); assert.deepEqual(World.gateOpen(S), []);
      assert.ok(World.consent(S, 'paddle', S.clock.t).already, 'never asked again');
    } else {
      notYet++; assert.equal(Sub.allows(S.sub, 'spanking', 'paddle'), false); assert.equal(ahead(S, 'paddle').waiting, true); assert.deepEqual(World.gateOpen(S), []);
      S.clock.t += 7 * DAY + HOUR; assert.equal(ahead(S, 'paddle').ready, true, 'asked again after a week');
    }
  }
  assert.ok(yes && notYet, `yes ${yes}, not yet ${notYet}`);
});

test('their bid as a correction starts: their yes either way; taken up, it’s what it’s given with', () => {
  let bids = 0;
  for (let seed = 1; seed <= 40 && bids < 2; seed++) {
    const S = make(['paddle'], seed); Object.assign(S.rel, WARM, { submission: 0.95, defiance: 0 }); took(S, 4);
    const g = World.consequence(S, breachNow(S), 'spanking', { implement: 'hairbrush' }, S.clock.t);
    assert.deepEqual(g.scene.open, ['paddle'], 'yours to pick partway, asking first');
    if (!g.scene.bid) continue;
    assert.equal(g.scene.bid.implement, 'paddle'); assert.ok(g.scene.bid.text && !/[{}]/.test(g.scene.bid.text), g.scene.bid.text);
    const yes = bids++ === 0, a = World.bidAnswer(S, yes, S.clock.t);
    assert.ok(a.text && !/[{}]/.test(a.text)); assert.ok(Sub.allows(S.sub, 'spanking', 'paddle'), 'theirs, whatever you said');
    assert.equal(S.scene.implement, yes ? 'paddle' : 'hairbrush'); assert.equal(World.bidAnswer(S, true, S.clock.t), null, 'answered once');
    assert.ok(S.memory.log.some(e => e.type === 'trusted' && e.d.by === 'bid'));
  }
  assert.equal(bids, 2, 'bids, now and then');
  // (nothing open, nothing to bid for)
  const N = make(['paddle']); Object.assign(N.rel, WARM, { submission: 0.95 });
  for (let i = 0; i < 6; i++) { const g = World.consequence(N, breachNow(N), 'spanking', { implement: 'hairbrush' }, N.clock.t); assert.equal(g.scene.bid, null); N.scene = null; N.breaches = []; }
});

test('the role calls for it: its implement open, they may say so, out of character; taken up, it’s the role’s own part', () => {
  let bid = null;
  for (let seed = 1; seed <= 30 && !bid; seed++) {
    const S = make(['paddle'], seed); Object.assign(S.rel, WARM, { comfort: 0.85, desire: 0.95, defiance: 0.05 }); took(S, 4);
    const t = T0 + 9 * HOUR; World.advance(S, t, { present: true });
    S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.8;
    const s0 = World.sceneStart(S, 'library', t); if (!s0.ok) continue;
    for (let b = s0.beat; b; ) b = World.sceneBeat(S, b.opts[b.opts.length - 1].v, t).next;
    const g = World.sceneSettle(S, 'spank', t);
    assert.equal(g.part.fallback, true, 'not theirs yet: across your knee');
    if (!g.bid) { World.sceneSettle(S, 'stop', t); continue; }
    bid = g.bid; assert.equal(bid.implement, 'paddle'); assert.ok(/\*/.test(bid.text), 'out of character');
    const a = World.bidAnswer(S, true, t); assert.equal(a.part.implement, 'paddle'); assert.ok(!a.part.fallback); assert.ok(Sub.allows(S.sub, 'spanking', 'paddle'));
  }
  assert.ok(bid, 'a bid, in a role');
});

test('their offer partway through the one that takes them past it: taken up or not, it’s theirs once it’s taken well; not after their word', () => {
  const find = (word) => {
    for (let seed = 1; seed <= 40; seed++) {
      const S = make(['paddle'], seed); Object.assign(S.rel, WARM, { submission: 0.1, defiance: 0 }); took(S, 3);
      const g = World.consequence(S, breachNow(S), 'spanking', { implement: 'hairbrush' }, S.clock.t);
      if (g.scene.bid || !g.scene.offer) { S.scene = null; continue; }
      assert.equal(g.scene.offer.implement, 'paddle'); assert.deepEqual(g.scene.offer.on, ['hairbrush']); assert.ok(g.scene.offer.text && !/[{}]/.test(g.scene.offer.text));
      const res = played(g, seed, word); res.gate = { offered: 'paddle' };
      return { S, out: World.spanked(S, res, S.clock.t) };
    }
  };
  const A = find(false); assert.ok(A, 'an offer');
  const well = ['fair', 'lenient'].includes(A.out.verdict);
  assert.equal(Sub.allows(A.S.sub, 'spanking', 'paddle'), well, A.out.verdict); assert.equal(A.out.opened, well ? 'paddle' : null);
  const B = find(true); assert.equal(Sub.allows(B.S.sub, 'spanking', 'paddle'), false, 'their word: not taken well'); assert.equal(B.out.opened, null);
  // (taken up partway: asked there and then, as their yes, before it's counted)
  const C = make(['paddle']); Object.assign(C.rel, WARM); took(C, 3);
  assert.equal(World.consent(C, 'paddle', C.clock.t, { by: 'offer' }).reason, 'notReady');
  assert.ok(World.consent(C, 'paddle', C.clock.t, { by: 'offer', force: true }).yes);
});

test('their word with it, once it’s theirs: everything stops, as ever, and that’s all', () => {
  const S = make(['paddle']); Object.assign(S.rel, WARM); took(S, 4);
  assert.ok(World.consent(S, 'paddle', S.clock.t, { by: 'bid' }).yes);
  const g = World.consequence(S, breachNow(S), 'spanking', { implement: 'paddle' }, S.clock.t); S.scene.bid = null;
  const res = played(g, 3, true); assert.equal(res.outcome, 'word');
  World.spanked(S, res, S.clock.t);
  assert.ok(Sub.allows(S.sub, 'spanking', 'paddle'), 'still theirs: never asked again');
});

test('the sandbox: open now, agreed for later first if it wasn’t; or near, for their offer', () => {
  const S = make([]); World.force(S, 'gate', { implement: 'belt' }, S.clock.t);
  assert.deepEqual(S.sub.limits.later, ['belt']); assert.deepEqual(World.gateOpen(S), ['belt']);
  assert.throws(() => World.force(S, 'gate', { implement: 'hairbrush' }, S.clock.t), /No such/);
  const N = make(['paddle']); World.force(N, 'gate', { implement: 'paddle', near: true }, N.clock.t);
  const a = ahead(N, 'paddle'); assert.deepEqual(failing(N, 'paddle'), ['taken']); assert.equal(a.steps[0].have, a.steps[0].need - 1);
});
