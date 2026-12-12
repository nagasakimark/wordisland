// The island: map and area screens. Each area is one screen with a few tappable spots.
import * as core from '../core.js';
import { C } from '../core.js';
import { el, t, button, toast, modal, rewardScreen, coinText, sayable } from '../ui.js';
import { sfx } from '../sfx.js';
import { speak } from '../speech.js';
import { dayKey, rng, shuffle } from '../util.js';
import { homeScene, bagScene } from './home.js';
import { settingsScene, albumScene } from './settings.js';
import { numberWords, withArticle } from '../words-en.js';

export const AREAS = {
  map:     { name: 'Island Map', ja: 'しまのちず' },
  home:    { name: 'Home', ja: 'おうち', icon: '🏠', x: 22, y: 58, open: true },
  town:    { name: 'Town Square', ja: 'ひろば', icon: '⛲', x: 45, y: 46, open: true },
  market:  { name: 'Market Street', ja: 'しょうてんがい', icon: '🛒', x: 64, y: 62, open: true },
  library: { name: 'Library', ja: 'としょかん', icon: '📚', x: 40, y: 24, open: true },
  games:   { name: 'Game Corner', ja: 'ゲームコーナー', icon: '🎮', x: 68, y: 33, open: true },
  cafe:    { name: 'Pet Café', ja: 'ペットカフェ', icon: '☕', x: 82, y: 50 },
  sports:  { name: 'Sports Park', ja: 'スポーツパーク', icon: '🏟️', x: 25, y: 33 },
  wild:    { name: 'Wild Park', ja: 'ワイルドパーク', icon: '🦒', x: 14, y: 78 },
  jobs:    { name: 'Job Centre', ja: 'おしごとセンター', icon: '💼', x: 50, y: 74 },
  sky:     { name: 'Sky Port', ja: 'スカイポート', icon: '✈️', x: 86, y: 22 },
  festival:{ name: 'Festival Field', ja: 'おまつりのはら', icon: '🎪', x: 80, y: 80 },
  settings:{ name: 'Settings', ja: 'せってい' },
  bag:     { name: 'Bag', ja: 'かばん' },
  album:   { name: 'Sticker Album', ja: 'シールちょう' },
  play:    { name: 'Activity', ja: 'アクティビティ' },
};

function spot(icon, en, ja, onclick, { soon = false, badge = '' } = {}) {
  return el(`button.spot${soon ? '.soon' : ''}`, { onclick: soon ? () => toast('Opening soon!', 'もうすぐオープン！') : () => { sfx('tap'); onclick(); } },
    el('span.spot-icon', icon), t(en, ja), soon ? el('span.soon-tag', 'Opening soon!') : null, badge ? el('span.badge', badge) : null);
}
function areaShell(root, cls, title, sub, spots) {
  root.append(el(`section.area.${cls}`, el('div.area-head', el('h1', t(title.en, title.ja)), sub ? el('p.lead', sub) : null), el('div.spots', spots)));
}

function mapScene(root, _a, { go }) {
  const pins = Object.entries(AREAS).filter(([, a]) => a.x !== undefined).map(([id, a]) =>
    el(`button.pin${a.open ? '' : '.locked'}`, {
      style: { left: a.x + '%', top: a.y + '%' },
      onclick: () => a.open ? (sfx('tap'), go(id)) : toast(`${a.name}: Opening soon!`, `${a.ja}：もうすぐオープン！`),
    }, el('span.pin-icon', a.open ? a.icon : '🚧'), t(a.name, a.ja), a.open ? null : el('span.soon-tag', 'Opening soon!')));
  root.append(el('section.map', el('div.island', el('div.sea-wave'), el('div.land'), el('div.land2'), ...pins)));
}

function townScene(root, _a, { go, refresh }) {
  const f = core.S.fountain;
  areaShell(root, 'town', { en: 'Town Square', ja: 'ひろば' }, t('Hello! How are you?', 'こんにちは！げんき？'), [
    spot('⛲', 'Wishing Fountain', 'ねがいのいずみ', () => fountain(refresh), { badge: f.banked ? String(f.banked) : '' }),
    spot('📋', 'Notice Board', 'けいじばん', null, { soon: true }),
    spot('📮', 'Post Office', 'ゆうびんきょく', null, { soon: true }),
    spot('🪧', 'Signpost', 'あんないばん', () => go('map')),
  ]);
}
function fountain(refresh) {
  const S = core.S;
  if (!S.fountain.banked) { modal([el('h2', t('Come back tomorrow for a new wish!', 'またあした ねがいごとをしにきてね！')), el('p', t('Wishes wait for you, up to 3.', 'ねがいごとは3つまで たまるよ。'))]); return; }
  const g = core.fountainWish();
  sfx('coins');
  const it = g.item && C.items[g.item];
  modal([el('div.big-emoji', it ? it.pic : '🪙'), el('h2', t(it ? `You got ${withArticle(g.item)}!` : `You got ${g.coins} coins!`, it ? `${it.ja}をもらった！` : `${g.coins}コインもらった！`)),
    S.fountain.banked ? el('p', t(`You have ${S.fountain.banked} more wish${S.fountain.banked > 1 ? 'es' : ''}.`, `あと${S.fountain.banked}かい ねがえるよ。`)) : null]);
  refresh();
}

