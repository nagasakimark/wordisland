// Home: the pet, its needs, and care actions (Feed, Play, Bath, Talk). Also the Bag.
import * as core from '../core.js';
import { C } from '../core.js';
import { el, t, button, toast, modal, sayable, coinText } from '../ui.js';
import { renderPet, setMood } from '../petart.js';
import { NEEDS, MOOD_LINES } from '../pet.js';
import { speak } from '../speech.js';
import { sfx } from '../sfx.js';
import { pick } from '../util.js';
import { SKILLS, stars, petLevel } from '../progress.js';
import { withArticle } from '../words-en.js';

const NEED_ICON = { full: '🍙', fun: '🎾', clean: '🫧' };
const needFace = v => v >= 70 ? '😄' : v >= 40 ? '🙂' : '😟';
const needWord = (k, v) => v >= 40 ? NEEDS[k].word[0] : NEEDS[k].lowWord;

export const COLS = 8, ROWS = 6, WALL_ROWS = 4;
/** Draw a room (walls, floor, placed furniture). Used by Home and by "Where is it?". */
export function roomView(rm, { onCell, onItem, grid = false } = {}) {
  const wall = C.items[rm.wall]?.css || C.items['peach wallpaper'].css;
  const floor = C.items[rm.floor]?.css || C.items['wood floor'].css;
  const box = el('div.room', el('div.wall', { style: { background: wall } }), el('div.floor', { style: { background: floor } }));
  rm.items.forEach((p, i) => {
    const it = C.items[p.id]; if (!it) return;
    box.append(el(`div.furni${onItem ? '.editable' : ''}`, { style: { left: p.x / COLS * 100 + '%', top: p.y / ROWS * 100 + '%', width: (it.w || 1) / COLS * 100 + '%', height: 100 / ROWS + '%' },
      title: it.name, onclick: onItem ? () => onItem(i, p) : null }, it.art ? el('img', { src: it.art, alt: it.name }) : it.pic));
  });
  if (grid) for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    box.append(el(`button.cell${y >= WALL_ROWS ? '.fl' : ''}`, { style: { left: x / COLS * 100 + '%', top: y / ROWS * 100 + '%', width: 100 / COLS + '%', height: 100 / ROWS + '%' }, onclick: () => onCell(x, y) }));
  return box;
}
export function canPlace(rm, it, x, y, ignore = -1) {
  const w = it.w || 1;
  if (x + w > COLS) return false;
  if (it.place === 'wall' ? y >= WALL_ROWS : y < WALL_ROWS - 1) return false;
  return !rm.items.some((p, i) => i !== ignore && p.y === y && x < p.x + (C.items[p.id]?.w || 1) && p.x < x + w);
}

