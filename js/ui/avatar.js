// Subbi: the sub in the room, drawn the way Habbo's avatars are: hand-drawn parts (head, torso, arms, legs, shoes, hair, a skirt) laid over one
// another and coloured from their look, each part outlined dark against what's behind it, with one shade on the side away from the light.
// Three-quarter views only: facing you (and to the right) or facing away (and to the right), mirrored for the left. A bigger head than the
// old 5½-head figure, for a face you can read, but still an adult's build: long legs, a waist, shoulders and hips (about 4½ heads).
//
//   Avatar.draw(look, { body: 'f'|'m', facing: 'front'|'back', pose: 'stand'|'walk'|'sit'|'floor', frame, eyes: 'open'|'closed', blush, flip })
//   → { w, h, data, ax, ay } (ax, ay: where their feet are, to stand them on a spot) · Avatar.W · Avatar.H
(function (root) {
'use strict';
const Pix = root.Pix || require('./pix.js');
const W = 28, H = 58, AX = 14, AY = 55;

// ── The parts: '.' nothing, 'x' the part's colour, 'X' its shade, 'l' its light, 'o' its outline ──
const T = {
  // (the head from the front, turned to the right: the face on the right, the ear on the left)
  headF: [
    '....xxxxxx...',
    '..xxxxxxxxxx.',
    '.xxxxxxxxxxxx',
    '.xxxxxxxxxxxx',
    'xxxxxxxxxxxxx',
    'xxxxxxxxxxxxx',
    'xXXxxxxxxxxxx',
    'xXXxxxxxxxxxx',
    '.xxxxxxxxxxxx',
    '..xxxxxxxxxx.',
    '...Xxxxxxxxx.',
    '.....XXXXX...',
  ],
  headB: [
    '....xxxxxx...',
    '..xxxxxxxxxx.',
    '.xxxxxxxxxxxx',
    '.xxxxxxxxxxxx',
    'xxxxxxxxxxxxx',
    'xxxxxxxxxxxxx',
    'xxxxxxxxxxxXx',
    'xxxxxxxxxxxXx',
    '.xxxxxxxxxxxx',
    '..xxxxxxxxxx.',
    '...xxxxxxxx..',
    '....xxxxxx...',
  ],
  neck: ['xxxx', 'XXXX', 'XXXX'],
  torsoF: [
    '...xxxxxx...',
    '.xxxxxxxxxx.',
    'xxxxxxxxxxxX',
    'xxxxxxxxxxxX',
    'xxxxxxxxxxxX',
    'xxxxxxxxxxXX',
    '.xxxxxxxxxX.',
    '.xxxxxxxxxX.',
    '..xxxxxxxX..',
    '.xxxxxxxxxX.',
    'xxxxxxxxxxXX',
    'xxxxxxxxxxXX',
    'xxxxxxxxxxXX',
    'xxxxxxxxxxXX',
  ],
  torsoM: [
    '...xxxxxxxx...',
    '.xxxxxxxxxxxx.',
    'xxxxxxxxxxxxxX',
    'xxxxxxxxxxxxxX',
    'xxxxxxxxxxxxxX',
    '.xxxxxxxxxxxX.',
    '.xxxxxxxxxxxX.',
    '..xxxxxxxxxX..',
    '..xxxxxxxxxX..',
    '..xxxxxxxxxX..',
    '..xxxxxxxxXX..',
    '..xxxxxxxxXX..',
    '..xxxxxxxxXX..',
    '..xxxxxxxxXX..',
  ],
  // (an arm hanging: shoulder, upper arm to the elbow at row 5, forearm, hand from row 11)
  arm: [
    '.xx.',
    'xxxx',
    'xxxX',
    'xxxX',
    'xxxX',
    'xxXX',
    'xxX.',
    'xxX.',
    'xxX.',
    'xxX.',
    'xxX.',
    'xxxx',
    'xxxX',
    '.xX.',
  ],
  // (a leg: thigh to row 10, knee, calf; the foot's drawn with the shoes)
  leg: [
    'xxxxxX',
    'xxxxxX',
    'xxxxxX',
    'xxxxX.',
    'xxxxX.',
    'xxxxX.',
    'xxxxX.',
    'xxxxX.',
    'xxxxX.',
    '.xxxX.',
    '.xxxX.',
    '.xxxX.',
    '.xxxX.',
    '.xxxX.',
    '.xxX..',
    '.xxX..',
    '.xxX..',
    '.xxX..',
    '.xxX..',
    '.xxX..',
    '.xxX..',
  ],
  footF: ['xxxx..', 'xxxxx.', 'xxxxxx', 'XXXXXX'],
  footB: ['xxxx', 'xxxx', 'XXXX'],
  skirt: [
    '..xxxxxxxxxx..',
    '.xxxxxxxxxxxX.',
    '.xxxxxxxxxxxX.',
    'xxxxxxxxxxxxXX',
    'xxxxxxxxxxxxXX',
    'xxxXxxxxXxxxXX',
    'xxXxxxxXxxxXXX',
    'XXXXXXXXXXXXXX',
  ],
  // (sitting, from the front: the thighs come toward you, the shins drop)
  thighNear: [
    'xxxxxxxxxx...',
    'xxxxxxxxxxxx.',
    'xxxxxxxxxxxxx',
    'xxxxxxxxxxxxX',
    'XXXXXXXXXXXXX',
  ],
  shin: ['xxxX', 'xxxX', 'xxxX', 'xxxX', 'xxxX', '.xxX', '.xxX', '.xxX', '.xxX', '.xxX', '.xxX'],
  // (sitting on the floor, legs crossed)
  crossed: [
    '..xxxxxxxxxxxxx...',
    '.xxxxxxxxxxxxxxxx.',
    'xxxxxxxxxxxxxxxxxx',
    'xxxxxxxXXxxxxxxxxX',
    'xxxxxxXXXXxxxxxxXX',
    '.XXXXXXX..XXXXXXX.',
  ],
};
// Hair, by style, in front of the head and behind it; from the front (f) and the back (b). Placed with the head: its left edge at x 6, its
// top at the head's top less 2.
const HAIR = {
  short: {
    f: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxXxxxXxxX',
      'xxxx.....X...X.',
      'xxX............',
      '.xX............',
      '.X.............',
    ],
    b: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxXx',
      'xxxxxxxxxxxxXXx',
      '.xxxxxxxxxxXXx.',
      '.xXxxxxxxxXXX..',
      '..XXXXXXXXXX...',
    ],
  },
  bob: {
    f: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxXxxXxxX.',
      'xxxx...........',
      'xxxx...........',
      'xxxx...........',
      'xxxX...........',
      'xxXX...........',
      'xXX............',
      '.X.............',
    ],
    back: [[5, 13, '.xxx'], [5, 14, '.xXX']],
    b: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxXXXx',
      'xxxxxxxxxxxXXXX',
      'xXxxXxxxXxxXXX.',
      '.XXXXXXXXXXXX..',
    ],
  },
  long: {
    f: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxXxxxXxxx',
      'xxxxx.....X..Xx',
      'xxxx.........xx',
      'xxxx.........xX',
      'xxxX.........X.',
      'xxxX...........',
      'xxXX...........',
      'xxX............',
    ],
    // (falling behind the shoulders, either side of the neck)
    back: [[6, 14, 'xxxxx'], [6, 15, 'xxxxx'], [6, 16, 'xxxx'], [7, 17, 'xxX'], [16, 14, 'xxxx'], [16, 15, 'xxxX'], [17, 16, 'xX']],
    // (a lock over the far shoulder, falling to the chest)
    side: [[6, 15, 'xxxx'], [6, 16, 'xxxX'], [6, 17, 'xxxX'], [6, 18, 'xxxX'], [6, 19, 'xxX'], [6, 20, 'xxX'], [7, 21, 'xX'], [7, 22, 'xX'], [7, 23, 'X']],
    b: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxXx',
      'xxxxxxxxxxxxxXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxxXXx',
      'xxxxxxxxxxxxXXx',
      '.xxxxxxxxxxxXX.',
      '.xxxxxxxxxxxXX.',
      '.xxxxxxxxxxXXX.',
      '..xxxxxxxxxXX..',
      '..xxXxxxXxXXX..',
      '...XXX.XXXXX...',
    ],
  },
  ponytail: {
    f: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxx.....XxxxXx',
      'xxX..........X.',
      '.X.............',
    ],
    // (the tail, behind the head on the far side)
    back: [[5, 4, 'xxx'], [4, 5, 'xxxx'], [3, 6, 'xxxx'], [3, 7, 'xxxX'], [3, 8, 'xxxX'], [3, 9, 'xxX'], [3, 10, 'xxX'], [3, 11, 'xX'], [3, 12, 'xX'], [4, 13, 'X']],
    b: [
      '....xxxxxxx....',
      '..xxxxxxxxxxx..',
      '.xxxllxxxxxxxx.',
      'xxxlxxxxxxxxxxx',
      'xxxxxxxxxxxxxxx',
      'xxxxxxooxxxxxxx',
      'xxxxxxxxxxxxxXx',
      'xxxxxxxxxxxxXXx',
      '.xxxxxxxxxxXXx.',
      '.xxXxxxxxxXXX..',
      '..XXxxxxXXXX...',
      '.....xxX.......',
      '.....xxX.......',
      '.....xxX.......',
      '.....xX........',
      '......X........',
    ],
  },
};

