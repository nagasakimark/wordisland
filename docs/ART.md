# Putting real pet art in

The pets are placeholders drawn in code (`js/petart.js`). Real art drops in per species without touching any other code.

1. Make one SVG per species, viewBox `0 0 200 200`, pet standing with feet near y = 185.
2. Use these CSS variables for colour so every colour and Paint Brush is a palette swap:
   `var(--pet-main)`, `var(--pet-shade)`, `var(--pet-belly)`, `var(--pet-line)`.
   Fixed colours (eyes, a beak, star markings) can stay as plain colours.
3. Group the drawing with these class names:
   - `layer-back`, `layer-body`, `layer-belly`, `layer-ears`, `layer-face` (any shapes inside)
   - one group per mood: `mood mood-happy`, `mood mood-excited`, `mood mood-hungry`, `mood mood-bored`,
     `mood mood-messy`, `mood mood-sleepy`, `mood mood-missed`. Only the current mood is shown.
   - optional animation hooks: `bob` (whole pet, gentle idle bob), `blink` (eyes), `wing-l`, `wing-r`.
   - empty anchor groups for wearables (Phase 2): `slot slot-hat`, `slot slot-face`, `slot slot-neck`,
     `slot slot-body`, `slot slot-held`, each with `data-x` and `data-y` where the item's centre goes.
4. Save it as `assets/pets/<species>.svg` and set `"art": "assets/pets/<species>.svg"` for that species in `data/species.json`.
5. Run `node tools/build-precache.mjs` and push.

The easiest start is to copy what `placeholderSVG()` in `js/petart.js` outputs for a species (open the app, right-click the pet, Inspect, copy the `<svg>`), then redraw inside the same groups. The art tests in the project's `art-test/` folder (the Chirpa generator and the v3 star fox) already use CSS colour variables, so they need the mood groups and slot groups added.


## Picture pets (the current art)

The twelve real pets are single pictures, not layered SVGs. Pipeline:

1. Generate each pet on a plain white background (one pose, centred), plus optional mood pictures that are exact copies with only the face and small details changed: `base`, `sad` (used for hungry, bored and missed), `sleepy`, `excited`. Only `base` is required; missing moods fall back to `base`.
2. Put them in `<src>/<species>/base.png`, `sad.png`, `sleepy.png`, `excited.png`.
3. Run `python3 tools/prep-pets.py <src>` (needs pillow, numpy, scipy). It cuts out the background, puts every mood on the same canvas, writes `assets/pets/<species>/*.webp` and `data/pets-raster.json` (recolour settings and where hats, glasses and so on sit).
4. Fix anything the script guessed wrong in `data/pet-anchors.json` (per species: `slots`, `recolor`, `scale`) and run it again. Then `node tools/build-precache.mjs`.
5. Look at every pet, mood, colour and accessory at once: serve the folder and open `tools/pet-preview.html` (add `?wear=1` for accessories, `?species=nyx` for one).

Colours are applied in the browser by recolouring only the body pixels (see `recolorPicture` in `js/petart.js`), so outlines, eyes and belly stay as drawn and every colour and paint brush works for every pet. A wearable can be a transparent PNG/WebP: set `"art"` on the item in `data/items.json`; it is placed at the species' anchor for its slot.
