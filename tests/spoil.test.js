// Spoiling: given what they haven't earned, again and again, they take it for granted; holding a line undoes it.
const test = require('node:test'), assert = require('node:assert/strict');
const World = require('../js/world.js'), Lines = require('../js/lines.js');
const T0 = Date.UTC(2026, 0, 5, 10, 0), MIN = 60e3, HOUR = 3600e3;
const make = seed => {
  const S = World.create({ now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
    sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
    rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }, { type: 'treats' }] });
  World.tick(S, T0); Object.assign(S.rel, { defiance: 0.05, resentment: 0 }); return S;
};
const caught = (S, type) => World.force(S, 'breach', { type: type || 'manners', how: 'caught' })[0].breach;

test('praise with nothing to praise spoils them, more so straight after the last; earned praise doesn’t; spoilt, it means less and gets a flat thanks', () => {
  const S = make(); let t = S.clock.t;
  S.needs.attention = 0.3; const first = World.care(S, 'praise', t); assert.ok(World.spoilt(S) > 0, 'unearned');
  const a = World.spoilt(S); World.care(S, 'praise', t + 30 * MIN); assert.ok(World.spoilt(S) - a > 0.05, 'again, straight after: more');
  assert.ok(a < 0.02, 'now and then, barely');
  // (earned: a consequence served, or a rule kept, in the last two hours)
  const E = make(); const b = caught(E); World.consequence(E, [b], 'warning', {}, E.clock.t); const e0 = World.spoilt(E);
  World.care(E, 'praise', E.clock.t + MIN); assert.equal(World.spoilt(E), e0, 'earned');
  // (praise after praise: past the point it shows, said once; then a flat thanks, and less of what it gives)
  for (let i = 0; i < 12 && !S.flags.spoilNoted; i++) { t += 50 * MIN; World.tick(S, t); World.care(S, 'praise', t); }
  assert.ok(S.flags.spoilNoted); assert.equal(S.flags.spoilNews, 'now'); assert.ok(S.memory.log.some(x => x.type === 'spoilt'));
  t += 3 * HOUR; World.tick(S, t); S.needs.attention = 0.3;
  // (and nothing to praise just now: a rule kept lately would make it earned)
  S.memory.log = S.memory.log.filter(x => !(['served', 'kept', 'didAsked'].includes(x.type) && t - x.t < 2 * HOUR));
  const flat = World.care(S, 'praise', t); assert.ok(Lines.SUB.any.care_praiseSpoilt.includes(flat.text), flat.text);
  assert.ok(flat.effect < first.effect, `${flat.effect} < ${first.effect}`);
});

test('holding a line undoes it: a consequence carried out, a treat said no to, done as told; and it fades over a few days', () => {
  const S = make(); S.flags.spoil = 0.5; S.flags.spoilNoted = true;
  const b = caught(S); const r = World.consequence(S, [b], 'lines', { lines: 10 }, S.clock.t);
  assert.ok(!r.refused); assert.ok(Math.abs(World.spoilt(S) - 0.45) < 1e-9, `${World.spoilt(S)}`);
  // (a treat, asked for: yes spoils, no holds)
  const ask = () => { S.pending.push({ id: 'pt' + S.pending.length, kind: 'request', what: 'treat', t: S.clock.t }); return S.pending[S.pending.length - 1].id; };
  const s0 = World.spoilt(S); World.answer(S, ask(), true, S.clock.t); assert.ok(World.spoilt(S) > s0);
  const s1 = World.spoilt(S); World.answer(S, ask(), false, S.clock.t); assert.ok(World.spoilt(S) < s1);
  // (left be: it fades, and once it's back under a fifth, it's over)
  const s2 = World.spoilt(S); World.advance(S, S.clock.t + 3 * 24 * HOUR, { present: false });
  assert.ok(World.spoilt(S) < s2 * 0.4, `${World.spoilt(S)} from ${s2}`); assert.ok(!S.flags.spoilNoted); assert.equal(S.flags.spoilNews, 'over');
});

