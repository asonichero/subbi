// The dynamic, and role play (js/world.js's SCENES): maintenance, a correction for a modest something, yours to call; "you asked for it" and
// "because I want to", as play; five role plays.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Lines = require('../js/lines.js');
const { HOUR, DAY, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0), t = T0 + 9 * HOUR;
const WARM = { comfort: 0.85, submission: 0.75, desire: 0.95, defiance: 0.05, resentment: 0 };
const ready = (seed, rel, needs) => {
  const S = World.create({ now: T0, tz: 0, seed, title: 'Sir', sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
    rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }] });
  Object.assign(S.rel, rel || WARM); World.advance(S, t, { present: true });
  S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0; for (const k in S.needs) S.needs[k] = needs == null ? 0.8 : needs;
  return S;
};

test('eight, each with its lines: in character, out of it, every manner, and however strangers call you', () => {
  assert.deepEqual(Object.keys(World.SCENES), ['maintenance', 'asked', 'want', 'late', 'speeding', 'library', 'cards', 'chef']);
  assert.deepEqual(Object.keys(World.SCENES).filter(k => World.SCENES[k].group === 'dynamic'), ['maintenance', 'asked', 'want']);
  assert.deepEqual(World.ROLES, ['late', 'speeding', 'library', 'cards', 'chef']);
  const S = ready(1), rng = require('../js/rng.js').create(3);
  for (const id of ['maintenance', 'asked', 'want']) for (const m of ['cheeky', 'sorry', 'sulky']) for (const p of ['open', 'reply', 'place', 'start', 'end', 'edge', 'after'].concat(id === 'maintenance' ? [] : ['mid'])) {
    const l = Lines.scene(id, p, World.ctx(S, { rng }), null, m); assert.ok(l && !/[{}]/.test(l), `${id} ${p} ${m}: ${l}`);
  }
  // (every line of every role, as each part they play, with you called Sir, Ma'am or nothing at all)
  const facts = { n: 'twelve', N: 'Twelve', mon: 'three', wed: 'five', today: 'eight', total: 'sixteen', over: 'twelve', speed: 'forty-two', days: 'ten', books: 'three',
    hands: 'eight', aces: 'two', found: 'two', card: 'the four of clubs', plates: 'three', table: 'six' };
  for (const addr of ['sir', 'maam', 'neither']) {
    S.player.address = addr;
    for (const id of World.ROLES) {
      const a = World.roleAddress(S, id), ctx = World.ctx(S, { rng, fills: Object.assign({ you: a, You: a }, facts) }), D = Lines.SCENE[id];
      assert.equal(a, { late: 'Boss', speeding: 'Officer', chef: 'Chef' }[id] || World.ADDRESS[addr]);
      assert.ok(!D.off && !D.settle, 'nobody’s let off');
      const parts = ['open', 'charge', 'reckon', 'reckonHand', 'reckonReply', 'place', 'start', 'mid', 'edge', 'end', 'part', 'there', 'after'].concat(World.SCENES[id].part.position === 'arm' ? ['move'] : []);
      D.beats.forEach((B, i) => { parts.push(`beats.${i}.her`); for (const k of Object.keys(B).filter(k => k !== 'her')) for (const x of Object.keys(B[k]).filter(x => x !== 'label')) parts.push(`beats.${i}.${k}.${x}`); });
      for (const m of ['contrite', 'stubborn', 'cheeky']) for (const p of parts) for (let k = 0; k < 4; k++) {
        const l = Lines.scene(id, p, ctx, null, m); assert.ok(l && !/[{}]/.test(l), `${addr} ${id} ${p} ${m}: ${l}`);
        if (addr === 'neither' && !World.SCENES[id].address.match(/^[A-Z]/)) assert.ok(!/Sir|Ma’am/.test(l), `${id} ${p}: ${l}`);
      }
      for (const k of ['press', 'hear', 'bluff']) assert.ok(Lines.scene(id, 'labels.' + k, ctx), `${id} ${k} label`);
      for (const k of Object.keys(D.count || {})) assert.ok(!/[{}]/.test(Lines.scene(id, 'count.' + k, Object.assign({}, ctx, { fills: Object.assign({}, ctx.fills, { num: 'six', Num: 'Six', missed: 'five', Missed: 'Five' }) }), null, 'cheeky')), `${id} count ${k}`);
    }
  }
  S.player.address = 'sir';
  for (const p of ['you', 'tooHard', 'sour', 'more', 'unnoticed', 'real', 'heeded', 'fav']) assert.ok(Lines.sceneOut(p, World.ctx(S, { rng })));
  for (const k of ['light_yellow_fast', 'light_yellow_hard', 'light_yellow_implement', 'light_yellow_much', 'light_green', 'light_greenAsked', 'light_red', 'scene_no_red', 'scene_yesFav']) assert.ok(Lines.say(k, World.ctx(S, { rng })), k);
  assert.ok(/the hairbrush/.test(Lines.say('askSceneImpl', World.ctx(S, { rng, fills: { impl: 'the hairbrush' } }))));
  for (const id of World.ROLES) assert.ok(Lines.say('askRole_' + id, World.ctx(S, { rng, fills: { you: World.roleAddress(S, id), You: World.roleAddress(S, id) } })), id);
  assert.ok(Lines.you('light_ask', World.ctx(S, { rng })));
  assert.equal(Lines.words(0), 'zero'); assert.equal(Lines.words(42), 'forty-two'); assert.equal(Lines.words(30, true), 'Thirty');
});

