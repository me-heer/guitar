// One metronome for the whole app. It stops when you leave the screen that shows it.
import { Clock, atTime, click } from './audio.js';
import { h, segmented } from './dom.js';
import { onLeave } from './lifecycle.js';
import { store } from './store.js';

const listeners = new Set();
const state = { bpm: store.state.settings.bpm || 70, beats: 4, sub: 1, running: false };
const emit = (event) => { for (const listener of listeners) listener(event); };

const clock = new Clock({
  bpm: state.bpm,
  stepsPerBeat: 1,
  onStep(index, time) {
    const position = index % (state.beats * state.sub);
    const beat = Math.floor(position / state.sub);
    const sub = position % state.sub;
    click({ when: time, kind: position === 0 ? 'accent' : sub === 0 ? 'beat' : 'sub' });
    atTime(time, () => state.running && emit({ type: 'tick', beat, sub }));
  },
});

export const clampBpm = (bpm) => Math.min(240, Math.max(30, Math.round(bpm)));

export const metronome = {
  state,
  start() {
    if (state.running) return;
    state.running = true;
    clock.bpm = state.bpm;
    clock.stepsPerBeat = state.sub;
    clock.start();
    emit({ type: 'change' });
  },
  stop() {
    if (!state.running) return;
    state.running = false;
    clock.stop();
    store.update((s) => { s.settings.bpm = state.bpm; });
    emit({ type: 'change' });
  },
  toggle() { state.running ? this.stop() : this.start(); },
  set({ bpm, beats, sub }) {
    if (bpm !== undefined) { state.bpm = clampBpm(bpm); clock.bpm = state.bpm; }
    const restart = state.running && ((beats !== undefined && beats !== state.beats) || (sub !== undefined && sub !== state.sub));
    if (beats !== undefined) state.beats = beats;
    if (sub !== undefined) state.sub = sub;
    if (restart) { clock.stop(); clock.stepsPerBeat = state.sub; clock.start(); }
    emit({ type: 'change' });
  },
  on(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** Tempo stepper used by the metronome and the pattern players. */
export function tempoControl(get, set, { min = 30, max = 240 } = {}) {
  const value = h('output', { class: 'tempo-value mono' }, get());
  const slider = h('input', { type: 'range', min, max, value: get(), 'aria-label': 'Tempo in beats per minute', oninput: (e) => apply(Number(e.target.value)) });
  const apply = (bpm) => {
    const next = Math.min(max, Math.max(min, Math.round(bpm)));
    set(next);
    value.textContent = next;
    slider.value = next;
  };
  const step = (delta) => h('button', { type: 'button', class: 'btn small', onclick: () => apply(get() + delta), 'aria-label': `${delta > 0 ? 'Raise' : 'Lower'} tempo by ${Math.abs(delta)}` }, delta > 0 ? `+${delta}` : `−${-delta}`);
  const el = h('div', { class: 'tempo' },
    h('div', { class: 'tempo-row' }, step(-5), step(-1), h('div', { class: 'tempo-read' }, value, h('span', { class: 'legend' }, 'BPM')), step(1), step(5)),
    slider);
  el.refresh = () => { value.textContent = get(); slider.value = get(); };
  return el;
}

/** The full metronome: tempo, beats per bar, subdivision, tap tempo and beat lights. */
export function metronomePanel({ compact = false } = {}) {
  const lights = h('div', { class: 'beat-lights' });
  const toggle = h('button', { type: 'button', class: 'btn primary big', onclick: () => metronome.toggle() });
  const tempo = tempoControl(() => state.bpm, (bpm) => metronome.set({ bpm }));
  let taps = [];
  const tap = h('button', {
    type: 'button', class: 'btn',
    onclick: () => {
      const now = performance.now();
      taps = [...taps.filter((t) => now - t < 2500), now].slice(-5);
      if (taps.length >= 2) metronome.set({ bpm: 60000 / ((taps.at(-1) - taps[0]) / (taps.length - 1)) });
    },
  }, 'Tap tempo');

  const paint = () => {
    toggle.textContent = state.running ? 'Stop' : 'Start';
    toggle.classList.toggle('stop', state.running);
    tempo.refresh();
    if (lights.children.length !== state.beats) {
      lights.replaceChildren(...Array.from({ length: state.beats }, (_, i) => h('i', { class: i === 0 ? 'first' : '' })));
    }
    if (!state.running) for (const light of lights.children) light.classList.remove('on');
  };

  const el = h('div', { class: `metro${compact ? ' compact' : ''}` },
    lights,
    tempo,
    h('div', { class: 'row center' }, toggle, tap),
    !compact && h('div', { class: 'row center' },
      h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Beats in a bar'),
        segmented([[2, '2'], [3, '3'], [4, '4'], [6, '6']], state.beats, (v) => metronome.set({ beats: Number(v) }), { label: 'Beats in a bar' })),
      h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Clicks per beat'),
        segmented([[1, '1'], [2, '2 (1 &)'], [3, '3 (triplets)'], [4, '4 (1 e & a)']], state.sub, (v) => metronome.set({ sub: Number(v) }), { label: 'Clicks per beat' }))));

  const off = metronome.on((event) => {
    if (!el.isConnected) { off(); return; }
    if (event.type === 'change') paint();
    if (event.type === 'tick' && event.sub === 0) {
      [...lights.children].forEach((light, i) => light.classList.toggle('on', i === event.beat));
    }
  });
  onLeave(() => metronome.stop());
  paint();
  return el;
}
