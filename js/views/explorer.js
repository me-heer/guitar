// Fretboard: explore notes, scales, chords, intervals and keys on the neck.
import { h, mount, segmented, select } from '../dom.js';
import { atTime, audioContext, playSequence, pluck, strum } from '../audio.js';
import { chordCard } from '../chordDiagram.js';
import { allCells, fretboard, toneMarks } from '../fretboard.js';
import { keyChords, scaleMidis, stepStrip } from '../kit.js';
import {
  CHORDS, FLAT_NAMES, INTERVALS, MAJOR_KEYS, NATURALS, SCALES, SHARP_NAMES, bestRoot, chordName, chordNotes, diatonicChords,
  fretRange, keySignature, midiAt, mod, parentMajor, pcOf, positionSystems, positions, pretty, relativeMajor, relativeMinor,
  scaleNotes, simplify, spellDegree, SYSTEM_NAMES,
} from '../theory.js';
import { page, rich, setQuery, tabView } from '../ui.js';
import { OPEN_CHORDS, OPEN_POWER_CHORDS, SHAPES, chordMidis, movable } from '../data/chords.js';

const PCS = Array.from({ length: 12 }, (_, pc) => pc);
const validRoot = (text) => (/^[A-G][#b]?$/.test(text ?? '') ? pcOf(text) : null);
const fretChoice = (current, onChange) => h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Frets shown'),
  segmented([[12, '0–12'], [15, '0–15'], [22, '0–22']], current, (v) => onChange(Number(v)), { label: 'Frets shown' }));
const labelChoice = (current, onChange) => h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Labels'),
  segmented([['name', 'Note names'], ['degree', 'Scale numbers']], current, onChange, { label: 'Labels' }));

// -------------------------------------------------------------------- notes

function notesTab() {
  const state = { show: 'natural', pc: 0, frets: 12 };
  const wrap = h('div', { class: 'stack' });
  const said = h('p', { class: 'feedback', 'aria-live': 'polite' }, 'Tap anywhere on the neck to hear the note and see its name.');
  const paint = () => {
    const fb = fretboard({ from: 0, to: state.frets });
    const wanted = (pc) => (state.show === 'all' ? true : state.show === 'natural' ? NATURALS.includes(SHARP_NAMES[pc]) : pc === state.pc);
    const marks = allCells(0, state.frets).filter((c) => wanted(mod(c.midi, 12))).map((c) => ({
      ...c, label: pretty(SHARP_NAMES[mod(c.midi, 12)]), kind: state.show === 'one' || mod(c.midi, 12) === 0 && state.show !== 'all' ? 'root' : 'note',
    }));
    fb.show(state.show === 'none' ? [] : marks);
    fb.onTap = ({ string, fret, midi }) => {
      const pc = mod(midi, 12);
      const name = SHARP_NAMES[pc] === FLAT_NAMES[pc] ? SHARP_NAMES[pc] : `${pretty(SHARP_NAMES[pc])} / ${pretty(FLAT_NAMES[pc])}`;
      fb.flash(string, fret, 'hit', '', 500);
      said.textContent = `${name}: string ${6 - string}, ${fret ? `fret ${fret}` : 'open'}.`;
    };
    mount(wrap,
      h('div', { class: 'controls' },
        h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Show'),
          segmented([['natural', 'Natural notes'], ['all', 'All 12'], ['one', 'One note'], ['none', 'Hide (test yourself)']], state.show, (v) => { state.show = v; paint(); }, { label: 'Notes to show' })),
        state.show === 'one' && select('Note', PCS.map((pc) => [pc, SHARP_NAMES[pc] === FLAT_NAMES[pc] ? SHARP_NAMES[pc] : `${pretty(SHARP_NAMES[pc])} / ${pretty(FLAT_NAMES[pc])}`]), state.pc, (v) => { state.pc = Number(v); paint(); }),
        fretChoice(state.frets, (v) => { state.frets = v; paint(); })),
      fb.el, said,
      h('p', { class: 'legend' }, 'Top line is string 1 (thin). Fret 12 repeats the open strings one octave higher, so frets 13–22 repeat frets 1–10.'));
  };
  paint();
  return wrap;
}

// ------------------------------------------------------------------- scales

function playCells(fb, cells) {
  const up = [...cells].sort((a, b) => a.midi - b.midi);
  const run = [...up, ...up.slice(0, -1).reverse()];
  const start = audioContext().currentTime + 0.06;
  run.forEach((c, i) => {
    pluck(c.midi, { when: start + i * 0.3, duration: 1 });
    atTime(start + i * 0.3, () => fb.flash(c.string, c.fret, 'hit', '', 280));
  });
}