test('what strangers call you: Sir, Ma’am or neither; an older save’s, from what they call you; and it can be changed', () => {
  const S = ready(1); delete S.player.address;
  for (const [t, a] of [['Sir', 'sir'], ['Ma’am', 'maam'], ['Ma\'am', 'maam'], ['Miss', 'maam'], ['Boss', 'neither'], ['Captain', 'neither']]) { S.player.title = t; delete S.player.address; assert.equal(World.strangers(S), a, t); }
  const N = World.create({ now: T0, tz: 0, seed: 2, title: 'Ma’am', sub: { name: 'Sam', age: 30, pronouns: 'he', word: 'Harbour' } }); assert.equal(N.player.address, 'maam');
  const O = World.create({ now: T0, tz: 0, seed: 2, title: 'Ma’am', address: 'neither', sub: { name: 'Sam', age: 30, pronouns: 'he', word: 'Harbour' } }); assert.equal(O.player.address, 'neither');
  World.editYou(O, { address: 'sir' }, T0 + MIN); assert.equal(O.player.address, 'sir'); assert.equal(World.roleAddress(O, 'cards'), 'Sir'); assert.equal(World.roleAddress(O, 'chef'), 'Chef');
});

// (a correction's result, as js/correction.js gives it)
const res = (o) => Object.assign({ outcome: 'done', hits: 30, peak: 0.9, band: 'struggling', defiance: { from: 0.2, to: 0.05 }, compliance: 0.1, resentment: 0, implements: ['hand'], marks: { cheekL: 0.3, cheekR: 0.3 }, moves: [], salve: false }, o);
test('maintenance: yours to call, never refused; played as a correction, a verdict, then aftercare and nothing after it; more than twice a week is harsh', () => {
  const S = ready(2);
  // (still marked, and it isn't refused: part of the dynamic)
  S.marks = { cheekL: 0.5, cheekR: 0.5 }; S.flags.markedAt = t - HOUR; S.flags.tender = true;
  assert.equal(World.sceneNo(S, t), 'sore');
  const r = World.maintain(S, t); assert.ok(r.ok, r.reason); assert.ok(r.you && r.text && r.profile && r.rel); assert.equal(S.scene.kind, 'maintenance');
  assert.ok(r.sev > 1.3 && r.sev <= World.MAINT_SEV); assert.equal(World.sceneStart(ready(2), 'maintenance', t).reason, 'none', 'not as play');
  const b0 = S.breaches.length, out = World.spanked(S, res(), t + 6 * MIN);
  assert.equal(out.verdict, 'fair'); assert.ok(out.maintenance); assert.equal(S.breaches.length, b0, 'nothing on the list');
  assert.equal(S.flags.lastMaintenance, t + 6 * MIN); assert.ok(S.memory.log.some(e => e.type === 'maintenance'));
  const p = S.pending.find(x => x.id === out.aftercare); assert.ok(p && p.maintenance); assert.deepEqual(World.followUps(S, p.id, t + 7 * MIN), ['end'], 'aftercare, nothing after it');
  // (light is fine: how much is yours to say)
  const L = ready(3); World.maintain(L, t); assert.equal(World.spanked(L, res({ hits: 6, peak: 0.2 }), t + MIN).verdict, 'fair');
  // (too much for what it is: harsh, and it costs; the more so after a recent spanking, when it stands for less)
  const H = ready(4), h = World.maintain(H, t); const ho = World.spanked(H, res({ peak: 1.5, implements: ['hand', 'paddle'] }), t + MIN); assert.equal(ho.verdict, 'harsh');
  assert.ok(H.memory.log.some(e => e.type === 'harsh'), 'and the ladder’s calm starts again');
  const N = ready(5); N.memory.log.push({ t: t - 6 * HOUR, type: 'spanking', d: { verdict: 'fair', hits: 30 }, s: 0.7 }); assert.ok(World.maintain(N, t).sev < h.sev, 'lately spanked: it stands for less');
  // (a third in a week: harsh, however light)
  const W = ready(6);
  for (let i = 0; i < 3; i++) {
    const at = t + i * DAY; W.activity = { kind: 'idle', since: at }; W.pastime = null; const m = World.maintain(W, at); assert.ok(m.ok, m.reason); assert.equal(m.often, i >= 2);
    const o = World.spanked(W, res({ hits: 8, peak: 0.25 }), at + MIN); assert.equal(o.verdict, i >= 2 ? 'harsh' : 'fair', 'maintenance ' + (i + 1)); if (i >= 2) assert.ok(o.often);
    W.pending = [];
  }
  // (their word: it stops, as it always does; aftercare all the same)
  const X = ready(7); World.maintain(X, t); const xo = World.spanked(X, res({ outcome: 'word' }), t + MIN); assert.equal(xo.verdict, 'word'); assert.ok(X.pending.some(q => q.id === xo.aftercare));
  // (not in their terms: no)
  const T = ready(8); T.sub.limits.consequences = T.sub.limits.consequences.filter(k => k !== 'spanking'); assert.equal(World.maintain(T, t).reason, 'terms');
});

