// The world (js/world.js), the save (js/save.js), and the balance (tools/simulate.js): a sub's life on your clock.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Save = require('../js/save.js'), Rng = require('../js/rng.js'), Correction = require('../js/correction.js'), Sim = require('../tools/simulate.js'), BratM = require('../js/brat.js'), Sub = require('../js/sub.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = (o, seed) => World.create(Object.assign({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'treats' }, { type: 'tidy' }, { type: 'manners' }],
}, o || {}));
const clone = S => JSON.parse(JSON.stringify(S));

test('a new world: an adult sub, your rules, and the terms to begin', () => {
  assert.throws(() => make({ sub: { name: 'X', age: 16, word: 'Stop' } }), /adult/);
  const S = make();
  assert.equal(S.sub.name, 'Robin'); assert.equal(S.rules.length, 4); assert.equal(S.bond.status, 'together');
  const steps = World.termsSteps(S); assert.ok(steps.some(s => /My word’s red/.test(s.text)));
  assert.throws(() => World.addRule(S, 'bedtime', {}), /already/);
  const r = World.addRule(S, 'chores', { params: { chore: 'hoovering', time: '18:00' } }); assert.equal(World.editRule(S, r.id, { strictness: 'strict' }).strictness, 'strict');
  assert.ok(World.removeRule(S, r.id)); assert.equal(S.rules.length, 4);
});

test('catching up: the same save plays out the same way however it’s opened, and their day goes on while you’re gone', () => {
  const a = make(), b = clone(a);
  const ev = World.advance(a, T0 + 3 * DAY);
  World.advance(make({}, 77), T0 + 2 * DAY);      // (another world in between, dealing from the same line packs)
  for (let t = T0 + HOUR; t <= T0 + 3 * DAY; t += HOUR) World.advance(b, t);
  assert.deepEqual(a.needs, b.needs); assert.deepEqual(a.breaches, b.breaches); assert.equal(a.rng, b.rng);
  assert.ok(ev.some(e => e.type === 'bed' || e.type === 'upLate') && ev.some(e => e.type === 'wake'), 'they sleep and wake');
  assert.ok(a.needs.attention < 0.2, 'left alone three days: attention runs down');
});

test('away mode stops the clock: nothing drains, nothing happens, and the day picks up where it was', () => {
  const S = make(); World.advance(S, T0 + 2 * HOUR); const before = clone(S.needs);
  World.setAway(S, true, T0 + 2 * HOUR);
  assert.deepEqual(World.advance(S, T0 + 5 * DAY), []); assert.deepEqual(S.needs, before);
  World.setAway(S, false, T0 + 5 * DAY); assert.equal(S.clock.t, T0 + 5 * DAY); assert.equal(S.clock.away, null);
  assert.ok(S.memory.log.some(e => e.type === 'awayEnd' && Math.abs(e.d.days - (5 - 2 / 24)) < 0.001));
  World.advance(S, T0 + 5 * DAY + HOUR); assert.ok(S.needs.fed < before.fed);
});

test('bedtime: they go, or stay up at something of their own (never a book in bed) and leave the signs of what', () => {
  let upLate = 0, bed = 0; const what = new Set();
  const SIGN = { tv: 'lateTelly', games: 'lateGame', reading: 'lateBook', cards: 'lateCards', drawing: 'lateDrawing', puzzle: 'latePuzzle' };
  for (let seed = 1; seed <= 60; seed++) {
    const S = make({}, seed), ev = World.advance(S, T0 + 15.5 * HOUR), up = ev.find(e => e.type === 'upLate');
    if (up) {
      upLate++; what.add(up.what);
      const b = S.breaches.find(x => x.type === 'bedtime'); assert.ok(b); assert.equal(b.what, up.what);
      assert.ok(b.how === 'hidden' || S.evidence.some(e => e.kind === SIGN[up.what]), b.how);
      assert.equal(S.activity.kind, 'upLate'); assert.equal(S.activity.what, up.what);
      assert.equal(S.pastime.what, up.what); assert.ok(S.pastime.late && S.pastime.at !== 'bed' && S.pastime.at !== 'inBed', S.pastime.at);
      World.advance(S, T0 + 20 * HOUR); assert.equal(S.activity.kind, 'asleep'); assert.ok(!S.pastime || S.pastime.at === 'inBed');
    } else if (ev.some(e => e.type === 'bed')) bed++;
  }
  assert.ok(upLate > 0 && bed > 0, `${upLate} stayed up, ${bed} went to bed`);
  assert.ok(what.size >= 2, [...what].join());
  // (grounded, and not naughty: up late, it's a book, cards, a drawing or a puzzle; at the sofa or the table, not in bed)
  const G = make(); World.advance(G, T0 + HOUR, { present: true }); G.flags.groundedUntil = T0 + 2 * DAY;
  Object.assign(G.needs, { structure: 1, attention: 1, fun: 1, fed: 1, rest: 1 }); Object.assign(G.rel, { defiance: 0, resentment: 0, submission: 0.8 });
  World.force(G, 'upLate', {}); assert.ok(!World.PASTIMES[G.pastime.what].privilege, G.pastime.what); assert.ok(['sofa', 'table'].includes(G.pastime.at), G.pastime.at);
  assert.ok(!G.breaches.some(b => b.type === 'grounded'));
  // (made to stay up at a game while grounded, in front of you: their grounding broken too, and caught)
  World.force(G, 'wake', {}); World.force(G, 'upLate', { what: 'games' });
  assert.equal(G.pastime.what, 'games'); assert.equal(G.pastime.at, 'desk');
  const gb = G.breaches.find(b => b.type === 'grounded'); assert.ok(gb); assert.equal(gb.how, 'caught'); assert.equal(gb.what, 'games');
  assert.ok(World.severity(G, [gb.id]) >= 2);
});

test('grounded: only a really naughty sub takes the telly or a game back; out of sight it leaves its trace, and coming back catches them at it', () => {
  // (well-behaved, grounded for days: books only)
  const good = make(); good.flags.groundedUntil = T0 + 5 * DAY; const got = new Set();
  for (let t = T0; t < T0 + 3 * DAY; t += 2 * HOUR) {
    Object.assign(good.needs, { structure: 1, attention: 1, fun: 0.6, fed: 1 }); Object.assign(good.rel, { defiance: 0.1, resentment: 0, submission: 0.6 });
    for (const e of World.advance(good, t + 2 * HOUR, { present: false })) if (e.type === 'pastime') got.add(e.what);
  }
  assert.ok(got.has('reading') && !got.has('tv') && !got.has('games'), [...got].join());
  assert.ok(!good.breaches.some(b => b.type === 'grounded'));
  // (really naughty, grounded, left alone: the screens come back on, and each time it's a breach of their grounding)
  let sneaked = 0, traces = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const N = make({}, seed); N.flags.groundedUntil = T0 + 5 * DAY;
    for (let t = T0; t < T0 + DAY; t += HOUR) {
      Object.assign(N.needs, { structure: 0, attention: 0.1, fun: 0.1 }); Object.assign(N.rel, { defiance: 0.9, resentment: 0.6, submission: 0 });
      for (const e of World.advance(N, t + HOUR, { present: false })) if (e.type === 'pastime' && (e.what === 'tv' || e.what === 'games')) {
        sneaked++; assert.ok(N.breaches.some(b => b.type === 'grounded' && b.what === e.what && b.t === e.t), 'a screen, grounded, is a breach');
      }
    }
    traces += N.evidence.filter(e => e.kind === 'remote' || e.kind === 'joystick').length;
  }
  assert.ok(sneaked > 0 && traces > 0, `${sneaked} sneaked, ${traces} traces`);
  // (back while it's still on: caught at it, its trace gone, and it goes off)
  const C = make(); World.advance(C, T0 + HOUR, { present: true });
  World.force(C, 'sneak', { what: 'tv', present: false });
  const cb = C.breaches.find(b => b.type === 'grounded'); assert.equal(cb.status, 'unknown'); assert.equal(C.pastime.what, 'tv');
  const evs = World.tick(C, C.clock.t + 5 * 60e3);
  assert.ok(evs.some(e => e.type === 'breach' && e.how === 'caught' && e.breach === cb.id));
  assert.equal(cb.status, 'known'); assert.equal(cb.how, 'caught'); assert.equal(C.pastime, null); assert.ok(!C.evidence.some(e => e.breach === cb.id));
  // (in front of you, on purpose: bratting; firmness, and it goes off)
  const F = make(); World.advance(F, T0 + HOUR, { present: true });
  World.force(F, 'sneak', { what: 'games', present: true });
  const p = F.pending.find(x => x.kind === 'brat' && x.rule === 'grounded'); assert.ok(p); assert.equal(F.pastime.what, 'games');
  World.tick(F, F.clock.t + 60e3); assert.equal(F.pastime && F.pastime.what, 'games', 'still on, in front of you');
  const r = World.handleBrat(F, p.id, 'firm', F.clock.t); assert.ok(r.right); assert.equal(F.pastime, null);
  assert.equal(F.breaches.find(b => b.id === p.breach).status, 'known');
});

test('evidence: found, asked about; owned up to, or denied, and a denial pressed shows the lie, which is a breach of its own', () => {
  let owned = 0, lies = 0, believed = 0;
  for (let seed = 1; seed <= 40 && (owned === 0 || lies === 0 || believed === 0); seed++) {
    const S = make({}, seed); World.advance(S, T0 + 2 * DAY);
    const e = S.evidence.find(x => x.proof < 1); if (!e) continue;
    World.find(S, e.id, S.clock.t);
    const a = World.ask(S, e.id, S.clock.t); assert.ok(a.text);
    if (a.answer === 'owned') { owned++; assert.equal(S.breaches.find(b => b.id === e.breach).status, 'known'); continue; }
    const p = World.press(S, e.id, S.clock.t);
    if (p.shown) { lies++; assert.equal(S.breaches.find(b => b.id === p.lie).type, 'honesty'); assert.equal(World.severity(S, [p.lie]), 3); }
    else { World.believe(S, e.id, S.clock.t); believed++; assert.equal(S.breaches.find(b => b.id === e.breach).status, 'missed'); }
  }
  assert.ok(owned > 0 && lies > 0, `${owned} owned up, ${lies} lies shown up, ${believed} believed`);
});

test('consequences: only within the terms; given for nothing, it’s unfair; a fair one settles the breach and brings aftercare', () => {
  const S = make({ sub: { name: 'Robin', age: 27, style: 'charm', word: 'Lantern', limits: { consequences: ['lines', 'corner'] } } });
  assert.throws(() => World.consequence(S, [], 'spanking', {}, T0), /terms/);
  for (let i = 0; i < 3; i++) { const r = World.consequence(S, [], 'lines', { count: 10 }, T0 + i * HOUR); if (r.until) World.tick(S, r.until + 1000); }
  assert.ok(S.memory.log.filter(e => e.type === 'unfair').length >= 1);
  const T = make({}, 9); World.advance(T, T0 + DAY); World.tick(T, T0 + DAY + 1);
  const rule = T.rules.find(r => r.type === 'treats'), b = { id: 'bx', rule: rule.id, type: 'treats', t: T.clock.t, how: 'caught', status: 'known' }; T.breaches.push(b);
  assert.equal(World.severity(T, ['bx']), 1);
  const r = World.consequence(T, ['bx'], 'lines', { count: 20 }, T.clock.t);
  if (!r.refused) {
    assert.equal(r.verdict, 'fair'); assert.equal(b.status, 'dealt'); assert.ok(rule.consistency > 0.5);
    World.tick(T, r.until + 1000);
    // (the page handed over, checked and taken: then aftercare)
    const pl = T.pending.find(x => x.kind === 'lines'); assert.ok(pl, 'the lines to check'); World.checkLines(T, pl.id, 'accept', T.clock.t);
    const p = T.pending.find(x => x.kind === 'aftercare'); assert.ok(p, 'aftercare after the lines');
    const before = T.rel.comfort; World.aftercare(T, { id: p.id, approaches: ['reassure'] }, T.clock.t); assert.ok(T.rel.comfort > before);
  }
});

test('several at once: the worst, and a third of each of the others, up to one and a half more', () => {
  const S = make({ rules: [{ type: 'treats' }, { type: 'tidy' }, { type: 'telly' }, { type: 'bedtime' }] }, 7); World.advance(S, T0 + 19 * HOUR); World.tick(S, T0 + 19 * HOUR + 1);
  const R = k => S.rules.find(r => r.type === k).id, t = S.clock.t;
  S.breaches.push({ id: 'a', rule: R('treats'), type: 'treats', t, how: 'caught', status: 'known', deliberate: true },
    { id: 'b', rule: R('tidy'), type: 'tidy', t: t - 2 * HOUR, how: 'evidence', status: 'known' },
    { id: 'c', rule: R('telly'), type: 'telly', t: t - 3 * HOUR, how: 'caught', status: 'known' });
  // (1.6, and a third of 1 and 1)
  assert.ok(Math.abs(World.severity(S, ['a', 'b', 'c']) - (1.6 + 2 / 3)) < 0.002);
  // (never more than one and a half on top, nor past the cap)
  for (let i = 0; i < 6; i++) S.breaches.push({ id: 'x' + i, rule: R('bedtime'), type: 'bedtime', t: t - (30 + 8 * i) * DAY, how: 'caught', status: 'known' });
  assert.ok(Math.abs(World.severity(S, ['a', 'x0', 'x1']) - Math.min(3.3, 2 + Math.min(1.5, (2 + 1.6) / 3))) < 0.002);
  assert.equal(World.severity(S, ['a', 'b', 'c', 'x0', 'x1', 'x2', 'x3']), 3.3);
});

test('the same rule again within a day of being dealt with: more serious, and at least a step past what it was given', () => {
  const Discipline = require('../js/discipline.js');
  const S = make({ rules: [{ type: 'telly' }, { type: 'manners' }] }, 7); World.advance(S, T0 + 19 * HOUR); World.tick(S, T0 + 19 * HOUR + 1);
  Object.assign(S.rel, { defiance: 0, resentment: 0, compliance: 0.9, submission: 0.8 });
  const rule = S.rules.find(r => r.type === 'telly'), t1 = S.clock.t;
  S.breaches.push({ id: 'd1', rule: rule.id, type: 'telly', t: t1, how: 'caught', status: 'known' });
  assert.equal(World.severity(S, ['d1']), 1);
  // (grounded for twelve hours for telly at dinner: fair)
  let r; for (let i = 0; i < 20 && (!r || r.refused); i++) { S.breaches.find(b => b.id === 'd1').status = 'known'; r = World.consequence(S, ['d1'], 'privileges', { hours: 12 }, t1 + i * World.MIN); }
  assert.equal(r.verdict, 'fair'); const d1 = S.breaches.find(b => b.id === 'd1'); assert.ok(d1.dealt && d1.dealt.kind === 'privileges' && d1.dealt.weight === 1.6);
  // (telly at breakfast, after the grounding's over: again, within a day; a spanking fits it now, where it'd have been too harsh)
  const t2 = t1 + 13 * HOUR; S.breaches.push({ id: 'd2', rule: rule.id, type: 'telly', t: t2, how: 'caught', status: 'known' });
  assert.ok(World.again(S, 'd2'), 'again'); const sev2 = World.severity(S, ['d2']);
  assert.ok(sev2 >= 1.6 + Discipline.AGAIN.step - 1e-9, 'a step past the grounding: ' + sev2);
  assert.equal(Discipline.fit(Discipline.weight('spanking'), sev2).verdict, 'fair', 'a spanking with the hand fits');
  assert.equal(Discipline.fit(Discipline.weight('spanking'), Discipline.severity({ how: 'caught' }, rule, { repeats: 1 })).verdict, 'harsh', 'where without it, it was too much');
  // (more than a day after: just a repeat; in fun: not; dealt with by their word: not)
  S.breaches.push({ id: 'd3', rule: rule.id, type: 'telly', t: t1 + 30 * HOUR, how: 'caught', status: 'known' }); assert.ok(!World.again(S, 'd3'));
  S.breaches.push({ id: 'd4', rule: rule.id, type: 'telly', t: t2, how: 'caught', status: 'known', playful: true }); assert.ok(!World.again(S, 'd4'));
  d1.dealt.verdict = 'word'; assert.ok(!World.again(S, 'd2'), 'their word isn’t dealing with it');
});

test('a spanking: from the menu to the scene to the result, and its aftercare', () => {
  const S = make({}, 3); World.advance(S, T0 + 4 * HOUR); World.tick(S, T0 + 4 * HOUR + 1);
  const rule = S.rules.find(r => r.type === 'bedtime'); S.breaches.push({ id: 'b1', rule: rule.id, type: 'bedtime', t: S.clock.t, how: 'caught', status: 'known', deliberate: true });
  assert.throws(() => World.consequence(S, ['b1'], 'spanking', { implement: 'belt' }, S.clock.t), /terms/);
  const { scene } = World.consequence(S, ['b1'], 'spanking', { implement: 'hand' }, S.clock.t);
  assert.equal(scene.profile, S.sub); assert.equal(scene.rule.id, rule.id);
  const res = Sim.spank(S, scene, 0.95, 1, Rng.create(4));
  const out = World.spanked(S, res, S.clock.t);
  assert.equal(out.verdict, 'fair', `${out.weight} for ${out.severity}`); assert.equal(S.breaches.find(b => b.id === 'b1').status, 'dealt');
  assert.ok(Object.keys(S.marks).length, 'marks, fading over the day');
  const steps = World.aftercareSteps(S); assert.equal(steps.length, 3); assert.ok(steps[1].choose && !steps[1].explore, 'one answer, of three');
  const r = World.aftercare(S, { approaches: ['reassure'] }, S.clock.t); assert.ok(r.delta.comfort > 0); assert.equal(S.activity.kind, 'idle', 'then they’re free');
  World.advance(S, S.clock.t + DAY); assert.ok(Object.values(S.marks).every(m => m < 0.1), 'faint by the next day');
  World.advance(S, S.clock.t + DAY); assert.deepEqual(S.marks, {}, 'gone in two');
});

test('after a spanking, before aftercare: lines or corner time (aftercare when done), privileges, bed near bedtime (aftercare in the morning), or end it', () => {
  const spankAt = (t, seed, outcome) => {
    const S = make({}, seed); World.advance(S, t); World.tick(S, t + 1);
    const rule = S.rules.find(r => r.type === 'bedtime'); S.breaches.push({ id: 'b1', rule: rule.id, type: 'bedtime', t: S.clock.t, how: 'caught', status: 'known' });
    const { scene } = World.consequence(S, ['b1'], 'spanking', { implement: 'hand' }, S.clock.t);
    const res = Sim.spank(S, scene, 0.9, 1, Rng.create(seed)); if (outcome) res.outcome = outcome;
    return { S, out: World.spanked(S, res, S.clock.t) };
  };
  // (midday: no bed; the rest, as their terms allow)
  const { S, out } = spankAt(T0 + 4 * HOUR, 3);
  assert.deepEqual(World.followUps(S, out.aftercare, S.clock.t), ['lines', 'corner', 'privileges', 'end']);
  assert.throws(() => World.followUp(S, out.aftercare, 'bed', {}, S.clock.t), /Not on offer/);
  S.rel.comfort = 0.3; const before = { c: S.rel.compliance, r: S.rel.resentment };
  const c = World.followUp(S, out.aftercare, 'corner', { minutes: 10 }, S.clock.t);
  assert.equal(S.activity.kind, 'corner'); assert.ok(!S.pending.some(p => p.kind === 'aftercare'), 'aftercare waits'); assert.ok(c.stings);
  World.tick(S, c.until + 1000);
  assert.ok(S.pending.some(p => p.id === out.aftercare), 'and comes when it’s done');
  assert.ok(S.rel.compliance > before.c && S.rel.resentment > before.r, 'the lesson settles; not feeling cared for, it stings');
  // (lines: no downside)
  const L = spankAt(T0 + 4 * HOUR, 4); L.S.rel.comfort = 0.3; const r0 = L.S.rel.resentment;
  const l = World.followUp(L.S, L.out.aftercare, 'lines', {}, L.S.clock.t); World.tick(L.S, l.until + 1000);
  const pl = L.S.pending.find(x => x.kind === 'lines'); assert.ok(pl, 'the lines to check'); World.checkLines(L.S, pl.id, 'accept', L.S.clock.t);
  assert.equal(L.S.rel.resentment, r0); assert.ok(L.S.pending.some(p => p.id === L.out.aftercare));
  // (privileges: grounded, and aftercare once they have them back, up and about)
  const P = spankAt(T0 + 4 * HOUR, 5), pf = World.followUp(P.S, P.out.aftercare, 'privileges', {}, P.S.clock.t);
  assert.ok(P.S.flags.groundedUntil > P.S.clock.t + 20 * HOUR); assert.equal(pf.back, P.S.flags.groundedUntil);
  assert.ok(!P.S.pending.some(p => p.kind === 'aftercare'), 'not while they’re without them');
  World.advance(P.S, P.S.flags.groundedUntil - HOUR, { present: true }); assert.ok(!P.S.pending.some(p => p.kind === 'aftercare'), 'nor an hour before');
  const pe = World.advance(P.S, P.S.flags.groundedUntil + 2 * HOUR, { present: true }), due = pe.find(x => x.type === 'aftercareDue');
  const pp = P.S.pending.find(p => p.id === P.out.aftercare);
  assert.ok(due && due.back && due.t >= P.S.flags.groundedUntil && pp && pp.back, 'it comes when they have them back');
  assert.ok(World.aftercareSteps(P.S, pp.id)[0].text.length > 0);
  // (within two hours of their bedtime: straight to bed, and aftercare in the morning)
  const B = spankAt(T0 + 13.5 * HOUR, 6);
  assert.ok(World.followUps(B.S, B.out.aftercare, B.S.clock.t).includes('bed'));
  World.followUp(B.S, B.out.aftercare, 'bed', {}, B.S.clock.t);
  assert.equal(B.S.activity.kind, 'asleep'); assert.ok(!B.S.pending.some(p => p.kind === 'aftercare'));
  World.advance(B.S, B.S.clock.t + 14 * HOUR);
  const mp = B.S.pending.find(p => p.id === B.out.aftercare); assert.ok(mp && mp.morning, 'the morning after');
  // (after their word: nothing more, straight to aftercare)
  const W = spankAt(T0 + 4 * HOUR, 7, 'word'); assert.deepEqual(World.followUps(W.S, W.out.aftercare, W.S.clock.t), ['end']);
});

