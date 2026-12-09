// Music theory for a six-string guitar in standard tuning.
// Everything here is pure: no DOM, no audio. Note names use ASCII accidentals
// ("F#", "Bb") internally; pretty() turns them into ♯ and ♭ for display.

export const mod = (n, m) => ((n % m) + m) % m;

const LETTERS = 'CDEFGAB';
const NATURAL_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const NATURALS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const countMarks = (marks) => [...marks].reduce((sum, c) => sum + (c === '#' ? 1 : c === 'b' ? -1 : 0), 0);

export function parseNote(name) {
  const letter = name[0];
  const accidental = countMarks(name.slice(1));
  return { letter, accidental, pc: mod(NATURAL_PC[letter] + accidental, 12) };
}

/** Pitch class (0 = C … 11 = B) of a note name. */
export const pcOf = (name) => parseNote(name).pc;

/** "F#" → "F♯", "Bbm7b5" → "B♭m7♭5", "b3" → "♭3". Only for note, chord and degree tokens. */
export const pretty = (text) => String(text).replace(/#/g, '♯').replace(/b/g, '♭');

function parseDegree(degree) {
  const [, marks, digits] = /^([#b]*)(\d+)$/.exec(degree);
  return { number: Number(digits), alter: countMarks(marks) };
}

/** Semitones above the root for a degree such as "b3", "#4" or "9". */
export function degreeSemitones(degree) {
  const { number, alter } = parseDegree(degree);
  return MAJOR_STEPS[(number - 1) % 7] + 12 * Math.floor((number - 1) / 7) + alter;
}

/** Correctly spelled note for a degree above a root: spellDegree("F#", "7") → "E#". */
export function spellDegree(root, degree) {
  const { letter, pc } = parseNote(root);
  const { number } = parseDegree(degree);
  const target = LETTERS[(LETTERS.indexOf(letter) + number - 1) % 7];
  const wanted = mod(pc + degreeSemitones(degree), 12);
  const offset = mod(wanted - NATURAL_PC[target] + 6, 12) - 6;
  return target + (offset > 0 ? '#'.repeat(offset) : 'b'.repeat(-offset));
}

export const spell = (root, degrees) => degrees.map((degree) => spellDegree(root, degree));

// ---------------------------------------------------------------- intervals

export const INTERVALS = [
  { semitones: 0, short: 'P1', name: 'Unison', degree: '1' },
  { semitones: 1, short: 'm2', name: 'Minor 2nd', degree: 'b2' },
  { semitones: 2, short: 'M2', name: 'Major 2nd', degree: '2' },
  { semitones: 3, short: 'm3', name: 'Minor 3rd', degree: 'b3' },
  { semitones: 4, short: 'M3', name: 'Major 3rd', degree: '3' },
  { semitones: 5, short: 'P4', name: 'Perfect 4th', degree: '4' },
  { semitones: 6, short: 'TT', name: 'Tritone', degree: 'b5' },
  { semitones: 7, short: 'P5', name: 'Perfect 5th', degree: '5' },
  { semitones: 8, short: 'm6', name: 'Minor 6th', degree: 'b6' },
  { semitones: 9, short: 'M6', name: 'Major 6th', degree: '6' },
  { semitones: 10, short: 'm7', name: 'Minor 7th', degree: 'b7' },
  { semitones: 11, short: 'M7', name: 'Major 7th', degree: '7' },
  { semitones: 12, short: 'P8', name: 'Octave', degree: '8' },
];

// ------------------------------------------------------------------- scales

const scale = (name, group, degrees, extra = {}) => ({ name, group, degrees: degrees.split(' '), ...extra });

// `mode` is the scale's position inside its parent major scale (0 = Ionian … 6 = Locrian).
// `pent` says which pentatonic a five- or six-note scale is built on.
export const SCALES = {
  major: scale('Major', 'Major & minor', '1 2 3 4 5 6 7', {
    mode: 0, feel: 'Bright and settled. The yardstick every other scale is measured against.',
  }),
  minor: scale('Natural minor', 'Major & minor', '1 2 b3 4 5 b6 b7', {
    mode: 5, feel: 'Dark and serious. The same notes as the major scale a minor 3rd above it.',
  }),
  harmonicMinor: scale('Harmonic minor', 'Major & minor', '1 2 b3 4 5 b6 7', {
    feel: 'Natural minor with a raised 7th. Dramatic, classical, a little exotic.',
  }),
  melodicMinor: scale('Melodic minor', 'Major & minor', '1 2 b3 4 5 6 7', {
    feel: 'Major with a minor 3rd. Here the notes stay the same going down (jazz melodic minor); classical melodies often descend using natural minor.',
  }),
  minorPentatonic: scale('Minor pentatonic', 'Pentatonic & blues', '1 b3 4 5 b7', {
    pent: 'minor', feel: 'Five notes for rock and blues phrases. How settled a note sounds depends on the chord underneath.',
  }),
  majorPentatonic: scale('Major pentatonic', 'Pentatonic & blues', '1 2 3 5 6', {
    pent: 'major', feel: 'Sweet and open. Country, pop and happy-sounding rock solos.',
  }),
  blues: scale('Blues', 'Pentatonic & blues', '1 b3 4 b5 5 b7', {
    pent: 'minor', feel: 'Minor pentatonic plus the ♭5 “blue note”. Use the blue note in passing.',
  }),
  majorBlues: scale('Major blues', 'Pentatonic & blues', '1 2 b3 3 5 6', {
    pent: 'major', feel: 'Major pentatonic plus a ♭3 that slides into the 3. Country and upbeat blues.',
  }),
  ionian: scale('Ionian', 'Modes', '1 2 3 4 5 6 7', {
    mode: 0, feel: 'Mode 1. The major scale itself.',
  }),
  dorian: scale('Dorian', 'Modes', '1 2 b3 4 5 6 b7', {
    mode: 1, feel: 'Mode 2. Minor with a bright 6th. Funk, Santana, “Oye Como Va”.',
  }),
  phrygian: scale('Phrygian', 'Modes', '1 b2 b3 4 5 b6 b7', {
    mode: 2, feel: 'Mode 3. Minor with a ♭2. Spanish, metal, tense.',
  }),
  lydian: scale('Lydian', 'Modes', '1 2 3 #4 5 6 7', {
    mode: 3, feel: 'Mode 4. Major with a ♯4. Dreamy, floating, film music.',
  }),
  mixolydian: scale('Mixolydian', 'Modes', '1 2 3 4 5 6 b7', {
    mode: 4, feel: 'Mode 5. Major with a ♭7. Blues-rock, classic rock riffs.',
  }),
  aeolian: scale('Aeolian', 'Modes', '1 2 b3 4 5 b6 b7', {
    mode: 5, feel: 'Mode 6. The natural minor scale itself.',
  }),
  locrian: scale('Locrian', 'Modes', '1 b2 b3 4 b5 b6 b7', {
    mode: 6, feel: 'Mode 7. Minor with ♭2 and ♭5. Unstable; rarely used for whole songs.',
  }),
};

export const MODE_ORDER = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];

export const scaleSemitones = (scaleId) => SCALES[scaleId].degrees.map(degreeSemitones);
export const scaleNotes = (root, scaleId) => spell(root, SCALES[scaleId].degrees);
export const scalePcs = (root, scaleId) => scaleSemitones(scaleId).map((s) => mod(pcOf(root) + s, 12));

/** Gaps between neighbouring scale notes, in semitones, including the step back to the root. */
export function scaleSteps(scaleId) {
  const semis = [...scaleSemitones(scaleId), 12];
  return semis.slice(1).map((s, i) => s - semis[i]);
}

export const STEP_NAMES = { 1: 'H', 2: 'W', 3: 'W+H', 4: '2W' };

/** For a mode: the root of the major scale that shares its notes. */
export function parentMajor(root, scaleId) {
  const { mode } = SCALES[scaleId];
  if (mode === undefined) return null;
  const invert = ['1', 'b7', 'b6', '5', '4', 'b3', 'b2'];
  return simplify(spellDegree(root, invert[mode]));
}

/** Replace awkward spellings (Cb, E#, double accidentals) with the everyday name. */
export function simplify(name) {
  const { accidental, pc } = parseNote(name);
  if (Math.abs(accidental) <= 1 && !['Cb', 'Fb', 'E#', 'B#'].includes(name)) return name;
  return (accidental < 0 ? FLAT_NAMES : SHARP_NAMES)[pc];
}

/** The usual name for a root, chosen so the scale needs the fewest accidentals. */
export function bestRoot(pc, scaleId = 'major') {
  const candidates = [...new Set([SHARP_NAMES[mod(pc, 12)], FLAT_NAMES[mod(pc, 12)]])];
  const cost = (root) => scaleNotes(root, scaleId).reduce((sum, note) => {
    const marks = note.length - 1;
    return sum + marks + (marks > 1 ? 10 : 0);
  }, 0);
  return candidates.reduce((best, root) => (cost(root) < cost(best) ? root : best));
}

/** Returns pc → name, using the scale's own spelling first, then sharps or flats. */
export function namer(names = [], preferFlats) {
  const byPc = new Map(names.map((name) => [pcOf(name), name]));
  const flats = preferFlats ?? names.some((name) => name.includes('b'));
  return (pc) => byPc.get(mod(pc, 12)) ?? (flats ? FLAT_NAMES : SHARP_NAMES)[mod(pc, 12)];
}

// --------------------------------------------------------------------- keys

/** Major keys in circle-of-fifths order. */
export const MAJOR_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
export const relativeMinor = (majorRoot) => spellDegree(majorRoot, '6');
export const relativeMajor = (minorRoot) => spellDegree(minorRoot, 'b3');

const SHARP_ORDER = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];
const FLAT_ORDER = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];

