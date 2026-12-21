// A spanking, played headless (js/correction.js): Thorn's session logic without the 3D. Distress rises through the bands with their lines;
// their word stops it at once and nothing overrides it; ending is soothing, then dressing, then the result; a hand back over the seat waits
// for you; their terms and the position limit what it's given with; clothes blunt the sting; defiance drains into compliance, or into
// resentment where it's harsh; and the same seed plays the same way.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const Correction = require('../js/correction.js'), Sub = require('../js/sub.js'), Rng = require('../js/rng.js'), Lines = require('../js/lines.js'), Pain = require('../js/pain.js');
const profile = o => Sub.create(Object.assign({ name: 'Robin', age: 25, word: 'Lantern', style: 'overt', pronouns: 'she' }, o), Rng.create(3));
const DT = 1 / 30;
function scene(o) {
  const p = (o && o.profile) || profile(), said = [], events = [];
  const c = Correction.create(Object.assign({ profile: p, rel: Sub.startRel(p), rng: Rng.create(11), voice: Lines.voice({ profile: p, title: 'Sir', rng: Rng.create(5) }), warm: 1 }, o || {}));
  c.on((type, d) => { events.push(type); if (type === 'say') said.push(d); });
  return { c, said, events, p };
}
const run = (c, secs, each) => { for (let t = 0; t < secs && !c.result; t += DT) { if (each) each(c); c.update(DT); } };

test('placed: you say where, and they answer in their own way; distress rises as it runs and fades when it stops', () => {
  const { c, said } = scene({ clothes: { bottoms: 'down', under: 'down' } });
  run(c, 2.5); assert.equal(said[0].who, 'you'); assert.match(said[0].text, /knee|lap/i); assert.equal(said[1].who, 'sub');
  assert.equal(c.phase().key, 'placed');
  c.run(true); run(c, 30, x => x.covering && x.takeHand());
  assert.ok(c.hits > 20 && c.distress() > 0.15, `${c.hits} hits, ${c.distress()}`);
  c.run(false); const d = c.distress(); run(c, 20); assert.ok(c.distress() < d);
  assert.ok(Object.values(c.marks).some(m => m > 0.1), 'marks where it landed');
});

test('their word: past the too-harsh bar it’s called, everything stops at once, and it can’t be overridden', () => {
  const { c, said, events } = scene({ clothes: { bottoms: 'down', under: 'down' }, position: 'table', implement: 'hairbrush' });
  c.set({ strength: 1.5, pace: 2 }); c.run(true);
  run(c, 400);
  assert.ok(events.includes('word')); assert.equal(c.result.outcome, 'word');
  assert.ok(said.some(s => s.who === 'sub' && /Red/.test(s.text)), 'they say their word');
  assert.ok(c.result.peak >= Pain.PAIN.TOO_HARSH, 'it was called at the bar');
  const hits = c.hits; assert.equal(c.run(true), false, 'no running it again'); run(c, 5); assert.equal(c.hits, hits);
  assert.equal(c.end(), false); assert.ok(c.result.resentment >= 0.12, 'taken past what they could bear: resented');
});

test('the end: soothing, then dressing, then the result Thorn’s summary reads', () => {
  const { c, said } = scene({ clothes: { bottoms: 'down', under: 'down' } });
  c.run(true); run(c, 20, x => x.covering && x.takeHand());
  assert.ok(c.end()); assert.equal(c.st.soothe, true); assert.equal(c.phase().key, 'ending');
  run(c, 10);
  const r = c.result; assert.ok(r, 'over'); assert.equal(r.outcome, 'done'); assert.deepEqual(c.clothes, { top: 'down', bottoms: 'up', under: 'up' }, 'dressed again');
  for (const k of ['hits', 'peak', 'band', 'position', 'defiance', 'compliance', 'resentment', 'implements', 'marks', 'duration']) assert.ok(k in r, k);
  assert.deepEqual(r.implements, ['hand']); assert.ok(said.some(s => s.key === 'soothe'));
});

test('(Subbi) the end with the hairbrush: it goes down first, and they’re soothed with your hand', () => {
  const { c } = scene({ clothes: { bottoms: 'down', under: 'down' }, implement: 'hairbrush' });
  c.run(true); run(c, 6, x => x.covering && x.takeHand());
  assert.ok(c.end()); assert.equal(c.st.soothe, false, 'not soothed with the brush'); assert.equal(c.st.implement, 'hairbrush');
  let seen = null; run(c, 10, x => { if (seen === null && x.st.soothe) seen = x.st.implement; });
  assert.equal(seen, 'hand', 'the hand, by the time the soothing starts'); assert.equal(c.result.outcome, 'done');
  assert.ok(c.result.implements.includes('hairbrush'));
});

