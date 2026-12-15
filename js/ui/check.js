// Subbi: their marks, looked at, close up, from above, as the spanking is seen (js/ui/scene.js): across your lap, still. You lower what's in
// the way and look: how red, where, and till when, said under it. Then some cream, if you like, rubbed in (or straight away, if that's what
// you came for), its sheen over the marks; then you dress them and they're up. Their face is beside it, as in the spanking. No sexual
// content: a seat, marks, and a person's reactions.
// Or on the bed (position 'bed'), poorly: on their front, the duvet turned back to their knees, and nothing on below but their underwear,
// which is all that comes down.
//
//   MarksCheck.open({ look, body, marks, caption, said, expr, cream, position, voice: { sub(key) → text, you(key) → text }, scale }) → Promise<{ salved }>
(function (root) {
'use strict';
const { SceneView, Figure, Pix } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const LAYER = 0.5, CREAM = 3.2;

function open(o) {
  return new Promise(resolve => {
    const inBed = o.position === 'bed', B0 = inBed ? 'none' : 'up', clothes = { top: 'down', bottoms: B0, under: 'up' }, V0 = o.voice || {};
    const S = { stage: 'placed', t: 0, act: null, cream: 0, creamT: 0, salved: false, expr: o.expr || 'shy', saidT: 0, sat: 0 };
    // ── The view ──
    const wrap = el('div'); wrap.id = 'scene'; wrap.classList.add('marksview');
    const view = el('div', 'view'), cv = el('canvas', 'main'), face = el('canvas', 'face'), phase = el('div', 'phase panel'), said = el('div', 'said panel gone');
    face.width = 48; face.height = 48; view.append(cv, face, phase, said);
    // (as wide as the controls under it: css/app.css)
    const V = SceneView.create(cv, { look: o.look, body: o.body, hideMarks: !!o.hideMarks, still: !!o.still });
    // ── Under it: what you see, and what you can do ──
    const ctl = el('div', 'ctl'), cap = el('div', 'panel caption hide'), row = el('div', 'two');
    ctl.append(cap, row);
    const deck = el('div', 'deck'); deck.appendChild(ctl);
    wrap.append(view, deck); document.body.appendChild(wrap);
    const unsteady = SceneView.steady(ctl);
    const say = (who, text, secs) => { if (!text) return; said.textContent = pn(text); said.className = 'said panel' + (who === 'you' ? ' you' : ''); S.saidT = secs || 2.4 + text.length / 40; };
    function buttons(list) { row.innerHTML = ''; row.className = list.length > 1 ? 'two' : ''; for (const [label, cls, fn] of list) row.appendChild(btn(label, 'big wide ' + (cls || ''), fn)); }
    // (a layer at a time, a moment each)
    function dress(to, then) { const layers = ['bottoms', 'under'].filter(x => clothes[x] !== to[x]); S.act = { t: 0, dur: LAYER * Math.max(1, layers.length), to, then }; buttons([]); }
    function look() {
      dress({ bottoms: inBed ? 'none' : 'down', under: 'down' }, () => {
        S.stage = 'looking'; cap.textContent = o.caption || ''; cap.classList.toggle('hide', !o.caption);
        say('sub', o.said);
        if (o.cream) { buttons([]); setTimeout(creamOn, 1400); }
        else buttons([['Put some cream on', 'go', creamOn], ['That’s all', '', done]]);
      });
    }
    function creamOn() {
      if (S.stage !== 'looking') return;
      S.stage = 'cream'; S.creamT = 0; buttons([]); say('you', V0.you && V0.you('salve_on'), 1.6);
      setTimeout(() => { if (S.stage === 'cream') { say('sub', V0.sub && V0.sub('salve_cool')); S.expr = 'shy'; } }, 1300);
    }
    function done() {
      if (S.stage === 'dressing') return;
      S.stage = 'dressing'; cap.classList.add('hide'); say('you', V0.you && V0.you('check_done'), 1.4);
      dress({ bottoms: B0, under: 'up' }, () => setTimeout(close, 500));
    }
    // ── Each frame ──
    let raf = 0, last = performance.now(), T = 0, faceKey = '';
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (S.act) {
        const A = S.act; A.t += dt;
        // (the bottoms first, going down; the underwear first, coming up)
        const half = A.t >= A.dur / 2;
        // (in bed, there's only the underwear)
        if (A.to.under === 'down') { if (A.t > 0.15) clothes.bottoms = A.to.bottoms; if (inBed ? A.t > 0.15 : half) clothes.under = 'down'; }
        else { if (A.t > 0.15) clothes.under = 'up'; if (half) clothes.bottoms = A.to.bottoms; }
        if (A.t >= A.dur) { Object.assign(clothes, A.to); S.act = null; A.then(); }
      }
      if (S.stage === 'cream') {
        S.creamT += dt; S.cream = Math.min(1, S.cream + dt / 2);
        if (S.creamT >= CREAM) { S.stage = 'looking'; S.salved = true; S.expr = 'tender'; buttons([['That’s all', 'go', done]]); }
      }
      phase.textContent = S.stage === 'cream' ? 'The cream' : S.stage === 'dressing' ? (inBed ? 'Tucked back in' : 'Dressing') : S.stage === 'placed' ? (inBed ? 'On the bed' : 'Across your lap') : 'Looking';
      if (S.saidT > 0) { S.saidT -= dt; if (S.saidT <= 0) said.classList.add('gone'); }
      const key = S.expr; if (key !== faceKey) { faceKey = key; const P = Figure.portrait(o.look, { body: o.body, expr: S.expr }); Pix.toCanvas(P.data, P.w, P.h, face); }
      V.draw({ t: T, position: inBed ? 'bed' : 'otk', swing: null, area: 'cheek', implement: 'hand', soothe: S.stage === 'cream', salve: S.cream, clothes, marks: o.marks || {}, squirm: S.stage === 'cream' ? 0.15 : 0, fight: 0.2, hits: 0 });
      raf = requestAnimationFrame(frame);
    }
    function close() { cancelAnimationFrame(raf); unsteady(); wrap.remove(); resolve({ salved: S.salved }); }
    buttons([['Take a look', 'go', look]]);
    raf = requestAnimationFrame(frame);
  });
}
root.MarksCheck = { open };
})(typeof window !== 'undefined' ? window : globalThis);
