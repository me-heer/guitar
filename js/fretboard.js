// The fretboard: an SVG neck you can tap. Drawn the way you see tab and scale charts:
// the thin string 1 on top, the thick string 6 at the bottom, the nut on the left.
import { h } from './dom.js';
import { pluck } from './audio.js';
import { midiAt, mod, pcOf, pretty } from './theory.js';

const GAP = 30;
const TOP = 20;
const BOTTOM = 30;
const OPEN_W = 42;
const EDGE = 14;
const SINGLE_INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const ALL_STRINGS = [0, 1, 2, 3, 4, 5];
const STRING_WIDTHS = [2.8, 2.3, 1.9, 1.4, 1.1, 0.9];

/** A fretboard cell from the string number guitarists use (6 = low E … 1 = high E). */
export const cell = (stringNumber, fret) => ({ string: 6 - stringNumber, fret, midi: midiAt(6 - stringNumber, fret) });

export function allCells(from = 0, to = 12, strings = ALL_STRINGS) {
  const cells = [];
  for (const string of strings) for (let fret = from; fret <= to; fret++) cells.push({ string, fret, midi: midiAt(string, fret) });
  return cells;
}

/**
 * Marks for a set of spelled notes. `degrees` runs parallel to `notes`; the first note is the root.
 * label: "name" (C, F♯), "degree" (R, ♭3) or "none".
 */
export function toneMarks(notes, degrees, { from = 0, to = 12, strings = ALL_STRINGS, label = 'name', cells, kindOf } = {}) {
  const byPc = new Map(notes.map((note, i) => [pcOf(note), { name: pretty(note), degree: degrees[i] === '1' ? 'R' : pretty(degrees[i]), i }]));
  return (cells ?? allCells(from, to, strings))
    .filter((c) => byPc.has(mod(midiAt(c.string, c.fret), 12)))
    .map((c) => {
      const tone = byPc.get(mod(midiAt(c.string, c.fret), 12));
      return {
        string: c.string,
        fret: c.fret,
        label: label === 'name' ? tone.name : label === 'degree' ? tone.degree : '',
        kind: kindOf ? kindOf(degrees[tone.i]) : tone.i === 0 ? 'root' : 'note',
      };
    });
}

/**
 * @returns {{ el: HTMLElement, show(marks): void, flash(string, fret, kind?, label?, ms?): void, onTap: Function|null }}
 * A mark is { string, fret, label, kind } with kind one of
 * root | note | soft | blue | good | bad | ask | hit.
 */
