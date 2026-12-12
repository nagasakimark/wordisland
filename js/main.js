// App start-up, the top bar and the router (#/home, #/town, ...).
import * as core from './core.js';
import * as store from './save.js';
import { el, t, toast, modal, button, coinText } from './ui.js';
import { setSound, sfx } from './sfx.js';
import { setVoice, loadRecorded } from './speech.js';
import { renderPet } from './petart.js';
import { NEEDS } from './pet.js';
import { dayKey, daysBetween } from './util.js';
import { scenes, AREAS, ACTIVITIES as ACTIVITY_NAMES } from './scenes/world.js';
import { MILESTONES } from './progress.js';
import { adoptScene } from './scenes/adopt.js';
import { recoveryScreen } from './scenes/settings.js';

const app = document.getElementById('app');
const stage = el('main#stage');
const bar = el('header#bar');
export let currentRoute = '';

const NEED_ICON = { full: '🍙', fun: '🎾', clean: '🫧' };
function needFace(v) { return v >= 70 ? '😄' : v >= 40 ? '🙂' : '😟'; }

function renderBar() {
  const S = core.S, p = core.pet();
  const route = currentRoute.split('/')[0] || 'map';
  const area = route === 'play' ? ACTIVITY_NAMES[currentRoute.split('/')[1]] || AREAS.play : AREAS[route];
  bar.replaceChildren(...[
    el('button.logo', { onclick: () => go('map'), title: 'Island map' }, el('span', '🏝️'), t('Word Island', 'ワードアイランド')),
    el('div.where', area ? t(area.name, area.ja) : ''),
    el('div.spacer'),
    p ? el('button.petchip', { onclick: () => go('home'), title: 'Go home' },
      renderPet({ species: p.species, color: p.color, mood: core.mood(), size: 40, still: true }),
      el('span.petname', p.name),
      el('span.needs', Object.keys(NEEDS).map(k => el(`span.need.need-${needFace(S.pets[S.activePet].needs[k]) === '😟' ? 'low' : 'ok'}`,
        { title: NEEDS[k].word[0] }, NEED_ICON[k], el('small', needFace(p.needs[k])))))) : null,
    el('div.coins', { title: 'Coins' }, '🪙 ', el('b#coins', coinText(S.coins))),
    el('button.icon-btn#shield', { onclick: shieldInfo, title: 'Save protection' }, '🛡️'),
    el('button.icon-btn', { onclick: () => go('settings'), title: 'Settings' }, '⚙️'),
  ].filter(Boolean));
  updateShield();
}

let persisted = false;
async function updateShield() {
  persisted = await store.isPersisted();
  const b = document.getElementById('shield');
  if (b) { b.classList.toggle('off', !persisted); b.title = persisted ? 'Your save is protected' : 'Your save is not fully protected yet'; }
}
function shieldInfo() {
  const S = core.S;
  const last = S.backup.last ? `${daysBetween(dayKey(S.backup.last), dayKey())} days ago` : 'never';
  modal([
    el('h2', t(persisted ? 'Your save is protected' : 'Protect your save', persisted ? 'セーブはまもられています' : 'セーブをまもろう')),
    el('p', t(persisted ? 'Chrome will keep your pet safe when the disk is full.' : 'Install Word Island as an app to help Chrome keep your pet safe.',
      persisted ? 'ディスクがいっぱいでも、ペットはきえません。' : 'アプリとしてインストールすると、ペットがきえにくくなります。')),
    el('p', t(`Last Save Book: ${last}`, 'セーブブックは かならず ときどき つくってね。')),
    el('div.row', button('Make a Save Book', 'セーブブックをつくる', () => { store.downloadBook(S, core.pet()?.name); S.backup.last = Date.now(); core.save(); toast('Saved to Downloads!', 'ダウンロードにほぞんしたよ'); }, 'big')),
  ]);
}

export function go(r) {
  const h = '#/' + r;
  if (location.hash === h) route(); // same page: draw it again
  else location.hash = h;
}

function route() {
  const r = location.hash.replace(/^#\/?/, '') || 'map';
  if (!core.pet() && !r.startsWith('adopt')) { go('adopt'); return; }
  currentRoute = r;
  const [name, ...rest] = r.split('/');
  if (AREAS[name]?.x !== undefined && !core.areaOpen(name)) { go('map'); return; }
  const scene = name === 'adopt' ? adoptScene : scenes[name] || scenes.map;
  document.body.dataset.scene = name;
  stage.replaceChildren();
  stage.scrollTop = 0;
  try { scene(stage, rest, { go, refresh: renderBar }); } catch (e) { console.error(e); stage.append(el('p.err', 'Something went wrong: ' + e.message)); }
  renderBar();
}

function applySettings() {
  const P = core.S.player;
  document.body.classList.toggle('nohints', !P.hints);
  document.body.classList.toggle('big-text', !!P.bigText);
  setSound(P.sound);
  setVoice(P.voice);
}

async function boot() {
  app.replaceChildren(bar, stage);
  try { await core.loadData(); } catch (e) {
    stage.append(el('div.err', 'Word Island could not load its files. Check your connection and reload. (' + e.message + ')'));
    return;
  }
  loadRecorded();
  const res = await store.load();
  if (res.save) core.setSave(res.save);
  else if (res.candidates.length) {
    const chosen = await recoveryScreen(stage, res.candidates);
    core.setSave(chosen || core.createSave());
  } else {
    core.setSave(core.createSave());
  }
  applySettings();
  core.onChange(() => { applySettings(); renderBar(); });
  core.hooks.badge = b => setTimeout(() => { sfx('sticker'); toast(`New badge: ${b.icon} ${b.name}!`, `バッジ ゲット：${b.ja}`); }, 600);
  if (core.pet()) core.startVisit();
  window.addEventListener('hashchange', route);
  route();
  welcome();
  setInterval(() => core.tick(), 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') core.save(); else core.tick(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__wi = { core, store, go }; // for testing and for Mark to poke at in DevTools
}

function welcome() {
  const S = core.S, p = core.pet();
  if (!p) return;
  if (core.session.welcomeGift) {
    const g = core.claimWelcomeGift();
    modal([el('h2', t(`${p.name}: "I missed you! How are you?"`, 'あいたかったよ！げんき？')),
      el('p', t(`Welcome back! Here is a gift: ${g.coins} coins and a cake.`, `おかえり！プレゼント：${g.coins}コインとケーキ`))]);
  } else if (core.session.milestones.length) {
    const m = core.session.milestones[core.session.milestones.length - 1];
    const it = core.C.items[m.item];
    modal([el('div.big-emoji', '📅'), el('h2', t(`${m.days} days on Word Island!`, `ワードアイランド ${m.days}日め！`)),
      el('p', t(`Thank you for visiting. Here is a present: ${it.pic} ${it.name}.`, 'きてくれて ありがとう！プレゼントだよ。'))]);
  } else if (core.session.restedAdded > 0) {
    toast(`Welcome back! Rested bonus: +${core.session.restedAdded}`, 'おかえり！つぎのゲームでボーナスコイン');
  }
  // Gentle monthly Save Book reminder.
  const today = dayKey();
  const since = S.backup.last ? daysBetween(dayKey(S.backup.last), today) : daysBetween(dayKey(S.createdAt), today);
  if (since >= 30 && S.backup.remindedDay !== today) {
    S.backup.remindedDay = today; core.save();
    setTimeout(() => toast('Tip: make a Save Book in Settings to keep your pet safe.', 'ヒント：せっていでセーブブックをつくろう'), 3000);
  }
}

boot();
