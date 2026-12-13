#!/usr/bin/env python3
"""Turns generated pet pictures into the game's pet assets.

Input : <src>/<species>/{base,sad,sleepy,excited}.png   (white background, one pet per picture; only base is required)
Output: assets/pets/<species>/{base,sad,sleepy,excited}.webp  (transparent, same canvas for every mood)
        data/pets-raster.json  (recolour settings + wearable anchor points per species)
Usage : python3 tools/prep-pets.py <src-folder>      (needs: pip install pillow numpy scipy)
Then run: node tools/build-precache.mjs
Hand-tune anchors in data/pet-anchors.json (they override the guessed ones).
"""
import sys, json, colorsys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
CANVAS = 400            # output size (square); the game scales it
FIT_W, FIT_H, FEET = 340, 330, 382
MOODS = ['base', 'sad', 'sleepy', 'excited']

def cutout(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    near = a.min(axis=2) > 238
    lab, _ = ndi.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    bg = ndi.binary_dilation(bg, iterations=1) & (a.min(axis=2) > 200)
    alpha = ndi.gaussian_filter(np.where(bg, 0, 255).astype(float), 0.8).astype(np.uint8)
    return Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')

def analyse(img):
    a = np.asarray(img).astype(float)
    solid = a[..., 3] > 250
    rgb = a[..., :3] / 255
    mx, mn = rgb.max(2), rgb.min(2)
    v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    fill = solid & (v > 0.3)
    col = fill & (s > 0.14)
    if col.sum() > 0.3 * max(fill.sum(), 1):
        hist, edges = np.histogram(h[col], bins=72, range=(0, 360), weights=s[col])
        hist = np.convolve(np.r_[hist[-2:], hist, hist[:2]], np.ones(5) / 5, 'same')[2:-2]
        pk = edges[hist.argmax()] + 2.5
        dh = np.minimum(abs(h - pk), 360 - abs(h - pk))
        body = col & (dh < 18)
        smed = float(np.median(s[body])); vmed = float(np.median(v[body]))
        body &= s > 0.6 * smed
        return {'mode': 'hue', 'h': round(float(pk), 1), 'tol': 18, 'smin': round(0.6 * smed, 3), 'vmin': 0.3,
                's': round(smed, 3), 'v': round(float(np.median(v[body])), 3)}
    neutral = solid & (s < 0.2)
    vals = v[neutral & (v > 0.08)]
    lo, hi = np.percentile(vals, [10, 90]) if vals.size else (0.1, 0.9)
    return {'mode': 'neutral', 'smax': 0.2, 'vlo': round(float(lo) - 0.04, 3), 'vhi': round(float(hi) + 0.04, 3), 'v': round(float(np.median(vals)), 3) if vals.size else 0.5}

def main(src):
    src = Path(src); anchors = {}
    hand = json.loads((ROOT / 'data/pet-anchors.json').read_text()) if (ROOT / 'data/pet-anchors.json').exists() else {}
    out = {}
    for sd in sorted(p for p in src.iterdir() if p.is_dir()):
        sp = sd.name
        if not (sd / 'base.png').exists(): continue
        imgs = {m: cutout(sd / f'{m}.png') for m in MOODS if (sd / f'{m}.png').exists()}
        bx0, by0, bx1, by1 = imgs['base'].getchannel('A').point(lambda x: 255 if x > 40 else 0).getbbox()
        scale = min(FIT_W / (bx1 - bx0), FIT_H / (by1 - by0))
        files = []
        for m, im in imgs.items():
            x0, y0, x1, y1 = im.getchannel('A').point(lambda x: 255 if x > 40 else 0).getbbox()
            w, h = int((x1 - x0) * scale), int((y1 - y0) * scale)
            piece = im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS)
            canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
            px = int(CANVAS / 2 - w / 2); py = FEET - h
            canvas.alpha_composite(piece, (max(px, 0), max(py, 0)))
            d = ROOT / 'assets/pets' / sp; d.mkdir(parents=True, exist_ok=True)
            canvas.save(d / f'{m}.webp', 'WEBP', quality=88, method=6)
            files.append(m)
            if m == 'base': base_box = (px, py, px + w, py + h); base_canvas = canvas
        px0, py0, px1, py1 = base_box
        cx = (px0 + px1) / 2; hh = py1 - py0
        k = 200 / CANVAS
        guess = {'hat': [cx * k, (py0 + 0.05 * hh) * k], 'face': [cx * k, (py0 + 0.33 * hh) * k], 'neck': [cx * k, (py0 + 0.52 * hh) * k],
                 'body': [cx * k, (py0 + 0.72 * hh) * k], 'held': [min(px1 * k + 6, 190), (py0 + 0.7 * hh) * k]}
        slots = {s: [round(v, 1) for v in xy] for s, xy in {**guess, **hand.get(sp, {}).get('slots', {})}.items()}
        out[sp] = {'dir': f'assets/pets/{sp}/', 'files': files, 'recolor': hand.get(sp, {}).get('recolor') or analyse(base_canvas), 'slots': slots,
                   'scale': hand.get(sp, {}).get('scale', 1)}
        print(sp, files, out[sp]['recolor'])
    (ROOT / 'data/pets-raster.json').write_text(json.dumps(out, indent=1))

if __name__ == '__main__':
    main(sys.argv[1])