function marketScene(root, args, ctx) {
  if (args[0] === 'food' || args[0] === 'toy') return shopScene(root, args[0], ctx);
  areaShell(root, 'market', { en: 'Market Street', ja: 'しょうてんがい' }, t('What would you like?', 'なにがほしい？'), [
    spot('🍎', 'Food Shop', 'たべもの や', () => ctx.go('market/food')),
    spot('🧸', 'Toy Shop', 'おもちゃ や', () => ctx.go('market/toy')),
    spot('🍚', 'Community Kitchen', 'みんなのキッチン', () => kitchen(ctx.refresh)),
    spot('👕', 'Clothes Shop', 'ふく や', null, { soon: true }),
    spot('🛋️', 'Furniture Shop', 'かぐ や', null, { soon: true }),
  ]);
}
function kitchen(refresh) {
  if (!core.kitchenOpen()) {
    modal([el('div.big-emoji', '🍚'), el('h2', t('The kitchen is for pets in need.', 'キッチンは コインが すくないときに つかえるよ。')),
      el('p', t(`Come here when you have less than ${C.economy.kitchenCoinLimit} coins.`, `${C.economy.kitchenCoinLimit}コインより すくないときに きてね。`))]);
    return;
  }
  if (core.kitchenTake()) { sfx('good'); toast('Here you are! Free rice.', 'はい、どうぞ！ごはんをもらった。'); refresh(); }
  else toast('Your bag is full.', 'かばんがいっぱいです。');
}

function todaysStock(shopId) {
  const shop = C.shops[shopId];
  const r = rng(dayKey() + shopId);
  return shuffle(shop.stock, r).slice(0, shop.daily).sort((a, b) => C.items[a].price - C.items[b].price);
}
function shopScene(root, shopId, { go, refresh }) {
  const S = core.S, shop = C.shops[shopId];
  S.seen = S.seen || {};
  const stock = todaysStock(shopId);
  for (const id of stock) S.seen[id] = 1;
  const order = shop.stock.filter(id => S.seen[id] && !stock.includes(id));
  const card = id => {
    const it = C.items[id];
    const owned = it.kind === 'toy' && S.bag[id];
    return el(`div.item-card${owned ? '.owned' : ''}`,
      el('div.item-pic', it.pic), sayable(it.name), el('span.ja.item-ja', it.ja),
      el('div.price', '🪙 ', coinText(it.price)),
      owned ? el('span.tag', 'You have it') :
        el('button.btn.buy', { disabled: S.coins < it.price, onclick: () => tryBuy(id) }, t('Buy', 'かう')));
  };
  const tryBuy = id => {
    const doBuy = () => {
      const r = core.buy(id);
      if (r.ok) { sfx('coins'); toast(`You bought ${withArticle(id)}!`, `${C.items[id].ja}をかった！`); refresh(); redraw(); }
      else toast(...({ coins: ['You need more coins.', 'コインがたりないよ。'], bag: ['Your bag is full.', 'かばんがいっぱいです。'], have: ['You have it.', 'もうもっているよ。'] }[r.why] || ['Oops', '']));
    };
    if (S.shopTalk[shopId] !== dayKey()) shopTalk(shopId, id, stock, () => { S.shopTalk[shopId] = dayKey(); doBuy(); });
    else doBuy();
  };
  const redraw = () => {
    root.replaceChildren(el('section.shop',
      el('div.area-head', el('button.back', { onclick: () => go('market') }, '‹ ', t('Market Street', 'しょうてんがい')),
        el('h1', t(shop.name, shop.ja)), el('p.lead', t(`${shop.keeper}: "Hello! What would you like?"`, 'いらっしゃいませ！'))),
      el('h3', t("Today's items", 'きょうの しなもの')),
      el('div.item-grid', stock.map(card)),
      order.length ? [el('h3', t('Order again', 'まえに見たもの を ちゅうもん')), el('div.item-grid.small', order.map(card))] : null));
  };
  redraw();
}

