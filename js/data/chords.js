// Chord fingerings. Frets and fingers are written from string 6 (low E) to string 1 (high E).
// Frets: a digit, or "x" for a string you do not play. Fingers: 1 index … 4 pinky, 0 = none.
import { CHORDS, TUNING, chordName, degreeSemitones, mod, pcOf } from '../theory.js';

const voicing = (root, type, frets, fingers, extra = {}) => ({
  id: chordName(root, type),
  root,
  type,
  frets: [...frets].map((f) => (f === 'x' ? null : Number(f))),
  fingers: [...fingers].map((f) => (f === 'x' ? 0 : Number(f))),
  ...extra,
});

export const OPEN_CHORDS = [
  voicing('E', 'min', '022000', '023000', {
    level: 1,
    tips: ['Two fingers, all six strings. The easiest full chord there is.', 'Arch both fingers so strings 3, 2 and 1 ring open.'],
  }),
  voicing('A', 'min', 'x02210', 'x02310', {
    level: 1,
    tips: ['Strum from string 5. Rest your thumb tip lightly on string 6 to keep it quiet.', 'Finger 1 must stand on its tip or it mutes string 1.'],
  }),
  voicing('E', 'maj', '022100', '023100', {
    level: 1,
    tips: ['Em plus finger 1 on string 3. Same shape as Am, moved one string lower.'],
  }),
  voicing('A', 'maj', 'x02220', 'x01230', {
    level: 1,
    tips: ['Three fingers squeeze into fret 2. Angle your hand so finger 3 still sits near the fret.', 'String 1 should ring open. If it is dead, roll finger 3 more onto its tip.'],
  }),
  voicing('D', 'maj', 'xx0232', 'xx0132', {
    level: 1,
    tips: ['A small triangle. Strum only the top four strings.', 'Changing between A and D, finger 3 never leaves string 2: it slides one fret.'],
  }),
  voicing('D', 'min', 'xx0231', 'xx0231', {
    level: 2,
    tips: ['Like D, but finger 1 moves to fret 1 of string 1 and fingers 2 and 3 fan out.'],
  }),
  voicing('G', 'maj', '320003', '210003', {
    level: 2,
    tips: ['A wide stretch. Place finger 3 (string 1) first while you learn it.', 'Many players use fingers 2, 3 and 4 instead; that makes the change to C faster.'],
  }),
  voicing('C', 'maj', 'x32010', 'x32010', {
    level: 2,
    tips: ['A diagonal staircase. Strum from string 5.', 'Curl finger 3 so it does not flatten onto string 4. Open string 3 must ring.'],
  }),
  voicing('F', 'maj', 'xx3211', 'xx3211', {
    level: 3,
    barre: { fret: 1, from: 2, to: 1 },
    tips: ['Finger 1 lies flat across strings 2 and 1 at fret 1: your first small barre.', 'Roll finger 1 slightly onto its bony edge and keep it close to the fret.'],
  }),
  voicing('E', '7', '020100', '020100', { level: 2, tips: ['E with finger 3 lifted. The open D string is the 7th.'] }),
  voicing('A', '7', 'x02020', 'x02030', { level: 2, tips: ['A with the middle note lifted. Open string 3 (G) is the 7th.'] }),
  voicing('D', '7', 'xx0212', 'xx0213', { level: 2, tips: ['A D triangle pointing the other way.'] }),
  voicing('G', '7', '320001', '320001', { level: 2, tips: ['G with string 1 moved down to fret 1. The hand shape looks like a stretched C.'] }),
  voicing('C', '7', 'x32310', 'x32410', { level: 3, tips: ['C plus your pinky on string 3, fret 3.'] }),
  voicing('B', '7', 'x21202', 'x21304', { level: 3, tips: ['The first chord that uses all four fingers. Needed for blues in E.'] }),
  voicing('A', 'm7', 'x02010', 'x02010', { level: 2, tips: ['Am with finger 3 lifted.'] }),
  voicing('E', 'm7', '020000', '020000', { level: 2, tips: ['One finger. Em with finger 3 lifted.'] }),
  voicing('D', 'm7', 'xx0211', 'xx0211', { level: 3, barre: { fret: 1, from: 2, to: 1 }, tips: ['Finger 1 flattens over strings 2 and 1.'] }),
  voicing('C', 'maj7', 'x32000', 'x32000', { level: 2, tips: ['C with finger 1 lifted. Soft and dreamy.'] }),
  voicing('F', 'maj7', 'xx3210', 'xx3210', { level: 2, tips: ['F without the barre: string 1 rings open. A great stand-in for F while you build strength.'] }),
  voicing('A', 'maj7', 'x02120', 'x02130', { level: 3, tips: ['A with the middle note one fret lower.'] }),
  voicing('D', 'maj7', 'xx0222', 'xx0111', { level: 3, barre: { fret: 2, from: 3, to: 1 }, tips: ['One finger flat across the top three strings at fret 2.'] }),
  voicing('A', 'sus2', 'x02200', 'x01200', { level: 1, tips: ['A with string 2 open. Neither major nor minor.'] }),
  voicing('A', 'sus4', 'x02230', 'x01240', { level: 2, tips: ['A with your pinky added on string 2, fret 3.'] }),
  voicing('D', 'sus2', 'xx0230', 'xx0130', { level: 2, tips: ['D with finger 2 lifted so string 1 rings open.'] }),
  voicing('D', 'sus4', 'xx0233', 'xx0134', { level: 2, tips: ['D with your pinky added on string 1, fret 3.'] }),
  voicing('E', 'sus4', '022200', '023400', { level: 2, tips: ['E with string 3 raised to fret 2.'] }),
  voicing('C', 'add9', 'x32033', 'x21034', { level: 2, tips: ['Pairs beautifully with the four-finger G (320033): fingers 3 and 4 never move.'] }),
];

