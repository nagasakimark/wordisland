# Word Island: teacher guide

Word Island is a website. Each student's pet and coins live only in that student's browser on their own Chromebook. Nothing is sent to you, to Google, or anywhere else, so there is no class list, no login and no teacher dashboard.

## 1. Put it online (once)

1. On GitHub, open the `wordisland` repository, then **Settings → Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and press **Save**.
3. After a minute the site is at `https://nagasakimark.github.io/wordisland/`.
4. Students open that link in Chrome. Chrome offers "Install Word Island" in the address bar; installing puts it on the shelf and lets it work offline.

## 2. The first lesson (about 10 minutes)

1. Students open the link and adopt a pet: species, colour, an English name, their birthday ("When is your birthday?") and their grade.
2. Show them the island map. Areas with a sign are "Opening soon!" and open as the class reaches those units.
3. Show **Settings → Make a Save Book**. The file goes to Downloads. Ask them to make a new one about once a month (the app reminds them).

## 3. Opening units during the year

`data/units.json` holds the date each textbook unit opens, as month-day in the school year (April to March). The dates in it now are guesses. Change them to your real timing:

```json
"nh5-u1": "04-10",
"nh5-u2": "05-15"
```

A unit opens for everyone on that date. Grade 5 students see NH5 units. Grade 6 students see all of NH5 and the NH6 units that are open. Some areas wait for a unit (the `areas` list in the same file). For example the Pet Café opens with NH5 Unit 6 and the Sky Port with NH6 Units 3 to 5 or 7, so grade 5 students do not see the Sky Port yet.

To change a file: open it on GitHub, press the pencil, edit, and **Commit changes**. Students get the change the next time they open the site.

## 4. Adding or fixing words

Words come from Typing Master (`nagasakimark/type`, `data/words.js`). After you change that file, rebuild the list on any computer with Node.js:

```
node tools/build-words.mjs ../type/data/words.js
node tools/build-precache.mjs
```

Then commit `data/words.json` and `sw-files.js`. Word pictures are in `data/emoji.json`.

## 5. Recorded audio (optional)

Word Island does not use a computer voice. If you record words or sentences:

1. Save each as an mp3 in `assets/audio/`. The file name is the text in lower case, with every space or mark turned into a dash, for example `rice-ball.mp3`, `i-like-soccer.mp3` or `i-d-like-pizza.mp3` (for "I'd like pizza.").
2. Add the names (without `.mp3`) to the `files` list in `data/audio.json`.
3. Run `node tools/build-precache.mjs` and commit.

Words with a recording get a 🔊 button, Flashcards adds listening questions for them, and the Listening Booth in the Library opens once there are recordings.

## 6. When a student loses their pet

The app keeps several copies on the Chromebook (a main save, three daily snapshots and a backup copy). If the main save breaks, a recovery screen offers the newest good copy.

If the browser data was wiped (for example the Chromebook was reset):

1. Open Word Island, go to **Settings → Load a Save Book**.
2. Choose the newest `.petsave` file from Downloads (or Google Drive if they saved it there).

If there is no Save Book, the pet cannot be brought back, because no copy exists anywhere else. Students can adopt again; this is why the monthly Save Book matters.

## 7. Good to know

- **Coins** come from correct answers, not speed or guessing. Answers tapped too fast to have been read pay nothing. Repeating one game all day pays less and less; coming back another day pays a rested bonus.
- **No pressure.** Pets never get sick or run away. Needs stop dropping after 2 days, so after a holiday a pet is just a little hungry, and there is a welcome-back gift.
- **Japanese hints** are on by default. Students can turn them off in Settings when they are ready. Settings also has big text and sound on/off.
- **Printing.** Pet Card and Memory Book have a Print button (good for the end of the year).
- **Privacy.** The site loads nothing from other websites. Its files, including the drawing robot, are all in the repository.
- **Changing coin prices.** Edit `data/economy.json` or `data/items.json`, then run `node tools/economy-sim.mjs` to see how many visits each item takes.