export function keySignature(majorRoot) {
  const notes = scaleNotes(majorRoot, 'major');
  return {
    sharps: SHARP_ORDER.filter((n) => notes.includes(n)),
    flats: FLAT_ORDER.filter((n) => notes.includes(n)),
  };
}

// ------------------------------------------------------------------- chords

const chord = (name, suffix, degrees) => ({ name, suffix, degrees: degrees.split(' ') });

export const CHORDS = {
  maj: chord('Major', '', '1 3 5'),
  min: chord('Minor', 'm', '1 b3 5'),
  5: chord('Power chord', '5', '1 5'),
  sus2: chord('Suspended 2nd', 'sus2', '1 2 5'),
  sus4: chord('Suspended 4th', 'sus4', '1 4 5'),
  dim: chord('Diminished', 'dim', '1 b3 b5'),
  aug: chord('Augmented', 'aug', '1 3 #5'),
  7: chord('Dominant 7th', '7', '1 3 5 b7'),
  maj7: chord('Major 7th', 'maj7', '1 3 5 7'),
  m7: chord('Minor 7th', 'm7', '1 b3 5 b7'),
  m7b5: chord('Half-diminished', 'm7b5', '1 b3 b5 b7'),
  dim7: chord('Diminished 7th', 'dim7', '1 b3 b5 bb7'),
  mMaj7: chord('Minor-major 7th', 'm(maj7)', '1 b3 5 7'),
  'maj7#5': chord('Augmented major 7th', 'maj7#5', '1 3 #5 7'),
  6: chord('Major 6th', '6', '1 3 5 6'),
  add9: chord('Add 9', 'add9', '1 3 5 9'),
};

