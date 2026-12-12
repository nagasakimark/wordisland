// Wardrobe (wearables and colour book), Pet Card and the printable Memory Book.
import * as core from '../core.js';
import { C } from '../core.js';
import { el, t, button, toast, modal } from '../ui.js';
import { renderPet } from '../petart.js';
import { sfx } from '../sfx.js';
import { SKILLS, stars, petLevel, BADGES, MEDAL_ICON } from '../progress.js';
import { withArticle } from '../words-en.js';

const SLOTS = { hat: ['Hat', 'ぼうし'], face: ['Face', 'かお'], neck: ['Neck', 'くび'], body: ['Body', 'からだ'], held: ['Hand', 'て'], effect: ['Sparkle', 'キラキラ'] };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty-first', 'twenty-second', 'twenty-third', 'twenty-fourth', 'twenty-fifth', 'twenty-sixth', 'twenty-seventh', 'twenty-eighth', 'twenty-ninth', 'thirtieth', 'thirty-first'];
export const birthdayText = b => b ? `${MONTHS[b.m - 1]} ${ORD[b.d - 1]}` : '';

export function wardrobeScene(root, args, { go, refresh }) {
  const S = core.S;
  let tab = args[0] === 'colors' ? 'colors' : 'clothes';
  const draw = () => {
    const p = core.pet();
    const preview = renderPet({ species: p.species, color: p.color, mood: 'happy', size: 300, wear: p.wear });
    let body;
    if (tab === 'clothes') {
      const mine = Object.keys(S.closet).filter(id => C.items[id]?.kind === 'wear');
      body = el('div',
        el('div.slot-row', Object.entries(SLOTS).map(([slot, [en, ja]]) => {
          const id = p.wear?.[slot];
          return el(`button.slot-box${id ? '.on' : ''}`, { onclick: () => { if (id) { core.unwear(slot); sfx('pop'); draw(); refresh(); } }, title: id ? 'Take off' : '' },
            el('span.slot-pic', id ? C.items[id].pic : '—'), t(en, ja));
        })),
        el('h3', t('My clothes', 'もっている ふく')),
        mine.length ? el('div.item-grid.small', mine.map(id => el('button.item-card.pickable', { onclick: () => { core.wear(id); sfx('good'); draw(); refresh(); } },
          el('div.item-pic', C.items[id].pic), el('b', C.items[id].name), el('span.ja.item-ja', C.items[id].ja), el('small', SLOTS[C.items[id].slot][0]))))
          : el('p.small', t('Buy clothes at the Clothes Shop on Market Street.', 'ふくは しょうてんがいの ふくやで かえるよ。')));
    } else {
      const book = p.colors || [p.color];
      const brushes = Object.keys(S.closet).filter(id => C.items[id]?.kind === 'brush');
      body = el('div',
        el('h3', t('Colour book: tap to change for free', 'いろのほん：タップで むりょうで かえられる')),
        el('div.color-grid.wide', book.map(c => el(`button.swatch${p.color === c ? '.on' : ''}`, { style: { '--c': C.colors[c].main }, onclick: () => { core.repaint(c); sfx('good'); draw(); refresh(); } },
          el('span.blob'), t(C.colors[c].name, C.colors[c].ja)))),
        el('h3', t('Paint Brushes', 'ペイントブラシ')),
        brushes.length ? el('div.item-grid.small', brushes.map(id => el('button.item-card.pickable', { onclick: () => {
          if (core.repaint(C.items[id].color)) { sfx('coins'); toast(`${p.name} is ${C.items[id].color} now!`, 'いろが かわった！'); draw(); refresh(); }
        } }, el('span.blob.big', { style: { background: C.colors[C.items[id].color].main } }), el('b', C.items[id].name)))) :
          el('p.small', t('Paint Brushes are sold at the Paint Shop on Market Street.', 'ブラシは しょうてんがいの ペンキやで かえるよ。')));
    }
    root.replaceChildren(el('section.wardrobe',
      el('div.area-head', el('button.back', { onclick: () => go('home') }, '‹ ', t('Home', 'おうち')), el('h1', t('Wardrobe', 'きがえ'))),
      el('div.wardrobe-split', el('div.wardrobe-pet', preview, el('p.say-line', p.name)),
        el('div', el('div.row.left', el(`button.chip${tab === 'clothes' ? '.on' : ''}`, { onclick: () => { tab = 'clothes'; draw(); } }, t('Clothes', 'ふく')),
          el(`button.chip${tab === 'colors' ? '.on' : ''}`, { onclick: () => { tab = 'colors'; draw(); } }, t('Colours', 'いろ'))), body))));
  };
  draw();
}