export const OPEN_POWER_CHORDS = [
  voicing('E', '5', '022xxx', '011xxx', { level: 1, tips: ['Strum only the lowest three strings.'] }),
  voicing('A', '5', 'x022xx', 'x011xx', { level: 1, tips: ['Strum strings 5, 4 and 3.'] }),
  voicing('D', '5', 'xx023x', 'xx013x', { level: 1, tips: ['Strum strings 4, 3 and 2.'] }),
];

// Movable shapes: frets are offsets from the root's fret on `rootString`.
const shape = (id, name, type, rootString, frets, fingers, extra = {}) => ({
  id,
  name,
  type,
  rootString,
  frets: [...frets].map((f) => (f === 'x' ? null : Number(f))),
  fingers: [...fingers].map((f) => (f === 'x' ? 0 : Number(f))),
  ...extra,
});

export const SHAPES = [
  shape('p6', 'Power chord, root on string 6', '5', 6, '022xxx', '134xxx'),
  shape('p5', 'Power chord, root on string 5', '5', 5, 'x022xx', 'x134xx'),
  shape('E', 'E-shape barre, major', 'maj', 6, '022100', '134211', { barre: [6, 1] }),
  shape('Em', 'E-shape barre, minor', 'min', 6, '022000', '134111', { barre: [6, 1] }),
  shape('E7', 'E-shape barre, dominant 7th', '7', 6, '020100', '131211', { barre: [6, 1] }),
  shape('Em7', 'E-shape barre, minor 7th', 'm7', 6, '020000', '131111', { barre: [6, 1] }),
  shape('A', 'A-shape barre, major', 'maj', 5, 'x02220', 'x12341', { barre: [5, 1] }),
  shape('Am', 'A-shape barre, minor', 'min', 5, 'x02210', 'x13421', { barre: [5, 1] }),
  shape('A7', 'A-shape barre, dominant 7th', '7', 5, 'x02020', 'x13141', { barre: [5, 1] }),
  shape('Am7', 'A-shape barre, minor 7th', 'm7', 5, 'x02010', 'x13121', { barre: [5, 1] }),
  shape('Amaj7', 'A-shape barre, major 7th', 'maj7', 5, 'x02120', 'x13241', { barre: [5, 1] }),
];

/** Fret where a root sits on string 6 or 5, using fret 12 instead of the open string. */
export function rootFret(root, rootString) {
  const open = TUNING[6 - rootString];
  return mod(pcOf(root) - open, 12) || 12;
}

/** A movable shape placed on a root: movable(shapeE, "G") is the G barre chord at fret 3. */
export function movable(shapeDef, root) {
  const base = rootFret(root, shapeDef.rootString);
  return {
    id: chordName(root, shapeDef.type),
    root,
    type: shapeDef.type,
    frets: shapeDef.frets.map((f) => (f === null ? null : f + base)),
    fingers: shapeDef.fingers,
    barre: shapeDef.barre ? { fret: base, from: shapeDef.barre[0], to: shapeDef.barre[1] } : undefined,
    shape: shapeDef,
  };
}

/** MIDI notes of a voicing, low string to high, skipping muted strings. */
export const voicingMidis = (v) => v.frets.map((f, i) => (f === null ? null : TUNING[i] + f)).filter((m) => m !== null);

export const findOpenChord = (id) => [...OPEN_CHORDS, ...OPEN_POWER_CHORDS].find((c) => c.id === id);

