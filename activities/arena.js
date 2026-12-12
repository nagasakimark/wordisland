// Quiz Arena (Sports Park): a friendly contest with an island pet. Right answers make your pet do moves.
// Ranks go Bronze, Silver, Gold, Champion. You never lose coins; a lost match still pays for the answers.
import { el, t, button } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle, pick } from '../js/util.js';
import { renderPet, setMood } from '../js/petart.js';
import { mixedQ } from './_bank.js';
import { stars } from '../js/progress.js';

const RANKS = ['Bronze', 'Silver', 'Gold', 'Champion'];
const RIVALS = [['Rex', 'bramble', 'green'], ['Luna', 'mochi', 'purple'], ['Bolt', 'stellox', 'yellow'], ['Coral', 'pebble', 'blue'], ['Hopper', 'puddle', 'red'], ['Sky', 'chirpa', 'pink']];
const MOVES = ['Super Jump!', 'Spin Attack!', 'Word Blast!', 'Star Beam!', 'Tail Swish!'];

export function start(ctx) {
  const { root, S, C, core } = ctx;
  const p = core.pet();
  const rank = Math.min(S.arena.rank, 3);
  const [rname, rsp, rcol] = pick(RIVALS);
  const rivalHP = 4 + rank * 2, myHP = 5;
  let rhp = rivalHP, mhp = myHP, answered = 0, correct = 0, guesses = 0, shown = 0;
  let hints = stars(p.xp?.word) >= 3 ? 1 : 0;
  const start = Date.now();
  const mine = renderPet({ species: p.species, color: p.color, mood: 'happy', size: 150, wear: p.wear });
  const theirs = renderPet({ species: rsp, color: rcol, mood: 'happy', size: 150 });
  const bar = (v, max) => el('div.hp', el('i', { style: { width: (v / max * 100) + '%' } }));
  const stage = el('div.arena-stage'), qbox = el('div.arena-q'), log = el('div.arena-log');
  root.replaceChildren(el('div.arena', el('h2', t(`${RANKS[rank]} match vs ${rname}`, `${RANKS[rank]}ランク`)), stage, log, qbox));
  const drawStage = () => stage.replaceChildren(
    el('div.fighter', mine, el('b', p.name), bar(mhp, myHP)), el('div.vs', 'VS'), el('div.fighter', theirs, el('b', rname), bar(rhp, rivalHP)));
  const ask = () => {
    drawStage();
    if (rhp <= 0 || mhp <= 0) return end(rhp <= 0);
    const q = mixedQ(ctx);
    const o = shuffle(q.options);
    const btns = o.map(x => el('button.choice', { onclick: e => answer(x, e.currentTarget) }, x.label));
    qbox.replaceChildren(el('div.fc-card.small', q.prompt), el(`div.choices.c${q.cols || o.length}`, btns),
      hints ? el('button.btn.alt.hint', { onclick: e => { hints--; const bad = btns.find((b, k) => !o[k].ok && !b.disabled); if (bad) bad.disabled = true; e.currentTarget.remove(); } }, t('Hint (Word Power)', 'ヒント')) : null);
    shown = Date.now();
    function answer(x, btn) {
      answered++;
      const fast = Date.now() - shown < C.economy.guessMs;
      if (fast) guesses++;
      btns.forEach(b => b.disabled = true);
      if (x.ok && !fast) {
        correct++; rhp--; sfx('good'); setMood(mine, 'excited'); setMood(theirs, 'bored');
        log.textContent = `${p.name}: ${pick(MOVES)}`; mine.classList.add('attack'); setTimeout(() => mine.classList.remove('attack'), 500);
      } else {
        mhp--; sfx('bad'); btn.classList.add('wrong'); btns[o.findIndex(z => z.ok)].classList.add('right'); setMood(theirs, 'excited'); setMood(mine, 'bored');
        log.textContent = `${rname}: ${pick(MOVES)}`; theirs.classList.add('attack'); setTimeout(() => theirs.classList.remove('attack'), 500);
      }
      setTimeout(() => { setMood(mine, 'happy'); setMood(theirs, 'happy'); ask(); }, 1100);
    }
  };
  const end = (won) => {
    let lines = [];
    if (won) {
      S.arena.wins++; S.arena.streak = (S.arena.streak || 0) + 1;
      if (S.arena.streak >= 3 && S.arena.rank < 3) { S.arena.rank++; S.arena.streak = 0; lines.push(t(`You are now ${RANKS[S.arena.rank]} rank!`, 'ランクアップ！')); }
      else if (S.arena.rank < 3) lines.push(t(`Win ${3 - S.arena.streak} more to rank up.`, `あと${3 - S.arena.streak}かい かつと ランクアップ`));
    } else lines.push(t('Good try! You still get coins for your answers.', 'おしい！こたえた ぶんの コインは もらえるよ。'));
    ctx.finish({ activity: 'arena', seconds: Math.max(90, (Date.now() - start) / 1000), answered, correct, guesses, skill: 'word', xp: correct, firstClear: won && S.arena.wins === 1 },
      { title: won ? `${p.name} won!` : `${rname} won this time.`, titleJa: won ? 'かった！' : 'つぎは がんばろう！', lines });
  };
  ask();
}
