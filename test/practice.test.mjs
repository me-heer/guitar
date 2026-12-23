// Checks the things a player leans on every day: the session fits the time, songs and riffs can be played as written,
// links point at real lessons, and the weekly goal counts fairly.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { calendarFile } from '../js/reminder.js';
import { LENGTHS, nextStep, sessionSteps } from '../js/plan.js';
import { centsFrom, detectPitch } from '../js/pitch.js';
import { daysInWeek, weeksOnTrack } from '../js/store.js';
import { renderString } from '../js/string.js';
import { FRET_COUNT, freqOf, midiAt, mod, scalePcs } from '../js/theory.js';
import { chordByName } from '../js/data/chords.js';
import { LESSON_ORDER, STAGES, stageById } from '../js/data/curriculum.js';
import { LIBRARY } from '../js/data/library.js';
import { RIFFS, riffOfDay } from '../js/data/riffs.js';
import { STRUM_PATTERNS, strumPattern } from '../js/data/rhythm.js';
import { JAMS, SONGS, lessonForChord, strokesOf } from '../js/data/songs.js';

test('a session fits the chosen minutes and starts with tuning', () => {
  for (const stage of STAGES) for (const minutes of LENGTHS) for (let day = 0; day < 8; day++) {
    const steps = sessionSteps(stage, minutes, { day });
    const total = steps.reduce((sum, s) => sum + s.minutes, 0);
    assert.equal(steps[0].id, 'tune');
    assert.ok(Math.abs(total - minutes) <= 1, `stage ${stage.id}, ${minutes} min, day ${day}: ${total}`);
    assert.equal(new Set(steps.map((s) => s.id)).size, steps.length, `stage ${stage.id}, ${minutes} min, day ${day}: a block twice`);
  }
});

test('short sessions get round to every part of the routine', () => {
  for (const stage of STAGES) for (const minutes of [5, 10]) {
    const seen = new Set(Array.from({ length: 14 }, (_, day) => sessionSteps(stage, minutes, { day }).map((s) => s.id)).flat());
    for (const block of stage.routine) {
      if (block.id === 'warm' || (minutes === 5 && block.id === 'lesson')) continue;
      assert.ok(seen.has(block.id), `stage ${stage.id}, ${minutes} min: never reaches ${block.id}`);
    }
  }
});

test('a session resumes at the first step not done', () => {
  const steps = sessionSteps(stageById(2), 30);
  assert.equal(nextStep(steps, {}), 0);
  assert.equal(nextStep(steps, { tune: true, [steps[1].id]: true, [steps[3].id]: true }), 2);
});

test('songs use chords with a fingering and a lesson, in bars that hold them', () => {
  for (const song of SONGS) {
    assert.ok(STRUM_PATTERNS.some((p) => p.id === song.pattern), `${song.id}: pattern`);
    for (const chord of song.chords) {
      assert.ok(chordByName(chord), `${song.id}: no fingering for ${chord}`);
      assert.ok(LESSON_ORDER.includes(lessonForChord(chord)), `${song.id}: no lesson for ${chord}`);
    }
    const slots = strumPattern(song.pattern).slots.split(' ').length;
    for (const section of song.sections) assert.equal(strokesOf(song, section).length, slots, `${song.id}, ${section.name}: strokes`);
    for (const bar of song.bars) assert.ok([1, 2].includes(bar.chords.length) && slots % bar.chords.length === 0, `${song.id}: bar "${bar.chords}"`);
  }
});

test('riffs stay in the scale they name and on the neck', () => {
  for (const riff of RIFFS) {
    assert.equal(riff.steps.length, 8, `${riff.id}: one bar of eighth notes`);
    const allowed = scalePcs(riff.key, riff.scale);
    for (const step of riff.steps) for (const [string, fret] of step.n ?? []) {
      assert.ok(string >= 1 && string <= 6 && fret >= 0 && fret <= FRET_COUNT, `${riff.id}: ${string}:${fret}`);
      assert.ok(allowed.includes(mod(midiAt(6 - string, fret), 12)), `${riff.id}: ${string}:${fret} is outside ${riff.key} ${riff.scale}`);
    }
  }
});

