// Chords: the open-chord library, movable shapes, and one-minute changes.
import { fmtTime, h, mount, select } from '../dom.js';
import { chime, click, playSequence, strum } from '../audio.js';
import { chordCard, chordDiagram } from '../chordDiagram.js';
import { onLeave } from '../lifecycle.js';
import { bestOf, recordBest, store } from '../store.js';
import { timer } from '../timer.js';
import { CHORDS, FLAT_NAMES, SHARP_NAMES, TUNING, bestRoot, chordNotes, mod, pretty } from '../theory.js';
import { page, rich, tabView } from '../ui.js';
import { missingChords } from './songs.js';
import { CHANGES, OPEN_CHORDS, OPEN_POWER_CHORDS, SHAPES, changeTip, chordByName, movable, rootFret, voicingMidis } from '../data/chords.js';

const GROUPS = [
  ['Major and minor', ['Em', 'Am', 'E', 'A', 'D', 'Dm', 'G', 'C', 'F']],
  ['7th chords', ['E7', 'A7', 'D7', 'G7', 'C7', 'B7', 'Em7', 'Am7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Amaj7', 'Dmaj7']],
  ['Sus and add', ['Asus2', 'Asus4', 'Dsus2', 'Dsus4', 'Esus4', 'Cadd9']],
  ['Open power chords', ['E5', 'A5', 'D5']],
];
const ALL_OPEN = [...OPEN_CHORDS, ...OPEN_POWER_CHORDS];
const LEVEL = { 1: 'A first chord', 2: 'Early chord', 3: 'Takes a few weeks' };

function libraryTab(query) {
  const state = { id: ALL_OPEN.some((c) => c.id === query.get('chord')) ? query.get('chord') : 'Em' };
  const detail = h('section', { class: 'card chord-detail' });
  const grid = h('div', { class: 'stack' });
  const paint = () => {
    const v = ALL_OPEN.find((c) => c.id === state.id);
    const def = CHORDS[v.type];
    const related = CHANGES.filter(({ pair }) => pair.includes(v.id));
    mount(detail,
      h('div', { class: 'chord-big' }, chordDiagram(v, { notes: true })),
      h('div', { class: 'stack' },
        h('p', { class: 'eyebrow' }, LEVEL[v.level]),
        h('h2', null, `${pretty(v.id)} · ${pretty(v.root)} ${def.name.toLowerCase()}`),
        h('p', null, 'Notes: ', h('strong', null, chordNotes(v.root, v.type).map(pretty).join('  ')), ' · formula ', h('span', { class: 'mono' }, pretty(def.degrees.join('  ')))),
        h('ul', { class: 'tips' }, v.tips.map((tip) => h('li', null, tip))),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn primary play', onclick: () => strum(voicingMidis(v)) }, 'Strum'),
          h('button', { type: 'button', class: 'btn play', onclick: () => playSequence(voicingMidis(v), { gap: 0.32, duration: 2 }) }, 'One string at a time')),
        related.length > 0 && h('div', { class: 'stack-s' }, h('h3', null, 'Changing from here'),
          related.map(({ pair, tip }) => {
            const other = pair.find((name) => name !== v.id);
            return h('p', null, h('a', { href: `#/chords?tab=changes&a=${encodeURIComponent(v.id)}&b=${encodeURIComponent(other)}` }, `${pretty(v.id)} ↔ ${pretty(other)}`), ': ', tip);
          }))));
    mount(grid, GROUPS.map(([title, ids]) => h('div', { class: 'stack-s' }, h('h3', null, title),
      h('div', { class: 'chord-row' }, ids.map((id) => chordCard(ALL_OPEN.find((c) => c.id === id), {
        current: id === state.id, onPick: () => {
          // The detail card changes height per chord; keep the grid under the finger.
          const top = grid.getBoundingClientRect().top;
          detail.style.minHeight = `${detail.offsetHeight}px`;
          state.id = id;
          paint();
          window.scrollBy({ top: grid.getBoundingClientRect().top - top, behavior: 'instant' });
          if (detail.getBoundingClientRect().bottom < window.innerHeight * 0.4) detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
      }))))));
  };
  paint();
  return h('div', { class: 'stack' },
    h('p', { class: 'legend' }, 'Chord boxes: left line is string 6 (thick). Numbers are fingers: 1 index, 2 middle, 3 ring, 4 pinky. ○ open, × not played. The coloured dot is the root. Tap a chord to hear it.'),
    detail, grid);
}

