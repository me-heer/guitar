// Tuner: reference tones for each string, plus a microphone tuner.
import { h, mount, segmented } from './dom.js';
import { pluck } from './audio.js';
import { onLeave } from './lifecycle.js';
import { listen, micAvailable, micErrorText } from './mic.js';
import { centsFrom, nearestNote } from './pitch.js';
import { FLAT_NAMES, SHARP_NAMES, TUNINGS, mod, pretty } from './theory.js';
import { store } from './store.js';

const noteName = (tuning, midi) => pretty((tuning.flats ? FLAT_NAMES : SHARP_NAMES)[mod(midi, 12)]);
// The big note reading: the sharp or flat sign smaller and raised, as printed music shows it.
const showNote = (el, name) => el.replaceChildren(name[0], name.length > 1 ? h('span', { class: 'tuner-acc' }, name.slice(1)) : '');
const stringsOf = (tuning) => tuning.midis.map((midi, i) => ({ number: 6 - i, midi, name: noteName(tuning, midi) }));
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** With `choose`, the reader picks the tuning and the choice is saved; otherwise the tuner uses standard. */
export function tuner({ choose = false } = {}) {
  const tuningOf = (id) => TUNINGS.find((t) => t.id === id) || TUNINGS[0];
  let tuning = tuningOf(choose ? store.state.settings.tuning : 'standard');
  let strings = stringsOf(tuning);
  const note = h('div', { class: 'tuner-note' }, '–');
  const which = h('div', { class: 'legend' }, 'Pluck one open string and let it ring.');
  const needle = h('i', { class: 'tuner-needle' });
  const advice = h('div', { class: 'tuner-advice' }, '');
  const meter = h('div', { class: 'tuner-meter' }, h('span', { class: 'tuner-zone' }), needle);
  const message = h('p', { class: 'legend' });
  let stop = null;
  let recent = [];
  let quietFor = 0;

  const paint = (pitch) => {
    if (!pitch) {
      if (++quietFor > 12) { note.textContent = '–'; advice.textContent = ''; advice.className = 'tuner-advice'; needle.style.opacity = 0.25; recent = []; }
      return;
    }
    quietFor = 0;
    recent = [...recent, pitch.freq].slice(-5);
    const freq = median(recent);
    const target = strings.reduce((best, s) => (Math.abs(centsFrom(freq, s.midi)) < Math.abs(centsFrom(freq, best.midi)) ? s : best));
    let cents = centsFrom(freq, target.midi);
    if (Math.abs(cents) > 250) {
      const near = nearestNote(freq);
      showNote(note, noteName(tuning, near.midi));
      which.textContent = 'Not an open-string note. Showing the nearest note.';
      cents = near.cents;
    } else {
      showNote(note, target.name);
      which.textContent = `String ${target.number}`;
    }
    needle.style.opacity = 1;
    needle.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
    const state = Math.abs(cents) <= 5 ? 'good' : cents < 0 ? 'low' : 'high';
    advice.className = `tuner-advice ${state}`;
    advice.textContent = state === 'good' ? 'In tune' : state === 'low' ? 'Too low: tighten the string' : 'Too high: loosen the string';
  };

  const button = h('button', {
    type: 'button', class: 'btn primary',
    onclick: async () => {
      if (stop) { stop(); stop = null; button.textContent = 'Start listening'; paint(null); return; }
      try {
        stop = await listen(paint);
        onLeave(() => { stop?.(); stop = null; });
        button.textContent = 'Stop listening';
        message.textContent = 'Hold the phone or laptop close to the guitar, or play through the amp at a low volume.';
      } catch (error) {
        message.textContent = micErrorText(error);
      }
    },
  }, 'Start listening');

  const references = h('div', { class: 'string-row' });
  const hint = h('p', { class: 'legend' });
  const paintTuning = () => {
    strings = stringsOf(tuning);
    recent = [];
    hint.textContent = tuning.hint;
    mount(references, strings.map((s) => h('button', {
      type: 'button', class: 'btn string-btn', onclick: () => pluck(s.midi, { duration: 4, gain: 0.6 }),
    }, h('small', null, s.number), h('b', null, s.name))));
  };
  paintTuning();

  const chooser = choose && h('div', { class: 'stack-s' },
    h('span', { class: 'legend' }, 'Tuning'),
    segmented(TUNINGS.map((t) => [t.id, t.name]), tuning.id, (id) => {
      tuning = tuningOf(id);
      store.update((s) => { s.settings.tuning = id; });
      paintTuning();
    }, { label: 'Tuning', cls: 'wrap' }),
    hint);

  return h('div', { class: 'tuner' },
    chooser || null,
    h('div', { class: 'stack-s' },
      h('span', { class: 'legend' }, 'Reference notes: tap, then match your string to the sound'),
      references),
    micAvailable()
      ? h('div', { class: 'tuner-live' }, note, which, meter, advice, h('div', { class: 'row center' }, button), message)
      : h('p', { class: 'legend' }, 'The microphone tuner needs a secure page (https or localhost). Use the reference notes above, or the tuner built into your amp.'));
}
