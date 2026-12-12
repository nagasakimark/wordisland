// Shared multiple-choice round used by several activities.
// items: [{ prompt: Node, options: [{ label, ok }], reveal?: Node|string, cols?: 1|2|3 }]
import { el, t } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { shuffle } from '../js/util.js';

export function runQuiz(ctx, { activity, skill, items, title, titleJa, extra = {}, header = null, onDone = null }) {
  const { root, C } = ctx;
  let i = 0, correct = 0, guesses = 0, shown = 0;
  const start = Date.now();
  const next = () => {
    if (i >= items.length) {
      const res = { activity, seconds: (Date.now() - start) / 1000, answered: items.length, correct, guesses, skill, xp: correct, ...extra };
      if (onDone) return onDone(res, correct);
      return ctx.finish(res, { title: title ? title(correct, items.length) : `${correct} / ${items.length} right!`, titleJa: titleJa ? titleJa(correct, items.length) : `${items.length}もん ちゅう ${correct}もん せいかい！` });
    }
    const it = items[i];
    const opts = it.keepOrder ? it.options : shuffle(it.options);
    const buttons = opts.map(o => el('button.choice', { onclick: e => answer(o, e.currentTarget) }, o.label));
    root.replaceChildren(el(`div.quiz.${activity}`,
      header ? header() : null,
      el('div.fc-progress', items.map((_, k) => el(`span${k < i ? '.done' : k === i ? '.on' : ''}`))),
      el('div.fc-card', it.prompt), el(`div.choices.c${it.cols || (opts.length === 4 ? 2 : opts.length)}`, buttons)));
    shown = Date.now();
    it.onShow && it.onShow();
    function answer(o, btn) {
      const ms = Date.now() - shown;
      if (ms < C.economy.guessMs) guesses++; else if (o.ok) correct++;
      buttons.forEach(b => b.disabled = true);
      buttons[opts.findIndex(x => x.ok)].classList.add('right');
      if (!o.ok) btn.classList.add('wrong');
      sfx(o.ok ? 'good' : 'bad');
      it.onAnswer && it.onAnswer(o.ok);
      if (it.reveal) root.querySelector('.fc-card').append(el('div.fc-answer', it.reveal));
      i++;
      setTimeout(next, o.ok ? 1000 : 1900);
    }
  };
  next();
}
/** Build options from a right answer and wrong ones. */
export const opts = (right, wrongs) => [{ label: right, ok: true }, ...wrongs.map(w => ({ label: w, ok: false }))];