test('the riff of the day is new every day until the shelf runs out', () => {
  for (const stage of [1, 3, 8]) {
    const pool = RIFFS.filter((r) => r.level === riffOfDay(new Date(2026, 0, 1), stage).level).length;
    const ids = Array.from({ length: pool }, (_, i) => riffOfDay(new Date(2026, 0, 1 + i), stage).id);
    assert.equal(new Set(ids).size, pool);
  }
});

test('jam tracks can be fingered and their scale holds the root of the key', () => {
  for (const jam of JAMS) {
    assert.ok(jam.bars.every((chord) => chordByName(chord)), jam.id);
    assert.ok(scalePcs(jam.key, jam.scale).length >= 5 && jam.from < jam.to, jam.id);
    assert.ok(STRUM_PATTERNS.some((p) => p.id === jam.pattern), jam.id);
  }
});

test('library entries are secure links that belong to real lessons', () => {
  const items = LIBRARY.flatMap((group) => group.items);
  assert.equal(new Set(items.map((i) => i.url)).size, items.length, 'the same link twice');
  for (const item of items) {
    assert.match(item.url, /^https:\/\//);
    for (const id of item.lessons) assert.ok(LESSON_ORDER.includes(id), `${item.title}: no lesson "${id}"`);
  }
});

test('the weekly goal counts Monday to Sunday and does not break before the week is over', () => {
  const played = (...keys) => Object.fromEntries(keys.map((key) => [key, { seconds: 600 }]));
  const wednesday = new Date(2026, 11, 23);
  const days = played('2026-12-20', '2026-12-21', '2026-12-23'); // Sunday belongs to the week before
  assert.equal(daysInWeek(wednesday, days), 2);
  assert.equal(daysInWeek(wednesday, { '2026-12-22': { seconds: 119 } }), 0);
  const weeks = played('2026-12-08', '2026-12-09', '2026-12-15', '2026-12-20', '2026-12-21');
  assert.equal(weeksOnTrack(2, weeks, wednesday), 2); // this week is still open
  assert.equal(weeksOnTrack(2, { ...weeks, ...played('2026-12-22') }, wednesday), 3);
  assert.equal(weeksOnTrack(3, weeks, wednesday), 0);
});

test('plucked strings sound at the pitch they are named after', () => {
  for (const rate of [44100, 48000]) for (const midi of [40, 45, 50, 55, 59, 64, 76, 86]) {
    const from = Math.floor(rate * 0.4);
    const heard = detectPitch(renderString(freqOf(midi), rate).subarray(from, from + 4096), rate, { quiet: 0.0005, maxHz: 3000 });
    assert.ok(heard && Math.abs(centsFrom(heard.freq, midi)) < 2, `note ${midi} at ${rate} Hz`);
  }
});

test('the calendar reminder repeats daily at the chosen time', () => {
  const file = calendarFile('07:05', 20, 'https://example.com/#/session', new Date(2026, 0, 9, 12));
  for (const line of ['DTSTART:20260109T070500', 'DURATION:PT20M', 'RRULE:FREQ=DAILY']) assert.ok(file.includes(`${line}\r\n`), line);
});

test('the offline copy holds every file the app loads', () => {
  const root = new URL('../', import.meta.url);
  const listed = new Set(readFileSync(new URL('sw.js', root), 'utf8').match(/const FILES = \[([^\]]*)\]/)[1].match(/'[^']+'/g).map((s) => s.slice(1, -1)));
  const onDisk = ['js', 'css', 'assets'].flatMap((dir) => readdirSync(new URL(dir, root), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/\.(png|md)$/.test(entry.name))
    .map((entry) => `${entry.parentPath ?? entry.path}/${entry.name}`.slice(root.pathname.length)));
  assert.deepEqual(onDisk.filter((file) => !listed.has(file)), [], 'add these to FILES in sw.js');
  assert.deepEqual([...listed].filter((file) => file !== './' && file !== 'manifest.webmanifest' && !onDisk.includes(file)), [], 'remove these from FILES in sw.js');
});