test('a hand back over their seat waits for you: told once, then the wrist held for the rest of it', () => {
  const p = profile({ style: 'overt' }), rel = Object.assign(Sub.startRel(p), { defiance: 0.9, submission: 0 });
  const { c, events } = scene({ profile: p, rel, clothes: { bottoms: 'down', under: 'down' }, rng: Rng.create(2) });
  c.run(true);
  let saw = false; run(c, 120, x => { if (x.covering && !saw) { saw = true; } });
  assert.ok(events.includes('cover'), 'a defiant sub covers'); assert.ok(c.covering, 'and it waits'); assert.equal(c.st.running, false, 'the run stops for it');
  assert.equal(c.run(true), false, 'no running over a hand');
  assert.ok(c.takeHand()); run(c, 2); assert.ok(c.pinned, 'held from then on'); assert.ok(c.run(true));
});

test('what it’s given with: within their terms and the position', () => {
  const p = profile({ limits: { consequences: Sub.CONSEQUENCES, implements: ['hairbrush', 'paddle'] } });
  const otk = scene({ profile: p }).c; assert.deepEqual(otk.implements(), ['hand', 'hairbrush', 'paddle'], 'across the knee, whatever’s in their terms; the belt isn’t');
  assert.equal(otk.implement('belt'), false); assert.ok(otk.implement('paddle')); assert.equal(otk.st.implement, 'paddle');
  const table = scene({ profile: p, position: 'table' }).c; assert.deepEqual(table.implements(), ['hand', 'hairbrush', 'paddle']);
  const handOnly = scene({ profile: profile({ limits: { consequences: Sub.CONSEQUENCES, implements: [] } }) }).c; assert.deepEqual(handOnly.implements(), ['hand']);
});

test('clothes take the edge off it, and the same seed plays the same way', () => {
  const go = clothes => { const { c } = scene({ clothes, rng: Rng.create(7) }); c.run(true); run(c, 15, x => x.covering && x.takeHand()); return [c.distress(), c.hits]; };
  const [bare] = go({ bottoms: 'down', under: 'down' }), [clad] = go({ bottoms: 'up', under: 'up' });
  assert.ok(clad < bare, `${clad} < ${bare}`);
  assert.deepEqual(go({ bottoms: 'down', under: 'down' }), go({ bottoms: 'down', under: 'down' }));
  const { c } = scene({}); assert.ok(c.dress({ under: 'down' })); assert.equal(c.st.running, false);
  run(c, 3); assert.deepEqual(c.clothes, { top: 'down', bottoms: 'down', under: 'down' }, 'lowering underwear lowers what’s over it first');
});

test('defiance drains as it goes: to compliance at a steady pace, to resentment by main force past the edge', () => {
  const p = profile(), rel = Object.assign(Sub.startRel(p), { defiance: 0.6 });
  const steady = scene({ profile: p, rel, clothes: { bottoms: 'down', under: 'down' } }).c;
  steady.run(true); run(steady, 240, x => { if (x.covering) x.takeHand(); if (x.distress() > 1.05) x.run(false); else if (!x.st.running && !x.covering) x.run(true); });
  steady.end(); run(steady, 10);
  const hard = scene({ profile: p, rel, clothes: { bottoms: 'down', under: 'down' }, position: 'table', implement: 'hairbrush' }).c;
  hard.set({ strength: 1.5, pace: 1.75 }); hard.run(true); run(hard, 240, x => { if (x.distress() > 1.85) { x.run(false); x.end(); } });
  run(hard, 10);
  const a = steady.result, b = hard.result;
  assert.ok(a.defiance.to < a.defiance.from - 0.2, 'broken');
  assert.ok(a.compliance > a.resentment, `steady: ${a.compliance} compliance, ${a.resentment} resentment`);
  assert.ok(b.resentment > a.resentment, `harsh: ${b.resentment} resentment`);
});

test('(Subbi) the pace: at a steady pace, firm, the hand over clothes reaches the edge in about two minutes; the hairbrush on bare skin in under one', () => {
  const at = (implement, clothes) => {
    const p = profile(), { c } = scene({ profile: p, rel: Object.assign(Sub.startRel(p), { defiance: 0 }), implement, clothes, rng: Rng.create(4) });
    c.run(true); let t = 0;
    while (c.distress() < 1 && t < 400) { run(c, 1, x => { if (x.covering) x.takeHand(); if (!x.st.running) x.run(true); }); t++; }
    return t;
  };
  const hand = at('hand', { bottoms: 'up', under: 'up' }), brush = at('hairbrush', { bottoms: 'down', under: 'down' });
  assert.ok(hand > 80 && hand < 160, `the hand over clothes: ${hand}s`);
  assert.ok(brush > 25 && brush < 60, `the hairbrush on bare skin: ${brush}s`);
});

