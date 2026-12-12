// Part-time jobs (Job Centre): short tasks that use the textbook's language. Each job gives a job outfit the first time.
import { el, t, button, sayable } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle, pick } from '../js/util.js';
import { numberWords } from '../js/words-en.js';
import { JOBS } from '../js/scenes/world.js';

const BREADS = [['bread', '🍞'], ['croissant', '🥐'], ['bagel', '🥯'], ['pie', '🥧'], ['cake', '🍰'], ['donut', '🍩']];
const FLOWERS = { red: '🌹', yellow: '🌻', pink: '🌸', white: '🤍', purple: '🪻', orange: '🧡' };
const plural = (w, n) => n === 1 ? w : w === 'bread' ? 'bread' : w + 's';

export function start(ctx) {
  const id = JOBS[ctx.args[0]] ? ctx.args[0] : 'baker';
  const job = JOBS[id];
  const { root, core, S, C } = ctx;
  let task = 0, correct = 0, answered = 0, guesses = 0;
  const TASKS = 5, start = Date.now();
  const next = () => {
    if (task >= TASKS) {
      core.bump('jobs'); core.bump('job.' + id);
      const first = S.stats['job.' + id] === 1;
      if (first && job.outfit) core.give(job.outfit);
      return ctx.finish({ activity: 'job', seconds: (Date.now() - start) / 1000, answered, correct, guesses, skill: 'ears', xp: correct, firstClear: first },
        { title: `Good work, ${job.name.toLowerCase()}!`, titleJa: 'おつかれさま！', lines: first && job.outfit ? [t(`You got a job outfit: ${C.items[job.outfit].pic} ${job.outfit}!`, 'しごとの ふくを もらった！')] : [] });
    }
    task++;
    ({ baker, mail, florist })[id]();
  };
  const header = sub => el('div.job-head', el('span.big-emoji.small', job.icon), el('h2', t(`${job.name} (${task}/${TASKS})`, job.ja)), el('p.small', sub));
  const counter = (items, want, onDone) => {
    const counts = Object.fromEntries(items.map(([k]) => [k, 0]));
    let wrong = false; const shown = Date.now();
    const box = el('div.job-counter');
    const draw = () => box.replaceChildren(...items.map(([k, pic]) => el('div.count-item', el('button.count-btn', { onclick: () => { counts[k] = Math.max(0, counts[k] - 1); draw(); } }, '−'),
      el('div.count-pic', pic, el('b', counts[k])), el('button.count-btn', { onclick: () => { counts[k] = Math.min(9, counts[k] + 1); sfx('pop'); draw(); } }, '+'), el('small', k))));
    draw();
    return el('div', box, el('div.row', button('Here you are!', 'はい、どうぞ！', () => {
      const ok = items.every(([k]) => counts[k] === (want[k] || 0));
      if (!ok) { wrong = true; sfx('bad'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); return; }
      answered++; if (!wrong) { if (Date.now() - shown < 2000) guesses++; else correct++; }
      sfx('good'); onDone();
    }, 'big')));
  };
  function baker() {
    const pickN = shuffle(BREADS).slice(0, task > 2 ? 2 : 1);
    const want = {}; pickN.forEach(([k]) => { want[k] = 1 + Math.floor(Math.random() * 3); });
    const line = `I'd like ${pickN.map(([k]) => `${numberWords(want[k])} ${plural(k, want[k])}`).join(' and ')}, please.`;
    root.replaceChildren(el('div.job', header(t('Give the customer the right bread.', 'ちゅうもん どおりに わたそう。')), el('div.bubble', '🧑 ', sayable(line)), counter(BREADS, want, next)));
  }
  function mail() {
    const countries = shuffle(Object.keys(C.countries)).slice(0, 4);
    const to = pick(countries), c = C.countries[to];
    const shown = Date.now(); let wrong = false;
    root.replaceChildren(el('div.job', header(t('Read the letter and put it in the right box.', 'てがみを よんで、ただしい はこに いれよう。')),
      el('div.letter', '✉️ ', el('b', `This letter is for a friend in ${to}.`)),
      el('div.choices.c4', countries.map(n => el('button.choice.mailbox', { onclick: e => {
        if (n === to) { answered++; if (!wrong) { if (Date.now() - shown < C.economy.guessMs) guesses++; else correct++; } sfx('good'); setTimeout(next, 400); }
        else { wrong = true; sfx('bad'); e.currentTarget.classList.add('wrong'); e.currentTarget.disabled = true; }
      } }, el('span.big', '📮'), el('b', C.countries[n].flag), n)))));
  }
  function florist() {
    const cols = shuffle(Object.keys(FLOWERS)).slice(0, 4);
    const pickN = shuffle(cols).slice(0, task > 2 ? 2 : 1);
    const want = {}; pickN.forEach(k => { want[k] = 1 + Math.floor(Math.random() * 3); });
    const line = `I'd like ${pickN.map(k => `${numberWords(want[k])} ${k} ${want[k] === 1 ? 'flower' : 'flowers'}`).join(' and ')}, please.`;
    root.replaceChildren(el('div.job', header(t('Make the bunch of flowers.', 'はなたばを つくろう。')), el('div.bubble', '👩 ', sayable(line)), counter(cols.map(k => [k, FLOWERS[k]]), want, next)));
  }
  next();
}
