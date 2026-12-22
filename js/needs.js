// Subbi: the sub's needs. Each runs from 0 (nothing left) to 1 (satisfied) and drains in real time, more or less quickly as their traits
// have it (js/sub.js: needy, playful, appetite). Care puts them back.
//
//   fed, rest, clean: the classic Tamagotchi meters. Meals, sleep, a bath.
//   attention: time with you, praise, closeness. Drains fastest while you're away, slowly while you're there.
//   structure: rules kept, and breaches dealt with consistently (js/rules.js, js/discipline.js). When it runs low, bratting starts.
//   fun: play and new things. Boredom feeds mischief.
//
//   At something of their own (the telly, a game, a book), they get a little fun back, more at their favourite, though never all of it: only
//   playing with you tops it right up. Grounded, with only books, it still runs down, if more slowly.
//
//   Out at work (and so are you), attention drains at about a third of the rate, fun at half; lunch there keeps hunger down, and a working
//   day's routine slows structure's drain a little.
//
//   Needs.create() · Needs.drain(N, profile, hours, { asleep, present, out, grounded, amused: false | true | 'fav' }) · Needs.CARE
//   · Needs.effect(action, sinceLast, opts)
//   · Needs.apply(N, delta, k?) · Needs.low(N, below?) · Needs.mood(N)
(function (root) {
'use strict';
const NEEDS = ['fed', 'rest', 'clean', 'attention', 'structure', 'fun'];
const LABELS = { fed: 'Fed', rest: 'Rested', clean: 'Clean', attention: 'Attention', structure: 'Structure', fun: 'Fun' };
// Per hour, awake and asleep, before traits. Rest is negative asleep: it comes back. (Fed lasts about four or five hours above half; a
// day awake leaves rest at about a third, and a night's sleep puts it back. Awake, the world sets rest's rate by their own day (ctx.restRate:
// js/world.js's restRate), so the length of their day doesn't wear them out before it's over.) Structure falls by about a quarter a day with nothing kept or
// enforced: a day of rules kept holds it steady.)
const DRAIN = {
  fed: { awake: 0.11, asleep: 0.03, trait: 'appetite' },
  rest: { awake: 0.045, asleep: -0.15 },
  clean: { awake: 0.035, asleep: 0.012 },
  attention: { awake: 0.07, asleep: 0, trait: 'needy' },
  structure: { awake: 0.015, asleep: 0.005 },
  fun: { awake: 0.06, asleep: 0, trait: 'playful' },
};
const PRESENT = { attention: 0.3 };            // (with you there, attention drains at this share)
const OUT = { attention: 0.35, fun: 0.5, fed: 0.4, structure: 0.7 };   // (out at work, as you are: busy, with people about, lunch there, and a working day's routine)
const WORKING = { attention: 0.35, fun: 0.5, structure: 0.7 };   // (working from home: busy, and a working day's routine, but lunch is theirs to make)
const GROUNDED = { fun: 1.6 };                 // (privileges lost: no telly, no games; boredom comes faster)
const AMUSED = { fun: -0.4 }, FAVOURITE = { fun: -1 }, AMUSED_CAP = 0.65;   // (at something of their own: fun comes back, a little, up to so far)
const AMUSED_GROUNDED = { fun: 0.5 };         // (grounded, at a book: boredom comes slower, but it comes)
const clamp01 = x => Math.max(0, Math.min(1, x));
const traitK = x => 0.6 + 0.8 * (x == null ? 0.5 : x);      // (a trait of 0 drains at 0.6 times the rate, 1 at 1.4 times)

const create = v => { const N = {}; for (const k of NEEDS) N[k] = v && v[k] != null ? clamp01(v[k]) : 0.8; return N; };
function drain(N, p, hours, ctx) {
  const c = ctx || {}, tr = (p && p.traits) || {};
  for (const k of NEEDS) {
    const D = DRAIN[k]; let r = c.asleep ? D.asleep : k === 'rest' && c.restRate != null ? c.restRate : D.awake;
    if (r > 0 && D.trait) r *= traitK(tr[D.trait]);
    if (!c.asleep && c.out && OUT[k] != null) r *= OUT[k];
    else if (!c.asleep && c.working && WORKING[k] != null) r *= WORKING[k];
    else if (!c.asleep && c.present && PRESENT[k] != null) r *= PRESENT[k];
    if (c.grounded && GROUNDED[k]) r *= GROUNDED[k];
    if (c.amused && AMUSED[k] != null) r *= c.grounded ? AMUSED_GROUNDED[k] : c.amused === 'fav' ? FAVOURITE[k] : AMUSED[k];
    const v = N[k] - r * hours;
    N[k] = clamp01(c.amused && r < 0 && !c.asleep ? Math.max(N[k], Math.min(AMUSED_CAP, v)) : v);
  }
  return N;
}
// Care: what each thing you do gives, at full effect, and how soon after the last time it gives that again (tau, hours: within it, it gives
// less: praise every five minutes is hollow, and a second meal straight after the first isn't wanted).
const CARE = {
  meal: { label: 'Make a meal', gives: { fed: 0.55, attention: 0.05 }, tau: 3 },
  snack: { label: 'A snack', gives: { fed: 0.2, fun: 0.02 }, tau: 1 },
  treat: { label: 'A treat', gives: { fed: 0.08, fun: 0.1, attention: 0.04 }, tau: 4 },
  bath: { label: 'Run a bath', gives: { clean: 0.85, attention: 0.08, rest: 0.03 }, tau: 8 },
  talk: { label: 'Talk', gives: { attention: 0.18 }, tau: 0.5 },
  praise: { label: 'Praise', gives: { attention: 0.1, structure: 0.03 }, tau: 1.5 },
  cuddle: { label: 'Cuddle', gives: { attention: 0.25, rest: 0.02 }, tau: 0.4 },
  play: { label: 'Play', gives: { fun: 0.35, attention: 0.1, rest: -0.02 }, tau: 1 },
  tidy: { label: 'Tidy up together', gives: { structure: 0.05, attention: 0.06 }, tau: 4 },
  water: { label: 'A glass of water', gives: { attention: 0.02 }, tau: 0.5 },
};
// (how much of it this gives, 0.2–1: the sooner after the last, the less)
function effect(action, sinceLastHours) {
  const C = CARE[action]; if (!C) return 0;
  if (!(sinceLastHours < Infinity)) return 1;
  return Math.max(0.2, 1 - Math.exp(-sinceLastHours / C.tau));
}
function apply(N, delta, k) { const f = k == null ? 1 : k; for (const n in delta) if (n in N) N[n] = clamp01(N[n] + delta[n] * f); return N; }
const low = (N, below) => NEEDS.filter(k => N[k] < (below == null ? 0.3 : below)).sort((a, b) => N[a] - N[b]);
// (how they are, overall, for the sprite's face: the lowest need counts most)
const mood = N => { const v = NEEDS.map(k => N[k]); const lo = Math.min(...v), avg = v.reduce((a, b) => a + b, 0) / v.length; return 0.6 * lo + 0.4 * avg; };

const api = { NEEDS, LABELS, DRAIN, OUT, AMUSED_CAP, CARE, create, drain, effect, apply, low, mood };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Needs = api;
})(typeof window !== 'undefined' ? window : globalThis);