// Their colours, in play (lights): yellow, with why, when something's off; green, put right; red, carried on as you were; and asked.
test('in play, their colours: yellow when it’s too fast, too hard or the implement, green once it’s put right, red if it isn’t', () => {
  const play = (o, each, secs) => {
    const p = profile(); p.limits.implements = ['hand', 'hairbrush'];
    const x = scene(Object.assign({ profile: p, lights: true, covers: false, clothes: { bottoms: 'down', under: 'down' }, warm: 0 }, o)), L = [];
    x.c.on((t, d) => { if (t === 'light') L.push(d.color + (d.why ? ':' + d.why : '')); });
    x.c.run(true);
    run(x.c, secs || 60, c => { if (each) each(c); if (!c.st.running && !c.st.swing && !c.st.ending && c.lights.color !== 'yellow') c.run(true); });
    return Object.assign(x, { L });
  };
  // (steady and firm: warmed up, then past the edge, and no colours at all: past the edge is what play's for)
  const ok = play({}, null, 90); assert.deepEqual(ok.L, []); assert.ok(ok.c.lights.warm === 1 && ok.c.distress() > 1, 'warm, and past the edge');
  // (fast from cold: yellow, and it pauses; slowed, green; carried on as it was, red, and it stops, as their word does)
  const f = play({}, c => { if (c.hits === 0) c.set({ pace: 2 }); if (!c.st.running && !c.st.swing && c.st.phase === 'turn') c.run(true); }, 20); assert.equal(f.L[0], 'yellow:fast'); assert.ok(f.said.some(s => /Yellow/.test(s.text)));
  assert.equal(f.c.result.outcome, 'red'); assert.ok(f.c.result.lights.red && f.events.includes('red')); assert.equal(f.c.phase().key, 'red');
  const g = play({}, c => { if (c.hits === 0) c.set({ pace: 2 }); if (c.lights.color === 'yellow') c.set({ pace: 1 }); }, 30);
  assert.deepEqual(g.L.slice(0, 2), ['yellow:fast', 'green']); assert.ok(!g.c.result); assert.ok(g.said.some(s => /Green/.test(s.text)));
  // (the hairbrush from cold: not to hand at all, only your hand. Halfway warm, it's fine, unless it's one they've gone off today)
  const b = play({ implement: 'hairbrush' }, null, 2); assert.equal(b.c.st.implement, 'hand'); assert.equal(b.c.implement('hairbrush'), false);
  const w = play({}, c => { if (c.warm >= 0.5 && c.st.implement === 'hand') { c.run(false); if (!c.st.swing) assert.ok(c.implement('hairbrush')); } }, 60);
  assert.ok(w.c.st.implement === 'hairbrush' || w.c.result, 'in hand once warm');
  assert.ok(!w.L.includes('yellow:implement') || w.c.lights.off === 'hairbrush', w.L.join(' '));
  // (near their limit, too much: yellow, and a moment's rest is green; the third time, for the same thing, unasked, it's red)
  const m = play({}, c => { if (c.lights.warm >= 1) c.set({ pace: 2, strength: 1.5 }); }, 200);
  assert.ok(m.L.includes('yellow:much'), m.L.join(' ')); assert.equal(m.c.result && m.c.result.outcome, 'red'); assert.equal(m.L.filter(x => x === 'yellow:much').length, 2);
  assert.ok(!m.events.includes('word'), 'red came first');
  // (asked: green, or yellow early, before it's built; and a correction has no colours)
  let a1 = false; const a = play({}, c => { if (c.hits >= 3 && !a1) { a1 = true; c.checkIn(); } }, 6);
  assert.ok(a.said.some(s => s.who === 'you' && /[Cc]olour/.test(s.text)) && a.said.some(s => /Green/.test(s.text)), a.said.map(s => s.text).join(' / '));
  const plain = scene({ clothes: { bottoms: 'down', under: 'down' } }); assert.equal(plain.c.lights, null); assert.equal(plain.c.checkIn(), false);
});

