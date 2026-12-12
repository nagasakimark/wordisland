// Economy simulator: how many visits does each item take? Run after changing data/economy.json or prices.
//   node tools/economy-sim.mjs
import { readFileSync } from 'node:fs';
import { payRound } from '../js/economy.js';
const cfg = JSON.parse(readFileSync(new URL('../data/economy.json', import.meta.url)));
const items = JSON.parse(readFileSync(new URL('../data/items.json', import.meta.url))).items;
const DAY = 86400000;

function visit(plan, day, econ) {
  let coins = 0;
  for (const r of plan) coins += payRound(econ, r, cfg, day).coins;
  return coins;
}
const r = (activity, seconds, acc, extra = {}) => ({ activity, seconds, answered: 10, correct: 10 * acc, guesses: 0, ...extra });

const plans = {
  'Typical 12-minute visit (3 activities, 80%)': [r('flashcards', 200, 0.8), r('wordle', 180, 0.8, { answered: 1, correct: 0.8 }), r('wordpush', 180, 1, { answered: 1, correct: 1 })],
  'Typical visit with a first clear': [r('flashcards', 200, 0.8), r('wordle', 180, 0.8, { answered: 1, correct: 0.8, firstClear: true }), r('wordpush', 180, 1, { answered: 1, correct: 1, firstClear: true })],
  'Short visit (1 flashcard round, 60%)': [r('flashcards', 180, 0.6)],
  'Grinder: 20 rounds of the same game (1 hour)': Array.from({ length: 20 }, () => r('flashcards', 180, 0.9)),
  'Button masher: 10 rounds of guesses': Array.from({ length: 10 }, () => ({ activity: 'flashcards', seconds: 30, answered: 10, correct: 0, guesses: 10 })),
};
console.log('Coins per visit');
let typical = 0;
for (const [name, plan] of Object.entries(plans)) {
  const econ = { day: '', earnedToday: 0, roundsToday: {}, rested: 0 };
  const c = visit(plan, Date.UTC(2026, 5, 10), econ);
  if (name.startsWith('Typical 12')) typical = c;
  console.log(`  ${String(c).padStart(5)}  ${name}`);
}
// Average over a school week where about 1 in 3 visits includes a first clear.
const withClear = visit(plans['Typical visit with a first clear'], 0, { day: '', earnedToday: 0, roundsToday: {}, rested: 0 });
const avg = Math.round((typical * 2 + withClear) / 3);
console.log(`\nAverage visit used below: ${avg} coins (plan target: 150 to 200)\n`);
console.log('Visits to afford');
const rows = Object.entries(items).filter(([, it]) => it.price > 0).sort((a, b) => a[1].price - b[1].price);
for (const [id, it] of rows) console.log(`  ${(it.price / avg).toFixed(2).padStart(6)}  ${id} (${it.price})`);
for (const [name, price] of [['Paint Brush (later)', 2000], ['Garden (later)', 2500], ['Adoption Certificate (later)', 5000]])
  console.log(`  ${(price / avg).toFixed(1).padStart(6)}  ${name} (${price})`);
const foodWeek = 5 * (items['rice ball'].price + items.apple.price);
console.log(`\nA week of everyday food (rice ball + apple a day): ${foodWeek} coins = ${(foodWeek / avg).toFixed(2)} visits`);
