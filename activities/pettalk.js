// Pet Talk: the pet asks one question in the current unit's grammar; the student picks the answer.
import { el, t, sayable } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { renderPet, setMood } from '../js/petart.js';
import { shuffle, pick } from '../js/util.js';
import { raise } from '../js/pet.js';

export const noReplay = true;

export function start(ctx) {
  const { root, core, C, S, speak } = ctx;
  if (!core.talksLeft()) { ctx.exit(); return; }
  const p = core.pet();
  // Mostly the current unit, sometimes an earlier one for review.
  const unit = core.talkUnit();
  const open = core.openUnitIds().filter(id => C.pettalk[id]);
  const from = Math.random() < 0.7 && C.pettalk[unit] ? unit : pick(open.length ? open : [unit]);
  const q = pick(C.pettalk[from] || C.pettalk['nh5-u1']);
  const opts = shuffle(q.a.map((text, k) => ({ text, ok: k === 0 })));
  const startT = Date.now();
  let tries = 0, shown = Date.now(), guess = 0;
  const petDiv = renderPet({ species: p.species, color: p.color, mood: 'happy', size: 220 });
  const bubble = el('div.bubble.pet-bubble', sayable(q.q), el('span.ja', q.ja));
  const btns = opts.map(o => el('button.choice.wide', { onclick: e => choose(o, e.currentTarget) }, o.text));
  root.replaceChildren(el('div.pettalk', el('div.pt-pet', bubble, petDiv), el('div.pt-side',
    el('p.lead', t(`${p.name} wants to talk!`, `${p.name}が はなしかけてきたよ！`)), el('div.choices.col', btns))));
  setTimeout(() => speak(q.q), 300);

  function choose(o, btn) {
    tries++;
    if (Date.now() - shown < C.economy.guessMs && tries === 1) guess = 1;
    if (!o.ok) { sfx('bad'); btn.classList.add('wrong'); btn.disabled = true; setMood(petDiv, 'bored'); speak(o.text); shown = Date.now(); return; }
    sfx('good'); btn.classList.add('right'); btns.forEach(b => b.disabled = true);
    setMood(petDiv, 'excited');
    speak(o.text);
    bubble.replaceChildren(sayable(q.reply));
    setTimeout(() => speak(q.reply), 1300);
    S.talk.count++;
    core.bump('talks'); if (core.mood() === 'sleepy') core.bump('sleepyTalks');
    raise(p, 'fun', 15);
    setTimeout(() => ctx.finish({ activity: 'pettalk', seconds: Math.max(45, (Date.now() - startT) / 1000), answered: 1, correct: tries === 1 && !guess ? 1 : 0.5, guesses: guess, skill: 'sentences', xp: 1 },
      { title: `${p.name} is happy!`, titleJa: `${p.name}は うれしそう！`, lines: [el('span', `"${o.text}"`), t(`Talks left today: ${core.talksLeft()}`, `きょう あと${core.talksLeft()}かい はなせるよ`)] }), 2600);
  }
}
