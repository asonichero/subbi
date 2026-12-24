// The chores (js/world.js): the bed, the plant, the washing-up and the mess; what they do left to themselves, and what they say when you
// tell them to do it now.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Save = require('../js/save.js'), Sim = require('../tools/simulate.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = (o, seed) => {
  o = o || {};
  return World.create({
    now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
    sub: Object.assign({ name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, o.sub || {}),
    rules: o.rules || [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }],
  });
};
const quiet = fn => { const log = console.log; console.log = () => {}; try { return fn(); } finally { console.log = log; } };
const tidy = (n, style) => ({ sub: { style: style || 'overt', traits: { tidy: n } } });
const runFor = (S, until) => { const ev = []; for (let t = S.clock.t + HOUR; t <= until; t += HOUR) ev.push(...World.advance(S, t)); return ev; };

test('the bed: unmade when they get up; with a rule, made within the half hour or left for you to find; without one, the tidy sort make it', () => {
  let made = 0, half = 0, left = 0, wakes = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const S = make({}, seed), rule = World.addRule(S, 'bed');
    const ev = runFor(S, T0 + 6 * DAY);
    // (up for the day: woken well, or up from a day in bed with a cold)
    const w = ev.filter(e => (e.type === 'wake' && !e.ill) || (e.type === 'better' && e.up)).length, m = ev.filter(e => e.type === 'madeBed' && !e.half).length;
    const b = ev.filter(e => e.type === 'breach' && e.rule === rule.id);
    assert.equal(m + b.length, w, 'every morning up, made or not');
    for (const x of b) {
      const e = S.evidence.find(v => v.breach === x.breach) || S.breaches.find(v => v.id === x.breach);
      assert.ok(e, 'the bed left unmade is evidence');
    }
    made += m; left += b.length; half += ev.filter(e => e.type === 'madeBed' && e.half).length; wakes += w;
    assert.ok(S.evidence.every(e => e.rule !== rule.id || ['unmadeBed', 'halfBed'].includes(e.kind)));
  }
  assert.ok(made > 0 && left > 0 && half > 0, `made ${made}, half-made ${half}, left ${left} of ${wakes}`);
  // (no rule: no breach, and how often it's made is how tidy they are)
  const count = n => { let m = 0; for (let seed = 1; seed <= 12; seed++) { const S = make(tidy(n), seed); m += runFor(S, T0 + 6 * DAY).filter(e => e.type === 'madeBed' && !e.half).length; } return m; };
  const neat = count(0.95), slob = count(0.05);
  assert.ok(neat > slob * 2, `tidy ${neat}, untidy ${slob}`);
  // (the moment they're up: unmade)
  const S = make(); World.force(S, 'sleep', {}, T0); World.force(S, 'wake', {}, T0 + MIN); assert.equal(World.choreState(S).bed, 'unmade');
});

test('the washing-up: a dish in the sink for every meal, up to twelve; with a rule, done by its time or not, and less often the fuller the sink', () => {
  const S = make(); World.advance(S, T0 + HOUR); World.force(S, 'needs', { fed: 0.2 });
  const n = World.choreState(S).dishes;
  // (the plate goes in the sink once they've eaten)
  assert.ok(World.care(S, 'meal', T0 + HOUR).ok); assert.equal(World.choreState(S).dishes, n);
  World.advance(S, S.activity.until + MIN); assert.equal(World.choreState(S).dishes, n + 1);
  World.force(S, 'chores', { dishes: 12 }); World.force(S, 'needs', { fed: 0.2 }); World.care(S, 'meal', S.clock.t); World.advance(S, S.activity.until + MIN); assert.equal(World.choreState(S).dishes, 12);
  assert.equal(World.choreState(S).sink, 'overflowing');
  World.force(S, 'chores', { dishes: 2 }); assert.equal(World.choreState(S).sink, 'some');
  // (the rule at seven: with a sink full, more of them leave it)
  const breaks = k => {
    let b = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const W = make({}, seed), rule = World.addRule(W, 'chores', { params: { chore: 'washing-up', time: '19:00' } });
      const t = T0 + 10 * HOUR; World.advance(W, t); World.force(W, 'chores', { dishes: k }, t);
      const ev = World.advance(W, T0 + 14 * HOUR);
      if (ev.some(e => e.type === 'breach' && e.rule === rule.id)) b++;
      else assert.ok(ev.some(e => e.type === 'washedUp'), 'kept: washed up');
    }
    return b;
  };
  const light = breaks(1), full = breaks(11);
  assert.ok(full > light, `one dish: ${light} of 40 left it; eleven: ${full}`);
});

