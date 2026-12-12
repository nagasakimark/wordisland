// Home: the pet, its needs, and care actions (Feed, Play, Bath, Talk). Also the Bag.
import * as core from '../core.js';
import { C } from '../core.js';
import { el, t, button, toast, modal, sayable, coinText } from '../ui.js';
import { renderPet, setMood } from '../petart.js';
import { NEEDS, MOOD_LINES } from '../pet.js';
import { speak } from '../speech.js';
import { sfx } from '../sfx.js';
import { pick } from '../util.js';
import { withArticle } from '../words-en.js';

const NEED_ICON = { full: '🍙', fun: '🎾', clean: '🫧' };
const needFace = v => v >= 70 ? '😄' : v >= 40 ? '🙂' : '😟';
const needWord = (k, v) => v >= 40 ? NEEDS[k].word[0] : NEEDS[k].lowWord;

export function homeScene(root, _a, { go, refresh }) {
  const S = core.S, p = core.pet();
  checkBirthday(p);
  let petDiv, bubble;
  const say = (forceMood) => {
    const m = forceMood || core.mood();
    setMood(petDiv, m);
    const [en, ja] = pick(MOOD_LINES[m]);
    bubble.replaceChildren(sayable(en), el('span.ja', ja));
    return en;
  };
  const draw = () => {
    petDiv = renderPet({ species: p.species, color: p.color, mood: core.mood(), size: 300 });
    petDiv.addEventListener('click', () => { sfx('pop'); petDiv.classList.remove('boing'); void petDiv.offsetWidth; petDiv.classList.add('boing'); speak(say()); });
    bubble = el('div.bubble.pet-bubble');
    const talks = core.talksLeft();
    root.replaceChildren(el('section.home',
      el('div.room', el('div.wall'), el('div.floor'), el('div.window'), el('div.rug'),
        el('div.pet-spot', bubble, petDiv)),
      el('aside.home-side',
        el('h1.pet-title', p.name, el('small', ` the ${C.species[p.species].name}`)),
        el('div.need-list', Object.keys(NEEDS).map(k => el('div.need-row',
          el('span.need-ic', NEED_ICON[k]), t(needWord(k, p.needs[k]), NEEDS[k].word[1]), el('span.need-face', needFace(p.needs[k])),
          el('span.need-bar', el('i', { style: { width: p.needs[k] + '%' } }))))),
        el('div.care',
          careBtn('🍙', 'Feed', 'ごはん', () => feedMenu(redraw)),
          careBtn('🎾', 'Play', 'あそぶ', () => playMenu(redraw)),
          careBtn('🛁', 'Bath', 'おふろ', () => { core.bath(); sfx('good'); redraw(); bubbles(); speak("I'm clean! Thank you!"); }),
          careBtn('💬', 'Talk', `おはなし（あと${talks}）`, () => talks ? go('play/pettalk') : toast("Let's talk again tomorrow!", 'またあした おはなししよう！'), talks ? '' : 'dim'),
          careBtn('🎒', 'Bag', 'かばん', () => go('bag')),
        )),
    ));
    say();
  };
  const redraw = () => { refresh(); draw(); };
  const bubbles = () => {
    const spot = root.querySelector('.pet-spot');
    for (let i = 0; i < 14; i++) spot.append(el('span.bath-bubble', { style: { left: 20 + Math.random() * 60 + '%', animationDelay: Math.random() * 0.8 + 's' } }));
  };
  draw();
}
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
