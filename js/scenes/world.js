// The island: map, area screens, shops, Town Square features, Sky Port and Festival Field.
import * as core from '../core.js';
import { C } from '../core.js';
import { el, t, button, toast, modal, rewardScreen, coinText, sayable } from '../ui.js';
import { sfx } from '../sfx.js';
import { speak, canSpeak } from '../speech.js';
import { dayKey, rng, shuffle, pick } from '../util.js';
import { homeScene, bagScene } from './home.js';
import { settingsScene, albumScene } from './settings.js';
import { wardrobeScene, cardScene, badgesScene, memoryScene } from './pet.js';
import { numberWords, withArticle } from '../words-en.js';
import { refreshNotice, taskInfo, MEDAL_ICON } from '../progress.js';

export const AREAS = {
  map:     { name: 'Island Map', ja: 'しまのちず' },
  home:    { name: 'Home', ja: 'おうち', icon: '🏠', x: 22, y: 58 },
  town:    { name: 'Town Square', ja: 'ひろば', icon: '⛲', x: 45, y: 46 },
  market:  { name: 'Market Street', ja: 'しょうてんがい', icon: '🛒', x: 64, y: 62 },
  library: { name: 'Library', ja: 'としょかん', icon: '📚', x: 40, y: 24 },
  games:   { name: 'Game Corner', ja: 'ゲームコーナー', icon: '🎮', x: 68, y: 33 },
  cafe:    { name: 'Pet Café', ja: 'ペットカフェ', icon: '☕', x: 84, y: 50 },
  sports:  { name: 'Sports Park', ja: 'スポーツパーク', icon: '🏟️', x: 24, y: 33 },
  wild:    { name: 'Wild Park', ja: 'ワイルドパーク', icon: '🦒', x: 15, y: 78 },
  jobs:    { name: 'Job Centre', ja: 'おしごとセンター', icon: '💼', x: 46, y: 76 },
  sky:     { name: 'Sky Port', ja: 'スカイポート', icon: '✈️', x: 86, y: 22 },
  festival:{ name: 'Festival Field', ja: 'おまつりのはら', icon: '🎪', x: 79, y: 80 },
  settings:{ name: 'Settings', ja: 'せってい' },
  bag:     { name: 'Bag', ja: 'かばん' },
  album:   { name: 'Sticker Album', ja: 'シールちょう' },
  wardrobe:{ name: 'Wardrobe', ja: 'きがえ' },
  card:    { name: 'Pet Card', ja: 'ペットカード' },
  badges:  { name: 'Badges', ja: 'バッジ' },
  memory:  { name: 'Memory Book', ja: 'おもいでブック' },
  adopt:   { name: 'Adopt', ja: 'ペットをむかえる' },
  play:    { name: 'Activity', ja: 'アクティビティ' },
};

// Every activity: its name, the area it lives in, and an optional check that it can run.
export const ACTIVITIES = {
  flashcards:  { name: 'Flashcards', ja: 'フラッシュカード', home: 'library', icon: '🃏' },
  stories:     { name: 'Story Corner', ja: 'おはなしコーナー', home: 'library', icon: '📖' },
  listening:   { name: 'Listening Booth', ja: 'リスニングブース', home: 'library', icon: '🎧', needs: () => canSpeak(), soonWhy: 'needs recorded audio' },
  phonics:     { name: 'Phonics Pond', ja: 'フォニックスいけ', home: 'library', icon: '🐸' },
  wordle:      { name: 'Wordle', ja: 'ワードル', home: 'games', icon: '🟩' },
  wordpush:    { name: 'Word Push', ja: 'ことばブロック', home: 'games', icon: '🧱' },
  typing:      { name: 'Typing', ja: 'タイピング', home: 'games', icon: '⌨️' },
  connections: { name: 'Connections', ja: 'コネクション', home: 'games', icon: '🔗' },
  doodle:      { name: 'Doodle Time', ja: 'おえかき', home: 'games', icon: '✏️' },
  pettalk:     { name: 'Pet Talk', ja: 'ペットとおはなし', home: 'home', icon: '💬' },
  whereis:     { name: 'Where is it?', ja: 'どこにある？', home: 'home', icon: '🔎' },
  myday:       { name: 'My Day', ja: 'マイデイ', home: 'town', icon: '⏰' },
  cafe:        { name: 'Pet Café', ja: 'ペットカフェ', home: 'cafe', icon: '☕' },
  arena:       { name: 'Quiz Arena', ja: 'クイズアリーナ', home: 'sports', icon: '🥊' },
  race:        { name: 'Peiron Race', ja: 'ペーロンレース', home: 'sports', icon: '🚣' },
  mapquest:    { name: 'Map Quest', ja: 'マップクエスト', home: 'wild', icon: '🗺️' },
  animalhomes: { name: 'Animal Homes', ja: 'どうぶつの すみか', home: 'wild', icon: '🦁' },
  job:         { name: 'Part-time Job', ja: 'アルバイト', home: 'jobs', icon: '💼' },
  witchsoup:   { name: "Witch's Soup", ja: 'まじょのスープ', home: 'festival', icon: '🧙' },
};
export const ACTIVITY_NAMES = ACTIVITIES;

