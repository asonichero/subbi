// Subbi: bratting. Brat pressure builds from what the sub is short of (above all structure, then attention and fun, then food and sleep),
// with their defiance and resentment on top, and their submission and trust holding it down. Past a threshold they start to act up, in
// whichever way their style and the cause lean to:
//
//   sass: back-talk, mostly from defiance. (A breach, if the rules include no back-talk.)
//   deliberate: breaking a rule in front of you, on purpose, to see if you'll hold the line. From low structure and attention together.
//   mischief: mess, raiding the snacks, hiding your things, moving the furniture. From boredom.
//   sulk: withdrawal: one-word answers, refusing care and play. From resentment, or from being left alone too long.
//
// Sass and deliberate rule-breaking are aimed at you, so they only happen while you're there. Mischief and sulking happen either way.
// Handled the right way, an act brings the pressure down: firmness for sass and testing, play for boredom, attention for a sulk. Handled the
// wrong way, it doesn't, and punishing a sulk that comes from neglect is resented.
//
// Bratting in fun is something else: a sub who trusts you, minds you and loves you, cheeky to be caught (js/world.js's playful). It's after
// your answer, so firmness is what it wants, and playing along nearly as much; ignoring it is a let-down. Brat.PLAYFUL.
//
//   Brat.pressure(needs, rel, profile) · Brat.THRESHOLD · Brat.rate(pressure) (acts per hour) · Brat.weights(needs, rel, profile, present)
//   · Brat.choose(rng, needs, rel, profile, present) · Brat.MISCHIEF · Brat.handle(kind, response, playful?) → { needs, rel, ends, right, urge? }
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const KINDS = ['sass', 'deliberate', 'mischief', 'sulk'];
const THRESHOLD = 0.5, GRUBBY = 0.25;
function pressure(N, R, p) {
  const deficit = 0.45 * (1 - N.structure) + 0.3 * (1 - N.attention) + 0.25 * (1 - N.fun) + 0.15 * (1 - Math.min(N.fed, N.rest));
  const grubby = 0.12 * Math.max(0, GRUBBY - N.clean) / GRUBBY;      // (left grubby: it wears on them, a little)
  return clamp(deficit + grubby + 0.35 * R.defiance + 0.35 * R.resentment - 0.3 * R.submission - 0.2 * R.comfort + 0.15 * (p.meters.wilfulness - 0.4), 0, 1.2);
}
// (acts an hour: none below the threshold, then rising to about one an hour at the top)
const rate = P => (P <= THRESHOLD ? 0 : 1.4 * (P - THRESHOLD) / (1.2 - THRESHOLD));
function weights(N, R, p, present) {
  const S = (root.Sub || require('./sub.js')).STYLES[p.style].brat;
  const w = {
    sass: present ? S.sass * (0.3 + R.defiance + 0.5 * (1 - N.structure)) : 0,
    deliberate: present ? S.deliberate * (2 * (1 - N.structure) * (1 - N.attention) + 0.3 * R.defiance) : 0,
    mischief: S.mischief * (1.5 * (1 - N.fun) + 0.3 * (1 - N.structure)),
    sulk: S.sulk * (1.5 * R.resentment + 2 * Math.max(0, 0.4 - N.attention)),
  };
  return w;
}
const choose = (rng, N, R, p, present) => { const w = weights(N, R, p, present); return rng.weighted(KINDS.map(k => [k, w[k]])); };
// What mischief there is. mess: the room; raid: the snacks (a treat without asking, if that's a rule); hide: one of your things;
// rearrange: the furniture.
const MISCHIEF = {
  mess: { weight: 1.2, needs: { fun: 0.06 }, mess: 0.3 },
  raid: { weight: 1, needs: { fed: 0.12, fun: 0.06 }, rule: 'treats' },
  hide: { weight: 0.6, needs: { fun: 0.1 }, hides: true },
  rearrange: { weight: 0.5, needs: { fun: 0.08 }, mess: 0.1 },
};
// How each kind takes each way of handling it: the needs and the relationship, and whether the act's over (a sulk ends when it's met with
// attention). responses: firm (a warning or a consequence), attention (talking it through, closeness), play, ignore.
const HANDLE = {
  sass: { right: 'firm',
    firm: { rel: { defiance: -0.03 }, needs: { structure: 0.06 } },
    attention: { rel: { defiance: 0.01 }, needs: { attention: 0.08 } },
    play: { rel: { defiance: 0.02 }, needs: { fun: 0.05 } },
    ignore: { rel: { defiance: 0.03 }, needs: { structure: -0.04 } } },
  deliberate: { right: 'firm',
    firm: { rel: { defiance: -0.04 }, needs: { structure: 0.1, attention: 0.05 } },
    attention: { rel: { defiance: 0.02 }, needs: { attention: 0.1, structure: -0.05 } },
    play: { rel: { defiance: 0.03 }, needs: { structure: -0.05, fun: 0.05 } },
    ignore: { rel: { defiance: 0.05 }, needs: { structure: -0.12 } } },
  mischief: { right: 'play',
    firm: { rel: { resentment: 0.01 }, needs: { structure: 0.05 } },
    attention: { rel: {}, needs: { attention: 0.08 } },
    play: { rel: { defiance: -0.01 }, needs: { fun: 0.25, attention: 0.05 } },
    ignore: { rel: {}, needs: { structure: -0.03 } } },
  sulk: { right: 'attention',
    firm: { rel: { resentment: 0.06, comfort: -0.03 }, needs: {} },
    attention: { rel: { resentment: -0.05, comfort: 0.02 }, needs: { attention: 0.2 }, ends: true },
    play: { rel: { resentment: -0.02 }, needs: { fun: 0.1 } },
    ignore: { rel: { resentment: 0.04 }, needs: { attention: -0.05 } } },
};
// (in fun: whatever the kind, firmness is what they were after; playing along, nearly; attention's nice, but not it; ignored, a let-down.
// urge: what it does to how much they want to, after)
const PLAYFUL = {
  firm: { needs: { structure: 0.05, attention: 0.08, fun: 0.05 }, rel: { desire: 0.01, comfort: 0.01 }, right: true, urge: -0.5 },
  play: { needs: { fun: 0.12, attention: 0.08 }, rel: { desire: 0.01 }, right: true, urge: -0.4 },
  attention: { needs: { attention: 0.1 }, rel: {}, right: false, urge: -0.15 },
  ignore: { needs: { attention: -0.05, fun: -0.03 }, rel: {}, right: false, urge: 0 },
  // (later: you'll answer for it, and they know it's coming: a little now, and the rest when you do. Owed a day; let lapse, a let-down.)
  later: { needs: { structure: 0.02, attention: 0.04 }, rel: {}, right: true, urge: -0.15 },
};
function handle(kind, response, playful) {
  if (playful) { const E = PLAYFUL[response]; if (!E) throw new Error(`Can’t handle it by ${response}`); return { needs: Object.assign({}, E.needs), rel: Object.assign({}, E.rel), ends: true, right: E.right, urge: E.urge }; }
  const H = HANDLE[kind], E = H && H[response]; if (!E) throw new Error(`Can’t handle ${kind} by ${response}`);
  return { needs: Object.assign({}, E.needs), rel: Object.assign({}, E.rel), ends: !!E.ends || response !== 'ignore' && kind !== 'sulk', right: H.right === response };
}

const api = { KINDS, THRESHOLD, MISCHIEF, HANDLE, PLAYFUL, pressure, rate, weights, choose, handle };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Brat = api;
})(typeof window !== 'undefined' ? window : globalThis);
