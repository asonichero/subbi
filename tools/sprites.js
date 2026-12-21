// Subbi: the cuddle's sprite sheet. You and them in parts, as the cuddle draws you (js/ui/cuddle.js), and the sofa with no one on it.
//   node tools/sprites.js [outdir]   (default docs/sprites)
// Writes:
//   cuddle-parts.png    every part once, at 1×, a band for each set (a you and a sub)
//   cuddle-parts.json   where each part is on that sheet; for each set and pose, the parts in the order they go one over another and
//                       where each goes in the 120×75 picture; how the heads turn (which parts, about where, how far); faces for each expression
//   cuddle-sheet.png    the same at 4×, labelled: the picture as drawn, and beside it put back together from the parts on the bare sofa
//   couch.png, couch-night.png   the sofa and the wall behind it, no one on it, 120×75
const fs = require('fs'), path = require('path'), Png = require('./png.js'), Figure = require('../js/ui/figure.js');
require('../js/ui/pix.js'); require('../js/ui/cuddle.js');
const V = globalThis.CuddleView, { G } = require('./font.js');
const out = process.argv[2] || path.join(__dirname, '..', 'docs', 'sprites');
const FW = V.W, FH = V.H;

// ── What's drawn: three sets, each a you and a sub; each in every pose ──
const SETS = [
  { id: 'A', said: 'You: masc, short hair, stubble.  Sub: f, long hair.', you: { presents: 'masc', hairStyle: 'short', face: 'stubble' }, body: 'f', look: {} },
  { id: 'B', said: 'You: fem, long hair.  Sub: m, short hair.', you: { presents: 'fem', hairStyle: 'long', face: 'none', skin: Figure.SKIN[0], hair: Figure.HAIRS[4] },
    body: 'm', look: { hairStyle: 'short', hair: Figure.HAIRS[0], skin: Figure.SKIN[5], top: '#c85a5a', bottoms: '#3a3a3e' } },
  { id: 'C', said: 'You: masc, shaved, beard.  Sub: f, bob, long sleeves.', you: { presents: 'masc', hairStyle: 'shaved', face: 'beard', skin: Figure.SKIN[3], hair: Figure.HAIRS[1] },
    body: 'f', look: { hairStyle: 'bob', hair: Figure.HAIRS[6], skin: Figure.SKIN[0], top: '#7aa85a', topStyle: 'long', bottomsStyle: 'skirt', bottoms: '#5a4a42' } },
];
const POSES = [
  ['rest', 'Cuddled up', {}],
  ['hold', 'Holding them close', { hold: true, youExpr: 'content' }],
  ['hair', 'Stroking their hair (1 of 3)', { hair: true, stroke: 0 }],
  ['hair2', 'Stroking their hair (2 of 3)', { hair: true, stroke: 1 }],
  ['hair3', 'Stroking their hair (3 of 3)', { hair: true, stroke: 2 }],
  ['nuzzle', 'A nuzzle into your neck', { nuzzle: true, blush: 1 }],
  ['asleep', 'Asleep on you', { droop: true, expr: 'sleepy', youEyes: 'down' }],
  ['kiss', 'Kissing', { kiss: true, expr: 'kiss', blush: 2 }],
];
// (faces: theirs for every expression, and a blink; yours as the cuddle shows it)
const SUB_FACES = [...Object.keys(Figure.EXPR).map(e => [e, { expr: e }]), ['blink', { expr: 'soft', eyes: 'closed' }]];
const YOUR_FACES = [['soft', { youExpr: 'soft' }], ['content', { youExpr: 'content' }], ['smug', { youExpr: 'smug' }], ['blink', { youExpr: 'soft', youEyes: 'closed' }], ['looking down', { youExpr: 'soft', youEyes: 'down' }]];
const TURNS = /^them\.(hairBack|head|face|hair)$/;   // (their head's parts, face on)

