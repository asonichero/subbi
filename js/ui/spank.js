// Subbi: the spanking, played: js/correction.js (Thorn's session, in 2D) with the close-up from above (js/ui/scene.js), their face beside it
// (we can't see it from up here), what's said, and your controls: start and stop, soothe, the cream, the pace and how hard, which side, where, the hand
// or the hairbrush, their clothes, and ending it. A hand back over their seat waits for you: tell them to move it, or hold the wrist. Their
// word stops everything at once, and nothing here can override it. Across your knee only.
//
//   Spank.open({ look, body, profile, rel, marks, implement, clothes?, rng, voice, name, word, swats? }) → Promise<result> (js/correction.js's result)
//   (swats: a forfeit, as play: counted in the corner, and it ends by itself on the last; That’s enough ends it sooner)
//   (clothes: how they start; dressed unless it says otherwise: the correction test's)
(function (root) {
'use strict';
const { Correction, SceneView, Figure, Pix, Icons } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const AREAS = [['cheek', 'Cheeks'], ['sitspot', 'Sit spots'], ['thighs', 'Thighs']];
const SIDES = [['alt', 'Both'], ['L', 'Left'], ['R', 'Right']];
const IMPL = { hand: 'Hand', hairbrush: 'Hairbrush', paddle: 'Paddle', belt: 'Belt' };

function open(o) {
  return new Promise(resolve => {
    const c = Correction.create({ profile: o.profile, rel: o.rel, position: 'otk', implement: o.implement || 'hand', clothes: Object.assign({ top: 'down', bottoms: 'up', under: 'up' }, o.clothes),
      marks: o.marks, rng: o.rng, voice: o.voice, coverWaits: true });
    const skirt = (o.look && o.look.bottomsStyle) === 'skirt';
    // ── The view ──
    const wrap = el('div'); wrap.id = 'scene';
    const view = el('div', 'view'), cv = el('canvas', 'main'), face = el('canvas', 'face'), phase = el('div', 'phase panel'), said = el('div', 'said panel gone');
    face.width = 48; face.height = 48;
    // (their state, top right, and the sound switch beside it: the smacks are heard, nothing else is, and never a voice)
    const corner = el('div', 'corner'), snd = btn('', 'ibtn', () => { const S = root.Sound; if (S) S.set(!S.on()); sndIcon(); });
    snd.dataset.a = 'Sound';
    function sndIcon() {
      const S = root.Sound, on = !!(S && S.on()); snd.innerHTML = ''; const i = el('img'); i.src = Icons.url(on ? 'sound' : 'mute', 1); i.alt = ''; snd.appendChild(i);
      snd.title = on ? 'Sound’s on (tap to turn it off)' : 'Sound’s off (tap to turn it on)'; snd.setAttribute('aria-label', snd.title); snd.setAttribute('aria-pressed', String(on));
    }
    sndIcon(); corner.append(phase, snd);
    view.append(cv, face, corner, said);
    const k = o.scale || 2; cv.style.width = SceneView.W * k / (devicePixelRatio || 1) + 'px'; cv.style.height = SceneView.H * k / (devicePixelRatio || 1) + 'px';
    const V = SceneView.create(cv, { look: o.look, body: o.body, hideMarks: !!o.hideMarks, still: !!o.still });
    // ── The controls ──
    const ctl = el('div', 'ctl');
    const dist = el('div', 'dist'), bar = el('div', 'bar'), fill = el('i'), bandLab = el('span', null, '');
    const MAX = c.harshAt * 1.05;
    for (const at of [0.3, 0.6, 0.9, 1]) { const b = el('b'); b.style.left = (at / MAX * 100) + '%'; bar.appendChild(b); }
    const hb = el('b', 'harsh'); hb.style.left = (c.harshAt / MAX * 100) + '%'; bar.append(hb, fill);
    dist.append(el('span', null, '{Them}'), bar);
    const bandRow = el('div', 'lab'); bandRow.appendChild(bandLab);
    const runB = btn('Spank', 'go big run', () => { if (c.st.soothe) c.set({ soothe: false }); if (c.st.cream) c.cream(false); c.run(); sync(); });
    const sootheB = btn('Soothe', 'big', () => { c.set({ soothe: !c.st.soothe }); sync(); });
    // (the cream: on bare skin, so it lowers what's in the way; worked in after the last smack, it eases sitting on it for hours)
    const creamB = btn('Cream', 'big', () => { c.cream(!(c.st.cream || c.st.creamNext)); sync(); }); creamB.title = pn('Some cream on {their} marks');
    const two = el('div', 'two three'); two.append(runB, sootheB, creamB);
    const stepper = (label, key, lo, hi, step, fmt) => {
      const box = el('div'), lab = el('div', 'lab', label), row = el('div', 'step'), v = el('span', 'v');
      const set = d => { c.set({ [key]: Math.round(Math.min(hi, Math.max(lo, c.st[key] + d)) * 100) / 100 }); sync(); };
      row.append(btn('−', '', () => set(-step)), v, btn('+', '', () => set(step))); box.append(lab, row);
      return { box, draw: () => { v.textContent = fmt(c.st[key]); } };
    };
    const pace = stepper('Pace', 'pace', 0.5, 2, 0.25, x => x <= 0.75 ? 'Slow' : x <= 1.25 ? 'Steady' : x <= 1.75 ? 'Brisk' : 'Fast');
    const hard = stepper('How hard', 'strength', 0.5, 1.5, 0.25, x => x <= 0.75 ? 'Light' : x <= 1.0 ? 'Firm' : x <= 1.25 ? 'Hard' : 'Very hard');
    const two2 = el('div', 'two'); two2.append(pace.box, hard.box);
    const segs = [];
    const seg = (label, opts, get, set) => {
      const box = el('div'), d = el('div', 'seg'); box.append(el('div', 'lab', label), d);
      const draw = () => { d.innerHTML = ''; for (const [v, l] of opts()) d.appendChild(btn(l, v === get() ? 'on' : '', () => { set(v); sync(); })); };
      segs.push(draw); return box;
    };
    const areaS = seg('Where', () => AREAS, () => c.st.area, v => c.set({ area: v }));
    const sideS = seg('Which side', () => SIDES, () => c.st.side, v => c.set({ side: v }));
    // (a forfeit is paid with the hand: no other implement on offer)
    const implS = seg('With', () => (o.swats ? [o.implement || 'hand'] : c.implements()).map(k => [k, IMPL[k]]), () => c.st.implement, v => c.implement(v));
    // (clothes: the bottoms and the underwear, as they are; the underwear can't come down with the bottoms still up. The top stays down: it
    // comes to just above their seat)
    const clothes = el('div'), cl = el('div', 'seg'); clothes.append(el('div', 'lab', '{Their} clothes'), cl);
    const drawClothes = () => {
      const C = c.clothes; cl.innerHTML = '';
      cl.appendChild(btn(C.bottoms === 'up' ? (skirt ? 'Lift skirt' : 'Lower bottoms') : (skirt ? 'Skirt down' : 'Pull bottoms up'), '', () => { c.dress({ bottoms: C.bottoms === 'up' ? 'down' : 'up' }); sync(); }));
      const u = btn(C.under === 'up' ? 'Lower underwear' : 'Underwear up', '', () => { c.dress({ under: C.under === 'up' ? 'down' : 'up' }); sync(); });
      if (C.under === 'up' && C.bottoms === 'up') u.disabled = true;
      cl.appendChild(u);
    };
    const endB = btn('That’s enough', 'good wide', () => { c.end(); sync(); });
    ctl.append(dist, bandRow, two, two2, areaS, sideS, implS, clothes, endB);
    // ── A hand back over their seat: the choice covers the controls (it's all you can do till it's dealt with), and leaves the view clear
    // to see it; their word, over the view ──
    const cover = el('div', 'cover panel hide');
    cover.append(el('b', null, 'A hand back over {their} seat.'), el('small', null, 'It waits for you.'),
      btn('Tell {them} to move it', 'go big wide', () => { c.handDown(); sync(); }), btn('Hold {their} wrist', 'big wide', () => { c.takeHand(); sync(); }));
    const word = el('div', 'word panel hide'); view.append(word);
    const deck = el('div', 'deck'); deck.append(ctl, cover);
    wrap.append(view, deck); document.body.appendChild(wrap);

    // ── What's said ──
    let saidT = 0;
    c.on((type, d) => {
      if (type === 'say') { said.textContent = pn(d.text); said.className = 'said panel' + (d.who === 'you' ? ' you' : ''); saidT = 2.6 + d.text.length / 40; }
      if (type === 'word') { word.innerHTML = ''; word.append(el('div', null, `“${o.word}.”`), el('small', null, 'Everything stops.')); word.classList.remove('hide'); }
      if (type === 'end') { result = d; setTimeout(close, d.outcome === 'word' ? 2600 : 1400); }
      if (type === 'hit' && root.Sound) root.Sound.impact(d.implement, { strength: d.strength, cushion: d.cushion });
      if (type === 'hit' && o.swats && d.hits >= o.swats && !paid) { paid = true; c.run(false); setTimeout(() => { c.end(); sync(); }, 700); }
      if (type === 'state' || type === 'cover' || type === 'pin' || (type === 'hit' && d.hits === 1)) sync();
    });
    let result = null, raf = 0, last = performance.now(), faceKey = '', T = 0, paid = false;
    function sync() {
      runB.textContent = c.st.running ? 'Stop' : 'Spank'; runB.classList.toggle('on', c.st.running);
      sootheB.classList.toggle('on', !!c.st.soothe); creamB.classList.toggle('on', !!(c.st.cream || c.st.creamNext));
      const busy = c.st.phase !== 'turn' || !!c.st.ending || c.st.word;
      for (const b of ctl.querySelectorAll('button')) b.disabled = busy;
      pace.draw(); hard.draw(); segs.forEach(f => f()); drawClothes();
      if (!c.hits) creamB.disabled = true;
      if (busy) for (const b of ctl.querySelectorAll('button')) b.disabled = true;
      cover.classList.toggle('hide', !c.covering);
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (!result) c.update(dt);
      const D = c.distress(); fill.style.width = Math.min(100, D / MAX * 100) + '%'; bandLab.textContent = c.band()[0].toUpperCase() + c.band().slice(1);
      const ph = c.phase(); phase.textContent = pn(o.swats && !['over', 'word', 'ending'].includes(ph.key) ? `Forfeit: ${Math.min(o.swats, c.hits)} of ${o.swats}` : ph.label);
      const f = c.face(), bl = c.blush > 0.3 ? 1 : 0, key = f + bl;
      if (key !== faceKey) { faceKey = key; const P = Figure.portrait(o.look, { body: o.body, expr: f, blush: !!bl }); Pix.toCanvas(P.data, P.w, P.h, face); }
      if (saidT > 0) { saidT -= dt; if (saidT <= 0) said.classList.add('gone'); }
      V.draw({ t: T, swing: c.swing, area: c.st.area, implement: c.st.implement, soothe: (c.st.soothe || c.st.cream) && !c.swing, salve: c.creamed, clothes: c.clothes, marks: c.marks,
        squirm: c.squirm(), fight: c.fight(), covering: c.covering, pinned: c.pinned, hits: c.hits });
      raf = requestAnimationFrame(frame);
    }
    function close() { cancelAnimationFrame(raf); wrap.remove(); resolve(result); }
    sync(); raf = requestAnimationFrame(frame);
  });
}
root.Spank = { open };
})(typeof window !== 'undefined' ? window : globalThis);
