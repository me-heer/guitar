// Decides what goes into a practice session. Pure, so it can be tested.
import { routineMinutes } from './data/curriculum.js';

export const LENGTHS = [5, 10, 20, 30, 45, 60];

const TUNE = { id: 'tune', title: 'Tune up', minutes: 1, what: 'Pluck each string and follow the needle until it settles.', href: '#/gear?tab=tuner' };
// A first session has to end in music, before any chord is learned.
const FIRST_GROOVE = {
  id: 'groove', title: 'Play with a band', minutes: 3, href: '#/rhythm?tab=strum&pattern=ones&prog=low-e',
  what: 'Pluck the thickest string on every 1 and let it ring. Nothing to hold down. The band does the rest.',
};

/**
 * The steps for one day: tune, then as much of the stage's routine as fits.
 * Five and ten minutes keep one or two blocks and move through the others day by day, so nothing is dropped for good.
 */
export function sessionSteps(stage, minutes, { day = 0, first = false } = {}) {
  if (first) return [TUNE, FIRST_GROOVE, { ...stage.routine.find((b) => b.id === 'lesson'), minutes: 10 }];
  if (minutes >= 15) return [TUNE, ...routineMinutes(stage, minutes)];
  const lesson = stage.routine.find((b) => b.id === 'lesson');
  const rest = stage.routine.filter((b) => b.id !== 'warm' && b.id !== 'lesson');
  const turn = (offset) => rest[(day + offset) % rest.length];
  if (minutes < 10) return [TUNE, { ...turn(0), minutes: minutes - TUNE.minutes }];
  // Ten minutes: a lesson one day, two practice blocks the next.
  const pair = day % 2 ? [turn(0), turn(1)] : [lesson, turn(0)];
  return [TUNE, ...pair.map((block, i) => ({ ...block, minutes: i ? 4 : 5 }))];
}

/** The step to open: the first one not done yet, or the start when all are. */
export const nextStep = (steps, blocks = {}) => Math.max(0, steps.findIndex((step) => !blocks[step.id]));

export const dayNumber = (date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