// ── Colours ──
const cache = new Map();
function colours(L) {
  const key = [L.skin, L.hair, L.eyes, L.top, L.bottoms, L.shoes].join();
  if (cache.has(key)) return cache.get(key);
  const far = R => ({ o: Pix.mix(R.o, [20, 10, 20], 0.15), d: Pix.mix(R.b, R.o, 0.5), b: Pix.mix(R.b, R.d, 0.6), l: R.b });
  const sk = Pix.mulRamp(L.skin, { o: [0.42, 0.3, 0.34] }), hr = Pix.ramp(L.hair, { light: 0.3 }), top = Pix.ramp(L.top), bot = Pix.ramp(L.bottoms), sh = Pix.ramp(L.shoes);
  const C = { skin: sk, skinFar: far(sk), hair: hr, hairBack: far(hr), top, topFar: far(top), bottoms: bot, bottomsFar: far(bot), shoes: sh, shoesFar: far(sh),
    eye: Pix.mix(Pix.rgb(L.eyes), [16, 10, 14], 0.55), white: [250, 246, 240], brow: Pix.mix(hr.o, hr.d, 0.4), mouth: Pix.mix(sk.o, [160, 60, 70], 0.4),
    blush: Pix.mix(sk.b, [240, 110, 120], 0.45), nose: sk.d, lid: Pix.mix(sk.d, sk.o, 0.3) };
  cache.set(key, C); if (cache.size > 30) cache.delete(cache.keys().next().value);
  return C;
}