/** The easiest fingering for any chord: an open chord if one exists, otherwise the lowest barre or power shape. */
export function bestVoicing(root, type) {
  const open = [...OPEN_CHORDS, ...OPEN_POWER_CHORDS].find((c) => c.type === type && pcOf(c.root) === pcOf(root));
  if (open) return { ...open, id: chordName(root, type), root };
  const placed = SHAPES.filter((s) => s.type === type).map((s) => movable(s, root));
  if (!placed.length) return null;
  return placed.reduce((best, v) => (Math.min(...v.frets.filter((f) => f !== null)) < Math.min(...best.frets.filter((f) => f !== null)) ? v : best));
}

const TYPE_BY_SUFFIX = Object.fromEntries(Object.entries(CHORDS).map(([type, c]) => [c.suffix, type]));

/** "F#m7" → { root: "F#", type: "m7" } */
export function parseChord(name) {
  const [, root, suffix] = /^([A-G][#b]?)(.*)$/.exec(name);
  return { root, type: TYPE_BY_SUFFIX[suffix] };
}

/** The easiest fingering for a chord name such as "Am", "G5" or "Bm". */
export function chordByName(name) {
  const { root, type } = parseChord(name);
  return bestVoicing(root, type);
}

// What to watch for when changing between two chords, using the fingerings shown in this app.
export const CHANGES = [
  { pair: ['Em', 'Am'], tip: 'Fingers 2 and 3 keep their shape and move together, one string toward the floor. Finger 1 lands last.' },
  { pair: ['E', 'Am'], tip: 'The whole three-finger shape moves across one string. Nothing changes inside the hand.' },
  { pair: ['A', 'D'], tip: 'Finger 3 never leaves string 2. It slides from fret 2 to fret 3 and guides the other two.' },
  { pair: ['D', 'E'], tip: 'Finger 1 never leaves string 3. It slides from fret 2 to fret 1 while fingers 2 and 3 jump to strings 5 and 4.' },
  { pair: ['A', 'E'], tip: 'No shared finger here. Lift all three a few millimetres and land them together, not one at a time.' },
  { pair: ['C', 'Am'], tip: 'Fingers 1 and 2 stay exactly where they are. Only finger 3 moves: string 5 fret 3 ↔ string 3 fret 2.' },
  { pair: ['G', 'C'], tip: 'Easiest with G fingered 3-2-4 (finger 3 on string 6, 2 on string 5, 4 on string 1): fingers 3 and 2 keep their shape and drop one string each to make C.' },
  { pair: ['G', 'D'], tip: 'Finger 3 hops from string 1 to string 2 on the same fret (3). Aim it first; the others fall in around it.' },
  { pair: ['G', 'Em'], tip: 'Finger 1 can stay on string 5, fret 2 if you play Em with fingers 1 and 2.' },
  { pair: ['C', 'F'], tip: 'Finger 1 stays on string 2, fret 1 and flattens to cover string 1 too. Fingers 2 and 3 each move one string toward the floor.' },
  { pair: ['Am', 'F'], tip: 'Finger 1 stays and flattens. Finger 2 moves to string 3; finger 3 reaches to string 4, fret 3.' },
  { pair: ['Am', 'Dm'], tip: 'Finger 2 moves from string 4 to string 3, same fret. Fingers 1 and 3 each move one string toward the floor, and finger 3 also goes up to fret 3.' },
  { pair: ['D', 'Dm'], tip: 'Finger 3 stays on string 2, fret 3. Finger 1 moves to string 1, fret 1; finger 2 takes over string 3, fret 2.' },
  { pair: ['C', 'G7'], tip: 'G7 is the C shape stretched wider: every finger moves one string outward.' },
  { pair: ['A7', 'D7'], tip: 'Lift, and land the D7 triangle on the top three strings as one shape.' },
  { pair: ['E7', 'A7'], tip: 'Both are two-finger chords. Finger 2 moves from string 5 to string 4, same fret. Finger 1 lifts, and finger 3 lands on string 2, fret 2.' },
  { pair: ['E', 'B7'], tip: 'Finger 2 stays on string 5, fret 2. Build the rest of B7 around it.' },
];

export const changeTip = (a, b) => CHANGES.find(({ pair }) => pair.includes(a) && pair.includes(b) && a !== b)?.tip
  ?? 'Look at the next shape before you move, lift only a few millimetres, and land all fingers together.';

/** Notes to play for a chord: its fingering when there is one, otherwise the chord tones stacked from the root. */
export function chordMidis(root, type) {
  const v = bestVoicing(root, type);
  if (v) return voicingMidis(v);
  const base = 45 + mod(pcOf(root) - 9, 12);
  return CHORDS[type].degrees.map((d) => base + degreeSemitones(d));
}