test('the plant: dries out over three days and is watered as tidy as they are; left by someone who never does, it droops, yellows and dies, and can be replaced a day on', () => {
  const S = make(); const P0 = World.choreState(S); assert.equal(P0.plant, 'fine');
  // (left untended: the stages, in order)
  World.force(S, 'chores', { plant: 'dry' });
  const P = S.room.plant, seen = ['dry'];
  P.water = 0;
  let t = S.clock.t, died = null;
  // (watered by no one: kept asleep the whole time, they're never at a loose end to do it)
  World.force(S, 'sleep', {}, t);
  for (let i = 0; i < 24 * 6 && !died; i++) {
    t += HOUR; S.activity.kind = 'asleep'; S.activity.since = S.activity.since || t; S.flags.wakeAt = t + DAY;
    const ev = World.advance(S, t);
    const st = World.choreState(S).plant; if (st !== seen[seen.length - 1]) seen.push(st);
    const d = ev.find(e => e.type === 'plantDied'); if (d) died = d.t;
  }
  assert.ok(died, 'it died');
  assert.deepEqual(seen.filter(x => x !== 'fine' && x !== 'dry'), ['drooping', 'yellowing', 'dying', 'dead']);
  assert.ok(S.memory.log.some(e => e.type === 'plantDied'));
  assert.deepEqual(World.chore(S, 'plant', 'water', t), { ok: false, reason: 'dead' });
  assert.deepEqual(World.chore(S, 'plant', 'replace', t + HOUR), { ok: false, reason: 'notYet' });
  World.advance(S, t + DAY + HOUR); assert.ok(World.choreState(S).replaceable);
  assert.ok(World.chore(S, 'plant', 'replace', t + DAY + HOUR).ok); assert.equal(World.choreState(S).plant, 'fine');
  // (looked after for a fortnight, the plant left to them: the tidy keep it well, the untidy let the soil go dry more often)
  const kept = n => {
    let h = 0, dry = 0;
    for (const seed of [1, 2, 3, 4]) { const W = quiet(() => Sim.run('attentive', 14, 'overt', seed, { tidy: n })); h += W.room.plant.dead ? 0 : W.room.plant.health; dry += W.soil.filter(x => x < 0.2).length; }
    return { h, dry };
  };
  const neat = kept(0.95), slob = kept(0.05);
  assert.ok(neat.dry < slob.dry, `days ended with the soil dry: tidy ${neat.dry}, untidy ${slob.dry}`);
  // (a lie-in after a late night can push a watering back a day: well, not perfectly)
  assert.ok(neat.h > 3.5, `the tidy keep it well: ${neat.h.toFixed(2)} of 4`);
  // (and settled: a day with the soil dry, kept to the rules or not)
  const watered = st => {
    let n = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const W = make(tidy(0.5), seed); World.advance(W, T0 + HOUR); W.room.plant.water = 0.1;
      for (let x = T0 + 2 * HOUR; x <= T0 + 25 * HOUR; x += HOUR) { W.needs.structure = st; World.advance(W, x); }
      if (W.room.plant.water > 0.5) n++;
    }
    return n;
  };
  const settled = watered(0.9), slack = watered(0.15);
  assert.ok(settled > slack * 2, `watered in a day: settled ${settled} of 16, slack ${slack}`);
});

test('the plant, watered by you when it’s flagging; asked about, they own up or say they’ve watered it, and the soil says otherwise', () => {
  const S = make(); World.advance(S, T0 + HOUR); World.force(S, 'chores', { plant: 'dying' });
  assert.ok(World.chore(S, 'plant', 'water', T0 + HOUR).ok); assert.equal(S.room.plant.water, 1);
  assert.ok(S.memory.log.some(e => e.type === 'wateredForThem'));
  let lied = 0, owned = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const W = make({}, seed); World.advance(W, T0 + HOUR); World.force(W, 'rel', { comfort: 0.1, defiance: 0.6, resentment: 0.4 });
    World.force(W, 'chores', { plant: 'drooping' });
    const r = World.chore(W, 'plant', 'ask', T0 + HOUR);
    assert.ok(r.text);
    if (r.answer === 'owned') { owned++; assert.deepEqual(World.chore(W, 'plant', 'press', T0 + HOUR), { shown: false }); continue; }
    lied++;
    if (seed % 2) {
      const n = W.breaches.length, p = World.chore(W, 'plant', 'press', T0 + HOUR);
      assert.ok(p.shown); assert.equal(W.breaches.length, n + 1);
      const b = W.breaches.find(x => x.id === p.lie); assert.equal(b.rule, 'honesty'); assert.equal(b.status, 'known');
    } else {
      const c = W.sub.resist.covert; World.chore(W, 'plant', 'believe', T0 + HOUR);
      assert.ok(W.memory.log.some(e => e.type === 'lieWorked')); assert.ok(W.sub.resist.covert > c);
    }
  }
  assert.ok(lied > 0 && owned > 0, `lied ${lied}, owned up ${owned}`);
});

test('the plant, reminded: they water it more; let go dry again a day on, it’s a thing you asked of them, not done', () => {
  // (settled, reminded: watered; slack, reminded or not: some let it go, and reminded, that's evidence)
  const run = (st, remind) => {
    let found = 0, watered = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const S = make(tidy(0.1), seed); World.advance(S, T0 + HOUR);
      if (remind) { const r = World.chore(S, 'plant', 'remind', T0 + HOUR); assert.ok(r.ok && r.text); assert.equal(S.room.plant.reminded, T0 + HOUR); }
      S.room.plant.water = 0;
      for (let x = T0 + 2 * HOUR; x <= T0 + 2 * DAY; x += HOUR) { S.needs.structure = st; World.advance(S, x); }
      const e = S.evidence.find(x => x.kind === 'toldPlant');
      if (e) { found++; assert.ok(remind); assert.equal(S.breaches.find(b => b.id === e.breach).rule, 'told'); assert.equal(S.room.plant.reminded, 0); }
      if (S.room.plant.water > 0) watered++;
    }
    return { found, watered };
  };
  const settled = run(0.8, true), slack = run(0.15, true), unreminded = run(0.15, false);
  assert.equal(settled.watered, 12, 'settled and reminded, they water it');
  assert.ok(slack.found > 0, `let go dry after a reminder: ${slack.found} of 12`);
  assert.equal(unreminded.found, 0, 'not reminded, it isn’t a thing you asked');
  assert.ok(slack.watered > unreminded.watered, `reminded, they water it more: ${slack.watered} against ${unreminded.watered}`);
});

