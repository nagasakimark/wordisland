// Pet drawing. THIS IS THE ART SWAP POINT (see docs/ART.md).
//
// renderPet() returns a <div class="pet"> holding one SVG. The SVG is layered:
//   .layer-back (tails, wings behind), .layer-body, .layer-belly, .layer-ears, .layer-face,
//   one <g class="mood mood-happy"> ... per mood (only the current one is shown, via CSS on [data-mood]),
//   and empty <g class="slot slot-hat|slot-face|slot-neck|slot-body|slot-held"> anchor groups for wearables.
// Colours come from CSS variables (--pet-main, --pet-shade, --pet-belly, --pet-line) set on the .pet div,
// so any colour is a palette swap.
//
// Until real art exists, a simple placeholder is drawn in code. To use real art for a species, set
// "art": "assets/pets/<species>.svg" in data/species.json. That file must follow the same layer and
// class names; it is inlined so CSS variables and mood classes work.
import { C } from './core.js';

export const MOODS = ['happy', 'excited', 'hungry', 'bored', 'messy', 'sleepy', 'missed'];
const artCache = new Map();

export function renderPet({ species, color, mood = 'happy', size = 220, still = false, wear = null }) {
  const sp = C.species[species] || Object.values(C.species)[0];
  const col = C.colors[color] || Object.values(C.colors)[0];
  const div = document.createElement('div');
  div.className = 'pet' + (still ? ' still' : '');
  div.dataset.mood = mood;
  div.dataset.species = species;
  div.style.cssText = `--pet-main:${col.main};--pet-shade:${col.shade};--pet-belly:${col.belly};--pet-line:#3b2b4a;width:${size}px;height:${size}px`;
  if (sp.raster) {
    div.innerHTML = rasterSVG(sp, species);
    paintRaster(div, sp, species, col);
  } else if (sp.art) {
    const fill = svg => { div.innerHTML = svg; dressPet(div, wear); };
    if (artCache.has(sp.art)) fill(artCache.get(sp.art));
    else {
      div.innerHTML = placeholderSVG(sp.shape);
      fetch(sp.art).then(r => r.ok ? r.text() : Promise.reject(r.status))
        .then(svg => { artCache.set(sp.art, svg); fill(svg); })
        .catch(e => console.warn('pet art failed to load, using placeholder', sp.art, e));
    }
  } else div.innerHTML = placeholderSVG(sp.shape);
  dressPet(div, wear);
  return div;
}

// ---------------- picture pets ----------------
// A picture pet is one transparent picture per mood (see tools/prep-pets.py), stacked in the same .mood groups the SVG pets use.
// Colours are applied by recolouring the body pixels only (outline, eyes, cheeks and belly are left alone), so one picture gives every colour.
const MOOD_FILE = { happy: 'base', excited: 'excited', hungry: 'sad', bored: 'sad', missed: 'sad', sleepy: 'sleepy', messy: 'base' };
const fileFor = (r, mood) => { const f = MOOD_FILE[mood]; return r.files.includes(f) ? f : 'base'; };

