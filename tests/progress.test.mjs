import test from 'node:test';
import assert from 'node:assert/strict';
import { stars, medalFor, checkBadges, refreshNotice, dueMilestones } from '../js/progress.js';
import { newSave, migrate } from '../js/savefile.js';
import { rng } from '../js/util.js';

test('stars start at 1 and only go up', () => {
  assert.equal(stars(0), 1);
  let last = 1;
  for (let xp = 0; xp < 5000; xp += 7) { const s = stars(xp); assert.ok(s >= last); last = s; }
});

test('medals need a real round', () => {
  assert.equal(medalFor(1, 10), 0, 'too short');
  assert.equal(medalFor(1, 60), 3);
  assert.equal(medalFor(0.85, 60), 2);
  assert.equal(medalFor(0.65, 60), 1);
  assert.equal(medalFor(0.3, 60), 0);
});

test('badges never throw on a fresh save and are only given once', () => {
  const S = newSave();
  checkBadges(S);
  S.coins = 100000;
  const first = checkBadges(S).map(b => b.id);
  assert.equal(checkBadges(S).length, 0);
  for (const id of first) assert.ok(S.badges[id]);
});

test('notice board keeps 3 tasks and keeps unclaimed ones across days', () => {
  const S = newSave();
  const tasks = refreshNotice(S, ['library', 'games', 'town', 'market', 'home'], rng(1));
  assert.equal(tasks.length, 3);
  const ids = tasks.map(t => t.id);
  S.notice.day = '2000-01-01';
  assert.deepEqual(refreshNotice(S, ['library', 'games', 'town', 'market', 'home'], rng(2)).map(t => t.id), ids);
});

test('milestones come from days visited, once each', () => {
  const S = newSave();
  S.visits.days = 12;
  const due = dueMilestones(S).map(m => m.days);
  assert.deepEqual(due, [5, 10]);
  for (const d of due) S.milestones[d] = 1;
  assert.equal(dueMilestones(S).length, 0);
});

test('an old save still migrates with every new field', () => {
  const S = migrate(JSON.parse(JSON.stringify({ version: 1, coins: 5, pets: [] })));
  for (const k of ['closet', 'rooms', 'stats', 'badges', 'notice', 'trips', 'arena']) assert.ok(S[k], k);
});