test('maintenance expected: had two weeks running, they ask once a week’s gone by; yes is maintenance', () => {
  const had = (S, ...days) => { for (const d of days) S.memory.log.push({ t: t - d * DAY, type: 'maintenance', d: { verdict: 'fair' }, s: 0.5 }); S.flags.lastMaintenance = t - Math.min(...days) * DAY; };
  const E = ready(3); had(E, 15, 8); assert.ok(World.maintExpected(E, t)); const O = ready(3); had(O, 8); assert.ok(!World.maintExpected(O, t), 'once isn’t a habit');
  let asked = 0;
  for (let seed = 3; seed < 13; seed++) {
    const A = ready(seed); had(A, 15, 8); A.needs.structure = 0.45;
    for (let h = 1; h <= 4 && !A.pending.some(p => p.what === 'maintenance'); h++) { World.advance(A, t + h * HOUR, { present: true }); A.pending = A.pending.filter(p => p.kind === 'request'); A.activity = { kind: 'idle', since: A.clock.t }; A.pastime = null; A.needs.structure = 0.45; }
    const p = A.pending.find(x => x.what === 'maintenance'); if (!p) continue;
    asked++; assert.ok(p.text);
    const a = World.answer(A, p.id, asked % 2 === 0, A.clock.t);
    if (asked % 2 === 0) assert.equal(a.scene, 'maintenance'); else { assert.ok(a.text && !a.scene); assert.equal(A.flags.askedScene, A.clock.t); }
  }
  assert.ok(asked >= 4, 'they ask: ' + asked);
  const N = ready(20); N.flags.lastMaintenance = t - 8 * DAY; N.needs.structure = 0.35; World.advance(N, t + 4 * HOUR, { present: true }); assert.ok(!N.pending.some(p => p.what === 'maintenance'), 'not before it’s a habit');
});

test('because I want to: as play, theirs to say no to (and that isn’t naughty); closer for it, and it counts towards what’s next', () => {
  const S = ready(9); const r = World.sceneStart(S, 'want', t); assert.ok(r.ok, r.reason); assert.ok(r.open && r.reply && !r.charge && !r.counted);
  const g = World.sceneSettle(S, 'spank', t + MIN); assert.ok(g.lights && g.place && g.profile);
  const d0 = S.rel.desire, f0 = S.needs.fun, out = World.sceneDone(S, res({ lights: { yellows: 0, heeded: 0, checks: 1, red: false, whys: [] }, implements: ['hand', 'hairbrush'] }), t + 9 * MIN);
  assert.ok(out.text && !out.called && !S.scene); assert.ok(S.rel.desire > d0 && S.needs.fun > f0); assert.ok(!S.pending.some(p => p.kind === 'aftercare'), 'a check-in, not aftercare');
  assert.ok(!out.role && Lines.SCENE.want.check.includes(out.you), 'not “back to us”: ' + out.you);
  assert.equal(S.memory.log.filter(e => e.type === 'scene').pop().d.implement, 'hairbrush', 'what it was given with, for the ladder');
  const no = ready(10, Object.assign({}, WARM, { desire: 0.2 })); assert.equal(World.sceneStart(no, 'want', t).reason, 'guarded'); assert.equal(no.breaches.length, 0);
});