export function scalesTab(query) {
  const state = {
    scale: SCALES[query.get('scale')] ? query.get('scale') : 'minorPentatonic',
    pc: validRoot(query.get('root')) ?? 9,
    system: query.get('system'),
    pos: 'all', label: 'name', frets: 15,
  };
  const wrap = h('div', { class: 'stack' });
  const scaleOptions = [...new Set(Object.values(SCALES).map((s) => s.group))].map((group) => ({
    group, options: Object.entries(SCALES).filter(([, s]) => s.group === group).map(([id, s]) => [id, s.name]),
  }));

  const paint = () => {
    const def = SCALES[state.scale];
    const root = bestRoot(state.pc, state.scale);
    const systems = positionSystems(state.scale);
    if (!systems.includes(state.system)) state.system = systems[0];
    const list = positions(state.scale, root, state.system);
    const position = list.find((p) => p.id === state.pos);
    if (!position) state.pos = 'all';
    const notes = scaleNotes(root, state.scale);
    const frets = position && fretRange(position.cells).max > state.frets ? 22 : state.frets;
    const kindOf = (d) => (d === '1' ? 'root' : (d === 'b5' && def.pent === 'minor') || (d === 'b3' && def.pent === 'major' && def.degrees.includes('3')) ? 'blue' : 'note');
    const fb = fretboard({ from: 0, to: frets });
    fb.show(position
      ? [...toneMarks(notes, def.degrees, { from: 0, to: frets, label: 'none', kindOf: () => 'soft' }),
        ...toneMarks(notes, def.degrees, { cells: position.cells, label: state.label, kindOf })]
      : toneMarks(notes, def.degrees, { from: 0, to: frets, label: state.label, kindOf }));
    setQuery({ tab: 'scales', scale: state.scale, root, system: systems.length > 1 ? state.system : undefined });

    const parent = parentMajor(root, state.scale);
    const same = def.group === 'Modes' && def.mode !== 0 ? `Same notes as **${pretty(parent)} major**, with ${pretty(root)} as home.`
      : state.scale === 'minor' ? `Relative major: **${pretty(simplify(relativeMajor(root)))} major** has the same notes.`
        : state.scale === 'major' ? `Relative minor: **${pretty(simplify(relativeMinor(root)))} minor** has the same notes.`
          : state.scale === 'minorPentatonic' ? `Same notes and shapes as **${pretty(simplify(relativeMajor(root)))} major pentatonic**.`
            : state.scale === 'majorPentatonic' ? `Same notes and shapes as **${pretty(simplify(relativeMinor(root)))} minor pentatonic**.` : null;

    mount(wrap,
      h('div', { class: 'controls' },
        select('Key (root note)', PCS.map((pc) => [pc, pretty(bestRoot(pc, state.scale))]), state.pc, (v) => { state.pc = Number(v); paint(); }),
        select('Scale', scaleOptions, state.scale, (v) => { state.scale = v; state.pos = 'all'; paint(); }),
        select('Position', [['all', 'Whole neck'], ...list.map((p) => { const r = fretRange(p.cells); return [p.id, `${p.label} · frets ${r.min}–${r.max}`]; })], state.pos, (v) => { state.pos = v; paint(); }),
        systems.length > 1 && h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Position system'),
          segmented(systems.map((id) => [id, SYSTEM_NAMES[id]]), state.system, (v) => { state.system = v; state.pos = 'all'; paint(); }, { label: 'Position system' })),
        labelChoice(state.label, (v) => { state.label = v; paint(); }),
        fretChoice(state.frets, (v) => { state.frets = v; paint(); })),
      fb.el,
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary play', onclick: () => (position ? playCells(fb, position.cells) : playSequence(scaleMidis(root, state.scale, { down: true }), { gap: 0.3 })) },
          position ? 'Play this position' : 'Play one octave'),
        h('span', { class: 'legend' }, position ? 'Bright dots are the position; faint dots are the rest of the scale.' : 'Orange dots are the root. Pick a position to learn one shape at a time.')),
      h('section', { class: 'card stack' },
        h('h2', null, `${pretty(root)} ${def.name.toLowerCase()}`),
        h('p', null, def.feel),
        stepStrip(root, state.scale),
        h('p', { class: 'legend' }, 'Formula compared with the major scale: ', h('span', { class: 'mono' }, pretty(def.degrees.join('  '))), '. W = whole step (2 frets), H = half step (1 fret).'),
        same && h('p', null, rich(same)),
        def.degrees.length === 7 && [h('h3', null, 'Chords built from this scale'), keyChords(root, state.scale)]));
    if (position) requestAnimationFrame(() => fb.focus(fretRange(position.cells).min + 1));
  };
  paint();
  return wrap;
}

