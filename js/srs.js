// Flashcard scheduling (Leitner boxes). Pure functions, tested in tests/srs.test.mjs.
// Box 0 = new. Each right answer moves a word up one box; a wrong answer moves it back to box 1.
// A word in box MASTERED_BOX or higher is mastered and earns its sticker.
import { daysBetween, shuffle } from './util.js';

export const INTERVAL_DAYS = [0, 0, 1, 3, 7, 14, 30];
export const MASTERED_BOX = 4;

export function isDue(card, today) {
  if (!card || !card.box) return true;
  return daysBetween(card.last, today) >= INTERVAL_DAYS[Math.min(card.box, INTERVAL_DAYS.length - 1)];
}

/** Choose `n` words for a round: due review words first, then a few new ones. */
export function chooseRound(words, cards, today, n = 10, rand = Math.random, maxNew = 5) {
  const due = [], fresh = [];
  for (const w of words) {
    const c = cards[w.id];
    if (!c || !c.box) fresh.push(w);
    else if (isDue(c, today)) due.push(w);
  }
  due.sort((a, b) => cards[a.id].box - cards[b.id].box);
  const out = due.slice(0, n);
  out.push(...shuffle(fresh, rand).slice(0, Math.min(maxNew, n - out.length)));
  if (out.length < n) {
    const rest = shuffle(words.filter(w => !out.includes(w)), rand);
    out.push(...rest.slice(0, n - out.length));
  }
  return shuffle(out, rand);
}

/** Record an answer. Returns true if this answer just mastered the word. */
export function grade(cards, wordId, correct, today) {
  const c = cards[wordId] || { box: 0, last: today, seen: 0 };
  const wasMastered = c.box >= MASTERED_BOX;
  if (correct) {
    if (c.box === 0 || isDue(c, today)) c.box = Math.min(c.box + 1, INTERVAL_DAYS.length - 1);
  } else c.box = 1;
  c.last = today; c.seen = (c.seen || 0) + 1;
  cards[wordId] = c;
  return !wasMastered && c.box >= MASTERED_BOX;
}
