// Word Push: Mark's sentence puzzle game (github.com/nagasakimark/wordpush), embedded as-is in an iframe.
// tools/port-wordpush.mjs adds postMessage hooks; we pay once per level cleared (x3 first clear), small reward on replay.
import { el, t, toast } from '../js/ui.js';
import { sfx } from '../js/sfx.js';

export function start(ctx) {
  const { root, core, S } = ctx;
  const cleared = S.games.wordpush.cleared;
  let levelStart = Date.now();
  const frame = el('iframe.wp-frame', { src: 'activities/wordpush/game.html', title: 'Word Push', allow: 'autoplay' });
  const banner = el('div.wp-banner');
  root.replaceChildren(el('div.wordpush', banner, frame));
  const onMsg = (e) => {
    if (!root.isConnected) { window.removeEventListener('message', onMsg); return; }
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || !e.data.wordisland) return;
    const d = e.data;
    if (d.wordisland === 'wordpush-start') levelStart = Date.now();
    if (d.wordisland === 'wordpush-win') {
      const key = (d.mode === 'pr' ? 'practice:' : '') + d.title;
      const first = !cleared[key];
      cleared[key] = cleared[key] || Date.now();
      const secs = Math.min(240, Math.max(60, (Date.now() - levelStart) / 1000));
      const pay = core.finishActivity({ activity: 'wordpush', seconds: secs, answered: 1, correct: first ? 1 : 0.4, guesses: 0, firstClear: first && d.mode !== 'pr', skill: 'sentences', xp: first ? 3 : 1 });
      sfx('coins');
      banner.replaceChildren(el('span', '🪙 +' + pay.coins), t(first ? 'Level cleared!' : 'Cleared again!', first ? 'クリア！' : 'またクリア！'));
      banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
      document.querySelector('#coins') && (document.querySelector('#coins').textContent = S.coins.toLocaleString('en-US'));
      levelStart = Date.now();
    }
  };
  window.addEventListener('message', onMsg);
}
