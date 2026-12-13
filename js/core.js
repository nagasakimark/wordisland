// The core: holds the save, the loaded data, and every rule that changes coins, items and pets.
// Scenes and activities call these functions; they never edit coins directly.
import * as store from './save.js';
import { newSave } from './savefile.js';
import { payRound, rollDay, bankRested } from './economy.js';
import { decay, raise, toyFun, moodOf } from './pet.js';
import { openUnits, currentUnit } from './unlock.js';
import { dayKey, daysBetween, pick } from './util.js';
import { bump as bumpStat, checkBadges, medalFor, dueMilestones, completedPages, ALBUM_REWARDS, petLevel } from './progress.js';

/** UI callbacks set by main.js (the core has no DOM code). */
export const hooks = { badge: () => {}, notify: () => {} };

export const C = {};          // loaded data files
export let S = null;          // the save
const listeners = new Set();
export const session = { missedYou: false, excitedUntil: 0, welcomeGift: null, restedAdded: 0, milestones: [] };

export async function loadData() {
  const get = async f => { const r = await fetch(`data/${f}`); if (!r.ok) throw new Error(`data/${f}: ${r.status}`); return r.json(); };
  const [words, units, items, species, economy, pettalk, events, countries, stories, grammar] = await Promise.all(
    ['words.json', 'units.json', 'items.json', 'species.json', 'economy.json', 'pettalk.json', 'events.json', 'countries.json', 'stories.json', 'grammar.json'].map(get));
  // Picture pets (made by tools/prep-pets.py): recolour settings, wearable anchors and which mood pictures exist.
  const raster = await get('pets-raster.json').catch(() => ({}));
  for (const [id, r] of Object.entries(raster)) if (species.species[id]) species.species[id].raster = r;
  Object.assign(C, { words, units, items: items.items, shops: items.shops, species: species.species, colors: species.colors, economy, pettalk,
    events: events.events, countries: countries.countries, stories: stories.stories, grammar: grammar.items });
  C.unitById = Object.fromEntries(words.units.map(u => [u.id, u]));
}

export function setSave(s) { S = s; }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function changed() { for (const fn of listeners) { try { fn(S); } catch (e) { console.error(e); } } }

