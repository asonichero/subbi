// Subbi: notifications, worked out ahead. Nothing reaches the phone while the app's closed unless it's sent from somewhere, so when you
// leave, a copy of them is run on (js/world.js plays out the same however often it's asked, if you leave them be) for the next day or so,
// and the moments worth a ping are picked out: what's waiting on you, often against the clock. Never a rule broken: that's for you to find.
//   · up: their page in the morning, up (js/world.js, pages)
//   · meal: a mealtime, you home, and waiting on you for it; eating: having their lunch, you at work (off unless you turn it on)
//   · proud: proud of themselves (the second bottle of water done, a proper lunch made), for a well done
//   · wind: winding down for the night, at its time
//   · ask: something they ask for, while home and up (what it is only if you've said to show it: a lock screen is seen by others)
//   · tuck: into bed, paging you to tuck them in
//   · talk: a serious talk, the one thing that can end it
//   · ill: woken with a cold, staying in bed
//   · aftercare: come due while you're away (privileges back, the morning after an early night, corner time over)
//   · corner: corner time over, as play (a forfeit's), with no aftercare to it
//   · lines: done, and an hour to check them before they're taken as they are
//   · missing: their attention running low, home and up, before it turns to sulking: when it drops past the mark, or, left low already,
//     three hours after you go; once each time you go
//   · drawing, home: a drawing to show you; home from work (off unless you turn them on)
// Then your quiet hours (a serious talk and a cold wait till they're over; the rest, against the clock, are let go), and the most a day,
// the more pressing first. Each is queued a minute early (LEAD): the server looks once a minute, and the phone takes a moment more, so it
// comes about on time rather than up to a minute or two late. Each is { id, at, kind, title, body, tag }: the words stay on the phone (js/notestore.js), and the server only
// hears when to ping it (server/). In the sandbox, never.
//   Notify.forecast(S, now, settings, { fmt }) → [items] · Notify.settings(saved) → settings · Notify.KINDS · Notify.PUSH · Notify.LEAD
(function (root) {
'use strict';
const World = root.World || (typeof require !== 'undefined' ? require('./world.js') : null);
const MIN = 60000, HOUR = 60 * MIN;
// (where the pings come from: the push server's address and its public key (server/README.md). Empty, and notifications aren't offered yet.)
const PUSH = { url: 'https://subbi-push.subbi-app.workers.dev', key: 'BKBr4ol6pn8_lwrS0evctN8EAJCD7hel0u969K34EdFpBJIHVKc6IhRJ291MVZ1I3_cugxjzo_aJJsK5CchuQgo' };
const HORIZON = 24 * HOUR, CHUNK = 30 * MIN, MISS = 0.3, MISS_LEFT = 3 * HOUR, LEAD = MIN;
// (the kinds, most pressing first: when there are more in a day than you want, the first ones stay)
const KINDS = [
  { k: 'talk', label: 'A serious talk', on: true, waits: true },
  { k: 'ill', label: 'Poorly', on: true, waits: true },
  { k: 'up', label: 'Up in the morning', on: true },
  { k: 'tuck', label: 'Tuck me in', on: true },
  { k: 'ask', label: 'Asking for something', on: true },
  { k: 'aftercare', label: 'Aftercare due', on: true },
  { k: 'corner', label: 'Corner time over', on: true },
  { k: 'lines', label: 'Lines to check', on: true },
  { k: 'meal', label: 'Mealtimes', on: true },
  { k: 'wind', label: 'Winding down', on: true },
  { k: 'proud', label: 'Proud of {themself}', on: true },
  { k: 'review', label: 'Looking over the week', on: true },
  { k: 'missing', label: 'Missing you', on: true },
  { k: 'eating', label: 'Having lunch while you’re at work', on: false },
  { k: 'drawing', label: 'A drawing to show you', on: false },
  { k: 'home', label: 'Home from work', on: false },
];
const RANK = Object.fromEntries(KINDS.map((x, i) => [x.k, i]));
const DEFAULTS = () => ({ on: false, kinds: Object.fromEntries(KINDS.map(x => [x.k, x.on])), quiet: { on: true, from: 23 * 60 + 30, to: 7 * 60 }, cap: 8, reveal: false });
function settings(saved) {
  const d = DEFAULTS(), s = saved || {};
  // (saved before the morning page was a page: the check-in's choice is the morning's)
  const k = Object.assign({}, s.kinds || {}); if ('checkin' in k) { if (!('up' in k)) k.up = k.checkin; delete k.checkin; }
  return { on: !!s.on, kinds: Object.assign(d.kinds, k), quiet: Object.assign(d.quiet, s.quiet || {}), cap: s.cap > 0 ? s.cap : d.cap, reveal: !!s.reveal };
}
// (what's said: their name on top, and a plain line under it; what they're asking for, only if you've said to show it)
const PAGED = { up: 'Paged you: up.', meal: 'Paged you: hungry.', wind: 'Paged you: winding down.', tuck: 'Getting into bed. Tuck {them} in?', eating: 'Paged you: having {their} lunch.', proud: 'Paged you: proud of {themself}.', review: 'How was our week?' };
const ASK = { illTv: 'Asking for the telly.', illBook: 'Asking for a book.', illUp: 'Asking to get up.', cuddle: 'Asking for a cuddle.' };
const ASK_SHOWN = { salve: 'Asking for some cream.', maintenance: 'Asking for {their} maintenance.', scene: 'Asking for a spanking, in fun.', treat: 'Asking for a treat.', privileges: 'Asking for {their} privileges back.' };
function words(kind, e, reveal) {
  switch (kind) {
    case 'up': case 'meal': case 'wind': case 'tuck': case 'eating': case 'proud': return e.msg ? `Paged you: “${e.msg}”` : PAGED[kind];
    case 'review': return e.msg || PAGED.review;
    case 'ask': return ASK[e.what] || (reveal && ASK_SHOWN[e.what]) || 'Asking for something.';
    case 'talk': return 'Needs to talk to you.';
    case 'ill': return 'Woke up with a cold, and is staying in bed.';
    case 'aftercare': return reveal ? 'Time for aftercare.' : 'Could do with you.';
    case 'corner': return reveal ? 'Corner time’s over.' : 'Done, and waiting for you.';
    case 'lines': return reveal ? 'Finished {their} lines. Check them within the hour.' : 'Has something for you to check.';
    case 'missing': return 'Misses you.';
    case 'drawing': return 'Has a drawing to show you.';
    case 'home': return 'Home from work.';
  }
  return '';
}
// (the moments, from what happened in the copy, and S the copy after it all)
// (the face for the picture: the one the conversation it leads to opens with, by how they are then, as js/ui/app.js has them)
const AFTER_FACE = { word: 'sad', guarded: 'sad', unbroken: 'defiant', fond: 'tender', morning: 'soft', back: 'soft' };
function greetFace(S) {
  const sulk = S.flags.sulkUntil > S.clock.t || S.pending.some(p => p.kind === 'brat' && p.act === 'sulk');
  return sulk ? 'sulk' : World.feeling(S) === 'guarded' ? 'sad' : 'happy';
}
// (aftercare opens as World.aftercareSteps has it; fondly, when that's the likelier)
function afterFace(S, id) {
  const p = S.pending.find(x => x.kind === 'aftercare' && (id == null || x.id === id)); if (!p) return 'teary';
  if (p.outcome === 'word') return 'sad';
  const mood = p.mood || (p.morning ? 'morning' : p.back ? 'back' : World.feeling(S) === 'guarded' ? 'guarded' : p.weight < 1.5 ? 'light' : S.rel.desire > 0.75 ? 'fond' : null);
  return AFTER_FACE[mood] || 'teary';
}
function faceOf(e, S) {
  switch (e.type) {
    case 'page': {
      if (e.what === 'tuck') return 'soft';
      if (e.what === 'wind') return 'calm';
      if (e.what === 'eating') return 'content';
      if (e.what === 'proud') return 'happy';
      const m = World.status(S).mood; return m < 0.35 ? 'sad' : e.what === 'meal' ? (m > 0.6 ? 'soft' : 'wistful') : m > 0.6 ? 'happy' : 'neutral';
    }
    case 'request': { const p = S.pending.find(x => x.id === e.id) || {}; return p.what === 'scene' ? 'smug' : p.whine ? 'pout' : p.grounded || p.what === 'privileges' ? 'wistful' : 'shy'; }
    case 'talk': return 'concerned';
    case 'fellIll': return 'sad';
    case 'aftercareDue': return afterFace(S, e.aftercare);
    case 'served': {
      if (e.kind === 'corner' && e.play) return e.mood === 'sour' ? 'sulk' : e.mood === 'cheeky' ? 'smug' : 'shy';
      if (e.kind !== 'lines') return afterFace(S, e.aftercare);
      const p = S.pending.filter(x => x.kind === 'lines').pop() || {};
      return p.how === 'done' ? 'shy' : p.playful ? 'smug' : 'neutral';
    }
    case 'drawingDone': return e.proud ? 'happy' : 'shy';
    case 'drawingBrought': return 'shy';
    case 'home': return greetFace(S);
  }
  return 'happy';
}
function picks(evs, S) {
  const out = [];
  for (const e of evs) {
    switch (e.type) {
      case 'page': if (RANK[e.what] != null) out.push({ kind: e.what, at: e.t, msg: e.text, face: e.face }); break;
      case 'request': out.push({ kind: 'ask', at: e.t, what: e.what || 'treat', face: e.face }); break;
      case 'talk': out.push({ kind: 'talk', at: e.t, face: e.face }); break;
      case 'fellIll': out.push({ kind: 'ill', at: e.t, face: e.face }); break;
      case 'aftercareDue': out.push({ kind: 'aftercare', at: e.t, face: e.face }); break;
      case 'served':
        if (e.kind === 'lines' && e.lines) out.push({ kind: 'lines', at: e.t, face: e.face });
        else if (e.kind === 'corner' && !e.play && e.aftercare) out.push({ kind: 'aftercare', at: e.t, face: e.face });
        else if (e.kind === 'corner' && e.play) out.push({ kind: 'corner', at: e.t, face: e.face });
        break;
      case 'drawingDone': if (e.proud || e.shown) out.push({ kind: 'drawing', at: e.t, face: e.face }); break;
      case 'drawingBrought': out.push({ kind: 'drawing', at: e.t, face: e.face }); break;
      case 'home': out.push({ kind: 'home', at: e.t, face: e.face }); break;
    }
  }
  return out;
}
const inQuiet = (q, m) => q.on && q.from !== q.to && (q.from < q.to ? m >= q.from && m < q.to : m >= q.from || m < q.to);
// (the end of the quiet hours after `at`, on the clock: the next time it's q.to, local)
function quietEnd(at, q, tz) {
  const m = World.localMin(at, tz);
  return at + (((q.to - m) % 1440 + 1440) % 1440) * MIN;
}
function forecast(S0, now, set, o) {
  const s = settings(set), fmt = (o && o.fmt) || (x => x);
  if (!s.on || !S0 || S0.bond.status !== 'together' || S0.clock.away) return [];
  const S = JSON.parse(JSON.stringify(S0)), end = now + HORIZON, tz = S.clock.tz;
  let evs = [], found = [], missed = false, low = S.needs.attention < MISS;
  // (the copy, half an hour at a time, as if you'd gone: what happens, and how they are after each)
  for (let t = S.clock.t; t < end && S.bond.status !== 'ended';) {
    const t1 = Math.min(end, t + CHUNK), ev = World.advance(S, t1, { present: false });
    for (const e of ev) e.face = faceOf(e, S);
    evs = evs.concat(ev);
    const a = S.activity.kind, nowLow = S.needs.attention < MISS, dropped = nowLow && !low;
    if (!missed && nowLow && (dropped || t1 >= now + MISS_LEFT) && S.bond.status === 'together' && a !== 'asleep' && a !== 'out') { missed = true; found.push({ kind: 'missing', at: t1, face: greetFace(S) }); }
    low = nowLow;
    if (t1 <= t) break;
    t = t1;
  }
  found = found.concat(picks(evs, S));
  return choose(found, now, end, s, tz).map((x, i) => ({ id: `${x.kind}-${x.at}-${i}`, at: x.at, kind: x.kind, face: x.face || 'happy', title: S0.sub.name, body: fmt(words(x.kind, x, s.reveal)), tag: 'subbi-' + x.kind }));
}
// (yours to choose: on or off, quiet hours, and the most a day)
function choose(found, now, end, s, tz) {
  let items = [];
  for (const x of found) {
    if (!s.kinds[x.kind] || !(x.at > now) || x.at > end) continue;
    let at = x.at;
    if (inQuiet(s.quiet, World.localMin(at, tz))) { if (!KINDS[RANK[x.kind]].waits) continue; at = quietEnd(at, s.quiet, tz); }
    items.push(Object.assign({}, x, { at: Math.max(now + 1000, at - LEAD) }));
  }
  // (one of a kind at a time: the same kind again within the half hour is the same news)
  items.sort((a, b) => a.at - b.at);
  items = items.filter((x, i) => !items.slice(0, i).some(y => y.kind === x.kind && x.at - y.at < CHUNK));
  const perDay = {}, kept = [];
  for (const x of items.slice().sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.at - b.at)) {
    const d = World.dayOf(x.at, tz); if ((perDay[d] = (perDay[d] || 0) + 1) > s.cap) continue; kept.push(x);
  }
  return kept.sort((a, b) => a.at - b.at);
}
// (the times to send: each to the minute, once)
const times = items => Array.from(new Set(items.map(x => Math.ceil(x.at / MIN) * MIN))).sort((a, b) => a - b);

const api = { PUSH, KINDS, HORIZON, MISS, LEAD, settings, forecast, choose, times, inQuiet, words };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Notify = api;
})(typeof window !== 'undefined' ? window : globalThis);