function spot(icon, en, ja, onclick, { soon = false, badge = '', why = '' } = {}) {
  return el(`button.spot${soon ? '.soon' : ''}`, { onclick: soon ? () => toast(why ? `Opening soon (${why})` : 'Opening soon!', 'もうすぐオープン！') : () => { sfx('tap'); onclick(); } },
    el('span.spot-icon', icon), t(en, ja), soon ? el('span.soon-tag', 'Opening soon!') : null, badge ? el('span.badge', badge) : null);
}
function actSpot(id, go, arg = '', extraBadge = '') {
  const a = ACTIVITIES[id];
  const ok = !a.needs || a.needs();
  const medal = core.S.medals[id];
  return spot(a.icon, a.name, a.ja, () => go(`play/${id}${arg ? '/' + arg : ''}`), { soon: !ok, why: a.soonWhy, badge: extraBadge || (medal ? MEDAL_ICON[medal] : '') });
}
function areaShell(root, cls, title, sub, spots, extra = null) {
  root.append(el(`section.area.${cls}`, el('div.area-head', el('h1', t(title.en, title.ja)), sub ? el('p.lead', sub) : null), extra, el('div.spots', spots)));
}

// ---------------- map ----------------
function mapScene(root, _a, { go }) {
  const ev = core.currentEvent();
  const pins = Object.entries(AREAS).filter(([, a]) => a.x !== undefined).map(([id, a]) => {
    const open = core.areaOpen(id);
    return el(`button.pin${open ? '' : '.locked'}`, {
      style: { left: a.x + '%', top: a.y + '%' },
      onclick: () => open ? (sfx('tap'), go(id)) : toast(`${a.name}: Opening soon!`, `${a.ja}：じゅぎょうで ならったら オープン！`),
    }, el('span.pin-icon', open ? (id === 'festival' && ev ? ev.icon : a.icon) : '🚧'), t(a.name, a.ja), open ? null : el('span.soon-tag', 'Opening soon!'),
      id === 'town' && (core.S.fountain.banked || noticeReady()) ? el('span.badge', '!') : null);
  });
  root.append(el('section.map', el('div.island', el('div.sea-wave'), el('div.land'), el('div.land2'), ...pins)));
}
const noticeReady = () => core.S.notice.tasks.some(tk => taskInfo(core.S, tk).finished && !tk.claimed);