test('a second warning for the same thing within two days, with nothing behind the first, spoils; something stronger in between, and it doesn’t; let off again and again, the same', () => {
  const S = make(); let t = S.clock.t;
  World.consequence(S, [caught(S)], 'warning', {}, t); assert.equal(World.spoilt(S), 0, 'once is a warning');
  // (at lunch, made themselves at the half hour: once they're done)
  t += 3 * HOUR; World.tick(S, t); if (S.activity.kind === 'eating') { t = S.activity.until + MIN; World.tick(S, t); }
  World.consequence(S, [caught(S)], 'warning', {}, t);
  assert.ok(World.spoilt(S) >= 0.049); assert.equal(S.flags.hollowWarning, t);
  // (lines in between: the next warning has something behind it)
  const C = make(); let u = C.clock.t;
  World.consequence(C, [caught(C)], 'warning', {}, u); u += HOUR; World.tick(C, u); World.consequence(C, [caught(C)], 'lines', { lines: 10 }, u);
  u += 2 * HOUR; World.tick(C, u); if (C.activity.kind === 'eating') { u = C.activity.until + MIN; World.tick(C, u); } const c0 = World.spoilt(C); World.consequence(C, [caught(C)], 'warning', {}, u); assert.equal(World.spoilt(C), c0);
  // (let off: once is grace; again within two days, it spoils)
  const L = make(); World.letGo(L, caught(L), L.clock.t); assert.equal(World.spoilt(L), 0);
  World.letGo(L, caught(L), L.clock.t + HOUR); assert.ok(World.spoilt(L) > 0);
});

test('spoilt, they brat more and sulk over nothing; attention rewards a sulk like that, not giving in holds the line', () => {
  const S = make(); const p0 = World.pressure(S); S.flags.spoil = 0.6; assert.ok(World.pressure(S) > p0 + 0.1);
  // (a sulk over nothing: their needs met, nothing to resent)
  S.needs.attention = 0.8; const ev = World.force(S, 'brat', { act: 'sulk' }); const p = S.pending.find(x => x.kind === 'brat' && x.act === 'sulk');
  assert.ok(p.idle); assert.ok(Lines.SUB.any.sulk_spoilt.includes(ev.find(e => e.type === 'brat').text));
  const s0 = World.spoilt(S); World.handleBrat(S, p.id, 'attention', S.clock.t); assert.ok(World.spoilt(S) > s0, 'rewarded');
  World.force(S, 'brat', { act: 'sulk' }); const q = S.pending.find(x => x.kind === 'brat' && x.act === 'sulk'); const r0 = S.rel.resentment, s1 = World.spoilt(S);
  World.handleBrat(S, q.id, 'ignore', S.clock.t); assert.ok(World.spoilt(S) < s1, 'held'); assert.ok(S.rel.resentment - r0 < 0.03, 'not held against you as much');
  // (a sulk with something behind it, answered: no spoiling)
  const N = make(); N.needs.attention = 0.1; World.force(N, 'brat', { act: 'sulk' }); const n = N.pending.find(x => x.kind === 'brat' && x.act === 'sulk');
  assert.ok(!n.idle); World.handleBrat(N, n.id, 'attention', N.clock.t); assert.equal(World.spoilt(N), 0);
});

test('sent to bed, five more minutes: given spoils them a little; not, and they go now', () => {
  const S = make(); S.activity = { kind: 'idle', since: S.clock.t, until: S.clock.t + 10 * MIN };
  World.bedLater(S, true, S.clock.t); assert.ok(World.spoilt(S) > 0);
  const s = World.spoilt(S), r = World.bedLater(S, false, S.clock.t); assert.ok(World.spoilt(S) < s); assert.equal(S.activity.until, S.clock.t); assert.ok(r.text);
});