test('told to do it now: they do it, with attitude, in a minute, by half, for something in return, or not at all', () => {
  const S = make(); World.advance(S, T0 + HOUR); let t = T0 + HOUR;
  const tell = (what, next, o) => { World.force(S, 'answer', { next }); return World.chore(S, what, 'tell', t, o); };
  // (the washing-up and the tidying take as long as they take, and you're told when it's done)
  const done = () => { const ev = World.advance(S, S.activity.until + MIN); t = S.clock.t; return ev; };
  // (does: two minutes a dish, the sink emptying as they go; nothing else till it's done)
  World.force(S, 'chores', { dishes: 4 }); let r = tell('dishes', 'does');
  assert.equal(r.answer, 'does'); assert.ok(r.started && !r.did); assert.equal(r.until, t + 8 * MIN); assert.ok(r.text);
  World.advance(S, t + 4 * MIN); assert.equal(S.room.dishes, 2);
  assert.equal(World.care(S, 'talk', t + 4 * MIN).reason, 'chore');
  let ev = done(); assert.equal(S.room.dishes, 0); assert.ok(ev.some(x => x.type === 'didAsked' && x.what === 'dishes'));
  // (with attitude: done, and the back-talk breaks your rule on manners)
  World.force(S, 'chores', { mess: 0.8 }); r = tell('tidy', 'attitude');
  assert.ok(r.started); assert.equal(S.breaches.find(b => b.id === r.breach).type, 'manners');
  done(); assert.ok(S.room.mess < 0.2);
  // (half: half the sink, and the rest is the evidence, once they've done)
  World.force(S, 'chores', { dishes: 6 }); r = tell('dishes', 'half');
  assert.ok(r.half && r.started); assert.equal(r.until, t + 6 * MIN); done(); assert.equal(S.room.dishes, 3);
  const e = S.evidence.find(x => x.kind === 'toldDishes'); assert.ok(e); assert.equal(S.breaches.find(b => b.id === e.breach).rule, 'told');
  World.force(S, 'chores', { bed: 'unmade' }); r = tell('bed', 'half'); assert.equal(World.choreState(S).bed, 'half');
  // (in a minute: on their list, done in the half hour, or left)
  World.force(S, 'chores', { bed: 'unmade' }); r = tell('bed', 'later');
  assert.deepEqual(World.choreState(S).told, ['bed']); assert.ok(r.text);
  let did = 0, left = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const W = make({}, seed); World.advance(W, T0 + HOUR); W.room.bed = 'unmade';
    World.force(W, 'answer', { next: 'later' }); World.chore(W, 'bed', 'tell', T0 + HOUR);
    const ev = World.advance(W, T0 + 2 * HOUR);
    assert.deepEqual(World.choreState(W).told, [], 'done or not, it’s off the list');
    if (ev.some(x => x.type === 'didAsked')) { did++; assert.equal(W.room.bed, 'made'); }
    else { left++; assert.ok(W.evidence.some(x => x.kind === 'toldBed')); }
  }
  assert.ok(did > 0 && left > 0, `in a minute: did ${did}, left ${left}`);
  // (not at all: to your face, which is bratting; firm, and they go and do it)
  World.force(S, 'chores', { dishes: 5 }); r = tell('dishes', 'refuses');
  assert.ok(r.brat); const p = S.pending.find(x => x.id === r.brat); assert.equal(p.chore, 'dishes');
  assert.equal(S.breaches.find(b => b.id === p.breach).rule, 'told');
  const h = World.handleBrat(S, r.brat, 'firm', t); assert.equal(h.started, 'dishes'); assert.equal(h.did, null); assert.equal(S.activity.kind, 'chore'); done(); assert.equal(S.room.dishes, 0);
  // (the plant, told: watered there and then; there's no half of watering it. The bed's theirs to make)
  S.room.plant.water = 0.2; r = tell('plant', 'does'); assert.ok(r.did); assert.equal(S.room.plant.water, 1); assert.ok(r.text);
  S.room.plant.water = 0.2; r = tell('plant', 'half'); assert.equal(r.answer, 'later'); assert.ok(S.told.some(x => x.what === 'plant'));
  S.room.plant.water = 1; World.advance(S, t + MIN); assert.ok(!S.told.some(x => x.what === 'plant'), 'watered by someone: nothing owed');
  assert.throws(() => World.chore(S, 'bed', 'help', t), /theirs/);
  World.force(S, 'chores', { mess: 0.8 }); r = World.chore(S, 'tidy', 'help', t); assert.ok(r.ok && S.room.mess < 0.2);
  World.force(S, 'sleep', {}, t); assert.deepEqual(World.chore(S, 'dishes', 'tell', t), { ok: false, reason: 'asleep' });
});

