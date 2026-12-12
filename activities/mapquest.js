// Map Quest (Wild Park; inspired by Mark's Hamanomachi): read the directions and tap the place you arrive at.
import { el, t } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle, pick } from '../js/util.js';

const PLACES = [['zoo', '🦁'], ['park', '🌳'], ['library', '📚'], ['museum', '🏛️'], ['hospital', '🏥'], ['station', '🚉'], ['police station', '🚓'], ['fire station', '🚒'], ['post office', '🏣'],
  ['bookstore', '📖'], ['restaurant', '🍴'], ['supermarket', '🛒'], ['castle', '🏯'], ['shrine', '⛩️'], ['aquarium', '🐠'], ['stadium', '🏟️'], ['convenience store', '🏪'], ['school', '🏫']];
const BW = 4, BH = 3, ROUNDS = 6;
const WORD = ['', 'one block', 'two blocks', 'three blocks'];

function makeRoute() {
  for (;;) {
    const n = 1 + Math.floor(Math.random() * 2), turn = pick(['right', 'left']), m = 1 + Math.floor(Math.random() * 2), side = pick(['right', 'left']);
    const sx = 2, sy = BH, y2 = sy - n, dx = turn === 'right' ? 1 : -1, x2 = sx + dx * m;
    if (x2 < 0 || x2 > BW || y2 < 0) continue;
    let bx, by;
    if (dx === 1) { bx = x2 - 1; by = side === 'right' ? y2 : y2 - 1; } else { bx = x2; by = side === 'right' ? y2 - 1 : y2; }
    if (bx < 0 || bx >= BW || by < 0 || by >= BH) continue;
    const text = [`Go straight for ${WORD[n]}.`, `Turn ${turn}.`, `Go straight for ${WORD[m]}.`, `You can see it on your ${side}.`];
    return { text, dest: [bx, by], path: [[sx, sy], [sx, y2], [x2, y2]] };
  }
}
export function start(ctx) {
  const { root, C } = ctx;
  let round = 0, correct = 0, guesses = 0;
  const start = Date.now();
  const next = () => {
    if (round >= ROUNDS) return ctx.finish({ activity: 'mapquest', seconds: (Date.now() - start) / 1000, answered: ROUNDS, correct, guesses, skill: 'ears', xp: correct });
    round++;
    const r = makeRoute();
    const places = shuffle(PLACES).slice(0, BW * BH);
    const destName = places[r.dest[1] * BW + r.dest[0]][0];
    const shown = Date.now();
    let answered = false;
    const map = el('div.mq-map', { style: { '--bw': BW, '--bh': BH } });
    places.forEach(([name, pic], k) => {
      const bx = k % BW, by = Math.floor(k / BW);
      map.append(el('button.mq-block', { style: { gridColumn: bx + 1, gridRow: by + 1 }, onclick: e => tap(bx, by, e.currentTarget) }, el('span', pic), el('small', name)));
    });
    map.append(el('div.mq-you', { style: { left: (2 / BW * 100) + '%', top: '100%' } }, '⬆️'));
    root.replaceChildren(el('div.mapquest', el('div.mq-side', el('h2', t(`Where is it? (${round}/${ROUNDS})`, 'どこに つく？')),
      el('ol.mq-dirs', r.text.map(s => el('li', s))), el('p.small', t('Start at the arrow, facing up. Tap the place.', 'やじるしから スタート（うえむき）。つく ばしょを タップ。'))), map));
    function tap(bx, by, btn) {
      if (answered) return; answered = true;
      const ok = bx === r.dest[0] && by === r.dest[1];
      if (Date.now() - shown < 1500) guesses++; else if (ok) correct++;
      sfx(ok ? 'good' : 'bad');
      btn.classList.add(ok ? 'right' : 'wrong');
      map.children[r.dest[1] * BW + r.dest[0]].classList.add('right');
      const pts = r.path.map(([x, y]) => `${x / BW * 100},${y / BH * 100}`).join(' ');
      map.append(el('div.mq-path', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#ff8a3d" stroke-width="2.4" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" style="stroke-width:6px"/></svg>` }));
      root.querySelector('.mq-side').append(el('p.fc-answer', `It's the ${destName}.`));
      setTimeout(next, ok ? 1500 : 2500);
    }
  };
  next();
}
