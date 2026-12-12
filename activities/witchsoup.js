// Witch's Soup (Festival Field; inspired by Mark's Witch's Soup): read the recipe and add the right number of each ingredient.
import { el, t, button } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';
import { numberWords } from '../js/words-en.js';

const ING = [['frog', '🐸'], ['spider', '🕷️'], ['apple', '🍎'], ['mushroom', '🍄'], ['bat', '🦇'], ['carrot', '🥕'], ['egg', '🥚'], ['fish', '🐟'], ['onion', '🧅'], ['tomato', '🍅'], ['pumpkin', '🎃'], ['candy', '🍬']];
const plural = (w, n) => n === 1 ? w : w === 'fish' ? 'fish' : w === 'candy' ? 'candies' : w === 'tomato' ? 'tomatoes' : w + 's';
const POTS = 5;
export function start(ctx) {
  const { root, C } = ctx;
  let pot = 0, correct = 0, answered = 0, guesses = 0;
  const start = Date.now();
  const next = () => {
    if (pot >= POTS) return ctx.finish({ activity: 'witchsoup', seconds: (Date.now() - start) / 1000, answered, correct, guesses, skill: 'word', xp: correct },
      { title: 'The soup is perfect!', titleJa: 'スープ かんせい！' });
    pot++;
    const shelf = shuffle(ING).slice(0, 6);
    const need = shuffle(shelf).slice(0, pot > 2 ? 3 : 2).map(([w, p]) => [w, p, 1 + Math.floor(Math.random() * (pot > 3 ? 5 : 3))]);
    const recipe = 'Add ' + need.map(([w, , n], i) => `${i === need.length - 1 ? 'and ' : ''}${numberWords(n)} ${plural(w, n)}`).join(', ').replace(', and', ' and') + '.';
    const inPot = {}; let wrong = false; const shown = Date.now();
    const potEl = el('div.cauldron');
    const draw = () => potEl.replaceChildren(el('span.pot', '🫕'), el('div.pot-items', Object.entries(inPot).flatMap(([w, n]) => Array(n).fill(ING.find(x => x[0] === w)[1]))));
    root.replaceChildren(el('div.witch', el('div.witch-top', el('span.big-emoji.small', '🧙'), el('div.bubble', el('b', `Potion ${pot}/${POTS}: `), recipe)),
      el('div.shelf', shelf.map(([w, p]) => el('button.ing', { onclick: () => { inPot[w] = (inPot[w] || 0) + 1; sfx('pop'); draw(); } }, el('span', p), el('small', w)))),
      potEl, el('div.row', button('Empty the pot', 'やりなおし', () => { for (const k in inPot) delete inPot[k]; draw(); }, 'alt'), button('Stir!', 'まぜる！', () => {
        const ok = need.every(([w, , n]) => inPot[w] === n) && Object.keys(inPot).every(w => need.some(x => x[0] === w));
        if (!ok) { wrong = true; sfx('bad'); potEl.classList.remove('shake'); void potEl.offsetWidth; potEl.classList.add('shake'); return; }
        answered++; if (!wrong) { if (Date.now() - shown < 2500) guesses++; else correct++; }
        sfx('coins'); potEl.classList.add('bubbling'); setTimeout(next, 900);
      }, 'big'))));
    draw();
  };
  next();
}