test('(Subbi) warmed up first, in every spanking: your hand only till they’re warm; the hairbrush and the spoon from halfway, the paddle and the belt from three-quarters', () => {
  const p = profile({ limits: { consequences: Sub.CONSEQUENCES, implements: ['hairbrush', 'spoon', 'paddle', 'belt'] } });
  const { c } = scene({ profile: p, warm: 0, implement: 'paddle', covers: false, clothes: { bottoms: 'down', under: 'down' } });
  assert.equal(c.st.implement, 'hand', 'not warm: it starts with your hand'); assert.equal(c.warm, 0);
  assert.equal(c.implement('hairbrush'), false); assert.equal(c.move('arm', 'belt', { counted: false }), false);
  const smack = n => { for (let i = 0; i < n; i++) { assert.ok(c.strike()); run(c, 1.6); } };
  smack(12); assert.ok(Math.abs(c.warm - 0.5) < 1e-9, `a dozen: ${c.warm}`);
  assert.ok(c.warmFor('spoon') && !c.warmFor('paddle'));
  assert.ok(c.implement('spoon')); assert.equal(c.implement('paddle'), false);
  assert.ok(c.implement('hand')); smack(6); assert.ok(c.warmFor('paddle')); assert.ok(c.implement('paddle'));
  // (warm already: the correction test's, straight in with it)
  assert.equal(scene({ profile: p, warm: 0.75, implement: 'paddle' }).c.st.implement, 'paddle');
  c.end(); run(c, 10); assert.equal(c.result.warm, 0.75);
});

// (their attitude, called, in play: their colours go, and it carries on as a correction, their word alone stopping it)
test('(Subbi) play no more: their colours go, and their word alone stops it', () => {
  const { c } = scene({ lights: true, covers: false, clothes: { bottoms: 'down', under: 'down' } });
  c.run(true); run(c, 4); c.run(false); run(c, 1);
  assert.ok(c.lights); assert.ok(c.unlight()); assert.equal(c.lights, null); assert.equal(c.checkIn(), false); assert.equal(c.unlight(), false);
  c.set({ strength: 1.5, pace: 2 }); c.run(true); run(c, 400);
  assert.equal(c.result.outcome, 'word', 'too much is their word now, not red'); assert.ok(c.result.lights && c.result.lights.off);
});

test('(Subbi) the wooden spoon: more than the hand, less than the hairbrush; across your knee or over the arm, as it comes, or counted', () => {
  const one = k => { const p = Pain.createPain({ tolerance: 0.5, resilience: 0.5 }); p.hit({ implement: k, strength: 1, speed: 1 }); return p.level(); };
  assert.ok(one('spoon') > one('hand') && one('spoon') < one('hairbrush'), 'hand < spoon < hairbrush');
  assert.ok(Pain.PAIN.implement.spoon.sting > Pain.PAIN.implement.hairbrush.sting, 'and stingier');
  const p = profile({ limits: { consequences: Sub.CONSEQUENCES, implements: ['hairbrush', 'spoon', 'paddle', 'belt'] } });
  assert.deepEqual(scene({ profile: p }).c.implements(), ['hand', 'hairbrush', 'spoon', 'paddle'], 'across your knee');
  assert.deepEqual(scene({ profile: p, position: 'arm' }).c.implements(), ['hand', 'hairbrush', 'spoon', 'paddle', 'belt'], 'over the arm: anything, and the belt only there');
  const { c } = scene({ profile: p, clothes: { bottoms: 'down', under: 'down' } });
  assert.deepEqual(c.counts(), ['paddle', 'belt'], 'counted in a correction: the paddle and the belt, not the spoon');
  assert.ok(c.implement('spoon')); assert.equal(c.st.implement, 'spoon');
  // (a role play's part: the spoon, counted, each stroke a full one)
  const strokes = counted => { const { c } = scene({ profile: p, clothes: { bottoms: 'down', under: 'down' } }); run(c, 3);
    if (counted) { assert.ok(c.move('otk', 'spoon', { counted: true })); run(c, 1.5); assert.equal(c.st.counted, true); } else c.implement('spoon');
    for (let i = 0; i < 6; i++) { if (c.covering) c.takeHand(); c.strike(); run(c, 1.2); } return c.distress(); };
  assert.ok(strokes(true) > strokes(false) * 1.5, 'counted strokes tell more than quick smacks');
  // (unagreed, it isn't there)
  const no = scene({ profile: profile({ limits: { consequences: Sub.CONSEQUENCES, implements: ['hairbrush'] } }) }).c;
  assert.equal(no.implement('spoon'), false); assert.ok(!no.implements().includes('spoon'));
});

