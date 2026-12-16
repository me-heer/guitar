import assert from 'node:assert/strict';
import test from 'node:test';

const saved = new Map();
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)) };
const { store } = await import('../js/store.js');

test('a transfer code carries all progress to another browser unchanged', async () => {
  const progress = {
    version: 1, startedOn: '2025-12-30', stage: 2,
    settings: { minutes: 45, pace: 6, volume: 0.5, tuning: 'standard' },
    lessons: { setup: { done: true, at: '2026-01-02', step: 0, passed: [2, 3], ticks: { 6: [true, false, true] } }, tuning: { step: 3, missed: [1] } },
    checks: { '1:0': true },
    days: {
      '2025-12-31': { seconds: 1805, blocks: { warm: true, rhythm: true }, lessons: 1, drills: 0 },
      '2026-01-01': { seconds: 0, blocks: {}, lessons: 0, drills: 3 },
      '2026-03-30': { seconds: 59, blocks: { picking: true }, lessons: 0, drills: 0 },
    },
    drills: { notes: { rounds: 2, correct: 17, total: 20, best: 90, last: { day: '2026-01-01', correct: 9, total: 10 } } },
    records: { changes: { 'Em|Am': [{ day: '2026-01-01', count: 31 }] }, tempo: { pent1: [{ day: '2026-03-30', bpm: 72 }] } },
  };
  store.importJson(JSON.stringify(progress));
  const code = await store.transferCode();
  assert.match(code, /^\d+$/);
  store.reset();
  await store.importTransferCode(code);
  assert.deepEqual(store.state, progress);
  await assert.rejects(store.importTransferCode('12a4'), /damaged/);
});
