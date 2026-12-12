import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { payRound, dailyTaper, bankRested, rollDay } from '../js/economy.js';
const cfg = JSON.parse(readFileSync(new URL('../data/economy.json', import.meta.url)));
const econ = () => ({ day: '', earnedToday: 0, roundsToday: {}, rested: 0 });
const T = new Date(2026, 5, 10, 10).getTime();
const round = (over = {}) => ({ activity: 'flashcards', seconds: 180, answered: 10, correct: 10, guesses: 0, ...over });

test('a perfect 3-minute round pays the base', () => {
  assert.equal(payRound(econ(), round(), cfg, T).coins, 40);
});
test('trying always pays something; careful work pays double', () => {
  assert.equal(payRound(econ(), round({ correct: 0 }), cfg, T).coins, 20);
});
test('guesses pay nothing', () => {
  assert.equal(payRound(econ(), round({ correct: 0, guesses: 10 }), cfg, T).coins, 0);
  assert.equal(payRound(econ(), round({ correct: 5, guesses: 5 }), cfg, T).coins, 15);
});
test('first clear pays x3 and personal best +10', () => {
  assert.equal(payRound(econ(), round({ firstClear: true }), cfg, T).coins, 120);
  assert.equal(payRound(econ(), round({ personalBest: true }), cfg, T).coins, 50);
});
test('per-activity taper: rounds 4-6 half, then quarter', () => {
  const e = econ();
  const got = Array.from({ length: 8 }, () => payRound(e, round(), cfg, T).coins);
  assert.deepEqual(got.slice(0, 6), [40, 40, 40, 20, 20, 20]);
  assert.equal(got[6], 10);
});
test('daily taper never stops payment completely', () => {
  assert.equal(dailyTaper(100, 0, cfg.dailyTaper), 100);
  assert.equal(dailyTaper(100, 250, cfg.dailyTaper), 50 + 25);
  assert.equal(dailyTaper(100, 600, cfg.dailyTaper), 25);
});
test('new day resets counters', () => {
  const e = econ();
  payRound(e, round(), cfg, T);
  rollDay(e, T + 86400000);
  assert.equal(e.earnedToday, 0);
  assert.deepEqual(e.roundsToday, {});
});
test('rested bonus banks 50 per day away up to 150 and doubles rewards', () => {
  const e = econ();
  assert.equal(bankRested(e, '2026-06-01', '2026-06-02', cfg), 0); // came back the next day: not away
  assert.equal(bankRested(e, '2026-06-01', '2026-06-04', cfg), 100);
  bankRested(e, '2026-06-01', '2026-06-30', cfg);
  assert.equal(e.rested, 150);
  const r = payRound(e, round(), cfg, T);
  assert.equal(r.coins, 80);
  assert.equal(e.rested, 110);
});