// (ticked on with you there, a quarter of an hour at a time, other asks said no to: when, if at all, they ask for `what`)
const asksFor = (S, what, hours) => {
  let t = S.clock.t;
  for (let i = 0; i < hours * 4; i++) {
    t += 15 * MIN; World.tick(S, t);
    const p = S.pending.find(x => x.kind === 'request' && x.what === what); if (p) return p;
    for (const q of S.pending.filter(x => x.kind === 'request')) World.answer(S, q.id, false, t);
  }
  return null;
};
const seeds = n => Array.from({ length: n }, (_, i) => i + 1);

test('privileges back early: earned is grace the first time; again within two days, or not earned, it spoils; the aftercare still comes', () => {
  const S = make(); World.force(S, 'ground', { served: 0.6 }); const t = S.clock.t;
  const r = World.unground(S, t); assert.ok(r.ok && r.earned); assert.equal(World.spoilt(S), 0, 'grace');
  assert.ok(!World.status(S).grounded); assert.ok(Lines.SUB.any.unground_earned.includes(r.text));
  World.force(S, 'ground', { served: 0.6 }); const again = World.unground(S, t + HOUR); assert.ok(again.earned && again.spoils); assert.ok(World.spoilt(S) > 0, 'again within two days');
  // (not earned: barely begun; or a rule broken since it started)
  const U = make(); World.force(U, 'ground', { served: 0.1 }); const u = World.unground(U, U.clock.t);
  assert.ok(u.ok && !u.earned); assert.ok(World.spoilt(U) >= 0.04); assert.ok(Lines.SUB.any.unground.includes(u.text));
  const B = make(); World.force(B, 'ground', { served: 0.6 }); caught(B); assert.ok(!World.unground(B, B.clock.t).earned, 'broke a rule since');
  assert.equal(World.unground(make(), T0 + MIN).reason, 'notGrounded');
  // (lost as a consequence: its aftercare comes once they're back, early or not)
  const A = make(), b = caught(A); World.consequence(A, [b], 'privileges', { hours: 24 }, A.clock.t);
  assert.equal(A.flags.groundedFor, 24 * HOUR); assert.equal((A.flags.afterGrounded || []).length, 1);
  A.flags.groundedUntil -= 13 * HOUR;
  const a = World.unground(A, A.clock.t + MIN); assert.ok(a.earned, 'the breach it was for doesn’t count against it');
  World.tick(A, A.clock.t + 10 * MIN); assert.ok(A.pending.some(p => p.kind === 'aftercare' && p.back));
  assert.ok(A.memory.log.some(e => e.type === 'ungrounded' && e.d.earned));
});

test('grounded, they ask for their privileges back once it’s earned; spoilt, they whine sooner; yes gives them back, no holds', () => {
  const earned = seeds(8).map(s => { const S = make(s); World.force(S, 'ground', { served: 0.5 }); return asksFor(S, 'privileges', 8); });
  assert.ok(earned.filter(Boolean).length >= 4); assert.ok(earned.every(p => !p || !p.whine));
  assert.ok(seeds(8).every(s => { const S = make(s); World.force(S, 'ground', { served: 0 }); return !asksFor(S, 'privileges', 6); }), 'not before half of it, unspoilt');
  const whined = seeds(8).map(s => { const S = make(s); World.force(S, 'ground', { served: 0 }); S.flags.spoil = 0.6; return asksFor(S, 'privileges', 6); });
  assert.ok(whined.some(p => p && p.whine));
  // (yes: theirs again; no: earned, they take it; whined for, the line's held)
  const Y = make(); World.force(Y, 'ground', { served: 0.6 }); World.force(Y, 'request', { what: 'privileges' });
  const y = World.answer(Y, Y.pending.find(p => p.what === 'privileges').id, true, Y.clock.t); assert.ok(y.ok && y.earned && y.asked); assert.ok(!World.status(Y).grounded);
  const N = make(); World.force(N, 'ground', { served: 0.6 }); World.force(N, 'request', { what: 'privileges' }); const st = N.needs.structure;
  const n = World.answer(N, N.pending.find(p => p.what === 'privileges').id, false, N.clock.t); assert.ok(World.status(N).grounded); assert.ok(N.needs.structure > st); assert.ok(Lines.SUB.any.askBack_no.includes(n.text));
  const W = make(); World.force(W, 'ground', { served: 0 }); W.flags.spoil = 0.5; World.force(W, 'request', { what: 'privileges', whine: true });
  const w = World.answer(W, W.pending.find(p => p.what === 'privileges').id, false, W.clock.t); assert.ok(World.spoilt(W) < 0.5); assert.ok(Lines.SUB.any.askBack_noWhine.includes(w.text));
  // (over, and the ask goes with it)
  const O = make(); World.force(O, 'ground', { served: 0.6 }); World.force(O, 'request', { what: 'privileges' }); World.force(O, 'ground', { off: true });
  World.tick(O, O.clock.t + 10 * MIN); assert.ok(!O.pending.some(p => p.what === 'privileges'));
});