test('a bargain: refused, they do it anyway; agreed, it’s owed them, kept by a game of what they wanted in time, or remembered as broken', () => {
  const run = (keep, seed) => {
    const S = make({ sub: { style: 'charm' } }, seed); World.advance(S, T0 + HOUR); const t = T0 + HOUR;
    World.force(S, 'chores', { dishes: 5 }); World.force(S, 'answer', { next: 'bargain' });
    const r = World.chore(S, 'dishes', 'tell', t);
    assert.equal(r.answer, 'bargain'); assert.ok(r.want); assert.equal(S.room.dishes, 5, 'not yet');
    if (keep == null) { const n = World.chore(S, 'dishes', 'tell', t, { deal: false }); assert.notEqual(n.answer, 'bargain'); assert.ok(n.text); return S; }
    const d = World.chore(S, 'dishes', 'tell', t, { deal: true });
    assert.equal(d.answer, 'deal'); assert.ok(d.started); World.advance(S, S.activity.until + MIN); assert.equal(S.room.dishes, 0); assert.equal(World.choreState(S).owed, r.want);
    if (keep) {
      const c = World.care(S, 'play', t + 2 * HOUR, { pastime: r.want });
      assert.ok(c.owed); assert.equal(World.choreState(S).owed, null);
      assert.ok(!runFor(S, t + 8 * HOUR).some(e => e.type === 'dealBroken'));
    } else {
      const res = S.rel.resentment, ev = World.advance(S, t + 6 * HOUR + 5 * MIN);
      const b = ev.find(e => e.type === 'dealBroken'); assert.ok(b); assert.equal(b.what, r.want);
      assert.equal(World.choreState(S).owed, null); assert.ok(S.memory.log.some(e => e.type === 'dealBroken'));
      assert.ok(S.rel.resentment >= res, 'they hold it against you');
    }
    return S;
  };
  run(null, 1); run(true, 2); run(false, 3);
  // (their own: a charmer bargains, sometimes, unasked)
  let bargains = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const S = make({ sub: { style: 'charm' } }, seed); World.advance(S, T0 + HOUR); World.force(S, 'chores', { dishes: 3 });
    if (World.chore(S, 'dishes', 'tell', T0 + HOUR).answer === 'bargain') bargains++;
  }
  assert.ok(bargains > 0, `charm bargained ${bargains} of 30`);
});

test('the sandbox: a breach of the bed or washing-up rule, left as evidence, shows in the room', () => {
  const S = make(); World.advance(S, T0 + HOUR);
  World.addRule(S, 'bed'); World.addRule(S, 'chores', { params: { chore: 'washing-up', time: '19:00' } });
  World.force(S, 'chores', { bed: 'made', dishes: 0 });
  World.force(S, 'breach', { type: 'bed', how: 'evidence' }); assert.equal(S.room.bed, 'unmade');
  assert.ok(S.evidence.some(e => e.kind === 'unmadeBed'));
  World.force(S, 'breach', { type: 'chores', how: 'evidence' }); assert.ok(S.room.dishes >= 1);
});

test('the save: one from before the chores (v3) opens, the sink a count, the bed made, a plant on the shelf', () => {
  const S = make(); World.advance(S, T0 + DAY);
  const o = JSON.parse(Save.toJSON(S)), v3 = o.state;
  v3.v = 3; v3.room.dishes = true; delete v3.room.bed; delete v3.room.plant; delete v3.told;
  const back = Save.fromJSON(JSON.stringify(o));
  assert.equal(back.v, World.V); assert.equal(back.room.dishes, 1); assert.equal(back.room.bed, 'made');
  assert.deepEqual(back.room.plant, { water: 1, health: 1, dead: 0, reminded: 0 }); assert.deepEqual(back.told, []);
  World.advance(back, T0 + 2 * DAY); assert.ok(World.choreState(back).plant);
});