let saveTimer = null;
/** Save now (after rewards and purchases) or soon (after small changes). */
export function save(now = true) {
  clearTimeout(saveTimer);
  if (S) for (const b of checkBadges(S)) hooks.badge(b);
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
  session.milestones = [];
  for (const m of dueMilestones(S)) { S.milestones[m.days] = dayKey(now); give(m.item); session.milestones.push(m); }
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
  give(g.item);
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
export function areaOpen(id) {
  const need = C.units.areas?.[id];
  if (!need || !need.length) return true;
  const open = openUnitIds();
  return need.some(u => open.includes(u));
}
/** The seasonal event running today, if any. */
export function currentEvent(now = Date.now()) {
  const d = new Date(now), md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return C.events.find(e => md >= e.start && md <= e.end && (!e.grades || e.grades.includes(S.player.grade))) || null;
}

// ---------- visitor quests ----------
const VISITORS = [['Granny Mo', '👵'], ['Captain Finn', '🧑‍✈️'], ['Lulu', '👧'], ['Professor Hoot', '🦉'], ['Chef Pierre', '🧑‍🍳'], ['Robo', '🤖'], ['Mr. Kim', '👨'], ['Princess Ami', '👸']];
/** At most one visitor a day. A quest waits until it is done or the next visitor replaces it; it never fails. */
export function ensureQuest(now = Date.now(), rand = Math.random) {
  const today = dayKey(now);
  if (S.quest && S.quest.day === today) return S.quest;
  const wants = Object.entries(C.items).filter(([, it]) => !it.reward && !it.event && ['food', 'toy', 'wear'].includes(it.kind) && it.price > 0 && it.price <= 300).map(([k]) => k);
  const [name, pic] = pick(VISITORS, rand);
  const item = pick(wants, rand);
  S.quest = { day: today, name, pic, item, done: false, reward: Math.round(C.items[item].price * 1.5 + 30) };
  save(false);
  return S.quest;
}
export function questHave() { const q = S.quest; return q && !q.done && ((S.bag[q.item] || 0) + (S.closet[q.item] || 0)) > 0; }
export function questGive() {
  const q = S.quest;
  if (!questHave()) return false;
  if (!removeItem(q.item)) removeCloset(q.item);
  q.done = true; S.coins += q.reward; bumpStat(S, 'quests'); log('quest', q.reward); save();
  return true;
}

// ---------- trips ----------
export function startTrip(country) {
  const c = C.countries[country];
  if (!c || S.trips.current || S.coins < c.price) return false;
  S.coins -= c.price;
  S.trips.current = { country, pet: S.activePet, left: Date.now(), day: dayKey() };
  log('trip:' + country, -c.price); save();
  return true;
}
/** Back after 30 minutes, or on the next day's visit. */
export function tripBack(now = Date.now()) {
  const t = S.trips.current;
  return !!t && (now - t.left > 30 * 60 * 1000 || dayKey(now) !== t.day);
}
export function finishTrip() {
  const t = S.trips.current; if (!t) return null;
  const c = C.countries[t.country];
  S.trips.current = null;
  const first = !S.trips.stamps[t.country];
  S.trips.stamps[t.country] = S.trips.stamps[t.country] || { day: dayKey(), flag: c.flag };
  S.trips.postcards.push({ country: t.country, day: dayKey(), pet: S.pets[t.pet]?.name });
  if (first && c.souvenir) give(c.souvenir);
  save();
  return { country: t.country, c, first };
}
export const petAway = () => !!S.trips.current && S.trips.current.pet === S.activePet && !tripBack();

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
const BAG_KINDS = new Set(['food', 'toy']);
export const inBag = id => BAG_KINDS.has(C.items[id]?.kind);
export const closetCount = () => Object.values(S.closet).reduce((n, c) => n + c, 0);
export function addCloset(id, n = 1) { S.closet[id] = (S.closet[id] || 0) + n; return true; }
export function removeCloset(id, n = 1) {
  if ((S.closet[id] || 0) < n) return false;
  S.closet[id] -= n; if (S.closet[id] <= 0) delete S.closet[id];
  return true;
}
/** Give an item to the player wherever it belongs (bag, closet or a new room). */
export function give(id, n = 1) {
  const it = C.items[id];
  if (!it) return false;
  if (it.kind === 'room') { unlockRoom(id); return true; }
  return inBag(id) ? addItem(id, n, true) : addCloset(id, n);
}
export function owns(id) {
  const it = C.items[id];
  if (!it) return false;
  if (it.kind === 'room') return !!S.rooms.list[id];
  if (it.kind === 'brush') return S.pets.some(p => (p.colors || []).includes(it.color)) || !!S.closet[id];
  if (it.kind === 'wallpaper' || it.kind === 'flooring') return !!S.closet[id] || Object.values(S.rooms.list).some(r => r.wall === id || r.floor === id);
  return !!(S.bag[id] || S.closet[id]) || (it.kind === 'wear' && S.pets.some(p => Object.values(p.wear || {}).includes(id)));
}
const ONE_ONLY = new Set(['toy', 'wear', 'room', 'brush', 'wallpaper', 'flooring']);
export function buy(id) {
  const it = C.items[id];
  if (!it || it.reward) return { ok: false, why: 'missing' };
  if (S.coins < it.price) return { ok: false, why: 'coins' };
  if (ONE_ONLY.has(it.kind) && owns(id)) return { ok: false, why: 'have' };
  if (inBag(id)) { if (!addItem(id)) return { ok: false, why: 'bag' }; }
  else if (it.kind !== 'room' && closetCount() >= C.economy.closetSize) return { ok: false, why: 'closet' };
  else give(id);
  S.coins -= it.price;
  bumpStat(S, 'buys');
  log('buy:' + id, -it.price);
  save();
  return { ok: true };
}
export function unlockRoom(id) {
  const it = C.items[id];
  if (!it || S.rooms.list[id]) return;
  S.rooms.list[id] = { name: it.room.name, wall: it.room.wall, floor: it.room.floor, items: [] };
}

// ---------- wardrobe and rooms ----------
export function wear(itemId) {
  const it = C.items[itemId], p = pet();
  if (!it || it.kind !== 'wear' || !removeCloset(itemId)) return false;
  p.wear = p.wear || {};
  if (p.wear[it.slot]) addCloset(p.wear[it.slot]);
  p.wear[it.slot] = itemId;
  save(); return true;
}
export function unwear(slot) {
  const p = pet(); if (!p.wear?.[slot]) return;
  addCloset(p.wear[slot]); delete p.wear[slot]; save();
}
export function repaint(color) {
  const p = pet(); p.colors = p.colors || [p.color];
  if (!p.colors.includes(color)) {
    const brush = Object.entries(C.items).find(([, it]) => it.kind === 'brush' && it.color === color);
    if (!brush || !removeCloset(brush[0])) return false;
    p.colors.push(color);
  }
  p.color = color; excite(); save(); return true;
}
export const room = () => S.rooms.list[S.rooms.active] || Object.values(S.rooms.list)[0];
export function placeItem(itemId, x, y) {
  const it = C.items[itemId], rm = room();
  if (!it || !removeCloset(itemId)) return false;
  rm.items.push({ id: itemId, x, y });
  save(); return true;
}
export function pickUp(index) {
  const rm = room(); const [x] = rm.items.splice(index, 1);
  if (x) addCloset(x.id); save();
}
export function setCover(itemId) {
  const it = C.items[itemId], rm = room();
  const key = it.kind === 'wallpaper' ? 'wall' : 'floor';
  if (rm[key] === itemId) return;
  if (!removeCloset(itemId) && C.items[itemId].price !== 0) return false;
  if (rm[key]) addCloset(rm[key]);
  rm[key] = itemId; save(); return true;
}

// ---------- pets ----------
export function petSlots() {
  const best = Math.max(0, ...S.pets.map(petLevel));
  return 1 + ((best >= 15 || S.closet['adoption certificate']) ? 1 : 0) + (best >= 30 ? 1 : 0);
}
export function switchPet(i) { if (S.pets[i]) { S.activePet = i; S.visits.decayedMs = 0; save(); } }

// ---------- stickers ----------
/** Called when Flashcards masters a word. Returns any album page rewards. */
export function addSticker(word) {
  if (S.stickers[word.id]) return [];
  S.stickers[word.id] = dayKey();
  bumpStat(S, 'stickersEarned');
  const pages = completedPages(S, C.words.units);
  const out = [];
  for (const u of pages) { S.albumRewards[u.id] = dayKey(); const item = ALBUM_REWARDS[u.id]; if (item) { give(item); out.push({ unit: u, item }); } }
  return out;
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
  bumpStat(S, 'feeds');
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
  bumpStat(S, 'plays');
  excite(); save();
  return fun;
}
export function bath() { raise(pet(), 'clean', 100); bumpStat(S, 'baths'); excite(); save(); }

// ---------- activities ----------
/**
 * Every activity ends by calling this with its result:
 * { activity, seconds, answered, correct, guesses, firstClear, personalBest, skill, xp }
 * Returns the payout so the activity can show it on its reward screen.
 */
export function finishActivity(result) {
  const pay = payRound(S.econ, result, C.economy);
  S.coins += pay.coins;
  bumpStat(S, 'rounds.' + result.activity);
  bumpStat(S, 'coinsEarned', pay.coins);
  const medal = result.answered ? medalFor(pay.accuracy, result.seconds || 0) : 0;
  pay.medal = medal;
  pay.newMedal = medal > (S.medals[result.activity] || 0);
  if (pay.newMedal) S.medals[result.activity] = medal;
  const p = pet();
  if (p && result.skill) { p.xp = p.xp || {}; p.xp[result.skill] = (p.xp[result.skill] || 0) + (result.xp ?? result.correct ?? 1); }
  if (p && pay.coins > 0) raise(p, 'fun', 3);
  log(result.activity, pay.coins);
  save();
  return pay;
}

export function bump(stat, n = 1) { bumpStat(S, stat, n); }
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