// ------------------------------------------------------------------- chords

function chordsTab(query) {
  const state = { pc: validRoot(query.get('root')) ?? 0, type: CHORDS[query.get('type')] ? query.get('type') : 'maj', label: 'degree', frets: 12 };
  const wrap = h('div', { class: 'stack' });
  const paint = () => {
    const def = CHORDS[state.type];
    const root = bestRoot(state.pc, 'major');
    const notes = chordNotes(root, state.type);
    const fb = fretboard({ from: 0, to: state.frets });
    fb.show(toneMarks(notes, def.degrees, { from: 0, to: state.frets, label: state.label }));
    const open = [...OPEN_CHORDS, ...OPEN_POWER_CHORDS].filter((c) => c.type === state.type && pcOf(c.root) === state.pc);
    const moved = SHAPES.filter((s) => s.type === state.type).map((s) => ({ v: movable(s, root), label: `${chordName(root, state.type)} · ${s.name.split(',')[0]}` }));
    mount(wrap,
      h('div', { class: 'controls' },
        select('Root', PCS.map((pc) => [pc, pretty(bestRoot(pc, 'major'))]), state.pc, (v) => { state.pc = Number(v); paint(); }),
        select('Chord type', Object.entries(CHORDS).map(([id, c]) => [id, c.name]), state.type, (v) => { state.type = v; paint(); }),
        labelChoice(state.label, (v) => { state.label = v; paint(); }),
        fretChoice(state.frets, (v) => { state.frets = v; paint(); })),
      fb.el,
      h('section', { class: 'card stack' },
        h('h2', null, `${pretty(chordName(root, state.type))} · ${def.name}`),
        h('p', null, 'Notes: ', h('strong', null, notes.map(pretty).join('  ')), ' · formula ', h('span', { class: 'mono' }, pretty(def.degrees.join('  ')))),
        h('p', { class: 'legend' }, 'Any handful of these dots that you can reach is this chord. The amber dots are the root.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary play', onclick: () => strum(chordMidis(root, state.type)) }, 'Hear it')),
        (open.length > 0 || moved.length > 0) && [h('h3', null, 'Ways to finger it'),
          h('div', { class: 'chord-row' }, open.map((v) => chordCard(v, { notes: true })), moved.map(({ v, label }) => chordCard(v, { notes: true, label })))]));
  };
  paint();
  return wrap;
}

// ---------------------------------------------------------------- intervals

function intervalsTab() {
  const state = { root: { string: 0, fret: 5 }, semis: 7 };
  const wrap = h('div', { class: 'stack' });
  const paint = () => {
    const iv = INTERVALS[state.semis];
    const rootMidi = midiAt(state.root.string, state.root.fret);
    const rootName = bestRoot(mod(rootMidi, 12), 'major');
    const target = simplify(spellDegree(rootName, iv.degree));
    const fb = fretboard({ from: 0, to: 15 });
    const marks = allCells(0, 15).filter((c) => mod(c.midi, 12) === mod(rootMidi + state.semis, 12) && c.midi !== rootMidi).map((c) => ({
      ...c, label: c.midi === rootMidi + state.semis ? pretty(iv.degree) : '', kind: c.midi === rootMidi + state.semis ? 'note' : 'soft',
    }));
    fb.show([...marks, { ...state.root, label: 'R', kind: 'root' }]);
    fb.onTap = ({ string, fret }) => { state.root = { string, fret }; paint(); };
    mount(wrap,
      h('p', null, 'Tap any note to make it the root. Then choose an interval to see where it sits from there.'),
      segmented(INTERVALS.slice(1).map((i) => [i.semitones, i.short]), state.semis, (v) => { state.semis = Number(v); paint(); }, { label: 'Interval', cls: 'wrap' }),
      fb.el,
      h('section', { class: 'card stack' },
        h('h2', null, `${iv.name}: ${iv.semitones} ${iv.semitones === 1 ? 'fret' : 'frets'}`),
        h('p', null, rich(`From **${pretty(rootName)}**, a ${iv.name.toLowerCase()} up is **${pretty(target)}**. As a scale number it is **${pretty(iv.degree)}**.`)),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn primary play', onclick: () => playSequence([rootMidi, rootMidi + state.semis], { gap: 0.6 }) }, 'One after the other'),
          h('button', { type: 'button', class: 'btn play', onclick: () => strum([rootMidi, rootMidi + state.semis]) }, 'Together')),
        h('p', { class: 'legend' }, 'Labelled dots are exactly that interval above the root. Faint dots are the same note in other octaves.')));
  };
  paint();
  return wrap;
}

