import start from './start.js';
import chords from './chords.js';
import rhythm from './rhythm.js';
import lead from './lead.js';
import theory from './theory.js';

export const TRACKS = {
  basics: 'Basics',
  chords: 'Chords',
  rhythm: 'Rhythm',
  lead: 'Lead',
  theory: 'Theory',
};

export const LESSONS = [...start, ...chords, ...rhythm, ...lead, ...theory];
export const lessonById = (id) => LESSONS.find((lesson) => lesson.id === id);
