// Settings, Save Book, sticker album and the save recovery screen.
import * as core from '../core.js';
import { C } from '../core.js';
import * as store from '../save.js';
import { el, t, button, toast, modal, sayable } from '../ui.js';
import { sfx } from '../sfx.js';
import { canSpeak } from '../speech.js';
import { MASTERED_BOX } from '../srs.js';

export function settingsScene(root, _a, { go, refresh }) {
  const S = core.S, P = S.player;
  const toggle = (key, en, ja) => el('label.toggle', el('input', { type: 'checkbox', checked: P[key], onchange: e => { P[key] = e.target.checked; core.save(); } }), t(en, ja));
  const open = core.openUnitIds();
  const chosen = new Set(P.studyUnits && P.studyUnits.length ? P.studyUnits : open);
  const fileIn = el('input', { type: 'file', accept: '.petsave,application/json', style: { display: 'none' }, onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const { save, savedAt } = await store.readBookFile(f);
      const name = save.pets[0]?.name || 'your pet';
      modal([el('h2', t(`Load ${name}?`, `${name}を よみこむ？`)),
        el('p', t(`This Save Book is from ${new Date(savedAt).toLocaleDateString()}. It will replace the pet on this Chromebook.`, 'いまの セーブは うわがき されます。')),
        el('div.row', button('Load it', 'よみこむ', async () => { core.setSave(save); await core.save(); location.hash = '#/home'; location.reload(); }, 'big'))]);
    } catch (err) { toast(err.message, 'このファイルは よみこめません。', 'bad'); }
    e.target.value = '';
  } });

  root.append(el('section.settings',
    el('h1', t('Settings', 'せってい')),
    el('div.panel', el('h3', t('Save Book', 'セーブブック')),
      el('p', t('A Save Book is a file in your Downloads folder. If the Chromebook forgets your pet, load the Save Book to get it back.',
        'セーブブックは ダウンロードフォルダに ほぞんされる ファイルです。ペットが きえたら、これで もどせます。')),
      el('div.row',
        button('Make a Save Book', 'セーブブックをつくる', () => { store.downloadBook(S, core.pet()?.name); S.backup.last = Date.now(); core.save(); toast('Saved to Downloads!', 'ダウンロードにほぞんしたよ'); }, 'big'),
        button('Load a Save Book', 'セーブブックをよみこむ', () => fileIn.click(), 'alt'), fileIn),
      el('p.small', S.backup.last ? `Last Save Book: ${new Date(S.backup.last).toLocaleDateString()}` : 'No Save Book yet.')),
    el('div.panel', el('h3', t('Options', 'オプション')),
      toggle('hints', 'Japanese hints', 'にほんごの ヒント'),
      toggle('sound', 'Sounds', 'こうかおん'),
      toggle('voice', 'English voice', 'えいごの こえ'),
      canSpeak() ? null : el('p.small', t('No offline English voice was found on this device, so words are shown but not spoken.', 'このパソコンには オフラインの えいごの こえが ありません。'))),
    el('div.panel', el('h3', t('Grade and units', 'がくねんと ユニット')),
      el('div.row', [5, 6].map(g => el(`button.chip${P.grade === g ? '.on' : ''}`, { onclick: () => { P.grade = g; P.studyUnits = []; core.save(); go('settings'); } }, `${g === 5 ? '5th' : '6th'} grade`))),
      el('p', t('Words come from these units. Tap to choose.', 'このユニットの ことばが でます。')),
      el('div.unit-grid', open.map(id => {
        const u = C.unitById[id];
        return el(`button.unit-chip${chosen.has(id) ? '.on' : ''}`, { onclick: () => {
          chosen.has(id) ? chosen.delete(id) : chosen.add(id);
          if (!chosen.size) chosen.add(id);
          P.studyUnits = [...chosen]; core.save(); go('settings');
        } }, el('img', { src: u.image, alt: '' }), el('span', `${u.book.toUpperCase()} Unit ${u.unit}`), el('small', u.title));
      }))),
    el('div.panel.danger', el('h3', t('Start again', 'さいしょから')),
      el('p', t('This removes your pet and coins from this Chromebook. Make a Save Book first!', 'ペットとコインが きえます。さきに セーブブックを つくってね。')),
      button('Start again…', 'さいしょから…', () => startAgain(), 'alt')),
    el('p.small.about', 'Word Island · saves stay on this Chromebook and are never sent anywhere.'),
  ));
}
function startAgain() {
  const name = core.pet()?.name || '';
  const input = el('input.name-input', { placeholder: name });
  modal([el('h2', t('Are you sure?', 'ほんとうに？')), el('p', t(`Type "${name}" to say goodbye.`, `「${name}」と うつと けせます。`)), input,
    el('div.row', button('Remove my save', 'けす', async () => {
      if (input.value.trim().toLowerCase() !== name.toLowerCase()) { toast('The name does not match.', 'なまえが ちがいます。'); return; }
      await store.wipeAll(); location.hash = ''; location.reload();
    }, 'alt'))]);
}

export function albumScene(root, args, { go }) {
  const S = core.S;
  const units = core.openUnitIds();
  const current = args[0] && units.includes(args[0]) ? args[0] : units[0];
  const u = C.unitById[current];
  const got = u.words.filter(w => S.stickers[w.id]).length;
  root.append(el('section.album',
    el('div.area-head', el('button.back', { onclick: () => go('library') }, '‹ ', t('Library', 'としょかん')),
      el('h1', t('Sticker Album', 'シールちょう')),
      el('p.lead', t('Master a word in Flashcards to get its sticker.', 'フラッシュカードで ことばを おぼえると シールが もらえるよ。'))),
    el('div.album-tabs', units.map(id => el(`button.chip.small${id === current ? '.on' : ''}`, { onclick: () => go('album/' + id) }, `${id.slice(0, 3).toUpperCase()} U${C.unitById[id].unit}`))),
    el('h2', `${u.title}`, el('small', `  ${got} / ${u.words.length}`)),
    el('div.sticker-grid', u.words.map(w => {
      const card = S.cards[w.id];
      const have = !!S.stickers[w.id];
      return el(`div.sticker${have ? '.have' : ''}`, have ? [el('div.sticker-pic', w.pic || '⭐'), sayable(w.t)] :
        [el('div.sticker-pic', w.pic || '?'), el('div.sticker-word', w.t), el('div.stars', '★'.repeat(Math.min(card?.box || 0, MASTERED_BOX)) + '☆'.repeat(MASTERED_BOX - Math.min(card?.box || 0, MASTERED_BOX)))]);
    }))));
}

/** Shown when the main save could not be read but older copies exist. Resolves to the chosen save, or null for a new start. */
export function recoveryScreen(root, candidates) {
  return new Promise(resolve => {
    root.replaceChildren(el('section.settings', el('h1', t('We found your pet!', 'ペットが みつかったよ！')),
      el('p', t('Your newest save could not be opened, but there are older copies. Choose one to get your pet back.', 'さいしんの セーブが ひらけませんでした。まえの セーブから もどせます。')),
      el('div.panel', candidates.map(c => el('div.row',
        el('b', `${c.save.pets[0]?.name || 'Pet'} · ${c.save.coins} coins · ${c.label}`),
        button('Use this', 'これにする', () => resolve(c.save), 'big')))),
      el('p', t('Or load a Save Book from Settings after starting.', '')),
      button('Start a new pet', 'あたらしく はじめる', () => resolve(null), 'alt')));
  });
}
