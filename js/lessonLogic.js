// Pure helpers for lesson steps, kept apart from the DOM so they can be tested.
import { cellsOf, midiAt, pcOf } from './theory.js';

/** The fretboard cells that count as right for a "tap" step. */
export function tapTargets(step) {
  const { from, to } = step.board;
  if (step.cells) return step.cells.map(([string, fret]) => ({ string: 6 - string, fret }));
  if (step.find) {
    const { notes, strings = [6, 5, 4, 3, 2, 1], from: lo = from, to: hi = to } = step.find;
    return notes.flatMap((note) => cellsOf(pcOf(note), { from: lo, to: hi, strings: strings.map((s) => 6 - s) }))
      .map(({ string, fret }) => ({ string, fret }));
  }
  const cells = [];
  for (let string = 0; string < 6; string++) {
    for (let fret = from; fret <= to; fret++) if (midiAt(string, fret) === step.midi) cells.push({ string, fret });
  }
  return cells;
}

/** How many of the targets must be tapped: one when any place for a pitch will do, otherwise all. */
export const tapNeed = (step) => step.need ?? (step.midi !== undefined ? 1 : tapTargets(step).length);