// ---------------- Town Square ----------------
function townScene(root, _a, { go, refresh }) {
  const S = core.S, f = S.fountain;
  refreshNotice(S, Object.keys(AREAS).filter(a => core.areaOpen(a)));
  const q = core.ensureQuest();
  areaShell(root, 'town', { en: 'Town Square', ja: 'ひろば' }, t('Hello! How are you?', 'こんにちは！げんき？'), [
    spot('⛲', 'Wishing Fountain', 'ねがいのいずみ', () => fountain(refresh), { badge: f.banked ? String(f.banked) : '' }),
    spot('📋', 'Notice Board', 'けいじばん', () => noticeBoard(refresh, () => go('town')), { badge: noticeReady() ? '!' : '' }),
    spot(q.pic, q.done ? `${q.name} says thanks` : `Visitor: ${q.name}`, 'おきゃくさん', () => visitor(refresh, () => go('town')), { badge: q.done ? '' : core.questHave() ? '🎁' : '?' }),
    spot('📮', 'Post Office', 'ゆうびんきょく', () => postOffice()),
    actSpot('myday', go),
    spot('🪧', 'Signpost', 'あんないばん', () => go('map')),
  ]);
}
function fountain(refresh) {
  const S = core.S;
  if (!S.fountain.banked) { modal([el('div.big-emoji', '⛲'), el('h2', t('Come back tomorrow for a new wish!', 'またあした ねがいごとをしにきてね！')), el('p', t('Wishes wait for you, up to 3.', 'ねがいごとは3つまで たまるよ。'))]); return; }
  const g = core.fountainWish();
  sfx('coins');
  const it = g.item && C.items[g.item];
  modal([el('div.big-emoji', it ? it.pic : '🪙'), el('h2', t(it ? `You got ${withArticle(g.item)}!` : `You got ${g.coins} coins!`, it ? `${it.ja}を もらった！` : `${g.coins}コイン もらった！`)),
    S.fountain.banked ? el('p', t(`You have ${S.fountain.banked} more wish${S.fountain.banked > 1 ? 'es' : ''}.`, `あと${S.fountain.banked}かい ねがえるよ。`)) : null]);
  refresh();
}
function noticeBoard(refresh, again) {
  const S = core.S;
  const rows = S.notice.tasks.map(tk => {
    const info = taskInfo(S, tk);
    return el(`div.task${info.finished ? '.done' : ''}`, el('div', t(info.en, info.ja), el('small', `${Math.max(0, info.done)} / ${info.n}`)),
      el('b', `🪙 ${info.coins}`),
      info.claimed ? el('span.tag', 'Done!') : info.finished ? el('button.btn', { onclick: () => {
        tk.claimed = true; S.coins += info.coins; core.log('notice', info.coins); core.save(); sfx('coins'); m.close(); refresh(); noticeBoard(refresh, again);
      } }, t('Get coins', 'もらう')) : null);
  });
  const m = modal([el('div.big-emoji', '📋'), el('h2', t('Notice Board', 'けいじばん')),
    el('p.small', t('Tasks wait for you. There is no time limit.', 'じかんの せいげんは ないよ。')), el('div.tasks', rows)]);
}
function visitor(refresh) {
  const S = core.S, q = S.quest, it = C.items[q.item];
  if (q.done) { modal([el('div.big-emoji', q.pic), el('h2', t(`${q.name}: "Thank you! See you again!"`, 'ありがとう！またね！'))]); return; }
  const line = `I want ${withArticle(it.name)}, please.`;
  const have = core.questHave();
  const m = modal([el('div.big-emoji', q.pic), el('div.bubble', el('b', q.name + ': '), sayable(`Hello! ${line}`), el('span.ja', `${it.ja}が ほしいな`)),
    el('div.item-card.inline', el('div.item-pic', it.pic), el('b', it.name)),
    el('p', t(`Reward: ${q.reward} coins`, `おれい：${q.reward}コイン`)),
    have ? button(`Here you are!`, 'はい、どうぞ！', () => { core.questGive(); sfx('coins'); m.close(); refresh(); toast(`${q.name}: "Thank you!" +${q.reward} coins`, 'ありがとう！'); }, 'big')
      : el('p.small', t(`Find or buy ${withArticle(it.name)} and come back. ${q.name} will wait here today.`, 'さがすか かって、もってきてね。'))]);
}
function postOffice() {
  const S = core.S;
  const cards = S.trips.postcards.slice().reverse();
  modal([el('h2', t('Post Office', 'ゆうびんきょく')),
    el('h3', t('Stamp Book', 'スタンプちょう')),
    el('div.stamp-grid', Object.entries(C.countries).map(([name, c]) => el(`div.stamp${S.trips.stamps[name] ? '.have' : ''}`, el('span', S.trips.stamps[name] ? c.flag : '❔'), el('b', name), S.trips.stamps[name] ? el('small', c.fact) : null))),
    el('h3', t('Postcards', 'ポストカード')),
    cards.length ? el('div.postcards', cards.map(p => el('div.postcard', postcardText(p.pet, p.country)))) : el('p.small', t('Send your pet on a trip from the Sky Port!', 'スカイポートから ペットを たびに だそう！'))], { wide: true });
}
export function postcardText(name, country) {
  const c = C.countries[country];
  return [el('div.pc-flag', c.flag), el('p', `Dear friend,`), el('p', `I went to ${country}${country.endsWith('.') ? '' : '.'} I saw ${c.saw}. I ate ${c.ate}. I ${c.did}. It was fun!`), el('p', `From, ${name}`)];
}

