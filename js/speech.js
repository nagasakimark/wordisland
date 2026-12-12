// Audio for English words and sentences. Text-to-speech is NOT used (Mark's decision, 2026-12-12).
// Only recorded files play: put assets/audio/<name>.mp3 and list <name> in data/audio.json.
// <name> comes from fileFor(text), e.g. "rice ball" -> "rice-ball", "I'd like pizza." -> "i-d-like-pizza".
// Until a file exists, speak() does nothing and activities show text instead of asking students to listen.
let enabled = true, recorded = new Set();
export function setVoice(on) { enabled = on; }

export async function loadRecorded() {
  try { const r = await fetch('data/audio.json'); if (r.ok) recorded = new Set((await r.json()).files || []); } catch {}
}
export const fileFor = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** True if this exact text has a recorded file. */
export function hasAudio(text) { return enabled && recorded.has(fileFor(text)); }
/** True if any recordings exist at all. */
export function canSpeak() { return enabled && recorded.size > 0; }

export function speak(text) {
  if (!hasAudio(text)) return;
  new Audio(`assets/audio/${fileFor(text)}.mp3`).play().catch(() => {});
}
