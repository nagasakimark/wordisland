# Word Island

An English study island for New Horizon 5 and 6 students. Each student keeps a virtual pet and earns coins by practising English. It is a plain static site (HTML, CSS and JavaScript modules, no build step) for GitHub Pages. **Every save stays on the student's own Chromebook.** Nothing is ever sent anywhere: no accounts, no analytics, no outside fonts or scripts.

All four phases of the build plan are in. Art is still placeholder (code-drawn pets, emoji items); see `docs/ART.md` for how real art drops in. **Teachers: start with [docs/TEACHER.md](docs/TEACHER.md).**

## What's on the island

- **Home**: your pet, its room (furniture on a grid, wallpaper and floor), a Garden and a second room to unlock, Feed / Play / Bath / Talk, Wardrobe (6 slots plus colour brushes), Pet Card (printable "My favorite … is …" card), Badges (42), Memory Book (printable), Bag. Up to 3 pets.
- **Town Square**: Wishing Fountain, Notice Board (3 small tasks, no timers), one visitor a day who asks for an item, Post Office (stamp book and postcards), My Day (daily routine sentences), signpost.
- **Market Street**: Food, Toy, Clothes, Furniture, Paint shops with daily stock and shop talk; Community Kitchen.
- **Library**: Flashcards (spaced repetition, stickers), Sticker Album (page rewards), Story Corner (9 short stories), Phonics Pond, Listening Booth (opens only when recorded audio exists).
- **Game Corner**: Wordle, Word Push, Typing, Connections, Doodle Time (drawing robot, runs fully offline).
- **Pet Café**: serve 5 customers from their orders, with prices.
- **Sports Park**: Quiz Arena (ranks), Peiron Race.
- **Wild Park**: Map Quest (directions), Animal Homes.
- **Job Centre**: Baker, Mail Carrier, Florist part-time jobs, each with an outfit.
- **Sky Port** (grade 6 units): send your pet to 12 countries; it comes back after 30 minutes or next visit with a postcard, a stamp and a souvenir.
- **Festival Field**: yearly events (New Year, Graduation, Children's Day, Sports Day, Summer, Halloween, Christmas with an advent calendar), event shops, Witch's Soup.
- **Never punishing**: needs stop dropping after 2 days away, there are no streaks to lose, missed fountain gifts wait, and time away gives a rested bonus.
- **Saving**: IndexedDB with daily snapshots, a localStorage copy, a recovery screen, persistent storage, and the **Save Book** file (Settings) that students keep in Downloads.
- **Offline app**: installable on the Chromebook shelf, works offline after the first visit.

## For Mark: everyday changes

| To change | Edit | Then |
|---|---|---|
| When a unit opens | `data/units.json` (MM-DD dates, school year April to March) | push |
| Coin rules | `data/economy.json` | `node tools/economy-sim.mjs` to check, then push |
| Shop items and prices | `data/items.json` | sim, then push |
| Pet Talk questions | `data/pettalk.json` (first answer is the right one) | push |
| Stories | `data/stories.json` | push |
| Grammar questions (Arena, Race) | `data/grammar.json` | push |
| Events and their dates | `data/events.json` | push |
| Sky Port countries | `data/countries.json` | push |
| Recorded audio | `assets/audio/*.mp3` + `data/audio.json` | push |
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
js/progress.js      skills, stars, medals, badges, notice board, milestones
js/scenes/          map and area screens, home, wardrobe, adoption, settings
activities/         one file per activity, same small interface
data/               words, units, items, species, economy, pet talk
tools/              build-words, port-wordpush, build-precache, economy-sim
tests/              node --test; tests/fixtures holds old save files that must keep loading
```

**Activity interface.** Each activity exports `start(ctx)`. `ctx` gives it `root` (its container), `words` (the open units' words), `S`, `C`, `speak()`, and `finish(result)`. An activity never pays coins itself: it reports `{ activity, seconds, answered, correct, guesses, firstClear, personalBest, skill }` and the core decides the reward and shows the reward screen. To add a game, add `activities/<name>.js`, a spot in `js/scenes/world.js`, and an entry in the `ACTIVITIES` list there (name, Japanese name, icon, home area).

**Saves never break.** Every save has a version number. To change the save shape, bump `SAVE_VERSION` in `js/savefile.js`, add a migration, and put an old `.petsave` in `tests/fixtures/`.

**Audio.** Text-to-speech is not used. Recorded files play when they exist: put `assets/audio/<name>.mp3` (name from `fileFor()` in `js/speech.js`, e.g. `rice-ball`) and list the names in `data/audio.json`. Words with audio show a 🔊 button, and Flashcards adds listening questions for them.

## Credits

Word lists from Typing Master (nagasakimark/type). Word Push by Mark (nagasakimark/wordpush; Kenney CC0 tiles and sounds). Wordle guess list from New Horizon Wordle (nagasakimark/wordle). Unit pictures from Typing Master. Connections categories from nagasakimark/connections. Doodle Time uses TensorFlow.js (Apache 2.0) and the DoodleNet model from ml5 (MIT), both stored in `activities/doodle/`.
