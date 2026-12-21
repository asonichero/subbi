// Subbi: a cuddle, close up. You're on the sofa and they're on your lap, their head on your shoulder, your arm round them; what we see is
// them, from the waist up, and your neck, shoulder and arms, in the jumper the spanking scene gives you (js/ui/scene.js). Their face is their
// portrait (js/ui/figure.js), moved into place: it blinks, goes pink at a kiss, and closes its eyes when they doze off. Under it, what you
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
const W = 96, H = 60, TICK = 2000;
// ── The picture ──
const ID = { wall: 40, wallLine: 41, sofa: 42, sofaTop: 43, cushion: 44, jumper: 45, jumperFold: 46, sleeve: 48, hand: 49, finger: 50, frame: 51, art: 52,
  youNeck: 53, youJaw: 54, youHair: 55, youFace: 56, youEar: 57, herSleeve: 58, herHand: 59, collar: 60, youHairBack: 61, beard: 62, stubble: 63 };
// (you, as you've set yourself (World.youLook): skin, hair and its length, a beard or not, and how you present: a softer jaw, feminine)
const YOU = { skin: '#d9a982', hair: '#4a3a30', hairStyle: 'short', face: 'none', presents: 'masc' };
const matCache = new Map();
function mats(L, night, Y) {
  Y = Y || YOU;
  const key = JSON.stringify(L) + night + JSON.stringify(Y); if (matCache.has(key)) return matCache.get(key);
  const M = Figure.mats(L).slice();
  const dim = c => (night ? Pix.hex(Pix.mix(Pix.rgb(c), [40, 34, 70], 0.42)) : c);
  M[ID.wall] = Pix.mat(dim('#e6d4b4'), { z: 0.05, outline: false, shade: 0 });
  M[ID.wallLine] = Pix.mat(dim('#d8c4a2'), { z: 0.06, outline: false, shade: 0, flat: true });
  M[ID.frame] = Pix.mat(dim('#8a5a3a'), { z: 0.07 }); M[ID.art] = Pix.mat(dim('#7aa0b8'), { z: 0.08, shade: 0 });
  M[ID.sofa] = Pix.mat(dim('#6a8a5a'), { z: 0.1 }); M[ID.sofaTop] = Pix.mat(dim('#7a9a68'), { z: 0.12, light: true });
  M[ID.cushion] = Pix.mat(dim('#86a874'), { z: 0.15, light: true });
  // you: your neck and jaw behind them; your jumper; in a kiss, your head in front of theirs
  const sk = Pix.mulRamp(Y.skin), hairC = Y.hairStyle === 'shaved' ? Pix.hex(Pix.mix(Pix.rgb(Y.hair), Pix.rgb(Y.skin), 0.55)) : Y.hair;
  M[ID.youNeck] = Pix.mat(sk, { z: 0.2, shade: 1 });
  M[ID.youJaw] = Pix.mat(sk, { z: 0.22, cast: true, light: true });
  M[ID.jumper] = Pix.mat('#6a7a9a', { z: 0.3, shade: 2, cast: true }); M[ID.jumperFold] = Pix.mat('#5a6a8a', { z: 0.31, outline: false, flat: true, tone: 'd' });
  M[ID.collar] = Pix.mat('#5a6a8a', { z: 0.32, shade: 0 });
  M[ID.youHair] = Pix.mat(Pix.ramp(hairC, { light: 0.25 }), { z: 20, shade: 2, light: true, cast: true });
  M[ID.youHairBack] = Pix.mat(Pix.ramp(Y.hair, { light: 0.2 }), { z: 0.34, shade: 2, cast: true });
  M[ID.beard] = Pix.mat(Pix.ramp(Y.hair, { light: 0.15 }), { z: 0.23, shade: 1 });
  M[ID.stubble] = Pix.mat(Pix.hex(Pix.mix(Pix.rgb(Y.skin), Pix.rgb(Y.hair), 0.45)), { z: 0.235, outline: false, flat: true });
  M[ID.youFace] = Pix.mat(sk, { z: 20.5, shade: 1 }); M[ID.youEar] = Pix.mat(sk, { z: 20.6, shade: 1 });
  M[ID.sleeve] = Pix.mat('#6a7a9a', { z: 32, shade: 1 }); M[ID.hand] = Pix.mat(sk, { z: 33, shade: 1 });
  M[ID.finger] = Pix.mat(sk, { z: 33, flat: true, tone: 'd' });
  // their arm, round your neck
  M[ID.herSleeve] = Pix.mat(L.top, { z: 21 }); M[ID.herHand] = Pix.mat(Pix.mulRamp(L.skin), { z: 22, shade: 1 });
  matCache.set(key, M); return M;
}
// Where they sit (their portrait's corner) and how they lean: their head on your shoulder; held close, nestled in further; asleep,
// heavy; kissing, turned up to you.
const DX = 18, DY = -3;
function poseOf(f) {
  const lean = f.kiss ? [-1, -2] : f.droop || f.hold || f.nuzzle ? [-4, 2] : [-2, 1];
  return { bx: DX + (f.hold || f.kiss ? -1 : 0), lean };
}
// The wall and a picture on it (dimmer by night), the sofa's back. You: your neck going up out of the picture, the line of your jaw just
// in it, your shoulder under their head and your chest down the left. Them, on your lap, turned to us, leaning into you: their body drawn
// here at its full size, their head their portrait's. Your arm round them, your hand on their far arm (held close: their shoulder), and
// your other hand on their lap (held close: round their waist too; stroking their hair: on their head, to and fro, f.stroke 0–3).
// Kissing: your head comes down to theirs, the back of it to us, their face turned up to you and their hand at your neck.
function picture(o, f) {
  const L = Figure.lookOf(o.look), P = Pix.buffer(W, H), m = o.body === 'm', { bx, lean } = poseOf(f), FI = Figure.ID, Y = Object.assign({}, YOU, o.you || {});
  P.rect(0, 0, W, H, ID.wall);
  for (let x = 6; x < W; x += 9) P.rect(x, 0, 1, 22, ID.wallLine);
  P.rect(70, 3, 20, 14, ID.frame); P.rect(72, 5, 16, 10, ID.art);
  P.rect(0, 22, W, H - 22, ID.sofa); P.capsule(-4, 23, W + 4, 23, 3.5, 3.5, ID.sofaTop);
  P.poly([[64, 30], [94, 28], [97, 58], [68, 60]], ID.cushion);
  // you
  if (!f.kiss) {
    P.poly([[13, -2], [25, -2], [25.5, 16], [12.5, 16]], ID.youNeck);
    // (your jaw: squarer, or softer and narrower, feminine; under it a beard, or stubble along its line)
    const jaw = Y.presents === 'fem' ? [[9, -2], [29, -2], [28.6, 0.6], [26.4, 2.8], [22.4, 4.2], [16.6, 4.1], [12.4, 2.6], [9.4, 0.4]] : [[7, -2], [31, -2], [30.5, 1], [28, 3.6], [23, 5], [16, 4.8], [10, 2.8], [7, 1]];
    P.poly(jaw, ID.youJaw);
    if (Y.face === 'beard') P.poly([[8.5, 0.2], [29.6, 0.2], [27.6, 4.4], [23, 6.6], [16, 6.4], [10.6, 3.6]], ID.beard);
    else if (Y.face === 'stubble') for (let x = 10; x < 29; x += 2) for (const y of [2, 3, 4]) if ((x + y) % 4 < 2 && y <= (x > 14 && x < 24 ? 4 : 3)) P.px(x, y, ID.stubble);
    // (long hair, falling past your jaw to your shoulders)
    if (Y.hairStyle === 'long') { P.poly([[5, -2], [11, -2], [11.6, 7], [10.4, 17], [6, 19], [3.6, 11]], ID.youHairBack); P.poly([[27, -2], [33, -2], [34.6, 11], [32.4, 19], [28, 17], [26.6, 7]], ID.youHairBack); }
  }
  P.poly([[-2, 15], [6, 14.4], [10, 14.6], [12.5, 15.6], [25.5, 15.6], [28, 14.6], [34, 15.6], [41, 19], [46, 25], [49, 60], [-2, 60]], ID.jumper);
  P.line(11, 15, 13, 16, ID.collar); P.line(14, 16.6, 24, 16.6, ID.collar); P.line(25, 16, 27, 15, ID.collar);
  P.line(17, 26, 20, 38, ID.jumperFold); P.line(20, 39, 21, 58, ID.jumperFold);
  // them: neck, shoulders and body, sleeves, the arm on the far side
  const T = Pix.shift(P, bx, DY);
  T.rect(m ? 18.5 : 19.5, 28, m ? 11 : 9, 14, FI.neck);
  T.poly(m ? [[-1, 48], [2, 43], [11, 40.2], [37, 40], [46, 42.4], [49, 47.5], [49, 66], [-1, 66]]
    : [[2, 48], [5, 43.2], [13.5, 40.8], [34.5, 40.4], [42.5, 42.6], [45.5, 47], [45, 56], [43.5, 66], [3.5, 66], [2.5, 56]], FI.top);
  if (L.topStyle !== 'long') T.ellipse(24, 40.2, m ? 4.8 : 4.6, 2.8, FI.neck, { clip: [0, 39.8, 48, 48] });
  else T.ellipse(24, 40.1, 3.6, 1.6, FI.neck, { clip: [0, 39.8, 48, 48] });
  const fa = m ? 47 : 44;
  if (L.topStyle !== 'long') { T.capsule(fa, 52, fa + 1, 66, 2.6, 2.4, FI.skinNear); T.capsule(fa - 1, 45, fa, 52, 3.2, 3, FI.sleeve); }
  else T.capsule(fa - 1, 45, fa + 1, 66, 3.2, 2.6, FI.sleeve);
  Figure.paint(T, L, { body: o.body, expr: f.expr, blush: f.blush, eyes: f.eyes, bust: false, head: lean });
  const hx = bx + lean[0], hy = DY + lean[1];   // (their head's corner, as drawn)
  // kissing: the back of your head, your cheek and ear against their face; their hand at your neck
  if (f.kiss) {
    P.capsule(hx + 6, hy + 34, hx + 10, hy + 26, 5, 5, ID.youFace);
    P.ellipse(hx + 12, hy + 21, 12.5, Y.hairStyle === 'shaved' ? 12 : 13, ID.youHair);
    if (Y.hairStyle === 'long') P.poly([[hx + 0.5, hy + 22], [hx + 23.5, hy + 22], [hx + 22, hy + 38], [hx + 13, hy + 41], [hx + 2.5, hy + 37]], ID.youHair);
    P.poly([[hx + 20, hy + 24], [hx + 24.5, hy + 27], [hx + 25.5, hy + 31], [hx + 22, hy + 33.5], [hx + 17, hy + 31]], ID.youFace);
    P.ellipse(hx + 20.5, hy + 21.5, 1.8, 2.6, ID.youEar);
    P.capsule(bx + 6, DY + 47, bx + 1, DY + 37, 3, 2.8, ID.herSleeve);
    P.capsule(bx + 1, DY + 37, hx + 3, hy + 31, 2.2, 2, ID.herHand); P.ellipse(hx + 3, hy + 29, 2.6, 2.2, ID.herHand);
  }
  // your arm round them: your hand on their far arm, or held close, on their far shoulder
  const fx = bx + fa + 1, fy = f.hold ? DY + 44 : DY + 51;
  P.capsule(fx + 3, H + 2, fx + 1, fy + 5, 3.6, 3.2, ID.sleeve);
  P.ellipse(fx - 1, fy + 1, 3.4, 2.6, ID.hand); for (const k of [0, 2]) P.line(fx - 3 + k, fy + 2, fx - 3 + k, fy + 3, ID.finger);
  // your other hand: stroking their hair; held close, round their waist; or on their lap
  if (f.hair) {
    const s = [0, 1, 2, 1][(f.stroke || 0) % 4], cx = hx + 14 + 3 * s, cy = hy + 10 - (s === 1 ? 1 : 0);
    P.capsule(6, H + 4, 13, 42, 4.4, 4, ID.sleeve); P.capsule(13, 42, cx - 4, cy + 4, 4, 3.2, ID.sleeve);
    P.ellipse(cx, cy, 4.4, 3, ID.hand); for (const k of [0, 2]) P.line(cx + k, cy - 2, cx + k + 2, cy - 2, ID.finger);
  } else if (f.hold) {
    P.capsule(10, H + 3, bx + 30, DY + 56, 4, 3.4, ID.sleeve); P.ellipse(bx + 33, DY + 56, 3.6, 2.6, ID.hand);
    P.line(bx + 33, DY + 57, bx + 35, DY + 57, ID.finger);
  } else {
    P.capsule(12, H + 3, bx + 13, DY + 61, 3.8, 3.4, ID.sleeve); P.ellipse(bx + 16, DY + 60, 3.6, 2.6, ID.hand);
    P.line(bx + 16, DY + 61, bx + 18, DY + 61, ID.finger);
  }
  return Pix.render(P, mats(L, !!o.night, Y));
}
// (a still, for the You page: sat as you are, or in a kiss)
const STILL = { expr: 'content', blush: 0, eyes: null, droop: false, hold: false, hair: false, kiss: false, nuzzle: false, stroke: 0 };
const still = (o, f) => ({ w: W, h: H, data: picture(o, Object.assign({}, STILL, f || {})) });
// ── Little things on top: a heart at a kiss, a z or two asleep ──
const HEART = Pix.art(['.o.o.', 'oppPo', 'opppo', '.opo.', '..o..'], { o: '#8a2a4a', p: '#e86a8a', P: '#ffd0dc' });
const ZED = Pix.art(['ooo', '..o', '.o.', 'o..', 'ooo'], { o: '#d8e4ff' });
const sprite = A => Pix.toCanvas(A.data, A.w, A.h);
// (where a kiss's heart rises from, in the pose they're in: above their head; beside the cheek nearest you; where your mouths meet)
function kissAt(w, f) {
  const { bx, lean } = poseOf(f), hx = bx + lean[0], hy = DY + lean[1];
  return w === 'forehead' ? [hx + 25, hy + 6] : w === 'cheek' ? [hx + 15, hy + 26] : [hx + 24, hy + 22];
}

let active = false;
function open(o) {
  return new Promise(resolve => {
    active = true;
    const V0 = o.voice || {}, kisses = o.kisses || ['forehead', 'cheek', 'lips'];
    const st = { warm: o.warm !== false, mins: 0, dozing: false, wants: null, busy: false, react: null, reactT: 0, blinkT: 2 + Math.random() * 3, blink: 0, saidT: 0, ended: null, owed: o.owed || null,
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
      const f = { expr, blush: kiss ? 2 : R ? R.blush || 0 : nuzzle ? 1 : 0, eyes: !st.dozing && !kiss && expr !== 'content' && st.blink > 0 ? 'closed' : null, droop: st.dozing,
        hold: st.on.hold, hair: st.on.hair, kiss, nuzzle, stroke: st.on.hair ? Math.floor(st.clock / 0.32) % 4 : 0 };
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
      if (st.saidT > 0) { st.saidT -= dt; if (st.saidT <= 0) said.classList.add('gone'); }
      face();
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      // (a heart rising from a kiss; asleep, a z now and then, drifting up)
      if (st.dozing && !fx.some(f => f.img === zed && f.t < 0.9)) fx.push({ img: zed, x: DX + 30, y: DY + 8, t: 0, life: 2.2, drift: 1 });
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