// ---------------- Market Street and shops ----------------
function marketScene(root, args, ctx) {
  if (C.shops[args[0]]) return shopScene(root, args[0], ctx);
  areaShell(root, 'market', { en: 'Market Street', ja: 'しょうてんがい' }, t('What would you like?', 'なにが ほしい？'), [
    spot('🍎', 'Food Shop', 'たべもの や', () => ctx.go('market/food')),
    spot('🧸', 'Toy Shop', 'おもちゃ や', () => ctx.go('market/toy')),
    spot('👕', 'Clothes Shop', 'ふく や', () => ctx.go('market/clothes')),
    spot('🛋️', 'Furniture Shop', 'かぐ や', () => ctx.go('market/furniture')),
    spot('🖌️', 'Paint Shop', 'ペンキ や', () => ctx.go('market/paint')),
    spot('🍚', 'Community Kitchen', 'みんなの キッチン', () => kitchen(ctx.refresh)),
  ]);
}
function kitchen(refresh) {
  if (!core.kitchenOpen()) {
    modal([el('div.big-emoji', '🍚'), el('h2', t('The kitchen is for pets in need.', 'キッチンは コインが すくない ときに つかえるよ。')),
      el('p', t(`Come here when you have less than ${C.economy.kitchenCoinLimit} coins.`, `${C.economy.kitchenCoinLimit}コインより すくない ときに きてね。`))]);
    return;
  }
  if (core.kitchenTake()) { sfx('good'); toast('Here you are! Free rice.', 'はい、どうぞ！ごはんを もらった。'); refresh(); }
  else toast('Your bag is full.', 'かばんが いっぱいです。');
}
function todaysStock(shopId) {
  const shop = C.shops[shopId];
  const r = rng(dayKey() + shopId);
  const always = shop.always || [];
  const pool = shop.stock.filter(id => !always.includes(id));
  return [...shuffle(pool, r).slice(0, Math.max(0, shop.daily - always.length)), ...always].sort((a, b) => C.items[a].price - C.items[b].price);
}
const ONE_ONLY = new Set(['toy', 'wear', 'room', 'brush', 'wallpaper', 'flooring']);
export function itemCard(id, onBuy) {
  const S = core.S, it = C.items[id];
  const owned = ONE_ONLY.has(it.kind) && core.owns(id);
  return el(`div.item-card${owned ? '.owned' : ''}`,
    it.kind === 'brush' ? el('span.blob.big', { style: { background: C.colors[it.color].main } }) : it.css ? el('span.swatchbox.big', { style: { background: it.css } }) : el('div.item-pic', it.pic),
    sayable(it.name), el('span.ja.item-ja', it.ja), el('small.kind', KIND_LABEL[it.kind] || ''),
    el('div.price', '🪙 ', coinText(it.price)),
    owned ? el('span.tag', 'You have it') : el('button.btn.buy', { disabled: S.coins < it.price, onclick: () => onBuy(id) }, t('Buy', 'かう')));
}
const KIND_LABEL = { food: 'food', toy: 'toy', wear: 'clothes', furniture: 'furniture', wallpaper: 'wallpaper', flooring: 'floor', room: 'new room', brush: 'paint', certificate: 'adopt a new pet' };
function buyFlow(shopId, stock, redraw, refresh) {
  const S = core.S;
  return id => {
    const doBuy = () => {
      const r = core.buy(id);
      if (r.ok) { sfx('coins'); toast(`You bought ${withArticle(C.items[id].name)}!`, `${C.items[id].ja}を かった！`); refresh(); redraw(); }
      else toast(...({ coins: ['You need more coins.', 'コインが たりないよ。'], bag: ['Your bag is full.', 'かばんが いっぱいです。'], closet: ['Your closet is full.', 'クローゼットが いっぱいです。'], have: ['You have it.', 'もう もっているよ。'] }[r.why] || ['Oops', '']));
    };
    if (S.shopTalk[shopId] !== dayKey() && stock.length >= 3) shopTalk(shopId, id, stock, () => { S.shopTalk[shopId] = dayKey(); doBuy(); });
    else doBuy();
  };
}
function shopScene(root, shopId, { go, refresh }) {
  const S = core.S, shop = C.shops[shopId];
  const stock = todaysStock(shopId);
  for (const id of stock) S.seen[id] = 1;
  const order = shop.stock.filter(id => S.seen[id] && !stock.includes(id));
  const redraw = () => {
    const onBuy = buyFlow(shopId, stock, redraw, refresh);
    root.replaceChildren(el('section.shop',
      el('div.area-head', el('button.back', { onclick: () => go('market') }, '‹ ', t('Market Street', 'しょうてんがい')),
        el('h1', t(shop.name, shop.ja)), el('p.lead', t(`${shop.keeper}: "Hello! What would you like?"`, 'いらっしゃいませ！'))),
      el('h3', t("Today's items", 'きょうの しなもの')),
      el('div.item-grid', stock.map(id => itemCard(id, onBuy))),
      order.length ? [el('h3', t('Order again', 'まえに 見た もの を ちゅうもん')), el('div.item-grid.small', order.map(id => itemCard(id, onBuy)))] : null));
  };
  redraw();
}