export function homeScene(root, args, { go, refresh }) {
  const S = core.S;
  if (args[0] === 'decorate') return decorateScene(root, { go, refresh });
  const p = core.pet();
  checkBirthday(p);
  if (S.trips.current && core.tripBack()) setTimeout(() => toast(`${S.pets[S.trips.current.pet]?.name} is back! Go to the Sky Port.`, 'たびから かえってきたよ！スカイポートへ'), 400);
  const away = core.petAway();
  let petDiv, bubble;
  const say = (forceMood) => {
    const m = forceMood || core.mood();
    setMood(petDiv, m);
    const [en, ja] = pick(MOOD_LINES[m]);
    bubble.replaceChildren(sayable(en), el('span.ja', ja));
    return en;
  };
  const draw = () => {
    petDiv = renderPet({ species: p.species, color: p.color, mood: core.mood(), size: 280, wear: p.wear });
    petDiv.addEventListener('click', () => { sfx('pop'); petDiv.classList.remove('boing'); void petDiv.offsetWidth; petDiv.classList.add('boing'); speak(say()); });
    bubble = el('div.bubble.pet-bubble');
    const talks = core.talksLeft();
    const roomIds = Object.keys(S.rooms.list);
    const level = petLevel(p);
    const roomBox = roomView(core.room());
    roomBox.append(el('div.rug'), away ? el('div.pet-spot', el('div.bubble', t(`${p.name} is in ${S.trips.current.country}! ✈️`, 'りょこうちゅう'), el('small', 'Back soon!'))) : el('div.pet-spot', bubble, petDiv));
    if (roomIds.length > 1) roomBox.append(el('div.room-tabs', roomIds.map(id => el(`button.chip.small${S.rooms.active === id ? '.on' : ''}`, { onclick: () => { S.rooms.active = id; core.save(); draw(); } }, S.rooms.list[id].name))));
    if (S.pets.length > 1 || core.petSlots() > S.pets.length) roomBox.append(el('div.pet-tabs',
      S.pets.map((q, i) => el(`button.pet-tab${i === S.activePet ? '.on' : ''}`, { onclick: () => { core.switchPet(i); refresh(); draw(); }, title: q.name },
        renderPet({ species: q.species, color: q.color, mood: 'happy', size: 44, still: true }), el('span', q.name))),
      core.petSlots() > S.pets.length ? el('button.pet-tab.add', { onclick: () => go('adopt') }, el('span.plus', '+'), t('Adopt', 'むかえる')) : null));
    root.replaceChildren(el('section.home', roomBox,
      el('aside.home-side',
        el('h1.pet-title', p.name, el('small', ` the ${C.species[p.species].name}`)),
        el('button.level-chip', { onclick: () => go('card') }, t(`Level ${level}`, `レベル ${level}`), el('span', Object.keys(SKILLS).map(k => `${SKILLS[k].icon}${stars(p.xp?.[k])}`).join(' '))),
        el('div.need-list', Object.keys(NEEDS).map(k => el('div.need-row',
          el('span.need-ic', NEED_ICON[k]), t(needWord(k, p.needs[k]), NEEDS[k].word[1]), el('span.need-face', needFace(p.needs[k])),
          el('span.need-bar', el('i', { style: { width: p.needs[k] + '%' } }))))),
        el('div.care',
          careBtn('🍙', 'Feed', 'ごはん', () => feedMenu(redraw)),
          careBtn('🎾', 'Play', 'あそぶ', () => playMenu(redraw)),
          careBtn('🛁', 'Bath', 'おふろ', () => { core.bath(); sfx('good'); redraw(); bubbles(); speak("I'm clean! Thank you!"); }),
          careBtn('💬', 'Talk', `おはなし（あと${talks}）`, () => talks ? go('play/pettalk') : toast("Let's talk again tomorrow!", 'またあした おはなししよう！'), talks ? '' : 'dim'),
          careBtn('👕', 'Wardrobe', 'きがえ', () => go('wardrobe')),
          careBtn('🛋️', 'Decorate', 'もようがえ', () => go('home/decorate')),
          careBtn('🪪', 'Pet Card', 'ペットカード', () => go('card')),
          careBtn('🔎', 'Where is it?', 'どこ？', () => go('play/whereis')),
          careBtn('🎒', 'Bag', 'かばん', () => go('bag')),
        )),
    ));
    if (!away) say();
  };
  const redraw = () => { refresh(); draw(); };
  const bubbles = () => {
    const spot = root.querySelector('.pet-spot');
    for (let i = 0; i < 14; i++) spot.append(el('span.bath-bubble', { style: { left: 20 + Math.random() * 60 + '%', animationDelay: Math.random() * 0.8 + 's' } }));
  };
  draw();
}

