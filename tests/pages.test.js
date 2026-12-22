// Their pages (js/world.js): up in the morning, a mealtime, winding down, tuck me in, and having their lunch while you're at work; meals by
// who's home; and the morning check-in rule gone, older saves with it (js/save.js).
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Save = require('../js/save.js'), Lines = require('../js/lines.js');
const { HOUR, MIN } = World;
const MON = Date.UTC(2026, 0, 5, 7, 0);      // (a Monday, seven in the morning, tz 0; they're met the evening before)
const at = (h, m) => MON - 7 * HOUR + h * HOUR + (m || 0) * MIN;      // (Monday, on the clock)
const MEALS = { breakfast: '07:30', lunch: '12:30', dinner: '18:30' };
const make = (o, seed) => World.create(Object.assign({
  now: MON - 12 * HOUR, tz: 0, seed: seed || 5, title: 'Sir', schedule: { wake: '07:00', bed: '23:00', meals: MEALS },
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] }, rules: [],
}, o));
const runTo = (S, until, present) => { const ev = []; for (let t = S.clock.t + 5 * MIN; t < until + 5 * MIN; t += 5 * MIN) ev.push(...World.advance(S, Math.min(t, until), { present: !!present })); return ev; };
const pages = (ev, what) => ev.filter(e => e.type === 'page' && e.what === what);
const pendingPage = (S, what) => S.pending.find(p => p.kind === 'page' && p.what === what);

test('up in the morning: they page you as they get up; answered, a hello back; late, they say so, and you can tell them', () => {
  const S = make(); const ev = runTo(S, at(7, 20));
  const wake = ev.find(e => e.type === 'wake'), up = pages(ev, 'up')[0];
  assert.ok(wake && up && up.text && !up.late); assert.ok(up.t - wake.t <= 5 * MIN, 'as they get up');
  assert.ok(S.inbox.some(m => m.kind === 'up' && m.text === up.text), 'on the pager');
  const p = pendingPage(S, 'up'); assert.ok(p);
  const a0 = S.needs.attention, s0 = S.needs.structure, r = World.answerPage(S, p.id, 'morning', S.clock.t);
  assert.ok(r.ok && Lines.YOU.page_morning.includes(r.say) && r.text); assert.ok(S.needs.attention > a0 && S.needs.structure > s0);
  assert.ok(!pendingPage(S, 'up')); assert.equal(World.answerPage(S, p.id, 'morning', S.clock.t).reason, 'gone');
  // (an hour late: they say so, and "you overslept" is yours to say)
  const L = make(null, 6); runTo(L, at(6)); assert.equal(L.activity.kind, 'asleep'); L.activity.wakeAt = at(8);
  const lp = pages(runTo(L, at(8, 10)), 'up')[0]; assert.ok(lp && lp.late);
  assert.ok(Lines.SUB.any.page_upLate.includes(lp.text) || Lines.SUB[L.sub.style].page_upLate.includes(lp.text), lp.text);
  const lr = World.answerPage(L, pendingPage(L, 'up').id, 'overslept', L.clock.t);
  assert.ok(Lines.YOU.page_overslept.includes(lr.say) && Lines.SUB.any.page_upLateReply.includes(lr.text));
  // (left unanswered three hours: it lapses, and a little attention with it)
  const U = make(null, 7); runTo(U, at(7, 20)); assert.ok(pendingPage(U, 'up'));
  runTo(U, at(10, 30)); assert.ok(!pendingPage(U, 'up'), 'lapsed');
});

test('a mealtime, you home: they wait for you; a quarter of an hour on, they page you; coming up, a while longer; fed, it’s done', () => {
  const S = make(); runTo(S, at(12), true); S.needs.fed = 0.5; S.flags.ateAt = at(9);
  const ev = runTo(S, at(12, 50), true);
  assert.ok(S.flags.meal && S.flags.meal.k === 'lunch' && S.flags.meal.wait, 'waiting on you');
  const pg = pages(ev, 'meal')[0]; assert.ok(pg && pg.t >= at(12, 45) && pg.meal === 'lunch'); assert.ok(pg.text, 'in their words');
  assert.ok(!ev.some(e => e.type === 'fended' && e.t >= at(12, 30)), 'not yet their own');
  const r = World.answerPage(S, pendingPage(S, 'meal').id, 'coming', S.clock.t); assert.ok(r.ok && Lines.YOU.page_coming.includes(r.say));
  assert.ok(!runTo(S, at(13, 5), true).some(e => e.type === 'fended'), 'you said you were coming');
  const c = World.care(S, 'meal', S.clock.t); assert.ok(c.ok); assert.equal(S.flags.meal, null); assert.ok(!pendingPage(S, 'meal'));
  // (left waiting: half an hour on, they make their own, and say they waited)
  const W = make(null, 8); runTo(W, at(12)); W.needs.fed = 0.5; W.flags.ateAt = at(9);
  const wev = runTo(W, at(13, 30)), f = wev.find(e => e.type === 'fended' && e.t >= at(12, 30));
  assert.ok(f && f.t >= at(13) && f.meal === 'lunch', f && new Date(f.t).toISOString()); assert.equal(W.flags.meal, null);
  const cap = x => x[0].toUpperCase() + x.slice(1);
  assert.ok(Lines.SUB.any.self_fedWaited.some(x => f.text === x.replace(/\{dish\}/g, f.food).replace(/\{Dish\}/g, cap(f.food))), f.text);
  // (told to make themselves something: they get on with it, now)
  const M = make(null, 9); runTo(M, at(12)); M.needs.fed = 0.5; M.flags.ateAt = at(9); runTo(M, at(12, 50));
  const sr = World.answerPage(M, pendingPage(M, 'meal').id, 'self', M.clock.t);
  assert.ok(sr.ok && Lines.YOU.page_self.includes(sr.say)); assert.equal(M.activity.kind, 'eating'); assert.equal(M.flags.meal, null);
});