test('sent to bed, up past their bedtime: they go, with attitude or not; five more minutes; or, naughty enough, they refuse to your face', () => {
  const T = Date.UTC(2026, 0, 5, 23, 30);
  const up = (next, seed) => { const S = make({}, seed); World.advance(S, T - 2 * HOUR); World.force(S, 'upLate', { what: 'tv' }); if (next) World.force(S, 'answer', { next }); return S; };
  // (not up late: there's nothing to send them to bed for)
  const E = make(); World.advance(E, T0 + HOUR); assert.deepEqual(World.chore(E, 'sleep', 'tell', E.clock.t), { ok: false, reason: 'notLate' });
  // (they go: in bed, there to be tucked in, and done as you asked)
  let S = up('does'), t = S.clock.t; assert.equal(S.activity.kind, 'upLate');
  let r = World.chore(S, 'sleep', 'tell', t);
  assert.equal(r.answer, 'does'); assert.ok(r.did && r.text); assert.equal(S.activity.kind, 'asleep'); assert.equal(S.pastime, null);
  assert.ok(World.status(S).tuck, 'there to be tucked in'); assert.ok(S.memory.log.some(e => e.type === 'didAsked' && e.d.what === 'sleep'));
  // (with attitude: they go, and the back-talk breaks your rule on manners)
  S = up('attitude'); r = World.chore(S, 'sleep', 'tell', S.clock.t);
  assert.equal(S.activity.kind, 'asleep'); assert.equal(S.breaches.find(b => b.id === r.breach).type, 'manners');
  // (five more minutes, however they'd put it off: a quarter of an hour at most, then bed)
  for (const next of ['later', 'half', 'bargain']) {
    S = up(next); t = S.clock.t; r = World.chore(S, 'sleep', 'tell', t);
    assert.equal(r.answer, 'later', next); assert.ok(r.text); assert.equal(S.activity.kind, 'upLate');
    assert.ok(S.activity.until <= t + 15 * MIN); World.advance(S, t + 20 * MIN); assert.equal(S.activity.kind, 'asleep', next);
  }
  // (refused, to your face: bratting, and the rule on doing as they're asked broken; firm, and they go)
  S = up('refuses'); t = S.clock.t; r = World.chore(S, 'sleep', 'tell', t);
  assert.ok(r.brat && r.text); assert.equal(S.activity.kind, 'upLate');
  const p = S.pending.find(x => x.id === r.brat); assert.equal(p.chore, 'sleep'); assert.equal(S.breaches.find(b => b.id === p.breach).rule, 'told');
  const h = World.handleBrat(S, r.brat, 'firm', t); assert.equal(h.did, 'sleep'); assert.equal(S.activity.kind, 'asleep');
  // (left to themselves, which they answer is up to them: the naughtier they are, the likelier no)
  let no = { good: 0, naughty: 0 };
  for (let seed = 1; seed <= 40; seed++) for (const k of ['good', 'naughty']) {
    const W = up(null, seed); W.flags.sulkUntil = 0; if (k === 'naughty') Object.assign(W.rel, { defiance: 0.9, submission: 0.05, compliance: 0 }); else Object.assign(W.rel, { defiance: 0, submission: 0.6, compliance: 0.6 });
    if (World.chore(W, 'sleep', 'tell', W.clock.t).answer === 'refuses') no[k]++;
  }
  assert.ok(no.naughty > 5 && no.naughty > no.good, `refused: ${JSON.stringify(no)}`); assert.equal(no.good, 0);
  assert.equal(World.chore(up(null), 'sleep', 'help', t).ok, false, 'it’s theirs to do, not yours');
});

test('keeping on top of it as they go: the tidy sort wash up and tidy long before any rule’s time; with a rule, they mean to keep it or let it pile up; bed before its time', () => {
  // (no rule: the tidy keep the sink clear and the room straight; the untidy let it go)
  const sink = (tidy, rules) => {
    let sum = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const S = World.create({ now: T0, tz: 0, seed, title: 'Sir', sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'repetition', word: 'Lantern', reasons: ['habits'], traits: { tidy } }, rules: rules || [] });
      for (let h = 1; h <= 14; h++) { World.advance(S, T0 + h * HOUR); if (h % 4 === 0) World.force(S, 'chores', { dishes: (S.room.dishes || 0) + 1 }, S.clock.t); sum += (S.room.dishes || 0) / 84; }
    }
    return sum;
  };
  const neat = sink(0.9), not = sink(0.1);
  assert.ok(neat < 0.75 * not, `in the sink, on average: tidy ${neat.toFixed(2)}; untidy ${not.toFixed(2)}`);
  // (with the rule: slack this time round, nothing's done till its time, when it's broken; meaning to keep it, done as they go)
  const W = make({}, 3), rule = World.addRule(W, 'chores', { params: { chore: 'washing-up', time: '19:00' } });
  World.advance(W, T0 + HOUR); W.flags.intent = { chores: { due: Date.UTC(2026, 0, 5, 19, 0) + require('../js/rules.js').grace(rule) * 60e3, keep: false } };
  World.force(W, 'chores', { dishes: 3 }, W.clock.t); const ev = World.advance(W, T0 + 12 * HOUR);
  assert.ok(!ev.some(e => e.type === 'washedUp'), 'left'); assert.ok(ev.some(e => e.type === 'breach' && e.rule === rule.id), 'broken at seven');
  // (in bed: a little before the rule's time, the more mindful and tidy the sooner; worn out, sooner still)
  const B = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }] }, 2); Object.assign(B.rel, { defiance: 0, resentment: 0, submission: 0.9, comfort: 0.9 });
  B.sub.meters.wilfulness = 0; World.force(B, 'needs', { rest: 0.9, structure: 1, attention: 1, fun: 1, fed: 1 }, B.clock.t);
  const bed = World.advance(B, Date.UTC(2026, 0, 5, 23, 30)).find(e => e.type === 'bed');
  assert.ok(bed && bed.t < Date.UTC(2026, 0, 5, 23, 0), 'in bed before eleven: ' + (bed && new Date(bed.t).toISOString()));
});

