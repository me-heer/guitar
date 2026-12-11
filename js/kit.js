// Small building blocks that lessons and screens use to show and play things.
import { h } from './dom.js';
import { playSequence, pluck, strum } from './audio.js';
import { chordCard } from './chordDiagram.js';
import { fretboard, toneMarks } from './fretboard.js';
import { metronome, metronomePanel } from './metronome.js';
import { fingerPlayer, strumPlayer, tabPlayer } from './tab.js';
import {
  CHORDS, INTERVALS, MODE_ORDER, SCALES, STEP_NAMES, chordNotes, diatonicChords, fretRange, midiAt, mod, pcOf,
  positions, pretty, scaleNotes, scaleSemitones, scaleSteps,
} from './theory.js';
import { SHAPES, chordByName, chordMidis, movable, parseChord } from './data/chords.js';
import { exercise, fingerPattern, parseTab, runSteps, strumPattern } from './data/rhythm.js';

const ALL = [6, 5, 4, 3, 2, 1];

/** A mark on the fretboard, using guitarists' string numbers (6 = thick E). */
export const m = (string, fret, label = '', kind = 'note') => ({ string: 6 - string, fret, label, kind });

export function board({ from = 0, to = 12, marks = [], fretW } = {}) {
  const fb = fretboard({ from, to, fretW });
  fb.show(marks);
  return fb.el;
}

/** Every place the named notes live. The first name is drawn as the root when rootFirst is set. */
export function notesBoard(names, { from = 0, to = 12, strings = ALL, rootFirst = false } = {}) {
  const marks = toneMarks(names, names.map((_, i) => (i === 0 && rootFirst ? '1' : 'x')), {
    from, to, strings: strings.map((s) => 6 - s), kindOf: (degree) => (degree === '1' ? 'root' : 'note'),
  });
  return board({ from, to, marks });
}

const findPosition = (scaleId, root, system, position) => {
  const list = positions(scaleId, root, system);
  return typeof position === 'string' ? list.find((p) => p.id === position) : list[position];
};

/** A scale on the neck: the whole range, or one position when `position` (index or id) is given. */
export function scaleBoard(root, scaleId, { from, to, label = 'name', system, position } = {}) {
  const notes = scaleNotes(root, scaleId);
  const { degrees } = SCALES[scaleId];
  const kindOf = (degree) => (degree === '1' ? 'root' : degree === 'b5' && SCALES[scaleId].pent ? 'blue' : 'note');
  if (position === undefined) {
    return board({ from: from ?? 0, to: to ?? 12, marks: toneMarks(notes, degrees, { from: from ?? 0, to: to ?? 12, label, kindOf }) });
  }
  const { cells } = findPosition(scaleId, root, system, position);
  const range = fretRange(cells);
  const lo = from ?? Math.max(0, range.min - 1);
  const hi = to ?? range.max + 1;
  return board({ from: lo, to: hi, marks: toneMarks(notes, degrees, { cells, label, kindOf }) });
}

/** Marks for one scale position with the roots coloured and the other notes faint and unlabelled. */
export function shapeMarks(root, scaleId, { system, position = 0 } = {}) {
  const { cells } = findPosition(scaleId, root, system, position);
  return cells.map((c) => ({ string: c.string, fret: c.fret, label: '', kind: mod(c.midi, 12) === pcOf(root) ? 'root' : 'soft' }));
}

export function chordBoard(root, type, { from = 0, to = 12, label = 'degree' } = {}) {
  return board({ from, to, marks: toneMarks(chordNotes(root, type), CHORDS[type].degrees, { from, to, label }) });
}

export const row = (...children) => h('div', { class: 'row' }, children);
export const chords = (...names) => h('div', { class: 'chord-row' }, names.map((name) => chordCard(chordByName(name))));
export const chordsWithNotes = (...names) => h('div', { class: 'chord-row' }, names.map((name) => chordCard(chordByName(name), { notes: true })));

/** Movable shapes placed on roots: shaped(['E', 'G'], ['Em', 'G']) → G and Gm barre chords. */
export const shaped = (...pairs) => h('div', { class: 'chord-row' },
  pairs.map(([shapeId, root]) => chordCard(movable(SHAPES.find((s) => s.id === shapeId), root))));

export const hear = (label, fn) => h('button', { type: 'button', class: 'btn hear', onclick: fn }, h('span', { 'aria-hidden': 'true' }, '▶ '), label);
export const hearNotes = (label, midis, opts) => hear(label, () => playSequence(midis, opts));
export const hearTogether = (label, midis) => hear(label, () => strum(midis, { spread: 0.03 }));
export const hearChord = (name) => hear(pretty(name), () => {
  const { root, type } = parseChord(name);
  strum(chordMidis(root, type));
});
export const hearBend = (label, string, fret, bend = 2) => hear(label, () => pluck(midiAt(6 - string, fret), { bend, duration: 2 }));