/** First purchase in each shop each day: a 3-line dialogue with prices. */
function shopTalk(shopId, itemId, stock, onDone) {
  const shop = C.shops[shopId], it = C.items[itemId];
  const started = Date.now();
  let answered = 0, correct = 0, guesses = 0, step = 0, shown = Date.now(), wrongThisStep = false;
  const others = shuffle(stock.filter(x => x !== itemId)).slice(0, 2);
  const priceWords = numberWords(it.price);
  const prices = shuffle([it.price, ...shuffle([it.price + 10, Math.max(1, it.price - 5), it.price * 2, it.price + 5].filter(p => p !== it.price)).slice(0, 2)]);
  const steps = [
    { keeper: 'Hello! What would you like?', ja: 'いらっしゃいませ！なにに しますか？', options: shuffle([itemId, ...others]).map(x => ({ text: `I'd like ${withArticle(x)}, please.`, ok: x === itemId })) },
    { keeper: `OK! That's ${priceWords} coins.`, ja: 'いくら？ すうじを えらんでね。', options: prices.map(p => ({ text: String(p), ok: p === it.price, num: true })) },
    { keeper: 'Here you are.', ja: 'はい、どうぞ。 なんて こたえる？', options: shuffle([{ text: 'Thank you!', ok: true }, { text: "I'm hungry.", ok: false }, { text: 'Good night.', ok: false }]) },
  ];
  const body = el('div.talk');
  const m = modal(body, { closable: true });
  const draw = () => {
    const s = steps[step];
    shown = Date.now(); wrongThisStep = false;
    speak(s.keeper);
    body.replaceChildren(
      el('div.bubble.keeper', el('b', shop.keeper + ': '), sayable(s.keeper), el('span.ja', s.ja)),
      el('div.choices', s.options.map(o => el(`button.choice${o.num ? '.num' : ''}`, { onclick: e => choose(o, e.currentTarget) }, o.text))),
      el('p.small', t(`Step ${step + 1} of 3`, '')));
  };
  const choose = (o, btn) => {
    if (!wrongThisStep) { answered++; if (Date.now() - shown < C.economy.guessMs) guesses++; }
    if (o.ok) {
      if (!wrongThisStep) correct++;
      sfx('good'); if (!o.num) speak(o.text);
      step++;
      if (step >= steps.length) {
        m.close();
        const pay = core.finishActivity({ activity: 'shoptalk', seconds: (Date.now() - started) / 1000, answered, correct, guesses, skill: 'sentences' });
        onDone();
        if (pay.coins) setTimeout(() => toast(`Shop talk bonus: +${pay.coins} coins`, 'かいもの英語ボーナス'), 900);
      } else draw();
    } else { wrongThisStep = true; sfx('bad'); btn.classList.add('wrong'); btn.disabled = true; }
  };
  draw();
}

function libraryScene(root, _a, { go }) {
  const mastered = Object.keys(core.S.stickers).length;
  areaShell(root, 'library', { en: 'Library', ja: 'としょかん' }, t("Let's study words!", 'ことばを べんきょうしよう！'), [
    spot('🃏', 'Flashcards', 'フラッシュカード', () => go('play/flashcards')),
    spot('📒', 'Sticker Album', 'シールちょう', () => go('album'), { badge: mastered ? String(mastered) : '' }),
    spot('📖', 'Story Corner', 'おはなしコーナー', null, { soon: true }),
    spot('🎧', 'Listening Booth', 'リスニングブース', null, { soon: true }),
    spot('🐸', 'Phonics Pond', 'フォニックスいけ', null, { soon: true }),
  ]);
}

function gamesScene(root, _a, { go }) {
  const daily = core.S.games.wordle.daily[dayKey()];
  areaShell(root, 'games', { en: 'Game Corner', ja: 'ゲームコーナー' }, t("Let's play!", 'あそぼう！'), [
    spot('🟩', 'Wordle', 'ワードル', () => go('play/wordle'), { badge: daily && daily.done ? '✓' : '' }),
    spot('🧱', 'Word Push', 'ことばブロック', () => go('play/wordpush')),
    spot('⌨️', 'Typing Master', 'タイピング', null, { soon: true }),
    spot('✏️', 'Doodle Time', 'おえかき', null, { soon: true }),
    spot('🔗', 'Connections', 'コネクション', null, { soon: true }),
  ]);
}

export const ACTIVITY_NAMES = { flashcards: { name: 'Flashcards', ja: 'フラッシュカード' }, wordle: { name: 'Wordle', ja: 'ワードル' }, wordpush: { name: 'Word Push', ja: 'ことばブロック' }, pettalk: { name: 'Pet Talk', ja: 'ペットとおはなし' } };
const ACTIVITY_HOME = { flashcards: 'library', wordle: 'games', wordpush: 'games', pettalk: 'home' };

async function playScene(root, args, { go, refresh }) {
  const id = args[0];
  const home = ACTIVITY_HOME[id] || 'map';
  let mod;
  try { mod = await import(`../../activities/${id}.js`); } catch (e) { console.error(e); go(home); return; }
  const ctx = {
    root, core, C, S: core.S, speak, words: core.studyWords(), unitIds: core.studyUnitIds(),
    exit: () => go(home),
    /** Pay through the core and show the reward screen. */
    finish(result, { title = 'Great job!', titleJa = 'よくできました！', lines = [] } = {}) {
      const pay = core.finishActivity(result);
      refresh();
      rewardScreen(root, { title, titleJa, pay, lines, again: mod.noReplay ? null : () => { root.replaceChildren(); mod.start(ctx); }, back: () => go(home) });
      return pay;
    },
  };
  root.append(el('div.activity-top', el('button.back', { onclick: () => go(home) }, '‹ ', t(AREAS[home].name, AREAS[home].ja))));
  const box = el('div.activity');
  root.append(box);
  ctx.root = box;
  mod.start(ctx);
}

export const scenes = { map: mapScene, home: homeScene, town: townScene, market: marketScene, library: libraryScene, games: gamesScene,
  play: playScene, bag: bagScene, settings: settingsScene, album: albumScene };