// ── Every part, once: the same picture under the same name is one image, wherever it goes ──
const images = [], byKey = new Map();
function image(set, name, p, tag) {
  const key = `${set}|${name}|${p.w}x${p.h}|${Buffer.from(p.data.buffer, p.data.byteOffset, p.data.length).toString('base64')}`;
  if (byKey.has(key)) return byKey.get(key);
  const n = images.filter(i => i.set === set && i.name === name).length;
  const im = { id: `${set}/${name}${n ? '~' + tag : ''}`, set, name, w: p.w, h: p.h, data: p.data };
  images.push(im); byKey.set(key, im); return im;
}
const json = { about: 'The cuddle, in parts (tools/sprites.js). Each pose lists its parts bottom to top, each with the image on cuddle-parts.png and where its top-left goes in the 120×75 picture (it can be off the edge). '
  + 'The heads are drawn upright: for each entry in turns, turn its parts together about pivot by tip degrees (more than 0: the top to the left, anticlockwise; less: clockwise), '
  + 'except the one named crisp (the face, face on), which is moved by face instead, not turned, so it stays as drawn. Faces are the face part alone, for each expression, where it goes at rest.',
  frame: { w: FW, h: FH }, sheet: 'cuddle-parts.png', backdrop: { day: 'couch.png', night: 'couch-night.png' }, images: {}, sets: {} };
for (const S of SETS) {
  const o = { look: S.look, body: S.body, you: S.you }, J = json.sets[S.id] = { said: S.said, you: S.you, sub: { body: S.body, look: Figure.lookOf(S.look) }, poses: {}, faces: { sub: {}, you: {} } };
  for (const [pose, said, f] of POSES) {
    const layers = V.parts(o, f, { upright: true }).map(p => ({ part: p.name, image: image(S.id, p.name, p, pose).id, at: [p.x, p.y] }));
    J.poses[pose] = { said, layers, turns: V.turn(f) };
  }
  for (const [e, f] of SUB_FACES) { const p = V.parts(o, f, { upright: true }).find(q => q.name === 'them.face'); J.faces.sub[e] = { image: image(S.id, 'them.face', p, e.replace(/ /g, '-')).id, at: [p.x, p.y] }; }
  for (const [e, f] of YOUR_FACES) { const p = V.parts(o, f, { upright: true }).find(q => q.name === 'you.face'); J.faces.you[e] = { image: image(S.id, 'you.face', p, e.replace(/ /g, '-')).id, at: [p.x, p.y] }; }
}

// ── The 1× sheet: a band for each set, packed in rows in the order they're drawn ──
const AW = 400, GAP = 2;
let ax = 0, ay = 0, rowH = 0, lastSet = null;
for (const im of images) {
  if (im.set !== lastSet && lastSet != null) { ax = 0; ay += rowH + GAP * 3; rowH = 0; }
  lastSet = im.set;
  if (ax + im.w > AW) { ax = 0; ay += rowH + GAP; rowH = 0; }
  im.x = ax; im.y = ay; ax += im.w + GAP; rowH = Math.max(rowH, im.h);
  json.images[im.id] = [im.x, im.y, im.w, im.h];
}
const AH = ay + rowH, atlas = new Uint8ClampedArray(AW * AH * 4);
for (const im of images) Png.blit(atlas, AW, im.data, im.w, im.h, im.x, im.y);

// ── The sofa, no one on it ──
const couch = V.backdrop({}), night = V.backdrop({ night: true });

