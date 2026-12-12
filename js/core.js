// The core: holds the save, the loaded data, and every rule that changes coins, items and pets.
// Scenes and activities call these functions; they never edit coins directly.
import * as store from './save.js';
import { newSave } from './savefile.js';
import { payRound, rollDay, bankRested } from './economy.js';
import { decay, raise, toyFun, moodOf } from './pet.js';
import { openUnits, currentUnit } from './unlock.js';
import { dayKey, daysBetween, pick } from './util.js';

export const C = {};          // loaded data files
export let S = null;          // the save
const listeners = new Set();
export const session = { missedYou: false, excitedUntil: 0, welcomeGift: null, restedAdded: 0 };

export async function loadData() {
  const get = async f => { const r = await fetch(`data/${f}`); if (!r.ok) throw new Error(`data/${f}: ${r.status}`); return r.json(); };
  const [words, units, items, species, economy, pettalk] = await Promise.all(
    ['words.json', 'units.json', 'items.json', 'species.json', 'economy.json', 'pettalk.json'].map(get));
  Object.assign(C, { words, units, items: items.items, shops: items.shops, species: species.species, colors: species.colors, economy, pettalk });
  C.unitById = Object.fromEntries(words.units.map(u => [u.id, u]));
}

export function setSave(s) { S = s; }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function changed() { for (const fn of listeners) { try { fn(S); } catch (e) { console.error(e); } } }

let saveTimer = null;
/** Save now (after rewards and purchases) or soon (after small changes). */
export function save(now = true) {
  clearTimeout(saveTimer);
  changed();
  if (now) return store.write(S);
  saveTimer = setTimeout(() => store.write(S), 400);
}

export function createSave() { S = newSave(); S.coins = C.economy.startingCoins; return S; }

export const pet = () => S && S.pets[S.activePet];

/** Run once when the app opens with an existing save. */
export function startVisit(now = Date.now()) {
  const today = dayKey(now);
  const v = S.visits;
  const p = pet();
  if (p && v.lastActive) {
    const awayMs = now - v.lastActive;
    if (awayMs > 30 * 60 * 1000) v.decayedMs = 0; // a new absence
    v.decayedMs += decay(p, v.lastActive, now, v.decayedMs);
    if (awayMs > 3 * 24 * 3600 * 1000) {
      session.missedYou = true;
      session.welcomeGift = { coins: 50, item: 'cake' };
    }
  }
  rollDay(S.econ, now);
  if (v.lastDay !== today) {
    session.restedAdded = bankRested(S.econ, v.lastDay, today, C.economy);
    // Wishing Fountain: bank one gift per day missed, up to the limit.
    const f = S.fountain;
    const gap = f.lastDay ? Math.max(0, daysBetween(f.lastDay, today)) : 1;
    f.banked = Math.min(C.economy.fountain.bankMax, (f.banked || 0) + Math.min(gap, C.economy.fountain.bankMax));
    f.lastDay = today;
    v.days += 1;
    v.lastDay = today;
  }
  v.lastActive = now;
  save();
}

/** Called every minute while the app is open. */
export function tick(now = Date.now()) {
  const p = pet();
  if (!p) return;
  decay(p, S.visits.lastActive, now, 0);
  S.visits.lastActive = now;
  S.visits.decayedMs = 0;
  rollDay(S.econ, now);
  save(false);
}

export function claimWelcomeGift() {
  const g = session.welcomeGift;
  if (!g) return null;
  session.welcomeGift = null;
  S.coins += g.coins;
  addItem(g.item, 1, true);
  log('welcome', g.coins);
  save();
  return g;
}

export function mood(now = Date.now()) { const p = pet(); return p ? moodOf(p, now, session) : 'happy'; }
export function excite(ms = 4000) { session.excitedUntil = Date.now() + ms; session.missedYou = false; }

// ---------- words ----------
export function openUnitIds(now = Date.now()) { return openUnits(C.units, S.player.grade, now); }
export function studyUnitIds() {
  const open = openUnitIds();
  const chosen = (S.player.studyUnits || []).filter(id => open.includes(id));
  return chosen.length ? chosen : open;
}
export function studyWords() {
  const out = [], seen = new Set();
  for (const id of studyUnitIds()) for (const w of C.unitById[id]?.words || []) {
    if (seen.has(w.id)) continue; seen.add(w.id); out.push({ ...w, unit: id });
  }
  return out;
}
export function talkUnit() { return currentUnit(C.units, S.player.grade); }