export function fretboard({ from = 0, to = 12, onTap = null, sound = true, fretW = 52 } = {}) {
  const first = Math.max(from, 1);
  const frets = to - first + 1;
  const left = from === 0 ? OPEN_W : EDGE;
  const width = left + frets * fretW + EDGE;
  const height = TOP + 5 * GAP + BOTTOM;
  const xOf = (fret) => (fret === 0 ? left - 22 : left + (fret - first + 0.5) * fretW);
  const yOf = (string) => TOP + (5 - string) * GAP;
  const inRange = (fret) => (fret === 0 ? from === 0 : fret >= first && fret <= to);

  const wood = h('rect', { class: 'fb-wood', x: left, y: TOP - 11, width: frets * fretW, height: 5 * GAP + 22, rx: 3 });
  const wires = [];
  const numbers = [];
  const inlays = [];
  const hits = [];
  for (let fret = first; fret <= to; fret++) {
    wires.push(h('line', { class: 'fb-fret', x1: left + (fret - first + 1) * fretW, x2: left + (fret - first + 1) * fretW, y1: TOP - 11, y2: TOP + 5 * GAP + 11 }));
    const marked = SINGLE_INLAYS.includes(fret) || fret === 12;
    numbers.push(h('text', { class: `fb-num${marked ? ' strong' : ''}`, x: xOf(fret), y: height - 9 }, fret));
    if (SINGLE_INLAYS.includes(fret)) inlays.push(h('circle', { class: 'fb-inlay', cx: xOf(fret), cy: TOP + 2.5 * GAP, r: 5.5 }));
    if (fret === 12) {
      inlays.push(h('circle', { class: 'fb-inlay', cx: xOf(fret), cy: TOP + 1.5 * GAP, r: 5.5 }));
      inlays.push(h('circle', { class: 'fb-inlay', cx: xOf(fret), cy: TOP + 3.5 * GAP, r: 5.5 }));
    }
  }
  const strings = ALL_STRINGS.map((string) => h('line', {
    class: 'fb-string', x1: from === 0 ? 6 : left, x2: width - EDGE, y1: yOf(string), y2: yOf(string), 'stroke-width': STRING_WIDTHS[string],
  }));
  for (const string of ALL_STRINGS) {
    if (from === 0) hits.push(h('rect', { class: 'fb-hit', 'data-s': string, 'data-f': 0, x: 0, y: yOf(string) - GAP / 2, width: left - 2, height: GAP }));
    for (let fret = first; fret <= to; fret++) {
      hits.push(h('rect', { class: 'fb-hit', 'data-s': string, 'data-f': fret, x: xOf(fret) - fretW / 2, y: yOf(string) - GAP / 2, width: fretW, height: GAP }));
    }
  }
  const nut = from === 0
    ? h('rect', { class: 'fb-nut', x: left - 4, y: TOP - 12, width: 6, height: 5 * GAP + 24, rx: 1.5 })
    : h('line', { class: 'fb-fret', x1: left, x2: left, y1: TOP - 11, y2: TOP + 5 * GAP + 11 });
  if (from === 0) numbers.push(h('text', { class: 'fb-num', x: xOf(0), y: height - 9 }, 'open'));

  const layer = h('g', { class: 'fb-marks' });
  const svg = h('svg', {
    class: 'fb-svg',
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': `Guitar fretboard, frets ${from} to ${to}`,
    style: `width: max(100%, ${left + frets * 40 + EDGE}px); max-width: ${Math.round(width * 1.3)}px`,
  }, wood, inlays, wires, nut, strings, numbers, layer, hits);

  const markEl = ({ string, fret, label = '', kind = 'note' }) => h('g', {
    class: `mk mk-${kind}`, transform: `translate(${xOf(fret)} ${yOf(string)})`,
  }, h('circle', { r: 12.5 }), h('text', { class: String(label).length > 2 ? 'tiny' : '', y: 0.5 }, label));

  // On a narrow screen the neck is wider than the page and scrolls sideways; say so when it does.
  const scroller = h('div', { class: 'fb' }, svg);
  const hint = h('p', { class: 'legend fb-hint', hidden: true }, 'Swipe the neck sideways to see more frets.');
  new ResizeObserver(() => { hint.hidden = scroller.scrollWidth <= scroller.clientWidth + 2; }).observe(scroller);

  const api = {
    el: h('div', { class: 'fb-wrap' }, scroller, hint),
    onTap,
    show(marks = []) {
      layer.replaceChildren(...marks.filter((m) => inRange(m.fret)).map(markEl));
    },
    flash(string, fret, kind = 'hit', label = '', ms = 520) {
      if (!inRange(fret)) return;
      const el = markEl({ string, fret, label, kind });
      el.classList.add('mk-flash');
      layer.append(el);
      setTimeout(() => el.remove(), ms);
    },
    /** Scroll a wide board so this fret is in view. */
    focus(fret) {
      const ratio = svg.getBoundingClientRect().width / width;
      scroller.scrollTo({ left: Math.max(0, xOf(fret) * ratio - scroller.clientWidth / 2), behavior: 'smooth' });
    },
  };

  svg.addEventListener('click', (event) => {
    const target = event.target.closest('.fb-hit');
    if (!target) return;
    const string = Number(target.dataset.s);
    const fret = Number(target.dataset.f);
    if (sound) pluck(midiAt(string, fret));
    api.onTap?.({ string, fret, midi: midiAt(string, fret) });
  });

  return api;
}
