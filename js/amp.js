// Starting settings for the Blackstar ID:Core V4, drawn as its front-panel knobs.
// Voice names and control behaviour come from Blackstar's ID:Core V4 owner's manual;
// the numbers are starting points to adjust by ear, not Blackstar's own presets.
import { h } from './dom.js';

export const VOICES = ['Clean Warm', 'Clean Bright', 'Crunch', 'Super Crunch', 'OD 1', 'OD 2'];

export const AMP_PRESETS = [
  { id: 'clean', name: 'Practice clean', voice: 'Clean Warm', gain: 3, isf: 5, fx: 'REV on, Effect Level low (about 3)',
    pickup: 'Switch position 4 or 5 (neck side)', use: 'Chords, scales and every new thing you learn. A clean sound hides nothing, so you hear exactly what your hands do.' },
  { id: 'edge', name: 'Edge of break-up', voice: 'Clean Bright', gain: 6, isf: 6, fx: 'REV on, Effect Level low',
    pickup: 'Position 4 or 5', use: 'Clean when you pick softly, gritty when you dig in. Blues and expressive lead playing.' },
  { id: 'crunch', name: 'Crunch rhythm', voice: 'Crunch', gain: 5, isf: 6, fx: 'Effects off, or a little REV',
    pickup: 'Position 1 (bridge humbucker)', use: 'Power chords, riffs and classic rock rhythm.' },
  { id: 'rock', name: 'Tight rock', voice: 'Super Crunch', gain: 5, isf: 4, fx: 'Effects off',
    pickup: 'Position 1 (bridge humbucker)', use: 'Palm-muted riffs. Lower the Gain if it turns fizzy: less gain sounds bigger.' },
  { id: 'lead', name: 'Singing lead', voice: 'OD 1', gain: 6, isf: 6, fx: 'DLY on low, REV on low',
    pickup: 'Position 1 for bite, position 5 for a rounder tone', use: 'Solos and bends. Notes sustain longer, which makes bends and vibrato easier.' },
];

const knob = (label, value, note) => h('div', { class: 'knob-box' },
  h('div', { class: 'knob', style: `--turn: ${-135 + value * 27}deg`, role: 'img', 'aria-label': `${label} at ${value} out of 10` }, h('i')),
  h('b', null, label), h('small', { class: 'mono' }, note ?? value));

export function ampPanel(presetId = 'clean') {
  const preset = AMP_PRESETS.find((p) => p.id === presetId) ?? AMP_PRESETS[0];
  return h('div', { class: 'amp' },
    h('div', { class: 'amp-face' },
      h('div', { class: 'amp-voices' }, h('b', null, 'Voice'), VOICES.map((voice) => h('span', { class: voice === preset.voice ? 'on' : '' }, voice))),
      knob('Gain', preset.gain), knob('Volume', 3, 'to taste'), knob('ISF', preset.isf)),
    h('dl', { class: 'facts' },
      h('dt', null, 'Effects'), h('dd', null, preset.fx),
      h('dt', null, 'Guitar'), h('dd', null, preset.pickup),
      h('dt', null, 'Use it for'), h('dd', null, preset.use)));
}
