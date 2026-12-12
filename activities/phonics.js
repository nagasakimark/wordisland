// Phonics Pond (inspired by Mark's Megane Hop): which word starts with this sound? Help the frog hop across.
import { el, t } from '../js/ui.js';
import { shuffle, pick } from '../js/util.js';
import { runQuiz, opts } from './_quiz.js';

const SOUNDS = [
  ['sh', 'シュ'], ['ch', 'チ'], ['th', 'ス（した）'], ['wh', 'ウ'], ['b', 'ブ'], ['d', 'ド'], ['f', 'フ'], ['g', 'グ'], ['h', 'ハ'], ['j', 'ジ'], ['k', 'ク'], ['l', 'ル'], ['m', 'ム'],
  ['n', 'ヌ'], ['p', 'プ'], ['r', 'ル（まく）'], ['s', 'ス'], ['t', 'トゥ'], ['v', 'ヴ'], ['w', 'ウ'], ['y', 'イ'], ['z', 'ズ'], ['c', 'ク'],
];
const starts = (w, s) => w.startsWith(s) && !(s.length === 1 && ['sh', 'ch', 'th', 'wh'].some(d => d[0] === s && w.startsWith(d)));

export function start(ctx) {
  const words = ctx.words.filter(w => /^[a-z]+$/.test(w.id) && w.id.length >= 3);
  const usable = SOUNDS.filter(([s]) => words.filter(w => starts(w.id, s)).length >= 1);
  const items = [];
  for (let k = 0; k < 10; k++) {
    const [s, kana] = pick(usable);
    const right = pick(words.filter(w => starts(w.id, s)));
    const wrong = shuffle(words.filter(w => !w.id.startsWith(s[0]))).slice(0, 2);
    const pads = el('div.pond', Array.from({ length: 10 }, (_, j) => el(`span.pad${j < k ? '.done' : j === k ? '.frog' : ''}`, j === k ? '🐸' : j < k ? '🪷' : '🍃')));
    items.push({
      prompt: el('div.fc-prompt', pads, el('div.sound-card', el('b', s), el('span.ja', `「${kana}」の おと`)), el('p.small', t(`Which word starts with "${s}"?`, `「${s}」で はじまる ことばは？`))),
      options: opts(el('span', right.pic || '', ' ', right.t), wrong.map(w => el('span', w.pic || '', ' ', w.t))), reveal: el('span', el('b', right.t.slice(0, s.length)), right.t.slice(s.length)),
    });
  }
  runQuiz(ctx, { activity: 'phonics', skill: 'letters', items, title: c => c >= 8 ? 'The frog got across!' : `${c} hops!`, titleJa: c => c >= 8 ? 'カエルが わたれた！' : `${c}かい ジャンプ！` });
}
