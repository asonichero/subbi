// Their feelings for you (js/world.js): they come with them, since this is something you agreed on together, so they start high. What you
// do decides whether they keep: unfairness, harshness, a grudge carried, being left alone, being left ill, all wear them down; steady care
// mends them, as fast as they forgive. Hurt, it shows; nearly gone, they keep their distance; gone, they ask for a serious talk.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sub = require('../js/sub.js'), Discipline = require('../js/discipline.js'), Save = require('../js/save.js'), Sim = require('../tools/simulate.js');
const { HOUR, DAY } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);      // (a Monday, eight in the morning, in UTC: tz 0)
const make = (seed, sub) => World.create({
  now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: Object.assign({ name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, sub),
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }, { type: 'manners' }, { type: 'treats' }],
});
const quiet = fn => { const log = console.log; console.log = () => {}; try { return fn(); } finally { console.log = log; } };
// (hour by hour, their needs held where they're put, so only what's being tested moves their feelings)
function hold(S, hours, needs, rel) {
  for (let h = 0; h < hours; h++) {
    const t = S.clock.t + HOUR; World.advance(S, t);
    World.force(S, 'needs', Object.assign({ fed: 0.8, rest: 0.8, clean: 0.8, structure: 0.8, fun: 0.8 }, needs), t);
    if (rel) World.force(S, 'rel', rel, t);
  }
}

test('they start with feelings for you, high, whoever they are; how readily they forgive is theirs', () => {
  for (const feelings of ['slowly', 'usual', 'easily']) {
    const S = make(1, { feelings });
    assert.equal(S.rel.desire, Sub.FEELINGS_START); assert.equal(World.feeling(S), 'warm'); assert.equal(World.status(S).feeling, 'warm');
  }
  assert.ok(Sub.FEELINGS_START >= World.WARM + 0.15, 'room to be hurt before it shows');
});

test('unfairness hurts them at once, harshness too; a fair consequence doesn’t', () => {
  assert.ok(Discipline.effects('unwarranted', 0, 1).rel.desire <= -0.05);
  assert.ok(Discipline.effects('harsh', 1, 1.9).rel.desire < 0);
  assert.ok(!Discipline.effects('fair', 1, 0).rel.desire && !Discipline.effects('lenient', 1, -1).rel.desire);
  const S = make(), before = S.rel.desire;
  const r = World.consequence(S, [], 'lines', { count: 10 }, T0 + HOUR);
  assert.equal(r.verdict, 'unwarranted'); assert.ok(S.rel.desire <= before - 0.05, `${before} → ${S.rel.desire}`);
});

test('a grudge carried wears their feelings down day by day, and so does being left without attention', () => {
  const calm = make(2), sore = make(2), alone = make(2);
  hold(calm, 24, { attention: 0.4 }, { resentment: 0 });
  hold(sore, 24, { attention: 0.4 }, { resentment: 0.7 });
  hold(alone, 24, { attention: 0.05 }, { resentment: 0 });
  assert.equal(calm.rel.desire, Sub.FEELINGS_START, 'nothing wrong, nothing lost');
  assert.ok(sore.rel.desire < calm.rel.desire - 0.02, `a grudge: ${sore.rel.desire}`);
  assert.ok(alone.rel.desire < calm.rel.desire - 0.015, `left alone: ${alone.rel.desire}`);
});

test('kept steady, with no grudge, they mend back to where they began, faster the more readily they forgive; aftercare can take them past it', () => {
  const mend = feelings => { const S = make(3, { feelings }); World.force(S, 'rel', { desire: 0.5, resentment: 0 }, T0); hold(S, 48, { attention: 0.9 }); return S.rel.desire; };
  const slow = mend('slowly'), usual = mend('usual'), easy = mend('easily');
  assert.ok(slow > 0.5 && slow < usual && usual < easy, `${slow} < ${usual} < ${easy}`);
  // (left to mend on their own, they come back to where they started, no further)
  const S = make(3, { feelings: 'easily' }); World.force(S, 'rel', { desire: Sub.FEELINGS_START - 0.02, resentment: 0 }, T0); hold(S, 72, { attention: 0.9 });
  assert.ok(Math.abs(S.rel.desire - Sub.FEELINGS_START) < 1e-9, `${S.rel.desire}`);
  // (aftercare, done well, deepens them a little)
  const A = Discipline.aftercare(S.sub, S.rel, { weight: 3, outcome: 'done', approaches: Sub.APPROACHES });
  assert.ok(A.rel.desire > S.rel.desire);
});