/** First purchase in each shop each day: a 3-line dialogue with prices. */
function shopTalk(shopId, itemId, stock, onDone, keeperName) {
  const shop = C.shops[shopId] || { keeper: keeperName }, it = C.items[itemId];
  const started = Date.now();
  let answered = 0, correct = 0, guesses = 0, step = 0, shown = Date.now(), wrongThisStep = false;
  const others = shuffle(stock.filter(x => x !== itemId)).slice(0, 2);
  const priceWords = numberWords(it.price);
  const prices = shuffle([it.price, ...shuffle([it.price + 10, Math.max(1, it.price - 5), it.price * 2, it.price + 50].filter(p => p !== it.price)).slice(0, 2)]);
  const steps = [
    { keeper: 'Hello! What would you like?', ja: 'いらっしゃいませ！なにに しますか？', options: shuffle([itemId, ...others]).map(x => ({ text: `I'd like ${withArticle(C.items[x].name)}, please.`, ok: x === itemId })) },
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
      sfx('good');
      step++;
      if (step >= steps.length) {
        m.close();
        const pay = core.finishActivity({ activity: 'shoptalk', seconds: (Date.now() - started) / 1000, answered, correct, guesses, skill: 'sentences' });
        onDone();
        if (pay.coins) setTimeout(() => toast(`Shop talk bonus: +${pay.coins} coins`, 'かいもの えいご ボーナス'), 900);
      } else draw();
    } else { wrongThisStep = true; sfx('bad'); btn.classList.add('wrong'); btn.disabled = true; }
  };
  draw();
}

