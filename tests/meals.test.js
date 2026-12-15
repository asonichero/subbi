// Meals: three kinds by the time of day, a favourite of each, how filling each dish is, how long it takes, and what it does for them.
const test = require('node:test'), assert = require('node:assert/strict');
const World = require('../js/world.js'), Sub = require('../js/sub.js'), Lines = require('../js/lines.js');
const T0 = Date.UTC(2026, 0, 5, 8, 0), MIN = 60e3, HOUR = 3600e3;
const make = (seed, now) => World.create({
  now: now || T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'checkin' }],
});
const at = (h, m) => Date.UTC(2026, 0, 5, h, m || 0);

test('a favourite of each kind; an older save’s one favourite kept as its kind’s, with what you’d found out', () => {
  const S = make();
  for (const k of Sub.MEAL_KINDS) assert.equal(Sub.dish(S.sub.prefs.foods[k]).kind, k, k);
  assert.equal(S.sub.prefs.food, undefined);
  // (an older save: one favourite, found out)
  const O = make(9); delete O.sub.prefs.foods; O.sub.prefs.food = 'curry'; O.memory.known.food = 'curry'; O.memory.known.foodAt = 123;
  const F = World.tastes(O);
  assert.equal(F.main, 'curry'); assert.equal(Sub.dish(F.breakfast).kind, 'breakfast'); assert.equal(Sub.dish(F.light).kind, 'light');
  assert.equal(O.memory.known.foodMain, 'curry'); assert.equal(O.memory.known.foodMainAt, 123);
  // (one that's no longer on the menu: picked again, from the seed)
  const P = make(9); delete P.sub.prefs.foods; P.sub.prefs.food = 'an omelette'; assert.deepEqual(Object.keys(World.tastes(P)).sort(), ['breakfast', 'light', 'main']);
  assert.deepEqual(World.tastes(P), World.tastes(P), 'the same each time');
  // (the kinds by the time of day)
  assert.equal(World.mealKind(7 * 60), 'breakfast'); assert.equal(World.mealKind(13 * 60), 'light'); assert.equal(World.mealKind(19 * 60), 'main'); assert.equal(World.mealKind(22 * 60), 'light');
});

test('how filling: toast and porridge less than pancakes, less than a fry-up; each takes its own time to eat; full up, a heavy one turned down', () => {
  const fed = food => { const S = make(); World.tick(S, at(9)); S.needs.fed = 0.1; const r = World.care(S, 'meal', at(9), { food }); assert.ok(r.ok, food); return { gain: S.needs.fed - 0.1, mins: (r.until - at(9)) / MIN }; };
  const toast = fed('toast and jam'), porridge = fed('porridge with honey'), pancakes = fed('pancakes'), fry = fed('a fry-up');
  assert.ok(toast.gain < pancakes.gain && porridge.gain < pancakes.gain && pancakes.gain < fry.gain, JSON.stringify({ toast, porridge, pancakes, fry }));
  assert.ok(toast.mins < fry.mins, 'a fry-up takes longer to get through');
  assert.ok(fry.mins >= 18 && fry.mins <= 24 && toast.mins >= 7 && toast.mins <= 10, `${fry.mins} ${toast.mins}`);
  // (fairly full: a fry-up is too much, toast is fine)
  const S = make(); World.tick(S, at(9)); S.needs.fed = 0.7;
  const no = World.care(S, 'meal', at(9), { food: 'a fry-up' }); assert.equal(no.reason, 'tooMuch'); assert.ok(/fry-up/i.test(no.text));
  assert.ok(World.care(S, 'meal', at(9), { food: 'toast and jam' }).ok);
});

