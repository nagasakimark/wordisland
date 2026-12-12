// Adoption: species, colour, name, birthday, grade. Each step is a little English practice.
import * as core from '../core.js';
import { C } from '../core.js';
import * as store from '../save.js';
import { el, t, button, toast } from '../ui.js';
import { renderPet } from '../petart.js';
import { speak } from '../speech.js';
import { sfx } from '../sfx.js';
import { petLevel } from '../progress.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty-first', 'twenty-second', 'twenty-third', 'twenty-fourth', 'twenty-fifth', 'twenty-sixth', 'twenty-seventh', 'twenty-eighth', 'twenty-ninth', 'thirtieth', 'thirty-first'];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function adoptScene(root, _args, { go }) {
  if (!core.S) return;
  const extra = core.S.pets.length > 0;
  if (extra && core.S.pets.length >= core.petSlots()) { go('home'); return; }
  const d = { species: null, color: 'blue', name: '', month: null, day: null, grade: core.S.player.grade || 5 };
  let step = 0;

  const render = () => {
    const steps = extra ? [chooseSpecies, chooseColor, chooseName, chooseBirthday, confirmExtra] : [chooseSpecies, chooseColor, chooseName, chooseBirthday, chooseGrade];
    root.replaceChildren(el('div.adopt', el('div.steps', steps.map((_, i) => el(`span.dot${i === step ? '.on' : i < step ? '.done' : ''}`))), steps[step]()));
  };
  const next = () => { sfx('good'); step++; render(); };
  const back = () => { step--; render(); };

  function chooseSpecies() {
    return el('div',
      el('h1', t('Welcome to Word Island!', 'ワードアイランドへようこそ！')),
      el('p.lead', t('Choose a pet.', 'ペットをえらんでね。')),
      el('div.species-grid', Object.entries(C.species).map(([id, sp]) =>
        el(`button.species-card${d.species === id ? '.on' : ''}`, { onclick: () => { d.species = id; speak(sp.name); render(); } },
          renderPet({ species: id, color: d.color, mood: 'happy', size: 130 }),
          el('b', sp.name), t(sp.about, '')))),
      el('div.row', d.species ? button('Next', 'つぎへ', next, 'big') : null));
  }
  function chooseColor() {
    return el('div',
      el('h1', t('What color do you like?', 'なにいろがすき？')),
      el('div.adopt-split',
        renderPet({ species: d.species, color: d.color, mood: 'excited', size: 240 }),
        el('div.color-grid', Object.entries(C.colors).filter(([, c]) => !c.special).map(([id, c]) =>
          el(`button.swatch${d.color === id ? '.on' : ''}`, { style: { '--c': c.main }, onclick: () => { d.color = id; speak(`I like ${c.name}.`); render(); } },
            el('span.blob'), t(c.name, c.ja))))),
      el('p.say-line', t(`"I like ${C.colors[d.color].name}."`, '')),
      el('div.row', button('Back', 'もどる', back, 'alt'), button('Next', 'つぎへ', next, 'big')));
  }
  function chooseName() {
    const input = el('input.name-input', { maxlength: 12, value: d.name, placeholder: 'Type a name', autocomplete: 'off', spellcheck: 'false',
      oninput: e => { e.target.value = e.target.value.replace(/[^A-Za-z ]/g, ''); d.name = e.target.value; ok.disabled = !valid(); } });
    const valid = () => /^[A-Za-z][A-Za-z ]{1,11}$/.test(d.name.trim());
    const ok = button('Next', 'つぎへ', () => { d.name = cap(d.name.trim()); next(); }, 'big');
    ok.disabled = !valid();
    setTimeout(() => input.focus(), 50);
    return el('div',
      el('h1', t("What's your pet's name?", 'ペットのなまえは？')),
      el('div.adopt-split', renderPet({ species: d.species, color: d.color, mood: 'happy', size: 200 }),
        el('div', el('p', t('Use English letters (A to Z).', 'ローマ字（A〜Z）でかいてね。')), input,
          el('p.say-line', t(`"My name is ${cap(d.name.trim()) || '...'}."`, '')))),
      el('div.row', button('Back', 'もどる', back, 'alt'), ok));
  }
  function chooseBirthday() {
    const max = d.month === null ? 31 : DAYS_IN[d.month];
    if (d.day !== null && d.day >= max) d.day = null;
    const ready = d.month !== null && d.day !== null;
    return el('div',
      el('h1', t(`${d.name}: "When is my birthday?"`, 'ぼくの たんじょうびは いつ？')),
      el('p.lead', t('Choose a month and a day.', '月と日をえらんでね。')),
      el('div.month-grid', MONTHS.map((m, i) => el(`button.chip${d.month === i ? '.on' : ''}`, { onclick: () => { d.month = i; speak(m); render(); } }, m))),
      d.month !== null ? el('div.day-grid', ORD.slice(0, max).map((o, i) => el(`button.chip.small${d.day === i ? '.on' : ''}`,
        { onclick: () => { d.day = i; speak(`${MONTHS[d.month]} ${o}`); render(); }, title: o }, String(i + 1)))) : null,
      ready ? el('p.say-line', t(`"My birthday is ${MONTHS[d.month]} ${ORD[d.day]}."`, '')) : null,
      el('div.row', button('Back', 'もどる', back, 'alt'), ready ? button('Next', 'つぎへ', next, 'big') : null));
  }
  function chooseGrade() {
    return el('div',
      el('h1', t('What grade are you in?', 'なんねんせい？')),
      el('div.row', [5, 6].map(g => el(`button.chip.huge${d.grade === g ? '.on' : ''}`, { onclick: () => { d.grade = g; render(); } },
        t(g === 5 ? '5th grade' : '6th grade', g === 5 ? '5年生' : '6年生')))),
      el('div.row', button('Back', 'もどる', back, 'alt'), button(`Adopt ${d.name}!`, 'ペットをむかえる', finish, 'big')));
  }
  function confirmExtra() {
    return el('div', el('h1', t(`Welcome, ${d.name}!`, 'ようこそ！')), renderPet({ species: d.species, color: d.color, mood: 'excited', size: 220 }),
      el('div.row', button('Back', 'もどる', back, 'alt'), button(`Adopt ${d.name}!`, 'ペットを むかえる', finish, 'big')));
  }
  async function finish() {
    const S = core.S;
    if (extra) {
      const lvl = Math.max(...S.pets.map(petLevel));
      if (S.pets.length === 1 && lvl < 15) core.removeCloset('adoption certificate');
    } else S.player.grade = d.grade;
    S.pets.push({ id: 'p' + Date.now().toString(36), name: d.name, species: d.species, color: d.color,
      birthday: { m: d.month + 1, d: d.day + 1 }, adoptedAt: Date.now(), needs: { full: 80, fun: 80, clean: 90 }, xp: {}, toyUsed: {}, colors: [d.color] });
    S.activePet = S.pets.length - 1;
    if (!extra) { core.addItem('apple', 2, true); core.addItem('ball', 1, true); }
    core.startVisit();
    await core.save();
    store.requestPersist();
    sfx('coins');
    core.excite(6000);
    toast(`${d.name}: "Hello! Nice to meet you!"`, 'はじめまして！');
    go('home');
  }
  render();
}
const cap = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