// ── Put back together from the parts, on the bare sofa (the heads turned as they are in the picture) ──
const find = id => images.find(i => i.id === id);
function assemble(J, pose) {
  const P = J.poses[pose], img = new Uint8ClampedArray(couch.data);
  for (const L of P.layers) {
    const im = find(L.image), T = P.turns.find(t => t.parts.includes(L.part));
    if (!T || !T.tip) { Png.blit(img, FW, im.data, im.w, im.h, L.at[0], L.at[1]); continue; }
    if (T.crisp === L.part) { Png.blit(img, FW, im.data, im.w, im.h, L.at[0] + T.face[0], L.at[1] + T.face[1]); continue; }
    const [px, py] = T.pivot, a = T.tip * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const dx = x + 0.5 - px, dy = y + 0.5 - py, sx = Math.floor(px + dx * c - dy * s) - L.at[0], sy = Math.floor(py + dx * s + dy * c) - L.at[1];
      if (sx < 0 || sy < 0 || sx >= im.w || sy >= im.h) continue;
      const k = (sy * im.w + sx) * 4, d = (y * FW + x) * 4; if (im.data[k + 3] < 128) continue;
      img[d] = im.data[k]; img[d + 1] = im.data[k + 1]; img[d + 2] = im.data[k + 2]; img[d + 3] = 255;
    }
  }
  return { w: FW, h: FH, data: img };
}
// (a head, for a face: the head's parts at rest, with this face)
function head(J, setId, who, faceId) {
  const rest = J.poses.rest.layers.filter(L => (who === 'them' ? TURNS : /^you\.(hairBack|head|face|hair|beard)$/).test(L.part));
  const ims = rest.map(L => ({ im: find(L.part === who + '.face' ? faceId : L.image), at: L.at }));
  const x0 = Math.min(...ims.map(q => q.at[0])), y0 = Math.min(...ims.map(q => q.at[1])), x1 = Math.max(...ims.map(q => q.at[0] + q.im.w)), y1 = Math.max(...ims.map(q => q.at[1] + q.im.h));
  const w = x1 - x0, h = y1 - y0, img = new Uint8ClampedArray(w * h * 4);
  for (const q of ims) Png.blit(img, w, q.im.data, q.im.w, q.im.h, q.at[0] - x0, q.at[1] - y0);
  return { w, h, data: img };
}

