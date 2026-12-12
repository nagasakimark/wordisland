// Save format, versioning and migrations. Pure, tested in tests/savefile.test.mjs.
// RULE: never change the meaning of an existing field. Bump SAVE_VERSION and add a migration instead,
// and add an old save file to tests/fixtures so the migration is tested before release.
export const SAVE_VERSION = 1;
export const BOOK_FORMAT = 'wordisland-savebook';

export function newSave(now = Date.now()) {
  return {
    v: SAVE_VERSION,
    id: Math.random().toString(36).slice(2, 10) + now.toString(36),
    createdAt: now,
    player: { grade: 5, hints: true, sound: true, voice: true },
    coins: 0,
    pets: [],
    activePet: 0,
    bag: {},
    econ: { day: '', earnedToday: 0, roundsToday: {}, rested: 0 },
    visits: { days: 0, lastDay: '', lastActive: 0, decayedMs: 0 },
    cards: {},
    stickers: {},
    games: { wordle: { daily: {}, played: 0, won: 0 }, wordpush: { cleared: {} }, flashcards: { rounds: 0, best: 0 } },
    talk: { day: '', count: 0 },
    fountain: { lastDay: '', banked: 0 },
    shopTalk: {},
    log: [],
    backup: { last: 0, remindedDay: '' },
    closet: {},
    rooms: { active: 'room', list: { room: { name: 'My room', wall: 'peach wallpaper', floor: 'wood floor', items: [] } } },
    stats: {},
    badges: {},
    medals: {},
    notice: { day: '', tasks: [] },
    milestones: {},
    albumRewards: {},
    quest: null,
    trips: { current: null, stamps: {}, postcards: [] },
    events: {},
    arena: { rank: 0, wins: 0 },
    seen: {},
  };
}

/** Each entry upgrades a save from version i+1 to i+2. Example for later:  (s) => { s.room = { items: [] }; } */
const MIGRATIONS = [];

export function migrate(save) {
  if (!save || typeof save !== 'object' || !Array.isArray(save.pets) || typeof save.coins !== 'number') throw new Error('Not a save');
  let v = save.v || 1;
  if (v > SAVE_VERSION) throw new Error('This save comes from a newer version of Word Island.');
  while (v < SAVE_VERSION) { MIGRATIONS[v - 1](save); v++; save.v = v; }
  // Fill in any field added since (keeps old saves loading after small additions).
  const base = newSave(save.createdAt || Date.now());
  for (const k of Object.keys(base)) if (save[k] === undefined) save[k] = base[k];
  for (const k of ['player', 'econ', 'visits', 'games', 'talk', 'fountain', 'backup', 'rooms', 'notice', 'trips', 'arena'])
    for (const kk of Object.keys(base[k])) if (save[k][kk] === undefined) save[k][kk] = base[k][kk];
  return save;
}

export function isValid(save) {
  return !!save && typeof save === 'object' && typeof save.v === 'number' && Array.isArray(save.pets)
    && typeof save.coins === 'number' && Number.isFinite(save.coins);
}

function checksum(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

export function toBook(save, now = Date.now()) {
  const data = JSON.stringify(save);
  return JSON.stringify({ format: BOOK_FORMAT, v: save.v, savedAt: now, checksum: checksum(data), data });
}

export function fromBook(text) {
  let book;
  try { book = JSON.parse(text); } catch { throw new Error('This file is not a Save Book.'); }
  if (!book || book.format !== BOOK_FORMAT || typeof book.data !== 'string') throw new Error('This file is not a Save Book.');
  if (checksum(book.data) !== book.checksum) throw new Error('This Save Book is damaged.');
  const save = migrate(JSON.parse(book.data));
  if (!isValid(save)) throw new Error('This Save Book is damaged.');
  return { save, savedAt: book.savedAt };
}
