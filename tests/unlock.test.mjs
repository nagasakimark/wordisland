import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openUnits, currentUnit } from '../js/unlock.js';
const cfg = JSON.parse(readFileSync(new URL('../data/units.json', import.meta.url)));
const d = (y, m, day) => new Date(y, m - 1, day).getTime();
test('grade 5 in December sees NH5 units 1 to 6', () => {
  assert.deepEqual(openUnits(cfg, 5, d(2026, 12, 12)), ['nh5-u1', 'nh5-u2', 'nh5-u3', 'nh5-u4', 'nh5-u5', 'nh5-u6']);
});
test('units opened in the new calendar year still belong to the school year', () => {
  assert.ok(openUnits(cfg, 5, d(2027, 2, 15)).includes('nh5-u8'));
  assert.deepEqual(openUnits(cfg, 5, d(2027, 4, 2)), []); // new school year, nothing open yet
});
test('grade 6 sees all of NH5 plus open NH6 units', () => {
  const u = openUnits(cfg, 6, d(2026, 6, 1));
  assert.equal(u.filter(x => x.startsWith('nh5')).length, 8);
  assert.deepEqual(u.filter(x => x.startsWith('nh6')), ['nh6-u1', 'nh6-u2']);
  assert.equal(currentUnit(cfg, 6, d(2026, 6, 1)), 'nh6-u2');
});
