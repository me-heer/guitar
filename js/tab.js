// Players that show and sound a pattern in time: tab (single notes, fingerpicking) and strumming.
import { Clock, atTime, chuck, click, pluck, strum } from './audio.js';
import { h, select } from './dom.js';
import { onLeave } from './lifecycle.js';
import { tempoControl } from './metronome.js';
import { bestOf, recordBest } from './store.js';
import { midiAt, pretty } from './theory.js';
import { chordByName, voicingMidis } from './data/chords.js';
import { FINGER_PROGRESSIONS, PROGRESSIONS, fingerSteps } from './data/rhythm.js';

const SUBS = { 1: [''], 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'] };

/** Count labels for a bar: 1 & 2 & … or 1 e & a … */
export const countLabels = (slots, stepsPerBeat) => Array.from({ length: slots },
  (_, i) => (i % stepsPerBeat === 0 ? String(i / stepsPerBeat + 1) : SUBS[stepsPerBeat][i % stepsPerBeat]));

const fretText = (step, fret) => (step.tech === 'h' || step.tech === 'p' || step.tech === '/' ? step.tech + fret
  : step.tech ? fret + step.tech : fret);

function transport({ clock, bpm, onStop, extra = [] }) {
  const button = h('button', { type: 'button', class: 'btn primary', onclick: () => (clock.running ? stop() : start()) }, '▶ Play');
  const start = () => { clock.start(); button.textContent = '■ Stop'; button.classList.add('stop'); };
  const stop = () => {
    if (!clock.running) return;
    clock.stop();
    button.textContent = '▶ Play';
    button.classList.remove('stop');
    onStop();
  };
  onLeave(stop);
  clock.bpm = bpm;
  const tempo = tempoControl(() => clock.bpm, (value) => { clock.bpm = value; }, { min: 30, max: 200 });
  return { el: h('div', { class: 'transport' }, h('div', { class: 'row' }, button, extra), tempo), stop };
}

/**
 * A strip of guitar tab that plays itself and highlights the current note.
 * Starts with a one-bar count-in.
 */
export function tabPlayer({ id, steps, stepsPerBeat = 2, perBar = 8, bpm = 60, swing = false, counts, record = Boolean(id) }) {
  const pad = (stepsPerBeat - (steps.length % stepsPerBeat)) % stepsPerBeat;
  const all = [...steps, ...Array.from({ length: pad }, () => ({ rest: true }))];
  const labels = counts ?? countLabels(perBar, stepsPerBeat);
  const hasStrokes = all.some((s) => s.s);
  const hasFingers = all.some((s) => s.f);

  const cols = all.map((step, i) => h('div', { class: `tab-col${i % stepsPerBeat === 0 ? ' beat' : ''}` },
    [1, 2, 3, 4, 5, 6].map((string) => {
      const note = step.n?.find(([s]) => s === string);
      return h('span', { class: 'tab-cell' }, note && h('b', null, fretText(step, note[1])));
    }),
    (hasStrokes || hasFingers) && h('span', { class: 'tab-mark' }, step.f ?? (step.s === 'd' ? 'Π' : step.s === 'u' ? 'V' : '')),
    h('span', { class: 'tab-count' }, labels[i % perBar])));
  const bars = [];
  for (let i = 0; i < cols.length; i += perBar) bars.push(h('div', { class: 'tab-bar' }, cols.slice(i, i + perBar)));

  const status = h('span', { class: 'legend tab-status' });
  const voices = {};
  const damp = (time) => { for (const voice of Object.values(voices)) voice.stop(time); };
  const clear = () => { for (const col of cols) col.classList.remove('now'); };
  let useClick = true;
  let useNotes = true;

  const clock = new Clock({
    stepsPerBeat,
    onStep(index, time) {
      if (index < perBar) {
        if (index % stepsPerBeat === 0) {
          click({ when: time, kind: index === 0 ? 'accent' : 'beat' });
          atTime(time, () => { if (clock.running) status.textContent = `Count in… ${index / stepsPerBeat + 1}`; });
        }
        return;
      }
      const i = (index - perBar) % all.length;
      if (useClick && i % stepsPerBeat === 0) click({ when: time, kind: i % perBar === 0 ? 'accent' : 'beat' });
      const at = swing && stepsPerBeat === 2 && i % 2 === 1 ? time + 60 / clock.bpm / 6 : time;
      const step = all[i];
      if (step.rest) damp(at);
      for (const [string, fret] of useNotes ? step.n ?? [] : []) {
        voices[string]?.stop(at);
        voices[string] = pluck(midiAt(6 - string, fret), {
          when: at, duration: 1.3, gain: step.tech === 'h' || step.tech === 'p' ? 0.3 : 0.45, bend: step.tech === 'b' ? 2 : 0,
        });
      }
      atTime(at, () => {
        if (!clock.running) return;
        clear();
        cols[i].classList.add('now');
        status.textContent = '';
        const strip = cols[i].closest('.tab');
        const box = cols[i].parentElement;
        if (strip && (box.offsetTop < strip.scrollTop || box.offsetTop + box.offsetHeight > strip.scrollTop + strip.clientHeight)) {
          strip.scrollTo({ top: box.offsetTop - 8, behavior: 'smooth' });
        }
      });
    },
  });

  const best = h('span', { class: 'legend' });
  const paintBest = () => { const top = bestOf('tempo', id, 'bpm'); best.textContent = top ? `Best clean tempo: ${top} BPM` : ''; };
  const clickToggle = h('label', { class: 'check inline' },
    h('input', { type: 'checkbox', checked: true, onchange: (e) => { useClick = e.target.checked; } }), 'Click');
  const notesToggle = h('label', { class: 'check inline' },
    h('input', { type: 'checkbox', checked: true, onchange: (e) => { useNotes = e.target.checked; if (!useNotes) damp(); } }), 'Notes');
  const { el: controls } = transport({
    clock, bpm, onStop: () => { damp(); clear(); status.textContent = ''; },
    extra: [clickToggle, notesToggle, status],
  });
  if (record) paintBest();

  return h('div', { class: 'player' },
    h('div', { class: 'tab', role: 'img', 'aria-label': 'Guitar tab. Top line is string 1, bottom line is string 6.' }, bars),
    h('p', { class: 'legend tab-key' }, 'Top line = string 1 (thin). Numbers are frets.',
      hasStrokes && ' Π = down-stroke, V = up-stroke.',
      hasFingers && ' p = thumb, i = index, m = middle, a = ring.',
      all.some((s) => s.tech) && ' h = hammer-on, p = pull-off, / = slide.'),
    controls,
    record && h('div', { class: 'row' },
      h('button', {
        type: 'button', class: 'btn small',
        onclick: () => { recordBest('tempo', id, 'bpm', clock.bpm); paintBest(); },
      }, 'Log this tempo as clean'), best));
}

/** Strum arrows over a chord progression. Ghost strokes are drawn faint: the hand moves but misses. */
export function strumPlayer({ pattern, progression = 'em', bpm = 70, choose = true, progressions = PROGRESSIONS }) {
  const stepsPerBeat = pattern.stepsPerBeat ?? 2;
  const slots = pattern.slots.split(' ').map((token, i) => ({
    kind: token[0], accent: token.endsWith('!'), down: pattern.allDown || i % 2 === 0,
  }));
  const labels = countLabels(slots.length, stepsPerBeat);
  let prog = progressions.find((p) => p.id === progression) ?? progressions[0];
  const midisOf = (name) => voicingMidis(chordByName(name));

  const cols = slots.map((slot, i) => h('div', {
    class: `strum-col${slot.kind === '.' ? ' ghost' : ''}${slot.accent ? ' accent' : ''}${i % stepsPerBeat === 0 ? ' beat' : ''}`,
  },
  h('span', { class: 'strum-arrow', 'aria-hidden': 'true' }, slot.kind === 'x' ? '✕' : slot.down ? '↓' : '↑'),
  h('span', { class: 'tab-count' }, labels[i])));
  const chips = h('div', { class: 'chips' });
  const paintChips = () => chips.replaceChildren(...prog.bars.map((name) => h('span', { class: 'chip' }, pretty(name))));
  paintChips();
  const status = h('span', { class: 'legend tab-status' });
  const clear = () => {
    for (const col of cols) col.classList.remove('now');
    for (const chip of chips.children) chip.classList.remove('now');
  };
  let ringing = [];

  const clock = new Clock({
    stepsPerBeat,
    onStep(index, time) {
      if (index < slots.length) {
        if (index % stepsPerBeat === 0) {
          click({ when: time, kind: index === 0 ? 'accent' : 'beat' });
          atTime(time, () => { if (clock.running) status.textContent = `Count in… ${index / stepsPerBeat + 1}`; });
        }
        return;
      }
      const j = index - slots.length;
      const i = j % slots.length;
      const bar = Math.floor(j / slots.length) % prog.bars.length;
      const slot = slots[i];
      if (i % stepsPerBeat === 0) click({ when: time, kind: 'sub' });
      const at = pattern.swing && i % 2 === 1 ? time + 60 / clock.bpm / 6 : time;
      if (slot.kind !== '.') {
        for (const voice of ringing) voice.stop(at);
        ringing = [];
        if (slot.kind === 'x') chuck({ when: at });
        else ringing = strum(midisOf(prog.bars[bar]), { when: at, direction: slot.down ? 'down' : 'up', accent: slot.accent, gain: slot.down ? 0.3 : 0.22 });
      }
      atTime(at, () => {
        if (!clock.running) return;
        clear();
        cols[i].classList.add('now');
        chips.children[bar]?.classList.add('now');
        status.textContent = '';
      });
    },
  });

  const { el: controls, stop } = transport({
    clock, bpm, extra: [status],
    onStop: () => { clear(); for (const voice of ringing) voice.stop(); status.textContent = ''; },
  });

  return h('div', { class: 'player' },
    h('div', { class: 'strum', role: 'img', 'aria-label': `Strumming pattern: ${pattern.say ?? pattern.slots}` }, cols),
    pattern.say && h('p', { class: 'legend' }, `Say it: “${pattern.say}”. Faint arrows are missed on purpose.`),
    chips,
    choose && select('Chords', progressions.map((p) => [p.id, pretty(p.name)]), prog.id, (value) => {
      stop();
      prog = progressions.find((p) => p.id === value);
      paintChips();
    }),
    controls);
}

/** A fingerpicking pattern as tab over a chord progression. */
export function fingerPlayer({ pattern, progression = 'em', bpm = 60, choose = true }) {
  const usable = FINGER_PROGRESSIONS.filter((p) => !(pattern.roots && p.rootOn4));
  const holder = h('div', { class: 'stack' });
  const build = (progId) => {
    const prog = usable.find((p) => p.id === progId) ?? usable[0];
    const steps = prog.bars.flatMap((name) => fingerSteps(pattern, chordByName(name)));
    holder.replaceChildren(
      h('div', { class: 'chips' }, prog.bars.map((name) => h('span', { class: 'chip' }, pretty(name)))),
      tabPlayer({
        steps, bpm, record: false,
        stepsPerBeat: pattern.stepsPerBeat ?? 2,
        perBar: pattern.perBar ?? 8,
        counts: pattern.counts,
      }));
  };
  build(progression);
  return h('div', { class: 'stack' },
    choose && select('Chords', usable.map((p) => [p.id, p.name]), progression, (value) => { holder.querySelector('button.stop')?.click(); build(value); }),
    holder);
}