test('aftercare: none after a warning; after privileges lost, once they’re back; after an early night, the next morning; then a meal or a cuddle within five minutes is eating or sitting with you', () => {
  const S = make({ sub: { name: 'Robin', age: 27, style: 'overt', word: 'Lantern', limits: { consequences: ['warning', 'privileges', 'earlyBed', 'lines'] } } });
  World.tick(S, T0 + 2 * HOUR); Object.assign(S.rel, { defiance: 0, resentment: 0 });
  const w = World.consequence(S, [], 'warning', {}, S.clock.t);
  assert.equal(w.aftercare, undefined); assert.ok(!S.pending.some(p => p.kind === 'aftercare'), 'a warning needs no aftercare');
  const g = World.consequence(S, [], 'privileges', { hours: 3 }, S.clock.t);
  assert.ok(g.aftercareBack && !g.aftercare && !S.pending.some(p => p.kind === 'aftercare'), 'privileges lost: not till they have them back');
  const gev = World.advance(S, S.clock.t + 3 * HOUR + 10 * 60e3, { present: true });
  // (a meal of their own takes a while: it comes up once they're free)
  if (S.activity.until) gev.push(...World.advance(S, S.activity.until + 10 * 60e3, { present: true }));
  const gp = S.pending.find(x => x.kind === 'aftercare');
  assert.ok(gev.some(x => x.type === 'aftercareDue' && x.back) && gp && gp.back); World.aftercare(S, { id: gp.id, approaches: ['ask'] }, S.clock.t);
  Object.assign(S.rel, { defiance: 0, resentment: 0 }); const e = World.consequence(S, [], 'earlyBed', { hours: 1 }, S.clock.t);
  assert.ok(e.aftercareMorning); assert.ok(!S.pending.some(p => p.kind === 'aftercare'), 'not tonight');
  const ev = World.advance(S, T0 + DAY + 2 * HOUR, { present: true });
  const bed = ev.find(x => x.type === 'bed'), up = ev.find(x => x.type === 'aftercareDue');
  assert.ok(bed && up && up.t > bed.t, 'it comes up when they wake, the morning after');
  const p = S.pending.find(x => x.kind === 'aftercare'); assert.ok(p && p.morning);
  assert.match(World.aftercareSteps(S, p.id)[0].text, /Morning/);
  // (then they're free; for five minutes, a meal is eating with you and a cuddle sitting with you, once each)
  const now = S.clock.t; World.aftercare(S, { id: p.id, approaches: ['ask'] }, now);
  S.needs.attention = 0.2;
  // (the cuddle first: at a meal, they're eating till it's done)
  const hug = World.care(S, 'cuddle', now + 2 * 60e3); assert.ok(hug.together);
  S.needs.fed = 0; const meal = World.care(S, 'meal', now + 2 * 60e3, { food: 'pasta' }); assert.ok(meal.together); const fed = S.needs.fed;
  assert.ok(fed > 0.6 + 0.3, `a meal together gives more than a meal: ${fed}`);
  assert.ok(S.memory.log.filter(x => x.type === 'together').length === 2);
  const T = make({ sub: { name: 'Robin', age: 27, style: 'overt', word: 'Lantern', limits: { consequences: ['warning', 'lines'] } } }); World.tick(T, T0 + 2 * HOUR);
  T.pending.push({ id: 'pa', kind: 'aftercare', t: T.clock.t, consequence: 'lines', weight: 1, outcome: 'done', compliance: 0 });
  World.aftercare(T, { id: 'pa', approaches: ['reassure'] }, T.clock.t);
  assert.ok(!World.care(T, 'cuddle', T.clock.t + 6 * 60e3).together, 'not after five minutes');
});

test('care: diminishing returns, refused when full, their favourite found out; sulking answered with attention', () => {
  const S = make(); World.tick(S, T0 + HOUR);
  S.needs.attention = 0.2; const a = World.care(S, 'talk', T0 + HOUR), b = World.care(S, 'talk', T0 + HOUR + 60e3);
  assert.ok(a.effect > b.effect);
  S.needs.fed = 0.95; assert.equal(World.care(S, 'meal', T0 + HOUR + 120e3).reason, 'full');
  S.needs.fed = 0.9; World.tick(S, T0 + 2 * HOUR); S.needs.fed = 0.4; const light = World.tastes(S).light, fav = World.care(S, 'meal', T0 + 2 * HOUR, { food: light });
  assert.ok(fav.fav); assert.equal(S.memory.known.foodLight, light); assert.ok(fav.text.toLowerCase().includes(light));
  // (a meal takes as long as it takes: nothing else till they've eaten)
  const D = Sub.dish(light); assert.equal(fav.until, S.activity.until); assert.ok(fav.until - (T0 + 2 * HOUR) >= D.eat * 0.9 * MIN - 1 && fav.until - (T0 + 2 * HOUR) <= D.eat * 1.2 * MIN + 1);
  assert.equal(World.care(S, 'talk', T0 + 2 * HOUR + 1000).reason, 'eating');
  // (and then, as like as not, the washing-up: that too, till it's done)
  let t2 = fav.until + MIN; World.tick(S, t2); assert.notEqual(S.activity.kind, 'eating');
  if (S.activity.kind === 'chore') { t2 = S.activity.until + MIN; World.tick(S, t2); } assert.equal(S.activity.kind, 'idle');
  S.flags.sulkUntil = T0 + 10 * HOUR; S.pending.push({ id: 'ps', kind: 'brat', act: 'sulk', t: t2 });
  assert.equal(World.care(S, 'play', t2 + 1000).reason, 'sulking');
  assert.ok(World.care(S, 'cuddle', t2 + 2000).ok); assert.equal(S.flags.sulkUntil, 0); assert.ok(!S.pending.some(p => p.id === 'ps'));
  S.activity = { kind: 'asleep', since: 0, wakeAt: T0 + 30 * HOUR }; assert.equal(World.care(S, 'talk', T0 + 3 * HOUR).reason, 'asleep');
});

test('the arrangement can be taken back: left alone, they ask to talk; listened to, it goes on; ignored, they end it', () => {
  const S = make(); World.advance(S, T0 + 5 * DAY);
  assert.equal(S.bond.status, 'talk'); assert.equal(S.bond.reason, 'neglect'); assert.ok(S.pending.some(p => p.kind === 'talk'));
  const kept = clone(S), r = World.talk(kept, 'listen', kept.clock.t);
  assert.equal(r.ended, false); assert.equal(kept.bond.status, 'together'); assert.ok(kept.bond.probation > kept.clock.t);
  World.advance(S, T0 + 9 * DAY); assert.equal(S.bond.status, 'ended'); assert.ok(S.memory.log.some(e => e.type === 'ended'));
  assert.deepEqual(World.advance(S, T0 + 20 * DAY), [], 'nothing more happens'); assert.equal(World.care(S, 'talk', T0 + 20 * DAY).reason, 'gone');
  const D = make(); World.advance(D, T0 + 5 * DAY); assert.equal(World.talk(D, 'dismiss', D.clock.t).ended, true);
});

test('what they get up to while you’re away waits for you; up early by their schedule, they’re up for it', () => {
  let found = false;
  for (let seed = 1; seed <= 30 && !found; seed++) {
    const S = make({}, seed); S.needs.fun = 0; S.needs.structure = 0.1; S.needs.attention = 0.1;
    World.advance(S, T0 + 10 * HOUR);
    const m = S.pending.find(p => p.kind === 'brat' && p.act === 'mischief'); if (!m) continue;
    found = true; World.advance(S, T0 + 30 * HOUR); assert.ok(S.pending.includes(m), 'still there, unseen');
    World.tick(S, T0 + 30 * HOUR + 60e3); assert.ok(m.seen); World.tick(S, T0 + 32 * HOUR); assert.ok(!S.pending.includes(m), 'seen and left: ignored');
  }
  assert.ok(found, 'mischief while away');
  const E = make({ rules: [], schedule: { wake: '06:30', bed: '22:30' } });
  World.advance(E, T0 + 14 * HOUR); E.activity = { kind: 'idle', since: E.clock.t }; World.advance(E, T0 + 16 * HOUR);
  assert.equal(E.activity.kind, 'asleep'); assert.equal(World.localMin(E.activity.wakeAt, 0) <= 6 * 60 + 30 + 60, true, 'up by half six, give or take a lie-in');
});

test('the save: round trip, and an import that isn’t an adult sub is refused', () => {
  const S = make(); World.advance(S, T0 + DAY);
  const back = Save.fromJSON(Save.toJSON(S)); assert.deepEqual(back, JSON.parse(JSON.stringify(S)));
  World.advance(back, T0 + 2 * DAY);
  const bad = JSON.parse(Save.toJSON(S)); bad.state.sub.age = 17; assert.throws(() => Save.fromJSON(JSON.stringify(bad)), /adult/);
  assert.throws(() => Save.fromJSON('{"app":"other"}'), /isn’t a Subbi save/); assert.throws(() => Save.fromJSON('not json'), /isn’t a Subbi save/);
  const st = Save.store(); st.save(S); assert.equal(st.load().sub.name, 'Robin'); st.clear(); assert.equal(st.load(), null);
});

test('the save: one from before the phone went (v1) opens, its phone rule the telly’s now', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'telly' }] }); World.advance(S, T0 + DAY);
  const o = JSON.parse(Save.toJSON(S)), v1 = o.state;
  v1.v = 1; v1.rules.find(r => r.type === 'telly').type = 'phone';
  v1.breaches.push({ id: 'bx', rule: v1.rules[1].id, type: 'phone', t: T0, how: 'caught', status: 'known' });
  v1.memory.log.push({ t: T0, type: 'breach', d: { rule: v1.rules[1].id, type: 'phone' }, s: 0.4 });
  v1.evidence.push({ id: 'ex', breach: 'by', rule: v1.rules[0].id, kind: 'phoneLog', text: 'Their phone was in use long after 23:00.', proof: 0.95, t: T0, expires: T0 + 2 * DAY, found: false });
  const back = Save.fromJSON(JSON.stringify(o));
  assert.equal(back.v, World.V);
  assert.deepEqual(back.rules.map(r => r.type), ['bedtime', 'telly']);
  assert.equal(back.breaches.find(b => b.id === 'bx').type, 'telly');
  assert.equal(back.memory.log[back.memory.log.length - 1].d.type, 'telly');
  const e = back.evidence.find(x => x.id === 'ex'); assert.equal(e.kind, 'lateTelly'); assert.match(e.text, /telly.*23:00/);
  assert.ok(!JSON.stringify(back).includes('phone'), 'no phone left in it');
  World.advance(back, T0 + 2 * DAY); World.care(back, 'meal', T0 + 2 * DAY);
});

test('doing as they’re told: they start half as minded as their nature, it fades without correction, a fair one renews it, and it keeps them to the rules', () => {
  const Rules = require('../js/rules.js');
  const S = make(); const start = S.rel.compliance;
  assert.equal(start, Math.round(500 * S.sub.meters.compliance) / 1000);
  // (four days left alone, without a correction: down by a third (a week, and it'd be halved))
  World.advance(S, T0 + 4 * DAY); assert.equal(S.bond.status !== 'ended', true);
  assert.ok(Math.abs(S.rel.compliance / start - Math.exp(-0.4)) < 0.01, `${start} → ${S.rel.compliance}`);
  // (a fair correction brings it back up, once they've finished what they're at)
  while (S.activity.kind === 'eating' || S.activity.kind === 'chore') World.advance(S, S.activity.until + MIN);
  const r = S.rules.find(x => x.type === 'manners'), before = S.rel.compliance;
  S.breaches.push({ id: 'b-c', rule: r.id, type: r.type, t: S.clock.t, how: 'caught', deliberate: false, status: 'known', knownAt: S.clock.t });
  S.rel.defiance = 0; S.rel.resentment = 0;
  const c = World.consequence(S, ['b-c'], 'corner', { minutes: 10 }, S.clock.t);
  assert.equal(c.verdict, 'fair'); assert.ok(S.rel.compliance > before);
  // (and the more of it, the less they break a rule, all else the same)
  const ctx = k => ({ sub: S.sub, rel: Object.assign({}, S.rel, { compliance: k }), needs: S.needs, brat: 0.4 }), rule = S.rules.find(x => x.type === 'bedtime');
  assert.ok(Rules.chance(rule, ctx(0.6)) < Rules.chance(rule, ctx(0.2)) && Rules.chance(rule, ctx(0.2)) < Rules.chance(rule, ctx(0)));
  // (a save from before (v2) starts where a new sub would, at least)
  const o = JSON.parse(Save.toJSON(S)); o.state.v = 2; o.state.rel.compliance = 0;
  const back = Save.fromJSON(JSON.stringify(o)); assert.equal(back.v, World.V); assert.equal(back.rel.compliance, start);
  o.state.rel.compliance = 0.7; assert.equal(Save.fromJSON(JSON.stringify(o)).rel.compliance, 0.7);
});