// ---------------- Pet Card ----------------
const FAVS = {
  food:    { q: 'My favorite food is', ja: 'すきな たべもの', list: () => ['curry and rice', 'sushi', 'pizza', 'ramen', 'hamburger', 'spaghetti', 'rice ball', 'pancake', 'cake', 'ice cream', 'fried chicken', 'omelet'] },
  sport:   { q: 'My favorite sport is', ja: 'すきな スポーツ', list: () => ['soccer', 'baseball', 'basketball', 'tennis', 'swimming', 'volleyball', 'dodgeball', 'table tennis', 'badminton', 'skiing', 'judo', 'dancing'] },
  color:   { q: 'My favorite color is', ja: 'すきな いろ', list: () => ['red', 'blue', 'yellow', 'green', 'purple', 'pink', 'orange', 'black', 'white', 'brown'] },
  subject: { q: 'My favorite subject is', ja: 'すきな きょうか', list: () => ['English', 'Japanese', 'math', 'science', 'music', 'P.E.', 'arts and crafts', 'social studies', 'home economics'] },
  animal:  { q: 'My favorite animal is the', ja: 'すきな どうぶつ', list: () => ['dog', 'cat', 'rabbit', 'panda', 'koala', 'lion', 'tiger', 'elephant', 'penguin', 'dolphin', 'monkey', 'giraffe'] },
  season:  { q: 'My favorite season is', ja: 'すきな きせつ', list: () => ['spring', 'summer', 'fall', 'winter'] },
  job:     { q: 'I want to be', ja: 'なりたい しごと', list: () => ['a vet', 'a teacher', 'a doctor', 'a pilot', 'a baker', 'a singer', 'an artist', 'a scientist', 'a zookeeper', 'a baseball player', 'a programmer', 'an astronaut'] },
};
export function cardScene(root, args, { go }) {
  const S = core.S, p = core.pet();
  p.card = p.card || { badges: [] };
  const draw = () => {
    const earned = BADGES.filter(b => S.badges[b.id]);
    const chosen = (p.card.badges || []).map(id => BADGES.find(b => b.id === id)).filter(Boolean);
    const lines = [`My name is ${p.name}.`, `I'm ${withArticle(C.species[p.species].name)}.`, `My birthday is ${birthdayText(p.birthday)}.`,
      ...Object.entries(FAVS).filter(([k]) => p.card[k]).map(([k, f]) => `${f.q} ${p.card[k]}.`)];
    root.replaceChildren(el('section.cardpage',
      el('div.area-head.noprint', el('button.back', { onclick: () => go('home') }, '‹ ', t('Home', 'おうち')), el('h1', t('Pet Card', 'ペットカード')),
        el('p.lead', t('Make sentences about your pet, then print it or show your friends.', 'ペットの ぶんを つくって、いんさつしたり みせたり しよう。'))),
      el('div.card-split',
        el('div.petcard.print-area',
          el('div.pc-top', renderPet({ species: p.species, color: p.color, mood: 'happy', size: 190, wear: p.wear, still: true }),
            el('div', el('h2', p.name), el('p', `Level ${petLevel(p)}`), el('div.pc-skills', Object.entries(SKILLS).map(([k, s]) => el('div', `${s.icon} ${s.name} `, el('b', '★'.repeat(stars(p.xp?.[k])) + '☆'.repeat(10 - stars(p.xp?.[k])))))))),
          el('ul.pc-lines', lines.map(l => el('li', l))),
          el('div.pc-badges', chosen.map(b => el('span.badge-big', { title: b.name }, b.icon, el('small', b.name))))),
        el('div.noprint.card-edit',
          Object.entries(FAVS).map(([k, f]) => el('label.fav', t(f.q + ' …', f.ja),
            el('select', { onchange: e => { p.card[k] = e.target.value; core.save(); draw(); } },
              el('option', { value: '' }, '—'), f.list().map(v => el('option', { value: v, selected: p.card[k] === v }, v))))),
          el('h3', t('Show 3 badges', 'バッジを 3つ えらぼう')),
          earned.length ? el('div.badge-pick', earned.map(b => el(`button.badge-btn${chosen.includes(b) ? '.on' : ''}`, { title: b.name, onclick: () => {
            const list = p.card.badges || [];
            p.card.badges = list.includes(b.id) ? list.filter(x => x !== b.id) : [...list, b.id].slice(-3);
            core.save(); draw();
          } }, b.icon, el('small', b.name)))) : el('p.small', t('Earn badges by playing!', 'あそんで バッジを あつめよう！')),
          el('div.row.left', button('Print', 'いんさつ', () => window.print(), 'big'), button('Badges', 'バッジ いちらん', () => go('badges'), 'alt'), button('Memory Book', 'おもいでブック', () => go('memory'), 'alt'))))));
  };
  draw();
}

