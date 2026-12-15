// Subbi: the sub, as the creator makes them. This is Thorn's js/cast.js turned into a profile you fill in rather than a fixed roster. The
// fields the correction engine reads are kept: how they resist (resist, meters), how they take pain (pain), how readily their feelings grow
// (feelings.rate), why they asked for this (reasons) and their word. Subbi adds a few things for life in the room: needy, playful, appetite
// and tidy; the limits they agreed to in the terms; and a few likes, hidden until you find them out.
//
// The premise is Thorn's (docs/lore.md there): the sub asked for this arrangement and agreed its terms first; they have a word that stops
// anything at once; aftercare follows (all but a warning, which needs none); and they can take the agreement back. Every sub is an adult: create() refuses anyone under 18.
//
//   Sub.create(input, rng?) → a profile (throws on what can't be made) · Sub.STYLES · Sub.REASONS · Sub.CONSEQUENCES · Sub.IMPLEMENTS
//   · Sub.pronouns(profile) · Sub.grow(profile, rel, result) · Sub.wriggle(profile) · Sub.allows(profile, consequence, implement?)
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), c01 = x => clamp(+x || 0, 0, 1), r3 = x => Math.round(x * 1000) / 1000;

// (why they asked for this: Thorn's docs/lore.md)
const REASONS = {
  guilt: 'to set guilt down',
  habits: 'to build better habits',
  behaviour: 'to change how {they} behave{s}',
  release: 'to stop being in charge for a while',
};
// How they resist, after Thorn's four: Rose drifts (repetition), Niamh argues (overt), Saskia bargains (charm), Bethan manages it (control).
// Each gives the numbers Thorn's cast gave its subject, and how likely each kind of bratting is (js/brat.js). `forget`: how often a rule
// slips their mind, apart from any wish to break it.
const STYLES = {
  repetition: { label: 'Drifts', about: 'Not rebellion but repetition: forgets, dawdles, gets distracted, turns up late with a flat battery.',
    resist: { overt: 0.3, covert: 0.2 }, meters: { wilfulness: 0.3, compliance: 0.45, mindfulness: 0.3 }, forget: 0.3,
    brat: { sass: 0.7, deliberate: 0.6, mischief: 1.3, sulk: 0.8 } },
  overt: { label: 'Argues', about: 'Argues out loud: it’s unfair, you’re being dramatic, {they} {was} just about to. Proud until {they} {isnt}.',
    resist: { overt: 0.6, covert: 0.25 }, meters: { wilfulness: 0.6, compliance: 0.35, mindfulness: 0.3 }, forget: 0.1,
    brat: { sass: 1.5, deliberate: 1.2, mischief: 0.9, sulk: 0.8 } },
  charm: { label: 'Bargains', about: 'Charm and excuses: bargains, jokes, promises, tries to talk {their} way out, and sulks when it doesn’t work.',
    resist: { overt: 0.35, covert: 0.5 }, meters: { wilfulness: 0.45, compliance: 0.4, mindfulness: 0.35 }, forget: 0.15,
    brat: { sass: 1.2, deliberate: 0.8, mischief: 1.2, sulk: 0.7 } },
  control: { label: 'Manages it', about: 'Holds everything together: apologises, talks {themself} through it, and keeps it in until {they} can’t.',
    resist: { overt: 0.4, covert: 0.55 }, meters: { wilfulness: 0.4, compliance: 0.6, mindfulness: 0.65 }, forget: 0.05,
    brat: { sass: 0.6, deliberate: 0.5, mischief: 0.5, sulk: 1.4 } },
};
// What can be done when a rule's broken, lightest first, and what a spanking can be given with. The terms set which of them the sub agrees to.
const CONSEQUENCES = ['warning', 'lines', 'corner', 'earlyBed', 'privileges', 'spanking'];
const IMPLEMENTS = ['hand', 'hairbrush', 'spoon', 'paddle', 'belt'], LATER = ['paddle', 'belt'];
// (what each is called: on a button, and in a sentence)
const IMPL_LABEL = { hand: 'Hand', hairbrush: 'Hairbrush', spoon: 'Wooden spoon', paddle: 'Paddle', belt: 'Belt' };
const IMPL_NAME = { hand: 'your hand', hairbrush: 'the hairbrush', spoon: 'the wooden spoon', paddle: 'the paddle', belt: 'the belt' };
// (kisses, in a cuddle: which they're happy to have; all three unless they say otherwise. On the lips also waits for trust: js/world.js)
const KISSES = ['forehead', 'cheek', 'lips'];
const DEFAULT_LIMITS = { consequences: CONSEQUENCES.slice(), implements: ['hand', 'hairbrush'] };
// (their feelings for you: they come with them, since this is something you agreed on together, so they start high (FEELINGS_START) and
// what you do decides whether they keep. FEELINGS is how readily they forgive you: how fast what's hurt mends, and a grudge fades)
const FEELINGS = { slowly: 0.7, usual: 1.0, easily: 1.3 }, FEELINGS_START = 0.8;
// (the likes you find out in play: js/world.js reveals them)
// Meals: three kinds, for the time of day (breakfast; a proper meal, in the evening; something light, at lunch or late), and a favourite
// of each. Each dish: how filling it is (fill: what it does for hunger), minutes at the hob, cooking their own (cook), minutes to eat
// (eat), and how good it is for them (good: 1 keeps them well, 0 neither way, -1 comfort food: a treat, but a run of it leaves them run
// down). js/world.js uses the table.
const MEAL_KINDS = ['breakfast', 'main', 'light'];
const DISHES = [
  { name: 'toast and jam', kind: 'breakfast', fill: 0.3, cook: 4, eat: 8, good: 0 },
  { name: 'yoghurt and fruit', kind: 'breakfast', fill: 0.3, cook: 3, eat: 8, good: 1 },
  { name: 'porridge with honey', kind: 'breakfast', fill: 0.4, cook: 6, eat: 10, good: 1 },
  { name: 'pancakes', kind: 'breakfast', fill: 0.5, cook: 15, eat: 15, good: 0 },
  { name: 'a bacon sandwich', kind: 'breakfast', fill: 0.5, cook: 10, eat: 10, good: -1 },
  { name: 'a fry-up', kind: 'breakfast', fill: 0.75, cook: 20, eat: 20, good: -1 },
  { name: 'a salad', kind: 'light', fill: 0.3, cook: 8, eat: 12, good: 1 },
  { name: 'a sandwich', kind: 'light', fill: 0.35, cook: 4, eat: 8, good: 0 },
  { name: 'soup', kind: 'light', fill: 0.35, cook: 10, eat: 12, good: 1 },
  { name: 'noodles', kind: 'light', fill: 0.4, cook: 6, eat: 12, good: 0 },
  { name: 'a cheese toastie', kind: 'light', fill: 0.4, cook: 8, eat: 8, good: -1 },
  { name: 'beans on toast', kind: 'light', fill: 0.45, cook: 8, eat: 10, good: 0 },
  { name: 'a stir-fry', kind: 'main', fill: 0.55, cook: 15, eat: 15, good: 1 },
  { name: 'pasta', kind: 'main', fill: 0.6, cook: 20, eat: 18, good: 0 },
  { name: 'pizza', kind: 'main', fill: 0.6, cook: 15, eat: 15, good: -1 },
  { name: 'curry', kind: 'main', fill: 0.65, cook: 40, eat: 20, good: 0 },
  { name: 'a stew', kind: 'main', fill: 0.7, cook: 60, eat: 20, good: 1 },
  { name: 'a roast dinner', kind: 'main', fill: 0.8, cook: 75, eat: 25, good: 0 },
];
const FOODS = DISHES.map(d => d.name);
const dish = name => DISHES.find(d => d.name === name) || null;
// (a favourite of each kind; an older save's one favourite kept as its kind's, and the others picked from the seed)
function favFoods(prefs, seed) {
  const out = Object.assign({}, prefs.foods || {}), was = dish(prefs.food);
  if (was && !out[was.kind]) out[was.kind] = was.name;
  MEAL_KINDS.forEach((k, i) => { if (!dish(out[k]) || dish(out[k]).kind !== k) { const list = DISHES.filter(d => d.kind === k), h = Math.abs(Math.sin(((seed || 1) + i * 7.31) * 12.9898) * 43758.5453) % 1; out[k] = list[Math.floor(h * list.length)].name; } });
  return out;
}
const PASTIMES = ['cards', 'drawing', 'a film', 'a puzzle', 'video games', 'a board game'];
const APPROACHES = ['reassure', 'explain', 'ask'];
const PRONOUNS = {
  she: { they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself', is: 'is', has: 'has', was: 'was', s: 's', es: 'es' },
  he: { they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself', is: 'is', has: 'has', was: 'was', s: 's', es: 'es' },
  they: { they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself', is: 'are', has: 'have', was: 'were', s: '', es: '' },
};
// (how they look: colours, and the cut of their hair and clothes; anything else, or anything malformed, is left at the default)
const LOOK = { skin: '#e8b48a', hair: '#6a4028', hairStyle: 'long', eyes: '#4a6a8a', top: '#5a8ac8', bottoms: '#3d4a73', shoes: '#5a4a42', under: '#e8e2e8',
  topStyle: 'tee', bottomsStyle: 'trousers' };
const LOOK_STYLES = { hairStyle: ['short', 'bob', 'long', 'ponytail'], topStyle: ['tee', 'long'], bottomsStyle: ['trousers', 'shorts', 'skirt'] };
function look(l) {
  const out = Object.assign({}, LOOK);
  for (const k in l || {}) {
    if (LOOK_STYLES[k]) { if (LOOK_STYLES[k].includes(l[k])) out[k] = l[k]; }
    else if (k in LOOK && /^#[0-9a-f]{6}$/i.test(String(l[k]))) out[k] = String(l[k]).toLowerCase();
  }
  return out;
}

const text = (x, max) => String(x == null ? '' : x).trim().slice(0, max);
function create(input, rng) {
  const I = input || {};
  const name = text(I.name, 24); if (!name) throw new Error('A sub needs a name.');
  const age = Math.floor(+I.age);
  if (!(age >= 18)) throw new Error('A sub must be an adult: 18 or over.');
  const word = text(I.word, 24); if (!word) throw new Error('A sub needs a safeword.');
  if (word.toLowerCase() === name.toLowerCase()) throw new Error('The safeword can’t be {their} name.');
  const style = STYLES[I.style] ? I.style : 'repetition', S = STYLES[style];
  const pronouns = PRONOUNS[I.pronouns] ? I.pronouns : 'they', body = I.body === 'm' ? 'm' : 'f';
  const reasons = (Array.isArray(I.reasons) ? I.reasons : []).filter(k => REASONS[k]);
  if (!reasons.length) reasons.push('habits');
  // (their limits: what they agree to be given; the hand comes with any spanking)
  const L = I.limits || DEFAULT_LIMITS;
  const consequences = CONSEQUENCES.filter(k => (L.consequences || DEFAULT_LIMITS.consequences).includes(k));
  if (!consequences.includes('warning')) consequences.unshift('warning');
  const implements_ = consequences.includes('spanking') ? IMPLEMENTS.filter(k => k === 'hand' || (L.implements || []).includes(k)) : [];
  // (the paddle and the belt can be agreed for later, once there's trust: js/world.js's trust brings them into the terms with a conversation)
  const later = consequences.includes('spanking') ? LATER.filter(k => (L.later || []).includes(k) && !implements_.includes(k)) : [];
  const T = I.traits || {}, P = I.pain || {};
  const feelings = typeof I.feelings === 'number' ? clamp(I.feelings, 0.5, 1.5) : FEELINGS[I.feelings] || FEELINGS.usual;
  // (what they like, decided now and found out in play)
  const pick = list => (rng ? rng.pick(list) : list[0]);
  const prefs = Object.assign({ pastime: pick(PASTIMES), approach: pick(APPROACHES) }, I.prefs || {});
  const foods = {}; for (const k of MEAL_KINDS) foods[k] = pick(DISHES.filter(d => d.kind === k)).name;
  if (dish(prefs.food)) foods[dish(prefs.food).kind] = prefs.food;
  prefs.foods = favFoods({ foods: Object.assign(foods, prefs.foods || {}) }, 1); delete prefs.food;
  return {
    name, age, pronouns, body, style, word, reasons,
    look: look(I.look),
    resist: { style, overt: S.resist.overt, covert: S.resist.covert },
    meters: Object.assign({}, S.meters),
    pain: { tolerance: P.tolerance != null ? c01(P.tolerance) : 0.5, resilience: P.resilience != null ? c01(P.resilience) : 0.5 },
    feelings: { rate: feelings },
    traits: { needy: T.needy != null ? c01(T.needy) : 0.5, playful: T.playful != null ? c01(T.playful) : 0.5,
      appetite: T.appetite != null ? c01(T.appetite) : 0.5, tidy: T.tidy != null ? c01(T.tidy) : 0.5 },
    limits: { consequences, implements: implements_, later, bare: consequences.includes('corner') && L.bare !== false, kisses: KISSES.filter(k => (Array.isArray(L.kisses) ? L.kisses : KISSES).includes(k)) },
    prefs,
  };
}

const pronouns = p => PRONOUNS[p && p.pronouns] || PRONOUNS.they;
// (whether the terms allow it: a consequence, and for a spanking, what it's given with)
// (and for corner time, 'bare': in their terms unless they've taken it out)
// (and 'kiss': which, in a cuddle (KISSES))
function allows(p, consequence, implement) {
  if (consequence === 'kiss') return !Array.isArray(p.limits.kisses) || p.limits.kisses.includes(implement);
  if (!p.limits.consequences.includes(consequence)) return false;
  if (consequence === 'corner' && implement === 'bare') return p.limits.bare !== false;
  return consequence !== 'spanking' || !implement || p.limits.implements.includes(implement);
}
// How much of what they feel goes into squirming and kicking (Thorn's Cast.wriggle, without the height and build Subbi doesn't keep).
function wriggle(p) {
  const tol = p.pain.tolerance, styleK = { overt: 0.1, charm: 0.05, repetition: 0, control: -0.1 }[p.style] || 0;
  return clamp(0.65 - 0.5 * (tol - 0.5) + styleK, 0.15, 1);
}
// ── What your steadiness does, over time (Thorn's Cast.grow, unchanged in its workings) ──
// After discipline seen through with care, with the aftercare done, their trust in you (comfort) grows. It grows more the more ways you
// answered them (reassured them, said why it mattered, asked how they are). Their feelings for you (desire) mend too, more slowly, and
// faster the more they trust you and the more readily they forgive (they start high: js/world.js wears them down). What they took to heart leaves them a little readier to give way (submission). Any resentment they carry holds all
// of it back. Discipline ended by their word, heard and honoured at once, still builds a little trust, but nothing else.
//   Sub.grow(profile, rel, result) → { rel, delta }  (result: js/correction.js's or js/discipline.js's, with `approaches`: how you answered them)
function grow(p, rel, r) {
  const rate = p && p.feelings ? p.feelings.rate : 0;
  const n = new Set(r.approaches || []).size, care = 0.4 + 0.2 * Math.min(3, n), res = c01(rel.resentment), comfort = c01(rel.comfort), word = r.outcome === 'word';
  const delta = {
    comfort: r3((word ? 0.03 : 0.06 * care) * (1 - 0.6 * res)),
    desire: r3(word ? 0 : 0.045 * rate * care * (0.5 + 0.5 * comfort) * (1 - res)),
    submission: r3(word ? 0 : 0.12 * Math.max(0, r.compliance || 0) * (1 - res)),
  };
  const out = Object.assign({}, rel); for (const k in delta) out[k] = r3(c01((rel[k] || 0) + delta[k]));
  return { rel: out, delta };
}
// (where they start with you: their wilfulness is their defiance; they asked for this, so there's some trust already, their feelings for
// you, no resentment, and they come minded to do as they're told, half as much as is in their nature. That fades without correction
// (js/world.js).)
const startRel = p => ({ submission: 0.1, desire: FEELINGS_START, comfort: 0.3, defiance: p.meters.wilfulness, resentment: 0, compliance: r3(0.5 * p.meters.compliance) });

// What the app says about them, in their pronouns (Sub.pn): {they} {them} {their} {theirs} {themself}, capitalised by the first letter
// ({They}…); {theyre} {theyve} {theyll} {theyd}; and the verb after them agreeing: {s} (keep{s}), {es} (go{es}), {is} {was} {has} {does}
// {dont} {isnt} {wasnt} {hasnt}. Anything else in braces is left as it is. The app sets whose they are (Sub.speakOf); before there's anyone,
// it's they.
let speaking = null;
function speakOf(sub) { speaking = sub ? pronouns(sub) : null; }
function pn(text, sub) {
  if (typeof text !== 'string' || text.indexOf('{') < 0) return text;
  const P = sub ? pronouns(sub) : speaking || PRONOUNS.they, one = P.is === 'is';
  const T = { they: P.they, them: P.them, their: P.their, theirs: P.theirs, themself: P.themself,
    theyre: P.they + (one ? '’s' : '’re'), theyve: P.they + (one ? '’s' : '’ve'), theyll: P.they + '’ll', theyd: P.they + '’d',
    s: P.s, es: P.es, is: P.is, was: P.was, has: P.has, does: one ? 'does' : 'do', dont: one ? 'doesn’t' : 'don’t', isnt: one ? 'isn’t' : 'aren’t',
    wasnt: one ? 'wasn’t' : 'weren’t', hasnt: one ? 'hasn’t' : 'haven’t' };
  return text.replace(/\{([A-Za-z]+)\}/g, (m, k) => {
    const lo = k[0].toLowerCase() + k.slice(1), v = T[lo];
    return v == null ? m : k === lo ? v : v[0].toUpperCase() + v.slice(1);
  });
}

const api = { REASONS, STYLES, CONSEQUENCES, IMPLEMENTS, IMPL_LABEL, IMPL_NAME, LATER, KISSES, DEFAULT_LIMITS, FEELINGS, FEELINGS_START, FOODS, DISHES, MEAL_KINDS, dish, favFoods, PASTIMES, APPROACHES, PRONOUNS, LOOK, LOOK_STYLES, look,
  create, pronouns, speakOf, pn, allows, wriggle, grow, startRel };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Sub = api;
})(typeof window !== 'undefined' ? window : globalThis);
