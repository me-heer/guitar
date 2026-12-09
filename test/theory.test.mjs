// Checks the music theory against facts written out by hand from standard references,
// not against the code's own output.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORDS, INTERVALS, MAJOR_KEYS, MODE_ORDER, SCALES, bestRoot, chordNotes, chordPcs, diatonicChords,
  TUNINGS, keySignature, midiAt, midiName, mod, parentMajor, pcOf, positions, positionSystems, pretty,
  relativeMajor, relativeMinor, scaleNotes, scalePcs, scaleSteps, spellDegree,
} from '../js/theory.js';
import { OPEN_CHORDS, OPEN_POWER_CHORDS, SHAPES, movable, voicingMidis } from '../js/data/chords.js';
import { centsFrom, detectPitch, nearestNote } from '../js/pitch.js';

const words = (s) => s.split(' ');
const fretsByString = (cells) => [0, 1, 2, 3, 4, 5].map((s) => cells.filter((c) => c.string === s).map((c) => c.fret).join(' '));

test('major scales are spelled with one of each letter', () => {
  const expected = {
    C: 'C D E F G A B',
    G: 'G A B C D E F#',
    D: 'D E F# G A B C#',
    A: 'A B C# D E F# G#',
    E: 'E F# G# A B C# D#',
    B: 'B C# D# E F# G# A#',
    'F#': 'F# G# A# B C# D# E#',
    Db: 'Db Eb F Gb Ab Bb C',
    Ab: 'Ab Bb C Db Eb F G',
    Eb: 'Eb F G Ab Bb C D',
    Bb: 'Bb C D Eb F G A',
    F: 'F G A Bb C D E',
    Gb: 'Gb Ab Bb Cb Db Eb F',
  };
  for (const [root, notes] of Object.entries(expected)) assert.deepEqual(scaleNotes(root, 'major'), words(notes), root);
});

test('minor scales: natural, harmonic, melodic', () => {
  assert.deepEqual(scaleNotes('A', 'minor'), words('A B C D E F G'));
  assert.deepEqual(scaleNotes('E', 'minor'), words('E F# G A B C D'));
  assert.deepEqual(scaleNotes('D', 'minor'), words('D E F G A Bb C'));
  assert.deepEqual(scaleNotes('C', 'minor'), words('C D Eb F G Ab Bb'));
  assert.deepEqual(scaleNotes('F#', 'minor'), words('F# G# A B C# D E'));
  assert.deepEqual(scaleNotes('A', 'harmonicMinor'), words('A B C D E F G#'));
  assert.deepEqual(scaleNotes('A', 'melodicMinor'), words('A B C D E F# G#'));
});

test('step patterns', () => {
  assert.deepEqual(scaleSteps('major'), [2, 2, 1, 2, 2, 2, 1]);
  assert.deepEqual(scaleSteps('minor'), [2, 1, 2, 2, 1, 2, 2]);
  assert.deepEqual(scaleSteps('harmonicMinor'), [2, 1, 2, 2, 1, 3, 1]);
  assert.deepEqual(scaleSteps('minorPentatonic'), [3, 2, 2, 3, 2]);
  assert.deepEqual(scaleSteps('majorPentatonic'), [2, 2, 3, 2, 3]);
});

test('the seven modes: formulas and the white-key modes of C major', () => {
  const formulas = {
    ionian: '1 2 3 4 5 6 7',
    dorian: '1 2 b3 4 5 6 b7',
    phrygian: '1 b2 b3 4 5 b6 b7',
    lydian: '1 2 3 #4 5 6 7',
    mixolydian: '1 2 3 4 5 6 b7',
    aeolian: '1 2 b3 4 5 b6 b7',
    locrian: '1 b2 b3 4 b5 b6 b7',
  };
  const whiteKeys = { ionian: 'C', dorian: 'D', phrygian: 'E', lydian: 'F', mixolydian: 'G', aeolian: 'A', locrian: 'B' };
  const cMajor = new Set([0, 2, 4, 5, 7, 9, 11]);
  assert.deepEqual(MODE_ORDER, Object.keys(formulas));
  for (const [mode, formula] of Object.entries(formulas)) {
    assert.deepEqual(SCALES[mode].degrees, words(formula), mode);
    const root = whiteKeys[mode];
    assert.deepEqual(new Set(scalePcs(root, mode)), cMajor, `${root} ${mode} uses only the notes of C major`);
    assert.ok(scaleNotes(root, mode).every((n) => n.length === 1), `${root} ${mode} has no accidentals`);
    assert.equal(parentMajor(root, mode), 'C');
  }
  assert.deepEqual(scaleNotes('D', 'dorian'), words('D E F G A B C'));
  assert.deepEqual(scaleNotes('A', 'dorian'), words('A B C D E F# G'));
  assert.deepEqual(scaleNotes('E', 'phrygian'), words('E F G A B C D'));
  assert.deepEqual(scaleNotes('F', 'lydian'), words('F G A B C D E'));
  assert.deepEqual(scaleNotes('C', 'lydian'), words('C D E F# G A B'));
  assert.deepEqual(scaleNotes('G', 'mixolydian'), words('G A B C D E F'));
  assert.deepEqual(scaleNotes('A', 'mixolydian'), words('A B C# D E F# G'));
  assert.deepEqual(scaleNotes('B', 'locrian'), words('B C D E F G A'));
  assert.equal(parentMajor('A', 'dorian'), 'G');
  assert.equal(parentMajor('E', 'mixolydian'), 'A');
  assert.equal(parentMajor('F#', 'phrygian'), 'D');
});

