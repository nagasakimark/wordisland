// Wordle with textbook words. One daily puzzle (first win pays the first-clear bonus) plus practice puzzles.
// Based on Mark's New Horizon Wordle (github.com/nagasakimark/wordle). Guess list: data/allowed5.txt.
import { el, t, sayable, button, toast } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { dayKey, rng, pick } from '../js/util.js';

let allowed = null;
const ROWS = 6, LEN = 5;
const KEYS = ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-'];

export async function start(ctx, opts = {}) {
  const { root, S } = ctx;
  if (!allowed) {
    try { allowed = new Set((await (await fetch('data/allowed5.txt')).text()).split(/\s+/).filter(Boolean)); } catch { allowed = new Set(); }
  }
  const pool = ctx.words.filter(w => /^[a-z]{5}$/.test(w.id));
  if (pool.length < 3) { root.replaceChildren(el('p', 'Not enough 5-letter words in your units yet.')); return; }
  for (const w of pool) allowed.add(w.id);
  const today = dayKey();
  const g = S.games.wordle;
  const daily = g.daily[today] || (g.daily[today] = { done: false, won: false });
  // Keep only the last 7 days of daily records.
  for (const k of Object.keys(g.daily).sort().slice(0, -7)) delete g.daily[k];

  const isDaily = !daily.done && !opts.practice;
  const answer = isDaily ? pick(pool, rng(`${today}-g${S.player.grade}`)) : pick(pool);
  const guesses = [];
  let cur = '', over = false;
  const startT = Date.now();
  const board = el('div.wd-board');
  const kb = el('div.wd-kb');
  const msg = el('div.wd-msg');
  const hint = el('div.wd-hint');
  const letterState = {};

  root.replaceChildren(el('div.wordle',
    el('div.wd-head', el('h2', t(isDaily ? "Today's Wordle" : 'Practice Wordle', isDaily ? 'きょうの ワードル' : 'れんしゅう ワードル')),
      el('p.small', t('Guess the 5-letter word from your textbook.', 'きょうかしょの 5もじの ことばを あてよう。'))),
    el('div.wd-main', board, el('div.wd-right', hint, msg)), kb));

  const score = (guess) => {
    const res = Array(LEN).fill('absent'), a = answer.id.split(''), used = Array(LEN).fill(false);
    for (let i = 0; i < LEN; i++) if (guess[i] === a[i]) { res[i] = 'correct'; used[i] = true; }
    for (let i = 0; i < LEN; i++) if (res[i] !== 'correct') {
      const j = a.findIndex((c, k) => !used[k] && c === guess[i]);
      if (j >= 0) { res[i] = 'present'; used[j] = true; }
    }
    return res;
  };
  const drawBoard = () => {
    board.replaceChildren(...Array.from({ length: ROWS }, (_, r) => {
      const g = guesses[r];
      const word = g ? g.word : r === guesses.length ? cur : '';
      return el(`div.wd-row${r === guesses.length && !over ? '.active' : ''}`, Array.from({ length: LEN }, (_, c) =>
        el(`div.wd-tile${g ? '.' + g.res[c] : word[c] ? '.filled' : ''}`, (word[c] || '').toUpperCase())));
    }));
    kb.replaceChildren(...KEYS.map(row => el('div.wd-krow', row.split('').map(k =>
      k === '+' ? el('button.wd-key.wide', { onclick: () => press('Enter') }, 'Enter') :
      k === '-' ? el('button.wd-key.wide', { onclick: () => press('Backspace') }, '⌫') :
      el(`button.wd-key${letterState[k] ? '.' + letterState[k] : ''}`, { onclick: () => press(k) }, k.toUpperCase())))));
    if (guesses.length >= 3 && !over) hint.replaceChildren(el('div.hint-card', t('Hint', 'ヒント'), el('b', ` ${answer.pic || ''} ${answer.ja}`)));
  };
  const press = (k) => {
    if (over) return;
    if (k === 'Enter') {
      if (cur.length < LEN) { msg.replaceChildren(t('Type 5 letters.', '5もじ いれてね。')); shake(); return; }
      if (!allowed.has(cur)) { msg.replaceChildren(t('Not in the word list.', 'ことばリストに ありません。')); shake(); return; }
      const res = score(cur);
      guesses.push({ word: cur, res });
      res.forEach((r, i) => { const c = cur[i]; const rank = { correct: 3, present: 2, absent: 1 }; if (!letterState[c] || rank[r] > rank[letterState[c]]) letterState[c] = r; });
      const won = cur === answer.id;
      cur = ''; msg.replaceChildren(); sfx(won ? 'good' : 'tap');
      if (won || guesses.length >= ROWS) { over = true; drawBoard(); setTimeout(() => end(won), 900); return; }
    } else if (k === 'Backspace') cur = cur.slice(0, -1);
    else if (/^[a-z]$/.test(k) && cur.length < LEN) cur += k;
    drawBoard();
  };
  const shake = () => { const r = board.querySelector('.wd-row.active'); if (r) { r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); } sfx('bad'); };
  const onKey = e => {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) { e.preventDefault(); press(k); }
  };
  document.addEventListener('keydown', onKey);

  const end = (won) => {
    document.removeEventListener('keydown', onKey);
    g.played = (g.played || 0) + 1; if (won) g.won = (g.won || 0) + 1;
    if (isDaily) { daily.done = true; daily.won = won; daily.tries = guesses.length; }
    ctx.speak(answer.t);
    const accuracy = won ? Math.max(0.4, 1 - (guesses.length - 1) * 0.12) : 0.1;
    ctx.finish({ activity: 'wordle', seconds: Math.min(240, Math.max(90, (Date.now() - startT) / 1000)), answered: 1, correct: accuracy, guesses: 0,
      firstClear: isDaily && won, skill: 'letters', xp: won ? 2 : 1 },
      { title: won ? `You got it in ${guesses.length}!` : 'Nice try!', titleJa: won ? `${guesses.length}かいで せいかい！` : 'おしい！',
        lines: [el('span.wd-answer', answer.pic || '', ' ', sayable(answer.t), ' = ', answer.ja),
          isDaily ? t('Come back tomorrow for a new daily puzzle. Practice puzzles are open any time.', 'あしたは あたらしい もんだい。れんしゅうは いつでも できるよ。') : null] });
  };
  drawBoard();
}
