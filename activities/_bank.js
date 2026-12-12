// Mixed review questions from the open units (vocabulary, grammar and Pet Talk answers). Used by Quiz Arena and Peiron Race.
import { el } from '../js/ui.js';
import { shuffle, pick } from '../js/util.js';
import { opts } from './_quiz.js';

export function vocabQ(ctx) {
  const pool = ctx.words.filter(w => w.ja);
  const w = pick(pool);
  const wrong = shuffle(pool.filter(x => x.ja !== w.ja && x.t !== w.t)).slice(0, 2).map(x => x.t);
  return { prompt: el('div.fc-prompt', w.pic ? el('div.fc-pic.small', w.pic) : null, el('div.fc-ja', w.ja)), options: opts(w.t, wrong) };
}
export function grammarQ(ctx) {
  const open = ctx.core.openUnitIds();
  const pool = ctx.C.grammar.filter(g => open.includes(g.unit));
  const g = pick(pool.length ? pool : ctx.C.grammar);
  return { prompt: el('div.fc-prompt', el('div.fc-q', g.s.replace('___', '＿＿'))), options: opts(g.a[0], g.a.slice(1)) };
}
export function talkQ(ctx) {
  const open = ctx.core.openUnitIds().filter(id => ctx.C.pettalk[id]);
  const q = pick(ctx.C.pettalk[pick(open.length ? open : ['nh5-u1'])]);
  return { prompt: el('div.fc-prompt', el('div.fc-q', q.q)), options: opts(q.a[0], q.a.slice(1)), cols: 1 };
}
export function mixedQ(ctx) { return pick([vocabQ, vocabQ, grammarQ, talkQ])(ctx); }
