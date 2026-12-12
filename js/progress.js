// Long-term goals: skill stars, pet level, medals, badges, the Notice Board, days-visited milestones and album pages.
// None of these ever expire or punish time away.
import { dayKey, pick, shuffle } from './util.js';

export const SKILLS = {
  word:      { name: 'Word Power', ja: 'ことばパワー', icon: '📘' },
  ears:      { name: 'Ears',       ja: 'みみ',         icon: '👂' },
  sentences: { name: 'Sentences',  ja: 'ぶん',         icon: '💬' },
  letters:   { name: 'Letters',    ja: 'もじ',         icon: '🔤' },
};
const STAR_XP = [0, 5, 15, 30, 50, 80, 120, 170, 230, 300];
export function stars(xp = 0) { let s = 1; for (let i = 1; i < STAR_XP.length; i++) if (xp >= STAR_XP[i]) s = i + 1; return s; }
export function petLevel(pet) { return Object.keys(SKILLS).reduce((n, k) => n + stars(pet.xp?.[k] || 0), 0); }

export const MEDALS = ['', 'bronze', 'silver', 'gold'];
export const MEDAL_ICON = ['', '🥉', '🥈', '🥇'];
export function medalFor(accuracy, seconds) {
  if (seconds < 40) return 0;
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0;
}

export function bump(S, stat, n = 1) { S.stats[stat] = (S.stats[stat] || 0) + n; }
export const stat = (S, k) => S.stats[k] || 0;