// ---------- items ----------
export const bagCount = () => Object.entries(S.bag).reduce((n, [, c]) => n + c, 0);
export function addItem(id, n = 1, force = false) {
  if (!force && bagCount() + n > C.economy.bagSize) return false;
  S.bag[id] = (S.bag[id] || 0) + n;
  return true;
}
export function removeItem(id, n = 1) {
  if ((S.bag[id] || 0) < n) return false;
  S.bag[id] -= n; if (S.bag[id] <= 0) delete S.bag[id];
  return true;
}
export function buy(id) {
  const it = C.items[id];
  if (!it) return { ok: false, why: 'missing' };
  if (S.coins < it.price) return { ok: false, why: 'coins' };
  if (it.kind === 'toy' && S.bag[id]) return { ok: false, why: 'have' };
  if (!addItem(id)) return { ok: false, why: 'bag' };
  S.coins -= it.price;
  log('buy:' + id, -it.price);
  save();
  return { ok: true };
}
export function sell(id) {
  const it = C.items[id];
  if (!it || !removeItem(id)) return 0;
  const back = Math.floor(it.price * C.economy.sellBackRate);
  S.coins += back;
  log('sell:' + id, back);
  save();
  return back;
}
export function kitchenOpen() { return S.coins < C.economy.kitchenCoinLimit; }
export function kitchenTake() {
  if (!kitchenOpen()) return false;
  if (!addItem('rice')) return false;
  save();
  return true;
}

// ---------- pet care ----------
export function feed(id) {
  const it = C.items[id], p = pet();
  if (!it || it.kind !== 'food' || !removeItem(id)) return false;
  raise(p, 'full', it.full || 0);
  if (it.fun) raise(p, 'fun', it.fun);
  if (it.clean) raise(p, 'clean', it.clean);
  excite(); save();
  return true;
}
export function play(id, now = Date.now()) {
  const it = C.items[id], p = pet();
  if (!it || it.kind !== 'toy' || !S.bag[id]) return 0;
  p.toyUsed = p.toyUsed || {};
  const fun = toyFun(it.fun, p.toyUsed[id], now);
  p.toyUsed[id] = now;
  raise(p, 'fun', fun);
  excite(); save();
  return fun;
}
export function bath() { raise(pet(), 'clean', 100); excite(); save(); }

// ---------- activities ----------
/**
 * Every activity ends by calling this with its result:
 * { activity, seconds, answered, correct, guesses, firstClear, personalBest, skill, xp }
 * Returns the payout so the activity can show it on its reward screen.
 */
export function finishActivity(result) {
  const pay = payRound(S.econ, result, C.economy);
  S.coins += pay.coins;
  const p = pet();
  if (p && result.skill) { p.xp = p.xp || {}; p.xp[result.skill] = (p.xp[result.skill] || 0) + (result.xp ?? result.correct ?? 1); }
  if (p && pay.coins > 0) raise(p, 'fun', 3);
  log(result.activity, pay.coins);
  save();
  return pay;
}

export function log(what, coins) {
  S.log.push({ t: Date.now(), what, coins });
  if (S.log.length > 60) S.log.splice(0, S.log.length - 60);
}

// ---------- fountain ----------
export function fountainWish(rand = Math.random) {
  const f = S.fountain;
  if (!f.banked) return null;
  f.banked -= 1;
  const cfg = C.economy.fountain;
  let gift;
  if (rand() < cfg.foodChance) {
    const foods = Object.entries(C.items).filter(([, it]) => it.kind === 'food' && !it.kitchenOnly && it.price <= 30).map(([k]) => k);
    const id = pick(foods, rand);
    addItem(id, 1, true);
    gift = { item: id };
  } else {
    const coins = pick(cfg.coins, rand);
    S.coins += coins;
    gift = { coins };
  }
  log('fountain', gift.coins || 0);
  save();
  return gift;
}

// ---------- pet talk ----------
export function talksLeft() {
  const today = dayKey();
  if (S.talk.day !== today) { S.talk.day = today; S.talk.count = 0; }
  return Math.max(0, C.economy.petTalkPerDay - S.talk.count);
}
