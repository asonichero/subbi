// Subbi: the house rules. A library of rule types the engine can simulate; you choose which apply and set their times and how strict each
// is. Each rule remembers how consistently its breaches have been dealt with: the more consistent you are, the less it's broken.
//
// How a rule comes up (`when`):
//   daily: once a day, at its time (bedtime, the morning check-in, chores, a shower, the room tidy by evening).
//   meal: at each meal (no telly through it).
//   hazard: any time they're tempted, at a rate per hour (a treat without asking).
//   speech: in what they say to you (no back-talk: js/brat.js's sass).
//   wake: once they're up, within half an hour (the bed made; js/world.js keeps the time).
//   water: a bottle by lunch, another by dinner. lunch: at lunch, a proper one. bed: from getting into bed till tucked in (js/world.js).
// When it's broken out of your sight, it leaves evidence (or nothing, if they cover it up). `obvious`: the evidence is plain to see. Staying
// up leaves what they stayed up at: the telly on standby, the computer left on, a cold mug by a book (`evidence` by pastime: Rules.evidence).
// `defiable`: a rule they can break in front of you on purpose, to see what you'll do (js/brat.js).
//
//   Rules.TYPES · Rules.make(type, { params, strictness, label }, t) · Rules.label(rule) · Rules.severity(rule) · Rules.chance(rule, ctx)
//   · Rules.due(rule, fromMin, toMin) · Rules.temptation(rule, ctx) · Rules.dealt(rule) · Rules.slid(rule) · Rules.missed(rule)
//   · Rules.evidence(rule, what) · Rules.HONESTY · Rules.DEFIED · Rules.GROUNDED · Rules.TOLD · Rules.PLAYFAIR · Rules.BUILT_IN (by id)
// Rules.chance(rule, ctx, { reminded }): reminded of it today, they can't forget it, only choose not to.
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), c01 = x => clamp(x, 0, 1);
const STRICT = { relaxed: { k: 0.7, grace: 30 }, firm: { k: 1, grace: 15 }, strict: { k: 1.3, grace: 0 } };
// base: the chance it's broken on purpose at a neutral moment (a daily or meal rule), or per hour while tempted (hazard).
// forget: how easily it slips the mind (0: it can't). severity: 1 minor, 2 moderate, 3 serious, before strictness.
// temptation(ctx): how tempting breaking it is now (about 0.5–1.5), from their needs. why: what you say in aftercare, when you say why it mattered.
const TYPES = {
  bedtime: { label: 'In bed by {time}', params: { time: '23:00' }, when: 'daily', base: 0.3, forget: 0.2, severity: 2, defiable: true,
    temptation: c => 0.4 + 0.7 * c.needs.rest + 0.4 * (1 - c.needs.fun),
    evidence: {
      tv: { kind: 'lateTelly', text: 'A blanket on the sofa, the telly on standby: {they} {was} up long after {time}.', proof: 0.95, hours: 18, hide: 0.1 },
      games: { kind: 'lateGame', text: 'The computer’s been left on, a game paused: {they} {was} up playing long after {time}.', proof: 0.9, hours: 18, hide: 0.2 },
      reading: { kind: 'lateBook', text: 'A mug of cocoa gone cold on the table, and the bookmark well on: {they} {was} up reading long after {time}.', proof: 0.75, hours: 18, hide: 0.3 },
      cards: { kind: 'lateCards', text: 'A game of patience laid out on the table, half done, and a cold mug by it: {they} {was} up long after {time}.', proof: 0.7, hours: 18, hide: 0.35 },
      drawing: { kind: 'lateDrawing', text: 'Pencils all over the table, and a drawing that wasn’t there at {time}: {they} {was} up drawing long after.', proof: 0.75, hours: 18, hide: 0.3 },
      puzzle: { kind: 'latePuzzle', text: 'The jigsaw on the table’s a good deal further on than it was at {time}: {they} {was} up doing it long after.', proof: 0.75, hours: 18, hide: 0.3 } },
    why: 'When you stay up, the whole next day goes wrong, and you know it. Sleep is part of looking after yourself. That’s what you asked me to hold you to.' },
  treats: { label: 'Ask before treats', params: {}, when: 'hazard', base: 0.06, forget: 0.2, severity: 1, defiable: true,
    tempted: c => c.needs.fed < 0.45 || c.needs.fun < 0.35,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.fed) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'wrapper', text: 'A sweet wrapper, half-hidden.', proof: 0.75, hours: 20, hide: 0.6 },
    why: 'It isn’t about the biscuit. It’s about asking. You asked me to help you stop grabbing whatever you want the moment you want it.' },
  tidy: { label: 'Room tidy by {time}', params: { time: '21:00' }, when: 'daily', base: 0.2, forget: 0.3, severity: 1, defiable: true, mess: true,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'mess', text: 'The room’s a mess.', proof: 1, hours: 36, hide: 0 }, obvious: true,
    why: 'A tidy room is ten minutes a day. Leave it, and it becomes something you avoid. Little things, done every day. That’s the whole of it.' },
  // (the bed: unmade when they get up, made within half an hour, or not. Made badly, the duvet thrown over, it isn't made. And first thing:
  // sat down to the telly or anything of their own before it's made, that's it broken too (js/world.js's bedFirst).)
  bed: { label: 'Bed made first thing, within half an hour', params: {}, when: 'wake', base: 0.22, forget: 0.45, severity: 1,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: {
      unmade: { kind: 'unmadeBed', text: 'The bed’s not made, and {theyve} been up a while.', proof: 1, hours: 14, hide: 0 },
      half: { kind: 'halfBed', text: 'The duvet’s been thrown over the bed and left. That isn’t made.', proof: 1, hours: 14, hide: 0 } }, obvious: true,
    why: 'It takes two minutes, and it starts the day right. If the first thing you do is let something slide, the rest of the day follows it.' },
  // (the plant: kept watered, every few days. Each time the soil dries, they mean to see to it or they don't; let it go bone dry, and it's
  // broken, once, the dry soil the evidence (js/world.js's plantStep))
  plant: { label: 'Keep the plant watered', params: {}, when: 'plant', base: 0.2, forget: 0.45, severity: 1,
    temptation: c => 0.5 + 0.6 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'dryPlant', text: 'The plant’s soil is bone dry, and the leaves are starting to droop.', proof: 1, hours: 48, hide: 0 }, obvious: true,
    why: 'It needs a drink every few days, that’s all. Looking after something small is practice for looking after yourself.' },
  manners: { label: 'No back-talk', params: {}, when: 'speech', base: 0, forget: 0, severity: 1.5, defiable: true,
    why: 'You can disagree with me. You can tell me I’m wrong. You don’t speak to me like that, and you don’t speak to yourself like that either.' },
  telly: { label: 'No telly at meals', params: {}, when: 'meal', base: 0.25, forget: 0.4, severity: 1, defiable: true,
    temptation: c => 0.5 + 0.6 * (1 - c.needs.attention) + 0.4 * (1 - c.needs.fun),
    why: 'When we eat, we’re together. The telly can wait twenty minutes. You can.' },
  // (the washing-up: the more that's piled up in the sink, the less they want to start it)
  chores: { label: 'Washing-up done by {time}', params: { chore: 'washing-up', time: '19:00' }, when: 'daily', base: 0.25, forget: 0.35, severity: 1.5, defiable: true,
    temptation: c => 0.5 + 0.7 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'chore', text: 'The {chore}’s still in the sink.', proof: 1, hours: 24, hide: 0 }, obvious: true,
    why: 'You said you’d do it, so you do it. That’s how you start trusting yourself again.' },
  // (water: a bottle by lunch, another by dinner, checked at each (js/world.js's waterCheck). Short, the bottle on the table's the evidence,
  // unless they pour it away first)
  water: { label: 'Drink water through the day', params: {}, when: 'water', base: 0.2, forget: 0.5, severity: 1,
    temptation: c => 0.5 + 0.5 * (1 - c.needs.rest) + 0.3 * (1 - c.needs.fun),
    evidence: {
      lunch: { kind: 'fullBottle', text: 'The water bottle’s barely been touched, and it’s gone lunchtime.', proof: 1, hours: 8, hide: 0.3 },
      dinner: { kind: 'fullBottle', text: 'Still on the day’s first bottle of water, and it’s dinnertime.', proof: 1, hours: 8, hide: 0.3 } },
    why: 'Half your headaches are water. It’s a bottle by lunch and another by dinner, that’s all. You asked me to hold you to the little things.' },
  // (lunch: a proper one, not crisps. Paged for and left waiting, scrappy counts for less (js/world.js's fend); both out at work, it's
  // only found out if they come home starving and raid the snacks)
  lunch: { label: 'A proper lunch', params: {}, when: 'lunch', base: 0.22, forget: 0.3, severity: 1,
    temptation: c => 0.5 + 0.7 * (1 - c.needs.rest) + 0.3 * (1 - c.needs.fun),
    evidence: {
      crisps: { kind: 'crisps', text: 'An empty crisp packet by the sink, and no plate: that was lunch.', proof: 0.9, hours: 10, hide: 0.4 },
      snacks: { kind: 'snacks', text: 'The biscuits are open and half gone: someone came home starving, and that’s not after a proper lunch.', proof: 0.7, hours: 6, hide: 0.3 } },
    why: 'Crisps aren’t lunch. You go flat by three and wonder why. Feeding yourself properly is part of looking after yourself.' },
  // (screens in bed: from getting into bed till they're tucked in, no later. The glow under the covers gives them away; asleep before you
  // come, the handheld's left on the pillow)
  screens: { label: 'No screens in bed', params: {}, when: 'bed', base: 0.22, forget: 0.15, severity: 1,
    temptation: c => 0.5 + 0.6 * (1 - c.needs.fun) + 0.3 * c.needs.rest,
    evidence: { handheld: { kind: 'handheld', text: 'The handheld’s on the pillow, still switched on, its batteries flat: {they} fell asleep playing it.', proof: 1, hours: 12, hide: 0.35 } },
    why: 'Bed’s for sleep. Five more minutes on a game is an hour, and tomorrow pays for it. Lights out means lights out.' },
  shower: { label: 'Shower every day by {time}', params: { time: '22:00' }, when: 'daily', base: 0.15, forget: 0.35, severity: 1,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.rest) + 0.3 * (1 - c.needs.fun),
    evidence: { kind: 'dryTowel', text: 'The towel’s bone dry.', proof: 0.8, hours: 16, hide: 0.3 },
    why: 'Looking after yourself starts with the basics. When the basics go, everything else follows.' },
};
// (two rules that are always in force, and can't be taken out: telling the truth, and taking a consequence once it's given)
const HONESTY = { id: 'honesty', type: 'honesty', label: 'Tell the truth', severity: 3, builtIn: true,
  why: 'You lied to me. Whatever you’d done, that’s worse. I can’t look after you if I can’t believe you.' };