export function movableTab(query) {
  const state = { shape: SHAPES.some((s) => s.id === query.get('shape')) ? query.get('shape') : 'E', pc: 7 };
  const wrap = h('div', { class: 'stack' });
  const HOW = {
    5: 'Finger 1 on the root, fingers 3 and 4 two frets higher on the next two strings. Play only those three strings and let finger 1 lightly mute the rest.',
    barre6: 'Finger 1 lies across all six strings. Roll it slightly onto its bony edge, thumb low behind the neck, elbow in. Start around fret 5 where it is easiest.',
    barre5: 'Finger 1 lies across strings 5 to 1 and its tip touches string 6 to mute it. The root is under finger 1 on string 5.',
  };
  const paint = () => {
    const shape = SHAPES.find((s) => s.id === state.shape);
    const root = bestRoot(state.pc, 'major');
    const v = movable(shape, root);
    const open = TUNING[6 - shape.rootString];
    const table = Array.from({ length: 12 }, (_, i) => i + 1).map((fret) => {
      const pc = mod(open + fret, 12);
      return [fret, SHARP_NAMES[pc] === FLAT_NAMES[pc] ? SHARP_NAMES[pc] : `${pretty(SHARP_NAMES[pc])}/${pretty(FLAT_NAMES[pc])}`, pc];
    });
    mount(wrap,
      h('div', { class: 'controls' },
        select('Shape', SHAPES.map((s) => [s.id, s.name]), state.shape, (value) => { state.shape = value; paint(); }),
        select('Root', Array.from({ length: 12 }, (_, pc) => [pc, pretty(bestRoot(pc, 'major'))]), state.pc, (value) => { state.pc = Number(value); paint(); })),
      h('section', { class: 'card chord-detail' },
        h('div', { class: 'chord-big' }, chordDiagram(v, { notes: true })),
        h('div', { class: 'stack' },
          h('h2', null, `${pretty(v.id)} at fret ${rootFret(root, shape.rootString)}`),
          h('p', null, rich(`${shape.name}. The root **${pretty(root)}** is on **string ${shape.rootString}, fret ${rootFret(root, shape.rootString)}**. Notes: ${chordNotes(root, shape.type).map(pretty).join(' ')}.`)),
          h('p', null, shape.type === '5' ? HOW[5] : shape.rootString === 6 ? HOW.barre6 : HOW.barre5),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary play', onclick: () => strum(voicingMidis(v)) }, 'Strum')))),
      h('section', { class: 'card stack' },
        h('h3', null, `Where each root is on string ${shape.rootString}`),
        h('p', { class: 'legend' }, 'Slide the same shape to any of these frets. Tap one to move it.'),
        h('div', { class: 'fret-table' }, table.map(([fret, name, pc]) => h('button', {
          type: 'button', class: `fret-cell${pc === state.pc ? ' on' : ''}`, onclick: () => { state.pc = pc; paint(); },
        }, h('small', { class: 'mono' }, fret), h('b', null, name))))));
  };
  paint();
  return wrap;
}

const CHANGE_CHOICES = [...ALL_OPEN.map((c) => c.id), 'Bm', 'F#m', 'B', 'C#m', 'Gm', 'G5', 'C5'];
const pairKey = (a, b) => [a, b].sort().join('|');

/** The pair to open with: of the ones you have been taught, the slowest. A pair with no score comes first. */
const weakestPair = () => CHANGES.map(({ pair }) => pair).filter((pair) => !missingChords({ chords: pair }).length)
  .sort((x, y) => bestOf('changes', pairKey(...x), 'count') - bestOf('changes', pairKey(...y), 'count'))[0] ?? ['Em', 'Am'];

export function changesTab(query) {
  const [a, b] = weakestPair();
  const state = {
    a: CHANGE_CHOICES.includes(query.get('a')) ? query.get('a') : a,
    b: CHANGE_CHOICES.includes(query.get('b')) ? query.get('b') : b,
    phase: 'idle', left: 60, count: 20,
  };
  const wrap = h('div', { class: 'stack' });
  let interval = null;
  const stop = () => { clearInterval(interval); interval = null; };
  onLeave(stop);

  // Three clicks to get ready, then sixty seconds on the clock.
  const start = () => {
    stop();
    const begin = Date.now() + 3000;
    const tick = () => {
      const t = (Date.now() - begin) / 1000; // negative during the count-in
      const phase = t < 0 ? 'count' : 'run';
      const left = t < 0 ? Math.ceil(-t) : 60 - Math.floor(t);
      if (phase === 'run' && left <= 0) {
        stop();
        chime();
        state.phase = 'score';
        state.count = bestOf('changes', pairKey(state.a, state.b), 'count') || 20;
        if (!timer.current?.running) store.updateToday((day) => { day.seconds += 60; });
        paint();
        return;
      }
      if (phase === state.phase && left === state.left) return;
      if (phase === 'count') click({ kind: 'beat' });
      else if (state.phase === 'count') click({ kind: 'accent' });
      state.phase = phase;
      state.left = left;
      paint();
    };
    state.phase = 'idle';
    interval = setInterval(tick, 100);
    tick();
  };

  function paint() {
    const key = pairKey(state.a, state.b);
    const history = (store.state.records.changes[key] || []).slice(-10);
    const best = bestOf('changes', key, 'count');
    const options = CHANGE_CHOICES.map((id) => [id, pretty(id)]);
    const busy = state.phase === 'count' || state.phase === 'run';
    mount(wrap,
      h('p', null, rich('Pick two chords. For **one minute**, change back and forth, strumming each chord once, and count every clean change. Then log the number and try to beat it tomorrow. **30** is enough for songs; **60** is fluent.')),
      h('div', { class: 'changes' }, h('div', { class: 'stack' }, h('div', { class: 'controls' },
        select('From', options, state.a, (value) => { state.a = value; stop(); state.phase = 'idle'; paint(); }),
        select('To', options, state.b, (value) => { state.b = value; stop(); state.phase = 'idle'; paint(); })),
      h('div', { class: 'chord-row' }, chordCard(chordByName(state.a), { label: state.a }), chordCard(chordByName(state.b), { label: state.b })),
      h('p', { class: 'feedback' }, h('strong', null, 'What to watch: '), changeTip(state.a, state.b))),
      h('section', { class: 'card stack center' },
        state.phase === 'score'
          ? [h('h2', null, 'Time. How many clean changes?'),
            h('div', { class: 'row center' },
              h('button', { type: 'button', class: 'btn', 'aria-label': 'One fewer', onclick: () => { state.count = Math.max(0, state.count - 1); paint(); } }, '−'),
              h('output', { class: 'big-num mono' }, state.count),
              h('button', { type: 'button', class: 'btn', 'aria-label': 'One more', onclick: () => { state.count += 1; paint(); } }, '+'),
              h('button', { type: 'button', class: 'btn', 'aria-label': 'Five more', onclick: () => { state.count += 5; paint(); } }, '+5')),
            h('div', { class: 'row center' },
              h('button', { type: 'button', class: 'btn primary', onclick: () => { recordBest('changes', key, 'count', state.count); state.phase = 'idle'; paint(); } }, 'Save score'),
              h('button', { type: 'button', class: 'btn', onclick: () => { state.phase = 'idle'; paint(); } }, 'Discard'))]
          : [h('div', { class: `big-num mono${state.phase === 'run' ? ' live' : ''}` }, state.phase === 'count' ? state.left : state.phase === 'run' ? fmtTime(state.left) : '1:00'),
            h('p', { class: 'legend' }, state.phase === 'count' ? 'Get ready…' : state.phase === 'run' ? 'Change, strum, change, strum. Count the clean ones.' : best ? `Your best for this pair: ${best} changes.` : 'No score for this pair yet.'),
            h('div', { class: 'row center' }, busy
              ? h('button', { type: 'button', class: 'btn stop', onclick: () => { stop(); state.phase = 'idle'; paint(); } }, 'Cancel')
              : h('button', { type: 'button', class: 'btn primary big play', onclick: start }, 'Start one minute'))])),
      history.length > 0 && h('section', { class: 'card stack' },
        h('h3', null, `${pretty(state.a)} ↔ ${pretty(state.b)}: your last ${history.length} ${history.length === 1 ? 'score' : 'scores'}`),
        h('div', { class: 'bars' }, history.map((r) => h('div', { class: 'bars-col' },
          h('i', { style: `height: ${Math.max(6, Math.min(100, (r.count / Math.max(60, best)) * 100))}%` }),
          h('b', { class: 'mono' }, r.count), h('small', null, r.day.slice(5))))),
        h('p', { class: 'legend' }, 'The bar is full at 60 changes a minute.')));
  }
  paint();
  return wrap;
}

export function chordsView({ query }) {
  return page('Chords', 'Shapes, how to finger them, and how to get from one to the next.',
    tabView([
      ['open', 'Open chords', libraryTab],
      ['movable', 'Power & barre', movableTab],
      ['changes', 'One-minute changes', changesTab],
    ], query));
}