// ── The labelled sheet, at 4× ──
const K = 4, TS = 2, LINE = 9 * TS, PAGE = 2000, M = 24, BG = [236, 222, 196], CARD = [248, 242, 230], INK = [60, 44, 40], SOFT = [130, 110, 100];
const textW = (str, s) => [...str].reduce((a, ch) => a + (ch === ' ' ? 3 : G[ch] ? Math.max(...G[ch][1].split(' ').map(r => r.length)) + 1 : 4), 0) * s;
function text(img, W, str, x, y, s, col) {
  for (const ch of str) {
    if (ch === ' ' || !G[ch]) { x += (ch === ' ' ? 3 : 4) * s; continue; }
    const [top, src] = G[ch], rows = src.split(' ');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) { const d = ((y + (top + j) * s + v) * W + x + i * s + u) * 4; img[d] = col[0]; img[d + 1] = col[1]; img[d + 2] = col[2]; img[d + 3] = 255; } });
    x += (Math.max(...rows.map(r => r.length)) + 1) * s;
  }
}
// (the page as a list of things to draw: headings, and rows of labelled pictures that wrap)
const blocks = [];
const heading = (str, size) => blocks.push({ kind: 'text', str, s: size || 3 });
const cells = list => blocks.push({ kind: 'cells', list });
const shortName = n => n.replace(/^(you|them)\./, '');
heading('The cuddle, in parts', 4);
heading('Each part drawn alone and whole, outlined all round. Their head is upright here: in the picture it turns about its chin.', 2);
heading('The sofa, no one on it', 3);
cells([{ im: couch, label: 'couch.png' }, { im: night, label: 'couch-night.png' }]);
for (const S of SETS) {
  const J = json.sets[S.id];
  heading(`Set ${S.id}.  ${S.said}`, 3);
  cells([{ im: V.still({ look: S.look, body: S.body, you: S.you }), label: 'As drawn' },
    { im: assemble(J, 'rest'), label: 'From the parts' }, { im: assemble(J, 'kiss'), label: 'Kissing, from the parts' }]);
  const seen = new Set(), rest = J.poses.rest.layers;
  heading('Cuddled up: you', 2); cells(rest.filter(L => L.part.startsWith('you.')).map(L => (seen.add(L.image), { im: find(L.image), label: shortName(L.part) })));
  heading('Cuddled up: them', 2); cells(rest.filter(L => L.part.startsWith('them.')).map(L => (seen.add(L.image), { im: find(L.image), label: shortName(L.part) })));
  for (const [pose] of POSES.slice(1)) {
    const P = J.poses[pose], fresh = P.layers.filter(L => !seen.has(L.image));
    if (!fresh.length) continue;
    heading(`${P.said}: what's different`, 2);
    cells(fresh.map(L => (seen.add(L.image), { im: find(L.image), label: (L.part.startsWith('you.') ? 'you ' : 'them ') + shortName(L.part) })));
  }
  heading('Their faces (the face part, here over their head)', 2);
  cells(Object.entries(J.faces.sub).map(([e, F]) => ({ im: head(J, S.id, 'them', F.image), label: e })));
  heading('Your faces', 2);
  cells(Object.entries(J.faces.you).map(([e, F]) => ({ im: head(J, S.id, 'you', F.image), label: e })));
}
// (laying it out: how big each thing is, then where)
let y = M, PW = 0; const place = [];
for (const b of blocks) {
  if (b.kind === 'text') { place.push({ b, x: M, y }); y += 9 * b.s + 10; PW = Math.max(PW, M * 2 + textW(b.str, b.s)); continue; }
  let x = M, rh = 0;
  for (const c of b.list) {
    const w = Math.max(c.im.w * K, textW(c.label, TS)), h = c.im.h * K + 6 + LINE;
    if (x + w > PAGE - M && x > M) { x = M; y += rh + 16; rh = 0; }
    place.push({ c, x, y, w }); x += w + 20; rh = Math.max(rh, h); PW = Math.max(PW, x - 20 + M);
  }
  y += rh + 22;
}
const PH = y + M, page = new Uint8ClampedArray(PW * PH * 4);
for (let i = 0; i < PW * PH; i++) { page[i * 4] = BG[0]; page[i * 4 + 1] = BG[1]; page[i * 4 + 2] = BG[2]; page[i * 4 + 3] = 255; }
for (const p of place) {
  if (p.b) { text(page, PW, p.b.str, p.x, p.y, p.b.s, p.b.s >= 3 ? INK : SOFT); continue; }
  const { im, label } = p.c, S = Png.scale(im.data, im.w, im.h, K), ix = p.x + Math.floor((p.w - S.w) / 2);
  for (let v = 0; v < S.h; v++) for (let u = 0; u < S.w; u++) { const d = ((p.y + v) * PW + ix + u) * 4; page[d] = CARD[0]; page[d + 1] = CARD[1]; page[d + 2] = CARD[2]; }
  Png.blit(page, PW, S.data, S.w, S.h, ix, p.y);
  text(page, PW, label, p.x + Math.floor((p.w - textW(label, TS)) / 2), p.y + S.h + 6, TS, SOFT);
}

fs.mkdirSync(out, { recursive: true });
const write = (name, data) => { fs.writeFileSync(path.join(out, name), data); console.log(path.relative(process.cwd(), path.join(out, name))); };
write('cuddle-parts.png', Png.encode(atlas, AW, AH));
write('cuddle-parts.json', JSON.stringify(json, (k, v) => (Array.isArray(v) && v.every(n => typeof n === 'number') ? JSON.stringify(v) : v), 1).replace(/"(\[[-\d,.]*\])"/g, '$1') + '\n');
write('cuddle-sheet.png', Png.encode(page, PW, PH));
write('couch.png', Png.encode(couch.data, FW, FH));
write('couch-night.png', Png.encode(night.data, FW, FH));
console.log(`${images.length} parts · sheet ${AW}×${AH} · labelled ${PW}×${PH}`);