test('a role play: the charge, two exchanges that build the count, nobody let off; warmed up across your knee, then the role’s own part', () => {
  const S = ready(4); S.flags.playUrge = 0.7; S.sub.limits.implements = ['hand'];
  const r = World.sceneStart(S, 'late', t); assert.ok(r.ok, r.reason); assert.ok(r.role && r.charge && r.open && !r.reply && !r.settle);
  assert.equal(r.address, 'Boss'); assert.ok(['contrite', 'stubborn', 'cheeky'].includes(r.manner));
  // (minutes late this week: the count it starts from)
  const F = S.scene.facts; assert.equal(r.n, F.mon + F.wed + F.today); assert.ok(r.charge.includes(Lines.words(F.today)));
  assert.ok(r.beat && r.beat.her); assert.deepEqual(r.beat.opts.map(o => o.v), ['press', 'hear', 'bluff']); assert.equal(r.beat.opts[0].label, 'Take it apart');
  // (an excuse taken apart: five more; then their bluff called, and that's it)
  const x = World.sceneBeat(S, 'press', t); assert.equal(x.n, Math.min(30, r.n + 5)); assert.ok(x.you && x.text && x.next);
  const y = World.sceneBeat(S, 'bluff', t); assert.equal(y.n, x.n); assert.ok(y.you && y.text && !y.next);
  assert.equal(World.sceneBeat(S, 'press', t), null, 'two exchanges, no more');
  // (the hairbrush isn't in their terms: an ordinary spanking across your knee, and no part of its own)
  const g = World.sceneSettle(S, 'spank', t + MIN); assert.ok(g.you && g.text && g.profile && g.lights && S.scene);
  assert.deepEqual([g.part.implement, g.part.position, g.part.fallback, g.part.n], ['hand', 'otk', true, y.n]);
  const out = World.sceneDone(S, { outcome: 'done', hits: 40, peak: 0.8, marks: { cheek: 0.5 }, forfeit: { counted: y.n, total: y.n, extra: 0 } }, t + 9 * MIN);
  assert.ok(out.you && out.text && !out.tooHard && !S.scene); assert.ok(S.marks.cheek > 0); assert.ok(S.flags.playUrge < 0.7);
  assert.ok(S.memory.log.some(e => e.type === 'scene' && e.d.id === 'late' && e.d.n === y.n));
  // (in their terms, each role's own: the hairbrush from their bag, over the desk; the officer's belt, over the bonnet; the librarian's paddle,
  // across your knee, quietly; the pit boss's belt, in the back room; the wooden spoon, across your knee, in the kitchen)
  const P = ready(5); P.sub.limits.implements = ['hand', 'hairbrush', 'spoon', 'paddle', 'belt'];
  for (const [id, impl, pos] of [['late', 'hairbrush', 'arm'], ['speeding', 'belt', 'arm'], ['library', 'paddle', 'otk'], ['cards', 'belt', 'arm'], ['chef', 'spoon', 'otk']]) {
    P.memory.log = P.memory.log.filter(e => e.type !== 'scene');
    const s0 = World.sceneStart(P, id, t); assert.ok(s0.ok, id + ' ' + s0.reason);
    for (let b = s0.beat; b; ) b = World.sceneBeat(P, b.opts[b.opts.length - 1].v, t).next;
    const pg = World.sceneSettle(P, 'spank', t); assert.deepEqual([pg.part.implement, pg.part.position, !!pg.part.fallback], [impl, pos, false], id);
    assert.equal(!!pg.part.shh, id === 'library'); assert.equal(!!pg.part.chef, id === 'chef');
    World.sceneSettle(P, 'stop', t);
  }
  // (past the edge, and no red: that's what it's for. It felt real, and they say so)
  const R = ready(13); World.sceneStart(R, 'cards', t); const rg = World.sceneSettle(R, 'spank', t + MIN); assert.ok(rg.lights, 'with their colours');
  assert.ok(rg.profile.pain.tolerance > R.sub.pain.tolerance, 'in play, fond of you, a little more tolerance'); assert.notEqual(rg.profile, R.sub);
  const rc = R.rel.comfort, rr = World.sceneDone(R, { outcome: 'done', hits: 120, peak: 1.6, marks: { cheek: 0.7 }, lights: { yellows: 1, heeded: 1, checks: 1, red: false, whys: ['fast'] } }, t + 9 * MIN);
  assert.ok(!rr.tooHard && !rr.red && rr.real && rr.heeded === 1 && rr.text); assert.ok(R.rel.comfort > rc, 'yellow put right, and a check-in: trust');
  // (a Shh or a count without "Chef" is the play, not wanting more)
  const Q = ready(14); World.sceneStart(Q, 'library', t); World.sceneSettle(Q, 'spank', t);
  assert.ok(!World.sceneDone(Q, { outcome: 'done', hits: 30, peak: 0.7, marks: {}, forfeit: { counted: 14, total: 16, extra: 2, shh: 2 } }, t + 9 * MIN).more);
  // (red: more than a scene. Comfort down, resentment up, they say so; and not again for a while)
  const H = ready(6); World.sceneStart(H, 'cards', t); World.sceneSettle(H, 'spank', t + MIN);
  const c0 = H.rel.comfort, h = World.sceneDone(H, { outcome: 'red', hits: 40, peak: 0.9, marks: { cheek: 0.5 }, lights: { yellows: 2, heeded: 0, checks: 0, red: true, whys: ['hard', 'hard'] } }, t + 9 * MIN);
  assert.ok(h.tooHard && h.red && h.text); assert.ok(H.rel.comfort < c0); assert.ok(H.memory.log.some(e => e.type === 'red'));
  const hn = World.sceneStart(H, 'late', t + 4 * HOUR); assert.equal(hn.reason, 'red'); assert.ok(hn.text);
  // (their word: it stopped, and that's all; and the day after, not a scene)
  const W = ready(7); World.sceneStart(W, 'library', t); World.sceneSettle(W, 'spank', t + MIN);
  const w = World.sceneDone(W, { outcome: 'word', hits: 4, peak: 0.3, marks: {} }, t + 3 * MIN); assert.ok(w.word && !W.scene);
  assert.equal(World.sceneStart(W, 'library', t + 4 * HOUR).reason, 'word');
});

