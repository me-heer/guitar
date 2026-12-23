// Strumming patterns, fingerpicking patterns and picking exercises.
import { positions } from '../theory.js';

// Slots: D = down-strum, U = up-strum, . = the hand moves but misses the strings,
// x = muted “chuck”. A trailing ! is an accent. Eight slots = one bar of eighth notes.
export const STRUM_PATTERNS = [
  { id: 'ones', name: 'One strum a bar', level: 1, slots: 'D! . . . . . . .', say: 'ONE, two, three, four',
    how: 'Strum on 1 and let it ring for the whole bar. Count the other three beats out loud.' },
  { id: 'downs4', name: 'Four downs', level: 1, slots: 'D . D . D . D .', say: 'down, down, down, down',
    how: 'One down-strum on every beat. Between beats your hand still comes back up; it just does not touch the strings.' },
  { id: 'downup', name: 'Down-up eighths', level: 1, slots: 'D U D U D U D U', say: 'down-up, down-up, down-up, down-up',
    how: 'Down on every number, up on every “&”. Up-strums only need to catch the thinnest three or four strings.' },
  { id: 'd-du', name: 'Down, down-up', level: 1, slots: 'D . D U D . D U', say: 'down, down-up, down, down-up',
    how: 'Beats 1 and 3 are single downs. Beats 2 and 4 get a down and an up.' },
  { id: 'ballad', name: 'Slow build', level: 1, slots: 'D . D . D U D U', say: 'down, down, down-up, down-up',
    how: 'Two calm downs, then two beats of down-up. Good for slow songs.' },
  { id: 'faithful', name: 'Old faithful', level: 2, slots: 'D . D U . U D U', say: 'down, down-up, (miss)-up, down-up',
    how: 'The most used strum in pop and rock. The trick is beat 3: your hand goes down but misses the strings on purpose.' },
  { id: 'push', name: 'Syncopated', level: 2, slots: 'D . . U . U D U', say: 'down, (miss) up, (miss) up, down-up',
    how: 'Two missed downs in a row. Keep the hand swinging and count out loud until it feels natural.' },
  { id: 'rock8', name: 'Driving eighths', level: 2, slots: 'D! D D! D D! D D! D', allDown: true, say: 'DOWN-down, DOWN-down',
    how: 'All down-strums, with a little extra weight on each beat. Made for power chords and palm muting.' },
  { id: 'chuck', name: 'Backbeat chuck', level: 3, slots: 'D U x U D U x U', say: 'down-up, chk-up, down-up, chk-up',
    how: 'On beats 2 and 4, relax your fretting hand so the strings are muted, and strum down: you get a dry “chk”, like a snare drum.' },
  { id: 'waltz', name: 'Waltz (3 beats)', level: 2, slots: 'D! . D U D U', say: 'DOWN, down-up, down-up',
    how: 'Three beats in a bar instead of four. Lean on beat 1.' },
  { id: 'sixeight', name: 'Six-eight sway', level: 2, slots: 'D! D D D! D D', stepsPerBeat: 3, counts: ['1', '2', '3', '4', '5', '6'], allDown: true, say: 'ONE two three FOUR five six',
    how: 'Two slow pulses, each split in three. All down-strums; lean on 1 and 4 and let the others be light.' },
  { id: 'shuffle', name: 'Blues shuffle', level: 3, slots: 'D! U D U D! U D U', swing: true, say: 'DAH-da, dah-da',
    how: 'Same down-up motion, but swung: each beat is long-short, like a heartbeat. The up-strum arrives late.' },
  { id: 'sixteen-all', name: 'Straight sixteenths', level: 3, stepsPerBeat: 4, slots: 'D U D U D U D U D U D U D U D U', say: '1 e & a, 2 e & a',
    how: 'Four strums per beat. The hand moves twice as fast: down on the number and the “&”, up on “e” and “a”.' },
  { id: 'sixteen', name: 'Sixteenth groove', level: 4, stepsPerBeat: 4, slots: 'D! . D U . U D U D! . D U . U D U', say: '1 . & a . e & a',
    how: 'Old faithful at double speed, twice in a bar. Keep the wrist loose and the motion small.' },
];

