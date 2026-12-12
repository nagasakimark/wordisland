// Doodle Time (from Mark's Doodle Time): draw the word and the robot tries to guess it.
// The DoodleNet model and TensorFlow.js are self-hosted in activities/doodle/, so nothing loads from another website.
import { el, t, button } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';

const ROUNDS = 5, TIME = 20, SIZE = 560, PEN = 8, MODEL_PENS = [24, 14];
let model = null, classes = null, words = null, loading = null;
function loadScript(src) { return new Promise((res, rej) => { if (window.tf) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); }); }
async function load() {
  if (model) return;
  loading = loading || (async () => {
    if (!('regeneratorRuntime' in window)) window.regeneratorRuntime = undefined; // lets tf.js start without eval (our page blocks eval)
    await loadScript('activities/doodle/tf.min.js');
    const [m, cls, w] = await Promise.all([window.tf.loadLayersModel('activities/doodle/model.json'), fetch('activities/doodle/class_names.txt').then(r => r.text()), fetch('data/doodle.json').then(r => r.json())]);
    model = m; classes = cls.split(/\r?\n/).map(s => s.trim()).filter(Boolean); words = w.words;
    window.tf.tidy(() => model.predict(window.tf.zeros([1, 28, 28, 1])));
  })();
  return loading;
}

export async function start(ctx) {
  const { root, S } = ctx;
  root.replaceChildren(el('div.doodle', el('h2', t('Loading the robot…', 'ロボットを じゅんびちゅう…'))));
  try { await load(); } catch (e) { console.error(e); root.replaceChildren(el('p', t('The drawing robot could not start on this computer.', 'このパソコンでは うごきませんでした。'))); return; }
  const g = S.player.grade;
  const deck = shuffle(words.filter(w => w.grades.includes(g))).slice(0, ROUNDS);
  let round = 0, got = 0;
  const start = Date.now();
  const pad = el('canvas.dd-pad', { width: SIZE, height: SIZE });
  const c2 = pad.getContext('2d', { willReadFrequently: true });
  const mpad = document.createElement('canvas'); mpad.width = mpad.height = SIZE;
  const mc = mpad.getContext('2d', { willReadFrequently: true });
  const small = document.createElement('canvas'); small.width = small.height = 28;
  const sc = small.getContext('2d', { willReadFrequently: true });
  let strokes = [], drawing = false, timer = null, loop = null, word = null, t0 = 0, done = false;
  const bubble = el('div.bubble.dd-bubble'), wordEl = el('div.dd-word'), clock = el('div.ty-clock');
  const paint = (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, SIZE, SIZE); c.strokeStyle = '#000'; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
    for (const s of strokes) { c.beginPath(); c.moveTo(s[0][0], s[0][1]); if (s.length === 1) c.lineTo(s[0][0] + .01, s[0][1]); for (const p of s) c.lineTo(p[0], p[1]); c.stroke(); } };
  const pos = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * SIZE / r.width, (e.clientY - r.top) * SIZE / r.height]; };
  pad.addEventListener('pointerdown', e => { if (done) return; pad.setPointerCapture(e.pointerId); drawing = true; strokes.push([pos(e)]); paint(c2, PEN); });
  pad.addEventListener('pointermove', e => { if (!drawing) return; strokes[strokes.length - 1].push(pos(e)); paint(c2, PEN); });
  ['pointerup', 'pointercancel'].forEach(ev => pad.addEventListener(ev, () => { drawing = false; }));
  function input(pen) {
    paint(mc, pen);
    const d = mc.getImageData(0, 0, SIZE, SIZE).data;
    let x0 = SIZE, y0 = SIZE, x1 = -1, y1 = -1;
    for (let y = 0; y < SIZE; y += 2) for (let x = 0; x < SIZE; x += 2) if (d[(y * SIZE + x) * 4] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const bw = x1 - x0 + 2, bh = y1 - y0 + 2, side = Math.max(bw, bh, 40), k = 20 / side;
    sc.fillStyle = '#fff'; sc.fillRect(0, 0, 28, 28); sc.imageSmoothingEnabled = true;
    sc.drawImage(mpad, x0, y0, bw, bh, (28 - bw * k) / 2, (28 - bh * k) / 2, bw * k, bh * k);
    const img = sc.getImageData(0, 0, 28, 28);
    for (let i = 0; i < img.data.length; i += 4) { const v = img.data[i] < 215 ? 0 : 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    sc.putImageData(img, 0, 0);
    // Same preprocessing as ml5's DoodleNet: invert, average the channels, round to 0 or 1.
    return window.tf.tidy(() => {
      const x = window.tf.browser.fromPixels(small).toFloat();
      const inv = window.tf.scalar(1).sub(x.div(255));
      return inv.mean(2).floor().reshape([1, 28, 28, 1]);
    });
  }
  async function guess() {
    if (done || !strokes.length) return;
    let best = null;
    for (const pen of MODEL_PENS) {
      const x = input(pen); if (!x) return;
      const p = model.predict(x); const probs = await p.data(); x.dispose(); p.dispose();
      const top = [...probs].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3);
      const hit = top.findIndex(([v, i], r) => classes[i] === word.cls && (r === 0 || v >= 0.1));
      if (hit >= 0) return win();
      if (!best || top[0][0] > best[0]) best = top[0];
    }
    if (best) bubble.replaceChildren(t(`Is it ${classes[best[1]].replace(/_/g, ' ')}?`, 'これかな？'));
  }
  function win() { done = true; got++; sfx('coins'); bubble.replaceChildren(el('b', `I know! It's ${word.en}!`)); bubble.classList.add('win'); stop(); setTimeout(next, 1800); }
  function stop() { clearInterval(timer); clearInterval(loop); }
  function next() {
    if (round >= ROUNDS) {
      return ctx.finish({ activity: 'doodle', seconds: Math.max(100, (Date.now() - start) / 1000), answered: ROUNDS, correct: got, guesses: 0, skill: 'word', xp: got },
        { title: `The robot guessed ${got} of ${ROUNDS}!`, titleJa: `ロボットが ${got}こ あてた！` });
    }
    word = deck[round++]; strokes = []; done = false; t0 = Date.now(); bubble.classList.remove('win');
    paint(c2, PEN); wordEl.replaceChildren(el('small', `Draw (${round}/${ROUNDS}):`), el('b', word.en));
    bubble.replaceChildren(t('Start drawing!', 'かいてね！'));
    timer = setInterval(() => {
      const left = TIME - Math.floor((Date.now() - t0) / 1000);
      clock.textContent = `⏱ ${Math.max(0, left)}`;
      if (left <= 0) { done = true; stop(); bubble.replaceChildren(t(`Time's up! ${word.en} = ${word.ja}`, `じかんぎれ！ ${word.ja}`)); sfx('bad'); setTimeout(next, 2200); }
      if (!root.isConnected) stop();
    }, 250);
    loop = setInterval(guess, 500);
  }
  root.replaceChildren(el('div.doodle', el('div.dd-side', wordEl, clock, el('div.dd-robot', '🤖'), bubble,
    el('div.row', button('Undo', 'ひとつ もどす', () => { strokes.pop(); paint(c2, PEN); }, 'alt'), button('Clear', 'けす', () => { strokes = []; paint(c2, PEN); }, 'alt'))), pad));
  next();
}