// ---------------- other areas ----------------
function libraryScene(root, _a, { go }) {
  const mastered = Object.keys(core.S.stickers).length;
  areaShell(root, 'library', { en: 'Library', ja: 'としょかん' }, t("Let's study words!", 'ことばを べんきょうしよう！'), [
    actSpot('flashcards', go),
    spot('📒', 'Sticker Album', 'シールちょう', () => go('album'), { badge: mastered ? String(mastered) : '' }),
    actSpot('stories', go), actSpot('phonics', go), actSpot('listening', go),
  ]);
}
function gamesScene(root, _a, { go }) {
  const daily = core.S.games.wordle.daily[dayKey()];
  areaShell(root, 'games', { en: 'Game Corner', ja: 'ゲームコーナー' }, t("Let's play!", 'あそぼう！'), [
    actSpot('wordle', go, '', daily && daily.done ? '✓' : ''), actSpot('wordpush', go), actSpot('typing', go), actSpot('connections', go), actSpot('doodle', go),
  ]);
}
function cafeScene(root, _a, { go }) {
  areaShell(root, 'cafe', { en: 'Pet Café', ja: 'ペットカフェ' }, t('Welcome! What would you like?', 'いらっしゃいませ！'), [
    actSpot('cafe', go),
    spot('📜', 'Menu', 'メニュー', () => modal([el('h2', t('Menu', 'メニュー')), el('div.item-grid.small', CAFE_MENU.map(id => el('div.item-card', el('div.item-pic', C.items[id]?.pic || '🍽️'), el('b', id), el('span.price', `${cafePrice(id)} yen`))))], { wide: true })),
  ]);
}
export const CAFE_MENU = ['rice ball', 'sandwich', 'pizza', 'hamburger', 'spaghetti', 'curry and rice', 'ramen', 'sushi', 'salad', 'soup', 'pancake', 'cake', 'ice cream', 'juice', 'milk'];
export const cafePrice = id => Math.max(100, Math.round((C.items[id]?.price || 10) * 20 / 100) * 100);
function sportsScene(root, _a, { go }) {
  const ranks = ['Bronze', 'Silver', 'Gold', 'Champion'];
  areaShell(root, 'sports', { en: 'Sports Park', ja: 'スポーツパーク' }, t('Can you play soccer? I can!', 'サッカー できる？'), [
    actSpot('arena', go, '', ranks[Math.min(core.S.arena.rank, 3)][0]), actSpot('race', go),
  ]);
}
function wildScene(root, _a, { go }) {
  areaShell(root, 'wild', { en: 'Wild Park', ja: 'ワイルドパーク' }, t("Let's save the animals!", 'どうぶつを まもろう！'), [actSpot('mapquest', go), actSpot('animalhomes', go)]);
}
export const JOBS = {
  baker:  { name: 'Baker', ja: 'パンやさん', icon: '🥐', outfit: 'baker hat' },
  mail:   { name: 'Mail Carrier', ja: 'ゆうびんやさん', icon: '📬', outfit: 'mail bag' },
  florist:{ name: 'Florist', ja: 'はなやさん', icon: '💐', outfit: 'flower crown' },
};
function jobsScene(root, _a, { go }) {
  areaShell(root, 'jobs', { en: 'Job Centre', ja: 'おしごとセンター' }, t('What do you want to be?', 'なにに なりたい？'),
    Object.entries(JOBS).map(([id, j]) => spot(j.icon, j.name, j.ja, () => go('play/job/' + id), { badge: core.S.stats['job.' + id] ? '✓' : '' })));
}