test('meals and chores take as long as they take: a meal a quarter of an hour or so; the washing-up two minutes a dish, the tidying a minute and a half a thing; nothing else till they’re done', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] }); World.advance(S, T0 + HOUR); const t = S.clock.t;
  // (the tidying: as many things as the room shows, put away one by one)
  World.force(S, 'mess', { mess: 0.8 }, t); World.force(S, 'chore', { what: 'tidy' }, t);
  const k = World.status(S).task; assert.equal(k.kind, 'chore'); assert.equal(k.what, 'tidy'); assert.equal(k.n0, 6); assert.equal(k.until - t, 9 * MIN);
  World.advance(S, t + 3 * MIN); const m3 = S.room.mess; assert.ok(m3 < 0.8 && m3 > 0.2, `two things put away: ${m3}`);
  for (const [what, how] of [['meal', 'care'], ['talk', 'care'], ['dishes', 'tell']]) {
    const r = how === 'care' ? World.care(S, what, t + 4 * MIN) : World.chore(S, what, how, t + 4 * MIN);
    assert.deepEqual([r.ok, r.reason], [false, 'chore'], `${what}: not while they’re at it`);
  }
  assert.throws(() => World.consequence(S, [], 'corner', {}, t + 4 * MIN), /middle of a chore/);
  const ev = World.advance(S, t + 10 * MIN); assert.ok(ev.some(e => e.type === 'tidied')); assert.ok(S.room.mess < 0.2); assert.equal(S.activity.kind, 'idle');
  // (a meal: they eat it, and only then is the plate in the sink, and they're free)
  World.force(S, 'needs', { fed: 0.4 }); const d0 = S.room.dishes, m = World.care(S, 'meal', S.clock.t);
  assert.ok(m.ok && m.until); assert.equal(World.status(S).task.kind, 'eating');
  assert.equal(World.care(S, 'cuddle', S.clock.t + MIN).reason, 'eating');
  World.advance(S, m.until + MIN); assert.equal(S.room.dishes, d0 + 1); assert.notEqual(S.activity.kind, 'eating');
  // (back from time away mid-way: it picks up where it was)
  const A = make({ rules: [{ type: 'manners' }] }); World.advance(A, T0 + HOUR); World.force(A, 'chores', { dishes: 5 }); World.force(A, 'chore', { what: 'dishes' });
  World.advance(A, A.clock.t + 4 * MIN); World.setAway(A, true, A.clock.t); World.setAway(A, false, A.clock.t + DAY);
  assert.equal(A.room.dishes, 3); assert.equal(A.activity.kind, 'chore'); World.advance(A, A.activity.until + MIN); assert.equal(A.room.dishes, 0);
});

test('the rule’s time comes while they’re still at it: they carry on and go over (done, but late, which weighs less), or leave it there (broken, and what’s done stays done)', () => {
  let over = 0, left = 0;
  const Discipline = require('../js/discipline.js');
  for (let seed = 1; seed <= 30; seed++) {
    const S = make({ rules: [{ type: 'chores', params: { time: '19:00' } }] }, seed), rule = S.rules.find(r => r.type === 'chores');
    // (a few minutes before its time, with a full sink: too late to finish by then)
    const due = World.nextAt(T0, 0, 19 * 60 + 15), t = due - 10 * MIN;
    World.advance(S, t); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.room.dishes = 10; World.force(S, 'chore', { what: 'dishes' }, t);
    const ev = World.advance(S, due + HOUR);
    const b = S.breaches.find(x => x.rule === rule.id);
    assert.ok(b, 'not done by its time, either way');
    if (ev.some(e => e.type === 'goingOver')) {
      over++; assert.ok(b.late, 'done, but late'); assert.ok(ev.some(e => e.type === 'washedUp'));
      const plain = Discipline.severity(Object.assign({}, b, { late: false }), rule), late = Discipline.severity(b, rule);
      assert.ok(late < plain, `late ${late} < ${plain}`);
    } else {
      left++; assert.ok(!b.late); assert.ok(S.room.dishes > 0 && S.room.dishes < 10, `left part done: ${S.room.dishes}`);
      assert.ok(ev.some(e => e.type === 'breach' && e.left === 'dishes'));
    }
  }
  assert.ok(over > 0 && left > 0, `went over ${over}, left it ${left}`);
  // (meaning to keep it, with time to spare: they start in time, and it's kept, rule's time and all)
  let kept = 0, early = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const S = make({ rules: [{ type: 'chores', params: { time: '19:00' } }] }, seed), rule = S.rules.find(r => r.type === 'chores');
    World.advance(S, T0 + 9 * HOUR); S.room.dishes = 6; S.needs.fed = 0.95; S.flags.intent = { chores: { due: World.nextAt(T0, 0, 19 * 60 + 15), keep: true } };
    const ev = World.advance(S, T0 + 12 * HOUR);
    const start = ev.find(e => e.type === 'choreStart' && e.what === 'dishes'), k = ev.find(e => e.type === 'kept' && e.rule === rule.id);
    if (k) kept++;
    if (start && start.t < World.nextAt(T0, 0, 19 * 60 + 15) - 12 * MIN) early++;
  }
  assert.ok(kept >= 24, `kept ${kept} of 30`); assert.ok(early >= 20, `started in time: ${early} of 30`);
});

test('told to do the washing-up late on: past their bedtime, it isn’t held against them, and you say so as you tuck them in', () => {
  const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] }), rule = S.rules.find(r => r.type === 'bedtime');
  const t = World.nextAt(T0, 0, 22 * 60 + 50);
  World.force(S, 'needs', { rest: 0.9, fed: 0.9, clean: 0.9 }); World.advance(S, t); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.flags.stayingUp = null;
  S.room.dishes = 12; World.force(S, 'answer', { next: 'does' });
  const r = World.chore(S, 'dishes', 'tell', t); assert.ok(r.started); assert.equal(r.until, t + 24 * MIN);
  const ev = World.advance(S, t + HOUR);
  assert.ok(ev.some(e => e.type === 'didAsked')); assert.equal(S.activity.kind, 'asleep');
  assert.ok(!S.breaches.some(b => b.rule === rule.id), 'not a breach');
  assert.ok(!ev.some(e => e.type === 'upLate'));
  assert.equal(S.flags.tuck.lateChore, 'dishes');
  const tk = World.tuckIn(S, t + 40 * MIN); assert.ok(tk.ok); assert.equal(tk.lateChore, 'dishes');
});