export const chordName = (root, type) => root + CHORDS[type].suffix;
export const chordNotes = (root, type) => spell(root, CHORDS[type].degrees);
export const chordPcs = (root, type) => CHORDS[type].degrees.map((d) => mod(pcOf(root) + degreeSemitones(d), 12));

const TYPE_BY_SHAPE = {
  '4,7': 'maj', '3,7': 'min', '3,6': 'dim', '4,8': 'aug',
  '4,7,11': 'maj7', '4,7,10': '7', '3,7,10': 'm7', '3,6,10': 'm7b5', '3,6,9': 'dim7',
  '3,7,11': 'mMaj7', '4,8,11': 'maj7#5',
};
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const NUMERAL_MARK = { maj: '', min: '', dim: '°', aug: '+', maj7: 'maj7', 7: '7', m7: '7', m7b5: 'ø7', dim7: '°7', mMaj7: '(maj7)', 'maj7#5': 'maj7+' };
const LOWERCASE = new Set(['min', 'dim', 'm7', 'm7b5', 'dim7', 'mMaj7']);

/** The chords you get by stacking every other note of a seven-note scale. */
export function diatonicChords(root, scaleId = 'major', sevenths = false) {
  const names = scaleNotes(root, scaleId);
  return names.map((chordRoot, i) => {
    const notes = (sevenths ? [0, 2, 4, 6] : [0, 2, 4]).map((k) => names[(i + k) % 7]);
    const shape = notes.slice(1).map((n) => mod(pcOf(n) - pcOf(chordRoot), 12)).join(',');
    const type = TYPE_BY_SHAPE[shape];
    const numeral = LOWERCASE.has(type) ? NUMERALS[i].toLowerCase() : NUMERALS[i];
    return { root: chordRoot, type, notes, name: chordName(chordRoot, type), numeral: numeral + NUMERAL_MARK[type] };
  });
}

