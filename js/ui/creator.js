// Subbi: the creator. You make the sub, every part of them: who they are (and that they're an adult), how they look, how they resist and
// what they're like, why they asked you for this, the house rules, and their terms (what they agree to; their word is Red). At the end it
// hands World.create what it needs; the terms conversation follows (js/ui/app.js). Who they are is theirs from then on. Opened again later,
// with the world (edit), it's their terms alone: taking something out is yours, anything new you ask them about (World.editTerms takes
// what it gives back, { terms }). wait: the terms they've said not yet to, and how long till you can ask again (World.termWait).
//
//   Creator.open(container, { done(input), cancel? }) · Creator.open(container, { edit: S, wait?, done({ terms }), cancel })
(function (root) {
'use strict';
const Sub = root.Sub, Rules = root.Rules, Figure = root.Figure, Pix = root.Pix, Lines = root.Lines, Icons = root.Icons;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn, as chosen here, once they are)
let chosen = null;
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t, { pronouns: chosen && chosen.pronouns }) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const field = (label, input) => { const l = el('label', 'field'); l.append(el('span', null, label), input); return l; };
function seg(options, value, set) {
  const d = el('div', 'seg');
  const draw = () => { d.innerHTML = ''; for (const [v, label] of options) { const b = btn(label, v === value() ? 'on' : '', () => { set(v); draw(); }); d.appendChild(b); } };
  draw(); return d;
}
// (a time, on the 24-hour clock the rules are written in: hours, and minutes five apart. A phone's own time box shows a 12-hour time in
// some places, and on a phone it was cut short)
function timePick(value, set) {
  const w = el('span', 'timepick'), h = el('select'), m = el('select'), two = n => String(n).padStart(2, '0');
  h.setAttribute('aria-label', 'Hour'); m.setAttribute('aria-label', 'Minutes');
  const [hh, mm] = (/^\d\d:\d\d$/.test(value || '') ? value : '00:00').split(':').map(Number);
  for (let i = 0; i < 24; i++) h.appendChild(new Option(two(i)));
  const mins = []; for (let i = 0; i < 60; i += 5) mins.push(i); if (!mins.includes(mm)) { mins.push(mm); mins.sort((a, b) => a - b); }
  for (const i of mins) m.appendChild(new Option(two(i)));
  h.value = two(hh); m.value = two(mm);
  const fire = () => set(`${h.value}:${m.value}`); h.onchange = fire; m.onchange = fire;
  w.append(h, el('b', null, ':'), m);
  return w;
}
// ── Their day: up, breakfast, lunch, dinner, winding down, bed; your work, and while you're at it, them out at work too, working from
// home, or at home; and when you look over their week together. The creator's, and their schedule's, changed later (js/ui/app.js). A
// time not set yet (null) shows what it would be (World.dayDefaults), and follows when they're up, or bed, till it's set. ──
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WEEK = [1, 2, 3, 4, 5, 6, 0];
const WORK_MODE = [['out', 'Out at work too'], ['home', 'Working from home'], ['free', 'At home']];
const WORK_NOTE = {
  out: 'While you’re both at work, nothing happens at home, and {they} miss{es} you more slowly. A rule that comes due then is seen to when {theyre} home.',
  home: 'While you’re at work, {theyre} at the desk, working, till you’re both done. {They} miss{es} you more slowly, and {their} rules come due as on any day at home.',
  free: 'While you’re at work, {theyre} at home with {their} own day.',
};
function dayFields(p, D, redraw, say) {
  const t = say || pn, W = root.World, def = W.dayDefaults(D), M = D.meals || (D.meals = {});
  // (up, or bed, moved: a time that was only what it would have been follows)
  const anchor = (k, v) => { const d0 = W.dayDefaults(D); D[k] = v; if (k === 'wake' && M.breakfast === d0.breakfast) M.breakfast = null; if (k === 'bed' && D.wind === d0.wind) D.wind = null; redraw(); };
  const r1 = el('div', 'row stretch'); r1.append(field('Up at', timePick(D.wake, v => anchor('wake', v))), field('In bed by', timePick(D.bed, v => anchor('bed', v)))); p.appendChild(r1);
  const meal = k => timePick(M[k] || def[k], v => { M[k] = v; });
  const r2 = el('div', 'row stretch'); r2.append(field('Breakfast', meal('breakfast')), field('Lunch', meal('lunch')), field('Dinner', meal('dinner'))); p.appendChild(r2);
  p.appendChild(field('Winding down from', timePick(D.wind || def.wind, v => { D.wind = v; })));
  p.appendChild(el('small', null, 'An hour before bed to start: the telly off, a book, the day wound down.'));
  // (your work: the hours and the days; and them, while you're at it)
  const Wk = D.work, wr = el('div', 'li'), wc = check(!!Wk); wr.style.padding = 'calc(var(--u) * 4) 0 calc(var(--u) * 2)';
  wc.onclick = () => { D.work = D.work ? null : { from: '09:00', to: '17:00', days: [1, 2, 3, 4, 5], mode: 'out' }; redraw(); };
  wr.append(wc, el('span', 'grow', 'You work')); p.appendChild(wr);
  if (Wk) {
    const r3 = el('div', 'row stretch'); r3.append(field('From', timePick(Wk.from, v => { Wk.from = v; })), field('Till', timePick(Wk.to, v => { Wk.to = v; }))); p.appendChild(r3);
    const dd = el('div', 'seg days'); dd.setAttribute('role', 'group'); dd.setAttribute('aria-label', 'Working days');
    for (const d of WEEK) { const on = (Wk.days || []).includes(d), b = btn(DAYS[d], on ? 'on' : '', () => { Wk.days = on ? Wk.days.filter(x => x !== d) : (Wk.days || []).concat(d); redraw(); }); b.setAttribute('aria-pressed', String(on)); dd.appendChild(b); }
    p.appendChild(field('On', dd));
    p.appendChild(field(t('While you’re at work, {theyre}'), seg(WORK_MODE, () => Wk.mode || 'out', v => { Wk.mode = v; redraw(); })));
    p.appendChild(el('small', null, t(WORK_NOTE[Wk.mode || 'out'])));
  }
  // (the day, and the time, you look over their week together)
  const R = D.review || (D.review = { day: 0, time: '19:00' });
  p.appendChild(field(t('Looking over {their} week'), seg(WEEK.map(d => [d, DAYS[d]]), () => R.day, v => { R.day = v; })));
  p.appendChild(field('At', timePick(R.time, v => { R.time = v; })));
}
function check(on, fixed) { const c = el('span', 'check' + (on ? ' on' : '') + (fixed ? ' fixed' : '')); return c; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const DEFAULT_RULES = { bedtime: '23:00', treats: null, bed: null, manners: null };
const TITLES = ['Sir', 'Ma’am', 'Miss', 'Boss'];
const FEEL = [['slowly', 'Slowly'], ['usual', 'In time'], ['easily', 'Easily']];
const TOL = [[0.3, 'Low'], [0.5, 'Middling'], [0.7, 'High']];
const ADDRESSES = [['sir', 'Sir'], ['maam', 'Ma’am'], ['neither', 'Neither']], STRANGER = { Sir: 'sir', 'Ma’am': 'maam', Miss: 'maam' };
const TRAITS = [['needy', 'Needs you', 'How much {they} need{s} your attention'], ['playful', 'Playful', 'How quickly {they} get{s} bored'], ['appetite', 'Appetite', 'How often {theyre} hungry'], ['tidy', 'Tidy', 'How tidy {they} keep{s} things']];

// (their terms now, to change: from the world)
function fromWorld(S) {
  return { name: S.sub.name, pronouns: S.sub.pronouns, terms: Sub.termsOf(S.sub.limits), traits: { drive: S.sub.traits.drive == null ? 0.5 : S.sub.traits.drive } };
}
function open(root_, o) {
  const E = o.edit || null;
  const C = E ? fromWorld(E) : {
    name: '', age: '', pronouns: 'she', body: 'f', style: 'charm', feelings: 'usual', tolerance: 0.5, reasons: ['habits'], title: 'Sir', address: 'sir',
    look: Object.assign({}, Figure.LOOK, { skin: pick(Figure.SKIN), hair: pick(Figure.HAIRS.slice(0, 7)), eyes: pick(Figure.EYES), top: pick(Figure.CLOTH.slice(2, 11)) }),
    traits: { needy: 0.5, playful: 0.5, appetite: 0.5, tidy: 0.5, drive: 0.5 },
    rules: Object.keys(Rules.TYPES).map(k => ({ type: k, on: k in DEFAULT_RULES, time: (Rules.TYPES[k].params || {}).time ? DEFAULT_RULES[k] || Rules.TYPES[k].params.time : null, strictness: 'firm' })),
    schedule: { wake: '07:30', bed: '23:30', work: null },
    terms: { consequences: Sub.CONSEQUENCES.filter(k => k !== 'warning'), bare: true, implements: true, off: [], kisses: true, intimacy: false },
  };
  chosen = C;
  let step = 0;
  const STEPS = E ? [terms] : [who, looks, nature, why, house, terms, review], WAIT = o.wait || {};
  const page = el('div', 'screen'); root_.innerHTML = ''; root_.appendChild(page);
  const sc = el('div', 'page scroll'); page.appendChild(sc);
  const preview = () => {
    const p = el('div', 'preview'), a = el('canvas', 'p'), b = el('canvas', 'r');
    const P = Figure.portrait(C.look, { body: C.body, expr: 'happy' }), R = root.Avatar.draw(C.look, { body: C.body });
    Pix.toCanvas(P.data, P.w, P.h, a); Pix.toCanvas(R.data, R.w, R.h, b); p.append(a, b); return p;
  };
  // (their terms, later: on one page, kept where you'd scrolled to as it redraws)
  function drawAll() {
    const y = sc.scrollTop; sc.innerHTML = '';
    for (const f of STEPS) { const panel = el('div', 'panel'); f(panel); sc.appendChild(panel); }
    const err = el('div', 'err'); sc.appendChild(err);
    const foot = el('div', 'foot');
    foot.append(btn('Cancel', '', o.cancel), btn('Save ▸', 'go', () => finish(err)));
    sc.appendChild(foot); sc.scrollTop = y;
  }
  function draw() {
    if (E) return drawAll();
    const y = sc.scrollTop; sc.innerHTML = '';
    sc.appendChild(el('div', 'title', 'A new sub'));
    const st = el('div', 'steps'); STEPS.forEach((_, i) => st.appendChild(el('i', i <= step ? 'on' : ''))); sc.appendChild(st);
    const panel = el('div', 'panel'); sc.appendChild(panel);
    const err = el('div', 'err');
    STEPS[step](panel, err);
    panel.appendChild(err);
    const foot = el('div', 'foot');
    foot.appendChild(step > 0 ? btn('◂ Back', '', () => { step--; draw(); sc.scrollTop = 0; }) : o.cancel ? btn('Cancel', '', o.cancel) : el('span'));
    foot.appendChild(btn(step === STEPS.length - 1 ? `Meet ${C.name} ▸` : 'Next ▸', 'go', () => {
      const bad = check_(STEPS[step]); if (bad) { err.textContent = bad; return; }
      if (step === STEPS.length - 1) return finish(err);
      step++; draw(); sc.scrollTop = 0;
    }));
    sc.appendChild(foot); sc.scrollTop = y;
  }
  function check_(f) {
    if (f === who) {
      if (!C.name.trim()) return '{They} need{s} a name.';
      const a = Math.floor(+C.age); if (!(a >= 18)) return '{They} must be an adult: 18 or over.'; if (a > 120) return 'That isn’t an age.';
    }
    if (f === why && !C.reasons.length) return 'Choose at least one reason.';
    if (f === house && !C.title.trim()) return 'What do {they} call{s} you?';
    if (f === house) try { root.World.schedule(C.schedule); } catch (e) { return e.message; }
    return null;
  }
  // ── 1. Who they are ──
  function who(p) {
    p.appendChild(el('h2', null, 'Who they are'));
    const name = el('input'); name.type = 'text'; name.maxLength = 24; name.value = C.name; name.placeholder = 'Their name'; name.oninput = () => { C.name = name.value; };
    const age = el('input'); age.type = 'number'; age.min = 18; age.max = 120; age.value = C.age; age.placeholder = '18 or over'; age.inputMode = 'numeric'; age.oninput = () => { C.age = age.value; };
    p.append(field('Name', name), field('Age (an adult: 18 or over)', age));
    p.appendChild(field('Pronouns', seg([['she', 'She'], ['he', 'He'], ['they', 'They']], () => C.pronouns, v => { C.pronouns = v; })));
    p.appendChild(field('Body', seg([['f', 'Woman'], ['m', 'Man']], () => C.body, v => { C.body = v; if (C.look.hairStyle === 'long' && v === 'm') C.look.hairStyle = 'short'; draw(); })));
    p.appendChild(el('small', null, 'Everyone in Subbi is an adult. Their body is drawn with adult proportions, whatever you choose.'));
  }
  // ── 2. How they look ──
  function looks(p) {
    p.appendChild(el('h2', null, 'How {they} look{s}'));
    p.appendChild(preview());
    const sw = (label, list, key) => {
      const d = el('div', 'swatches');
      for (const c of list) { const b = el('button', 'swatch' + (C.look[key] === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.onclick = () => { C.look[key] = c; draw(); }; d.appendChild(b); }
      p.appendChild(field(label, d));
    };
    sw('Skin', Figure.SKIN, 'skin');
    p.appendChild(field('Hair', seg([['short', 'Short'], ['bob', 'Bob'], ['long', 'Long'], ['ponytail', 'Ponytail']], () => C.look.hairStyle, v => { C.look.hairStyle = v; draw(); })));
    sw('Hair colour', Figure.HAIRS, 'hair');
    sw('Eyes', Figure.EYES, 'eyes');
    p.appendChild(field('Top', seg([['tee', 'T-shirt'], ['long', 'Long sleeves']], () => C.look.topStyle, v => { C.look.topStyle = v; draw(); })));
    sw('Top colour', Figure.CLOTH, 'top');
    p.appendChild(field('Bottoms', seg([['trousers', 'Trousers'], ['shorts', 'Shorts'], ['skirt', 'Skirt']], () => C.look.bottomsStyle, v => { C.look.bottomsStyle = v; draw(); })));
    sw('Bottoms colour', Figure.CLOTH, 'bottoms');
    sw('Shoes', ['#5a4a42', '#3a3a3e', '#a8744a', '#e8e2d6', '#c85a5a', '#3d4a73'], 'shoes');
  }
  // ── 3. What they're like ──
  function nature(p) {
    p.appendChild(el('h2', null, 'How {they} resist{s}'));
    for (const [k, S] of Object.entries(Sub.STYLES)) {
      const b = btn('', 'card' + (C.style === k ? ' on' : ''), () => { C.style = k; draw(); });
      b.append(el('b', null, S.label), el('span', null, S.about)); p.appendChild(b);
    }
    p.appendChild(el('h2', null, 'What {theyre} like'));
    for (const [k, label, about] of TRAITS) {
      const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round(C.traits[k] * 100); r.oninput = () => { C.traits[k] = r.value / 100; };
      const d = el('div', 'slider'); d.append(el('span', null, label), r, el('small', null, about)); p.appendChild(d);
    }
    p.appendChild(field('How readily {they} forgive{s} you', seg(FEEL, () => C.feelings, v => { C.feelings = v; })));
    p.appendChild(field('How much {they} can take', seg(TOL, () => C.tolerance, v => { C.tolerance = v; })));
  }
  // ── 4. Why they asked ──
  function why(p) {
    p.appendChild(el('h2', null, 'Why {they} asked you'));
    p.appendChild(el('p', null, '{They} came to you. Why? (One or more.)'));
    for (const [k, label] of Object.entries(Sub.REASONS)) {
      const on = C.reasons.includes(k), b = btn('', 'card' + (on ? ' on' : ''), () => { C.reasons = on ? C.reasons.filter(x => x !== k) : C.reasons.concat(k); draw(); });
      b.append(el('b', null, label.charAt(0).toUpperCase() + label.slice(1)), el('span', null, '“' + Lines.ASK[k][0] + '”')); p.appendChild(b);
    }
  }
  // ── 5. The house ──
  function house(p) {
    p.appendChild(el('h2', null, 'You'));
    const t = el('input'); t.type = 'text'; t.maxLength = 24; t.value = C.title; t.oninput = () => { C.title = t.value; };
    // (a title picked: what strangers call you follows it, Sir or Ma'am, unless you say otherwise below)
    const q = el('div', 'seg'); for (const x of TITLES) q.appendChild(btn(x, '', () => { C.title = x; t.value = x; if (STRANGER[x]) { C.address = STRANGER[x]; drawAddr(); } }));
    p.append(field('What {they} call{s} you', t), q);
    // (what strangers call you: a role play's librarian or pit boss is Sir or Ma'am, or neither)
    const a = el('div', 'seg'); a.setAttribute('role', 'group'); a.setAttribute('aria-label', 'Strangers call you');
    function drawAddr() { a.innerHTML = ''; for (const [k, l] of ADDRESSES) a.appendChild(btn(l, C.address === k ? 'on' : '', () => { C.address = k; drawAddr(); })); }
    drawAddr();
    p.append(field('Strangers call you', a), el('small', null, 'In role play, as a librarian or a pit boss: Sir or Ma’am, as a stranger would. Neither, and it’s left out.'));
    if (!E) p.appendChild(el('h2', null, 'House rules')).style.marginTop = 'calc(var(--u) * 10)';
    for (const r of C.rules) {
      const T = Rules.TYPES[r.type], row = el('div', 'rulepick'), c = check(r.on);
      c.onclick = () => { r.on = !r.on; c.classList.toggle('on', r.on); };
      const label = el('span', null, Rules.label(Object.assign({ type: r.type, params: Object.assign({}, T.params, r.time ? { time: r.time } : {}) })));
      row.append(c, label);
      if (r.time) row.appendChild(timePick(r.time, v => { r.time = v; label.textContent = Rules.label({ type: r.type, params: Object.assign({}, T.params, { time: r.time }) }); }));
      else row.appendChild(el('span'));
      p.appendChild(row);
    }
    if (!E) p.appendChild(el('small', null, 'Each rule can be made more or less strict once {theyre} settled in. Telling the truth, and taking a consequence once it’s given, always apply.'));
    p.appendChild(el('h2', null, '{Their} day')).style.marginTop = 'calc(var(--u) * 10)';
    p.appendChild(el('small', null, 'When {theyre} up, eat, wind down and go to bed. You can change it later: {their} schedule, in About {them}.'));
    dayFields(p, C.schedule, draw);
  }
  // ── 6. Their terms ──
  // The consequences, corner time bare under corner time; a spanking, with implements under it, and under that what's off limits (yours to
  // rule out: paddles, belts); kisses, and intimacy under them; and their word, Red. Changed later (E): what they've said not yet to waits
  // a week, greyed (WAIT), and the paddle and the belt say where they stand.
  function terms(p) {
    const T = C.terms, days = ms => Math.max(1, Math.ceil(ms / 86400000)), L0 = E ? E.sub.limits : null;
    p.appendChild(el('h2', null, '{Their} terms'));
    p.appendChild(el('p', null, E ? 'What {they}’ve agreed to. Taking something out is yours to do. Anything new, you ask {them}.' : 'What {they} agree{s} to, when {they} break{s} a rule. Nothing outside this can be given.'));
    // (a row: its tick, indented under what it needs; said not yet to, greyed, with when you can ask again)
    const row = (label, on, toggle, o2) => {
      o2 = o2 || {};
      const w = E && o2.k && !on && WAIT[o2.k], r = el('div', 'li' + (w ? ' notyet' : '')), c = check(on || !!o2.fixed, !!o2.fixed || !!w);
      r.style.padding = o2.indent ? `calc(var(--u) * 1) 0 calc(var(--u) * 3) calc(var(--u) * ${12 * o2.indent})` : 'calc(var(--u) * 3) 0';
      if (!o2.fixed && !w) c.onclick = () => { toggle(); draw(); };
      r.appendChild(c);
      if (o2.icon) { const img = el('img'); img.src = Icons.url(o2.icon, 1); img.style.width = 'calc(var(--u) * 9)'; r.appendChild(img); }
      const t = el('span', 'grow col'); t.appendChild(el('span', null, label));
      if (o2.note) t.appendChild(el('small', null, o2.note));
      if (w) t.appendChild(el('small', null, `Not yet, {they} said. Ask again in ${days(w)} day${days(w) === 1 ? '' : 's'}.`));
      r.appendChild(t); p.appendChild(r); return r;
    };
    const has = k => T.consequences.includes(k), flip = k => () => { T.consequences = has(k) ? T.consequences.filter(x => x !== k) : T.consequences.concat(k); };
    for (const k of Sub.CONSEQUENCES) {
      if (k === 'warning') { row(root.Discipline.LABELS[k], true, null, { fixed: true, icon: k }); continue; }
      row(root.Discipline.LABELS[k], has(k), flip(k), { k, icon: k });
      if (k === 'corner' && has(k)) row('Bare, if you say so', T.bare, () => { T.bare = !T.bare; }, { k: 'bare', indent: 1 });
      if (k === 'spanking' && has(k)) {
        row('With implements', T.implements, () => { T.implements = !T.implements; }, { k: 'implements', indent: 1,
          note: 'The hairbrush and the wooden spoon; the paddle and the belt later, once {theyre} ready for them and say{s} yes.' });
        if (T.implements) {
          const h = el('div', 'li sub'); h.style.padding = 'calc(var(--u) * 1) 0 0 calc(var(--u) * 24)'; h.appendChild(el('small', null, 'Off limits, which you rule out:')); p.appendChild(h);
          for (const [k2, label] of [['paddle', 'Paddles'], ['belt', 'Belts']]) {
            const off = T.off.includes(k2), st = !L0 || off ? '' : L0.implements.includes(k2) ? ' ({they} said yes)' : L0.later.includes(k2) ? ' (later, once {theyre} ready)' : '';
            row(label + st, off, () => { T.off = off ? T.off.filter(x => x !== k2) : T.off.concat(k2); }, { indent: 2 });
          }
        }
      }
    }
    row('Kisses', T.kisses, () => { T.kisses = !T.kisses; if (!T.kisses) T.intimacy = false; }, { k: 'kisses', note: 'On the forehead, the cheek, and the lips, once {theyre} ready.' }).style.marginTop = 'calc(var(--u) * 4)';
    if (T.kisses) row('Intimacy', T.intimacy, () => { T.intimacy = !T.intimacy; }, { k: 'intimacy', indent: 1, note: 'Kissing properly, and more. Never shown: the screen fades to black.' });
    // (their drive: how often they want more. Hidden in the game; shown in how they act)
    if (T.kisses && T.intimacy) {
      const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round((C.traits.drive == null ? 0.5 : C.traits.drive) * 100); r.oninput = () => { C.traits.drive = r.value / 100; };
      const d = el('div', 'slider'); d.style.marginLeft = 'calc(var(--u) * 6)'; d.append(el('span', null, 'Drive'), r, el('small', null, 'How often {they} want{s} more')); p.appendChild(d);
    }
    p.appendChild(el('h2', null, '{Their} word')).style.marginTop = 'calc(var(--u) * 8)';
    p.appendChild(el('p', null, 'Red.'));
    p.appendChild(el('small', null, 'If it’s ever too much, {they} say{s} it and everything stops at once. Nothing you do can override it. If {they} need{s} it too often, {theyll} want to talk.'));
  }
  // ── 7. All of it ──
  function review(p) {
    p.appendChild(el('h2', null, `This is ${C.name}`));
    p.appendChild(preview());
    const kv = el('div', 'kv'), add = (k, v) => kv.append(el('span', null, k), el('span', null, v));
    add('Age', String(Math.floor(+C.age))); add('Resists by', Sub.STYLES[C.style].label.toLowerCase()); add('Asked you', C.reasons.map(k => Sub.REASONS[k]).join('; '));
    add('Calls you', C.title); add('Rules', C.rules.filter(r => r.on).length + ' of them'); add('{Their} word', 'Red');
    p.appendChild(kv);
    p.appendChild(el('p', null, '')).style.marginTop = 'calc(var(--u) * 6)';
    p.appendChild(el('small', null, 'Next: {they} ask{s} you, and you set out the terms together. It all starts from there, on your clock, in real time.'));
  }
  function finish(err) {
    if (E) { try { o.done({ terms: C.terms, drive: C.traits.drive }); } catch (e) { err.textContent = e.message; } return; }
    const input = {
      title: C.title.trim(), address: C.address, schedule: C.schedule,
      sub: { name: C.name.trim(), age: Math.floor(+C.age), pronouns: C.pronouns, body: C.body, style: C.style, reasons: C.reasons, look: C.look,
        traits: C.traits, pain: { tolerance: C.tolerance, resilience: 0.5 }, feelings: C.feelings, limits: Sub.limitsOf(C.terms) },
      rules: C.rules.filter(r => r.on).map(r => ({ type: r.type, params: r.time ? { time: r.time } : {}, strictness: r.strictness })),
    };
    try { o.done(input); } catch (e) { err.textContent = e.message; }
  }
  draw();
}
root.Creator = { open, timePick, field, seg, check, dayFields };
})(typeof window !== 'undefined' ? window : globalThis);