test('an early night, offered kindly when they’re worn out in the evening: not a consequence, and going early keeps the bedtime rule', () => {
  const setup = (seed, rest, hm) => {
    const S = make({ rules: [{ type: 'bedtime', params: { time: '23:00' } }] }, seed), t = World.nextAt(T0, 0, hm);
    World.force(S, 'needs', { rest: 0.9, fed: 0.9, clean: 0.9 }); World.advance(S, t);
    S.activity = { kind: 'idle', since: t }; S.pastime = null; S.flags.stayingUp = null; S.needs.rest = rest; S.flags.sulkUntil = 0;
    return { S, t };
  };
  // (not tired, or not the evening: it isn't offered)
  { const { S } = setup(1, 0.6, 20 * 60); assert.equal(World.status(S).earlyNight, false); assert.equal(World.earlyNight(S, S.clock.t).ok, false); }
  { const { S } = setup(1, 0.15, 14 * 60); assert.equal(World.status(S).earlyNight, false); }
  // (worn out at eight in the evening: glad of it, in bed now, the rule kept, nothing owed, and yours to tuck them in)
  const { S, t } = setup(1, 0.15, 20 * 60), rule = S.rules[0], k0 = rule.kept;
  assert.equal(World.status(S).earlyNight, true);
  const r = World.earlyNight(S, t);
  assert.ok(r.ok); assert.equal(r.answer, 'yes'); assert.ok(r.text);
  assert.equal(S.activity.kind, 'asleep'); assert.equal(rule.kept, k0 + 1);
  assert.ok(r.events.some(e => e.type === 'bed' && e.early));
  assert.equal(S.breaches.length, 0); assert.ok(!S.pending.some(p => p.kind === 'aftercare'));
  assert.ok(World.status(S).tuck); assert.ok(World.tuckIn(S, t + 5 * MIN).ok);
  // (at something of their own: sometimes the end of it first, then bed, by themselves)
  let soon = null;
  for (let seed = 1; seed < 40 && !soon; seed++) {
    const x = setup(seed, 0.25, 20 * 60); World.force(x.S, 'pastime', { what: 'tv' });
    if (!x.S.pastime) continue;
    const a = World.earlyNight(x.S, x.t); if (a.answer === 'soon') soon = { x, a };
  }
  assert.ok(soon, 'finishing what they’re at first, sometimes');
  assert.equal(soon.x.S.activity.kind, 'idle'); assert.ok(soon.a.until > soon.x.t && soon.a.until <= soon.x.t + 15 * MIN);
  const ev = World.advance(soon.x.S, soon.a.until + 5 * MIN);
  assert.equal(soon.x.S.activity.kind, 'asleep'); assert.ok(ev.some(e => e.type === 'bed' && e.early)); assert.equal(soon.x.S.pastime, null);
  // (sulking: they go, but without good grace, and it does nothing for how they feel about you)
  const sk = setup(2, 0.15, 20 * 60); sk.S.flags.sulkUntil = sk.t + HOUR;
  const a0 = sk.S.needs.attention, s = World.earlyNight(sk.S, sk.t);
  assert.equal(s.answer, 'sulk'); assert.equal(sk.S.activity.kind, 'asleep'); assert.equal(sk.S.needs.attention, a0);
});