export function badgesScene(root, _a, { go }) {
  const S = core.S;
  root.append(el('section.settings',
    el('div.area-head', el('button.back', { onclick: () => go('card') }, '‹ ', t('Pet Card', 'ペットカード')), el('h1', t('Badges', 'バッジ')),
      el('p.lead', t(`${Object.keys(S.badges).length} of ${BADGES.length}`, ''))),
    el('div.badge-grid', BADGES.map(b => {
      const have = S.badges[b.id];
      return el(`div.badge-tile${have ? '.have' : ''}`, el('span.badge-icon', have || !b.secret ? b.icon : '❔'), el('b', have || !b.secret ? b.name : 'Secret'), el('span.ja', have || !b.secret ? b.ja : 'ひみつ'));
    })),
    el('h2', t('Medals', 'メダル')),
    el('div.badge-grid', Object.entries(S.medals).map(([act, m]) => el('div.badge-tile.have', el('span.badge-icon', MEDAL_ICON[m]), el('b', act))))));
}

// ---------------- Memory Book (printable; for Graduation) ----------------
export function memoryScene(root, _a, { go }) {
  const S = core.S;
  const words = Object.keys(S.stickers).length;
  const stamps = Object.keys(S.trips.stamps);
  root.append(el('section.cardpage',
    el('div.area-head.noprint', el('button.back', { onclick: () => go('card') }, '‹ ', t('Pet Card', 'ペットカード')), el('h1', t('Memory Book', 'おもいでブック')),
      el('div.row.left', button('Print', 'いんさつ', () => window.print(), 'big'))),
    el('div.memory.print-area',
      el('h1', 'My Word Island Memory Book'),
      el('p', `${S.visits.days} days on Word Island · ${words} words learned · ${Object.keys(S.badges).length} badges · ${stamps.length} countries visited`),
      el('div.mem-pets', S.pets.map(p => el('div.mem-pet', renderPet({ species: p.species, color: p.color, mood: 'happy', size: 160, wear: p.wear, still: true }),
        el('h3', p.name), el('p', `Level ${petLevel(p)} · Birthday: ${birthdayText(p.birthday)}`)))),
      el('h2', 'Badges'), el('div.mem-icons', BADGES.filter(b => S.badges[b.id]).map(b => el('span', { title: b.name }, b.icon))),
      stamps.length ? [el('h2', 'Stamps'), el('div.mem-icons', stamps.map(c => el('span', { title: c }, S.trips.stamps[c].flag || '🌍')))] : null,
      el('h2', 'Words I learned'),
      el('p.mem-words', Object.keys(S.stickers).map(id => C.words.units.flatMap(u => u.words).find(w => w.id === id)?.t || id).join(', ') || '—'),
      el('p.small', `Made on ${new Date().toLocaleDateString()}`))));
}
