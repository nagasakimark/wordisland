// Story Corner: short illustrated stories about island pets, then 3 questions.
import { el, t, button, sayable } from '../js/ui.js';
import { sfx } from '../js/sfx.js';
import { runQuiz, opts } from './_quiz.js';

export function start(ctx) {
  const { root, C, S, core } = ctx;
  const open = core.openUnitIds();
  const list = C.stories.filter(s => open.includes(s.unit));
  S.games.stories = S.games.stories || { read: {} };
  const read = S.games.stories.read;
  root.replaceChildren(el('div.storylist', el('h2', t('Choose a story', 'おはなしを えらぼう')),
    el('div.item-grid', list.map(s => el('button.item-card.pickable', { onclick: () => readStory(s) }, el('div.item-pic', s.pages[0].pic), el('b', s.title),
      el('small', `${s.unit.slice(0, 3).toUpperCase()} Unit ${s.unit.slice(-1)}`), read[s.id] ? el('span.tag', 'Read') : null)))));
  function readStory(s) {
    let p = 0;
    const page = () => {
      const pg = s.pages[p];
      root.replaceChildren(el('div.story', el('h2', s.title), el('div.story-page', el('div.story-pic', pg.pic), el('p.story-text', sayable(pg.text))),
        el('div.row', p > 0 ? button('Back', 'もどる', () => { p--; page(); }, 'alt') : null, el('span.small', `${p + 1} / ${s.pages.length}`),
          button(p < s.pages.length - 1 ? 'Next' : 'Questions', p < s.pages.length - 1 ? 'つぎへ' : 'もんだいへ', () => { sfx('tap'); if (p < s.pages.length - 1) { p++; page(); } else quiz(); }, 'big'))));
    };
    const quiz = () => {
      const first = !read[s.id];
      runQuiz(ctx, { activity: 'stories', skill: 'ears', extra: { firstClear: first },
        items: s.questions.map(q => ({ prompt: el('div.fc-prompt', el('div.fc-q', q.q)), options: opts(q.a[0], q.a.slice(1)), cols: 1 })),
        onDone: (res) => { read[s.id] = 1; core.bump('stories'); res.seconds = Math.max(res.seconds, 120); ctx.finish(res, { title: `${res.correct} / 3 right!`, titleJa: 'よくできました！' }); } });
    };
    page();
  }
}
export const noReplay = true;