test('pentatonic and blues scales', () => {
  assert.deepEqual(scaleNotes('A', 'minorPentatonic'), words('A C D E G'));
  assert.deepEqual(scaleNotes('E', 'minorPentatonic'), words('E G A B D'));
  assert.deepEqual(scaleNotes('C', 'majorPentatonic'), words('C D E G A'));
  assert.deepEqual(scaleNotes('G', 'majorPentatonic'), words('G A B D E'));
  assert.deepEqual(scaleNotes('A', 'blues'), words('A C D Eb E G'));
  assert.deepEqual(scaleNotes('E', 'blues'), words('E G A Bb B D'));
  assert.deepEqual(scaleNotes('C', 'majorBlues'), words('C D Eb E G A'));
  // A major pentatonic and its relative minor pentatonic share notes.
  assert.deepEqual(new Set(scalePcs('C', 'majorPentatonic')), new Set(scalePcs('A', 'minorPentatonic')));
});

test('intervals', () => {
  assert.deepEqual(INTERVALS.map((i) => i.short), words('P1 m2 M2 m3 M3 P4 TT P5 m6 M6 m7 M7 P8'));
  assert.equal(spellDegree('C', '3'), 'E');
  assert.equal(spellDegree('C', 'b3'), 'Eb');
  assert.equal(spellDegree('A', '5'), 'E');
  assert.equal(spellDegree('B', '5'), 'F#');
  assert.equal(spellDegree('F', '4'), 'Bb');
  assert.equal(spellDegree('E', 'b7'), 'D');
  assert.equal(spellDegree('G', '7'), 'F#');
});

test('chords are built from the right notes', () => {
  const expected = {
    'C maj': 'C E G', 'A min': 'A C E', 'E 5': 'E B', 'D sus2': 'D E A', 'D sus4': 'D G A',
    'B dim': 'B D F', 'C aug': 'C E G#', 'G 7': 'G B D F', 'C maj7': 'C E G B', 'D m7': 'D F A C',
    'B m7b5': 'B D F A', 'B dim7': 'B D F Ab', 'C 6': 'C E G A', 'C add9': 'C E G D',
    'E maj': 'E G# B', 'F maj': 'F A C', 'Bb maj': 'Bb D F', 'F# min': 'F# A C#', 'B 7': 'B D# F# A',
  };
  for (const [key, notes] of Object.entries(expected)) {
    const [root, type] = key.split(' ');
    assert.deepEqual(chordNotes(root, type), words(notes), key);
  }
});

test('chords in a key', () => {
  const names = (root, scale, sevenths) => diatonicChords(root, scale, sevenths).map((c) => c.name).join(' ');
  const numerals = (root, scale, sevenths) => diatonicChords(root, scale, sevenths).map((c) => c.numeral).join(' ');
  assert.equal(names('C', 'major'), 'C Dm Em F G Am Bdim');
  assert.equal(numerals('C', 'major'), 'I ii iii IV V vi vii°');
  assert.equal(names('G', 'major'), 'G Am Bm C D Em F#dim');
  assert.equal(names('A', 'major'), 'A Bm C#m D E F#m G#dim');
  assert.equal(names('A', 'minor'), 'Am Bdim C Dm Em F G');
  assert.equal(numerals('A', 'minor'), 'i ii° III iv v VI VII');
  assert.equal(names('C', 'major', true), 'Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5');
});

