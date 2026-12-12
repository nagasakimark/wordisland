// Copies Mark's Word Push (github.com/nagasakimark/wordpush, built index.html) into activities/wordpush/game.html
// and adds two postMessage hooks so Word Island can pay coins when a level is cleared.
// Usage: node tools/port-wordpush.mjs <path to wordpush/index.html>
import { readFileSync, writeFileSync } from 'node:fs';
const src = process.argv[2];
if (!src) { console.error('Usage: node tools/port-wordpush.mjs <wordpush/index.html>'); process.exit(1); }
let html = readFileSync(src, 'utf8');
const hooks = [
  ['function win() {', `function win() { try { if (parent !== window) parent.postMessage({ wordisland: 'wordpush-win', id: L.id, title: L.title, mode: mode, moves: moves }, location.origin); } catch (e) {}`],
  ['function startLevel(i, practice) {', `function startLevel(i, practice) { try { if (parent !== window) parent.postMessage({ wordisland: 'wordpush-start', i: i, practice: !!practice }, location.origin); } catch (e) {}`],
];
for (const [find, repl] of hooks) {
  const n = html.split(find).length - 1;
  if (n !== 1) throw new Error(`Expected one "${find}", found ${n}. Word Push changed; update this script.`);
  html = html.replace(find, repl);
}
writeFileSync(new URL('../activities/wordpush/game.html', import.meta.url), html);
console.log('Wrote activities/wordpush/game.html');
