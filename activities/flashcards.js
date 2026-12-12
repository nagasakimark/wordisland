// Flashcards: spaced repetition on the open units' words. Mastered words earn stickers.
// Activity interface: export start(ctx). Report the result with ctx.finish(result).
import { el, t, sayable, toast } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { hasAudio } from '../js/speech.js';
import { chooseRound, grade } from '../js/srs.js';
import { dayKey, shuffle } from '../js/util.js';

const ROUND = 15;

export function start(ctx) {
  const { root, S, C, speak } = ctx;
  const today = dayKey();
  const pool = ctx.words.filter(w => w.ja);
  const round = chooseRound(pool, S.cards, today, ROUND);
  let i = 0, correct = 0, guesses = 0, startT = Date.now(), shown = 0;
  const newStickers = [];

  const ask = () => {
    if (i >= round.length) return end();
    const w = round[i];
    const types = hasAudio(w.t) ? ['en2ja', 'ja2en', 'listen'] : ['en2ja', 'ja2en'];
    const type = types[(i + (S.cards[w.id]?.box || 0)) % types.length];
    const others = shuffle(pool.filter(x => x.id !== w.id && x.ja !== w.ja && x.t !== w.t)).slice(0, 3);
    const opts = shuffle([w, ...others]);
    let prompt;
    if (type === 'en2ja') { prompt = el('div.fc-prompt', w.pic ? el('div.fc-pic', w.pic) : null, sayable(w.t, 'huge')); speak(w.t); }
    else if (type === 'ja2en') prompt = el('div.fc-prompt', w.pic ? el('div.fc-pic', w.pic) : null, el('div.fc-ja', w.ja), el('p.small', t('Which English word?', 'えいごは どれ？')));
    else { prompt = el('div.fc-prompt', el('button.listen-big', { onclick: () => speak(w.t) }, '🔊'), el('p.small', t('Listen. Which one?', 'きいて えらぼう。'))); setTimeout(() => speak(w.t), 250); }
    // No pictures on the answers when the prompt shows one, so the picture can't give the answer away.
    const label = o => type === 'ja2en' ? o.t : type === 'listen' ? el('span', o.pic ? o.pic + ' ' : '', o.ja) : o.ja;
    const buttons = opts.map(o => el('button.choice', { onclick: e => answer(o, e.currentTarget) }, label(o)));
    root.replaceChildren(el('div.flashcards',
      el('div.fc-progress', round.map((_, k) => el(`span${k < i ? '.done' : k === i ? '.on' : ''}`))),
      el('div.fc-card', prompt), el('div.choices.four', buttons)));
    shown = Date.now();

    function answer(o, btn) {
      const ms = Date.now() - shown;
      const ok = o.id === w.id;
      if (ms < C.economy.guessMs) guesses++;
      else if (ok) correct++;
      buttons.forEach(b => b.disabled = true);
      const right = buttons[opts.indexOf(w)];
      right.classList.add('right');
      if (!ok) btn.classList.add('wrong');
      sfx(ok ? 'good' : 'bad');
      if (type !== 'en2ja' || !ok) speak(w.t);
      const mastered = grade(S.cards, w.id, ok && ms >= C.economy.guessMs, today);
      if (mastered && !S.stickers[w.id]) {
        const pages = ctx.core.addSticker(w); newStickers.push(w); sfx('sticker'); toast(`New sticker: ${w.t}!`, 'シールを ゲット！');
        for (const pg of pages) setTimeout(() => toast(`Album page complete! You got ${C.items[pg.item].name}.`, 'ページ コンプリート！ごほうびを もらった'), 2500);
      }
      root.querySelector('.fc-card').append(el('div.fc-answer', w.pic || '', ' ', el('b', w.t), ' = ', w.ja));
      i++;
      setTimeout(ask, ok ? 1100 : 2000);
    }
  };

  const end = () => {
    const g = S.games.flashcards;
    g.rounds = (g.rounds || 0) + 1;
    const best = correct > (g.best || 0) && g.rounds > 1;
    g.best = Math.max(g.best || 0, correct);
    ctx.finish({ activity: 'flashcards', seconds: (Date.now() - startT) / 1000, answered: round.length, correct, guesses, personalBest: best, skill: 'word', xp: correct },
      { title: `${correct} / ${round.length} right!`, titleJa: `${round.length}もんちゅう ${correct}もん せいかい！`,
        lines: newStickers.length ? [el('span', '⭐ New stickers: ', newStickers.map(w => `${w.pic || ''} ${w.t}`).join(', '))] : [] });
  };
  ask();
}