function rasterSVG(sp, species) {
  const r = sp.raster;
  const moods = MOODS.map(m => {
    const f = fileFor(r, m);
    const mud = m === 'messy' ? `<g fill="#7a5230" opacity=".8"><ellipse cx="${r.slots.body[0] - 18}" cy="${r.slots.body[1]}" rx="9" ry="6"/><ellipse cx="${r.slots.body[0] + 14}" cy="${r.slots.body[1] + 14}" rx="7" ry="5"/><ellipse cx="${r.slots.face[0] + 22}" cy="${r.slots.face[1] + 8}" rx="5" ry="4"/></g>` : '';
    return `<g class="mood mood-${m}"><image class="pic" data-file="${f}" href="${r.dir}${f}.webp" x="0" y="0" width="200" height="200"/>${mud}</g>`;
  }).join('');
  const sl = r.slots;
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse class="shadow" cx="100" cy="191" rx="52" ry="7" fill="#000" opacity=".12"/>
  <g class="bob">${moods}
    <g class="slot slot-body" data-x="${sl.body[0]}" data-y="${sl.body[1]}"></g>
    <g class="slot slot-neck" data-x="${sl.neck[0]}" data-y="${sl.neck[1]}"></g>
    <g class="slot slot-face" data-x="${sl.face[0]}" data-y="${sl.face[1]}"></g>
    <g class="slot slot-hat" data-x="${sl.hat[0]}" data-y="${sl.hat[1]}"></g>
    <g class="slot slot-held" data-x="${sl.held[0]}" data-y="${sl.held[1]}"></g>
    <g class="slot slot-effect"></g>
  </g>
</svg>`;
}

const recolorCache = new Map();   // "species|file|colour" -> picture URL (or a promise of one)
function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: mx === 0 ? 0 : d / mx, v: mx };
}
function hsv2rgb(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}

/** Recolour the body pixels of a picture. Returns a promise of an object URL. */
export function recolorPicture(url, rc, col) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
      const im = cx.getImageData(0, 0, cv.width, cv.height), px = im.data;
      const T = hexToHsv(col.main), W = cv.width, H = cv.height;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 8) continue;
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, s = mx === 0 ? 0 : d / mx, v = mx;
        let w = 0;
        if (rc.mode === 'hue') {
          if (s < rc.smin || v < rc.vmin) continue;
          const h = (d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
          const dh = Math.min(Math.abs(h - rc.h), 360 - Math.abs(h - rc.h));
          w = Math.max(0, Math.min(1, (rc.tol - dh) / (rc.tol * 0.3)));
        } else {
          if (s > rc.smax || v < rc.vlo || v > rc.vhi) continue;
          w = 1;
        }
        if (w <= 0) continue;
        const y = ((i / 4) / W | 0) / H;
        const th = col.gradient ? (340 - 300 * Math.max(0, Math.min(1, (y - 0.1) / 0.8)) + 360) % 360 : T.h;
        const ts = col.gradient ? 0.5 : T.s;
        const ns = rc.mode === 'hue' ? Math.min(1, s / rc.s * ts) : ts * (0.6 + 0.4 * (1 - v));
        const nv = Math.min(1, v / rc.v * Math.max(T.v, 0.22));
        const [nr, ng, nb] = hsv2rgb(th, ns, nv);
        px[i] = px[i] + (nr - px[i]) * w; px[i + 1] = px[i + 1] + (ng - px[i + 1]) * w; px[i + 2] = px[i + 2] + (nb - px[i + 2]) * w;
      }
      cx.putImageData(im, 0, 0);
      cv.toBlob(bl => bl ? resolve(URL.createObjectURL(bl)) : reject(new Error('toBlob')), 'image/png');
    };
    img.onerror = reject;
    img.src = url;
  });
}

function paintRaster(div, sp, species, col) {
  const r = sp.raster, rc = r.recolor;
  if (!rc || col.original) return;
  for (const im of div.querySelectorAll('image.pic')) {
    const f = im.dataset.file, key = `${species}|${f}|${col.main}|${col.gradient ? 'g' : ''}`;
    const hit = recolorCache.get(key);
    if (typeof hit === 'string') { im.setAttribute('href', hit); continue; }
    let pr = hit;
    if (!pr) { pr = recolorPicture(r.dir + f + '.webp', rc, col); recolorCache.set(key, pr); pr.then(u => recolorCache.set(key, u)).catch(() => recolorCache.delete(key)); }
    pr.then(u => im.setAttribute('href', u)).catch(() => {});
  }
}

// Wearables go into the slot groups. An item with "art" (an SVG/PNG path) is drawn as an image; otherwise its emoji.
const SLOT_SIZE = { hat: 58, face: 46, neck: 34, body: 60, held: 48, effect: 26 };
export function dressPet(div, wear) {
  if (!wear) return;
  for (const [slot, id] of Object.entries(wear)) {
    const it = C.items[id];
    const g = div.querySelector(`.slot-${slot}`);
    if (!it || !g) continue;
    const x = +g.dataset.x || 100, y = +g.dataset.y || 100, s = SLOT_SIZE[slot] || 40;
    const one = (cx, cy, sz) => it.art
      ? `<image href="${it.art}" x="${cx - sz / 2}" y="${cy - sz / 2}" width="${sz}" height="${sz}"/>`
      : `<text x="${cx}" y="${cy}" font-size="${sz}" text-anchor="middle" dominant-baseline="central">${it.pic}</text>`;
    g.innerHTML = slot === 'effect' ? [[30, 40], [170, 50], [20, 130], [182, 120], [100, 14]].map(([a, b], i) => `<g class="fx fx${i}">${one(a, b, s)}</g>`).join('') : one(x, y, s);
  }
}

export function setMood(petDiv, mood) { if (petDiv) petDiv.dataset.mood = mood; }

// ---------------- placeholder art ----------------
const L = 'stroke="var(--pet-line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const EX = 78, EY = 108, EX2 = 122, MY = 134;

function eyes(kind) {
  const pair = f => f(EX) + f(EX2);
  switch (kind) {
    case 'open': return `<g class="blink">${pair(x => `<ellipse cx="${x}" cy="${EY}" rx="9" ry="11" fill="var(--pet-line)"/><circle cx="${x + 3}" cy="${EY - 4}" r="3.5" fill="#fff"/>`)}</g>`;
    case 'big': return `<g class="blink">${pair(x => `<ellipse cx="${x}" cy="${EY}" rx="11" ry="13" fill="var(--pet-line)"/><circle cx="${x + 4}" cy="${EY - 5}" r="4.5" fill="#fff"/><circle cx="${x - 3}" cy="${EY + 4}" r="2" fill="#fff"/>`)}</g>`;
    case 'star': return pair(x => `<path d="M${x} ${EY - 12} l3.5 8 8.5 1 -6.5 5.5 2 8.5 -7.5 -4.5 -7.5 4.5 2 -8.5 -6.5 -5.5 8.5 -1z" fill="#ffd23f" ${L} stroke-width="2.5"/>`);
    case 'half': return pair(x => `<ellipse cx="${x}" cy="${EY + 3}" rx="9" ry="7" fill="var(--pet-line)"/><path d="M${x - 11} ${EY - 1} h22" ${L}/>`);
    case 'squint': return `<path d="M${EX - 8} ${EY - 7} l12 7 -12 7" fill="none" ${L}/><path d="M${EX2 + 8} ${EY - 7} l-12 7 12 7" fill="none" ${L}/>`;
    case 'closed': return pair(x => `<path d="M${x - 10} ${EY} q10 9 20 0" fill="none" ${L}/>`);
  }
  return '';
}
function mouth(kind) {
  switch (kind) {
    case 'smile': return `<path d="M88 ${MY} q12 12 24 0" fill="none" ${L}/>`;
    case 'open': return `<path d="M86 ${MY - 2} q14 22 28 0 z" fill="#c94f6d" ${L}/>`;
    case 'hungry': return `<path d="M90 ${MY} q10 10 20 0 z" fill="#c94f6d" ${L}/><path d="M104 ${MY + 5} q3 9 6 0" fill="#7fd0ff" stroke="none"/>`;
    case 'flat': return `<path d="M90 ${MY + 2} h20" ${L}/>`;
    case 'wobble': return `<path d="M86 ${MY + 3} q5 -5 10 0 t10 0 t10 0" fill="none" ${L}/>`;
    case 'small': return `<path d="M94 ${MY + 1} q6 6 12 0" fill="none" ${L}/>`;
  }
  return '';
}
const cheeks = `<ellipse cx="66" cy="124" rx="8" ry="5" fill="#ff8fa3" opacity=".55"/><ellipse cx="134" cy="124" rx="8" ry="5" fill="#ff8fa3" opacity=".55"/>`;
const MOOD_FACES = {
  happy:   eyes('open') + mouth('smile') + cheeks,
  excited: eyes('star') + mouth('open') + cheeks,
  hungry:  eyes('open') + mouth('hungry'),
  bored:   eyes('half') + mouth('flat'),
  messy:   eyes('squint') + mouth('wobble') + `<g fill="#8a6a4a" opacity=".55"><circle cx="60" cy="150" r="7"/><circle cx="140" cy="160" r="9"/><circle cx="120" cy="88" r="5"/><circle cx="74" cy="168" r="5"/></g>`,
  sleepy:  eyes('closed') + mouth('small') + `<text x="150" y="70" font-size="26" font-weight="700" fill="var(--pet-line)" class="zzz">z</text><text x="166" y="50" font-size="18" font-weight="700" fill="var(--pet-line)" class="zzz z2">z</text>`,
  missed:  eyes('big') + mouth('small') + `<path d="M${EX - 6} ${EY + 14} q-3 8 0 12 q3 -4 0 -12z" fill="#7fd0ff"/>` + cheeks,
};

const SHAPES = {
  bird: {
    back: `<ellipse cx="38" cy="132" rx="22" ry="32" fill="var(--pet-shade)" ${L} transform="rotate(-20 38 132)" class="wing-l"/><ellipse cx="162" cy="132" rx="22" ry="32" fill="var(--pet-shade)" ${L} transform="rotate(20 162 132)" class="wing-r"/>`,
    ears: `<path d="M92 62 q-6 -26 4 -34 q2 18 6 30 q4 -22 18 -26 q-6 16 -10 30" fill="var(--pet-main)" ${L}/>`,
    nose: `<path d="M92 118 l8 12 8 -12 z" fill="#ffa53b" ${L} stroke-width="3"/>`,
  },
  fox: {
    back: `<path d="M150 170 q52 -10 40 -70 q-6 -22 -24 -28 q12 34 -8 62 q-10 14 -18 18z" fill="var(--pet-main)" ${L}/><path d="M184 92 q-4 -14 -18 -20 q6 14 4 26z" fill="#fff" stroke="none"/>`,
    ears: `<path d="M50 84 l6 -54 36 34 z" fill="var(--pet-main)" ${L}/><path d="M150 84 l-6 -54 -36 34 z" fill="var(--pet-main)" ${L}/><path d="M60 72 l3 -26 18 17z M140 72 l-3 -26 -18 17z" fill="var(--pet-belly)"/>`,
    nose: `<ellipse cx="100" cy="124" rx="6" ry="4.5" fill="var(--pet-line)"/><path d="M100 76 l3.5 7.5 8 .8 -6 5.2 1.8 8 -7.3 -4.2 -7.3 4.2 1.8 -8 -6 -5.2 8 -.8z" fill="#ffe36b" stroke="none"/>`,
  },
  bunny: {
    back: `<circle cx="160" cy="166" r="16" fill="#fff" ${L}/>`,
    ears: `<ellipse cx="74" cy="40" rx="15" ry="38" fill="var(--pet-main)" ${L} transform="rotate(-10 74 40)" class="ear-l"/><ellipse cx="126" cy="40" rx="15" ry="38" fill="var(--pet-main)" ${L} transform="rotate(10 126 40)" class="ear-r"/><ellipse cx="74" cy="42" rx="7" ry="26" fill="var(--pet-belly)" transform="rotate(-10 74 42)"/><ellipse cx="126" cy="42" rx="7" ry="26" fill="var(--pet-belly)" transform="rotate(10 126 42)"/>`,
    nose: `<path d="M95 121 h10 l-5 6z" fill="#ff8fa3" ${L} stroke-width="2.5"/>`,
  },
  turtle: {
    back: `<path d="M34 140 q0 -76 66 -80 q66 4 66 80 z" fill="var(--pet-shade)" ${L}/><path d="M70 92 l30 -14 30 14 v26 l-30 14 -30 -14z" fill="none" stroke="var(--pet-belly)" stroke-width="4" opacity=".7"/>`,
    ears: '',
    nose: `<circle cx="96" cy="122" r="2" fill="var(--pet-line)"/><circle cx="104" cy="122" r="2" fill="var(--pet-line)"/>`,
  },
  frog: {
    back: '',
    ears: `<circle cx="70" cy="70" r="24" fill="var(--pet-main)" ${L}/><circle cx="130" cy="70" r="24" fill="var(--pet-main)" ${L}/><circle cx="70" cy="70" r="14" fill="#fff"/><circle cx="130" cy="70" r="14" fill="#fff"/>`,
    nose: '',
  },
  bear: {
    back: '',
    ears: `<circle cx="52" cy="66" r="20" fill="var(--pet-main)" ${L}/><circle cx="148" cy="66" r="20" fill="var(--pet-main)" ${L}/><circle cx="52" cy="66" r="10" fill="var(--pet-belly)"/><circle cx="148" cy="66" r="10" fill="var(--pet-belly)"/>`,
    nose: `<ellipse cx="100" cy="126" rx="16" ry="11" fill="var(--pet-belly)"/><ellipse cx="100" cy="121" rx="6" ry="4.5" fill="var(--pet-line)"/>`,
  },
};

export function placeholderSVG(shape) {
  const s = SHAPES[shape] || SHAPES.bear;
  const moods = MOODS.map(m => `<g class="mood mood-${m}">${MOOD_FACES[m]}</g>`).join('');
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse class="shadow" cx="100" cy="190" rx="56" ry="8" fill="#000" opacity=".12"/>
  <g class="bob">
    <g class="layer-back">${s.back}</g>
    <g class="layer-ears">${s.ears}</g>
    <g class="layer-body">
      <ellipse cx="72" cy="180" rx="16" ry="9" fill="var(--pet-shade)" ${L}/><ellipse cx="128" cy="180" rx="16" ry="9" fill="var(--pet-shade)" ${L}/>
      <ellipse cx="100" cy="122" rx="64" ry="60" fill="var(--pet-main)" ${L}/>
      <path d="M50 150 q50 40 100 0" fill="none" stroke="var(--pet-shade)" stroke-width="6" opacity=".35"/>
    </g>
    <g class="layer-belly"><ellipse cx="100" cy="150" rx="36" ry="26" fill="var(--pet-belly)"/></g>
    <g class="layer-face">${s.nose}${moods}</g>
    <g class="slot slot-body" data-x="100" data-y="150"></g>
    <g class="slot slot-neck" data-x="100" data-y="160"></g>
    <g class="slot slot-face" data-x="100" data-y="108"></g>
    <g class="slot slot-hat" data-x="100" data-y="62"></g>
    <g class="slot slot-held" data-x="166" data-y="150"></g>
    <g class="slot slot-effect"></g>
  </g>
</svg>`;
}