test('each role builds its count its own way, between four and thirty: the radar, the damage, the aces and the cut, the plates', () => {
  const run = (seed, id, choices, manner) => {
    const S = ready(seed); const r = World.sceneStart(S, id, t); assert.ok(r.ok, r.reason);
    if (manner) S.scene.manner = manner;
    const steps = []; let b = r.beat;
    for (const c of choices) { if (!b) break; const v = typeof c === 'function' ? c(b) : c; const x = World.sceneBeat(S, v, t); steps.push(x); b = x.next; }
    return { S, r, steps };
  };
  let hi = 0, lo = 99;
  for (let seed = 1; seed < 40; seed++) for (const id of World.ROLES) {
    const p = run(seed, id, ['press', b => b.opts[0].v, 'call']), q = run(seed + 100, id, ['hear', b => (b.opts.length > 1 ? 'hear' : b.opts[0].v)], 'contrite');
    for (const x of p.steps.concat(q.steps)) { assert.ok(x.n >= 4 && x.n <= 30, `${id} ${x.n}`); hi = Math.max(hi, x.n); lo = Math.min(lo, x.n); }
  }
  assert.ok(hi === 30 && lo < 8, `range ${lo}–${hi}`);
  // (owning up, heard out, takes some off; digging in, or cheek, adds)
  const own = run(3, 'library', ['hear'], 'contrite'), dig = run(3, 'library', ['hear'], 'stubborn'), cheek = run(3, 'library', ['hear'], 'cheeky');
  assert.equal(own.steps[0].d, -3); assert.equal(dig.steps[0].d, 2); assert.equal(cheek.steps[0].d, 3);
  // (the radar, read again: higher, and said; argued with, read again anyway)
  const sp = run(5, 'speeding', ['press']), s0 = sp.r.n; assert.ok(sp.steps[0].d >= 2 && sp.steps[0].d <= 5); assert.equal(sp.S.scene.facts.over, s0 + sp.steps[0].d);
  assert.ok(sp.steps[0].you.includes(Lines.words(sp.S.scene.facts.speed, true)) || sp.steps[0].you.includes(Lines.words(sp.S.scene.facts.speed)), sp.steps[0].you);
  const ar = run(6, 'speeding', ['hear'], 'stubborn'); assert.ok(ar.steps[0].d >= 2 && ar.steps[0].then, 'argued: the radar again');
  // (the library's damage read out: three more each, and not the same twice)
  const lb = run(7, 'library', ['press', 'press']); assert.equal(lb.steps[0].d, 3); assert.notEqual(lb.steps[0].you, lb.steps[1].you);
  // (their sleeves: an ace if they're contrite, more if not, two each; then the cut)
  const cc = run(8, 'cards', ['press'], 'contrite'); assert.equal(cc.steps[0].d, 2); assert.ok(cc.steps[0].then);
  const cs = run(8, 'cards', ['press'], 'cheeky'); assert.ok(cs.steps[0].d >= 6); assert.deepEqual(cs.steps[0].next.opts.map(o => o.v), ['cut']);
  let cheats = 0, fair = 0;
  for (let seed = 1; seed < 30; seed++) {
    const c = run(seed, 'cards', ['bluff']), cut = run(seed, 'cards', ['hear', 'cut'], 'cheeky').steps[1];
    assert.ok(!c.steps[0].next, 'bluff called: straight to it, no cut');
    if (cut.cheat) { cheats++; assert.ok(/ace/.test(cut.text) && cut.then); assert.deepEqual(cut.next.opts.map(o => o.v), ['call', 'stand']); }
    else { fair++; assert.ok(!cut.next && cut.then && [-4, 0, 4].includes(cut.d) || cut.n === 4 || cut.n === 30); }
  }
  assert.ok(cheats > 5 && fair > 3, `cut: ${cheats} cheats, ${fair} fair`);
  // (the kitchen: three plates a time)
  const ch = run(9, 'chef', ['press']); assert.equal(ch.r.n % 3, 0); assert.equal(ch.steps[0].d, 3);
});

