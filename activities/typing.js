// Typing (inspired by Mark's Typing Master): type as many textbook words as you can in 90 seconds.
import { el, t } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';

const SECONDS = 90;
export function start(ctx) {
  const { root, S } = ctx;
  const pool = shuffle(ctx.words.filter(w => /^[a-z .'-]+$/i.test(w.t) && w.t.length <= 14));
  let i = 0, typed = '', keys = 0, good = 0, done = 0, left = SECONDS, timer;
  const wordEl = el('div.ty-word'), info = el('div.ty-info'), clock = el('div.ty-clock');
  root.replaceChildren(el('div.typing', el('div.ty-top', clock, el('div.ty-score')), el('div.fc-card', info, wordEl),
    el('p.small', t('Type the word with your keyboard. Spaces count too.', 'キーボードで ことばを うとう。スペースも うってね。'))));
  const score = root.querySelector('.ty-score');
  const draw = () => {
    const w = pool[i % pool.length];
    info.replaceChildren(w.pic ? el('div.fc-pic', w.pic) : null, el('span.ja', w.ja));
    wordEl.replaceChildren(...w.t.split('').map((c, k) => el(`span${k < typed.length ? '.ok' : k === typed.length ? '.cur' : ''}`, c === ' ' ? '␣' : c)));
    score.textContent = `${done} words`;
    clock.textContent = `⏱ ${left}`;
  };
  const onKey = e => {
    if (!root.isConnected) return stop();
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const w = pool[i % pool.length].t;
    keys++;
    if (e.key.toLowerCase() === w[typed.length].toLowerCase()) {
      typed += w[typed.length]; good++;
      if (typed.length === w.length) { done++; i++; typed = ''; sfx('good'); }
    } else { sfx('bad'); wordEl.classList.remove('shake'); void wordEl.offsetWidth; wordEl.classList.add('shake'); }
    draw();
  };
  const stop = () => { clearInterval(timer); document.removeEventListener('keydown', onKey); };
  document.addEventListener('keydown', onKey);
  timer = setInterval(() => {
    left--; draw();
    if (left <= 0) {
      stop();
      const g = S.games.typing = S.games.typing || { best: 0 };
      const pb = done > g.best && g.best > 0; g.best = Math.max(g.best, done);
      ctx.finish({ activity: 'typing', seconds: SECONDS, answered: Math.max(1, keys), correct: good, guesses: 0, personalBest: pb, skill: 'letters', xp: done },
        { title: `${done} words!`, titleJa: `${done}こ うてた！`, lines: [t(`Accuracy: ${keys ? Math.round(good / keys * 100) : 0}%`, 'せいかくさ')] });
    }
  }, 1000);
  draw();
}
