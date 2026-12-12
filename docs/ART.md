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
