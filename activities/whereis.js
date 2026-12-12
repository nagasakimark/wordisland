// Where is it? (NH5 Unit 5 prepositions): find the item in a little room. "Where is the ball?" "It's under the bed."
import { el, t } from '../js/ui.js';
import { shuffle, pick } from '../js/util.js';
import { runQuiz, opts } from './_quiz.js';

const FURN = [['bed', '🛏️'], ['desk', '🗄️'], ['chair', '🪑'], ['box', '📦'], ['sofa', '🛋️'], ['table', '🟫']];
const THINGS = [['ball', '⚽'], ['cat', '🐱'], ['book', '📕'], ['cap', '🧢'], ['apple', '🍎'], ['dog', '🐶'], ['bag', '🎒'], ['pencil', '✏️']];
const PREP = ['on', 'under', 'by', 'in'];

function scene(f, thing, prep) {
  const pos = { on: { left: '50%', bottom: '58%' }, under: { left: '50%', bottom: '4%', fontSize: '34px', zIndex: 0 }, by: { left: '92%', bottom: '6%' }, in: { left: '50%', bottom: '18%', fontSize: '30px', opacity: '.9' } }[prep];
  return el('div.wi-scene', el('div.wi-floor'), el('div.wi-furn', f[1]), el('div.wi-thing', { style: pos }, thing[1]));
}
export function start(ctx) {
  const items = Array.from({ length: 8 }, () => {
    const prep = pick(PREP);
    const f = pick(prep === 'in' ? FURN.filter(x => x[0] === 'box') : FURN);
    const thing = pick(THINGS);
    const article = thing[0] === 'apple' ? 'an' : 'a';
    const wrong = shuffle(PREP.filter(p => p !== prep)).slice(0, 2);
    return { prompt: el('div.fc-prompt', scene(f, thing, prep), el('div.fc-q', `Where is the ${thing[0]}?`)),
      options: opts(`It's ${prep} the ${f[0]}.`, wrong.map(w => `It's ${w} the ${f[0]}.`)), cols: 1, reveal: `The ${thing[0]} is ${prep} the ${f[0]}.` };
  });
  runQuiz(ctx, { activity: 'whereis', skill: 'sentences', items });
}
