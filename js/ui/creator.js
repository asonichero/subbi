// Subbi: the creator. You make the sub, every part of them: who they are (and that they're an adult), how they look, how they resist and
// what they're like, why they asked you for this, the house rules, and their terms (what they agree to, and their word). At the end it
// hands World.create what it needs; the terms conversation follows (js/ui/app.js). Opened again later, with the world (edit), it changes
// who they are, all on one page: everything, their terms and word included, but the house rules, which have a sheet of their own.
// World.editSub takes what it gives back.
//
//   Creator.open(container, { done(input), cancel? }) · Creator.open(container, { edit: S, at?: 'terms', done(input), cancel })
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
function check(on, fixed) { const c = el('span', 'check' + (on ? ' on' : '') + (fixed ? ' fixed' : '')); return c; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const DEFAULT_RULES = { bedtime: '23:00', checkin: '09:00', treats: null, bed: null, manners: null };
const TITLES = ['Sir', 'Ma’am', 'Miss', 'Boss'];
const FEEL = [['slowly', 'Slowly'], ['usual', 'In time'], ['easily', 'Easily']];
const TOL = [[0.3, 'Low'], [0.5, 'Middling'], [0.7, 'High']];
const ADDRESSES = [['sir', 'Sir'], ['maam', 'Ma’am'], ['neither', 'Neither']], STRANGER = { Sir: 'sir', 'Ma’am': 'maam', Miss: 'maam' };
const TRAITS = [['needy', 'Needs you', 'How much {they} need{s} your attention'], ['playful', 'Playful', 'How quickly {they} get{s} bored'], ['appetite', 'Appetite', 'How often {theyre} hungry'], ['tidy', 'Tidy', 'How tidy {they} keep{s} things']];

// (who they are now, to change: from the world)
function fromWorld(S) {
  const P = S.sub, near = (list, v) => list.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a))[0];
  const feel = Object.keys(Sub.FEELINGS).reduce((a, k) => (Math.abs(Sub.FEELINGS[k] - P.feelings.rate) < Math.abs(Sub.FEELINGS[a] - P.feelings.rate) ? k : a), 'usual');
  return { name: P.name, age: String(P.age), pronouns: P.pronouns, body: P.body, style: P.style, feelings: feel, tolerance: near(TOL, P.pain.tolerance),
    reasons: P.reasons.slice(), title: S.player.title, address: root.World.strangers(S), word: P.word, look: Object.assign({}, P.look), traits: Object.assign({}, P.traits), rules: [],
    schedule: Object.assign({}, S.schedule, { work: S.schedule.work ? Object.assign({}, S.schedule.work) : null }), limits: { consequences: P.limits.consequences.slice(), implements: P.limits.implements.slice(), later: (P.limits.later || []).slice(), bare: P.limits.bare !== false, kisses: (P.limits.kisses || Sub.KISSES).slice() } };
}
function open(root_, o) {
  const E = o.edit || null;
  const C = E ? fromWorld(E) : {
    name: '', age: '', pronouns: 'she', body: 'f', style: 'charm', feelings: 'usual', tolerance: 0.5, reasons: ['habits'], title: 'Sir', address: 'sir', word: '',
    look: Object.assign({}, Figure.LOOK, { skin: pick(Figure.SKIN), hair: pick(Figure.HAIRS.slice(0, 7)), eyes: pick(Figure.EYES), top: pick(Figure.CLOTH.slice(2, 11)) }),
    traits: { needy: 0.5, playful: 0.5, appetite: 0.5, tidy: 0.5 },
    rules: Object.keys(Rules.TYPES).map(k => ({ type: k, on: k in DEFAULT_RULES, time: (Rules.TYPES[k].params || {}).time ? DEFAULT_RULES[k] || Rules.TYPES[k].params.time : null, strictness: 'firm' })),
    schedule: { wake: '07:30', bed: '23:30', work: null },
    limits: { consequences: Sub.CONSEQUENCES.slice(), implements: ['hand', 'hairbrush', 'spoon'], later: [], bare: true, kisses: Sub.KISSES.slice() },
  };
  chosen = C;
  let step = 0;
  const STEPS = E ? [who, looks, nature, why, house, terms] : [who, looks, nature, why, house, terms, review];
  const page = el('div', 'screen'); root_.innerHTML = ''; root_.appendChild(page);
  const sc = el('div', 'page scroll'); page.appendChild(sc);
  const preview = () => {
    const p = el('div', 'preview'), a = el('canvas', 'p'), b = el('canvas', 'r');
    const P = Figure.portrait(C.look, { body: C.body, expr: 'happy' }), R = root.Avatar.draw(C.look, { body: C.body });
    Pix.toCanvas(P.data, P.w, P.h, a); Pix.toCanvas(R.data, R.w, R.h, b); p.append(a, b); return p;
  };
  // (changing them: every part on one page, kept where you'd scrolled to as it redraws)
  let termsAt = null, scrolled = false;
  function drawAll() {
    const y = sc.scrollTop; sc.innerHTML = '';
    sc.appendChild(el('div', 'title', `Change ${E.sub.name}`));
    const note = el('div', 'panel'); note.appendChild(el('small', null, 'The house rules are in the Rules sheet.')); sc.appendChild(note);
    for (const f of STEPS) { const panel = el('div', 'panel'); f(panel); sc.appendChild(panel); if (f === terms) termsAt = panel; }
    const err = el('div', 'err'); sc.appendChild(err);
    const foot = el('div', 'foot');
    foot.append(btn('Cancel', '', o.cancel), btn('Save ▸', 'go', () => {
      for (let i = 0; i < STEPS.length; i++) { const bad = check_(i); if (bad) { err.textContent = bad; return; } }
      finish(err);
    }));
    sc.appendChild(foot); sc.scrollTop = y;
    // (opened at their terms, from the menu: there, the first time)
    if (o.at === 'terms' && !scrolled && termsAt) { scrolled = true; requestAnimationFrame(() => { sc.scrollTop = termsAt.offsetTop - sc.offsetTop - 8; }); }
  }
  function draw() {
    if (E) return drawAll();
    sc.innerHTML = '';
    sc.appendChild(el('div', 'title', 'A new sub'));
    const st = el('div', 'steps'); STEPS.forEach((_, i) => st.appendChild(el('i', i <= step ? 'on' : ''))); sc.appendChild(st);
    const panel = el('div', 'panel'); sc.appendChild(panel);
    const err = el('div', 'err');
    STEPS[step](panel, err);
    panel.appendChild(err);
    const foot = el('div', 'foot');
    foot.appendChild(step > 0 ? btn('◂ Back', '', () => { step--; draw(); sc.scrollTop = 0; }) : o.cancel ? btn('Cancel', '', o.cancel) : el('span'));
    foot.appendChild(btn(step === STEPS.length - 1 ? `Meet ${C.name} ▸` : 'Next ▸', 'go', () => {
      const bad = check_(step); if (bad) { err.textContent = bad; return; }
      if (step === STEPS.length - 1) return finish(err);
      step++; draw(); sc.scrollTop = 0;
    }));
    sc.appendChild(foot);
  }
  function check_(s) {
    if (s === 0) {
      if (!C.name.trim()) return '{They} need{s} a name.';
      const a = Math.floor(+C.age); if (!(a >= 18)) return '{They} must be an adult: 18 or over.'; if (a > 120) return 'That isn’t an age.';
    }
    if (s === 3 && !C.reasons.length) return 'Choose at least one reason.';
    if (s === 4 && !C.title.trim()) return 'What do {they} call{s} you?';
    if (s === 4) try { root.World.schedule(C.schedule); } catch (e) { return e.message; }
    if (s === 5) { if (!C.word.trim()) return '{They} need{s} a safeword.'; if (C.word.trim().toLowerCase() === C.name.trim().toLowerCase()) return 'The safeword can’t be {their} name.'; }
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
    const w = timePick(C.schedule.wake, v => { C.schedule.wake = v; }), b = timePick(C.schedule.bed, v => { C.schedule.bed = v; });
    const r = el('div', 'row stretch'); r.append(field('Usually up at', w), field('Usually in bed by', b)); p.appendChild(r);
    // (out at work on weekdays, as you are: nothing happens at home while they're gone, and they miss you more slowly)
    const W = C.schedule.work, wr = el('div', 'li'), wc = check(!!W); wr.style.padding = 'calc(var(--u) * 4) 0 calc(var(--u) * 2)';
    wc.onclick = () => { C.schedule.work = C.schedule.work ? null : { from: '09:00', to: '17:00', days: [1, 2, 3, 4, 5] }; draw(); };
    wr.append(wc, el('span', 'grow', 'Out at work on weekdays')); p.appendChild(wr);
    if (W) {
      const r2 = el('div', 'row stretch'); r2.append(field('From', timePick(W.from, v => { W.from = v; })), field('Till', timePick(W.to, v => { W.to = v; }))); p.appendChild(r2);
      p.appendChild(el('small', null, 'While {theyre} at work, nothing happens at home, and {they} miss{es} you more slowly. A rule that comes due then is seen to when {theyre} home; the morning check-in, {they} make{s} from work.'));
    }
  }
  // ── 6. Their terms ──
  function terms(p) {
    p.appendChild(el('h2', null, '{Their} terms'));
    p.appendChild(el('p', null, 'What {they} agree{s} to, when {they} break{s} a rule. Nothing outside this can be given.'));
    const L = C.limits;
    for (const k of Sub.CONSEQUENCES) {
      const fixed = k === 'warning', on = L.consequences.includes(k), row = el('div', 'li'), c = check(on || fixed, fixed);
      row.style.padding = 'calc(var(--u) * 3) 0';
      if (!fixed) c.onclick = () => { L.consequences = L.consequences.includes(k) ? L.consequences.filter(x => x !== k) : L.consequences.concat(k); draw(); };
      const img = el('img'); img.src = Icons.url(k, 1); img.style.width = 'calc(var(--u) * 9)';
      row.append(c, img, el('span', 'grow', root.Discipline.LABELS[k])); p.appendChild(row);
      // (corner time, bare: in the terms unless taken out)
      if (k === 'corner' && on) {
        const b = el('div', 'li'), bc = check(L.bare !== false, false); b.style.padding = 'calc(var(--u) * 1) 0 calc(var(--u) * 3) calc(var(--u) * 12)';
        bc.onclick = () => { L.bare = L.bare === false; draw(); };
        b.append(bc, el('span', 'grow', 'Bare, if you say so')); p.appendChild(b);
      }
    }
    if (L.consequences.includes('spanking')) {
      p.appendChild(el('h2', null, 'A spanking, with')).style.marginTop = 'calc(var(--u) * 8)';
      // (the paddle and the belt: agreed for later, once there's trust, when it comes they're asked; or, once they've said yes, in the terms now)
      L.later = L.later || [];
      for (const k of Sub.IMPLEMENTS) {
        const later = k === 'paddle' || k === 'belt', fixed = k === 'hand', now = L.implements.includes(k), on = now || L.later.includes(k), row = el('div', 'li'), c = check(on || fixed, fixed);
        row.style.padding = 'calc(var(--u) * 3) 0';
        if (!fixed) c.onclick = () => {
          if (now) L.implements = L.implements.filter(x => x !== k);
          else if (later) L.later = L.later.includes(k) ? L.later.filter(x => x !== k) : L.later.concat(k);
          else L.implements = L.implements.concat(k);
          draw();
        };
        const label = { hand: 'Your hand', hairbrush: 'A hairbrush', spoon: 'A wooden spoon', paddle: 'A paddle', belt: 'A belt' }[k] + (later ? (now ? ' ({they} said yes, once there was trust)' : ' (later, once there’s trust)') : '');
        row.append(c, el('span', 'grow', label)); p.appendChild(row);
      }
      p.appendChild(el('small', null, 'Agreed for later, the paddle and the belt come into it only once there’s trust between you, and only if {they} say{s} yes when you ask. If {they} use{s} {their} word with one, it goes back to later.'));
    }
    // (kisses, in a cuddle: which they're happy to have)
    p.appendChild(el('h2', null, 'Kisses, in a cuddle')).style.marginTop = 'calc(var(--u) * 8)';
    L.kisses = L.kisses || Sub.KISSES.slice();
    for (const k of Sub.KISSES) {
      const row = el('div', 'li'), c = check(L.kisses.includes(k), false); row.style.padding = 'calc(var(--u) * 3) 0';
      c.onclick = () => { L.kisses = L.kisses.includes(k) ? L.kisses.filter(x => x !== k) : Sub.KISSES.filter(x => x === k || L.kisses.includes(x)); draw(); };
      row.append(c, el('span', 'grow', { forehead: 'On the forehead', cheek: 'On the cheek', lips: 'On the lips' }[k])); p.appendChild(row);
    }
    p.appendChild(el('small', null, 'On the lips waits for trust too: till there’s enough between you, {they}’ll turn {their} cheek to it.'));
    p.appendChild(el('h2', null, '{Their} word')).style.marginTop = 'calc(var(--u) * 8)';
    const w = el('input'); w.type = 'text'; w.maxLength = 24; w.value = C.word; w.placeholder = 'e.g. Lantern'; w.oninput = () => { C.word = w.value; };
    p.appendChild(field('{Their} safeword', w));
    p.appendChild(el('small', null, 'If it’s ever too much, {they} say{s} it and everything stops at once. Nothing you do can override it. If {they} need{s} it too often, {theyll} want to talk.'));
  }
  // ── 7. All of it ──
  function review(p) {
    p.appendChild(el('h2', null, `This is ${C.name}`));
    p.appendChild(preview());
    const kv = el('div', 'kv'), add = (k, v) => kv.append(el('span', null, k), el('span', null, v));
    add('Age', String(Math.floor(+C.age))); add('Resists by', Sub.STYLES[C.style].label.toLowerCase()); add('Asked you', C.reasons.map(k => Sub.REASONS[k]).join('; '));
    add('Calls you', C.title); add('Rules', C.rules.filter(r => r.on).length + ' of them'); add('{Their} word', C.word);
    p.appendChild(kv);
    p.appendChild(el('p', null, '')).style.marginTop = 'calc(var(--u) * 6)';
    p.appendChild(el('small', null, 'Next: {they} ask{s} you, and you set out the terms together. It all starts from there, on your clock, in real time.'));
  }
  function finish(err) {
    const input = {
      title: C.title.trim(), address: C.address, schedule: C.schedule,
      sub: { name: C.name.trim(), age: Math.floor(+C.age), pronouns: C.pronouns, body: C.body, style: C.style, word: C.word.trim(), reasons: C.reasons, look: C.look,
        traits: C.traits, pain: { tolerance: C.tolerance, resilience: 0.5 }, feelings: C.feelings, limits: C.limits },
      rules: C.rules.filter(r => r.on).map(r => ({ type: r.type, params: r.time ? { time: r.time } : {}, strictness: r.strictness })),
    };
    try { o.done(input); } catch (e) { err.textContent = e.message; }
  }
  draw();
}
root.Creator = { open, timePick };
})(typeof window !== 'undefined' ? window : globalThis);
