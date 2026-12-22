// Subbi: a cuddle. The two of you side by side on the sofa, cuddled up: they lean into you, their head on your shoulder, your arm round
// them; heads to waists, at the room's proportions, you in the jumper the spanking scene gives you (js/ui/scene.js). Both faces are portraits (js/ui/figure.js):
// theirs, which blinks, goes pink at a kiss, and closes its eyes when they doze off; and yours, as you've set yourself on your page. Under it, what you
// can do: stroke their hair and hold them close, on top, each going on till you tap it again, and each with its own pose; then a kiss, on
// the forehead or the cheek, and once the cuddle's mood is far enough along, the lips; then, all the way there, kissing them properly, which
// goes on too; or that's enough for now. The mood's two meters sit with the time, top right: how settled they are, and how much they want
// more of you. Asking to get up, they say so, and it's yours to let them or keep them a little longer; asleep on you, let them sleep, carry
// them to bed, or wake them gently. It runs as long as you're there: the world ticks under it (o.tick), and leaving the app ends it.
//
// Owed from a race (o.owed): how much of it's given shows under the picture ("3 of 10 min · 2 of 5 kisses"), till it's paid.
// They give back, too: kissed back, a nuzzle into your neck, a kiss stolen (the pose leans in, or turns up to you, for a moment). Lean in
// and stop just short (Stop just short), and see what that gets you. Talk, there cuddled up: praise them, or ask about their day (o.talk
// gives what's said, in turn). In front of the telly (o.tv), its light flickers over the two of you (steady, with less movement: o.still).
//
//   CuddleView.open({ look, body, kisses, intimacy, you?, night, warm, ask, opening, tv?, still?, owed?: { mins, kisses, kissed, paid }, voice: { you(key) → text },
//     act(what) → result, talk(what) → { seq: [{ who, text, expr, blush }], done?(), gone? }, answer(yes) → result, end(how) → result,
//     tick() → { events, state: { mins, dozing, wants, warm, owed, tv, mood: { comfort, desire }, open: { lips, deep }, on: { hair, hold, deep } } | null } })
//     → Promise<result>   · CuddleView.active
//   CuddleView.picture(o, f) · still(o, f?) · backdrop({ night? }) (the sofa, no one on it) · parts(o, f, { upright? }) (the picture in its parts,
//     for the sprite sheet: tools/sprites.js) · turn(f) (where their head turns, by pose)
(function (root) {
'use strict';
const { Figure, Pix } = root;
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const W = 120, H = 75, TICK = 2000;
// ── The picture ──
// The two of you side by side on the sofa, cuddled up, seen from the front and close: from your heads to your waists, at the room's
// proportions (js/ui/avatar.js) scaled to the portrait's head (js/ui/figure.js), each head on its shoulders as the portrait's is: a short
// neck, the collar just under the chin. You sit up on the left; they sit on your right, leaning into your side with their head on your
// shoulder, so it's lower than yours and there's room above it for the panel in the corner; their arms down by them. Your arm's round
// them, down your side and behind them, your hand on their far arm. Both faces are portraits: theirs, and yours as you've set yourself on
// your page (World.youLook: skin, hair and its length, a beard or not, a softer jaw if you present feminine), looking out warmly, eyes
// open; long hair falls behind each of you, under everything else. In a kiss, the two of you turn to each other, in profile: you bow your
// head to theirs, and they sit up and reach up to you, a head shorter sat down, whoever they are.
// (drawn in the picture's own coordinates, on a bigger buffer with room round it, so nothing's outlined at the picture's edges)
const PAD = [36, 24], BW = W + 2 * PAD[0], BH = H + PAD[1] + 21;
const CY = 38, C = 33.6;              // (the middle of you, and your collar)
const YB = [CY - 24, C - 37.6];       // (your head: a portrait's box, its top-left; your chin at YB[1] + 35)
const SUB = [CY + 28, 57];            // (their collar, at rest: lower than yours, their head on your shoulder)
const ID = { wall: 40, wallLine: 41, sofaBack: 42, sofaTop: 43, seat: 44, seatFront: 45, floor: 46, plank: 47, frame: 48, art: 49, sofaArm: 50, armTop: 51,
  seam: 52, neck: 60, jumper: 61, fold: 62, legs: 64, legsFar: 65, shoes: 66, beard: 67, stubble: 68, sleeveBack: 69, sleeve: 70, cuff: 71, hand: 72,
  finger: 73, handBack: 75 };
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
  M[ID.sofaBack] = Pix.mat(dim('#6a8a5a'), { z: 0.02, shade: 2 }); M[ID.sofaTop] = Pix.mat(dim('#7a9a68'), { z: 0.021, light: true });
  M[ID.sofaArm] = Pix.mat(dim('#62825a'), { z: 0.03, shade: 2 }); M[ID.armTop] = Pix.mat(dim('#7a9a68'), { z: 0.031, light: true });
  M[ID.seam] = Pix.mat(dim('#4e6a46'), { flat: true });
  // you: your face (a portrait's materials, in your colours, under theirs), neck and jumper
  const Fy = Figure.mats(yourLook(Y)), sk = Pix.mulRamp(Y.skin);
  Fy.forEach((m, i) => { if (m) M[YOURS + i] = Object.assign({}, m, { z: 0.2 + m.z * 0.01 }); });
  M[ID.neck] = Pix.mat(sk, { z: 0.21, shade: 1 });
  M[ID.jumper] = Pix.mat('#6a7a9a', { z: 0.3, shade: 2, cast: true }); M[ID.fold] = Pix.mat('#5a6a8a', { flat: true });
  M[ID.sleeveBack] = Pix.mat('#6a7a9a', { z: 0.305, shade: 1 });
  M[ID.beard] = Pix.mat(Pix.ramp(Y.hair, { light: 0.15 }), { z: 0.29, shade: 1 });
  M[ID.stubble] = Pix.mat(Pix.hex(Pix.mix(Pix.rgb(Y.skin), Pix.rgb(Y.hair), 0.45)), { flat: true });
  // your arms, round them: over them
  M[ID.sleeve] = Pix.mat('#6a7a9a', { z: 40, shade: 1 }); M[ID.cuff] = Pix.mat('#5a6a8a', { z: 40.5 });
  M[ID.hand] = Pix.mat(sk, { z: 41, shade: 1 }); M[ID.finger] = Pix.mat(Pix.hex(sk.d), { flat: true });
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
// (for the sprite sheet (tools/sprites.js): part(n) names the part what's drawn next belongs to; drawing the picture, it does nothing)
let REC = null;
const part = n => { if (REC) REC.cur = n; };
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// (a hand: the back of it, the fingers together, lines between them, and the thumb; pointing along (ux, uy), the thumb on side th)
function hand(P, x, y, ux, uy, th, skin, line, o) {
  const O = o || {}, len = O.len || 4.4, vx = -uy, vy = ux, p = (u, v) => [x + ux * u + vx * v, y + uy * u + vy * v];
  P.ellipse(x, y, 3.1, 3.1, skin);
  for (let k = 0; k < 4; k++) { const v = (k - 1.5) * 1.35, L = len - [0.9, 0, 0.3, 1.5][k]; P.capsule(...p(1.2, v), ...p(1.2 + L, v * 1.08), 1, 0.85, skin); }
  for (let k = 0; k < 3; k++) { const v = (k - 1) * 1.35; P.line(...p(2.2, v), ...p(1.2 + len - 1.2, v * 1.08), line); }
  if (!O.noThumb) P.capsule(...p(-1, th * 2.6), ...p(2, th * 3.8), 1.1, 0.9, skin);
}
// (an arm: shoulder to elbow to wrist, the sleeve to the elbow (tee) or the wrist)
function arm(P, sh, el, wr, r, sleeve, skin, long, name) {
  part(name + '.upper'); P.capsule(sh[0], sh[1], el[0], el[1], r, r * 0.86, long ? sleeve : skin);
  part(name + '.fore'); P.capsule(el[0], el[1], wr[0], wr[1], r * 0.82, r * 0.7, long ? sleeve : skin);
  if (!long) { part(name + '.sleeve'); P.capsule(sh[0], sh[1], ...lerp2(sh, el, 0.5), r + 0.8, r + 0.6, sleeve); }
}
// (a head, painted into a box of its own with room round it (HM), and put into the picture in two goes: the hair behind it first, before
// anything else of theirs or yours, so it's never over a neck; then the rest. Turned a degrees about pv (in the head's own coordinates),
// the top toward you (a < 0: the other way); its face (eyes, brows, mouth, nose, a blush: crisp) moved as its middle is, not turned,
// so it stays as drawn. k: the head's ids moved up by this (yours))
const HB = 64, HM = 8, FI0 = Figure.ID;
const FACE = new Set(['eye', 'lid', 'mouth', 'blush', 'white', 'iris', 'pupil', 'brow', 'teeth', 'tear', 'lip', 'shine', 'nose'].map(k => FI0[k]));
// (the hair behind kept whole on a layer of its own, as it's painted, though the head's painted over it)
function box(paint, k) {
  const B = Pix.buffer(HB, HB), back = Pix.buffer(HB, HB), hb = k + FI0.hairBack;
  B.tap = (i, id) => { if (id === hb) back.m[i] = id; };
  paint(Pix.shift(B, HM, HM)); B.tap = null; B.back = back;
  return B;
}
const turnOf = (pv, a, q) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), x = q[0] - pv[0], y = q[1] - pv[1]; return [pv[0] + c * x + s * y, pv[1] - s * x + c * y]; };
function place(P, B, at, pv, a, back, k, crisp) {
  const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), px = pv[0] + HM, py = pv[1] + HM, ox = at[0] - HM, oy = at[1] - HM;
  const src = back ? B.back : B, isBack = id => id === k + FI0.hairBack, feat = id => !!crisp && FACE.has(id - k);
  for (let y = -10; y < HB + 10; y++) for (let x = -10; x < HB + 10; x++) {
    const dx = x + 0.5 - px, dy = y + 0.5 - py; let id = a ? src.get(Math.floor(px + dx * c - dy * s), Math.floor(py + dx * s + dy * c)) : src.get(x, y);
    if (!id || (!back && isBack(id))) continue;
    if (feat(id)) id = k + FI0.skin;
    P.px(ox + x, oy + y, id);
  }
  if (back || !crisp) return;
  const [mx, my] = faceMove(pv, a), hair = [k + FI0.hair, k + FI0.hairBack];
  for (let y = 0; y < HB; y++) for (let x = 0; x < HB; x++) { const id = B.get(x, y); if (id && feat(id)) P.px(ox + x + mx, oy + y + my, id, { not: hair }); }
}
// (how far a turned portrait's face moves: its middle, turned about pv)
const faceMove = (pv, a) => { const q = turnOf(pv, a, [24, 25]); return [Math.round(q[0] - 24), Math.round(q[1] - 25)]; };
// ── Where everything goes, by pose ──
// Their head on your shoulder; held close, all of them nearer, tucked into your side; nuzzling into your neck; asleep, heavier, slid down
// onto your chest. Their body leans in with their head (lean, at the collar, none at the waist), so the collar stays under the chin and
// the neck's never stretched across to it. The kiss is its own picture (KISS, below).
function poseOf(f) {
  const B = f.hold ? [SUB[0] - 5, SUB[1] - 1] : SUB;   // (where they sit)
  const d = f.droop ? [-3, 3, 14] : f.nuzzle ? [-4, 0, 13] : f.hold ? [0, 1, 11] : [0, 0, 9], lean = d[0] - 1;
  return { S: [B[0] + lean, B[1]], hb: [B[0] - 26 + d[0], B[1] - 38 + d[1]], tip: d[2], lean };
}
// (their body, leaning in: points given as if their collar were straight over their waist, moved less and less from the collar down)
const bend = (S, lean) => ([x, y]) => [x - lean * Math.max(0, Math.min(1, (y - S[1]) / (H + 6 - S[1]))), y];
const bodyOf = (f, pose) => (f.kiss ? { S: KISS.S, at: bend(KISS.S, KISS.lean2) } : { S: pose.S, at: bend(pose.S, pose.lean) });
// (the kiss: the two of you turned to each other, in profile, your mouths meeting. Sat as you are, a head taller than them: you bow your
// head to theirs and lean a little (lean, at your collar, less further down; shift, all of you, to make room), and they sit up and reach up
// to you, their face turned up. Each head a profile's box, its top-left (at), turned a degrees about the top of its neck (pv); their mouth
// just by yours; where your collar and theirs (S) go; where your mouths meet (lips))
const KISS = (() => {
  const shift = -8, lean = [1, 8], col = [CY + shift + lean[0], C + lean[1]];
  const you = { pv: [14.5, 24], a: -14 }, them = { pv: [11.5, 24], a: -26 };
  you.at = [Math.round(col[0] - you.pv[0]), Math.round(col[1] - 8 - you.pv[1])];
  const ym = turnOf(you.pv, you.a, [23.5, 21.5]), tm = turnOf(them.pv, them.a, [2.5, 21.5]);
  them.at = [Math.round(you.at[0] + ym[0] + 1 - tm[0]), Math.round(you.at[1] + ym[1] - tm[1])];
  return { shift, lean, col, you, them, S: [them.at[0] + them.pv[0] - 1.5, them.at[1] + them.pv[1] + 7.5], lean2: -3, lips: [you.at[0] + ym[0], you.at[1] + ym[1]] };
})();
// (a neck in profile: from the top of it, under the jaw, to the collar)
function neck(P, top, col, w, id) { P.poly([[top[0] - w / 2, top[1] - 3], [top[0] + w / 2, top[1] - 3], [col[0] + w / 2 + 0.6, col[1] + 0.4], [col[0] - w / 2 - 0.6, col[1] + 0.4]], id); }
// The room behind: the wall and a picture on it, the sofa's back behind your shoulders, its arm at their side.
function room(P) {
  part('couch');
  P.rect(-PAD[0], -PAD[1], BW, PAD[1] + 40, ID.wall); for (let x = 3; x < W + PAD[0]; x += 11) P.rect(x, -PAD[1], 1, PAD[1] + 40, ID.wallLine);
  P.rect(1, 6, 14, 12, ID.frame); P.rect(3, 8, 10, 8, ID.art);
  P.rect(-PAD[0], 38, BW, H, ID.sofaBack); P.capsule(-PAD[0], 38.5, W + PAD[0], 38.5, 4.5, 4.5, ID.sofaTop);
  P.rect(CY + 14, 45, 1, H, ID.seam);
  P.rect(W - 11, 60, 30, H, ID.sofaArm); P.capsule(W - 7, 60, W + 20, 60, 6, 6, ID.armTop);
}
// You, sat up: your neck and body, in your jumper, to the waist; your arm on the far side down by you; your arm round them, behind them
// (its hand on their far arm drawn after them); your face
function you(P, Y, f, pose, Hd) {
  const m = Y.presents === 'masc', k = m ? 1 : 0.88, cx = midOf(f), X = dx => cx + dx * k;
  // (leaning in to kiss them: the top of you moved over and down, the near shoulder lower, less and less to the waist)
  const T = f.kiss ? ([x, y]) => { const t = Math.max(0, Math.min(1, (C + 34 - y) / 34)); return [x + KISS.lean[0] * t, y + KISS.lean[1] * t + (x - cx) * 0.1 * t]; } : p => p;
  part('you.neck'); if (!f.kiss) P.rect(CY - (m ? 5 : 4.5), C - 9, m ? 10 : 9, 10, ID.neck);
  const side = s => [[X(s * 7.5), C], [X(s * 12.5), C + 0.8], [X(s * 16), C + 3], [X(s * 17), C + 7], [X(s * 15.6), C + 15], [X(s * 14), C + 30], [X(s * 14.6), H + 6]];
  part('you.body'); P.poly([...side(-1), ...side(1).reverse()].map(T), ID.jumper);
  const col = T([cx, C]);
  P.ellipse(col[0], col[1], m ? 4.8 : 4.4, 2.8, ID.neck, { clip: [-PAD[0], col[1] - 0.4, W + PAD[0], col[1] + 6] });
  P.line(...T([cx - 4, C + 14]), cx - 5, C + 34, ID.fold);
  // your arm on the far side, down by you, the forearm along your thigh (holding them close, it comes across: drawn after them)
  part('you.armFar.upper'); P.capsule(...T([X(-15.4), C + 6]), ...T([X(-17.6), C + 26]), 4.2, 3.8, ID.sleeveBack);
  part('you.armFar.fore'); if (!f.hold) P.capsule(...T([X(-17.6), C + 26]), X(-12), C + 46, 3.8, 3.4, ID.sleeveBack);
  // your arm round them, behind them: down your side, behind their near shoulder, then across their back to their far arm; stroking their
  // hair, up behind their head; kissing, round their shoulders
  const { S, at } = bodyOf(f, pose), sh = T([X(15.4), C + 6]);
  part('you.armRound');
  if (f.hair && !f.kiss) P.capsule(...sh, S[0] + 16, 47, 4, 3.6, ID.sleeveBack);
  else if (f.kiss) P.capsule(...sh, S[0] + 13, S[1] + 5, 4, 3.6, ID.sleeveBack);
  else { const el = at([S[0] - 9, S[1] - 2]), to = at([S[0] + 13, S[1] + 5]); P.capsule(...sh, ...el, 4, 3.8, ID.sleeveBack); P.capsule(...el, ...to, 3.8, 3.4, ID.sleeveBack); }
  if (!f.kiss) yourFace(P, Y, Hd.you);
}
// (the middle of you: in a kiss, all of you a little over, to make room)
const midOf = f => CY + (f.kiss ? KISS.shift : 0);
// (the heads, each in its box: yours and theirs, face on; in a kiss, in profile, theirs facing you. Then the hair behind each, before
// anything else of yours or theirs)
function heads(L, m, Y, f) {
  const ym = Y.presents === 'masc', yl = yourLook(Y), soft = e => (e === 'soft' ? 'open' : null);
  if (f.kiss) return {
    you: box(B => profile(ids(B, YOURS), yl, ym, { beard: Y.face }), YOURS),
    them: box(B => profile(mirror(B, 0, 26), L, m, { blush: f.blush || 2 }), 0) };
  const ye = f.youExpr || 'soft';
  return {
    you: box(B => Figure.paint(ids(B, YOURS), yl, { body: ym ? 'm' : 'f', expr: ye, eyes: f.youEyes || soft(ye), bust: false }), YOURS),
    them: box(B => Figure.paint(B, L, { body: m ? 'm' : 'f', expr: f.expr, blush: f.blush, eyes: f.eyes || soft(f.expr), bust: false }), 0) };
}
function backs(P, Hd, f, pose) {
  const up = REC && REC.upright;
  if (f.kiss) {
    part('you.profile.hairBack'); place(P, Hd.you, KISS.you.at, KISS.you.pv, up ? 0 : KISS.you.a, true, YOURS);
    part('them.profile.hairBack'); place(P, Hd.them, KISS.them.at, KISS.them.pv, up ? 0 : KISS.them.a, true, 0);
    return;
  }
  part('you.hairBack'); place(P, Hd.you, YB, [24, 35], 0, true, YOURS);
  part('them.hairBack'); place(P, Hd.them, pose.hb, [24, 35], up ? 0 : pose.tip, true, 0);
}
function yourFace(P, Y, Hb) {
  const B = Pix.shift(P, YB[0], YB[1]), FI = Figure.ID;
  part('you.head'); place(P, Hb, YB, [24, 35], 0, false, YOURS, true);
  part('you.beard');
  // (a beard, round the mouth and down past the jaw; or stubble along it)
  const skin = [YOURS + FI.skin, YOURS + FI.face, ID.neck];
  if (Y.face === 'beard') {
    B.poly([[13.4, 24.5], [15.4, 25.4], [18, 28.4], [21, 28], [24, 28.6], [27, 28], [30, 28.4], [32.6, 25.4], [34.6, 24.5], [34.4, 30.6], [31, 35.6], [24, 38.4], [17, 35.6], [13.6, 30.6]], ID.beard, { over: skin });
    B.line(21, 29, 27, 29, ID.beard, { over: skin });
  } else if (Y.face === 'stubble') {
    for (let y = 27; y <= 35; y++) for (let x = 14; x <= 34; x++) if ((x + y) % 2 === 0 && (y >= 31 || ((x <= 16 || x >= 32) && y >= 28)) && !(y === 31 && x > 20 && x < 28)) B.px(x, y, ID.stubble, { over: [YOURS + FI.skin, YOURS + FI.face] });
  }
}
// Them, beside you: leaning into your side, the near shoulder tucked against you, both arms down by them; their head on your shoulder.
// (In a kiss, sat up and turned to you: their head is drawn in profile, after.)
function them(P, L, m, f, pose, Hd) {
  const FI = Figure.ID, { S, at } = bodyOf(f, pose), hb = pose.hb, long = L.topStyle === 'long', A = (...q) => q.map(at);
  const sw = m ? 15 : 13.5, ww = m ? 12.5 : 10.5;
  // (the neck, short and straight, from under their chin (where the head's turned about) down to the collar, their body leaning in with it)
  part('them.neck');
  if (!f.kiss) { const t = [hb[0] + 24, hb[1] + 31], w = m ? 10 : 8.6; P.poly([[t[0] - w / 2, t[1]], [t[0] + w / 2, t[1]], [S[0] + w / 2 + 0.4, S[1] + 1], [S[0] - w / 2 - 0.4, S[1] + 1]], FI.neck); }
  // their arms, down by them (under the body's edges)
  arm(P, ...A([S[0] + sw - 1.6, S[1] + 4.6], [S[0] + sw + 1.2, S[1] + 17], [S[0] + sw - 0.6, S[1] + 30]), 3.2, FI.sleeve, FI.skinNear, long, 'them.armFar');
  arm(P, ...A([S[0] - sw + 1.6, S[1] + 4.6], [S[0] - sw - 1.2, S[1] + 17], [S[0] - sw + 0.6, S[1] + 30]), 3.2, FI.sleeve, FI.skinNear, long, 'them.armNear');
  part('them.body'); P.poly(A([S[0] - 5.5, S[1] - 0.4], [S[0] - sw + 2, S[1] + 1.8], [S[0] - sw, S[1] + 5.4], [S[0] - sw + 0.6, S[1] + 13], [S[0] - ww - 1, H + 6], [S[0] + ww + 2, H + 6],
    [S[0] + sw - 0.6, S[1] + 12], [S[0] + sw, S[1] + 4], [S[0] + sw - 2, S[1] + 0.6], [S[0] + 5.5, S[1] - 0.6]), FI.top);
  if (!long) P.ellipse(S[0], S[1] - 0.4, m ? 4.8 : 4.6, 2.6, FI.neck, { clip: [-PAD[0], S[1] - 0.6, W + PAD[0], S[1] + 4] });
  else P.ellipse(S[0], S[1] - 0.6, 3.6, 1.6, FI.neck, { clip: [-PAD[0], S[1] - 0.8, W + PAD[0], S[1] + 3] });
  part('them.head'); if (!f.kiss) place(P, Hd.them, hb, [24, 35], REC && REC.upright ? 0 : pose.tip, false, 0, true);
}
// Your arms, over them: your hand over their far shoulder, on their arm. Held close, your other arm across you both, your hand at their
// waist. Stroking their hair: the arm round them up behind their head, your hand on it, to and fro (f.stroke 0–3).
function yourArms(P, m, f, pose) {
  const { S, at: bent } = bodyOf(f, pose), sw = m ? 15 : 13.5, F = bent([S[0] + sw, S[1] + 4]);
  if (f.hair && !f.kiss) {
    const s = [0, 1, 2, 1][(f.stroke || 0) % 4], hb = pose.hb, cx = hb[0] + 31 - 2 * s, cy = hb[1] + 11 + (s === 1 ? 1 : 0);
    part('you.armHair'); P.capsule(S[0] + 16, 47, cx + 4, cy + 4, 3.4, 3, ID.sleeve); P.capsule(cx + 4.4, cy + 4.4, cx + 2.2, cy + 2.4, 2.6, 2.4, ID.cuff);
    part('you.handHair'); hand(P, cx, cy, -0.85, -0.5, -1, ID.hand, ID.finger, { len: 5 });
  } else {
    part('you.hand'); hand(P, F[0] + 2.2, F[1] + 4.6, -0.36, 0.93, 1, ID.hand, ID.finger, { len: 4.4 });
  }
  if (f.hold) {
    const el = [midOf(f) - 17.6, C + 26], at = bent([S[0] + 7, S[1] + 15]);
    part('you.armHold'); P.capsule(el[0], el[1], at[0] - 4, at[1], 3.6, 3, ID.sleeve); P.capsule(at[0] - 4, at[1], at[0] - 1.6, at[1] - 0.2, 2.8, 2.6, ID.cuff);
    part('you.handHold'); hand(P, at[0] + 1.6, at[1] - 0.4, 0.96, -0.2, -1, ID.hand, ID.finger, { len: 4.6 });
  }
}
// ── The kiss: the two of you turned to each other, in profile, your mouths meeting ──
// (a head in profile, facing right, in a 28×40 box: hair behind, the skull, the face's line (brow, nose, lips, chin), the ear, an eye closed,
// the brow, a blush; the hair over; the neck below, down to o.neckTo, the collar)
function profile(P, L, m, o) {
  const FI = Figure.ID, st = L.hairStyle;
  if (st === 'long') P.poly([[2, 10], [12, 4], [14, 30], [10, 40], [1, 40], [-1, 24]], FI.hairBack);
  if (st === 'bob') P.poly([[1, 10], [14, 4], [16, 28], [9, 31], [2, 29], [0, 20]], FI.hairBack);
  if (st === 'ponytail') P.capsule(1, 12, -2, 26, 3.4, 2.4, FI.hairBack);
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
  // (yours: a beard, round the mouth and along the jaw; or stubble)
  if (o.beard === 'beard') P.poly([[10.6, 19], [13.6, 22], [17, 23.6], [22.4, 22.6], [23.6, 21.6], [24.2, 25.4], [20, 28.6], [14, 27.4], [10, 23]], ID.beard, { over: [FI.skin] });
  else if (o.beard === 'stubble') for (let y = 21; y <= 28; y++) for (let x = 11; x <= 24; x++) if ((x + y) % 2 === 0) P.px(x, y, ID.stubble, { over: [FI.skin] });
}
function kiss(P, m, Y, Hd) {
  const FI = Figure.ID, up = REC && REC.upright, K = KISS, top = h => [h.at[0] + h.pv[0], h.at[1] + h.pv[1]];
  // you: turned to your right, your head bowed to theirs; them: sat up, their face turned up to yours, from the right
  part('you.neck'); neck(P, top(K.you), K.col, Y.presents === 'masc' ? 8 : 6.4, ID.neck);
  part('you.profile'); place(P, Hd.you, K.you.at, K.you.pv, up ? 0 : K.you.a, false, YOURS);
  part('them.neck'); neck(P, top(K.them), K.S, m ? 8 : 6.4, FI.neck);
  part('them.profile'); place(P, Hd.them, K.them.at, K.them.pv, up ? 0 : K.them.a, false, 0);
}
function draw(P, o, f) {
  const L = Figure.lookOf(o.look), Q = Pix.shift(P, PAD[0], PAD[1]), m = o.body === 'm', Y = Object.assign({}, YOU, o.you || {}), pose = poseOf(f);
  const Hd = heads(L, m, Y, f);
  room(Q);
  backs(Q, Hd, f, pose);
  you(Q, Y, f, pose, Hd);
  them(Q, L, m, f, pose, Hd);
  if (f.kiss) kiss(Q, m, Y, Hd);
  yourArms(Q, m, f, pose);
  return mats(L, !!o.night, Y);
}
// (the picture's frame, out of the bigger buffer)
function crop(big) {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) out.set(big.subarray(((y + PAD[1]) * BW + PAD[0]) * 4, ((y + PAD[1]) * BW + PAD[0] + W) * 4), y * W * 4);
  return out;
}
function picture(o, f) { const P = Pix.buffer(BW, BH); return crop(Pix.render(P, draw(P, o, f))); }
// ── For the sprite sheet (tools/sprites.js) ──
// The sofa and the wall, no one on it. And the picture in its parts, each drawn alone (outlined all round, and whole where something
// else covers it): { name, x, y (where it goes in the picture), w, h, data }, in the order they're drawn. A head comes apart into the hair
// behind it, the head, its face (eyes, brows, mouth, a blush) and the hair over it; drawn upright (o.upright), for turning about its chin.
function backdrop(o) {
  const P = Pix.buffer(BW, BH); room(Pix.shift(P, PAD[0], PAD[1]));
  return { w: W, h: H, data: crop(Pix.render(P, mats(Figure.lookOf((o && o.look) || {}), !!(o && o.night), YOU))) };
}
function parts(o, f, opts) {
  const P = Pix.buffer(BW, BH), bufs = new Map(), FI = Figure.ID;
  // (a head's pixels, by what they are: yours are the portrait's ids moved up)
  const split = (n, id) => {
    if (!/(head|profile)$/.test(n)) return n;
    const k = id >= YOURS ? id - YOURS : id, base = n.replace(/\.head$/, '');
    return k === FI.hairBack ? base + '.hairBack' : k === FI.hair ? base + '.hair' : FACE.has(k) ? base + '.face' : k === ID.beard || k === ID.stubble ? base + '.beard' : n;
  };
  REC = { cur: null, upright: !!(opts && opts.upright) };
  // (a head's parts in the order they go one over another, whichever pixel comes first)
  const make = n => { if (!bufs.has(n)) bufs.set(n, new Uint8Array(BW * BH)); };
  P.tap = (i, id) => {
    const g = REC.cur; if (!g || g === 'couch') return;
    const n = split(g, id);
    if (!bufs.has(n)) { if (n !== g || /(head|profile)$/.test(g)) { const b = g.replace(/\.head$/, ''); [b + '.hairBack', g, b + '.face', b + '.beard', b + '.hair'].forEach(make); } else make(n); }
    bufs.get(n)[i] = id;
  };
  let M; try { M = draw(P, o, Object.assign({}, STILL, f || {})); } finally { REC = null; P.tap = null; }
  const out = [], t = new Uint8Array(BW * BH);
  for (const [name, m] of bufs) {
    let x0 = BW, y0 = BH, x1 = -1, y1 = -1;
    for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % BW, y = (i - x) / BW; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) continue;
    const img = Pix.render({ w: BW, h: BH, m, t }, M), w = x1 - x0 + 1, h = y1 - y0 + 1, data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) data.set(img.subarray(((y + y0) * BW + x0) * 4, ((y + y0) * BW + x1 + 1) * 4), y * w * 4);
    out.push({ name, x: x0 - PAD[0], y: y0 - PAD[1], w, h, data });
  }
  return out;
}
// (where the heads turn, by pose, for putting the parts back together: which parts, about where, by how many degrees (the top toward you;
// less than 0, the other way); and how far the face moves, not turned)
function turn(f) {
  const F = Object.assign({}, STILL, f || {}), p = poseOf(F), K = KISS, at = h => [h.at[0] + h.pv[0], h.at[1] + h.pv[1]];
  const head = (b, list) => list.map(x => b + x);
  if (F.kiss) return [{ parts: head('you.profile', ['', '.hairBack', '.face', '.beard', '.hair']), pivot: at(K.you), tip: K.you.a },
    { parts: head('them.profile', ['', '.hairBack', '.face', '.hair']), pivot: at(K.them), tip: K.them.a }];
  return [{ parts: head('them.', ['hairBack', 'head', 'face', 'hair']), pivot: [p.hb[0] + 24, p.hb[1] + 35], tip: p.tip, face: faceMove([24, 35], p.tip), crisp: 'them.face' }];
}
// (a still, for the You page: sat as you are, or in a kiss)
const STILL = { expr: 'soft', blush: 0, eyes: null, droop: false, hold: false, hair: false, kiss: false, nuzzle: false, stroke: 0 };
const still = (o, f) => ({ w: W, h: H, data: picture(o, Object.assign({}, STILL, f || {})) });
// ── Little things on top: a heart at a kiss, a z or two asleep ──
const HEART = Pix.art(['.oo.oo.', 'oppoPPo', 'opppPpo', 'opppppo', '.opppo.', '..opo..', '...o...'], { o: '#8a2a4a', p: '#e86a8a', P: '#ffd0dc' });
const ZED = Pix.art(['oooo', '...o', '..o.', '.o..', 'oooo'], { o: '#d8e4ff' });
const sprite = A => Pix.toCanvas(A.data, A.w, A.h);
// (where a kiss's heart rises from: above their head; beside their cheek, the side by you; where your mouths meet. And where a z rises,
// asleep: off the side of their head, away from you, drifting out from under the panel rather than up into it)
function kissAt(w, f) {
  const { hb } = poseOf(f);
  return w === 'lips' || w === 'deep' ? [Math.round(KISS.lips[0]), Math.round(KISS.lips[1]) - 1] : w === 'forehead' ? [hb[0] + 20, hb[1] + 6] : [hb[0] + 14, hb[1] + 26];
}
function zedAt(f) { const { hb } = poseOf(f); return [hb[0] + 36, hb[1] + 12]; }

