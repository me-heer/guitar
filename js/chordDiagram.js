// Chord boxes: the neck standing upright, string 6 (low E) on the left, the nut on top.
import { h } from './dom.js';
import { strum } from './audio.js';
import { TUNING, chordNotes, mod, namer, pcOf, pretty } from './theory.js';
import { voicingMidis } from './data/chords.js';

const X0 = 34;
const DX = 17;
const Y0 = 36;
const DY = 25;

export function chordDiagram(v, { notes = false } = {}) {
  const fretted = v.frets.filter((f) => f > 0);
  const highest = Math.max(0, ...fretted);
  const base = highest <= 4 ? 1 : Math.min(...fretted);
  const rows = Math.max(4, highest - base + 1);
  const width = X0 + 5 * DX + 18;
  const height = Y0 + rows * DY + (notes ? 26 : 10);
  const rootPc = pcOf(v.root);
  const nameOf = namer(chordNotes(v.root, v.type));
  const x = (i) => X0 + i * DX;
  const y = (fret) => Y0 + (fret - base + 0.5) * DY;
  const isRoot = (i) => v.frets[i] !== null && mod(TUNING[i] + v.frets[i], 12) === rootPc;

  const parts = [];
  for (let row = 0; row <= rows; row++) parts.push(h('line', { class: 'cd-line', x1: x(0), x2: x(5), y1: Y0 + row * DY, y2: Y0 + row * DY }));
  for (let i = 0; i < 6; i++) parts.push(h('line', { class: 'cd-line', x1: x(i), x2: x(i), y1: Y0, y2: Y0 + rows * DY }));
  if (base === 1) parts.push(h('rect', { class: 'cd-nut', x: x(0) - 1, y: Y0 - 5, width: 5 * DX + 2, height: 5, rx: 1 }));
  else parts.push(h('text', { class: 'cd-base', x: X0 - 12, y: y(base) + 4 }, `${base}fr`));

  if (v.barre) {
    const a = 6 - v.barre.from;
    const b = 6 - v.barre.to;
    parts.push(h('rect', { class: 'cd-barre', x: x(a) - 8, y: y(v.barre.fret) - 8, width: (b - a) * DX + 16, height: 16, rx: 8 }));
  }

  v.frets.forEach((fret, i) => {
    if (fret === null) {
      parts.push(h('text', { class: 'cd-mute', x: x(i), y: Y0 - 11 }, '×'));
    } else if (fret === 0) {
      parts.push(h('circle', { class: `cd-open${isRoot(i) ? ' root' : ''}`, cx: x(i), cy: Y0 - 15, r: 4.6 }));
    } else {
      parts.push(h('circle', { class: `cd-dot${isRoot(i) ? ' root' : ''}`, cx: x(i), cy: y(fret), r: 7.6 }));
      if (v.fingers[i]) parts.push(h('text', { class: `cd-finger${isRoot(i) ? ' root' : ''}`, x: x(i), y: y(fret) + 0.5 }, v.fingers[i]));
    }
    if (notes && fret !== null) {
      parts.push(h('text', { class: `cd-note${isRoot(i) ? ' root' : ''}`, x: x(i), y: Y0 + rows * DY + 16 }, pretty(nameOf(TUNING[i] + fret))));
    }
  });

  return h('svg', {
    class: 'cd', viewBox: `0 0 ${width} ${height}`, role: 'img',
    'aria-label': `${v.id} chord: frets ${v.frets.map((f) => (f === null ? 'x' : f)).join(' ')} from string 6 to string 1`,
  }, parts);
}

/** A tappable chord box with its name. Tapping strums the chord. */
export function chordCard(v, { onPick, notes = false, label, current = false } = {}) {
  return h('button', {
    class: `chord-card${current ? ' on' : ''}`,
    type: 'button',
    'data-chord': v.id,
    onclick: () => { strum(voicingMidis(v)); onPick?.(v); },
  }, h('span', { class: 'chord-name' }, pretty(label ?? v.id)), chordDiagram(v, { notes }));
}