test('left on their own with a cold, they’re hurt; nursed through it, their feelings deepen', () => {
  const run = nurse => {
    const S = make(4); World.advance(S, T0 + HOUR); World.force(S, 'ill', { hours: 30 }, T0 + HOUR);
    const before = S.rel.desire;
    for (let h = 2; h < 60 && S.ill; h++) { World.advance(S, T0 + h * HOUR, { present: nurse }); if (nurse && S.ill) World.care(S, 'cuddle', T0 + h * HOUR); }
    assert.equal(S.ill, null, 'better');
    return S.memory.log.some(e => e.type === 'nursed') ? ['nursed', S.rel.desire - before] : S.memory.log.some(e => e.type === 'leftIll') ? ['left', S.rel.desire - before] : ['?', 0];
  };
  const [n, nd] = run(true), [l, ld] = run(false);
  assert.equal(n, 'nursed'); assert.equal(l, 'left');
  assert.ok(nd > ld + 0.04, `nursed ${nd}, left ${ld}`);
});

test('hurt, it shows: guarded, they greet you coolly, keep you at arm’s length in aftercare, and own up less', () => {
  const S = make(5);
  World.force(S, 'rel', { desire: 0.5 }, T0); assert.equal(World.feeling(S), 'hurt');
  World.force(S, 'rel', { desire: 0.2 }, T0); assert.equal(World.feeling(S), 'guarded');
  // (aftercare opens guarded, whatever it was for, and closes short)
  S.pending.push({ id: 'pa', kind: 'aftercare', t: T0, consequence: 'lines', weight: 2, outcome: 'done', compliance: 0, mood: null });
  const steps = World.aftercareSteps(S, 'pa');
  const Lines = require('../js/lines.js');
  assert.ok(Lines.AFTER.any.open.guarded.includes(steps[0].text), steps[0].text); assert.equal(steps[steps.length - 1].text, Lines.AFTER.any.closeGuarded);
  // (warm, it opens fondly more often than not)
  const W = make(5); let fond = 0;
  for (let i = 0; i < 40; i++) { W.pending = [{ id: 'pa', kind: 'aftercare', t: T0, consequence: 'lines', weight: 2, outcome: 'done', compliance: 0, mood: null }]; if (Lines.AFTER.any.open.fond.includes(World.aftercareSteps(W, 'pa')[0].text)) fond++; }
  assert.ok(fond >= 12 && fond <= 36, `fond ${fond}/40`);
  // (asked about what they did, hurt, they own up less often)
  const owned = desire => {
    let n = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const R = make(seed); World.advance(R, T0 + HOUR); World.force(R, 'rel', { desire }, R.clock.t);
      World.force(R, 'breach', { type: 'treats', how: 'evidence' }, R.clock.t);
      const e = R.evidence[R.evidence.length - 1]; if (World.ask(R, e.id, R.clock.t).answer === 'owned') n++;
    }
    return n;
  };
  const warm = owned(0.8), guarded = owned(0.1);
  assert.ok(guarded < warm - 6, `owned up: warm ${warm}, guarded ${guarded} of 120`);
});

test('worn away, they ask for a serious talk about it; listened to, it puts a little back', () => {
  const S = make(6);
  hold(S, 3 * 24 + 2, { attention: 0.6 }, { desire: 0.1, resentment: 0.3 });
  assert.equal(S.bond.status, 'talk'); assert.equal(S.bond.reason, 'hurt');
  assert.ok(S.pending.some(p => p.kind === 'talk' && p.text));
  const before = S.rel.desire; World.talk(S, 'listen', S.clock.t);
  assert.equal(S.bond.status, 'together'); assert.ok(S.rel.desire >= before + 0.09, `${before} → ${S.rel.desire}`);
});

test('a save from before: their feelings start where a new sub’s would, at least', () => {
  const S = make(7); S.v = 4; S.rel.desire = 0.2;
  const back = Save.fromJSON(JSON.stringify({ app: 'subbi', v: 4, saved: S.clock.t, state: S }));
  assert.equal(back.v, World.V); assert.equal(back.rel.desire, Sub.FEELINGS_START);
  S.v = 4; S.rel.desire = 0.95;
  assert.equal(Save.fromJSON(JSON.stringify({ app: 'subbi', v: 4, saved: S.clock.t, state: S })).rel.desire, 0.95);
});

test('balance: looked after, their feelings keep (and deepen a little); unfair now and then, they wear away while trust still grows', () => {
  const kept = quiet(() => Sim.run('attentive', 28, 'overt', 11));
  assert.ok(kept.rel.desire >= Sub.FEELINGS_START, `attentive: ${kept.rel.desire}`);
  // (six weeks of it is chaotic, one seed to the next, so over six: their feelings worn down, and trust still above where it started)
  let worn = 0, trust = 0; const seeds = [11, 12, 13, 14, 15, 16];
  for (const seed of seeds) { const S = quiet(() => Sim.run('unkind', 42, 'charm', seed)); worn += S.rel.desire / seeds.length; trust += S.rel.comfort / seeds.length; }
  assert.ok(worn < Sub.FEELINGS_START - 0.08, `unkind, six weeks: ${worn}`);
  assert.ok(trust > Sub.startRel(Sub.STYLES.charm).comfort, `trust still grows: ${trust}`);
});
