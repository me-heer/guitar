// The guitar on the home screen: a close-up you can play. Drawn the way you see your own, thin string on top.
import { pluck } from './audio.js';
import { h } from './dom.js';
import { TUNING } from './theory.js';

const W = 1440;
const H = 400;
const TOP = 122;
const GAP = 31;
const NUT_SIDE = -20;
const SADDLE = 1228;
const yOf = (string) => TOP + (5 - string) * GAP;
const G_CHORD = [43, 47, 50, 55, 59, 67]; // open G, so any strum sounds finished
const GAUGE = [5.4, 4.4, 3.5, 2.6, 2, 1.6];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Six strings that move when played. `strings` is [{ y, width, midi }] from string 6 to string 1.
 * pluck(i, x) sets one going; it settles by itself.
 */
export function liveStrings({ from, to, strings }) {
  const paths = strings.map((s, i) => h('path', { class: `live-string s${6 - i}`, d: `M${from} ${s.y}H${to}`, 'stroke-width': s.width }));
  const motion = strings.map(() => null);
  let frame = 0;

  const draw = (now) => {
    let moving = false;
    motion.forEach((m, i) => {
      if (!m) return;
      const t = (now - m.start) / 1000;
      const size = m.size * Math.exp(-t * (1.5 + i * 0.35));
      const { y } = strings[i];
      if (size < 0.35) { motion[i] = null; paths[i].setAttribute('d', `M${from} ${y}H${to}`); return; }
      moving = true;
      // Two overlapping waves: the plucked corner travels, then the whole string swings.
      const swing = Math.sin(t * (58 + i * 9)) * size;
      const corner = from + (to - from) * (0.5 + 0.32 * Math.cos(t * 7 + m.phase));
      paths[i].setAttribute('d', `M${from} ${y}Q${corner.toFixed(1)} ${(y + swing * 2).toFixed(2)} ${to} ${y}`);
    });
    frame = moving && paths[0].isConnected ? requestAnimationFrame(draw) : 0;
  };

  return {
    paths,
    pluck(i, { size = 9, sound = true, gain = 0.4 } = {}) {
      if (sound) pluck(strings[i].midi, { duration: 2.8, gain });
      if (still()) return;
      motion[i] = { start: performance.now(), size, phase: Math.random() * 2 };
      frame ||= requestAnimationFrame(draw);
    },
  };
}

const pole = (x, y) => h('circle', { class: 'g-pole', cx: x, cy: y, r: 6.5 });
const poles = (x, lean = 0) => [0, 1, 2, 3, 4, 5].map((s) => pole(x + (s - 2.5) * lean, yOf(s)));

function pickup(x, lean) {
  return h('g', null,
    h('rect', { class: 'g-pickup', x: x - 21, y: TOP - 30, width: 42, height: GAP * 5 + 60, rx: 20, transform: `skewX(${lean})`, 'transform-origin': `${x} ${H / 2}` }),
    poles(x, -Math.tan((lean * Math.PI) / 180) * GAP));
}

function humbucker(x) {
  return h('g', null,
    h('rect', { class: 'g-bobbin', x: x - 40, y: TOP - 32, width: 80, height: GAP * 5 + 64, rx: 8 }),
    h('line', { class: 'g-split', x1: x, x2: x, y1: TOP - 28, y2: TOP + GAP * 5 + 28 }), poles(x - 20), poles(x + 20));
}

const knob = (x, y) => h('g', { transform: `translate(${x} ${y})` },
  h('circle', { class: 'g-shadow', cx: 5, cy: 8, r: 31 }), h('circle', { class: 'g-knob', r: 30 }), h('circle', { class: 'g-knob-top', r: 21 }),
  h('line', { class: 'g-knob-line', x1: 0, x2: 0, y1: -19, y2: -29 }));

