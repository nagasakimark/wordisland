import test from 'node:test';
import assert from 'node:assert/strict';
import { decay, moodOf, toyFun, MAX_DECAY_MS } from '../js/pet.js';
const DAY = 86400000;
const mk = () => ({ needs: { full: 100, fun: 100, clean: 100 } });
const noon = new Date(2026, 5, 10, 12).getTime();

test('needs drop about 25/20/15 per day', () => {
  const p = mk(); decay(p, 0, DAY);
  assert.equal(Math.round(p.needs.full), 75); assert.equal(Math.round(p.needs.fun), 80); assert.equal(Math.round(p.needs.clean), 85);
});
test('needs stop dropping after 2 days away and never go below 20', () => {
  const p = mk(); decay(p, 0, 60 * DAY);
  assert.equal(Math.round(p.needs.full), 50);
  const q = { needs: { full: 25, fun: 21, clean: 20 } }; decay(q, 0, DAY);
  assert.equal(q.needs.full, 20); assert.equal(q.needs.fun, 20); assert.equal(q.needs.clean, 20);
});
test('decay already used in this absence counts toward the 2 days', () => {
  const p = mk(); decay(p, 0, DAY, MAX_DECAY_MS - DAY / 2);
  assert.equal(Math.round(p.needs.full), 88);
});
test('moods', () => {
  assert.equal(moodOf(mk(), noon), 'happy');
  assert.equal(moodOf({ needs: { full: 30, fun: 100, clean: 100 } }, noon), 'hungry');
  assert.equal(moodOf(mk(), new Date(2026, 5, 10, 22).getTime()), 'sleepy');
  assert.equal(moodOf(mk(), noon, { missedYou: true }), 'missed');
  assert.equal(moodOf(mk(), noon, { excitedUntil: noon + 1000 }), 'excited');
});
test('same toy within an hour gives less fun', () => {
  assert.equal(toyFun(30, 0, noon), 30);
  assert.equal(toyFun(30, noon - 60000, noon), 12);
});