// --------------------------------------------------------------------- keys

function keysTab(query) {
  const state = { key: MAJOR_KEYS.includes(query.get('key')) ? query.get('key') : 'C' };
  const wrap = h('div', { class: 'stack' });
  const PROGS = [['I – IV – V', [0, 3, 4, 0]], ['I – V – vi – IV', [0, 4, 5, 3]], ['I – vi – IV – V', [0, 5, 3, 4]], ['ii – V – I', [1, 4, 0]]];
  const paint = () => {
    const { key } = state;
    const minor = relativeMinor(key);
    const sig = keySignature(key);
    const chords = diatonicChords(key, 'major');
    const count = (list, word) => `${list.length} ${word}${list.length === 1 ? '' : 's'}: ${list.map(pretty).join(' ')}`;
    const point = (i, r) => [130 + r * Math.cos(((i * 30 - 90) * Math.PI) / 180), 130 + r * Math.sin(((i * 30 - 90) * Math.PI) / 180)];
    const circle = h('svg', { class: 'circle', viewBox: '0 0 260 260', role: 'group', 'aria-label': 'Circle of fifths' },
      h('circle', { class: 'cf-ring', cx: 130, cy: 130, r: 104 }), h('circle', { class: 'cf-ring', cx: 130, cy: 130, r: 62 }),
      MAJOR_KEYS.map((k, i) => {
        const [x, y] = point(i, 104);
        const [mx, my] = point(i, 62);
        return h('g', { class: `cf-key${k === key ? ' on' : ''}`, role: 'button', tabindex: 0, 'aria-label': `${k} major`,
          onclick: () => { state.key = k; paint(); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); state.key = k; paint(); } } },
        h('circle', { cx: x, cy: y, r: 21 }), h('text', { x, y: y + 1 }, pretty(k)),
        h('circle', { class: 'minor', cx: mx, cy: my, r: 16 }), h('text', { class: 'minor', x: mx, y: my + 1 }, `${pretty(relativeMinor(k))}m`));
      }));
    setQuery({ tab: 'keys', key });
    mount(wrap,
      h('div', { class: 'grid-2' },
        h('div', { class: 'stack' }, circle, h('p', { class: 'legend center' }, 'Outer ring: major keys. Inner ring: their relative minors. Each step clockwise adds one sharp; each step the other way adds one flat.')),
        h('section', { class: 'card stack' },
          h('h2', null, `${pretty(key)} major`),
          h('p', null, sig.sharps.length ? count(sig.sharps, 'sharp') : sig.flats.length ? count(sig.flats, 'flat') : 'No sharps or flats', '.'),
          h('p', null, 'Scale: ', h('strong', null, scaleNotes(key, 'major').map(pretty).join('  '))),
          h('p', null, rich(`Relative minor: **${pretty(minor)} minor** (same notes, ${pretty(minor)} is home).`)),
          h('div', { class: 'row' },
            h('a', { class: 'btn small link', href: `#/fretboard?tab=scales&scale=major&root=${encodeURIComponent(key)}` }, 'Major scale on the neck →'),
            h('a', { class: 'btn small link', href: `#/fretboard?tab=scales&scale=majorPentatonic&root=${encodeURIComponent(key)}` }, 'Major pentatonic →')))),
      h('section', { class: 'card stack' },
        h('h3', null, `Chords in ${pretty(key)} major`), keyChords(key, 'major'),
        h('h3', null, `Chords in ${pretty(minor)} minor`), keyChords(minor, 'minor'),
        h('h3', null, 'With 7ths'), keyChords(key, 'major', true),
        h('h3', null, 'Common progressions in this key'),
        h('div', { class: 'row' }, PROGS.map(([name, idx]) => h('button', {
          type: 'button', class: 'btn hear play',
          onclick: () => { const t = audioContext().currentTime + 0.05; idx.forEach((n, i) => strum(chordMidis(chords[n].root, chords[n].type), { when: t + i * 0.95, duration: 1.6 })); },
        }, h('span', { 'aria-hidden': 'true' }, ''), `${name}: ${idx.map((n) => pretty(chords[n].name)).join(' ')}`)))));
  };
  paint();
  return wrap;
}

export function fretboardView({ query }) {
  return page('Fretboard', 'See and hear how notes, scales, chords and keys sit on the neck. Tap any spot to hear it.',
    tabView([
      ['notes', 'Notes', notesTab],
      ['scales', 'Scales & modes', scalesTab],
      ['chords', 'Chord tones', chordsTab],
      ['intervals', 'Intervals', intervalsTab],
      ['keys', 'Keys', keysTab],
    ], query));
}