let active = false;
function open(o) {
  return new Promise(resolve => {
    active = true;
    const V0 = o.voice || {}, kisses = o.kisses || ['forehead', 'cheek', 'lips'];
    const st = { warm: o.warm !== false, mins: 0, dozing: false, wants: null, busy: false, react: null, reactT: 0, blinkT: 2 + Math.random() * 3, blink: 0, blinkYT: 3.5 + Math.random() * 3, blinkY: 0, saidT: 0, ended: null, owed: o.owed || null,
      on: { hair: false, hold: false, deep: false }, mood: { comfort: 0, desire: 0 }, open: { lips: false, deep: false }, peckT: 0, nuzzleT: 0, clock: 0,
      tv: !!o.tv, flickT: 0, flickA: 0.1, flickC: [150, 180, 255], talking: false };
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
      if (st.wants === 'more') return rows([[['Yes', 'go', () => answer(true)], ['Not now', '', () => answer(false)]]]);
      if (st.wants) return rows([[['Off you go', 'go', () => answer(true)], ['A little longer', '', () => answer(false)]]]);
      if (st.dozing) return rows([[toggle('hair'), toggle('hold')], ...(kisses.includes('forehead') ? [[['Kiss {their} forehead', '', () => act('forehead')]]] : []),
        [['Carry {them} to bed', 'go', () => end('carry')], ['Wake {them} gently', '', () => end('wake')]]]);
      const K = kisses.map(k => [KL[k], '', () => act(k)]);
      // (kissing properly, once it's open; and leaning in, stopping just short)
      const more = close ? [...(st.open.deep ? [toggle('deep')] : []), ['Stop just short', '', () => act('tease')]] : [];
      // (once they're wanting more: Come to bed, yours to ask)
      if (close && st.canBed) more.push(['Come to bed?', '', () => bed()]);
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
      // (stroking their hair or holding them goes on under a talk; anything else cuts it short)
      const under = st.talking && (what === 'hair' || what === 'hold');
      if (!under) hush();
      const r = o.act(what); if (!r) return;
      if (!r.ok) { if (r.reason === 'gone') return finish(null); return; }
      // (a kiss owed, given; the last of it, and it's paid. One they stole isn't yours)
      if (st.owed && !r.stolen && (r.kissed || (st.dozing && what === 'forehead'))) st.owed.kissed++;
      if (st.owed && r.paid) st.owed.paid = true;
      // (on or off; and what a kiss has opened: the lips, or kissing properly)
      if (r.on != null) st.on[what] = r.on;
      if (under) { if (r.on != null) controls(); return; }
      if (r.opened) st.open[r.opened] = true;
      // (a kiss while kissing properly: that's stopped, for this)
      const stopped = st.on.deep && (KL[what] != null || what === 'tease'); if (stopped) st.on.deep = false;
      react(r);
      if (r.on != null || r.opened || stopped) controls();
    }
    // (talk, there cuddled up: what's said, in turn, the controls staying where they are; tapping anything but stroking or holding them, or
    // another talk, cuts the rest of it short (what's said has already counted: this is just its telling))
    let talkN = 0;
    function hush() { if (!st.talking) return; talkN++; st.talking = false; st.saidT = 0; said.classList.add('gone'); }
    async function talk(what) {
      if (st.busy || st.ended || !o.talk) return;
      hush();
      const r = o.talk(what);
      if (!r || r.gone) return finish(null);
      stopKissing();
      const n = ++talkN; st.talking = true;
      for (const x of r.seq || []) {
        if (done || n !== talkN) break;
        if (!x || !x.text) continue;
        const secs = Math.max(1.5, 0.7 + x.text.length / 22);
        say(x.who === 'you' ? 'you' : 'sub', x.text, secs + 0.4);
        if (x.who !== 'you') { st.react = { expr: x.expr || 'soft', blush: x.blush || 0 }; st.reactT = secs + 0.4; }
        await wait(secs * 1000);
      }
      if (r.done && !done) r.done();
      if (n === talkN) st.talking = false;
    }
    // (talking, or that's enough: the kissing stops, there and then)
    function stopKissing() { st.peckT = 0; if (!st.on.deep) return; st.on.deep = false; if (!st.busy) controls(); }
    // (Come to bed: yes, and it's over to the fade; not now, and you're still cuddled up)
    async function bed() {
      if (st.busy || st.ended) return; hush(); stopKissing(); st.busy = true; rows([]);
      say('you', V0.you && V0.you('bed_ask'), 1.4); await wait(1100);
      const r = o.act('bed'); st.busy = false;
      if (!r || !r.ok) { if (r && r.reason === 'gone') return finish(null); controls(); return; }
      react(r);
      if (r.bed) { st.ended = r; await wait(1800); return finish(r); }
      st.canBed = false; controls();
    }
    async function answer(yes) {
      if (st.busy) return; hush(); stopKissing(); st.busy = true; rows([]);
      const more = st.wants === 'more';
      say('you', V0.you && V0.you(more ? (yes ? 'bed_yes' : 'bed_no') : yes ? 'cuddle_up' : 'cuddle_longer'), 1.4); await wait(1100);
      const r = o.answer(yes); st.busy = false;
      if (!r || !r.ok) return finish(r);
      if (r.longer) { st.wants = null; react(r); controls(); return; }
      say('sub', r.text); st.ended = r; await wait(1800); finish(r);
    }
    async function end(how) {
      if (st.busy || st.ended) return; hush(); stopKissing(); st.busy = true; rows([]);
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
        if (X.canBed != null && !!X.canBed !== !!st.canBed) { st.canBed = !!X.canBed; redo = true; }
        if (X.open) for (const k in X.open) if (!!X.open[k] !== st.open[k]) { st.open[k] = !!X.open[k]; redo = true; }
        if (X.on) for (const k in X.on) if (!!X.on[k] !== st.on[k]) { st.on[k] = !!X.on[k]; redo = true; }
        if (redo && !st.busy && !st.ended) controls();
      }
    }
    // ── Each frame ──
    let raf = 0, last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (now > tickAt && !st.busy && !st.talking && !st.ended) { tickAt = now + TICK; tick(); }
      if (st.reactT > 0) st.reactT -= dt; if (st.peckT > 0) st.peckT -= dt; if (st.nuzzleT > 0) st.nuzzleT -= dt; st.clock += dt;
      if (st.blink > 0) st.blink -= dt; else if ((st.blinkT -= dt) <= 0) { st.blink = 0.14; st.blinkT = 2.5 + Math.random() * 4; }
      if (st.blinkY > 0) st.blinkY -= dt; else if ((st.blinkYT -= dt) <= 0) { st.blinkY = 0.14; st.blinkYT = 3 + Math.random() * 4; }
      if (st.saidT > 0) { st.saidT -= dt; if (st.saidT <= 0) said.classList.add('gone'); }
      face();
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      // (a heart rising from a kiss; asleep, a z now and then, drifting up)
      if (st.dozing && !fx.some(f => f.img === zed && f.t < 0.9)) { const [zx, zy] = zedAt({ droop: true }); fx.push({ img: zed, x: zx, y: zy, t: 0, life: 2.2, drift: 1.2, rise: 2.4 }); }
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
        g.globalAlpha = Math.min(1, 2.5 * (1 - f.t / f.life)); g.drawImage(f.img, Math.round(f.x + (f.drift || 0) * 4 * f.t), Math.round(f.y - (f.rise != null ? f.rise : 6) * f.t)); g.globalAlpha = 1;
      }
      phaseT.textContent = pn(st.dozing ? 'Asleep on you' : st.on.deep ? 'Kissing' : `Cuddled up${st.tv ? ', the telly on' : ''}${owedSaid() || (st.mins >= 1 ? ' · ' + Math.round(st.mins) + ' min' : '')}`);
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
root.CuddleView = { open, picture, still, backdrop, parts, turn, W, H, get active() { return active; } };
})(typeof window !== 'undefined' ? window : globalThis);