const DEFIED = { id: 'defied', type: 'defied', label: 'Take a consequence once it’s given', severity: 2, builtIn: true,
  why: 'When I give you a consequence, you take it. If you could just walk away from it, none of this would mean anything.' };
// (and while they're grounded: no telly, no games. Only a really naughty sub takes them back (js/world.js); out of your sight, it leaves
// its trace, by what they had on)
const GROUNDED = { id: 'grounded', type: 'grounded', label: 'No telly or games while grounded', severity: 2, builtIn: true,
  evidence: {
    tv: { kind: 'remote', text: 'The remote’s down the side of the sofa, and the telly’s still warm: {they} had it on, grounded or not.', proof: 0.85, hours: 12, hide: 0.5 },
    games: { kind: 'joystick', text: 'The joystick’s been moved, and the computer’s still warm: {they} played, grounded or not.', proof: 0.85, hours: 12, hide: 0.5 } },
  why: 'When I take something away, it stays away till I give it back. Sneaking it back is the same as walking out of the corner.' };
// (and doing what you've asked: the bed made, the mess tidied, the washing-up done, the plant watered, now, as asked; the plant kept
// watered, once you've reminded them. Said they would and didn't, or did half of it, and what's left undone is the evidence.)
const TOLD = { id: 'told', type: 'told', label: 'When you’re asked, you do it', severity: 1, builtIn: true,
  evidence: {
    tidy: { kind: 'toldTidy', text: 'The mess is still there, and you asked {them} to tidy it.', proof: 1, hours: 24, hide: 0 },
    dishes: { kind: 'toldDishes', text: 'The washing-up’s still in the sink, and you asked {them} to do it.', proof: 1, hours: 24, hide: 0 },
    bed: { kind: 'toldBed', text: 'The bed’s still not made properly, and you asked {them} to make it.', proof: 1, hours: 24, hide: 0 },
    plant: { kind: 'toldPlant', text: 'The plant’s still dry, and you asked {them} to water it.', proof: 1, hours: 24, hide: 0 },
    plantReminded: { kind: 'toldPlant', text: 'The plant’s dry again, after you reminded {them} to keep it watered.', proof: 1, hours: 72, hide: 0 },
    shower: { kind: 'toldShower', text: 'The towel’s still dry, and you asked {them} to have a shower.', proof: 1, hours: 16, hide: 0 } },
  why: 'When I ask you to do something, you do it. Not later, not half of it. If I have to ask twice, it isn’t yours any more.' };
