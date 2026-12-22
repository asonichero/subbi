// Subbi: the balance harness. Plays a sub's life against a way of looking after them, for a number of days, and prints how it went day by
// day: needs, brat pressure, the relationship, breaches, and whether the arrangement held. Spankings run headless through js/correction.js.
//
//   node tools/simulate.js [policy] [days] [style] [seed]      (Sim.run(policy, days, style, seed, traits): traits, e.g. { tidy: 0.9 })
//   policies: attentive (the default), neglect, lenient, harsh, unfair, unkind (unfair now and then), absent-weekdays, working (absent-weekdays,
//   with the sub out at work 9 to 5 on weekdays, as you are)
const World = require('../js/world.js'), Correction = require('../js/correction.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const HOUR = World.HOUR, DAY = World.DAY;

function world(style, seed, traits, work) {
  return World.create({
    now: Date.UTC(2026, 0, 5, 8, 0), tz: 0, seed, schedule: work ? { work } : undefined,
    sub: { name: 'Robin', age: 27, pronouns: 'she', body: 'f', style, word: 'Lantern', reasons: ['habits', 'guilt'], traits },
    title: 'Sir',
    rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'treats' }, { type: 'tidy' }, { type: 'manners' }, { type: 'chores' }],
  });
}
// A spanking played headless: runs at the given strength until distress reaches `to` (firmer and faster if it levels off short of it),
// then ends it, soothing and dressing as you would. Four minutes at most.
function spank(S, scene, to, strength, rng) {
  const c = Correction.create(Object.assign({}, scene, { rng, voice: Lines.voice(World.ctx(S, { rng: Rng.create(rng.int(1, 1e9)), rule: scene.rule })), clothes: { top: 'down', bottoms: 'down', under: 'down' } }));
  let t = 0, s = strength || 1, pace = 1; c.set({ strength: s });
  while (!c.result && t < 240) {
    if (c.covering) c.takeHand();
    if (!c.st.ending && !c.st.word) { if (c.distress() < to) c.run(true); else { c.run(false); c.end(); } }
    if (t > 0 && Math.round(t * 30) % 900 === 0 && !c.st.ending) { s = Math.min(1.5, s + 0.25); pace = Math.min(1.75, pace + 0.25); c.set({ strength: s, pace }); }
    c.update(1 / 30); t += 1 / 30;
  }
  if (!c.result) { c.end(); for (let i = 0; i < 300 && !c.result; i++) c.update(0.05); }
  return c.result;
}
const ALL = ['reassure', 'explain', 'ask'];
// How each policy looks after them: when it checks in (hours of the day), and what it does there (drawings: looks at the ones they bring).
const POLICY = {
  attentive: { visits: [8, 12.5, 18, 21.5], care: true, deal: 'fair', aftercare: ALL, drawings: true },
  neglect: { visits: [], care: false },
  lenient: { visits: [8, 12.5, 18, 21.5], care: true, deal: 'letGo' },
  harsh: { visits: [8, 12.5, 18, 21.5], care: true, deal: 'harsh', aftercare: [] },
  unfair: { visits: [8, 18], care: true, deal: 'fair', unfair: 0.3, aftercare: ['reassure'] },
  unkind: { visits: [8, 18], care: true, deal: 'fair', unfair: 0.1, aftercare: ['reassure'] },
  'absent-weekdays': { visits: [8, 21.5], care: true, deal: 'fair', aftercare: ALL, weekendOnly: [12.5, 18], drawings: true },
  working: { visits: [8, 21.5], care: true, deal: 'fair', aftercare: ALL, weekendOnly: [12.5, 18], work: { from: '09:00', to: '17:00' }, drawings: true },
};
// (you're there for the visit, not for the hours before it: the time since you last looked plays out without you, and you arrive a few
// minutes before you do anything, as you would opening the app)
const ARRIVE = 10 * World.MIN;
// (at a meal, or a chore: you wait till they've done, as you would, there with them)
function waitOut(S, now) {
  // (a meal can run straight into the washing-up: each waited out)
  for (let i = 0; i < 4 && ['eating', 'chore'].includes(S.activity.kind); i++) { now = Math.max(now, S.activity.until + World.MIN); World.tick(S, now); }
  return now;
}
function visit(S, now, P, rng, log) {
  if (now - S.clock.t > ARRIVE) World.advance(S, now - ARRIVE, { present: false });
  World.tick(S, now);
  if (S.bond.status === 'ended') return;
  now = waitOut(S, now);
  const st = World.status(S);
  if (S.bond.status === 'talk') { const r = World.talk(S, P.deal === 'harsh' ? 'dismiss' : 'listen', now); log.push(`talk: ${r.ended ? 'ended' : 'put right'}`); if (r.ended) return; }
  if (P.care && st.activity !== 'asleep') {
    if (S.needs.fed < 0.6) { World.care(S, 'meal', now); now = waitOut(S, now); }
    World.care(S, 'talk', now);
    if (S.needs.fun < 0.6) World.care(S, 'play', now);
    if (S.needs.attention < 0.6) World.care(S, 'cuddle', now);
    if (S.needs.clean < 0.4) World.care(S, 'bath', now);
    if (S.room.mess > 0.5) World.care(S, 'tidy', now);
  }
  // (their pages: answered, by a player who keeps an eye on the phone; at a mealtime, a meal, coming up)
  if (P.care) for (const p of S.pending.filter(x => x.kind === 'page')) {
    if (p.what === 'up') World.answerPage(S, p.id, p.late ? 'overslept' : 'morning', now);
    else if (p.what === 'meal') { World.answerPage(S, p.id, 'coming', now); World.care(S, 'meal', now); now = waitOut(S, now); }
  }
  // (a drawing they've brought you: looked at, and praised, by a player who takes an interest)
  if (P.drawings) for (const p of S.pending.filter(x => x.kind === 'drawing')) World.drawingShown(S, p.drawing, 'praise', now);
  for (const p of S.pending.filter(x => x.kind === 'brat')) World.handleBrat(S, p.id, P.deal === 'letGo' ? 'ignore' : { sass: 'firm', deliberate: 'firm', mischief: 'play', sulk: 'attention' }[p.act], now);
  // (asked for a treat: yes; asked for some cream on their marks: seen to; a cuddle, or their privileges back: yes, unless they're
  // whining for it, which a fair hand says no to and a lenient one gives in to)
  for (const p of S.pending.filter(x => x.kind === 'request')) {
    if (p.what === 'salve') { const c = World.checkMarks(S, now, { asked: true }); if (c.ok) World.salve(S, now, { asked: true }); else World.answer(S, p.id, false, now); }
    else if (p.whine && P.deal !== 'letGo') World.answer(S, p.id, false, now);
    else if (p.what === 'cuddle') { World.answer(S, p.id, true, now); World.care(S, 'cuddle', now); }
    else World.answer(S, p.id, true, now);
  }
  for (const e of S.evidence.slice()) { World.find(S, e.id, now); if (S.evidence.includes(e)) { const a = World.ask(S, e.id, now); if (a && a.answer === 'denied') { const r = World.press(S, e.id, now); if (!r.shown) World.believe(S, e.id, now); } } }
  // (poorly: it keeps till they're better)
  now = waitOut(S, now);
  const known = S.ill ? [] : World.known(S);
  if (known.length && P.deal === 'letGo') for (const b of known) World.letGo(S, b.id, now);
  else if (known.length) {
    const ids = known.map(b => b.id), sev = World.severity(S, ids);
    // (fair: the consequence nearest the severity; a spanking for the serious, taken as far as it needs to go)
    const pick = [['warning', 0.5], ['lines', 1.0], ['corner', 1.24], ['earlyBed', 1.4], ['privileges', 2.0]].reduce((a, b) => (Math.abs(b[1] - sev) < Math.abs(a[1] - sev) ? b : a));
    if (P.deal === 'harsh' || (P.deal === 'fair' && sev >= 2.2)) {
      const imp = P.deal === 'harsh' || sev > 2.7 ? 'hairbrush' : 'hand', base = 1.6 + (imp === 'hairbrush' ? 0.3 : 0);
      const to = P.deal === 'harsh' ? 1.9 : sev - base <= 0.9 ? Math.max(0.5, (sev - base) / 0.9) : Math.min(1.6, 1 + (sev - base - 0.9) / 0.4);
      const r = World.consequence(S, ids, 'spanking', { implement: imp }, now);
      const res = spank(S, r.scene, to, P.deal === 'harsh' ? 1.5 : 1, rng);
      const out = World.spanked(S, res, now); log.push(`spanked(${imp}) ${res.hits}× peak ${res.peak} ${res.outcome} (${out.verdict} ${out.weight}/${out.severity})`);
    } else {
      const out = World.consequence(S, ids, pick[0], {}, now);
      log.push(out.refused ? 'refused' : `${pick[0]} (${out.verdict} ${out.weight}/${out.severity})`);
      if (out.until) World.tick(S, out.until + 1000);
    }
  }
  now = waitOut(S, Math.max(now, S.clock.t));
  if (P.unfair && rng.chance(P.unfair) && !S.ill) { const r = World.consequence(S, [], 'corner', {}, now); log.push(`unfair corner (${r.verdict || 'refused'})`); if (r.until) World.tick(S, r.until + 1000); }
  // (their lines, handed over: checked. A fair or harsh hand has them done again if they're not right, and waits them out)
  for (let i = 0; i < 3; i++) {
    const pl = S.pending.find(x => x.kind === 'lines'); if (!pl) break;
    const again = pl.how !== 'done' && (P.deal === 'fair' || P.deal === 'harsh'), r = World.checkLines(S, pl.id, again ? 'again' : 'accept', S.clock.t);
    if (pl.how !== 'done') log.push(`lines ${pl.how}${again ? (r.refused ? ': again refused' : ': again') : ': taken'}`);
    if (r.until) { World.tick(S, r.until + 1000); now = waitOut(S, S.clock.t); }
  }
  // (aftercare: one answer. An attentive player gives the one they've learned helps, or tries each in turn till they find it; then, with
  // care, a cuddle while it still counts as sitting with you)
  for (const p of S.pending.filter(x => x.kind === 'aftercare')) {
    const A = P.aftercare || [], tried = S.memory.log.filter(e => e.type === 'aftercare').length;
    const answer = A.length > 1 ? (S.memory.known.approach || A[tried % A.length]) : A[0];
    World.aftercare(S, { id: p.id, approaches: answer ? [answer] : [] }, S.clock.t);
    if (P.care) World.care(S, 'cuddle', S.clock.t + 60e3);
  }
}
function run(policy, days, style, seed, traits) {
  const P = POLICY[policy], S = world(style, seed, traits, P.work), rng = Rng.create(seed + 7), start = S.clock.t;
  const r2 = x => x.toFixed(2), daily = [];
  // (the brat pressure at the end of each day, for a look at how it's gone over a week, not only where it stands at the last midnight)
  Object.defineProperty(S, 'daily', { value: daily, enumerable: false });
  // (and the plant's soil, as each day ends: how well they keep it watered)
  const soil = []; Object.defineProperty(S, 'soil', { value: soil, enumerable: false });
  console.log(`${policy}, ${days} days, ${style}`);
  console.log('day  fed  rest clean attn struc fun | press | sub  des  com  def  res | broken caught kept | bond');
  for (let d = 0; d < days; d++) {
    const dayStart = start - 8 * HOUR + d * DAY, log = [];
    const weekend = d % 7 >= 5, hours = P.weekendOnly ? (weekend ? P.visits.concat(P.weekendOnly).sort((a, b) => a - b) : P.visits) : P.visits;
    for (const h of hours) { const t = dayStart + h * HOUR; if (t > S.clock.t) visit(S, t, P, rng, log); }
    World.advance(S, dayStart + DAY);
    daily.push(World.pressure(S)); soil.push(S.room.plant.dead ? 0 : S.room.plant.water);
    const N = S.needs, R = S.rel, b = S.breaches.filter(x => x.t >= dayStart && x.t < dayStart + DAY);
    const kept = S.memory.log.filter(e => e.type === 'kept' && e.t >= dayStart && e.t < dayStart + DAY).length;
    console.log(`${String(d + 1).padStart(3)}  ${[N.fed, N.rest, N.clean, N.attention, N.structure, N.fun].map(r2).join(' ')} | ${r2(World.pressure(S))} | ${[R.submission, R.desire, R.comfort, R.defiance, R.resentment].map(r2).join(' ')} | ${String(b.length).padStart(6)} ${String(b.filter(x => x.status !== 'missed' && x.status !== 'unknown').length).padStart(6)} ${String(kept).padStart(4)} | ${S.bond.status}${S.bond.reason ? ' (' + S.bond.reason + ')' : ''}${log.length ? '  ' + log.join('; ') : ''}`);
    if (S.bond.status === 'ended') break;
  }
  return S;
}
if (require.main === module) {
  const [policy = 'attentive', days = '14', style = 'overt', seed = '42'] = process.argv.slice(2);
  run(policy, +days, style, +seed);
}
module.exports = { run, spank, world, visit, POLICY };
