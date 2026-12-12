// Subbi: sound. Little bleeps, the way a pocket pet makes them: square and triangle notes played as they're needed (WebAudio, no sound
// files). A tap on a button; the pager; a rule caught; bratting; care and a meal; something found; waking; goodnight; poorly, and better;
// a chore done. Off with the switch in the menu, kept on the device. Browsers only start sound after a tap, so the first one unlocks it.
//
//   Sound.play(name) · Sound.on() → whether it's on · Sound.set(on) · Sound.unlock() · Sound.SONGS (by name: [note, at s, for s, wave, vol])
(function (root) {
'use strict';
const KEY = 'subbi.sound', VOLUME = 0.07;
let ctx = null, master = null, enabled = true;
try { enabled = root.localStorage ? root.localStorage.getItem(KEY) !== 'off' : true; } catch (e) { enabled = true; }
// (a MIDI note, as a frequency)
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  tap: [[96, 0, 0.025, 'square', 0.25]],
  pager: [[88, 0, 0.07, 'square'], [88, 0.11, 0.07, 'square'], [88, 0.34, 0.07, 'square'], [88, 0.45, 0.07, 'square']],
  caught: [[76, 0, 0.11, 'square', 0.8], [69, 0.13, 0.24, 'square', 0.8]],
  brat: [[72, 0, 0.07, 'triangle'], [79, 0.08, 0.07, 'triangle'], [74, 0.16, 0.14, 'triangle']],
  care: [[72, 0, 0.08, 'triangle'], [76, 0.08, 0.08, 'triangle'], [79, 0.16, 0.16, 'triangle']],
  meal: [[67, 0, 0.06, 'square', 0.6], [71, 0.09, 0.06, 'square', 0.6], [67, 0.18, 0.06, 'square', 0.6], [74, 0.3, 0.14, 'triangle']],
  found: [[84, 0, 0.06, 'triangle'], [91, 0.07, 0.18, 'triangle']],
  wake: [[67, 0, 0.1, 'triangle'], [72, 0.11, 0.1, 'triangle'], [76, 0.22, 0.1, 'triangle'], [79, 0.33, 0.22, 'triangle']],
  goodnight: [[76, 0, 0.26, 'triangle', 0.7], [72, 0.3, 0.26, 'triangle', 0.6], [67, 0.6, 0.55, 'triangle', 0.5]],
  ill: [[64, 0, 0.22, 'triangle'], [60, 0.24, 0.4, 'triangle']],
  better: [[72, 0, 0.08, 'square', 0.6], [76, 0.09, 0.08, 'square', 0.6], [79, 0.18, 0.08, 'square', 0.6], [84, 0.27, 0.24, 'square', 0.6]],
  done: [[79, 0, 0.06, 'triangle'], [84, 0.07, 0.12, 'triangle']],
};
function unlock() {
  if (!enabled) return;
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
  try { ctx = new AC(); master = ctx.createGain(); master.gain.value = VOLUME; master.connect(ctx.destination); } catch (e) { ctx = null; }
}
function play(name) {
  const S = SONGS[name]; if (!enabled || !S) return;
  unlock(); if (!ctx || ctx.state === 'closed') return;
  const t0 = ctx.currentTime + 0.01;
  for (const [n, at, dur, wave, vol] of S) {
    const o = ctx.createOscillator(), g = ctx.createGain(), v = vol == null ? 1 : vol, s = t0 + at;
    o.type = wave || 'square'; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.006); g.gain.setValueAtTime(v, s + dur * 0.7); g.gain.linearRampToValueAtTime(0, s + dur);
    o.connect(g); g.connect(master); o.start(s); o.stop(s + dur + 0.02);
  }
}
function set(on) {
  enabled = !!on;
  try { if (root.localStorage) root.localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* (private browsing: on for now, not kept) */ }
  if (enabled) unlock(); else if (ctx && ctx.state === 'running') ctx.suspend();
}
const api = { play, set, on: () => enabled, unlock, SONGS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Sound = api;
})(typeof window !== 'undefined' ? window : globalThis);