test('keys: signatures and relatives', () => {
  assert.equal(MAJOR_KEYS.length, 12);
  assert.equal(new Set(MAJOR_KEYS.map(pcOf)).size, 12);
  const sharps = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6 };
  const flats = { F: 1, Bb: 2, Eb: 3, Ab: 4, Db: 5 };
  for (const [key, n] of Object.entries(sharps)) assert.deepEqual([keySignature(key).sharps.length, keySignature(key).flats.length], [n, 0], key);
  for (const [key, n] of Object.entries(flats)) assert.deepEqual([keySignature(key).sharps.length, keySignature(key).flats.length], [0, n], key);
  assert.deepEqual(keySignature('A').sharps, words('F# C# G#'));
  assert.deepEqual(keySignature('Eb').flats, words('Bb Eb Ab'));
  assert.equal(relativeMinor('C'), 'A');
  assert.equal(relativeMinor('G'), 'E');
  assert.equal(relativeMinor('Eb'), 'C');
  assert.equal(relativeMajor('A'), 'C');
  assert.equal(relativeMajor('F#'), 'A');
  assert.equal(bestRoot(1, 'major'), 'Db');
  assert.equal(bestRoot(8, 'minor'), 'G#');
  assert.equal(bestRoot(10, 'minor'), 'Bb');
  assert.equal(bestRoot(3, 'major'), 'Eb');
});

test('fretboard notes in standard tuning', () => {
  const name = (stringNumber, fret) => midiName(midiAt(6 - stringNumber, fret)).replace(/\d/, '');
  assert.deepEqual([6, 5, 4, 3, 2, 1].map((s) => midiName(midiAt(6 - s, 0))), words('E2 A2 D3 G3 B3 E4'));
  assert.deepEqual([0, 1, 3, 5, 7, 8, 10, 12].map((f) => name(6, f)), words('E F G A B C D E'));
  assert.deepEqual([0, 2, 3, 5, 7, 8, 10, 12].map((f) => name(5, f)), words('A B C D E F G A'));
  assert.equal(name(2, 1), 'C');
  assert.equal(name(3, 2), 'A');
  assert.equal(name(4, 2), 'E');
  assert.equal(name(1, 3), 'G');
  // Tuning by the fifth fret: fret 5 equals the next open string, except string 3 (fret 4).
  for (const s of [6, 5, 4, 2]) assert.equal(midiAt(6 - s, 5), midiAt(6 - s + 1, 0));
  assert.equal(midiAt(3, 4), midiAt(4, 0));
});

test('the five pentatonic shapes of A minor', () => {
  const shapes = positions('minorPentatonic', 'A', 'boxes').map((p) => fretsByString(p.cells));
  assert.deepEqual(shapes[0], ['5 8', '5 7', '5 7', '5 7', '5 8', '5 8']);
  assert.deepEqual(shapes[1], ['8 10', '7 10', '7 10', '7 9', '8 10', '8 10']);
  assert.deepEqual(shapes[2], ['10 12', '10 12', '10 12', '9 12', '10 13', '10 12']);
  assert.deepEqual(shapes[3], ['0 3', '0 3', '0 2', '0 2', '1 3', '0 3']);
  assert.deepEqual(shapes[4], ['3 5', '3 5', '2 5', '2 5', '3 5', '3 5']);
  // C major pentatonic is the same five shapes.
  assert.deepEqual(positions('majorPentatonic', 'C', 'boxes').map((p) => fretsByString(p.cells)), shapes);
});

test('blues scale adds the blue note inside the shape', () => {
  const [shape1] = positions('blues', 'A', 'boxes');
  assert.deepEqual(fretsByString(shape1.cells), ['5 8', '5 6 7', '5 7', '5 7 8', '5 8', '5 8']);
  const [eShape1] = positions('blues', 'E', 'boxes');
  assert.deepEqual(fretsByString(eShape1.cells), ['0 3', '0 1 2', '0 2', '0 2 3', '0 3', '0 3']);
});

test('the five CAGED patterns of G major', () => {
  const byLetter = Object.fromEntries(positions('major', 'G', 'caged').map((p) => [p.id, fretsByString(p.cells)]));
  assert.deepEqual(byLetter.E, ['2 3 5', '2 3 5', '2 4 5', '2 4 5', '3 5', '2 3 5']);
  assert.deepEqual(byLetter.D, ['5 7 8', '5 7', '4 5 7', '4 5 7', '5 7 8', '5 7 8']);
  assert.deepEqual(byLetter.C, ['7 8 10', '7 9 10', '7 9 10', '7 9', '7 8 10', '7 8 10']);
  assert.deepEqual(byLetter.A, ['10 12', '9 10 12', '9 10 12', '9 11 12', '10 12 13', '10 12']);
  assert.deepEqual(byLetter.G, ['12 14 15', '12 14 15', '12 14', '11 12 14', '12 13 15', '12 14 15']);
});

