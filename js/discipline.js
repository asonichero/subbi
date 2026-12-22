// Subbi: consequences, and whether they fit. A breach has a severity: the rule's, raised if it was on purpose or keeps happening, and lowered
// if they owned up. A consequence has a weight. A spanking's weight comes from how it went (js/correction.js's result). Where the weight
// fits the severity, it builds compliance and restores structure. Too harsh, and it's resented. Too light, and structure isn't restored. Given
// for nothing, and it's unfair: resented more, and trust drops. Letting a breach you know about slide teaches the rule doesn't matter.
//
// The terms set which consequences (and which implements) the sub has agreed to (js/sub.js). Nothing outside them can be given.
// Aftercare follows every consequence but a warning (which needs none). Its gains are Thorn's (Sub.grow), scaled by how much there was to
// come back from.
//
//   Discipline.WEIGHT · Discipline.weight(kind, opts) · Discipline.severity(breach, rule, history) · Discipline.fit(weight, severity)
//   · Discipline.effects(verdict, severity, diff) · Discipline.excuse(breach) · Discipline.spanking(result) · Discipline.aftercare(profile, rel, info)
//   · Discipline.defyChance(rel, kind) · Discipline.DETAILS
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r3 = x => Math.round(x * 1000) / 1000;
const LABELS = { warning: 'A warning', lines: 'Lines', corner: 'Corner time', earlyBed: 'An early night', privileges: 'Privileges lost', spanking: 'A spanking' };
// (the options each takes, and their range)
const DETAILS = {
  lines: { count: [10, 50, 20] },
  corner: { minutes: [5, 20, 10] },
  privileges: { hours: [12, 48, 24] },
  earlyBed: { hours: [1, 2, 1] },
  // (the paddle and the belt are counted, a stroke at a time: how many)
  spanking: { strokes: [4, 30, 12] },
};
const WEIGHT = { warning: 0.5, lines: 1.0, corner: 1.3, earlyBed: 1.6, privileges: 2.0, spanking: 2.6 };
const span = (v, [a, b]) => clamp((v - a) / (b - a), 0, 1);
function weight(kind, o) {
  o = o || {};
  switch (kind) {
    case 'lines': return 0.8 + 0.4 * span(o.count == null ? 20 : o.count, DETAILS.lines.count);
    // (bare in the corner: a little more)
    case 'corner': return 1.0 + 0.6 * span(o.minutes == null ? 10 : o.minutes, DETAILS.corner.minutes) + (o.bare ? 0.2 : 0);
    case 'privileges': return 1.6 + 0.8 * span(o.hours == null ? 24 : o.hours, DETAILS.privileges.hours);
    case 'earlyBed': return 1.4 + 0.4 * span(o.hours == null ? 1 : o.hours, DETAILS.earlyBed.hours);
    // (before it's given: as it's likely to go. The paddle and the belt are counted: a dozen at Firm takes most to the edge)
    case 'spanking': return o.result ? spanking(o.result) : o.strokes && IMPL[o.implement] >= 0.5 ? spanking({ implements: [o.implement], peak: o.strokes / 12, hits: o.strokes }) : WEIGHT.spanking;
    default: return WEIGHT[kind] || 0;
  }
}
// (a spanking's weight, from how it went: what it was given with, and how far it took them)
const IMPL = { hand: 0, spoon: 0.25, hairbrush: 0.3, paddle: 0.5, belt: 0.5 };
function spanking(res) {
  const imp = Math.max(0, ...(res.implements || ['hand']).map(k => IMPL[k] || 0)), pk = res.peak || 0;
  return 1.6 + imp + 0.9 * Math.min(1, pk) + 0.4 * Math.max(0, pk - 1) + (res.hits > 0 ? 0 : -1);
}
// How serious a breach is: on purpose, more; in fun (cheek, to be caught), less than by accident. history: { repeats (the same rule broken in the last week,
// before this one), again ({ weight } of what it was dealt with, if that was within a day before this one) }.
function severity(b, rule, history) {
  if (!b) return 0;
  const Rules = root.Rules || require('./rules.js');
  let s = rule ? Rules.severity(rule) : (b.severity || 1);
  // (in fun, to be caught: less than the rule broken in earnest, and it doesn't build up)
  if (b.playful) return Math.max(0.5, s - 0.3);
  if (b.deliberate) s += 0.6;
  s += Math.min(0.6, 0.2 * ((history && history.repeats) || 0));
  // (again, within a day of being dealt with for it: what they were given didn't hold, so it's more serious, and at least a step past that)
  const A = history && history.again;
  if (A) s = Math.max(s + AGAIN.more, (A.weight || 0) + AGAIN.step);
  // (done, but late: they saw it through past its time, which is most of the way to keeping it)
  if (b.late) s -= 0.4;
  // (partly your doing: they paged you for it, and you didn't answer)
  if (b.light) s -= 0.5;
  if (b.how === 'confessed') s -= 0.5;
  else if (b.ownedAsked) s -= 0.3;      // (owned up when you asked if there was anything to tell you)
  return Math.max(0.5, s);
}
const AGAIN = { hours: 24, more: 0.6, step: 0.5 };
// Whether it fits: within 0.7 either way is fair.
function fit(w, sev) {
  if (!(sev > 0)) return { verdict: 'unwarranted', diff: w };
  const diff = w - sev;
  return { verdict: diff > 0.7 ? 'harsh' : diff < -0.7 ? 'lenient' : 'fair', diff: r3(diff) };
}
// What it does to their needs and to the relationship, given the verdict.
function effects(verdict, sev, diff) {
  switch (verdict) {
    case 'fair': return { needs: { structure: 0.12 + 0.04 * sev }, rel: { defiance: -0.03, compliance: 0.04, submission: 0.01 } };
    case 'lenient': return { needs: { structure: 0.05 }, rel: { defiance: 0.01 } };
    case 'harsh': { const x = diff - 0.7; return { needs: { structure: 0.1 }, rel: { resentment: r3(0.06 * x), comfort: r3(-0.02 * x), desire: r3(-0.02 * x), compliance: 0.02 } }; }
    case 'unwarranted': return { needs: { structure: -0.02 }, rel: { resentment: 0.15, comfort: -0.06, desire: -0.06 }, unfair: true };
  }
  return { needs: {}, rel: {} };
}
// Letting a breach you know about go: less harm if they owned up to it.
const excuse = b => (b.how === 'confessed' || b.ownedAsked ? { needs: { structure: -0.03 }, rel: { comfort: 0.01 } } : { needs: { structure: -0.08 }, rel: { defiance: 0.03 } });
// The chance they don't take it: walking out of the corner, refusing the lines. (A spanking's handled in the scene itself; a warning can't be refused.)
const defyChance = (R, kind) => (kind === 'warning' || kind === 'spanking' ? 0 : clamp(0.45 * R.defiance + 0.4 * R.resentment - 0.4 * R.submission - 0.2 * R.comfort, 0, 0.6));
// After a spanking, what was broken stays partly broken, and what was resented is carried.
const afterSpanking = res => ({ rel: { defiance: r3(-0.25 * Math.max(0, res.defiance.from - res.defiance.to)), resentment: r3(0.5 * (res.resentment || 0)), compliance: r3(0.5 * (res.compliance || 0)) } });
// Aftercare: Thorn's gains (Sub.grow), scaled by how much there was to come back from, squared (lines, a little; a spanking's the whole of
// it). You answer them one way (Subbi: Thorn lets you try all three). The way they most need (their hidden `approach`) counts as fully as all
// three did in Thorn, adds a little more, and you find it out; any other counts as one. So it can take a few times to learn what works.
// Afterwards, for a few minutes, a meal together or a cuddle (js/world.js care) gives more than it would: eating with you, sitting with you.
const TOGETHER = { minutes: 5, meal: { fed: 0.4, attention: 0.08 }, cuddle: { attention: 0.15, fun: 0.1 } };
// After a spanking, before its aftercare, you can add to it (Subbi; the effects are fairy-shoe's, github.com/asonichero/fairy-shoe, js/rules.js
// AFTERCARE_EFFECT, in Subbi's terms: its Composure, whether a lesson lands and lasts, is compliance and structure; Valued, trust that a
// correction comes from care, is comfort). Lines: careful, attentive work; the lesson settles, no downside. Corner time: quiet minutes facing
// the wall; it settles too, but if they don't feel cared for (comfort 0.35 or less) it stings, and they resent it. Privileges lost, the same.
// Straight to bed, near their bedtime: a little. None of it changes whether the spanking fitted what they did.
const FOLLOW = {
  lines: { rel: { compliance: 0.04 }, needs: { structure: 0.06 } },
  corner: { rel: { compliance: 0.04 }, needs: { structure: 0.03 }, stings: { resentment: 0.04 } },
  privileges: { rel: { compliance: 0.03 }, needs: { structure: 0.04 }, stings: { resentment: 0.03 } },
  bed: { rel: { compliance: 0.02 }, needs: { structure: 0.03 } },
};
const follow = (kind, rel) => {
  const F = FOLLOW[kind]; if (!F) return { rel: {}, needs: {} };
  return { rel: Object.assign({}, F.rel, F.stings && (rel.comfort || 0) <= 0.35 ? F.stings : {}), needs: Object.assign({}, F.needs), stings: !!(F.stings && (rel.comfort || 0) <= 0.35) };
};
function aftercare(p, rel, info) {
  const S = root.Sub || require('./sub.js');
  const k = clamp(Math.pow((info.weight || WEIGHT.spanking) / WEIGHT.spanking, 2), 0.1, 1);
  const met = (info.approaches || []).includes(p.prefs.approach);
  const g = S.grow(p, rel, { outcome: info.outcome, compliance: info.compliance || 0, approaches: met ? S.APPROACHES : (info.approaches || []).slice(0, 1) });
  // (and harder to add to the more there is: trust and feelings build over weeks, not days)
  const out = Object.assign({}, rel), delta = {};
  for (const key in g.delta) { delta[key] = r3(g.delta[key] * k * (1 - 0.7 * (rel[key] || 0))); out[key] = r3(clamp((rel[key] || 0) + delta[key], 0, 1)); }
  if (met) { delta.comfort = r3(delta.comfort + 0.02 * k); out.comfort = r3(clamp(out.comfort + 0.02 * k, 0, 1)); }
  return { rel: out, delta, learned: met ? { approach: p.prefs.approach } : null };
}

const api = { LABELS, DETAILS, WEIGHT, IMPL, TOGETHER, AGAIN, FOLLOW, follow, weight, spanking, severity, fit, effects, excuse, defyChance, afterSpanking, aftercare };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Discipline = api;
})(typeof window !== 'undefined' ? window : globalThis);
