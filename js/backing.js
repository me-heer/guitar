// The band: plays chords in a strumming pattern with drums and bass behind them.
// Strumming practice, songs and jam tracks all run on this.
import { Clock, atTime, bass, chuck, click, drums, silence, strum } from './audio.js';
import { chordByName, voicingMidis } from './data/chords.js';
import { mod, pcOf } from './theory.js';

const SUBS = { 1: [''], 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'] };

/** Count labels for a bar: 1 & 2 & … or 1 e & a … */
export const countLabels = (slots, stepsPerBeat) => Array.from({ length: slots },
  (_, i) => (i % stepsPerBeat === 0 ? String(i / stepsPerBeat + 1) : SUBS[stepsPerBeat][i % stepsPerBeat]));

/** "D . D U!" → slots. Ghost strokes (.) are swings of the hand that miss the strings. */
export const slotsOf = (pattern) => pattern.slots.split(' ').map((token, i) => ({
  kind: token[0], accent: token.endsWith('!'), down: pattern.allDown || i % 2 === 0,
}));

/** The bass note for a chord, kept between A1 and G♯2 so small speakers can play it. */
const bassNote = (chord) => 33 + mod(pcOf(chordByName(chord).root) - 9, 12);

/** Which chord of a bar sounds at a slot: a bar with two chords changes half way. */
export const chordAt = (bar, slot, slots) => bar[Math.floor((slot * bar.length) / slots)];

/**
 * `bars` is a list of bars, each a list of one or two chord names. Counts in one bar, then plays.
 * With loop off it stops after the last bar and calls onEnd. slotsAt(bar) can swap the strokes for one bar.
 */
export function createBacking({ pattern, bars, bpm, mix = {}, loop = true, slotsAt, onCount, onStep, onStop, onEnd }) {
  const stepsPerBeat = pattern.stepsPerBeat ?? 2;
  const slots = slotsOf(pattern);
  const beats = slots.length / stepsPerBeat;
  const state = { bars, loop, mix: { guitar: true, band: false, click: true, ...mix } };
  const labels = pattern.counts ?? countLabels(slots.length, stepsPerBeat);
  let ringing = [];
  const damp = (time) => { for (const voice of ringing) voice.stop(time); ringing = []; };

  function playBand(i, at, chord, changed) {
    const beat = i / stepsPerBeat;
    const compound = stepsPerBeat === 3;
    if (compound) {
      if (i === 0) drums.kick(at);
      if (i === 3) drums.snare(at, true);
    } else if (beats === 3) {
      if (beat === 0) drums.kick(at);
      if (beat === 1 || beat === 2) drums.snare(at, true);
    } else {
      if (beat === 0 || beat === 2) drums.kick(at);
      if (beat === 1 || beat === 3) drums.snare(at);
    }
    if (stepsPerBeat < 4 || i % 2 === 0) drums.hat(at, i % stepsPerBeat === 0);
    const root = bassNote(chord);
    const beatTime = 60 / clock.bpm;
    if (i === 0 || changed) bass(root, { when: at, duration: Math.min(1.1, beatTime * 1.6) });
    else if (beats === 4 && beat === 2) bass(root, { when: at, duration: Math.min(0.7, beatTime * 0.9) });
    else if (beats === 4 && beat === 3) bass(root + 7, { when: at, duration: Math.min(0.7, beatTime * 0.9) });
  }

  const clock = new Clock({
    bpm,
    stepsPerBeat,
    onStep(index, time) {
      if (index < slots.length) {
        if (index % stepsPerBeat === 0) {
          click({ when: time, kind: index === 0 ? 'accent' : 'beat' });
          atTime(time, () => { if (clock.running) onCount?.(index / stepsPerBeat + 1, beats); });
        }
        return;
      }
      const j = index - slots.length;
      const i = j % slots.length;
      const count = Math.floor(j / slots.length);
      if (!state.loop && count >= state.bars.length) {
        clock.stop();
        atTime(time, () => { finish(); onEnd?.(); });
        return;
      }
      const barIndex = count % state.bars.length;
      const chord = chordAt(state.bars[barIndex], i, slots.length);
      const changed = i > 0 && chord !== chordAt(state.bars[barIndex], i - 1, slots.length);
      const slot = (slotsAt?.(barIndex) ?? slots)[i];
      const at = pattern.swing && i % 2 === 1 ? time + 60 / clock.bpm / 6 : time;
      if (state.mix.click && i % stepsPerBeat === 0) click({ when: time, kind: i === 0 ? 'beat' : 'sub' });
      if (state.mix.band) playBand(i, at, chord, changed);
      if (state.mix.guitar && (slot.kind !== '.' || changed)) {
        damp(at);
        if (slot.kind === 'x') chuck({ when: at });
        else ringing = strum(voicingMidis(chordByName(chord)), { when: at, direction: slot.down ? 'down' : 'up', accent: slot.accent, gain: slot.down ? 0.3 : 0.22 });
      }
      atTime(at, () => { if (clock.running) onStep?.({ bar: barIndex, slot: i, chord, beat: i / stepsPerBeat }); });
    },
  });

  function finish() { damp(); onStop?.(); }

  return {
    clock,
    slots,
    labels,
    stepsPerBeat,
    beats,
    mix: state.mix,
    get running() { return clock.running; },
    start() { if (!clock.running) clock.start(); },
    stop() {
      if (!clock.running) return;
      clock.stop();
      silence();
      finish();
    },
    set bars(next) { state.bars = next; },
    get bars() { return state.bars; },
    set loop(value) { state.loop = value; },
  };
}