test('a favourite role: each sub has one, found out in play; they ask for it in fun, and enjoy it more', () => {
  const seen = new Set();
  for (let seed = 1; seed < 30; seed++) { const S = ready(seed); const f = World.favRole(S); assert.ok(World.ROLES.includes(f)); assert.equal(World.favRole(S), f); seen.add(f); }
  assert.equal(seen.size, 5, 'any of the five');
  // (an older save: one is given it, without touching the dice)
  const O = ready(3), rs = O.rng; delete O.sub.prefs.role; const of = World.favRole(O); assert.equal(of, World.favRole(ready(3))); assert.equal(O.rng, rs);
  // (played: they say so, and now you know; and it's more fun than another)
  const A = ready(21), fav = World.favRole(A), other = World.ROLES.find(x => x !== fav), B = ready(21);
  const ra = World.sceneStart(A, fav, t); assert.ok(ra.fav && Lines.SUB.any.scene_yesFav.includes(ra.yes)); assert.equal(A.memory.known.role, fav);
  const rb = World.sceneStart(B, other, t); assert.ok(!rb.fav && !B.memory.known.role);
  // (a clean yes, out of character, before it starts; your reminder, their colours; and their answer, green)
  assert.ok(Lines.SUB.any.scene_yesRole.includes(rb.yes), rb.yes); assert.ok(Lines.YOU.scene_colours.includes(rb.colours)); assert.ok(Lines.SUB.any.scene_green.includes(rb.green));
  for (const [S, sc] of [[A, ra], [B, rb]]) { for (let b = sc.beat; b; ) b = World.sceneBeat(S, b.opts[0].v === 'cut' ? 'cut' : 'bluff', t).next; World.sceneSettle(S, 'spank', t); }
  const fa = A.needs.fun, fb = B.needs.fun, res = { outcome: 'done', hits: 40, peak: 0.6, marks: {}, forfeit: { counted: 10, total: 10, extra: 0 } };
  const oa = World.sceneDone(A, res, t + 9 * MIN), ob = World.sceneDone(B, res, t + 9 * MIN);
  assert.ok(oa.fav && !ob.fav); assert.ok(A.needs.fun - fa > B.needs.fun - fb, 'more fun');
  assert.ok(oa.role && Lines.SCENE_OUT.you.includes(oa.you), 'a role play: back to us');
  // (asking in fun, now and then it's their favourite they're after: in its own terms; yes, and it's that scene)
  let roles = 0;
  for (let seed = 1; seed < 40 && roles < 2; seed++) {
    const S = ready(seed); S.sub.traits.playful = 0.8; S.flags.playUrge = 0.58;
    for (let h = 1; h <= 4 && !S.pending.some(p => p.what === 'scene'); h++) { World.advance(S, t + h * HOUR, { present: true }); S.pending = S.pending.filter(p => p.kind === 'request'); S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.playUrge = 0.58; }
    const p = S.pending.find(x => x.what === 'scene'); if (!p || !p.role) continue;
    roles++; assert.equal(p.role, World.favRole(S)); assert.equal(S.memory.known.role, p.role); assert.ok(p.text && !/[{}]/.test(p.text));
    assert.equal(World.answer(S, p.id, true, S.clock.t).scene, p.role);
  }
  assert.ok(roles >= 2, 'they ask for their favourite: ' + roles);
});

