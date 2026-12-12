// Tiny synthesized sound effects (Web Audio, nothing downloaded).
let ctx = null, enabled = true;
export function setSound(on) { enabled = on; }
function note(freq, start, dur, type = 'sine', vol = 0.15) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
}
const SOUNDS = {
  tap: () => note(660, 0, 0.06, 'triangle', 0.08),
  good: () => { note(660, 0, 0.1); note(880, 0.08, 0.15); },
  bad: () => { note(220, 0, 0.18, 'square', 0.06); },
  coins: () => { [988, 1319, 1568, 1976].forEach((f, i) => note(f, i * 0.07, 0.18, 'triangle', 0.1)); },
  pop: () => note(520, 0, 0.08, 'sine', 0.12),
  sticker: () => { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.09, 0.22, 'sine', 0.12)); },
};
export function sfx(name) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    SOUNDS[name] && SOUNDS[name]();
  } catch {}
}
