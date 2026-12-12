// Storage layers (see the plan's "Saving and privacy" section):
//  1. IndexedDB "wordisland" > store "kv" > key "main"   (the real save)
//  2. IndexedDB store "snapshots": one per day, last 3 kept
//  3. localStorage "wordisland.backup": a compact copy, in case IndexedDB fails
//  4. The Save Book file the student downloads (the real safety net)
// Nothing is ever sent over the network.
import { dayKey } from './util.js';
import { migrate, isValid, toBook, fromBook } from './savefile.js';

const DB_NAME = 'wordisland';
const LS_KEY = 'wordisland.backup';
let dbp = null;

function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
  return dbp;
}
function tx(store, mode, fn) {
  return openDB().then(db => new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then(v => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

/** Returns { save } or { save: null, candidates: [{ label, save }] } when the main save is missing or broken. */
export async function load() {
  let main = null, mainBroken = false;
  try {
    main = await tx('kv', 'readonly', s => req(s.get('main')));
    if (main) { main = migrate(main); if (!isValid(main)) { mainBroken = true; main = null; } }
  } catch (e) { console.warn('main save failed', e); mainBroken = true; main = null; }
  if (main) return { save: main };
  const candidates = await recoveryCandidates();
  return { save: null, candidates, mainBroken };
}

export async function recoveryCandidates() {
  const out = [];
  try {
    const keys = await tx('snapshots', 'readonly', s => req(s.getAllKeys()));
    for (const k of keys.sort().reverse()) {
      try { const v = migrate(await tx('snapshots', 'readonly', s => req(s.get(k)))); if (isValid(v)) out.push({ label: `Snapshot ${k}`, save: v }); } catch {}
    }
  } catch {}
  try {
    const ls = localStorage.getItem(LS_KEY);
    if (ls) { const v = migrate(JSON.parse(ls)); if (isValid(v)) out.push({ label: 'Backup copy', save: v }); }
  } catch {}
  return out;
}

export async function write(save) {
  const copy = JSON.parse(JSON.stringify(save));
  let ok = true;
  try {
    await tx('kv', 'readwrite', s => { s.put(copy, 'main'); });
    const today = dayKey();
    await tx('snapshots', 'readwrite', async s => {
      s.put(copy, today);
      const keys = (await req(s.getAllKeys())).sort();
      while (keys.length > 3) s.delete(keys.shift());
    });
  } catch (e) { console.warn('IndexedDB write failed', e); ok = false; }
  try { localStorage.setItem(LS_KEY, JSON.stringify(copy)); } catch (e) { console.warn('localStorage write failed', e); }
  return ok;
}

export async function wipeAll() {
  try { await tx('kv', 'readwrite', s => { s.clear(); }); await tx('snapshots', 'readwrite', s => { s.clear(); }); } catch {}
  try { localStorage.removeItem(LS_KEY); } catch {}
}

export async function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch {}
  return false;
}
export async function isPersisted() {
  try { if (navigator.storage && navigator.storage.persisted) return await navigator.storage.persisted(); } catch {}
  return false;
}

export function downloadBook(save, petName = 'pet') {
  const blob = new Blob([toBook(save)], { type: 'application/json' });
  const a = document.createElement('a');
  const safe = String(petName).replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'pet';
  a.href = URL.createObjectURL(blob);
  a.download = `word-island-${safe}-${dayKey()}.petsave`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export async function readBookFile(file) {
  const text = await file.text();
  return fromBook(text);
}
