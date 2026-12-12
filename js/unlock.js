// Which textbook units are open today. Pure, tested in tests/unlock.test.mjs.
export function schoolYearStart(now, startMonth = 4) {
  const d = new Date(now);
  const y = d.getMonth() + 1 >= startMonth ? d.getFullYear() : d.getFullYear() - 1;
  return { year: y, startMonth };
}
export function unlockTime(mmdd, now, startMonth = 4) {
  const { year } = schoolYearStart(now, startMonth);
  const [m, d] = mmdd.split('-').map(Number);
  const y = m >= startMonth ? year : year + 1;
  return new Date(y, m - 1, d).getTime();
}
/** grade 5: NH5 units only. grade 6: all NH5 + open NH6 units. */
export function openUnits(unitsCfg, grade, now = Date.now()) {
  const start = unitsCfg.schoolYearStartsMonth || 4;
  const out = [];
  for (const [id, mmdd] of Object.entries(unitsCfg.units)) {
    const book = id.split('-')[0];
    if (grade === 5 && book !== 'nh5') continue;
    if (grade === 6 && book === 'nh5') { out.push(id); continue; }
    if (now >= unlockTime(mmdd, now, start)) out.push(id);
  }
  return out;
}
/** The newest open unit in the student's own book: used by Pet Talk. */
export function currentUnit(unitsCfg, grade, now = Date.now()) {
  const book = grade === 6 ? 'nh6' : 'nh5';
  const open = openUnits(unitsCfg, grade, now).filter(id => id.startsWith(book));
  return open.length ? open[open.length - 1] : `${book}-u1`;
}