export const PROGRESSIONS = [
  { id: 'em', name: 'Em (one chord)', bars: ['Em'] },
  { id: 'am', name: 'Am (one chord)', bars: ['Am'] },
  { id: 'em-am', name: 'Em · Am', bars: ['Em', 'Em', 'Am', 'Am'] },
  { id: 'a-d-e', name: 'A · D · E · A', bars: ['A', 'D', 'E', 'A'] },
  { id: 'g-c-d', name: 'G · C · D · G', bars: ['G', 'C', 'D', 'G'] },
  { id: 'g-em-c-d', name: 'G · Em · C · D', bars: ['G', 'Em', 'C', 'D'] },
  { id: 'am-dm-e', name: 'Am · Dm · E · Am', bars: ['Am', 'Dm', 'E', 'Am'] },
  { id: 'c-g-am-f', name: 'C · G · Am · F', bars: ['C', 'G', 'Am', 'F'] },
  { id: 'c-am-fmaj7-g', name: 'C · Am · Fmaj7 · G', bars: ['C', 'Am', 'Fmaj7', 'G'] },
  { id: 'am-f-c-g', name: 'Am · F · C · G', bars: ['Am', 'F', 'C', 'G'] },
  { id: 'jazzy', name: 'Cmaj7 · Am7 · Dm7 · G7', bars: ['Cmaj7', 'Am7', 'Dm7', 'G7'] },
  { id: 'blues-a', name: '12-bar blues in A', bars: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'] },
  { id: 'low-e', name: 'E5 (open strings 6, 5 and 4)', bars: ['E5'] },
  { id: 'e5-a5', name: 'E5 · A5 · D5 · A5 (open power chords)', bars: ['E5', 'A5', 'D5', 'A5'] },
  { id: 'power', name: 'G5 · C5 · D5 · C5 (movable power chords)', bars: ['G5', 'C5', 'D5', 'C5'] },
  { id: 'barre', name: 'F#m · Bm · E · A (two barre chords)', bars: ['F#m', 'Bm', 'E', 'A'] },
  { id: 'dorian', name: 'A Dorian · Am to D', bars: ['Am', 'Am', 'D', 'Am'] },
  { id: 'mixolydian', name: 'A Mixolydian · A to G', bars: ['A', 'A', 'G', 'A'] },
  { id: 'phrygian', name: 'E Phrygian · Em to F', bars: ['Em', 'Em', 'F', 'Em'] },
  { id: 'lydian', name: 'C Lydian · C to D', bars: ['C', 'C', 'D', 'C'] },
];

// p = thumb on the chord's bass string, P = thumb on the alternate bass string,
// i = index (string 3), m = middle (string 2), a = ring (string 1). + means together.
export const FINGER_PATTERNS = [
  { id: 'pima', name: 'Thumb, then fingers', level: 1, slots: 'p i m a p i m a',
    how: 'One note at a time, climbing from the bass. Let every note ring into the next.' },
  { id: 'pimami', name: 'Up and back (6/8)', level: 1, slots: 'p i m a m i', perBar: 6, stepsPerBeat: 3, counts: ['1', '2', '3', '4', '5', '6'],
    how: 'Six even notes: up to string 1 and back. Count “1 2 3 4 5 6” and lean on 1 and 4.' },
  { id: 'roll', name: 'Rolling eighths', level: 2, slots: 'p i m i a i m i',
    how: 'The index finger keeps returning between the other two. Aim for an even, quiet ripple.' },
  { id: 'pinch', name: 'Pinch and roll', level: 2, slots: 'p+a i m i p+a i m i',
    how: 'Thumb and ring finger pluck together (a “pinch”) on beats 1 and 3: bass and melody at once.' },
  { id: 'travis', name: 'Alternating bass', level: 3, slots: 'p i P m p i P m', roots: [6, 5],
    how: 'The thumb plays every beat, swapping between two bass strings like a metronome. The fingers fill the gaps. Learn the thumb alone first.' },
];

export const FINGER_PROGRESSIONS = [
  { id: 'em', name: 'Em (one chord)', bars: ['Em'] },
  { id: 'am', name: 'Am (one chord)', bars: ['Am'] },
  { id: 'c-am', name: 'C · Am', bars: ['C', 'Am'] },
  { id: 'am-c-g-em', name: 'Am · C · G · Em', bars: ['Am', 'C', 'G', 'Em'] },
  { id: 'c-g-am-em', name: 'C · G · Am · Em', bars: ['C', 'G', 'Am', 'Em'] },
  { id: 'am-dm-e', name: 'Am · Dm · E · Am', bars: ['Am', 'Dm', 'E', 'Am'], rootOn4: true },
  { id: 'g-d-em-c', name: 'G · D · Em · C', bars: ['G', 'D', 'Em', 'C'], rootOn4: true },
];

/** Tab steps for one bar of a fingerpicking pattern over a chord fingering. */
export function fingerSteps(pattern, voicing) {
  const bass = voicing.frets.findIndex((f) => f !== null);
  const alt = bass === 0 ? 2 : bass + 1;
  const stringOf = { p: 6 - bass, P: 6 - alt, i: 3, m: 2, a: 1 };
  return pattern.slots.split(' ').map((token) => (token === '.' ? { rest: true } : {
    n: token.split('+').map((finger) => [stringOf[finger], voicing.frets[6 - stringOf[finger]]]),
    f: token.replace('+', '').toLowerCase(),
  }));
}

// ----------------------------------------------------------------- tab text

/**
 * "6:5 6:8 5:5+4:7 -" → steps. Each token is string:fret; + joins notes played together; - is a rest.
 * A trailing letter marks technique: h hammer-on, p pull-off, / slide, b whole-step bend, ~ vibrato.
 * Picked notes alternate down/up by position unless strokes is "down" or "none".
 */
export function parseTab(text, { strokes = 'alt' } = {}) {
  return text.trim().split(/\s+/).map((token, i) => {
    if (token === '-') return { rest: true };
    const tech = /[hp/b~]$/.test(token) ? token.at(-1) : null;
    const n = (tech ? token.slice(0, -1) : token).split('+').map((part) => part.split(':').map(Number));
    const picked = tech !== 'h' && tech !== 'p' && tech !== '/';
    return { n, tech, s: !picked || strokes === 'none' ? null : strokes === 'down' ? 'd' : i % 2 ? 'u' : 'd' };
  });
}

const each = (strings, fn) => strings.map(fn).join(' ');
const DOWN = [6, 5, 4, 3, 2, 1];
const UP = [1, 2, 3, 4, 5, 6];

/** A scale position as an up-and-down run of single notes. */
export function runSteps(cells) {
  const up = [...cells].sort((a, b) => a.midi - b.midi);
  return [...up, ...up.slice(1, -1).reverse()].map((c, i) => ({ n: [[6 - c.string, c.fret]], s: i % 2 ? 'u' : 'd' }));
}

export const scaleRun = (scaleId, root, system, position = 0) => {
  const list = positions(scaleId, root, system);
  return runSteps((typeof position === 'string' ? list.find((p) => p.id === position) : list[position]).cells);
};

const shuffleBar = (s) => `${s}:0+${s - 1}:2 ${s}:0+${s - 1}:2 ${s}:0+${s - 1}:4 ${s}:0+${s - 1}:2 `.repeat(2);

export const EXERCISES = [
  { id: 'open-downs', name: 'Open strings, one per beat', group: 'First picking', bpm: 60, stepsPerBeat: 1, perBar: 4,
    steps: parseTab(each(DOWN, (s) => `${s}:0 `.repeat(4)), { strokes: 'down' }),
    how: 'Four slow down-strokes on each string. Small movement from the wrist; stop the pick just before the next string.' },
  { id: 'open-alt', name: 'Alternate picking on open strings', group: 'First picking', bpm: 60,
    steps: parseTab(each(DOWN, (s) => `${s}:0 `.repeat(8))),
    how: 'Down on the beat, up on the “&”. Make the up-stroke as loud as the down-stroke.' },
  { id: 'cross', name: 'String crossing', group: 'First picking', bpm: 56,
    steps: parseTab(`${'2:0 1:0 '.repeat(4)}${'1:0 2:0 '.repeat(4)}${'3:0 1:0 '.repeat(4)}4:0 3:0 2:0 1:0 2:0 3:0 4:0 3:0`),
    how: 'Bar 1: the pick travels around the outside of the two strings. Bar 2: it is trapped between them. Bar 3 skips a string. Keep down-up-down-up no matter what.' },
  { id: 'spider', name: 'One finger per fret (1-2-3-4)', group: 'Finger independence', bpm: 50,
    steps: parseTab(`${each(DOWN, (s) => `${s}:5 ${s}:6 ${s}:7 ${s}:8`)} ${each(UP, (s) => `${s}:8 ${s}:7 ${s}:6 ${s}:5`)}`),
    how: 'Fingers 1, 2, 3, 4 on frets 5, 6, 7, 8. Keep earlier fingers down as you add the next, and keep every finger close to the strings.' },
  { id: 'c-major-open', name: 'C major, open position', group: 'Scales', bpm: 60,
    steps: parseTab('5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3 -'),
    how: 'Fret 1 = finger 1, fret 2 = finger 2, fret 3 = finger 3. Say the note names as you play: C D E F G A B C.' },
  { id: 'g-major-open', name: 'G major, open position', group: 'Scales', bpm: 60,
    steps: parseTab('6:3 5:0 5:2 5:3 4:0 4:2 4:4 3:0 4:4 4:2 4:0 5:3 5:2 5:0 6:3 -'),
    how: 'G A B C D E F♯ G. The F♯ at fret 4 needs your pinky.' },
  { id: 'ode', name: 'Ode to Joy (Beethoven)', group: 'Melodies', bpm: 80, stepsPerBeat: 1, perBar: 4,
    steps: parseTab('1:0 1:0 1:1 1:3 1:3 1:1 1:0 2:3 2:1 2:1 2:3 1:0 1:0 2:3 2:3 -', { strokes: 'down' }),
    how: 'Your first tune: all on strings 1 and 2, in the key of C. One note per beat.' },
  { id: 'pent1', name: 'A minor pentatonic, shape 1', group: 'Scales', bpm: 60,
    steps: scaleRun('minorPentatonic', 'A', 'boxes', 0),
    how: 'Finger 1 plays every fret-5 note, finger 3 the fret-7 notes, finger 4 the fret-8 notes.' },
  { id: 'blues1', name: 'A blues scale, shape 1', group: 'Scales', bpm: 60,
    steps: scaleRun('blues', 'A', 'boxes', 0),
    how: 'Shape 1 with the blue note added on strings 5 and 3. Pass through it; do not stop on it.' },
  { id: 'a-minor', name: 'A natural minor at fret 5', group: 'Scales', bpm: 60,
    steps: scaleRun('minor', 'A', 'caged', 'G'),
    how: 'The pentatonic shape with two notes added per octave. On string 3, finger 1 reaches back to fret 4.' },
  { id: 'g-major-e', name: 'G major, E-shape pattern', group: 'Scales', bpm: 60,
    steps: scaleRun('major', 'G', 'caged', 'E'),
    how: 'Finger 2 starts on the root at fret 3. One finger per fret across frets 2 to 5.' },
  { id: 'g-3nps', name: 'G major, three notes per string', group: 'Scales', bpm: 56,
    steps: scaleRun('major', 'G', '3nps', 0),
    how: 'Three notes on every string means the picking pattern repeats: down-up-down, then up-down-up.' },
  { id: 'hammer', name: 'Hammer-ons', group: 'Legato', bpm: 56,
    steps: parseTab('6:5 6:8h 5:5 5:7h 4:5 4:7h 3:5 3:7h 2:5 2:8h 1:5 1:8h'),
    how: 'Pick the first note, then slam the next finger down like a tiny hammer. The second note is not picked.' },
  { id: 'pull', name: 'Pull-offs', group: 'Legato', bpm: 56,
    steps: parseTab('1:8 1:5p 2:8 2:5p 3:7 3:5p 4:7 4:5p 5:7 5:5p 6:8 6:5p'),
    how: 'Both fingers down first. Pick, then flick the higher finger off sideways (toward the floor) so it plucks the string.' },
  { id: 'slide', name: 'Slides', group: 'Legato', bpm: 56,
    steps: parseTab('3:5 3:7/ 3:7 3:5/ 2:5 2:8/ 2:8 2:5/'),
    how: 'Pick, then keep the pressure on and glide along the string to the next fret without picking again.' },
  { id: 'rock-riff', name: 'Palm-muted E riff', group: 'Riffs', bpm: 80,
    steps: parseTab('6:0 6:0 6:0 6:3 6:0 6:0 5:2 6:3 6:0 6:0 6:0 6:3 6:0 5:2 5:0 6:3', { strokes: 'down' }),
    how: 'All down-strokes. Rest the edge of your picking hand on the strings right at the bridge for a tight, chunky sound.' },
  { id: 'shuffle-a', name: '12-bar blues shuffle in A', group: 'Riffs', bpm: 80, swing: true,
    steps: parseTab([5, 5, 5, 5, 4, 4, 5, 5, 6, 4, 5, 6].map(shuffleBar).join(' '), { strokes: 'down' }),
    how: 'Two strings at a time. Finger 1 holds fret 2; finger 3 reaches to fret 4 and back. Swing it: long-short, long-short.' },
];

export const exercise = (id) => EXERCISES.find((e) => e.id === id);
export const strumPattern = (id) => STRUM_PATTERNS.find((p) => p.id === id);
export const fingerPattern = (id) => FINGER_PATTERNS.find((p) => p.id === id);
