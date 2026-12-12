// Pet needs and moods. Pure functions, tested in tests/pet.test.mjs.
// Rules: needs never drop below 20; they only drop during the first 2 days away; pets never get ill or leave.
import { clamp, HOUR, DAY } from './util.js';

export const NEEDS = {
  full:  { perDay: 25, floor: 20, low: 40, word: ['Full', 'おなか'], lowWord: 'Peckish' },
  fun:   { perDay: 20, floor: 20, low: 40, word: ['Fun', 'たのしい'], lowWord: 'Bored' },
  clean: { perDay: 15, floor: 20, low: 35, word: ['Clean', 'きれい'], lowWord: 'Messy' },
};
export const MAX_DECAY_MS = 2 * DAY;

/**
 * Lower the needs for time passed. `awayMs` is how long the pet had already been decaying
 * before `fromMs` in this absence; decay stops once 2 days have passed (the pet is "resting").
 */
export function decay(pet, fromMs, toMs, decayedSoFarMs = 0) {
  const span = Math.max(0, Math.min(toMs - fromMs, MAX_DECAY_MS - decayedSoFarMs));
  if (span <= 0) return 0;
  for (const [k, n] of Object.entries(NEEDS)) {
    const v = pet.needs[k] ?? 80;
    if (v <= n.floor) continue;
    pet.needs[k] = clamp(v - (n.perDay * span) / DAY, n.floor, 100);
  }
  return span;
}

export function raise(pet, need, amount) {
  pet.needs[need] = clamp((pet.needs[need] ?? 0) + amount, 0, 100);
}

/** Play value of a toy: less if the same toy was used within an hour. */
export function toyFun(baseFun, lastUsedMs, now) {
  return lastUsedMs && now - lastUsedMs < HOUR ? Math.round(baseFun * 0.4) : baseFun;
}

/** flags: { missedYou, excitedUntil } */
export function moodOf(pet, now = Date.now(), flags = {}) {
  const hour = new Date(now).getHours();
  if (flags.excitedUntil && now < flags.excitedUntil) return 'excited';
  if (flags.missedYou) return 'missed';
  if (pet.needs.full < NEEDS.full.low) return 'hungry';
  if (pet.needs.clean < NEEDS.clean.low) return 'messy';
  if (pet.needs.fun < NEEDS.fun.low) return 'bored';
  if (hour >= 21 || hour < 5) return 'sleepy';
  return 'happy';
}

/** What the pet says for each mood. The pet models the target grammar. */
export const MOOD_LINES = {
  happy:   [["I'm happy!", 'しあわせ！'], ["I like you!", 'きみがすき！'], ["It's a nice day!", 'いい日だね！']],
  excited: [['Wow! Thank you!', 'わあ！ありがとう！'], ["I'm so happy!", 'とってもうれしい！']],
  hungry:  [["I'm hungry. I want an apple.", 'おなかすいた。りんごがほしいな。'], ["I'm hungry. I want a rice ball.", 'おなかすいた。おにぎりがほしいな。']],
  bored:   [["Let's play! Can you play with me?", 'あそぼう！いっしょにあそべる？'], ["I want to play.", 'あそびたいな。']],
  messy:   [['I want a bath.', 'おふろに入りたい。'], ["I'm messy!", 'よごれちゃった！']],
  sleepy:  [["I'm sleepy. Good night.", 'ねむいな。おやすみ。']],
  missed:  [['I missed you! How are you?', 'あいたかったよ！げんき？']],
};
export const MOOD_FACE = { happy: '😊', excited: '🤩', hungry: '😋', bored: '😐', messy: '😖', sleepy: '😪', missed: '🥺' };
