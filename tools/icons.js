// Subbi: the app's icons, generic (no one's sub): a pixel heart on the night plum.
//   icons/icon-192.png, icons/icon-512.png: full bleed, so they serve as maskable too (the heart is well inside the middle 80%, the part
//   every mask keeps), and Android fills its circle with them rather than shrinking them onto white;
//   icons/badge-96.png: the heart alone, white on clear, for the status bar (Android draws it from the shape alone).
//   node tools/icons.js
const fs = require('fs'), path = require('path'), Png = require('./png.js');
const dir = path.join(__dirname, '..', 'icons'); fs.mkdirSync(dir, { recursive: true });

// (the heart, a pixel a cell: o outline, h highlight, x fill, s shade)
const HEART = [
  '..ooo...ooo..',
  '.ohhxo.oxxxo.',
  'ohhxxxoxxxxxo',
  'ohxxxxxxxxxso',
  'oxxxxxxxxxxso',
  'oxxxxxxxxxsso',
  '.oxxxxxxxxso.',
  '..oxxxxxxso..',
  '...oxxxxso...',
  '....oxxso....',
  '.....oso.....',
  '......o......'];
const INK = { o: [0x2a, 0x14, 0x22], h: [0xff, 0xb8, 0xc4], x: [0xe0, 0x5c, 0x78], s: [0xa8, 0x36, 0x54] };
const HW = HEART[0].length, HH = HEART.length;

// (the icon: 64 across, the plum lit from just above the middle, the heart three to a cell)
const N = 64, K = 3, img = new Uint8ClampedArray(N * N * 4);
const put = (b, w, x, y, [r, g, bl], a = 255) => { const i = (y * w + x) * 4; b[i] = r; b[i + 1] = g; b[i + 2] = bl; b[i + 3] = a; };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const d = Math.min(1, Math.hypot(x - 31.5, y - 27) / 44);
  put(img, N, x, y, [Math.round(0x56 - 0x2a * d), Math.round(0x30 - 0x16 * d), Math.round(0x48 - 0x1e * d)]);
}
const ox = Math.round((N - HW * K) / 2), oy = Math.round((N - HH * K) / 2) + 1;
HEART.forEach((row, j) => [...row].forEach((c, i) => {
  if (c === '.') return;
  for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) put(img, N, ox + i * K + u, oy + j * K + v, INK[c]);
}));
for (const k of [3, 8]) { const S = Png.scale(img, N, N, k); fs.writeFileSync(path.join(dir, `icon-${N * k}.png`), Png.encode(S.data, S.w, S.h)); }

// (the badge: 96 across, the heart's shape in white, six to a cell)
const B = 96, BK = 6, badge = new Uint8ClampedArray(B * B * 4);
const bx = Math.round((B - HW * BK) / 2), by = Math.round((B - HH * BK) / 2);
HEART.forEach((row, j) => [...row].forEach((c, i) => {
  if (c === '.') return;
  for (let v = 0; v < BK; v++) for (let u = 0; u < BK; u++) put(badge, B, bx + i * BK + u, by + j * BK + v, [255, 255, 255]);
}));
fs.writeFileSync(path.join(dir, 'badge-96.png'), Png.encode(badge, B, B));
console.log('icons/icon-192.png, icons/icon-512.png, icons/badge-96.png');
