// Subbi: the conversation box. It plays js/talk.js's conversations (the terms, aftercare, a serious talk) and single exchanges (asking
// about something you've found): their lines with their portrait, in the expression the line names; yours without; and the choices under
// them. Lines type out; a tap finishes the line, the next tap goes on.
//
//   const D = Dialogue.create({ name, look, body }) · await D.line({ who, text, expr }, hold) · await D.choose(options, prompt) → option
//   · D.io({ took }) (for Talk.play) · D.close() · await D.say(text, expr, who?) (a single line, then a tap)
(function (root) {
'use strict';
const Pix = root.Pix, Figure = root.Figure;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function create(who) {
  const wrap = el('div'); wrap.id = 'talk';
  const box = el('div', 'box panel'), left = el('div'), name = el('div', 'who'), txt = el('div', 'txt'), next = el('div', 'next', '▸');
  const cv = el('canvas'); cv.width = 48; cv.height = 48;
  left.append(name, txt); box.append(left, cv, next);
  const choices = el('div', 'choices');
  wrap.append(choices, box); document.body.appendChild(wrap);
  let typing = null, onTap = null;
  box.addEventListener('click', () => { if (typing) { typing.finish(); return; } if (onTap) { const f = onTap; onTap = null; f(); } });
  function face(expr) { const P = Figure.portrait(who.look, { body: who.body, expr: expr || 'neutral' }); Pix.toCanvas(P.data, P.w, P.h, cv); }
  function type(text) {
    return new Promise(res => {
      let i = 0, done = false; txt.textContent = ''; next.style.visibility = 'hidden';
      const finish = () => { if (done) return; done = true; clearInterval(iv); txt.textContent = text; typing = null; res(); };
      const iv = setInterval(() => { i += 2; txt.textContent = text.slice(0, i); if (i >= text.length) finish(); }, 22);
      typing = { finish };
    });
  }
  async function line(step, hold) {
    const you = step.who === 'you';
    box.classList.toggle('you', you); name.className = 'who' + (you ? ' you' : ''); name.textContent = you ? 'You' : who.name;
    if (!you) face(step.expr || who.expr);
    box.style.display = ''; choices.innerHTML = '';
    await type(step.text || '…');
    if (hold === 'choices') return;
    next.style.visibility = 'visible';
    await new Promise(r => { onTap = r; });
    next.style.visibility = 'hidden';
  }
  function choose(options, prompt) {
    if (prompt && prompt.trim()) { box.style.display = ''; txt.textContent = prompt; }
    return new Promise(res => {
      choices.innerHTML = '';
      for (const o of options) {
        const b = el('button', 'btn' + (o.end ? '' : ''), o.label); b.addEventListener('click', e => { e.stopPropagation(); choices.innerHTML = ''; res(o); });
        choices.appendChild(b);
      }
    });
  }
  const say = (text, expr, w) => line({ who: w || 'sub', text, expr }, 'click');
  const io = o => ({ line, choose, took: x => o && o.took && o.took(x) });
  const close = () => { if (typing) typing.finish(); wrap.remove(); };
  return { line, choose, say, io, close, face, el: wrap };
}
const api = { create };
root.Dialogue = api;
})(typeof window !== 'undefined' ? window : globalThis);
