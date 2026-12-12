// Small DOM helpers and shared screens (toast, modal, reward screen).
import { sfx } from './sfx.js';
import { speak } from './speech.js';

/** el('div.card#id', {onclick}, children...) */
export function el(spec, props = {}, ...kids) {
  if (typeof props !== 'object' || props === null || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const m = spec.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const node = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') node.classList.add(part.slice(1)); else node.id = part.slice(1);
  }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    node.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return node;
}

/** English text with an optional Japanese hint line underneath (hidden when hints are off). */
export function t(en, ja, tag = 'span') {
  return el(`${tag}.tx`, el('span.en', en), ja ? el('span.ja', ja) : null);
}

export function button(en, ja, onclick, cls = '') {
  return el(`button.btn${cls ? '.' + cls.split(' ').join('.') : ''}`, { onclick: e => { sfx('tap'); onclick(e); } }, t(en, ja));
}

/** A word the student can tap to hear. */
export function sayable(text, cls = '') {
  return el(`button.say${cls ? '.' + cls : ''}`, { onclick: () => speak(text), title: 'Listen' }, text, el('span.spk', '🔊'));
}

let toastTimer;
export function toast(en, ja, kind = '') {
  let box = document.getElementById('toast');
  if (!box) { box = el('div#toast'); document.body.append(box); }
  box.className = 'show ' + kind;
  box.replaceChildren(t(en, ja));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = ''; }, 2600);
}

export function modal(content, { onClose, wide = false, closable = true } = {}) {
  const back = el('div.modal-back');
  const card = el(`div.modal${wide ? '.wide' : ''}`, content);
  const close = () => { back.remove(); document.removeEventListener('keydown', esc); onClose && onClose(); };
  const esc = e => { if (e.key === 'Escape' && closable) close(); };
  if (closable) card.prepend(el('button.modal-x', { onclick: close, 'aria-label': 'Close' }, '✕'));
  back.append(card);
  back.addEventListener('click', e => { if (e.target === back && closable) close(); });
  document.addEventListener('keydown', esc);
  document.body.append(back);
  return { close, card };
}

export const coinText = n => `${Math.round(n).toLocaleString('en-US')}`;

/** The reward screen every activity ends with: a clear, good place to stop. */
export function rewardScreen(root, { title, titleJa, pay, lines = [], again, back }) {
  sfx(pay.coins > 0 ? 'coins' : 'tap');
  const parts = pay.parts.filter(p => p.coins !== 0).map(p => el('li', t(p.label, p.ja), el('b', p.coins !== undefined ? `+${p.coins}` : `×${p.factor}`)));
  root.replaceChildren(el('div.reward',
    el('div.reward-burst', '🪙'),
    el('h2', t(title, titleJa)),
    ...lines.map(l => el('p.reward-line', l)),
    pay.coins === 0 ? el('p.reward-line', t('Take your time and read carefully to earn coins!', 'ゆっくり よんで こたえると コインが もらえるよ！')) : null,
    el('div.reward-coins', `+${pay.coins}`, el('small', ' coins')),
    el('ul.reward-parts', parts),
    el('div.row',
      again ? button('Play again', 'もういちど', again, 'big') : null,
      button('Done', 'おわる', back, 'big alt')),
  ));
}