// ---------------- Sky Port ----------------
function skyScene(root, _a, { go, refresh }) {
  const S = core.S, cur = S.trips.current;
  if (cur && core.tripBack()) return tripReturn(root, go, refresh);
  const p = core.pet();
  root.append(el('section.area.sky',
    el('div.area-head', el('h1', t('Sky Port', 'スカイポート')), el('p.lead', t('Where do you want to go?', 'どこへ いきたい？'))),
    cur ? el('div.panel', el('div.big-emoji', '✈️'), t(`${S.pets[cur.pet]?.name} is in ${cur.country}${cur.country.endsWith('.') ? '' : '.'} Come back later!`, `${C.countries[cur.country].ja}に いるよ。あとで もどってくるよ！`)) :
      el('div.item-grid', Object.entries(C.countries).map(([name, c]) => el(`div.item-card${S.trips.stamps[name] ? '.visited' : ''}`, el('div.item-pic', c.flag), el('b', name), el('span.ja.item-ja', c.ja),
        el('div.price', '🎫 ', coinText(c.price)), S.trips.stamps[name] ? el('span.tag', 'Visited') : null,
        el('button.btn.buy', { disabled: S.coins < c.price, onclick: () => tripTalk(name, () => { if (core.startTrip(name)) { sfx('coins'); refresh(); go('sky'); toast(`Bye, ${p.name}! Have a nice trip!`, 'いってらっしゃい！'); } }) }, t('Ticket', 'きっぷ')))))));
}
function tripTalk(country, onDone) {
  const names = shuffle(Object.keys(C.countries).filter(c => c !== country)).slice(0, 2);
  const opts = shuffle([country, ...names]);
  const m = modal([el('div.bubble', el('b', 'Pilot: '), sayable('Where do you want to go?'), el('span.ja', 'どこへ いきたい？')),
    el('div.choices.col', opts.map(c => el('button.choice.wide', { onclick: e => {
      if (c === country) { sfx('good'); m.close(); onDone(); } else { sfx('bad'); e.currentTarget.classList.add('wrong'); e.currentTarget.disabled = true; }
    } }, `I want to go to ${c}.`)))]);
}
function tripReturn(root, go, refresh) {
  const S = core.S;
  const name = S.pets[S.trips.current.pet]?.name || 'Your pet';
  const res = core.finishTrip();
  const c = res.c;
  const foods = shuffle(Object.values(C.countries).map(x => x.ate).filter(a => a !== c.ate)).slice(0, 2);
  const sights = shuffle(Object.values(C.countries).map(x => x.saw).filter(a => a !== c.saw)).slice(0, 2);
  const qs = [{ q: `What did ${name} eat?`, a: [c.ate, ...foods] }, { q: `What did ${name} see?`, a: [c.saw, ...sights] }];
  let i = 0, correct = 0, start = Date.now(), wrong = false;
  const box = el('div.trip');
  root.replaceChildren(el('section.area.sky', el('div.area-head', el('h1', t(`${name} is back from ${res.country.replace(/\.$/, '')}!`, 'おかえり！'))), box));
  const ask = () => {
    if (i >= qs.length) {
      const pay = core.finishActivity({ activity: 'trip', seconds: Math.max(60, (Date.now() - start) / 1000), answered: 2, correct, guesses: 0, skill: 'ears' });
      box.replaceChildren(el('div.reward', el('div.big-emoji', c.flag), el('h2', t('New stamp!', 'あたらしい スタンプ！')), el('p', c.fact),
        res.first && c.souvenir ? el('p', t(`Souvenir: ${C.items[c.souvenir].pic} ${C.items[c.souvenir].name} (in your closet)`, 'おみやげは クローゼットに あるよ')) : null,
        el('div.reward-coins', `+${pay.coins}`, el('small', ' coins')), button('Done', 'おわる', () => { refresh(); go('sky'); }, 'big')));
      return;
    }
    const q = qs[i]; wrong = false;
    box.replaceChildren(el('div.postcard.big', postcardText(name, res.country)), el('h3', q.q),
      el('div.choices', shuffle(q.a).map(a => el('button.choice', { onclick: e => {
        if (a === q.a[0]) { if (!wrong) correct++; sfx('good'); i++; setTimeout(ask, 500); } else { wrong = true; sfx('bad'); e.currentTarget.classList.add('wrong'); e.currentTarget.disabled = true; }
      } }, a))));
  };
  ask();
}

