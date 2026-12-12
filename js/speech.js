// Speaking English words aloud.
// Privacy rule: only voices that run on the device (localService) are used, because some ChromeOS voices
// send text to an online service. If a recorded file exists in assets/audio/<word>.mp3 it is used first
// (list the recorded words in data/audio.json when they are added).
let enabled = true, voice = null, recorded = null;
export function setVoice(on) { enabled = on; }

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices().filter(v => v.localService && /^en(-|_|$)/i.test(v.lang));
  return vs.find(v => /en-US/i.test(v.lang)) || vs[0] || null;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };

export async function loadRecorded() {
  try { const r = await fetch('data/audio.json'); if (r.ok) recorded = new Set((await r.json()).files || []); } catch {}
}
export const fileFor = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function canSpeak() { voice = voice || pickVoice(); return !!voice || !!(recorded && recorded.size); }

export function speak(text, rate = 0.9) {
  if (!enabled || !text) return;
  const f = fileFor(text);
  if (recorded && recorded.has(f)) { new Audio(`assets/audio/${f}.mp3`).play().catch(() => {}); return; }
  voice = voice || pickVoice();
  if (!voice) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice; u.lang = voice.lang; u.rate = rate;
  speechSynthesis.speak(u);
}