test('a role play’s own part: in place at once, counted, slow; the bar settled to leave room for the count, which comes to about the edge and no further', () => {
  for (const [k, pos, n] of [['spoon', 'otk', 18], ['belt', 'arm', 20], ['paddle', 'otk', 24], ['hairbrush', 'arm', 12]]) {
    const p = profile({ limits: { implements: ['hand', 'hairbrush', 'spoon', 'paddle', 'belt'] } });
    const { c, said } = scene({ profile: p, clothes: { bottoms: 'down', under: 'down' }, keep: k });
    // (warmed up, hard, well past the edge: then the part, and the bar comes down for it)
    c.set({ strength: 1.5, pace: 1.5 }); c.run(true); run(c, 60, x => x.covering && x.takeHand()); c.run(false); run(c, 1);
    const before = c.distress(); assert.ok(before > 1.4, `${k}: warmed to ${before.toFixed(2)}`);
    assert.ok(c.part(pos, k, n), k);
    assert.ok(c.distress() < before - 0.2, `${k}: settled from ${before.toFixed(2)} to ${c.distress().toFixed(2)}`);
    assert.deepEqual([c.st.position, c.st.implement, c.st.counted, c.st.pace], [pos, k, true, 0.75], k);
    // (the count, slowly, a wait between)
    const s0 = said.length;
    for (let i = 0; i < n && !c.result; i++) { assert.ok(c.strike(), `${k} stroke ${i + 1}`); run(c, 3, x => x.covering && x.takeHand()); }
    assert.ok(said.slice(s0).some(x => x.who === 'you'), 'the role’s word for it');
    assert.ok(c.distress() >= 0.95 && c.distress() < 1.6, `${k}: ${n} counted ends at ${c.distress().toFixed(2)}`);
    assert.ok(!c.st.red && !c.st.word, k);
  }
  // (low already: it isn't raised; and not in their terms, no part)
  const { c } = scene({ profile: profile({ limits: { implements: ['hand', 'spoon'] } }) });
  c.run(true); run(c, 8); c.run(false); const d = c.distress();
  assert.equal(c.part('arm', 'belt', 12), false);
  assert.ok(c.part('otk', 'spoon', 10)); assert.ok(c.distress() <= d + 1e-9);
});

test('a role play’s own part, in play: the wait between strokes is yours to give; too quick isn’t a colour, but it builds faster', () => {
  const go = gap => {
    const p = profile({ limits: { implements: ['hand', 'hairbrush', 'spoon', 'paddle', 'belt'] } });
    const { c } = scene({ profile: p, lights: true, covers: false, clothes: { bottoms: 'down', under: 'down' }, keep: 'spoon' }), L = [];
    c.on((t, d) => { if (t === 'light') L.push(d.color + (d.why ? ':' + d.why : '')); });
    // (warmed up first, steadily: then the part)
    c.run(true); run(c, 60, x => x.covering && x.takeHand()); c.run(false); run(c, 1); assert.equal(c.lights.warm, 1); L.length = 0;
    assert.ok(c.part('otk', 'spoon', 12));
    // (each as soon as the last is done, or a wait after it)
    for (let i = 0; i < 6 && !c.result; i++) {
      assert.ok(c.strike(), `stroke ${i + 1}`); for (let t = 0; t < 5 && (c.swing || c.covering); t += DT) { if (c.covering) c.takeHand(); c.update(DT); } run(c, gap);
    }
    return { c, L, d: c.distress() };
  };
  const quick = go(0), slow = go(2);
  assert.ok(!quick.L.includes('yellow:fast') && !slow.L.includes('yellow:fast'), quick.L.join(' ') + ' / ' + slow.L.join(' '));
  assert.ok(quick.d > slow.d, `quick ${quick.d.toFixed(2)}, slow ${slow.d.toFixed(2)}`);
});

test('(Subbi) counted where they are, with whatever’s in your hand: each stroke a full one, and back to as it comes', () => {
  const p = profile({ limits: { consequences: Sub.CONSEQUENCES, implements: ['hairbrush', 'spoon', 'paddle', 'belt'] } });
  const { c } = scene({ profile: p, clothes: { bottoms: 'down', under: 'down' } });
  assert.ok(c.implement('paddle')); assert.equal(c.st.counted, false, 'nothing counted of itself');
  assert.ok(c.count(true)); assert.equal(c.st.counted, true);
  assert.ok(c.count(false)); assert.equal(c.st.counted, false);
  assert.ok(c.implement('hand')); assert.ok(c.count(true)); assert.equal(c.st.counted, false, 'the hand: a smack, as ever');
});
