import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newSave, migrate, isValid, toBook, fromBook, SAVE_VERSION } from '../js/savefile.js';

test('a Save Book round-trips', () => {
  const s = newSave(); s.coins = 123; s.pets.push({ name: 'Mochi' });
  const { save } = fromBook(toBook(s));
  assert.equal(save.coins, 123); assert.equal(save.pets[0].name, 'Mochi');
});
test('a damaged Save Book is refused', () => {
  const book = JSON.parse(toBook(newSave()));
  book.data = book.data.replace('"coins":0', '"coins":99999');
  assert.throws(() => fromBook(JSON.stringify(book)), /damaged/);
  assert.throws(() => fromBook('hello'), /not a Save Book/);
});
test('saves from a newer version are refused, not damaged', () => {
  assert.throws(() => migrate({ ...newSave(), v: SAVE_VERSION + 1 }), /newer version/);
});
test('missing fields are filled in', () => {
  const s = newSave(); delete s.fountain; delete s.player.hints;
  const m = migrate(s);
  assert.equal(m.fountain.banked, 0); assert.equal(m.player.hints, true);
});
test('every old save file in tests/fixtures still loads', () => {
  const dir = new URL('./fixtures/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.petsave'))) {
    const { save } = fromBook(readFileSync(new URL(f, dir), 'utf8'));
    assert.ok(isValid(save), f);
  }
});
test('a broken object is not treated as an empty save', () => {
  assert.throws(() => migrate({ broken: true }), /Not a save/);
});