function decorateScene(root, { go }) {
  const S = core.S;
  let chosen = null, moving = -1;
  const draw = () => {
    const rm = core.room();
    const box = roomView(rm, {
      grid: !!chosen || moving >= 0,
      onItem: (i, p) => { if (chosen) return; moving = i; draw(); },
      onCell: (x, y) => {
        if (moving >= 0) {
          const p = rm.items[moving];
          if (canPlace(rm, C.items[p.id], x, y, moving)) { p.x = x; p.y = y; core.save(); sfx('pop'); } else { sfx('bad'); toast(placeHint(C.items[p.id]), ''); }
          moving = -1; draw(); return;
        }
        const it = C.items[chosen];
        if (!canPlace(rm, it, x, y)) { sfx('bad'); toast(placeHint(it), it.place === 'wall' ? 'かべに おいてね' : 'ゆかに おいてね'); return; }
        core.placeItem(chosen, x, y); sfx('pop');
        if (!S.closet[chosen]) chosen = null;
        draw();
      },
    });
    const ids = Object.keys(S.closet).filter(id => ['furniture', 'wallpaper', 'flooring'].includes(C.items[id]?.kind));
    const covers = Object.keys(C.items).filter(id => ['wallpaper', 'flooring'].includes(C.items[id].kind) && C.items[id].price === 0 && !C.items[id].reward);
    root.replaceChildren(el('section.home.decorating', box,
      el('aside.home-side',
        el('h2', t('Decorate', 'もようがえ')),
        el('p.small', moving >= 0 ? t('Tap a square to move it there.', 'うごかす ばしょを タップ') :
          chosen ? t(`Tap a square to put the ${C.items[chosen].name} there.`, 'おく ばしょを タップしてね') : t('Choose something to put in your room. Tap things in the room to move them.', 'へやに おく ものを えらんでね')),
        moving >= 0 ? el('div.row', button('Put it away', 'しまう', () => { core.pickUp(moving); moving = -1; draw(); }, 'alt'), button('Cancel', 'やめる', () => { moving = -1; draw(); }, 'alt')) : null,
        el('div.palette', [...ids, ...covers.filter(c => !ids.includes(c))].map(id => {
          const it = C.items[id];
          const isCover = it.kind !== 'furniture';
          return el(`button.pal${chosen === id ? '.on' : ''}`, { title: it.name, onclick: () => {
            if (isCover) { core.setCover(id); sfx('pop'); draw(); return; }
            chosen = chosen === id ? null : id; moving = -1; draw();
          } }, isCover ? el('span.swatchbox', { style: { background: it.css } }) : el('span.pal-pic', it.pic), el('small', it.name), S.closet[id] > 1 ? el('span.count', '×' + S.closet[id]) : null);
        })),
        ids.length ? null : el('p.small', t('Buy furniture at the Furniture Shop on Market Street.', 'かぐは しょうてんがいの かぐやで かえるよ。')),
        button('Done', 'おわり', () => go('home'), 'big'))));
  };
  draw();
}
const placeHint = it => it.place === 'wall' ? `The ${it.name} goes on the wall.` : `The ${it.name} goes on the floor.`;

function careBtn(icon, en, ja, fn, cls = '') { return el(`button.care-btn${cls ? '.' + cls : ''}`, { onclick: () => { sfx('tap'); fn(); } }, el('span.care-ic', icon), t(en, ja)); }

function itemPicker(kind, title, onPick) {
  const S = core.S;
  const ids = Object.keys(S.bag).filter(id => C.items[id]?.kind === kind);
  if (!ids.length) {
    modal([el('h2', t(kind === 'food' ? 'You have no food.' : 'You have no toys.', kind === 'food' ? 'たべものが ないよ。' : 'おもちゃが ないよ。')),
      el('p', t('Go to Market Street!', 'しょうてんがいへ いこう！')),
      el('div.row', button('Market Street', 'しょうてんがい', () => { document.querySelector('.modal-back')?.remove(); location.hash = '#/market'; }, 'big'))]);
    return;
  }
  const m = modal([el('h2', title), el('div.item-grid.small', ids.map(id => {
    const it = C.items[id];
    return el('button.item-card.pickable', { onclick: () => { m.close(); onPick(id); } },
      el('div.item-pic', it.pic), el('b', it.name), el('span.ja.item-ja', it.ja), S.bag[id] > 1 ? el('span.count', '×' + S.bag[id]) : null);
  }))]);
}
function feedMenu(after) {
  itemPicker('food', t('What do you want to eat?', 'なにを たべる？'), id => {
    core.feed(id); sfx('good');
    speak(`Yummy! Thank you for the ${C.items[id].name}!`);
    toast(`Yummy! Thank you for the ${C.items[id].name}!`, 'おいしい！ありがとう！');
    after();
  });
}
function playMenu(after) {
  itemPicker('toy', t("Let's play!", 'あそぼう！'), id => {
    const fun = core.play(id); sfx('good');
    const line = fun < C.items[id].fun ? `This ${C.items[id].name} again? Let's try a new toy!` : `I like this ${C.items[id].name}!`;
    speak(line); toast(line, fun < C.items[id].fun ? 'ほかの おもちゃでも あそびたいな' : 'たのしい！');
    after();
  });
}

