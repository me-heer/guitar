// A short lick for every day, all written for this app. Levels follow the stages: 1 is stages 1–2, 2 is 3–4, 3 is 5 and up.
// key and scale say which notes it uses; the tests hold every riff to them.
import { parseTab } from './rhythm.js';

const riff = (id, name, level, bpm, key, scale, tab, how, extra = {}) => ({ id, name, level, bpm, key, scale, how, steps: parseTab(tab, { strokes: extra.strokes ?? 'alt' }), ...extra });

export const RIFFS = [
  riff('porch-light', 'Porch Light', 1, 60, 'E', 'minorPentatonic', '6:0 6:3 5:0 5:2 4:0 5:2 5:0 6:3', 'Finger 3 on every fret 3, finger 2 on every fret 2. Everything else is open.'),
  riff('slow-train', 'Slow Train', 1, 66, 'E', 'minorPentatonic', '6:0 6:0 5:2 6:0 6:3 6:0 5:0 5:2', 'Keep coming back to the low E, like wheels on a track.', { strokes: 'down' }),
  riff('doorbell', 'Doorbell', 1, 60, 'E', 'minorPentatonic', '1:0 2:0 3:0 2:0 1:3 1:0 2:3 2:0', 'All on the three thin strings. Let the notes ring into each other.'),
  riff('side-street', 'Side Street', 1, 64, 'E', 'minorPentatonic', '5:0 5:2 4:0 4:2 4:0 5:2 5:0 -', 'Up and back again, then one beat of silence. The gap is part of the tune.'),
  riff('kettle', 'Kettle', 1, 64, 'E', 'minorPentatonic', '4:0 4:2 3:0 4:2 4:0 5:2 4:0 -', 'Three strings and one finger. Aim for the same volume on each.'),
  riff('paper-boat', 'Paper Boat', 1, 60, 'C', 'major', '2:1 2:0 3:2 3:0 4:3 4:2 5:3 -', 'C major drifting downhill. One finger per fret.'),
  riff('night-owl', 'Night Owl', 1, 64, 'E', 'minorPentatonic', '6:3 6:0 5:2 5:0 6:3 6:0 6:0 -', 'Finish on the low E and let it go dark.'),
  riff('question', 'Question Mark', 2, 66, 'A', 'minorPentatonic', '3:5 3:7 2:5 3:7 3:5 4:7 4:5 4:7', 'Shape 1 at fret 5. It ends on the root, A, so it sounds settled.'),
  riff('answer', 'The Answer', 2, 66, 'A', 'minorPentatonic', '2:8 2:5 3:7 3:5 4:7 - 4:7 -', 'Play Question Mark, then this. That is a conversation.'),
  riff('late-bus', 'Late Bus', 2, 70, 'A', 'minorPentatonic', '1:5 2:8 2:5 3:7 2:5 3:7 3:5 4:7', 'Every other note steps back up. Keep the picking strictly down-up.'),
  riff('engine-room', 'Engine Room', 2, 88, 'E', 'minor', '6:0+5:2 6:0 6:0 6:3+5:5 6:0 6:0 6:5+5:7 6:3+5:5', 'Palm-mute the single low E and let the power chords open up.', { strokes: 'down' }),
  riff('quick-step', 'Quick Step', 2, 60, 'A', 'minorPentatonic', '4:5 4:7h 3:5 3:7h 2:5 2:8h 1:5 -', 'Pick once per string and hammer the second note.'),
  riff('blue-corner', 'Blue Corner', 2, 64, 'A', 'blues', '3:7 3:8 3:7 3:5 4:7 4:5 4:7 -', 'The second note is the blue note. Lean on it, then leave.'),
  riff('cry', 'One Long Cry', 3, 60, 'A', 'minorPentatonic', '3:7b - 2:5 1:5 2:8 2:5 3:7~ -', 'Bend string 3 up a whole step until it matches string 2, fret 5.'),
  riff('long-road', 'Long Road', 3, 72, 'A', 'minorPentatonic', '2:8 2:10/ 1:8 1:10 1:8 2:10 2:8 3:9', 'Shape 2. The slide on string 2 is how you get there from shape 1.'),
  riff('bright-six', 'Bright Six', 3, 72, 'A', 'dorian', '3:5 3:7 2:5 2:7 2:5 3:7 3:5 4:7', 'String 2, fret 7 is F♯: the note that turns minor into Dorian.'),
  riff('twelfth-floor', 'Twelfth Floor', 3, 76, 'E', 'minorPentatonic', '1:12 1:15 1:12 2:15 2:12 3:14 3:12 4:14', 'Porch Light, a full octave up. Same shape, smaller frets.'),
  riff('open-sky', 'Open Sky', 3, 72, 'E', 'minorPentatonic', '1:3 1:0p 2:3 2:0p 3:2 3:0p 4:2 4:0p', 'Pull off to the open string each time. Four picks, eight notes.'),
  riff('two-at-once', 'Two at Once', 3, 72, 'A', 'minorPentatonic', '2:5+1:5 3:7 2:5+1:5 3:7 2:8+1:8 2:5+1:5 3:7 -', 'Flatten finger 1 across two strings. Rock and roll starts here.'),
];

export const riffById = (id) => RIFFS.find((r) => r.id === id);

const DAY = 86400000;
const levelFor = (stage) => (stage <= 2 ? 1 : stage <= 4 ? 2 : 3);

/** The riff for a date: a new one each day from your level, all of them before any repeats. */
export function riffOfDay(date, stage) {
  const pool = RIFFS.filter((r) => r.level === levelFor(stage));
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  return pool[day % pool.length];
}