test('modes reuse the parent major patterns; open-position C major', () => {
  const frets = (scale, root) => positions(scale, root, 'caged').map((p) => fretsByString(p.cells));
  assert.deepEqual(frets('dorian', 'A'), frets('major', 'G'));
  assert.deepEqual(frets('minor', 'E'), frets('major', 'G'));
  assert.deepEqual(frets('mixolydian', 'D'), frets('major', 'G'));
  const cShape = positions('major', 'C', 'caged').find((p) => p.id === 'C');
  assert.deepEqual(fretsByString(cShape.cells), ['0 1 3', '0 2 3', '0 2 3', '0 2', '0 1 3', '0 1 3']);
});

test('three-notes-per-string G major, position 1', () => {
  const [first] = positions('major', 'G', '3nps');
  assert.deepEqual(fretsByString(first.cells), ['3 5 7', '3 5 7', '4 5 7', '4 5 7', '5 7 8', '5 7 8']);
  assert.equal(positions('major', 'G', '3nps').length, 7);
});

test('every position in every key stays on the neck, in the scale, with no gaps', () => {
  for (const scaleId of Object.keys(SCALES)) {
    for (let pc = 0; pc < 12; pc++) {
      const root = bestRoot(pc, scaleId);
      const pcs = new Set(scalePcs(root, scaleId));
      for (const system of positionSystems(scaleId)) {
        for (const position of positions(scaleId, root, system)) {
          const where = `${root} ${scaleId} ${system} ${position.label}`;
          const midis = position.cells.map((c) => c.midi);
          for (const cell of position.cells) {
            assert.ok(cell.fret >= 0 && cell.fret <= 22, `${where}: fret ${cell.fret}`);
            assert.equal(cell.midi, midiAt(cell.string, cell.fret), where);
            assert.ok(pcs.has(mod(cell.midi, 12)), `${where}: note outside the scale`);
          }
          for (let midi = Math.min(...midis); midi <= Math.max(...midis); midi++) {
            if (pcs.has(mod(midi, 12))) assert.ok(midis.includes(midi), `${where}: skips MIDI ${midi}`);
          }
          assert.ok(Math.max(...position.cells.map((c) => c.fret)) - Math.min(...position.cells.map((c) => c.fret)) <= 6, `${where}: too wide`);
        }
      }
    }
  }
});

test('open chord fingerings contain exactly the right notes', () => {
  const expected = {
    Em: '022000', Am: 'x02210', E: '022100', A: 'x02220', D: 'xx0232', Dm: 'xx0231', G: '320003', C: 'x32010',
    F: 'xx3211', E7: '020100', A7: 'x02020', D7: 'xx0212', G7: '320001', C7: 'x32310', B7: 'x21202',
    Am7: 'x02010', Em7: '020000', Dm7: 'xx0211', Cmaj7: 'x32000', Fmaj7: 'xx3210', Amaj7: 'x02120', Dmaj7: 'xx0222',
    Asus2: 'x02200', Asus4: 'x02230', Dsus2: 'xx0230', Dsus4: 'xx0233', Esus4: '022200', Cadd9: 'x32033',
    E5: '022xxx', A5: 'x022xx', D5: 'xx023x',
  };
  const all = [...OPEN_CHORDS, ...OPEN_POWER_CHORDS];
  assert.deepEqual(all.map((c) => c.id).sort(), Object.keys(expected).sort());
  for (const v of all) {
    assert.equal(v.frets.map((f) => (f === null ? 'x' : f)).join(''), expected[v.id], v.id);
    const tones = new Set(chordPcs(v.root, v.type));
    const played = voicingMidis(v).map((m) => mod(m, 12));
    assert.ok(played.every((pc) => tones.has(pc)), `${v.id}: wrong note`);
    assert.equal(mod(voicingMidis(v)[0], 12), pcOf(v.root), `${v.id}: lowest note is the root`);
    // Every chord tone is present; only the 5th may be left out (C7).
    const fifth = mod(pcOf(v.root) + 7, 12);
    for (const pc of tones) assert.ok(played.includes(pc) || pc === fifth, `${v.id}: missing a chord tone`);
    // Fingers: fretted strings have a finger, open and muted strings do not.
    v.frets.forEach((f, i) => assert.equal(v.fingers[i] > 0, f !== null && f > 0, `${v.id}: finger on string ${6 - i}`));
  }
});