// ── Drawing: each pixel has a layer (z), a colour ramp and a tone; then outlines where a layer meets nothing or one behind it ──
function canvas() {
  const z = new Float32Array(W * H).fill(-1), ramp = new Array(W * H), tone = new Array(W * H), flat = new Uint8Array(W * H);
  return {
    z, ramp, tone, flat,
    put(x, y, Z, R, t, isFlat) {
      if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x;
      if (Z < z[i]) return; z[i] = Z; ramp[i] = R; tone[i] = t; flat[i] = isFlat ? 1 : 0;
    },
  };
}
const TONE = { x: 'b', X: 'd', l: 'l', o: 'o' };
// (a part: its rows at x, y on layer Z; which colour each row takes can change partway down: rows from `split` on take R2)
function stamp(C, rows, x, y, Z, R, opt) {
  const o = opt || {};
  rows.forEach((row, r) => {
    const Rr = o.split != null && r >= o.split ? o.R2 : R, Zr = o.split != null && r >= o.split && o.Z2 != null ? o.Z2 : Z;
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]; if (ch === '.' || ch === ' ') continue;
      const cx = o.mirror ? x + row.length - 1 - c : x + c;
      C.put(cx, y + r, Zr, Rr, TONE[ch] || 'b');
    }
  });
}
function finish(C) {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (C.z[i] < 0) continue;
    const R = C.ramp[i]; let c;
    if (C.flat[i]) c = R;
    else {
      const me = C.z[i], n = [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]];
      // (outlined where it meets nothing, or a part behind it by a whole layer; parts within a layer (a sleeve and the arm) meet with a line too)
      const edge = n.some(([a, b]) => { if (a < 0 || b < 0 || a >= W || b >= H) return true; const j = b * W + a, zz = C.z[j]; return zz < 0 || (me - zz >= 0.5 && !C.flat[j]); });
      c = edge ? R.o : R[C.tone[i]] || R.b;
    }
    const k = i * 4; out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; out[k + 3] = 255;
  }
  return out;
}