export function heroGuitar() {
  // The last frets of the neck, closing up toward the body as real ones do.
  const frets = [];
  for (let n = 12, x = 40; n <= 22; n++, x += 58 * 2 ** (-(n - 12) / 12)) frets.push({ n, x });
  const neckEnd = frets.at(-1).x + 30;
  const middle = (n) => { const i = n - 12; return (frets[i - 1].x + frets[i].x) / 2; };

  const strings = liveStrings({ from: NUT_SIDE, to: SADDLE, strings: G_CHORD.map((midi, i) => ({ midi, y: yOf(i), width: GAUGE[i] })) });
  const svg = h('svg', { class: 'guitar', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': 'An electric guitar. Press and drag across the strings to strum.' },
    h('defs', null,
      h('linearGradient', { id: 'g-neck', x1: 0, x2: 0, y1: 0, y2: 1 }, h('stop', { offset: '0', 'stop-color': '#5b3a2a' }), h('stop', { offset: '.5', 'stop-color': '#48291c' }), h('stop', { offset: '1', 'stop-color': '#311a12' })),
      h('linearGradient', { id: 'g-metal', x1: 0, x2: 0, y1: 0, y2: 1 }, h('stop', { offset: '0', 'stop-color': '#f4f6f6' }), h('stop', { offset: '.45', 'stop-color': '#aeb6b8' }), h('stop', { offset: '1', 'stop-color': '#dfe4e5' }))),
    // Pickguard: three-ply, wrapped round the pickups and reaching up to the controls.
    h('path', { class: 'g-guard', d: 'M546 96C548 38 604 20 690 22C820 26 930 14 1040 -22C1170 -64 1290 -104 1500 -120L1500 62C1420 66 1330 66 1262 76C1214 84 1192 108 1188 152L1186 262C1184 318 1140 338 1066 340C940 344 820 362 700 356C600 350 552 330 546 290Z' }),
    h('rect', { class: 'g-neck', x: -30, y: TOP - 24, width: neckEnd + 30, height: GAP * 5 + 48, rx: 10, fill: 'url(#g-neck)' }),
    frets.map(({ x }) => h('line', { class: 'g-fret', x1: x, x2: x, y1: TOP - 23, y2: TOP + GAP * 5 + 23 })),
    [15, 17, 19, 21].map((n) => h('circle', { class: 'g-inlay', cx: middle(n), cy: TOP + GAP * 2.5, r: 9 })),
    pickup(690, 0), pickup(842, -3), humbucker(1032),
    h('rect', { class: 'g-bridge', x: SADDLE - 34, y: TOP - 34, width: 118, height: GAP * 5 + 68, rx: 9, fill: 'url(#g-metal)' }),
    [0, 1, 2, 3, 4, 5].map((s) => h('g', null,
      h('rect', { class: 'g-saddle', x: SADDLE - 14, y: yOf(s) - 12, width: 62, height: 24, rx: 4 }),
      h('circle', { class: 'g-screw', cx: SADDLE + 34, cy: yOf(s), r: 4 }))),
    h('g', { transform: 'translate(1128 -4) rotate(-20)' }, h('rect', { class: 'g-slot', x: -44, y: -4, width: 88, height: 8, rx: 4 }), h('rect', { class: 'g-tip', x: -26, y: -13, width: 17, height: 26, rx: 7 })),
    knob(1272, -14), knob(1382, -30),
    h('g', { class: 'g-strings' }, strings.paths),
    h('rect', { class: 'g-touch', x: 0, y: TOP - 40, width: SADDLE, height: GAP * 5 + 80 }));

  // A string sounds when the pointer crosses it while pressed; passing over it only makes it shiver.
  let last = null;
  let pressed = false;
  const point = (event) => {
    const box = svg.getBoundingClientRect();
    const scale = Math.max(box.width / W, box.height / H);
    return (event.clientY - box.top - box.height / 2) / scale + H / 2;
  };
  const touch = svg.querySelector('.g-touch');
  touch.addEventListener('pointerdown', (event) => {
    pressed = true;
    last = point(event);
    const nearest = [0, 1, 2, 3, 4, 5].reduce((best, i) => (Math.abs(yOf(i) - last) < Math.abs(yOf(best) - last) ? i : best));
    if (Math.abs(yOf(nearest) - last) < GAP / 2) strings.pluck(nearest);
  });
  touch.addEventListener('pointermove', (event) => {
    const y = point(event);
    if (last !== null) {
      for (let i = 0; i < 6; i++) if ((yOf(i) - last) * (yOf(i) - y) < 0) strings.pluck(i, pressed ? {} : { size: 3.5, sound: false });
    }
    last = y;
  });
  touch.addEventListener('pointerleave', () => { last = null; pressed = false; });
  window.addEventListener('pointerup', () => { pressed = false; });

  svg.strum = ({ sound = true, size = 7 } = {}) => [0, 1, 2, 3, 4, 5].forEach((i) => setTimeout(() => strings.pluck(i, { sound, size, gain: 0.32 }), i * 34));
  return svg;
}

/** Six plain strings across a panel, for the tuner and the end of a session. */
export function stringBed({ midis = TUNING, gap = 34, width = 1000 } = {}) {
  const height = gap * 6;
  const strings = liveStrings({ from: 0, to: width, strings: midis.map((midi, i) => ({ midi, y: (5 - i + 0.5) * gap, width: GAUGE[i] })) });
  const el = h('svg', { class: 'string-bed', viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, strings.paths);
  el.pluck = strings.pluck;
  el.paths = strings.paths;
  el.strum = ({ sound = true, size = 9 } = {}) => midis.forEach((_, i) => setTimeout(() => strings.pluck(i, { sound, size, gain: 0.34 }), i * 42));
  return el;
}