// ---------------- badges ----------------
const r = (S, a) => stat(S, 'rounds.' + a);
export const BADGES = [
  { id: 'first-friend', icon: '🐣', name: 'First Friend', ja: 'はじめての ともだち', test: S => S.pets.length >= 1 },
  { id: 'two-friends', icon: '👯', name: 'Best Buddies', ja: 'なかよし', test: S => S.pets.length >= 2 },
  { id: 'chef', icon: '🍳', name: 'Good Cook', ja: 'りょうりじょうず', test: S => stat(S, 'feeds') >= 25 },
  { id: 'bath', icon: '🛁', name: 'Squeaky Clean', ja: 'ピカピカ', test: S => stat(S, 'baths') >= 15 },
  { id: 'play', icon: '🎾', name: 'Playtime', ja: 'あそびの たつじん', test: S => stat(S, 'plays') >= 25 },
  { id: 'talk', icon: '💬', name: 'Chatterbox', ja: 'おしゃべり', test: S => stat(S, 'talks') >= 20 },
  { id: 'shopper', icon: '🛍️', name: 'Shopper', ja: 'おかいもの', test: S => stat(S, 'buys') >= 20 },
  { id: 'saver', icon: '🐷', name: 'Piggy Bank', ja: 'ちょきん', test: S => S.coins >= 1000 },
  { id: 'rich', icon: '💰', name: 'Treasure Chest', ja: 'たからばこ', test: S => S.coins >= 5000 },
  { id: 'words-10', icon: '⭐', name: 'Word Starter', ja: 'ことば 10こ', test: S => Object.keys(S.stickers).length >= 10 },
  { id: 'words-50', icon: '🌟', name: 'Word Collector', ja: 'ことば 50こ', test: S => Object.keys(S.stickers).length >= 50 },
  { id: 'words-200', icon: '🧙', name: 'Word Wizard', ja: 'ことばの まほうつかい', test: S => Object.keys(S.stickers).length >= 200 },
  { id: 'album-page', icon: '📒', name: 'Page Complete', ja: 'ページ コンプリート', test: S => Object.keys(S.albumRewards).length >= 1 },
  { id: 'flash-20', icon: '🃏', name: 'Card Shark', ja: 'カードの たつじん', test: S => r(S, 'flashcards') >= 20 },
  { id: 'wordle-10', icon: '🟩', name: 'Wordle Fan', ja: 'ワードル ファン', test: S => (S.games.wordle.won || 0) >= 10 },
  { id: 'wordpush-10', icon: '🧱', name: 'Block Pusher', ja: 'ブロック マスター', test: S => Object.keys(S.games.wordpush.cleared).length >= 10 },
  { id: 'typing', icon: '⌨️', name: 'Fast Fingers', ja: 'はやゆび', test: S => r(S, 'typing') >= 10 },
  { id: 'cafe-50', icon: '☕', name: 'Café Star', ja: 'カフェの スター', test: S => stat(S, 'served') >= 50 },
  { id: 'stories', icon: '📖', name: 'Bookworm', ja: 'ほんの むし', test: S => stat(S, 'stories') >= 10 },
  { id: 'listen', icon: '🎧', name: 'Good Ears', ja: 'いい みみ', test: S => r(S, 'listening') >= 10 },
  { id: 'whereis', icon: '🔎', name: 'Finder', ja: 'さがしの めいじん', test: S => r(S, 'whereis') >= 10 },
  { id: 'arena-1', icon: '🥊', name: 'Arena Rookie', ja: 'アリーナ デビュー', test: S => S.arena.wins >= 1 },
  { id: 'arena-gold', icon: '🏆', name: 'Gold Champion', ja: 'ゴールド チャンピオン', test: S => S.arena.rank >= 3 },
  { id: 'race', icon: '🏁', name: 'Speedy', ja: 'スピードスター', test: S => stat(S, 'raceWins') >= 5 },
  { id: 'map', icon: '🗺️', name: 'Pathfinder', ja: 'みちあんない', test: S => r(S, 'mapquest') >= 10 },
  { id: 'animals', icon: '🦁', name: 'Animal Friend', ja: 'どうぶつの ともだち', test: S => r(S, 'animalhomes') >= 10 },
  { id: 'jobs', icon: '💼', name: 'Hard Worker', ja: 'はたらきもの', test: S => stat(S, 'jobs') >= 15 },
  { id: 'trip-1', icon: '✈️', name: 'First Flight', ja: 'はじめての たび', test: S => Object.keys(S.trips.stamps).length >= 1 },
  { id: 'trip-10', icon: '🌍', name: 'Globe Trotter', ja: 'せかいりょこう', test: S => Object.keys(S.trips.stamps).length >= 10 },
  { id: 'quests', icon: '🎁', name: 'Helpful Friend', ja: 'たすけあい', test: S => stat(S, 'quests') >= 10 },
  { id: 'painter', icon: '🖌️', name: 'Painter', ja: 'ペインター', test: S => S.pets.some(p => (p.colors || []).length >= 2) },
  { id: 'fashion', icon: '👗', name: 'Fashion Star', ja: 'おしゃれ スター', test: S => S.pets.some(p => Object.keys(p.wear || {}).length >= 4) },
  { id: 'decorator', icon: '🛋️', name: 'Decorator', ja: 'インテリア', test: S => Object.values(S.rooms.list).some(rm => rm.items.length >= 8) },
  { id: 'connect', icon: '🔗', name: 'Connector', ja: 'つなげる たつじん', test: S => r(S, 'connections') >= 10 },
  { id: 'phonics', icon: '🐸', name: 'Sound Hopper', ja: 'おとの ジャンプ', test: S => r(S, 'phonics') >= 10 },
  { id: 'doodle', icon: '✏️', name: 'Artist', ja: 'アーティスト', test: S => r(S, 'doodle') >= 10 },
  { id: 'myday', icon: '⏰', name: 'Early Bird', ja: 'はやおき', test: S => r(S, 'myday') >= 5 },
  { id: 'days-30', icon: '📅', name: 'Island Regular', ja: 'しまの じょうれん', test: S => S.visits.days >= 30 },
  { id: 'days-100', icon: '🎖️', name: 'Island Hero', ja: 'しまの ヒーロー', test: S => S.visits.days >= 100 },
  { id: 'gold-medal', icon: '🥇', name: 'Perfect!', ja: 'パーフェクト', test: S => Object.values(S.medals).some(m => m >= 3) },
  { id: 'night-owl', icon: '🦉', name: 'Night Owl', ja: 'よるふかし', secret: true, test: S => stat(S, 'sleepyTalks') >= 1 },
  { id: 'birthday', icon: '🎂', name: 'Party Time', ja: 'パーティー', secret: true, test: S => S.pets.some(p => p.partyYear) },
];
/** Returns badges earned just now. */
export function checkBadges(S) {
  const out = [];
  for (const b of BADGES) if (!S.badges[b.id] && safe(() => b.test(S))) { S.badges[b.id] = dayKey(); out.push(b); }
  return out;
}
const safe = f => { try { return !!f(); } catch { return false; } };

