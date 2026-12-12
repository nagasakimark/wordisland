// Animal Homes (Wild Park): "Where do lions live?" (NH6 Unit 6), plus what animals can do (NH5 Unit 3).
import { el, t } from '../js/ui.js';
import { shuffle } from '../js/util.js';
import { runQuiz, opts } from './_quiz.js';

const HOMES = { savanna: '🌾', sea: '🌊', forest: '🌲', 'rain forest': '🌴', desert: '🏜️', river: '🏞️', mountain: '⛰️', 'the Antarctic': '🧊' };
const ANIMALS = [
  ['lions', '🦁', 'savanna'], ['zebras', '🦓', 'savanna'], ['giraffes', '🦒', 'savanna'], ['elephants', '🐘', 'savanna'], ['whales', '🐋', 'sea'], ['dolphins', '🐬', 'sea'],
  ['sea turtles', '🐢', 'sea'], ['sharks', '🦈', 'sea'], ['bears', '🐻', 'forest'], ['foxes', '🦊', 'forest'], ['gorillas', '🦍', 'rain forest'], ['orangutans', '🦧', 'rain forest'],
  ['camels', '🐫', 'desert'], ['crocodiles', '🐊', 'river'], ['frogs', '🐸', 'river'], ['penguins', '🐧', 'the Antarctic'], ['monkeys', '🐒', 'rain forest'], ['pandas', '🐼', 'mountain'],
];
const CAN = [['A dolphin', '🐬', 'swim fast', ['fly', 'run fast']], ['A bird', '🐦', 'fly', ['swim fast', 'play the piano']], ['A penguin', '🐧', 'swim', ['fly', 'sing well']], ['A kangaroo', '🦘', 'jump high', ['fly', 'swim fast']], ['A cheetah', '🐆', 'run fast', ['fly', 'swim fast']], ['A monkey', '🐒', 'climb trees', ['fly', 'swim fast']]];

export function start(ctx) {
  const items = shuffle(ANIMALS).slice(0, 7).map(([a, pic, home]) => {
    const wrong = shuffle(Object.keys(HOMES).filter(h => h !== home)).slice(0, 2);
    const lab = h => el('span', HOMES[h], ' ', `in the ${h}`.replace('in the the', 'in the'));
    return { prompt: el('div.fc-prompt', el('div.fc-pic', pic), el('div.fc-q', `Where do ${a} live?`)),
      options: [{ label: lab(home), ok: true }, ...wrong.map(w => ({ label: lab(w), ok: false }))], reveal: `${a[0].toUpperCase() + a.slice(1)} live in the ${home}.`.replace('the the', 'the') };
  });
  for (const [who, pic, can, no] of shuffle(CAN).slice(0, 3))
    items.push({ prompt: el('div.fc-prompt', el('div.fc-pic', pic), el('div.fc-q', `${who} can ___.`)), options: opts(can, no), reveal: `${who} can ${can}.` });
  runQuiz(ctx, { activity: 'animalhomes', skill: 'word', items: shuffle(items) });
}