test('wanting your attention, they ask for a cuddle: given, it never spoils; whined for and given in to, it does; no holds the line, or stings', () => {
  const need = seeds(8).map(s => { const S = make(s); S.needs.attention = 0.2; return asksFor(S, 'cuddle', 4); });
  assert.ok(need.filter(Boolean).length >= 4); assert.ok(need.every(p => !p || !p.whine));
  assert.ok(seeds(8).every(s => { const S = make(s); S.needs.attention = 0.6; return !asksFor(S, 'cuddle', 4); }), 'content, and not spoilt: no asking');
  const whine = seeds(8).map(s => { const S = make(s); S.needs.attention = 0.6; S.flags.spoil = 0.6; return asksFor(S, 'cuddle', 4); });
  assert.ok(whine.some(p => p && p.whine));
  // (a need, met: it's a cuddle, asked for, and no spoiling)
  const S = make(); World.force(S, 'request', { what: 'cuddle' }); const p = S.pending.find(x => x.what === 'cuddle');
  assert.ok(World.answer(S, p.id, true, S.clock.t).cuddle); const c = World.cuddleStart(S, S.clock.t, { asked: true });
  assert.ok(c.ok); assert.equal(S.cuddle.from, 'asked'); assert.equal(World.spoilt(S), 0); assert.ok(Lines.SUB.any.cuddle_startAsked.includes(c.text));
  // (a whine, given in to: a little spoilt; through Care, it's the same)
  const W = make(); W.flags.spoil = 0.3; World.force(W, 'request', { what: 'cuddle', whine: true });
  const w = World.cuddleStart(W, W.clock.t, {}); assert.ok(w.ok); assert.ok(Lines.SUB.any.cuddle_startWhined.includes(w.text));
  assert.ok(World.spoilt(W) > 0.3); assert.ok(!W.pending.some(x => x.what === 'cuddle'));
  // (no: a whine, the line held; a need, brushed off)
  const H = make(); H.flags.spoil = 0.3; World.force(H, 'request', { what: 'cuddle', whine: true });
  const h = World.answer(H, H.pending.find(x => x.what === 'cuddle').id, false, H.clock.t); assert.ok(World.spoilt(H) < 0.3); assert.ok(Lines.SUB.any.askCuddle_noWhine.includes(h.text));
  const B = make(); World.force(B, 'request', { what: 'cuddle' }); const c0 = B.rel.comfort;
  const no = World.answer(B, B.pending.find(x => x.what === 'cuddle').id, false, B.clock.t); assert.ok(B.rel.comfort < c0); assert.ok(Lines.SUB.any.askCuddle_no.includes(no.text));
  // (unanswered, it lapses within the hour or so)
  const L = make(); World.force(L, 'request', { what: 'cuddle' }); L.needs.attention = 0.9; World.tick(L, L.clock.t + 90 * MIN); assert.ok(!L.pending.some(x => x.what === 'cuddle'));
});
