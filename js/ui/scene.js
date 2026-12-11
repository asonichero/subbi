// Subbi: a spanking, close up, from above. You're on the sofa; your lap is what we look down on, your thighs side by side and your knees
// toward the top, and they're across it: their head down on the cushion to your left, their legs along the cushion to your right, their seat
// over your lap. Your left hand rests on the small of their back. Your right hand (or the hairbrush in it) hovers over them, its shadow on
// them: it rises, waits, comes down and lands, as js/correction.js's swing goes. Their clothes as they are (up, or lowered and bunched at the
// knees; a skirt turned up over their back), the marks where they've landed, the kicking as they fight it and the stillness when the fight's
// gone, a hand back over their seat and the wrist held at the small of their back, their head turned to look back at you. Their face, which
// we can't see from here, is the portrait beside it (js/ui/spank.js). No sexual content: a seat, marks, and a person's reactions.
//
//   SceneView.frame(look, body, s) → { w, h, data, contact } (pure) · SceneView.create(canvas, { look, body }) → { draw(s) }
//   s: { t, swing: { phase, t, side } | null, area, implement, soothe, clothes, marks, squirm, fight, covering, pinned, glancing, hits }
(function (root) {
'use strict';
const Pix = root.Pix || require('./pix.js');
const W = 192, H = 160, A = 80;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const TIMES = { lift: 0.42, hold: 0.14, strike: 0.1, contact: 0.24, back: 0.4 };

// ── Materials (z: what's over what) ──
const ID = { shadeLine: 42, floor: 1, plank: 2, sofa: 3, seam: 4, sofaFront: 5, sofaBack: 6, backTop: 7, yourLeg: 8, yourLegD: 9, yourShoe: 10, yourShirt: 11, belt: 12, buckle: 13,
  hairSpread: 14, armFar: 15, sleeveFar: 16, skinFeet: 17, skin: 18, lowerLeg: 19, legCover: 20, hi: 21, cleft: 22, under: 23, underHi: 24, bottoms: 25, bottomsHi: 26,
  fold: 27, bunch: 28, bunchU: 29, top: 30, topFold: 31, skirtUp: 32, arm: 33, sleeve: 34, head: 35, hair: 36, hairHi: 37, faceSkin: 38, eye: 39, yourHandL: 40, yourSleeveL: 41 };
const mcache = new Map();
function mats(L) {
  const key = [L.skin, L.hair, L.top, L.bottoms, L.under, L.eyes].join();
  if (mcache.has(key)) return mcache.get(key);
  const M = [], sk = Pix.mulRamp(L.skin, { o: [0.46, 0.33, 0.37] }), skD = Pix.mulRamp(Pix.hex(sk.d)), mark = '#e0485a';
  const hr = Pix.ramp(L.hair, { light: 0.3 }), top = Pix.ramp(L.top), bot = Pix.ramp(L.bottoms), und = Pix.ramp(L.under || '#ece6ee', { light: 0.5 });
  const lightOf = R => ({ o: R.o, d: R.b, b: R.l, l: R.l });
  M[ID.floor] = Pix.mat('#b07a50', { z: 0.1, outline: false, shade: 0 }); M[ID.plank] = Pix.mat('#8a5a3a', { flat: true });
  M[ID.sofa] = Pix.mat('#6a8a5e', { z: 0.4, outline: false, shade: 0 }); M[ID.seam] = Pix.mat('#4e6a46', { flat: true }); M[ID.sofaFront] = Pix.mat('#58764e', { z: 0.45 });
  M[ID.sofaBack] = Pix.mat('#5e7e54', { z: 0.5 }); M[ID.backTop] = Pix.mat('#7e9e70', { z: 0.55, outline: false, shade: 0 });
  M[ID.yourLeg] = Pix.mat('#5a5664', { z: 1, shade: 2 }); M[ID.yourLegD] = Pix.mat('#4a4654', { z: 0.9, shade: 2 }); M[ID.yourShoe] = Pix.mat('#2e2830', { z: 0.8 });
  M[ID.yourShirt] = Pix.mat('#6a7a9a', { z: 1.2, shade: 2 }); M[ID.belt] = Pix.mat('#3a2c28', { z: 1.3 }); M[ID.buckle] = Pix.mat('#c8a860', { z: 1.4 });
  M[ID.hairSpread] = Pix.mat(Pix.ramp(Pix.hex(hr.d)), { z: 2 });
  M[ID.armFar] = Pix.mat(skD, { z: 2.5 }); M[ID.sleeveFar] = Pix.mat(Pix.ramp(Pix.hex(top.d)), { z: 2.6 });
  M[ID.skinFeet] = Pix.mat(sk, { z: 3 });
  M[ID.lowerLeg] = Pix.mat(sk, { z: 3.5, shade: 2 }); M[ID.legCover] = Pix.mat(bot, { z: 3.6, shade: 2 });
  M[ID.skin] = Pix.mat(sk, { z: 4, shade: 2, tint: mark });
  M[ID.hi] = Pix.mat(lightOf(sk), { z: 4.05, outline: false, shade: 0, tint: mark });
  M[ID.shadeLine] = Pix.mat({ o: sk.o, d: sk.d, b: sk.d, l: sk.d }, { z: 4.06, outline: false, shade: 0, tint: mark });
  M[ID.cleft] = Pix.mat({ o: sk.o, d: sk.o, b: Pix.mix(sk.d, sk.o, 0.45), l: sk.d }, { flat: true });
  M[ID.under] = Pix.mat(und, { z: 5, shade: 2 }); M[ID.underHi] = Pix.mat(lightOf(und), { z: 5.05, outline: false, shade: 0 });
  M[ID.bottoms] = Pix.mat(bot, { z: 6, shade: 2 }); M[ID.bottomsHi] = Pix.mat(lightOf(bot), { z: 6.05, outline: false, shade: 0 });
  M[ID.fold] = Pix.mat({ o: bot.o, d: bot.d, b: bot.d, l: bot.d }, { flat: true });
  M[ID.bunch] = Pix.mat(bot, { z: 7, shade: 1 }); M[ID.bunchU] = Pix.mat(und, { z: 6.8, shade: 1 });
  M[ID.top] = Pix.mat(top, { z: 8, shade: 2 }); M[ID.topFold] = Pix.mat({ o: top.o, d: top.d, b: top.d, l: top.d }, { flat: true });
  M[ID.skirtUp] = Pix.mat(bot, { z: 8.5, shade: 1 });
  M[ID.arm] = Pix.mat(sk, { z: 9, shade: 1 }); M[ID.sleeve] = Pix.mat(top, { z: 9.5, shade: 1 });
  M[ID.head] = Pix.mat(sk, { z: 10 }); M[ID.hair] = Pix.mat(hr, { z: 11, shade: 2 }); M[ID.hairHi] = Pix.mat(lightOf(hr), { z: 11.05, outline: false, shade: 0 });
  M[ID.faceSkin] = Pix.mat(sk, { z: 11.5, shade: 1 });
  const ec = Pix.mix(Pix.rgb(L.eyes || '#4a3020'), [20, 10, 14], 0.5); M[ID.eye] = Pix.mat({ o: ec, d: ec, b: ec, l: ec }, { flat: true });
  M[ID.yourHandL] = Pix.mat('#d9a982', { z: 12, shade: 1 }); M[ID.yourSleeveL] = Pix.mat('#6a7a9a', { z: 11.8, shade: 1 });
  mcache.set(key, M); if (mcache.size > 8) mcache.delete(mcache.keys().next().value);
  return M;
}
// (your right hand, drawn on its own over the rest)
const HID = { sleeve: 1, cuff: 2, skin: 3, f1: 4, f2: 5, f3: 6, f4: 7, thumb: 8, wood: 9, woodHi: 10, bristle: 11, fist: 12 };
const HM = [];
HM[HID.sleeve] = Pix.mat('#6a7a9a', { z: 1, shade: 2 }); HM[HID.cuff] = Pix.mat('#5a6a8a', { z: 1.5 }); HM[HID.skin] = Pix.mat('#d9a982', { z: 2, shade: 1 });
HM[HID.f1] = Pix.mat('#d9a982', { z: 2.6 }); HM[HID.f2] = Pix.mat('#d9a982', { z: 2.4 }); HM[HID.f3] = Pix.mat('#d9a982', { z: 2.7 }); HM[HID.f4] = Pix.mat('#d9a982', { z: 2.5 });
HM[HID.thumb] = Pix.mat('#d9a982', { z: 2.8 }); HM[HID.fist] = Pix.mat('#d9a982', { z: 3.2, shade: 1 });
HM[HID.wood] = Pix.mat('#a8744a', { z: 3, shade: 1 });
HM[HID.woodHi] = Pix.mat({ o: Pix.rgb('#5a3a22'), d: Pix.rgb('#a8744a'), b: Pix.rgb('#c89060'), l: Pix.rgb('#c89060') }, { z: 3.05, outline: false, shade: 0 });
HM[HID.bristle] = Pix.mat({ o: [58, 42, 40], d: [58, 42, 40], b: [58, 42, 40], l: [58, 42, 40] }, { flat: true });

// ── A shape the buffer doesn't have: an ellipse turned to point along (ux, uy) ──
function rot(P, cx, cy, a, b, ux, uy, id, o) {
  const r = Math.max(a, b) + 1;
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
    if ((u * u) / (a * a) + (v * v) / (b * b) <= 1) P.px(x, y, id, o);
  }
}

// ── A frame ──
function frame(look, body, s) {
  const L = Object.assign({ skin: '#eec1a0', hair: '#6e4a30', hairStyle: 'long', eyes: '#4a3020', top: '#5a8ac8', bottoms: '#3d4a73', topStyle: 'tee', bottomsStyle: 'trousers', under: '#ece6ee' }, look || {});
  const P = Pix.buffer(W, H), m = body === 'm', t = s.t || 0;
  const sq = clamp(s.squirm || 0, 0, 1), fight = clamp(s.fight == null ? 1 : s.fight, 0, 1), C = s.clothes || { top: 'down', bottoms: 'up', under: 'up' };
  // (the wriggle: side to side, which from up here is up and down the screen; a jolt as a smack lands)
  const wig = Math.round(Math.sin(t * 9.7) * 1.6 * sq * (0.4 + 0.6 * fight)), jolt = s.swing && s.swing.phase === 'contact' && s.swing.t < 0.08 ? 1 : 0;
  const a = A + wig;
  room(P);
  lap(P);
  // ── them: from the head on the left to their feet on the right ──
  const B = m ? { sh: 22, waist: 18, hip: 19.5, crx: 21.5, cry: 12.2, thigh: 11.6 } : { sh: 20, waist: 15.5, hip: 21, crx: 23, cry: 13, thigh: 12 };
  const kick = ph => sq * (0.5 + 0.5 * Math.sin(t * 6.1 + ph)) * (0.25 + 0.75 * fight);
  const kR = kick(0), kL = kick(2.4);
  const nearArm = s.covering ? 'cover' : s.pinned ? 'pinned' : 'head';
  // the far (lower) arm, folded up under their head
  arm(P, [32, a + B.sh - 4], [12, a + 30], [2, a + 13], ID.armFar, ID.sleeveFar, L);
  // the lower legs: from the knees at x 172, kicking up toward us (shorter, the feet bigger and nearer the seat)
  const trousers = L.bottomsStyle === 'trousers';
  for (const [side, k] of [[-1, kR], [1, kL]]) {
    const ky = a + side * 7.8, ank = [lerp(206, 182, k), ky + side * lerp(1, 4, k)], fr = lerp(5.6, 7.8, k);
    P.capsule(171, ky, ank[0], ank[1], 8 + k, 5.2 + k, trousers ? ID.legCover : ID.lowerLeg);
    P.ellipse(ank[0] + lerp(6, 2, k), ank[1], fr, fr * 0.86, ID.skinFeet);
    if (trousers) P.ellipse(ank[0] - 1, ank[1], 5.8 + k, 5.8 + k, ID.legCover);
  }
  // body: neck, torso, hips, thighs, seat
  P.capsule(30, a, 66, a, B.sh, B.waist, ID.skin);
  P.capsule(66, a, 82, a, B.waist, B.hip, ID.skin);
  for (const side of [-1, 1]) P.capsule(124, a + side * 9.6, 173, a + side * 7.8, B.thigh, 8.6, ID.skin);
  for (const side of [-1, 1]) P.ellipse(100 - jolt, a + side * 10.4, B.crx - jolt, B.cry + jolt * 0.5, ID.skin);
  P.capsule(20, a, 32, a, 6.2, 7.4, ID.skin);
  // the rounding of them: a light high on each cheek; the upper cheek in shade where it turns down into the line between, the lower one
  // catching the light there; the line itself, deeper toward the legs; the creases where they meet the thighs
  for (const side of [-1, 1]) P.ellipse(93, a + side * 10.4 - 4, 11, 5, ID.hi, { over: [ID.skin] });
  for (let x = 86; x < 124; x++) { P.px(x, a - 1, ID.shadeLine, { over: [ID.skin, ID.hi] }); if (x > 94) P.px(x, a - 2, ID.shadeLine, { over: [ID.skin, ID.hi] }); if (x > 90) P.px(x, a + 1, ID.hi, { over: [ID.skin] }); }
  P.line(84, a, 123, a, ID.cleft, { over: [ID.skin, ID.hi, ID.shadeLine] });
  for (const side of [-1, 1]) for (let k = 0; k <= 9; k++) P.px(Math.round(121 + Math.sin(k / 9 * Math.PI) * 3), Math.round(a + side * (2 + k * 2)), ID.cleft, { over: [ID.skin, ID.hi] });
  // marks, on what's bare (each cheek, the sit spots, the thighs; their right is the upper side, toward the top)
  marks(P, a, s.marks || {});
  // ── what they're wearing ──
  const bare = [ID.skin, ID.hi, ID.cleft, ID.shadeLine];
  if (C.under === 'up') {
    // (briefs: the hips and the seat, the leg openings curving in at the creases)
    for (let y = a - 26; y <= a + 26; y++) for (let x = 62; x < 128; x++) {
      const dy = Math.abs(y + 0.5 - a); if (x < 64 || x >= 122 - (dy > 13 ? (dy - 13) * 1.1 : 0)) continue;
      if (bare.includes(P.get(x, y))) P.px(x, y, ID.under);
    }
    for (const side of [-1, 1]) P.ellipse(93, a + side * 10.4 - 4, 10, 4.4, ID.underHi, { over: [ID.under] });
    P.line(100, a, 119, a, ID.fold, { over: [ID.under] });
  }
  const bs = L.bottomsStyle;
  if (C.bottoms === 'up') {
    if (bs === 'skirt') {
      // (a skirt: over the seat, flaring past the tops of the thighs)
      P.poly([[62, a - 17], [100, a - 25], [146, a - 27], [150, a], [146, a + 27], [100, a + 25], [62, a + 17]], ID.bottoms);
      for (const yy of [-16, -6, 6, 16]) P.line(118, a + yy * 0.8, 148, a + yy * 1.3, ID.fold, { over: [ID.bottoms] });
    } else {
      const end = bs === 'shorts' ? 146 : W;
      for (let y = a - 28; y <= a + 28; y++) for (let x = 60; x < end; x++) { const id = P.get(x, y); if (bare.includes(id) || id === ID.under || id === ID.underHi) P.px(x, y, ID.bottoms); }
      if (bs === 'shorts') for (const side of [-1, 1]) P.line(145, a + side * 3, 145, a + side * 19, ID.fold, { over: [ID.bottoms] });
      P.line(98, a, 122, a, ID.fold, { over: [ID.bottoms] });
    }
    for (const side of [-1, 1]) P.ellipse(93, a + side * 10.4 - 4, 10, 4, ID.bottomsHi, { over: [ID.bottoms] });
  } else if (bs === 'skirt') {
    // (a skirt isn't lowered: it's turned up over their back)
    P.poly([[44, a - 19], [70, a - 18], [76, a - 15], [76, a + 15], [70, a + 18], [44, a + 19], [41, a]], ID.skirtUp);
    for (const yy of [-12, -4, 4, 12]) P.line(47, a + yy, 73, a + yy * 0.85, ID.fold, { over: [ID.skirtUp] });
  } else {
    // (lowered: bunched round the knees, both legs together)
    P.poly([[160, a - 19], [170, a - 18], [177, a - 17], [178, a + 17], [170, a + 18], [160, a + 19], [158, a]], ID.bunch);
    for (const x of [163, 168, 173]) P.line(x, a - 15, x + 1, a + 15, ID.fold, { over: [ID.bunch] });
  }
  if (C.under === 'down') {
    // (lowered underwear: a band stretched across the tops of the thighs)
    const x0 = bs === 'skirt' ? 152 : 146;
    P.poly([[x0, a - 20], [x0 + 6, a - 19], [x0 + 7, a], [x0 + 6, a + 19], [x0, a + 20], [x0 + 1, a]], ID.bunchU);
    P.line(x0 + 3, a - 16, x0 + 3, a + 16, ID.fold, { over: [ID.bunchU] });
  }
  // the top: to the waist, or rucked up to the shoulder blades
  const topTo = C.top === 'down' ? 68 : 48;
  for (let y = a - 24; y <= a + 24; y++) for (let x = 20; x <= topTo; x++) if ((P.get(x, y) === ID.skin || P.get(x, y) === ID.hi) && !(x < 27 && Math.abs(y - a) < 8)) P.px(x, y, ID.top);
  if (C.top !== 'down') P.capsule(48, a - 19, 48, a + 19, 3, 3, ID.top);
  for (const [x0, y0, x1, y1] of [[34, a - 8, 54, a - 5], [34, a + 8, 54, a + 5], [52, a - 1, 64, a]]) if (x1 <= topTo - 2) P.line(x0, y0, x1, y1, ID.topFold, { over: [ID.top] });
  // the near (upper) arm: under their head, back over their seat, or held at the small of their back
  if (nearArm === 'head') arm(P, [32, a - B.sh + 4], [12, a - 30], [2, a - 13], ID.arm, ID.sleeve, L);
  else if (nearArm === 'cover') arm(P, [36, a - B.sh + 2], [66, a - B.sh - 7], [97, a - 12], ID.arm, ID.sleeve, L, true);
  else arm(P, [36, a - B.sh + 2], [58, a - B.sh - 5], [72, a - 4], ID.arm, ID.sleeve, L, true);
  // head: on the cushion, face down and turned away; turned back to look at you
  head(P, L, a, !!s.glancing && fight > 0.2);
  const img = Pix.render(P, mats(L));
  // ── your right hand, its shadow first ──
  const hand = handAt(a, s);
  shadow(img, hand);
  const HP = Pix.buffer(W, H);
  // your left hand: on the small of their back, or round their wrist there (fingers toward the top right, from the bottom left)
  yourHand(HP, { at: s.pinned ? [72, a - 3] : [62, a + 4], h: 0, flat: true }, 'hand', true);
  yourHand(HP, hand, s.implement || 'hand');
  const himg = Pix.render(HP, HM);
  for (let i = 0; i < W * H; i++) if (himg[i * 4 + 3]) { const k = i * 4; img[k] = himg[k]; img[k + 1] = himg[k + 1]; img[k + 2] = himg[k + 2]; img[k + 3] = 255; }
  return { w: W, h: H, data: img, contact: hand.contact ? hand.target : null };
}
function room(P) {
  P.rect(0, 0, W, 48, ID.floor); for (const y of [9, 19, 29, 39]) P.rect(0, y, W, 1, ID.plank);
  for (const [x, y] of [[30, 0], [92, 0], [150, 0], [60, 10], [124, 10], [12, 20], [84, 20], [170, 20], [44, 30], [110, 30], [160, 30], [20, 40], [98, 40]]) P.rect(x, y, 1, 9, ID.plank);
  P.rect(0, 44, W, 6, ID.sofaFront); P.rect(0, 48, W, 76, ID.sofa); for (const x of [64, 128]) P.rect(x, 50, 1, 72, ID.seam);
  P.rect(0, 120, W, 40, ID.sofaBack); P.rect(0, 122, W, 4, ID.backTop);
}
// Your lap: thighs from your hips (the bottom) to your knees (toward the top), past the edge of the seat; the shins going down to the floor
// beyond, your shoes on it; your shirt and belt at the very bottom.
function lap(P) {
  for (const [x, dx] of [[87, -2], [111, 2]]) {
    P.ellipse(x + dx * 1.5, 15, 7, 10, ID.yourShoe);
    P.capsule(x + dx, 28, x, 42, 7, 8.6, ID.yourLegD);
    P.capsule(x, 130, x, 46, 11.5, 10.5, ID.yourLeg);
  }
  P.rect(72, 135, 54, 25, ID.yourShirt); P.ellipse(99, 135, 27, 5, ID.yourShirt);
  P.rect(72, 129, 54, 6, ID.belt); P.rect(95, 128, 8, 8, ID.buckle);
}
// (an arm: shoulder, elbow, hand; sleeved to the elbow or the wrist)
function arm(P, sh, el, hd, skin, sleeve, L, near) {
  P.capsule(sh[0], sh[1], el[0], el[1], 5.2, 4.6, skin); P.capsule(el[0], el[1], hd[0], hd[1], 4.6, 3.8, skin); P.ellipse(hd[0], hd[1], 4.4, 3.8, skin);
  P.capsule(sh[0], sh[1], lerp(sh[0], el[0], 0.55), lerp(sh[1], el[1], 0.55), 6.2, 5.6, sleeve);
  if (L.topStyle === 'long') { P.capsule(sh[0], sh[1], el[0], el[1], 6, 5.4, sleeve); P.capsule(el[0], el[1], lerp(el[0], hd[0], 0.8), lerp(el[1], hd[1], 0.8), 5.4, 4.8, sleeve); }
  if (near) for (let k = -1; k <= 1; k++) P.capsule(hd[0], hd[1] + k * 2, hd[0] + 6, hd[1] + k * 2.6, 1.4, 1.2, skin);
}
// The head, face down on the cushion: hair, and its spread on the cushion; turned back toward you, a cheek and an eye show.
function head(P, L, a, turned) {
  const hx = turned ? 11 : 7, hy = turned ? a + 4 : a, st = L.hairStyle;
  if (st === 'long') { P.ellipse(-2, hy, 14, 22, ID.hairSpread); P.capsule(6, hy - 8, -6, hy - 20, 7, 5, ID.hairSpread); P.capsule(6, hy + 8, -6, hy + 20, 7, 5, ID.hairSpread); }
  if (st === 'bob') P.ellipse(4, hy, 15, 17.5, ID.hairSpread);
  P.ellipse(hx, hy, 14, 14.5, ID.head);
  P.ellipse(hx - 1, hy, 14.6, 15, ID.hair);
  P.ellipse(hx - 5, hy - 5, 6, 3.6, ID.hairHi, { over: [ID.hair] });
  if (st === 'short') P.ellipse(hx + 12, hy + 1, 4, 7, ID.head);
  if (turned) { P.ellipse(hx + 6, hy + 9, 8, 7, ID.faceSkin); P.px(hx + 9, hy + 8, ID.eye); P.px(hx + 9, hy + 9, ID.eye); P.px(hx + 4, hy + 13, ID.eye); P.px(hx + 5, hy + 13, ID.eye); }
  if (st === 'ponytail') { P.capsule(hx + 12, hy - 1, 44, hy - 4, 3.6, 2.8, ID.hair); P.ellipse(hx + 12, hy, 2.8, 2.8, ID.hairSpread); }
}
// Marks: the upper cheek is their right, the lower their left; the main of each cheek, the sit spots where they meet the thighs, the thighs below.
function marks(P, a, mk) {
  for (let y = a - 26; y <= a + 26; y++) for (let x = 76; x < 160; x++) {
    const id = P.get(x, y); if (id !== ID.skin && id !== ID.hi && id !== ID.shadeLine) continue;
    const side = y + 0.5 < a ? 'R' : 'L', area = x < 108 ? 'cheek' : x < 124 ? 'sitspot' : 'thighs';
    const v = mk[area + side] || 0; if (!v) continue;
    const cx = area === 'cheek' ? 96 : area === 'sitspot' ? 116 : 136, cy = a + (side === 'R' ? -10 : 10), rx = area === 'cheek' ? 15 : area === 'sitspot' ? 11 : 17, ry = 11;
    const d2 = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2, fall = clamp(1.1 - 0.55 * d2, 0, 1), dith = ((x * 7 + y * 13) % 5) / 12;
    P.tint(x, y, clamp(v * 1.3 * fall + (v > 0.12 ? dith * v : 0), 0, 0.88));
  }
}
// Where your hand is, and how high: hovering over their seat; lifted (higher is bigger, and further from its shadow); waiting raised; coming
// down; landing; going back. The shadow stays on the spot it's over.
function handAt(a, s) {
  const area = s.area || 'sitspot', side = (s.swing && s.swing.side) || 'R';
  const tx = area === 'cheek' ? 96 : area === 'sitspot' ? 115 : 134, ty = a + (side === 'R' ? -10 : 10);
  const target = [tx, ty], rest = [104, a - 4], sw = s.swing, T = TIMES;
  let at = rest, h = 0.35 + Math.sin((s.t || 0) * 2.2) * 0.04, contact = false;
  if (s.soothe && !sw) { at = [100 + Math.sin((s.t || 0) * 3) * 6, a + Math.cos((s.t || 0) * 3) * 7]; h = 0; }
  if (sw) {
    const k = p => clamp(sw.t / T[p], 0, 1);
    switch (sw.phase) {
      case 'lift': at = [lerp(rest[0], target[0], ease(k('lift'))), lerp(rest[1], target[1], ease(k('lift')))]; h = lerp(0.35, 1, ease(k('lift'))); break;
      case 'rise': at = target; h = ease(k('lift')); break;
      case 'hold': at = target; h = 1; break;
      case 'strike': at = target; h = 1 - k('strike') * k('strike'); break;
      case 'contact': at = target; h = 0; contact = true; break;
      case 'back': at = [lerp(target[0], rest[0], ease(k('back'))), lerp(target[1], rest[1], ease(k('back')))]; h = lerp(0, 0.35, ease(k('back'))); break;
    }
  }
  return { at, h, target, contact, flat: h < 0.05 || !!s.soothe };
}
function shadow(img, hand) {
  const [cx, cy] = hand.at, h = hand.h, rx = 10 - 2 * h, ry = 8 - 1.5 * h, dark = 0.42 - 0.22 * h;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (d > 1) continue;
    if (d > 0.7 && (x + y) % 2) continue;
    const k = (y * W + x) * 4; img[k] *= 1 - dark; img[k + 1] *= 1 - dark; img[k + 2] *= 1 - dark * 0.8;
  }
}
// Your right hand from above, the back of it: fingers together toward the top left, the thumb on the left; your arm from the bottom right. With
// the hairbrush: a fist round the handle, the brush's bristles toward us (it's the flat back that lands).
function yourHand(P, hand, imp, left) {
  const h = hand.h, sc = 1 + 0.55 * h, brush = imp === 'hairbrush';
  // (the right hand's fingers toward the top left, its arm from the bottom right, the thumb on its left; the left hand the mirror of it)
  const ux = left ? 0.36 : -0.42, uy = left ? -0.93 : -0.91, vx = -uy, vy = ux, th = left ? 1 : -1;
  // (raised: up and to the left of its shadow, as the light falls)
  const off = 13 * h, reach = brush ? 21 : 3;
  const ax = hand.at[0] - off * 0.75 - ux * reach * sc, ay = hand.at[1] - off - uy * reach * sc;
  const p = (u, v) => [ax + ux * u * sc + vx * v * sc, ay + uy * u * sc + vy * v * sc];
  const [w0x, w0y] = p(-8, 0), [s0x, s0y] = p(-70, th * -8), [c0x, c0y] = p(-12, 0);
  P.capsule(s0x, s0y, c0x, c0y, 7 * sc, 6.2 * sc, HID.sleeve); P.capsule(...p(-13, 0), c0x, c0y, 6.6 * sc, 6.4 * sc, HID.cuff);
  P.capsule(w0x, w0y, ...p(-2, 0), 4.6 * sc, 5.4 * sc, HID.skin);
  if (brush) {
    rot(P, ...p(0, 0), 6.4 * sc, 5.8 * sc, ux, uy, HID.fist);
    for (let k = 0; k < 4; k++) { const [x0, y0] = p(3.2, th * -(k - 1.5) * 2.6); P.ellipse(x0, y0, 1.7 * sc, 1.5 * sc, HID.fist); }
    P.capsule(...p(4, 0), ...p(14, 0), 2.3 * sc, 2.3 * sc, HID.wood);
    rot(P, ...p(21, 0), 9 * sc, 7.2 * sc, ux, uy, HID.wood);
    rot(P, ...p(20, th * -1), 7 * sc, 5.4 * sc, ux, uy, HID.woodHi);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) if (Math.abs(i) + Math.abs(j) < 3) { const [bx, by] = p(21 + i * 2.8, j * 2.8); P.px(bx, by, HID.bristle); }
    return;
  }
  // (the back of the hand, the fingers together, each outlined against the one beside it, the thumb along the side)
  rot(P, ...p(0, 0), 6.6 * sc, 6.2 * sc, ux, uy, HID.skin);
  const len = hand.flat ? 11.5 : 10, F = [HID.f1, HID.f2, HID.f3, HID.f4];
  for (let k = 0; k < 4; k++) {
    const v = th * -(k - 1.5) * 3, L = len - [1.6, 0, 0.4, 2.8][k];
    P.capsule(...p(3.5, v), ...p(3.5 + L, v * 1.06), 1.75 * sc, 1.5 * sc, F[k]);
  }
  P.capsule(...p(-3, th * 5.6), ...p(4, th * 8.6), 2 * sc, 1.7 * sc, HID.thumb);
}

// ── In the browser ──
function create(cv, o) {
  const g = cv.getContext('2d'); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  const off = Pix.canvas(W, H), opts = Object.assign({}, o);
  let flash = 0, lastHits = 0;
  function draw(s) {
    const F = frame(opts.look, opts.body, s);
    Pix.toCanvas(F.data, F.w, F.h, off); g.clearRect(0, 0, W, H); g.drawImage(off, 0, 0);
    if (s.hits !== lastHits) { flash = 0.1; lastHits = s.hits; }
    if (flash > 0 && F.contact) {
      const [x, y] = F.contact; g.fillStyle = '#fffbe8';
      for (const [dx, dy, w, h] of [[-12, -1, 5, 2], [8, -1, 5, 2], [-1, -12, 2, 5], [-1, 8, 2, 5], [-9, -9, 2, 2], [8, -9, 2, 2], [-9, 8, 2, 2], [8, 8, 2, 2]]) g.fillRect(x + dx, y + dy, w, h);
      flash -= 1 / 60;
    }
  }
  return { draw, set: x => Object.assign(opts, x), W, H };
}

const api = { frame, create, W, H, TIMES };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.SceneView = api;
})(typeof window !== 'undefined' ? window : globalThis);
