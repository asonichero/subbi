// Subbi: the app. The gate (adults only), the creator, the terms; then the room, in real time: their needs, what they're doing and saying,
// what needs you (a talk they've asked for, aftercare, bratting, a request, evidence, what they've to answer for), and what you can do (care,
// correct, the rules, what you know of them). Everything they do comes from the world (js/world.js), which catches up on the time you were
// away when you come back. Saved on this device after everything; exported and imported as a file.
// ?sandbox: a sub of its own, outside time, with a panel that makes anything happen; ?sandbox&test: the correction test.
(function (root) {
'use strict';
const { World, Save, Sub, Rules, Needs, Lines, Talk, Discipline, Rng, Memory, Figure, Pix, Icons, RoomView, Dialogue, Creator, Spank } = root;
const $ = (s, r) => (r || document).querySelector(s);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn. Whose they are is kept up to date for the other screens as the app shows anything)
const pn = t => { if (!root.Sub || !root.Sub.pn) return t; root.Sub.speakOf(S && S.sub); return root.Sub.pn(t); };
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
// (the needs on show: cleanliness is kept under the hood, and water's hidden, as it would be)
const NEEDS_SHOWN = Needs.NEEDS.filter(k => k !== 'clean');
const img = (name, k) => { const i = el('img'); i.src = Icons.url(name, k || 1); i.alt = ''; return i; };
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
// (?sandbox: a sub of its own, kept apart from the real one, outside time; ?sandbox&test: the correction test)
const SANDBOX = /[?&]sandbox\b/.test(location.search), TEST = SANDBOX && /[?&]test\b/.test(location.search);
const DEV = !SANDBOX && /[?&]dev=1/.test(location.search);

// ── The clock (with an offset, for trying things out: ?dev=1). In the sandbox it stands still: it's the sub's own, moved only by skipping ──
// (the sandbox's own clock: it stands still, or runs at one, five, ten or twenty times real time, from the button by the time; SBX.t is
// where it's run to, ahead of the world until the next tick catches the world up)
const SBX = { here: true, speed: 0, t: 0 }, SPEEDS = [0, 1, 5, 10, 20], SPEED_ICON = { 0: 'tPause', 1: 'tPlay', 5: 't5x', 10: 't10x', 20: 't20x' };
const Clock = { off: DEV ? +(localStorage.getItem('subbi.dev.off') || 0) : 0, now() { return SANDBOX && S ? Math.max(S.clock.t, SBX.t) : Date.now() + this.off; },
  skip(ms) { this.off += ms; localStorage.setItem('subbi.dev.off', String(this.off)); } };
const tz = () => new Date(Clock.now()).getTimezoneOffset();

// ── State ──
const store = Save.store(undefined, SANDBOX ? Save.SANDBOX : undefined);
let S = null, room = null, modal = 0, lastSave = 0, tickAt = 0, roomEl = null;
// Settings kept on this device, not in the save: marks shown or not, less movement (on by default if the device asks for it), bigger text.
const PREFS_KEY = 'subbi.prefs';
const prefs = (() => {
  const still = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  try { return Object.assign({ marks: true, still, big: false }, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) { return { marks: true, still, big: false }; }
})();
function setPref(k, v) {
  prefs[k] = v; try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* (private browsing: for now only) */ }
  applyPrefs();
}
function applyPrefs() { document.body.classList.toggle('still', !!prefs.still); document.body.classList.toggle('big', !!prefs.big); fit(); }
// (when a copy was last saved off the device, for this slot: the real sub's, or the sandbox's)
const EXPORTED_KEY = 'subbi.exported' + (SANDBOX ? '.sandbox' : '');
const exportedAt = () => +localStorage.getItem(EXPORTED_KEY) || 0;
const STANDALONE = !!((root.matchMedia && root.matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
const pr = () => Sub.pronouns(S.sub);
const theyre = () => pr().they + (pr().is === 'are' ? '’re' : '’s');      // (she’s, they’re)
// (a rule by its id: one of yours, or one that's always in force: the truth, taking a consequence, keeping to being grounded)
const ruleOf = id => S.rules.find(r => r.id === id) || Rules.BUILT_IN[id] || null;
const name = () => S.sub.name;
const uiRng = Rng.create((Date.now() ^ 0x9e3779b9) >>> 0);
const say = (key, extra) => Lines.say(key, World.ctx(S, Object.assign({ rng: uiRng }, extra || {})));
const you = (key, extra) => Lines.you(key, World.ctx(S, Object.assign({ rng: uiRng }, extra || {})));
function save() { if (!S) return; try { Memory.prune(S.memory, S.clock.t); store.save(S); lastSave = Date.now(); } catch (e) { toast('Couldn’t save: ' + e.message); } }

// ── Scale: --u is the UI's pixel, a whole number of device pixels; the room is drawn at the largest whole scale that fits ──
let roomK = 2;
// The UI's pixel (--u): as big as the width allows (196 of them across), in whole device pixels so the pixel font stays crisp, but never at
// the room's expense: the room keeps the biggest whole-pixel scale it could have with the smallest UI, and the UI grows only while it does
// (an iPhone SE: 1.5 px as an app, 1 px in Safari with its bars showing). The room's height is what's left once the top row, the needs and
// the buttons have had theirs, measured where they're on the screen.
function fit() {
  const dpr = devicePixelRatio || 1, vw = innerWidth, vh = innerHeight, root = document.documentElement.style;
  const parts = ['#top', '#needs', '#actions'].map(q => $(q));
  const roomAt = u => {
    root.setProperty('--u', u + 'px');
    // (bigger text: each of the font's pixels a quarter bigger, in whole device pixels, at least one more)
    const k = Math.round(u * dpr), f = prefs.big ? Math.max(k + 1, Math.round(k * 1.25)) : k;
    root.setProperty('--f', 10 * f / dpr + 'px'); root.setProperty('--lh', 13 * f / dpr + 'px');
    const rest = parts.every(Boolean) ? parts.reduce((a, e) => a + e.offsetHeight, 0) + 6 * u : 120 * u;
    return Math.max(1, Math.floor(Math.min((vw - 4) * dpr / RoomView.W, (vh - rest) * dpr / RoomView.H)));
  };
  const lo = Math.max(1, Math.ceil(dpr)), hi = Math.max(lo, Math.floor(Math.min(vw / 196, vh / 340) * dpr));
  const best = hi > lo ? roomAt(lo / dpr) : 0;
  let k = hi; while (k > lo && roomAt(k / dpr) < best) k--;
  roomK = roomAt(k / dpr);
  const cssW = RoomView.W * roomK / dpr;
  root.setProperty('--col', cssW + 'px');
  const cv = $('#roomcv'); if (cv) { cv.style.width = cssW + 'px'; cv.style.height = RoomView.H * roomK / dpr + 'px'; }
}

// ── Toasts, and the speech bubble over the room ──
let toastT = 0;
function toast(text, ms) {
  let t = $('#toast'); if (!t) { t = el('div', 'panel gone'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = pn(text); t.classList.remove('gone'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('gone'), ms || 2600);
}
let bubbleT = 0;
function bubble(text, expr) {
  const b = $('#bubble'); if (!b || !text) return; text = pn(text);
  const P = Figure.portrait(S.sub.look, { body: S.sub.body, expr: expr || 'neutral' }); Pix.toCanvas(P.data, P.w, P.h, $('canvas', b));
  $('.who', b).textContent = name(); $('.txt', b).textContent = pn(text); b.classList.remove('gone', 'inroom');
  // (below the room if there's space for it; if not, over the foot of the room, never over the buttons)
  const a = $('#actions'); if (a && b.getBoundingClientRect().bottom > a.getBoundingClientRect().top - 2) b.classList.add('inroom');
  clearTimeout(bubbleT); bubbleT = setTimeout(() => b.classList.add('gone'), 4200 + text.length * 45);
}

// ── Modal flows: one at a time, and the clock waits for them ──
async function flow(fn) {
  if (modal) return; modal++;
  try { await fn(); } catch (e) { console.error(e); toast(e.message || 'Something went wrong.'); }
  finally { modal--; save(); refresh(); }
}
function talker() { return Dialogue.create({ name: name(), look: S.sub.look, body: S.sub.body }); }
function sheet(title, build, opts) {
  const veil = el('div'); veil.id = 'veil';
  const sh = el('div', 'sheet panel' + (opts && opts.centred ? ' centred' : '')), head = el('div', 'head'), body = el('div', 'body');
  // (over another sheet: above it, and it dimmed)
  if (document.querySelector('.sheet')) { veil.style.zIndex = 22; sh.style.zIndex = 23; }
  head.append(el('h2', null, title), btn('Close', 'quiet', close)); sh.append(head, body);
  veil.addEventListener('click', close); document.body.append(veil, sh);
  let closed = false, onClose = opts && opts.onClose;
  function close() { if (closed) return; closed = true; veil.remove(); sh.remove(); if (onClose) onClose(); }
  const api = { body, close, redraw() { const y = body.scrollTop, z = sh.scrollTop; body.innerHTML = ''; build(body, api); body.scrollTop = y; sh.scrollTop = z; } };
  build(body, api); return api;
}

// ═══ Start ═══
function boot() {
  applyPrefs(); addEventListener('resize', () => { fit(); });
  // (sound starts with a tap; and a button, pressed, bleeps)
  document.addEventListener('pointerdown', () => Sound.unlock(), true);
  // (a tap on a button; not one marked quiet, as the race's Roll, whose taps are the squares moved)
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.dataset.quiet) Sound.play('tap'); }, true);
  keepFresh();
  if (DEV) devTools();
  document.body.classList.toggle('sandbox', SANDBOX);
  try { S = store.load(); } catch (e) { return broken(e); }
  if (!localStorage.getItem('subbi.gate')) return gate();
  begin();
}
// (kept up to date: each time the app comes back to the front, it looks for a newer version, and one that's taken over is loaded at the
// first quiet moment (nothing open, no scene or game under way) or the next time the app's brought back. The first install doesn't count.)
function keepFresh() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const SW = navigator.serviceWorker; let had = !!SW.controller, due = false;
  const quiet = () => !modal && !document.querySelector('.sheet, #veil') && !(S && (S.scene || S.snap || S.puzzle || S.race || S.cuddle || S.focus));
  const go = () => { if (due && (document.visibilityState === 'hidden' || quiet())) location.reload(); };
  SW.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (due) location.reload(); else reg.update().catch(() => {}); });
  }).catch(() => {});
  SW.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if (due) return; due = true; go(); setInterval(go, 3000); });
}
function begin() {
  if (SANDBOX && !S) return sandboxNew();
  if (!S) return create();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  S.clock.tz = tz();
  notifyBack(); pushRefresh();
  if (S.scene) { const k = S.scene.kind, top = !!S.scene.topUp; World.cancelScene(S); setTimeout(() => toast(k === 'forfeit' ? 'The forfeit didn’t finish. Call it square.' : k === 'play' ? 'The scene didn’t finish. That’s all right: it was only play.' : k === 'maintenance' ? 'Maintenance didn’t finish. Another time.' : top ? 'The top-up didn’t finish. {Their} corner time’s over: aftercare’s next.' : 'The spanking didn’t finish. It’s still to be dealt with.'), 800); }
  if (TEST) return testSetup();
  if (!S.termsDone) return terms();
  enter(true);
}
function screen(cls) { const app = $('#app'); app.innerHTML = ''; const s = el('div', 'screen ' + (cls || '')); app.appendChild(s); return s; }
function broken(e) {
  const s = screen(), c = el('div', 'center'); s.appendChild(c);
  c.append(el('h1', 'title', 'Subbi'), el('p', null, 'The save on this device couldn’t be opened: ' + e.message));
  c.append(btn('Start over', 'go', () => { if (confirm('Start over? The old save will be deleted.')) { store.clear(); location.reload(); } }));
}
// The gate: adults only; what's in it; where the data lives.
function gate() {
  const s = screen(), c = el('div', 'center scroll'); s.appendChild(c);
  c.append(el('h1', 'title', 'Subbi'), el('p', 'lede', 'A virtual sub to look after, keep to your rules, and correct when they break them.'));
  const p = el('div', 'panel');
  p.append(el('h2', null, 'For adults only'));
  p.append(el('p', null, 'Subbi is a game for adults about consensual discipline between adults. It includes spanking (clothes lowered, marks shown), lines and corner time. There’s no sexual content, and everyone in it is an adult.'));
  p.append(el('p', null, 'Everything you make stays on this device. Nothing is sent anywhere, unless you turn on notifications: then only the times to ping your phone.'));
  const row = el('label', 'li'), box = el('span', 'check'); let ok = false;
  row.append(box, el('span', 'grow', 'I’m 18 or over, and old enough to see adult content where I live.'));
  row.addEventListener('click', () => { ok = !ok; box.classList.toggle('on', ok); go.disabled = !ok; });
  p.appendChild(row);
  const go = btn('Come in', 'go big wide', () => { localStorage.setItem('subbi.gate', String(Date.now())); begin(); });
  go.disabled = true; go.style.marginTop = 'calc(var(--u) * 8)'; p.appendChild(go);
  c.appendChild(p);
}
function create() {
  Creator.open($('#app'), {
    done(input) {
      S = World.create(Object.assign({}, input, { now: Clock.now(), tz: tz() }));
      save(); terms();
    },
  });
}
// The terms: they ask, and say why; you set it out; they agree, and say their word, Red (Thorn's first scene).
async function terms() {
  const s = screen('room'); s.appendChild(el('div', 'center'));
  const D = talker();
  await Talk.play(World.termsSteps(S), D.io());
  D.close(); S.termsDone = true;
  if (!SANDBOX) S.flags.guide = { step: 'talk', since: Date.now() };
  save(); enter(false, { met: true });
}

// ═══ The room ═══
function enter(back, o) {
  const s = screen('room'); roomEl = s;
  const top = el('div'); top.id = 'top';
  const them = btn('', 'ibtn', () => themSheet()); them.appendChild(img('them'));
  const when = el('div', 'when'); when.append(el('b'), el('span'), el('small'));
  // (the sandbox has no Away: its time stands still anyway, and its controls are in the menu)
  const away = SANDBOX ? null : btn('', 'ibtn', () => awaySheet()); if (away) { away.appendChild(img('away')); away.dataset.a = 'Away'; }
  const menu = btn('', 'ibtn', () => menuSheet()); menu.appendChild(img('menu')); menu.dataset.a = 'Menu';
  const sound = btn('', 'ibtn', () => { Sound.set(!Sound.on()); soundIcon(sound); }); sound.dataset.a = 'Sound'; soundIcon(sound); Sound.changed(() => soundIcon(sound));
  // (the sandbox: its clock, paused, playing, 5×, 10× or 20×, a tap moving it on)
  const speed = SANDBOX ? btn('', 'ibtn', () => { SBX.speed = SPEEDS[(SPEEDS.indexOf(SBX.speed) + 1) % SPEEDS.length]; speedIcon(speed); }) : null;
  SBX.t = 0; if (speed) { speed.dataset.a = 'Speed'; speedIcon(speed); }
  const rules = btn('', 'ibtn', () => rulesSheet()); rules.appendChild(img('rule')); rules.dataset.a = 'Rules';
  const look = btn('', 'ibtn', () => lookAround()); look.appendChild(img('search')); look.dataset.a = 'Look';
  for (const [b, l] of [[them, 'About {them}'], [rules, 'Your rules'], [look, 'Look around'], [away, 'Away'], [menu, 'Menu']]) if (b) { b.title = pn(l); b.setAttribute('aria-label', pn(l)); }
  top.append(...[them, when, speed, away, sound, menu].filter(Boolean));
  const needs = el('button'); needs.id = 'needs'; needs.type = 'button'; needs.title = pn('{Their} needs (tap for what fills each one)'); needs.setAttribute('aria-label', pn('{Their} needs'));
  needs.addEventListener('click', () => needsSheet());
  for (const k of NEEDS_SHOWN) { const n = el('div', 'need'); n.title = Needs.LABELS[k]; n.append(img(k), el('div', 'meter')); $('.meter', n).appendChild(el('i')); n.dataset.k = k; needs.appendChild(n); }
  const stage = el('div'); stage.id = 'stage';
  const cv = el('canvas'); cv.id = 'roomcv'; stage.appendChild(cv);
  const chips = el('div'); chips.id = 'chips'; stage.appendChild(chips);
  // (your rules, and looking around for anything out of place: in the room's top corner, over the fridge)
  const tools = el('div'); tools.id = 'tools'; tools.append(rules, look); stage.appendChild(tools);
  const bub = el('div', 'panel gone'); bub.id = 'bubble'; const bc = el('canvas'); bc.width = 48; bc.height = 48;
  const bt = el('div', 't'); bt.append(el('span', 'who'), el('span', 'txt')); bub.append(bc, bt); bub.addEventListener('click', () => bub.classList.add('gone'));
  stage.appendChild(bub);
  const awayV = el('div', 'panel awayv hide'); awayV.append(el('div', null, 'You’re away. {Their} time has stopped.'), btn('I’m back', 'go', () => setAway(false)));
  stage.appendChild(awayV);
  const actions = el('div'); actions.id = 'actions';
  const A = [['meal', 'Feed', feedSheet], ['cuddle', 'Care', careSheet], ['play', 'Play', playSheet], ['spanking', 'Correct', correctChoice], ['salve', 'Cream', () => flow(bedCream)]];
  for (const [ic, label, fn] of A) { const b = btn('', '', () => fn()); b.append(img(ic), el('span', null, label)); b.dataset.a = label; actions.appendChild(b); }
  s.append(top, needs, stage, actions);
  fit();
  youSkin(); room = RoomView.create(cv); room.set({ look: S.sub.look, body: S.sub.body });
  const tip = el('div', 'panel gone'); tip.id = 'tip'; stage.appendChild(tip);
  const at = e => { const r = cv.getBoundingClientRect(); return room.hit((e.clientX - r.left) / r.width * RoomView.W, (e.clientY - r.top) / r.height * RoomView.H); };
  cv.addEventListener('click', e => {
    const h = at(e); if (!h) return hideTip();
    if (h.kind === 'emote') return showTip(h, 2800);
    hideTip();
    if (h.kind === 'evidence') flow(() => evidenceFlow(h.id, true));
    if (h.kind === 'thing') flow(() => thingFlow(h.id));
    if (h.kind === 'sub') poke();
    if (h.kind === 'swat') swatTap();
  });
  // (with a mouse, pointing at a thought is enough)
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const h = at(e); if (h && h.kind === 'emote') showTip(h); else if (tipHover) hideTip(); });
  cv.addEventListener('pointerleave', () => { if (tipHover) hideTip(); });
  // catch up on the time away, then greet
  const evs = World.advance(S, Clock.now(), { present: false });
  digest(evs, back);
  save(); refresh();
  if (S.bond.status === 'ended') return ending();
  nightCheck();
  setTimeout(() => greet(o && o.met), 600);
  requestAnimationFrame(loop);
}
function greet(met) {
  if (!S || S.bond.status !== 'together') return;
  const a = S.activity.kind; if (a === 'asleep') return;
  if (a === 'out' || a === 'working') return atWork();
  // (just met: the terms have been said, and this is the first moment after)
  if (met) { bubble(say('greetMet'), 'soft'); S.lastSeen = Clock.now(); return; }
  // (the day you met, a week on, a month: said once that day, before anything else)
  const ann = World.anniversary(S, Clock.now()), today = World.dayOf(Clock.now(), S.clock.tz);
  if (ann && S.flags.anniv !== today) {
    S.flags.anniv = today; const g = World.feeling(S) === 'guarded', l = say(g ? 'greetAnnivGuarded' : 'greetAnniv', { fills: { together: ann } });
    if (l) { bubble(l, g ? 'sad' : 'happy'); room.emote(g ? 'e_cloud' : 'e_heart', 2.4, g ? 'It’s been a while. It isn’t how {they} hoped.' : `${cap(ann)} together, today.`); toast(`${cap(ann)} since you met.`, 3200); S.lastSeen = Clock.now(); save(); return; }
  }
  // (sulking: whether it's showing or it's waiting for you to notice)
  const m = World.localMin(Clock.now(), S.clock.tz), sulk = S.flags.sulkUntil > S.clock.t || S.pending.some(p => p.kind === 'brat' && p.act === 'sulk');
  const awayFor = Clock.now() - (S.lastSeen || S.created);
  // (how they feel about you shows first: guarded, they keep you at arm's length; warm, now and then they're just glad you've come)
  const feel = World.feeling(S), key = sulk ? 'greetSulk' : feel === 'guarded' ? 'greetGuarded' : awayFor > 6 * World.HOUR ? 'greetBack'
    : feel === 'warm' && Math.random() < 0.35 ? 'greetFond' : m < 300 || m >= 1320 ? 'greetNight' : m < 720 ? 'greetMorning' : m < 1080 ? 'greetDay' : 'greetEvening';
  bubble(say(key) || say('greetDay'), sulk ? 'sulk' : feel === 'guarded' ? 'sad' : 'happy'); S.lastSeen = Clock.now();
}
// (what happened while you were away: the notable parts)
function digest(evs, back, title, all) {
  const notes = [], n = {}, kept = {};
  for (const e of evs) {
    n[e.type] = (n[e.type] || 0) + 1;
    if (e.type === 'kept') { const r = ruleOf(e.rule); if (r && KEPT[r.type]) kept[r.type] = (kept[r.type] || 0) + 1; }
    if (all && e.type === 'breach' && e.how === 'caught') { const r = ruleOf(e.rule); notes.push(['rule', `Caught: ${r ? Rules.label(r) : 'a rule broken'}.`]); }
    if (all && e.type === 'bed') notes.push(['e_zzz', `${name()} went to bed.`]);
    if (all && e.type === 'wake') notes.push(['e_sparkle', `${name()} woke up.`]);
    if (e.type === 'aftercareDue') notes.push(['cuddle', e.back ? `${name()} ${pr().has} ${pr().their} privileges back. Time for aftercare.` : `${name()}’s up after the early night. Time for aftercare.`]);
    if (all && e.type === 'upLate') notes.push([UP_LATE_ICON[e.what] || 'telly', `${name()} stayed up late, ${UP_LATE[e.what] || UP_LATE.tv}.`]);
    if (all && e.type === 'out') notes.push(['away', `${name()} went to work.`]);
    if (all && e.type === 'home') notes.push(['away', `${name()} came home from work.`]);
    if (all && e.type === 'dozed') notes.push(['e_zzz', `${name()} dozed off.`]);
    if (e.type === 'drawingDone') notes.push(['fun', e.proud || e.shown ? `${name()} finished a drawing, and wants to show you.` : `${name()} finished a drawing.`]);
    if (e.type === 'drawingBrought') notes.push(['fun', `${name()} did some drawing, and wants to show you how it’s going.`]);
    if (e.type === 'focus' && !e.extra) notes.push(['fun', e.how === 'left' ? `You left ${name()} after ${e.mins} minute${e.mins === 1 ? '' : 's'} together: ${Math.round(e.f * 100)}% of the time.` : `${e.mins} minutes together.`]);
    if (all && e.type === 'bookDone') notes.push(['fun', `${name()} finished ${e.title}, and put it back on the shelf.`]);
    if (e.type === 'page') notes.push(['pager', `${name()} paged you: “${e.text}”`]);
    if (e.type === 'confess') notes.push(['e_sweat', `${name()} owned up: “${e.text}”`]);
    if (e.type === 'snap' && !e.finished) notes.push(['play', `You left the game of Snap unfinished. Half a game with ${pr().them} still counts for something.`]);
    if (e.type === 'puzzle' && !e.finished) notes.push(['play', `You left the jigsaw unfinished. Half a jigsaw with ${pr().them} still counts for something.`]);
    if (e.type === 'race' && !e.finished) notes.push(['play', `You left the race game unfinished. Half a game with ${pr().them} still counts for something.`]);
    if (e.type === 'abedBack') notes.push(['cuddle', 'An afternoon in bed together.']);
    if (e.type === 'walkBack') notes.push(['away', `Back from your walk together. “${e.text}”`]);
    if (e.type === 'owedDue') notes.push(['spanking', `${name()}’s healed. The spanking ${pr().they} ${pr().was} owed is on the list to answer for: a day to give it.`]);
    if (e.type === 'laterLapsed') notes.push(['e_cloud', `You said later, and didn’t come back to it. “${e.text}”`]);
    if (e.type === 'brat' && e.text) notes.push([e.act === 'sulk' ? 'e_cloud' : 'e_anger', `“${e.text}”`]);
    if (e.type === 'request') notes.push([REQ_ICON[e.what] || 'treat', `${name()} asked: “${e.text}”`]);
    if (e.type === 'fended' && n.fended === 1) notes.push(['meal', `${name()} made ${pr().themself} something to eat.`]);
    if (all && e.type === 'washed') notes.push(['bath', e.morning ? `${name()} had a shower.` : `${name()} had a wash.`]);
    if (all && e.type === 'nap' && n.nap === 1) notes.push(['e_zzz', `${name()} had a nap.`]);
    if (e.type === 'served' && e.text) notes.push(['e_dots', e.text]);
    if (e.type === 'talk') notes.push(['e_exclaim', `${name()} wants to talk to you.`]);
    if (all && e.type === 'madeBed') notes.push(['tidy', e.half ? `${name()} threw the duvet over the bed.` : `${name()} made the bed.`]);
    if (all && e.type === 'washedUp') notes.push(['tidy', `${name()} did the washing-up.`]);
    if (all && e.type === 'tidied') notes.push(['tidy', `${name()} tidied up.`]);
    if (all && e.type === 'watered') notes.push(['tidy', `${name()} watered the plant.`]);
    if (e.type === 'didAsked') notes.push(['tidy', `${name()} ${choreDid(e.what)}, as you asked.`]);
    if (e.type === 'plantDied') notes.push(['e_cloud', 'The plant died.']);
    if (e.type === 'fellIll') notes.push(['e_sick', `${name()} woke up with a cold, and is staying in bed.`]);
    if (e.type === 'better') notes.push([e.cared ? 'e_sparkle' : 'e_cloud', `${name()}’s over the cold.`]);
    if (all && e.type === 'untucked') notes.push(['e_zzz', `${name()} went to sleep without being tucked in.`]);
    if (e.type === 'dealBroken') notes.push(['e_cloud', `You didn’t keep your end of the deal (${e.what}). ${name()} noticed.`]);
    if (e.type === 'promiseBroken') notes.push(['e_cloud', `You broke your promise ${pn(PROMISE[e.cause] || 'to do better')}. ${name()} noticed.`]);
    if (e.type === 'promiseKept') notes.push(['e_heart', `A week, and you kept your promise. ${name()} trusts you a little more for it.`]);
  }
  // (getting by on their own, more than once: said once, with how often)
  const often = (icon, k, one, many) => { const i = notes.findIndex(x => x[0] === icon && x[1] === one); if (i >= 0 && n[k] > 1) notes[i] = [icon, many(n[k])]; };
  often('meal', 'fended', `${name()} made ${pr().themself} something to eat.`, k => `${name()} made ${pr().themself} something to eat, ${k} times.`);
  often('e_zzz', 'nap', `${name()} had a nap.`, k => `${name()} had ${k} naps.`);
  // (the rules they kept to, said once, together; and something left in the room for you to notice: a hint, not what it is)
  const kk = Object.keys(kept);
  if (kk.length) notes.push(['e_sparkle', `${name()} kept to the rules: ${andList(kk.map(k => KEPT[k]() + (kept[k] > 1 ? ` (${kept[k] === 2 ? 'twice' : kept[k] + ' times'})` : '')))}.`]);
  if (unfound()) notes.push(['search', 'Something’s not quite right in here. Have a look around.']);
  if (!back || !notes.length) return;
  setTimeout(() => sheet(title || 'While you were away', body => {
    const l = el('div', 'list'); for (const [ic, t] of notes.slice(-12)) { const r = el('div', 'li'); r.append(img(ic), el('span', 'grow', t)); l.appendChild(r); }
    body.appendChild(l);
  }), 900);
}
// ── The loop: the room drawn every frame; the world ticked every couple of seconds, unless something's open ──
let lastFrame = performance.now();
function loop(now) {
  if (!room || !roomEl || !roomEl.isConnected) return;
  const dt = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
  room.update(dt, view()); room.draw();
  if (S.focus || S.illCuddle || $('#focus')) focusBar();
  cornerAwake();
  { const T = room.told(); if (T) showTip(T, 3600); }
  const live = !modal && !S.clock.away && document.visibilityState === 'visible';
  // (the sandbox's clock, running: on by the frame, the world caught up to it at each tick)
  if (SANDBOX && SBX.speed && live && S.bond.status !== 'ended') SBX.t = Math.max(SBX.t, S.clock.t) + dt * 1000 * SBX.speed;
  if (live && now > tickAt) {
    tickAt = now + 2000;
    const evs = World.tick(S, Clock.now());
    if (evs.length) events(evs);
    guideTick(); refresh();
    if (Date.now() - lastSave > 10000) save();
  }
  requestAnimationFrame(loop);
}
function soundIcon(b) {
  const on = Sound.on(); b.innerHTML = ''; b.appendChild(img(on ? 'sound' : 'mute'));
  b.title = on ? 'Sound’s on (tap to turn it off)' : 'Sound’s off (tap to turn it on)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on));
}
function speedIcon(b) {
  const what = SBX.speed ? (SBX.speed === 1 ? 'Time’s running' : `Time’s running at ${SBX.speed}×`) : 'Time’s paused';
  const name = SPEED_ICON[SBX.speed], i = img(name); i.style.width = `calc(var(--u) * ${Icons.get(name).w})`;
  b.innerHTML = ''; b.appendChild(i); b.title = what + ' (tap to change)'; b.setAttribute('aria-label', b.title);
}
function view() {
  const st = World.status(S);
  const P = S.pastime, B = S.room.book;
  return { activity: S.activity.kind, sulking: st.sulking, marks: st.marks, sore: st.sore, mess: S.room.mess, dishes: S.room.dishes, tissues: Math.floor(S.room.tissues || 0), moved: S.room.moved, bed: S.room.bed, plant: World.choreState(S).plant,
    doing: S.activity.kind === 'working' || (P && P.what === 'desk') ? 'work' : P ? P.what : null, doingAt: P ? P.at : null, readingInBed: !!(P && P.at === 'inBed' && P.what === 'reading'), book: B ? { slot: B.slot, at: B.at } : null, tvBed: S.room.tv === 'bed',
    illUp: !!(S.ill && S.ill.up), tvOn: !!S.room.tvOn, mug: !!S.room.mug,
    evidence: S.evidence.filter(e => !e.gone), localMin: World.localMin(Clock.now(), S.clock.tz), gone: S.bond.status === 'ended', scene: !!S.scene,
    mood: st.mood, low: Needs.low(S.needs)[0] || null, feeling: st.feeling, blush: false, ill: st.ill, owed: st.owed, tuckWait: st.tuck, nightOwl: st.nightOwl, handheld: st.handheld, headache: st.headache, bottle: st.bottle,
    fridge: (S.art ? S.art.fridge : []).map(d => Drawing.swatch(d)), cal: calView(), task: taskView(st.task), paused: SANDBOX && !SBX.speed, corner: cornerView() };
}
// (in the corner: what they're doing just now, and bare, how red (none shown if you've hidden the marks))
function cornerView() {
  if (S.activity.kind !== 'corner') return null;
  const x = World.cornerAct(S, Clock.now()), M = S.marks || {};
  return { act: x ? x.act : null, relaxed: !!(x && x.relaxed), bare: S.activity.bare ? (prefs.marks ? Math.max(M.cheekL || 0, M.cheekR || 0, M.sitspotL || 0, M.sitspotR || 0) : 0) : null };
}
// (a meal or a chore, as it goes: how far through, in things done (a chore) or of the whole (a meal), by the clock)
function taskView(k) {
  if (!k) return null;
  const now = Math.min(Clock.now(), k.until), f = (now - k.since) / Math.max(1, k.until - k.since);
  return k.kind === 'eating' ? { kind: 'eating', own: k.own, cooking: Clock.now() < k.cooked, f, tv: !!k.tv } : { kind: 'chore', what: k.what, n0: k.n0, goal: k.goal, f, done: Math.min(k.goal, (now - k.since) / (k.per * World.MIN)) };
}
// What happened just now, in front of you. (BRAT_THOUGHT: what their bratting means, in the bubble over their head.)
const BRAT_THOUGHT = { sass: 'Cheeky, and testing you.', deliberate: 'Breaking a rule on purpose, to see what you’ll do.', mischief: 'Up to mischief: {theyre} bored.',
  sulk: 'Sulking: {they} want{s} you to notice.' };
// (done with lines or the corner: the face, and the thought, by how they come out of it)
const SERVED = { quiet: ['sad', 'e_dots', 2, '{Their} consequence is done.'], contrite: ['teary', 'e_tear', 2, 'Done, and sorry.'],
  sour: ['defiant', 'e_anger', 2.2, 'Done, and still sour about it.'], cheeky: ['smug', 'e_note', 2, 'Done, and a little cheeky with it: in fun.'] };
function events(evs) {
  for (const e of evs) {
    switch (e.type) {
      case 'laterLapsed': bubble(e.text, 'pout'); break;
      case 'brat': Sound.play('brat'); if (e.playful) { bubble(e.text, 'smug'); room.emote('e_note', 2.4, 'Cheeky, in fun: seeing what you’ll do about it.'); break; }
        bubble(e.text, e.act === 'sulk' ? 'sulk' : e.act === 'mischief' ? 'smug' : 'defiant'); room.emote(e.act === 'sulk' ? 'e_cloud' : e.act === 'mischief' ? 'e_note' : 'e_anger', 2.4, BRAT_THOUGHT[e.act]); break;
      case 'drawingDone': if (e.proud) { Sound.play('found'); room.emote('e_sparkle', 2.4, 'Finished a drawing, and pleased with it.'); } else if (e.shown) { Sound.play('found'); room.emote('e_heart', 2.4, 'Finished a drawing. Not sure about it, but wants you to see.'); } break;
      case 'drawingBrought': Sound.play('found'); room.emote('e_heart', 2.4, 'Wants to show you how the drawing’s going.'); break;
      case 'focus': if (e.how === 'done') flow(() => focusDone(e)); else { wakeLock(false); focusSaid(e); } break;
      // (something you tidied for them, quietly, noticed; the cream you said you'd bring soon, and didn't)
      case 'noticedTidy': Sound.play('care'); bubble(e.text, 'tender'); room.emote('e_heart', 2.4, 'Noticed what you did, without a word.'); toast(`${name()} noticed.${e.nursed ? ' That’s looking after {them}, too.' : ''}`, 2800); break;
      // (poorly, dozed off: in a cuddle, the cuddle's end says so; in front of the telly, it's left on)
      case 'illNap': if (e.cuddled) break; room.emote('e_zzz', 2.2, e.tv ? 'Dozed off in front of the telly.' : 'Dozed off.');
        toast(`${name()} dozed off${e.tv ? ' in front of the telly. It’s still on.' : e.up ? ' on the sofa, under the blanket.' : '.'}`, 3200); break;
      // (better, some days on: being looked after, remembered; or being left to it)
      case 'remembered': { const n = e.kind === 'nursed'; Sound.play('care'); bubble(e.text, n ? 'tender' : 'sad');
        room.emote(n ? 'e_heart' : 'e_cloud', 2.6, n ? 'Remembering being looked after, ill.' : 'Remembering being ill, on {their} own.');
        toast(n ? 'Remembered: you looked after {them}, poorly.' : 'Remembered: left on {their} own a lot, poorly.', 3400); break; }
      case 'creamLapsed': bubble(e.text, 'sad'); room.emote('e_cloud', 2.4, 'Waiting on the cream you said you’d bring.'); toast('The cream you said you’d bring soon: too long. A little let down.', 3200); break;
      case 'illCuddle': wakeLock(false);
        if (e.how === 'ended') { bubble(e.text, 'sleepy'); room.emote('e_zzz', 2, 'Dozed off in your arms.'); toast(`${name()} dozed off in your arms, after ${e.mins} minute${e.mins === 1 ? '' : 's'}.`, 3000); }
        else if (e.how === 'left') toast(`The cuddle ended when you left, after ${e.mins} minute${e.mins === 1 ? '' : 's'}.`, 3000);
        break;
      case 'request': Sound.play('found'); bubble(e.text, 'shy'); room.emote('e_question', 2.4, REQ_EMOTE[e.what] || 'Asking you for a treat.'); break;
      case 'confess': bubble(e.text, 'teary'); room.emote('e_sweat', 2, 'Owning up to something.'); break;
      // (a rule's chore, as its time came: carried on past it to finish, or left there; done, but late)
      case 'breach': if (e.left || e.late) { const b = S.breaches.find(x => x.id === e.breach), r = ruleOf(e.rule); if (!b || b.status === 'unknown') break;
          Sound.play('caught'); room.emote('e_exclaim', 2, e.late ? 'Done, but after the rule’s time.' : 'Stopped, and left the rest.');
          toast(e.late ? `${name()} finished, but late: ${r ? Rules.label(r) : 'a rule'}. It’s on the list.` : `${name()} stopped at the rule’s time and left the rest: ${r ? Rules.label(r) : 'a rule'}. It’s on the list.`, 3400); break; }
        if (e.how === 'caught') { Sound.play('caught'); room.emote('e_exclaim', 2, 'Caught in the act.'); const r = ruleOf(e.rule);
          toast(e.unmade ? `Caught: ${name()} has ${UNMADE[e.unmade] || 'something on'}, and the bed’s not made.` : `Caught: ${r ? Rules.label(r) : 'a rule broken'}.`, e.unmade ? 3400 : undefined);
          if (e.first && r && r.type === 'treats') room.act('treat'); bubble(e.text || say('caught', { rule: r }), e.mood || (e.text ? 'smug' : 'shy')); } break;
      case 'upLate': if (e.text) bubble(e.text, 'defiant'); break;
      // (sat down to it: the room plays it out as long as it takes; up late, or poorly, eaten where they are)
      case 'fended': if (S.activity.kind !== 'eating') room.act('fend'); if (e.text) bubble(e.text, e.fav ? 'happy' : 'neutral'); if (e.learned) toast(`${cap(e.food)}: a favourite.`); break;
      case 'washed': room.act('wash'); toast(e.morning ? `${name()}’s gone for a shower.` : `${name()}’s gone for a wash.`); setTimeout(() => { if (e.text) bubble(e.text, 'happy'); }, 13000); break;
      case 'nap': toast(`${name()}’s having a nap.`); if (e.text) bubble(e.text, 'sleepy'); break;
      case 'napEnd': room.emote('e_sparkle', 1.6, 'Up from {their} nap.'); break;
      case 'wake': if (e.ill) break; Sound.play('wake'); room.emote('e_sparkle', 1.6, 'Awake, and up.'); setTimeout(() => bubble(say('greetMorning'), 'sleepy'), 1200); break;
      // (a cold: woken with one; over it)
      case 'fellIll': Sound.play('ill'); room.emote('e_sick', 2.4, 'Poorly: {theyve} woken with a cold.'); toast(`${name()} isn’t well, and is staying in bed.`, 3200); if (e.text) bubble(e.text, 'sad'); break;
      case 'better': Sound.play('better'); room.emote(e.cared ? 'e_sparkle' : 'e_cloud', 2, e.cared ? 'Better, and glad you looked after {them}.' : 'Better, and {they} noticed you weren’t there.');
        toast(`${name()}’s over the cold.${e.tvBack ? ' The telly’s back on its unit.' : ''}${e.regrounded ? ` {Their} grounding picks up again, till ${hhmm(World.localMin(e.regrounded, S.clock.tz))}.` : ''}`, e.regrounded ? 3600 : 2600);
        if (e.text) bubble(e.text, e.cared ? 'happy' : 'sulk'); break;
      // (off to work, and home again: in at the door, then a word)
      case 'out': toast(`${name()}’s off to work. Back at ${hhmm(World.localMin(e.until, S.clock.tz))}.`); if (e.text) bubble(e.text, 'neutral'); break;
      case 'abedBack': fadeOverlay(false); if (e.text) setTimeout(() => bubble(e.text, e.dozed ? 'sleepy' : 'happy'), 900); if (e.again) setTimeout(() => flow(() => againFlow(e.again)), 2400); break;
      case 'driveSay': bubble(e.text, 'shy'); room.emote('e_heart', 2.4, '{Theyre} missing you.'); break;
      case 'walkBack': toast('Back from your walk together.'); if (e.text) setTimeout(() => bubble(e.text, 'happy'), 900); room.emote('e_heart', 2, 'Refreshed from the walk.'); break;
      case 'home': toast(`${name()}’s home from work.`); if (e.text) setTimeout(() => bubble(e.text, 'happy'), 1600); break;
      case 'working': toast(`${name()}’s working from home till ${hhmm(World.localMin(e.until, S.clock.tz))}.`); if (e.text) bubble(e.text, 'neutral'); break;
      case 'workDone': if (e.text) bubble(e.text, 'happy'); break;
      case 'aftercareDue': toast(e.back ? `${name()} ${pr().has} ${pr().their} privileges back. Time for aftercare.` : `${name()}’s up after the early night. Time for aftercare.`, 3200); break;
      case 'bed': toast(World.status(S).tuck ? `${name()} has gone to bed. Tuck ${pr().them} in?` : `${name()} has gone to bed.`); break;
      case 'dozed': toast(`${name()} has dozed off.`); break;
      case 'page': {
        Sound.play('pager');
        if (e.what === 'tuck') break;
        if (e.what !== 'eating' && S.activity.kind === 'idle' && !S.pastime) room.act('call');
        toast(`${name()} paged you: “${e.text}”`, 3200); break;
      }
      // (their time up: how they come out of it. Sour, it's back-talk, and the manners rule if it's one)
      // (a race forfeit's corner time, done: play, so no aftercare; then what you owe them, if anything)
      case 'served': if (e.play) {
          if (!e.text) break;
          bubble(e.text, e.mood === 'cheeky' ? 'smug' : e.mood === 'sour' ? 'pout' : 'shy'); room.emote(e.mood === 'sour' ? 'e_dots' : 'e_sparkle', 1.8, 'Out of the corner: forfeit paid.');
          toast(`Out of the corner: that forfeit’s paid.${e.corner.calls ? ` You called ${pr().them} on it ${e.corner.calls === 1 ? 'once' : e.corner.calls === 2 ? 'twice' : (NUM_WORD[e.corner.calls] || e.corner.calls) + ' times'}.` : ''}`, 2800);
          if (World.youOwe(World.raceOwed(S))) setTimeout(() => flow(raceYoursFlow), 2200);
          break;
        }
        bubble(e.text, SERVED[e.mood] ? SERVED[e.mood][0] : 'sad'); room.emote(...(SERVED[e.mood] || SERVED.quiet).slice(1));
        if (e.breach) toast('Back-talk, as {they} finished. That’s the manners rule broken.', 3200);
        else if (e.corner && e.corner.calls) toast(`Out of the corner. You called ${pr().them} on it ${e.corner.calls === 1 ? 'once' : e.corner.calls === 2 ? 'twice' : (NUM_WORD[e.corner.calls] || e.corner.calls) + ' times'}${e.corner.added ? `: ${minsSaid(e.corner.added)} more, all told` : ''}.`, 3200);
        break;
      // (lines given up partway: refusing a consequence, on the list)
      case 'linesQuit': Sound.play('caught'); room.emote('e_anger', 2.4, 'Gave up on {their} lines.');
        if (e.present) bubble(e.text, 'defiant');
        toast(`${e.present ? '' : 'While you weren’t looking, '}${name()} gave up on {their} lines at ${e.written} of ${e.count}. Refusing a consequence is on the list.`, 3600); break;
      // (back before their time's up, and they're not in the corner: found out)
      case 'cornerLeft': Sound.play('caught'); room.emote('e_anger', 2.4, 'Out of the corner.');
        if (e.text) bubble(e.text, 'defiant');
        toast(`You’re back, and ${name()}’s out of the corner with ${e.left} minute${e.left === 1 ? '' : 's'} still to go. Refusing a consequence is on the list.`, 3600); break;
      case 'talk': Sound.play('caught'); bubble(e.text, 'concerned'); room.emote('e_exclaim', 2.4, '{They} need{s} a serious talk with you.'); break;
      // (the chores, done on their own, or as asked; the plant gone; a deal you didn't keep)
      case 'madeBed': room.act('makeBed'); break;
      case 'watered': room.act('water'); break;
      // (the washing-up and tidying take as long as they take, played out in the room as they go: done, it's done)
      case 'washedUp': case 'tidied': room.emote('e_sparkle', 1.6, 'Done.'); break;
      case 'choreStart': if (!e.told) room.emote('e_sweat', 1.6, e.what === 'tidy' ? 'Tidying up.' : 'Washing up.'); break;
      case 'goingOver': toast(`${name()}’s still at ${CHORE_NAME[e.what]} as the rule’s time comes, and carrying on to finish it.`, 3200); room.emote('e_sweat', 2, 'Carrying on past the rule’s time, to finish.'); break;
      case 'didAsked': Sound.play('done');
        if (TIMED[e.what]) { room.emote('e_sparkle', 1.6, 'Done.'); toast(`${name()} says {theyve} finished ${CHORE_NAME[e.what]}.`); break; }
        if (DONE_ACT[e.what]) room.act(DONE_ACT[e.what]); toast(`${name()}’s ${choreDoing(e.what)}, as you asked.`); break;
      case 'plantDied': toast('The plant’s died.', 3000); break;
      case 'kept': { const r = ruleOf(e.rule); if (r && KEPT[r.type] && S.activity.kind === 'idle') room.emote('e_sparkle', 2, `Kept to a rule: ${KEPT[r.type]()}.`); break; }
      case 'dealBroken': room.emote('e_cloud', 2.4, 'You didn’t keep your end of the deal.'); toast(`You didn’t keep your end of the deal: ${e.what}. ${name()} noticed.`, 3200); break;
      case 'promiseBroken': room.emote('e_cloud', 2.6, 'You broke your promise.'); toast(`You promised ${pn(PROMISE[e.cause] || 'to do better')}, and didn’t. ${name()} noticed.`, 3400);
        if (e.text && S.activity.kind !== 'asleep') bubble(e.text, 'sad'); break;
      case 'promiseKept': room.emote('e_heart', 2, 'You kept your promise.'); toast(`A week, and you kept your promise. ${name()} trusts you a little more for it.`, 3200); break;
      case 'ended': return ending();
    }
  }
}
// ── The display: the clock and what they're doing, their needs, what needs you ──
const DOING = { idle: null, asleep: 'Asleep', poorly: 'Poorly, in bed', upLate: 'Up late', corner: 'In the corner', lines: 'Writing lines', gone: 'Gone', out: 'At work', working: 'Working' };
// (up past their bedtime, at something of their own)
const UP_LATE = { tv: 'in front of the telly', games: 'playing a game', reading: 'reading', cards: 'playing patience', drawing: 'drawing', puzzle: 'doing a jigsaw' };
const UP_LATE_SHORT = { tv: 'with the telly', games: 'gaming', reading: 'reading', cards: 'at patience', drawing: 'drawing', puzzle: 'at a jigsaw' };
const UP_LATE_ICON = { tv: 'telly', games: 'play', reading: 'fun', cards: 'fun', drawing: 'fun', puzzle: 'fun' };
// (their own time: what it says they're at)
const PASTIME = { desk: () => 'At the desk with you', tv: at => (at === 'inBed' ? 'Watching TV in bed' : 'Watching TV'), games: () => 'Playing video games', reading: at => ({ sofa: 'Reading on the sofa', bed: 'Reading on the bed', table: 'Reading at the table', inBed: 'Reading in bed' }[at] || 'Reading'),
  cards: () => 'Playing patience', drawing: () => 'Drawing', puzzle: () => 'Doing a jigsaw' };
// (out of sight, in the bathroom)
const BATHROOM = { bath: 'In the bath', wash: 'Having a wash' };
function refresh() {
  if (!roomEl || !roomEl.isConnected) return;
  spoilNotes();
  const t = Clock.now(), m = World.localMin(t, S.clock.tz), hh = Math.floor(m / 60), mm = Math.floor(m % 60);
  const when = $('#top .when');
  $('b', when).textContent = name(); $('span', when).textContent = ` · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const left = S.activity.until ? Math.max(0, Math.ceil((S.activity.until - t) / World.MIN)) : 0;
  let doing = S.pastime && (S.activity.kind === 'idle' || S.pastime.at === 'inBed' || S.pastime.ill) ? PASTIME[S.pastime.what](S.pastime.at) : DOING[S.activity.kind] || null;
  if (S.flags.nightOwl) doing = 'Awake, a glow under the covers';
  // (a meal, the washing-up, tidying: what, and how long it'll be)
  // (cooking: the minutes till it's on the table; then eating, till it's eaten)
  if (S.activity.kind === 'eating' || S.activity.kind === 'chore') { const ck = S.activity.kind === 'eating' && t < (S.activity.cooked || 0);
    doing = (ck ? 'Cooking' : S.activity.kind === 'eating' ? 'Eating' : S.activity.what === 'tidy' ? 'Tidying up' : 'Washing up')
      + ` · ${Math.max(1, Math.ceil(((ck ? S.activity.cooked : S.activity.until) - t) / World.MIN))} min`; }
  if (doing && (S.activity.kind === 'corner' || S.activity.kind === 'lines')) doing += ` · ${left} min`;
  if (S.activity.kind === 'out' && S.activity.walk) doing = 'Out for a walk with you';
  if (S.activity.kind === 'out' && S.activity.abed) doing = 'In bed with you';
  fadeOverlay(!!S.activity.abed);
  if (S.activity.kind === 'out' || S.activity.kind === 'working') doing += ' till ' + hhmm(World.localMin(S.activity.until, S.clock.tz));
  if (S.activity.kind === 'upLate' && UP_LATE_SHORT[S.activity.what]) doing += ' ' + UP_LATE_SHORT[S.activity.what];
  if (S.activity.kind === 'poorly' && S.pastime) doing = 'Poorly, ' + doing[0].toLowerCase() + doing.slice(1);
  if (S.activity.kind === 'poorly' && S.ill && S.ill.up && !S.pastime) doing = 'Poorly, on the sofa';
  if (S.illCuddle) doing = 'Poorly, cuddled up with you';
  if (S.activity.kind === 'asleep' && S.activity.nap) doing = S.activity.ill ? 'Poorly, dozing' : 'Napping';
  else if (S.activity.kind === 'asleep' && World.status(S).tuck && !(S.pastime && S.pastime.at === 'inBed')) doing = 'Waiting to be tucked in';
  const ra = room && room.st.act; if (ra && BATHROOM[ra.kind] && S.activity.kind === 'idle') doing = BATHROOM[ra.kind];
  if (!doing && S.flags.sulkUntil > S.clock.t) doing = 'Sulking';
  // (grounded, and at nothing else: till when, so it's plainly a while yet, not stuck)
  if (!doing && S.flags.groundedUntil > S.clock.t) { const g = S.flags.groundedUntil, d = World.dayOf(g, S.clock.tz) - World.dayOf(S.clock.t, S.clock.tz);
    doing = `Grounded till ${hhmm(World.localMin(g, S.clock.tz))}${d === 1 ? ' tomorrow' : d > 1 ? ` in ${d} days` : ''}`; }
  $('small', when).textContent = pn(S.clock.away ? 'You’re away' : doing || moodWord());
  for (const n of document.querySelectorAll('#needs .need')) { const v = S.needs[n.dataset.k], mtr = $('.meter', n); $('i', mtr).style.width = Math.round(v * 100) + '%'; mtr.className = 'meter' + (v < 0.2 ? ' bad' : v < 0.4 ? ' warn' : ''); }
  // (poorly: Feed is soup, Care a cuddle, there and then; nothing to correct till they're better)
  const acts = $('#actions'), ill = !!S.ill;
  // (the cream, said you'd bring it soon: waiting where Correct would be)
  if (acts) { acts.classList.toggle('ill', ill); acts.classList.toggle('owed', ill && !!S.flags.creamOwed); $('[data-a="Feed"] span', acts).textContent = ill ? 'Soup' : 'Feed'; $('[data-a="Care"] span', acts).textContent = ill ? 'Cuddle' : 'Care'; }
  const known = S.breaches.filter(b => b.status === 'known').length, cb = $('#actions [data-a="Correct"]');
  let badge = $('.badge', cb); if (known) { if (!badge) { badge = el('span', 'badge'); cb.appendChild(badge); } badge.textContent = known; } else if (badge) badge.remove();
  $('.awayv', roomEl).classList.toggle('hide', !S.clock.away);
  chips();
}
function moodWord() {
  const md = Needs.mood(S.needs), P = World.pressure(S);
  if (P > 0.7) return 'Spoiling for trouble';
  if (P > 0.5) return 'Restless';
  return md > 0.75 ? 'Content' : md > 0.5 ? 'All right' : md > 0.3 ? 'A bit low' : 'Low';
}
const BRAT = { sass: 'Answered back', deliberate: 'Broke a rule, on purpose', mischief: 'Up to mischief', sulk: 'Sulking' };
const PLAY = { sass: 'Being cheeky', deliberate: 'Broke a rule, grinning', mischief: 'Up to something, grinning', cheat: 'Cheated at Snap, grinning', hide: 'Hid a jigsaw piece, grinning', miscount: 'Miscounted, grinning' };
const REQ_ICON = { salve: 'salve', maintenance: 'spanking', scene: 'spanking', illTv: 'telly', illBook: 'book', illUp: 'rest', cuddle: 'cuddle', privileges: 'telly', again: 'cuddle' },
  REQ_CHIP = { salve: 'Asking for some cream', maintenance: 'Asking for {their} maintenance', scene: 'Asking for a spanking, in fun', illTv: 'Asking for the telly', illBook: 'Asking for a book', illUp: 'Asking to get up',
    cuddle: 'Asking for a cuddle', privileges: 'Asking for {their} privileges back', again: 'Asking you back to bed' };
const REQ_EMOTE = { salve: 'Asking you for some cream on {their} marks.', maintenance: 'Asking you for {their} maintenance.', scene: 'Asking you for a spanking, in fun.',
  illTv: 'Asking if the telly can come round to the bed.', illBook: 'Asking you to bring {them} a book.', illUp: 'Asking to get up, to the sofa.',
  cuddle: 'Asking you for a cuddle.', privileges: 'Asking for {their} privileges back.' };
function chips() {
  const box = $('#chips'); if (!box) return; box.innerHTML = '';
  // (a conversation runs as a flow; a sheet opens as it is, since a sheet won't open over a flow)
  const asSheet = f => Object.assign(() => f(), { sheet: true });
  const chip = (icon, text, fn, cls, x) => {
    const c = el(x ? 'div' : 'button', 'chip' + (cls ? ' ' + cls : '')); if (!x) c.type = 'button';
    c.append(img(icon), el('span', x ? 'grow' : null, text)); if (fn) c.addEventListener('click', () => (atWork() ? null : fn.sheet ? fn() : flow(fn)));
    // (one that can be put away: an ✕ of its own)
    if (x) { c.setAttribute('role', 'button'); const b = el('button', 'x', '✕'); b.type = 'button'; b.title = x.label; b.setAttribute('aria-label', x.label); b.addEventListener('click', e => { e.stopPropagation(); x.fn(); }); c.appendChild(b); }
    box.appendChild(c);
  };
  guideChip(box);
  if (World.status(S).tuck) chip('e_zzz', `Tuck ${name()} in`, tuckFlow, 'hot');
  if (S.flags.nightOwl) chip('e_zzz', 'A glow under {their} covers', () => flow(nightFlow), 'hot');
  // (asleep, for the night or a nap: nothing of theirs to see to till they're up. It all keeps, and shows again when they wake)
  if (S.activity.kind !== 'asleep') awakeChips(chip, asSheet);
  if (saveDue()) chip('away', 'It’s been a while: save a copy of {them}?', asSheet(() => exportSave()), null,
    { label: 'Not now', fn: () => { try { localStorage.setItem(EXPORTED_KEY + '.hush', String(Date.now())); } catch (e) { /* */ } chips(); } });
}
// (what they've brought you, what's come to light, and what's waiting on you: while they're up)
function awakeChips(chip, asSheet) {
  if (S.bond.status === 'talk') chip('e_exclaim', `${name()} needs to talk to you`, seriousTalk, 'urgent');
  if (S.ill && S.bond.status === 'together') chip('e_sick', `${name()}’s poorly`, asSheet(poorlySheet));
  for (const p of S.pending) {
    if (p.kind === 'lines') chip('lines', 'Check {their} lines', () => linesFlow(p.id), 'hot');
    if (p.kind === 'aftercare') chip('cuddle', 'Aftercare', () => aftercareFlow(p.id), 'hot');
    if (p.kind === 'drawing') chip('e_heart', 'A drawing to show you', drawingFlow);
    if (p.kind === 'brat') chip(p.playful ? 'e_note' : p.act === 'sulk' ? 'e_cloud' : p.act === 'mischief' ? 'e_note' : 'e_anger', p.later ? `Later: ${(PLAY[p.act] || 'cheek').toLowerCase()}` : (p.playful ? PLAY : BRAT)[p.act] || 'Bratting', () => bratFlow(p.id));
    if (p.kind === 'request') chip(REQ_ICON[p.what] || 'treat', REQ_CHIP[p.what] || 'Asking for a treat', () => requestFlow(p.id));
    if (p.kind === 'review') chip('calendar', `${name()} wants to look over the week`, reviewFlow, 'hot');
    if (p.kind === 'page') chip('pager', `Paged you: “${p.text}”`, () => pageFlow(p.id), p.what === 'meal' ? 'hot' : null);
  }
  for (const e of S.evidence.filter(x => !x.gone)) {
    const b = S.breaches.find(x => x.id === e.breach); if (!b || b.status !== 'unknown') continue;
    if (e.found) chip('search', `Ask about it: ${e.text.replace(/\.$/, '')}`, () => evidenceFlow(e.id, false));
    else if (!RoomView.EVIDENCE_AT[e.kind]) chip(['dryTowel', 'toldShower'].includes(e.kind) ? 'bath' : 'pager', e.text, () => evidenceFlow(e.id, true));
  }
  const known = S.breaches.filter(b => b.status === 'known').length;
  if (known) chip('rule', known === 1 ? 'One thing to answer for' : `${known} things to answer for`, asSheet(correctSheet));
  // (a rule kept, or something done as you asked, not long ago: praise counts for more just now)
  const pd = World.praiseDue(S, Clock.now());
  if (pd) chip('e_sparkle', `${cap(pd.what ? choreDid(pd.what) + ', as asked' : (KEPT[pd.type] || (() => 'kept to a rule'))())}: praise ${pr().them}?`, asSheet(() => doCare('praise')), null,
    { label: 'Not this time', fn: () => { World.hushPraise(S, Clock.now()); save(); chips(); } });
  if (S.room.hidden && !S.pending.some(p => p.kind === 'brat' && p.act === 'mischief')) chip('e_question', `${cap(S.room.hidden)} ${/s$/.test(S.room.hidden) ? 'have' : 'has'} gone missing`, async () => { toast(`No sign of ${S.room.hidden}. ${cap(pr().they)} might know.`); });
}
// (a week since the last copy saved, or since you met, and not put off in the last few days; not in the sandbox)
function saveDue() {
  if (SANDBOX || S.bond.status !== 'together') return false;
  const now = Date.now(), since = Math.max(exportedAt(), S.created || 0), hush = +localStorage.getItem(EXPORTED_KEY + '.hush') || 0;
  return now - since > 7 * 864e5 && now - hush > 3 * 864e5;
}
// What a thought means: a tooltip over the bubble, held up while it's read (for ms, or while it's pointed at).
let tipTimer = null, tipHover = false;
function showTip(h, ms) {
  const tip = $('#tip'), cv = $('#roomcv'); if (!tip || !cv || !h.why) return;
  tip.textContent = pn(h.why); tip.classList.remove('gone');
  // (measured at the left edge, where it has all the room it needs; then placed, and its height taken as it now wraps)
  tip.style.left = '0px'; tip.style.top = '0px';
  const k = cv.clientWidth / RoomView.W, w = tip.offsetWidth;
  tip.style.left = Math.max(4, Math.min(cv.clientWidth - w - 4, h.x * k - w / 2)) + 'px'; tip.style.top = Math.max(2, h.y * k - tip.offsetHeight - 6) + 'px';
  room.hold(true); clearTimeout(tipTimer); tipHover = !ms;
  if (ms) tipTimer = setTimeout(hideTip, ms);
}
function hideTip() { const tip = $('#tip'); clearTimeout(tipTimer); tipHover = false; if (tip) tip.classList.add('gone'); if (room) room.hold(false); }
// Tapping them: talking to them (their thought over their head is its own tap: what it means). Asleep, in the corner or at their lines,
// they're left be. At a game, cards, a puzzle or the telly, they ask you to join them, and that's all it is: join, or don't. At a drawing,
// they show you. At a book, they put it down where they are, talk, and go back to it.
// (their marks: while there are any, and they're up and about, a look at them is on offer when you tap them: a chat, a game to join. Not
// with a drawing to show you, and not up late, in bed, in the corner, at their lines or out.)
const marksOpen = () => !!World.status(S).marks && S.bond.status === 'together' && !S.scene && !['asleep', 'upLate', 'corner', 'lines', 'out', 'working'].includes(S.activity.kind);
const MARKS_OPT = { label: 'Let me see your marks', v: 'marks' };
// In the corner: tapping them. Caught at something, you call them on it and they answer (sorry; sour; it's hard to hold, really; or a plea,
// put on), and what it means is yours to read: remind them, more time, call it a day, or, the second time or more, back over your knee
// (a race's corner: their attitude called, and a real correction). Still as they should be, a check-in: how they're holding up, and yours
// to leave them to it or call it a day.
const CORNER_YOU = { fidget: ['Stand still.', 'Still. Feet together.'], hands: ['Hands on your head.', 'Hands back up, please.'], peek: ['Eyes on the wall.', 'Face the wall.'],
  rub: ['Leave it alone. Hands on your head.', 'No rubbing. Hands on your head.'], down: ['Hands on your head. I saw that.', 'Hands up. I can see you.'], sat: ['Up. On your feet. I saw that.', 'On your feet, and back to the wall.'] };
const CORNER_FACE = { sour: 'defiant', hurts: 'hurt', plea: 'teary', sorry: 'pout' }, CHECK_FACE = { fine: 'shy', holding: 'sad', arms: 'hurt', seat: 'hurt', tired: 'sleepy', sour: 'defiant' };
const minsSaid = n => (n === 1 ? 'a minute' : `${NUM_WORD[n] || n} minutes`);
function cornerTap() { flow(cornerFlow); }
async function cornerFlow() {
  const r = World.cornerCall(S, Clock.now()); save(); refresh();
  if (!r.ok) return r.reason === 'still' ? cornerCheckFlow() : undefined;
  const Y = CORNER_YOU[r.relaxed ? (r.act === 'sat' ? 'sat' : 'down') : r.act], C = r.play ? World.CORNER.play : World.CORNER;
  const D = talker(); let then = null;
  try {
    await D.line({ who: 'you', text: Y[Math.floor(uiRng.next() * Y.length)], react: 'pout' });
    await D.line({ who: 'sub', text: r.text, expr: r.relaxed && r.answer === 'sorry' ? 'shy' : CORNER_FACE[r.answer] || 'pout' }, 'choices');
    const more = Math.round((r.relaxed ? C.caught : C.add) / World.MIN);
    const opts = r.can.map(k => ({ v: k, label: { remind: 'Remind {them}', extend: `More time: ${minsSaid(more)}`, call: 'Call it a day', escalate: r.play ? 'That’s real attitude' : 'Back over my knee' }[k] }));
    const c = await D.choose(opts, null, cornerLeft());
    const x = World.cornerChoose(S, c.v, Clock.now()); save(); refresh();
    if (!x.ok) return toast(x.reason === 'gone' ? '{Their} time’s up already.' : 'Too late for that now.');
    if (c.v === 'remind') { await D.line({ who: 'you', text: you('corner_remind'), react: 'pout' }); await D.line({ who: 'sub', text: x.text, expr: r.answer === 'sour' ? 'defiant' : x.genuine ? 'hurt' : 'shy' }); return; }
    if (c.v === 'extend') {
      await D.line({ who: 'you', text: you('corner_extend', { fills: { more: minsSaid(x.added) } }), react: 'pout' });
      await D.line({ who: 'sub', text: x.text, expr: x.genuine ? 'hurt' : r.answer === 'sour' ? 'defiant' : 'pout' });
      return toast(`${cap(minsSaid(x.added))} more, for that.`, 2400);
    }
    if (c.v === 'call') then = await cornerOut(D, x);
    else {
      await D.line({ who: 'you', text: you(r.play ? 'corner_escalateRace' : 'corner_escalate'), react: 'defiant' });
      await D.line({ who: 'sub', text: x.text, expr: r.answer === 'sour' ? 'defiant' : 'teary' });
      then = x;
    }
  } finally { D.close(); }
  if (then && then.served && then.aftercare) return aftercareFlow(then.aftercare);
  if (then && then.held) return topUpFlow(then);
  if (then && then.called) return raceCornerCalledFlow(then);
}
const cornerLeft = () => { const n = Math.max(1, Math.ceil((S.activity.until - Clock.now()) / World.MIN)); return `${cap(minsSaid(n))} to go.`; };
// (still as they should be: how they're holding up)
async function cornerCheckFlow() {
  const r = World.cornerCheck(S, Clock.now()); save();
  if (!r.ok) { room.emote('e_dots', 1.4, 'Facing the wall, hands on {their} head.'); return; }
  const D = talker(); let then = null;
  try {
    await D.line({ who: 'you', text: you('corner_check'), react: 'soft' });
    await D.line({ who: 'sub', text: r.text, expr: CHECK_FACE[r.how] || 'shy' }, 'choices');
    const c = await D.choose([{ label: 'Leave {them} to it', v: 'on' }, { label: 'Call it a day', v: 'call' }], null, `${cap(minsSaid(r.left))} to go.`);
    const x = World.cornerChoose(S, c.v, Clock.now()); save(); refresh();
    if (c.v === 'on') return;
    if (!x.ok) return toast(x.reason === 'gone' ? '{Their} time’s up already.' : 'Too late for that now.');
    then = await cornerOut(D, x);
  } finally { D.close(); }
  if (then && then.aftercare) await aftercareFlow(then.aftercare);
}
// (a day called: out of the corner, and its aftercare next; a race's, that forfeit paid, and then what you owe, if anything)
async function cornerOut(D, x) {
  await D.line({ who: 'you', text: you('corner_call'), react: 'soft' });
  if (x.text) await D.line({ who: 'sub', text: x.text, expr: x.genuine ? 'tender' : 'happy' });
  if (x.play) { toast('Out of the corner: that forfeit’s paid.', 2600); if (World.youOwe(World.raceOwed(S))) setTimeout(() => flow(raceYoursFlow), 2200); return null; }
  return x;
}
// (back over your knee for a top-up: the same thing, weighed with what it's had already, their word alone stopping it. Then back to the
// wall to finish their time, or that's enough; aftercare, once it's over)
async function topUpFlow(x) {
  const g = x.scene;
  const res = await Spank.open(spankAt(g, { implement: 'hand', position: 'otk', voice: Lines.voice(World.ctx(S, { rng: uiRng, rule: g.rule })), say: sayF, attitude: g.attitude, warm: g.warm, gate: gateOf(g.open) }));
  const out = World.spanked(S, res, Clock.now()); save(); refresh();
  if (!out.topUp) return correctedFlow(out, res);
  if (out.word) toast('{They} used {their} word. It stopped, as it always will. No more corner.', 4200);
  else if (out.verdict === 'harsh') toast(out.genuine ? 'That was harsh. {They} couldn’t help it: it had got too much to hold.' : 'That was harsh, even for that.', 3600);
  const D = talker(); let b = null;
  try {
    let back = false;
    if (!out.word) {
      await D.line({ who: 'sub', text: say('follow_wait') || '…', expr: 'teary' }, 'choices');
      back = (await D.choose([{ label: 'Back to the corner', v: true }, { label: 'That’s enough', v: false }], null, `${cap(minsSaid(Math.max(1, Math.round((S.activity.until - S.activity.held) / World.MIN))))} of {their} time left.`)).v;
    }
    b = World.cornerBack(S, back, Clock.now()); save(); refresh();
    if (!b.ok) return;
    if (b.back) {
      await D.line({ who: 'you', text: you('corner_backTo', { fills: { left: minsSaid(b.left) } }), react: 'pout' });
      await D.line({ who: 'sub', text: b.text, expr: 'teary' }); b = null; return;
    }
    if (!out.word) await D.line({ who: 'you', text: you('corner_enough'), react: 'soft' });
    if (b.text) await D.line({ who: 'sub', text: b.text, expr: out.word ? 'sad' : 'teary' });
  } finally { D.close(); }
  if (b && b.aftercare) await aftercareFlow(b.aftercare);
}
// (a race's corner, their attitude called: a rule broken, and a real correction for it there and then, from cold; or on the list)
async function raceCornerCalledFlow(x) {
  const R = S.rules.find(r => r.id === x.rule) || Rules.BUILT_IN[x.rule], said = R ? Rules.label(R) : 'a rule';
  toast(`That’s attitude, not play: “${said}”, broken.${x.listed ? ' It’s on the list: a real correction now.' : ' A real correction, now.'}`, 4200);
  if (x.listed) return setTimeout(correctSheet, 300);
  const g = x.scene;
  const res = await Spank.open(spankAt(g, { implement: 'hand', position: 'otk', voice: Lines.voice(World.ctx(S, { rng: uiRng, rule: g.rule })), say: sayF, attitude: g.attitude, warm: 0, gate: gateOf(g.open) }));
  const out = World.spanked(S, res, Clock.now()); save(); refresh();
  if (out.verdict === 'unwarranted') toast('That wasn’t attitude. {They} couldn’t help it, and {they} got a spanking for it.', 4200);
  await correctedFlow(out, res);
}
const NUM_WORD = ['nought', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function poke() {
  if (S.bond.status !== 'together') return;
  const a = S.activity.kind;
  // (in bed for the night: their first while, to be tucked in; from their usual time up, to be woken)
  if (a === 'asleep' && !S.activity.nap) {
    const st = World.status(S);
    // (a few pages before sleep: sit with them while they read (tucked in first, if they're still to be), or the book down)
    if (World.readingInBed(S) && World.readJoinable(S, Clock.now())) return flow(bedReadFlow);
    if (st.nightOwl) return flow(nightFlow);
    if (st.tuck) return flow(tuckFlow);
    if (S.pastime && S.pastime.at === 'inBed') return bubble(say('busy_readingBed'), 'soft');
    if (st.wakeAt && Clock.now() >= st.wakeAt) return flow(wakeFlow);
    // (lights out: tapped, they stir, and tell you to go to sleep)
    const lie = S.activity.lie ? ` After the late night, ${pr().theyre} having a lie-in.` : '';
    const said = `${name()}’s asleep. ${cap(theyre())} usually up at ${hhmm(World.localMin(st.wakeAt, S.clock.tz))}.${lie}`, stir = say('night_stir');
    room.emote('e_zzz', 1.6, 'Stirring.');
    if (World.canKiss(S, Clock.now()) === 'asleep') return flow(() => sleepKissFlow(said, stir));
    bubble(stir, 'sleepy');
    return toast(said);
  }
  if (a === 'asleep') return flow(napFlow);
  if (a === 'corner') return cornerTap();
  if (a === 'lines') { room.emote('e_dots', 1.4, 'Working through {their} lines.'); return; }
  if (a === 'eating' || a === 'chore') { room.emote(a === 'eating' ? 'e_munch' : 'e_sweat', 1.6, a === 'eating' ? 'Eating.' : S.activity.what === 'tidy' ? 'Tidying up.' : 'Washing up.'); return toast(taskSaid(), 3000); }
  // (poorly in bed: how they are, and what you can do for them; asking for something already, that first)
  if (a === 'poorly' && S.ill) { const p = illPending('illUp') || illPending('illTv') || illPending('illBook'); return flow(p ? () => (p.what === 'illUp' ? illUpAsked(p) : illAsked(p)) : illTalkFlow); }
  const P = S.pastime, sulk = S.flags.sulkUntil > S.clock.t;
  if (a === 'upLate') return flow(upLateFlow);
  if (!sulk && a === 'idle' && World.drawingToShow(S)) return flow(drawingFlow);
  // (at a game or the telly: they ask you to join; with you already, there's nothing to join, so it's as any other time)
  if (P && JOIN[P.what] && World.joinable(S, Clock.now())) return flow(joinFlow);
  const st = World.status(S), kissy = World.canKiss(S, Clock.now()) === 'awake', read = World.readJoinable(S, Clock.now());
  if ((st.dayTalk || st.talkThrough || st.ownUp || st.checkIn || st.choose || st.grounded || st.askWater || st.askLunch || marksOpen() || kissy || read) && !(P && P.at === 'inBed')) return flow(talkMenu);
  talkTo();
}
// (a playful swat, in passing: a tap on their seat or legs while their back's to you. It's on no menu. Where it can't be one (World.swat
// says), it's an ordinary tap, with nothing said. How they take it: their thought, their face and a word; in the mood to play, an invitation)
const SWAT_SHOW = {
  giggle: ['e_exclaim', 'smug', 'A yelp, then a grin.'], again: ['e_note', 'smug', 'Laughing it off.'], bid: ['e_heart', 'smug', 'Taking it as an invitation.'],
  sore: ['e_ouch', 'pout', 'Still sore from {their} spanking.'], smarts: ['e_ouch', 'sad', 'That stung, and not only where you smacked.'],
  startled: ['e_exclaim', 'neutral', 'Startled.'], guarded: ['e_cloud', 'sad', 'Not welcome, just now.'], sour: ['e_anger', 'defiant', 'Not in the mood.'],
  enough: ['e_anger', 'pout', 'Had enough of that.'] };
function swatTap() {
  if (modal || S.bond.status !== 'together' || atWork()) return;
  const r = World.swat(S, Clock.now()); if (!r.ok) return poke();
  room.swat(); Sound.impact('hand', { strength: 0.45, cushion: 0.6 });
  const [em, expr, why] = SWAT_SHOW[r.how] || SWAT_SHOW.giggle;
  setTimeout(() => room.emote(em, 1.8, pn(why)), 250);
  save(); refresh();
  const p = r.request && S.pending.find(x => x.id === r.request);
  if (p) return setTimeout(() => flow(() => sceneAsked(p)), 600);
  bubble(r.text, expr);
}
// (up late, past their bedtime, at whatever it is: a rule broken, on the list. What they say to it; then bed, now (as tapping the bed),
// or leave them to it)
async function upLateFlow() {
  const P = S.pastime, D = talker();
  try {
    await D.line({ who: 'sub', text: P ? say('busy_' + P.what) : 'Just a bit longer.', expr: 'smug' }, 'choices');
    const o = await D.choose([{ label: 'Bed. Now.', v: 'bed' }, { label: 'Leave {them} to it', v: 'leave' }]);
    if (o.v !== 'bed') return;
    await D.line({ who: 'you', text: 'It’s past your bedtime. Bed. Now.', react: 'pout' });
    await answer(D, 'sleep', World.chore(S, 'sleep', 'tell', Clock.now()));
  } finally { D.close(); }
}
// Talking to them, free: a correction you got wrong, within the hour, owned; upset with you a full day, talking it through; the day after
// play, checking in; a few hours since you last asked, how their day's been; once a day, what they'd like to do; while they've marks, a look
// at them; or just a chat (talkTo).
async function talkMenu() {
  guideDone('talk');
  const st = World.status(S), opts = [];
  if (World.readJoinable(S, Clock.now())) opts.push({ label: 'Sit with {them} while {they} read{s}', v: 'read' });
  if (st.ownUp) opts.push({ label: 'I got that wrong', v: 'own' });
  if (st.talkThrough) opts.push({ label: 'Talk it through', v: 'through' });
  if (st.checkIn) opts.push({ label: st.checkIn === 'yesterday' ? 'How are you feeling about yesterday?' : 'How are you feeling about the other day?', v: 'checkin' });
  if (st.dayTalk) opts.push({ label: 'How’s your day been?', v: 'day' });
  if (st.askWater) opts.push({ label: 'Have you been drinking water?', v: 'water' });
  if (st.askLunch) opts.push({ label: 'What did you have for lunch?', v: 'lunch' });
  if (st.choose) opts.push({ label: 'What would you like to do?', v: 'choose' });
  if (st.grounded) opts.push({ label: 'You can have your privileges back', v: 'back' });
  if (marksOpen()) opts.push(MARKS_OPT);
  if (World.canKiss(S, Clock.now()) === 'awake') opts.push({ label: 'A kiss', v: 'kiss' });
  opts.push({ label: 'Just a chat', v: 'chat' });
  const D = talker(); let v = null, play = null;
  try {
    v = (await D.choose(opts)).v;
    if (v === 'read') await readJoin(D); else if (v === 'kiss') await kissFlow(D);
    else if (v === 'day') await dayFlow(D); else if (v === 'through') await throughFlow(D); else if (v === 'own') await ownFlow(D);
    else if (v === 'checkin') await checkInFlow(D); else if (v === 'choose') play = await chooseFlow(D); else if (v === 'back') await backFlow(D);
    else if (v === 'water' || v === 'lunch') await habitFlow(D, v);
  } finally { D.close(); }
  if (v === 'chat') talkTo(); else if (v === 'marks') await checkFlow({}); else if (play) await playWith(play, { chosen: true });
}
// Asked how they're doing with water, or what they had for lunch (World.askHabit): broken today against a rule, they own up or fib (and a fib
// the bottle shows up is a lie); otherwise, the truth. Short on water, you can tell them to drink some now (World.drinkNow).
const HABIT_FACE = { owned: 'shy', fib: 'happy', short: 'shy', fine: 'happy' };
async function habitFlow(D, what) {
  const r = World.askHabit(S, what, Clock.now()); save(); refresh();
  if (!r.ok) return;
  await D.line({ who: 'you', text: r.ask });
  await D.line({ who: 'sub', text: r.text, expr: HABIT_FACE[r.answer] || 'neutral' }, r.drink ? 'choices' : null);
  if (r.answer === 'owned') toast(pn('Owned up when asked: on the list to answer for, and it counts in {their} favour.'), 3400);
  if (!r.drink) return;
  const o = await D.choose([{ label: 'Drink some now, then', v: true }, { label: 'Leave it', v: false }]);
  if (!o.v) return;
  const d = World.drinkNow(S, Clock.now()); save(); refresh();
  if (!d.ok) return;
  await D.line({ who: 'you', text: d.say });
  room.act('glass'); await D.line({ who: 'sub', text: d.text, expr: 'happy' });
}
// A kiss, in passing (World.kiss): where, as their terms allow; asleep, only the forehead, and they don't wake.
const KISS_SAID = { forehead: 'On the forehead', cheek: 'On the cheek', lips: 'On the lips' };
async function kissFlow(D) {
  const can = World.canKiss(S, Clock.now()); if (!can) return;
  const ways = Sub.KISSES.filter(k => Sub.allows(S.sub, 'kiss', k) && (can === 'awake' || k === 'forehead'));
  const c = await D.choose(ways.map(k => ({ label: KISS_SAID[k], v: k })).concat([{ label: 'Never mind', v: null }]));
  if (!c.v) return;
  const r = World.kiss(S, c.v, Clock.now()); save(); refresh();
  if (!r.ok) return toast(r.reason === 'terms' ? pn('Not in {their} terms.') : 'Not now.');
  const P = S.pastime;
  if (!r.asleep) { if (P && P.at !== 'inBed') room.act('talk', 5, { at: room.st.spot }); else if (S.activity.kind === 'idle') room.act('talk', 5); }
  room.emote(r.refused ? 'e_cloud' : 'e_heart', 1.6, r.refused ? 'Still cross with you.' : r.asleep ? 'Kissed goodnight, fast asleep.' : 'Kissed.');
  if (!r.refused) Sound.play('care');
  await D.line({ who: 'sub', text: r.text, expr: r.expr });
}
// A nap: let them sleep, a kiss on the forehead, or wake them gently. Too soon, and they come round groggy and cranky for a while.
async function napFlow() {
  const A = S.activity, ill = !!(S.ill || A.ill), kiss = World.canKiss(S, Clock.now()) === 'asleep';
  const said = `${name()}’s ${ill ? 'poorly, and dozing' : 'having a nap'}${A.wakeAt ? `, till about ${hhmm(World.localMin(A.wakeAt, S.clock.tz))}` : ''}.`;
  const D = talker(); let r = null;
  try {
    const c = await D.choose([...(ill ? [] : [{ label: 'Wake {them} gently', v: 'wake' }]), ...(kiss ? [{ label: 'A kiss on the forehead', v: 'kiss' }] : []), { label: 'Let {them} sleep', v: null }], null, said);
    if (c.v === 'kiss') {
      const k = World.kiss(S, 'forehead', Clock.now()); save(); refresh();
      if (k.ok) { Sound.play('care'); room.emote('e_heart', 1.6, 'A kiss, fast asleep.'); await D.line({ who: 'sub', text: k.text, expr: 'sleepy' }); }
      return;
    }
    if (c.v !== 'wake') { room.emote('e_zzz', 1.6, 'Napping.'); return; }
    await D.line({ who: 'you', text: 'Hey, sleepyhead. Time to wake up.', react: 'soft' });
    r = World.wakeNap(S, Clock.now()); save(); refresh();
    if (!r.ok) return;
    await D.line({ who: 'sub', text: r.text, expr: r.groggy ? 'sulk' : 'sleepy' });
  } finally { D.close(); }
  if (!r || !r.ok) return;
  if (r.groggy) { room.emote('e_cloud', 2.4, 'Groggy, and cranky with it.'); toast('Woken too soon: groggy and cranky for a while, and likelier to act up.', 3400); }
  else { Sound.play('wake'); room.emote('e_sparkle', 1.6, 'Up from {their} nap.'); }
}
async function sleepKissFlow(said, stir) {
  const D = talker();
  try {
    if (stir) await D.line({ who: 'sub', text: stir, expr: 'sleepy' }, 'choices');
    const c = await D.choose([{ label: 'A kiss on the forehead', v: true }, { label: 'Let {them} sleep', v: false }], null, said);
    if (!c.v) return;
    const r = World.kiss(S, 'forehead', Clock.now()); save(); refresh();
    if (!r.ok) return;
    Sound.play('care'); room.emote('e_heart', 1.6, 'Kissed goodnight, fast asleep.');
    await D.line({ who: 'sub', text: r.text, expr: 'sleepy' });
  } finally { D.close(); }
}
// Night: opened in the small hours, and they're awake in bed with their handheld game, the screen glowing under the covers
// (js/world.js's nightOpen). It's a shared problem: you're up on your phone. Screens off, both of you, with nothing to settle.
function nightCheck() {
  if (SANDBOX || !S || S.bond.status !== 'together') return;
  const r = World.nightOpen(S, Clock.now()); if (!r.caught || r.already) return;
  save(); refresh();
  setTimeout(() => { room.emote('e_dots', 2, 'Awake, under the covers.'); toast(`${name()}’s not asleep. There’s a glow under the covers.`, 3200); }, 700);
}
async function nightFlow() {
  if (!S.flags.nightOwl) return;
  const D = talker();
  try {
    await D.line({ who: 'you', text: you('night_up') });
    await D.line({ who: 'sub', text: say('night_you'), expr: 'surprised' }, 'choices');
    const c = await D.choose([{ label: you('night_fair'), v: 'fair' }, { label: you('night_first'), v: 'first' }], null, 'You’re up too, on your phone.');
    const r = World.nightTalk(S, c.v, Clock.now()); save(); refresh();
    if (!r.ok) return;
    await D.line({ who: 'you', text: c.label });
    if (r.caught) await D.line({ who: 'sub', text: r.caught, expr: 'smug' });
    await D.line({ who: 'you', text: r.say, react: 'soft' });
    room.emote('e_zzz', 1.6, 'Screens off.');
    await D.line({ who: 'sub', text: r.text, expr: 'sleepy' });
  } finally { D.close(); }
}
// Reading: sit with them while they read, as long as you choose (on the sofa; in bed for the night, where they are)
async function readJoin(D) {
  await D.line({ who: 'you', text: 'Can I sit with you while you read?', react: 'soft' });
  await D.line({ who: 'sub', text: say('focus_join'), expr: 'happy' });
  return await howLong(D, 'reading', true);
}
// (reading in bed for the night: sit with them while they read, tucked in first if they're still to be, and they may drop off before
// your time's up; the book down and sleep (tucked in, if they're still to be); a kiss; or leave them to it)
async function bedReadFlow() {
  const st = World.status(S), kissy = World.canKiss(S, Clock.now()) === 'awake', D = talker();
  try {
    await D.line({ who: 'sub', text: say('busy_readingBed'), expr: 'sleepy' }, 'choices');
    const o = await D.choose([{ label: 'Sit with {them} while {they} read{s}', v: 'sit' }, { label: st.tuck ? 'Tuck {them} in' : 'Book down: time to sleep', v: 'down' }]
      .concat(kissy ? [{ label: 'A kiss', v: 'kiss' }] : []).concat([{ label: 'Leave {them} to it', v: null }]));
    if (o.v === 'kiss') return await kissFlow(D);
    if (o.v === 'down' && st.tuck) { D.close(); return await tuckFlow(); }
    if (o.v === 'down') {
      await D.line({ who: 'you', text: 'Book down. Time to sleep.', react: 'soft' });
      const r = World.bookDown(S, Clock.now()); save(); refresh();
      if (r.ok) { await D.line({ who: 'sub', text: r.text, expr: 'sleepy' }); Sound.play('goodnight'); toast('The book on the bedside table, and the lamp off.', 2400); }
      return;
    }
    if (!o.v) return;
    if (st.tuck) { if (!(await tuckTalk(D, { reading: true }))) return; }
    else { await D.line({ who: 'you', text: 'Can I sit with you while you read?', react: 'soft' }); await D.line({ who: 'sub', text: say('focus_join'), expr: 'happy' }); }
    return await howLong(D, 'reading', true);
  } finally { D.close(); save(); refresh(); }
}
// Privileges back before their grounding's up (World.unground): earned, a kindness; not, and they learn a grounding needn't hold.
async function backFlow(D) {
  const r = World.unground(S, Clock.now()); save(); refresh();
  if (!r.ok) return refused(D, r);
  await D.line({ who: 'you', text: you('unground'), react: 'soft' });
  await D.line({ who: 'sub', text: r.text, expr: r.earned ? 'happy' : 'surprised' });
  backToast(r);
}
function backToast(r) {
  const after = (S.flags.afterGrounded || []).length || S.pending.some(p => p.kind === 'aftercare' && p.back);
  toast(`Privileges back${r.earned ? ': {they} earned it' : ''}.${after ? ' Aftercare once {theyre} free.' : ''}`, 3000);
}
// A correction you got wrong (World.ownUp): within the hour, "I got that wrong". Most of the grudge it left goes, and it isn't held against you.
async function ownFlow(D) {
  const r = World.ownUp(S, Clock.now()); save(); refresh();
  if (!r.ok) return refused(D, r);
  const P = S.pastime; room.act('talk', 20, P ? { at: room.st.spot } : undefined);
  await D.line({ who: 'you', text: r.say, react: 'sad' });
  await D.line({ who: 'sub', text: r.text, expr: 'tender' });
  toast(`Owned. Most of the grudge it left is gone, and it won’t be held against you.`, 3400);
}
// Checking in the day after play (World.checkIn): how it sits with them now. Unfair, or too much, and they say so: own it, or stand by it.
const CHECK_EXPR = { fun: 'happy', fair: 'neutral', owned: 'tender', lot: 'wistful', word: 'wistful', unfair: 'sad', harsh: 'sad' };
const CHECK_TOAST = { fun: '', fair: ', and what was left of the grudge from it eases', owned: ', and what was left of the grudge from it eases',
  lot: ', and what was left of the grudge from it eases', word: ', and more of the grudge from it eases' };
async function checkInFlow(D) {
  const r = World.checkIn(S, Clock.now()); save(); refresh();
  if (!r.ok) return refused(D, r);
  const P = S.pastime; room.act('talk', 30, P ? { at: room.st.spot } : undefined);
  await D.line({ who: 'you', text: r.ask, react: 'soft' });
  await D.line({ who: 'sub', text: r.text, expr: CHECK_EXPR[r.how] || 'neutral' });
  if (r.sore) await D.line({ who: 'sub', text: r.sore, expr: 'shy' });
  const sore = r.sore && marksOpen() ? ' Still tender: the cream would help.' : '';
  if (!r.wrong) {
    await D.line({ who: 'you', text: r.reply, react: 'soft' });
    return toast(`${cap(pr().they)} trust${pr().s} you a little more for asking${CHECK_TOAST[r.how] || ''}.${sore}`, 3600);
  }
  const o = await D.choose([{ label: 'I got that wrong', v: 'own' }, { label: 'I stand by it', v: 'stand' }]);
  const x = o.v === 'own' ? World.ownUp(S, Clock.now(), { late: true }) : World.standBy(S, Clock.now()); save(); refresh();
  if (!x.ok) return;
  await D.line({ who: 'you', text: x.say, react: o.v === 'own' ? 'sad' : 'soft' });
  await D.line({ who: 'sub', text: x.text, expr: o.v === 'own' ? 'tender' : 'sad' });
  toast(o.v === 'own' ? `Owned, a day on. Some of the grudge it left goes, and it won’t be held against you.${sore}` : `You stood by it. ${cap(pr().they)} trust${pr().s} you a little more for asking, all the same.${sore}`, 3600);
}
// Their choice (World.letChoose): what they'd like to do with you, and you do it (playWith, once the talk's done).
async function chooseFlow(D) {
  const r = World.letChoose(S, Clock.now()); save(); refresh();
  if (!r.ok) { await refused(D, r); return null; }
  await D.line({ who: 'you', text: r.ask, react: 'soft' });
  await D.line({ who: 'sub', text: r.text, expr: 'happy' });
  await D.line({ who: 'you', text: you('choose_yes'), react: 'happy' });
  toast(`${r.fav ? `${cap(r.what)}: ${pr().their} favourite, and now you know. ` : ''}${cap(pr().they)} trust${pr().s} you a little more for asking${r.strict ? ', and after a strict week, the grudge eases a little' : ''}.`, 3600);
  return r.what;
}
// Talking it through (World.talkThrough): you ask what's wrong; guarded, it's nothing, till you ask again; what it is; sorry for that,
// and a promise for the week; or, when they can't say, thanks for telling you that much. It's trust, and the grudge mending over a day.
const PROMISE = { unfair: 'to ask before you punish', harsh: 'to keep a consequence to what fits', word: 'to check in, and ease off sooner',
  red: 'to check in, and ease off sooner', leftIll: 'to look after {them} when {theyre} poorly', dealBroken: 'to keep your deals',
  laterLapsed: 'to deal with things when you say you will', sulk: 'to ask what’s wrong when {theyre} upset', alone: 'to be around more' };
async function throughFlow(D) {
  const r = World.talkThrough(S, Clock.now()); save(); refresh();
  if (!r.ok) return refused(D, r);
  const P = S.pastime; room.act('talk', 30, P ? { at: room.st.spot } : undefined);
  await D.line({ who: 'you', text: r.ask, react: 'sad' });
  if (r.nothing) { await D.line({ who: 'sub', text: r.nothing, expr: 'sulk' }); await D.line({ who: 'you', text: r.press, react: 'wistful' }); }
  await D.line({ who: 'sub', text: r.why, expr: r.cause === 'unsure' ? 'wistful' : 'sad' });
  await D.line({ who: 'you', text: r.sorry, react: 'wistful' });
  if (r.promise) await D.line({ who: 'you', text: r.promise, react: 'wistful' });
  await D.line({ who: 'sub', text: r.thanks, expr: 'tender' });
  const pr0 = S.flags.promise;
  const mend = 'The grudge eases over the next day, if nothing adds to it; the last of it is yours to see off.';
  toast(pr0 ? `${cap(pr().they)} trust${pr().s} you a little more for asking. ${mend} You’ve promised ${pn(PROMISE[pr0.cause] || 'to do better')}: keep it a week, and it counts.`
    : `${cap(pr().they)} trust${pr().s} you a little more for asking. ${mend}`, 5200);
}
// Their marks: told to show you, offered the cream (Care), or asked for it (their request). A word first; then across your lap
// (js/ui/check.js): how they look, and the cream if you put it on (straight away, offered or asked for); then up.
const MARK_LEVEL = { red: 'Still red', pink: 'Pink now', faint: 'Faint now', trace: 'Barely a trace' };
function whenLocal(t) {
  const tz = S.clock.tz, d = World.dayOf(t, tz) - World.dayOf(Clock.now(), tz), m = World.localMin(t, tz);
  // (to the half hour, so that what the cream takes off shows)
  const at = `about ${hhmm(Math.ceil(m / 30) * 30 % 1440)}`, next = Math.ceil(m / 30) * 30 >= 1440 ? 1 : 0;
  return d + next <= 0 ? at : d + next === 1 ? `${at} tomorrow` : `${at} the day after tomorrow`;
}
function marksCaption(R) {
  const where = R.where.length ? ` across ${pr().their} ${andList(R.where)}` : '';
  // (when they'll stop being tender, and when they'll have faded from sight, later: the cream, while it's working, brings both sooner)
  const they = R.salved ? 'With the cream still working, they' : 'They', seen = whenLocal(R.seenTill), till = whenLocal(R.tenderTill);
  // (a light one: a flush that fades, and no tenderness after; or the tenderness over, and the marks still fading)
  if (!R.tender) return R.level === 'trace' ? `${MARK_LEVEL.trace}${where}, and nothing to feel.` : `${MARK_LEVEL[R.level]}${where}. ${they} should have faded by ${seen}, ${R.light ? 'and it was light: nothing tender after' : 'and they’re not tender any more'}.`;
  return `${MARK_LEVEL[R.level]}${where}. ${R.salved ? 'With the cream still working, tender' : 'Tender'} to sit on till ${till}; they should have faded from sight by ${seen}.`;
}
// Come and sit with me (js/ui/cuddle.js): cuddled up on the sofa, for as long as you're there or till you end it. Cuddle, on the Care sheet,
// asks; poorly, in bed, it's a cuddle where they are (careCuddle). They may not want to (sour, or wary of you). The world goes on ticking under it, the sandbox's clock too.
// Watching the telly together, Cuddle up on the timer's bar has them cuddled up for it (o.tv): the timer runs on, and up again, it's back
// to the telly with it; the time up meanwhile, its ending's seen to once they're up again. Talk cuddled up: praise, or their day
// (anything owned up to is on the list, as when asked across the room).
const CUDDLE_REFUSED = { busy: 'Not now: {theyre} busy with you already.', aftercare: 'Aftercare first.', already: '{Theyre} already cuddled up with you.' };
async function cuddleScene(o) {
  if (atWork()) return;
  const owed = !!(o && o.owed), asked = !!(o && o.asked), tv = !!(o && o.tv), ask = you(owed ? 'cuddle_owed' : asked ? 'cuddle_yes' : tv ? 'cuddle_askTv' : 'cuddle_ask'), r = World.cuddleStart(S, Clock.now(), { asked, whine: !!(o && o.whine), owed, tv }); save(); refresh();
  if (!r.ok) { if (r.text) { toast(`“${ask}”`, 1800); setTimeout(() => bubble(r.text, 'neutral'), 900); } else toast(CUDDLE_REFUSED[r.reason] || REFUSED[r.reason] || 'Not now.'); return; }
  // (the screen kept on while they're cuddled up, as time together keeps it; let go after, unless something else still wants it)
  guideDone('care'); Sound.play('care'); wakeLock(true);
  const m = World.localMin(Clock.now(), S.clock.tz), night = m < 6 * 60 || m >= 20 * 60;
  let lastT = performance.now(), focusOver = null;
  // (the sandbox, paused: brought up to the real time before anything you do, so kisses a few seconds apart are)
  const sbxCatchUp = () => { if (!SANDBOX) return; const t = performance.now(); SBX.t = Math.max(SBX.t, S.clock.t) + (t - lastT) * (SBX.speed || 1); lastT = t; };
  const res = await CuddleView.open({ look: S.sub.look, body: S.sub.body, kisses: Sub.allows(S.sub, 'kiss') ? Sub.KISSES : [], intimacy: Sub.allows(S.sub, 'intimacy'), you: youDrawn(), night, warm: World.feeling(S) === 'warm', ask, opening: r.text,
    owed: r.owed ? Object.assign({ kissed: 0 }, r.owed, { paid: false }) : null, tv: !!r.tv, still: !!prefs.still,
    voice: { you: k => you(k) },
    act: what => { sbxCatchUp(); const x = World.cuddleDo(S, what, Clock.now()); save(); return x; },
    talk: what => { sbxCatchUp(); const x = lapTalk(what); save(); return x; },
    answer: yes => { const x = World.cuddleAnswer(S, yes, Clock.now()); save(); return x; },
    end: how => { const x = World.cuddleEnd(S, Clock.now(), how); save(); return x; },
    tick: () => {
      // (the sandbox's clock runs on under it, at its speed, as it does in the room; paused, at the real time: a cuddle is time spent)
      const t = performance.now(); if (SANDBOX) SBX.t = Math.max(SBX.t, S.clock.t) + (t - lastT) * (SBX.speed || 1); lastT = t;
      const evs = World.tick(S, Clock.now()), mine = evs.filter(e => /^cuddle/.test(e.type)), rest = evs.filter(e => !/^cuddle/.test(e.type));
      // (the telly's time up while they're cuddled up: seen to once they're off it)
      const fo = rest.find(e => e.type === 'focus' && e.how === 'done'); if (fo) focusOver = fo;
      const others = rest.filter(e => e !== fo);
      if (others.length) events(others);
      if (Date.now() - lastSave > 10000) save();
      const C = S.cuddle;
      const kissed = C ? C.kisses.forehead + C.kisses.cheek + C.kisses.lips + (C.kisses.deep || 0) : 0;
      return { events: mine, state: C ? { mins: C.mins, dozing: !!C.dozing, wants: C.wants && C.wants.why, warm: World.feeling(S) === 'warm', tv: !!C.tv, canBed: World.canBidBed(S, C, Clock.now()),
        owed: C.owed ? { mins: C.owed.mins, kisses: C.owed.kisses, kissed, paid: !!C.owed.paid } : null,
        mood: C.mood ? Object.assign({}, C.mood) : null, open: C.open ? Object.assign({}, C.open) : null, on: C.on ? { hair: !!C.on.hair, hold: !!C.on.hold, deep: !!C.on.deep } : null } : null };
    } });
  if (!S.focus && !S.illCuddle && S.activity.kind !== 'corner') wakeLock(false);
  save(); refresh();
  if (!res) return;
  // (to bed together: the fade)
  if (res.how === 'bed') return fadeFlow(World.intimacy(S, Clock.now(), { from: 'cuddle' }));
  const mins = res.mins || 0, kissed = res.kisses ? res.kisses.forehead + res.kisses.cheek + res.kisses.lips + (res.kisses.deep || 0) : 0;
  if (res.how === 'carry') toast(res.night ? `Carried to bed, and tucked in. ${cap(pr().they)}’ll sleep till morning.` : `Carried to bed for a nap.`, 3200);
  else if (res.how === 'work') toast(`Time for work. ${name()}’s off.`, 3000);
  else if (res.how === 'theyUp') toast(`${name()} had to get up.`, 2600);
  else if (res.short) toast('Not all of what you owed {them}: {they} noticed.', 2800);
  else if (res.tv && S.focus) toast(pn(`${mins >= 1 ? `${mins} minute${mins === 1 ? '' : 's'} cuddled up. ` : ''}Back to the telly, the two of you.`), 2800);
  else if (mins >= 1) toast(`${mins} minute${mins === 1 ? '' : 's'} cuddled up${kissed ? `, and ${kissed === 1 ? 'a kiss' : kissed + ' kisses'}` : ''}${res.owed ? ': the forfeit’s paid' : ''}.`, 2800);
  if (focusOver) { await new Promise(r2 => setTimeout(r2, 600)); await focusDone(focusOver); }
}
// (talk, cuddled up: praise; or their day, and anything they need to tell you, more easily said there. What's said, in turn, for the
// cuddle to show; owned up, a note after)
function lapTalk(what) {
  const x = World.cuddleTalk(S, what, Clock.now());
  if (!x.ok && x.reason === 'gone') return { gone: true };
  if (what === 'praise') return { seq: [{ who: 'you', text: you('cuddle_praise') }, x.text && { who: 'sub', text: x.text, expr: x.expr || 'happy', blush: 1 }].filter(Boolean) };
  const seq = [{ who: 'you', text: you('cuddle_day') }];
  if (!x.ok) { if (x.text) seq.push({ who: 'sub', text: x.text, expr: 'soft' }); return { seq }; }
  const mood = World.status(S).mood, expr = mood > 0.6 ? 'happy' : mood < 0.35 ? 'sad' : 'soft';
  seq.push({ who: 'sub', text: `${x.opener} ${x.done[0]}`, expr });
  for (const t of x.done.slice(1)) seq.push({ who: 'sub', text: t, expr });
  seq.push({ who: 'you', text: you('cuddle_tell') });
  if (x.owned.length) { for (const y of x.owned) seq.push({ who: 'sub', text: y.text, expr: 'shy', blush: 1 }); seq.push({ who: 'you', text: you('cuddle_thanks') }); }
  else if (x.nothing) seq.push({ who: 'sub', text: x.nothing, expr: 'soft' });
  for (const t of x.todoText || []) seq.push({ who: 'sub', text: t, expr: 'neutral' });
  return { seq, done: x.owned.length ? () => toast(`${x.owned.length === 1 ? 'Owned up' : `Owned up to ${x.owned.length} things`} while cuddled up: on the list to answer for, and it counts in ${pr().their} favour.`, 3600) : null };
}
const cuddleFlow = () => flow(cuddleScene);
const careCuddle = () => (S.ill ? illCuddle() : cuddleFlow());
async function checkFlow(o) {
  const x = o || {}, D = talker(); let r = null;
  try {
    await D.line({ who: 'you', text: you(x.asked ? 'salve_yes' : x.offer ? 'salve_offer' : 'check_ask'), react: 'soft' });
    r = World.checkMarks(S, Clock.now(), x); save(); refresh();
    if (!r.ok) { if (r.text) await D.line({ who: 'sub', text: r.text, expr: 'sulk' }); else toast(REFUSED[r.reason] || 'Not now.'); r = null; return; }
    if (r.answer === 'refuses') { await D.line({ who: 'sub', text: r.text, expr: 'defiant' }); toast('Refused to your face: a rule broken, and bratting to deal with.', 3400); r = null; return; }
    if (r.text) await D.line({ who: 'sub', text: r.text, expr: r.answer === 'attitude' ? 'pout' : 'shy' });
    if (r.breach) toast('That’s the manners rule broken.', 3000);
  } finally { D.close(); }
  if (!r) return;
  const res = await MarksCheck.open({ look: S.sub.look, body: S.sub.body, hideMarks: !prefs.marks, marks: Object.assign({}, S.marks), caption: marksCaption(r.report), said: r.said,
    expr: r.answer === 'attitude' ? 'pout' : 'shy', cream: !!(x.offer || x.asked), voice: { sub: k => say(k), you: k => you(k) }, scale: roomK });
  if (res.salved) {
    const s2 = World.salve(S, Clock.now(), { asked: !!x.asked });
    if (s2.ok) { bubble(s2.text, 'tender'); toast(s2.again ? 'More cream: that keeps it working a few hours more.' : 'That’ll ease sitting down for a few hours, and help {them} heal: the marks and the tenderness both go sooner.', 3400); }
  }
  if (x.id && S.pending.some(p => p.id === x.id)) World.answer(S, x.id, true, Clock.now());
  save(); refresh();
}
// How's your day been: what they've done, anything they need to tell you, and what's still to do (do it now, or make sure they do).
const NOW = { tidy: ['Tidy up now', 'Tidy up now, please.'], dishes: ['Wash up now', 'Do the washing-up now, please.'], shower: ['Shower now', 'Go and have your shower now, please.'],
  bed: ['Make the bed now', 'Make the bed now, please.'], plant: ['Water the plant now', 'Water the plant now, please.'] };
async function dayFlow(D) {
  await D.line({ who: 'you', text: 'How’s your day been?', react: 'soft' });
  const r = World.dayTalk(S, Clock.now());
  if (!r.ok) return refused(D, r);
  const P = S.pastime; room.act('talk', 30, P ? { at: room.st.spot } : undefined);
  const mood = World.status(S).mood, expr = mood > 0.6 ? 'happy' : mood < 0.35 ? 'sad' : 'neutral';
  await D.line({ who: 'sub', text: `${r.opener} ${r.done[0]}`, expr });
  for (const t of r.done.slice(1)) await D.line({ who: 'sub', text: t, expr });
  // (anything they need to tell you: owned up, it's on the list, and counts in their favour)
  await D.line({ who: 'you', text: 'Is there anything you need to tell me?', react: 'soft' });
  const c = World.confide(S, Clock.now());
  if (c.ok && c.owned.length) {
    for (const x of c.owned) await D.line({ who: 'sub', text: x.text, expr: 'shy' });
    await D.line({ who: 'you', text: 'Thank you for telling me.', react: 'soft' });
    toast(`${c.owned.length === 1 ? 'Owned up' : `Owned up to ${c.owned.length} things`} when you asked: on the list to answer for, and it counts in ${pr().their} favour.`, 3600);
  } else if (c.ok) await D.line({ who: 'sub', text: c.text, expr: 'neutral' });
  // (still to do today)
  if (!r.todo.length) return;
  for (const [i, t] of r.todoText.entries()) await D.line({ who: 'sub', text: t, expr: 'neutral' }, i === r.todoText.length - 1 ? 'choices' : undefined);
  const now = r.todo.filter(x => x.tell && NOW[x.tell]).slice(0, 3), rem = r.todo.filter(x => x.remind);
  const opts = now.map(x => ({ label: NOW[x.tell][0], v: 'tell', what: x.tell }));
  if (rem.length) opts.push({ label: 'Make sure you do', v: 'remind' });
  const o = await D.choose(opts.concat([{ label: 'All right', v: 'ok' }]));
  if (o.v === 'remind') {
    await D.line({ who: 'you', text: rem.length > 1 ? 'Make sure you do them.' : 'Make sure you do.', react: 'soft' });
    const m = World.remindDay(S, rem.map(x => x.remind), Clock.now());
    if (!m.ok) return refused(D, m);
    await D.line({ who: 'sub', text: m.text, expr: m.sass ? 'defiant' : 'shy' });
    if (m.breach) toast('That’s the manners rule broken.', 3000);
  } else if (o.v === 'tell') {
    await D.line({ who: 'you', text: NOW[o.what][1], react: 'pout' });
    keep(o.what); await answer(D, o.what, World.chore(S, o.what, 'tell', Clock.now()));
  }
}
// (talking to them is care: attention, less if you've only just talked, and a sulk talked out. What they say: what's wrong, if something
// is; what they're at; or what talking with you is to them)
function talkTo() {
  const low = NEEDS_SHOWN.filter(k => S.needs[k] < 0.35).sort((x, y) => S.needs[x] - S.needs[y])[0], sulk = S.flags.sulkUntil > S.clock.t;
  const P = S.pastime, passive = !!P && P.at !== 'inBed' && !JOIN[P.what];
  const r = World.care(S, 'talk', Clock.now());
  if (!r.ok) { if (r.text) bubble(r.text, 'sulk'); else toast(REFUSED[r.reason] || 'Not now.'); save(); refresh(); return; }
  guideDone('talk');
  if (low && low !== 'attention') { bubble(say('need_' + low), 'sad'); room.emote('e_dots', 1.4, LOW_THOUGHT[low]); }
  else bubble(passive && !sulk ? say('care_talkReading') || r.text : r.text, sulk ? 'soft' : 'happy');
  // (a book put down where they are, for a word, and picked up again after; free, they come over to you)
  if (passive) room.act('talk', 6, { at: room.st.spot });
  else if (S.activity.kind === 'idle' && !low) room.act('talk');
  if (r.nursed) nursedNote();
  save(); refresh();
}
const nursedNote = () => toast(`Looked after, ${pr().they}’ll be over it sooner.`);
// Bedtime: tucked in, the book put down and the lamp off; goodnight.
async function tuckFlow() {
  const D = talker(); fadeNext = null;
  try { await tuckTalk(D, {}); } finally { D.close(); }
  if (fadeNext) { const f = fadeNext; fadeNext = null; await fadeFlow(f); }
}
// (to bed together from tuck-in: done once the talk's closed)
let fadeNext = null;
// (o.reading: tucked in with the book still open, and the lamp left on, for you to sit with them while they read. True if they were)
async function tuckTalk(D, o) {
  const reading = !!(S.pastime && S.pastime.at === 'inBed'), stay = !!o.reading && reading;
  await D.line({ who: 'you', text: stay ? 'Let’s get you tucked in. Read a bit, and I’ll sit with you.' : reading ? 'Book down. Time to sleep.' : S.ill ? 'Let’s get you settled. Warm enough?' : 'Come on, let’s get you tucked in.', react: 'soft' });
  const r = World.tuckIn(S, Clock.now(), { reading: stay });
  if (!r.ok) { toast(`${name()}’s already asleep.`); return false; }
  // (on the handheld under the covers: against the rule, caught; without, switched off)
  if (r.screen) {
    await D.line({ who: 'you', text: r.screen.say, react: r.screen.breach ? 'concerned' : 'soft' });
    await D.line({ who: 'sub', text: r.screen.text, expr: 'shy' });
    if (r.screen.breach) toast('No screens in bed: that’s a rule broken, in front of you. It’s on the list to answer for.', 3400);
  }
  // (kept up past their bedtime by something you asked them to do: you say it doesn't count against them)
  if (r.lateChore) await D.line({ who: 'you', text: `You were up past your bedtime doing ${CHORE_NAME[r.lateChore] || 'what I asked'}. That doesn’t count against you.`, react: 'soft' });
  // (theirs, now and then: stay. Yes, and it's the fade once the talk's closed; not tonight, a small pout, and goodnight)
  if (r.bid) {
    await D.line({ who: 'sub', text: r.text, expr: 'tender', blush: 1 }, 'choices');
    const b = await D.choose([{ label: 'Yes', v: true }, { label: 'Not tonight', v: false }]);
    if (b.v) { await D.line({ who: 'you', text: you('bed_yes'), react: 'soft' }); fadeNext = World.intimacy(S, Clock.now(), { from: 'tuck' }); save(); return true; }
    await D.line({ who: 'you', text: 'Not tonight. Sleep.', react: 'soft' });
    const n = World.intimacyNo(S, Clock.now()); save(); await D.line({ who: 'sub', text: n.text, expr: 'pout' });
    room.emote('e_heart', 1.6, 'Tucked in.'); toast('Tucked in, and the lamp off.', 2400); return true;
  }
  // (before they sleep: anything to tell you about today. Owned up, it's on the list for the morning. Or, under Intimacy, staying with them)
  const stayOk = !r.reading && World.intimacyReady(S, Clock.now(), { night: true }) === null;
  const c0 = await D.choose([{ label: 'Anything to tell me about today?', v: 'ask' }, ...(stayOk ? [{ label: pn('Stay with {them}'), v: 'stay' }] : []), { label: r.reading ? 'Read your book' : 'Goodnight', v: 'night' }]);
  if (c0.v === 'stay') {
    await D.line({ who: 'you', text: 'Shift up. I’m staying.', react: 'soft' });
    const a = World.intimacyAsk(S, Clock.now()); save();
    if (a.ok && a.yes) { await D.line({ who: 'sub', text: a.text, expr: 'tender', blush: 2 }); fadeNext = World.intimacy(S, Clock.now(), { from: 'tuck' }); save(); return true; }
    if (a.text) await D.line({ who: 'sub', text: a.text, expr: 'sleepy' });
    room.emote('e_heart', 1.6, 'Tucked in.'); toast('Tucked in, and the lamp off.', 2400); return true;
  }
  let owned = 0;
  if (c0.v === 'ask') {
    await D.line({ who: 'you', text: 'Anything you want to tell me about today?', react: 'soft' });
    const c = World.confide(S, Clock.now(), { bedtime: true });
    if (c.ok && c.owned.length) {
      for (const x of c.owned) await D.line({ who: 'sub', text: x.text, expr: 'shy' });
      await D.line({ who: 'you', text: 'Thank you for telling me. We’ll talk about it in the morning.', react: 'soft' });
      owned = c.owned.length;
    } else if (c.ok) await D.line({ who: 'sub', text: c.text, expr: 'sleepy' });
  }
  await D.line({ who: 'sub', text: r.text, expr: 'sleepy' });
  Sound.play(r.reading ? 'care' : 'goodnight'); room.emote('e_heart', 1.6, 'Tucked in.');
  const lamp = r.reading ? pn('the lamp left on for {their} book') : 'the lamp off';
  toast((r.streak >= 3 ? `Tucked in, and ${lamp}. ${r.streak} nights running.` : `Tucked in, and ${lamp}.`)
    + (owned ? ` ${owned === 1 ? 'Owned up' : `Owned up to ${owned} things`} before sleeping: on the list for the morning, and it counts in ${pr().their} favour.` : ''), owned ? 4200 : 2400);
  return true;
}
// An early night, kindly: worn out in the evening, you suggest they turn in. Glad of it; at something, the end of it first; sulking, they go,
// but not with good grace. Then it's bed as any night, and yours to tuck them in. From a tap on the bed (o.ask), asked first: a tap's
// easily a slip.
async function earlyNightFlow(o) {
  const D = talker(); let r = null;
  try {
    if (o && o.ask) {
      const c = await D.choose([{ label: 'Suggest an early night', v: true }, { label: 'Leave it', v: false }], null, `${name()}’s worn out. Suggest an early night?`);
      if (!c.v) return;
    }
    await D.line({ who: 'you', text: Math.random() < 0.5 ? 'You’re worn out. How about an early night?' : 'You look shattered. Why don’t you get an early night?', react: 'soft' });
    r = World.earlyNight(S, Clock.now());
    if (!r.ok) { r = null; return toast(S.activity.kind === 'idle' ? `${name()} isn’t that tired.` : REFUSED[S.activity.kind] || 'Not now.'); }
    await D.line({ who: 'sub', text: r.text, expr: r.answer === 'sulk' ? 'sulk' : r.answer === 'soon' ? 'shy' : 'sleepy' });
    if (r.answer === 'soon') toast(`${name()}’ll finish what ${theyre()} at, then go to bed: about ${Math.max(1, Math.round((r.until - Clock.now()) / World.MIN))} minutes.`, 3200);
  } finally { D.close(); if (r && r.events.length) events(r.events); save(); refresh(); }
}
// Waking them, from their usual time: groggy, or poorly, and they tell you.
async function wakeFlow() {
  const D = talker(); let r;
  try {
    await D.line({ who: 'you', text: `Morning. It’s ${hhmm(World.localMin(Clock.now(), S.clock.tz))}. Up you get.`, react: 'soft' });
    r = World.wake(S, Clock.now());
    if (!r.ok) return toast('Let {them} sleep.');
    await D.line({ who: 'sub', text: r.text, expr: r.ill ? 'sad' : 'sleepy' });
    if (r.ill) { Sound.play('ill'); room.emote('e_sick', 2.4, 'Poorly: a cold.'); toast(`${name()}’s poorly, and staying in bed. Soup, a talk and a cuddle will help ${pr().them} get better.`, 3600); }
    else if (r.lieIn) { room.emote('e_cloud', 2.4, 'Groggy, and cranky with it.'); toast('A late night, and woken from {their} lie-in: groggy and cranky for a while.', 3400); }
    else { Sound.play('wake'); room.emote('e_sparkle', 1.6, 'Awake, and up.'); }
  } finally { D.close(); }
  // (anything else waking brought round: an early night's aftercare, owed this morning)
  const rest = r && r.ok ? r.events.filter(e => e.type !== 'wake' && e.type !== 'fellIll') : [];
  if (rest.length) events(rest);
}
// Poorly: what helps, all in one place.
function poorlySheet() {
  if (modal || !S.ill) return;
  sheet('Poorly', (body, sh) => {
    const up = !!S.ill.up;
    body.appendChild(el('p', null, `${name()}’s got a cold, and is ${up ? 'up on the sofa with a blanket, on the mend' : 'staying in bed'}. Looking after ${pr().them} gets ${pr().them} over it sooner: soup, a cuddle in bed (as long as you stay), keeping ${pr().them} company, tidying round ${pr().them}, tucking ${pr().them} in. Once an hour counts. Tap ${pr().them} to see how ${theyre()} doing, and if there’s anything ${pr().they}’d like.`));
    body.appendChild(el('p', 'small', `Till ${theyre()} better, the rules wait, and so does correcting ${pr().them}. ${cap(theyre())} not up to a bath, a game or a chore, but a book or the telly ${up ? 'on the sofa' : 'in bed'} passes the time.`));
    const l = el('div', 'list'), P = S.pastime, at = w => !!(P && P.ill && P.what === w), tv = World.illHas(S, 'tv'), book = !!S.room.book;
    for (const [k, label] of [['meal', `Bring ${pr().them} soup`], ['cuddle', S.illCuddle ? 'Cuddled up already' : up ? 'Cuddle up on the sofa' : 'Cuddle in bed'],
      ['tv', !tv ? 'Move the telly to where {they} can see it' : at('tv') ? 'Watch the telly with {them}' : 'Put the telly on, and watch with {them}'],
      ['reading', book ? 'Sit with {them} while {they} read{s}' : 'Bring {them} a book']])
      l.appendChild(btn(label, 'wide', () => { sh.close(); if (k === 'cuddle') illCuddle(); else if (k === 'tv' || k === 'reading') keepCompany(k); else doCare(k, k === 'meal' ? 'soup' : undefined); }));
    body.appendChild(l);
    if (!tv || !book) body.appendChild(el('p', 'small', `${!tv ? `The telly faces the sofa: ${pr().they} can’t see it from bed till it’s brought round. ` : ''}${!book ? 'There’s no book by the bed. ' : ''}${cap(pr().they)}’ll ask, or you can see to it first.`));
  });
}
// (poorly, in bed: sat with them at the telly or a book there, for as long as you choose; already at it, you join them. The telly's to be
// brought round first, and a book brought)
function keepCompany(what) {
  if (S.illCuddle) return toast(pn(REFUSED.cuddling));
  if (what === 'tv' && !World.illHas(S, 'tv')) return moveTv();
  if (what === 'reading' && !S.room.book) return bringBook();
  const P = S.pastime, B = S.room.book, join = !!(P && P.ill && P.what === what);
  flow(() => suggestTalk(what, { withYou: true, join, book: what === 'reading' ? B.slot : undefined }));
}
// Poorly, with nothing to pass the time (World.illHelp): the telly brought round to the foot of the bed, a book fetched from the shelf.
// Asked for: yes, and they take it up, and would like you with them; not now; or, grounded, reminded that they are, which they take, with no
// grudge. Unasked, it's a surprise; grounded, a check that you meant it, then their grounding: over (Not any more), or held over till
// they're better (Not today).
const illPending = what => S.pending.find(x => x.kind === 'request' && x.what === what);
async function groundingChoice(D) {
  const o = await D.choose([{ label: 'Not any more', v: 'lift' }, { label: 'Not today', v: 'pause' }], null,
    pn('Not any more ends {their} grounding. Not today holds what’s left of it till {theyre} better.'));
  await D.line({ who: 'you', text: you(o.v === 'lift' ? 'illLift' : 'illPause'), react: 'tender' });
  return o.v;
}
function groundingToast(r) {
  if (r.grounding === 'lift') return ' {Their} grounding’s over.';
  if (r.grounding === 'pause') { const h = Math.round((S.flags.groundPaused || 0) / World.HOUR); return ` {Their} grounding waits: ${h} hour${h === 1 ? '' : 's'} of it left, from when {theyre} better.`; }
  return '';
}
async function pickBook(D) {
  const B = S.room.book;
  return (await D.choose(World.BOOKS.map((t, i) => ({ label: cap(t), v: i })).filter(o => !(B && B.slot === o.v)), null, 'Which one?')).v;
}
async function illJoin(D, r) {
  if (!r.join) return;
  await D.line({ who: 'sub', text: r.join, expr: 'shy' }, 'choices');
  const c = await D.choose([{ label: r.started === 'tv' ? 'Watch with {them}' : 'Sit with {them}', v: true }, { label: 'Not just now', v: false }]);
  if (c.v) return howLong(D, r.started, true);
  await D.line({ who: 'you', text: 'Not just now. Enjoy it.', react: 'soft' });
}
async function illAsked(p) {
  const tv = p.what === 'illTv', what = tv ? 'tv' : 'book', grounded = tv && World.status(S).grounded, D = talker();
  try {
    await D.line({ who: 'sub', text: p.text, expr: grounded ? 'wistful' : 'shy' }, 'choices');
    const o = await D.choose([{ label: tv ? 'Move the telly' : 'Bring {them} a book', v: true }, { label: grounded ? 'Remind {them} {theyre} grounded' : 'Not now', v: false }]);
    if (!o.v) {
      await D.line({ who: 'you', text: you(grounded ? 'illNo_grounded' : 'illNo'), react: grounded ? 'sad' : 'soft' });
      const r = World.illHelp(S, what, Clock.now(), { no: true }); save(); refresh();
      if (!r.ok) return toast(REFUSED[r.reason] || 'Not now.');
      await D.line({ who: 'sub', text: r.text, expr: 'sad' });
      if (grounded) { room.emote('e_cloud', 2.4, 'Disappointed, but {they} know{s} it’s fair.'); toast('Disappointed, but {they} take{s} it: no grudge. {They} won’t ask again while {theyre} grounded.', 3600); }
      return;
    }
    const book = tv ? undefined : await pickBook(D);
    await D.line({ who: 'you', text: you(tv ? 'illTv_move' : 'illBook_bring'), react: 'happy' });
    let grounding;
    if (grounded) { await D.line({ who: 'sub', text: say('illGroundAsk'), expr: 'shy' }, 'choices'); grounding = await groundingChoice(D); }
    const r = World.illHelp(S, what, Clock.now(), { book, grounding }); save(); refresh();
    if (!r.ok) return toast(REFUSED[r.reason] || 'Not now.');
    Sound.play('care'); room.emote('e_heart', 2.4, tv ? 'Grateful you brought the telly round.' : 'Grateful for the book.');
    await D.line({ who: 'sub', text: r.text, expr: grounding ? 'tender' : 'happy' });
    toast(pn((tv ? 'The telly’s at the foot of the bed now, facing {them}.' : `${cap(World.BOOKS[book])}, by the bed.`) + (r.later ? ' For after.' : '') + groundingToast(r) + (r.nursed ? ' That’s looking after {them}, too.' : '')), 3800);
    await illJoin(D, r);
  } finally { D.close(); save(); refresh(); }
}
// (unasked: the telly; grounded, a quick check first)
function moveTv() {
  const p = illPending('illTv'); if (p) return flow(() => illAsked(p));
  if (World.illHas(S, 'tv') || !S.ill) return;
  const grounded = World.status(S).grounded;
  const go = () => flow(async () => {
    const D = talker();
    try {
      await D.line({ who: 'you', text: you('illTv_moved'), react: 'surprised' });
      let grounding;
      if (grounded) { await D.line({ who: 'sub', text: say('illGuilty'), expr: 'shy' }, 'choices'); grounding = await groundingChoice(D); }
      const r = World.illHelp(S, 'tv', Clock.now(), { grounding }); save(); refresh();
      if (!r.ok) return toast(REFUSED[r.reason] || 'Not now.');
      Sound.play('care'); room.emote('e_heart', 2.4, 'Delighted you went to the trouble.');
      await D.line({ who: 'sub', text: r.text, expr: grounding ? 'tender' : 'happy' });
      toast(pn('The telly’s at the foot of the bed now, facing {them}, for when {they} want{s} it.' + groundingToast(r) + (r.nursed ? ' That’s looking after {them}, too.' : '')), 3800);
    } finally { D.close(); save(); refresh(); }
  });
  if (!grounded) return go();
  sheet('{Theyre} grounded', (body, sh) => {
    body.appendChild(el('p', null, pn(`${name()}’s grounded: no telly. Bring it round to the bed anyway?`)));
    const row = el('div', 'row end'); row.style.marginTop = 'calc(var(--u) * 6)';
    row.append(btn('Leave it', '', () => sh.close()), btn('Move it anyway', 'go', () => { sh.close(); go(); }));
    body.appendChild(row);
  }, { centred: true });
}
// (unasked: a book, of your choosing)
function bringBook(slot) {
  const p = illPending('illBook'); if (p) return flow(() => illAsked(p));
  if (!S.ill) return;
  flow(async () => {
    const D = talker();
    try {
      const book = slot != null ? slot : await pickBook(D);
      await D.line({ who: 'you', text: you('illBook_brought'), react: 'surprised' });
      const r = World.illHelp(S, 'book', Clock.now(), { book }); save(); refresh();
      if (!r.ok) return toast(REFUSED[r.reason] || 'Not now.');
      Sound.play('care'); room.emote('e_heart', 2.4, 'Touched that you thought of it.');
      await D.line({ who: 'sub', text: r.text, expr: 'happy' });
      toast(pn(`${cap(World.BOOKS[book])}, by the bed, for when {they} want{s} it.` + (r.nursed ? ' That’s looking after {them}, too.' : '')), 3600);
    } finally { D.close(); save(); refresh(); }
  });
}
// Poorly, and you go to them (World.illTalk): how they are, first, from sorry for themselves to pampered. Then what you can do: the telly
// (on, or brought round to the bed, asked if they'd like it), a book (read, or one fetched), a cuddle in bed, or anything they'd like
// (World.illWant): the cream (on the bed now, or soon), soup, a book or the telly, a cuddle, or just you. Watching or reading, they may ask
// you to stay; not just now costs nothing. No marks check: they're poorly.
const ILL_EXPR = { sorry: 'sad', grotty: 'neutral', pampered: 'happy' };
async function illTalkFlow() {
  const r = World.illTalk(S, Clock.now()); save(); refresh();
  if (!r.ok) return talkTo();
  const D = talker(); let next = null;
  try {
    room.emote(r.mood === 'pampered' ? 'e_heart' : r.mood === 'sorry' ? 'e_cloud' : 'e_dots', 2.2, r.mood === 'pampered' ? 'Feeling looked after.' : r.mood === 'sorry' ? 'Feeling sorry for {themself}.' : 'Grotty.');
    await D.line({ who: 'sub', text: r.text, expr: ILL_EXPR[r.mood] }, 'choices');
    const P = S.pastime, at = w => !!(P && P.ill && P.what === w), tv = World.illHas(S, 'tv'), book = !!S.room.book, busy = at('tv') ? 'tv' : at('reading') ? 'reading' : null;
    const o = await D.choose([
      busy && !S.focus && !S.illCuddle && { label: busy === 'tv' ? 'Mind if I watch too?' : 'Mind if I sit with you?', v: 'join' },
      !at('tv') && { label: tv ? 'Fancy the telly?' : 'Want the telly round?', v: 'tv' },
      !at('reading') && { label: book ? 'Fancy a read?' : 'Would you like a book?', v: 'book' },
      !S.illCuddle && { label: 'Up for a cuddle?', v: 'cuddle' },
      { label: 'Let me feel your forehead', v: 'feel' },
      r.mending && !r.up && { label: 'Up to the sofa?', v: 'up' },
      r.want && { label: 'Anything you want?', v: 'want' },
      { label: 'Rest up', v: 'bye' }].filter(Boolean));
    // (at the telly or a book: you'd like to join them, and they'd love that)
    if (o.v === 'join') { await D.line({ who: 'you', text: you(busy === 'tv' ? 'illAsk_joinTv' : 'illAsk_joinRead'), react: 'soft' }); return await howLong(D, busy, true, false, 'illJoined_' + busy); }
    if (o.v === 'feel') return await illFeelFlow(D);
    if (o.v === 'up') { await D.line({ who: 'you', text: you('illAsk_up'), react: 'soft' }); return await illUpFlow(D); }
    if (o.v === 'bye') { await D.line({ who: 'you', text: you('illAsk_bye'), react: 'soft' }); return; }
    if (o.v === 'cuddle') { await D.line({ who: 'you', text: you('illAsk_cuddle'), react: 'soft' }); next = illCuddle; return; }
    if (o.v === 'tv' && tv) { next = () => suggestTalk('tv', { alone: true, ask: you('illAsk_tv') }); return; }
    if (o.v === 'book' && book) { next = () => suggestTalk('reading', { alone: true, book: S.room.book.slot, ask: you('illAsk_read') }); return; }
    if (o.v === 'tv') { await D.line({ who: 'you', text: you('illAsk_tvMove'), react: 'soft' }); return await illOffer(D, 'tv'); }
    if (o.v === 'book') { await D.line({ who: 'you', text: you('illAsk_book'), react: 'soft' }); return await illOffer(D, 'book'); }
    next = await illWantFlow(D);
  } finally { D.close(); save(); refresh(); }
  if (next) await next();
}
// (the telly brought round, or a book fetched, asked if they'd like it: as good as asked for. Grounded, they remind you: over, held over
// till they're better, or leave it, which they take)
async function illOffer(D, what) {
  const tv = what === 'tv', grounded = tv && World.status(S).grounded;
  await D.line({ who: 'sub', text: say(grounded ? 'illOffer_grounded' : 'illOffer_yes'), expr: grounded ? 'wistful' : 'happy' }, grounded ? 'choices' : undefined);
  let grounding;
  if (grounded) {
    const c = await D.choose([{ label: 'Not any more', v: 'lift' }, { label: 'Not today', v: 'pause' }, { label: 'Best leave it', v: 'leave' }], null,
      pn('Not any more ends {their} grounding. Not today holds what’s left of it till {theyre} better.'));
    if (c.v === 'leave') {
      await D.line({ who: 'you', text: you('illNo_grounded'), react: 'sad' });
      const n = World.illHelp(S, 'tv', Clock.now(), { no: true }); save(); refresh();
      if (n.ok && n.text) await D.line({ who: 'sub', text: n.text, expr: 'sad' });
      toast('Disappointed, but {they} take{s} it: no grudge.', 3200); return;
    }
    grounding = c.v; await D.line({ who: 'you', text: you(grounding === 'lift' ? 'illLift' : 'illPause'), react: 'tender' });
  }
  const book = tv ? undefined : await pickBook(D);
  if (!grounded) await D.line({ who: 'you', text: you(tv ? 'illTv_move' : 'illBook_bring'), react: 'happy' });
  const r = World.illHelp(S, what, Clock.now(), { book, grounding, offered: true }); save(); refresh();
  if (!r.ok) return toast(REFUSED[r.reason] || 'Not now.');
  Sound.play('care'); room.emote('e_heart', 2.4, tv ? 'Grateful you brought the telly round.' : 'Grateful for the book.');
  await D.line({ who: 'sub', text: r.text, expr: grounding ? 'tender' : 'happy' });
  toast(pn((tv ? 'The telly’s at the foot of the bed now, facing {them}.' : `${cap(World.BOOKS[book])}, by the bed.`) + groundingToast(r) + (r.nursed ? ' That’s looking after {them}, too.' : '')), 3800);
  await illJoin(D, r);
}
// (anything they'd like: what they say, and what you do about it. → what's next, once this talk's closed)
async function illWantFlow(D) {
  await D.line({ who: 'you', text: you('illAsk_want'), react: 'soft' });
  const w = World.illWant(S, Clock.now()); save(); refresh();
  if (!w.ok) return void toast(REFUSED[w.reason] || 'Not now.');
  const ask = w.what !== 'you';
  await D.line({ who: 'sub', text: w.text, expr: w.what === 'you' ? 'tender' : 'shy' }, ask ? 'choices' : undefined);
  if (w.what === 'you') { await D.line({ who: 'you', text: you('illYou'), react: 'tender' }); return null; }
  if (w.what === 'cream') {
    const c = await D.choose([{ label: 'Now', v: 'now' }, { label: 'Soon, I promise', v: 'soon' }]);
    await D.line({ who: 'you', text: you(c.v === 'now' ? 'illCream_now' : 'illCream_soon'), react: 'tender' });
    if (c.v === 'now') return bedCream;
    const s2 = World.creamSoon(S, Clock.now()); save(); refresh();
    if (s2.ok) toast(`Cream, soon: it’s in the bottom row, where Correct would be. Within ${Math.round(World.CREAM_SOON / World.HOUR)} hours, or {theyll} think you forgot.`, 3800);
    return null;
  }
  const LABEL = { soup: 'Soup it is', book: 'I’ll get you one', tv: 'I’ll bring it round', cuddle: 'Come here', drink: 'Coming up' };
  const c = await D.choose([{ label: LABEL[w.what], v: true }, { label: 'In a bit', v: false }]);
  if (!c.v) { await D.line({ who: 'you', text: 'In a bit. I won’t forget.', react: 'soft' }); return null; }
  if (w.what === 'soup') { await D.line({ who: 'you', text: you('illSoup_now'), react: 'soft' }); return () => doCare('meal', 'soup'); }
  if (w.what === 'cuddle') return illCuddle;
  if (w.what === 'drink') { await illDrinkFlow(D); return null; }
  await illOffer(D, w.what);
  return null;
}
// (a hot drink, lemon and honey, brought: the mug's left on the bedside table, to clear once it's drunk)
async function illDrinkFlow(D) {
  await D.line({ who: 'you', text: you('illDrink_make'), react: 'soft' });
  const r = World.illDrink(S, Clock.now()); save(); refresh();
  if (!r.ok) return void toast(pn(REFUSED[r.reason] || 'Not now.'));
  Sound.play('care'); room.emote('e_heart', 2.2, 'Warming {their} hands on the mug.');
  await D.line({ who: 'sub', text: r.text, expr: 'happy' });
  toast(pn(`A hot lemon and honey, on the ${S.ill && S.ill.up ? 'side' : 'bedside table'}.${r.nursed ? ' That’s looking after {them}, too.' : ''}`), 3200);
}
// (their forehead, felt: how hot they are says roughly how long they've got of it)
async function illFeelFlow(D) {
  await D.line({ who: 'you', text: you('illAsk_feel'), react: 'tender' });
  const r = World.illFeel(S, Clock.now()); save(); refresh();
  if (!r.ok) return void toast(pn(REFUSED[r.reason] || 'Not now.'));
  await D.line({ who: 'sub', text: r.text, expr: r.band === 'hot' ? 'sad' : r.band === 'nearly' ? 'happy' : 'tender' });
  await D.line({ who: 'you', text: you('illFeel_' + r.band), react: 'soft' });
}
// On the mend (World.illUp): up to the sofa with a blanket, offered, or asked for (yes, or a bit longer in bed). Too soon, they're not up to it.
async function illUpFlow(D) {
  const r = World.illUp(S, Clock.now()); save(); refresh();
  if (!r.ok) { if (r.text) await D.line({ who: 'sub', text: r.text, expr: 'sad' }); else toast(pn(REFUSED[r.reason] || 'Not now.')); return; }
  Sound.play('care'); room.emote('e_sparkle', 2.4, 'Up at last, to the sofa.');
  await D.line({ who: 'sub', text: r.text, expr: 'happy' });
  toast(pn(`Up on the sofa with a blanket, on the mend.${r.tvBack ? ' The telly’s back on its unit.' : ''}${r.nursed ? ' That’s looking after {them}, too.' : ''}`), 3600);
}
async function illUpAsked(p) {
  const D = talker();
  try {
    await D.line({ who: 'sub', text: p.text, expr: 'shy' }, 'choices');
    const c = await D.choose([{ label: 'Up you get', v: true }, { label: 'A bit longer in bed', v: false }]);
    if (c.v) { await D.line({ who: 'you', text: you('illUp_yes'), react: 'happy' }); return await illUpFlow(D); }
    await D.line({ who: 'you', text: you('illUp_no'), react: 'soft' });
    const r = World.illUp(S, Clock.now(), { no: true }); save(); refresh();
    if (r.ok && r.text) await D.line({ who: 'sub', text: r.text, expr: 'pout' });
  } finally { D.close(); save(); refresh(); }
}
// The cream, poorly: on their front on the bed, the duvet turned back to their knees, and their underwear down (there's nothing else on).
// From the talk, or the Cream button, said you'd bring it soon.
async function bedCream() {
  if (!S.ill) return;
  const rep2 = World.marksReport(S, Clock.now());
  const res = await MarksCheck.open({ look: S.sub.look, body: S.sub.body, hideMarks: !prefs.marks, marks: Object.assign({}, S.marks), caption: marksCaption(rep2), said: say('illCream_lie'),
    expr: 'shy', cream: true, position: 'bed', voice: { sub: k => say(k), you: k => you(k) }, scale: roomK });
  if (res.salved) {
    const s2 = World.salve(S, Clock.now(), {});
    if (s2.ok) { bubble(s2.text, 'tender'); toast((s2.owed ? 'As you said you would. ' : '') + 'That’ll ease lying on it for a few hours, and help {them} heal.' + (S.ill ? ' Looking after {them}, too.' : ''), 3600); }
  }
  save(); refresh();
}
// Tidied for them, quietly (World.clearUp): the used tissues, poorly or after; the mess and the washing-up, poorly. Nothing said; they'll
// notice.
const TIDIED = { tissues: () => (S.ill ? 'You gather up the used tissues and take them away, and leave the box where {they} can reach it.' : 'You clear away the last of the used tissues.'),
  mess: () => 'You tidy round quietly while {theyre} in bed.', dishes: () => 'You do the washing-up while {theyre} in bed.',
  telly: () => 'You switch the telly off quietly, and let {them} sleep.', mug: () => 'You take the empty mug away and wash it up.' };
function quietTidy(what, known) {
  const r = World.clearUp(S, what, Clock.now());
  if (!r.ok) { if (!known) toast(r.reason === 'drinking' ? '{Theyre} still drinking it.' : { tissues: 'Nothing to clear yet.', mess: 'The room’s tidy.', dishes: 'The sink’s empty.' }[what] || 'Not now.'); return; }
  Sound.play('done'); toast(pn(TIDIED[what]()), 3200); save(); refresh();
}
// Their drawing, shown you: one they've brought you, proud of it; one on the go; or one finished and not shown you yet, shy of it. What they
// say is from the drawing itself, and it's held up for you to see. Finished: praise it, thank them for it, or put it on the fridge (full,
// which comes down); on the go, praise it so far. Or not now.
function drawingCard(d, progress) {
  const box = el('div', 'note panel pic'), cv = el('canvas');
  Drawing.paint(cv, d, { progress }); box.appendChild(cv);
  box.appendChild(el('small', null, progress == null ? cap(World.DRAW[d.subject].thing) + '.' : progress < 1 ? 'Not finished yet.' : 'Done, but for the finishing touches.'));
  return box;
}
// (at the end of time together drawing: held up for you, however far it's got. At it on their own: you can sit with them.)
async function drawingFlow(o) {
  const withYou = !!(o && o.withYou), sh = World.drawingToShow(S, o && o.id); if (!sh) return;
  const { d, mode } = sh, fills = { subject: World.DRAW[d.subject].thing, part: d.part };
  const D = talker();
  try {
    const said = withYou ? say({ proud: 'drawing_doneWithYou', wip: 'drawing_wipWithYou', shy: 'drawing_showShy' }[mode], { fills })
      : sh.text || say({ proud: 'drawing_show', wip: 'drawing_wip', shy: 'drawing_showShy' }[mode], { fills });
    await D.line({ who: 'sub', text: said, expr: mode === 'proud' ? 'happy' : 'shy' }, 'choices');
    const card = drawingCard(d, mode === 'wip' ? sh.progress : null);
    const alone = mode === 'wip' && !withYou && !S.focus && S.pastime && S.pastime.what === 'drawing';
    const opts = mode === 'wip' ? [{ label: 'Praise it so far', v: 'praise' }].concat(alone ? [{ label: `Sit with ${pr().them} while ${pr().they} draw${pr().s}`, v: 'join' }] : []).concat([{ label: 'Not now', v: 'later' }])
      : [{ label: 'Praise it', v: 'praise' }, { label: `Thank ${pr().them} for it`, v: 'thanks' }, { label: 'Put it on the fridge', v: 'fridge' }, { label: 'Not now', v: 'later' }];
    const o = await D.choose(opts, null, card);
    if (o.v === 'join') { D.close(); return await suggestTalk('drawing', { join: true }); }
    let replace = null;
    if (o.v === 'fridge' && World.art(S).fridge.length >= World.FRIDGE) {
      const up = World.art(S).fridge.slice().sort((a, b) => a.up - b.up);
      const c = await D.choose(up.map((x, i) => ({ label: `Take down ${World.DRAW[x.subject].thing}, up ${Memory.ago(Clock.now() - x.up)}${i === 0 ? ' (the oldest)' : ''}`, v: x.id }))
        .concat([{ label: 'Leave the fridge as it is', v: null }]), null, 'The fridge is full: four drawings. Which comes down?');
      if (!c.v) { o.v = 'praise'; } else replace = c.v;
    }
    if (o.v !== 'later') await D.line({ who: 'you', text: { praise: mode === 'wip' ? 'That’s coming on really well.' : 'That’s really good. I mean it.', thanks: 'Thank you. I love it.', fridge: 'This is going on the fridge.' }[o.v], react: 'shy' });
    const r = World.drawingShown(S, d.id, o.v, Clock.now(), { replace });
    if (!r.ok) { if (r.reason) toast(REFUSED[r.reason] || 'Not now.'); return; }
    await D.line({ who: 'sub', text: r.text, expr: o.v === 'later' ? 'pout' : 'happy' });
    if (o.v === 'later') return;
    Sound.play('care'); room.emote('e_heart', 2, o.v === 'fridge' ? `${cap(pr().their)} drawing’s on the fridge.` : `Proud of ${pr().their} drawing.`);
    if (r.down) toast(`${cap(World.DRAW[r.down].thing)} comes down, and goes in the drawer with the rest.`, 3000);
  } finally { D.close(); save(); refresh(); }
}
// The calendar on the fridge: their week, each house rule kept or broken, up and to bed on time; only what you know of. In the room, five rows
// of dots (those with most on them); tapped, the week in full, and the weeks before.
function calView() {
  const c = World.calendar(S, 0);
  const rows = c.rows.map(r => c.cells[r.key]).map((cells, i) => ({ cells, n: cells.filter(Boolean).length, i }));
  const top = rows.filter(r => r.n).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 5).sort((a, b) => a.i - b.i).map(r => r.cells);
  return { rows: top, today: c.days.indexOf(c.today) };
}
const CAL_SAY = { kept: 'kept', late: 'late', broken: 'broken', slid: 'let slide', owed: 'a spanking owed', owned: 'owned up to', dealt: 'dealt with', excused: 'let go', ill: 'poorly' };
const CAL_GLYPH = { kept: '✓', late: 'L', broken: '✗', slid: '↓', owed: '…', owned: '!', dealt: '●', excused: '~', ill: '+' };
function calendarSheet(week) {
  week = week || 0;
  const c = World.calendar(S, week), DN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const sh = sheet(week === 0 ? `${cap(pr().their)} week` : week === -1 ? 'Last week' : `${-week} weeks ago`, body => {
    const d0 = new Date(c.from * 86400000);
    body.appendChild(el('p', 'small', `Week of ${d0.toLocaleDateString(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' })}. Only what you know of: what you haven’t found doesn’t show.`));
    const t = el('table', 'cal'), head = el('tr');
    head.appendChild(el('th'));
    c.days.forEach((d, i) => { const th = el('th', d === c.today ? 'today' : null, DN[i]); head.appendChild(th); });
    t.appendChild(head);
    const tally = {};
    for (const r of c.rows) {
      const tr = el('tr'); tr.appendChild(el('th', 'row', r.label));
      c.cells[r.key].forEach((m, i) => {
        const td = el('td', (m ? 'm-' + m : '') + (c.days[i] === c.today ? ' today' : ''), m ? CAL_GLYPH[m] : c.days[i] > c.today ? '' : '·');
        if (m) { td.title = CAL_SAY[m]; td.setAttribute('aria-label', `${DN[i]}: ${CAL_SAY[m]}`); tally[m] = (tally[m] || 0) + 1; }
        tr.appendChild(td);
      });
      t.appendChild(tr);
    }
    const wrap = el('div', 'calwrap'); wrap.appendChild(t); body.appendChild(wrap);
    const good = (tally.kept || 0), bad = (tally.broken || 0) + (tally.slid || 0) + (tally.late || 0) + (tally.owned || 0) + (tally.owed || 0) + (tally.dealt || 0) + (tally.excused || 0);
    body.appendChild(el('p', null, !good && !bad ? 'Nothing marked yet this week.' : bad === 0 ? `${good} kept, nothing broken. A good week so far.` : `${good} kept, ${bad} not${tally.broken ? `, ${tally.broken} still to answer for` : ''}.`));
    const key = el('div', 'calkey');
    for (const m of World.CAL_MARKS) { const k = el('span'); k.appendChild(el('b', 'm-' + m, CAL_GLYPH[m])); k.appendChild(document.createTextNode(' ' + CAL_SAY[m])); key.appendChild(k); }
    body.appendChild(key);
    // (the review, waiting: look it over together; or mid-week, a pattern: talk about it, or maintenance now)
    if (week === 0 && S.pending.some(p => p.kind === 'review')) body.appendChild(btn('Look over the week together', 'wide primary', () => { sh.close(); flow(reviewFlow); }));
    else if (week === 0) {
      const pat = World.weekPattern(S, Clock.now());
      if (pat) {
        body.appendChild(el('p', null, pat.label ? `“${pat.label}”: that’s a pattern this week.` : 'Several things left unanswered in two days: that’s a pattern.'));
        const row = el('div', 'row');
        row.appendChild(btn('Talk about it', '', () => { sh.close(); flow(() => weekFlow('talk')); }));
        if (S.sub.limits.consequences.includes('spanking')) row.appendChild(btn('Maintenance, now', '', () => { sh.close(); flow(() => weekFlow('maintenance')); }));
        body.appendChild(row);
        body.appendChild(el('p', 'small', 'Maintenance now counts as the week’s: it answers for what’s open, and the review won’t ask for it again.'));
      }
    }
    const nav = el('div', 'row');
    if (week > -11) nav.appendChild(btn('‹ Week before', 'small', () => { sh.close(); calendarSheet(week - 1); }));
    if (week < 0) nav.appendChild(btn('Week after ›', 'small', () => { sh.close(); calendarSheet(week + 1); }));
    body.appendChild(nav);
  });
}
// The review: they ask how the week was; you look it over together. What's offered goes by how it went (World.reviewOpen); maintenance from
// here is as firm as the week calls for, and answers for what was left open.
const REVIEW_OPT = { praise: 'Praise {them}', treat: 'Praise, and a treat', nod: 'A nod: good week', talk: 'Talk it over', maintenance: 'Maintenance', leave: 'Leave it there' };
const GRADE_SAY = { good: 'A good week', mixed: 'A mixed week', poor: 'A poor week' };
async function reviewFlow() {
  const r = World.reviewOpen(S, Clock.now()); save(); refresh();
  if (!r.ok) return toast('Nothing to look over just now.');
  const R = r.report, D = talker();
  let o;
  try {
    await D.line({ who: 'sub', text: r.text, expr: R.grade === 'good' ? 'happy' : r.expect ? 'shy' : R.grade === 'poor' ? 'sad' : 'shy' });
    const sum = `${GRADE_SAY[R.grade]}: ${R.kept} kept${R.unanswered ? `, ${R.unanswered} left unanswered` : ''}${R.worst.length ? `. Most missed: ${R.worst.join(', ').toLowerCase()}` : ''}.`;
    toast(sum + (r.answered ? ' Maintenance was given midweek.' : ''), 4200);
    o = await D.choose(r.opts.map(v => ({ label: pn(REVIEW_OPT[v]), v })));
    const a = World.reviewAnswer(S, o.v, Clock.now()); save(); refresh();
    if (a.maintenance) { await D.line({ who: 'you', text: a.say, react: 'shy' }); }
    else {
      await D.line({ who: 'you', text: a.say, react: o.v === 'leave' ? 'shy' : 'happy' });
      await D.line({ who: 'sub', text: a.text, expr: ['praise', 'treat', 'nod'].includes(o.v) ? 'happy' : 'shy' });
      if (o.v === 'praise' || o.v === 'treat') { Sound.play('care'); room.emote('e_sparkle', 2.2, 'Proud of {their} week.'); }
    }
  } finally { D.close(); }
  if (o && o.v === 'maintenance') await maintenanceFlow({ review: true });
}
async function weekFlow(how) {
  const r = World.weekTalk(S, how, Clock.now()); save(); refresh();
  if (!r.ok) return toast(r.reason === 'terms' ? 'A spanking isn’t in {their} terms.' : 'Nothing to talk about just now.');
  const D = talker();
  try {
    await D.line({ who: 'you', text: r.say, react: 'shy' });
    if (!r.maintenance) await D.line({ who: 'sub', text: r.text, expr: 'shy' });
  } finally { D.close(); }
  if (r.maintenance) await maintenanceFlow({ review: true });
}
// (the fridge, tapped: their drawings on it, each with when it went up; one can come down)
function fridgeSheet() {
  const F = World.art(S).fridge;
  sheet('The fridge', (body, sh) => {
    if (!F.length) { body.appendChild(el('p', null, `Nothing on it yet. When ${name()} shows you a drawing, it could go up here: four at a time.`)); return; }
    const grid = el('div', 'fridge');
    for (const d of F) {
      const cell = el('div', 'panel pic'), cv = el('canvas'); Drawing.paint(cv, d); cell.appendChild(cv);
      cell.appendChild(el('small', null, `${cap(World.DRAW[d.subject].thing)}, up ${Memory.ago(Clock.now() - d.up)}.`));
      cell.appendChild(btn('Take it down', 'small', () => { World.fridgeDown(S, d.id); save(); sh.close(); refresh(); toast('Taken down, and put in the drawer with the rest.'); }));
      grid.appendChild(cell);
    }
    body.appendChild(grid);
  });
}
// Asked to join them: yes, and it's a game with you, of what they were at, where it is (their own time gives way to it): at the telly or a
// game, time together for as long as you choose (the focus timer); or not now.
const JOIN = { cards: 'cards', games: 'video games', puzzle: 'a puzzle', tv: 'a film' };
// Snap, at the table with you (js/ui/snap.js): asked, they can say no (low, or sulking), and that isn't naughty. Then the game; then what
// they say about it, and a cheat: in fun, owned up to or caught, it's bratting in fun to answer, now or later; in earnest and caught, it's
// on the list. Left mid-game (the app closed a while), it's ended where it was.
const SNAP_FACE = { snap_gloat: 'smug', snap_won: 'happy', snap_sore: 'pout', snap_lost: 'happy', snap_draw: 'happy', snap_runWon: 'smug', snap_runLost: 'pout', snap_letWin: 'shy', snap_caughtMean: 'defiant' };
async function snapFlow(o) {
  const r = World.snapStart(S, Clock.now(), o || {});
  if (!r.ok) {
    if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : r.reason === 'mood' ? 'sad' : 'pout'); else toast(REFUSED[r.reason] || 'Not now.');
    if (r.reason === 'mood') toast(r.sit ? `${cap(theyre())} not up to a game. ${cap(pr().they)}’d like you near.` : `${cap(theyre())} not up to a game just now. That isn’t naughty.`, 3200);
    save(); refresh(); return;
  }
  room.act('play', null, PLAY_AT.cards); bubble(r.text, 'happy'); save(); refresh();
  const res = await SnapView.open({ game: r.game, look: S.sub.look, body: S.sub.body, name: name(), say: k => say(k), progress: x => { World.snapProgress(S, x); save(); } });
  const out = World.snapEnd(S, res, Clock.now()); save(); refresh();
  if (!out) return;
  if (out.finished) toast(out.winner === 'you' ? `You won, ${out.you} cards to ${out.them}.` : out.winner === 'them' ? `${name()} won, ${out.them} cards to ${out.you}.` : `A draw: ${out.you} cards each.`, 2600);
  else toast(`You stopped the game there. Half a game with you is still something.`, 2600);
  const p = out.brat && S.pending.find(x => x.id === out.brat);
  if (!out.lines.length && !p) return;
  const D = talker();
  try {
    for (const l of out.lines) await D.line({ who: 'sub', text: l.text, expr: SNAP_FACE[l.key] || 'happy' });
    if (p) { await D.line({ who: 'sub', text: p.text, expr: 'smug' }, 'choices'); await answerBrat(D, p); }
    if (out.mean) toast('That’s a rule broken: play fair. It’s on the list to answer for.', 3200);
  } finally { D.close(); save(); refresh(); }
}
// The jigsaw, at the table with you (js/ui/puzzle.js): asked, as Snap. Then the game; then the picture. A piece hidden and caught: in fun,
// cheek to answer, now or later; in earnest, on the list. Hidden and not caught, there's a gap at the end: you say it must be lost, and
// they own up, or play dumb; played dumb, you ask to see their hands (there it is: and in earnest, that was a lie too), or let it go (it
// turns up later, down the side of the sofa).
const PUZZLE_FACE = { puzzle_done: 'happy', puzzle_caughtMean: 'defiant' };
function puzzleCard(picture, gap, label) {
  const box = el('div', 'note panel pic jigsaw'); box.appendChild(PuzzleView.picture(picture, { gap }));
  box.appendChild(el('small', null, label)); return box;
}
async function puzzleFlow(o) {
  const r = World.puzzleStart(S, Clock.now(), o || {});
  if (!r.ok) {
    if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : r.reason === 'mood' ? 'sad' : 'pout'); else toast(REFUSED[r.reason] || 'Not now.');
    if (r.reason === 'mood') toast(r.sit ? `${cap(theyre())} not up to a jigsaw. ${cap(pr().they)}’d like you near.` : `${cap(theyre())} not up to a jigsaw just now. That isn’t naughty.`, 3200);
    save(); refresh(); return;
  }
  room.act('play', null, PLAY_AT['a puzzle']); bubble(r.text, 'happy'); save(); refresh();
  const res = await PuzzleView.open({ game: r.game, look: S.sub.look, body: S.sub.body, name: name(), say: k => say(k), progress: x => { World.puzzleProgress(S, x); save(); } });
  const out = World.puzzleEnd(S, res, Clock.now()); save(); refresh();
  if (!out) return;
  if (!out.finished) toast(`You stopped there, ${res.placed} pieces of ${res.total} in. Half a jigsaw with you is still something.`, 2600);
  const p = out.brat && S.pending.find(x => x.id === out.brat), G = out.gap;
  if (!out.lines.length && !p && !G) return;
  const D = talker(), whole = puzzleCard(out.picture, null, cap(World.PUZZLE_PICS[out.picture] || 'the picture') + ', done.');
  try {
    for (const l of out.lines) await D.line({ who: 'sub', text: l.text, expr: PUZZLE_FACE[l.key] || 'happy' });
    if (out.mean && !G) toast('That’s a rule broken: play fair. It’s on the list to answer for.', 3200);
    if (G) {
      await D.line({ who: 'you', text: 'There’s a piece missing. It must be lost.', react: 'soft' });
      // (owned up: in fun, a ta-da, and in it goes; in earnest, put down on the table)
      if (G.own && p) { await D.line({ who: 'sub', text: p.text, expr: 'smug' }, 'choices'); return await answerBrat(D, p, whole); }
      if (G.own) { await D.line({ who: 'sub', text: G.text, expr: 'pout' }); toast('That’s a rule broken: play fair. It’s on the list to answer for.', 3200); return; }
      await D.line({ who: 'sub', text: G.text, expr: res.mode === 'playful' ? 'smug' : 'neutral' }, 'choices');
      const c = await D.choose([{ label: 'Show me your hands', v: 'hands' }, { label: 'Never mind, it’ll turn up', v: 'let' }], null, puzzleCard(out.picture, G.piece, 'One piece missing.'));
      const g = World.puzzleGap(S, c.v, Clock.now()); save(); refresh(); if (!g) return;
      if (c.v === 'hands') {
        await D.line({ who: 'you', text: 'Show me your hands.', react: 'soft' });
        const q = g.brat && S.pending.find(x => x.id === g.brat);
        if (q) { await D.line({ who: 'sub', text: q.text, expr: 'shy' }, 'choices'); return await answerBrat(D, q, whole); }
        await D.line({ who: 'sub', text: g.text, expr: 'sulk' });
        toast('Play fair, broken; and playing dumb was a lie as well. Both are on the list.', 3400);
        return;
      }
      await D.line({ who: 'sub', text: g.text, expr: res.mode === 'playful' ? 'pout' : 'neutral' });
      return;
    }
    if (p) { await D.line({ who: 'sub', text: p.text, expr: 'smug' }, 'choices'); await answerBrat(D, p); }
  } finally { D.close(); save(); refresh(); }
}
// The race game, on the rug with you (js/ui/race.js): asked, as Snap. Then the rules, yours to choose (they may ask for house rules; they
// may ask to keep it plain, and that's not naughty). Then the game; then what they say, and a miscount as Snap's cheating; then settling
// up: their swats, as play, their colours all through (warmed up across your knee, then what's owed, and they count), or let off; yours,
// paid or not. Sour, and they pay with attitude; call it, and it's a real correction there and then, aftercare and all.
const RACE_FACE = { race_won: 'happy', race_gloat: 'smug', race_lost: 'happy', race_sore: 'pout', race_caughtMean: 'defiant', race_againWon: 'smug', race_againLost: 'pout', race_againDecider: 'smug' };
const PRAISE_SAID = ['You’re clever, you know that?', 'I like the way you laugh.', 'You make the evenings better.'];
function forfeitVoice(n, sour, warm) {
  const ctx = World.ctx(S, { rng: uiRng }), base = Lines.voice(ctx), K = sour ? { start: 'race_swatStartSour', end: 'race_swatEndSour' } : { start: 'race_swatStart', end: 'race_swatEnd' };
  return { react: k => (K[k] ? Lines.say(K[k], ctx) : String(k).startsWith('light_') || ['word', 'soothe', 'salve_cool'].includes(k) ? base.react(k) : null),
    you: k => (String(k).startsWith('place') ? (warm ? `A warm-up first. Then ${RaceView.NUM[n] || String(n)}, and you count them.` : `Forfeits are forfeits. ${cap(RaceView.NUM[n] || String(n))}, and count them.`) : base.you(k)) };
}
async function raceFlow(o) {
  const r = World.raceStart(S, Clock.now(), o || {});
  if (!r.ok) {
    if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : r.reason === 'mood' ? 'sad' : 'pout'); else toast(REFUSED[r.reason] || 'Not now.');
    if (r.reason === 'mood') toast(r.sit ? `${cap(theyre())} not up to a game. ${cap(pr().they)}’d like you near.` : `${cap(theyre())} not up to a game just now. That isn’t naughty.`, 3200);
    save(); refresh(); return;
  }
  room.act('play', null, PLAY_AT['a board game']); save(); refresh();
  let D = talker(), rules = 'plain', stake = 1, cuddleNext = false;
  try {
    await D.line({ who: 'sub', text: r.text, expr: r.sour ? 'pout' : r.ask ? 'smug' : 'happy' }, 'choices');
    const note = (r.game.swats ? 'House rules: forfeit squares. {Their} swats are paid after, over your knee, as play; {their} word stops it, as ever.' : 'House rules: forfeit squares. {Their} terms don’t include a spanking, so there are no swats among {them}.')
      + (r.game.corner ? ' Corner time drawn is after that, as play too.' : '');
    const house = { label: 'House rules', v: 'house' }, plain = { label: 'Plain rules', v: 'plain' };
    const c = await D.choose(r.ask ? [house, plain] : [plain, house], null, note);
    const x = World.raceRules(S, c.v, Clock.now()); rules = x.rules; save();
    await D.line({ who: 'sub', text: x.text, expr: x.declined ? 'shy' : x.rules === 'house' ? 'smug' : r.ask ? 'pout' : 'happy' });
    if (x.declined) toast('{Theyd} rather keep it plain today. That isn’t naughty: it’s {them} telling you how {they} {is}.', 3600);
    // (house rules: the stake, the swats and kisses cards once, twice or three times over)
    if (x.rules === 'house' && (r.game.swats || r.game.kisses)) {
      const what = [r.game.swats ? '{their} swats' : null, r.game.kisses ? 'your kisses' : null].filter(Boolean).join(' and ');
      const k = await D.choose([{ label: 'As the die says', v: 1 }, { label: 'Double', v: 2 }, { label: 'Treble', v: 3 }], null, `The stake: ${what}, as the cards say, double or treble.`);
      await D.line({ who: 'you', text: { 1: 'As the die says.', 2: 'Double stakes.', 3: 'Treble stakes.' }[k.v], react: 'happy' });
      const st = World.raceStake(S, k.v, Clock.now()); stake = st.stake; save();
      await D.line({ who: 'sub', text: st.text, expr: st.sour ? 'pout' : st.stake > 1 ? 'smug' : 'happy' });
    }
  } finally { D.close(); }
  // (the game; then another, if one of you asks and the other's up for it: the same rules, and what's owed so far comes too, settled after the last)
  let game = Object.assign({}, r.game, { rules, stake }), out;
  for (;;) {
    const res = await RaceView.open({ game, look: S.sub.look, body: S.sub.body, name: name(), say: k => say(k), progress: x => { World.raceProgress(S, x); save(); } });
    out = World.raceEnd(S, res, Clock.now()); save(); refresh();
    if (!out) return;
    const sr = out.series && out.series.games > 1 ? ` Games: you ${out.series.you}, ${name()} ${out.series.them}.` : '';
    if (out.finished) toast((out.winner === 'you' ? 'You won the race.' : `${name()} won the race.`) + sr, 2600);
    else toast('You stopped the game there. Half a game with you is still something.', 2600);
    const p = out.brat && S.pending.find(x => x.id === out.brat);
    D = talker();
    let next = null;
    try {
      for (const l of out.lines) await D.line({ who: 'sub', text: l.text, expr: RACE_FACE[l.key] || 'happy' }, out.canAgain && l === out.lines[out.lines.length - 1] && !p ? 'choices' : undefined);
      if (p) { await D.line({ who: 'sub', text: p.text, expr: 'smug' }, 'choices'); await answerBrat(D, p); }
      if (out.mean) toast('That’s a rule broken: play fair. It’s on the list to answer for.', 3200);
      if (out.canAgain) next = await raceAgainChoice(D, out);
    } catch (e) { D.close(); throw e; }
    if (!next) break;
    D.close(); game = next.game; room.act('play', null, PLAY_AT['a board game']); save(); refresh();
  }
  try {
    const O = World.raceOwed(S); if (!O) return;
    const hadSwats = O.swats > 0;
    // (settling up: theirs first)
    if (O.swats > 0) {
      // (how it's paid: bare, an implement, over the arm of the sofa, as the forfeits said)
      const n = O.swats, words = RaceView.NUM[n] || String(n), impl = O.implement && Sub.allows(S.sub, 'spanking', O.implement) ? O.implement : 'hand', arm = World.positionFor(impl, O.arm ? 'arm' : null) === 'arm';
      const how = [O.bare ? 'bare' : null, impl !== 'hand' ? `with ${Sub.IMPL_NAME[impl]}` : null, arm ? 'over the arm of the sofa' : null].filter(Boolean).join(', ');
      await D.line({ who: 'you', text: `Settling up. That’s ${words} swats you owe me${how ? ', ' + how : ''}.`, react: 'shy' });
      await D.line({ who: 'sub', text: say(impl !== 'hand' ? 'race_oweImpl' : O.bare ? 'race_oweBare' : 'race_owe'), expr: 'shy' }, 'choices');
      const c = await D.choose([{ label: 'Over my knee, then', v: 'swats' }, { label: 'I’ll let you off', v: 'letOff' }], null,
        `A warm-up across your knee first, as long as you like; then ${words} swats, one at a time ${impl === 'hand' ? 'with the hand' : `with ${Sub.IMPL_NAME[impl]}`}${O.bare ? ', bare' : ''}${arm ? ', over the arm of the sofa' : ''}, and {they} count{s} them. As play, with {their} colours: nothing on the list.`);
      if (c.v === 'letOff') { const l = World.raceSettle(S, 'letOff', Clock.now()); save(); await D.line({ who: 'you', text: 'Go on. I’ll let you off.', react: 'happy' }); if (l && l.text) await D.line({ who: 'sub', text: l.text, expr: 'smug' }); }
      else {
        const sc = World.raceSettle(S, 'swats', Clock.now()); save();
        if (sc && sc.ok) {
          D.close();
          // (as play, their colours all through: warmed up first, across your knee, then what's owed, settled when you say (bare, up and
          // over the arm, the implement in your hand, as it was owed), and they count; then as it comes, till you end it)
          const sres = await Spank.open(spankAt(sc, { voice: forfeitVoice(sc.n, sc.attitude > 0, true), lights: true, covers: false, say: sayF, attitude: sc.attitude,
            set: { n: sc.n, implement: sc.implement, position: sc.position, bare: !!sc.bare, label: 'Forfeit', button: 'Settle what’s owed', owed: owedSaid(O, how), say: sayF, pre: 'race_', attitude: sc.attitude, more: sc.more },
            real: Object.assign(realVoice(), { called: () => say('race_called'), reply: () => say('race_attitude') }) }));
          const sw = World.raceSwatted(S, sres, Clock.now()); save(); refresh();
          D = talker();
          if (sw && sw.called) {
            // (their attitude, called: play no more. A real correction there and then, settled as one, and nothing more's owed)
            D.close();
            const R = S.rules.find(x => x.id === sw.rule) || Rules.BUILT_IN[sw.rule];
            toast(`That’s attitude, not a forfeit: “${R ? Rules.label(R) : 'a rule'}”, broken. Dealt with there and then, as a real correction.`, 4200);
            await correctedFlow(sw, sres); return;
          } else if (sw && sw.word) { toast('{They} used {their} word. It stopped, as it always will. Nothing more is owed.', 4200); await D.line({ who: 'you', text: 'All right. It’s stopped. Come here.', react: 'soft' }); }
          else if (sw) {
            await D.line({ who: 'you', text: 'All right?', react: 'soft' });
            await D.line({ who: 'sub', text: sw.text, expr: sw.tooHard ? 'hurt' : sw.more ? 'smug' : sw.unnoticed || sw.sour ? 'pout' : 'shy' });
            if (sw.tooHard) toast('{They} called red: that was more than a forfeit. Yellow’s the time to ease off, so it doesn’t get there.', 4200);
            else if (sw.unnoticed) toast('{They} missed a count, and you let it go: {they} wanted one more.', 3200);
            else if (sw.sour) toast('{They} paid it with attitude, and you let it go.', 3000);
          }
        }
      }
    }
    // (then the corner, as play: facing the wall, hands on their head; what you owe them waits till they're out)
    if (S.raceOwed && S.raceOwed.corner > 0) {
      // (bare, if the bare card was drawn and their terms allow a bare corner: they lower them once they get there)
      const mins = S.raceOwed.corner, words = RaceView.minsSaid(mins), bare = !!S.raceOwed.bare && Sub.allows(S.sub, 'corner', 'bare');
      await D.line({ who: 'you', text: hadSwats ? `And ${words} in the corner${bare ? ', bare' : ''}.` : `Settling up. That’s ${words} in the corner you owe me${bare ? ', bare' : ''}.`, react: 'shy' });
      await D.line({ who: 'sub', text: say(bare ? 'race_oweCornerBare' : 'race_oweCorner'), expr: 'pout' }, 'choices');
      const c = await D.choose([{ label: 'The corner, then', v: 'corner' }, { label: 'I’ll let you off', v: 'cornerOff' }], null,
        `${cap(words)} minutes facing the wall, hands on {their} head${bare ? ', bare: {they} lower them once {theyre} there' : ''}, as play: nothing on the list, and no aftercare needed. Tap {them} if {they} fidget{s}: a minute more.`);
      const l = World.raceSettle(S, c.v, Clock.now()); save();
      if (c.v === 'corner' && l && l.ok) {
        await D.line({ who: 'you', text: l.bare ? 'The corner, then. Once you’re there, lower them. Hands on your head.' : 'The corner, then. Hands on your head.', react: 'shy' });
        if (l.text) await D.line({ who: 'sub', text: l.text, expr: 'pout' });
        if (World.youOwe(S.raceOwed)) toast('What you owe {them} is for once {theyre} out.', 2600);
        return;
      }
      await D.line({ who: 'you', text: 'Go on. I’ll let you off the corner.', react: 'happy' });
      if (l && l.text) await D.line({ who: 'sub', text: l.text, expr: 'smug' });
    }
    // (then yours: something you like about them, and the cuddle, last)
    cuddleNext = await raceYours(D);
  } finally { D.close(); save(); refresh(); if (cuddleNext) setTimeout(() => flow(() => cuddleScene({ owed: true })), 400); }
}
// (what you owe them from a race: something you like about them; then a cuddle, so many minutes cuddled up, and the kisses, in it. After
// their corner time, if they had some. → true: the cuddle's to start, once this conversation's closed)
async function raceYours(D) {
  let O = World.raceOwed(S); if (!O) return false;
  if (O.praise) {
    await D.line({ who: 'sub', text: 'And you owe me something you like about me.', expr: 'shy' }, 'choices');
    const c = await D.choose(PRAISE_SAID.map(t => ({ label: t, v: t })).concat([{ label: 'Not now', v: 'skip' }]));
    if (c.v !== 'skip') await D.line({ who: 'you', text: c.v, react: 'shy' });
    const l = World.raceSettle(S, c.v === 'skip' ? 'praiseSkip' : 'praise', Clock.now()); save(); if (l && l.text) await D.line({ who: 'sub', text: l.text, expr: c.v === 'skip' ? 'pout' : 'shy' });
  }
  O = World.raceOwed(S);
  if (!O || !(O.cuddle > 0 || O.kisses > 0)) return false;
  const what = [O.cuddle > 0 ? `${RaceView.NUM[O.cuddle] || O.cuddle} minutes cuddled up` : null, O.kisses > 0 ? (O.kisses === 1 ? 'a kiss' : `${RaceView.NUM[O.kisses] || O.kisses} kisses`) : null].filter(Boolean).join(', and ');
  await D.line({ who: 'sub', text: O.cuddle > 0 ? `And you owe me a cuddle: ${what}.` : `And you owe me ${what}.`, expr: 'happy' }, 'choices');
  const c = await D.choose([{ label: 'Pay up: come here', v: 'cuddle' }, { label: 'Not now', v: 'skip' }], null,
    `Cuddled up on the sofa${O.cuddle > 0 ? `, ${RaceView.NUM[O.cuddle] || O.cuddle} minutes at least` : ''}${O.kisses > 0 ? `, and ${O.kisses === 1 ? 'a kiss' : (RaceView.NUM[O.kisses] || O.kisses) + ' kisses'}: wherever {their} terms allow` : ''}. {They}’ll be counting.`);
  if (c.v === 'cuddle') return true;
  const l = World.raceSettle(S, 'cuddleSkip', Clock.now()); save(); if (l && l.text) await D.line({ who: 'sub', text: l.text, expr: 'pout' });
  return false;
}
async function raceYoursFlow() {
  if (!World.youOwe(World.raceOwed(S)) || S.scene || S.activity.kind !== 'idle') return;
  const D = talker(); let cuddle = false;
  try { cuddle = await raceYours(D); } finally { D.close(); save(); refresh(); }
  if (cuddle) await cuddleScene({ owed: true });
}
// (another game? They asked: yes, or no, settle up; or you ask, and they may not be up for it, which isn't naughty. What's owed so far comes too.)
async function raceAgainChoice(D, out) {
  const O = World.raceOwed(S), owes = World.raceOwes(O);
  const sofar = owes ? [O.swats ? `${name()} owes ${RaceView.swatsSaid(O.swats)}` : null, O.corner > 0 ? `${O.swats ? '' : name() + ' owes '}${RaceView.minsSaid(O.corner)} in the corner` : null, World.youOwe(O) ? `you owe ${RaceView.youOwe(O)}` : null].filter(Boolean).join('; ') : '';
  const note = owes ? `What’s owed carries over to the next game, and it’s all settled after the last. So far: ${sofar}.` : null;
  const stop = { label: owes ? (out.askAgain ? 'No, settle up' : 'Settle up') : (out.askAgain ? 'Not now' : 'That’s it for now'), v: 'stop' };
  const c = await D.choose(out.askAgain ? [{ label: 'Go on, then', v: 'again' }, stop] : [stop, { label: 'Another game?', v: 'again' }], null, note);
  if (c.v !== 'again') {
    if (out.askAgain) { const n = World.raceAgain(S, Clock.now(), { no: true }); save(); if (n && n.text) await D.line({ who: 'sub', text: n.text, expr: 'pout' }); }
    return null;
  }
  await D.line({ who: 'you', text: out.askAgain ? 'Go on, then.' : 'Another game?', react: 'happy' });
  const a = World.raceAgain(S, Clock.now(), { theyAsked: !!out.askAgain }); save();
  if (a.text) await D.line({ who: 'sub', text: a.text, expr: a.ok ? 'happy' : 'shy' });
  if (!a.ok) { toast(`${cap(theyre())} not up for another. That isn’t naughty.`, 2800); return null; }
  return a;
}
async function joinFlow() {
  const what = S.pastime && JOIN[S.pastime.what]; if (!what) return;
  const D = talker(); let r = null;
  try {
    await D.line({ who: 'sub', text: say('join_' + S.pastime.what), expr: 'happy' }, 'choices');
    const o = await D.choose([{ label: 'Join {them}', v: true }].concat(marksOpen() ? [MARKS_OPT] : []).concat([{ label: 'Not now', v: false }]), null, groundedNote(what));
    if (o.v === 'marks') { D.close(); return await checkFlow({}); }
    if (!o.v) { await D.line({ who: 'sub', text: 'Suit yourself.', expr: 'pout' }); return; }
    // (the telly or a game: time together, as long as you choose; cards or the jigsaw, a game there and then)
    if (FOCUS_OF[what]) return await howLong(D, S.pastime.what, true);
    if (what === 'cards') { D.close(); return await snapFlow({ joined: true }); }
    if (what === 'a puzzle') { D.close(); return await puzzleFlow({ joined: true }); }
    r = World.care(S, 'play', Clock.now(), { pastime: what, joined: true });
    if (r.ok) { await D.line({ who: 'sub', text: r.text, expr: 'happy' }); room.act('play', null, PLAY_AT[what]); if (r.fav) toast(`${cap(what)}: a favourite.`); }
    else if (r.text) await D.line({ who: 'sub', text: r.text, expr: 'sulk' });
  } finally { D.close(); save(); refresh(); }
}
const LOW_THOUGHT = { fed: 'Hungry.', rest: 'Tired.', clean: 'Could do with a wash.', attention: 'Missing you.', structure: 'Things feel slack: {they} need{s} you to hold {them} to something.', fun: 'Bored.' };
async function lookAround() {
  const ev = S.evidence.filter(e => !e.gone && !e.found);
  if (!ev.length) return toast('You look around. Nothing out of place.');
  const placed = ev.filter(e => RoomView.EVIDENCE_AT[e.kind]);
  toast(placed.length ? 'Something’s out of place. Look for the glint.' : ev[0].text);
}
function setAway(on) { World.setAway(S, on, Clock.now()); save(); refresh(); if (!on) { tickAt = 0; greet(); } }

// ═══ Flows ═══
// Evidence: found; if it's proof, that settles it; if not, you ask, and they own up or deny it; denied, you show them, or take their word.
async function evidenceFlow(id, finding) {
  let e = S.evidence.find(x => x.id === id); if (!e) return;
  if (finding) {
    const f = World.find(S, id, Clock.now()); if (!f) return;
    if (f.known) {
      const r = S.rules.find(x => x.id === e.rule) || Rules.BUILT_IN[e.rule];
      toast(`${e.text} No doubt about it: ${r ? Rules.label(r) : 'a rule broken'}.` + (f.lie ? ` And when you asked, ${pr().they} said there was nothing: that’s a lie as well.` : ''), f.lie ? 5000 : 3600); return;
    }
  }
  const D = talker();
  try {
    await D.line({ who: 'you', text: e.text, react: 'concerned' }, 'choices');
    const o = await D.choose([{ label: 'Ask {them} about it', v: 'ask' }, { label: 'Leave it for now', v: 'leave' }]);
    if (o.v === 'leave') return;
    const a = World.ask(S, id, Clock.now());
    await D.line({ who: 'you', text: 'Is there something you want to tell me?', react: 'shy' });
    if (a.answer === 'owned') { await D.line({ who: 'sub', text: a.text, expr: 'shy' }); toast('{They} owned up.'); return; }
    await D.line({ who: 'sub', text: a.text, expr: 'defiant' }, 'choices');
    const o2 = await D.choose([{ label: 'Show {them} what you found', v: 'press' }, { label: 'Take {their} word for it', v: 'believe' }]);
    if (o2.v === 'believe') { World.believe(S, id, Clock.now()); await D.line({ who: 'you', text: 'All right. I believe you.', react: 'soft' }); return; }
    const p = World.press(S, id, Clock.now());
    await D.line({ who: 'you', text: 'Then explain this.', react: 'wince' });
    if (p.shown) { await D.line({ who: 'sub', text: p.text, expr: 'teary' }); toast('Caught in a lie. That’s a breach of its own.', 3200); }
    else { await D.line({ who: 'sub', text: p.text || 'That doesn’t prove anything.', expr: 'defiant' }); toast('It isn’t proof enough. You’ll have to take {their} word, or wait.'); }
  } finally { D.close(); }
}
// Bratting, answered: firmly, with attention, with play, or not at all.
async function bratFlow(id) {
  const p = S.pending.find(x => x.id === id); if (!p) return;
  if (p.later) return owedFlow(p);
  const D = talker();
  try {
    await D.line({ who: 'sub', text: p.text || '…', expr: p.playful ? 'smug' : p.act === 'sulk' ? 'sulk' : p.act === 'mischief' ? 'smug' : 'defiant' }, 'choices');
    await answerBrat(D, p);
  } finally { D.close(); }
}
// (in fun, and you said later: come back to it. What it broke, if anything, is dealt with in Correct, straight after.)
async function owedFlow(p) {
  if (!free()) { toast(`It’ll keep till ${theyre()} up and about. You’ve till ${hhmm(World.localMin(p.owed, S.clock.tz))} tomorrow.`); return; }
  const b = p.breach && S.breaches.find(x => x.id === p.breach && x.status === 'known');
  const D = talker(); let correct = false;
  try {
    await D.line({ who: 'sub', text: say('play_owed'), expr: 'smug' }, 'choices');
    const o = await D.choose([{ label: b ? 'Deal with it now' : 'Be firm with {them}', v: 'firm' }, { label: 'Play along', v: 'play' }, { label: 'Let it go', v: 'ignore' }], null, `Owed since ${hhmm(World.localMin(p.later, S.clock.tz))}: ${(PLAY[p.act] || 'cheek').toLowerCase()}.`);
    const r = World.handleBrat(S, p.id, o.v, Clock.now()); if (!r) return;
    const said = { firm: b ? 'Later’s now. Come here.' : 'I said later. It’s later.', play: 'Oh, I haven’t forgotten.', ignore: 'Go on. I’ll let it go.' }[o.v];
    await D.line({ who: 'you', text: said, react: { firm: 'shy', play: 'smug', ignore: 'happy' }[o.v] });
    await D.line({ who: 'sub', text: { firm: b ? 'I knew you’d remember.' : 'Finally.', play: 'Good.', ignore: 'Oh. Okay.' }[o.v], expr: { firm: 'shy', play: 'smug', ignore: 'pout' }[o.v] });
    correct = o.v === 'firm' && !!b;
    if (o.v === 'ignore' && b) toast('Let go for now. It’s still on the list, if you change your mind.', 3000);
  } finally { D.close(); }
  if (correct) setTimeout(correctSheet, 0);
}
// (a chore refused to your face is bratting too: firm, and they do it)
async function answerBrat(D, p, note) {
  const o = await D.choose([{ label: 'Be firm with {them}', v: 'firm' }, { label: 'Give {them} your attention', v: 'attention' }, { label: 'Play along', v: 'play' }]
    .concat(p.playful ? [{ label: 'Deal with it later', v: 'later' }] : []).concat([{ label: 'Ignore it', v: 'ignore' }]), null, note);
  if (p.chore) keep(p.chore);
  const r = World.handleBrat(S, p.id, o.v, Clock.now()); if (!r) { if (p.chore) keep(p.chore, false); return; }
  // (in fun: later. They know it's coming.)
  if (r.later) {
    await D.line({ who: 'you', text: 'You’ll answer for that later.', react: 'shy' });
    await D.line({ who: 'sub', text: r.text, expr: 'smug' });
    toast(r.breach ? 'Owed, for a day: it’s on the list, and a chip to come back to it.' : 'Owed, for a day: there’s a chip to come back to it.', 3200);
    return;
  }
  // (in fun: they're after your answer, and they grin at it; ignored, it's a let-down)
  if (r.playful) {
    const said = { firm: p.act === 'mischief' ? 'Put it back. And then come here.' : 'Is that so. You know where that ends.', attention: 'Come here, you.', play: 'Oh, is that how it is?', ignore: null }[o.v];
    if (said) await D.line({ who: 'you', text: said, react: { firm: 'shy', attention: 'happy', play: 'smug' }[o.v] });
    await D.line({ who: 'sub', text: { firm: 'Promise?', attention: 'Mm. Hi.', play: 'Maybe it is.', ignore: 'Spoilsport.' }[o.v], expr: { firm: 'shy', attention: 'happy', play: 'smug', ignore: 'pout' }[o.v] });
    if (r.breach) toast('It’s on the list, if you want to answer it. It was in fun, so lightly: a little goes a long way.', 3600);
    return;
  }
  const firm = p.chore ? `I asked you to ${choreTo(p.chore)}. Do it. Now.` : p.act === 'mischief' ? 'Put it back. Now.' : 'That’s enough. You know better.';
  const said = { firm, attention: 'Come here. What’s going on with you?', play: 'Oh, is that how it is?', ignore: null }[o.v];
  if (said) await D.line({ who: 'you', text: said, react: { firm: 'pout', attention: 'shy', play: 'smug' }[o.v] });
  await D.line({ who: 'sub', text: r.right ? { firm: 'Yes. Sorry.', attention: 'I just… wanted you to notice me.', play: 'Maybe it is.', ignore: '…' }[o.v] : { firm: 'Fine.', attention: 'Whatever.', play: 'Ha. Okay.', ignore: 'Hmph.' }[o.v], expr: r.right ? 'shy' : 'pout' });
  if (r.did && DONE_ACT[r.did]) room.act(DONE_ACT[r.did]); else if (!r.did && !r.started && p.chore) keep(p.chore, false);
  if (r.breach) toast('That’s a rule broken. It’s on the list to answer for.', 3000);
  else if (r.started) toast(`${name()}’s on ${CHORE_NAME[r.started]}: about ${Math.max(1, Math.round((r.until - Clock.now()) / World.MIN))} minutes.`, 3000);
}

// ═══ The chores, tapped in the room ═══
// (a rule kept, said as what they did: in the summary, the Lately list, and the chip to praise them)
const KEPT = { bedtime: () => 'in bed on time', treats: () => 'asked before a treat', tidy: () => 'kept the room tidy', bed: () => 'made the bed',
  telly: () => 'kept the telly off at dinner', chores: () => 'kept on top of the washing-up', shower: () => `had ${pr().their} shower`, plant: () => 'kept the plant watered' };
const andList = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
// (a race's forfeits, settled: what's owed, both ways, for the top of the spanking's controls)
function owedSaid(O, how) {
  const hers = [O.swats > 0 ? `${RaceView.swatsSaid(O.swats)}${how ? ', ' + how : ''}` : null, O.corner > 0 ? `then ${RaceView.minsSaid(O.corner)} in the corner` : null].filter(Boolean);
  const yours = [O.cuddle > 0 ? `a cuddle, ${RaceView.minsSaid(O.cuddle)}` : null, O.kisses > 0 ? (O.kisses === 1 ? 'a kiss' : `${RaceView.NUM[O.kisses] || O.kisses} kisses`) : null, O.praise ? 'something nice said' : null].filter(Boolean);
  return pn(`Owed: ${hers.join('; ')}.` + (yours.length ? ` You owe {them} ${andList(yours)}.` : ''));
}
// (evidence in the room, of something they've not owned up to, that you've not noticed yet)
const unfound = () => S.evidence.some(x => !x.gone && !x.found && RoomView.EVIDENCE_AT[x.kind] && (S.breaches.find(b => b.id === x.breach) || {}).status === 'unknown');
// What a chore's left behind is found as you look at it (proof settles it). Then a word with them, if they're up and about: the bed made
// properly; the room tidied, with you or by them; the washing-up done, with you, or by them now, or the rule remembered. The plant: looked
// at, then asked about, a reminder, or watered yourself.
// (sat down to something of their own before the bed was made: what they had on)
const UNMADE = { tv: 'the telly on', games: 'a game on', reading: 'a book out', cards: 'the cards out', drawing: 'the pencils out', puzzle: 'the jigsaw out' };
const CHORE_NAME = { tidy: 'the tidying', dishes: 'the washing-up', bed: 'the bed', plant: 'the plant', shower: 'a shower', sleep: 'bed' };
const DONE_ACT = { tidy: 'tidy', dishes: 'washUp', bed: 'makeBed', plant: 'water', shower: 'wash', sleep: null };     // (sent to bed: they just go)
// (the ones that take as long as they take: played out in the room by the clock, not as a quick act)
const TIMED = { tidy: 1, dishes: 1 };
// (a chore in a sentence: did the washing-up, had a shower; is doing, is having; to do, to have)
const choreDid = w => (w === 'shower' ? 'had a shower' : w === 'sleep' ? 'went to bed' : 'did ' + CHORE_NAME[w]),
  choreDoing = w => (w === 'shower' ? 'having a shower' : w === 'sleep' ? 'going to bed' : 'doing ' + CHORE_NAME[w]),
  choreTo = w => (w === 'shower' ? 'have a shower' : w === 'sleep' ? 'go to bed' : 'do ' + CHORE_NAME[w]);
// (what the room shows of each: held as it was, from when you ask, till they've gone and done it; let go if they don't)
const SHOWN = { tidy: 'mess', dishes: 'dishes', bed: 'bed' };
const keep = (what, on) => { if (SHOWN[what]) room.keep(SHOWN[what], on); };
const free = () => S.bond.status === 'together' && !S.clock.away && !['asleep', 'corner', 'lines', 'out', 'working', 'eating', 'chore'].includes(S.activity.kind);
// (out at work: it'll all keep till they're home; at a meal or a chore, till they've done: it isn't interrupted)
const atWork = () => {
  const A = S.activity;
  if (A.kind === 'out' && A.abed) { fadeOverlay(true); return true; }
  if (A.kind === 'out' && A.walk) { toast(`You’re out for a walk with ${pr().them} till ${hhmm(World.localMin(A.until, S.clock.tz))}.`); return true; }
  if (A.kind === 'out') { toast(`${name()}’s at work till ${hhmm(World.localMin(A.until, S.clock.tz))}. It’ll keep till ${theyre()} home.`); return true; }
  if (A.kind === 'working') { toast(`${name()}’s working till ${hhmm(World.localMin(A.until, S.clock.tz))}. It’ll keep till ${theyre()} done.`); return true; }
  if (A.kind === 'eating' || A.kind === 'chore') { toast(taskSaid(), 3000); return true; }
  return false;
};
// Spoiling (js/world.js): said once as it starts to show, and once as it stops; a second warning with nothing behind the first, said as
// it's given. Both are left by the engine on S.flags for the app to say.
function spoilNotes() {
  const F = S.flags;
  if (F.hollowWarning) { F.hollowWarning = null; toast('A second warning for the same thing, with nothing behind the first. Warnings like that stop meaning much.', 3600); }
  if (F.spoilNews) { const n = F.spoilNews; F.spoilNews = null; toast(n === 'now' ? `${name()}’s starting to take things for granted.` : `${name()}’s stopped taking things for granted.`, 3400); }
}
const SPOILT_NOTE = s => (s >= 0.6 ? '{Theyre} spoilt: {theyre} taking what you give for granted, and pushing for more. Holding a line for a while undoes it.'
  : '{Theyre} getting used to having {their} own way. Holding a line for a while undoes it.');
// (what they're at, and how long it'll be)
const CHORE_AT = { dishes: 'doing the washing-up', tidy: 'tidying up' };
function taskSaid() {
  const A = S.activity, mins = Math.max(1, Math.ceil((A.until - Clock.now()) / World.MIN)), left = mins === 1 ? 'a minute' : `${mins} minutes`;
  const what = A.food ? ' ' + A.food : '';
  if (A.kind === 'eating') return Clock.now() < (A.cooked || 0) ? `${name()}’s cooking${what}. It’ll keep till {theyve} eaten: about ${left}.` : `${name()}’s eating${what}. It’ll keep till {theyve} finished: about ${left}.`;
  return `${name()}’s ${CHORE_AT[A.what] || 'busy'}${A.told ? ', as you asked' : ''}. It’ll keep till {theyve} finished: about ${left}.`;
}
async function thingFlow(id) {
  if (S.bond.status === 'ended') return;
  // (the telly left on as they dozed off in front of it; a mug on the bedside table: cleared quietly)
  if (id === 'tv' && S.room.tvOn) return quietTidy('telly');
  if (id === 'mug') return quietTidy('mug');
  if (SUGGEST_AT[id]) return suggestSheet(id);
  if (id === 'fridge') return fridgeSheet();
  if (id === 'calendar') return calendarSheet(0);
  if (id === 'bottle') return bottleTap();
  // (its evidence, found)
  let known = 0;
  for (const e of S.evidence.filter(x => !x.gone && !x.found && RoomView.THING_OF[x.kind] === id)) { const f = World.find(S, e.id, Clock.now()); if (f && f.known) known++; }
  if (known) toast(known === 1 ? 'That’s a rule broken. It’s on the list to answer for.' : `That’s ${known} rules broken. They’re on the list to answer for.`, 3200);
  // (the used tissues; poorly, the mess and the washing-up too: cleared yourself, quietly)
  if (id === 'tissues' || (S.ill && (id === 'mess' || id === 'sink'))) return quietTidy(id === 'sink' ? 'dishes' : id, known);
  if (id === 'bed' && S.activity.kind === 'upLate' && free()) return bedNow();
  // (worn out in the evening, and the bed's made: an early night, if you'd like)
  if (id === 'bed' && !known && World.status(S).earlyNight && World.choreState(S).bed === 'made') return earlyNightFlow({ ask: true });
  // (at a meal or a chore: it'll keep till they've done)
  if ((S.activity.kind === 'eating' || S.activity.kind === 'chore') && id !== 'plant') { if (!known) toast(taskSaid(), 3000); return; }
  const C = World.choreState(S);
  if (id === 'plant') return plantSheet();
  const what = id === 'bed' ? (C.bed === 'made' ? null : C.bed === 'half' ? 'The duvet’s been thrown over the bed. That isn’t made.' : 'The bed’s not made.')
    : id === 'mess' ? { tidy: null, some: 'A few things lying about.', cluttered: 'The room’s a mess.', tip: 'The room’s a tip.' }[C.mess]
    : C.dishes ? `${C.dishes === 1 ? 'A meal’s' : `${C.dishes} meals’`} worth of washing-up in the sink${C.sink === 'overflowing' ? ', piled over the top' : ''}.` : null;
  if (!what) { if (!known) toast({ bed: 'The bed’s made.', mess: 'The room’s tidy.', sink: 'The sink’s empty. The washing-up’s done.' }[id]); return; }
  if (!free()) { if (!known) toast(what); return; }
  const D = talker();
  try {
    if (id === 'bed') {
      await D.line({ who: 'you', text: C.bed === 'half' ? 'You call that made?' : 'Your bed’s not made.', react: 'concerned' });
      await D.line({ who: 'sub', text: say(C.bed === 'half' ? 'bed_half' : 'bed_unmade'), expr: 'pout' }, 'choices');
      const o = await D.choose([{ label: 'Make it properly', v: 'tell' }, { label: 'Leave it', v: 'leave' }]);
      if (o.v === 'leave') return;
      await D.line({ who: 'you', text: 'Make it properly, please. Now.', react: 'pout' });
      keep('bed'); return await answer(D, 'bed', World.chore(S, 'bed', 'tell', Clock.now()));
    }
    const chore = id === 'mess' ? 'tidy' : 'dishes';
    await D.line({ who: 'you', text: what, react: 'concerned' }, 'choices');
    const opts = chore === 'tidy' ? [{ label: 'Tidy up together', v: 'help' }, { label: 'Ask {them} to tidy it', v: 'tell' }]
      : [C.rule.dishes ? { label: 'Remind {them} of the rule', v: 'remind' } : null, { label: 'Ask {them} to wash up now', v: 'tell' }, { label: 'Help {them} wash up', v: 'help' }].filter(Boolean);
    const o = await D.choose(opts.concat([{ label: 'Leave it', v: 'leave' }]));
    if (o.v === 'leave') return;
    if (o.v === 'help') {
      await D.line({ who: 'you', text: chore === 'tidy' ? 'Come on. We’ll do it together.' : 'I’ll give you a hand with it.', react: 'soft' });
      keep(chore); const r = World.chore(S, chore, 'help', Clock.now());
      if (!r.ok) { keep(chore, false); return await refused(D, r); }
      await D.line({ who: 'sub', text: r.text, expr: 'happy' }); Sound.play('done');
      // (tidying together: the screen goes to black, and comes back on a tidy room; the washing-up, at the sink)
      if (chore === 'tidy') { D.close(); room.fade(); } else room.act(DONE_ACT[chore]);
      return;
    }
    if (o.v === 'remind') {
      const rule = S.rules.find(r => r.type === 'chores');
      await D.line({ who: 'you', text: `The washing-up’s done by ${rule ? rule.params.time : 'tonight'}. Remember.`, react: 'soft' });
      const r = World.chore(S, chore, 'remind', Clock.now());
      if (!r.ok) return await refused(D, r);
      await D.line({ who: 'sub', text: r.text, expr: r.sass ? 'defiant' : 'shy' });
      if (r.breach) toast('That’s the manners rule broken.', 3000);
      return;
    }
    await D.line({ who: 'you', text: chore === 'tidy' ? 'Tidy this up, please. Now.' : 'Do the washing-up, please. Now.', react: 'pout' });
    keep(chore); await answer(D, chore, World.chore(S, chore, 'tell', Clock.now()));
  } finally { D.close(); }
}
// (their water bottle: how full it is; left untouched against the rule, that's found out)
function bottleTap() {
  let known = 0;
  for (const e of S.evidence.filter(x => !x.gone && !x.found && RoomView.THING_OF[x.kind] === 'bottle')) { const f = World.find(S, e.id, Clock.now()); if (f && f.known) known++; }
  const b = World.status(S).bottle;
  if (known) toast('The water bottle’s hardly been touched. That’s a rule broken. It’s on the list to answer for.', 3400);
  else toast(pn(b > 0.66 ? '{Their} water bottle. Full.' : b > 0.2 ? '{Their} water bottle. About half gone.' : '{Their} water bottle. Nearly empty.'));
  save(); refresh();
}
// ── Something to do, suggested ──
// (the telly, the computer, the shelf or the book on the bedside table, the table: tapped, what you could suggest; then their answer. It's a
// suggestion, so no is allowed and never naughty: low, they can't face it, and may only want you near; busy with their own; or they'd
// rather something else, which is yours to agree to. Asked again straight after a no, it costs a little)
const SUGGEST_AT = { tv: 'The telly', computer: 'The computer', shelf: 'The bookshelf', book: '{Their} book', table: 'The table' };
const LOW_WHY = { rest: 'worn out', fed: 'hungry', clean: 'feeling grubby', attention: 'wanting you', structure: 'unsettled', fun: 'flat and bored' };
const AT_IT = { tv: 'watching the telly', games: 'playing a game', reading: 'reading', cards: 'playing patience', drawing: 'drawing', puzzle: 'doing the jigsaw' };
function suggestSheet(id) {
  const B = S.room.book, P = S.pastime, F = S.focus, title = b => World.BOOKS[b], at = w => P && P.what === w && (P.at !== 'inBed' || P.ill);
  sheet(SUGGEST_AT[id], (body, sh) => {
    const l = el('div', 'list'), add = (label, what, o) => l.appendChild(btn(label, 'wide', () => { sh.close(); flow(() => suggestTalk(what, o || {})); }));
    const note = t => body.appendChild(el('p', null, t));
    if (P && (P.at !== 'inBed' || P.ill)) note(`${name()}’s ${AT_IT[P.what] || 'busy'}${P.what === 'reading' && B ? `: ${title(B.slot)}` : ''}.`);
    if (id === 'book' && B) note(`${cap(title(B.slot))}, on the bedside table, about ${Math.min(95, Math.round(100 * B.read / B.of))}% read.`);
    else if (id === 'shelf' && B && !at('reading')) note(`${cap(pr().they)}’${pr().is === 'are' ? 're' : 's'} partway through ${title(B.slot)}.`);
    const why = F ? `You’re with ${pr().them}: ${Math.max(1, Math.ceil((F.until - Clock.now()) / World.MIN))} minutes to go.`
      : !free() ? (S.activity.kind === 'asleep' ? (S.flags.nightOwl ? '{Theyre} in bed, under the covers.' : '{Theyre} asleep.') : REFUSED[S.activity.kind] || 'Not now.') : S.activity.kind === 'upLate' ? 'It’s past {their} bedtime: tap the bed to send {them}.' : S.ill && !['tv', 'shelf', 'book'].includes(id) ? REFUSED.poorly : null;
    const gNote = { tv: 'a film', computer: 'video games' }[id] && groundedNote({ tv: 'a film', computer: 'video games' }[id]);
    // (poorly: the telly brought round, a book brought from the shelf, before they can be watched or read)
    const illAt = S.ill && S.activity.kind === 'poorly' && !F;
    if (illAt && id === 'tv' && S.room.tv !== 'bed') {
      note(pn(`The telly faces the sofa: ${name()} can’t see it from bed.`));
      l.appendChild(btn('Move the telly to where {they} can see it', 'wide', () => { sh.close(); moveTv(); }));
    } else if (illAt && id === 'shelf') {
      note(B ? `${cap(title(B.slot))} is by the bed.` : 'There’s no book by the bed.');
      World.BOOKS.forEach((t, i) => { if (!(B && B.slot === i)) l.appendChild(btn(`Bring ${pr().them} ${t}`, 'wide', () => { sh.close(); bringBook(i); })); });
    } else if (why) note(why);
    else {
      if (gNote) note(gNote);
      // (with you, for as long as you choose; or on their own, a suggestion: not while they're grounded from it)
      const alone = !gNote;
      if (id === 'tv') { add(at('tv') ? 'Join {them}' : 'Watch the telly with {them}', 'tv', { join: at('tv') });
        if (alone && !at('tv')) { add('Suggest a film, on {their} own', 'tv', { kind: 'film', alone: true }); add('Suggest something to watch, on {their} own', 'tv', { kind: 'show', alone: true }); } }
      else if (id === 'computer') { add(at('games') ? 'Join {them}' : 'Play a game with {them}', 'games', { join: at('games') });
        if (alone && !at('games')) add('Suggest a game, on {their} own', 'games', { alone: true }); }
      else if (id === 'table') {
        l.appendChild(btn(at('cards') ? 'Ask {them} to play Snap instead' : 'Play Snap with {them}', 'wide', () => { sh.close(); flow(() => snapFlow({})); }));
        add(at('drawing') ? `Sit with ${pr().them} while ${pr().they} draw${pr().s}` : 'Suggest some drawing', 'drawing', { join: at('drawing') });
        l.appendChild(btn(at('puzzle') ? 'Join {them} at the jigsaw' : 'Do a jigsaw with {them}', 'wide', () => { sh.close(); flow(() => puzzleFlow({ joined: at('puzzle') })); }));
        add('Suggest patience', 'cards'); if (!at('puzzle')) add('Suggest a jigsaw on {their} own', 'puzzle');
      }
      else if (id === 'book' && B) add(at('reading') ? 'Sit with {them} while {they} read{s}' : 'Suggest {they} read{s} some more', 'reading', { book: B.slot, join: at('reading') });
      else if (id === 'shelf') {
        if (at('reading')) add('Sit with {them} while {they} read{s}', 'reading', { book: B && B.slot, join: true });
        World.BOOKS.forEach((t, i) => { if (!(at('reading') && B && B.slot === i)) add(B && B.slot === i ? `{Their} book: ${t}` : `Suggest ${t}`, 'reading', { book: i }); });
      }
    }
    if (l.children.length && illAt && (id === 'shelf' || (id === 'tv' && S.room.tv !== 'bed'))) body.appendChild(l);
    else if (l.children.length) {
      body.appendChild(l);
      body.appendChild(el('p', 'small', id === 'table' ? `Snap and the jigsaw are games there and then, with you. Drawing: once {they}’ve said yes, sit with {them} for as long as you choose, with the app open, or leave {them} to it. The rest are suggestions, not orders. Any of it, {they} can say no to, and that isn’t naughty.`
        : id === 'tv' || id === 'computer' ? `With {them}, you stay for as long as you choose, with the app open: the longer you stay, the more it means. On {their} own, it’s a suggestion. Either way, {they} can say no, and that isn’t naughty.`
        : `Once {they}’ve said yes, sit with {them} for as long as you choose, with the app open (the longer you stay, the more it means), or leave {them} to it. ${cap(pr().they)} can say no, and that isn’t naughty.`));
    }
  });
}
const ASK = { film: 'Why don’t you put a film on?', show: 'Why don’t you watch something on the telly?', tv: 'Watch something on the telly with me?', games: 'Fancy a game on the computer?', gamesAlone: 'Why don’t you have a game on the computer?',
  cards: 'Why don’t you lay out a game of patience?', drawing: 'Why don’t you do some drawing?', puzzle: 'Why don’t you do a bit of the jigsaw?' };
const FOCUS_LABEL = { 15: '15 minutes', 25: '25 minutes', 45: '45 minutes', 60: 'An hour' };
// (o.alone: on their own, from the telly or the computer; o.withYou: time together, from Play, so there's no leaving them to it. A book or
// some drawing, suggested from the room: once they've said yes, stay with them, or leave them to it (howLong's last answer))
async function suggestTalk(what, o) {
  const D = talker(), focus = World.FOCUS.includes(what) && !o.alone, leave = !o.withYou && ['reading', 'drawing'].includes(what);
  try {
    const B = S.room.book, carry = what === 'reading' && B && B.slot === o.book;
    if (o.join) {
      await D.line({ who: 'you', text: what === 'reading' ? 'Can I sit with you while you read?' : 'Mind if I join you?', react: 'soft' });
      if (S.flags.sulkUntil > Clock.now()) { await D.line({ who: 'sub', text: say('care_refuse'), expr: 'sulk' }); return; }
      await D.line({ who: 'sub', text: say('focus_join'), expr: 'happy' });
      return await howLong(D, what, true);
    }
    // (o.chosen: what they chose themselves, asked what they'd like to do: no need to suggest it)
    if (!o.chosen) await D.line({ who: 'you', text: o.ask ? o.ask : what === 'reading' ? (carry ? 'Why don’t you read some more of your book?' : `Why don’t you read ${World.BOOKS[o.book]} for a bit?`) : o.alone && what === 'games' ? ASK.gamesAlone : ASK[o.kind || what], react: 'soft' });
    const r = World.suggest(S, what, Clock.now(), { book: o.book, kind: o.kind, together: focus, agreed: !!o.chosen });
    if (!r.ok && r.reason === 'already' && focus) { await D.line({ who: 'sub', text: say('focus_join'), expr: 'happy' }); return await howLong(D, what, true); }
    if (!r.ok && !r.text) { D.close(); toast(REFUSED[r.reason] || 'Not now.', 3200); return; }
    if (r.ok) {
      if (!o.chosen) { await D.line({ who: 'sub', text: r.text, expr: 'happy' }); if (r.fav) toast(`${cap(World.AS_PLAYED[what])}: a favourite.`); }
      if (focus) return await howLong(D, what, false, leave);
      Sound.play('care');
      // (poorly, in bed: they may ask you to stay)
      if (r.join) await illJoin(D, r);
      return;
    }
    if (r.reason === 'mood' && r.sit) {
      await D.line({ who: 'sub', text: r.text, expr: 'sad' }, 'choices');
      const c = await D.choose([{ label: 'Sit with {them}', v: true }, { label: 'Leave {them} be', v: false }]);
      if (c.v) { D.close(); if (S.ill) illCuddle(); else await cuddleScene(); return; }
      await D.line({ who: 'you', text: 'All right. I’m here if you want me.', react: 'soft' }); return;
    }
    if (r.reason === 'rather') {
      await D.line({ who: 'sub', text: r.text, expr: 'shy' }, 'choices');
      const c = await D.choose([{ label: 'Go on then', v: true }, { label: 'Never mind', v: false }]);
      await D.line({ who: 'you', text: c.v ? 'Go on, then.' : 'Never mind, then.', react: 'soft' });
      if (!c.v) return;
      const r2 = World.suggest(S, r.rather, Clock.now(), { agreed: true, together: World.FOCUS.includes(r.rather) });
      if (!r2.ok) { if (r2.text) await D.line({ who: 'sub', text: r2.text, expr: 'neutral' }); return; }
      await D.line({ who: 'sub', text: r2.text, expr: 'happy' });
      if (World.FOCUS.includes(r.rather)) return await howLong(D, r.rather, false, !o.withYou && ['reading', 'drawing'].includes(r.rather));
      Sound.play('care'); return;
    }
    await D.line({ who: 'sub', text: r.text, expr: r.reason === 'mood' ? (r.low === 'rest' ? 'sleepy' : 'sad') : r.reason === 'pushed' ? 'pout' : r.reason === 'sulking' ? 'sulk' : 'neutral' });
    if (r.reason === 'mood') toast(`${cap(theyre())} ${LOW_WHY[r.low] || 'low'}, and can’t face it. That isn’t naughty.`, 3200);
    if (r.reason === 'pushed') toast('{Theyd} said no. Asking again so soon costs a little trust.', 3200);
  } finally { D.close(); save(); refresh(); }
}
// (how long: they ask; you say; and you're with them, the screen kept on, till it's up or you go. Or (leave) you leave them to it: they
// carry on by themselves, as long as it takes them)
async function howLong(D, what, joined, leave, ask) {
  await D.line({ who: 'sub', text: say(ask || 'focus_ask_' + what), expr: 'happy' }, 'choices');
  const c = await D.choose(World.FOCUS_MINS.map(m => ({ label: FOCUS_LABEL[m] || `${m} minutes`, v: m })).concat(leave ? [{ label: 'Leave {them} to it', v: 0 }] : []));
  if (!c.v) { await D.line({ who: 'you', text: you('focus_leave'), react: 'soft' }); await D.line({ who: 'sub', text: say('focus_alone'), expr: 'happy' }); Sound.play('care'); return; }
  const r = World.focusStart(S, c.v, Clock.now(), { joined });
  if (!r.ok) { if (r.text) await D.line({ who: 'sub', text: r.text, expr: 'sulk' }); else toast('Not now.'); return; }
  wakeLock(true); Sound.play('care');
  D.close(); refresh();
  toast(`${FOCUS_LABEL[c.v] || c.v + ' minutes'} together. Keep the app open: leaving ends it.${r.nursed ? ` Looked after, ${pr().they}’ll be over it sooner.` : ''}`, r.nursed ? 4200 : 3200);
}

// ── With them, for a while: the bar, the screen kept on, leaving, the end ──
// (the room dims and the bar fills; the screen's kept on where the browser allows it (it lets go whenever the app's left, so it's asked for
// again on return); away for more than a moment ends it, at the time you went; the end's a chime, their thanks, and maybe five more minutes)
const FOCUS_GRACE = 10e3;
let lock = null, lockAsk = false, lockFail = 0, cornerLock = false, hiddenAt = 0;
async function wakeLock(on) {
  try {
    if (!on) { if (lock) { const l = lock; lock = null; await l.release(); } return; }
    if (lock || lockAsk || Date.now() - lockFail < 30e3 || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    lockAsk = true;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } finally { lockAsk = false; }
  } catch (e) { lock = null; lockFail = Date.now(); }
}
// (corner time: the screen kept on, as time together keeps it, so you can watch them at it; let go once it's over. Leave, and it's theirs to
// keep to or not (js/world.js's cornerStep))
function cornerAwake() {
  if (S.activity.kind === 'corner') { cornerLock = true; if (!lock) wakeLock(true); }
  else if (cornerLock) { cornerLock = false; if (!S.focus && !S.illCuddle) wakeLock(false); }
}
const WITH = { tidy: 'Tidying up together', desk: 'At the desk together', tv: 'Watching the telly together', games: 'Playing a game together', reading: 'With {them} while {they} read{s}', drawing: 'With {them} while {they} draw{s}' };
// (poorly, cuddled up in bed: the same bar, counting up, and "I need to get on" to end it kindly)
function focusBar() {
  const F = S && S.focus, Cd = S && S.illCuddle, stage = $('#stage'), kind = F ? 'focus' : 'cuddle';
  let bar = $('#focus');
  document.body.classList.toggle('focusing', !!(F || Cd));
  if (!F && !Cd) { if (bar) bar.remove(); if (lock && !cornerLock) wakeLock(false); return; }
  if (bar && bar.dataset.kind !== kind) { bar.remove(); bar = null; }
  if (!bar && stage) {
    bar = el('div', 'panel'); bar.id = 'focus'; bar.dataset.kind = kind;
    // (the label and the time on a line of their own, never wrapped; the bar, or nothing, and the button below)
    const top = el('div', 'row'), lab = el('span', 'lab'), left = el('span', 'left'), low = el('div', 'row low'), stop = btn(F ? 'Stop' : 'I need to get on', 'small', () => (F ? focusStop() : cuddleGetOn()));
    top.append(lab, left);
    if (F) { const meter = el('div', 'meter'); meter.appendChild(el('i')); low.appendChild(meter); }
    // (watching the telly together: cuddled up for it)
    if (F) { const up = btn('Cuddle up', 'small cuddleup', () => { if (World.tvTogether(S) && World.canCuddle(S)) flow(() => cuddleScene({ tv: true })); }); up.title = pn('Have {them} cuddle up with you for it: the timer runs on'); low.appendChild(up); }
    low.appendChild(stop); bar.append(top, low);
    stage.appendChild(bar);
  }
  if (!bar) return;
  if (!F) { const secs = Math.max(0, Math.floor((Clock.now() - Cd.since) / 1000)); $('.lab', bar).textContent = pn('Cuddled up with {them}'); $('.left', bar).textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; return; }
  const now = Clock.now(), f = Math.max(0, Math.min(1, (now - F.since) / (F.until - F.since))), rem = Math.max(0, Math.ceil((F.until - now) / 1000));
  const br = World.deskBreak(F), onBreak = br && now >= br[0] && now < br[1];
  $('.lab', bar).textContent = F.extra ? 'Five more minutes' : onBreak ? 'Break: stretch your legs' : pn(WITH[F.what] || 'Together');
  const up = $('.cuddleup', bar); if (up) up.classList.toggle('hide', !(World.tvTogether(S) && World.canCuddle(S)));
  $('.left', bar).textContent = `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;
  $('.meter i', bar).style.width = (f * 100).toFixed(1) + '%';
}
// Poorly: a cuddle in bed (World.illCuddleStart), for as long as the app's open, the screen kept on. "I need to get on" ends it kindly, and
// gives the cuddle's care; leaving the app ends it without.
function illCuddle() {
  if (modal || atWork()) return;
  if (S.illCuddle) return toast(pn('You’re cuddled up with {them} already.'));
  const r = World.illCuddleStart(S, Clock.now()); save(); refresh();
  if (!r.ok) return toast(pn(REFUSED[r.reason] || 'Not now.'));
  guideDone('care'); Sound.play('care'); wakeLock(true);
  room.act('cuddle'); bubble(r.text, 'tender');
  toast(pn(`Cuddled up with {them} in bed, for as long as you stay. Keep the app open: leaving ends it. “I need to get on” ends it kindly.${r.nursed ? ' Looked after, {they}’ll be over it sooner.' : ''}`), 4600);
}
function cuddleGetOn() {
  const e = World.illCuddleEnd(S, Clock.now(), 'getOn'); wakeLock(false); save(); refresh();
  if (!e) return;
  Sound.play('care'); room.emote('e_heart', 2, 'Glad of the cuddle.');
  toast(`“I need to get on with a few things.” ${e.mins} minute${e.mins === 1 ? '' : 's'} cuddled up, and a cuddle’s care for ${pr().them}.`, 3200);
  setTimeout(() => bubble(e.text, 'tender'), 700);
}
function focusStop() {
  if (!S.focus) return;
  const e = World.focusLeave(S, Clock.now(), null, true); wakeLock(false); save(); refresh();
  if (e) focusSaid(e);
  if (e && e.drawing) flow(() => drawingFlow({ id: e.drawing, withYou: true }));
}
// (how it went, said: a whole session's thanks, or what leaving early came to)
function focusSaid(e) {
  if (e.extra) return;
  if (e.how === 'done') return;
  const pct = Math.round(e.f * 100);
  if (e.asleep) { room.emote('e_zzz', 2, 'Asleep, the book still open.'); return toast(`${name()} dropped off with the book still open, after ${e.mins} minute${e.mins === 1 ? '' : 's'}. You put it on the bedside table and turn off the lamp.`, 3800); }
  if (e.how === 'ended') toast(`${name()} had to stop, after ${e.mins} minutes: ${pct}% of the time.`, 3200);
  else toast(`${e.how === 'stopped' ? 'Stopped' : 'You left'} after ${e.mins} minute${e.mins === 1 ? '' : 's'}: ${pct}% of the time, and that much of what it gives ${pr().them}. Leaving early isn’t naughty.`, 3600);
}
async function focusDone(e) {
  wakeLock(false); Sound.play('wake');
  if (e.extra) { bubble(say(e.ill ? 'focus_done_ill' : 'focus_done_' + e.what), 'happy'); return; }
  // (drawing: the end of the session's the end of the sitting, and they hold up what they've done)
  if (e.drawing) { room.emote('e_heart', 2, 'Glad of the time with you.'); return await drawingFlow({ id: e.drawing, withYou: true }); }
  if (!e.more) { bubble(e.text, 'happy'); room.emote('e_heart', 2, 'Glad of the time with you.'); if (e.owed) toast('You’ve kept your end of the deal.'); return; }
  const D = talker();
  try {
    await D.line({ who: 'sub', text: e.text, expr: 'happy' }, 'choices');
    const c = await D.choose([{ label: 'Five more minutes', v: true }, { label: 'That’s enough for now', v: false }]);
    if (!c.v) { await D.line({ who: 'sub', text: say('focus_moreNo'), expr: 'neutral' }); return; }
    const r = World.focusMore(S, Clock.now());
    if (r.ok) { wakeLock(true); await D.line({ who: 'sub', text: r.text, expr: 'happy' }); }
  } finally { D.close(); save(); refresh(); }
}
// (up past their bedtime: told to go to bed. They go, with or without attitude; ask for five more minutes; or, naughty enough, refuse)
async function bedNow() {
  const D = talker();
  try {
    await D.line({ who: 'you', text: 'It’s past your bedtime. Bed. Now.', react: 'pout' });
    await answer(D, 'sleep', World.chore(S, 'sleep', 'tell', Clock.now()));
  } finally { D.close(); }
}
async function refused(D, r) { if (r.text) await D.line({ who: 'sub', text: r.text, expr: 'sulk' }); else toast(REFUSED[r.reason] || 'Not now.'); }
// (told to do it now: they do it, with or without attitude; say later; do half and say it's done; bargain; or refuse, which is bratting)
async function answer(D, what, r) {
  if (!r.ok) { keep(what, false); return refused(D, r); }
  // (the washing-up and tidying: started, and played out in the room as long as they take; the rest, done there and then)
  const onIt = !!(r.started && TIMED[what]), mins = onIt ? Math.max(1, Math.round((r.until - Clock.now()) / World.MIN)) : 0;
  const act = () => { if (onIt) return toast(`${name()}’s on ${CHORE_NAME[what]}: about ${mins === 1 ? 'a minute' : mins + ' minutes'}.`, 3000);
    Sound.play('done'); if (DONE_ACT[what]) room.act(DONE_ACT[what]); };
  if (r.answer === 'does' || r.answer === 'deal') {
    await D.line({ who: 'sub', text: r.text, expr: r.answer === 'deal' ? 'happy' : 'shy' }); act();
    if (r.answer === 'deal' && S.flags.owed) toast(`A deal: ${S.flags.owed.what} with {them}, within six hours.`, 3200);
  } else if (r.answer === 'attitude') {
    await D.line({ who: 'sub', text: r.text, expr: 'defiant' }); act();
    toast((onIt ? 'On it, with attitude.' : 'Done, with attitude.') + (r.breach ? ' That’s the manners rule broken.' : ''), 3000);
  } else if (r.answer === 'later' && what === 'sleep') {
    // (five more minutes: given, or not, and they go now)
    keep(what, false); await D.line({ who: 'sub', text: r.text, expr: 'neutral' }, 'choices');
    const c = await D.choose([{ label: 'Five minutes, then', v: true }, { label: 'No. Now.', v: false }]);
    await D.line({ who: 'you', text: c.v ? 'Five minutes. Then bed.' : 'No. Bed, now.', react: c.v ? 'soft' : 'pout' });
    const b = World.bedLater(S, c.v, Clock.now());
    if (b.text) await D.line({ who: 'sub', text: b.text, expr: 'pout' });
    else toast(`${name()} says ${theyre()} going. Give ${pr().them} a few minutes.`, 3000);
  } else if (r.answer === 'later') {
    keep(what, false); await D.line({ who: 'sub', text: r.text, expr: 'neutral' });
    toast(what === 'sleep' ? `${name()} says ${theyre()} going. Give ${pr().them} a few minutes.` : `${name()} says ${pr().they}’ll do it. Give ${pr().them} half an hour.`, 3000);
  } else if (r.answer === 'half') {
    await D.line({ who: 'sub', text: r.text, expr: 'smug' }); act();
  } else if (r.answer === 'bargain') {
    await D.line({ who: 'sub', text: r.text, expr: 'smug' }, 'choices');
    const o = await D.choose([{ label: 'Deal', v: true }, { label: 'No deals', v: false }]);
    await D.line({ who: 'you', text: o.v ? 'Deal.' : 'No deals. Just do it.', react: o.v ? 'happy' : 'pout' });
    keep(what); return answer(D, what, World.chore(S, what, 'tell', Clock.now(), { deal: o.v }));
  } else if (r.answer === 'refuses') {
    await D.line({ who: 'sub', text: r.text, expr: 'defiant' }, 'choices');
    toast('That’s refusing to do as {theyre} asked: a rule broken.', 3000);
    const p = S.pending.find(x => x.id === r.brat); if (p) await answerBrat(D, p); else keep(what, false);
  }
}
// (the plant: how it looks, and what to do about it)
const PLANT = { fine: 'The plant’s doing well. The soil’s damp.', dry: 'The soil’s dry. It could do with a drink.', drooping: 'It’s drooping. It hasn’t been watered for a few days.',
  yellowing: 'Its leaves are going yellow. It’s been dry for days.', dying: 'It’s nearly dead. If it isn’t watered soon, it won’t come back.', dead: 'The plant’s dead.' };
function plantSheet() {
  const C = World.choreState(S), P = C.plant;
  sheet('The plant', (body, sh) => {
    body.appendChild(el('p', null, PLANT[P] + (P === 'dead' ? (C.replaceable ? ' You could get another.' : ' Give it a day, then you could get another.') : '')));
    if (S.room.plant.reminded && P !== 'dead') body.appendChild(el('p', 'small', 'You’ve reminded {them} to keep it watered.'));
    const l = el('div', 'list'), add = (label, fn) => l.appendChild(btn(label, 'wide', () => { sh.close(); flow(fn); }));
    if (P !== 'fine' && free()) add('Ask {them} about it', plantAsk);
    if (P !== 'fine' && P !== 'dead' && free()) add('Ask {them} to water it now', plantTell);
    if (P !== 'fine' && P !== 'dead' && free()) add('Remind {them} to keep it watered', plantRemind);
    if (P !== 'fine' && P !== 'dead') add('Water it yourself', async () => { World.chore(S, 'plant', 'water', Clock.now()); toast('You water the plant.'); });
    if (C.replaceable) add('Get a new plant', async () => { World.chore(S, 'plant', 'replace', Clock.now()); toast('A new plant, in the corner by the desk.'); });
    if (l.children.length) body.appendChild(l);
  });
}
async function plantAsk() {
  const D = talker();
  try {
    await D.line({ who: 'you', text: S.room.plant.dead ? 'The plant’s died.' : 'Have you been watering the plant?', react: 'concerned' });
    const r = World.chore(S, 'plant', 'ask', Clock.now());
    if (r.ok === false) return await refused(D, r);
    if (r.dead || r.answer === 'owned') { await D.line({ who: 'sub', text: r.text, expr: 'shy' }); return; }
    await D.line({ who: 'sub', text: r.text, expr: 'neutral' }, 'choices');
    const o = await D.choose([{ label: 'Show {them} the soil', v: 'press' }, { label: 'Take {their} word for it', v: 'believe' }]);
    if (o.v === 'believe') { World.chore(S, 'plant', 'believe', Clock.now()); await D.line({ who: 'you', text: 'All right.', react: 'soft' }); return; }
    const p = World.chore(S, 'plant', 'press', Clock.now());
    await D.line({ who: 'you', text: 'The soil’s bone dry. Try again.', react: 'wince' });
    if (p.shown) { await D.line({ who: 'sub', text: p.text, expr: 'teary' }); toast('Caught in a lie. That’s a breach of its own.', 3200); }
  } finally { D.close(); }
}
async function plantTell() {
  const D = talker();
  try {
    await D.line({ who: 'you', text: 'The plant needs watering. Now, please.', react: 'pout' });
    await answer(D, 'plant', World.chore(S, 'plant', 'tell', Clock.now()));
  } finally { D.close(); }
}
async function plantRemind() {
  const D = talker();
  try {
    await D.line({ who: 'you', text: 'Keep the plant watered, please. Every few days.', react: 'soft' });
    const r = World.chore(S, 'plant', 'remind', Clock.now());
    if (!r.ok) return await refused(D, r);
    await D.line({ who: 'sub', text: r.text, expr: r.sass ? 'defiant' : 'shy' });
    if (r.breach) toast('That’s the manners rule broken.', 3000);
  } finally { D.close(); }
}
// The paddle or the belt, open for them (js/world.js's gates) and picked for the first time: you ask first. Yes, and it's theirs for good;
// not yet, and it can be asked again in a week. In the Correct sheet, before it starts (askFirst); partway through, in the spanking itself.
const IMPL_NAME = Sub.IMPL_NAME, IMPL_LABEL = Sub.IMPL_LABEL;
function askGate(k) { const yours = you('trust_ask', { fills: { impl: IMPL_NAME[k] } }), r = World.consent(S, k, Clock.now()); save(); return Object.assign({ you: yours }, r); }
// (before a correction, picked in the sheet: asked; not yet, and you choose again from what's theirs)
async function askFirst(k, cur) {
  const D = talker();
  try {
    const r = askGate(k);
    await D.line({ who: 'you', text: r.you, react: 'concerned' });
    if (!r.ok) { toast('Not now.'); return 'hand'; }
    await D.line({ who: 'sub', text: r.text, expr: r.yes ? 'shy' : 'concerned' });
    if (r.yes) { await D.line({ who: 'you', text: you('trust_thanks'), react: 'tender' }); toast(`${cap(IMPL_NAME[k])} is in your terms with ${name()} now.`, 3200); return k; }
    await D.line({ who: 'you', text: you('trust_fine'), react: 'soft' }, 'choices');
    const c = await D.choose(S.sub.limits.implements.map(i => ({ label: i === 'hand' ? 'My hand' : IMPL_LABEL[i], v: i })), null, 'Not yet. With what, then?');
    return c.v;
  } finally { D.close(); }
}
// Their pages, answered (World.answerPage): up in the morning, a hello back (and, late, that they overslept); a mealtime, coming up to
// make it (the Feed menu, after), or telling them to make themselves something.
async function pageFlow(id) {
  const p = S.pending.find(x => x.id === id && x.kind === 'page'); if (!p) return;
  const D = talker(); let feed = false;
  try {
    await D.line({ who: 'sub', text: p.text, expr: p.what === 'meal' ? 'wistful' : p.late ? 'shy' : 'happy' }, 'choices');
    const opts = p.what === 'up' ? [{ label: 'Morning', v: 'morning' }].concat(p.late ? [{ label: 'You overslept', v: 'overslept' }] : [])
      : p.what === 'proud' ? [{ label: 'Well done', v: 'praise' }, { label: 'Good', v: 'nod' }]
      : [{ label: 'Coming up', v: 'coming' }, { label: 'Make yourself something', v: 'self' }];
    const o = await D.choose(opts);
    const r = World.answerPage(S, id, o.v, Clock.now()); save(); refresh();
    if (!r.ok) return;
    await D.line({ who: 'you', text: r.say });
    if (r.text) await D.line({ who: 'sub', text: r.text, expr: o.v === 'overslept' ? 'shy' : o.v === 'nod' ? 'neutral' : 'happy' });
    // (now and then, they ask about you: no score, just them caring back)
    if (r.ask) {
      await D.line({ who: 'sub', text: r.ask.text, expr: 'concerned' }, 'choices');
      const a = await D.choose(r.ask.key === 'slept' ? [{ label: 'Like a log', v: true }, { label: 'Not really', v: false }] : [{ label: 'Yes, I have', v: true }, { label: 'Not yet', v: false }]);
      const y = World.youAnswer(S, r.ask.key, a.v, Clock.now()); save();
      await D.line({ who: 'sub', text: y.text, expr: a.v ? 'happy' : 'concerned' });
    }
    if (o.v === 'praise') { Sound.play('care'); room.emote('e_sparkle', 1.6, 'Proud of {themself}, and you noticed.'); }
    feed = o.v === 'coming';
  } finally { D.close(); if (feed) setTimeout(feedSheet, 300); }
}
async function requestFlow(id) {
  const p = S.pending.find(x => x.id === id); if (!p) return;
  if (p.what === 'salve') return salveAsked(p);
  if (p.what === 'maintenance' || p.what === 'scene') return sceneAsked(p);
  if (p.what === 'illTv' || p.what === 'illBook') return illAsked(p);
  if (p.what === 'illUp') return illUpAsked(p);
  if (p.what === 'cuddle') return cuddleAskedFlow(p);
  if (p.what === 'again') return againFlow(p.id);
  if (p.what === 'privileges') return backAskedFlow(p);
  const D = talker();
  try {
    await D.line({ who: 'sub', text: p.text, expr: 'shy' }, 'choices');
    const o = await D.choose([{ label: 'Yes, go on', v: true }, { label: 'Not now', v: false }], null, groundedNote('treat'));
    World.answer(S, id, o.v, Clock.now());
    await D.line({ who: 'sub', text: o.v ? 'Thank you!' : 'Okay.', expr: o.v ? 'happy' : 'pout' });
    if (o.v) room.act('treat');
  } finally { D.close(); }
}
// (asked for a cuddle: yes, and they're cuddled up; not now, and a need goes unmet, or a whine gets nowhere)
async function cuddleAskedFlow(p) {
  const D = talker(); let yes = false;
  try {
    await D.line({ who: 'sub', text: p.text, expr: p.whine ? 'pout' : 'shy' }, 'choices');
    yes = (await D.choose([{ label: 'Come here', v: true }, { label: 'Not now', v: false }])).v;
    if (!yes) {
      const r = World.answer(S, p.id, false, Clock.now()); save(); refresh();
      await D.line({ who: 'you', text: you(p.whine ? 'cuddle_noWhine' : 'cuddle_no'), react: 'soft' });
      await D.line({ who: 'sub', text: (r && r.text) || 'Okay.', expr: p.whine ? 'sulk' : 'sad' });
    }
  } finally { D.close(); }
  if (yes) { World.answer(S, p.id, true, Clock.now()); await cuddleScene({ asked: true, whine: !!p.whine }); }
}
// (grounded, asking for their privileges back: yes, and they have them; not till it's up)
async function backAskedFlow(p) {
  const D = talker();
  try {
    await D.line({ who: 'sub', text: p.text, expr: p.whine ? 'pout' : 'wistful' }, 'choices');
    const o = await D.choose([{ label: 'Yes, have them back', v: true }, { label: 'Not till it’s up', v: false }], null, groundedNote('privileges'));
    const r = World.answer(S, p.id, o.v, Clock.now()); save(); refresh();
    if (!r) return;
    if (o.v && r.ok) {
      await D.line({ who: 'you', text: you('unground'), react: 'soft' });
      await D.line({ who: 'sub', text: r.text, expr: r.earned ? 'happy' : 'smug' });
      backToast(r);
    } else if (!o.v) {
      await D.line({ who: 'you', text: you(p.whine ? 'back_noWhine' : 'back_no'), react: p.whine ? 'neutral' : 'soft' });
      await D.line({ who: 'sub', text: r.text || 'Okay.', expr: p.whine ? 'sulk' : 'neutral' });
    } else if (r.reason) toast(REFUSED[r.reason] || 'Not now.');
  } finally { D.close(); }
}
// (asked for some cream on their marks: yes, and they're across your lap; not now, and they won't ask again for a while)
async function salveAsked(p) {
  const D = talker(); let yes = false;
  try {
    await D.line({ who: 'sub', text: p.text, expr: 'shy' }, 'choices');
    yes = (await D.choose([{ label: 'Yes, come here', v: true }, { label: 'Not now', v: false }])).v;
    if (!yes) {
      World.answer(S, p.id, false, Clock.now()); save(); refresh();
      await D.line({ who: 'you', text: you('salve_no'), react: 'soft' }); await D.line({ who: 'sub', text: say('askSalve_no') || 'Okay.', expr: 'pout' });
    }
  } finally { D.close(); }
  if (yes) await checkFlow({ asked: true, id: p.id });
}
// After a spanking, before its aftercare: up from your lap, waiting; you add lines or corner time (aftercare when they're done), take their
// privileges (aftercare when they have them back), send them straight to bed near their bedtime (aftercare in the morning), or end it there. → whether aftercare comes now.
const FOLLOW = { lines: 'Lines, then aftercare', corner: 'Corner time, then aftercare', privileges: 'No privileges till tomorrow (aftercare then)', bed: 'Straight to bed (aftercare in the morning)', end: 'End it there' };
async function followFlow(id) {
  const ks = World.followUps(S, id, Clock.now()); if (ks.length < 2) return true;
  const D = talker();
  try {
    await D.line({ who: 'sub', text: say('follow_wait') || '…', expr: 'teary' }, 'choices');
    // (corner time, bare, if their terms allow it)
    const opts = ks.flatMap(k => k === 'corner' && Sub.allows(S.sub, 'corner', 'bare') ? [{ label: FOLLOW.corner, v: k }, { label: 'Corner time, bare, then aftercare', v: k, bare: true }] : [{ label: FOLLOW[k], v: k }]);
    const o = await D.choose(opts);
    const r = World.followUp(S, id, o.v, { bare: !!o.bare }, Clock.now()); save(); refresh();
    if (o.v === 'end') return true;
    await D.line({ who: 'you', text: you('follow_' + o.v + (o.bare ? 'Bare' : '')), react: o.v === 'bed' ? 'sad' : 'wistful' });
    await D.line({ who: 'sub', text: say('follow_' + o.v) || 'Yes.', expr: r && r.stings ? 'hurt' : 'sad' });
    if (o.v === 'lines' || o.v === 'corner') { toast(`Aftercare when ${theyre()} done.`, 2800); return false; }
    if (o.v === 'bed') { toast(`Aftercare in the morning, when ${pr().they} wake${pr().s}.`, 3000); return false; }
    if (o.v === 'privileges') { toast(`Aftercare when ${pr().they} ${pr().has} ${pr().their} privileges back, at ${hhmm(World.localMin(r.back, S.clock.tz))}.`, 3400); return false; }
    return true;
  } finally { D.close(); }
}
// Aftercare: their opening; your answer, one of three; their last word. Then they're free; for a few minutes, a meal or a cuddle is eating
// with you, sitting with you.
async function aftercareFlow(id) {
  const steps = World.aftercareSteps(S, id); if (!steps) return;
  const D = talker(), approaches = [];
  try { await Talk.play(steps, D.io({ took: o => { if (o.approach) approaches.push(o.approach); } })); }
  finally { D.close(); }
  const r = World.aftercare(S, { id, approaches }, Clock.now()); save(); refresh();
  if (r && r.learned) toast(`That’s what helps ${pr().them} most afterwards. You’ll remember.`, 3400);
  else if (r) toast(`A meal or a cuddle, in the next few minutes, would mean more now.`, 3400);
}
// The serious talk: listen and put it right, or don't.
async function seriousTalk() {
  const D = talker();
  try {
    await D.line({ who: 'sub', text: say('talk_' + S.bond.reason) || 'We need to talk.', expr: 'concerned' }, 'choices');
    const o = await D.choose([{ label: 'Listen, and put it right', v: 'listen' }, { label: 'Not now', v: 'later' }, { label: 'Dismiss it', v: 'dismiss' }]);
    if (o.v === 'later') return;
    const r = World.talk(S, o.v, Clock.now());
    if (o.v === 'listen') await D.line({ who: 'you', text: 'I’m listening. Tell me all of it.', react: 'teary' });
    await D.line({ who: 'sub', text: r.text, expr: r.ended ? 'sad' : 'teary' });
    if (r.ended) { D.close(); return ending(); }
  } finally { D.close(); }
}
function ending() {
  room = null; save();
  const s = screen(), c = el('div', 'center'); s.appendChild(c);
  const cv = el('canvas'); const P = Figure.portrait(S.sub.look, { body: S.sub.body, expr: 'sad' }); Pix.toCanvas(P.data, P.w, P.h, cv);
  const last = Memory.last(S.memory, 'ended');
  c.append(cv, el('h1', 'title', `${name()} has gone`));
  const p = el('div', 'panel'); p.append(el('p', null, endWhy(last && last.d.reason)), el('small', null, 'What happened between you is in the save. You can keep it, and start again.')); c.appendChild(p);
  const row = el('div', 'row'); row.append(btn('Keep the save', '', exportSave), btn('Start again', 'go', startOver)); c.appendChild(row);
}
function endWhy(r) {
  return { unfair: '{They} {was} punished for things {they} hadn’t done, or far past what {they} had, too often.', harsh: 'It was too harsh, too often.', word: '{They} needed {their} word too often.',
    neglect: '{They} {was} left alone too long.', hurt: '{Their} feelings for you wore away: hurt after hurt, and not enough put right.', slack: 'You never held {them} to anything. That’s what {they} asked you for.', collapse: 'The trust between you fell apart.' }[r] || 'It wasn’t working, and {they} ended it.';
}

// ═══ Sheets ═══
// Feeding them, looking after them, playing with them: a sheet each.
// (talking to them is tapping them)
const FEED = [['meal', 'Meal'], ['snack', 'Snack'], ['treat', 'Treat'], ['water', 'Water']], CARE = [['bath', 'Bath'], ['praise', 'Praise'], ['cuddle', 'Cuddle']];
const REFUSED = { tired: '{Theyre} shattered.', close: 'Not now: {theyre} not feeling close enough.', terms: 'Not in {their} terms.', aftercare: 'Aftercare first.', asked: 'You asked a little while ago. Give {them} a while.', drinking: '{Theyre} still drinking the last one.', notIll: '{Theyre} not poorly.', noMarks: 'There’s nothing left to see. The marks have gone.', scene: 'Not now.', notLate: 'It’s not past {their} bedtime.', asleep: '{Theyre} asleep.', corner: '{Theyre} in the corner.', lines: '{Theyre} doing {their} lines.', eating: '{Theyre} eating. It’ll keep till {theyve} finished.', chore: '{Theyre} in the middle of a chore. It’ll keep till {theyve} finished.', gone: '{Theyve} gone.', out: '{Theyre} at work.', poorly: '{Theyre} poorly, in bed. That can wait till {theyre} better.',
  cuddling: 'You’re cuddled up with {them}. Finish that first.', soupLater: 'Not hungry enough for soup yet.', noTv: '{They} can’t see the telly from bed. Bring it round first.', noBook: 'There’s no book by the bed. Bring {them} one first.', notIll: '{Theyre} not poorly.', already: 'It’s there already.' };
// (playing with you happens where the game is)
const PLAY_AT = { 'a film': { at: 'sofa', tv: true }, 'video games': { at: 'desk', pc: true }, cards: { at: 'table', prop: 'patience' }, drawing: { at: 'table', prop: 'drawing' },
  'a puzzle': { at: 'table', prop: 'jigsaw' }, 'a board game': { at: 'rugSit' } };
// Their needs: what each one is, how it stands, and what fills it (a tap on the bar of needs).
const NEED_HELP = {
  fed: P => `Meals, snacks and treats, from Feed. Hungry with nobody about, ${P.they}’ll make ${P.themself} something scrappy, and leave the dishes.`,
  rest: P => `Sleep. ${cap(P.they)} go${P.es} to bed at ${P.their} bedtime, and nap${P.s} if ${theyre()} worn out. Playing tires ${P.them} a little.`,
  clean: P => `A bath, from Care. ${cap(P.they)}’ll have a wash on ${P.their} own now and then. Left grubby or worn out, ${P.they} can catch a cold.`,
  attention: P => `Your time: talking to ${P.them} (tap ${P.them}), Care and Play. It drains slowly while you’re here, and faster while you’re away${S.schedule.work ? `; at work, slower than that` : ''}.`,
  structure: P => `Rules kept, and you being consistent. It rises when ${P.they} keep${P.s} a rule, and when you praise ${P.them}, tuck ${P.them} in, ask ${P.them} to do a chore, tidy up together, answer ${P.their} bratting firmly, or correct ${P.them} fairly. It falls when something ${P.they}’${P.has === 'have' ? 've' : 's'} done goes unanswered for a day, or when you ignore ${P.their} bratting.`,
  fun: P => `Playing with ${P.them}, from Play, or something of ${P.their} own: the telly, a game, a book. ${cap(P.their)} own pastimes only take it so far; playing with you tops it up.`,
};
const needWord = v => (v < 0.2 ? 'Low' : v < 0.4 ? 'Getting low' : v > 0.8 ? 'Full' : 'Fine');
function needsSheet() {
  if (modal) return;
  guideDone('needs');
  sheet('{Their} needs', body => {
    const l = el('div', 'list needs');
    for (const k of NEEDS_SHOWN) {
      const v = S.needs[k], r = el('div', 'li'), m = el('div', 'meter' + (v < 0.2 ? ' bad' : v < 0.4 ? ' warn' : '')), i = el('i'), txt = el('div', 'grow');
      i.style.width = Math.round(v * 100) + '%'; m.appendChild(i);
      const head = el('div', 'nh'); head.append(el('b', null, Needs.LABELS[k]), el('small', null, needWord(v))); txt.append(head, m, el('small', null, NEED_HELP[k](pr())));
      r.append(img(k), txt); l.appendChild(r);
    }
    body.appendChild(l);
    body.appendChild(el('p', 'small', `Short of these, above all structure, then attention and fun, ${name()} gets restless and starts to brat. Away stops ${pr().their} clock: nothing drains while you’re gone.`));
  });
}
function lowNote(body) {
  const n = NEEDS_SHOWN.filter(k => S.needs[k] < 0.35).map(k => Needs.LABELS[k].toLowerCase());
  if (n.length) body.appendChild(el('p', 'small', 'Running low: ' + n.join(', ') + '.')).style.marginTop = 'calc(var(--u) * 6)';
}
// (grounded: a word first, before what they've lost; it's still yours to give)
function remind(sh, what, back, go) {
  const note = groundedNote(what); if (!note) return false;
  sh.body.innerHTML = ''; sh.body.appendChild(el('p', null, note));
  const row = el('div', 'row end'); row.style.marginTop = 'calc(var(--u) * 6)';
  row.append(btn(what === 'treat' ? 'Not now' : 'Something else', '', back), btn(what === 'treat' ? 'Give it anyway' : what === 'a film' ? 'Watch it anyway' : 'Play anyway', 'go', () => { sh.close(); go(); }));
  sh.body.appendChild(row);
  return true;
}
function grid(body, items, pick) {
  const g = el('div', 'grid3');
  for (const [k, label, icon] of items) { const b = btn('', '', () => pick(k)); b.append(img(icon || k, 2), el('span', null, label)); b.dataset.k = k; g.appendChild(b); }
  body.appendChild(g);
}
// (a list to choose from: what to make, what to play; their favourite starred, once you know it)
function choices(sh, title, list, fav, pick) {
  sh.body.innerHTML = ''; sh.body.appendChild(el('div', 'group', title));
  const l = el('div', 'list');
  for (const x of list) { const b = btn(cap(x) + (x === fav ? ' ★' : ''), 'wide', () => pick(x)); b.style.justifyContent = 'flex-start'; l.appendChild(b); }
  sh.body.appendChild(l);
}
// (what to make: breakfast, something light, or a proper meal, the one for the time of day open first; each dish, how filling it is and
// whether it's good for them or comfort food; the favourite of each kind starred, once you know it)
const MEAL_TABS = [['breakfast', 'Breakfast'], ['light', 'Something light'], ['main', 'A proper meal']];
const FILL_WORD = f => (f >= 0.7 ? 'hearty' : f >= 0.5 ? 'filling' : 'light');
function mealChoices(sh, kind) {
  const K = S.memory.known, now = World.mealNow(S, Clock.now());
  sh.body.innerHTML = ''; sh.body.appendChild(el('div', 'group', 'What to make'));
  const tabs = el('div', 'seg'); for (const [k, l] of MEAL_TABS) tabs.appendChild(btn(l, k === kind ? 'on' : '', () => mealChoices(sh, k))); sh.body.appendChild(tabs);
  const l = el('div', 'list'); l.style.marginTop = 'calc(var(--u) * 5)';
  for (const d of Sub.DISHES.filter(x => x.kind === kind)) {
    const b = btn('', 'wide', () => { sh.close(); doCare('meal', d.name); }); b.style.justifyContent = 'space-between';
    const note = [cap(FILL_WORD(d.fill)), d.good > 0 ? 'good for {them}' : d.good < 0 ? 'comfort food' : null].filter(Boolean).join(' · ');
    b.append(el('span', null, cap(d.name) + (K[World.FAV_KEY[kind]] === d.name ? ' ★' : '')), el('span', 'state', note)); l.appendChild(b);
  }
  sh.body.appendChild(l);
  if (kind !== now) sh.body.appendChild(el('p', 'small', kind === 'breakfast' ? 'Breakfast, at this time of day? Why not.' : 'Not what {they}’d usually have now, but {they} won’t mind.'));
}
function feedSheet() {
  if (modal || atWork()) return;
  if (S.ill) return doCare('meal', 'soup');
  const sh = sheet('Feed {them}', body => { grid(body, FEED, pick); if (S.ill) body.appendChild(el('p', 'small', '{Theyre} poorly: a meal is soup, in bed.')); lowNote(body); });
  function pick(k) {
    if (k === 'meal' && S.ill) { sh.close(); return doCare('meal', 'soup'); }
    if (k === 'meal') return mealChoices(sh, World.mealNow(S, Clock.now()));
    if (remind(sh, k, () => sh.redraw(), () => doCare(k))) return;
    sh.close(); doCare(k);
  }
}
function careSheet() {
  if (modal || atWork()) return;
  if (S.ill) return illCuddle();
  // (cream while they're marked; worn out in the evening, an early night)
  const st = World.status(S), items = CARE.concat(st.marks ? [['salve', 'Cream']] : [], st.earlyNight ? [['night', 'Early night', 'rest']] : []);
  const sh = sheet('Look after {them}', body => {
    // (a cuddle: cuddled up on the sofa, for as long as you like (careCuddle))
    grid(body, items, k => { sh.close(); if (k === 'salve') flow(() => checkFlow({ offer: true })); else if (k === 'night') flow(earlyNightFlow); else if (k === 'cuddle') careCuddle(); else doCare(k); });
    if (S.ill) body.appendChild(el('p', 'small', '{Theyre} poorly: a cuddle, or a talk, helps {them} get better. A bath can wait.'));
    if (st.earlyNight) body.appendChild(el('p', 'small', '{Theyre} worn out. An early night is a kindness, not a consequence: nothing’s owed, and {they}’ll be glad of it.'));
    lowNote(body);
  });
}
const FOCUS_OF = { 'a film': 'tv', 'video games': 'games', drawing: 'drawing' };
// (one of the Play menu's, played: time together for as long as you choose, or a game there and then; inside a flow)
const playWith = (x, o) => (FOCUS_OF[x] ? suggestTalk(FOCUS_OF[x], Object.assign({ withYou: true }, o)) : x === 'cards' ? snapFlow({}) : x === 'a puzzle' ? puzzleFlow({}) : x === 'a board game' ? raceFlow({}) : doCare('play', x));
// (along the top, time together: the telly, a video game, drawing, as long as you choose (the focus timer); below, the games, played there and
// then: Snap, a puzzle, a board game. Their favourite starred, once you know it.)
const PLAY_TOGETHER = [['a film', 'Watch TV', 'telly'], ['video games', 'Video games', 'pc'], ['drawing', 'Drawing', 'pencil']];
const PLAY_GAMES = [['cards', 'Snap', 'cards'], ['a puzzle', 'A puzzle', 'jigsaw'], ['a board game', 'A board game', 'board']];
// (poorly: no games, but company in bed, the telly or a book, which is looking after them too)
const PLAY_ILL = [['tv', 'Watch TV', 'telly'], ['reading', 'A book', 'book']];
function playSheet() {
  if (modal || atWork()) return;
  if (S.ill) return sheet('Keep {them} company', (body, sh) => {
    grid(body, PLAY_ILL, k => { sh.close(); keepCompany(k); });
    body.appendChild(el('p', 'small', `${cap(theyre())} poorly, and not up to a game till ${theyre()} better. Sitting with ${pr().them} in bed, for as long as you choose with the app open, is looking after ${pr().them} too.`));
  });
  sheet('Play with {them}', (body, sh) => list(sh));
  const go = x => flow(() => playWith(x));
  function list(sh) {
    const fav = S.memory.known.pastime, star = xs => xs.map(([k, label, icon]) => [k, label + (k === fav ? ' ★' : ''), icon]);
    const pick = x => { if (remind(sh, x, () => list(sh), () => go(x))) return; sh.close(); go(x); };
    sh.body.innerHTML = '';
    sh.body.appendChild(el('div', 'group', 'Time together'));
    grid(sh.body, star(PLAY_TOGETHER), pick);
    sh.body.appendChild(el('p', 'small', `With ${pr().them} for as long as you choose, with the app open.`));
    sh.body.appendChild(el('div', 'group', 'Games'));
    grid(sh.body, star(PLAY_GAMES), pick);
    // (doing it together: tidying, the desk, winding down in their last hour, a walk)
    sh.body.appendChild(el('div', 'group', 'Doing it together'));
    const wind = World.windTime(S, Clock.now());
    grid(sh.body, DO_TOGETHER.filter(([k]) => k !== 'wind' || wind), k => { sh.close(); flow(() => togetherFlow(k)); });
    sh.body.appendChild(el('p', 'small', 'Real things, side by side: tidy up, get on at the desk, wind down, or go out for a walk. Nothing checks it.'));
    lowNote(sh.body);
  }
}
// The fade (js/world.js's intimacy): never shown. By day, black over the room for the afternoon in bed together, a line to say when
// you'll both be up; the app can be closed. By night, black a moment, then their line, and maybe "Again?"; then they're tucked in.
function fadeOverlay(on, text) {
  let v = $('#fade');
  if (!on) { if (v) { v.classList.add('gone'); setTimeout(() => v.remove(), 900); } return; }
  if (!v) {
    v = el('div', 'fade gone'); v.id = 'fade'; v.appendChild(el('p'));
    // (the sandbox: its clock controls are under this, so a way to the end of it)
    if (SANDBOX) v.appendChild(btn('Skip to the end', '', () => { if (S.activity.abed) { SBX.t = Math.max(SBX.t, S.activity.until + 30000); refresh(); } }));
    document.body.appendChild(v); requestAnimationFrame(() => v.classList.remove('gone'));
  }
  const A = S.activity;
  $('p', v).textContent = text || (A.abed ? `An afternoon in bed together. Back about ${hhmm(World.localMin(A.until, S.clock.tz))}. You can close the app.` : '');
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function fadeFlow(r) {
  save(); refresh();
  if (!r || !r.ok) { toast(pn(REFUSED[r && r.reason] || 'Not now.')); return; }
  Sound.play('goodnight');
  if (!r.night) { fadeOverlay(true); return; }
  fadeOverlay(true, 'Later.'); await wait(2600); fadeOverlay(false); await wait(700);
  if (r.again) {
    const D = talker(); let yes = false;
    try {
      await D.line({ who: 'sub', text: r.text, expr: 'tender', blush: 1 }, 'choices');
      yes = (await D.choose([{ label: 'Yes', v: true }, { label: 'Not now: sleep', v: false }])).v;
      if (!yes) { const n = World.intimacyNo(S, Clock.now()); save(); await D.line({ who: 'sub', text: n.text, expr: 'sleepy' }); }
    } finally { D.close(); }
    if (yes) return fadeFlow(World.intimacy(S, Clock.now(), { from: 'again' }));
  } else bubble(r.text, 'sleepy');
  room.emote('e_heart', 1.6, 'Tucked in.'); toast('An early night together. Tucked in, and the lamp off.', 2600);
}
// (theirs, after an afternoon in bed: again?)
async function againFlow(id) {
  const p = S.pending.find(x => x.id === id); if (!p) return;
  const D = talker(); let r = null;
  try {
    await D.line({ who: 'sub', text: p.text, expr: 'tender', blush: 1 }, 'choices');
    const c = await D.choose([{ label: 'Yes', v: true }, { label: 'Not now', v: false }]);
    r = World.intimacyAgain(S, id, c.v, Clock.now()); save();
    if (!c.v && r.text) await D.line({ who: 'sub', text: r.text, expr: 'pout' });
  } finally { D.close(); }
  if (r && r.ok && r.until != null || (r && r.ok && r.night)) return fadeFlow(r);
  if (r && !r.ok && r.reason !== 'gone') toast(pn(REFUSED[r.reason] || 'Not now.'));
}
// Doing it together (js/world.js's togetherStart, walk, woundDown): tidying, ten minutes; the desk, a block or two; winding down, in their
// last hour, reading together or a cuddle on the sofa; a walk, the two of you out for half an hour, the app closed.
const DO_TOGETHER = [['tidy', 'Tidy up', 'tidy'], ['desk', 'At the desk', 'pc'], ['wind', 'Wind down', 'e_zzz'], ['walk', 'A walk', 'away']];
const TOGETHER_NO = { tidy: 'Nothing to tidy: the room’s straight, and the sink’s empty.', late: 'Too late for a walk.', busy: '{Theyre} busy just now.', ill: '{Theyre} poorly.' };
async function togetherFlow(k) {
  const now = Clock.now();
  if (k === 'walk') {
    const r = World.walk(S, now); save(); refresh();
    if (!r.ok) { if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : 'neutral'); else toast(pn(TOGETHER_NO[r.reason] || REFUSED[r.reason] || 'Not now.')); return; }
    Sound.play('care'); bubble(r.text, 'happy');
    toast(`Out for a walk together, back about ${hhmm(World.localMin(r.until, S.clock.tz))}. Close the app and go: the room’s empty till you’re both back.`, 4600);
    return;
  }
  if (k === 'wind') {
    const D = talker(); let c;
    try {
      await D.line({ who: 'you', text: 'Let’s wind down together.', react: 'soft' }, 'choices');
      c = await D.choose([{ label: 'Read together', v: 'read' }, { label: 'A cuddle on the sofa', v: 'cuddle' }, { label: 'Never mind', v: null }]);
      if (c.v) { const r = World.woundDown(S, Clock.now()); save(); if (r.ok) await D.line({ who: 'sub', text: say('wind_together'), expr: 'happy' }); }
    } finally { D.close(); }
    if (c && c.v === 'read') return suggestTalk('reading', { withYou: true });
    if (c && c.v === 'cuddle') return careCuddle();
    return;
  }
  let mins = 10;
  if (k === 'desk') {
    const D = talker();
    try {
      await D.line({ who: 'sub', text: say('focus_ask_desk'), expr: 'happy' }, 'choices');
      const c = await D.choose([{ label: '25 minutes', v: 25 }, { label: 'Two blocks, with a break', v: 55 }, { label: 'Never mind', v: 0 }]);
      mins = c.v;
    } finally { D.close(); }
    if (!mins) return;
  }
  const r = World.togetherStart(S, k, mins, Clock.now()); save(); refresh();
  if (!r.ok) { if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : 'neutral'); else toast(pn(TOGETHER_NO[r.reason] || REFUSED[r.reason] || 'Not now.')); return; }
  wakeLock(true); Sound.play('care'); bubble(r.text, 'happy');
  toast(k === 'tidy' ? `Ten minutes tidying together${r.chore === 'dishes' ? ': the washing-up' : ''}. Keep the app open: leaving ends it.`
    : mins > 25 ? 'Two blocks of 25 at the desk, with a five-minute break between. Keep the app open: leaving ends it.' : '25 minutes at the desk together. Keep the app open: leaving ends it.', 3600);
}
// Grounded: what you'd give that's among the privileges they've lost (a treat; a film or a video game, played with you), said back to you
// before you give it. Only a reminder: what they've lost is still yours to give.
const PRIVILEGE = { treat: 'Treats are', 'a film': 'The telly is', 'video games': 'Games are' };
function groundedNote(what) {
  const until = S.flags.groundedUntil, t = S.clock.t, tz = S.clock.tz;
  if (!(until > t) || !(PRIVILEGE[what] || what === 'privileges')) return null;
  const d = World.dayOf(until, tz) - World.dayOf(t, tz), P = pr();
  const till = `${name()}’s grounded till ${hhmm(World.localMin(until, tz))}${d <= 0 ? '' : d === 1 ? ' tomorrow' : ' the day after tomorrow'}.`;
  return what === 'privileges' ? till : `${till} ${PRIVILEGE[what]} one of the privileges ${P.they}’${P.has === 'have' ? 've' : 's'} lost.`;
}
function doCare(k, what) {
  const o = k === 'meal' ? { food: what } : k === 'play' ? { pastime: what } : {};
  const r = World.care(S, k, Clock.now(), o);
  if (!r.ok) { if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : 'neutral'); else toast(r.reason === 'asleep' && S.pastime ? '{Theyre} in bed, reading. It’ll keep till morning.' : REFUSED[r.reason] || 'Not now.'); save(); refresh(); return; }
  Sound.play(['meal', 'snack', 'treat'].includes(k) ? 'meal' : 'care'); guideDone('care');
  // (a meal, sat down to: played out in the room as long as it takes)
  if (!(k === 'meal' && r.until)) room.act(k === 'water' ? 'glass' : k, null, k === 'play' ? PLAY_AT[r.pastime] : { tv: k === 'meal' && !!r.breach }); bubble(r.text, r.fav ? 'happy' : k === 'praise' ? 'shy' : k === 'cuddle' ? 'tender' : 'happy');
  if (r.nursed) nursedNote();
  if (r.fav) toast(`${cap(what)}: a favourite.`);
  if (r.owed) toast('You’ve kept your end of the deal.');
  if (r.breach) { const m = World.localMin(Clock.now(), S.clock.tz), k = World.mealKind(m), meal = k === 'breakfast' ? 'breakfast' : k === 'main' ? 'dinner' : m >= 11 * 60 && m < 17 * 60 ? 'lunch' : 'supper';
    toast(`The telly’s on through ${meal}. That’s a rule broken.`, 3000); }
  save(); refresh();
}
// Correct: something to answer for; the dynamic (maintenance, a spanking they asked for, or one because you want to); or a role play
// (js/world.js's SCENES). Nothing to answer for, and the first's greyed, saying so; a spanking not in their terms, and so are the others. A
// request (maintenance, or a spanking in fun) goes straight to it.
function correctChoice() {
  if (modal || atWork()) return;
  const n = S.breaches.filter(b => b.status === 'known').length, can = Sub.allows(S.sub, 'spanking');
  sheet('Correct {them}', (body, sh) => {
    const card = (icon, title, note, on, fn) => {
      const c = el('div', 'cons panel' + (on ? '' : ' off')); c.append(img(icon, 2), el('b', null, title), el('span', 'small', note));
      if (on) c.addEventListener('click', () => { sh.close(); fn(); });
      body.appendChild(c);
    };
    card('rule', n ? `Something to answer for (${n})` : 'Something to answer for', n ? `What ${pr().they} ${pr().has} done, and what you give for it.` : 'Nothing to answer for right now.', n > 0, correctSheet);
    card('spanking', 'Dynamic', can ? 'Maintenance; a spanking {they} asked for; or one because you want to.' : 'A spanking isn’t in {their} terms.', can, dynamicSheet);
    card('e_sparkle', 'Role play', can ? 'In character, as play: nothing goes on the list, and there’s no verdict.' : 'A spanking isn’t in {their} terms.', can, rolesSheet);
  }, { centred: true });
}
const SCENE_LIST = ['maintenance', 'asked', 'want', 'late', 'speeding', 'library', 'cards', 'chef'];
const SCENE_ABOUT = {
  maintenance: 'Yours to call, and how much. Part of the dynamic: {they} won’t say no to it, even with marks still fresh. Given as a correction is, {their} word stopping it; then aftercare. Make a habit of it, and {theyll} come to expect it.',
  asked: '{They} asked for it, or {theyve} been angling for it. How you play it is yours. {They} may want more.',
  want: 'You feel like it, and the dynamic allows that. As play: {they} can say no, and that isn’t naughty.',
  late: 'You’re the boss, and {theyre} late for the third time this week. Then over the desk, with the hairbrush {they} keep{s} in {their} work bag.',
  speeding: 'You’re the officer, and {theyve} been pulled over. Then over the bonnet, with your belt.',
  library: 'You’re the librarian, and {their} books are overdue. Then the paddle you keep for persistent late-returners, across your knee, quietly.',
  cards: 'You’re the pit boss, and {theyve} won one hand too many. Then the back room, with your belt.',
  chef: 'You’re the head chef, and {theyve} sent out burnt plates. The wooden spoon, across your knee, with a “Chef” for each.',
};
const COUNT_WORD = { 6: 'Six', 10: 'Ten', 12: 'Twelve', 20: 'Twenty', 30: 'Thirty' };
const sceneTitle = id => World.SCENES[id].label;
// (what the role's part is with, if it's in their terms: the hand, if not)
const partNote = id => { const P = World.SCENES[id].part; return P && P.implement !== 'hand' && !Sub.allows(S.sub, 'spanking', P.implement) ? ` ${cap(IMPL_NAME[P.implement])} isn’t in {their} terms, so it’s an ordinary spanking across your knee.` : ''; };
// (the dynamic: maintenance, yours to call; asked for, once they have; because you want to)
function dynamicSheet() {
  if (modal || atWork()) return;
  sheet('Dynamic', (body, sh) => {
    const l = el('div', 'list');
    // (maintenance comes through their week, on the calendar: the review, or a pattern mid-week)
    const wk = btn('', 'wide scenepick', () => { sh.close(); calendarSheet(0); });
    wk.append(el('b', null, 'Maintenance: see {their} week'), el('small', null, 'It comes through the calendar on the fridge: at the week’s review, or when a pattern shows midweek.')); l.appendChild(wk);
    for (const id of SCENE_LIST.filter(id => World.SCENES[id].group === 'dynamic' && id !== 'maintenance')) {
      const on = id !== 'asked' || World.askedFor(S, Clock.now());
      const b = btn('', 'wide scenepick', () => { sh.close(); flow(() => (id === 'maintenance' ? maintenanceFlow() : sceneFlow(id))); });
      b.append(el('b', null, sceneTitle(id)), el('small', null, on ? SCENE_ABOUT[id] : 'Once {theyve} asked for one.')); b.disabled = !on; l.appendChild(b);
    }
    body.appendChild(l);
    body.appendChild(el('p', 'small', 'Maintenance is a correction: {their} word stops it, and aftercare follows. The other two are play, with {their} colours: nothing goes on the list, and there’s no verdict. Going past what {they} can take counts against you, in either.'));
  });
}
function rolesSheet() {
  if (modal || atWork()) return;
  const fav = S.memory.known.role;
  sheet('Role play', (body, sh) => {
    const l = el('div', 'list');
    for (const id of World.ROLES) {
      const b = btn('', 'wide scenepick', () => { sh.close(); flow(() => sceneFlow(id)); });
      const t = el('b', null, sceneTitle(id)); if (id === fav) t.append(el('span', 'fav', ' · {their} favourite'));
      b.append(t, el('small', null, SCENE_ABOUT[id] + partNote(id))); l.appendChild(b);
    }
    body.appendChild(l);
    body.appendChild(el('p', 'small', 'As play: nothing goes on the list, and there’s no verdict. {They} can say no, and that isn’t naughty. {Their} word stops it, as ever.'));
  });
}
// (in the scene, they speak in character: its lines at the start and the end, and between; in a role play, calling you as the role would,
// and as they go over for its part, yours and theirs. Their real distress, and their word, as themselves; and, but for a role play, the rest
// of it too)
function sceneVoice(sc, place, address) {
  const fills = address != null ? { you: address, You: address } : {};
  const ctx = World.ctx(S, { rng: uiRng, fills }), base = Lines.voice(World.ctx(S, { rng: uiRng })), L = part => Lines.scene(sc.id, part, ctx, null, sc.manner);
  const D = World.SCENES[sc.id], role = D.group === 'role', PK = role ? D.part.implement : null, MID = ['first', 'flinching', 'struggling', 'plead', 'defy'];
  // (past the edge, still in character: it's feeling real, and that's the point. Their colours, as themselves)
  return {
    react: k => (k === 'start' || k === 'end' ? L(k) || base.react(k) : MID.includes(k) ? L('mid') || base.react(k) : k === 'edge' || k === 'past' ? L('edge') || L('mid') || base.react(k)
      : k === PK ? L('there') || base.react(k) : !role || String(k).startsWith('light_') || ['word', 'soothe', 'salve_cool', 'flushed'].includes(k) ? base.react(k) : null),
    you: k => (String(k).startsWith('place') ? place || L('place') || base.you(k) : String(k).startsWith('move:') ? (role && L('move')) || base.you(k) : k === PK ? L('part') || base.you(k) : base.you(k)),
  };
}
// (a role play's count, in its voice: its own lines where it has them, calling you as the role would; the everyday count's otherwise)
function partSay(sc, address) {
  const fills = { you: address, You: address };
  return (k, f) => {
    const ctx = World.ctx(S, { rng: uiRng, fills: Object.assign({}, f, fills) });
    return Lines.scene(sc.id, 'count.' + String(k).replace(/^(count|race)_/, ''), ctx, null, sc.manner) || (k === 'part' || k === 'move' ? Lines.scene(sc.id, k, ctx, null, sc.manner) : null) || Lines.say(k, ctx);
  };
}
// (the spanking screen, as every one opens: them, as they are, and you)
const spankAt = (g, x) => Object.assign({ look: S.sub.look, body: S.sub.body, hideMarks: !prefs.marks, still: !!prefs.still, profile: g.profile, rel: g.rel, marks: g.marks,
  rng: Rng.create((S.seed ^ Date.now()) >>> 0), name: name(), word: S.sub.word, scale: roomK, strokes: Discipline.DETAILS.spanking.strokes }, x);
const sayF = (k, f) => say(k, { fills: f });
// (open for them, not theirs yet: asked first, picked partway; and their offer, in a correction, if this one's taking them past one)
function gateOf(open, offer) {
  open = (open || []).filter(k => !Sub.allows(S.sub, 'spanking', k)); offer = offer && !Sub.allows(S.sub, 'spanking', offer.implement) ? offer : null;
  return open.length || offer ? { open, offer, ask: k => askGate(k), take: k => { World.consent(S, k, Clock.now(), { by: 'offer', force: true }); save(); } } : null;
}
// (play, gone over to a correction partway, as themselves: what they say to it, and their word, alone, stopping it)
const realVoice = () => ({ voice: Lines.voice(World.ctx(S, { rng: uiRng })), say: sayF });
// A correction's done (something to answer for, maintenance, or play gone over to one): what's to say about it; then what follows (lines,
// corner time, privileges, bed, or end it there), unless their word ended it or it was maintenance; then aftercare, always.
async function correctedFlow(out, res) {
  const G = res.gate || {}, newly = G.taken || out.opened || Object.keys(G.asked || {}).find(k => G.asked[k]);
  if (out.word) toast(`{They} used {their} word. It stopped, as it always will.`, 4200);
  else if (newly) toast(`${cap(IMPL_NAME[newly])}: ${G.taken || out.opened ? '{they} offered it' : '{they} said yes'}. It’s in your terms with {them} now.`, 3400);
  else if (out.often) toast('That’s more maintenance than {they} can take in a week. It felt like too much.', 3400);
  else if (out.verdict === 'harsh') toast(out.maintenance ? 'That was harsh, even for maintenance.' : 'That was harsh for what {theyd} done.', 3000);
  else if (res.salve) toast('Cream on as it ended: for a few hours, sitting down is easier, and {they} heal{s} faster, the marks and the tenderness both.', 3400);
  else if (out.maintenance) toast('Maintenance done: things feel steadier.', 2800);
  if (!out.word && !out.maintenance && !(await followFlow(out.aftercare))) return;
  await aftercareFlow(out.aftercare);
}
// Maintenance: yours to call, and how much. Part of the dynamic, so they don't say no to it (only to what can't be: asleep, out, poorly,
// busy), even with marks still fresh. Your line and their answer, then across your knee, as a correction is, their word alone stopping it:
// warmed up first, and the rest, Count them included, is yours. Then its verdict (light is fine; more than twice in a week is too much,
// however light) and aftercare, always: nothing follows it.
async function maintenanceFlow(o) {
  const r = World.maintain(S, Clock.now()); save(); refresh();
  if (!r.ok) { if (r.text) bubble(r.text, 'shy'); else toast(r.reason === 'terms' ? 'A spanking isn’t in {their} terms.' : REFUSED[r.reason] || 'Not now.'); return; }
  const sc = S.scene, D = talker();
  try {
    if (!(o && o.review)) await D.line({ who: 'you', text: r.you, react: 'shy' });
    await D.line({ who: 'sub', text: r.text, expr: ROLE_FACE[r.manner] || 'shy' });
  } finally { D.close(); }
  const res = await Spank.open(spankAt(r, { voice: sceneVoice(sc, r.place), say: sayF, attitude: r.attitude, gate: gateOf(r.open, r.offer) }));
  const out = World.spanked(S, res, Clock.now()); save(); refresh();
  await correctedFlow(out, res);
}
const SCENE_NO = { red: 'Not so soon after red.', sore: '{Theyre} still sore.', again: 'You’ve only just had one.', word: 'Not so soon after {their} word.', guarded: '{Theyre} guarded with you just now.', sour: '{Theyre} not in the mood for play.', low: '{Theyre} feeling low.' };
const ROLE_FACE = { cheeky: 'smug', sorry: 'shy', contrite: 'shy', sulky: 'pout', stubborn: 'pout' };
// (in character: how they'll play it, said as you go in, so a contrite or stubborn face reads as the part)
const PLAY_AS = { cheeky: 'cheeky', contrite: 'sorry for {themself}', stubborn: 'stubborn' };
// A scene, as play: asked, and they may say no (not naughty). Into character, clearly: your opening. "You asked for it", "because I want
// to": their answer, then across your knee, and how it's played is yours: warmed up first, then the rest, Count them included, as you like.
// A role play: the charge, then two exchanges, each theirs, then your answer (press them, hear them out, or call their bluff), and the count
// builds; what it comes to, then the warm-up across your knee, and the role's own part, counted, once they're warm and past fighting it;
// then back to as it comes, till you end it. Their colours all through. Then out of character: a check-in, not aftercare. Their real
// attitude, called: before it starts, it's on the list (the Correct sheet next); partway, it's a real correction there and then, settled as
// one (World.calledOut), aftercare and all.
async function sceneFlow(id, o) {
  o = o || {};
  const r = World.sceneStart(S, id, Clock.now(), o); save(); refresh();
  if (!r.ok) {
    if (r.text) bubble(r.text, r.reason === 'sulking' ? 'sulk' : ['guarded', 'sour'].includes(r.reason) ? 'pout' : 'shy');
    else toast(r.reason === 'terms' ? 'A spanking isn’t in {their} terms.' : REFUSED[r.reason] || 'Not now.');
    if (SCENE_NO[r.reason]) toast(`${SCENE_NO[r.reason]} {They} said no to a scene, and that isn’t naughty.`, 3400);
    return;
  }
  const sc = S.scene, title = sceneTitle(id), face = ROLE_FACE[r.manner] || 'shy';
  let D = talker(), correctNext = false, res = null, g = null;
  const ruleSaid = id => { const R = S.rules.find(x => x.id === id) || Rules.BUILT_IN[id]; return R ? Rules.label(R) : 'a rule'; };
  try {
    // (yes, clearly, out of character: it's play, and {they} want{s} it. Sour underneath, a role play: that's {their} answer instead, yours to
    // call, or carry on)
    if (r.aside) {
      await D.line({ who: 'sub', text: r.aside, expr: 'defiant' }, 'choices');
      const c = await D.choose([{ label: 'Carry on', v: 'on' }, { label: 'That’s real attitude', v: 'attitude' }], null,
        'That’s not a yes to play: that’s {them}, sour. Call it, and it’s a rule broken, to answer for for real; or carry on.');
      if (c.v === 'attitude') {
        const x = World.sceneSettle(S, 'attitude', Clock.now()); save();
        await D.line({ who: 'you', text: say('scene_called'), react: 'defiant' });
        await D.line({ who: 'sub', text: x.text, expr: 'defiant' });
        toast(`That’s attitude, not play: “${ruleSaid(x.rule)}”, broken. It’s on the list: a real correction now.`, 4200); correctNext = true;
        return;
      }
    } else if (r.yes) await D.line({ who: 'sub', text: r.yes, expr: 'happy' });
    if (r.fav && !o.asked) toast('{Their} favourite role. Now you know.', 2600);
    if (r.waiting) await D.line({ who: 'sub', text: r.waiting, expr: 'smug' });
    // (their colours, before it starts: for in it, not their word; and their answer)
    await D.line({ who: 'you', text: r.colours, react: r.aside ? 'pout' : 'happy' });
    await D.line({ who: 'sub', text: r.green, expr: r.aside ? 'pout' : 'happy' });
    toast(`Into the scene: ${title}.` + (r.role ? ` {They}’ll play it ${PLAY_AS[r.manner] || r.manner}.` : ''), 2600);
    await D.line({ who: 'you', text: r.open, react: face });
    if (!r.role) {
      await D.line({ who: 'sub', text: r.reply, expr: face });
      g = World.sceneSettle(S, 'spank', Clock.now()); save();
      if (o.implement && Sub.allows(S.sub, 'spanking', o.implement)) toast(`{They} asked for ${IMPL_NAME[o.implement]}. It’s to hand once {theyre} warmed up.`, 3000);
    } else {
      await D.line({ who: 'you', text: r.charge, react: face });
      // (the back-and-forth: theirs, then yours, and the count as it builds)
      let b = r.beat, n = r.n, first = true;
      while (b) {
        if (b.her) await D.line({ who: 'sub', text: b.her, expr: face }, 'choices');
        const note = (first ? 'It’s all an act: {they} agreed to this. Press {them}, and the count goes up; hear {them} out, and {they}’ll play {their} part, which could go either way; call {their} bluff, and that’s that. ' : '')
          + `The count: ${n}.`;
        const c = await D.choose(b.opts.map(x => ({ label: x.label, v: x.v })), null, note); first = false;
        const x = World.sceneBeat(S, c.v, Clock.now()); save(); if (!x) break;
        if (x.you) await D.line({ who: 'you', text: x.you, react: face });
        if (x.text) await D.line({ who: 'sub', text: x.text, expr: x.cheat ? 'smug' : face });
        if (x.then) await D.line({ who: 'you', text: x.then, react: x.d > 0 ? 'pout' : face });
        if (x.d) toast(`${x.d > 0 ? '+' : '−'}${Math.abs(x.d)}: the count’s ${x.n}.`, 1800);
        n = x.n; b = x.next;
      }
      g = World.sceneSettle(S, 'spank', Clock.now()); save();
      // (its implement open for them, not theirs yet: they may say so, out of character, before it's given; it's their yes either way)
      if (g.bid) {
        const k = g.bid.implement;
        await D.line({ who: 'sub', text: g.bid.text, expr: 'shy' }, 'choices');
        const c = await D.choose([{ label: `${cap(IMPL_NAME[k])}, then`, v: true }, { label: 'Across my knee', v: false }], null, `Out of the scene for a moment: {theyre} asking for ${IMPL_NAME[k]}, as the role has it.`);
        const a = World.bidAnswer(S, c.v, Clock.now()); save();
        if (a && a.text) await D.line({ who: 'sub', text: a.text, expr: c.v ? 'shy' : 'happy' });
        if (a && a.part) g = Object.assign({}, g, { part: a.part, you: a.you || g.you, text: a.reply || g.text });
        toast(`${cap(IMPL_NAME[k])}: {they} asked for it. It’s in your terms with {them} now.`, 3400);
      }
      await D.line({ who: 'you', text: g.you, react: face }); await D.line({ who: 'sub', text: g.text, expr: face });
    }
    D.close();
    // (a role's own part: set, and once they're warm enough for it and past fighting it, behind a fade, as the role has it. Its implement not
    // theirs yet: the count it's come to all the same, with whatever's in your hand, where they are)
    const P = r.role && g.part ? g.part : null, own = P && !P.fallback;
    const set = P ? own ? { n: P.n, implement: P.implement, position: P.position, bare: !!P.bare, label: P.implement === 'hand' ? 'Counted' : IMPL_LABEL[P.implement], button: `${P.where}: ${IMPL_NAME[P.implement]}, ${P.n}`,
      say: partSay(sc, g.address), pre: 'count_', attitude: g.attitude, fade: true, receptive: true, shh: P.shh, chef: P.chef }
      : { n: P.n, implement: null, position: null, label: 'Counted', button: `The count: ${P.n}`, title: 'Once {theyre} warmed up and past fighting it: what the scene came to, a stroke at a time, {them} counting',
        say: partSay(sc, g.address), pre: 'count_', attitude: g.attitude, receptive: true, shh: P.shh, chef: P.chef } : null;
    // (a count in a role play is in character: what they call you in it, not what they call you)
    const roleSay = r.role ? partSay(sc, g.address) : null;
    res = await Spank.open(spankAt(g, { voice: sceneVoice(sc, g.place, g.address), lights: true, say: (k, f) => (k === 'race_called' ? say('scene_called', { fills: f }) : roleSay ? roleSay(k, f) : say(k, { fills: f })),
      attitude: g.attitude, more: g.more, set, gate: gateOf(World.gateOpen(S, Clock.now())),
      real: Object.assign(realVoice(), { called: () => say('scene_called'), reply: () => say('scene_attitude') }) }));
    const out = World.sceneDone(S, res, Clock.now()); save(); refresh();
    D = talker();
    if (!out) return;
    // (their attitude, called partway: a real correction there and then, settled as one)
    if (out.called) {
      D.close(); toast(`That’s attitude, not play: “${ruleSaid(out.rule)}”, broken. Dealt with there and then, as a real correction.`, 4200);
      await correctedFlow(out, res); return;
    }
    if (out.word) { toast(`{They} used {their} word. It stopped, as it always will. ${out.role ? 'The scene’s over.' : 'That’s it for now.'}`, 4200); await D.line({ who: 'you', text: 'All right. It’s stopped. Come here.', react: 'soft' }); return; }
    if (out.red) await D.line({ who: 'you', text: 'Red. It’s stopped. Come here.', react: 'soft' });
    if (out.role) toast('Out of the scene.', 1800);
    if (!out.red) await D.line({ who: 'you', text: out.you, react: 'soft' });
    await D.line({ who: 'sub', text: out.text, expr: out.tooHard ? 'hurt' : out.sour ? 'pout' : out.more || out.unnoticed ? 'smug' : 'tender' });
    if (out.red) toast(`{They} called red: that was more than ${out.role ? 'a scene' : '{they} wanted'}. Yellow’s the time to ease off, so it doesn’t get there.`, 4200);
    else if (out.heeded && out.yellows) toast('{They} called yellow, and you put it right. That’s trust.', 3000);
    else if (out.unnoticed) toast('{They} missed a count, and you let it go: {they} wanted one more.', 3200);
    else if (out.sour) toast('{They} took it with attitude, and you let it go.', 3000);
    else if (out.fav) toast('{Their} favourite: it shows.', 2600);
    else if (out.more) toast('{They} wanted more, and you noticed.', 2600);
  } finally { D.close(); save(); refresh(); if (correctNext) setTimeout(correctSheet, 300); }
}
// (their lines, handed over: the page as it is, rows of the line they were set (js/lines.js sentence), as many as they wrote, neat or not, the
// line as given or not. Right: thank them. Not: take them, or have them done again, properly. Aftercare comes once they're taken.)
function linesCard(p) {
  const box = el('div', 'note panel pad' + (p.how === 'sloppy' ? ' sloppy' : '')), right = Lines.sentence(p.rule, false), wrong = Lines.sentence(p.rule, true);
  const ROWS = 8, shown = p.how === 'short' ? Math.max(1, Math.round(ROWS * p.written / p.count)) : ROWS, page = el('div', 'page');
  for (let i = 0; i < ROWS; i++) {
    const r = el('div', 'row'), t = el('span', null, i < shown ? (p.how === 'wrong' && i >= 3 ? wrong : right) : '');
    if (p.how === 'sloppy' && i < shown) t.style.transform = `rotate(${((i * 37) % 7 - 3) * 0.6}deg) translateX(${(i * 13) % 5 - 2}px)`;
    r.appendChild(t); page.appendChild(r);
  }
  box.append(page, el('small', null, p.how === 'short' ? `${p.written} lines. You set ${p.count}.` : p.how === 'sloppy' ? `${p.count} lines, in a scrawl.` : `${p.count} lines.`));
  return box;
}
const LINES_YOU = { done: 'Good. Thank you.', short: 'That’s {n}. I said {count}. Again, all of them.', sloppy: 'I can’t read half of these. Again, neatly.', wrong: 'Read the line back to me. Again, properly.' };
async function linesFlow(id) {
  const p = S.pending.find(x => x.id === id && x.kind === 'lines'); if (!p) return;
  const D = talker();
  try {
    await D.line({ who: 'sub', text: pn('*hands you the pad*'), expr: p.how === 'done' ? 'shy' : p.playful ? 'smug' : 'neutral' }, 'choices');
    const opts = p.how === 'done' ? [{ label: 'Good. Thank you.', v: 'accept' }] : [{ label: 'Again, properly', v: 'again' }, { label: 'Take them as they are', v: 'accept' }];
    const o = await D.choose(opts, null, linesCard(p));
    await D.line({ who: 'you', text: o.v === 'accept' ? (p.how === 'done' ? LINES_YOU.done : 'Fine.') : LINES_YOU[p.how].replace('{n}', p.written).replace('{count}', p.count) });
    const r = World.checkLines(S, p.id, o.v, Clock.now());
    if (!r.ok) { toast(REFUSED[r.reason] || 'Not now.'); return; }
    await D.line({ who: 'sub', text: r.text, expr: r.refused ? 'defiant' : r.taken ? (p.how === 'done' ? 'soft' : p.playful ? 'smug' : 'neutral') : p.playful ? 'smug' : 'pout' });
    if (r.refused) { Sound.play('caught'); toast('Refusing to do them again is on the list.', 3200); }
    else if (r.until) toast(`Again: about ${Math.max(1, Math.round((r.until - Clock.now()) / World.MIN))} minutes. Aftercare when ${theyre()} done.`, 3000);
  } finally { D.close(); save(); refresh(); }
}
// (they asked: maintenance, or a spanking in fun, maybe with an implement (one open for them is their yes to it). Yes, and it's that; not
// now, and that's fine, if a little flat)
async function sceneAsked(p) {
  const D = talker(); let go = null, a = null;
  try {
    await D.line({ who: 'sub', text: p.text, expr: p.what === 'scene' ? 'smug' : 'shy' }, 'choices');
    const yes = (await D.choose([{ label: p.what === 'scene' ? 'Come here, then' : 'Yes, it’s time', v: true }, { label: 'Not now', v: false }], null,
      p.what === 'scene' ? 'As play: nothing goes on the list. Not now is fine: {theyll} ask another time.' : 'Maintenance: yours to say when. Not now is fine: {theyll} ask another time.')).v;
    a = World.answer(S, p.id, yes, Clock.now()); save(); refresh();
    if (!yes) { await D.line({ who: 'sub', text: (a && a.text) || 'Okay.', expr: 'pout' }); return; }
    if (a && a.withdrawn) { await D.line({ who: 'sub', text: a.text || 'Actually… another time?', expr: 'shy' }); toast('{They} took it back: not now, after all. That’s fine.', 2800); return; }
    go = a && a.scene;
    if (p.role && go === p.role) toast(`${World.SCENES[p.role].label}: {their} favourite role, it seems.`, 2800);
    if (a && a.bid && a.implement) toast(`${cap(IMPL_NAME[a.implement])}: {they} asked for it. It’s in your terms with {them} now.`, 3400);
  } finally { D.close(); }
  if (go === 'maintenance') await maintenanceFlow();
  else if (go) await sceneFlow(go, { asked: true, implement: a.implement });
}
// Correcting them: what they're answering for, how serious it is together, and what you give.
const HOW = { caught: 'caught at it', confessed: 'owned up', owned: 'admitted it when asked', evidence: 'shown by the evidence' };
function correctSheet() {
  if (modal || atWork()) return;
  const known = () => S.breaches.filter(b => b.status === 'known');
  const sel = new Set(known().map(b => b.id));
  const C = { kind: null, count: 20, minutes: 10, hours: 24, bedHours: 1, implement: 'hand', strokes: Discipline.DETAILS.spanking.strokes[2], position: 'otk', bare: false };
  // (a spanking owed from before, now they've healed: that's what's lined up)
  if (known().some(b => b.owed) && S.sub.limits.consequences.includes('spanking')) C.kind = 'spanking';
  const sh = sheet('Correct {them}', body => {
    const ks = known();
    for (const id of [...sel]) if (!ks.some(b => b.id === id)) sel.delete(id);
    if (S.ill) body.appendChild(el('p', 'small', `${name()}’s poorly. What ${pr().they} ${pr().has} to answer for keeps till ${pr().they} ${pr().is} better.`));
    if (!ks.length) body.appendChild(el('p', null, 'Nothing to answer for right now.'));
    else {
      body.appendChild(el('div', 'group', 'What for'));
      const l = el('div', 'list');
      for (const b of ks) {
        const r = ruleOf(b.rule);
        const row = el('div', 'li'), c = el('span', 'check' + (sel.has(b.id) ? ' on' : ''));
        c.addEventListener('click', () => { sel.has(b.id) ? sel.delete(b.id) : sel.add(b.id); sh.redraw(); });
        const t = el('div', 'grow'); t.append(el('div', null, r ? Rules.label(r) : 'A rule'), el('small', null, [b.owed ? 'a spanking owed, now {theyve} healed' : null, b.forfeit ? 'attitude, paying a forfeit' : null, World.again(S, b.id) ? 'again, within a day of being dealt with for it' : null, b.playful ? 'in fun, to see what you’d do' : null, b.late ? 'done, but late' : null, b.unmade ? `${UNMADE[b.unmade] || 'something on'} before the bed was made` : null, b.deliberate ? 'on purpose' : null, b.ownedAsked ? 'owned up when you asked' : HOW[b.how] || b.how, Memory.ago(Clock.now() - (b.knownAt || b.t))].filter(Boolean).join(' · ')));
        row.append(c, t, btn('Let it go', 'quiet', () => flow(async () => { const x = World.letGo(S, b.id, Clock.now()); sh.close(); if (x) bubble(x.text, 'shy'); })));
        l.appendChild(row);
      }
      body.appendChild(l);
    }
    // how serious, and what you'd give against it
    const sev = World.severity(S, [...sel]), w = C.kind ? Discipline.weight(C.kind, optsOf()) : null;
    const sc = el('div', 'scale'), mk = (v, cls, label) => { const i = el('i', cls); i.style.left = Math.min(97, v / 3.6 * 100) + '%'; i.dataset.l = pn(label); sc.appendChild(i); };
    body.appendChild(el('div', 'group', 'How serious, all together'));
    if (sel.size) mk(sev, '', 'what {they} did'); if (w != null) mk(w, 'w', 'what you’d give');
    body.appendChild(sc);
    if (w != null) { const F = Discipline.fit(w, sev); body.appendChild(el('p', 'small', { fair: 'That fits.', lenient: 'That’s light for this.', harsh: 'That’s harsh for this. {Theyll} feel it was too much.', unwarranted: '{Theyve} done nothing to answer for. It’d feel unfair.' }[F.verdict])); }
    body.appendChild(el('div', 'group', 'What you give'));
    for (const k of S.sub.limits.consequences) {
      const card = el('div', 'cons panel' + (C.kind === k ? ' on' : '')); card.style.background = C.kind === k ? '#ffe8c8' : '';
      card.append(img(k === 'spanking' ? 'spanking' : k, 2), el('b', null, Discipline.LABELS[k]));
      const opts = el('div', 'opts');
      const step = (label, key, [lo, hi], d, fmt) => { const s = el('span', 'step'); s.append(btn('−', '', e => { e.stopPropagation(); C[key] = Math.max(lo, C[key] - d); C.kind = k; sh.redraw(); }), el('span', 'v', fmt(C[key])), btn('+', '', e => { e.stopPropagation(); C[key] = Math.min(hi, C[key] + d); C.kind = k; sh.redraw(); })); opts.append(el('span', 'small', label), s); };
      if (k === 'lines') step('Lines', 'count', Discipline.DETAILS.lines.count, 10, v => String(v));
      if (k === 'corner') step('Minutes', 'minutes', Discipline.DETAILS.corner.minutes, 5, v => String(v));
      if (k === 'corner' && Sub.allows(S.sub, 'corner', 'bare')) opts.appendChild(btn('Bare', C.bare && C.kind === k ? 'on' : '', e => { e.stopPropagation(); C.bare = !C.bare; C.kind = k; sh.redraw(); }));
      if (k === 'privileges') step('Hours', 'hours', Discipline.DETAILS.privileges.hours, 12, v => String(v));
      if (k === 'earlyBed') step('Hours early', 'bedHours', Discipline.DETAILS.earlyBed.hours, 1, v => String(v));
      // (your hand, or an implement, picked from a list: what's in their terms)
      if (k === 'spanking') {
        const others = S.sub.limits.implements.filter(i => i !== 'hand').concat(World.gateOpen(S, Clock.now())), chosen = C.implement !== 'hand' && others.includes(C.implement);
        opts.appendChild(btn('Hand', !chosen && C.kind === k ? 'on' : '', e => { e.stopPropagation(); C.implement = 'hand'; C.kind = k; sh.redraw(); }));
        if (others.length) opts.appendChild(btn(chosen ? IMPL_LABEL[C.implement] : 'Implement…', chosen && C.kind === k ? 'on' : '', e => { e.stopPropagation(); implPicker(others, C.implement, i => { C.implement = i; C.kind = k; sh.redraw(); }); }));
      }
      // (across your knee, with your hand, to begin with: an implement's to hand once they're warmed up, and where's yours then)
      if (k === 'spanking' && C.implement !== 'hand') opts.appendChild(el('span', 'small', 'Once {theyre} warmed up.'));
      if (k === 'warning') opts.appendChild(el('span', 'small', 'Say it, and leave it there.'));
      card.appendChild(opts);
      card.addEventListener('click', () => { C.kind = k; sh.redraw(); });
      body.appendChild(card);
    }
    const go = btn(C.kind ? `Give ${Discipline.LABELS[C.kind].toLowerCase().replace(/^an? /, m => m)}` : 'Choose a consequence', 'go big wide', () => { const k = C.kind, o = optsOf(), ids = [...sel]; sh.close(); flow(() => give(k, ids, o)); });
    go.disabled = !C.kind; body.appendChild(go);
    // (still tender from a spanking: one for this once they've healed, said now, and it keeps till then)
    const st = World.status(S);
    if (st.tender && sel.size) {
      const later = btn('A spanking, once {theyve} healed', 'wide', () => { const ids = [...sel]; sh.close(); flow(() => deferFlow(ids)); });
      later.style.marginTop = 'calc(var(--u) * 4)'; body.appendChild(later);
      body.appendChild(el('p', 'small', '{Theyre} still tender. Said now, it keeps till {theyve} healed, and then it’s back on the list to answer for.'));
    }
    if (st.owed) body.appendChild(el('p', 'small', st.owed === 1 ? 'One thing owed a spanking once {theyve} healed.' : `${st.owed} things owed a spanking once {theyve} healed.`));
  }, { centred: true });
  function optsOf() { const k = C.kind; return k === 'lines' ? { count: C.count } : k === 'corner' ? { minutes: C.minutes, bare: C.bare && Sub.allows(S.sub, 'corner', 'bare') } : k === 'privileges' ? { hours: C.hours } : k === 'earlyBed' ? { hours: C.bedHours } : k === 'spanking' ? { implement: C.implement, position: World.positionFor(C.implement, 'otk') } : {}; }
}
// (told it's a spanking owed, once they've healed: World.defer)
async function deferFlow(ids) {
  const r = World.defer(S, ids, Clock.now()); save(); refresh();
  if (!r.ok) return toast(r.reason === 'notTender' ? '{Theyve} healed already. It can be answered now.' : 'Nothing to answer for.');
  const D = talker();
  try {
    await D.line({ who: 'you', text: r.say, react: 'shy' });
    await D.line({ who: 'sub', text: r.text, expr: 'shy' });
  } finally { D.close(); }
  toast('Owed: a spanking once {theyve} healed. It won’t slide till then.', 3400);
}
// (an implement, picked from a list over the sheet: each with its picture, and how it's had)
function implPicker(list, cur, done) {
  sheet('An implement', (body, sh) => {
    for (const k of list) {
      const b = btn('', 'wide implpick' + (k === cur ? ' on' : ''), () => { sh.close(); done(k); }), t = el('span', 'grow');
      const how = k === 'belt' ? 'Over the arm of the sofa' : k === 'paddle' ? 'Across your knee, or over the arm of the sofa' : 'Across your knee';
      t.append(el('b', null, IMPL_LABEL[k]), el('small', null, Sub.allows(S.sub, 'spanking', k) ? how : `New to {them}: you’ll ask first. ${how}`));
      b.append(img(k, 1), t); body.appendChild(b);
    }
  }, { centred: true });
}
async function give(kind, ids, opts) {
  if (S.ill) return toast('{Theyre} poorly. It’ll keep till {theyre} better.');
  if (S.activity.kind === 'asleep') return toast('{Theyre} asleep. It’ll keep till morning.');
  if (['corner', 'lines'].includes(S.activity.kind)) return toast('{Theyre} already dealing with one.');
  // (new to them: asked first)
  if (kind === 'spanking' && opts.implement && !Sub.allows(S.sub, 'spanking', opts.implement)) {
    const k = await askFirst(opts.implement); opts = Object.assign({}, opts, { implement: k, position: World.positionFor(k, opts.position) });
  }
  const r = World.consequence(S, ids, kind, opts, Clock.now()); save();
  const D = talker();
  try {
    // (an early night: when; or, its time come already, bed now, answered as being told to is)
    const giveKey = kind === 'warning' ? 'warn' : 'give_' + kind + (kind === 'corner' && opts.bare ? 'Bare' : kind === 'earlyBed' && r.bedNow ? 'Now' : '');
    await D.line({ who: 'you', text: you(giveKey, r.bedAt != null ? { fills: { bedAt: hhmm(r.bedAt) } } : null) || 'Come here.', react: kind === 'spanking' ? 'shy' : kind === 'warning' ? 'pout' : 'sad' });
    if (r.bedNow) { await answer(D, 'sleep', r.bedNow); if (r.aftercareMorning && r.bedNow.did) toast(`Aftercare in the morning, when ${pr().they} wake${pr().s}.`, 3000); return; }
    if (r.refused) { await D.line({ who: 'sub', text: r.text, expr: 'defiant' }); toast('{They} refused. That’s a breach of its own.', 3200); return; }
    if (r.scene) {
      let sc = r.scene;
      // (their bid: something heavier, open for them, asked for. It's their yes, whatever you say; taken up, it's what it's given with.
      // Else what they remember of the last time, or the rule broken again; else a plea, or nothing much)
      if (sc.bid) {
        const k = sc.bid.implement;
        await D.line({ who: 'sub', text: sc.bid.text, expr: 'shy' }, 'choices');
        const c = await D.choose([{ label: `${cap(IMPL_NAME[k])}, then`, v: true }, { label: 'Not today', v: false }], null, `{Theyre} asking for ${IMPL_NAME[k]}.`);
        const a = World.bidAnswer(S, c.v, Clock.now()); save();
        await D.line({ who: 'you', text: c.v ? `${cap(IMPL_NAME[k])}, then. Come here.` : `Not today. ${sc.implement === 'hand' ? 'My hand will do' : cap(IMPL_NAME[sc.implement]) + ' will do'}.`, react: 'shy' });
        if (a && a.text) await D.line({ who: 'sub', text: a.text, expr: c.v ? 'shy' : 'happy' });
        if (a && a.yes) sc = Object.assign({}, sc, { implement: a.implement, position: a.position });
        if (Sub.allows(S.sub, 'spanking', k)) toast(`${cap(IMPL_NAME[k])}: {they} asked for it. It’s in your terms with {them} now.`, 3400);
      } else await D.line({ who: 'sub', text: say('spankBefore', { rule: sc.rule, implement: sc.implement }) || say(S.rel.defiance > 0.5 ? 'plead' : 'first') || '…', expr: 'shy' });
      D.close();
      // (warmed up first, across your knee, with your hand: what you chose is to hand once they're warm; then as it comes, Count them
      // included, the rest yours, their word alone stopping it)
      const res = await Spank.open(spankAt(sc, { implement: sc.implement, position: sc.position, voice: Lines.voice(World.ctx(S, { rng: uiRng, rule: sc.rule })),
        say: sayF, attitude: sc.attitude, gate: gateOf(sc.open, sc.offer) }));
      const out = World.spanked(S, res, Clock.now()); save(); refresh();
      await correctedFlow(out, res);
      return;
    }
    await D.line({ who: 'sub', text: r.text || 'Yes.', expr: r.verdict === 'harsh' || r.verdict === 'unwarranted' ? 'hurt' : 'sad' });
    if (r.aftercareMorning) toast(`Aftercare in the morning, when ${pr().they} wake${pr().s}.`, 3000);
    if (r.aftercareBack) toast(`Aftercare when ${pr().they} ${pr().has} ${pr().their} privileges back, at ${hhmm(World.localMin(r.aftercareBack, S.clock.tz))}.`, 3400);
    if (r.aftercare) { D.close(); await aftercareFlow(r.aftercare); }
  } finally { D.close(); }
}
// The rules: how strictly each is held, its time; add and take away.
function rulesSheet() {
  if (modal) return;
  const sh = sheet('House rules', body => {
    const l = el('div', 'list');
    for (const r of S.rules) {
      const row = el('div'), top = el('div', 'li');
      top.append(img('rule'), el('span', 'grow', Rules.label(r)), btn('Remove', 'quiet', () => { if (confirm(`Remove “${Rules.label(r)}”?`)) { World.removeRule(S, r.id); save(); sh.redraw(); } }));
      const opt = el('div', 'row'); opt.style.marginTop = 'calc(var(--u) * 3)';
      const sg = el('div', 'seg'); for (const k of Object.keys(Rules.STRICT)) sg.appendChild(btn(cap(k), r.strictness === k ? 'on' : '', () => { World.editRule(S, r.id, { strictness: k }); save(); sh.redraw(); }));
      opt.appendChild(sg);
      if (r.params && r.params.time) opt.appendChild(Creator.timePick(r.params.time, v => { try { World.editRule(S, r.id, { params: { time: v } }); save(); sh.redraw(); } catch (e) { toast(e.message); } }));
      row.append(top, opt); l.appendChild(row);
    }
    body.appendChild(l);
    const missing = Object.keys(Rules.TYPES).filter(k => !S.rules.some(r => r.type === k));
    if (missing.length) {
      body.appendChild(el('div', 'group', 'Add a rule'));
      for (const k of missing) { const b = btn(Rules.label({ type: k, params: Rules.TYPES[k].params }), 'wide', () => { World.addRule(S, k, {}, Clock.now()); save(); sh.redraw(); toast('Tell {them} about it. It’s in force from now.'); }); b.style.justifyContent = 'flex-start'; b.style.marginBottom = 'calc(var(--u) * 4)'; body.appendChild(b); }
    }
  });
}
// What you know of them: where things stand between you, what they like, what's happened.
const REL = [['submission', 'Gives way to you'], ['comfort', 'Trusts you'], ['desire', 'Feelings for you'], ['compliance', 'Does as {theyre} told'], ['defiance', 'Defiance'], ['resentment', 'Resentment']];
function themSheet() {
  if (modal) return;
  sheet(name(), (body, sh) => {
    const head = el('div', 'li'), cv = el('canvas'); cv.style.width = cv.style.height = 'calc(var(--u) * 64)';
    const P = Figure.portrait(S.sub.look, { body: S.sub.body, expr: Needs.mood(S.needs) > 0.5 ? 'happy' : 'neutral' }); Pix.toCanvas(P.data, P.w, P.h, cv);
    const who = el('div', 'grow'); who.append(el('div', null, `${name()}, ${S.sub.age}`), el('small', null, `${Sub.STYLES[S.sub.style].label}. Calls you ${S.player.title}.`), el('small', null, ` Asked you ${S.sub.reasons.map(k => Sub.REASONS[k]).join('; ')}.`));
    head.append(cv, who); body.appendChild(head);
    body.appendChild(el('div', 'group', 'Between you'));
    // (their feelings for you start high, and it's keeping them that matters: once they're hurt, it says so)
    const feel = World.feeling(S), FEEL = { hurt: 'Feelings for you: hurt', guarded: 'Feelings for you: guarded' };
    const kv = el('div', 'kv'); for (const [k, l] of REL) { const m = el('div', 'meter' + (k === 'defiance' || k === 'resentment' || (k === 'desire' && feel !== 'warm') ? ' warn' : '')), i = el('i'); i.style.width = Math.round((S.rel[k] || 0) * 100) + '%'; m.appendChild(i); kv.append(el('span', null, k === 'desire' && FEEL[feel] || l), m); }
    body.appendChild(kv);
    // (upset with you a full day: talk it through; a promise you made, and how long it has to run)
    if (World.status(S).talkThrough) body.appendChild(el('p', 'small', pn(`${name()}’s been upset with you for a while. Talk to {them}: ask what’s wrong.`)));
    else if (S.flags.mend) body.appendChild(el('p', 'small', pn(`You talked it through, and {their} grudge is easing. Anything that adds to it ends that.`)));
    const Pm = S.flags.promise;
    if (Pm) { const d = Math.max(1, Math.ceil((Pm.until - Clock.now()) / World.DAY)); body.appendChild(el('p', 'small', pn(`You promised ${PROMISE[Pm.cause] || 'to do better'}. ${d} day${d === 1 ? '' : 's'} to go.`))); }
    if (S.flags.spoilNoted) body.appendChild(el('p', 'small', SPOILT_NOTE(World.spoilt(S))));
    body.appendChild(el('div', 'group', 'What you know'));
    const K = S.memory.known, kn = el('div', 'kv'); World.tastes(S);
    for (const [k, l] of [['breakfast', 'Favourite breakfast'], ['light', 'Favourite light meal'], ['main', 'Favourite proper meal']]) kn.append(el('span', null, l), el('span', null, K[World.FAV_KEY[k]] ? cap(K[World.FAV_KEY[k]]) : 'Not yet'));
    kn.append(el('span', null, 'Favourite thing to do'), el('span', null, K.pastime ? cap(K.pastime) : 'Not yet'),
      el('span', null, 'What helps afterwards'), el('span', null, K.approach ? { reassure: 'Being reassured', explain: 'Hearing why it mattered', ask: 'Being asked how {they} {is}' }[K.approach] : 'Not yet'));
    body.appendChild(kn);
    // (their terms, before the pager and what's happened lately)
    if (S.bond.status !== 'ended' && !TEST) { const ch = btn(pn('{Their} terms'), 'wide', () => { sh.close(); termsPage(); }); ch.style.marginTop = 'calc(var(--u) * 6)'; body.appendChild(ch); }
    if (S.bond.status !== 'ended' && !TEST) { const sc = btn(pn('{Their} schedule'), 'wide', () => { sh.close(); scheduleSheet(); }); sc.style.marginTop = 'calc(var(--u) * 4)'; body.appendChild(sc); }
    const inbox = S.inbox.slice(-3).reverse();
    if (inbox.length) { body.appendChild(el('div', 'group', 'Pager')); const l = el('div', 'list'); for (const m of inbox) { const r = el('div', 'li'); r.append(img('pager'), el('span', 'grow', `“${m.text}”`), el('small', null, Memory.ago(Clock.now() - m.t))); l.appendChild(r); } body.appendChild(l); }
    body.appendChild(el('div', 'group', 'Lately'));
    const l = el('div', 'list'); for (const e of lately().slice(0, 14)) { const r = el('div', 'li'); r.append(el('span', 'grow', e[0]), el('small', null, e[1])); l.appendChild(r); }
    body.appendChild(l);
  });
}
// Their schedule, changed: the creator's day (js/ui/creator.js's dayFields) on a sheet, saved together once it's right (World.editSchedule
// checks it: the meals in order, winding down after dinner and before bed, work after they're up and over an hour before bed).
function scheduleSheet() {
  if (modal) return;
  const D = JSON.parse(JSON.stringify(S.schedule));
  sheet(pn('{Their} schedule'), (body, sh) => {
    body.appendChild(el('p', 'small', pn('When {theyre} up, eat, wind down and go to bed; your work, and {them} while you’re at it; and when you look over {their} week together.')));
    Creator.dayFields(body, D, () => sh.redraw(), pn);
    const err = el('div', 'err'), go = btn('Save', 'wide go', () => {
      try { World.editSchedule(S, D, Clock.now()); save(); refresh(); sh.close(); toast(pn('{Their} schedule: changed.')); }
      catch (e) { err.textContent = pn(e.message); }
    });
    go.style.marginTop = 'calc(var(--u) * 6)'; body.append(err, go);
  });
}
// Their terms, changed: the creator's terms page again (js/ui/creator.js). Taking something out is yours, and done; anything new, you ask
// them about, one at a time, in the order the page has them. Not yet waits a week, greyed on the page. Who they are is theirs: fixed.
const TERM_SAID = { lines: 'lines', corner: 'corner time', bare: 'corner time bare, if I say so', earlyBed: 'an early night', privileges: 'losing privileges',
  spanking: 'a spanking, across my knee', implements: 'the hairbrush and the wooden spoon, as well as my hand', kisses: 'kisses',
  intimacy: 'kissing properly, and more' };
// (free to ask: up, home, and not in the middle of anything)
const askable = () => S.bond.status === 'together' && !S.scene && !['asleep', 'upLate', 'corner', 'lines', 'out', 'working', 'poorly', 'gone'].includes(S.activity.kind);
function termsPage() {
  if (modal) return;
  Creator.open($('#app'), {
    edit: S, wait: World.termWait(S, Clock.now()),
    done(input) {
      // (what's taken out goes now; what's new stays out till they say yes)
      if (input.drive != null) S.sub.traits.drive = Math.max(0, Math.min(1, +input.drive));
      const free = askable(), r = World.editTerms(S, input.terms, Clock.now());
      save(); enter(true);
      if (r.ask.length && free) return flow(() => askTerms(r.ask));
      if (r.ask.length) return toast(pn('{Theyre} not free to ask just now. Add it again when {theyre} up and about.'), 3600);
      toast(r.removed.length ? pn('{Their} terms: changed.') : 'Nothing changed.');
    },
    cancel() { enter(true); },
  });
}
// (asking them: what you'd like to add, what they say, and yours back. A term that needs one they've said not yet to is left)
async function askTerms(keys) {
  const D = talker(), yes = [], notYet = [];
  try {
    for (const k of keys) {
      const need = Sub.TERM_NEEDS[k]; if (need && !termHas(need)) continue;
      await D.line({ who: 'you', text: you('term_ask', { fills: { term: TERM_SAID[k] } }), react: 'soft' });
      const r = World.askTerm(S, k, Clock.now()); save(); refresh();
      if (!r.text) continue;
      await D.line({ who: 'sub', text: r.text, expr: r.expr }, 'choices');
      if (r.yes) { yes.push(k); await D.line({ who: 'you', text: you('term_yes'), react: 'soft' }); }
      else { notYet.push(k); await D.line({ who: 'you', text: you('term_notYet'), react: 'soft' }); }
    }
  } finally { D.close(); }
  if (yes.length) toast(pn(`In {their} terms now: ${andList(yes.map(k => TERM_SAID[k]))}.`), 3600);
  else if (notYet.length) toast(pn('Not yet, {they} said. You can ask again in a week.'), 3600);
}
const termHas = k => Sub.termKeys(Sub.termsOf(S.sub.limits)).includes(k);
// ── You: what they call you, what strangers do, who you are and how you look (in a cuddle, and your hand in a spanking), and your work
// hours. Yours, and changed whenever you like (World.editYou).
const IDENTITY_SAID = [['man', 'A man'], ['woman', 'A woman'], ['nonbinary', 'Non-binary']], ADDRESS_OF = { man: 'sir', woman: 'maam', nonbinary: 'neither' };
const PRESENT_SAID = [['masc', 'Masculine'], ['fem', 'Feminine'], ['andro', 'Androgynous']];
const HAIR_SAID = [['short', 'Short'], ['long', 'Long'], ['shaved', 'Shaved']], FACE_SAID = [['none', 'None'], ['stubble', 'Stubble'], ['beard', 'Beard']];
const ADDRESS_SAID = [['sir', 'Sir'], ['maam', 'Ma’am'], ['neither', 'Neither']];
const youDrawn = () => Object.assign(World.youLook(S.player), { presents: S.player.presents || 'masc' });
function youSkin() { const c = World.youLook(S.player).skin; SceneView.youSkin(c); RoomView.youSkin(c); }
function youSheet() {
  if (modal) return;
  const P = S.player, field = Creator.field, seg = Creator.seg, check = Creator.check;
  const set = o => { try { World.editYou(S, o, Clock.now()); save(); youSkin(); } catch (e) { toast(pn(e.message), 3000); } };
  sheet('You', (body, sh) => {
    // (you, as they see you in a cuddle: on the sofa, and leaning in for a kiss)
    const pics = el('div', 'row youpics');
    for (const f of [{}, { kiss: true, lean: 1 }]) { const cv = el('canvas'), im = CuddleView.still({ look: S.sub.look, body: S.sub.body, you: youDrawn() }, f); Pix.toCanvas(im.data, im.w, im.h, cv); pics.appendChild(cv); }
    body.appendChild(pics);
    const t = el('input'); t.type = 'text'; t.maxLength = 24; t.value = P.title;
    t.onchange = () => { const v = t.value.trim(); if (v) set({ title: v }); else t.value = P.title; };
    const q = el('div', 'seg'); for (const x of ['Sir', 'Ma’am', 'Miss', 'Boss']) q.appendChild(btn(x, '', () => { set({ title: x }); sh.redraw(); }));
    body.append(field(pn('What {they} call{s} you'), t), q);
    body.append(field('Strangers call you', seg(ADDRESS_SAID, () => P.address, v => set({ address: v }))), el('small', null, 'In role play, as a librarian or a pit boss: Sir or Ma’am, as a stranger would. Neither, and it’s left out.'));
    body.appendChild(el('div', 'group', 'Who you are'));
    body.append(field('You are', seg(IDENTITY_SAID, () => P.identity, v => { set({ identity: v, address: ADDRESS_OF[v] }); sh.redraw(); })));
    body.append(field('You present', seg(PRESENT_SAID, () => P.presents || 'masc', v => { set({ presents: v }); sh.redraw(); })));
    const L = World.youLook(P);
    body.append(field('Hair', seg(HAIR_SAID, () => L.hairStyle, v => { set({ look: { hairStyle: v } }); sh.redraw(); })));
    const sw = (list, key) => { const d = el('div', 'swatches'); for (const c of list) { const b = el('button', 'swatch' + (L[key] === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { set({ look: { [key]: c } }); sh.redraw(); }; d.appendChild(b); } return d; };
    if (L.hairStyle !== 'shaved') body.appendChild(sw(Figure.HAIRS, 'hair'));
    body.append(field('Facial hair', seg(FACE_SAID, () => L.face, v => { set({ look: { face: v } }); sh.redraw(); })));
    body.append(field('Skin', sw(Figure.SKIN, 'skin')));
    body.appendChild(el('div', 'group', pn('{They} ask about you')));
    body.append(field(pn('Now and then, {they} ask{s} if you’ve slept or eaten'), seg([[true, 'On'], [false, 'Off']], () => P.askAboutYou !== false, v => { set({ askAboutYou: v }); sh.redraw(); })));
    body.appendChild(el('p', 'small', pn('Your work, and theirs, is in {their} schedule: About {them}, then {Their} schedule.')));
  });
}
// (what's happened lately, newest first: the rules they've kept gathered into one line, for each half a day or so)
function lately() {
  const out = []; let run = null;
  for (const e of S.memory.log.slice().reverse()) {
    if (e.type === 'kept') {
      const r = ruleOf(e.d.rule); if (!r || !KEPT[r.type]) continue;
      if (!run || run.from - e.t > 12 * World.HOUR) { run = { what: [], from: e.t, line: [null, Memory.ago(Clock.now() - e.t)] }; out.push(run.line); }
      const w = (KEPT[r.type] || (() => 'kept to a rule'))(); if (!run.what.includes(w)) run.what.unshift(w);
      run.line[0] = `Kept to the rules: ${andList(run.what)}.`; continue;
    }
    const d = diary(e); if (d) { out.push(d); run = null; }
  }
  return out;
}
function diary(e) {
  const ago = Memory.ago(Clock.now() - e.t), rule = id => { const r = ruleOf(id); return r ? Rules.label(r) : 'a rule'; };
  const t = {
    met: 'You met.', ruleAdded: null, breach: e.d.how === 'caught' ? `Broke a rule in front of you: ${rule(e.d.rule)}.` : null, confessed: `Owned up: ${rule(e.d.rule)}.`,
    care: e.d.action === 'praise' ? 'You praised {them}.' : e.d.action === 'cuddle' ? 'A cuddle.' : e.d.action === 'play' ? 'You played together.' : e.d.action === 'meal' ? (e.d.food ? `You made {them} ${e.d.food}.` : 'You made {them} a meal.') : null,
    consequence: `${Discipline.LABELS[e.d.kind] || 'A consequence'}${e.d.verdict === 'harsh' ? ' (harsh)' : e.d.verdict === 'unwarranted' ? ' (unfair)' : ''}.`,
    spanking: `A spanking${e.d.implement && e.d.implement !== 'hand' ? ' with ' + IMPL_NAME[e.d.implement] : ''}: ${e.d.hits} smacks${e.d.outcome === 'word' ? ', stopped by {their} word' : ''}.`,
    marksCheck: e.d.how === 'does' || e.d.how === 'attitude' ? `You looked at {their} marks${e.d.how === 'attitude' ? ', to some grumbling' : ''}.` : null,
    salve: e.d.during ? 'Cream on {their} marks, as the spanking ended.' : e.d.asked ? 'Cream on {their} marks: {they} asked.' : 'Cream on {their} marks.',
    trusted: `${cap(IMPL_NAME[e.d.implement] || 'It')}: {they} ${e.d.by === 'bid' ? 'asked for it' : e.d.by === 'offer' ? 'offered it' : 'said yes'}.`, notYet: `${cap(IMPL_NAME[e.d.implement] || 'It')}: not yet, {they} said.`,
    withdrawn: `${cap(IMPL_NAME[e.d.implement] || 'It')} went back to later: {they} used {their} word with it.`, aftercare: 'Aftercare.', word: '{They} used {their} word.',
    together: e.d.action === 'meal' ? 'You ate together, after.' : 'You sat together, after.', book: `Finished ${e.d.title}.`,
    followUp: { lines: 'Lines, after a spanking.', corner: 'Corner time, after a spanking.', privileges: 'Privileges lost, after a spanking.', bed: 'Sent to bed, after a spanking.' }[e.d.kind],
    excused: `You let it go: ${rule(e.d.rule)}.`, ungrounded: e.d.earned ? 'Privileges back early: {they} earned it.' : 'Privileges back early.', spoilt: '{They} started taking things for granted.', unspoilt: '{They} stopped taking things for granted.', didAsked: `${cap(choreDid(e.d.what))}, as you asked.`, refused: '{They} refused a consequence.', brat: e.d.playful ? 'Cheeky, in fun.' : { sass: 'Answered back.', deliberate: 'Broke a rule on purpose.', mischief: 'Mischief.', sulk: 'Sulked.' }[e.d.act], playAnswered: 'Cheek, answered: just what {they} {was} after.', drawingPraised: 'You praised {their} drawing.', drawingGiven: '{They} gave you a drawing.', drawingFridge: `{Their} drawing went on the fridge.`,
    intimacy: e.d.night ? 'An early night together.' : 'An afternoon in bed together.',
    talk: 'A serious talk. You listened.', cuddle: `Cuddled up${e.d.mins >= 1 ? `, ${e.d.mins} minute${e.d.mins === 1 ? '' : 's'}` : ''}${e.d.kisses ? `, ${e.d.kisses === 1 ? 'a kiss' : e.d.kisses + ' kisses'}` : ''}.`, firstKiss: 'A first kiss, on the lips.', cuddleNo: '{They} didn’t want a cuddle.', cuddleDozed: '{They} fell asleep on you.', talkRaised: '{They} asked for a serious talk.', awayStart: 'You went away.', awayEnd: null, ended: '{They} left.', lieWorked: null, unfair: null, harsh: null, kept: null, served: null, bratHandled: null, bratLater: null, snap: 'A game of Snap.', letWin: 'You let {them} win at Snap.', cheated: '{They} cheated at Snap, in fun.', puzzle: `A jigsaw: ${World.PUZZLE_PICS[e.d.picture] || 'a picture'}.`, hidPiece: '{They} hid a jigsaw piece, in fun.', race: `A race game${e.d.rules === 'house' ? ', house rules' : ''}.`, miscounted: '{They} miscounted at the race game, in fun.', forfeit: e.d.tooHard ? 'Forfeit swats: too hard for a forfeit.' : 'Forfeit swats, paid.', houseRules: null, laterLapsed: 'You said later, and later never came.', gotAway: null, slid: null, fended: e.d.food ? `Made {themself} ${e.d.food}.` : 'Fended for {themself}.',
  }[e.type];
  return t ? [t, ago] : null;
}
function awaySheet() {
  if (modal) return;
  sheet('Away', (body, sh) => {
    body.appendChild(el('p', null, S.clock.away ? 'You’re away. {Their} time has stopped: nothing drains, nothing’s missed, and nothing happens until you’re back.'
      : 'Going away for a while? {Their} time stops while you’re gone: {their} needs don’t drain, rules don’t come due, and nothing’s held against you.'));
    body.appendChild(btn(S.clock.away ? 'I’m back' : 'Go away for a while', 'go big wide', () => { sh.close(); setAway(!S.clock.away); }));
  });
}
// ═══ The first evening, guided ═══
// A step at a time, each done by doing it: talk to them, look at their needs, look after them; then, a little while on, they test you with
// something small in front of you (World.firstTest), and you deal with it. Skippable; again from the menu any time. Not in the sandbox.
const GUIDE = ['talk', 'needs', 'care', 'rules', 'correct', 'after'];
const GUIDE_TEXT = {
  talk: () => `Tap ${name()} to talk to ${pr().them}.`,
  needs: () => `The bars along the top are ${pr().their} needs. Tap them to see what each one is.`,
  care: () => `Feed, Care and Play look after ${pr().them}. Try Care: praise, or a cuddle.`,
  rules: () => `Your rules are the list at the top of the room, by the magnifying glass. ${name()} will test them, sooner or later. Keep an eye on ${pr().them}.`,
  correct: () => 'Caught. Tap Correct to deal with it. Keep it in proportion: it’s a small thing.',
  after: () => `That’s the shape of it. ${name()} lives on while you’re away, so look in through the day. Tap here for how to play.`,
};
const guide = () => (S && S.flags.guide && !S.flags.guide.done ? S.flags.guide : null);
function guideTo(step) { const G = guide(); if (!G) return; if (step === 'done') G.done = true; else { G.step = step; G.since = Date.now(); } save(); chips(); }
function guideDone(step) { const G = guide(); if (G && G.step === step) guideTo(GUIDE[GUIDE.indexOf(step) + 1] || 'done'); }
// (each tick: the test, once they've been looked after and a little while's gone by, if they're free; dealt with, once nothing's left to answer for)
function guideTick() {
  const G = guide(); if (!G) return;
  if (G.step === 'rules' && Date.now() - (G.since || 0) > 20000 && free() && !modal && !S.ill) {
    if (!World.firstTestRule(S) || S.flags.firstTest) return guideTo('after');
    const evs = World.firstTest(S, Clock.now()); if (evs.length) { events(evs); guideTo('correct'); }
  }
  if (G.step === 'correct' && !S.breaches.some(b => b.status === 'known')) guideTo('after');
}
function guideChip(box) {
  const G = guide(); if (!G || S.bond.status === 'ended') return;
  const a = S.activity.kind, wait = ['talk', 'care', 'rules'].includes(G.step) && (a === 'asleep' || a === 'out' || a === 'working');
  const text = !wait ? GUIDE_TEXT[G.step]() : a === 'asleep' ? `${name()}’s asleep. The guide carries on when ${theyre()} up.` : a === 'working' ? `${name()}’s working. The guide carries on when ${theyre()} done.` : `${name()}’s at work. The guide carries on when ${theyre()} home.`;
  const c = el('div', 'chip guide'); c.append(img('e_question'), el('span', 'grow', text));
  if (G.step === 'after') c.addEventListener('click', () => { guideTo('done'); helpSheet(); });
  const x = el('button', 'x', '✕'); x.type = 'button'; x.title = G.step === 'after' ? 'Close the guide' : 'Skip the guide'; x.setAttribute('aria-label', x.title);
  x.addEventListener('click', e => { e.stopPropagation(); const last = G.step === 'after'; guideTo('done'); if (!last) toast('Guide skipped. It’s in the menu, if you want it again.'); });
  c.appendChild(x); box.appendChild(c);
}
// How to play: the whole of it, briefly (from the menu, and the guide's end).
function helpSheet() {
  sheet('How to play', body => {
    const P = pr(), l = el('div', 'list needs help');
    const rows = [
      ['away', 'In real time', `${name()}’s day goes on whether you’re here or not: meals, a wash, ${P.their} own pastimes, bed. Look in through the day. Away, on the top row, stops ${P.their} clock while you can’t be there.`],
      ['talk', 'Talking', `Tap ${name()} to talk to ${P.them}. A few hours on, you can ask how ${P.their} day’s been. Tap a thought over ${P.their} head to see what it means.`],
      ['attention', '{Their} needs', `The bars along the top: tap them to see what each one is and what fills it. Feed, Care and Play look after ${P.them}.`],
      ['tidy', 'The room', `Tap the bed, the sink, the plant or any mess, to tell ${P.them} to see to it, or to do it yourself. ${cap(P.they)} might do it, or do it with attitude, later, by half, or not at all. Tap the telly, the computer, the shelf or the table to suggest something for ${P.them} to do: ${P.they} can say no to that, and it isn’t naughty.`],
      ['away', 'Time together', `The telly, a game, a book or a drawing, started or joined, is time with ${P.them} for as long as you choose: a bar fills while you keep the app open (a focus timer: get on with your own thing alongside ${P.them}). Stay the whole time and it means the most; leave early and it’s only less.`],
      ['rule', 'Rules', `Your rules are the list at the top of the room. ${cap(P.they)}’ll keep some and break some. You might catch ${P.them} at it, ${P.they} might own up, or there’ll be something to find (Look around: the magnifying glass beside {them}). Ask about it, and see if ${P.they}’${P.is === 'are' ? 're' : 's'} honest.`],
      ['warning', 'Correcting', `Anything to answer for is listed under Correct. Fit matters: too harsh, or for nothing, and ${P.they} resent${P.s} it; too soft, and it doesn’t land. Afterwards, aftercare.`],
      ['spanking', 'The dynamic, and role play', `Correct also has the dynamic (a spanking ${P.they} asked for; one because you want to) and role play. Maintenance comes through ${P.their} week: the calendar on the fridge, at the review or when a pattern shows. Any spanking starts with your hand: implements are to hand once {theyre} warm. Count them when you like. Maintenance is a correction, ${P.their} word stopping it. The rest is play: ${P.they} can say no, and nothing goes on the list. Warm up first, steady and firm, then build: past the edge it feels real, and that’s the point. ${cap(P.they)}’ll call yellow if it’s too fast, too hard, or the implement isn’t feeling good: put it right and ${P.they}’ll say green. Ignore it and it’s red, and red stops it. Ask ${P.their} colour any time.`],
      ['salve', '{Their} marks', `While there are any, tap ${name()} to look at them: yours to see, as much as to give. Cream (from Care, or as the spanking ends) eases sitting on them for a few hours, and they heal twice as fast while it’s working: the marks go sooner, and so does the tenderness after them. Looking tells you when each will be gone. ${cap(P.they)} might ask for it.`],
      ['e_heart', '{Their} word', 'It stops anything, at once. Nothing you do can override it. Needed too often, {theyll} want to talk.'],
      ['e_exclaim', 'What needs you', 'Notes over the room: something to deal with, or to answer. Tap one to see to it.'],
      ['them', 'About {them}', `The first button on the top row: how things stand between you, what you’ve found out about ${P.them}, {their} terms, and what’s happened lately.`],
    ];
    for (const [ic, h, t] of rows) { const r = el('div', 'li'), x = el('div', 'grow'); x.append(el('b', null, h), el('small', null, t)); r.append(img(ic), x); l.appendChild(r); }
    body.appendChild(l);
  });
}
function menuSheet() {
  if (modal) return;
  sheet('Subbi', (body, sh) => {
    const l = el('div', 'list');
    const row = (label, fn, cls) => { const b = btn(label, 'wide ' + (cls || ''), () => { fn(); }); b.style.justifyContent = 'flex-start'; l.appendChild(b); };
    const group = h => l.appendChild(el('div', 'group', h));
    // (the sandbox is only reached by its address, ?sandbox: the real game never mentions it)
    if (SANDBOX) {
      group('Sandbox');
      row('Sandbox controls', () => { sh.close(); sandboxSheet(); });
      row('Correction test', () => { sh.close(); testSetup(); });
      row('Leave sandbox', leaveSandbox);
    }
    group('About');
    row('About Subbi', () => { sh.close(); aboutSheet(); });
    row('How to play', () => { sh.close(); helpSheet(); });
    if (!SANDBOX && S && S.bond.status === 'together') row('Tutorial', () => { sh.close(); S.flags.guide = { step: 'talk', since: Date.now() }; save(); chips(); });
    if (!STANDALONE) row('Install on your phone', () => { sh.close(); installSheet(); });
    group('Settings');
    if (S && S.bond.status !== 'ended' && !TEST) row('{Their} terms', () => { sh.close(); termsPage(); });
    if (S && !TEST) row('You', () => { sh.close(); youSheet(); });
    const toggle = (label, k, on) => { const b = btn('', 'wide', () => { setPref(k, !prefs[k]); sh.redraw(); }); b.style.justifyContent = 'space-between'; b.append(el('span', null, label), el('span', 'state', on(prefs[k]))); b.setAttribute('aria-pressed', String(!!prefs[k])); l.appendChild(b); };
    toggle('Marks', 'marks', v => (v ? 'Shown' : 'Hidden'));
    toggle('Less movement', 'still', v => (v ? 'On' : 'Off'));
    toggle('Bigger text', 'big', v => (v ? 'On' : 'Off'));
    if (!TEST) row('Notifications', () => { sh.close(); notifySheet(); });
    group('Save');
    const ex = exportedAt();
    l.appendChild(el('p', 'small note', ex ? `Last copy saved ${Memory.ago(Date.now() - ex)}.` : 'No copy saved yet. Everything’s on this device only.'));
    row('Save a copy (export)', () => { exportSave(); sh.redraw(); });
    row('Open a saved copy (import)', importSave);
    row('Start over', startOver);
    body.appendChild(l);
  });
}
// Installing it: the save lives in the browser's storage, and Safari clears a site's after a week or so without a visit unless it's on the
// home screen. Installed, it's an app of its own, and kept.
function installSheet() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  sheet('Install on your phone', body => {
    body.append(el('p', null, 'Subbi keeps everything in your browser’s storage. On an iPhone or iPad, Safari can clear a website’s storage after a week or so without a visit, and {them} with it. Put on your home screen, it’s an app of its own, and it’s kept.'));
    if (installPrompt) { const b = btn('Install Subbi', 'go wide', async () => { installPrompt.prompt(); try { await installPrompt.userChoice; } catch (e) { /* (dismissed) */ } installPrompt = null; }); b.style.marginBottom = 'calc(var(--u) * 6)'; body.appendChild(b); }
    const l = el('div', 'list help');
    for (const [h, t] of [
      ['iPhone or iPad', 'In Safari, tap Share (the square with an arrow), then Add to Home Screen.'],
      ['Android', 'In Chrome, open the ⋮ menu, then Install app (or Add to Home screen).'],
      ['On a computer', 'In Chrome or Edge, use the install button at the end of the address bar.'],
    ]) { const r = el('div', 'li'), x = el('div', 'grow'); x.append(el('b', null, h), el('small', null, t)); r.appendChild(x); l.appendChild(r); }
    body.appendChild(l);
    body.appendChild(el('p', 'small', 'Saving a copy now and then (in the menu, under Save) keeps {them} safe whatever happens, and moves {them} to another device.'));
    if (!ios && !installPrompt) body.appendChild(el('p', 'small', 'If there’s no install option, your browser may not offer one: saving a copy still keeps {them} safe.'));
  });
}
function aboutSheet() {
  sheet('About Subbi', body => {
    body.append(el('p', null, 'Subbi is a game for adults about consensual discipline between adults. There’s no sexual content, and everyone in it is an adult.'),
      el('p', null, '{Their} word always works. If it’s called, everything stops at once, and nothing you do can override it.'),
      el('p', null, 'Everything stays on this device, in your browser’s storage. Nothing is sent anywhere, unless you turn on notifications: then only the times to ping your phone go to Subbi’s push server, and the words stay here. Export a copy to keep it safe or move it to another device.'),
      el('p', 'small', 'The spanking engine is Thorn’s, ported to 2D.'));
  });
}
function exportSave() {
  const blob = new Blob([Save.toJSON(S)], { type: 'application/json' }), a = el('a');
  a.href = URL.createObjectURL(blob); a.download = `subbi-${S.sub.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date(Clock.now()).toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  try { localStorage.setItem(EXPORTED_KEY, String(Date.now())); } catch (e) { /* (private browsing) */ }
  if (room) chips();
}
function importSave() {
  const i = el('input'); i.type = 'file'; i.accept = 'application/json,.json';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    try { const next = Save.fromJSON(await f.text()); if (!confirm(`Open ${next.sub.name}? This replaces who’s here now.`)) return; S = next; save(); location.reload(); }
    catch (e) { toast(e.message, 3600); }
  };
  i.click();
}
function startOver() {
  if (!confirm(pn(SANDBOX ? 'Start the sandbox over? Only the sandbox’s sub is deleted; your real one isn’t touched.' : 'Start over? Everything about {them} will be deleted from this device. Export a copy first if you want to keep it.'))) return;
  store.clear(); S = null; location.reload();
}

// ── Notifications (js/notify.js): kept on this device, not in the save. On, and with the push server set up (Notify.PUSH), what's coming is
// worked out as you leave, kept here for the service worker (js/notestore.js), and the server's given only the times to ping this phone.
// Back, it's all called off and anything still showing is put away. Never from the sandbox or the correction test. ──
const NOTIFY_KEY = 'subbi.notify', NOTIFY_SENT = 'subbi.notify.sent', NOTIFY_END = 'subbi.notify.endpoint';
let notifySet = (() => { try { return Notify.settings(JSON.parse(localStorage.getItem(NOTIFY_KEY) || 'null')); } catch (e) { return Notify.settings(); } })();
function setNotify(patch) { notifySet = Notify.settings(Object.assign({}, notifySet, patch)); try { localStorage.setItem(NOTIFY_KEY, JSON.stringify(notifySet)); } catch (e) { /* (private browsing) */ } }
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushReady = () => !!(Notify.PUSH.url && Notify.PUSH.key);
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in root && 'Notification' in root && location.protocol !== 'file:';
let pushEndpoint = (() => { try { return localStorage.getItem(NOTIFY_END); } catch (e) { return null; } })(), testAt = 0;
const keepEndpoint = e => { pushEndpoint = e || null; try { if (e) localStorage.setItem(NOTIFY_END, e); else localStorage.removeItem(NOTIFY_END); } catch (x) { /* */ } };
function b64u(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); }
async function pushSubscribe() {
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(Notify.PUSH.key) }));
  keepEndpoint(sub.endpoint); return sub;
}
async function pushUnsubscribe() {
  notifyBack();
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) { /* */ }
  keepEndpoint(null);
}
// (on opening: the subscription as it is now, renewed if the browser let the old one go)
function pushRefresh() {
  if (SANDBOX || TEST || !notifySet.on || !pushReady() || !canPush()) return;
  navigator.serviceWorker.ready.then(reg => reg.pushManager.getSubscription()).then(sub => (sub ? keepEndpoint(sub.endpoint) : Notification.permission === 'granted' ? pushSubscribe() : null)).catch(() => {});
}
// (sent as a beacon: it goes even as the page is put away, and it's plain text, so there's nothing to ask first)
const beacon = (path, body) => { try { return navigator.sendBeacon(Notify.PUSH.url.replace(/\/$/, '') + path, new Blob([JSON.stringify(body)], { type: 'text/plain' })); } catch (e) { return false; } };
// (the picture on one: their face as it'll be, on the night plum, crisp; drawn here, where their look is, and kept with the words)
function faceIcon(expr) {
  try {
    // (head and shoulders: a 40-pixel square of the 48-pixel portrait, from just above the hair, five screen pixels to one)
    const N = 40, X0 = 4, Y0 = 6, K = 5, P = Figure.portrait(S.sub.look, { body: S.sub.body, expr: expr || 'happy' }), small = el('canvas'), cv = el('canvas');
    small.width = small.height = N; const sg = small.getContext('2d'), img = sg.createImageData(N, N), d = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = Math.min(1, Math.hypot(x - 19.5, y - 14) / 30), t = (y * N + x) * 4, f = ((y + Y0) * P.w + x + X0) * 4;
      if (y + Y0 < P.h && x + X0 < P.w && P.data[f + 3] >= 128) { d[t] = P.data[f]; d[t + 1] = P.data[f + 1]; d[t + 2] = P.data[f + 2]; }
      else { d[t] = 0x3a - 0x16 * k; d[t + 1] = 0x24 - 0x0c * k; d[t + 2] = 0x30 - 0x10 * k; }
      d[t + 3] = 255;
    }
    sg.putImageData(img, 0, 0);
    cv.width = cv.height = N * K; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, N * K, N * K);
    return cv.toDataURL('image/png');
  } catch (e) { return 'icons/icon-192.png'; }
}
const TEST_NOTE = () => ({ id: 'test', at: testAt, kind: 'test', title: name(), body: pn('This is how {they}’ll reach you.'), tag: 'subbi-test', icon: faceIcon('happy') });
// (leaving: the next day's, worked out from a copy; by the phone's own clock)
function notifyLeave() {
  if (SANDBOX || TEST || !notifySet.on || !pushReady() || !pushEndpoint || !S) return;
  const skew = Clock.now() - Date.now();
  const items = (S.bond.status === 'together' ? Notify.forecast(S, Clock.now(), notifySet, { fmt: pn }) : []).map(x => Object.assign(x, { at: x.at - skew }));
  const faces = {}; for (const x of items) x.icon = faces[x.face] || (faces[x.face] = faceIcon(x.face));
  if (testAt > Date.now()) items.push(TEST_NOTE());
  beacon('/schedule', { endpoint: pushEndpoint, times: Notify.times(items) });
  NoteStore.put(items).catch(() => {});
  try { localStorage.setItem(NOTIFY_SENT, '1'); } catch (e) { /* */ }
}
// (back: called off, and put away)
function notifyBack() {
  if (SANDBOX || TEST) return;
  let sent = false; try { sent = !!localStorage.getItem(NOTIFY_SENT); localStorage.removeItem(NOTIFY_SENT); } catch (e) { /* */ }
  if (sent && pushReady() && pushEndpoint && !(testAt > Date.now())) { beacon('/cancel', { endpoint: pushEndpoint }); NoteStore.clear().catch(() => {}); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.ready.then(r => r.getNotifications()).then(ns => ns.forEach(n => { if (n.tag !== 'subbi-test') n.close(); })).catch(() => {});
}
// (a test, in a minute or so, through the server: it comes even with the app open)
async function notifyTest() {
  testAt = Date.now() + 60000;
  await NoteStore.put([TEST_NOTE()]);
  beacon('/schedule', { endpoint: pushEndpoint, times: Notify.times([TEST_NOTE()]) });
  toast('A test is on its way: give it a minute or two.', 3200);
}
// (what one looks like, shown here and now: no server needed)
async function notifyPreview() {
  if (!canPush()) return toast('This browser can’t show notifications.');
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return toast('Notifications weren’t allowed.');
  const reg = await navigator.serviceWorker.ready;
  reg.showNotification(name(), { body: pn('Getting into bed. Tuck {them} in?'), tag: 'subbi-test', icon: faceIcon('soft'), badge: 'icons/badge-96.png' });
}
function notifySheet() {
  sheet('Notifications', (body, sh) => {
    body.appendChild(el('p', null, pn('A ping on this phone when something’s waiting on you while you’re away: {their} pages (up in the morning, a mealtime, winding down, tuck me in), something {they} ask{s} for, and the like. Never a rule broken: that’s for you to find.')));
    if (SANDBOX) { body.append(el('p', 'small', 'The sandbox never sends any. Here’s what one looks like:'), btn('Show me one', 'wide', notifyPreview)); return; }
    if (!pushReady()) { body.appendChild(el('p', 'small', 'Notifications aren’t switched on for Subbi yet.')); return; }
    if (!canPush()) { body.appendChild(el('p', 'small', IOS && !STANDALONE ? 'On an iPhone or iPad, add Subbi to your Home Screen first (in Safari, Share, then Add to Home Screen), open it from there, and turn them on here.' : 'This browser can’t show notifications.')); return; }
    if (Notification.permission === 'denied') { body.appendChild(el('p', 'small', 'Notifications are blocked for Subbi. Allow them in your browser’s or phone’s settings, then come back here.')); return; }
    const l = el('div', 'list notif');
    const toggle = (label, on, fn) => { const b = btn('', 'wide', fn); b.style.justifyContent = 'space-between'; b.append(el('span', null, pn(label)), el('span', 'state', on ? 'On' : 'Off')); b.setAttribute('aria-pressed', String(!!on)); l.appendChild(b); };
    const stepper = (label, v, dn, up) => { const r = el('div', 'li'), st = el('span', 'step'); st.append(btn('−', '', () => { dn(); sh.redraw(); }), el('span', 'v', v), btn('+', '', () => { up(); sh.redraw(); })); r.append(el('span', 'grow', label), st); l.appendChild(r); };
    toggle('Notifications', notifySet.on, async () => {
      if (notifySet.on) { setNotify({ on: false }); await pushUnsubscribe(); return sh.redraw(); }
      try {
        if ((await Notification.requestPermission()) !== 'granted') { toast('Notifications weren’t allowed.'); return sh.redraw(); }
        await pushSubscribe(); setNotify({ on: true }); toast('Notifications on.');
      } catch (e) { toast('Couldn’t turn them on: ' + (e.message || 'try again later.'), 3600); }
      sh.redraw();
    });
    if (notifySet.on) {
      l.appendChild(el('div', 'group', 'What for'));
      for (const K of Notify.KINDS) toggle(K.label, notifySet.kinds[K.k], () => { setNotify({ kinds: Object.assign({}, notifySet.kinds, { [K.k]: !notifySet.kinds[K.k] }) }); sh.redraw(); });
      l.appendChild(el('div', 'group', 'When'));
      const q = notifySet.quiet, half = (m, d) => ((m + d * 30) % 1440 + 1440) % 1440, setQ = x => setNotify({ quiet: Object.assign({}, q, x) });
      toggle('Quiet hours', q.on, () => { setQ({ on: !q.on }); sh.redraw(); });
      if (q.on) { stepper('From', hhmm(q.from), () => setQ({ from: half(q.from, -1) }), () => setQ({ from: half(q.from, 1) })); stepper('To', hhmm(q.to), () => setQ({ to: half(q.to, -1) }), () => setQ({ to: half(q.to, 1) })); }
      l.appendChild(el('p', 'small note', pn('In your quiet hours, a serious talk or {them} falling poorly waits till they’re over; the rest are let go.')));
      stepper('The most in a day', String(notifySet.cap), () => setNotify({ cap: Math.max(1, notifySet.cap - 1) }), () => setNotify({ cap: Math.min(12, notifySet.cap + 1) }));
      l.appendChild(el('div', 'group', 'On the lock screen'));
      toggle('Show what {theyre} asking for', notifySet.reveal, () => { setNotify({ reveal: !notifySet.reveal }); sh.redraw(); });
      l.appendChild(el('p', 'small note', notifySet.reveal ? 'Shown in full: anyone who sees your lock screen will too.' : 'Off, it just says “Asking for something.”, and aftercare and lines are kept vague too: anyone nearby can see a lock screen.'));
      const b = btn('Send a test', 'wide', notifyTest); b.style.justifyContent = 'flex-start'; l.appendChild(b);
    }
    body.appendChild(l);
    body.appendChild(el('p', 'small', 'What’s sent: only the times to ping this phone, to Subbi’s push server. The words stay here. Back in the app, anything still to come is called off, and worked out again when you leave.'));
  });
}

// ── Coming and going: when the app's hidden, save; when it's back, catch up as if away, and say what happened ──
document.addEventListener('visibilitychange', () => {
  if (!S || !room) return;
  if (document.visibilityState === 'hidden') { S.lastSeen = Clock.now(); hiddenAt = Date.now(); save(); notifyLeave(); return; }
  notifyBack();
  if (S.snap && SnapView.active) { if (Date.now() - hiddenAt <= FOCUS_GRACE) return; SnapView.stop(); return; }
  if (S.puzzle && PuzzleView.active) { if (Date.now() - hiddenAt <= FOCUS_GRACE) return; PuzzleView.stop(); return; }
  if (S.race && RaceView.active) { if (Date.now() - hiddenAt <= FOCUS_GRACE) return; RaceView.stop(); return; }
  if (S.cuddle && CuddleView.active && Date.now() - hiddenAt <= FOCUS_GRACE) { wakeLock(true); return; }
  if (S.focus) {
    if (Date.now() - hiddenAt <= FOCUS_GRACE) { wakeLock(true); if (!SANDBOX) { const evs = World.tick(S, Clock.now()); if (evs.length) events(evs); save(); refresh(); } return; }
    const e = World.focusLeave(S, Clock.now(), S.clock.t); save(); refresh(); if (e) focusSaid(e);
  }
  if (S.illCuddle) {
    if (Date.now() - hiddenAt <= FOCUS_GRACE) { wakeLock(true); if (!SANDBOX) { const evs = World.tick(S, Clock.now()); if (evs.length) events(evs); save(); refresh(); } return; }
    const e = World.illCuddleEnd(S, Clock.now(), 'left', S.clock.t); save(); refresh();
    if (e) toast(`The cuddle ended when you left, after ${e.mins} minute${e.mins === 1 ? '' : 's'}.`, 3000);
  }
  if (SANDBOX) return;
  const evs = World.advance(S, Clock.now(), { present: false }); digest(evs, true); save(); refresh();
  if (S.bond.status === 'ended') return ending();
  nightCheck();
});

// ═══ The sandbox (?sandbox): a sub of its own, kept apart from the real one (its own save).
// Time stands still till you play it or skip it, and the panel sets their needs and where things stand, and makes anything happen (js/world.js's World.force). ═══
function leaveSandbox() { location.href = location.pathname; }
function sandboxNew() {
  const s = screen(), c = el('div', 'center scroll'); s.appendChild(c);
  c.append(el('h1', 'title', 'Sandbox'), el('p', 'lede', 'A sub of its own, kept apart from your real one. Time stands still here till you play it or skip it, and you can make anything happen.'));
  const Q = { style: 'overt', body: 'f' }, p = el('div', 'panel');
  const draw = () => {
    p.innerHTML = '';
    p.append(el('h2', null, 'A ready-made sub'), el('p', 'small', 'How they resist'));
    const sg = el('div', 'seg'); for (const k of Object.keys(Sub.STYLES)) sg.appendChild(btn(Sub.STYLES[k].label, Q.style === k ? 'on' : '', () => { Q.style = k; draw(); }));
    const bg = el('div', 'seg'); for (const [k, l] of [['f', 'Woman'], ['m', 'Man']]) bg.appendChild(btn(l, Q.body === k ? 'on' : '', () => { Q.body = k; draw(); }));
    p.append(sg, el('p', 'small', 'Body'), bg);
    const go = btn(TEST ? 'Start the test' : 'Start', 'go big wide', () => quickSub(Q)); go.style.marginTop = 'calc(var(--u) * 8)'; p.appendChild(go);
  };
  draw(); c.appendChild(p);
  const more = el('div', 'list'); more.style.marginTop = 'calc(var(--u) * 6)';
  more.append(btn('Make one in the creator', 'wide', () => create()), btn('Back to the real one', 'quiet wide', leaveSandbox));
  c.appendChild(more);
}
function quickSub(Q) {
  const m = Q.body === 'm';
  S = World.create({ now: Date.now(), tz: tz(), title: 'Sir',
    sub: { name: m ? 'Sam' : 'Alex', age: 28, pronouns: m ? 'he' : 'she', body: Q.body, style: Q.style, word: 'red', reasons: ['habits'],
      look: m ? { hairStyle: 'short', hair: Figure.HAIRS[0], top: '#c85a5a', bottoms: '#3a3a3e' } : { hairStyle: 'bob', hair: Figure.HAIRS[6], top: '#7aa85a', bottomsStyle: 'skirt', bottoms: '#5a4a42' } },
    rules: Object.keys(Rules.TYPES).map(type => ({ type, strictness: 'firm' })) });
  S.termsDone = true; save();
  TEST ? testSetup() : enter(false);
}
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const SKIPS = [['+5m', 5], ['+15m', 15], ['+1h', 60], ['+6h', 360], ['+1d', 1440]], AT = ['07:00', '12:00', '18:00', '22:00', '23:45'];
const HOWS = [['caught', 'Caught at it'], ['evidence', 'Leaves evidence'], ['confess', 'Owns up'], ['hidden', 'Gets away with it']];
const TALKS = [['neglect', 'Neglected'], ['harsh', 'Too harsh'], ['unfair', 'Unfair'], ['word', '{Their} word, too often'], ['hurt', 'Feelings worn away'], ['slack', 'Too slack']];
function skip(ms) {
  if (!(ms > 0) || S.bond.status === 'ended') return;
  const evs = World.advance(S, S.clock.t + ms, { present: SBX.here });
  save(); refresh();
  if (S.bond.status === 'ended') return ending();
  digest(evs, true, 'In the meantime', true);
  if (!evs.length) toast(`It’s ${hhmm(World.localMin(Clock.now(), S.clock.tz))}. Nothing happened.`);
}
function untilTime(hm) { const [h, mi] = hm.split(':').map(Number), m = World.localMin(Clock.now(), S.clock.tz); return (((h * 60 + mi - m) % 1440 + 1440) % 1440 || 1440) * World.MIN; }
function force(what, o) {
  let evs; try { evs = World.force(S, what, o, Clock.now()); } catch (e) { toast(e.message); return []; }
  if (evs.length) events(evs);
  save(); refresh(); return evs;
}
function slider(v, fn) {
  const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round((v || 0) * 100);
  r.addEventListener('input', () => fn(+r.value / 100)); return r;
}
function sandboxSheet() {
  if (modal) return;
  const F = { rule: S.rules.length ? S.rules[0].type : null, how: 'caught', deliberate: false, talk: 'harsh' };
  sheet('Sandbox', (body, sh) => {
    const m = World.localMin(Clock.now(), S.clock.tz), day = Math.floor((S.clock.t - S.created) / World.DAY) + 1;
    const segOf = (items, on, pick) => { const g = el('div', 'seg'); for (const [k, l] of items) g.appendChild(btn(l, on(k) ? 'on' : '', () => pick(k))); return g; };
    body.appendChild(el('p', 'small', `It’s ${hhmm(m)}, day ${day}. ${SBX.speed ? (SBX.speed === 1 ? 'Time’s running' : `Time’s running at ${SBX.speed}×`) : 'Time’s paused'}: ` +
      'the button by the time plays it, at five, ten or twenty times the speed, or pauses it. Or skip it here.'));
    // time
    body.appendChild(el('div', 'group', 'Skip time'));
    body.appendChild(segOf([[true, 'You’re in the room'], [false, 'You’re out']], k => SBX.here === k, k => { SBX.here = k; sh.redraw(); }));
    const sk = segOf(SKIPS.map(([l, mins]) => [mins, l]), () => false, mins => { sh.close(); skip(mins * World.MIN); }); sk.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(sk);
    const at = segOf(AT.map(x => [x, 'To ' + x]), () => false, x => { sh.close(); skip(untilTime(x)); }); at.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(at);
    // needs, and where things stand
    body.appendChild(el('div', 'group', 'Needs'));
    const kn = el('div', 'kv'); for (const k of Needs.NEEDS) kn.append(el('span', null, Needs.LABELS[k]), slider(S.needs[k], v => force('needs', { [k]: v }))); body.appendChild(kn);
    body.appendChild(el('div', 'group', 'Between you'));
    const kr = el('div', 'kv'); for (const [k, l] of REL) kr.append(el('span', null, l), slider(S.rel[k], v => force('rel', { [k]: v }))); body.appendChild(kr);
    // a rule broken
    if (S.rules.length) {
      body.appendChild(el('div', 'group', 'A rule broken'));
      const sel = el('select', 'wide'); for (const r of S.rules) { const o = el('option', null, Rules.label(r)); o.value = r.type; o.selected = r.type === F.rule; sel.appendChild(o); }
      sel.onchange = () => { F.rule = sel.value; sh.redraw(); }; body.appendChild(sel);
      const hasEv = !!(Rules.TYPES[F.rule] && Rules.TYPES[F.rule].evidence);
      const hw = segOf(HOWS.filter(([k]) => k !== 'evidence' || hasEv), k => F.how === k, k => { F.how = k; sh.redraw(); }); hw.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(hw);
      const row = el('div', 'row'); row.style.marginTop = 'calc(var(--u) * 3)';
      const ck = el('label', 'li grow'), box = el('span', 'check' + (F.deliberate ? ' on' : '')); ck.append(box, el('span', null, 'On purpose'));
      ck.addEventListener('click', () => { F.deliberate = !F.deliberate; box.classList.toggle('on', F.deliberate); });
      row.append(ck, btn('Break it', 'go', () => { sh.close(); const evs = force('breach', { type: F.rule, how: F.how === 'evidence' && !hasEv ? 'caught' : F.how, deliberate: F.deliberate });
        if (F.how === 'evidence') toast('Done. It’s left something behind: Look round the room.', 3200); if (F.how === 'hidden') toast('Done. {They} got away with it, for now.', 3200); if (!evs.length) toast('Nothing happened.'); }));
      body.appendChild(row);
    }
    // bratting, and the rest
    body.appendChild(el('div', 'group', 'Bratting'));
    body.appendChild(segOf(Object.entries(BRAT), () => false, k => { sh.close(); force('brat', { act: k, present: SBX.here }); }));
    // (in fun: a trusting, obedient, loving sub's cheek, to be caught; their playfulness is hidden in the game, shown here)
    body.appendChild(el('p', 'small', `In fun (playfulness ${Math.round((S.flags.playUrge || 0) * 100)}%, from 60% with you there):`));
    const DV = World.status(S).drive;
    if (DV) body.appendChild(el('p', 'small', `Drive ${Math.round(DV.v * 100)}%, expecting ${Math.round(DV.expect * 100)}%${DV.without >= 0 ? `, going without ${Math.round(DV.without)} h` : ''}.`));
    body.appendChild(segOf(Object.entries(PLAY), () => false, k => { sh.close(); force('brat', { act: k, present: true, playful: true }); }));
    body.appendChild(el('div', 'group', 'Other things'));
    const other = [['request', 'Ask for a treat', () => force('request')], ['sleep', 'Go to bed', () => force('sleep')], ['wake', 'Wake up', () => force('wake')], ['nap', 'Have a nap', () => force('nap')],
      ['upLate', 'Stay up late', () => force('upLate')], ['nightOwl', 'Up at 2am', () => force('nightOwl', { mins: 30 })], ['thirst', 'Thirsty', () => force('thirst')], ['review', 'Week review', () => force('review')], ['handheld', 'Handheld in bed', () => force('handheld')], ['pageUp', 'Page you: up', () => force('page', { what: 'up' })], ['pageMeal', 'Page you: hungry', () => force('page', { what: 'meal', meal: 'lunch' })],
      ['pageWind', 'Page you: winding down', () => force('page', { what: 'wind' })], ['pageTuck', 'Page you: tuck me in', () => force('page', { what: 'tuck' })], ['out', S.activity.kind === 'out' || S.activity.kind === 'working' ? 'Done with work' : 'Off to work',
        () => force('out', S.activity.kind === 'out' || S.activity.kind === 'working' ? { on: false, present: SBX.here } : { hours: 8, present: SBX.here })], ['mess', 'Make a mess', () => force('mess', { mess: 0.8 })], ['tidy', 'Tidy the room', () => force('mess', { mess: 0 })],
      ['marks', 'Fresh marks', () => force('marks', { cheekL: 0.7, cheekR: 0.7, sitspotL: 0.8, sitspotR: 0.8, thighsL: 0.3, thighsR: 0.3 })], ['clear', 'Clear the marks', () => force('marks', {})],
      ['salve', 'Ask for cream', () => force('request', { what: 'salve' })], ['maintenance', 'Ask for maintenance', () => force('request', { what: 'maintenance' })], ['scene', 'Ask for a spanking', () => force('request', { what: 'scene' })],
      ...(Sub.allows(S.sub, 'intimacy') ? [['driveFull', 'Drive full', () => force('driveFull')], ['driveDay', 'Drive full a day', () => force('driveDay')], ['tired', 'Tired', () => force('tired')]] : []),
      ['cuddle', 'Ask for a cuddle', () => force('request', { what: 'cuddle' })], ['cuddleWhine', 'Whine for a cuddle', () => force('request', { what: 'cuddle', whine: true })]];
    body.appendChild(segOf(other.map(([k, l]) => [k, l]), () => false, k => { sh.close(); other.find(x => x[0] === k)[2](); }));
    // (the chores as they stand; and how they'll answer the next time they're told to do one)
    body.appendChild(el('div', 'group', 'Chores'));
    const C = World.choreState(S), seg2 = (items, on, pick) => { const g = segOf(items, on, pick); g.style.marginTop = 'calc(var(--u) * 3)'; return g; };
    body.appendChild(segOf([['made', 'Bed made'], ['half', 'Half made'], ['unmade', 'Unmade']], k => C.bed === k, k => { force('chores', { bed: k }); sh.redraw(); }));
    body.appendChild(seg2([[0, 'Sink empty'], [2, '2 meals'], [5, '5 meals'], [9, '9 meals']], k => C.dishes === k, k => { force('chores', { dishes: k }); sh.redraw(); }));
    body.appendChild(seg2([['fine', 'Plant fine'], ['dry', 'Dry'], ['drooping', 'Drooping'], ['yellowing', 'Yellowing'], ['dying', 'Dying'], ['dead', 'Dead']], k => C.plant === k, k => { force('chores', { plant: k }); sh.redraw(); }));
    body.appendChild(el('p', 'small', 'Told to do a chore, or sent to bed, next time {they}:'));
    body.appendChild(segOf([['', 'As {they} would'], ['does', 'Do it'], ['attitude', 'Attitude'], ['later', 'Say later'], ['half', 'Do half'], ['bargain', 'Bargain'], ['refuses', 'Refuse']],
      k => (S.flags.nextAnswer || '') === k, k => { force('answer', { next: k || null }); sh.redraw(); }));
    // (the paddle or the belt: open now, agreed for later first if it wasn't; or nearly, so the next correction with the rung below it is
    // the one that takes them past it, for their offer partway through)
    body.appendChild(el('div', 'group', 'Implements'));
    if (!S.sub.limits.consequences.includes('spanking')) body.appendChild(el('p', 'small', 'A spanking isn’t in {their} terms.'));
    else {
      const tk = ['paddle', 'belt'].filter(k => !S.sub.limits.implements.includes(k));
      if (!tk.length) body.appendChild(el('p', 'small', 'The paddle and the belt are both in {their} terms.'));
      else body.appendChild(segOf(tk.flatMap(k => [[k, `Open: ${IMPL_NAME[k]}`], [k + ':near', `Nearly: ${IMPL_NAME[k]}`]]), () => false, v => {
        const [k, near] = v.split(':'); sh.close();
        try { World.force(S, 'gate', { implement: k, near: !!near }, Clock.now()); } catch (e) { return toast(e.message); }
        save(); refresh(); toast(near ? `One more taken well with what’s below ${IMPL_NAME[k]}, and it opens.` : `${cap(IMPL_NAME[k])}: open for {them} now.`, 3000);
      }));
    }
    // (a clean slate between you: the bad memories, and what they left)
    body.appendChild(el('div', 'group', 'Memories'));
    body.appendChild(segOf([['scrub', 'Scrub bad memories']], () => false, () => { sh.close(); const e = force('scrub').find(x => x.type === 'scrubbed'); if (!e) return;
      toast(`${e.n ? `${e.n} bad memor${e.n === 1 ? 'y' : 'ies'} forgotten` : 'Nothing bad to forget'}. No grudge${e.talk ? ', and the serious talk’s off' : ''}.`, 3600); }));
    body.appendChild(el('p', 'small', 'For when something went wrong that you didn’t mean. Forgets corrections {they} thought unfair or harsh, {their} word or a red, being left alone ill, a deal or a later let lapse, and any serious talk; clears {their} grudge and any sulk, and puts {their} feelings for you back where they began. {Their} terms stay as they are.'));
    // (a cold: on waking for the day, as colds come, whatever the time now; or over it, and none to come)
    body.appendChild(el('div', 'group', 'Health'));
    const sick = !!S.ill || !!S.flags.illNext;
    body.appendChild(segOf([['ill', 'Wake with a cold'], ['well', 'Get better now']], k => (k === 'ill') === sick, k => {
      sh.close(); force('ill', { on: k === 'ill', next: true });
      if (k === 'ill' && !S.ill) toast(`${name()}’ll wake up with a cold, the next time ${pr().they} wake${pr().s} for the day.`, 3200);
    }));
    if (S.flags.illNext && !S.ill) body.appendChild(el('p', 'small', `${cap(pr().they)}’ll wake up with a cold, the next time ${pr().they} wake${pr().s} for the day.`));
    // (poorly, in bed: asking for the telly brought round, or a book; the telly put back where it was)
    if (S.ill && S.activity.kind === 'poorly') {
      const ask = [['illBook', 'Ask for a book'], ['illTv', 'Ask for the telly']].concat(S.room.tv === 'bed' ? [['tvBack', 'Put the telly back']] : [],
        World.onTheMend(S, Clock.now()) ? (S.ill.up ? [] : [['illUp', 'Ask to get up']]) : [['mend', 'On the mend now']]);
      const g2 = segOf(ask, () => false, k => { sh.close(); if (k === 'tvBack') { S.room.tv = null; save(); refresh(); } else if (k === 'mend') force('ill', { mend: true }); else force('request', { what: k }); }); g2.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(g2);
    }
    // (staying up at something in particular; and grounded, the telly or a game taken back: in the room with you, it's bratting)
    body.appendChild(el('div', 'group', 'Up late, or grounded'));
    const late = [['tv', 'Up late: telly'], ['games', 'Up late: a game'], ['reading', 'Up late: a book'], ['cards', 'Up late: cards'], ['drawing', 'Up late: drawing'],
      ['puzzle', 'Up late: a jigsaw'], ['sneakTv', 'Sneak the telly'], ['sneakGames', 'Sneak a game']];
    body.appendChild(segOf(late, () => false, k => { sh.close(); if (k === 'sneakTv' || k === 'sneakGames') force('sneak', { what: k === 'sneakTv' ? 'tv' : 'games', present: SBX.here }); else force('upLate', { what: k }); }));
    // (grounded for a day: just now, or half of it served; asking for them back, or whining for them; or not grounded at all)
    const gr = World.status(S).grounded, grounds = [['ground', 'Grounded, a day'], ['half', 'Half served']].concat(gr ? [['ask', 'Ask for them back'], ['whine', 'Whine for them back'], ['off', 'Not grounded']] : []);
    const g3 = segOf(grounds, () => false, k => { sh.close(); if (k === 'ask' || k === 'whine') force('request', { what: 'privileges', whine: k === 'whine' }); else force('ground', k === 'off' ? { off: true } : { served: k === 'half' ? 0.5 : 0 }); });
    g3.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(g3);
    body.appendChild(el('div', 'group', '{Their} own time'));
    const own = [['tv', 'Watch TV'], ['games', 'Play a game'], ['reading', 'Read a book'], ['cards', 'Patience'], ['drawing', 'Draw'], ['puzzle', 'A jigsaw'], ['', 'Stop']];
    body.appendChild(segOf(own, k => (S.pastime ? S.pastime.what : '') === k && !!k, k => { sh.close(); force('pastime', { what: k }); }));
    body.appendChild(el('p', 'small', '{Their} next game of Snap:'));
    body.appendChild(segOf([['', 'As {they} {is}'], ['fair', 'Fair'], ['playful', 'Cheeky'], ['malicious', 'Mean']], k => (S.flags.snapForce || '') === k, k => { force('snap', { mode: k || null }); sandboxSheet(); }));
    body.appendChild(el('p', 'small', '{Their} next jigsaw (cheeky or mean, {theyll} hide a piece):'));
    body.appendChild(segOf([['', 'As {they} {is}'], ['fair', 'Fair'], ['playful', 'Cheeky'], ['malicious', 'Mean']], k => (S.flags.puzzleForce || '') === k, k => { force('puzzle', { mode: k || null }); sandboxSheet(); }));
    body.appendChild(el('p', 'small', '{Their} next race game (cheeky or mean, {theyll} miscount), and whether {they} ask{s} for house rules:'));
    body.appendChild(segOf([['', 'As {they} {is}'], ['fair', 'Fair'], ['playful', 'Cheeky'], ['malicious', 'Mean']], k => (S.flags.raceForce || '') === k, k => { force('race', { mode: k || null }); sandboxSheet(); }));
    body.appendChild(segOf([['', 'As {they} {is}'], ['yes', '{They} ask{s}'], ['no', '{They} {dont}']], k => (S.flags.raceAsk === true ? 'yes' : S.flags.raceAsk === false ? 'no' : '') === k, k => { force('race', { ask: k === 'yes' ? true : k === 'no' ? false : null }); sandboxSheet(); }));
    body.appendChild(el('p', 'small', `{Their} drawing: skill ${Math.round(World.art(S).skill * 100)}%${World.art(S).wip ? `, ${World.DRAW[World.art(S).wip.subject].thing} on the go` : ''}. Finish one:`));
    body.appendChild(segOf([['proud', 'Proud of it'], ['shy', 'Not sure of it']], () => false, k => { sh.close(); force('drawing', { proud: k === 'proud' }); }));
    body.appendChild(segOf([['0.15', 'Rough'], ['0.5', 'Middling'], ['0.9', 'Good']], k => Math.abs(World.art(S).skill - +k) < 0.05, k => { force('drawing', { skill: +k, skillOnly: true }); sandboxSheet(); }));
    body.appendChild(el('div', 'group', 'A serious talk'));
    if (S.bond.status === 'talk') body.appendChild(el('p', 'small', '{Theyve} asked for one already. It’s waiting for you in the room.'));
    else {
      body.appendChild(segOf(TALKS, k => F.talk === k, k => { F.talk = k; sh.redraw(); }));
      const tb = btn('{They} ask{s} for a talk', 'wide', () => { sh.close(); force('talk', { reason: F.talk }); }); tb.style.marginTop = 'calc(var(--u) * 3)'; body.appendChild(tb);
    }
    body.appendChild(el('div', 'group', 'This sandbox'));
    const l = el('div', 'list');
    for (const [label, fn, cls] of [['Correction test', () => { sh.close(); testSetup(); }], ['A new sandbox sub', startOver], ['Leave the sandbox', leaveSandbox, 'quiet']]) { const b = btn(label, 'wide ' + (cls || ''), fn); b.style.justifyContent = 'flex-start'; l.appendChild(b); }
    body.appendChild(l);
  });
}

// ═══ The correction test (?sandbox&test, or from the sandbox): straight into a spanking of the sandbox's sub, set up however you like.
// Nothing is kept: the result is shown, and the sandbox's sub is as it was. ═══
const TST = { style: null, implement: 'hand', strokes: 12, position: 'otk', clothes: 'dressed', defiance: 0.5, submission: 0.4, comfort: 0.5, resentment: 0, tolerance: null, marks: 'none', last: null };
const CLOTHES = { dressed: { bottoms: 'up', under: 'up' }, under: { bottoms: 'down', under: 'up' }, bare: { bottoms: 'down', under: 'down' } };
function testSetup() {
  if (S.scene) World.cancelScene(S);
  if (TST.style == null) { TST.style = S.sub.style; TST.tolerance = S.sub.pain.tolerance; Object.assign(TST, { defiance: S.rel.defiance, submission: S.rel.submission, comfort: S.rel.comfort, resentment: S.rel.resentment }); }
  room = null; roomEl = null;
  const s = screen(), c = el('div', 'center scroll'); s.appendChild(c);
  c.append(el('h1', 'title', 'Correction test'), el('p', 'lede', `Straight into a spanking, with ${name()}, set up however you like. Nothing’s kept.`));
  if (TST.last) c.appendChild(testResult(TST.last));
  const p = el('div', 'panel'), segOf = (items, on, pick) => { const g = el('div', 'seg'); for (const [k, l] of items) g.appendChild(btn(l, on(k) ? 'on' : '', () => { pick(k); draw(); })); return g; };
  const draw = () => {
    p.innerHTML = '';
    p.append(el('h2', null, 'Set up'));
    p.append(el('p', 'small', 'How they resist'), segOf(Object.keys(Sub.STYLES).map(k => [k, Sub.STYLES[k].label]), k => TST.style === k, k => { TST.style = k; }));
    p.append(el('p', 'small', 'With'), segOf(S.sub.limits.implements.map(k => [k, IMPL_LABEL[k]]), k => TST.implement === k, k => { TST.implement = k; }));
    // (the paddle and the belt: counted, a stroke at a time)
    if (World.COUNTED_WITH.includes(TST.implement)) p.append(el('p', 'small', 'Strokes, counted'), segOf([6, 12, 18, 24].map(n => [n, String(n)]), n => TST.strokes === n, n => { TST.strokes = n; }));
    if (TST.implement === 'paddle') p.append(el('p', 'small', 'Where'), segOf([['otk', 'Across my knee'], ['arm', 'Over the sofa arm']], k => TST.position === k, k => { TST.position = k; }));
    p.append(el('p', 'small', 'They start'), segOf([['dressed', 'Dressed'], ['under', 'In their underwear'], ['bare', 'Bare']], k => TST.clothes === k, k => { TST.clothes = k; }));
    p.append(el('p', 'small', 'Already marked'), segOf([['none', 'No'], ['some', 'A little'], ['lots', 'Very']], k => TST.marks === k, k => { TST.marks = k; }));
    const kv = el('div', 'kv'); kv.style.marginTop = 'calc(var(--u) * 5)';
    for (const [k, l] of [['defiance', 'Defiance'], ['submission', 'Gives way to you'], ['comfort', 'Trusts you'], ['resentment', 'Resentment'], ['tolerance', 'Takes pain']]) {
      const out = el('small', null, Math.round(TST[k] * 100)); const r = slider(TST[k], v => { TST[k] = v; out.textContent = Math.round(v * 100); });
      const cell = el('div', 'row'); cell.style.flexWrap = 'nowrap'; cell.append(r, out); kv.append(el('span', null, l), cell);
    }
    p.appendChild(kv);
    const go = btn('Start', 'go big wide', () => runTest()); go.style.marginTop = 'calc(var(--u) * 8)'; p.appendChild(go);
  };
  draw(); c.appendChild(p);
  const more = el('div', 'list'); more.style.marginTop = 'calc(var(--u) * 6)';
  more.append(btn(TEST ? 'Into the sandbox' : 'Back to the sandbox', 'wide', () => { if (TEST) location.href = location.pathname + '?sandbox'; else enter(true); }), btn('Back to the real one', 'quiet wide', leaveSandbox));
  c.appendChild(more);
}
const tstAttitude = () => Math.round(3 * Math.min(1, 1.6 * TST.resentment + 0.4 * Math.max(0, TST.defiance - 0.5)));
async function runTest() {
  const profile = Sub.create(Object.assign({}, S.sub, { style: TST.style, pain: { tolerance: TST.tolerance, resilience: S.sub.pain.resilience } }));
  const rel = Object.assign({}, S.rel, { defiance: TST.defiance, submission: TST.submission, comfort: TST.comfort, resentment: TST.resentment });
  const mk = TST.marks === 'none' ? {} : TST.marks === 'some' ? { cheekL: 0.3, cheekR: 0.3, sitspotL: 0.35, sitspotR: 0.35, thighsL: 0.1, thighsR: 0.1 } : { cheekL: 0.75, cheekR: 0.75, sitspotL: 0.85, sitspotR: 0.85, thighsL: 0.4, thighsR: 0.4 };
  // (straight in with what you chose, warm enough for it already; the paddle and the belt counted from the start)
  const res = await Spank.open({ look: S.sub.look, body: S.sub.body, profile, rel, marks: mk, implement: TST.implement, position: World.positionFor(TST.implement, TST.position), clothes: Object.assign({ top: 'down' }, CLOTHES[TST.clothes]),
    warm: root.Correction.WARM_FOR[TST.implement] || 0, rng: Rng.create((Date.now() ^ 0x5bd1e995) >>> 0), voice: Lines.voice(World.ctx(S, { rng: uiRng, profile })), name: name(), word: S.sub.word, scale: roomK,
    count0: World.COUNTED_WITH.includes(TST.implement) ? TST.strokes : 0, say: sayF, attitude: tstAttitude(), strokes: Discipline.DETAILS.spanking.strokes });
  TST.last = Object.assign({}, res, { from: { implement: TST.implement, clothes: TST.clothes } });
  testSetup();
}
function testResult(r) {
  const p = el('div', 'panel'); p.style.marginBottom = 'calc(var(--u) * 6)';
  const m = Math.floor((r.duration || 0) / 60), sec = Math.round((r.duration || 0) % 60);
  p.append(el('h2', null, r.outcome === 'word' ? `Stopped: {they} used {their} word` : 'How it went'));
  const kv = el('div', 'kv'), add = (k, v) => kv.append(el('span', null, k), el('span', null, v));
  add(r.forfeit ? 'Strokes' : 'Smacks', r.forfeit ? `${r.hits} (counted ${r.forfeit.counted} of ${r.forfeit.total})` : String(r.hits)); add('How long', `${m}:${String(sec).padStart(2, '0')}`);
  if ((r.moves || []).length) add('Moved', r.moves.map(x => x.position === 'arm' ? `over the arm (${x.implement})` : x.counted ? `the ${x.implement}, counted` : 'back across your knee').join(', then '));
  add('At its worst', `${cap(r.band)} (${Math.round(r.peak * 100)}%)`);
  add('Defiance', `${Math.round(r.defiance.from * 100)} → ${Math.round(r.defiance.to * 100)}`);
  add('Broke', r.broke ? 'Yes: {they} gave in' : 'No');
  add('Compliance gained', String(Math.round(r.compliance * 100))); add('Resentment', String(Math.round(r.resentment * 100)));
  add('Hands back', String(r.covers || 0));
  const mk = Object.entries(r.marks || {}).filter(([, v]) => v > 0.05).map(([k, v]) => `${k.replace(/([LR])$/, ' $1')} ${Math.round(v * 100)}`);
  add('Marks', mk.length ? mk.join(', ') : 'None');
  const w = Discipline.weight('spanking', { result: r }); add('Counts as', `${Math.round(w * 10) / 10} (how serious a correction it was)`);
  p.appendChild(kv);
  return p;
}

// ── For trying things out (?dev=1): skip time ahead ──
function devTools() {
  const d = el('div'); d.id = 'dev';
  const skip = (label, ms) => d.appendChild(btn(label, '', () => { Clock.skip(ms); if (S && room) { const evs = World.advance(S, Clock.now(), { present: false }); digest(evs, true); save(); refresh(); } }));
  skip('+15m', 15 * 60e3); skip('+1h', 3600e3); skip('+6h', 6 * 3600e3); skip('+1d', 86400e3);
  d.appendChild(btn('0', '', () => { Clock.off = 0; localStorage.removeItem('subbi.dev.off'); location.reload(); }));
  document.body.appendChild(d);
}

root.App = { boot, Clock, events, save, get S() { return S; }, get room() { return room; } };
addEventListener('DOMContentLoaded', boot);
})(typeof window !== 'undefined' ? window : globalThis);
