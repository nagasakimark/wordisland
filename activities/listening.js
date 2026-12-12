// Listening Booth: hear a recorded word or sentence, choose what it means. Only uses recorded audio (no text-to-speech).
import { el, t } from '../js/ui.js';
import { hasAudio } from '../js/speech.js';
import { shuffle } from '../js/util.js';
import { runQuiz, opts } from './_quiz.js';

export function start(ctx) {
  const { C, speak } = ctx;
  const sentences = ctx.unitIds.flatMap(id => C.unitById[id].sentences.map(s => ({ en: s.t, ja: s.ja })));
  const words = ctx.words.map(w => ({ en: w.t, ja: w.ja, pic: w.pic }));
  const pool = [...sentences, ...words].filter(x => x.ja && hasAudio(x.en));
  if (pool.length < 4) { ctx.root.replaceChildren(el('p', t('Recorded audio is needed for this activity.', 'おんせいが ひつようです。'))); return; }
  const items = shuffle(pool).slice(0, 8).map(x => {
    const wrong = shuffle(pool.filter(y => y.ja !== x.ja)).slice(0, 3).map(y => (y.pic ? y.pic + ' ' : '') + y.ja);
    return { prompt: el('div.fc-prompt', el('button.listen-big', { onclick: () => speak(x.en) }, '🔊'), el('p.small', t('Listen. What does it mean?', 'きいて、いみを えらぼう。'))),
      options: opts((x.pic ? x.pic + ' ' : '') + x.ja, wrong), reveal: x.en, onShow: () => setTimeout(() => speak(x.en), 250) };
  });
  runQuiz(ctx, { activity: 'listening', skill: 'ears', items });
}