test('you at work: at a mealtime they make their own straight away, and page you that they’re having it; out at work themselves, nothing at home', () => {
  const S = make({ schedule: { wake: '07:00', bed: '23:00', meals: MEALS, work: { from: '09:00', to: '17:00', mode: 'free' } } });
  runTo(S, at(12)); S.needs.fed = 0.5; S.flags.ateAt = at(9);
  const ev = runTo(S, at(13, 30));
  const f = ev.find(e => e.type === 'fended' && e.t >= at(12, 30)); assert.ok(f && f.t < at(12, 40), 'no waiting');
  const pg = pages(ev, 'eating')[0]; assert.ok(pg && pg.meal === 'lunch' && pg.text);
  assert.ok(!pages(ev, 'meal').length, 'not waiting on you'); assert.ok(!pendingPage(S, 'eating'), 'nothing to answer');
  // (out at work, as you are: lunch is had there)
  const O = make({ schedule: { wake: '07:00', bed: '23:00', meals: MEALS, work: { from: '09:00', to: '17:00', mode: 'out' } } });
  const oev = runTo(O, at(16));
  assert.ok(!oev.some(e => (e.type === 'fended' || e.type === 'page') && e.t >= at(12) && e.t < at(16)), oev.filter(e => e.t >= at(12)).map(e => e.type).join());
});

test('winding down: at its time, the telly goes off for a book (or a tidy), and they page you; tuck me in, as they get into bed', () => {
  let wound = 0, tucked = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const S = make(null, seed); runTo(S, at(21, 50));
    if (S.activity.kind !== 'idle' || S.ill) continue;
    World.force(S, 'pastime', { what: 'tv' }, S.clock.t); if (!S.pastime || S.pastime.what !== 'tv') continue;
    const ev = runTo(S, at(22, 10)), w = pages(ev, 'wind')[0]; assert.ok(w && w.text, `seed ${seed}`);
    assert.ok(ev.some(e => e.type === 'pastimeEnd' && e.what === 'tv'), 'the telly off');
    assert.ok(!S.pastime || S.pastime.what === 'reading' || S.activity.kind === 'chore', S.pastime && S.pastime.what);
    assert.ok(World.windingDown(S, S.clock.t)); wound++;
    const bed = runTo(S, at(23, 59)).concat(runTo(S, at(25)));
    const b = bed.find(e => e.type === 'bed'), tk = pages(bed, 'tuck')[0];
    if (b && tk) { assert.ok(tk.t - b.t <= 5 * MIN, 'as they get into bed'); tucked++; }
  }
  assert.ok(wound >= 3 && tucked >= 2, `wound down ${wound}, tucked ${tucked}`);
});

test('an older save: the morning check-in rule goes, and all of it, and its pages are the morning’s', () => {
  const S = make(); runTo(S, at(10));
  const old = JSON.parse(JSON.stringify(S)); old.v = 7;
  old.rules.push({ id: 'r9', type: 'checkin', params: { time: '09:00' }, strictness: 'firm', kept: 3 });
  old.breaches.push({ id: 'b9', rule: 'r9', type: 'checkin', status: 'unknown', t: at(9, 30) });
  old.evidence.push({ id: 'e9', breach: 'b9', kind: 'noCheckin', text: 'No page this morning.' });
  old.inbox.push({ t: at(8), kind: 'checkin', text: 'Morning!' });
  const N = Save.fromJSON(JSON.stringify({ app: 'subbi', v: 7, saved: old.clock.t, state: old }));
  assert.equal(N.v, World.V); assert.equal(World.V, 8);
  assert.ok(!N.rules.some(r => r.type === 'checkin') && !N.breaches.some(b => b.id === 'b9') && !N.evidence.some(e => e.id === 'e9'));
  assert.ok(N.inbox.some(m => m.kind === 'up' && m.text === 'Morning!') && !N.inbox.some(m => m.kind === 'checkin'));
  assert.throws(() => World.addRule(N, 'checkin', {}, N.clock.t));
});
