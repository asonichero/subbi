// Scenes, as play (js/world.js's SCENES): a spanking that isn't a correction. Maintenance and "you asked for it", counted; four role plays.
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

test('six scenes, each with its lines: in character, out of it, and every manner', () => {
  assert.deepEqual(Object.keys(World.SCENES), ['maintenance', 'asked', 'late', 'ticket', 'library', 'cards']);
  const S = ready(1), ctx = World.ctx(S, { rng: require('../js/rng.js').create(3) });
  for (const id of Object.keys(World.SCENES)) for (const v of World.SCENES[id].variants || [null]) for (const m of ['cheeky', 'sorry', 'sulky']) {
    const parts = ['open', 'reply', 'place', 'start', 'end', 'edge', 'after'].concat(World.SCENES[id].group === 'role' ? ['charge', 'off', 'offReply', 'spank', 'spankReply', 'mid'] : []);
    for (const p of parts) { const l = Lines.scene(id, p, ctx, v, m); assert.ok(l && !/[{}]/.test(l), `${id} ${v || ''} ${p} ${m}: ${l}`); }
  }
  for (const p of ['you', 'tooHard', 'sour', 'more', 'unnoticed', 'real', 'heeded']) assert.ok(Lines.sceneOut(p, ctx));
  for (const k of ['light_yellow_fast', 'light_yellow_hard', 'light_yellow_implement', 'light_yellow_much', 'light_green', 'light_greenAsked', 'light_red', 'scene_no_red']) assert.ok(Lines.say(k, ctx), k);
  assert.ok(Lines.you('light_ask', ctx));
});

test('maintenance: counted, nothing on the list, no verdict; it steadies them, and once it’s weekly they ask for it', () => {
  const S = ready(2); S.needs.structure = 0.3;
  const r = World.sceneStart(S, 'maintenance', t); assert.ok(r.ok, r.reason); assert.deepEqual(r.counted, [10, 20, 30]); assert.ok(r.open && r.reply && !r.charge);
  assert.ok(S.scene && S.scene.kind === 'play');
  const g = World.sceneSettle(S, 'count', t + MIN, { n: 20 }); assert.equal(g.n, 20); assert.ok(g.place && g.profile && g.rel);
  const b0 = S.breaches.length, out = World.sceneDone(S, { outcome: 'done', hits: 20, peak: 0.4, marks: { cheek: 0.2 }, forfeit: { counted: 20, total: 20, extra: 0, forgot: 0, missed: 0, attitude: 0, called: false } }, t + 6 * MIN);
  assert.ok(out.you && out.text && !out.called && !S.scene); assert.equal(S.breaches.length, b0, 'nothing on the list');
  assert.ok(!S.pending.some(p => p.kind === 'aftercare'), 'a check-in, not aftercare'); assert.ok(S.needs.structure > 0.5, 'steadier'); assert.equal(S.flags.lastMaintenance, t + 6 * MIN);
  // (straight after: not again so soon, and that isn't naughty)
  const no = World.sceneStart(S, 'late', t + 30 * MIN); assert.equal(no.reason, 'again'); assert.ok(no.text); assert.equal(S.breaches.length, b0);
  // (a week on, things slack, and with you there: they ask; yes is the scene, not now is fine)
  let asked = 0;
  for (let seed = 3; seed < 13; seed++) {
    const A = ready(seed); A.flags.lastMaintenance = t - 8 * DAY; A.needs.structure = 0.35;
    for (let h = 1; h <= 4 && !A.pending.some(p => p.what === 'maintenance'); h++) { World.advance(A, t + h * HOUR, { present: true }); A.pending = A.pending.filter(p => p.kind === 'request'); A.activity = { kind: 'idle', since: A.clock.t }; A.pastime = null; A.needs.structure = 0.35; }
    const p = A.pending.find(x => x.what === 'maintenance'); if (!p) continue;
    asked++; assert.ok(p.text);
    const a = World.answer(A, p.id, asked % 2 === 0, A.clock.t);
    if (asked % 2 === 0) assert.equal(a.scene, 'maintenance'); else { assert.ok(a.text && !a.scene); assert.equal(A.flags.askedScene, A.clock.t); }
  }
  assert.ok(asked >= 4, 'they ask: ' + asked);
  const N = ready(20); N.needs.structure = 0.35; World.advance(N, t + 4 * HOUR, { present: true }); assert.ok(!N.pending.some(p => p.what === 'maintenance'), 'not before it’s a habit');
});

