// Connections (from Mark's Connections game): find 4 groups of 4 words. Categories from the NH5/6 Picture Dictionary.
import { el, t, button, toast } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';

let DATA = null;
const COLORS = ['#f6d55c', '#7fd18b', '#7fb8f0', '#b892e8'];
export async function start(ctx) {
  const { root } = ctx;
  if (!DATA) DATA = (await (await fetch('data/connections.json')).json()).categories;
  const cats = [], used = new Set(), fams = new Set();
  for (const tier of [1, 2, 3, 4]) {
    const c = shuffle(DATA.filter(x => x.tier === Math.min(tier, ctx.S.player.grade === 6 ? 4 : 3) && !x.fam.some(f => fams.has(f)) && !cats.includes(x)))[0]
      || shuffle(DATA.filter(x => !x.fam.some(f => fams.has(f)) && !cats.includes(x)))[0];
    const words = shuffle(c.words.filter(w => !used.has(w))).slice(0, 4);
    words.forEach(w => used.add(w)); c.fam.forEach(f => fams.add(f));
    cats.push({ ...c, pick: words, color: COLORS[tier - 1] });
  }
  let tiles = shuffle(cats.flatMap(c => c.pick.map(w => ({ w, c }))));
  const found = [], sel = new Set();
  let attempts = 0, mistakes = 0;
  const start = Date.now();
  const draw = () => {
    root.replaceChildren(el('div.connections', el('h2', t('Make 4 groups of 4', '4つずつ 4グループに わけよう')),
      el('div.cn-found', found.map(c => el('div.cn-group', { style: { background: c.color } }, el('b', c.en), el('span.ja', c.ja), el('div', c.pick.join(', '))))),
      el('div.cn-grid', tiles.map(tile => el(`button.cn-tile${sel.has(tile) ? '.on' : ''}`, { onclick: () => { sel.has(tile) ? sel.delete(tile) : sel.size < 4 && sel.add(tile); sfx('tap'); draw(); } }, tile.w))),
      el('div.row', el('span.small', `Mistakes left: ${'●'.repeat(4 - mistakes)}${'○'.repeat(mistakes)}`),
        button('Shuffle', 'シャッフル', () => { tiles = shuffle(tiles); draw(); }, 'alt'), button('Submit', 'けってい', submit, 'big'))));
    root.querySelector('.btn.big').disabled = sel.size !== 4;
  };
  const submit = () => {
    attempts++;
    const arr = [...sel];
    const c = arr[0].c;
    if (arr.every(x => x.c === c)) {
      found.push(c); tiles = tiles.filter(x => !sel.has(x)); sel.clear(); sfx('good');
    } else {
      mistakes++; sfx('bad');
      const most = Math.max(...cats.map(k => arr.filter(x => x.c === k).length));
      if (most === 3) toast('One away!', 'あと 1つ！');
      sel.clear();
    }
    if (found.length === 4 || mistakes >= 4) {
      for (const k of cats) if (!found.includes(k)) found.push(k);
      tiles = []; draw();
      return setTimeout(() => ctx.finish({ activity: 'connections', seconds: Math.max(120, (Date.now() - start) / 1000), answered: attempts, correct: attempts - mistakes, guesses: 0, skill: 'word', xp: 4 - mistakes },
        { title: mistakes < 4 ? 'You found all the groups!' : 'Nice try!', titleJa: mistakes < 4 ? 'ぜんぶ みつけた！' : 'おしい！' }), 1800);
    }
    draw();
  };
  draw();
}
