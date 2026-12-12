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
// (the middle of their seat, over the middle of your lap: everything along them is placed from it)
const X0 = 114;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const TIMES = { lift: 0.42, hold: 0.14, strike: 0.1, contact: 0.24, back: 0.4 };

// ── Materials (z: what's over what) ──
const ID = { shadeLine: 42, floor: 1, plank: 2, sofa: 3, seam: 4, sofaFront: 5, sofaBack: 6, backTop: 7, yourLeg: 8, yourLegD: 9, yourShoe: 10, yourShirt: 11, belt: 12, buckle: 13,
  hairSpread: 14, armFar: 15, sleeveFar: 16, skinFeet: 17, skin: 18, lowerLeg: 19, legCover: 20, hi: 21, cleft: 22, under: 23, underHi: 24, bottoms: 25, bottomsHi: 26,
  fold: 27, bunch: 28, bunchU: 29, top: 30, topFold: 31, skirtUp: 32, arm: 33, sleeve: 34, head: 35, hair: 36, hairHi: 37, faceSkin: 38, eye: 39, yourHandL: 40, yourSleeveL: 41,
  legR: 43, legL: 44, shinL: 45, bottomsR: 46, bottomsL: 47, legCoverL: 48 };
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
  // (each leg is its own material, so the renderer draws the line between them: the near (lower) leg over the far one; the thighs under the
  // seat, which is outlined where it meets them; the lower legs over the thighs, as they bend up toward you; the soles over the lower legs)
  M[ID.legR] = Pix.mat(sk, { z: 3.9, shade: 2, tint: mark }); M[ID.legL] = Pix.mat(sk, { z: 3.92, shade: 2, tint: mark });
  M[ID.lowerLeg] = Pix.mat(sk, { z: 4.02, shade: 2 }); M[ID.shinL] = Pix.mat(sk, { z: 4.03, shade: 2 });
  M[ID.skinFeet] = Pix.mat(lightOf(sk), { z: 4.1, shade: 1 });
  M[ID.legCover] = Pix.mat(bot, { z: 6.1, shade: 2 }); M[ID.legCoverL] = Pix.mat(bot, { z: 6.12, shade: 2 });
  M[ID.bottomsR] = Pix.mat(bot, { z: 5.9, shade: 2 }); M[ID.bottomsL] = Pix.mat(bot, { z: 5.92, shade: 2 });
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
  // (each cheek about as long as it is wide, and rounder than the hips and the thighs, so the seat ends in a curve where the thighs begin;
  // a man's flatter and a little shorter, standing out less past his hips and thighs; hi: the light on each)
  const B = m ? { sh: 22, waist: 18, hip: 19.5, crx: 15, cry: 11.2, thigh: 11, hi: [6.5, 3] } : { sh: 20, waist: 15.5, hip: 21, crx: 17.5, cry: 14, thigh: 11, hi: [9, 5] };
  const kick = ph => sq * (0.5 + 0.5 * Math.sin(t * 6.1 + ph)) * (0.25 + 0.75 * fight);
  const kR = kick(0), kL = kick(2.4);
  const nearArm = s.covering ? 'cover' : s.pinned ? 'pinned' : 'head';
  // the far (lower) arm, folded up under their head
  arm(P, [X0 - 68, a + B.sh - 4], [X0 - 88, a + 32], [X0 - 99, a + 16], ID.armFar, ID.sleeveFar, L);
  // body: neck, torso (long), hips; the thighs, each its own, tapering to the knees (the far leg first, the near one over it)
  P.capsule(X0 - 72, a, X0 - 34, a, B.sh, B.waist, ID.skin);
  P.capsule(X0 - 34, a, X0 - 18, a, B.waist, B.hip, ID.skin);
  for (const side of [-1, 1]) P.capsule(X0 + 12, a + side * 9, KNEE, a + side * 7.8, B.thigh, 8, side < 0 ? ID.legR : ID.legL);
  for (const side of [-1, 1]) P.ellipse(X0 + 32, a + side * 8.4 - 4, 13, 1.6, ID.hi, { over: [side < 0 ? ID.legR : ID.legL] });
  // the lower legs: lying along the cushion past the edge of the picture; kicking, they bend up at the knee toward you, shorter as they
  // come up, a little wider as they come nearer, the soles turning up to face you
  const trousers = L.bottomsStyle === 'trousers';
  for (const [side, k] of [[-1, kR], [1, kL]]) {
    // (the calves touching below the knees, a little gap down to the ankles, closer together than the knees)
    const th = k * 1.25, up = Math.sin(th), kx = KNEE - 1, ky = a + side * 7.8, len = 31;
    const ank = [kx + len * Math.cos(th), a + side * (5.8 + 3 * k)], calf = [lerp(kx, ank[0], 0.28), lerp(ky, ank[1], 0.28)];
    const id = trousers ? (side < 0 ? ID.legCover : ID.legCoverL) : (side < 0 ? ID.lowerLeg : ID.shinL);
    P.capsule(kx, ky, calf[0], calf[1], 7.6 * (1 + 0.12 * up), 7.9 * (1 + 0.15 * up), id);
    P.capsule(calf[0], calf[1], ank[0], ank[1], 7.9 * (1 + 0.15 * up), 4.4 * (1 + 0.35 * up), id);
    if (up > 0.25) P.ellipse(ank[0] + 1.5, ank[1], 3.6 + 3.4 * up, 3.6 + 2.2 * up, ID.skinFeet);
  }
  // the seat, over the tops of the thighs: over the middle of your lap
  for (const side of [-1, 1]) P.ellipse(SX - jolt, a + side * 10, B.crx - jolt, B.cry + jolt * 0.5, ID.skin);
  P.capsule(X0 - 84, a, X0 - 70, a, 7, 8.2, ID.skin);
  seat(P, a, B);
  // marks, on what's bare (each cheek, the sit spots, the thighs; their right is the upper side, toward the top)
  marks(P, a, s.marks || {});
  // ── what they're wearing ──
  const bare = [ID.skin, ID.hi, ID.cleft, ID.shadeLine, ID.legR, ID.legL];
  if (C.under === 'up') {
    // (briefs: the hips and the seat, cut along the curves under the cheeks, a little higher at the sides)
    for (let y = a - 26; y <= a + 26; y++) for (let x = BELT; x < X0 + 28; x++) {
      const dy = Math.abs(y + 0.5 - a) - 10, edge = SX + 1 + B.crx * Math.sqrt(Math.max(0, 1 - (Math.max(dy, -9) / B.cry) ** 2)) - (dy > 4 ? (dy - 4) * 0.6 : 0);
      if (x < BELT + 2 || x >= edge) continue;
      if (bare.includes(P.get(x, y)) || P.get(x, y) === ID.cleft) P.px(x, y, ID.under);
    }
    for (const side of [-1, 1]) P.ellipse(SX - 5, a + side * 10 - 4, B.hi[0] - 1, B.hi[1] - 0.6, ID.underHi, { over: [ID.under] });
    P.line(SX - 2, a, SX + 13, a, ID.fold, { over: [ID.under] });
  }
  const bs = L.bottomsStyle;
  if (C.bottoms === 'up') {
    if (bs === 'skirt') {
      // (a skirt: over the seat, flaring past the tops of the thighs)
      P.poly([[BELT, a - 18], [X0, a - 25], [X0 + 42, a - 27], [X0 + 46, a], [X0 + 42, a + 27], [X0, a + 25], [BELT, a + 18]], ID.bottoms);
      for (const yy of [-16, -6, 6, 16]) P.line(X0 + 18, a + yy * 0.8, X0 + 44, a + yy * 1.3, ID.fold, { over: [ID.bottoms] });
    } else {
      const end = bs === 'shorts' ? X0 + 42 : W;
      // (each trouser leg follows its leg, so they stay two: the light along a thigh is that thigh's)
      const leg = (x, y, id) => id === ID.legR || (id === ID.hi && x > SX + 15 && y < a) ? ID.bottomsR : id === ID.legL || (id === ID.hi && x > SX + 15) ? ID.bottomsL : 0;
      for (let y = a - 28; y <= a + 28; y++) for (let x = BELT; x < end; x++) { const id = P.get(x, y); if (bare.includes(id) || id === ID.under || id === ID.underHi) P.px(x, y, leg(x, y, id) || ID.bottoms); }
      if (bs === 'shorts') for (const side of [-1, 1]) P.line(X0 + 41, a + side * 3, X0 + 41, a + side * 17, ID.fold, { over: [ID.bottoms, ID.bottomsR, ID.bottomsL] });
      P.line(SX - 2, a, SX + 16, a, ID.fold, { over: [ID.bottoms] });
    }
    for (const side of [-1, 1]) P.ellipse(SX - 5, a + side * 10 - 4, B.hi[0] - 1, B.hi[1] - 1, ID.bottomsHi, { over: [ID.bottoms] });
  } else if (bs === 'skirt') {
    // (a skirt isn't lowered: it's turned up over their back)
    P.poly([[X0 - 56, a - 19], [X0 - 30, a - 18], [X0 - 24, a - 15], [X0 - 24, a + 15], [X0 - 30, a + 18], [X0 - 56, a + 19], [X0 - 59, a]], ID.skirtUp);
    for (const yy of [-12, -4, 4, 12]) P.line(X0 - 53, a + yy, X0 - 27, a + yy * 0.85, ID.fold, { over: [ID.skirtUp] });
  } else {
    // (lowered: bunched round the knees, both legs together)
    P.poly([[X0 + 43, a - 19], [X0 + 53, a - 18], [X0 + 60, a - 17], [X0 + 61, a + 17], [X0 + 53, a + 18], [X0 + 43, a + 19], [X0 + 41, a]], ID.bunch);
    for (const x of [X0 + 46, X0 + 51, X0 + 56]) P.line(x, a - 15, x + 1, a + 15, ID.fold, { over: [ID.bunch] });
  }
  if (C.under === 'down') {
    // (lowered underwear: a band stretched across the thighs, well below the curve of the seat)
    const x0 = X0 + (bs === 'skirt' ? 38 : 34);
    P.poly([[x0, a - 20], [x0 + 6, a - 19], [x0 + 7, a], [x0 + 6, a + 19], [x0, a + 20], [x0 + 1, a]], ID.bunchU);
    P.line(x0 + 3, a - 16, x0 + 3, a + 16, ID.fold, { over: [ID.bunchU] });
  }
  // the top: to the waist, or rucked up to the shoulder blades
  // (down, it comes to just above their seat, untucked, over the waistband of whatever they've on below; up, it's rucked to the shoulder blades)
  const topTo = C.top === 'down' ? BELT + 4 : X0 - 54, under = [ID.skin, ID.hi, ID.bottoms, ID.bottomsHi, ID.under, ID.underHi, ID.fold, ID.shadeLine];
  for (let y = a - 24; y <= a + 24; y++) for (let x = X0 - 84; x <= topTo; x++) if (under.includes(P.get(x, y)) && !(x < X0 - 75 && Math.abs(y - a) < 9)) P.px(x, y, ID.top);
  if (C.top !== 'down') P.capsule(X0 - 54, a - 19, X0 - 54, a + 19, 3, 3, ID.top);
  for (const [x0, y0, x1, y1] of [[X0 - 68, a - 8, X0 - 46, a - 5], [X0 - 68, a + 8, X0 - 46, a + 5], [X0 - 48, a - 1, X0 - 36, a]]) if (x1 <= topTo - 2) P.line(x0, y0, x1, y1, ID.topFold, { over: [ID.top] });
  // the near (upper) arm: under their head, back over their seat, or held at the small of their back
  if (nearArm === 'head') arm(P, [X0 - 68, a - B.sh + 4], [X0 - 88, a - 32], [X0 - 99, a - 16], ID.arm, ID.sleeve, L);
  else if (nearArm === 'cover') arm(P, [X0 - 64, a - B.sh + 2], [X0 - 34, a - B.sh - 7], [X0 - 3, a - 12], ID.arm, ID.sleeve, L, true);
  else arm(P, [X0 - 64, a - B.sh + 2], [X0 - 42, a - B.sh - 5], [X0 - 28, a - 4], ID.arm, ID.sleeve, L, true);
  // head: on the cushion, face down and turned away; turned back to look at you
  head(P, L, a, !!s.glancing && fight > 0.2);
  const img = Pix.render(P, mats(L));
  // ── your right hand, its shadow first ──
  const hand = handAt(a, s);
  shadow(img, hand);
  const HP = Pix.buffer(W, H);
  // your left hand: on the small of their back, or round their wrist there (fingers toward the top right, from the bottom left)
  yourHand(HP, { at: s.pinned ? [X0 - 28, a - 3] : [X0 - 38, a + 4], h: 0, flat: true }, 'hand', true);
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
  for (const [x, dx] of [[X0 - 13, -2], [X0 + 11, 2]]) {
    P.ellipse(x + dx * 1.5, 15, 7, 10, ID.yourShoe);
    P.capsule(x + dx, 28, x, 42, 7, 8.6, ID.yourLegD);
    P.capsule(x, 130, x, 46, 11.5, 10.5, ID.yourLeg);
  }
  P.rect(X0 - 28, 135, 54, 25, ID.yourShirt); P.ellipse(X0 - 1, 135, 27, 5, ID.yourShirt);
  P.rect(X0 - 28, 129, 54, 6, ID.belt); P.rect(X0 - 5, 128, 8, 8, ID.buckle);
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
  const hx = X0 - (turned ? 93 : 97), hy = turned ? a + 4 : a, st = L.hairStyle;
  if (st === 'long') { P.ellipse(hx - 9, hy, 17, 27, ID.hairSpread); P.capsule(hx - 1, hy - 10, hx - 15, hy - 25, 8.5, 6, ID.hairSpread); P.capsule(hx - 1, hy + 10, hx - 15, hy + 25, 8.5, 6, ID.hairSpread); }
  if (st === 'bob') P.ellipse(hx - 4, hy, 19, 22, ID.hairSpread);
  P.ellipse(hx, hy, 18, 18.5, ID.head);
  P.ellipse(hx - 1, hy, 18.6, 19, ID.hair);
  P.ellipse(hx - 6, hy - 6, 7.5, 4.5, ID.hairHi, { over: [ID.hair] });
  if (st === 'short') P.ellipse(hx + 15, hy + 1, 5, 8.5, ID.head);
  if (turned) { P.ellipse(hx + 8, hy + 11, 10, 9, ID.faceSkin); P.px(hx + 11, hy + 10, ID.eye); P.px(hx + 11, hy + 11, ID.eye); P.px(hx + 5, hy + 16, ID.eye); P.px(hx + 6, hy + 16, ID.eye); }
  if (st === 'ponytail') { P.capsule(hx + 16, hy - 1, hx + 41, hy - 4, 3.8, 3, ID.hair); P.ellipse(hx + 16, hy, 3, 3, ID.hairSpread); }
}
// The rounding of the seat: a light high on each cheek; the upper cheek in shade where it turns down into the line between, the lower one
// catching the light there; the line itself; and under each cheek the curve where it meets the thigh, with the thigh in its shadow.
const SX = X0 - 3;                              // (the middle of the cheeks along the body; each ends in its curve at about SX + 17)
const KNEE = X0 + 50;                           // (the backs of the knees, just past your lap)
const BELT = X0 - 26;                           // (where a waistband sits: just above the seat)
function seat(P, a, B) {
  const skin = [ID.skin, ID.hi, ID.shadeLine, ID.legR, ID.legL];
  for (const side of [-1, 1]) P.ellipse(SX - 5, a + side * 10 - 4, B.hi[0], B.hi[1], ID.hi, { over: [ID.skin] });
  const end = SX + B.crx * Math.sqrt(1 - (10 / B.cry) ** 2);          // (where the cheeks part at the line between)
  for (let x = SX - 12; x < end; x++) { P.px(x, a - 1, ID.shadeLine, { over: skin }); if (x > SX - 5) P.px(x, a - 2, ID.shadeLine, { over: skin }); if (x > SX - 8) P.px(x, a + 1, ID.hi, { over: [ID.skin] }); }
  P.line(SX - 15, a, Math.round(end) + 2, a, ID.cleft, { over: skin });
  for (const side of [-1, 1]) {
    // (the curve: along the bottom of the cheek from the line between, fading out before the outer edge, where the outline takes over)
    let last = null;
    for (let dy = -9; dy <= B.cry * 0.82; dy += 0.5) {
      const y = Math.round(a + side * 10 + side * dy), x = Math.round(SX + B.crx * Math.sqrt(Math.max(0, 1 - (dy / B.cry) ** 2)) - 0.5);
      if (last && last[0] === x && last[1] === y) continue; last = [x, y];
      P.px(x, y, ID.cleft, { over: skin });
      for (const dx of [1, 2]) P.px(x + dx, y, ID.shadeLine, { over: [ID.skin, ID.hi, ID.legR, ID.legL] });
    }
  }
}
// Marks: the upper cheek is their right, the lower their left. Each area (each cheek, the sit spots where they meet the thighs, the backs of
// the thighs) is a soft patch, centred where the smacks land there and as red as that area's been made. The patches overlap and fade into
// one another, so there's no edge between areas. The red comes up slowly toward its deepest (never all the way), mottled, so even a
// well-marked seat is never one flat block.
const ZONES = { cheek: [-4, 12, 10], sitspot: [13, 9, 8.5], thighs: [31, 13, 8] };      // (each: across from SX, and its size along and across)
const MARKABLE = [ID.skin, ID.hi, ID.shadeLine, ID.legR, ID.legL];
// (smooth value noise, 0–1: random values on a grid, eased between)
const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), su), lerp(hash(i, j + 1), hash(i + 1, j + 1), su), sv);
}
function marks(P, a, mk) {
  const patches = [];
  for (const area in ZONES) for (const side of ['R', 'L']) {
    const v = mk[area + side] || 0; if (!(v > 0)) continue;
    const [dx, rx, ry] = ZONES[area]; patches.push([SX + dx, a + (side === 'R' ? -10 : 10), rx, ry, v]);
  }
  if (!patches.length) return;
  for (let y = a - 26; y <= a + 26; y++) for (let x = X0 - 26; x < X0 + 56; x++) {
    if (!MARKABLE.includes(P.get(x, y))) continue;
    let sum = 0;
    for (const [cx, cy, rx, ry, v] of patches) sum += v * Math.exp(-1.2 * (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2));
    if (sum < 0.01) continue;
    // (blotches a few pixels across, and a fine grain, both fixed to the body as it moves; stronger where it's redder)
    const ry = y - a, blot = 0.72 + 0.4 * noise(x / 4.5, ry / 4.5), grain = (((x * 7 + ry * 13) % 5) + 5) % 5 / 5 - 0.4;
    // (slow at first, deepening steadily, and closing on its deepest only when they've been well marked)
    const amt = 0.88 * (1 - Math.exp(-1.6 * Math.pow(sum * blot, 1.25))) + grain * 0.06 * Math.min(1, sum * 1.5);
    if (amt > 0.015) P.tint(x, y, amt);
  }
}
// Where your hand is, and how high: hovering over their seat; lifted (higher is bigger, and further from its shadow); waiting raised; coming
// down; landing; going back. The shadow stays on the spot it's over.
function handAt(a, s) {
  const area = s.area || 'sitspot', side = (s.swing && s.swing.side) || 'R';
  const tx = SX + (area === 'cheek' ? -4 : area === 'sitspot' ? 13 : 31), ty = a + (side === 'R' ? -10 : 10);
  const target = [tx, ty], rest = [SX + 4, a - 4], sw = s.swing, T = TIMES;
  let at = rest, h = 0.35 + Math.sin((s.t || 0) * 2.2) * 0.04, contact = false;
  if (s.soothe && !sw) { at = [SX + Math.sin((s.t || 0) * 3) * 6, a + Math.cos((s.t || 0) * 3) * 7]; h = 0; }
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