test('their favourite of each kind found out one at a time; their own, cooked while you’re there, they tell you', () => {
  const S = make(); World.tick(S, at(9)); const F = World.tastes(S);
  S.needs.fed = 0.2; const a = World.care(S, 'meal', at(9), { food: F.breakfast }); assert.ok(a.fav); assert.equal(a.kind, 'breakfast');
  assert.equal(S.memory.known.foodBreakfast, F.breakfast); assert.equal(S.memory.known.foodMain, undefined);
  // (a different kind's favourite isn't a favourite at breakfast)
  World.tick(S, a.until + 30 * MIN); if (S.activity.kind === 'chore') World.tick(S, S.activity.until + MIN);
  S.needs.fed = 0.2; const b = World.care(S, 'meal', S.clock.t, { food: Sub.DISHES.find(d => d.kind === 'breakfast' && d.name !== F.breakfast).name });
  assert.ok(b.ok && !b.fav);
  // (their own: hungry, they make what suits the time; their favourite, with you there, they say so and you know it)
  let told = null;
  for (let seed = 1; seed < 40 && !told; seed++) {
    const T = make(seed); World.advance(T, at(18, 30), { present: false }); T.needs.fed = 0.29; T.activity = { kind: 'idle', since: at(18, 30) }; T.room.dishes = 0;
    const e = World.advance(T, at(18, 35), { present: true }).find(x => x.type === 'fended');
    assert.ok(e, 'they made something'); assert.equal(Sub.dish(e.food).kind, 'main', e.food);
    assert.ok(Sub.dish(e.food).cook <= 45, 'nothing that’s an hour at the hob, hungry');
    if (e.fav) told = { T, e };
  }
  assert.ok(told, 'their favourite, sometimes'); assert.ok(told.e.learned); assert.equal(told.T.memory.known.foodMain, told.e.food);
  assert.ok(Lines.SUB.any.self_fedFav.some(t => told.e.text === t.replace(/\{dish\}/g, told.e.food).replace(/\{Dish\}/g, told.e.food[0].toUpperCase() + told.e.food.slice(1))), told.e.text);
});

test('their own: cooked first, for as long as that dish takes; at breakfast, breakfast; poorly, soup', () => {
  const S = make(3, at(7)); World.tick(S, at(7)); S.needs.fed = 0.29;
  const e = World.advance(S, at(7, 5), { present: false }).find(x => x.type === 'fended'), D = Sub.dish(e.food);
  assert.equal(D.kind, 'breakfast'); assert.equal(S.activity.kind, 'eating'); assert.equal(S.activity.food, D.name);
  const cook = (S.activity.cooked - S.activity.since) / MIN, eat = (S.activity.until - S.activity.cooked) / MIN;
  assert.ok(cook >= D.cook * 0.9 - 1 && cook <= D.cook * 1.25 + 1, `cook ${cook} for ${D.name}`);
  assert.ok(eat >= D.eat * 0.9 - 1 && eat <= D.eat * 1.2 + 1, `eat ${eat} for ${D.name}`);
  // (poorly, in bed: soup)
  const P = make(4); World.tick(P, at(10)); P.ill = { since: at(10), until: at(10) + 40 * HOUR, cared: 0, last: 0 }; P.activity = { kind: 'poorly', since: at(10) }; P.needs.fed = 0.14;
  const p = World.advance(P, at(10, 5), { present: false }).find(x => x.type === 'fended'); assert.equal(p.food, 'soup');
});

test('what it does for them: good food keeps them well, a run of comfort food leaves them run down; after a run, they could do with something green', () => {
  const S = make(); World.tick(S, at(18)); S.flags.rundown = 2;
  S.needs.fed = 0.1; World.care(S, 'meal', at(18), { food: 'a stew' });
  assert.ok(S.flags.rundown < 2, `less run down: ${S.flags.rundown}`); assert.ok(S.flags.diet > 0);
  // (comfort food, again and again: a little fun each time, but more run down, and they say so, mildly)
  const C = make(); World.tick(C, at(18)); C.flags.rundown = 0; const fun0 = C.needs.fun;
  const t = at(18); let said = null;
  for (let i = 0; i < 4; i++) {
    C.needs.fed = 0.1; C.last.meal = 0; C.activity = { kind: 'idle', since: t }; C.room.dishes = 0;
    const r = World.care(C, 'meal', t, { food: i % 2 ? 'pizza' : 'a fry-up' }); assert.ok(r.ok, r.reason);
    if (i === 0) assert.ok(C.needs.fun > fun0, 'a treat'); if (/green|vegetable/.test(r.text)) said = r.text;
  }
  assert.ok(C.flags.diet <= -0.4, `diet ${C.flags.diet}`); assert.ok(C.flags.rundown >= 2, `run down ${C.flags.rundown}`);
  assert.ok(said, 'something green, soon');
  // (a hearty meal leaves them a little sleepy)
  const H = make(); World.tick(H, at(18)); H.needs.fed = 0.1; H.needs.rest = 0.8; World.care(H, 'meal', at(18), { food: 'a roast dinner' }); assert.ok(H.needs.rest < 0.8);
});
