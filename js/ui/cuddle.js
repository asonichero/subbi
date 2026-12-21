// Subbi: a cuddle. You're on the sofa and they're on your lap, their head on your shoulder, your arm round them: the two of you, heads to
// knees, at the room's proportions, you in the jumper the spanking scene gives you (js/ui/scene.js). Both faces are portraits (js/ui/figure.js):
// theirs, which blinks, goes pink at a kiss, and closes its eyes when they doze off; and yours, as you've set yourself on your page. Under it, what you
// can do: stroke their hair and hold them close, on top, each going on till you tap it again, and each with its own pose; then a kiss, on
// the forehead or the cheek, and once the cuddle's mood is far enough along, the lips; then, all the way there, kissing them properly, which
// goes on too; or that's enough for now. The mood's two meters sit with the time, top right: how settled they are, and how much they want
// more of you. Asking to get up, they say so, and it's yours to let them or keep them a little longer; asleep on you, let them sleep, carry
// them to bed, or wake them gently. It runs as long as you're there: the world ticks under it (o.tick), and leaving the app ends it.
//
// Owed from a race (o.owed): how much of it's given shows under the picture ("3 of 10 min · 2 of 5 kisses"), till it's paid.
// They give back, too: kissed back, a nuzzle into your neck, a kiss stolen (the pose leans in, or turns up to you, for a moment). Lean in
// and stop just short (Stop just short), and see what that gets you. Talk, there on your lap: praise them, or ask about their day (o.talk
// gives what's said, in turn). In front of the telly (o.tv), its light flickers over the two of you (steady, with less movement: o.still).
//
//   CuddleView.open({ look, body, kisses, intimacy, you?, night, warm, ask, opening, tv?, still?, owed?: { mins, kisses, kissed, paid }, voice: { you(key) → text },
//     act(what) → result, talk(what) → { seq: [{ who, text, expr, blush }], done?(), gone? }, answer(yes) → result, end(how) → result,
//     tick() → { events, state: { mins, dozing, wants, warm, owed, tv, mood: { comfort, desire }, open: { lips, deep }, on: { hair, hold, deep } } | null } })
//     → Promise<result>   · CuddleView.active
(function (root) {
'use strict';
const { Figure, Pix } = root;
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const W = 120, H = 75, TICK = 2000;
// ── The picture ──
// The two of you on the sofa, seen from the front, close, from your heads to your knees, at the room's proportions (js/ui/avatar.js), scaled
// to the portrait's head (js/ui/figure.js): about three and a half heads tall, shoulders a head across, a waist and hips. You, sat facing
// us; them across your lap, leaning back into your arm, their head on your shoulder and their legs over your knee. Both faces are
// portraits: theirs, and yours as you've set yourself on your page (World.youLook: skin, hair and its length, a beard or not, a softer
// jaw if you present feminine), each sat on its shoulders as the portrait is: a short neck, the collar just under the chin. In a kiss,
// the two of you turn to each other, in profile: they sit up to you and you bow your head to theirs, neither neck stretched to meet.
const BW = 192, BH = 120, CX = 84;    // (drawn on a bigger buffer; the middle of you, sat)
const CROP = [CX - 52, 10];           // (and the picture's window onto it: the two of you, heads to knees)
const YB = [CX - 24, 7];              // (your head: a portrait's box, its top-left; your chin at YB[1] + 35, your collar just under it)
const HIPS = [CX + 10, 73];           // (theirs, on your lap)
const ID = { wall: 40, wallLine: 41, sofaBack: 42, sofaTop: 43, seat: 44, seatFront: 45, floor: 46, plank: 47, frame: 48, art: 49, sofaArm: 50, armTop: 51,
  seam: 52, neck: 60, jumper: 61, fold: 62, legs: 64, legsFar: 65, shoes: 66, beard: 67, stubble: 68, sleeveBack: 69, sleeve: 70, cuff: 71, hand: 72,
  finger: 73, herFinger: 74, handBack: 75 };
const YOURS = 100;                    // (your face: the portrait's own ids, moved up by this, in your colours)
// (you, as you've set yourself: skin, hair and its length, a beard or not, and how you present)
const YOU = { skin: '#d9a982', hair: '#4a3a30', hairStyle: 'short', face: 'none', presents: 'masc' };
const yourLook = Y => ({ skin: Y.skin, hair: Y.hairStyle === 'shaved' ? Pix.hex(Pix.mix(Pix.rgb(Y.hair), Pix.rgb(Y.skin), 0.5)) : Y.hair, hairStyle: Y.hairStyle, eyes: '#3a2a20', top: '#6a7a9a', bottoms: '#5a5664', shoes: '#2e2830' });
const matCache = new Map();
function mats(L, night, Y) {
  const key = JSON.stringify(L) + night + JSON.stringify(Y); if (matCache.has(key)) return matCache.get(key);
  const M = Figure.mats(L).slice();
  const dim = c => (night ? Pix.hex(Pix.mix(Pix.rgb(c), [40, 34, 70], 0.42)) : c);
  M[ID.wall] = Pix.mat(dim('#e6d4b4'), { z: 0.01, outline: false, shade: 0 });
  M[ID.wallLine] = Pix.mat(dim('#d8c4a2'), { z: 0.011, outline: false, shade: 0, flat: true });
  M[ID.frame] = Pix.mat(dim('#8a5a3a'), { z: 0.012 }); M[ID.art] = Pix.mat(dim('#7aa0b8'), { z: 0.013, shade: 0 });
  M[ID.floor] = Pix.mat(dim('#b07a50'), { z: 0.01, outline: false, shade: 0 }); M[ID.plank] = Pix.mat(dim('#8a5a3a'), { flat: true });
  M[ID.sofaBack] = Pix.mat(dim('#6a8a5a'), { z: 0.02, shade: 2 }); M[ID.sofaTop] = Pix.mat(dim('#7a9a68'), { z: 0.021, light: true });
  M[ID.sofaArm] = Pix.mat(dim('#62825a'), { z: 0.03, shade: 2 }); M[ID.armTop] = Pix.mat(dim('#7a9a68'), { z: 0.031, light: true });
  M[ID.seat] = Pix.mat(dim('#86a874'), { z: 0.04, light: true, shade: 0 }); M[ID.seatFront] = Pix.mat(dim('#5e7e50'), { z: 0.041, shade: 1 });
  M[ID.seam] = Pix.mat(dim('#4e6a46'), { flat: true });
  // you: your face (a portrait's materials, in your colours, under theirs), neck, jumper, trousers and shoes
  const Fy = Figure.mats(yourLook(Y)), sk = Pix.mulRamp(Y.skin);
  Fy.forEach((m, i) => { if (m) M[YOURS + i] = Object.assign({}, m, { z: 0.2 + m.z * 0.01 }); });
  M[ID.neck] = Pix.mat(sk, { z: 0.21, shade: 1 });
  M[ID.jumper] = Pix.mat('#6a7a9a', { z: 0.3, shade: 2, cast: true }); M[ID.fold] = Pix.mat('#5a6a8a', { flat: true });
  M[ID.sleeveBack] = Pix.mat('#6a7a9a', { z: 0.305, shade: 1 });
  M[ID.legsFar] = Pix.mat('#4a4654', { z: 0.22, shade: 1 }); M[ID.legs] = Pix.mat('#5a5664', { z: 0.23, shade: 2 }); M[ID.shoes] = Pix.mat('#2e2830', { z: 0.235 });
  M[ID.beard] = Pix.mat(Pix.ramp(Y.hair, { light: 0.15 }), { z: 0.29, shade: 1 });
  M[ID.stubble] = Pix.mat(Pix.hex(Pix.mix(Pix.rgb(Y.skin), Pix.rgb(Y.hair), 0.45)), { flat: true });
  M[ID.handBack] = Pix.mat(sk, { z: 0.31, shade: 1 });
  // your arms, round them: over them
  M[ID.sleeve] = Pix.mat('#6a7a9a', { z: 40, shade: 1 }); M[ID.cuff] = Pix.mat('#5a6a8a', { z: 40.5 });
  M[ID.hand] = Pix.mat(sk, { z: 41, shade: 1 }); M[ID.finger] = Pix.mat(Pix.hex(sk.d), { flat: true });
  M[ID.herFinger] = Pix.mat(Pix.hex(Pix.mulRamp(L.skin).d), { flat: true });
  matCache.set(key, M); if (matCache.size > 24) matCache.delete(matCache.keys().next().value);
  return M;
}
// ── Drawing helpers: the portrait's ids moved up (yours); a buffer mirrored about a box (a profile facing left) ──
function ids(P, k) {
  const up = i => (i < ID.wall ? i + k : i), c = o => (o && (o.over || o.not) ? Object.assign({}, o, o.over ? { over: o.over.map(up) } : {}, o.not ? { not: o.not.map(up) } : {}) : o);
  return { w: P.w, h: P.h, get: P.get, tint: P.tint, px: (x, y, id, o) => P.px(x, y, id + k, c(o)), rect: (x, y, w, h, id, o) => P.rect(x, y, w, h, id + k, c(o)),
    ellipse: (x, y, rx, ry, id, o) => P.ellipse(x, y, rx, ry, id + k, c(o)), capsule: (ax, ay, bx, by, ra, rb, id, o) => P.capsule(ax, ay, bx, by, ra, rb, id + k, c(o)),
    poly: (pts, id, o) => P.poly(pts, id + k, c(o)), line: (x0, y0, x1, y1, id, o) => P.line(x0, y0, x1, y1, id + k, c(o)) };
}
function mirror(P, x0, w) {
  const X = x => x0 + w - x;
  const c = o => (o && o.clip ? Object.assign({}, o, { clip: [X(o.clip[2]), o.clip[1], X(o.clip[0]), o.clip[3]] }) : o);
  return { w: P.w, h: P.h, px: (x, y, id, o) => P.px(X(x) - 1, y, id, c(o)), rect: (x, y, w, h, id, o) => P.rect(X(x + w), y, w, h, id, c(o)),
    ellipse: (x, y, rx, ry, id, o) => P.ellipse(X(x), y, rx, ry, id, c(o)), capsule: (ax, ay, bx, by, ra, rb, id, o) => P.capsule(X(ax), ay, X(bx), by, ra, rb, id, c(o)),
    poly: (pts, id, o) => P.poly(pts.map(([x, y]) => [X(x), y]), id, c(o)), line: (a, b, x1, y1, id, o) => P.line(X(a) - 1, b, X(x1) - 1, y1, id, c(o)) };
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// (a hand: the back of it, the fingers together, lines between them, and the thumb; pointing along (ux, uy), the thumb on side th)
function hand(P, x, y, ux, uy, th, skin, line, o) {
  const O = o || {}, len = O.len || 4.4, vx = -uy, vy = ux, p = (u, v) => [x + ux * u + vx * v, y + uy * u + vy * v];
  P.ellipse(x, y, 3.1, 3.1, skin);
  for (let k = 0; k < 4; k++) { const v = (k - 1.5) * 1.35, L = len - [0.9, 0, 0.3, 1.5][k]; P.capsule(...p(1.2, v), ...p(1.2 + L, v * 1.08), 1, 0.85, skin); }
  for (let k = 0; k < 3; k++) { const v = (k - 1) * 1.35; P.line(...p(2.2, v), ...p(1.2 + len - 1.2, v * 1.08), line); }
  if (!O.noThumb) P.capsule(...p(-1, th * 2.6), ...p(2, th * 3.8), 1.1, 0.9, skin);
}
// (an arm: shoulder to elbow to wrist, the sleeve to the elbow (tee) or the wrist, then the hand)
function arm(P, sh, el, wr, r, sleeve, skin, long) {
  P.capsule(sh[0], sh[1], el[0], el[1], r, r * 0.86, long ? sleeve : skin);
  P.capsule(el[0], el[1], wr[0], wr[1], r * 0.82, r * 0.7, long ? sleeve : skin);
  if (!long) P.capsule(sh[0], sh[1], ...lerp2(sh, el, 0.5), r + 0.8, r + 0.6, sleeve);
}
// ── Where everything goes, by pose ──
// Their head on your shoulder; held close, nestled in a little more; asleep, heavier, lower. (The kiss is its own picture.)
function poseOf(f) {
  const hb = f.droop ? [CX - 1, 19] : f.hold || f.nuzzle ? [CX, 16] : [CX + 1, 15];
  return { hb };
}
// The room behind: the wall, a picture on it, the sofa's back, its arms, the seat and its front, the floor.
function room(P) {
  P.rect(0, 0, BW, 40, ID.wall); for (let x = 7; x < BW; x += 11) P.rect(x, 0, 1, 40, ID.wallLine);
  P.rect(32, 12, 26, 18, ID.frame); P.rect(35, 15, 20, 12, ID.art);
  P.rect(0, 96, BW, BH - 96, ID.floor); for (let y = 102; y < BH; y += 7) P.rect(0, y, BW, 1, ID.plank);
  P.poly([[10, 42], [182, 42], [184, 80], [8, 80]], ID.sofaBack); P.capsule(14, 40, 178, 40, 6, 6, ID.sofaTop);
  for (const x of [4, 188]) { P.rect(x - 10, 56, 20, 40, ID.sofaArm); P.capsule(x - 6, 57, x + 6, 57, 7, 7, ID.armTop); }
  P.rect(14, 76, 164, 8, ID.seat); P.rect(14, 84, 164, 12, ID.seatFront); P.rect(96, 76, 1, 20, ID.seam);
}
// You, sat: legs, body, neck and face; your arm round them, behind them (its hand drawn after them)
function you(P, Y, f, pose) {
  const m = Y.presents === 'masc', half = m ? 15.5 : 13.5;
  // legs: the thighs toward us, the knees, the shins down to your shoes
  for (const s of [-1, 1]) {
    const x = CX + s * 7.5;
    P.ellipse(x + s * 0.8, 106, 5.6, 3, ID.shoes);
    P.capsule(x + s * 0.5, 88, x + s * 0.8, 103, 4.4, 3.6, ID.legs);
    P.capsule(x, 76, x + s * 0.4, 86, 6.6, 6, ID.legs);
  }
  P.poly([[CX - 15, 66], [CX + 15, 66], [CX + 16, 78], [CX - 16, 78]], ID.legs);
  // body, in your jumper: the shoulders, the sides down to the waist; the neck, and the neckline
  P.rect(CX - (m ? 5.5 : 4.5), 34, m ? 11 : 9, 12, ID.neck);
  P.poly([[CX - 8, 44.6], [CX - half + 2.5, 45.4], [CX - half, 48], [CX - half - 0.4, 54], [CX - half + 1, 62], [CX - half + 1.6, 69], [CX + half - 1.6, 69],
    [CX + half - 1, 62], [CX + half + 0.4, 54], [CX + half, 48], [CX + half - 2.5, 45.4], [CX + 8, 44.6]], ID.jumper);
  P.ellipse(CX, 44.6, m ? 4.8 : 4.4, 2.6, ID.neck, { clip: [0, 44.4, BW, 50] });
  P.line(CX - 3, 52, CX - 4, 66, ID.fold);
  // your arm (your left) round their back: the upper arm, behind them, to the elbow out past their back
  const sh = [CX + half - 2, 48.5];
  P.capsule(sh[0], sh[1], CX + 33, f.hair && !f.kiss ? 57 : 63, 4, 3.6, ID.sleeveBack);
  // your other arm (your right) down your side, to the elbow
  P.capsule(CX - half + 2, 48.5, CX - half - 1, 63, 4, 3.6, ID.sleeveBack);
  // your face
  if (!f.kiss) yourFace(P, Y, f);
}
function yourFace(P, Y, f) {
  const m = Y.presents === 'masc', B = Pix.shift(P, YB[0], YB[1]), Q = ids(B, YOURS), FI = Figure.ID;
  Figure.paint(Q, yourLook(Y), { body: m ? 'm' : 'f', expr: f.youExpr || 'soft', eyes: f.youEyes, bust: false });
  // (a beard, round the mouth and down past the jaw; or stubble along it)
  const skin = [YOURS + FI.skin, YOURS + FI.face, ID.neck];
  if (Y.face === 'beard') {
    B.poly([[13.4, 24.5], [15.4, 25.4], [18, 28.4], [21, 28], [24, 28.6], [27, 28], [30, 28.4], [32.6, 25.4], [34.6, 24.5], [34.4, 30.6], [31, 35.6], [24, 38.4], [17, 35.6], [13.6, 30.6]], ID.beard, { over: skin });
    B.line(21, 29, 27, 29, ID.beard, { over: skin });
  } else if (Y.face === 'stubble') {
    for (let y = 27; y <= 35; y++) for (let x = 14; x <= 34; x++) if ((x + y) % 2 === 0 && (y >= 31 || ((x <= 16 || x >= 32) && y >= 28)) && !(y === 31 && x > 20 && x < 28)) B.px(x, y, ID.stubble, { over: [YOURS + FI.skin, YOURS + FI.face] });
  }
}
// Them, across your lap: their legs over your knee, their seat on your lap, their body leaning back into your arm, their head on your
// shoulder; one hand on your chest
function them(P, L, m, f, pose) {
  const FI = Figure.ID, hb = pose.hb, S = pose.S || [hb[0] + 23, hb[1] + 38], Hp = HIPS;
  const shorts = L.bottomsStyle === 'shorts', skirt = L.bottomsStyle === 'skirt', long = L.topStyle === 'long';
  // legs: the far one a little behind, then the near; thighs to the knee, over your knee, the shins hanging, their feet
  const knee = [CX - 18, 73], ankle = [CX - 19.5, 94];
  for (const far of [true, false]) {
    const dx = far ? 4 : 0, dy = far ? -2 : 0, K = [knee[0] + dx, knee[1] + dy], A = [ankle[0] + dx, ankle[1] + dy - 1];
    const bot = far ? FI.bottoms2 : FI.bottoms, skin = far ? FI.skinFar : FI.skinNear, shoe = far ? FI.shoes2 : FI.shoes;
    P.ellipse(A[0] - 2.6, A[1] + 2.4, 4.4, 2.6, shoe);
    P.capsule(K[0], K[1], A[0], A[1], 4.4, 3.2, skirt || shorts ? skin : bot);
    P.capsule(Hp[0] - 4, Hp[1] - 1 + dy, K[0], K[1], 6.8, 4.8, shorts ? skin : bot);
    if (shorts) P.capsule(Hp[0] - 4, Hp[1] - 1 + dy, ...lerp2([Hp[0] - 4, Hp[1] - 1 + dy], K, 0.55), 7.2, 6, bot);
  }
  // their seat, on your lap
  P.ellipse(Hp[0] + 1, Hp[1] - 2, 11, 7.6, FI.bottoms);
  if (skirt) P.poly([[Hp[0] + 10, Hp[1] - 9], [Hp[0] - 6, Hp[1] - 9], [knee[0] + 2, knee[1] - 6.4], [knee[0] - 3.5, knee[1] + 2.5], [knee[0] + 4, knee[1] + 6], [Hp[0] + 12, Hp[1] + 5]], FI.bottoms);
  // body: shoulders a head across, the waist in, the hips; leaning back into your arm, from their seat to their shoulders
  const d = [S[0] - Hp[0], S[1] - Hp[1]], len = Math.hypot(...d), u = [d[0] / len, d[1] / len], v = [-u[1], u[0]];
  const at = (t, w, side) => [Hp[0] + d[0] * t + v[0] * w * side, Hp[1] + d[1] * t + v[1] * w * side];
  const sw = m ? 13 : 12, ww = m ? 10 : 8, hw = m ? 10 : 11;
  // (the shoulders: level, more than the body leans)
  const shL = [S[0] - sw * 0.94, S[1] - sw * 0.2], shR = [S[0] + sw * 0.94, S[1] + sw * 0.2];
  if (!f.noHead) P.capsule(S[0], S[1] - 6, S[0], S[1] + 1, m ? 5 : 4.4, m ? 5.4 : 4.8, FI.neck);
  const torso = [at(0.08, hw, -1), at(0.45, ww, -1), at(0.72, ww + 1, -1), [shL[0], shL[1] + 3], [shL[0] + 2, shL[1]], [S[0], S[1] - 1.4], [shR[0] - 2, shR[1]], [shR[0], shR[1] + 3], at(0.72, ww + 1, 1), at(0.45, ww, 1), at(0.08, hw, 1)];
  P.poly(torso, FI.top);
  if (!long) P.ellipse(S[0], S[1] - 0.6, m ? 4.8 : 4.6, 2.6, FI.neck, { clip: [0, S[1] - 0.8, BW, S[1] + 4] });
  else P.ellipse(S[0], S[1] - 0.8, 3.6, 1.6, FI.neck, { clip: [0, S[1] - 1, BW, S[1] + 3] });
  // their head
  if (f.noHead) return { S };
  Figure.paint(Pix.shift(P, hb[0], hb[1]), L, { body: m ? 'm' : 'f', expr: f.expr, blush: f.blush, eyes: f.eyes, bust: false });
  // their near arm: down their side to the elbow, the forearm across to your chest, their hand on it
  const el = [shL[0] - 3, shL[1] + 13], wr = [CX + 2, 56];
  arm(P, [shL[0] + 1, shL[1] + 2.5], el, wr, 3.2, FI.sleeve, FI.skinNear, long);
  hand(P, wr[0] - 1.5, wr[1] - 1, -0.85, -0.5, 1, FI.skinNear, ID.herFinger, { len: 3.8 });
  return { S };
}
// Your arms, over them: round their back, the forearm round their waist, your hand on their hip; your other arm across their lap, your
// hand on their thigh. Held close: that one round their waist too, your hands together. Stroking their hair: the arm round them comes up,
// your hand on their head, to and fro (f.stroke 0–3).
function yourArms(P, f, pose) {
  const el = [CX + 33, 63];
  if (f.hair) {
    const s = [0, 1, 2, 1][(f.stroke || 0) % 4], hb = pose.hb, cx = hb[0] + 30 - 2 * s, cy = hb[1] + 14 + (s === 1 ? 1 : 0);
    P.capsule(CX + 33, 57, cx + 4, cy + 5, 3.4, 3, ID.sleeve); P.capsule(cx + 4.4, cy + 5.4, cx + 2, cy + 3, 2.6, 2.4, ID.cuff);
    hand(P, cx, cy, -0.6, -0.8, -1, ID.hand, ID.finger, { len: 5 });
  } else {
    P.capsule(el[0], el[1], CX + 25, 68, 3.4, 2.8, ID.sleeve); P.capsule(CX + 25, 68, CX + 22.6, 68.6, 2.8, 2.6, ID.cuff);
    hand(P, CX + 19.4, 68.8, -0.96, 0.25, -1, ID.hand, ID.finger, { len: 4.6 });
  }
  if (f.hold) {
    P.capsule(CX - 16, 63, CX + 2, 65, 3.4, 2.8, ID.sleeve); P.capsule(CX + 2, 65, CX + 4.5, 65.2, 2.8, 2.6, ID.cuff);
    hand(P, CX + 8, 65.6, 1, 0.2, -1, ID.hand, ID.finger, { len: 4.6 });
  } else {
    P.capsule(CX - 16, 63, CX - 12, 66, 3.4, 3, ID.sleeve); P.capsule(CX - 12, 66, CX - 11, 67.4, 3, 2.8, ID.cuff);
    hand(P, CX - 11.6, 70.4, -0.3, 0.95, 1, ID.hand, ID.finger, { len: 4.6 });
  }
}
// ── The kiss: the two of you turned to each other, in profile, your mouths meeting; their hand at your neck ──
// (a head in profile, facing right, in a 28×40 box: hair behind, the skull, the face's line (brow, nose, lips, chin), the ear, an eye closed,
// the brow, a blush; the hair over; the neck below, down to o.neckTo, the collar)
function profile(P, L, m, o) {
  const FI = Figure.ID, st = L.hairStyle;
  if (st === 'long') P.poly([[2, 10], [12, 4], [14, 30], [10, 40], [1, 40], [-1, 24]], FI.hairBack);
  if (st === 'bob') P.poly([[1, 10], [14, 4], [16, 28], [9, 31], [2, 29], [0, 20]], FI.hairBack);
  if (st === 'ponytail') P.capsule(1, 12, -2, 26, 3.4, 2.4, FI.hairBack);
  const nb = o.neckTo || 32;
  P.poly(m ? [[10.6, 23], [18.4, 23], [18.6, nb], [10, nb]] : [[11.4, 23], [17.6, 23], [17.8, nb], [10.8, nb]], FI.neck);
  P.ellipse(12, 13, 11, 11.6, FI.skin);
  P.poly(m ? [[12, 6], [21.5, 6.5], [23.4, 11], [23.6, 13.4], [26, 17.4], [25.6, 18.4], [23.6, 19], [24.2, 20.4], [23.4, 21.4], [24, 22.4], [23.6, 25.6], [20, 28], [14, 26.6], [10, 22]]
    : [[12, 6], [21.4, 6.8], [23, 11], [23.2, 13.4], [25.4, 17], [25, 18], [23.2, 18.6], [23.8, 20.2], [23, 21.2], [23.6, 22.2], [22.8, 24.8], [19.4, 27], [14, 26], [10, 22]], FI.skin);
  P.ellipse(12.4, 15.4, 2.1, 3, FI.skinFar);
  P.line(18.4, 14.6, 21, 14.6, FI.pupil); P.px(18, 15.4, FI.pupil);
  P.line(18, 11.6, 21.6, 11.2, FI.brow); if (m) P.line(18, 10.6, 21.4, 10.4, FI.brow);
  P.px(23.2, 20.8, FI.mouth);
  if (o.blush) for (let x = 18; x <= 21; x++) for (let y = 17; y <= 18; y++) if (o.blush > 1 || (x + y) % 2 === 0) P.px(x, y, FI.blush);
  // hair over: the crown and the back of the head, a fringe at the brow; long and bob fall behind the ear
  if (st === 'shaved') P.ellipse(12, 12, 11.4, 11.8, FI.hair, { clip: [-4, -4, 21, 8.6] });
  else {
    P.ellipse(12, 12, 11.8, 12, FI.hair, { clip: [-4, -4, 22, 9.4] });
    P.poly([[0.4, 8], [9.4, 6], [10.6, 13], [9.6, 21], [4, 22], [0.6, 16]], FI.hair);
    P.poly([[14, 6], [22, 6.6], [22.6, 9.6], [19, 9.4], [16, 10.6]], FI.hair);
    if (st === 'long' || st === 'bob') P.poly([[8, 8], [11, 8], [10.6, st === 'long' ? 30 : 26], [7, st === 'long' ? 34 : 27], [3, 22]], FI.hair);
    if (st === 'ponytail') P.ellipse(1.4, 11.6, 2, 2, FI.hair);
  }
}
// (where the two heads go, each a profile's box, its top-left; your mouths meet at about [CX + 10, 38]; and their shoulders, sat up to you)
const KISS = { you: [CX - 14, 17], them: [CX + 7, 17], S: [CX + 18.5, 48] };
function kiss(P, L, m, Y, f) {
  const FI = Figure.ID, ym = Y.presents === 'masc', yl = yourLook(Y);
  // you: turned to your right, your head bowed to theirs, your chin at your collar
  const [yx, yy] = KISS.you, Q = ids(Pix.shift(P, yx, yy), YOURS);
  profile(Q, yl, ym, { neckTo: 44.6 - yy + 1 });
  const skin = [YOURS + FI.skin];
  if (Y.face === 'beard') Pix.shift(P, yx, yy).poly([[10.6, 19], [13.6, 22], [17, 23.6], [22.4, 22.6], [23.6, 21.6], [24.2, 25.4], [20, 28.6], [14, 27.4], [10, 23]], ID.beard, { over: skin });
  else if (Y.face === 'stubble') for (let y = 21; y <= 28; y++) for (let x = 11; x <= 24; x++) if ((x + y) % 2 === 0) P.px(yx + x, yy + y, ID.stubble, { over: skin });
  // them: sat up, their face turned up to you, from the left; their hand at the back of your neck
  const [tx, ty] = KISS.them, S = KISS.S;
  profile(mirror(Pix.shift(P, 0, ty), tx, 26), L, m, { blush: f.blush || 2, neckTo: S[1] - ty + 1 });
  const wr = [CX - 7, 44];
  arm(P, [S[0] - 4, S[1] + 4], [CX + 6, 60], wr, 3.2, FI.sleeve, FI.skinNear, L.topStyle === 'long');
  hand(P, wr[0] - 1.6, wr[1] - 1.6, -0.6, -0.8, 1, FI.skinNear, ID.herFinger, { len: 3.8 });
}
function picture(o, f) {
  const L = Figure.lookOf(o.look), P = Pix.buffer(BW, BH), m = o.body === 'm', Y = Object.assign({}, YOU, o.you || {}), pose = poseOf(f);
  room(P);
  you(P, Y, f, pose);
  if (f.kiss) {
    // (their body as it is, leaning in to you; their head and yours, turned to each other)
    them(P, L, m, Object.assign({}, f, { noHead: true }), { S: KISS.S });
    kiss(P, L, m, Y, f);
    yourArms(P, Object.assign({}, f, { hair: false }), pose);
  } else {
    them(P, L, m, f, pose);
    yourArms(P, f, pose);
  }
  const big = Pix.render(P, mats(L, !!o.night, Y)), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) out.set(big.subarray(((y + CROP[1]) * BW + CROP[0]) * 4, ((y + CROP[1]) * BW + CROP[0] + W) * 4), y * W * 4);
  return out;
}
// (a still, for the You page: sat as you are, or in a kiss)
const STILL = { expr: 'content', blush: 0, eyes: null, droop: false, hold: false, hair: false, kiss: false, nuzzle: false, stroke: 0 };
const still = (o, f) => ({ w: W, h: H, data: picture(o, Object.assign({}, STILL, f || {})) });
// ── Little things on top: a heart at a kiss, a z or two asleep ──
const HEART = Pix.art(['.oo.oo.', 'oppoPPo', 'opppPpo', 'opppppo', '.opppo.', '..opo..', '...o...'], { o: '#8a2a4a', p: '#e86a8a', P: '#ffd0dc' });
const ZED = Pix.art(['oooo', '...o', '..o.', '.o..', 'oooo'], { o: '#d8e4ff' });
const sprite = A => Pix.toCanvas(A.data, A.w, A.h);
// (where a kiss's heart rises from: above their head; beside their cheek; where your mouths meet. And where a z rises, asleep)
function kissAt(w, f) {
  const { hb } = poseOf(f), at = w === 'lips' || w === 'deep' ? [CX + 10, 36] : w === 'forehead' ? [hb[0] + 22, hb[1] + 4] : [hb[0] + 15, hb[1] + 27];
  return [at[0] - CROP[0], at[1] - CROP[1]];
}
function zedAt(f) { const { hb } = poseOf(f); return [hb[0] + 36 - CROP[0], hb[1] + 4 - CROP[1]]; }

let active = false;
function open(o) {
  return new Promise(resolve => {
    active = true;
    const V0 = o.voice || {}, kisses = o.kisses || ['forehead', 'cheek', 'lips'];
    const st = { warm: o.warm !== false, mins: 0, dozing: false, wants: null, busy: false, react: null, reactT: 0, blinkT: 2 + Math.random() * 3, blink: 0, blinkYT: 3.5 + Math.random() * 3, blinkY: 0, saidT: 0, ended: null, owed: o.owed || null,
      on: { hair: false, hold: false, deep: false }, mood: { comfort: 0, desire: 0 }, open: { lips: false, deep: false }, peckT: 0, nuzzleT: 0, clock: 0,
      tv: !!o.tv, flickT: 0, flickA: 0.1, flickC: [150, 180, 255] };
    const lipsToo = kisses.includes('lips'), close = lipsToo && !!o.intimacy;
    const wrap = el('div'); wrap.id = 'scene'; wrap.classList.add('cuddleview');
    const view = el('div', 'view'), cv = el('canvas', 'main'), phase = el('div', 'phase panel'), said = el('div', 'said panel gone');
    cv.width = W; cv.height = H; view.append(cv, phase, said);
    const phaseT = el('div'), moods = el('div', 'moods'), meter = (label, cls) => { const r = el('div', 'm'), m = el('div', 'meter ' + cls); m.appendChild(el('i')); r.append(el('span', null, label), m); moods.appendChild(r); return m.firstChild; };
    const comfortM = meter('Settled', 'calm'), desireM = close ? meter('Wanting more', 'want') : null;
    phase.append(phaseT, moods);
    const ctl = el('div', 'ctl'), deck = el('div', 'deck'); deck.appendChild(ctl); wrap.append(view, deck); document.body.appendChild(wrap);
    const g = cv.getContext('2d'), base = Pix.canvas(W, H), heart = sprite(HEART), zed = sprite(ZED), fx = [];
    const say = (who, text, secs) => { if (!text) return; said.textContent = pn(text); said.className = 'said panel' + (who === 'you' ? ' you' : ''); st.saidT = secs || 2.6 + text.length / 30; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // (the face: how they are, or how they've just reacted, for a moment; blinking now and then; asleep, eyes closed)
    let picKey = '';
    // (the pose: held close, their hair stroked (to and fro), kissing (or a peck, for a moment), asleep)
    function face() {
      const R = st.react && st.reactT > 0 ? st.react : null, kiss = !st.dozing && (st.on.deep || st.peckT > 0), held = st.on.hold || st.on.hair, nuzzle = !kiss && !st.dozing && st.nuzzleT > 0;
      const expr = st.dozing ? 'sleepy' : kiss ? 'kiss' : nuzzle ? 'content' : R ? R.expr : st.wants ? (st.wants === 'hungry' ? 'pout' : 'concerned') : held && st.warm ? 'content' : st.warm ? 'soft' : 'neutral';
      // (yours: soft; eyes closed, holding them close; looking down at them, asleep; a smirk at their pout; blinking now and then)
      const youExpr = st.on.hold && !st.dozing ? 'content' : R && R.expr === 'pout' ? 'smug' : 'soft';
      const f = { expr, blush: kiss ? 2 : R ? R.blush || 0 : nuzzle ? 1 : 0, eyes: !st.dozing && !kiss && expr !== 'content' && st.blink > 0 ? 'closed' : null, droop: st.dozing,
        hold: st.on.hold, hair: st.on.hair, kiss, nuzzle, stroke: st.on.hair ? Math.floor(st.clock / 0.32) % 4 : 0,
        youExpr, youEyes: youExpr === 'content' ? null : st.dozing ? 'down' : st.blinkY > 0 ? 'closed' : null };
      const key = JSON.stringify(f); if (key === picKey) return; picKey = key;
      Pix.toCanvas(picture(o, f), W, H, base);
    }
    // ── What you can do ──
    function rows(list) {
      ctl.innerHTML = '';
      for (const r of list) {
        if (typeof r === 'string') { ctl.appendChild(el('div', 'lab', r)); continue; }
        const row = el('div', r.length === 3 ? 'two three' : r.length === 2 ? 'two' : '');
        for (const [label, cls, fn] of r) { const b = btn(label, 'big wide ' + (cls || ''), fn); if (cls === 'on' || label in TOGGLE_LABELS) b.setAttribute('aria-pressed', String(cls === 'on')); row.appendChild(b); }
        ctl.appendChild(row);
      }
    }
    const KL = { forehead: 'Forehead', cheek: 'Cheek', lips: 'Lips' }, TOGGLE_LABELS = {};
    // (stroking and holding: on till you tap again, and saying so while they're on)
    const TOGGLE = { hair: ['Stroke {their} hair', 'Stroking {their} hair'], hold: ['Hold {them} close', 'Holding {them} close'], deep: ['Kiss {them} properly', 'Kissing {them}'] };
    for (const k in TOGGLE) for (const l of TOGGLE[k]) TOGGLE_LABELS[l] = true;
    const toggle = k => [TOGGLE[k][st.on[k] ? 1 : 0], st.on[k] ? 'on' : '', () => act(k)];
    function controls() {
      if (st.ended) return rows([]);
      if (st.wants) return rows([[['Off you go', 'go', () => answer(true)], ['A little longer', '', () => answer(false)]]]);
      if (st.dozing) return rows([[toggle('hair'), toggle('hold')], ...(kisses.includes('forehead') ? [[['Kiss {their} forehead', '', () => act('forehead')]]] : []),
        [['Carry {them} to bed', 'go', () => end('carry')], ['Wake {them} gently', '', () => end('wake')]]]);
      const K = kisses.map(k => [KL[k], '', () => act(k)]);
      // (kissing properly, once it's open; and leaning in, stopping just short)
      const more = close ? [...(st.open.deep ? [toggle('deep')] : []), ['Stop just short', '', () => act('tease')]] : [];
      const T = o.talk ? ['Talk', [['Praise {them}', '', () => talk('praise')], ['How was your day?', '', () => talk('day')]]] : [];
      return rows([[toggle('hair'), toggle('hold')], ...(K.length ? ['A kiss', K] : []), ...(more.length ? [more] : []), ...T, [['That’s enough for now', '', () => end('you')]]]);
    }
    function react(r) {
      if (!r) return;
      if (r.text) say('sub', r.text);
      st.react = { expr: r.expr || 'soft', blush: r.blush || 0 }; st.reactT = 2.4;
      if (r.kissed === 'lips') st.peckT = r.stolen ? 1.4 : 0.9;
      // (given back: a kiss, lingering, or a nuzzle into your neck)
      if (r.back === 'nuzzle') st.nuzzleT = 1.6; else if (r.back) st.peckT = Math.max(st.peckT, 1.3);
      if (r.kissed) { const [x, y] = kissAt(r.kissed, { hold: st.on.hold, kiss: r.kissed === 'lips' || r.kissed === 'deep', droop: st.dozing }); for (let k = 0; k < (r.kissed === 'lips' || r.kissed === 'deep' ? 3 : 1); k++) fx.push({ img: heart, x: x - 2 + (k - 1) * 4 * (k ? 1 : 0), y: y - 3, t: -k * 0.25, life: 1.4 }); }
    }
    function act(what) {
      if (st.busy || st.ended) return;
      const r = o.act(what); if (!r) return;
      if (!r.ok) { if (r.reason === 'gone') return finish(null); return; }
      // (a kiss owed, given; the last of it, and it's paid. One they stole isn't yours)
      if (st.owed && !r.stolen && (r.kissed || (st.dozing && what === 'forehead'))) st.owed.kissed++;
      if (st.owed && r.paid) st.owed.paid = true;
      // (on or off; and what a kiss has opened: the lips, or kissing properly)
      if (r.on != null) st.on[what] = r.on;
      if (r.opened) st.open[r.opened] = true;
      // (a kiss while kissing properly: that's stopped, for this)
      const stopped = st.on.deep && (KL[what] != null || what === 'tease'); if (stopped) st.on.deep = false;
      react(r);
      if (r.on != null || r.opened || stopped) controls();
    }
    // (talk, there on your lap: what's said, in turn; then back to the cuddle)
    async function talk(what) {
      if (st.busy || st.ended || !o.talk) return; st.busy = true; rows([]);
      const r = o.talk(what);
      if (!r || r.gone) { st.busy = false; return finish(null); }
      if (st.on.deep) st.on.deep = false;
      for (const x of r.seq || []) {
        if (done) return;
        if (!x || !x.text) continue;
        const secs = Math.max(1.5, 0.7 + x.text.length / 22);
        say(x.who === 'you' ? 'you' : 'sub', x.text, secs + 0.4);
        if (x.who !== 'you') { st.react = { expr: x.expr || 'soft', blush: x.blush || 0 }; st.reactT = secs + 0.4; }
        await wait(secs * 1000);
      }
      if (r.done) r.done();
      st.busy = false; if (!st.ended) controls();
    }
    async function answer(yes) {
      if (st.busy) return; st.busy = true; rows([]);
      say('you', V0.you && V0.you(yes ? 'cuddle_up' : 'cuddle_longer'), 1.4); await wait(1100);
      const r = o.answer(yes); st.busy = false;
      if (!r || !r.ok) return finish(r);
      if (r.longer) { st.wants = null; react(r); controls(); return; }
      say('sub', r.text); st.ended = r; await wait(1800); finish(r);
    }
    async function end(how) {
      if (st.busy || st.ended) return; st.busy = true; rows([]);
      say('you', V0.you && V0.you(how === 'carry' ? 'cuddle_carry' : how === 'wake' ? 'cuddle_wake' : 'cuddle_end'), 1.4); await wait(1100);
      const r = o.end(how); st.ended = r || { ok: false };
      if (r && r.text) { if (how !== 'carry') st.dozing = false; say('sub', r.text); await wait(1900); }
      finish(r);
    }
    // ── The world, ticking under it ──
    let tickAt = performance.now() + TICK;
    function tick() {
      const x = o.tick(); if (!x) return;
      for (const e of x.events || []) {
        if (e.type === 'cuddleDozed') { st.dozing = true; st.wants = null; say('sub', e.text); controls(); }
        else if (e.type === 'cuddleWoke') { st.dozing = false; say('sub', e.text); controls(); }
        else if (e.type === 'cuddleWants') { st.wants = e.why; say('sub', e.text, 6); controls(); }
        else if (e.type === 'cuddlePaid') { if (st.owed) st.owed.paid = true; say('sub', e.text); st.react = { expr: 'happy', blush: 1 }; st.reactT = 2.4; }
        else if (e.type === 'cuddleOpen') { st.open[e.what] = true; say('sub', e.text); st.react = { expr: 'tender', blush: 1 }; st.reactT = 2.6; controls(); }
        else if (e.type === 'cuddleBreath') { st.on.deep = false; say('sub', e.text); st.react = { expr: 'happy', blush: 2 }; st.reactT = 2.6; controls(); }
        // (unasked: a kiss stolen, or a nuzzle)
        else if (e.type === 'cuddleSteal') { say('sub', e.text); st.peckT = 1.4; st.react = { expr: 'smug', blush: 2 }; st.reactT = 2.8; const [hx, hy] = kissAt('lips', { kiss: true, hold: st.on.hold }); for (let k = 0; k < 3; k++) fx.push({ img: heart, x: hx - 2 + (k - 1) * 4, y: hy - 4, t: -0.15 * k, life: 1.4 }); }
        else if (e.type === 'cuddleNuzzle') { say('sub', e.text); st.nuzzleT = 1.8; st.react = { expr: 'content', blush: 1 }; st.reactT = 2.4; }
        else if (e.type === 'cuddleEnded') { st.ended = e; if (e.text) say('sub', e.text); setTimeout(() => finish(e), 1600); controls(); }
      }
      if (!x.state && !st.ended) { st.ended = { ok: false, how: 'gone' }; finish(st.ended); return; }
      if (x.state) {
        const X = x.state; st.mins = X.mins; st.warm = X.warm; if (X.owed) st.owed = X.owed; if (X.tv != null) st.tv = !!X.tv;
        if (X.mood) st.mood = X.mood;
        let redo = false;
        if (X.open) for (const k in X.open) if (!!X.open[k] !== st.open[k]) { st.open[k] = !!X.open[k]; redo = true; }
        if (X.on) for (const k in X.on) if (!!X.on[k] !== st.on[k]) { st.on[k] = !!X.on[k]; redo = true; }
        if (redo && !st.busy && !st.ended) controls();
      }
    }
    // ── Each frame ──
    let raf = 0, last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (now > tickAt && !st.busy && !st.ended) { tickAt = now + TICK; tick(); }
      if (st.reactT > 0) st.reactT -= dt; if (st.peckT > 0) st.peckT -= dt; if (st.nuzzleT > 0) st.nuzzleT -= dt; st.clock += dt;
      if (st.blink > 0) st.blink -= dt; else if ((st.blinkT -= dt) <= 0) { st.blink = 0.14; st.blinkT = 2.5 + Math.random() * 4; }
      if (st.blinkY > 0) st.blinkY -= dt; else if ((st.blinkYT -= dt) <= 0) { st.blinkY = 0.14; st.blinkYT = 3 + Math.random() * 4; }
      if (st.saidT > 0) { st.saidT -= dt; if (st.saidT <= 0) said.classList.add('gone'); }
      face();
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      // (a heart rising from a kiss; asleep, a z now and then, drifting up)
      if (st.dozing && !fx.some(f => f.img === zed && f.t < 0.9)) { const [zx, zy] = zedAt({ droop: true }); fx.push({ img: zed, x: zx, y: zy, t: 0, life: 2.2, drift: 1 }); }
      // (kissing properly: a heart now and then)
      if (st.on.deep && !st.dozing && !fx.some(f => f.img === heart && f.t < 1)) { const [x, y] = kissAt('deep', { kiss: true, hold: st.on.hold }); fx.push({ img: heart, x: x - 2 + Math.round(Math.random() * 4 - 2), y: y - 4, t: 0, life: 1.6 }); }
      // (the telly's light, flickering over the two of you: brighter and dimmer, bluer and warmer, as the picture changes; steady, with less movement)
      if (st.tv) {
        if (!o.still && (st.flickT -= dt) <= 0) { st.flickT = 0.08 + Math.random() * 0.4; st.flickA = 0.09 + Math.random() * 0.17; st.flickC = Math.random() < 0.75 ? [150, 180, 255] : [255, 220, 170]; }
        const [r0, g0, b0] = st.flickC, a = o.still ? 0.14 : st.flickA, G = g.createLinearGradient(0, 0, W, 0);
        G.addColorStop(0, `rgba(${r0},${g0},${b0},${(a * 0.55).toFixed(3)})`); G.addColorStop(1, `rgba(${r0},${g0},${b0},${a.toFixed(3)})`);
        g.fillStyle = G; g.fillRect(0, 0, W, H);
      }
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]; f.t += dt; if (f.t > f.life) { fx.splice(i, 1); continue; } if (f.t < 0) continue;
        g.globalAlpha = Math.min(1, 2.5 * (1 - f.t / f.life)); g.drawImage(f.img, Math.round(f.x + (f.drift || 0) * 4 * f.t), Math.round(f.y - 6 * f.t)); g.globalAlpha = 1;
      }
      phaseT.textContent = pn(st.dozing ? 'Asleep on you' : st.on.deep ? 'Kissing' : `On your lap${st.tv ? ', the telly on' : ''}${owedSaid() || (st.mins >= 1 ? ' · ' + Math.round(st.mins) + ' min' : '')}`);
      comfortM.style.width = Math.round(100 * st.mood.comfort) + '%'; if (desireM) desireM.style.width = Math.round(100 * st.mood.desire) + '%';
      raf = requestAnimationFrame(frame);
    }
    // (owed from a race: how much of it's given, till it's paid)
    function owedSaid() {
      const P = st.owed; if (!P) return '';
      if (P.paid) return ` · ${Math.round(st.mins)} min · paid`;
      return (P.mins ? ` · ${Math.min(P.mins, Math.floor(st.mins))} of ${P.mins} min` : '') + (P.kisses ? ` · ${Math.min(P.kisses, P.kissed)} of ${P.kisses} kiss${P.kisses === 1 ? '' : 'es'}` : '');
    }
    let done = false;
    function finish(r) { if (done) return; done = true; active = false; cancelAnimationFrame(raf); wrap.remove(); resolve(r || st.ended || { ok: false }); }
    controls();
    if (o.ask) { say('you', o.ask, 1.4); if (o.opening) setTimeout(() => { if (!done) say('sub', o.opening); }, 1200); } else if (o.opening) say('sub', o.opening);
    raf = requestAnimationFrame(frame);
  });
}
root.CuddleView = { open, picture, still, W, H, get active() { return active; } };
})(typeof window !== 'undefined' ? window : globalThis);