// ---------------- Notice Board ----------------
export const NOTICE_POOL = [
  { id: 'feed', en: 'Feed your pet', ja: 'ペットに ごはんを あげよう', stat: 'feeds', n: 1, coins: 20 },
  { id: 'bath', en: 'Give your pet a bath', ja: 'ペットを おふろに いれよう', stat: 'baths', n: 1, coins: 20 },
  { id: 'play', en: 'Play with your pet', ja: 'ペットと あそぼう', stat: 'plays', n: 1, coins: 20 },
  { id: 'talk', en: 'Talk with your pet', ja: 'ペットと はなそう', stat: 'talks', n: 1, coins: 25 },
  { id: 'flash', en: 'Do a Flashcards round', ja: 'フラッシュカードを しよう', stat: 'rounds.flashcards', n: 1, coins: 30 },
  { id: 'learn5', en: 'Learn 5 new words', ja: 'あたらしい ことばを 5こ おぼえよう', stat: 'stickersEarned', n: 5, coins: 40 },
  { id: 'wordle', en: 'Play Wordle', ja: 'ワードルを しよう', stat: 'rounds.wordle', n: 1, coins: 25 },
  { id: 'wordpush', en: 'Clear a Word Push level', ja: 'ことばブロックを クリアしよう', stat: 'rounds.wordpush', n: 1, coins: 30 },
  { id: 'cafe', en: 'Serve 3 customers at the Café', ja: 'カフェで 3にん に だそう', stat: 'served', n: 3, coins: 35, area: 'cafe' },
  { id: 'story', en: 'Read a story', ja: 'おはなしを よもう', stat: 'stories', n: 1, coins: 30 },
  { id: 'typing', en: 'Play Typing', ja: 'タイピングを しよう', stat: 'rounds.typing', n: 1, coins: 25 },
  { id: 'whereis', en: 'Play Where is it?', ja: '「どこ？」を しよう', stat: 'rounds.whereis', n: 1, coins: 25 },
  { id: 'buy', en: 'Buy something at Market Street', ja: 'しょうてんがいで かいものしよう', stat: 'buys', n: 1, coins: 20 },
  { id: 'arena', en: 'Have a Quiz Arena match', ja: 'クイズアリーナで たたかおう', stat: 'rounds.arena', n: 1, coins: 35, area: 'sports' },
  { id: 'map', en: 'Find a place in Map Quest', ja: 'マップクエストを しよう', stat: 'rounds.mapquest', n: 1, coins: 30, area: 'wild' },
  { id: 'job', en: 'Do a part-time job', ja: 'アルバイトを しよう', stat: 'jobs', n: 1, coins: 35, area: 'jobs' },
];
/** Keep up to 3 tasks. Finished tasks are replaced the next day; unfinished ones never expire. */
export function refreshNotice(S, openAreas, rand = Math.random) {
  const today = dayKey();
  const N = S.notice;
  if (N.day !== today) N.tasks = N.tasks.filter(t => !t.claimed);
  N.day = today;
  const have = new Set(N.tasks.map(t => t.id));
  const pool = shuffle(NOTICE_POOL.filter(t => !have.has(t.id) && (!t.area || openAreas.includes(t.area))), rand);
  while (N.tasks.length < 3 && pool.length) { const t = pool.shift(); N.tasks.push({ id: t.id, base: stat(S, t.stat), claimed: false }); }
  return N.tasks;
}
export function taskInfo(S, t) {
  const def = NOTICE_POOL.find(d => d.id === t.id);
  const done = Math.min(def.n, stat(S, def.stat) - t.base);
  return { ...def, done, finished: done >= def.n, claimed: t.claimed };
}

// ---------------- milestones ----------------
export const MILESTONES = [
  { days: 5, item: 'star lamp' }, { days: 10, item: 'moon' }, { days: 20, item: 'rocket' }, { days: 30, item: 'castle model' },
  { days: 50, item: 'gold medal' }, { days: 75, item: 'flower crown' }, { days: 100, item: 'golden trophy' },
];
export function dueMilestones(S) { return MILESTONES.filter(m => S.visits.days >= m.days && !S.milestones[m.days]); }

// ---------------- album page rewards ----------------
export const ALBUM_REWARDS = {
  'nh5-u1': 'soccer ball', 'nh5-u2': 'Christmas tree', 'nh5-u3': 'parrot', 'nh5-u4': 'detective glasses', 'nh5-u5': 'teddy statue', 'nh5-u6': 'tea set', 'nh5-u7': 'wind chime', 'nh5-u8': 'rainbow',
  'nh6-u1': 'eiffel tower', 'nh6-u2': 'star lamp', 'nh6-u3': 'carp streamer', 'nh6-u4': 'pyramid', 'nh6-u5': 'maple leaf', 'nh6-u6': 'panda plush', 'nh6-u7': 'kadomatsu', 'nh6-u8': 'rocket',
};
export function completedPages(S, units) {
  return units.filter(u => !S.albumRewards[u.id] && u.words.length && u.words.every(w => S.stickers[w.id]));
}
