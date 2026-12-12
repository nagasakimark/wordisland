// My Day (NH6 Unit 2): read the clock and choose the right sentence. Then set your pet's own routine for its Pet Card.
import { el, t, button } from '../js/ui.js';
import { shuffle, pick } from '../js/util.js';
import { numberWords } from '../js/words-en.js';
import { runQuiz, opts } from './_quiz.js';

const ROUTINE = [['get up', '⏰', [6, 7]], ['have breakfast', '🥣', [7]], ['go to school', '🏫', [8]], ['have lunch', '🍱', [12]], ['go home', '🏠', [3, 4]], ['do my homework', '📝', [4, 5]], ['have dinner', '🍽️', [6, 7]], ['take a bath', '🛁', [8]], ['go to bed', '🛌', [9, 10]]];
const THIRD = { 'get up': 'gets up', 'have breakfast': 'has breakfast', 'go to school': 'goes to school', 'have lunch': 'has lunch', 'go home': 'goes home', 'do my homework': 'does homework', 'have dinner': 'has dinner', 'take a bath': 'takes a bath', 'go to bed': 'goes to bed' };
export { THIRD };
const clock = h => el('div.clock', el('div.hand.h', { style: { transform: `rotate(${(h % 12) * 30}deg)` } }), el('div.hand.m'), el('span.clock-num', `${h}:00`));

export function start(ctx) {
  const { core } = ctx;
  const items = shuffle(ROUTINE).slice(0, 7).map(([act, pic, hours]) => {
    const h = pick(hours);
    const other = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(x => x !== h)).slice(0, 2);
    const wrongAct = pick(ROUTINE.filter(r => r[0] !== act))[0];
    return { prompt: el('div.fc-prompt.row', el('div.fc-pic', pic), clock(h)),
      options: opts(`I ${act} at ${numberWords(h)}.`, [`I ${act} at ${numberWords(other[0])}.`, `I ${wrongAct} at ${numberWords(h)}.`]), cols: 1 };
  });
  runQuiz(ctx, { activity: 'myday', skill: 'sentences', items, onDone: (res, correct) => routine(ctx, res, correct) });
}
function routine(ctx, res, correct) {
  const p = ctx.core.pet();
  p.routine = p.routine || {};
  const rows = ROUTINE.map(([act, pic, hours]) => {
    const sel = el('select', { onchange: e => { p.routine[act] = +e.target.value; ctx.core.save(false); } },
      [5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4].map(h => el('option', { value: h, selected: (p.routine[act] || hours[0]) === h }, numberWords(h))));
    return el('div.routine-row', el('span', pic), el('span', `${p.name} ${THIRD[act]} at`), sel);
  });
  ctx.root.replaceChildren(el('div.panel', el('h2', t(`Make ${p.name}'s day`, `${p.name}の 1日を きめよう`)), el('div.routine', rows),
    button('Done', 'できた', () => ctx.finish(res, { title: `${correct} / 7 right!`, titleJa: 'よくできました！' }), 'big')));
}