test('they can say no, and it isn’t naughty: sore, guarded, sour, low; or not in their terms at all', () => {
  const sore = ready(8); sore.marks = { cheek: 0.6 }; sore.flags.markedAt = t - HOUR; sore.flags.tender = true;
  assert.equal(World.sceneStart(sore, 'asked', t).reason, 'sore');
  const g = ready(9, Object.assign({}, WARM, { desire: 0.2 })); assert.equal(World.sceneStart(g, 'late', t).reason, 'guarded');
  const s = ready(10, Object.assign({}, WARM, { resentment: 0.4 })); s.needs.structure = 0.9; assert.equal(World.sceneStart(s, 'late', t).reason, 'sour');
  const l = ready(11, WARM, 0.25); const lr = World.sceneStart(l, 'late', t); assert.equal(lr.reason, 'low'); assert.ok(lr.text);
  for (const S of [sore, g, s, l]) assert.equal(S.breaches.length, 0, 'not naughty');
  const n = ready(12); n.sub.limits.consequences = n.sub.limits.consequences.filter(k => k !== 'spanking'); assert.equal(World.sceneStart(n, 'want', t).reason, 'terms');
});

test('real attitude isn’t play: called partway, it goes on as a real correction, settled as one; in a role play, shown before it starts, it’s on the list', () => {
  // (sour but hoping a spanking will set them right: they'll play, with attitude underneath)
  let sour = null, role = null;
  for (let seed = 1; seed < 60 && (!sour || !role); seed++) {
    const S = ready(seed, Object.assign({}, WARM, { resentment: 0.3, desire: 0.7 })); S.needs.structure = 0.3;
    const id = sour ? 'cards' : 'asked', r = World.sceneStart(S, id, t); if (!r.ok) continue;
    if (r.attitude >= 2) { if (id === 'asked') sour = S; else { assert.ok(r.aside && !r.yes, 'it shows, in place of a yes'); assert.ok(Lines.SUB.any.scene_greenSour.includes(r.green)); role = S; } } else World.sceneSettle(S, 'stop', t);
  }
  assert.ok(sour && role, 'attitude, sometimes');
  World.sceneSettle(sour, 'spank', t + MIN);
  const c = World.sceneDone(sour, res({ called: true, forfeit: { counted: 4, total: 10, extra: 0, forgot: 0, missed: 1, attitude: 2, called: true } }), t + 6 * MIN);
  assert.ok(c.called && c.verdict && c.aftercare); const b = sour.breaches.find(x => x.id === c.breach);
  assert.ok(b && b.status === 'dealt' && b.rule === sour.rules.find(r => r.type === 'manners').id && b.forfeit, 'answered for, there and then');
  assert.ok(!sour.scene); assert.ok(sour.pending.some(p => p.id === c.aftercare)); assert.ok(World.followUps(sour, c.aftercare, t + 7 * MIN).length > 1, 'follow-ups, as any correction');
  const a = World.sceneSettle(role, 'attitude', t + MIN); assert.ok(a.called && a.text && !role.scene);
  assert.equal(role.breaches.find(x => x.id === a.breach).status, 'known');
  // (let go by: they got away with it, a little)
  const L = ready(30, Object.assign({}, WARM, { resentment: 0.3 })); L.needs.structure = 0.3; L.flags.playUrge = 0.5; World.sceneStart(L, 'asked', t); World.sceneSettle(L, 'spank', t + MIN);
  const d0 = L.rel.defiance, lo = World.sceneDone(L, res({ forfeit: { counted: 10, total: 10, extra: 0, forgot: 0, missed: 0, attitude: 3, called: false } }), t + 3 * MIN);
  assert.ok(lo.sour && lo.text && L.rel.defiance > d0); assert.equal(L.breaches.length, 0);
});

