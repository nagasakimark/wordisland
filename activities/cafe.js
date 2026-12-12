// Pet Café (inspired by Mark's Tomachi Chef): customer pets order. Put their order on the tray, then tell them the price.
import { el, t, button, sayable } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle, pick } from '../js/util.js';
import { renderPet } from '../js/petart.js';
import { CAFE_MENU, cafePrice } from '../js/scenes/world.js';
import { numberWords, withArticle } from '../js/words-en.js';

const CUSTOMERS = 5;
export function start(ctx) {
  const { root, C, core } = ctx;
  const species = Object.keys(C.species), colors = Object.keys(C.colors).filter(c => !C.colors[c].special);
  const menu = CAFE_MENU.filter(id => C.items[id]);
  let n = 0, answered = 0, correct = 0, guesses = 0;
  const start = Date.now();
  const next = () => {
    if (n >= CUSTOMERS) {
      core.bump('served', CUSTOMERS);
      return ctx.finish({ activity: 'cafe', seconds: (Date.now() - start) / 1000, answered, correct, guesses, skill: 'ears', xp: correct },
        { title: `You served ${CUSTOMERS} customers!`, titleJa: `${CUSTOMERS}にんに だしたよ！` });
    }
    n++;
    const order = shuffle(menu).slice(0, n > 2 ? 2 : 1);
    const line = `I'd like ${order.map(withArticle).join(' and ')}, please.`;
    const tray = [];
    let wrongTray = false, shown = Date.now();
    const sp = pick(species), col = pick(colors);
    const trayEl = el('div.tray');
    const draw = () => {
      trayEl.replaceChildren(...(tray.length ? tray.map((id, k) => el('button.tray-item', { onclick: () => { tray.splice(k, 1); draw(); } }, C.items[id].pic)) : [el('span.small', t('Tap food to put it on the tray', 'たべものを タップして トレイへ'))]));
    };
    root.replaceChildren(el('div.cafe',
      el('div.cafe-customer', renderPet({ species: sp, color: col, mood: 'happy', size: 150 }), el('div.bubble', sayable(line)), el('p.small', `Customer ${n} / ${CUSTOMERS}`)),
      el('div.cafe-right', el('div.menu-grid', menu.map(id => el('button.menu-item', { onclick: () => { if (tray.length < 4) { tray.push(id); sfx('pop'); draw(); } } }, el('span', C.items[id].pic), el('small', id)))),
        trayEl, el('div.row', button('Here you are!', 'はい、どうぞ！', serve, 'big')))));
    draw();
    function serve() {
      const ok = tray.length === order.length && order.every(o => tray.filter(x => x === o).length === order.filter(x => x === o).length);
      if (!ok) { sfx('bad'); wrongTray = true; trayEl.classList.remove('shake'); void trayEl.offsetWidth; trayEl.classList.add('shake'); return; }
      answered++; if (!wrongTray) { if (Date.now() - shown < 1500) guesses++; else correct++; }
      sfx('good');
      price(order, sp, col);
    }
  };
  function price(order, sp, col) {
    const total = order.reduce((s, id) => s + cafePrice(id), 0);
    const options = shuffle([total, total + 100, Math.max(100, total - 100)]);
    let wrong = false; const shown = Date.now();
    root.replaceChildren(el('div.cafe.center', renderPet({ species: sp, color: col, mood: 'excited', size: 140 }),
      el('div.bubble', sayable('Thank you! How much is it?')),
      el('div.choices.c1', options.map(v => el('button.choice', { onclick: e => {
        if (v === total) {
          answered++; if (!wrong) { if (Date.now() - shown < 900) guesses++; else correct++; }
          sfx('coins'); setTimeout(next, 500);
        } else { wrong = true; sfx('bad'); e.currentTarget.classList.add('wrong'); e.currentTarget.disabled = true; }
      } }, `It's ${numberWords(v)} yen.`))),
      el('p.small', order.map(id => `${id}: ${cafePrice(id)} yen`).join(' + '))));
  }
  next();
}