// ---------------------------------------------------------------- fretboard

/** Open-string MIDI notes. Index 0 is string 6 (low E); index 5 is string 1 (high E). */
export const TUNING = [40, 45, 50, 55, 59, 64];
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];

/** Tunings the tuner offers, open strings from string 6 to string 1. Lessons always use standard. */
export const TUNINGS = [
  { id: 'standard', name: 'Standard', midis: TUNING, flats: false,
    hint: 'Every lesson in this app uses standard tuning. Tune back here after playing in another tuning.' },
  { id: 'eb', name: 'E♭ standard', midis: [39, 44, 49, 54, 58, 63], flats: true,
    hint: 'Every string one half step (one fret) lower than standard. Many rock songs use it, such as most lessons for Linkin Park’s “Somewhere I Belong”. The fret-5 ear check still works.' },
  { id: 'drop-d', name: 'Drop D', midis: [38, 45, 50, 55, 59, 64], flats: false,
    hint: 'Standard, with only string 6 lowered a whole step to D. It lets you play a power chord on strings 6, 5 and 4 with one finger. Ear check for string 6: its fret 7 matches open string 5.' },
  { id: 'drop-db', name: 'Drop C♯', midis: [37, 44, 49, 54, 58, 63], flats: true,
    hint: 'E♭ standard, with string 6 lowered a further whole step to D♭ (the same note as C♯). Ear check for string 6: its fret 7 matches open string 5.' },
];
export const FRET_COUNT = 22;

export const stringNumber = (index) => 6 - index;
export const stringIndex = (number) => 6 - number;
export const midiAt = (string, fret) => TUNING[string] + fret;
export const freqOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const midiName = (midi, flats = false) => (flats ? FLAT_NAMES : SHARP_NAMES)[mod(midi, 12)] + (Math.floor(midi / 12) - 1);

/** Every place a pitch class lives, within a fret range and set of strings. */
export function cellsOf(pc, { from = 0, to = FRET_COUNT, strings = [0, 1, 2, 3, 4, 5] } = {}) {
  const cells = [];
  for (const string of strings) {
    for (let fret = from; fret <= to; fret++) {
      if (mod(midiAt(string, fret), 12) === mod(pc, 12)) cells.push({ string, fret, midi: midiAt(string, fret) });
    }
  }
  return cells;
}

// ---------------------------------------------------------- scale positions

const MINOR_PENT = [0, 3, 5, 7, 10];
// Each CAGED pattern starts on this note of the parent major scale, on string 6.
const CAGED = [
  { letter: 'C', offset: 4 },
  { letter: 'A', offset: 7 },
  { letter: 'G', offset: 9 },
  { letter: 'E', offset: 11 },
  { letter: 'D', offset: 2 },
];