function checkBirthday(p) {
  const now = new Date(), S = core.S;
  if (!p.birthday || now.getMonth() + 1 !== p.birthday.m || now.getDate() !== p.birthday.d) return;
  if (p.partyYear === now.getFullYear()) return;
  p.partyYear = now.getFullYear();
  S.coins += 100; core.addItem('cake', 1, true); core.excite(8000); core.save();
  sfx('coins');
  setTimeout(() => modal([el('div.big-emoji', '🎂'), el('h2', t(`Happy birthday, ${p.name}!`, `${p.name}、おたんじょうび おめでとう！`)),
    el('p', t('Here is a cake and 100 coins. This is for you!', 'ケーキと100コインのプレゼント！'))]), 300);
}

export function bagScene(root, _a, { go, refresh }) {
  const S = core.S;
  const draw = () => {
    const ids = Object.keys(S.bag).sort((a, b) => (C.items[a].kind > C.items[b].kind ? 1 : -1));
    root.replaceChildren(el('section.bag',
      el('div.area-head', el('button.back', { onclick: () => go('home') }, '‹ ', t('Home', 'おうち')),
        el('h1', t('My Bag', 'かばん')), el('p.lead', t(`${core.bagCount()} / ${C.economy.bagSize} items`, ''))),
      ids.length ? el('div.item-grid', ids.map(id => {
        const it = C.items[id];
        return el('div.item-card', el('div.item-pic', it.pic), sayable(it.name), el('span.ja.item-ja', it.ja),
          S.bag[id] > 1 ? el('span.count', '×' + S.bag[id]) : null,
          el('div.row.tight',
            it.kind === 'food' ? el('button.btn', { onclick: () => { core.feed(id); sfx('good'); toast(`Yummy! Thank you for the ${it.name}!`, 'おいしい！ありがとう！'); refresh(); draw(); } }, t('Feed', 'たべさせる')) : null,
            it.kind === 'toy' ? el('button.btn', { onclick: () => { core.play(id); sfx('good'); toast("Let's play!", 'あそぼう！'); refresh(); draw(); } }, t('Play', 'あそぶ')) : null,
            it.price ? el('button.btn.alt', { onclick: () => {
              if (!confirmSell(it)) return;
              const back = core.sell(id); sfx('coins'); toast(`Sold! +${back} coins`, `うった！ +${back}`); refresh(); draw();
            } }, t(`Sell ${coinText(Math.floor(it.price * C.economy.sellBackRate))}`, 'うる')) : null));
      })) : el('p.empty', t('Your bag is empty. Go to Market Street!', 'かばんは からっぽ。しょうてんがいへ いこう！'))));
  };
  draw();
}
let sellArmed = null;
function confirmSell(it) {
  if (sellArmed === it.name) { sellArmed = null; return true; }
  sellArmed = it.name;
  toast(`Tap Sell again to sell ${withArticle(it.name)}.`, 'もういちど おすと うります。');
  setTimeout(() => { if (sellArmed === it.name) sellArmed = null; }, 3000);
  return false;
}