// ---------------- Festival Field ----------------
function festivalScene(root, args, { go, refresh }) {
  const S = core.S, ev = core.currentEvent();
  const spots = [actSpot('witchsoup', go)];
  if (ev) {
    spots.unshift(spot(ev.icon, `${ev.name} Shop`, `${ev.ja}の おみせ`, () => eventShop(ev, refresh)));
    if (ev.advent) spots.unshift(spot('📆', 'Advent Calendar', 'アドベントカレンダー', () => advent(refresh), { badge: adventReady() ? '!' : '' }));
    if (ev.gift && !S.events[ev.id + new Date().getFullYear()]) spots.unshift(spot('🎁', `${ev.name} gift`, 'プレゼント', () => {
      S.events[ev.id + new Date().getFullYear()] = 1; core.give(ev.gift); core.save(); sfx('coins'); modal([el('div.big-emoji', '🎁'), el('h2', t(`${ev.greeting} Here is ${withArticle(ev.gift)}.`, 'プレゼント！'))]); refresh(); go('festival');
    }));
  }
  areaShell(root, 'festival', { en: 'Festival Field', ja: 'おまつりのはら' },
    ev ? t(`${ev.greeting} It's ${ev.name}!`, `${ev.ja}だよ！`) : t('No festival right now. Seasonal events come every year!', 'いまは おまつりは ないよ。きせつの イベントは まいとし あるよ！'),
    spots, el('div.event-list', C.events.map(e => el(`span.event-chip${ev && ev.id === e.id ? '.on' : ''}`, e.icon, ' ', e.name, ' ', el('small', `${e.start.replace('-', '/')}–${e.end.replace('-', '/')}`)))));
}
function eventShop(ev, refresh) {
  const ids = ev.items.filter(id => C.items[id]);
  const draw = () => modal([el('h2', t(`${ev.name} Shop`, `${ev.ja}の おみせ`)), el('p.small', t('These items come back every year.', 'これらは まいとし かえるよ。')),
    el('div.item-grid.small', ids.map(id => itemCard(id, id2 => { const r = core.buy(id2); if (r.ok) { sfx('coins'); toast('Thank you!', 'ありがとう！'); refresh(); m.close(); eventShop(ev, refresh); } else toast('You need more coins.', 'コインが たりないよ。'); })))], { wide: true });
  const m = draw();
}
const adventKey = () => 'advent' + new Date().getFullYear();
const adventReady = () => { const d = new Date(); return d.getMonth() === 11 && Array.from({ length: Math.min(24, d.getDate()) }, (_, i) => i + 1).some(n => !(core.S.events[adventKey()] || {})[n]); };
function advent(refresh) {
  const S = core.S, today = new Date().getDate();
  S.events[adventKey()] = S.events[adventKey()] || {};
  const opened = S.events[adventKey()];
  const gifts = ['apple', 'cake', 'ice cream', 'pancake', 'juice', 'rice ball'];
  const m = modal([el('h2', t('Advent Calendar', 'アドベントカレンダー')), el('p.small', t('Open one door for each day. Missed doors wait for you!', 'まえの ドアも あけられるよ！')),
    el('div.advent', Array.from({ length: 24 }, (_, i) => i + 1).map(n => el(`button.door${opened[n] ? '.open' : ''}`, { disabled: n > today || opened[n], onclick: () => {
      opened[n] = 1; const g = gifts[n % gifts.length]; const coins = 10 + (n % 3) * 5; core.give(g); S.coins += coins; core.save(); sfx('coins');
      toast(`Day ${n}: ${C.items[g].pic} ${g} and ${coins} coins!`, 'プレゼント！'); m.close(); refresh(); advent(refresh);
    } }, opened[n] ? '🎁' : String(n))))], { wide: true });
}

// ---------------- activities ----------------
async function playScene(root, args, { go, refresh }) {
  const id = args[0];
  const a = ACTIVITIES[id];
  const home = a?.home || 'map';
  if (!a || !core.areaOpen(home) || (a.needs && !a.needs())) { go(home); return; }
  let mod;
  try { mod = await import(`../../activities/${id}.js`); } catch (e) { console.error(e); go(home); return; }
  const ctx = {
    root, core, C, S: core.S, speak, args: args.slice(1), words: core.studyWords(), unitIds: core.studyUnitIds(),
    exit: () => go(home),
    /** Pay through the core and show the reward screen. */
    finish(result, { title = 'Great job!', titleJa = 'よくできました！', lines = [] } = {}) {
      const pay = core.finishActivity(result);
      refresh();
      rewardScreen(ctx.root, { title, titleJa, pay, lines, again: mod.noReplay ? null : () => { ctx.root.replaceChildren(); mod.start(ctx); }, back: () => go(home) });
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
  cafe: cafeScene, sports: sportsScene, wild: wildScene, jobs: jobsScene, sky: skyScene, festival: festivalScene,
  play: playScene, bag: bagScene, settings: settingsScene, album: albumScene, wardrobe: wardrobeScene, card: cardScene, badges: badgesScene, memory: memoryScene };