/** MIDI notes of a scale going up one octave from a low root. */
export function scaleMidis(root, scaleId, { down = false } = {}) {
  const base = 45 + mod(pcOf(root) - 9, 12);
  const up = [...scaleSemitones(scaleId), 12].map((s) => base + s);
  return down ? [...up, ...up.slice(0, -1).reverse()] : up;
}
export const hearScale = (label, root, scaleId, opts) => hearNotes(label, scaleMidis(root, scaleId, opts), { gap: 0.3 });

export const strumDemo = (patternId, progression = 'em', bpm = 60) => strumPlayer({ pattern: strumPattern(patternId), progression, bpm, choose: false });
export const tabDemo = (id) => tabPlayer(exercise(id));
export const tabOf = (text, opts = {}) => tabPlayer({ steps: parseTab(text, opts), record: false, ...opts });
export const runDemo = (scaleId, root, system, position, bpm = 60) => tabPlayer({ steps: runSteps(findPosition(scaleId, root, system, position).cells), bpm, record: false });
export const fingerDemo = (patternId, progression = 'em', bpm = 56) => fingerPlayer({ pattern: fingerPattern(patternId), progression, bpm, choose: false });

export function metro(bpm, sub = 1) {
  metronome.set({ bpm, sub, beats: 4 });
  return metronomePanel({ compact: true });
}

/** A drawing from assets/art, for steps that would otherwise only describe something in words. */
export const art = (name, alt, cls = '') => h('img', { class: `art ${cls}`.trim(), src: `assets/art/${name}.svg`, alt, loading: 'lazy' });

export const go = (label, href) => h('a', { class: 'btn link', href }, label, h('span', { 'aria-hidden': 'true' }, ' →'));

/** The notes of a scale in a line with the step sizes between them: C –W– D –W– E –H– F … */
export function stepStrip(root, scaleId) {
  const notes = [...scaleNotes(root, scaleId), root];
  const steps = scaleSteps(scaleId);
  const { degrees } = SCALES[scaleId];
  return h('div', { class: 'strip' }, notes.flatMap((note, i) => [
    h('span', { class: `strip-note${i === 0 || i === notes.length - 1 ? ' root' : ''}` },
      h('b', null, pretty(note)), h('small', null, i === notes.length - 1 ? '8' : pretty(degrees[i]))),
    i < steps.length && h('span', { class: `strip-step s${steps[i]}` }, STEP_NAMES[steps[i]]),
  ]));
}

export function noteChips() {
  const names = ['A', 'A♯ / B♭', 'B', 'C', 'C♯ / D♭', 'D', 'D♯ / E♭', 'E', 'F', 'F♯ / G♭', 'G', 'G♯ / A♭'];
  return h('div', { class: 'chips' }, names.map((name, i) => h('button', {
    type: 'button', class: `chip tap${name.includes('/') ? ' dim' : ''}`, onclick: () => pluck(45 + i),
  }, name)));
}

export function intervalTable() {
  return h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
    h('thead', null, h('tr', null, h('th', null, 'Frets'), h('th', null, 'Name'), h('th', null, 'Short'), h('th', null, 'Degree'), h('th', null, 'Hear'))),
    h('tbody', null, INTERVALS.slice(1).map((iv) => h('tr', null,
      h('td', { class: 'mono' }, iv.semitones), h('td', null, iv.name), h('td', { class: 'mono' }, iv.short), h('td', { class: 'mono' }, pretty(iv.degree)),
      h('td', null, h('button', { type: 'button', class: 'btn small', 'aria-label': `Hear a ${iv.name}`, onclick: () => playSequence([57, 57 + iv.semitones], { gap: 0.55 }) }, '▶')))))));
}

export function modeTable(parent = 'C') {
  const notes = scaleNotes(parent, 'major');
  return h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
    h('thead', null, h('tr', null, h('th', null, 'Mode'), h('th', null, `From ${parent} major`), h('th', null, 'Formula'), h('th', null, 'Hear'))),
    h('tbody', null, MODE_ORDER.map((id, i) => h('tr', null,
      h('td', null, h('strong', null, SCALES[id].name)),
      h('td', null, `${pretty(notes[i])} to ${pretty(notes[i])}`),
      h('td', { class: 'mono' }, pretty(SCALES[id].degrees.join(' '))),
      h('td', null, h('button', { type: 'button', class: 'btn small', 'aria-label': `Hear ${notes[i]} ${SCALES[id].name}`, onclick: () => playSequence(scaleMidis(notes[i], id), { gap: 0.28 }) }, '▶')))))));
}

/** The chords of a key as tappable chips with Roman numerals. */
export function keyChords(root, scaleId = 'major', sevenths = false) {
  return h('div', { class: 'key-chords' }, diatonicChords(root, scaleId, sevenths).map((c) => h('button', {
    type: 'button', class: 'key-chord', onclick: () => strum(chordMidis(c.root, c.type)),
  }, h('small', { class: 'mono' }, c.numeral), h('b', null, pretty(c.name)))));
}