const lowestOnSixth = (pc) => TUNING[0] + mod(pc - TUNING[0], 12);

function nextTone(pcs, midi) {
  do midi++; while (!pcs.has(mod(midi, 12)));
  return midi;
}

/**
 * Walk up the scale from a note on string 6 and lay the notes across the six strings.
 * `stays(span, count)` decides whether the next note still belongs on the current string,
 * given its distance in frets from the first note on that string and how many are there.
 */
function layOut(pcs, startMidi, stays) {
  const cells = [];
  let midi = startMidi;
  for (let string = 0; string < 6; string++) {
    const first = midi - TUNING[string];
    let count = 0;
    while (count === 0 || stays(midi - TUNING[string] - first, count)) {
      cells.push({ string, fret: midi - TUNING[string], midi });
      count++;
      midi = nextTone(pcs, midi);
    }
  }
  // A pattern that would dip below the nut is played an octave (12 frets) higher.
  const shift = Math.min(...cells.map((c) => c.fret)) < 0 ? 12 : 0;
  return cells.map((c) => ({ string: c.string, fret: c.fret + shift, midi: c.midi + shift }));
}

/** Which position systems make sense for a scale. The first one is the default. */
export function positionSystems(scaleId) {
  const { pent, mode } = SCALES[scaleId];
  if (pent) return ['boxes'];
  return mode === undefined ? ['3nps'] : ['caged', '3nps'];
}

export const SYSTEM_NAMES = { boxes: '5 shapes', caged: '5 CAGED patterns', '3nps': '3 notes per string' };

/**
 * Playable patterns for a scale in a key.
 *  - boxes: the five pentatonic shapes (two notes per string). Shape 1 starts on the
 *    minor-pentatonic root; blues scales add the blue note inside each shape.
 *  - caged: the five major-scale patterns, named after the open chord shape they wrap.
 *  - 3nps:  seven three-notes-per-string patterns, one starting on each scale note.
 */
export function positions(scaleId, root, system = positionSystems(scaleId)[0]) {
  const { pent, mode, degrees } = SCALES[scaleId];
  const rootPc = pcOf(root);
  const pcs = new Set(scalePcs(root, scaleId));

  if (system === 'boxes') {
    const minorRoot = pent === 'major' ? rootPc - 3 : rootPc;
    const pentPcs = new Set(MINOR_PENT.map((s) => mod(minorRoot + s, 12)));
    const extras = [...pcs].filter((pc) => !pentPcs.has(pc));
    return MINOR_PENT.map((offset, i) => {
      const box = layOut(pentPcs, lowestOnSixth(minorRoot + offset), (span, count) => count < 2);
      // A blue note sits just above the pentatonic note below it, on that note's string.
      const blue = box.slice(0, -1).flatMap((cell, k) => {
        const added = [];
        for (let midi = cell.midi + 1; midi < box[k + 1].midi; midi++) {
          if (extras.includes(mod(midi, 12))) added.push({ string: cell.string, fret: cell.fret + midi - cell.midi, midi });
        }
        return added;
      });
      const cells = [...box, ...blue].sort((a, b) => a.string - b.string || a.fret - b.fret);
      return { id: `shape${i + 1}`, label: `Shape ${i + 1}`, cells };
    });
  }

  if (system === 'caged') {
    const parent = rootPc - MAJOR_STEPS[mode];
    return CAGED.map(({ letter, offset }) => ({
      id: letter,
      label: `${letter} shape`,
      cells: layOut(pcs, lowestOnSixth(parent + offset), (span) => span <= 3),
    }));
  }

  return degrees.map((degree, i) => ({
    id: `nps${i + 1}`,
    label: `Position ${i + 1}`,
    cells: layOut(pcs, lowestOnSixth(rootPc + degreeSemitones(degree)), (span, count) => count < 3),
  }));
}

export const fretRange = (cells) => ({
  min: Math.min(...cells.map((c) => c.fret)),
  max: Math.max(...cells.map((c) => c.fret)),
});