// ── A figure ──
function draw(look, opts) {
  const o = opts || {}, L = lookOf(look), K = colours(L), m = o.body === 'm', back = o.facing === 'back', pose = o.pose || 'stand';
  const C = canvas(), f = (o.frame || 0) % 4;
  // (how far the top half's lowered: sitting on a chair, on the floor; and a bob as they walk)
  const sit = pose === 'sit', floor = pose === 'floor', walk = pose === 'walk' && !back ? f : pose === 'walk' ? f : 0;
  const bob = pose === 'walk' && (f === 1 || f === 3) ? 1 : 0, dy = sit ? 9 : floor ? 18 : bob;
  // (what covers what: the top to the hem; sleeves to above the elbow, or the wrist; trousers to the ankle, shorts above the knee)
  const longSleeve = L.topStyle === 'long', bs = L.bottomsStyle;
  const torso = m ? T.torsoM : T.torsoF, tx = m ? 7 : 8, hem = 10;
  const Z = { armFar: 1, legFar: 2, hairBack: 0.5, legNear: 3, neck: 3.6, torso: 4, skirt: 5, armNear: 6, head: 7, face: 7.2, hair: 8 };
  // legs
  if (!sit && !floor) {
    const step = walk === 1 ? 1 : walk === 3 ? -1 : 0;
    const legR = (near) => near ? (bs === 'trousers' ? K.bottoms : K.skin) : (bs === 'trousers' ? K.bottomsFar : K.skinFar);
    const top = (near) => near ? K.bottoms : K.bottomsFar, split = bs === 'trousers' ? null : bs === 'shorts' ? 6 : 0;
    const legs = [[false, 8, -step], [true, 14, step]];
    for (const [near, lx, s] of legs) {
      const x = lx + s, lift = s < 0 ? -1 : 0, Zl = near ? Z.legNear : Z.legFar;
      if (bs === 'trousers') stamp(C, T.leg, x, 31 + lift, Zl, top(near));
      else stamp(C, T.leg, x, 31 + lift, Zl, top(near), { split, R2: near ? K.skin : K.skinFar, Z2: Zl - 0.1 });
      const ft = back ? T.footB : T.footF, fx = back ? x + 1 : x + (near ? 0 : -1);
      stamp(C, ft, fx, 52 + lift - (back ? 0 : 0), Zl + 0.2, near ? K.shoes : K.shoesFar);
      if (bs === 'trousers') { const hemY = 51 + lift; for (let c = 1; c < 5; c++) C.put(x + c, hemY, Zl + 0.1, near ? K.bottoms : K.bottomsFar, 'd'); }
    }
  } else if (sit) {
    // far leg (thigh hidden behind the near one; its shin and foot)
    const shinR = near => bs === 'trousers' ? (near ? K.bottoms : K.bottomsFar) : (near ? K.skin : K.skinFar);
    stamp(C, T.shin, 15, 41, Z.legFar, shinR(false)); stamp(C, T.footF, 15, 52, Z.legFar + 0.2, K.shoesFar);
    stamp(C, T.thighNear, 9, 36, Z.legNear, bs === 'skirt' ? K.skin : K.bottoms, bs === 'shorts' || bs === 'skirt' ? {} : {});
    if (bs === 'shorts') for (let yy = 36; yy < 41; yy++) for (let xx = 18; xx < 22; xx++) if (C.z[yy * W + xx] === Z.legNear) C.put(xx, yy, Z.legNear, K.skin, xx === 18 ? 'd' : C.tone[yy * W + xx]);
    stamp(C, T.shin, 19, 41, Z.legNear + 0.3, shinR(true)); stamp(C, T.footF, 19, 52, Z.legNear + 0.5, K.shoes);
  } else {
    stamp(C, T.crossed, 5, 47, Z.legNear, bs === 'skirt' ? K.skin : K.bottoms);
    if (bs === 'skirt') stamp(C, T.skirt.slice(4), 7, 46, Z.skirt, K.bottoms);
    C.put(5, 51, Z.legNear + 0.5, K.shoes, 'd'); C.put(6, 51, Z.legNear + 0.5, K.shoes, 'b'); C.put(22, 51, Z.legNear + 0.5, K.shoes, 'd'); C.put(21, 51, Z.legNear + 0.5, K.shoes, 'b');
  }
  // arms: the far one behind the body, the near one over it; swinging as they walk
  const swing = pose === 'walk' ? (f === 1 ? 1 : f === 3 ? -1 : 0) : 0;
  const armOpt = near => ({ split: longSleeve ? 11 : 4, R2: near ? K.skin : K.skinFar });
  const armTop = near => near ? K.top : K.topFar;
  stamp(C, T.arm, 5 - swing, 18 + dy + (swing < 0 ? -1 : 0), Z.armFar, armTop(false), Object.assign(armOpt(false), { Z2: Z.armFar - 0.1 }));
  stamp(C, T.arm, m ? 19 : 18, 18 + dy + (swing > 0 ? -1 : 0), Z.armNear, armTop(true), Object.assign(armOpt(true), { Z2: Z.armNear - 0.1 }));
  if (swing) { /* (the hand forward a pixel) */ }
  // torso, hips, skirt
  stamp(C, torso, tx, 17 + dy, Z.torso, K.top, { split: hem, R2: K.bottoms, Z2: Z.torso - 0.1 });
  if (bs === 'skirt' && !floor) stamp(C, T.skirt, 7, 26 + dy, Z.skirt, K.bottoms);
  // neck, head, face
  stamp(C, T.neck, 12, 15 + dy, Z.neck, K.skin);
  const hx = 7, hy = 4 + dy;
  stamp(C, back ? T.headB : T.headF, hx, hy, Z.head, K.skin);
  if (!back) face(C, K, hx, hy, o, m);
  // hair
  const Hs = HAIR[L.hairStyle] || HAIR.short;
  if (!back && Hs.back) for (const [x, y, row] of Hs.back) stamp(C, [row], x, y + dy, Z.hairBack, K.hairBack);
  if (!back && Hs.side) for (const [x, y, row] of Hs.side) stamp(C, [row], x, y + dy, Z.skirt + 0.5, K.hair);
  stamp(C, back ? Hs.b : Hs.f, 6, hy - 2, Z.hair, K.hair);
  let data = finish(C);
  if (o.flip) data = mirror(data);
  return { w: W, h: H, data, ax: o.flip ? W - AX : AX, ay: AY };
}
// The face, turned to the right: eyes (whites and the iris looking right), brows, a nose, a mouth; blush; eyes shut asleep.
function face(C, K, hx, hy, o, m) {
  const F = (x, y, c) => C.put(hx + x, hy + y, 7.2, c, 'b', true), ey = 6;
  for (const ex of [5, 9]) {
    if (o.eyes === 'closed') { F(ex - 1, ey + 1, K.lid); F(ex, ey + 1, K.lid); continue; }
    F(ex - 1, ey, K.white); F(ex - 1, ey + 1, K.white); F(ex, ey, K.eye); F(ex, ey + 1, K.eye);
    if (!m) F(ex, ey - 1, K.brow);
    F(ex - 1, ey - 2, K.brow); F(ex, ey - 2, K.brow);
  }
  F(11, 8, K.nose);
  F(8, 10, K.mouth); F(9, 10, K.mouth);
  if (o.blush) { F(4, 9, K.blush); F(5, 9, K.blush); F(10, 9, K.blush); }
}
function mirror(d) {
  const out = new Uint8ClampedArray(d.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4, b = (y * W + (W - 1 - x)) * 4; for (let k = 0; k < 4; k++) out[b + k] = d[a + k]; }
  return out;
}
const LOOK = { skin: '#eec1a0', hair: '#6e4a30', hairStyle: 'long', eyes: '#4a3020', top: '#5a8ac8', bottoms: '#3d4a73', shoes: '#5a4a42', topStyle: 'tee', bottomsStyle: 'trousers' };
const lookOf = l => Object.assign({}, LOOK, l || {});

const api = { draw, W, H, AX, AY, T, HAIR };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Avatar = api;
})(typeof window !== 'undefined' ? window : globalThis);
