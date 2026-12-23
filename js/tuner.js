// Tuner: six strings that light up as they come into tune, by microphone or by ear.
import { h, mount, segmented } from './dom.js';
import { pluck } from './audio.js';
import { stringBed } from './guitar.js';
import { onLeave } from './lifecycle.js';
import { listen, micAvailable, micErrorText } from './mic.js';
import { centsFrom, nearestNote } from './pitch.js';
import { FLAT_NAMES, SHARP_NAMES, TUNINGS, mod, pretty } from './theory.js';
import { store } from './store.js';

const noteName = (tuning, midi) => pretty((tuning.flats ? FLAT_NAMES : SHARP_NAMES)[mod(midi, 12)]);
// The big note reading: the sharp or flat sign smaller and raised, as printed music shows it.
const showNote = (el, name) => el.replaceChildren(name[0], name.length > 1 ? h('span', { class: 'tuner-acc' }, name.slice(1)) : '');
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const HOLD = 6; // readings in a row within 5 cents before a string counts as tuned

/**
 * With `choose`, the reader picks the tuning and the choice is saved; otherwise the tuner uses standard.
 * onTuned runs once all six strings have been in tune.
 */
export function tuner({ choose = false, onTuned } = {}) {
  const tuningOf = (id) => TUNINGS.find((t) => t.id === id) || TUNINGS[0];
  let tuning = tuningOf(choose ? store.state.settings.tuning : 'standard');
  let tuned = new Set();
  let steady = 0;
  let stop = null;
  let recent = [];
  let quietFor = 0;
  let sounding = null;
  let bed;
  let rows;

  const note = h('div', { class: 'tuner-note' }, '');
  const needle = h('i', { class: 'tuner-needle' });
  const meter = h('div', { class: 'tuner-meter', 'aria-hidden': 'true' }, h('span', { class: 'tuner-zone' }), needle);
  const advice = h('div', { class: 'tuner-advice', 'aria-live': 'polite' });
  const message = h('p', { class: 'legend' });
  const stage = h('div', { class: 'tuner-strings' });
  const idle = () => {
    note.replaceChildren();
    needle.style.opacity = 0;
    advice.className = 'tuner-advice';
    advice.textContent = stop ? (tuned.size === 6 ? 'All six are in tune.' : 'Pluck one string and let it ring.') : 'Tap a string to hear it, or use the microphone.';
  };

  const paintStrings = () => {
    bed = stringBed({ midis: tuning.midis, gap: 40 });
    rows = tuning.midis.map((midi, i) => h('button', {
      type: 'button', class: 'tuner-string', style: `--row: ${5 - i}`, 'aria-label': `String ${6 - i}, ${noteName(tuning, midi)}. Hear it.`,
      onclick: () => { pluck(midi, { duration: 3.2, gain: 0.6 }); bed.pluck(i, { sound: false }); },
    }, h('b', null, noteName(tuning, midi)), h('small', null, 6 - i)));
    mount(stage, bed, [...rows].reverse());
    paintTuned();
  };
  const paintTuned = () => rows.forEach((row, i) => {
    row.classList.toggle('tuned', tuned.has(i));
    row.classList.toggle('sounding', sounding === i);
    bed.paths[i].classList.toggle('tuned', tuned.has(i));
  });

  const hear = (pitch) => {
    if (!pitch) {
      if (++quietFor === 12) { recent = []; steady = 0; sounding = null; paintTuned(); idle(); }
      return;
    }
    const fresh = quietFor > 2 || sounding === null;
    quietFor = 0;
    recent = [...recent, pitch.freq].slice(-5);
    const freq = median(recent);
    const distances = tuning.midis.map((midi) => Math.abs(centsFrom(freq, midi)));
    const i = distances.indexOf(Math.min(...distances));
    let cents = centsFrom(freq, tuning.midis[i]);
    if (Math.abs(cents) > 250) {
      const near = nearestNote(freq);
      showNote(note, noteName(tuning, near.midi));
      cents = near.cents;
      sounding = null;
      steady = 0;
      advice.className = 'tuner-advice';
      advice.textContent = 'That is not an open string. Check your fretting hand is off the neck.';
    } else {
      if (fresh || sounding !== i) { bed.pluck(i, { sound: false }); steady = 0; }
      sounding = i;
      showNote(note, noteName(tuning, tuning.midis[i]));
      const state = Math.abs(cents) <= 5 ? 'good' : cents < 0 ? 'low' : 'high';
      steady = state === 'good' ? steady + 1 : 0;
      // A string that drifts well away again needs another look.
      if (Math.abs(cents) > 15) tuned.delete(i);
      advice.className = `tuner-advice ${state}`;
      advice.textContent = state === 'good' ? `String ${6 - i} is in tune.` : state === 'low' ? `String ${6 - i} is low. Tighten it.` : `String ${6 - i} is high. Loosen it, then tune back up.`;
      if (steady === HOLD) {
        const before = tuned.size;
        tuned.add(i);
        if (before === 5 && tuned.size === 6) { bed.strum(); onTuned?.(); }
      }
    }
    needle.style.opacity = 1;
    needle.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
    paintTuned();
  };

  const button = h('button', {
    type: 'button', class: 'btn primary',
    onclick: async () => {
      if (stop) { stop(); stop = null; button.textContent = 'Use the microphone'; message.textContent = ''; sounding = null; paintTuned(); idle(); return; }
      try {
        stop = await listen(hear);
        onLeave(() => { stop?.(); stop = null; });
        button.textContent = 'Stop listening';
        message.textContent = 'Keep the phone or laptop close to the guitar, or play through the amp at a low volume. Nothing you play leaves this device.';
        idle();
      } catch (error) {
        message.textContent = micErrorText(error);
      }
    },
  }, 'Use the microphone');

  const hint = h('p', { class: 'legend' }, tuning.hint);
  paintStrings();
  idle();

  return h('div', { class: 'tuner' },
    choose && h('div', { class: 'stack-s' },
      segmented(TUNINGS.map((t) => [t.id, t.name]), tuning.id, (id) => {
        tuning = tuningOf(id);
        tuned = new Set();
        recent = [];
        hint.textContent = tuning.hint;
        store.update((s) => { s.settings.tuning = id; });
        paintStrings();
      }, { label: 'Tuning', cls: 'wrap' }),
      hint),
    h('div', { class: 'tuner-read' }, note, h('div', { class: 'tuner-side' }, advice, meter)),
    stage,
    micAvailable()
      ? h('div', { class: 'row' }, button, message)
      : h('p', { class: 'legend' }, 'The microphone needs a secure page (https or localhost). Tap each string and match yours to it, or use the tuner built into your amp.'));
}
