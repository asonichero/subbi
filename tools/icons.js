// Subbi: the app's icons (icons/icon-192.png, icons/icon-512.png): a default sub's portrait, smiling, on the night plum, with a pixel frame.
//   node tools/icons.js
const fs = require('fs'), path = require('path'), Png = require('./png.js');
require('../js/ui/pix.js'); const Figure = require('../js/ui/figure.js');
const N = 64, img = new Uint8ClampedArray(N * N * 4);
const put = (x, y, [r, g, b]) => { const i = (y * N + x) * 4; img[i] = r; img[i + 1] = g; img[i + 2] = b; img[i + 3] = 255; };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const d = Math.hypot(x - 31.5, y - 20) / 46;
  put(x, y, [Math.round(0x3a - 0x16 * d), Math.round(0x24 - 0x0c * d), Math.round(0x30 - 0x10 * d)]);
}
const P = Figure.portrait({ hairStyle: 'long' }, { body: 'f', expr: 'happy' });
Png.blit(img, N, P.data, P.w, P.h, 8, 10);
const dir = path.join(__dirname, '..', 'icons'); fs.mkdirSync(dir, { recursive: true });
for (const k of [3, 8]) { const S = Png.scale(img, N, N, k); fs.writeFileSync(path.join(dir, `icon-${N * k}.png`), Png.encode(S.data, S.w, S.h)); }
console.log('icons/icon-192.png, icons/icon-512.png');