test('the bed rule’s morning: meaning to keep it, they don’t sit down to anything till the bed’s made; not, the telly before the bed is the rule broken, caught if you see it, once', () => {
  const up = S => { World.force(S, 'sleep', {}, T0); World.force(S, 'wake', {}, T0 + MIN); World.force(S, 'needs', { fed: 1, rest: 1, clean: 1 }); };
  const stepUntil = (S, ok, present, end) => { const ev = []; for (let t = S.clock.t + MIN; t <= (end || T0 + 40 * MIN); t += MIN) { ev.push(...World.advance(S, t, { present })); if (ok(ev)) break; } return ev; };
  // (keeping it: nothing of their own till it's made)
  let keepers = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const S = make({}, seed); World.addRule(S, 'bed', {}, T0); up(S);
    S.flags.bedPlan = { make: 'made', keep: true, at: T0 + 25 * MIN };
    const ev = stepUntil(S, e => e.some(x => x.type === 'madeBed'), true);
    const made = ev.findIndex(e => e.type === 'madeBed'), sat = ev.findIndex(e => e.type === 'pastime');
    assert.ok(made >= 0, 'the bed’s made'); assert.ok(sat < 0 || sat > made, 'nothing of their own first');
    assert.ok(!S.breaches.some(b => b.type === 'bed')); keepers++;
  }
  assert.equal(keepers, 8);
  // (not keeping it, and you're there: caught at it, once; the half hour's up and it isn't counted again)
  let caught = 0;
  for (let seed = 1; seed <= 12 && caught < 2; seed++) {
    const S = make({}, seed), rule = World.addRule(S, 'bed', {}, T0); up(S);
    S.flags.bedPlan = { make: null, at: S.flags.bedBy };
    const ev = stepUntil(S, e => e.some(x => x.type === 'pastime'), true, T0 + 30 * MIN);
    const p = ev.find(e => e.type === 'pastime'); if (!p) continue;
    const b = ev.find(e => e.type === 'breach' && e.rule === rule.id);
    assert.ok(b && b.how === 'caught' && b.unmade === p.what, 'caught at it, the bed not made');
    assert.ok(typeof b.text === 'string' && b.text.length > 0);
    assert.equal(S.breaches.find(x => x.id === b.breach).status, 'known');
    World.advance(S, T0 + 2 * HOUR, { present: true });
    assert.equal(S.breaches.filter(x => x.type === 'bed').length, 1, 'once a morning');
    assert.ok(!S.evidence.some(e => e.rule === rule.id), 'nothing more to find');
    caught++;
  }
  assert.ok(caught >= 1, 'a pastime before the bed, seen');
  // (out of your sight: nothing yet; back while they're still at it, and the bed's still not made, caught)
  let walked = 0;
  for (let seed = 1; seed <= 12 && !walked; seed++) {
    const S = make({}, seed), rule = World.addRule(S, 'bed', {}, T0); up(S);
    S.flags.bedPlan = { make: null, at: S.flags.bedBy };
    stepUntil(S, e => e.some(x => x.type === 'pastime'), false, T0 + 25 * MIN);
    if (!S.pastime || S.room.bed === 'made') continue;
    assert.ok(S.pastime.unmade); assert.ok(!S.breaches.some(b => b.type === 'bed'));
    const ev = World.tick(S, S.clock.t + MIN);
    assert.ok(ev.some(e => e.type === 'breach' && e.rule === rule.id && e.how === 'caught' && e.unmade));
    walked++;
  }
  assert.equal(walked, 1);
  // (without the rule, it's theirs to do as they like; and the sandbox: a pastime forced on them with the bed still to make is caught)
  const N = make({}, 3); up(N); World.force(N, 'pastime', { what: 'tv' }, T0 + 2 * MIN);
  assert.equal(N.breaches.length, 0);
  const F = make({}, 3), rule = World.addRule(F, 'bed', {}, T0); up(F);
  const ev = World.force(F, 'pastime', { what: 'tv' }, T0 + 2 * MIN);
  assert.ok(ev.some(e => e.type === 'breach' && e.rule === rule.id && e.unmade === 'tv'));
  World.force(F, 'pastime', { what: 'games' }, T0 + 3 * MIN);
  assert.equal(F.breaches.filter(b => b.type === 'bed').length, 1, 'once');
});

test('the plant as a house rule: bone dry, it’s broken once till it’s watered; meaning to keep it, they water it before it gets there; told to water it and not, it’s a thing you asked', () => {
  // (not meaning to this time: the soil goes bone dry, and that's the evidence, once)
  let broke = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const S = make(tidy(0.1), seed), rule = World.addRule(S, 'plant'); World.advance(S, T0 + HOUR);
    const P = S.room.plant; P.water = 0.02; P.keep = false;
    for (let x = T0 + 2 * HOUR; x <= T0 + DAY; x += HOUR) { S.needs.structure = 0.1; World.advance(S, x); }
    const b = S.breaches.filter(v => v.rule === rule.id);
    assert.ok(b.length <= 1, 'broken once, not every hour it stays dry'); if (!b.length) continue;
    broke++;
    const e = S.evidence.find(v => v.breach === b[0].id); assert.ok(e); assert.equal(e.kind, 'dryPlant');
    // (watered, it can be let go dry again, and that's another time)
    assert.ok(World.chore(S, 'plant', 'water', S.clock.t).ok); World.advance(S, S.clock.t + 5 * MIN); assert.equal(P.broke, false, 'watered: a fresh start');
  }
  assert.ok(broke >= 6, `let go dry: ${broke} of 8`);
  // (meaning to: watered while the soil's only drying, and kept)
  let kept = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const S = make(tidy(0.1), seed), rule = World.addRule(S, 'plant'); World.advance(S, T0 + HOUR);
    const P = S.room.plant; P.water = 0.35; P.keep = true; const k = rule.kept;
    for (let x = T0 + 2 * HOUR; x <= T0 + 14 * HOUR; x += HOUR) World.advance(S, x);
    assert.ok(!S.breaches.some(v => v.rule === rule.id), 'no breach');
    if (rule.kept > k) kept++;
  }
  assert.ok(kept >= 7, `watered before it was dry, and kept: ${kept} of 8`);
  // (told to water it now, said later, and not done in the half hour: the soil's the evidence of a thing you asked)
  let told = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const S = make(tidy(0.1), seed); World.advance(S, T0 + HOUR); S.room.plant.water = 0.2;
    World.force(S, 'answer', { next: 'later' }); const r = World.chore(S, 'plant', 'tell', T0 + HOUR); assert.equal(r.answer, 'later');
    for (let x = T0 + HOUR + 10 * MIN; x <= T0 + 2 * HOUR; x += 10 * MIN) World.advance(S, x);
    const e = S.evidence.find(v => v.kind === 'toldPlant');
    if (e) { told++; assert.equal(S.breaches.find(b => b.id === e.breach).rule, 'told'); assert.match(e.text, /asked/); }
    else assert.ok(S.room.plant.water > 0.9, 'or they did it');
  }
  assert.ok(told > 0, `not done when told: ${told} of 8`);
});