// (and at a game with you: playing fair. Broken in fun, it's cheek to be caught; in earnest, it's cheating to win, and they deny it)
const PLAYFAIR = { id: 'playfair', type: 'playfair', label: 'Play fair', severity: 1, builtIn: true,
  why: 'A game’s only worth playing if we both play it straight. Cheat to win, and you’ve won nothing.' };
const BUILT_IN = { honesty: HONESTY, defied: DEFIED, grounded: GROUNDED, told: TOLD, playfair: PLAYFAIR };

let seq = 0;
function make(type, opts, t) {
  const T = TYPES[type]; if (!T) throw new Error('No such rule: ' + type);
  const o = opts || {};
  const params = Object.assign({}, T.params, o.params || {});
  for (const k of ['time']) if (k in params && !/^\d{1,2}:\d{2}$/.test(params[k])) throw new Error('A rule’s time is hh:mm.');
  return { id: o.id || `${type}-${(t || 0).toString(36)}-${(seq++).toString(36)}`, type, label: o.label || null, params,
    strictness: STRICT[o.strictness] ? o.strictness : 'firm', consistency: 0.5, kept: 0, broken: 0, made: t || 0 };
}
const fill = (s, params) => String(s).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] != null ? params[k] : m));
const label = r => (r.builtIn ? r.label : fill(r.label || TYPES[r.type].label, r.params));
const type = r => (r.builtIn ? r : TYPES[r.type]);
const severity = r => (r.builtIn ? r.severity : TYPES[r.type].severity * STRICT[r.strictness].k);
const grace = r => (r.builtIn ? 0 : STRICT[r.strictness].grace);
// (what breaking it leaves behind, if anything: for a rule whose evidence depends on what they were doing, by that, or the first)
const evidence = (r, what) => { const E = (r.builtIn ? r : TYPES[r.type] || {}).evidence; if (!E || E.kind) return E || null; return E[what] || E[Object.keys(E)[0]]; };
const minutesOf = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return ((h * 60 + m) % 1440 + 1440) % 1440; };
// (a daily rule comes up when the clock passes its time, plus the grace its strictness allows: between fromMin and toMin, local minutes of
// the day, toMin after fromMin, wrapping past midnight)
function due(r, fromMin, toMin) {
  const T = TYPES[r.type]; if (!T || T.when !== 'daily') return false;
  const at = (minutesOf(r.params.time) + grace(r)) % 1440;
  if (toMin < fromMin) return at > fromMin || at <= toMin;
  return at > fromMin && at <= toMin;
}
const temptation = (r, c) => { const T = TYPES[r.type]; return T && T.temptation ? clamp(T.temptation(c), 0.2, 2) : 1; };
// The chance they break it, this time (or this hour, for a hazard). ctx: { sub, rel, needs, brat (pressure, 0–1) }.
// Two ways: on purpose, which their will against their restraint decides; and simply forgetting, which their style and mindfulness decide.
// Their restraint: how far they give way to you, how consistently this rule's been held, trust, and doing as they're told: a little of it
// their nature (the style's compliance), most of it how lately and how fairly they've been corrected (rel.compliance, which fades).
function chance(r, c, o) {
  const T = TYPES[r.type]; if (!T) return 0;
  const S = c.sub, R = c.rel;
  const will = 0.5 * S.meters.wilfulness + 0.6 * R.defiance + 0.4 * R.resentment + 0.8 * Math.max(0, (c.brat || 0) - 0.3);
  const restraint = 0.6 * R.submission + 0.7 * (r.consistency - 0.5) + 0.25 * R.comfort + 0.2 * S.meters.compliance + 0.6 * (R.compliance || 0);
  const f = 1 / (1 + Math.exp(-3.5 * (will - restraint)));
  const onPurpose = T.base * temptation(r, c) * 2 * f;
  const styleForget = (root.Sub || require('./sub.js')).STYLES[S.style].forget;
  const forget = T.when === 'hazard' || (o && o.reminded) ? 0 : styleForget * T.forget * (1 - S.meters.mindfulness) * (1.3 - c.needs.rest);
  return clamp(1 - (1 - onPurpose) * (1 - forget), 0, 0.9);
}
// (and after: dealt with, it holds better; let slide, or never found out, it holds worse)
const dealt = r => { r.consistency = c01(r.consistency + (1 - r.consistency) * 0.25); return r; };
const slid = r => { r.consistency = c01(r.consistency * 0.7); return r; };
const missed = r => { r.consistency = c01(r.consistency * 0.88); return r; };

const api = { TYPES, STRICT, HONESTY, DEFIED, GROUNDED, TOLD, PLAYFAIR, BUILT_IN, evidence, make, label, type, severity, grace, minutesOf, due, temptation, chance, dealt, slid, missed, fill };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
