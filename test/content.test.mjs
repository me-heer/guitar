// Checks that the lesson and plan data hang together: every reference resolves,
// every check has a reachable right answer, and the daily routine adds up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tapNeed, tapTargets } from '../js/lessonLogic.js';
import { LESSON_ORDER, STAGES, plannedStage, routineMinutes, weeksFor } from '../js/data/curriculum.js';
import { LESSONS, TRACKS } from '../js/data/lessons/index.js';
import { CHANGES, chordByName } from '../js/data/chords.js';
import { EXERCISES, FINGER_PATTERNS, FINGER_PROGRESSIONS, PROGRESSIONS, STRUM_PATTERNS, fingerSteps } from '../js/data/rhythm.js';

test('every lesson belongs to exactly one stage, and every stage lesson exists', () => {
  assert.deepEqual([...LESSON_ORDER].sort(), LESSONS.map((l) => l.id).sort());
  assert.equal(new Set(LESSON_ORDER).size, LESSON_ORDER.length);
  for (const lesson of LESSONS) assert.ok(TRACKS[lesson.track], `${lesson.id}: track`);
});

test('lesson steps are well formed and their checks can be passed', () => {
  for (const lesson of LESSONS) {
    assert.ok(lesson.steps.some((s) => s.kind === 'choice' || s.kind === 'tap'), `${lesson.id}: has no check`);
    lesson.steps.forEach((step, i) => {
      const at = `${lesson.id} step ${i + 1}`;
      assert.ok(step.title, `${at}: title`);
      if (step.kind === 'read') assert.ok(step.text.length > 0, `${at}: text`);
      if (step.kind === 'do') assert.ok(step.checks.length > 0, `${at}: checks`);
      if (step.kind === 'choice') {
        assert.ok(step.answer >= 0 && step.answer < step.options.length, `${at}: answer index`);
        assert.equal(new Set(step.options).size, step.options.length, `${at}: duplicate options`);
        assert.ok(step.why, `${at}: explanation`);
      }
      if (step.kind === 'tap') {
        const targets = tapTargets(step);
        assert.ok(targets.length > 0, `${at}: nothing to tap`);
        assert.ok(tapNeed(step) >= 1 && tapNeed(step) <= targets.length, `${at}: need`);
        for (const t of targets) assert.ok(t.fret >= step.board.from && t.fret <= step.board.to && t.string >= 0 && t.string <= 5, `${at}: target off the board`);
        assert.equal(new Set(targets.map((t) => `${t.string}:${t.fret}`)).size, targets.length, `${at}: duplicate target`);
      }
    });
  }
});

test('the plan: routines fill the session and stage lengths follow the pace', () => {
  assert.deepEqual(STAGES.map((s) => s.id), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const stage of STAGES) {
    assert.ok(Math.abs(stage.routine.reduce((sum, b) => sum + b.share, 0) - 1) < 1e-9, `stage ${stage.id}: shares`);
    assert.equal(new Set(stage.routine.map((b) => b.id)).size, stage.routine.length, `stage ${stage.id}: block ids`);
    for (const minutes of [15, 30, 45, 60]) {
      const blocks = routineMinutes(stage, minutes);
      assert.equal(blocks.reduce((sum, b) => sum + b.minutes, 0), minutes, `stage ${stage.id} at ${minutes} min`);
      assert.ok(blocks.every((b) => b.minutes >= 1));
    }
    assert.ok(stage.checks.length >= 4);
  }
  const weeks = (pace) => STAGES.reduce((sum, s) => sum + weeksFor(s, pace), 0);
  assert.ok(Math.abs(weeks(6) - 26) <= 2, `6 months = ${weeks(6)} weeks`);
  assert.ok(Math.abs(weeks(9) - 39) <= 1, `9 months = ${weeks(9)} weeks`);
  assert.ok(Math.abs(weeks(12) - 52) <= 2, `12 months = ${weeks(12)} weeks`);
  assert.equal(plannedStage('2026-01-05', 9, new Date('2026-01-06T12:00:00')).stage.id, 1);
  assert.equal(plannedStage('2026-01-05', 9, new Date('2026-02-02T12:00:00')).stage.id, 2); // week 5
  assert.equal(plannedStage('2026-01-05', 9, new Date('2028-01-05T12:00:00')).stage.id, 8);
});

test('every progression and chord-change tip names chords the app can finger', () => {
  const names = [...PROGRESSIONS, ...FINGER_PROGRESSIONS].flatMap((p) => p.bars).concat(CHANGES.flatMap((c) => c.pair));
  for (const name of names) assert.ok(chordByName(name), name);
});

test('strum patterns fill whole beats; fingerpicking never lands on a muted string', () => {
  for (const p of STRUM_PATTERNS) {
    const slots = p.slots.split(' ');
    assert.equal(slots.length % (p.stepsPerBeat ?? 2), 0, p.id);
    assert.ok(slots.every((s) => /^[DUx.]!?$/.test(s)), p.id);
    // Without allDown, even slots are down-strums and odd slots are up-strums.
    if (!p.allDown) slots.forEach((s, i) => { if (s[0] === 'D' || s[0] === 'U') assert.equal(s[0], i % 2 ? 'U' : 'D', `${p.id} slot ${i + 1}`); });
  }
  for (const pattern of FINGER_PATTERNS) {
    for (const prog of FINGER_PROGRESSIONS.filter((p) => !(pattern.roots && p.rootOn4))) {
      for (const name of prog.bars) {
        const steps = fingerSteps(pattern, chordByName(name));
        assert.equal(steps.length, pattern.perBar ?? 8, `${pattern.id} over ${name}`);
        for (const step of steps) for (const [string, fret] of step.n) assert.ok(Number.isInteger(fret) && string >= 1 && string <= 6, `${pattern.id} over ${name}`);
      }
    }
  }
});

test('exercises stay on the neck and written-out scales match their notes', () => {
  const midi = ([string, fret]) => [40, 45, 50, 55, 59, 64][6 - string] + fret;
  for (const ex of EXERCISES) {
    for (const step of ex.steps) for (const [string, fret] of step.n ?? []) assert.ok(string >= 1 && string <= 6 && fret >= 0 && fret <= 22, ex.id);
  }
  const pitches = (id) => EXERCISES.find((e) => e.id === id).steps.filter((s) => s.n).map((s) => midi(s.n[0]));
  // C major from C3 up an octave and back: C D E F G A B C B A G F E D C
  assert.deepEqual(pitches('c-major-open'), [48, 50, 52, 53, 55, 57, 59, 60, 59, 57, 55, 53, 52, 50, 48]);
  // G major from G2: G A B C D E F# G …
  assert.deepEqual(pitches('g-major-open'), [43, 45, 47, 48, 50, 52, 54, 55, 54, 52, 50, 48, 47, 45, 43]);
  // Ode to Joy in C: E E F G | G F E D | C C D E | E D D
  assert.deepEqual(pitches('ode'), [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62]);
});
