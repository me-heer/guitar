// Tools: everything you might want on its own, outside a session.
import { h } from '../dom.js';
import { page } from '../ui.js';

/** [address, screen it belongs to, name, what it is for] */
const TOOLS = [
  ['#/gear?tab=tuner', 'gear', 'Tuner', 'By microphone or by ear, in standard and three other tunings.'],
  ['#/rhythm?tab=metronome', 'rhythm', 'Metronome', 'Tempo, tap tempo, subdivisions and beats in a bar.'],
  ['#/rhythm?tab=strum', 'rhythm', 'Strumming', 'Patterns with arrows, over any progression, with a band if you like.'],
  ['#/rhythm?tab=picking', 'rhythm', 'Picking and riffs', 'Exercises, scales and riffs as tab that plays itself.'],
  ['#/rhythm?tab=finger', 'rhythm', 'Fingerpicking', 'Five patterns, from thumb-then-fingers to alternating bass.'],
  ['#/chords', 'chords', 'Chord book', 'Open chords, power chords and barre shapes, with fingering.'],
  ['#/chords?tab=changes', 'chords', 'One-minute changes', 'Count clean changes between two chords and beat your best.'],
  ['#/fretboard', 'fretboard', 'Fretboard', 'Notes, scales, modes, chord tones, intervals and keys on the neck.'],
  ['#/drills', 'drills', 'Drills', 'Ten quick questions for your fretboard, your ear or your theory.'],
  ['#/gear?tab=amp', 'gear', 'Amp and guitar', 'Settings to start from, and what every knob and switch does.'],
];

export const TOOL_SCREENS = new Set(['tools', ...TOOLS.map(([, screen]) => screen)]);

export const toolsView = () => page('Tools', 'Your session opens these for you. They are here for when you want just one.',
  h('div', { class: 'tool-list' }, TOOLS.map(([href, , name, what]) => h('a', { class: 'tool-row', href }, h('b', null, name), h('span', null, what)))));
