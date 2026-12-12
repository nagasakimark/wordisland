// The economy: the only place that turns an activity result into coins.
// Activities never pay coins themselves. They report a result and call core.finishActivity().
// Pure functions, tested in tests/economy.test.mjs. All numbers come from data/economy.json.
import { dayKey, daysBetween, clamp } from './util.js';

/** Make sure the "today" counters belong to today; reset them on a new day. */
export function rollDay(econ, now) {
  const today = dayKey(now);
  if (econ.day !== today) {
    econ.day = today;
    econ.earnedToday = 0;
    econ.roundsToday = {};
  }
  return econ;
}

/** Called once per visit. Banks the rested bonus for whole days away (being away is rewarded). */
export function bankRested(econ, lastDay, today, cfg) {
  if (!lastDay || lastDay === today) return 0;
  const away = Math.max(0, daysBetween(lastDay, today) - 1);
  const add = Math.min(away * cfg.restedPerDayAway, cfg.restedMax - (econ.rested || 0));
  econ.rested = clamp((econ.rested || 0) + Math.max(0, add), 0, cfg.restedMax);
  return Math.max(0, add);
}

function taperFactor(table, n) {
  for (const [upTo, f] of table) if (n <= upTo) return f;
  return table[table.length - 1][1];
}

/** Pays `amount` through the daily taper, given what has already been earned today. */
export function dailyTaper(amount, earnedBefore, table) {
  let left = amount, earned = earnedBefore, out = 0, lo = 0;
  for (const [upTo, f] of table) {
    if (left <= 0) break;
    const room = Math.max(0, upTo - Math.max(earned, lo));
    if (earned < upTo) {
      const take = Math.min(left, room);
      out += take * f; left -= take; earned += take;
    }
    lo = upTo;
  }
  return out;
}

/**
 * result: { activity, seconds, answered, correct, guesses, firstClear, personalBest }
 *   answered: number of answers given; correct: number right (guesses excluded);
 *   guesses: answers faster than cfg.guessMs (they pay nothing).
 * Returns { coins, parts } and updates econ counters.
 */
export function payRound(econ, result, cfg, now = Date.now()) {
  rollDay(econ, now);
  const answered = Math.max(0, result.answered || 0);
  const guesses = clamp(result.guesses || 0, 0, answered);
  const real = answered - guesses;
  const accuracy = answered === 0 ? (result.accuracy ?? 0) : real === 0 ? 0 : clamp((result.correct || 0) / answered, 0, 1);
  const lengthFactor = clamp((result.seconds || 0) / cfg.baseRoundSeconds, cfg.minRoundFactor, cfg.maxRoundFactor);
  const honest = answered === 0 ? 1 : real / answered; // share of answers that were not button-mashing
  let coins = cfg.baseCoinsPerRound * lengthFactor * (0.5 + 0.5 * accuracy) * honest;
  const parts = [{ label: 'Round', ja: 'プレイ', coins: Math.round(coins) }];
  if (result.firstClear) { const extra = coins * (cfg.firstClearMultiplier - 1); coins += extra; parts.push({ label: 'First clear!', ja: 'はじめてクリア', coins: Math.round(extra) }); }
  if (result.personalBest) { coins += cfg.personalBestBonus; parts.push({ label: 'New best!', ja: 'じこベスト', coins: cfg.personalBestBonus }); }

  const n = (econ.roundsToday[result.activity] || 0) + 1;
  econ.roundsToday[result.activity] = n;
  const actF = taperFactor(cfg.perActivityTaper, n);
  if (actF < 1) parts.push({ label: 'Try a different game for more coins', ja: 'ほかのゲームもやってみよう', factor: actF });
  coins *= actF;

  const before = econ.earnedToday;
  let paid = dailyTaper(coins, before, cfg.dailyTaper);
  if (paid < coins - 0.5) parts.push({ label: 'Great work today!', ja: 'きょうはたくさんがんばったね', factor: +(paid / coins).toFixed(2) });

  if (econ.rested > 0 && paid > 0) {
    const bonus = Math.min(econ.rested, paid);
    econ.rested -= bonus; paid += bonus;
    parts.push({ label: 'Rested bonus', ja: 'おかえりボーナス', coins: Math.round(bonus) });
  }
  paid = Math.round(paid);
  econ.earnedToday = before + paid;
  return { coins: paid, accuracy, parts, roundNumber: n };
}