test('movable shapes give the right chord at every root', () => {
  const g = movable(SHAPES.find((s) => s.id === 'E'), 'G');
  assert.deepEqual(g.frets, [3, 5, 5, 4, 3, 3]);
  assert.deepEqual(movable(SHAPES.find((s) => s.id === 'Am'), 'B').frets, [null, 2, 4, 4, 3, 2]);
  assert.deepEqual(movable(SHAPES.find((s) => s.id === 'p6'), 'A').frets, [5, 7, 7, null, null, null]);
  assert.deepEqual(movable(SHAPES.find((s) => s.id === 'p5'), 'C').frets, [null, 3, 5, 5, null, null]);
  assert.deepEqual(movable(SHAPES.find((s) => s.id === 'A'), 'C').frets, [null, 3, 5, 5, 5, 3]);
  for (const shape of SHAPES) {
    for (let pc = 0; pc < 12; pc++) {
      const root = bestRoot(pc, 'major');
      const v = movable(shape, root);
      const tones = chordPcs(root, shape.type);
      const played = voicingMidis(v).map((m) => mod(m, 12));
      assert.deepEqual(new Set(played), new Set(tones), `${shape.id} on ${root}`);
      assert.equal(played[0], pcOf(root), `${shape.id} on ${root}: bass note`);
      assert.ok(Math.max(...v.frets.filter((f) => f !== null)) <= 22);
    }
  }
});

test('every chord type has a formula starting on the root', () => {
  for (const [id, type] of Object.entries(CHORDS)) assert.equal(type.degrees[0], '1', id);
  assert.equal(pretty('Bbm7b5'), 'B♭m7♭5');
  assert.equal(pretty('F#'), 'F♯');
});

test('pitch detection finds the open strings and a high note', () => {
  const sampleRate = 44100;
  const tone = (freq) => Float32Array.from({ length: 4096 }, (_, i) => {
    const t = (2 * Math.PI * freq * i) / sampleRate;
    // Fundamental weaker than the 2nd harmonic, as on a real low string.
    return 0.2 * Math.sin(t) + 0.3 * Math.sin(2 * t + 0.4) + 0.15 * Math.sin(3 * t + 1.1);
  });
  // Standard strings, plus the lowered string 6 of E♭ standard, Drop D and Drop C♯.
  const strings = { 37: 69.30, 38: 73.42, 39: 77.78, 40: 82.41, 45: 110.0, 50: 146.83, 55: 196.0, 59: 246.94, 64: 329.63 };
  for (const [midi, freq] of Object.entries(strings)) {
    const result = detectPitch(tone(freq), sampleRate);
    assert.ok(result, `no pitch for ${freq}`);
    assert.ok(Math.abs(centsFrom(result.freq, Number(midi))) < 3, `${freq} Hz read as ${result.freq}`);
    assert.equal(nearestNote(result.freq).midi, Number(midi));
  }
  // 15 cents flat low E is reported as flat.
  const flat = detectPitch(tone(82.41 * 2 ** (-15 / 1200)), sampleRate);
  assert.ok(Math.abs(centsFrom(flat.freq, 40) + 15) < 3);
  assert.ok(Math.abs(detectPitch(tone(987.77), sampleRate).freq - 987.77) < 3);
  assert.equal(detectPitch(new Float32Array(4096), sampleRate), null);
});

test('tuner tunings have the right open strings', () => {
  const expected = {
    standard: 'E A D G B E',
    eb: 'Eb Ab Db Gb Bb Eb',
    'drop-d': 'D A D G B E',
    'drop-db': 'Db Ab Db Gb Bb Eb',
  };
  // Hz of string 6 and string 1, from a standard pitch table.
  const outer = { standard: [82.41, 329.63], eb: [77.78, 311.13], 'drop-d': [73.42, 329.63], 'drop-db': [69.30, 311.13] };
  const names = (t) => t.midis.map((m) => midiName(m, t.flats).replace(/\d+$/, '')).join(' ');
  for (const t of TUNINGS) {
    assert.equal(names(t), expected[t.id], t.id);
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    assert.ok(Math.abs(hz(t.midis[0]) - outer[t.id][0]) < 0.01, `${t.id} string 6`);
    assert.ok(Math.abs(hz(t.midis[5]) - outer[t.id][1]) < 0.01, `${t.id} string 1`);
  }
});
