import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseRound, grade, isDue, MASTERED_BOX } from '../js/srs.js';
const words = Array.from({ length: 30 }, (_, i) => ({ id: 'w' + i }));
test('a round has 10 words with at most 5 new when reviews are due', () => {
  const cards = {}; for (let i = 0; i < 8; i++) cards['w' + i] = { box: 2, last: '2026-06-01' };
  const r = chooseRound(words, cards, '2026-06-10', 10);
  assert.equal(r.length, 10);
  assert.equal(r.filter(w => cards[w.id]).length, 8);
});
test('mastering takes right answers on different days', () => {
  const cards = {};
  let mastered = false;
  const days = ['2026-06-01', '2026-06-01', '2026-06-02', '2026-06-05', '2026-06-12'];
  days.forEach((d, i) => { const m = grade(cards, 'w1', true, d); if (m) mastered = i; });
  assert.equal(cards.w1.box >= MASTERED_BOX, true);
  assert.equal(mastered, 3);
});
test('answering again on the same day does not skip boxes', () => {
  const cards = {};
  grade(cards, 'w1', true, '2026-06-01'); grade(cards, 'w1', true, '2026-06-01'); grade(cards, 'w1', true, '2026-06-01');
  assert.equal(cards.w1.box, 2);
});
test('a wrong answer goes back to box 1', () => {
  const cards = { w1: { box: 4, last: '2026-06-01' } };
  grade(cards, 'w1', false, '2026-06-20');
  assert.equal(cards.w1.box, 1);
  assert.equal(isDue(cards.w1, '2026-06-20'), true);
});