test('their terms, changed: out is yours, at once; anything new, asked one at a time; not yet waits a week; what needs it waits with it', () => {
  const S = make({ sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', reasons: ['habits'], limits: { consequences: ['warning', 'lines', 'spanking'], implements: ['hand'], kisses: true } } });
  const t = T0 + 2 * HOUR; World.advance(S, t, { present: true });
  assert.deepEqual(Sub.termsOf(S.sub.limits), { consequences: ['lines', 'spanking'], bare: false, implements: false, off: [], kisses: true, intimacy: false });
  const T = Sub.termsOf(S.sub.limits); T.consequences.push('corner'); T.bare = true; T.implements = true; T.kisses = false; T.off = ['belt'];
  assert.deepEqual(World.editTerms(S, T, t), { removed: ['kisses'], ask: ['corner', 'bare', 'implements'] });
  assert.equal(Sub.allows(S.sub, 'kiss'), false, 'taken out: at once'); assert.deepEqual(S.sub.limits.off, ['belt'], 'off limits: yours');
  assert.equal(Sub.allows(S.sub, 'corner'), false, 'new: not till they say yes');
  // (a little trust: corner time, yes; bare, not yet, and it waits a week; asked again before then, it's still waiting)
  Object.assign(S.rel, { comfort: 0.3, resentment: 0 }); S.flags.sulkUntil = 0;
  const c = World.askTerm(S, 'corner', t + MIN); assert.ok(c.yes && c.text); assert.ok(Sub.allows(S.sub, 'corner'));
  assert.equal(World.askTerm(S, 'corner', t + MIN).already, true);
  const b = World.askTerm(S, 'bare', t + 2 * MIN); assert.equal(b.yes, false); assert.equal(b.why, 'trust'); assert.ok(b.text); assert.equal(S.sub.limits.bare, false);
  assert.equal(World.askTerm(S, 'bare', t + 3 * MIN).reason, 'waiting'); assert.ok(World.termWait(S, t + 3 * MIN).bare > 6 * DAY);
  assert.deepEqual(World.editTerms(S, Object.assign(Sub.termsOf(S.sub.limits), { bare: true }), t + 4 * MIN).ask, [], 'waiting: not asked again');
  // (a week on, and trusting you more: yes)
  S.flags.termAsked.bare -= 8 * DAY; S.rel.comfort = 0.5;
  assert.ok(World.askTerm(S, 'bare', t + 5 * MIN).yes); assert.equal(S.sub.limits.bare, true);
  // (each needs what comes before it: bare, corner time; implements, a spanking; intimacy, kisses)
  const N = make({ sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', reasons: ['habits'], limits: { consequences: ['warning', 'lines'], kisses: false } } });
  assert.equal(World.askTerm(N, 'bare', t).reason, 'needs'); assert.equal(World.askTerm(N, 'implements', t).reason, 'needs'); assert.equal(World.askTerm(N, 'intimacy', t).reason, 'needs');
  assert.throws(() => World.askTerm(N, 'nonsense', t), /No such term/);
  // (cross with you: not yet, whatever it is; kisses and intimacy, only while their feelings for you are warm, and intimacy, fond of you too)
  const K = make({}, 7); World.advance(K, t, { present: true }); Object.assign(K.rel, { comfort: 0.8, resentment: 0.35 }); K.sub.limits.kisses = false; K.sub.limits.intimacy = false;
  assert.equal(World.askTerm(K, 'kisses', t + MIN).why, 'cross');
  K.flags.termAsked = {}; K.rel.resentment = 0.15; K.rel.desire = 0.1; assert.equal(World.askTerm(K, 'kisses', t + 2 * MIN).why, 'close');
  K.flags.termAsked = {}; Object.assign(K.rel, { resentment: 0, desire: 0.9, submission: 0.8 }); const k = World.askTerm(K, 'kisses', t + 3 * MIN);
  assert.ok(k.yes, JSON.stringify(k)); assert.equal(k.expr, 'shy'); assert.ok(Sub.allows(K.sub, 'kiss'));
  K.rel.resentment = 0.15; assert.equal(World.askTerm(K, 'intimacy', t + 4 * MIN).why, 'close', 'a grudge, however small');
  K.flags.termAsked = {}; K.rel.resentment = 0; assert.ok(World.askTerm(K, 'intimacy', t + 5 * MIN).yes); assert.ok(Sub.allows(K.sub, 'intimacy'));
  // (kisses taken out: intimacy goes with them)
  World.editTerms(K, Object.assign(Sub.termsOf(K.sub.limits), { kisses: false }), t + 6 * MIN); assert.equal(Sub.allows(K.sub, 'intimacy'), false);
});

test('off limits: ruled out, the paddle’s gone from now and later, and the belt takes longer; let back in, later, or in their terms if they’d said yes', () => {
  const S = make({ sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', reasons: ['habits'], limits: { consequences: ['warning', 'lines', 'spanking'], implements: ['hand', 'hairbrush'], later: ['paddle', 'belt'], off: ['paddle'] } } });
  assert.deepEqual(S.sub.limits.later, ['belt']); assert.ok(!S.sub.limits.implements.includes('paddle'));
  const G = World.gates(S, T0); assert.deepEqual(G.map(g => g.implement), ['belt']);
  assert.deepEqual(G[0].steps[0], { what: 'taken', of: ['hairbrush'], need: 8, have: 0, ok: false }, 'no paddle first: eight times taken well instead');
  S.flags.trust = { paddle: T0 };
  assert.deepEqual(World.editTerms(S, Object.assign(Sub.termsOf(S.sub.limits), { off: [] }), T0 + HOUR), { removed: [], ask: [] }, 'yours: not asked');
  assert.ok(S.sub.limits.implements.includes('paddle'), 'said yes before: back in'); assert.deepEqual(S.sub.limits.later, ['belt']);
  World.editTerms(S, Object.assign(Sub.termsOf(S.sub.limits), { off: ['belt'] }), T0 + 2 * HOUR); assert.deepEqual(S.sub.limits.later, []);
  World.editTerms(S, Object.assign(Sub.termsOf(S.sub.limits), { off: [] }), T0 + 3 * HOUR); assert.deepEqual(S.sub.limits.later, ['belt'], 'never said yes: for later');
});

test('you: what they call you, strangers, who you are, how you look, your work; checked', () => {
  const S = make(); const t = T0 + HOUR;
  World.editYou(S, { title: '  Boss ', address: 'neither', identity: 'woman', presents: 'andro', look: { hairStyle: 'long', face: 'stubble', skin: '#8a5638', hair: 'red' } }, t);
  assert.equal(S.player.title, 'Boss'); assert.equal(S.player.address, 'neither'); assert.equal(S.player.identity, 'woman'); assert.equal(S.player.presents, 'andro');
  assert.deepEqual(World.youLook(S.player), { skin: '#8a5638', hair: World.YOU_LOOK.hair, hairStyle: 'long', face: 'stubble' }, 'a colour that isn’t one: left as it was');
  World.editYou(S, { look: { face: 'beard' } }); assert.equal(World.youLook(S.player).hairStyle, 'long', 'the rest kept');
  assert.throws(() => World.editYou(S, { title: ' ' }), /call/); assert.throws(() => World.editYou(S, { identity: 'robot' }), /identity/);
  World.editYou(S, { work: { from: '09:00', to: '17:00', days: [1, 2, 3, 4, 5] } }); assert.deepEqual(S.schedule.work.days, [1, 2, 3, 4, 5]);
  assert.throws(() => World.editYou(S, { work: { from: '05:00', to: '12:00' } }), /up/); assert.equal(S.schedule.work.from, '09:00');
  World.editYou(S, { work: null }); assert.equal(S.schedule.work, null); assert.equal(S.player.title, 'Boss');
});

test('a save from before their word was Red (v5): Red now; one switch for kisses, and intimacy if they’d been kissed on the lips; the spoon with the hairbrush', () => {
  const M = make();
  const o = JSON.parse(Save.toJSON(M)); o.v = 5; o.state.v = 5; o.state.sub.word = 'Lantern'; o.state.flags.firstKiss = T0;
  Object.assign(o.state.sub.limits, { kisses: ['forehead', 'cheek'], implements: ['hand', 'hairbrush'], later: ['paddle'] }); delete o.state.sub.limits.off; delete o.state.sub.limits.intimacy;
  const B = Save.fromJSON(JSON.stringify(o)); assert.equal(B.v, World.V); assert.equal(B.sub.word, 'Red');
  assert.equal(B.sub.limits.kisses, true); assert.equal(B.sub.limits.intimacy, true);
  assert.deepEqual(B.sub.limits.implements, ['hand', 'hairbrush', 'spoon']); assert.deepEqual(B.sub.limits.later, ['paddle']); assert.deepEqual(B.sub.limits.off, ['belt']);
  delete o.state.flags.firstKiss; o.state.sub.limits.kisses = [];
  const C = Save.fromJSON(JSON.stringify(o)); assert.equal(C.sub.limits.kisses, false); assert.equal(C.sub.limits.intimacy, false);
});
test('up in the morning: they page you every day, and it waits in the pager; the telly at meals is a rule', () => {
  const S = make({ rules: [{ type: 'telly' }] }, 3);
  let paged = 0, woke = 0;
  for (let d = 0; d < 6; d++) { const ev = World.advance(S, T0 + d * DAY + 4 * HOUR); paged += ev.filter(e => e.type === 'page' && e.what === 'up').length; woke += ev.filter(e => e.type === 'wake' && !e.ill).length; }
  const ups = () => S.inbox.filter(m => m.kind === 'up').length;
  assert.ok(paged > 0 && paged === woke && ups() === paged, `${paged} pages, up ${woke} mornings`);
  const ev = World.force(S, 'page', { what: 'up' }, S.clock.t); assert.equal(ev[0].type, 'page'); assert.equal(ups(), paged + 1);
  let broke = 0;
  for (let i = 0; i < 40; i++) { const r = World.care(S, 'meal', S.clock.t + i * 3 * HOUR); if (r.breach) broke++; }
  assert.ok(broke > 0, 'sometimes the telly goes on through dinner');
  assert.ok(S.breaches.some(b => b.type === 'telly'));
});

// ── The balance: how each way of looking after them plays out over three weeks (tools/simulate.js) ──
const quiet = fn => { const log = console.log; console.log = () => {}; try { return fn(); } finally { console.log = log; } };
test('balance: steady, fair care keeps the arrangement, builds trust and brings bratting down, whatever their style', () => {
  // (the harness is there for its visits only, as you would be: what they get up to in between, you don't see)
  for (const style of ['repetition', 'overt', 'charm', 'control']) {
    let pressure = 0;
    for (const seed of [42, 43, 44]) {
      const S = quiet(() => Sim.run('attentive', 21, style, seed));
      assert.equal(S.bond.status, 'together', style); assert.ok(S.rel.comfort > 0.6, `${style} trust ${S.rel.comfort}`);
      // (over the last week, not at the last midnight, which can catch them up late; under the point where bratting starts)
      const week = S.daily.slice(-7).reduce((a, b) => a + b, 0) / 7; pressure += week / 3;
      assert.ok(week < BratM.THRESHOLD, `${style} pressure ${week}, seed ${seed}`); assert.ok(S.rel.defiance < S.sub.meters.wilfulness, `${style} defiance`);
      assert.ok(S.rel.resentment < 0.2, `${style} resentment ${S.rel.resentment}`);
    }
    assert.ok(pressure < 0.35, `${style} pressure, over three: ${pressure}`);
  }
});
test('balance: neglect, harshness, unfairness and never holding them to anything each end it, after a talk', () => {
  // (a month's play is chaotic, one seed to the next: on most of three, within four weeks, and always after a talk)
  // (too harsh, and it's the harshness they name, or how it's worn away their feelings for you)
  for (const [policy, reasons] of [['neglect', ['neglect']], ['harsh', ['harsh', 'hurt']], ['unfair', ['unfair']], ['lenient', ['slack']]]) {
    let ended = 0;
    for (const seed of [42, 43, 44]) {
      const S = quiet(() => Sim.run(policy, 28, 'overt', seed));
      if (S.bond.status !== 'ended') continue;
      assert.ok(reasons.includes(S.bond.reason), `${policy}, seed ${seed}: ${S.bond.reason}`); assert.ok(S.memory.log.some(e => e.type === 'talkRaised'), `${policy}: a talk first`);
      ended++;
    }
    assert.ok(ended >= 2, `${policy}: ended on ${ended} of 3`);
  }
});

test('a spanking the app closed in the middle of: cancelled, nothing settled, still to be answered', () => {
  const S = make(); World.advance(S, T0 + HOUR, { present: true });
  const r = S.rules.find(x => x.type === 'manners');
  S.breaches.push({ id: 'b-x', rule: r.id, type: r.type, t: T0 + HOUR, how: 'caught', deliberate: false, status: 'known', knownAt: T0 + HOUR });
  const c = World.consequence(S, ['b-x'], 'spanking', { implement: 'hand' }, T0 + HOUR);
  assert.ok(c.scene); assert.equal(c.scene.position, 'otk'); assert.ok(S.scene);
  const back = Save.fromJSON(Save.toJSON(S));
  assert.equal(World.cancelScene(back), true); assert.equal(back.scene, null); assert.equal(World.cancelScene(back), false);
  assert.equal(back.breaches.find(b => b.id === 'b-x').status, 'known', 'still to answer for');
  assert.throws(() => World.spanked(back, { outcome: 'done' }, T0 + HOUR), /No spanking/);
});

test('mischief answered (firmly, with attention or with play) puts the room back; ignored, it stays as it is', () => {
  for (const response of ['firm', 'attention', 'play', 'ignore']) {
    const S = make(); World.advance(S, T0 + HOUR, { present: true });
    S.room.hidden = 'the remote'; S.room.moved = true;
    S.pending.push({ id: 'p-m', kind: 'brat', act: 'mischief', mischief: 'hide', t: S.clock.t, text: 'Lost something?' });
    const r = World.handleBrat(S, 'p-m', response, S.clock.t);
    assert.ok(r);
    if (response === 'ignore') { assert.equal(S.room.hidden, 'the remote'); assert.equal(S.room.moved, true); }
    else { assert.equal(S.room.hidden, null, response); assert.equal(S.room.moved, false, response); }
  }
  const S = make(); World.advance(S, T0 + HOUR, { present: true });
  S.room.hidden = 'the remote'; S.pending.push({ id: 'p-m', kind: 'brat', act: 'mischief', mischief: 'hide', t: S.clock.t });
  World.care(S, 'play', S.clock.t); assert.equal(S.room.hidden, null, 'play answers it too');
});

// ── The sandbox ──
test('the sandbox: World.force makes each thing happen now, the way it would have, and moves no time', () => {
  const S = make(); World.advance(S, T0 + HOUR, { present: true });
  const t = S.clock.t, at = (what, o) => World.force(S, what, o);
  // a rule broken: caught, leaving evidence, owned up, got away with
  const caught = at('breach', { type: 'manners', how: 'caught', deliberate: true });
  assert.equal(caught[0].type, 'breach'); const b1 = S.breaches.find(b => b.id === caught[0].breach);
  assert.equal(b1.status, 'known'); assert.equal(b1.deliberate, true);
  at('breach', { type: 'treats', how: 'evidence' });
  assert.equal(S.evidence.length, 1); assert.equal(S.breaches.at(-1).status, 'unknown'); assert.equal(S.evidence[0].breach, S.breaches.at(-1).id);
  const own = at('breach', { type: 'tidy', how: 'confess' }); assert.equal(own[0].type, 'confess'); assert.ok(own[0].text);
  assert.equal(S.breaches.at(-1).how, 'confessed'); assert.equal(S.breaches.at(-1).status, 'known');
  at('breach', { type: 'tidy', how: 'hidden' }); assert.equal(S.breaches.at(-1).status, 'unknown');
  assert.throws(() => at('breach', { type: 'chores' }), /No such rule/);
  // bratting: each kind, one of each at a time
  for (const act of ['sass', 'deliberate', 'mischief', 'sulk']) { const e = at('brat', { act }); assert.equal(e.find(x => x.type === 'brat').act === act || act === 'deliberate', true); }
  at('brat', { act: 'sass' }); assert.equal(S.pending.filter(p => p.kind === 'brat' && p.act === 'sass').length, 1);
  assert.ok(S.flags.sulkUntil > t);
  // a request, a talk
  at('request'); at('request'); assert.equal(S.pending.filter(p => p.kind === 'request').length, 1);
  const talk = at('talk', { reason: 'slack' }); assert.equal(S.bond.status, 'talk'); assert.equal(talk[0].reason, 'slack');
  assert.equal(World.talk(S, 'listen', t).ended, false); assert.equal(S.bond.status, 'together');
  // sleep and wake; needs, where things stand, marks and mess set outright
  at('sleep'); assert.equal(S.activity.kind, 'asleep'); at('wake'); assert.notEqual(S.activity.kind, 'asleep');
  at('needs', { fed: 0.05, fun: 2 }); assert.equal(S.needs.fed, 0.05); assert.equal(S.needs.fun, 1);
  at('rel', { defiance: 0.9 }); assert.equal(S.rel.defiance, 0.9);
  at('marks', { cheekL: 0.6 }); assert.deepEqual(S.marks, { cheekL: 0.6 }); at('marks', {}); assert.deepEqual(S.marks, {});
  at('mess', { mess: 0.8 }); assert.equal(S.room.mess, 0.8);
  assert.equal(S.clock.t, t, 'no time passes');
  assert.throws(() => at('fireworks'), /Nothing to force/);
  // and it all saves and loads
  assert.equal(Save.fromJSON(Save.toJSON(S)).breaches.length, S.breaches.length);
});

test('the sandbox keeps its own save, apart from the real one', () => {
  const mem = {}, storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const real = Save.store(storage), sbx = Save.store(storage, Save.SANDBOX);
  const A = make(), B = make({ sub: { name: 'Sam', age: 30, word: 'Red' } });
  real.save(A); sbx.save(B);
  assert.equal(real.load().sub.name, 'Robin'); assert.equal(sbx.load().sub.name, 'Sam');
  sbx.clear(); assert.equal(sbx.load(), null); assert.equal(real.load().sub.name, 'Robin');
});

test('their own time: left to themselves they watch TV, play a game, read, play patience, draw or do a puzzle; never the screens without their privileges; and it keeps boredom off', () => {
  // (over a few days: each of them, only ever at a loose end (or poorly, in bed), cards, drawing and puzzles at the table, and the same however
  // the save's opened)
  const seen = new Set(); let S, copy;
  for (const seed of [5, 6, 7, 8]) {
    S = make({}, seed); copy = clone(S);
    for (let t = T0; t < T0 + 3 * DAY; t += World.STEP) {
      for (const e of World.advance(S, t + World.STEP, { present: false })) if (e.type === 'pastime') { seen.add(e.what); if (['cards', 'drawing', 'puzzle'].includes(e.what)) assert.equal(e.at, 'table'); }
      if (S.pastime) assert.ok(S.pastime.at === 'inBed' ? S.activity.kind === (S.pastime.ill ? 'poorly' : 'asleep') : S.pastime.late ? S.activity.kind === 'upLate' : S.activity.kind === 'idle' && !(S.flags.sulkUntil > S.clock.t), 'only at a loose end, or up late');
    }
  }
  assert.deepEqual([...seen].sort(), ['cards', 'drawing', 'games', 'puzzle', 'reading', 'tv']);
  World.advance(copy, T0 + 3 * DAY, { present: false });
  assert.deepEqual(copy.pastime, S.pastime); assert.deepEqual(copy.room.book, S.room.book);
  // (grounded: no telly, no games, unless they're really naughty (the grounding test); the rest, yes)
  const G = make(); G.flags.groundedUntil = T0 + 5 * DAY;
  assert.throws(() => World.force(G, 'pastime', { what: 'tv' }), /privileges/); World.force(G, 'pastime', { what: 'cards' }); assert.equal(G.pastime.at, 'table');
  // (at something of their own, boredom comes slower)
  const A = make(), B = clone(A);
  World.force(A, 'pastime', { what: 'tv', mins: 60 }); B.flags.pastimeEnd = B.clock.t;
  World.advance(A, T0 + 10 * 60e3, { present: false }); World.advance(B, T0 + 10 * 60e3, { present: false });
  assert.equal(A.pastime.what, 'tv'); assert.equal(B.pastime, null); assert.ok(A.needs.fun > B.needs.fun);
});

test('a book: taken from the shelf, left on the bedside table unfinished, picked up again, finished and put back; read in bed, some nights', () => {
  const S = make(); World.advance(S, T0 + HOUR, { present: true });
  World.force(S, 'pastime', { what: 'reading', at: 'table', mins: 30 });
  const slot = S.room.book.slot; assert.equal(S.room.book.at, 'reading'); assert.equal(S.pastime.at, 'table');
  World.advance(S, S.clock.t + 35 * 60e3, { present: true });
  assert.equal(S.pastime == null || S.pastime.what !== 'reading' || S.pastime.since > T0 + HOUR, true);
  assert.equal(S.room.book.at === 'bedside' || S.room.book.at === 'reading', true); assert.equal(S.room.book.read, 30); assert.equal(S.room.book.slot, slot);
  World.force(S, 'pastime', {});                                          // (whatever they'd started since: stopped)
  S.room.book.of = 50; World.force(S, 'pastime', { what: 'reading', at: 'sofa', mins: 30 });
  assert.equal(S.room.book.slot, slot, 'the same book, picked up again');
  const evs = World.advance(S, S.clock.t + 35 * 60e3, { present: true });
  const done = evs.find(e => e.type === 'bookDone'); assert.ok(done); assert.equal(done.title, World.BOOKS[slot]);
  assert.equal(S.room.book && S.room.book.slot === slot ? 'still out' : 'back on the shelf', 'back on the shelf');
  assert.ok(S.memory.log.some(e => e.type === 'book' && e.d.title === World.BOOKS[slot]));
  // (bedtime, with a book on the bedside table: some nights, a few pages in bed first, asleep after)
  // (no bedtime rule to stay up against: it's whether they read in bed, once they're there)
  const R = make({ rules: [{ type: 'manners' }] }); let nights = 0, inBed = 0;
  for (let d = 0; d < 6; d++) {
    World.advance(R, T0 + d * DAY + 12 * HOUR, { present: false });
    World.force(R, 'pastime', {}); R.room.book = { slot: 2, read: 0, of: 999, at: 'bedside' };
    let read = false;
    for (let t = T0 + d * DAY + 12 * HOUR; t < T0 + (d + 1) * DAY + 2 * HOUR; t += World.STEP) {
      World.advance(R, t + World.STEP, { present: false });
      if (R.pastime && R.pastime.at === 'inBed' && !R.ill) { read = true; assert.equal(R.activity.kind, 'asleep'); assert.ok(R.pastime.until - R.pastime.since <= 35 * 60e3); }
    }
    nights++; if (read) inBed++;
  }
  assert.ok(inBed > 0 && inBed < nights, `read in bed ${inBed} of ${nights} nights`);
});

test('their own time gives way: a meal, a bath, a game with you or a consequence stops it (the book left by the bed); a word doesn’t; time away doesn’t count', () => {
  const S = make(); World.advance(S, T0 + HOUR, { present: true });
  const t = () => S.clock.t;
  World.force(S, 'pastime', { what: 'reading', at: 'sofa', mins: 50 }); World.care(S, 'talk', t());
  assert.equal(S.pastime.what, 'reading', 'talking to them doesn’t stop it');
  World.care(S, 'play', t() + 60e3); assert.equal(S.pastime, null); assert.equal(S.room.book.at, 'bedside');
  World.force(S, 'pastime', { what: 'tv', mins: 50 });
  const b = World.force(S, 'breach', { type: 'manners', how: 'caught' })[0].breach;
  World.consequence(S, [b], 'warning', {}, t()); assert.equal(S.pastime.what, 'tv', 'a word, and back to it');
  const b2 = World.force(S, 'breach', { type: 'manners', how: 'caught' })[0].breach;
  World.consequence(S, [b2], 'corner', {}, t()); assert.equal(S.pastime, null);
  // (away: what they were at picks up where it left off)
  const A = make(); World.advance(A, T0 + HOUR, { present: true }); World.force(A, 'pastime', { what: 'games', mins: 60 });
  const until = A.pastime.until; World.setAway(A, true, A.clock.t); World.setAway(A, false, A.clock.t + 5 * HOUR);
  assert.equal(A.pastime.until, until + 5 * HOUR);
  assert.deepEqual(Save.fromJSON(Save.toJSON(A)).pastime, A.pastime);
});

test('getting by on their own: something scrappy when they’re hungry, a wash in the evening if they skipped the morning’s, a nap when they’re worn out, and a little fun from their own pastimes', () => {
  const Brat = require('../js/brat.js'), Lines = require('../js/lines.js'), Needs = require('../js/needs.js');
  // (hungry: they fend, earlier and for less than a meal of yours, and leave the dishes)
  const F = make(); F.needs.fed = 0.29; F.room.dishes = 0;
  const fe = World.advance(F, T0 + World.STEP, { present: false }).find(e => e.type === 'fended');
  const D = Sub.dish(fe && fe.food);
  assert.ok(D && fe.text.toLowerCase().includes(D.name), 'they made themselves something');
  assert.ok(Math.abs(F.needs.fed - (0.29 + D.fill)) < 0.02, `fed ${F.needs.fed}`);
  // (ten minutes or so to eat it, and the plate in the sink after)
  assert.equal(F.activity.kind, 'eating'); assert.equal(F.room.dishes, 0);
  World.advance(F, F.activity.until + MIN, { present: false }); assert.equal(F.room.dishes, 1);
  const G = make(); G.needs.fed = 0.36; assert.ok(!World.advance(G, T0 + World.STEP, { present: false }).some(e => e.type === 'fended'), 'not yet');
  // (left grubby, it wears on them, a little)
  const N = Needs.create({ fed: 0.8, rest: 0.8, clean: 0.6, attention: 0.6, structure: 0.6, fun: 0.6 }), M = make();
  const p = c => Brat.pressure(Object.assign({}, N, { clean: c }), M.rel, M.sub);
  assert.equal(p(0.6), p(0.25)); assert.ok(Math.abs(p(0) - p(0.25) - 0.12) < 1e-9);
  // (skipped the morning's wash: most wash in the evening; never with a shower rule they're breaking, which is caught at its time)
  let washed = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const W = make({ now: T0 + 9 * HOUR, rules: [{ type: 'bedtime', params: { time: '23:00' } }] }, seed);
    W.sub.traits.tidy = 1; W.flags.willWash = false; W.flags.washedDay = -1; W.needs.clean = 0.3;
    const ev = World.advance(W, T0 + 14.5 * HOUR, { present: false }), w = ev.find(e => e.type === 'washed');
    if (w) { washed++; assert.ok(W.needs.clean > 0.6 && Lines.SUB.any.self_wash.includes(w.text), `clean ${W.needs.clean}`); assert.ok(World.localMin(w.t, 0) >= 17 * 60); }
  }
  assert.ok(washed >= 4, `${washed} of 6 washed`);
  for (const seed of [1, 2, 3]) {
    const W = make({ now: T0 + 9 * HOUR, rules: [{ type: 'shower', params: { time: '22:00' } }] }, seed);
    W.sub.traits.tidy = 1; W.flags.willWash = false; W.flags.washedDay = -1; W.needs.clean = 0.3;
    const ev = World.advance(W, T0 + 14.5 * HOUR, { present: false });
    assert.ok(!ev.some(e => e.type === 'washed')); assert.ok(W.breaches.some(b => b.type === 'shower'));
  }
  // (a bath you give them counts: the shower rule's kept)
  for (const seed of [1, 2, 3]) {
    const W = make({ now: T0 + 9 * HOUR, rules: [{ type: 'shower', params: { time: '22:00' } }] }, seed);
    W.flags.willWash = false; W.flags.washedDay = -1; W.needs.clean = 0.3;
    const rule = W.rules[0], kept = rule.kept;
    World.advance(W, T0 + 11 * HOUR, { present: true }); W.activity = { kind: 'idle', since: W.clock.t }; W.flags.sulkUntil = 0;
    assert.ok(World.care(W, 'bath', T0 + 11 * HOUR).ok);
    World.advance(W, T0 + 14.5 * HOUR, { present: false });
    assert.ok(!W.breaches.some(b => b.type === 'shower'), 'bathed: kept'); assert.equal(rule.kept, kept + 1);
  }
  // (worn out in the afternoon: an hour or so's nap, once a day, then up again; not near bedtime; time away doesn't count)
  const Z = make({ now: T0 + 6 * HOUR }); Z.needs.rest = 0.2; Z.needs.fed = 0.9;
  let nap = null, end = null;
  for (let t = Z.clock.t; t < T0 + 9 * HOUR && !end; t += World.STEP) for (const e of World.advance(Z, t + World.STEP, { present: false })) { if (e.type === 'nap') nap = e; if (e.type === 'napEnd') end = e; }
  assert.ok(nap && end, 'napped, and woke'); assert.ok(Lines.SUB.any.self_nap.includes(nap.text));
  const mins = (end.t - nap.t) / 60e3; assert.ok(mins >= 45 && mins <= 80, `${mins} minutes`);
  assert.equal(Z.activity.kind, 'idle'); assert.ok(Z.needs.rest > 0.25, `rest ${Z.needs.rest}`);
  Z.needs.rest = 0.2; assert.ok(!World.advance(Z, Z.clock.t + 2 * HOUR, { present: false }).some(e => e.type === 'nap'), 'once a day');
  const L = make({ now: T0 + 13 * HOUR + 30 * 60e3 }); L.needs.rest = 0.2;
  assert.ok(!World.advance(L, L.clock.t + HOUR, { present: false }).some(e => e.type === 'nap'), 'not three hours from bed');
  const Y = make({ now: T0 + 6 * HOUR }); World.force(Y, 'nap'); assert.equal(Y.activity.nap, true);
  const at = Y.activity.wakeAt; World.setAway(Y, true, Y.clock.t); World.setAway(Y, false, Y.clock.t + DAY);
  assert.equal(Y.activity.wakeAt, at + DAY, 'picks up where it left off');
  assert.ok(World.force(Y, 'wake').some(e => e.type === 'napEnd')); assert.equal(Y.activity.kind, 'idle'); assert.equal(Y.flags.willWash, true, 'no second morning');
  // (at a pastime of their own: a little fun back, more at their favourite, never all of it; grounded, at a book, it still runs down)
  const fun = (what, fav, start, grounded) => {
    const A = make(); A.sub.prefs.pastime = fav; A.needs.fun = start; A.needs.fed = 0.9;
    if (grounded) A.flags.groundedUntil = T0 + DAY;
    World.force(A, 'pastime', { what, mins: 120, at: what === 'reading' ? 'sofa' : undefined });
    World.advance(A, T0 + HOUR, { present: false }); assert.equal(A.pastime.what, what); return A.needs.fun;
  };
  assert.ok(fun('tv', 'cards', 0.3) > 0.3); assert.ok(fun('tv', 'a film', 0.3) > fun('tv', 'cards', 0.3));
  assert.ok(fun('games', 'video games', 0.3) > fun('games', 'cards', 0.3));
  assert.ok(Math.abs(fun('tv', 'a film', 0.62) - Needs.AMUSED_CAP) < 1e-9, 'up to so far'); assert.equal(fun('tv', 'a film', 0.8), 0.8);
  assert.ok(fun('reading', 'cards', 0.5, true) < 0.5, 'grounded, a book only slows it');
});

test('at the table: their drawing, shown you and praised, and they carry on with it; asked to join a game, the telly or a puzzle, you play it with them, in its place', () => {
  const Lines = require('../js/lines.js');
  const D = make(); World.force(D, 'pastime', { what: 'drawing', mins: 60 }); const before = clone(D);
  const r = World.care(D, 'praise', D.clock.t, { work: true });
  // (what they say is of the drawing on the go: the bit they weren't sure of is its own, not anything they might have drawn once)
  const wip = World.art(D).wip, fit = x => x.replace('{part}', wip.part);
  assert.ok(r.ok && r.work && Lines.SUB.any.care_praiseDrawing.map(fit).includes(r.text), r.text); assert.equal(D.pastime.what, 'drawing', 'still at it');
  for (let i = 0; i < 8; i++) { const x = World.care(clone(before), 'praise', before.clock.t + i * 30 * World.MIN, { work: true }).text; assert.ok(!/\{|hands/.test(x), x); }
  const plain = clone(before); World.care(plain, 'praise', plain.clock.t);
  assert.ok(D.needs.attention > plain.needs.attention && D.needs.fun > plain.needs.fun, 'more than praise out of nowhere');
  assert.ok(D.memory.log.some(e => e.type === 'drawingPraised'));
  // (not drawing: work is only praise)
  const N = make(); assert.ok(!World.care(N, 'praise', N.clock.t, { work: true }).work);
  for (const [what, as] of Object.entries(World.AS_PLAYED)) {
    if (what === 'drawing') continue;
    const J = make(); World.force(J, 'pastime', { what, mins: 60 }); J.needs.fun = 0.3;
    const j = World.care(J, 'play', J.clock.t, { pastime: as, joined: true });
    assert.ok(j.ok); assert.equal(j.joined, what); assert.equal(j.pastime, as); assert.equal(J.pastime, null, 'their own time gives way to yours'); assert.ok(J.needs.fun > 0.6);
  }
  // (joining needs them to be at it)
  const X = make(); assert.ok(!World.care(X, 'play', X.clock.t, { pastime: 'cards', joined: true }).joined);
});

test('the shower’s part of getting up, a little after they wake, and a shower rule is kept then, not at its time while they’re asleep', () => {
  let before = 0, after = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const S = make({ rules: [{ type: 'shower' }] }, seed), rule = S.rules[0]; S.sub.traits.tidy = seed % 2 ? 0.95 : 0.3;
    World.advance(S, T0 + 13.5 * HOUR, { present: true }); World.force(S, 'sleep', {}, S.clock.t);
    const night = World.advance(S, T0 + 22 * HOUR, { present: false });
    if (night.some(e => e.type === 'napEnd')) continue;      // (napping already, and up again from it: not the night's sleep)
    assert.ok(!night.some(e => e.type === 'kept' || e.type === 'washed'), 'nothing while they sleep');
    const morning = World.advance(S, T0 + 26 * HOUR, { present: false });
    const wake = morning.find(e => e.type === 'wake'), wash = morning.find(e => e.type === 'washed'), bed = morning.find(e => e.type === 'madeBed');
    if (!S.flags.willWash) continue;
    assert.ok(wake && wash && wash.morning && wash.t >= wake.t + 10 * 60e3, 'not the moment they wake');
    assert.ok(morning.some(e => e.type === 'kept' && e.rule === rule.id && e.t === wash.t), 'kept as they shower');
    if (bed) (wash.t < bed.t ? before++ : after++);
    const later = World.advance(S, T0 + 40 * HOUR, { present: false });
    assert.ok(!later.some(e => e.type === 'kept' && e.rule === rule.id), 'not again at its time');
  }
  assert.ok(before && after, `before the bed ${before}, after it ${after}`);
});

test('bratting in fun: a trusting, obedient, loving sub is cheeky now and then, to be caught; a new one isn’t; and what’s fair for it is lighter', () => {
  const Discipline = require('../js/discipline.js');
  const FOND = { comfort: 0.85, submission: 0.75, desire: 0.95, defiance: 0.05, resentment: 0 };
  // (you there in the evenings, everything kept topped up, cheek answered firmly)
  const evenings = (S, rel, days) => {
    const out = [];
    for (let d = 0; d < days; d++) {
      const day0 = T0 - 8 * HOUR + d * DAY; World.advance(S, day0 + 17 * HOUR, { present: false });
      for (let t = day0 + 17 * HOUR; t < day0 + 22 * HOUR; t += 15 * 60e3) {
        World.force(S, 'needs', { fed: 0.9, rest: 0.8, fun: 0.8, attention: 0.85, structure: 0.85, clean: 0.9 }, S.clock.t); if (rel) Object.assign(S.rel, rel);
        for (const e of World.advance(S, t, { present: true }).filter(x => x.type === 'brat')) { out.push(e); World.handleBrat(S, e.id, 'firm', t); }
      }
    }
    return out;
  };
  let fond = [], fresh = [];
  for (const seed of [1, 2, 3, 4]) { fond = fond.concat(evenings(make({ rules: [{ type: 'manners' }, { type: 'treats' }] }, seed), FOND, 6)); fresh = fresh.concat(evenings(make({}, seed), null, 6)); }
  assert.ok(fond.length >= 6 && fond.every(e => e.playful), `fond: ${fond.length} acts, all in fun`);
  assert.ok(fond.length <= 4 * 6 * 1.5, `occasional: ${fond.length} in 24 evenings`);
  assert.ok(!fresh.some(e => e.playful), 'not a new sub');
  // (a rule broken in fun is less serious than by accident, and than on purpose; and it doesn't count toward a rule broken again)
  const r = { type: 'manners', strictness: 'firm', params: {} };
  assert.ok(Discipline.severity({ playful: true }, r, {}) < Discipline.severity({}, r, {}) && Discipline.severity({}, r, {}) < Discipline.severity({ deliberate: true }, r, {}));
  // (and a light consequence for it is what they were after: fair, and the urge spent)
  const S = make({ rules: [{ type: 'manners' }] }, 3); Object.assign(S.rel, FOND); World.advance(S, T0 + HOUR, { present: true });
  World.force(S, 'brat', { act: 'sass', playful: true }, S.clock.t); World.force(S, 'rel', { play: 0.5 }, S.clock.t);
  const b = S.breaches.find(x => x.playful); assert.ok(b && b.status === 'known');
  const out = quiet(() => World.consequence(S, [b.id], 'lines', { count: 20 }, S.clock.t + 60e3));
  assert.equal(out.verdict, 'fair'); assert.equal(S.flags.playUrge, 0);
  assert.ok(S.memory.log.some(e => e.type === 'playAnswered'));
});

test('something to do, suggested: taken up when they’re well, and no’s allowed (low, busy, or rather something else), never a breach', () => {
  const at = (S, t) => { World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; S.flags.suggestNo = null; };
  const t = T0 + 10 * HOUR, kinds = ['tv', 'games', 'reading', 'cards', 'drawing', 'puzzle'];
  let well = 0, wellNo = 0, low = 0, lowNo = 0;
  for (let seed = 1; seed <= 20; seed++) for (const what of kinds) {
    const S = make({}, seed); at(S, t); for (const k in S.needs) S.needs[k] = 0.8;
    const n0 = S.breaches.length, r = World.suggest(S, what, t, what === 'reading' ? { book: 1 } : what === 'tv' ? { kind: 'show' } : {});
    well++; if (!r.ok) wellNo++; else { assert.equal(S.pastime.what, what); assert.ok(S.pastime.suggested); }
    assert.ok(r.text, 'they answer'); assert.equal(S.breaches.length, n0, 'no breach either way');
    const L = make({}, seed); at(L, t); for (const k in L.needs) L.needs[k] = 0.3; L.needs.rest = 0.1;
    const m0 = L.breaches.length, q = World.suggest(L, what, t); low++; if (!q.ok) { lowNo++; assert.equal(L.breaches.length, m0); }
    if (q.reason === 'mood') assert.equal(q.low, 'rest', 'worn out, and that’s why');
  }
  assert.ok(wellNo / well < 0.3, `well, they mostly take it up: ${wellNo}/${well} no`);
  assert.ok(lowNo / low > 0.7, `low, they mostly can’t face it: ${lowNo}/${low} no`);
  // (asked again straight after a no: it costs a little; a while later, it doesn't)
  // (napped already today: worn out, they'd drop off otherwise, and not be there to ask)
  const P = make({}, 3); at(P, t); for (const k in P.needs) P.needs[k] = 0.3; P.needs.rest = 0.1; P.needs.fed = 0.4; P.flags.napDay = World.dayOf(t, 0);
  let first; for (let i = 0; i < 10 && !(first && !first.ok); i++) { P.flags.suggestNo = null; first = World.suggest(P, 'cards', t); if (first.ok) { P.pastime = null; } }
  assert.equal(first.ok, false); const R0 = P.rel.resentment, again = World.suggest(P, 'drawing', t + 5 * World.MIN);
  assert.equal(again.reason, 'pushed'); assert.ok(P.rel.resentment > R0, 'pushing after a no costs a little');
  // (what they'd rather, agreed; the telly's length by what you suggested; a book from the shelf; grounded from it, it isn't on offer)
  const A = make({}, 4); at(A, t);
  const f = World.suggest(A, 'tv', t, { kind: 'film', agreed: true }); assert.ok(f.ok && A.pastime.kind === 'film' && A.pastime.until - t >= 90 * World.MIN);
  at(A, t + HOUR); const b = World.suggest(A, 'reading', t + HOUR, { book: 2, agreed: true }); assert.ok(b.ok); assert.equal(A.room.book.slot, 2); assert.equal(b.thing, World.BOOKS[2]);
  at(A, t + 2 * HOUR); A.flags.groundedUntil = t + 9 * HOUR; assert.equal(World.suggest(A, 'games', t + 2 * HOUR).reason, 'grounded');
  assert.equal(World.suggest(A, 'puzzle', t + 2 * HOUR, { agreed: true }).ok, true, 'the table’s still allowed');
  // (asleep: not now)
  const Z = make({}, 5); World.advance(Z, T0 + 18 * HOUR); Z.activity = { kind: 'asleep', since: T0 + 18 * HOUR }; assert.equal(World.suggest(Z, 'tv', T0 + 18 * HOUR).reason, 'asleep');
});

test('together, for a while (the focus timer): the share of a game with you that you stayed for; leaving is only less; five more minutes adds nothing', () => {
  const MIN = World.MIN, t = T0 + 9 * HOUR;
  const ready = seed => { const S = make({}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.6; return S; };
  const session = (stay, seed) => {
    const S = ready(seed || 1); assert.ok(World.suggest(S, 'reading', t, { book: 1, agreed: true }).ok);
    S.pastime.at = 'table';
    const a0 = S.needs.attention, f0 = S.needs.fun; assert.ok(World.focusStart(S, 30, t).ok); assert.equal(S.pastime.until, S.focus.until);
    assert.equal(S.pastime.at, 'sofa', 'reading together: on the sofa');
    let e = null; for (let x = t; x < t + stay * MIN && !e; x += MIN) e = World.tick(S, Math.min(t + stay * MIN, x + MIN)).find(v => v.type === 'focus') || null;
    if (!e) e = World.focusLeave(S, t + stay * MIN, null, true);
    return { e, S, att: S.needs.attention - a0, fun: S.needs.fun - f0 };
  };
  const full = session(31), half = session(15);
  assert.equal(full.e.how, 'done'); assert.equal(full.e.f, 1); assert.equal(half.e.how, 'stopped'); assert.equal(half.e.f, 0.5);
  assert.ok(Math.abs(half.fun - full.fun / 2) < 0.03, `half the time, about half: ${half.fun.toFixed(3)} of ${full.fun.toFixed(3)}`);
  assert.ok(full.att > half.att && half.att > 0);
  assert.equal(half.S.pastime && half.S.pastime.what, 'reading', 'left early, they carry on by themselves');
  assert.equal(half.S.breaches.length, session(0.5).S.breaches.length, 'leaving isn’t naughty');
  // (the app closed: caught up later, it counts only the time up to when it last saw you)
  const C = ready(2); World.suggest(C, 'tv', t, { agreed: true, together: true }); World.focusStart(C, 45, t);
  World.tick(C, t + 9 * MIN); const ev = World.advance(C, t + 2 * HOUR, { present: false }), e = ev.find(v => v.type === 'focus');
  assert.equal(e.how, 'left'); assert.equal(e.mins, 9); assert.equal(C.focus, null);
  // (with you, nothing of their own takes them off it: no nap, no wash, no turning in early)
  const N = ready(3); World.suggest(N, 'games', t, { agreed: true, together: true }); N.needs.rest = 0.2; N.needs.clean = 0.3; World.focusStart(N, 60, t);
  const ev2 = World.tick(N, t + 61 * MIN); assert.equal(ev2.find(v => v.type === 'focus').how, 'done'); assert.ok(!ev2.some(v => v.type === 'nap' || v.type === 'washed'));
  // (five more minutes: asked for sometimes, and it adds nothing)
  let asked = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const S = ready(seed); World.suggest(S, 'games', t, { agreed: true, together: true }); World.focusStart(S, 15, t);
    const d = World.tick(S, t + 16 * MIN).find(v => v.type === 'focus'); assert.equal(d.how, 'done');
    if (!d.more) continue; asked++;
    const fun = S.needs.fun, m = World.focusMore(S, t + 16 * MIN); assert.ok(m.ok && S.focus.extra);
    const x = World.tick(S, t + 22 * MIN).find(v => v.type === 'focus'); assert.ok(x.extra && x.how === 'done'); assert.ok(S.needs.fun <= fun + 0.001, 'staying on adds nothing');
  }
  assert.ok(asked > 0 && asked < 30, `some ask for five more: ${asked}/30`);
  // (only the telly, a game or a book; grounded, with you it's still yours to give)
  const T = ready(4); World.suggest(T, 'cards', t, { agreed: true }); assert.equal(World.focusStart(T, 15, t).reason, 'nothing');
  const G = ready(5); G.flags.groundedUntil = t + 5 * HOUR; assert.equal(World.suggest(G, 'tv', t, { agreed: true }).reason, 'grounded'); assert.ok(World.suggest(G, 'tv', t, { agreed: true, together: true }).ok);
});

test('back from time away after bedtime, or kept up late: still up and at a loose end, they turn in, with no rule kept or broken', () => {
  const MIN = World.MIN, day2 = T0 + DAY;
  const run = (seed, rules, sulk) => {
    const S = make(rules ? { rules } : {}, seed);
    for (let t = T0; t < day2 + 11 * HOUR; t += 15 * MIN) World.advance(S, t + 15 * MIN, { present: true });
    // (away from seven in the evening: time stands still for them; back at half one in the morning)
    S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = sulk ? S.clock.t + HOUR : 0; S.ill = null;
    World.setAway(S, true, day2 + 11 * HOUR); const back = day2 + 17.5 * HOUR; World.setAway(S, false, back);
    const breaches = S.breaches.length, kept = S.memory.log.filter(e => e.type === 'kept').length;
    const ev = World.advance(S, back + 10 * MIN, { present: true });
    return { S, ev, breaches, kept };
  };
  for (const [seed, rules, sulk] of [[1], [2, []], [3, null, true]]) {
    const { S, ev, breaches, kept } = run(seed, rules, sulk);
    assert.equal(S.activity.kind, 'asleep', `seed ${seed}: off to bed`); assert.ok(ev.some(e => e.type === 'bed'));
    assert.equal(S.breaches.length, breaches, 'no rule broken'); assert.equal(S.memory.log.filter(e => e.type === 'kept').length, kept, 'nor kept');
    assert.ok(S.flags.tuck, 'waiting to be tucked in');
  }
  // (the day you met, late: a couple of hours first, whenever it is)
  const N = World.create({ now: T0 + 16 * HOUR, tz: 0, seed: 4, title: 'Sir', sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: [{ type: 'bedtime', params: { time: '23:00' } }] });
  World.advance(N, T0 + 16 * HOUR + 30 * MIN, { present: true }); assert.notEqual(N.activity.kind, 'asleep', 'just met: still up');
});

test('their drawings: only the newest one unshown is brought up, for a day; one waiting to be shown, they don’t start drawing again', () => {
  const t = T0 + 9 * HOUR;
  const MIN = World.MIN, ready = (seed, prefs) => { const S = make(prefs ? { sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], prefs } } : {}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.6; return S; };
  // (three finished, none of them shown you: tapping them brings up the newest, and only that; shown, the older ones don’t follow)
  const B = ready(6);
  for (const [s, i] of [['plant', 0], ['cat', 1], ['house', 2]]) World.force(B, 'drawing', { proud: false, subject: s }, t + i * HOUR);
  B.pending = []; World.advance(B, t + 3 * HOUR, { present: true });
  const sh = World.drawingToShow(B); assert.equal(sh.mode, 'shy'); assert.equal(sh.d.subject, 'house', 'the newest');
  assert.ok(World.drawingShown(B, sh.d.id, 'praise', t + 3 * HOUR).ok);
  B.pending = []; B.pastime = null; assert.equal(World.drawingToShow(B), null, 'the older ones are put away');
  // (and a day on, an unshown one isn’t brought up either)
  const D = ready(7); World.force(D, 'drawing', { proud: false }, t); D.pending = [];
  assert.ok(World.drawingToShow(D)); World.advance(D, t + 25 * HOUR); D.pending = []; D.pastime = null;
  assert.equal(World.drawingToShow(D), null, 'a day on, it’s been put away');
  // (drawing’s their favourite; one waiting to be shown you, they do something else till you’ve seen it)
  let drew = 0, waiting = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const F = ready(seed, { pastime: 'drawing' }); World.force(F, 'drawing', { proud: true }, t);
    for (let x = t; x < t + 5 * HOUR; x += 15 * MIN) {
      const ev = World.advance(F, x + 15 * MIN, { present: true }) || [];
      if (F.pending.some(p => p.kind === 'drawing')) { waiting++; if (ev.some(e => e.type === 'pastime' && e.what === 'drawing')) drew++; }
    }
  }
  assert.ok(waiting > 100, `waiting a good while: ${waiting}`); assert.equal(drew, 0, 'no drawing while one waits');
});

test('their drawings: they get better at it; one they’re proud of is brought to you; what they say is of the drawing; the fridge holds four', () => {
  const MIN = World.MIN, t = T0 + 9 * HOUR, Lines = require('../js/lines.js');
  const ready = seed => { const S = make({}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.6; return S; };
  // (drawing a while: their skill grows, and the drawing on the go with it)
  const S = ready(1), A = World.art(S), s0 = A.skill;
  assert.ok(World.suggest(S, 'drawing', t, { agreed: true }).ok); assert.ok(A.wip, 'a drawing on the go');
  const subj = A.wip.subject, part = A.wip.part; assert.ok(World.DRAW[subj].parts.includes(part));
  World.tick(S, t + 30 * MIN); World.force(S, 'pastime', { what: null }, t + 30 * MIN);
  assert.ok(A.skill > s0, 'a little better for it'); assert.ok(!A.wip || A.wip.subject === subj, 'the same drawing, carried on');
  // (finished, proud: brought to you, and what they say is of that drawing; not proud, it waits to be asked about)
  World.force(S, 'drawing', { proud: true, subject: 'plant' }, t + HOUR);
  const p = S.pending.find(x => x.kind === 'drawing'); assert.ok(p, 'brought to show you');
  const sh = World.drawingToShow(S); assert.equal(sh.mode, 'proud'); assert.equal(sh.d.subject, 'plant');
  assert.ok(/plant/.test(p.text), `it’s the plant they drew: ${p.text}`);
  const r = World.drawingShown(S, sh.d.id, 'praise', t + HOUR);
  assert.ok(r.ok && r.text); assert.ok(!S.pending.some(x => x.kind === 'drawing'), 'shown, it’s done with');
  const Q = ready(2); World.force(Q, 'drawing', { proud: false, subject: 'cat' }, t); assert.ok(!Q.pending.some(x => x.kind === 'drawing'));
  assert.equal(World.drawingToShow(Q).mode, 'shy');
  // (the fridge: four, and a fifth only with one taken down, the one you choose)
  const F = ready(3), up = [];
  for (const s of ['plant', 'cat', 'house', 'flowers', 'window']) {
    World.force(F, 'drawing', { proud: true, subject: s }, t + up.length * HOUR); const d = World.drawingToShow(F).d; up.push(d.id);
    const x = World.drawingShown(F, d.id, 'fridge', t + up.length * HOUR);
    if (up.length <= World.FRIDGE) assert.ok(x.ok); else assert.equal(x.reason, 'full');
  }
  assert.equal(World.art(F).fridge.length, 4);
  const y = World.drawingShown(F, up[4], 'fridge', t + 5 * HOUR + 5 * MIN, { replace: up[1] });
  assert.ok(y.ok, y.reason); assert.equal(y.down, 'cat'); assert.deepEqual(World.art(F).fridge.map(d => d.subject).sort(), ['flowers', 'house', 'plant', 'window']);
  World.fridgeDown(F, up[0]); assert.equal(World.art(F).fridge.length, 3);
  // (not now is allowed, and nothing worse than a pout)
  const N = ready(4); World.force(N, 'drawing', { proud: true }, t); const b = N.breaches.length;
  assert.ok(World.drawingShown(N, World.drawingToShow(N).d.id, 'later', t).ok); assert.equal(N.breaches.length, b);
  assert.ok(Lines);
  // (drawing with you is time together: they draw, you're with them, for as long as you choose. Every drawing takes three quarters of an
  // hour; a short session gets it on, and with you there they come on twice as fast; the session over, they hold it up, however far it's got)
  const W = ready(5), WA = World.art(W), w0 = WA.skill;
  assert.ok(World.suggest(W, 'drawing', t, { agreed: true, together: true }).ok); const wid = WA.wip.id;
  assert.ok(WA.wip.need >= 20 && WA.wip.need <= 80, `about three quarters of an hour: ${WA.wip.need}`); WA.wip.need = 45;     // (held at 45 from here, to follow it)
  assert.ok(World.focusStart(W, 25, t).ok);
  const halfway = World.drawingToShow(W); assert.equal(halfway.mode, 'wip'); assert.ok(Math.abs(halfway.progress) < 0.01, 'nothing yet');
  World.advance(W, t + 10 * MIN, { present: true }); assert.ok(Math.abs(World.drawingToShow(W).progress - 10 / 45) < 0.05, 'it shows as it goes');
  const e1 = World.advance(W, t + 26 * MIN, { present: true }).find(e => e.type === 'focus');
  assert.ok(e1 && e1.how === 'done' && e1.drawing === wid && !e1.more, 'done: the sitting with it, and theirs to show you');
  assert.ok(!W.pastime, 'pencils down'); assert.ok(WA.wip.mins >= 20 && WA.wip.mins <= 28, `a sitting’s worth, at their pace: ${WA.wip.mins}`);
  assert.ok(WA.skill - w0 > 2 * 0.0005 * 24, 'twice as fast with you');
  const s1 = World.drawingToShow(W, wid); assert.equal(s1.mode, 'wip'); assert.ok(s1.progress > 0.45 && s1.progress < 0.65);
  assert.ok(World.drawingShown(W, wid, 'praise', t + 27 * MIN).ok);
  // (another session, longer than it needs: done partway, they carry on at it to the end, and it's finished then)
  const t2 = t + 2 * HOUR; World.suggest(W, 'drawing', t2, { agreed: true, together: true }); assert.equal(WA.wip.id, wid, 'the same one, carried on');
  World.focusStart(W, 45, t2); World.advance(W, t2 + 30 * MIN, { present: true });
  assert.equal(World.drawingToShow(W).progress, 1, 'done but for the touching up'); assert.ok(WA.wip, 'still at it, though');
  const e2 = World.advance(W, t2 + 46 * MIN, { present: true }).find(e => e.type === 'focus');
  assert.equal(e2.drawing, wid); assert.ok(!WA.wip, 'finished, at the end of the session');
  const done = World.drawingToShow(W, wid); assert.notEqual(done.mode, 'wip'); assert.ok(done.d.mins >= 60, `the whole session went into it: ${done.d.mins}`);
  assert.ok(World.drawingShown(W, wid, 'thanks', t2 + HOUR).ok); assert.equal(World.drawingToShow(W, wid), null, 'shown, it’s done with');
  // (stopped early, they show you how far it got; you gone, they carry on to the end and bring it you then)
  const X = ready(8); World.suggest(X, 'drawing', t, { agreed: true, together: true }); World.focusStart(X, 45, t); const xid = World.art(X).wip.id, x0 = World.art(X).wip.mins;
  const xe = World.focusLeave(X, t + 15 * MIN, null, true); assert.equal(xe.drawing, xid);
  const xd = (World.art(X).wip ? World.art(X).wip : World.art(X).list[0]).mins - x0; assert.ok(xd > 0 && xd < 20, `a quarter of an hour’s worth: ${xd}`);
  const L = ready(9); World.suggest(L, 'drawing', t, { agreed: true, together: true }); World.focusStart(L, 45, t); const lid = World.art(L).wip.id;
  const le = World.focusLeave(L, t + 15 * MIN, t + 15 * MIN); assert.ok(!le.drawing && L.pastime && L.pastime.what === 'drawing', 'left to it');
  World.advance(L, t + 50 * MIN, { present: false }); assert.ok(L.pending.some(x => x.kind === 'drawing' && x.drawing === lid), 'brought you at the end');
  // (a sitting of their own lasts as long, and at the end of it they bring it you the same: how far it's got, or finished, proud or not)
  const O = ready(6), OA = World.art(O); assert.ok(World.suggest(O, 'drawing', t, { agreed: true }).ok);
  const olen = O.pastime.until - O.pastime.since; assert.ok(olen >= 30 * MIN && olen <= 60 * MIN, 'about as long as a drawing takes');
  const oid = OA.wip.id, ev = World.advance(O, t + olen + 5 * MIN, { present: true });
  assert.ok(!O.pastime || O.pastime.what !== 'drawing', 'done at the table');
  const op = O.pending.find(x => x.kind === 'drawing'); assert.ok(op && op.drawing === oid && op.text, 'brought to show you');
  assert.ok(ev.some(e => (e.type === 'drawingBrought' && e.id === oid) || (e.type === 'drawingDone' && e.id === oid && (e.proud || e.shown))));
  const os = World.drawingToShow(O); assert.equal(os.d.id, oid); assert.equal(os.text, op.text);
  if (OA.wip) { assert.equal(os.mode, 'wip'); assert.ok(os.progress > 0.3 && os.progress < 1, 'three quarters of an hour on it'); }
  assert.ok(World.drawingShown(O, oid, 'praise', t + olen + 10 * MIN).ok); assert.ok(!O.pending.some(x => x.kind === 'drawing'));
  // (how long one takes: the subject, quicker the better they are, a little luck; and their mood, sitting to sitting)
  const needs = (skill, subject) => { const out = []; for (let k = 0; k < 30; k++) { const Z = ready(100 + k); World.art(Z).skill = skill; World.force(Z, 'pastime', { what: 'drawing', mins: 5 }); const z = World.art(Z).wip; if (!subject || z.subject === subject) out.push(z.need); } return out; };
  const avg = xs => xs.reduce((a, b) => a + b, 0) / xs.length, raw = needs(0.15), good = needs(0.9);
  assert.ok(new Set(raw).size > 5, 'not all the same'); assert.ok(avg(good) < avg(raw) - 8, `quicker as they get better: ${avg(raw).toFixed(0)} → ${avg(good).toFixed(0)}`);
  const paced = low => { const Z = ready(11); for (const k in Z.needs) Z.needs[k] = low ? 0.15 : 0.9; World.suggest(Z, 'drawing', t, { agreed: true }); const z = World.art(Z).wip; z.need = 500; World.force(Z, 'pastime', { what: null }, t + 30 * MIN); return z.mins; };
  assert.ok(paced(true) < paced(false), 'low, they get on slower');
  // (stopped before they're done (fed, here), it waits: nothing brought)
  const I = ready(7); World.suggest(I, 'drawing', t, { agreed: true }); World.care(I, 'meal', t + 20 * MIN, { food: 'toast' });
  assert.ok(!I.pending.some(x => x.kind === 'drawing' && World.art(I).wip && x.drawing === World.art(I).wip.id), 'a sitting cut short isn’t brought');
});

test('the jigsaw with you: sixteen pieces, turns, done; a piece hidden in fun or in earnest: caught, owned up to, or played dumb about, then their hands, or let go and found later', () => {
  const Puzzle = require('../js/puzzle.js'), t = T0 + 9 * HOUR;
  const ready = (seed, mode) => { const S = make({}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.6; if (mode) World.force(S, 'puzzle', { mode }); return S; };
  const play = (S, catchIt) => {
    const r = World.puzzleStart(S, S.clock.t, { joined: true }); assert.ok(r.ok, r.reason); assert.ok(S.puzzle && S.pastime.what === 'puzzle' && S.pastime.at === 'table');
    const G = Puzzle.create(r.game); assert.equal(G.pile.length, 15, 'sixteen, one in');
    while (!G.over) { if (G.next === 'you') { if (catchIt && G.window && G.window.hid) Puzzle.accuse(G); const p = G.pile[0]; assert.equal(Puzzle.place(G, p, (p + 1) % 16).ok, false, 'not there'); Puzzle.place(G, p, p); } else Puzzle.theirs(G); }
    return Object.assign(Puzzle.result(G), { picture: r.game.picture });
  };
  const PF = S => S.breaches.filter(b => b.type === 'playfair'), lies = S => S.breaches.filter(b => b.type === 'honesty');
  // (fair: done, the picture whole, and it was a game with you)
  const F = ready(1, 'fair'), f0 = F.needs.fun, fr = play(F), fo = World.puzzleEnd(F, fr, t + 3 * World.MIN);
  assert.ok(fo.finished && fo.whole && !fo.gap && !fo.breach); assert.ok(F.needs.fun > f0); assert.ok(!F.puzzle && !F.pastime, 'off the table');
  assert.ok(fo.lines.some(l => l.key === 'puzzle_done')); assert.equal(F.games.puzzle.done, 1);
  const again = World.puzzleStart(F, t + 10 * World.MIN, { joined: true }); assert.notEqual(again.game.picture, fr.picture, 'a different picture next time');
  // (in fun, caught at it: cheek to answer, after, as Snap's)
  const C = ready(2, 'playful'), cr = play(C, true); assert.ok(cr.hidden && cr.hidden.caught && cr.gap == null);
  const co = World.puzzleEnd(C, cr, t + 3 * World.MIN), cp = C.pending.find(p => p.id === co.brat);
  assert.ok(cp && cp.playful && cp.act === 'hide' && cp.text); assert.equal(PF(C).length, 1); assert.ok(PF(C)[0].playful && PF(C)[0].how === 'caught');
  // (in fun, not caught: a gap; they own up and put it in, or play dumb: their hands show it, or let go, it turns up)
  const seen = { own: 0, hands: 0, let: 0 };
  for (let seed = 10; seed < 40 && (seen.own < 1 || seen.hands < 1 || seen.let < 1); seed++) {
    const P = ready(seed, 'playful'), pr = play(P); assert.ok(pr.gap != null, 'a gap');
    const po = World.puzzleEnd(P, pr, t + 3 * World.MIN); assert.ok(po.gap);
    if (po.gap.own) { seen.own++; assert.ok(po.whole && po.brat); assert.equal(PF(P)[0].how, 'confessed'); continue; }
    assert.ok(po.gap.text && !po.brat && !PF(P).length, 'playing dumb: nothing yet');
    if (seen.hands <= seen.let) { seen.hands++; const h = World.puzzleGap(P, 'hands', t + 4 * World.MIN); assert.ok(h.whole && h.brat); assert.equal(PF(P)[0].how, 'caught'); assert.equal(lies(P).length, 0, 'in fun, playing dumb’s no lie'); }
    else {
      seen.let++; const l = World.puzzleGap(P, 'let', t + 4 * World.MIN); assert.ok(l.text && !l.whole);
      const e = P.evidence.find(x => x.kind === 'piece'); assert.ok(e && !e.found); assert.equal(PF(P)[0].status, 'unknown');
      const found = World.find(P, e.id, t + HOUR); assert.ok(found.known && !found.lie); assert.equal(PF(P)[0].status, 'known');
    }
  }
  assert.ok(seen.own && seen.hands && seen.let, JSON.stringify(seen));
  // (in earnest: caught at it, a breach in full; playing dumb then shown up, a lie as well; let go, and found, the lie shows then)
  const M = ready(3, 'malicious'), mr = play(M, true), mo = World.puzzleEnd(M, mr, t + 3 * World.MIN);
  assert.ok(mo.mean && !mo.brat); assert.ok(PF(M)[0].deliberate && PF(M)[0].how === 'caught');
  const mean = { hands: 0, let: 0 };
  for (let seed = 50; seed < 90 && (mean.hands < 1 || mean.let < 1); seed++) {
    const Q = ready(seed, 'malicious'), qr = play(Q), qo = World.puzzleEnd(Q, qr, t + 3 * World.MIN);
    if (qo.gap.own) { assert.ok(qo.mean && PF(Q)[0].how === 'owned' && PF(Q)[0].deliberate); continue; }
    if (!mean.hands) { mean.hands++; const h = World.puzzleGap(Q, 'hands', t + 4 * World.MIN); assert.ok(h.mean && h.lie); assert.equal(lies(Q).length, 1, 'and a lie'); }
    else { mean.let++; World.puzzleGap(Q, 'let', t + 4 * World.MIN); const e = Q.evidence.find(x => x.kind === 'piece'); assert.equal(lies(Q).length, 0); const found = World.find(Q, e.id, t + HOUR); assert.ok(found.known && found.lie, 'found: what they did, and that they lied'); }
  }
  assert.ok(mean.hands && mean.let);
  // (stopped partway: some of a game with you, and nothing raised)
  const U = ready(4, 'playful'), ur = World.puzzleStart(U, t, { joined: true }), UG = Puzzle.create(ur.game);
  for (let i = 0; i < 4; i++) { if (UG.next === 'you') Puzzle.place(UG, UG.pile[0], UG.pile[0]); else Puzzle.theirs(UG); }
  const uo = World.puzzleEnd(U, Object.assign(Puzzle.result(UG), { picture: ur.game.picture }), t + World.MIN); assert.ok(!uo.finished && !uo.gap && !uo.brat && uo.share > 0 && uo.share < 1);
});

test('the race game with you: plain or house rules, asked for or kept plain; forfeits owed and settled (swats as play, let off, a cuddle); miscounting in fun or in earnest; left partway', () => {
  const Race = require('../js/race.js'), t = T0 + 9 * HOUR;
  const WARMREL = { comfort: 0.8, submission: 0.7, desire: 0.9, defiance: 0.05, resentment: 0 };
  const ready = (seed, mode, o) => { const S = make({}, seed); Object.assign(S.rel, WARMREL); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.7; if (mode) World.force(S, 'race', { mode, ask: o && o.ask }); return S; };
  const play = (G, callIt) => { let k = 0; while (!G.over && k++ < 400) { const r = Race.roll(G); if (callIt && r && r.cheat) Race.accuse(G); } return Race.result(G); };
  const PF = S => S.breaches.filter(b => b.type === 'playfair');
  // (plain: a game with you, and nothing owed)
  const A = ready(1, 'fair'), ar = World.raceStart(A, t, { joined: true }); assert.ok(ar.ok && ar.game && A.race, ar.reason);
  assert.equal(World.raceRules(A, 'plain', t).rules, 'plain');
  const AG = Race.create(Object.assign({ rules: 'plain' }, ar.game)), f0 = A.needs.fun, ao = World.raceEnd(A, play(AG), t + 3 * World.MIN);
  assert.ok(ao.finished && ao.lines.length && !ao.owed && !ao.breach); assert.ok(A.needs.fun > f0); assert.ok(!A.race && !A.raceOwed);
  assert.equal(A.games.race.played, 1);
  // (house rules, asked for by them; swats owed, given as play: marks, no verdict, nothing on the list; their word stops it, and that's all)
  const H = ready(2, 'fair', { ask: true }), hr = World.raceStart(H, t, { joined: true }); assert.ok(hr.ask && hr.game.swats);
  const hx = World.raceRules(H, 'house', t); assert.equal(hx.rules, 'house'); assert.ok(hx.text);
  let HG, hres;
  for (let seed = hr.game.seed; ; seed++) { HG = Race.create(Object.assign({}, hr.game, { seed, rules: 'house' })); hres = play(HG); if (hres.owed.swats > 0) break; }
  const ho = World.raceEnd(H, hres, t + 3 * World.MIN); assert.ok(ho.owed && ho.owed.swats === hres.owed.swats && H.raceOwed);
  const sc = World.raceSettle(H, 'swats', t + 4 * World.MIN); assert.ok(sc.ok && sc.n === hres.owed.swats && H.scene && H.scene.kind === 'forfeit');
  const before = H.breaches.length, sw = World.raceSwatted(H, { outcome: 'done', hits: sc.n, peak: 0.4, marks: { cheek: 0.4 } }, t + 6 * World.MIN);
  assert.ok(!sw.word && !sw.tooHard && sw.text); assert.ok(!H.scene && H.marks.cheek > 0); assert.equal(H.breaches.length, before, 'play: nothing on the list');
  assert.ok(!H.pending.some(p => p.kind === 'aftercare'), 'and no verdict to answer for');
  // (marked and sore, they'd rather keep it plain next time: and that's that)
  const hy = World.raceStart(H, t + 20 * World.MIN, { joined: true }); assert.equal(hy.plain, 'sore'); assert.ok(!hy.ask);
  const hz = World.raceRules(H, 'house', t + 20 * World.MIN); assert.equal(hz.rules, 'plain'); assert.equal(hz.declined, 'sore'); assert.ok(hz.text);
  World.raceEnd(H, { finished: false, turns: 2, cheats: [] }, t + 21 * World.MIN);
  // (their word, in a forfeit: it stopped; and a day of plain)
  const W = ready(3, 'fair'), wr = World.raceStart(W, t, { joined: true }); World.raceRules(W, 'house', t);
  W.race.rules = 'house'; World.raceEnd(W, { finished: true, winner: 'you', mode: 'fair', rules: 'house', cheats: [], owed: { swats: 3, cuddle: 5 }, turns: 20 }, t + 3 * World.MIN);
  assert.ok(World.raceSettle(W, 'swats', t + 4 * World.MIN).ok);
  const ww = World.raceSwatted(W, { outcome: 'word', hits: 1, peak: 0.2, marks: {} }, t + 5 * World.MIN); assert.ok(ww.word && !W.scene);
  assert.ok(W.raceOwed && W.raceOwed.cuddle === 5, 'your cuddle’s still owed');
  // (paid cuddled up: five minutes, and it's paid; nothing more owed)
  W.activity = { kind: 'idle', since: W.clock.t }; W.pastime = null;
  const cu = World.cuddleStart(W, t + 6 * World.MIN, { owed: true }); assert.ok(cu.ok && cu.text && cu.owed && cu.owed.mins === 5 && !W.raceOwed && W.cuddle.from === 'race');
  const paid = World.advance(W, t + 12 * World.MIN, { present: true }).find(e => e.type === 'cuddlePaid'); assert.ok(paid && paid.text && W.cuddle.owed.paid);
  const ce = World.cuddleEnd(W, t + 13 * World.MIN); assert.ok(ce.ok && !ce.short && ce.owed);
  assert.equal(World.raceStart(W, t + 30 * World.MIN, { joined: true }).plain, 'word'); World.raceEnd(W, { finished: false, turns: 0, cheats: [] }, t + 31 * World.MIN);
  // (let off: nothing given; and swats aren't on offer where their terms don't allow a spanking)
  const L = ready(4, 'fair'); World.raceStart(L, t, { joined: true }); World.raceRules(L, 'house', t);
  World.raceEnd(L, { finished: true, winner: 'them', mode: 'fair', rules: 'house', cheats: [], owed: { swats: 5 }, turns: 20 }, t + 3 * World.MIN);
  const lo = World.raceSettle(L, 'letOff', t + 4 * World.MIN); assert.ok(lo.text && !L.raceOwed && !L.marks.cheek);
  const N = ready(5, 'fair'); N.sub.limits.consequences = N.sub.limits.consequences.filter(k => k !== 'spanking');
  const nr = World.raceStart(N, t, { joined: true }); assert.equal(nr.game.swats, false);
  const NG = Race.create(Object.assign({}, nr.game, { rules: 'house' })); assert.equal(play(NG).owed.swats, 0, 'no swats in their deck');
  // (miscounting in fun: one breach, cheek to answer; in earnest and caught, a breach in full)
  const P = ready(6, 'playful'), pr = World.raceStart(P, t, { joined: true }); World.raceRules(P, 'plain', t);
  let PG, pres; for (let seed = pr.game.seed; ; seed++) { PG = Race.create(Object.assign({}, pr.game, { seed, rules: 'plain' })); pres = play(PG, true); if (pres.cheats.length) break; }
  const po = World.raceEnd(P, pres, t + 3 * World.MIN), pp = P.pending.find(x => x.id === po.brat);
  assert.ok(pp && pp.playful && pp.act === 'miscount' && pp.text); assert.equal(PF(P).length, 1); assert.ok(PF(P)[0].playful);
  const M = ready(7, 'malicious'), mr = World.raceStart(M, t, { joined: true }); World.raceRules(M, 'plain', t);
  let MG, mres; for (let seed = mr.game.seed; ; seed++) { MG = Race.create(Object.assign({}, mr.game, { seed, rules: 'plain' })); mres = play(MG, true); if (mres.cheats.some(c => c.caught)) break; }
  const mo = World.raceEnd(M, mres, t + 3 * World.MIN); assert.ok(mo.mean && !mo.brat && PF(M)[0].deliberate);
  // (Count! on a fair move: you were wrong; caught, back to where the die put them)
  const G2 = Race.create({ seed: 9, mode: 'fair' }); Race.roll(G2); assert.ok(Race.accuse(G2).none, 'nothing of theirs to call'); Race.roll(G2);
  const a2 = Race.accuse(G2); assert.ok(a2.caught === false && !a2.none); assert.equal(G2.wrong, 1, 'a fair move called: wrong');
  // (the app closed mid-game: ended where it was, nothing owed)
  const U = ready(8, 'fair'); World.raceStart(U, t, { joined: true }); World.raceRules(U, 'house', t); U.race.turns = 8;
  World.advance(U, t + 2 * HOUR, { present: false }); assert.ok(!U.race && !U.raceOwed);
});

test('another game before settling up: they ask, or you do; what’s owed carries over and is settled after the last; not tired, and not all night', () => {
  const Race = require('../js/race.js'), t = T0 + 9 * HOUR;
  const WARMREL = { comfort: 0.85, submission: 0.75, desire: 0.95, defiance: 0.05, resentment: 0 };
  const ready = seed => { const S = make({}, seed); Object.assign(S.rel, WARMREL); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.8; World.force(S, 'race', { mode: 'fair' }); return S; };
  const play = G => { let k = 0; while (!G.over && k++ < 400) Race.roll(G); return Race.result(G); };
  const S = ready(1), r = World.raceStart(S, t, { joined: true }); World.raceRules(S, 'house', t);
  const o1 = World.raceEnd(S, { finished: true, winner: 'you', mode: 'fair', rules: 'house', cheats: [], owed: { swats: 3, cuddle: 5 }, turns: 20 }, t + 20 * World.MIN);
  assert.ok(o1.canAgain && S.raceOwed.swats === 3); assert.deepEqual([o1.series.games, o1.series.you, o1.series.them], [1, 1, 0]);
  // (you ask: the same rules, and the game starts owing what's owed)
  const a = World.raceAgain(S, t + 21 * World.MIN, {}); assert.ok(a.ok && a.text && S.race, a.reason); assert.equal(a.game.rules, 'house');
  assert.deepEqual(a.game.owed, { swats: 3, bare: false, implement: null, arm: false, corner: 0, cuddle: 5, kisses: 0, praise: false, credit: 0 }); assert.equal(a.game.series.games, 1);
  const G = Race.create(a.game); assert.equal(G.owed.swats, 3, 'carried over'); assert.equal(G.owed.cuddle, 5);
  const res = play(G); assert.ok(res.owed.swats >= 3);
  const o2 = World.raceEnd(S, res, t + 40 * World.MIN); assert.equal(S.raceOwed.swats, res.owed.swats, 'all of it, to settle once'); assert.equal(o2.series.games, 2);
  const sc = World.raceSettle(S, 'swats', t + 41 * World.MIN); assert.equal(sc.n, res.owed.swats);
  World.raceSwatted(S, { outcome: 'done', hits: sc.n, peak: 0.3, marks: {} }, t + 45 * World.MIN);
  // (they ask, now and then: winning, losing, one each; and asked and turned down, they mind a little)
  let asked = 0;
  for (let seed = 10; seed < 40; seed++) {
    const P = ready(seed); P.sub.traits.playful = 0.8; World.raceStart(P, t, { joined: true }); World.raceRules(P, 'plain', t);
    const po = World.raceEnd(P, { finished: true, winner: seed % 2 ? 'you' : 'them', mode: 'fair', rules: 'plain', cheats: [], owed: { swats: 0 }, turns: 20 }, t + 20 * World.MIN);
    if (po.askAgain) { asked++; assert.ok(po.lines.some(l => /^race_again/.test(l.key))); if (asked === 1) { const f = P.needs.attention, n = World.raceAgain(P, t + 21 * World.MIN, { no: true }); assert.ok(!n.ok && n.text && !P.race); assert.ok(P.needs.attention < f); } }
  }
  assert.ok(asked >= 3 && asked < 30, 'sometimes: ' + asked);
  // (tired, or near bed: not another, and that isn't naughty; and not more than five)
  const T = ready(2); World.raceStart(T, t, { joined: true }); World.raceRules(T, 'plain', t);
  T.needs.rest = 0.2; const to = World.raceEnd(T, { finished: true, winner: 'you', mode: 'fair', rules: 'plain', cheats: [], owed: { swats: 0 }, turns: 20 }, t + 20 * World.MIN);
  assert.ok(!to.canAgain); const nb = T.breaches.length, tn = World.raceAgain(T, t + 21 * World.MIN, {}); assert.equal(tn.reason, 'tired'); assert.ok(tn.text); assert.equal(T.breaches.length, nb, 'not naughty');
  const F = ready(3); World.raceStart(F, t, { joined: true }); World.raceRules(F, 'plain', t);
  let fo; for (let i = 0; i < 5; i++) { if (i) assert.ok(World.raceAgain(F, t + (20 * i + 1) * World.MIN, {}).ok, 'game ' + (i + 1)); fo = World.raceEnd(F, { finished: true, winner: 'them', mode: 'fair', rules: 'plain', cheats: [], owed: { swats: 0 }, turns: 20 }, t + 20 * (i + 1) * World.MIN); }
  assert.ok(!fo.canAgain, 'five’s enough'); assert.equal(World.raceAgain(F, t + 120 * World.MIN, {}).reason, 'enough');
});

test('forfeit swats: as many as the die said; how they take it (playful, wanting more, or sour, with attitude) and what calling it does', () => {
  const Race = require('../js/race.js'), Rules = require('../js/rules.js'), t = T0 + 9 * HOUR;
  // (the die: a forfeit's swats are the roll that landed them there)
  let seen = 0;
  for (let seed = 1; seed < 400 && seen < 6; seed++) {
    const G = Race.create({ seed, mode: 'fair', rules: 'house', swats: true });
    while (!G.over) { const r = Race.roll(G); if (r && r.forfeit && r.forfeit.kind === 'swats' && r.who === 'them' && !r.cheat) { seen++; assert.equal(r.forfeit.n, r.roll, 'the roll decides'); } }
  }
  assert.ok(seen >= 3, 'some swats drawn');
  const WARMREL = { comfort: 0.85, submission: 0.75, desire: 0.95, defiance: 0.05, resentment: 0 };
  const owed = (seed, rel, needs, o) => {
    const S = make({}, seed); Object.assign(S.rel, rel); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0;
    for (const k in S.needs) S.needs[k] = needs; World.force(S, 'race', { mode: (o && o.mode) || 'fair' }); World.raceStart(S, t, { joined: true }); S.race.rules = 'house';
    World.raceEnd(S, { finished: true, winner: (o && o.winner) || 'them', mode: (o && o.mode) || 'fair', rules: 'house', cheats: [], owed: { swats: 4, cuddle: 5 }, turns: 20 }, t + 3 * World.MIN);
    return S;
  };
  // (warm, fond and playful: some want more, and "forget" a count; none of them sour)
  let more = 0;
  for (let seed = 1; seed < 30; seed++) {
    const S = owed(seed, WARMREL, 0.8); S.sub.traits.playful = 0.9;
    const sc = World.raceSettle(S, 'swats', t + 4 * World.MIN); assert.ok(sc.ok && sc.n === 4); assert.equal(sc.attitude, 0, 'warm: no attitude');
    if (sc.more) more++;
    World.raceSwatted(S, { outcome: 'done', hits: 4, peak: 0.3, marks: {} }, t + 5 * World.MIN);
  }
  assert.ok(more > 3, 'some want more: ' + more);
  // (a count missed and called out: one more, as they wanted, and they grin; missed and let go: they noticed you didn't)
  const M = owed(40, WARMREL, 0.8); World.raceSettle(M, 'swats', t + 4 * World.MIN);
  const f0 = M.needs.fun, mw = World.raceSwatted(M, { outcome: 'done', hits: 5, peak: 0.3, marks: {}, forfeit: { counted: 4, total: 5, extra: 1, forgot: 1, missed: 0, attitude: 0, called: false } }, t + 5 * World.MIN);
  assert.ok(mw.more && mw.text && !mw.called); assert.ok(M.needs.fun > f0);
  const U = owed(41, WARMREL, 0.8); World.raceSettle(U, 'swats', t + 4 * World.MIN);
  const uw = World.raceSwatted(U, { outcome: 'done', hits: 4, peak: 0.3, marks: {}, forfeit: { counted: 4, total: 4, extra: 0, forgot: 1, missed: 1, attitude: 0, called: false } }, t + 5 * World.MIN);
  assert.ok(uw.unnoticed && !uw.more);
  // (sour: resentful and flat, they'd keep it plain; hoping a spanking will set them right (short of structure), house rules all the same)
  const SOURREL = { comfort: 0.6, submission: 0.5, desire: 0.8, defiance: 0.5, resentment: 0.3 };
  const P = make({}, 50); Object.assign(P.rel, SOURREL); World.advance(P, t, { present: true }); P.activity = { kind: 'idle', since: t }; P.pastime = null; P.flags.sulkUntil = 0; for (const k in P.needs) P.needs[k] = 0.8;
  const pr = World.raceStart(P, t, { joined: true }); assert.equal(pr.plain, 'sour'); assert.equal(World.raceRules(P, 'house', t).declined, 'sour');
  World.raceEnd(P, { finished: false, turns: 0, cheats: [] }, t + World.MIN);
  P.needs.structure = 0.3; const ph = World.raceStart(P, t + 10 * World.MIN, { joined: true }); assert.ok(!ph.plain, 'hoping it’ll help'); assert.equal(World.raceRules(P, 'house', t + 10 * World.MIN).rules, 'house');
  World.raceEnd(P, { finished: false, turns: 0, cheats: [] }, t + 11 * World.MIN);
  // (sour, having lost: attitude, often enough to call)
  let tipped = 0;
  for (let seed = 60; seed < 90; seed++) {
    const S = owed(seed, SOURREL, 0.8, { winner: 'you' }); S.needs.structure = 0.3;
    const sc = World.raceSettle(S, 'swats', t + 4 * World.MIN); assert.ok(sc.ok); assert.equal(sc.more, 0, 'sour: no bids for more');
    if (sc.attitude >= 2) tipped++;
    World.raceSwatted(S, { outcome: 'done', hits: 4, peak: 0.3, marks: {} }, t + 5 * World.MIN);
  }
  assert.ok(tipped > 5, 'sour and lost: attitude worth calling, often: ' + tipped);
  // (attitude let go: they got away with it, a little; called: the forfeit's off, what's owed with it, and a rule broken, answered for there and
  // then by what it went on to be, a real correction: its verdict, and aftercare)
  const G = owed(91, SOURREL, 0.8, { winner: 'you' }); G.needs.structure = 0.3; World.raceSettle(G, 'swats', t + 4 * World.MIN);
  const d0 = G.rel.defiance, gw = World.raceSwatted(G, { outcome: 'done', hits: 4, peak: 0.3, marks: {}, forfeit: { counted: 4, total: 4, extra: 0, forgot: 0, missed: 1, attitude: 2, called: false } }, t + 5 * World.MIN);
  assert.ok(gw.sour && !gw.called && !gw.breach); assert.ok(G.rel.defiance > d0);
  const C = owed(92, SOURREL, 0.8, { winner: 'you' }); C.needs.structure = 0.3; C.rules = C.rules.filter(r => r.type !== 'manners'); World.raceSettle(C, 'swats', t + 4 * World.MIN);
  const done = o => Object.assign({ outcome: 'done', hits: 30, peak: 0.9, marks: {}, defiance: { from: 0.5, to: 0.1 }, compliance: 0.1, resentment: 0, implements: ['hand'], moves: [] }, o);
  const cw = World.raceSwatted(C, done({ called: true, forfeit: { counted: 1, total: 4, extra: 0, forgot: 0, missed: 0, attitude: 2, called: true } }), t + 9 * World.MIN);
  assert.ok(cw.called && cw.breach && cw.verdict && cw.aftercare); assert.ok(!C.raceOwed, 'the forfeit’s off, and the cuddle with it'); assert.ok(!C.scene);
  const b = C.breaches.find(x => x.id === cw.breach); assert.ok(b && b.status === 'dealt' && b.forfeit && b.deliberate); assert.equal(b.type, 'playfair', 'no back-talk rule: playing fair');
  assert.ok(C.pending.some(x => x.id === cw.aftercare), 'aftercare, as any correction');
  const K = owed(93, SOURREL, 0.8, { winner: 'you' }); if (!K.rules.some(r => r.type === 'manners')) K.rules.push(Rules.make('manners', {})); World.raceSettle(K, 'swats', t + 4 * World.MIN);
  const kw = World.raceSwatted(K, done({ forfeit: { counted: 1, total: 4, attitude: 2, called: true } }), t + 9 * World.MIN);
  assert.equal(K.breaches.find(x => x.id === kw.breach).type, 'manners', 'with no back-talk among the rules: that one');
});

test('bratting in fun, answered later: it’s owed a day, and they know it’s coming; come back to it and you meant it; let it lapse, a let-down', () => {
  const FOND = { comfort: 0.85, submission: 0.75, desire: 0.95, defiance: 0.05, resentment: 0 };
  const ready = seed => { const S = make({ rules: [{ type: 'manners' }] }, seed); Object.assign(S.rel, FOND); World.advance(S, T0 + HOUR, { present: true }); World.force(S, 'brat', { act: 'sass', playful: true }, S.clock.t); return S; };
  const S = ready(1), t = S.clock.t, p = S.pending.find(x => x.kind === 'brat');
  assert.ok(p && p.playful);
  const r = World.handleBrat(S, p.id, 'later', t); assert.ok(r.later && r.text && r.breach);
  assert.equal(World.handleBrat(S, p.id, 'later', t), null, 'once only');
  World.advance(S, t + 3 * HOUR, { present: true });
  assert.ok(S.pending.some(x => x.id === p.id), 'still owed, hours on (not ignored after the hour)');
  assert.equal(S.breaches.find(b => b.id === r.breach).status, 'known', 'and what it broke is still on the list');
  const c0 = S.rel.comfort, f = World.handleBrat(S, p.id, 'firm', t + 3 * HOUR);
  assert.ok(f.followed && f.right); assert.ok(!S.pending.some(x => x.id === p.id)); assert.ok(S.rel.comfort > c0 - 0.001);
  // (never come back to: a day on, it lapses, a let-down, and what it broke slides)
  const L = ready(2), q = L.pending.find(x => x.kind === 'brat'); World.handleBrat(L, q.id, 'later', L.clock.t);
  const ev = World.advance(L, L.clock.t + 25 * HOUR, { present: false });
  assert.ok(ev.some(e => e.type === 'laterLapsed' && e.text)); assert.ok(!L.pending.some(x => x.id === q.id));
  assert.ok(L.memory.log.some(e => e.type === 'laterLapsed'));
  // (in earnest, there's no later)
  const E = make({}, 3); World.advance(E, T0 + HOUR, { present: true }); World.force(E, 'brat', { act: 'sass' }, E.clock.t);
  const x = E.pending.find(v => v.kind === 'brat'); assert.equal(World.handleBrat(E, x.id, 'later', E.clock.t), null);
});

test('Snap: a game with you; left unfinished, half the attention; a cheat in fun is one breach, answered now or later; in earnest, caught, a breach in full', () => {
  const Snap = require('../js/snap.js'), Discipline = require('../js/discipline.js'), Rules = require('../js/rules.js'), t = T0 + 9 * HOUR;
  const ready = (seed, o) => { const S = make({}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; S.flags.suggestNo = null; for (const k in S.needs) S.needs[k] = 0.6; Object.assign(S.rel, o || {}); return S; };
  // (you: quick on real ones, and you call out a cheat when you see it, or not)
  const play = (S, g, o) => {
    const G = Snap.create(g); o = o || {};
    while (!G.over && (o.stop == null || G.turns < o.stop)) {
      const f = Snap.flip(G); if (!f) break;
      if (G.race) Snap.claim(G, G.race.real && G.race.them > 420 && !o.hold ? 'you' : 'them');
      if (f.who === 'them' && f.cheat && o.call) Snap.accuse(G);
      World.snapProgress(S, Snap.result(G));
    }
    return Snap.result(G);
  };
  // (a whole game: play, and they're at the table with you while it lasts)
  const S = ready(1), go = World.snapStart(S, t); assert.ok(go.ok && go.game && go.text); assert.equal(S.pastime.what, 'cards'); assert.ok(S.snap);
  const a0 = S.needs.attention, f0 = S.needs.fun, res = play(S, go.game), out = World.snapEnd(S, res, t + 4 * 60e3);
  assert.ok(out.finished && out.lines.length, 'something said about how it went'); assert.equal(S.snap, null); assert.equal(S.pastime, null);
  const fullAtt = S.needs.attention - a0; assert.ok(fullAtt > 0.1 && S.needs.fun > f0);
  assert.equal(S.games.snap.played, 1);
  // (left halfway, by closing the app: half the attention)
  const H = ready(1), gh = World.snapStart(H, t); const a1 = H.needs.attention; play(H, gh.game, { stop: 12 });
  const ev = World.advance(H, t + 60e3, { present: false }), e = ev.find(x => x.type === 'snap');
  assert.ok(e && !e.finished); assert.equal(H.snap, null);
  assert.ok(Math.abs((H.needs.attention - a1) - fullAtt / 2) < 0.05, `about half: ${(H.needs.attention - a1).toFixed(3)} of ${fullAtt.toFixed(3)}`);
  // (in fun, caught: one breach, in fun, and bratting in fun to answer: later's allowed)
  const P = ready(2); P.flags.snapForce = 'playful'; const gp = World.snapStart(P, t); assert.equal(gp.game.mode, 'playful');
  const rp = play(P, gp.game, { call: true }); assert.ok(rp.cheats.length >= 1 && rp.cheats.every(c => c.caught));
  const op = World.snapEnd(P, rp, t + 5 * 60e3); assert.ok(op.brat && op.breach);
  const bp = P.breaches.filter(b => b.rule === 'playfair'); assert.equal(bp.length, 1, 'one, whatever the count'); assert.ok(bp[0].playful && bp[0].status === 'known');
  assert.ok(Discipline.severity(bp[0], Rules.PLAYFAIR, {}) < Discipline.severity({ deliberate: true }, Rules.PLAYFAIR, {}));
  assert.ok(World.handleBrat(P, op.brat, 'later', t + 6 * 60e3).later, 'deferred, like any cheek in fun');
  // (in fun, never caught: they own up after)
  const Q = ready(2); Q.flags.snapForce = 'playful'; const gq = World.snapStart(Q, t); const oq = World.snapEnd(Q, play(Q, gq.game), t + 5 * 60e3);
  assert.equal(Q.breaches.find(b => b.id === oq.breach).how, 'confessed');
  // (in earnest, caught: a breach in full, and denied; not caught: nothing to show for it)
  // (whether they fall behind is the deal's: the first game where they do)
  let M = null, rm = null;
  for (let seed = 3; seed < 15 && !(rm && rm.cheats.length); seed++) { M = ready(seed, { resentment: 0.6, defiance: 0.6 }); M.flags.snapForce = 'malicious'; rm = play(M, World.snapStart(M, t).game, { call: true }); }
  assert.ok(rm.cheats.length >= 1, 'behind, they cheat');
  const om = World.snapEnd(M, rm, t + 5 * 60e3); assert.ok(om.mean && om.breach && !om.brat);
  assert.ok(M.breaches.find(b => b.id === om.breach).deliberate);
  // (low: no, and it isn't naughty)
  const L = ready(4); for (const k in L.needs) L.needs[k] = 0.1; let noes = 0; const b0 = L.breaches.length;
  for (let i = 0; i < 10; i++) { L.flags.suggestNo = null; const r = World.snapStart(L, t + i * 60e3); if (!r.ok) noes++; else World.snapEnd(L, { finished: false, turns: 0 }, t + i * 60e3); }
  assert.ok(noes >= 7, `low, mostly no: ${noes}/10`); assert.equal(L.breaches.length, b0, 'saying no isn’t naughty');
});

test('asked to join them at their game: only when they’d have you; a game left open when the app closed ends on the way back in', () => {
  const S = make({}); let t = T0 + 2 * HOUR; World.tick(S, t);
  S.pastime = { what: 'cards', at: 'table', since: t, until: t + HOUR };
  assert.ok(World.joinable(S, t), 'at patience, free: they ask');
  S.flags.sulkUntil = t + HOUR; assert.ok(!World.joinable(S, t), 'sulking: they don’t'); S.flags.sulkUntil = 0;
  const r = World.snapStart(S, t, { joined: true }); assert.ok(r.ok && S.snap);
  assert.ok(!World.joinable(S, t), 'at a game with you already: nothing to join');
  // (the app closed mid-game, and back with no time gone by, as in the sandbox with the clock stopped)
  World.advance(S, t, { present: false }); assert.ok(!S.snap, 'the game left open has ended');
  S.pastime = { what: 'puzzle', at: 'table', since: t, until: t + HOUR }; S.flags.suggestNo = null;
  assert.ok(World.joinable(S, t) && World.puzzleStart(S, t, { joined: true }).ok, 'and the next one can start');
});

test('done with lines or the corner: how they come out of it follows how they are, and real attitude is back-talk', () => {
  const count = (fn, n) => { const c = {}; for (let seed = 1; seed <= n; seed++) { const m = fn(seed); c[m] = (c[m] || 0) + 1; } return c; };
  // (corner time after a spanking that reached them: sorry, mostly; sour, hardly ever)
  const afterSpanking = seed => {
    const S = make({}, seed); World.advance(S, T0 + 4 * HOUR); World.tick(S, T0 + 4 * HOUR + 1);
    const rule = S.rules.find(r => r.type === 'bedtime'); S.breaches.push({ id: 'b1', rule: rule.id, type: 'bedtime', t: S.clock.t, how: 'caught', status: 'known' });
    const { scene } = World.consequence(S, ['b1'], 'spanking', { implement: 'hand' }, S.clock.t);
    const out = World.spanked(S, Sim.spank(S, scene, 0.9, 1, Rng.create(seed)), S.clock.t);
    const p = S.pending.find(x => x.id === out.aftercare); p.mood = null;
    const c = World.followUp(S, out.aftercare, 'corner', { minutes: 10 }, S.clock.t);
    const e = World.tick(S, c.until + 1000).find(x => x.type === 'served'); assert.ok(e && e.text);
    return e.mood;
  };
  const a = count(afterSpanking, 20);
  assert.ok((a.contrite || 0) >= 12, JSON.stringify(a)); assert.ok((a.sour || 0) <= 2, JSON.stringify(a));
  // (lines on their own, resentful and defiant, with the manners rule: sour often, and each time it's the rule broken, to your face)
  const sour = seed => {
    const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] }, seed); World.advance(S, T0 + 4 * HOUR); World.tick(S, T0 + 4 * HOUR + 1);
    Object.assign(S.rel, { resentment: 0.45, defiance: 0.8, compliance: 0, submission: 0.2 });
    const r = World.consequence(S, [], 'lines', { count: 10 }, S.clock.t); if (!r.until) return 'refused';
    const e = World.tick(S, r.until + 1000).find(x => x.type === 'served');
    if (e.mood === 'sour') { const b = S.breaches.find(x => x.id === e.breach); assert.ok(b && b.status === 'known' && b.deliberate, 'back-talk, caught'); }
    else assert.ok(!e.breach);
    return e.mood;
  };
  const s = count(sour, 20);
  assert.ok((s.sour || 0) >= 10 && (s.quiet || 0) <= 2 && !s.cheeky, JSON.stringify(s));
});

test('the race board: forty-eight squares, a forfeit nearly one in three, and forfeits that say how it’s paid (bare, an implement, over the arm), two more, swaps and letting off', () => {
  const Race = require('../js/race.js');
  assert.equal(Race.N, 48);
  // (clear of the shortcuts and slips, at either end)
  const ends = new Set(Object.keys(Race.JUMPS).map(Number).concat(Object.values(Race.JUMPS)));
  assert.ok(Race.FORFEIT_AT.length >= 14 && Race.FORFEIT_AT.every(n => n > 1 && n < Race.N && !ends.has(n)));
  const play = (G, callIt) => { let k = 0; while (!G.over && k++ < 600) { const r = Race.roll(G); if (callIt && r && r.cheat) Race.accuse(G); } return G; };
  const seen = new Set(), how = { bare: 0, impl: {}, arm: 0 };
  for (let seed = 1; seed <= 60; seed++) {
    const G = play(Race.create({ seed, mode: 'fair', rules: 'house', swats: true, bare: true, implements: ['spoon', 'belt'] }));
    for (const f of G.forfeits) seen.add(f.who + ':' + f.kind);
    if (G.owed.bare) how.bare++; if (G.owed.implement) how.impl[G.owed.implement] = (how.impl[G.owed.implement] || 0) + 1;
    if (G.owed.implement === 'belt') assert.ok(G.owed.arm, 'the belt, over the arm'); if (G.owed.implement === 'spoon') assert.ok(!G.owed.arm);
  }
  for (const k of ['them:swats', 'them:extra', 'them:bare', 'them:implement', 'them:swap', 'them:miss', 'them:manners', 'you:letOff', 'you:swap', 'you:cuddle', 'you:praise']) assert.ok(seen.has(k), k);
  assert.ok(!seen.has('them:nice') && !seen.has('you:kisses'), 'nothing nice to say; no kisses where their terms have none');
  assert.ok(how.bare && how.impl.spoon && how.impl.belt);
  // (not in their terms: no bare, no implement; no spanking at all: none of it)
  for (let seed = 1; seed <= 30; seed++) {
    const P = play(Race.create({ seed, rules: 'house', swats: true, bare: false, implements: [] })); assert.ok(!P.owed.bare && !P.owed.implement);
    const Q = play(Race.create({ seed, rules: 'house', swats: false, bare: true, implements: ['belt'] }));
    assert.ok(!Q.owed.swats && !Q.owed.bare && !Q.owed.implement && !Q.forfeits.some(f => ['letOff', 'swats', 'extra'].includes(f.kind)));
  }
  // (settled: with the implement, over the arm, bare)
  const S = make({}, 3); World.advance(S, T0 + 9 * HOUR, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pending = [];
  S.sub.limits.implements = ['hand', 'belt']; S.sub.limits.consequences = Array.from(new Set(S.sub.limits.consequences.concat(['spanking'])));
  S.raceOwed = { swats: 4, bare: true, implement: 'belt', arm: true, t: S.clock.t, lost: false, mode: 'fair' };
  const sc = World.raceSettle(S, 'swats', S.clock.t + World.MIN);
  assert.ok(sc.ok); assert.equal(sc.implement, 'belt'); assert.equal(sc.position, 'arm'); assert.ok(sc.bare);
  World.raceSwatted(S, { outcome: 'done', hits: 4, peak: 0.4, marks: { cheekR: 0.3 } }, S.clock.t + 3 * World.MIN); assert.equal(S.raceOwed, null);
  // (no longer in their terms: the hand, after all)
  S.sub.limits.implements = ['hand']; S.raceOwed = { swats: 2, bare: false, implement: 'belt', arm: true, t: S.clock.t, lost: false, mode: 'fair' };
  const s2 = World.raceSettle(S, 'swats', S.clock.t + 10 * World.MIN); assert.equal(s2.implement, 'hand'); assert.equal(s2.position, 'otk');
});

test('the race’s corner, the second time they’re called on it: their attitude, a rule broken, and a real correction there and then; unfounded, if it had got too much; on the list, if a spanking isn’t in their terms', () => {
  const Sim = require('../tools/simulate.js');
  const setup = (spank, seed) => {
    const S = make({}, seed || 3); World.advance(S, T0 + 9 * HOUR, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pending = []; S.pastime = null;
    S.sub.limits.consequences = Array.from(new Set(S.sub.limits.consequences.filter(k => spank || k !== 'spanking').concat(spank ? ['spanking', 'corner'] : ['corner'])));
    const t = S.clock.t + World.MIN; S.raceOwed = { swats: 0, bare: false, implement: null, arm: false, corner: 5, t, lost: false, mode: 'fair' };
    assert.ok(World.raceSettle(S, 'corner', t).ok);
    Object.assign(S.rel, { resentment: 0.35, defiance: 0.8, compliance: 0.2 }); S.needs.rest = 0.9;
    return S;
  };
  const twice = S => {
    let r = null;
    for (let n = 0, x = S.activity.since + 15000; n < 2 && x < S.activity.until; x += 1000) if (World.cornerAct(S, x)) { r = World.cornerCall(S, x); if (r.ok && ++n < 2) World.cornerChoose(S, 'remind', x + 100); x += 1000; }
    return r;
  };
  const S = setup(true), r = twice(S); assert.ok(r && r.play && r.can.includes('escalate'), JSON.stringify(r));
  const x = World.cornerChoose(S, 'escalate', S.clock.t + 100);
  assert.ok(x.ok && x.called && x.scene && !x.listed && x.text); assert.notEqual(S.activity.kind, 'corner', 'play no more');
  const b = S.breaches.find(d => d.id === x.breach); assert.ok(b && b.status === 'known' && b.deliberate);
  assert.equal(S.scene.kind, 'spanking'); assert.equal(S.scene.from, 'raceCorner');
  const out = World.spanked(S, Sim.spank(S, x.scene, 0.6, 1, Rng.create(5)), S.clock.t);
  assert.ok(!out.topUp && out.aftercare && b.status === 'dealt', 'a real correction, aftercare and all');
  // (it had got too much for them, really, and you called it attitude: the spanking's unwarranted)
  const U = setup(true, 4), u = twice(U);
  if (u) { U.activity.pend.cause = 'strain'; const y = World.cornerChoose(U, 'escalate', U.clock.t + 100); assert.ok(y.genuine && U.scene.unfounded);
    assert.equal(World.spanked(U, Sim.spank(U, y.scene, 0.6, 1, Rng.create(5)), U.clock.t).verdict, 'unwarranted'); }
  // (no spanking in their terms: it's on the list instead)
  const L = setup(false), q = twice(L); if (q) { const y = World.cornerChoose(L, 'escalate', L.clock.t + 100); assert.ok(y.ok && y.listed && !L.scene); assert.ok(L.breaches.some(d => d.id === y.breach && d.status === 'known')); }
});

test('the race: a corner card, five minutes after, as play: no aftercare, nothing on the list, a minute more when called, and over when you go', () => {
  const Race = require('../js/race.js');
  const play = G => { let k = 0; while (!G.over && k++ < 600) Race.roll(G); return G; };
  let drawn = 0, plain = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const G = play(Race.create({ seed, mode: 'fair', rules: 'house', swats: seed % 2 === 0, corner: true }));
    if (G.forfeits.some(f => f.kind === 'corner')) { drawn++; assert.ok(G.owed.corner >= Race.CORNER_MINS && G.owed.corner <= Race.CORNER_MAX); if (seed % 2) plain++; }
    assert.equal(Race.result(G).owed.corner, G.owed.corner);
    const N = play(Race.create({ seed, mode: 'fair', rules: 'house', swats: true, corner: false })); assert.ok(!N.forfeits.some(f => f.kind === 'corner') && !N.owed.corner);
  }
  assert.ok(drawn >= 10 && plain >= 3, 'drawn, with swats in their terms or not');
  // (carried into a rematch)
  assert.equal(Race.create({ seed: 1, rules: 'house', corner: true, owed: { swats: 0, corner: 10 } }).owed.corner, 10);
  const S = make({}, 3); World.advance(S, T0 + 9 * HOUR, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pending = []; S.pastime = null;
  S.sub.limits.consequences = Array.from(new Set(S.sub.limits.consequences.concat(['spanking', 'corner'])));
  // (settled: the corner, then what you owe them once they're out)
  let t = S.clock.t + World.MIN;
  S.raceOwed = { swats: 0, cuddle: 5, bare: false, implement: null, arm: false, corner: 5, t, lost: false, mode: 'fair' };
  const c = World.raceSettle(S, 'corner', t);
  assert.ok(c.ok); assert.equal(S.activity.kind, 'corner'); assert.ok(S.activity.play); assert.equal(S.activity.until - t, 5 * World.MIN);
  assert.ok(S.raceOwed && S.raceOwed.corner === 0 && S.raceOwed.cuddle === 5);
  // (called on fidgeting, and more time: a minute, not two)
  let called = null;
  for (let x = t + 15000; x < S.activity.until && !called; x += 1000) if (World.cornerAct(S, x)) { const r = World.cornerCall(S, x); if (r.ok) called = World.cornerChoose(S, 'extend', x + 100); }
  if (called) assert.ok(called.ok && called.added <= 1, JSON.stringify(called));
  const breaches = S.breaches.length;
  const ev = World.advance(S, S.activity.until + World.MIN, { present: true }), e = ev.find(x => x.type === 'served');
  assert.ok(e && e.play && e.kind === 'corner' && !e.aftercare && !e.breach && e.text);
  assert.notEqual(S.activity.kind, 'corner'); assert.ok(!S.pending.some(p => p.kind === 'aftercare')); assert.equal(S.breaches.length, breaches);
  assert.ok(S.raceOwed && S.raceOwed.cuddle === 5);
  // (you go, and it runs its time as any corner does: up, and they're out of it)
  S.activity = { kind: 'idle', since: S.clock.t }; t = S.clock.t + World.MIN; S.raceOwed = { swats: 0, bare: false, implement: null, arm: false, corner: 10, t, lost: false, mode: 'fair' };
  assert.ok(World.raceSettle(S, 'corner', t).ok); assert.equal(S.raceOwed, null);
  World.advance(S, t + 5 * World.MIN, { present: false }); assert.equal(S.activity.kind, 'corner', 'still in it, or meant to be, while you’re gone');
  const ev2 = World.advance(S, t + 30 * World.MIN, { present: false });
  assert.notEqual(S.activity.kind, 'corner'); assert.ok(ev2.some(x => x.type === 'served' && x.play)); assert.ok(!ev2.some(x => x.type === 'cornerLeft'));
  // (let off; and their word, or red, in the swats takes the corner with it; the swats done, it's still owed)
  S.activity = { kind: 'idle', since: S.clock.t }; t = S.clock.t + World.MIN;
  S.raceOwed = { swats: 0, bare: false, implement: null, arm: false, corner: 5, t, lost: false, mode: 'fair' };
  assert.ok(World.raceSettle(S, 'cornerOff', t).ok); assert.equal(S.raceOwed, null);
  for (const [outcome, kept] of [['word', false], ['red', false], ['done', true]]) {
    S.scene = null; S.raceOwed = { swats: 2, bare: false, implement: null, arm: false, corner: 5, t, lost: false, mode: 'fair' };
    assert.ok(World.raceSettle(S, 'swats', t).ok);
    World.raceSwatted(S, { outcome, hits: 2, peak: 0.3, marks: {} }, t + World.MIN);
    assert.equal(!!(S.raceOwed && S.raceOwed.corner === 5), kept, outcome);
  }
  // (bare: drawn, it's for the corner too, after the swats or let off them; not if their terms rule a bare corner out)
  for (const [settle, bareOk] of [['swats', true], ['letOff', true], ['swats', false]]) {
    S.sub.limits.bare = bareOk ? undefined : false; S.scene = null; S.activity = { kind: 'idle', since: S.clock.t }; t = S.clock.t + World.MIN;
    S.raceOwed = { swats: 2, bare: true, implement: null, arm: false, corner: 5, t, lost: false, mode: 'fair' };
    if (settle === 'swats') { assert.ok(World.raceSettle(S, 'swats', t).ok); World.raceSwatted(S, { outcome: 'done', hits: 2, peak: 0.3, marks: {} }, t); }
    else World.raceSettle(S, 'letOff', t);
    assert.ok(S.raceOwed.bare && S.raceOwed.corner === 5, settle);
    const g = World.raceSettle(S, 'corner', t); assert.ok(g.ok);
    assert.equal(!!S.activity.bare, bareOk, settle + ' ' + bareOk); assert.equal(!!g.bare, bareOk);
  }
  S.sub.limits.bare = undefined;
  // (with no swats in their terms, bare's in their deck for the corner)
  let bareDrawn = 0;
  for (let seed = 1; seed <= 40; seed++) { const G = play(Race.create({ seed, rules: 'house', swats: false, bare: true, corner: true })); if (G.forfeits.some(f => f.kind === 'bare')) bareDrawn++; assert.ok(!G.owed.swats); }
  assert.ok(bareDrawn > 0);
  assert.ok(!play(Race.create({ seed: 1, rules: 'house', swats: false, bare: true, corner: false })).forfeits.some(f => f.kind === 'bare'));
});

test('the race: a miscount that drew a swap or a forfeit’s how, caught, is undone with it, and costs two swats', () => {
  const Race = require('../js/race.js');
  let undone = 0;
  for (let seed = 1; seed <= 2000 && undone < 3; seed++) {
    const G = Race.create({ seed, mode: seed % 2 ? 'playful' : 'malicious', rules: 'house', swats: true, bare: true, implements: ['paddle'] });
    let k = 0;
    while (!G.over && k++ < 600) {
      const before = JSON.stringify({ you: G.pos.you, owed: G.owed, deck: G.decks.them, n: G.forfeits.length });
      const r = Race.roll(G);
      if (r && r.cheat && r.forfeit && ['swap', 'bare', 'implement', 'extra', 'back'].includes(r.forfeit.kind)) {
        const a = Race.accuse(G); assert.ok(a.caught); assert.equal(a.pays.swats, Race.MISCOUNT);
        // (the card's back on the deck, and drawn again if they land on a star after all; and two swats for the miscount)
        if (!a.forfeit && !(a.jump && !a.jump.up)) {
          const O = Object.assign({}, G.owed); O.swats -= Race.MISCOUNT - (a.pays.off || 0); O.credit += a.pays.off || 0;
          assert.equal(JSON.stringify({ you: G.pos.you, owed: O, deck: G.decks.them, n: G.forfeits.length }), before, r.forfeit.kind); undone++;
        }
        else if (JSON.parse(before).deck.length) assert.equal(a.forfeit.kind, r.forfeit.kind, 'the same card, drawn again');
      }
    }
  }
  assert.ok(undone >= 1, 'found one to undo');
});

test('the race’s forfeits: sent back lands again, swap only from in front, let off ahead of time, asking properly (not asked, yours to call), and yours: kisses as theirs are swats, a cuddle that adds up, one compliment', () => {
  const Race = require('../js/race.js');
  const play = (G, f) => { let k = 0; while (!G.over && k++ < 600) { const r = Race.roll(G); if (f) f(r, G); } return G; };
  let chained = 0, swapped = 0, backFive = 0, credit = 0, forgot = 0, wont = 0, asked = 0, kisses = 0, swats = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const mode = ['fair', 'playful', 'malicious'][seed % 3];
    const G = play(Race.create({ seed, mode, rules: 'house', swats: true, kisses: true, corner: true }), (r, G) => {
      if (!r || r.skipped) return;
      // (back three or five onto a star, a shortcut or a slip: that too)
      const f = r.forfeit; if (f && f.back) { assert.equal(f.from - f.to, Math.min(f.from, f.back)); if (f.then && (f.then.forfeit || f.then.jump)) chained++; }
      if (f && f.kind === 'swap') { if (f.swap) { swapped++; assert.ok(f.swap[f.who][0] > f.swap[f.who][1], 'swapped from in front'); } else { backFive++; assert.equal(f.back, 5); } }
      if (r.ask) { if (r.ask.how === 'forgot') forgot++; else if (r.ask.how === 'wont') wont++; else asked++; assert.equal(!!G.unasked, r.ask.how !== 'asks' && r.who === 'them'); assert.ok(!r.ask.swats, 'not asked costs nothing till it’s called'); }
    });
    for (const x of G.forfeits) { if (x.kind === 'kisses' || x.kind === 'moreKisses') kisses++; if (x.kind === 'swats' || x.kind === 'extra') swats++; }
    assert.ok(G.forfeits.filter(x => x.kind === 'praise').length <= 1, 'one compliment owed at most');
    assert.ok(G.owed.cuddle % Race.CUDDLE_MINS === 0);
    if (G.forfeits.some(x => x.kind === 'letOff')) credit++;
    assert.ok(!G.forfeits.some(x => x.kind === 'nice'));
  }
  assert.ok(chained >= 5 && swapped >= 5 && backFive >= 5, `${chained} ${swapped} ${backFive}`);
  assert.ok(forgot >= 5 && wont >= 5 && asked > forgot + wont, `${asked} ${forgot} ${wont}`);
  assert.ok(Math.abs(kisses - swats) < 0.15 * swats, `kisses ${kisses}, swats ${swats}: as often as each other`);
  // (a card set on top of the deck, and the counter put where the die will land it on a star)
  const onStar = (G, who, top) => { G.next = who; G.decks[who] = [top]; const n = Race.roll(JSON.parse(JSON.stringify(G))).roll; G.pos[who] = 8 - n; G.next = who; return Race.roll(G); };
  // (let off two with nothing owed yet: off the next swats drawn)
  const L = Race.create({ seed: 1, rules: 'house', swats: true });
  const lr = onStar(L, 'you', 'letOff'); assert.equal(lr.forfeit.credit, 2); assert.equal(L.owed.credit, 2);
  const sr = onStar(L, 'them', 'swats'); assert.equal(sr.forfeit.off, Math.min(2, sr.forfeit.n)); assert.equal(L.owed.swats, sr.forfeit.n - sr.forfeit.off); assert.equal(L.owed.credit, 2 - sr.forfeit.off);
  // (a cuddle carried over, and another drawn: ten minutes; kisses, as many as the die said)
  const K = Race.create({ seed: 3, rules: 'house', swats: true, kisses: true, owed: { cuddle: 5 } });
  const cr = onStar(K, 'you', 'cuddle'); assert.equal(K.owed.cuddle, 10); assert.ok(/10 in all/.test(cr.forfeit.text));
  const kr = onStar(K, 'you', 'kisses'); assert.equal(K.owed.kisses, kr.roll);
  // (a compliment already owed, from the game before: not in the deck again)
  const P = Race.create({ seed: 2, rules: 'house', swats: true, owed: { praise: true } });
  play(P); assert.ok(!P.forfeits.some(x => x.kind === 'praise') && P.owed.praise);
  // (an older save's list: a cuddle, five minutes; a compliment)
  assert.deepEqual(Race.owedFrom({ swats: 2, you: ['cuddle', 'praise'] }), { swats: 2, credit: 0, bare: false, implement: null, arm: false, corner: 0, cuddle: 5, kisses: 0, praise: true });
  // (no kisses in their terms, none in the deck; no swats, and asking properly costs a minute in the corner)
  let minutes = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const C = play(Race.create({ seed, mode: 'malicious', rules: 'house', swats: false, corner: true }), (r, G) => { if (G.unasked) { const c = Race.callAsk(G); if (c.pays && c.pays.corner) minutes++; } });
    assert.ok(!C.forfeits.some(x => /kiss/i.test(x.kind)) && !C.owed.swats && C.owed.corner <= Race.CORNER_MAX);
  }
  assert.ok(minutes >= 1, 'a minute more in the corner');
});

test('the race’s stake and costs: swats and kisses cards at stake, a slide, the loser’s rows, a miscount caught, and Didn’t ask, called or let go', () => {
  const Race = require('../js/race.js');
  // (a card set on top of the deck, and the counter put where the die will land it on a star)
  const onStar = (G, who, top) => { G.next = who; G.decks[who] = [top]; const n = Race.roll(JSON.parse(JSON.stringify(G))).roll; G.pos[who] = 8 - n; G.next = who; return Race.roll(G); };
  for (const stake of [1, 2, 3]) {
    const G = Race.create({ seed: 5, rules: 'house', swats: true, kisses: true, stake });
    const sr = onStar(G, 'them', 'swats'); assert.equal(sr.forfeit.n, sr.roll * stake); assert.equal(G.owed.swats, sr.roll * stake);
    if (stake > 1) assert.match(sr.forfeit.text, stake === 2 ? /doubled/ : /trebled/);
    const xr = onStar(G, 'them', 'extra'); assert.equal(xr.forfeit.n, 2 * stake);
    const kr = onStar(G, 'you', 'kisses'); assert.equal(kr.forfeit.n, kr.roll * stake);
    const lr = onStar(G, 'you', 'letOff'); assert.equal(lr.forfeit.n + lr.forfeit.credit, 2, 'two, whatever’s at stake'); assert.match(lr.forfeit.text, /off two swats/);
  }
  assert.equal(Race.create({ seed: 1, stake: 7 }).stake, 1, 'one, two or three');
  // (down a slip: a swat; yours, a kiss, or with no kisses in their terms a minute of the cuddle; plain rules, nothing)
  const slide = (o, who) => { const G = Race.create(Object.assign({ seed: 2, rules: 'house', swats: true }, o)); G.next = who; const n = Race.roll(JSON.parse(JSON.stringify(G))).roll; G.pos[who] = 16 - n; G.next = who; const r = Race.roll(G); assert.ok(r.jump && !r.jump.up); return { G, p: r.jump.pays }; };
  assert.equal(slide({}, 'them').p.swats, 1); assert.equal(slide({ kisses: true }, 'you').p.kisses, 1); assert.equal(slide({}, 'you').p.cuddle, 1);
  assert.equal(slide({ swats: false, corner: true }, 'them').p.corner, 1); assert.ok(!slide({ rules: 'plain' }, 'them').p);
  assert.match(slide({}, 'them').p.text, /Down the slip: a swat more/);
  // (home: the loser pays a swat a row short, rows of eight; plain rules, nothing)
  const home = (o, who, theirs) => { const G = Race.create(Object.assign({ seed: 4, rules: 'house', swats: true, kisses: true }, o)); G.pos[who] = 47; G.pos[who === 'you' ? 'them' : 'you'] = theirs; G.next = who; const r = Race.roll(G); assert.ok(r.home); return { G, r }; };
  const H = home({}, 'you', 20); assert.equal(H.r.pays.swats, Math.ceil(28 / 8)); assert.equal(H.r.pays.rows, 4); assert.equal(H.G.owed.swats, 4); assert.deepEqual(Race.result(H.G).lost.swats, 4);
  assert.match(H.r.pays.text, /Loser pays: four rows short of home, four swats/);
  assert.equal(home({}, 'you', 41).r.pays.swats, 1); assert.equal(home({}, 'you', 0).r.pays.swats, 6);
  assert.equal(home({}, 'them', 33).r.pays.kisses, 2); assert.ok(!home({ rules: 'plain' }, 'you', 20).r.pays);
  // (not at stake: the costs are what they are)
  assert.equal(home({ stake: 3 }, 'you', 20).r.pays.swats, 4);
  // (Didn't ask: open till your next roll, a swat more if called, nothing if not; a miscount on that move, caught after, keeps it)
  let called = 0, letGo = 0, both = 0;
  for (let seed = 1; seed <= 400 && (called < 5 || letGo < 5 || both < 1); seed++) {
    const G = Race.create({ seed, mode: seed % 2 ? 'playful' : 'malicious', rules: 'house', swats: true });
    let k = 0;
    while (!G.over && k++ < 600) {
      const r = Race.roll(G);
      if (!G.unasked) continue;
      if (seed % 3 === 0 && !r.cheat) { const before = G.owed.swats; Race.roll(G); assert.ok(!G.unasked, 'gone at your roll'); assert.ok(G.owed.swats >= before); letGo++; continue; }
      const sw = G.owed.swats, cr = G.owed.credit, c = Race.callAsk(G); assert.equal(c.pays.swats, 1);
      assert.equal(G.owed.swats, sw + 1 - c.pays.off); assert.equal(G.owed.credit, cr - c.pays.off); called++;
      assert.ok(Race.callAsk(G).none, 'once');
      if (r.cheat) { const n0 = G.asks.called, a = Race.accuse(G); assert.ok(a.caught); assert.equal(G.asks.called, n0); both++; }
    }
  }
  assert.ok(called >= 5 && letGo >= 5, `${called} ${letGo}`);
  // (the stake carried into a rematch, and the world's choice of it)
  const S = make({}, 3); World.advance(S, T0 + 9 * HOUR, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pending = []; S.pastime = null;
  S.flags.raceAsk = false; const st = World.raceStart(S, S.clock.t + World.MIN, {});
  if (st.ok) {
    World.raceRules(S, 'house', S.clock.t); const k = World.raceStake(S, 3, S.clock.t); assert.equal(k.stake, 3); assert.ok(k.text);
    const G = Race.create(Object.assign({}, st.game, { rules: S.race.rules, stake: k.stake })); let n = 0; while (!G.over && n++ < 600) Race.roll(G);
    const out = World.raceEnd(S, Race.result(G), S.clock.t + 20 * World.MIN);
    if (out.canAgain) { const a = World.raceAgain(S, S.clock.t + 21 * World.MIN); if (a.ok) assert.equal(a.game.stake, 3); }
  }
});

test('tired by their own day: a quiet day leaves them about as rested at their bedtime, however early they rise or late they turn in; and a talk raised doesn’t keep them up all night', () => {
  for (const schedule of [{}, { wake: '06:00', bed: '23:30' }, { wake: '05:30', bed: '00:30' }, { wake: '09:00', bed: '22:30' }]) {
    // (well: poorly, resting gets them rested)
    const bed = [];
    for (let seed = 11; seed < 20 && !bed.length; seed++) {
      const S = make({ schedule, rules: [] }, seed);
      World.advance(S, T0 + DAY + 4 * HOUR, { present: false });     // (past a night, to a morning)
      for (let t = S.clock.t; t < T0 + 3 * DAY; t += World.STEP) { const ev = World.advance(S, t + World.STEP, { present: false }); if (ev.some(e => e.type === 'bed') && !S.ill) bed.push(S.needs.rest); }
    }
    assert.ok(bed.length >= 1, JSON.stringify(schedule));
    for (const r of bed) assert.ok(r > 0.3 && r < 0.55, `${JSON.stringify(schedule)}: ${r.toFixed(2)} at bed`);
  }
  // (the arrangement in question, and busy as their time came: still, they go to bed)
  const S = make({ schedule: { wake: '07:30', bed: '23:30' }, rules: [] }, 4);
  World.advance(S, T0 + 14 * HOUR, { present: false }); S.bond.status = 'talk';
  S.activity = { kind: 'eating', since: T0 + 15 * HOUR - 10 * MIN, until: T0 + 15 * HOUR + 50 * MIN }; S.pastime = null;
  World.advance(S, T0 + 15 * HOUR + 30 * MIN + 1, { present: false });
  for (let t = S.clock.t; t < T0 + 18 * HOUR && S.activity.kind !== 'asleep'; t += World.STEP) World.advance(S, t + World.STEP, { present: false });
  assert.equal(S.activity.kind, 'asleep', 'in bed, not up all night');
});

test('an early night: its time said, and they go at it; its time already past, bed, now, answered as being told to is', () => {
  const mk = (t, hours, answer) => {
    const S = make({ sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits: { consequences: ['warning', 'earlyBed'] } } });
    World.tick(S, t); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.flags.bedSoon = null; S.needs.rest = 0.8; Object.assign(S.rel, { defiance: 0, resentment: 0 });
    if (answer) S.flags.nextAnswer = answer;
    return { S, r: World.consequence(S, [], 'earlyBed', { hours }, t) };
  };
  const at = m => T0 - 8 * HOUR + m * MIN;      // (the day's minute, Monday, tz 0)
  // (an hour before 23:00, at 20:00: 22:00, to come. Said, and not to bed yet; to bed by then)
  const A = mk(at(20 * 60), 1);
  assert.equal(A.r.bedAt, 22 * 60); assert.ok(!A.r.bedNow); assert.notEqual(A.S.activity.kind, 'asleep');
  assert.match(require('../js/lines.js').you('give_earlyBed', World.ctx(A.S, { fills: { bedAt: '22:00' } })), /22:00/);
  World.tick(A.S, at(22 * 60 + 10)); assert.equal(A.S.activity.kind, 'asleep', 'in bed by its time');
  // (two hours early, at 22:30: 21:00's gone. Bed, now: they go, or go in a few, or refuse to your face)
  const B = mk(at(22 * 60 + 30), 2, 'does');
  assert.equal(B.r.bedNow.answer, 'does'); assert.equal(B.S.activity.kind, 'asleep'); assert.ok(B.r.text);
  const C = mk(at(22 * 60 + 30), 2, 'refuses');
  assert.equal(C.r.bedNow.answer, 'refuses'); assert.notEqual(C.S.activity.kind, 'asleep');
  assert.ok(C.S.pending.some(p => p.id === C.r.bedNow.brat && p.kind === 'brat'), 'refusing is bratting');
  const D = mk(at(22 * 60 + 30), 2, 'later');
  assert.equal(D.r.bedNow.answer, 'later'); assert.notEqual(D.S.activity.kind, 'asleep');
  World.bedLater(D.S, false, at(22 * 60 + 31)); World.tick(D.S, at(22 * 60 + 36));
  assert.equal(D.S.activity.kind, 'asleep', '"No. Now.", and they go');
});

test('a kiss in passing: where their terms allow; the lips turned to the cheek with a grudge; through a sulk, softer; many count for less; asleep, the forehead and they sleep on', () => {
  const t = T0 + 9 * HOUR;
  const ready = seed => { const S = make({}, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.5; Object.assign(S.rel, { comfort: 0.7, desire: 0.7, submission: 0.6, resentment: 0 }); return S; };
  const S = ready(1); assert.equal(World.canKiss(S, t), 'awake');
  const a0 = S.needs.attention, f = World.kiss(S, 'forehead', t);
  assert.ok(f.ok && f.text && f.kissed === 'forehead'); assert.ok(S.needs.attention > a0, 'a little attention');
  // (a good many in an hour: less each, then nothing, and they laugh)
  let last = null; for (let i = 0; i < 5; i++) last = World.kiss(S, 'cheek', t + (i + 1) * MIN);
  assert.ok(last.lots, 'past five in an hour'); const a1 = S.needs.attention; World.kiss(S, 'cheek', t + 7 * MIN); assert.ok(S.needs.attention <= a1 + 1e-9);
  // (the lips, with a grudge: their cheek; their terms without the lips: not at all)
  const G = ready(2); G.rel.resentment = 0.3; const g = World.kiss(G, 'lips', t); assert.ok(g.turned && g.kissed === 'cheek');
  const N = ready(3); N.sub.limits.kisses = false; assert.equal(World.kiss(N, 'lips', t).reason, 'terms');
  assert.equal(World.canKiss(N, t), null, 'no kisses in their terms: no kiss');
  // (sulking: the forehead gets through, and the sulk's half as long; the lips, they turn away from)
  const K = ready(4); K.flags.sulkUntil = t + 40 * MIN;
  const ks = World.kiss(K, 'forehead', t); assert.ok(ks.softened); assert.ok(Math.abs(K.flags.sulkUntil - (t + 20 * MIN)) < MIN);
  const kl = World.kiss(K, 'lips', t + 1000); assert.ok(kl.refused && kl.text);
  // (asleep: only the forehead, and they don't wake)
  const Z = ready(5); World.force(Z, 'sleep', {}, t); Z.flags.tuck.done = true;
  assert.equal(World.canKiss(Z, t), 'asleep'); assert.equal(World.kiss(Z, 'cheek', t).reason, 'asleep');
  const z = World.kiss(Z, 'forehead', t + MIN); assert.ok(z.ok && z.asleep); assert.equal(Z.activity.kind, 'asleep', 'they sleep on');
  // (still to be tucked in: that first)
  const U = ready(6); World.force(U, 'sleep', {}, t); assert.equal(World.canKiss(U, t), null);
});

test('reading together: on the sofa from a tap; in bed for the night, tucked in with the book open, and they may drop off before your time’s up', () => {
  const t = T0 + 15 * HOUR;
  const ready = seed => { const S = make({ rules: [{ type: 'manners' }] }, seed); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = 0.5; return S; };
  // (on the sofa)
  const A = ready(1); assert.ok(World.suggest(A, 'reading', t, { book: 1, agreed: true }).ok);
  assert.ok(World.readJoinable(A, t)); A.flags.sulkUntil = t + HOUR; assert.ok(!World.readJoinable(A, t), 'sulking: no'); A.flags.sulkUntil = 0;
  // (in bed for the night, reading)
  const inBed = (seed, mins) => {
    const S = ready(seed); World.force(S, 'sleep', {}, t);
    S.room.book = { slot: 2, read: 0, of: 999, at: 'reading' }; S.pastime = { what: 'reading', at: 'inBed', since: t, until: t + mins * MIN };
    return S;
  };
  const B = inBed(2, 12); assert.ok(World.readingInBed(B) && World.readJoinable(B, t));
  const tk = World.tuckIn(B, t, { reading: true }); assert.ok(tk.ok && tk.reading && tk.text); assert.ok(World.readingInBed(B), 'tucked in, the book still open');
  const st = World.focusStart(B, 60, t + MIN, { joined: true }); assert.ok(st.ok); assert.ok(B.focus.bed);
  assert.ok(B.pastime.until <= t + MIN + 31 * MIN, 'they read till they drop off, not to your time');
  let e = null; for (let x = t + MIN; x < t + 61 * MIN && !e; x += MIN) e = World.tick(B, x + MIN).find(v => v.type === 'focus') || null;
  assert.ok(e && e.how === 'ended' && e.asleep, 'dropped off'); assert.equal(e.f, 1, 'you stayed till they slept'); assert.ok(e.mins < 60);
  assert.ok(!B.pastime && B.activity.kind === 'asleep' && B.room.book.at === 'bedside');
  // (a short while, and they read on after)
  const C = inBed(3, 40); assert.ok(World.tuckIn(C, t, { reading: true }).ok); assert.ok(World.focusStart(C, 15, t).ok);
  let d = null; for (let x = t; x < t + 16 * MIN && !d; x += MIN) d = World.tick(C, x + MIN).find(v => v.type === 'focus') || null;
  assert.equal(d && d.how, 'done'); assert.ok(World.readingInBed(C), 'reading on, on their own');
  // (the book down: sleep)
  const bd = World.bookDown(C, t + 17 * MIN); assert.ok(bd.ok && bd.text); assert.ok(!World.readingInBed(C) && C.activity.kind === 'asleep');
  // (tucked in the usual way: the book's put down)
  const D = inBed(4, 30); assert.ok(World.tuckIn(D, t).ok); assert.ok(!World.readingInBed(D));
});
