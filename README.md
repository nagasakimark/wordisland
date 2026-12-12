# Word Island

An English study island for New Horizon 5 and 6 students. Each student keeps a virtual pet and earns coins by practising English. It is a plain static site (HTML, CSS and JavaScript modules, no build step) for GitHub Pages. **Every save stays on the student's own Chromebook.** Nothing is ever sent anywhere: no accounts, no analytics, no outside fonts or scripts.

This is **Phase 1** of the build plan: a pet you can keep.

## What's in Phase 1

- **Adoption**: 6 species, 6 colours, typed English name, birthday ("When is your birthday?"), grade 5 or 6.
- **Pet care**: Full, Fun and Clean needs shown as faces. Feed, Play, Bath and Pet Talk. Moods with speech bubbles in target grammar. Pets never get ill or leave; needs stop dropping after 2 days away, and a long absence brings a "Welcome back" gift.
- **Island map** with 5 open areas (Home, Town Square, Market Street, Library, Game Corner) and 6 signposted "Opening soon!" areas.
- **Activities**: Flashcards (spaced repetition, earns stickers), Wordle (textbook words, one daily puzzle plus practice), Word Push (Mark's game, embedded), Pet Talk (3 a day).
- **Economy**: one place for all coin rules (`js/economy.js`, numbers in `data/economy.json`), gentle tapering, guesses pay nothing, rested bonus for time away.
- **Shops**: Food and Toy shops with daily stock, "Shop talk" dialogue on the first purchase each day, Community Kitchen for pets in need, bag with sell-back.
- **Town Square**: Wishing Fountain (one gift a day, missed gifts wait, up to 3).
- **Sticker album** of words mastered in Flashcards.
- **Saving**: IndexedDB with daily snapshots, a localStorage copy, a recovery screen, persistent storage request, and the **Save Book** file (Settings) that students keep in Downloads.
- **Offline app**: installable on the Chromebook shelf, works offline after the first visit.

## For Mark: everyday changes

| To change | Edit | Then |
|---|---|---|
| When a unit opens | `data/units.json` (MM-DD dates, school year April to March) | push |
| Coin rules | `data/economy.json` | `node tools/economy-sim.mjs` to check, then push |
| Shop items and prices | `data/items.json` | sim, then push |
| Pet Talk questions | `data/pettalk.json` (first answer is the right one) | push |
| Word pictures | `data/emoji.json` | `node tools/build-words.mjs <path to type/data/words.js>` |
| Word lists | Typing Master's `data/words.js` | `node tools/build-words.mjs <path>` |

After changing any file, run `node tools/build-precache.mjs` so the offline app picks up the new version (students get it on their next visit even if you forget, but it is quicker with this).

## Run it locally

```
python3 -m http.server 8080      # then open http://localhost:8080
npm test                          # Node's built-in test runner, no installs needed
node tools/economy-sim.mjs        # how many visits each item takes
```

In the browser console, `__wi.core.S` is the current save.

## How it's built

```
index.html, css/style.css
js/main.js          start-up, top bar, router (#/home, #/market/food, #/play/wordle ...)
js/core.js          the save in memory and every rule that changes coins, items and pets
js/economy.js       coin rules (pure, tested)
js/pet.js           needs and moods (pure, tested)
js/srs.js           flashcard scheduling (pure, tested)
js/unlock.js        which units are open (pure, tested)
js/savefile.js      save format, versions, migrations, Save Book (pure, tested)
js/save.js          IndexedDB, snapshots, persistent storage, download/upload
js/petart.js        pet drawing: THE ART SWAP POINT (see docs/ART.md)
js/scenes/          map and area screens, home, adoption, settings
activities/         one file per activity, same small interface
data/               words, units, items, species, economy, pet talk
tools/              build-words, port-wordpush, build-precache, economy-sim
tests/              node --test; tests/fixtures holds old save files that must keep loading
```

**Activity interface.** Each activity exports `start(ctx)`. `ctx` gives it `root` (its container), `words` (the open units' words), `S`, `C`, `speak()`, and `finish(result)`. An activity never pays coins itself: it reports `{ activity, seconds, answered, correct, guesses, firstClear, personalBest, skill }` and the core decides the reward and shows the reward screen. To add a game, add `activities/<name>.js`, a spot in `js/scenes/world.js`, and its name in `ACTIVITY_NAMES` / `ACTIVITY_HOME`.

**Saves never break.** Every save has a version number. To change the save shape, bump `SAVE_VERSION` in `js/savefile.js`, add a migration, and put an old `.petsave` in `tests/fixtures/`.

**Voice.** Words are spoken with on-device voices only (`localService`), because some ChromeOS voices are online. Recorded files can replace them: put `assets/audio/<word>.mp3` and list the names in `data/audio.json`.

## Credits

Word lists from Typing Master (nagasakimark/type). Word Push by Mark (nagasakimark/wordpush; Kenney CC0 tiles and sounds). Wordle guess list from New Horizon Wordle (nagasakimark/wordle). Unit pictures from Typing Master.
