import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeProgress } from '../js/merge.js';

// A laptop and a phone that both practised after their last sync.
const laptop = {
  version: 1, startedOn: '2026-11-02', savedAt: 2000, stage: 2, settings: { minutes: 45, volume: 0.3 },
  lessons: { setup: { done: true, at: '2026-11-05', step: 0, passed: [2] }, strum: { step: 4, passed: [1], ticks: { 3: [true, false] } } },
  checks: { '1:0': true },
  days: { '2026-12-14': { seconds: 900, blocks: { warm: true }, lessons: 1, drills: 0 }, '2026-12-15': { seconds: 1200, blocks: {}, lessons: 0, drills: 0 } },
  drills: { notes: { rounds: 5, correct: 40, total: 50, best: 80 } },
  songs: { saints: { plays: 4, best: 92, last: '2026-12-14' } },
  tempos: { 'tab:spider': { bpm: 58, feel: 'easy', day: '2026-12-13' }, 'song:saints': { bpm: 84, feel: 'hard', day: '2026-12-14' } },
  notes: { '2026-12-14': 'Keep the thumb low' },
  records: { changes: {}, tempo: { pent1: [{ day: '2026-12-14', bpm: 70 }] } },
};
const phone = {
  version: 1, startedOn: '2026-11-01', savedAt: 1000, stage: 1, settings: { minutes: 30, volume: 0.9 },
  lessons: { setup: { done: true, at: '2026-11-04', step: 0, passed: [3] }, strum: { done: true, at: '2026-12-15', step: 0 } },
  checks: { '1:1': true },
  days: { '2026-12-15': { seconds: 300, blocks: { rhythm: true }, lessons: 1, drills: 2 }, '2026-12-16': { seconds: 60, blocks: {}, lessons: 0, drills: 0 } },
  drills: { notes: { rounds: 3, correct: 30, total: 30, best: 100 } },
  songs: { saints: { plays: 2, best: 100, last: '2026-12-15' }, 'evening-walk': { plays: 1, best: 60, last: '2026-12-15' } },
  tempos: { 'tab:spider': { bpm: 54, feel: 'right', day: '2026-12-15' } },
  notes: { '2026-12-15': 'Am is nearly there' },
  records: { changes: { 'Em|Am': [{ day: '2026-12-15', count: 22 }] }, tempo: { pent1: [{ day: '2026-12-15', bpm: 68 }, { day: '2026-12-14', bpm: 70 }] } },
};

test('syncing keeps practice from both browsers and the latest settings', () => {
  const merged = mergeProgress(laptop, phone);
  assert.equal(merged.startedOn, '2026-11-01');
  assert.deepEqual([merged.stage, merged.settings, merged.savedAt], [2, { minutes: 45, volume: 0.3 }, 2000]);
  assert.deepEqual(merged.days['2026-12-15'], { seconds: 1200, blocks: { rhythm: true }, lessons: 1, drills: 2 });
  assert.deepEqual(Object.keys(merged.days), ['2026-12-14', '2026-12-15', '2026-12-16']);
  assert.deepEqual(merged.lessons.setup, { done: true, at: '2026-11-04', step: 0, passed: [2, 3] });
  assert.deepEqual(merged.lessons.strum, { done: true, at: '2026-12-15', step: 0, passed: [1], ticks: { 3: [true, false] } });
  assert.deepEqual(merged.checks, { '1:0': true, '1:1': true });
  assert.deepEqual(merged.drills.notes, { rounds: 5, correct: 40, total: 50, best: 100 });
  assert.deepEqual(merged.records.tempo.pent1, [{ day: '2026-12-14', bpm: 70 }, { day: '2026-12-15', bpm: 68 }]);
  assert.deepEqual(merged.records.changes['Em|Am'], [{ day: '2026-12-15', count: 22 }]);
  assert.deepEqual(merged.songs, { saints: { plays: 4, best: 100, last: '2026-12-15' }, 'evening-walk': { plays: 1, best: 60, last: '2026-12-15' } });
  assert.deepEqual(merged.tempos, { 'tab:spider': { bpm: 54, feel: 'right', day: '2026-12-15' }, 'song:saints': { bpm: 84, feel: 'hard', day: '2026-12-14' } });
  assert.deepEqual(merged.notes, { '2026-12-14': 'Keep the thumb low', '2026-12-15': 'Am is nearly there' });
});

test('browsers that sync in any order settle on the same progress', () => {
  const merged = mergeProgress(laptop, phone);
  assert.equal(JSON.stringify(mergeProgress(phone, laptop)), JSON.stringify(merged));
  assert.equal(JSON.stringify(mergeProgress(merged, phone)), JSON.stringify(merged));
  assert.equal(JSON.stringify(mergeProgress(laptop, merged)), JSON.stringify(merged));
});
