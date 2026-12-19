// Subbi: a cuddle, close up. You're on the sofa and they're curled up on your lap, their head on your shoulder, your arm round them; what
// we see is them, from the shoulders up, and the shoulder and arms of you, in the jumper the spanking scene gives you (js/ui/scene.js). Their
// face is their portrait (js/ui/figure.js), moved into place: it blinks, goes pink at a kiss, and closes its eyes when they doze off. Under it,
// what you can do: a kiss (on the forehead, the cheek, the lips: whichever their terms allow), stroke their hair, hold them close, or that's
// enough for now. Asking to get up, they say so, and it's yours to let them or keep them a little longer; asleep on you, let them sleep,
// carry them to bed, or wake them gently. It runs as long as you're there: the world ticks under it (o.tick), and leaving the app ends it.
//
// Owed from a race (o.owed): how much of it's given shows under the picture ("3 of 10 min · 2 of 5 kisses"), till it's paid.
//
//   CuddleView.open({ look, body, kisses, night, warm, ask, opening, owed?: { mins, kisses, kissed, paid }, voice: { you(key) → text },
//     act(what) → result, answer(yes) → result, end(how) → result, tick() → { events, state: { mins, dozing, wants, warm, owed } | null } })
//     → Promise<result>   · CuddleView.active
(function (root) {
'use strict';
const { Figure, Pix } = root;
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const W = 96, H = 60, DX = 18, DY = 6, TICK = 2000;
// ── The picture ──
const ID = { wall: 40, wallLine: 41, sofa: 42, sofaTop: 43, cushion: 44, jumper: 45, jumperFold: 46, sleeve: 48, hand: 49, finger: 50, frame: 51, art: 52 };
const matCache = new Map();
function mats(L, night) {
  const key = JSON.stringify(L) + night; if (matCache.has(key)) return matCache.get(key);
  const M = Figure.mats(L).slice();
  const dim = c => (night ? Pix.hex(Pix.mix(Pix.rgb(c), [40, 34, 70], 0.42)) : c);
  M[ID.wall] = Pix.mat(dim('#e6d4b4'), { z: 0.05, outline: false, shade: 0 });
  M[ID.wallLine] = Pix.mat(dim('#d8c4a2'), { z: 0.06, outline: false, shade: 0, flat: true });
  M[ID.frame] = Pix.mat(dim('#8a5a3a'), { z: 0.07 }); M[ID.art] = Pix.mat(dim('#7aa0b8'), { z: 0.08, shade: 0 });
  M[ID.sofa] = Pix.mat(dim('#6a8a5a'), { z: 0.1 }); M[ID.sofaTop] = Pix.mat(dim('#7a9a68'), { z: 0.12, light: true });
  M[ID.cushion] = Pix.mat(dim('#86a874'), { z: 0.15, light: true });
  M[ID.jumper] = Pix.mat('#6a7a9a', { z: 0.3, shade: 2 }); M[ID.jumperFold] = Pix.mat('#5a6a8a', { z: 0.31, outline: false, flat: true, tone: 'd' });
  M[ID.sleeve] = Pix.mat('#6a7a9a', { z: 32, shade: 1 }); M[ID.hand] = Pix.mat(Pix.mulRamp('#d9a982'), { z: 33, shade: 1 });
  M[ID.finger] = Pix.mat(Pix.mulRamp('#d9a982'), { z: 33, flat: true, tone: 'd' });
  matCache.set(key, M); return M;
}
// (their portrait's drawing, moved into place: dx, dy)
function shifted(P, dx, dy) {
  const c = o => (o && o.clip ? Object.assign({}, o, { clip: [o.clip[0] + dx, o.clip[1] + dy, o.clip[2] + dx, o.clip[3] + dy] }) : o);
  return { w: P.w, h: P.h, get: (x, y) => P.get(x + dx, y + dy),
    px: (x, y, id, o) => P.px(x + dx, y + dy, id, c(o)), rect: (x, y, w, h, id, o) => P.rect(x + dx, y + dy, w, h, id, c(o)),
    ellipse: (x, y, rx, ry, id, o) => P.ellipse(x + dx, y + dy, rx, ry, id, c(o)),
    capsule: (ax, ay, bx, by, ra, rb, id, o) => P.capsule(ax + dx, ay + dy, bx + dx, by + dy, ra, rb, id, c(o)),
    poly: (pts, id, o) => P.poly(pts.map(([x, y]) => [x + dx, y + dy]), id, c(o)), line: (x0, y0, x1, y1, id, o) => P.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, id, c(o)) };
}
// The wall and a picture on it (dimmer by night), the sofa's back; your shoulder and chest on the left, your head out of the picture above;
// them, leaning in, their head on your shoulder; your arm round them, your hand on their far arm, and your other hand at their waist.
function picture(o, f) {
  const L = Figure.lookOf(o.look), P = Pix.buffer(W, H), m = o.body === 'm', dy = DY + (f.droop ? 1 : 0);
  P.rect(0, 0, W, H, ID.wall);
  for (let x = 6; x < W; x += 9) P.rect(x, 0, 1, 22, ID.wallLine);
  P.rect(66, 3, 20, 14, ID.frame); P.rect(68, 5, 16, 10, ID.art);
  // the sofa's back, its rolled top, a cushion behind them
  P.rect(0, 22, W, H - 22, ID.sofa); P.capsule(-4, 23, W + 4, 23, 3.5, 3.5, ID.sofaTop);
  P.poly([[60, 30], [92, 28], [95, 58], [64, 60]], ID.cushion);
  // you: your shoulder rising out of the top left (your head's above, out of the picture), your arm and chest down the left
  P.poly([[-2, 2], [9, 4], [19, 8.5], [26, 14], [31, 21], [34, 31], [36, 45], [37, 60], [-2, 60]], ID.jumper);
  P.line(17, 20, 21, 34, ID.jumperFold); P.line(21, 35, 23, 58, ID.jumperFold);
  // them: their portrait, leaning on you, and the rest of them below it
  const T = shifted(P, DX, dy);
  T.poly(m ? [[3, 48], [5, 41.5], [13, 38.2], [35, 38.2], [43, 41.5], [45, 48], [46, 60], [2, 60]] : [[7, 48], [9, 41.5], [15.5, 38.6], [32.5, 38.6], [39, 41.5], [41, 48], [42, 60], [6, 60]], Figure.ID.top);
  Figure.paint(T, L, { body: o.body, expr: f.expr, blush: f.blush, eyes: f.eyes });
  // your arm round them: up their far side to your hand on their arm, and your other hand at their waist
  const fx = DX + (m ? 44 : 40), fy = dy + 44;
  P.capsule(fx + 4, H + 2, fx + 2, fy + 6, 3.6, 3.2, ID.sleeve);
  P.ellipse(fx - 1, fy + 1, 3.4, 2.6, ID.hand); for (const k of [0, 2]) P.line(fx - 3 + k, fy + 2, fx - 3 + k, fy + 3, ID.finger);
  P.capsule(12, H + 3, 31, H - 4, 3.8, 3.4, ID.sleeve); P.ellipse(34, H - 4, 3.6, 2.6, ID.hand);
  P.line(34, H - 3, 36, H - 3, ID.finger);
  return Pix.render(P, mats(L, !!o.night));
}
// ── Little things on top: a heart at a kiss, a z or two asleep ──
const HEART = Pix.art(['.o.o.', 'oppPo', 'opppo', '.opo.', '..o..'], { o: '#8a2a4a', p: '#e86a8a', P: '#ffd0dc' });
const ZED = Pix.art(['ooo', '..o', '.o.', 'o..', 'ooo'], { o: '#d8e4ff' });
const sprite = A => Pix.toCanvas(A.data, A.w, A.h);
// (where a kiss's heart rises from: above their head; beside the cheek nearest you; beside their mouth, on the far side)
const KISS_AT = { forehead: [DX + 22, DY + 6], cheek: [DX + 6, DY + 24], lips: [DX + 36, DY + 28] };

let active = false;
function open(o) {
  return new Promise(resolve => {
    active = true;
    const V0 = o.voice || {}, kisses = o.kisses || ['forehead', 'cheek', 'lips'];
    const st = { warm: o.warm !== false, mins: 0, dozing: false, wants: null, busy: false, react: null, reactT: 0, blinkT: 2 + Math.random() * 3, blink: 0, saidT: 0, ended: null, owed: o.owed || null };
    const wrap = el('div'); wrap.id = 'scene'; wrap.classList.add('cuddleview');
    const view = el('div', 'view'), cv = el('canvas', 'main'), phase = el('div', 'phase panel'), said = el('div', 'said panel gone');
    cv.width = W; cv.height = H; view.append(cv, phase, said);
    const ctl = el('div', 'ctl'), deck = el('div', 'deck'); deck.appendChild(ctl); wrap.append(view, deck); document.body.appendChild(wrap);
    const g = cv.getContext('2d'), base = Pix.canvas(W, H), heart = sprite(HEART), zed = sprite(ZED), fx = [];
    const say = (who, text, secs) => { if (!text) return; said.textContent = pn(text); said.className = 'said panel' + (who === 'you' ? ' you' : ''); st.saidT = secs || 2.6 + text.length / 30; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // (the face: how they are, or how they've just reacted, for a moment; blinking now and then; asleep, eyes closed)
    let picKey = '';
    function face() {
      const R = st.react && st.reactT > 0 ? st.react : null;
      const expr = st.dozing ? 'sleepy' : R ? R.expr : st.wants ? (st.wants === 'hungry' ? 'pout' : 'concerned') : st.warm ? 'soft' : 'neutral';
      const f = { expr, blush: R ? R.blush || 0 : 0, eyes: !st.dozing && st.blink > 0 ? 'closed' : null, droop: st.dozing };
      const key = JSON.stringify(f); if (key === picKey) return; picKey = key;
      Pix.toCanvas(picture(o, f), W, H, base);
    }
    // ── What you can do ──
    function rows(list) {
      ctl.innerHTML = '';
      for (const r of list) {
        if (typeof r === 'string') { ctl.appendChild(el('div', 'lab', r)); continue; }
        const row = el('div', r.length === 3 ? 'two three' : r.length === 2 ? 'two' : '');
        for (const [label, cls, fn] of r) row.appendChild(btn(label, 'big wide ' + (cls || ''), fn));
        ctl.appendChild(row);
      }
    }
    const KL = { forehead: 'Forehead', cheek: 'Cheek', lips: 'Lips' };
    function controls() {
      if (st.ended) return rows([]);
      if (st.wants) return rows([[['Off you go', 'go', () => answer(true)], ['A little longer', '', () => answer(false)]]]);
      if (st.dozing) return rows([[...(kisses.includes('forehead') ? [['Kiss {their} forehead', '', () => act('forehead')]] : []), ['Stroke {their} hair', '', () => act('hair')]],
        [['Carry {them} to bed', 'go', () => end('carry')], ['Wake {them} gently', '', () => end('wake')]]]);
      const K = kisses.map(k => [KL[k], '', () => act(k)]);
      return rows([...(K.length ? ['A kiss', K] : []), [['Stroke {their} hair', '', () => act('hair')], ['Hold {them} close', '', () => act('hold')]], [['That’s enough for now', '', () => end('you')]]]);
    }
    function react(r) {
      if (!r) return;
      if (r.text) say('sub', r.text);
      st.react = { expr: r.expr || 'soft', blush: r.blush || 0 }; st.reactT = 2.4;
      if (r.kissed) { const [x, y] = KISS_AT[r.kissed]; for (let k = 0; k < (r.kissed === 'lips' ? 3 : 1); k++) fx.push({ img: heart, x: x - 2 + (k - 1) * 4 * (k ? 1 : 0), y: y - 3, t: -k * 0.25, life: 1.4 }); }
    }
    function act(what) {
      if (st.busy || st.ended) return;
      const r = o.act(what); if (!r) return;
      if (!r.ok) { if (r.reason === 'gone') return finish(null); return; }
      // (a kiss owed, given; the last of it, and it's paid)
      if (st.owed && (r.kissed || (st.dozing && what === 'forehead'))) st.owed.kissed++;
      if (st.owed && r.paid) st.owed.paid = true;
      react(r);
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
        else if (e.type === 'cuddleEnded') { st.ended = e; if (e.text) say('sub', e.text); setTimeout(() => finish(e), 1600); controls(); }
      }
      if (!x.state && !st.ended) { st.ended = { ok: false, how: 'gone' }; finish(st.ended); return; }
      if (x.state) { st.mins = x.state.mins; st.warm = x.state.warm; if (x.state.owed) st.owed = x.state.owed; }
    }
    // ── Each frame ──
    let raf = 0, last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (now > tickAt && !st.busy && !st.ended) { tickAt = now + TICK; tick(); }
      if (st.reactT > 0) st.reactT -= dt;
      if (st.blink > 0) st.blink -= dt; else if ((st.blinkT -= dt) <= 0) { st.blink = 0.14; st.blinkT = 2.5 + Math.random() * 4; }
      if (st.saidT > 0) { st.saidT -= dt; if (st.saidT <= 0) said.classList.add('gone'); }
      face();
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      // (a heart rising from a kiss; asleep, a z now and then, drifting up)
      if (st.dozing && !fx.some(f => f.img === zed && f.t < 0.9)) fx.push({ img: zed, x: DX + 34, y: DY + 10, t: 0, life: 2.2, drift: 1 });
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]; f.t += dt; if (f.t > f.life) { fx.splice(i, 1); continue; } if (f.t < 0) continue;
        g.globalAlpha = Math.min(1, 2.5 * (1 - f.t / f.life)); g.drawImage(f.img, Math.round(f.x + (f.drift || 0) * 4 * f.t), Math.round(f.y - 6 * f.t)); g.globalAlpha = 1;
      }
      phase.textContent = pn(st.dozing ? 'Asleep on you' : `On your lap${owedSaid() || (st.mins >= 1 ? ' · ' + Math.round(st.mins) + ' min' : '')}`);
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
root.CuddleView = { open, picture, W, H, get active() { return active; } };
})(typeof window !== 'undefined' ? window : globalThis);
