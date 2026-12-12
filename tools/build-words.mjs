// Builds data/words.json from Typing Master's word data (github.com/nagasakimark/type, data/words.js).
// Usage: node tools/build-words.mjs <path to type/data/words.js>
// Re-run whenever the Typing Master word lists change. Unit unlock dates live in data/units.json, not here.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = process.argv[2];
if (!src) { console.error('Usage: node tools/build-words.mjs <type/data/words.js>'); process.exit(1); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(readFileSync(src, 'utf8'), ctx);
const W = ctx.window.TM_WORDS;
const emoji = JSON.parse(readFileSync(join(root, 'data/emoji.json'), 'utf8'));

const units = [];
for (const book of ['nh5', 'nh6']) {
  for (let u = 1; u <= 8; u++) {
    const id = `${book}-u${u}`;
    const d = W.decks[id];
    if (!d) continue;
    const words = [];
    const seen = new Set();
    for (const key of d.words) {
      const w = W.words[key];
      if (!w || seen.has(key)) continue;
      seen.add(key);
      words.push({ id: key, t: w.t, ja: w.ja || '', kana: w.kana || '', pic: emoji[key] || '' });
    }
    units.push({ id, book, unit: u, title: d.title, image: `assets/units/${id}.jpg`, words, sentences: d.sentences });
  }
}
writeFileSync(join(root, 'data/words.json'), JSON.stringify({ source: 'nagasakimark/type data/words.js', units }));
console.log(`Wrote ${units.length} units, ${units.reduce((n, u) => n + u.words.length, 0)} words.`);
const missing = units.flatMap(u => u.words.filter(w => !w.pic).map(w => w.id));
console.log(`${missing.length} words have no picture yet.`);