test('a role play: the charge, their answer, and the ticket or over your knee; marks as any spanking, fun, and the urge spent', () => {
  const S = ready(4); S.flags.playUrge = 0.7;
  const r = World.sceneStart(S, 'ticket', t, { variant: 'parking' }); assert.ok(r.ok); assert.equal(r.variant, 'parking'); assert.ok(r.role && r.charge && r.settle.off && r.settle.spank);
  assert.ok(Lines.SCENE.ticket.parking.charge.includes(r.charge));
  const x = World.sceneSettle(S, 'off', t + MIN); assert.ok(x.you && x.text && x.out && x.after && !S.scene); assert.ok(!S.marks.cheek, 'a ticket leaves no marks');
  const L = ready(5); L.flags.playUrge = 0.7; const f0 = L.needs.fun;
  assert.ok(World.sceneStart(L, 'late', t).ok);
  const g = World.sceneSettle(L, 'spank', t + MIN); assert.ok(g.you && g.text && g.profile && L.scene);
  const out = World.sceneDone(L, { outcome: 'done', hits: 30, peak: 0.6, marks: { cheek: 0.4 } }, t + 8 * MIN);
  assert.ok(out.you && out.text && !out.tooHard); assert.ok(L.marks.cheek > 0 && L.needs.fun > f0); assert.ok(L.flags.playUrge < 0.7);
  assert.ok(L.memory.log.some(e => e.type === 'scene' && e.d.id === 'late'));
  // (past the edge, and no red: that's what it's for. It felt real, and they say so)
  const R = ready(13); World.sceneStart(R, 'cards', t); const rg = World.sceneSettle(R, 'spank', t + MIN); assert.ok(rg.lights, 'with their colours');
  assert.ok(rg.profile.pain.tolerance > R.sub.pain.tolerance, 'in play, fond of you, a little more tolerance'); assert.notEqual(rg.profile, R.sub);
  const rc = R.rel.comfort, rr = World.sceneDone(R, { outcome: 'done', hits: 120, peak: 1.6, marks: { cheek: 0.7 }, lights: { yellows: 1, heeded: 1, checks: 1, red: false, whys: ['fast'] } }, t + 9 * MIN);
  assert.ok(!rr.tooHard && !rr.red && rr.real && rr.heeded === 1 && rr.text); assert.ok(R.rel.comfort > rc, 'yellow put right, and a check-in: trust');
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

test('they can say no, and it isn’t naughty: sore, guarded, sour, low; or not in their terms at all', () => {
  const sore = ready(8); sore.marks = { cheek: 0.6 }; sore.flags.markedAt = t - HOUR; sore.flags.tender = true;
  assert.equal(World.sceneStart(sore, 'asked', t).reason, 'sore');
  const g = ready(9, Object.assign({}, WARM, { desire: 0.2 })); assert.equal(World.sceneStart(g, 'late', t).reason, 'guarded');
  const s = ready(10, Object.assign({}, WARM, { resentment: 0.4 })); s.needs.structure = 0.9; assert.equal(World.sceneStart(s, 'late', t).reason, 'sour');
  const l = ready(11, WARM, 0.25); const lr = World.sceneStart(l, 'late', t); assert.equal(lr.reason, 'low'); assert.ok(lr.text);
  for (const S of [sore, g, s, l]) assert.equal(S.breaches.length, 0, 'not naughty');
  const n = ready(12); n.sub.limits.consequences = n.sub.limits.consequences.filter(k => k !== 'spanking'); assert.equal(World.sceneStart(n, 'maintenance', t).reason, 'terms');
});

test('real attitude isn’t play: counted, called as a forfeit’s is; in a role play, shown before it starts, and yours to call. Either way, a real correction.', () => {
  // (sour but hoping a spanking will set them right: they'll play, with attitude underneath)
  let counted = null, role = null;
  for (let seed = 1; seed < 60 && (!counted || !role); seed++) {
    const S = ready(seed, Object.assign({}, WARM, { resentment: 0.3, desire: 0.7 })); S.needs.structure = 0.3;
    const id = counted ? 'cards' : 'maintenance', r = World.sceneStart(S, id, t); if (!r.ok) continue;
    if (r.attitude >= 2) { if (id === 'maintenance') counted = S; else { assert.ok(r.aside, 'it shows'); role = S; } } else World.sceneSettle(S, 'stop', t);
  }
  assert.ok(counted && role, 'attitude, sometimes');
  World.sceneSettle(counted, 'count', t + MIN, { n: 10 });
  const c = World.sceneDone(counted, { outcome: 'stopped', hits: 5, peak: 0.3, marks: {}, forfeit: { counted: 4, total: 10, extra: 0, forgot: 0, missed: 1, attitude: 2, called: true } }, t + 3 * MIN);
  assert.ok(c.called && c.text); const b = counted.breaches.find(x => x.id === c.breach); assert.ok(b && b.status === 'known' && b.rule === counted.rules.find(r => r.type === 'manners').id && b.forfeit);
  assert.ok(!counted.flags.lastMaintenance, 'it wasn’t maintenance');
  const a = World.sceneSettle(role, 'attitude', t + MIN); assert.ok(a.called && a.text && !role.scene);
  assert.equal(role.breaches.find(x => x.id === a.breach).status, 'known');
  // (let go by, counted: they got away with it, a little)
  const L = ready(30, Object.assign({}, WARM, { resentment: 0.3 })); L.needs.structure = 0.3; World.sceneStart(L, 'maintenance', t); World.sceneSettle(L, 'count', t + MIN, { n: 10 });
  const d0 = L.rel.defiance, lo = World.sceneDone(L, { outcome: 'done', hits: 10, peak: 0.3, marks: {}, forfeit: { counted: 10, total: 10, extra: 0, forgot: 0, missed: 0, attitude: 3, called: false } }, t + 3 * MIN);
  assert.ok(lo.sour && lo.text && L.rel.defiance > d0); assert.equal(L.breaches.length, 0);
});

test('you asked for it: from the urge to play, warm and fond, they ask; yes and it’s counted, with more if they want it', () => {
  let asked = 0, more = 0;
  for (let seed = 1; seed < 15; seed++) {
    const S = ready(seed); S.sub.traits.playful = 0.8; S.flags.playUrge = 0.58;
    for (let h = 1; h <= 3 && !S.pending.some(p => p.what === 'scene'); h++) { World.advance(S, t + h * HOUR, { present: true }); S.pending = S.pending.filter(p => p.kind === 'request'); S.activity = { kind: 'idle', since: S.clock.t }; S.pastime = null; S.flags.playUrge = 0.58; }
    const p = S.pending.find(x => x.what === 'scene'); if (!p) continue;
    asked++; const a = World.answer(S, p.id, true, S.clock.t); assert.equal(a.scene, 'asked');
    const r = World.sceneStart(S, 'asked', S.clock.t, { asked: true }); assert.ok(r.ok, r.reason); assert.deepEqual(r.counted, [6, 12]); assert.ok(!r.yes, 'they asked: no need to agree');
    if (r.more) more++;
    World.sceneSettle(S, 'count', S.clock.t + MIN, { n: 6 });
    const out = World.sceneDone(S, { outcome: 'done', hits: 7, peak: 0.3, marks: {}, forfeit: { counted: 6, total: 7, extra: 1, forgot: 1, missed: 0, attitude: 0, called: false } }, S.clock.t + 3 * MIN);
    assert.ok(out.more && out.text); assert.equal(S.flags.playUrge, 0, 'what they were after');
  }
  assert.ok(asked >= 4, 'they ask: ' + asked); assert.ok(more >= 1, 'some want more: ' + more);
});