test('you asked for it: from the urge to play, warm and fond, they ask, now and then for an implement; how it’s played is yours, with more if they want it', () => {
  let asked = 0, more = 0, named = 0;
  for (let seed = 1; seed < 30; seed++) {
    const S = ready(seed); S.sub.traits.playful = 0.8; S.flags.playUrge = 0.58;
    for (let h = 1; h <= 3 && !S.pending.some(p => p.what === 'scene'); h++) { World.advance(S, t + h * HOUR, { present: true }); S.pending = S.pending.filter(p => p.kind === 'request'); S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.playUrge = 0.58; }
    const p = S.pending.find(x => x.what === 'scene'); if (!p) continue;
    if (p.role) continue;
    asked++; if (p.implement) { named++; assert.ok(S.sub.limits.implements.includes(p.implement)); }
    assert.ok(World.askedFor(S, S.clock.t));
    const a = World.answer(S, p.id, true, S.clock.t); assert.equal(a.scene, 'asked');
    const r = World.sceneStart(S, 'asked', S.clock.t, { asked: true }); assert.ok(r.ok, r.reason); assert.ok(!r.counted, 'no count set'); assert.ok(!r.yes, 'they asked: no need to agree');
    if (r.more) more++;
    World.sceneSettle(S, 'spank', S.clock.t + MIN);
    const out = World.sceneDone(S, res({ forfeit: { counted: 6, total: 7, extra: 1, forgot: 1, missed: 0, attitude: 0, called: false } }), S.clock.t + 3 * MIN);
    assert.ok(out.more && out.text); assert.equal(S.flags.playUrge, 0, 'what they were after');
    // (no character to step out of: a check-in, in its own words)
    assert.ok(!out.role && Lines.SCENE.asked.check.includes(out.you), out.you);
  }
  assert.ok(asked >= 6, 'they ask: ' + asked); assert.ok(more >= 1, 'some want more: ' + more); assert.ok(named >= 1, 'some name one: ' + named);
  // (one open for them, not theirs yet, named: their yes to it)
  const G = ready(31); G.sub.limits.later = ['paddle']; G.flags.gateForce = 'paddle';
  G.pending.push({ id: 'pg', kind: 'request', what: 'scene', t, implement: 'paddle', text: 'The paddle?' });
  const ga = World.answer(G, 'pg', true, t + MIN); assert.ok(ga.bid); assert.equal(ga.implement, 'paddle'); assert.ok(G.sub.limits.implements.includes('paddle'));
  // (not asked, and not angling for it: no)
  const Q = ready(32); Q.flags.playUrge = 0; assert.ok(!World.askedFor(Q, t));
});

test('still tender under the cream: they don’t ask for one in fun; and a request that can’t be now is taken back, not refused', () => {
  // (spanked four hours ago, marked, the cream on: sitting's easier, but it's still too soon for another)
  const S = ready(15); S.sub.traits.playful = 0.8; S.flags.playUrge = 0.7;
  S.marks = { cheek: 0.6 }; S.flags.markedAt = t - 4 * HOUR; S.flags.tender = true; S.flags.salve = t - HOUR;
  assert.equal(World.sceneNo(S, t), 'sore');
  for (let h = 1; h <= 3; h++) { World.advance(S, t + h * HOUR, { present: true }); S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.playUrge = 0.7; }
  assert.ok(!S.pending.some(p => p.what === 'scene'), 'no asking while tender');
  // (asked when it could be; then, before you answer, it can't: yes, and they take it back themselves)
  const A = ready(16), p = { id: 'px', kind: 'request', what: 'scene', t, text: 'Spank me?' }; A.pending.push(p);
  A.marks = { cheek: 0.6 }; A.flags.markedAt = t; A.flags.tender = true;
  const a = World.answer(A, 'px', true, t + MIN); assert.equal(a.withdrawn, 'sore'); assert.ok(a.text && !a.scene); assert.ok(!A.scene); assert.equal(A.breaches.length, 0);
  // (or it lapses, unanswered, once it can't be)
  const L = ready(17); L.pending.push({ id: 'py', kind: 'request', what: 'scene', t, text: 'Spank me?' }); L.marks = { cheek: 0.6 }; L.flags.markedAt = t; L.flags.tender = true;
  World.advance(L, t + 20 * MIN, { present: true }); assert.ok(!L.pending.some(x => x.id === 'py'), 'lapsed');
});
