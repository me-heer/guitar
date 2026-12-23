// Plays a song with you: the chord now, the chord next, and the words moving along underneath.
import { createBacking, chordAt } from './backing.js';
import { chordDiagram } from './chordDiagram.js';
import { h, mount, select } from './dom.js';
import { onLeave } from './lifecycle.js';
import { tempoControl } from './metronome.js';
import { recordSong, workingTempo } from './store.js';
import { strumArrows, toggle } from './tab.js';
import { pretty } from './theory.js';
import { chordByName } from './data/chords.js';
import { strumPattern } from './data/rhythm.js';
import { strokesOf } from './data/songs.js';

export function songPlayer(song, { onFinished } = {}) {
  const pattern = strumPattern(song.pattern);
  const key = `song:${song.id}`;
  let range = null; // the section being looped, or null for the whole song
  let bars = song.bars;

  const now = h('div', { class: 'chord-now' });
  const next = h('div', { class: 'chord-next' });
  const arrowBox = h('div');
  const status = h('p', { class: 'song-status', 'aria-live': 'polite' });

  const cells = [];
  const chart = h('div', { class: 'chart' }, song.sections.map((section, s) => h('section', { class: 'chart-section' },
    h('h3', null, section.name), section.note && h('p', { class: 'legend' }, section.note),
    section.lines.map((line) => h('div', { class: 'chart-line' },
      line.pickup && h('span', { class: 'chart-pickup' }, line.pickup),
      line.bars.map((bar) => {
        const cell = h('span', { class: 'chart-bar' }, h('b', null, bar.chords.map((c) => h('i', null, pretty(c)))), h('span', null, bar.words || ' '));
        cells.push({ cell, section: s });
        return cell;
      }))))));

  // Positions in the list being played, matched back to cells in the chart.
  const cellFor = (bar) => cells[(range === null ? 0 : cells.findIndex((c) => c.section === range)) + bar].cell;
  const chordCard = (label, name) => [h('span', { class: 'legend' }, label), h('b', { class: 'chord-name' }, pretty(name)), chordDiagram(chordByName(name))];

  let shownNow;
  let shownNext;
  const showChords = (current, following) => {
    if (current !== shownNow) mount(now, chordCard('Now', current));
    if (following !== shownNext) mount(next, following ? chordCard('Next', following) : null);
    shownNow = current;
    shownNext = following;
  };
  /** The next chord that differs from this one, looking ahead through the bars being played. */
  const following = (bar, slot) => {
    const current = chordAt(bars[bar].chords, slot, slots);
    const rest = [...bars[bar].chords.slice(bars[bar].chords.indexOf(current) + 1), ...bars.slice(bar + 1).flatMap((b) => b.chords)];
    return rest.find((c) => c !== current) ?? null;
  };

  let arrows;
  let strokes;
  let section = null;
  const showStrokes = (s) => {
    if (s === section) return;
    section = s;
    strokes = strokesOf(song, song.sections[s]);
    arrows = strumArrows({ slots: strokes, labels: backing.labels, stepsPerBeat: backing.stepsPerBeat }, song.sections[s].strokes ?? pattern.say);
    mount(arrowBox, arrows);
  };

  const clear = () => {
    arrows.light(-1);
    for (const { cell } of cells) cell.classList.remove('now');
    play.textContent = 'Play';
    play.classList.remove('stop');
  };
  const backing = createBacking({
    pattern, bars: bars.map((b) => b.chords), bpm: workingTempo(key, song.bpm), loop: false, mix: { band: true, click: false },
    slotsAt: (bar) => strokesOf(song, song.sections[bars[bar].section]),
    onCount: (n) => { status.textContent = `Get ready: ${n}`; },
    onStep: ({ bar, slot, chord }) => {
      status.textContent = '';
      showStrokes(bars[bar].section);
      arrows.light(slot);
      showChords(chord, following(bar, slot));
      const cell = cellFor(bar);
      if (cell.classList.contains('now')) return;
      for (const c of cells) c.cell.classList.toggle('now', c.cell === cell);
      const line = cell.parentElement;
      chart.scrollTo({ top: line.offsetTop - chart.clientHeight / 3, behavior: 'smooth' });
    },
    onStop: () => clear(),
    onEnd: () => {
      if (range !== null) return;
      recordSong(song.id, backing.clock.bpm);
      status.textContent = 'All the way through. That counts.';
      onFinished?.();
    },
  });
  const slots = backing.slots.length;

  const play = h('button', {
    type: 'button', class: 'btn primary big play', 'data-play': true,
    onclick: () => {
      if (backing.running) { backing.stop(); status.textContent = ''; return; }
      backing.start();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      play.textContent = 'Stop';
      play.classList.add('stop');
    },
  }, 'Play');
  onLeave(() => backing.stop());

  const rest = () => { showStrokes(bars[0].section); showChords(bars[0].chords[0], following(0, 0)); };
  rest();

  const named = song.sections.map((s, i) => [i, song.sections.filter((x) => x.name === s.name).length > 1 ? `${s.name} (part ${i + 1})` : s.name]);
  const el = h('div', { class: 'song-player' },
    h('div', { class: 'song-stage' }, now, next, h('div', { class: 'song-strum' }, arrowBox, status)),
    chart,
    h('div', { class: 'song-controls' },
      play,
      tempoControl(() => backing.clock.bpm, (bpm) => { backing.clock.bpm = bpm; }, { min: 40, max: 160 })),
    h('div', { class: 'row song-options' },
      song.sections.length > 1 && select('Practise', [['all', 'Whole song'], ...named.map(([i, name]) => [i, `Loop: ${name}`])], 'all', (value) => {
          backing.stop();
          range = value === 'all' ? null : Number(value);
          bars = range === null ? song.bars : song.bars.filter((b) => b.section === range);
          backing.bars = bars.map((b) => b.chords);
          backing.loop = range !== null;
          rest();
        }),
      toggle('Band', true, (on) => { backing.mix.band = on; }),
      toggle('Guide guitar', true, (on) => { backing.mix.guitar = on; }),
      toggle('Click', false, (on) => { backing.mix.click = on; })));
  el.tempo = { key, now: () => backing.clock.bpm };
  return el;
}
