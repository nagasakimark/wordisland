// Peiron Race (Sports Park; inspired by Mark's Peiron game): row your boat by choosing the right grammar. First to the finish wins.
import { el, t } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';
import { grammarQ, talkQ } from './_bank.js';

const GOAL = 10;
export function start(ctx) {
  const { root, C, core, S } = ctx;
  const p = core.pet();
  const boats = [{ name: p.name, pos: 0, me: true, icon: '🚣' }, { name: 'Rex', pos: 0, icon: '🛶', speed: 0.45 }, { name: 'Luna', pos: 0, icon: '🛶', speed: 0.4 }];
  let answered = 0, correct = 0, guesses = 0, shown = 0, over = false, timer;
  const start = Date.now();
  const lanes = el('div.race-lanes'), qbox = el('div.race-q');
  root.replaceChildren(el('div.race', el('h2', t('Peiron Race', 'ペーロンレース')), lanes, qbox));
  const draw = () => lanes.replaceChildren(...boats.map(b => el(`div.lane${b.me ? '.me' : ''}`, el('span.lane-name', b.name), el('div.water', el('span.boat', { style: { left: Math.min(100, b.pos / GOAL * 92) + '%' } }, b.icon)), el('span.flag', '🏁'))));
  const finish = () => {
    if (over) return; over = true; clearInterval(timer);
    const place = 1 + boats.filter(b => !b.me && b.pos >= boats[0].pos).length;
    if (place === 1) core.bump('raceWins');
    ctx.finish({ activity: 'race', seconds: Math.max(60, (Date.now() - start) / 1000), answered, correct, guesses, skill: 'sentences', xp: correct, personalBest: false },
      { title: place === 1 ? 'You won the race!' : `You came ${['', 'first', 'second', 'third'][place]}!`, titleJa: place === 1 ? 'ゆうしょう！' : `${place}い！` });
  };
  const ask = () => {
    if (over) return;
    const q = Math.random() < 0.75 ? grammarQ(ctx) : talkQ(ctx);
    const o = shuffle(q.options);
    const btns = o.map(x => el('button.choice', { onclick: e => {
      answered++;
      const fast = Date.now() - shown < C.economy.guessMs;
      if (fast) guesses++;
      if (x.ok && !fast) { correct++; boats[0].pos++; sfx('good'); }
      else { sfx('bad'); e.currentTarget.classList.add('wrong'); boats[0].pos = Math.max(0, boats[0].pos - 0.3); }
      draw();
      if (boats[0].pos >= GOAL) return finish();
      btns.forEach(b => b.disabled = true);
      setTimeout(ask, x.ok ? 250 : 900);
    } }, x.label));
    qbox.replaceChildren(el('div.fc-card.small', q.prompt), el(`div.choices.c${q.cols || o.length}`, btns));
    shown = Date.now();
  };
  timer = setInterval(() => {
    for (const b of boats) if (!b.me) b.pos += b.speed * (0.7 + Math.random() * 0.6) * (1 + (S.stats.raceWins || 0) * 0.04);
    draw();
    if (boats.some(b => !b.me && b.pos >= GOAL)) finish();
    if (!root.isConnected) clearInterval(timer);
  }, 3000);
  draw(); ask();
}
