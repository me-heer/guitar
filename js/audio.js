// Sound: a plucked-string voice, strums, metronome clicks and a steady clock.
// Everything is synthesised with Web Audio, so there are no sound files.
import { renderString } from './string.js';
import { freqOf } from './theory.js';

let ctx;
let master;
let room;
let noise;
let level = 0.8;
const live = new Set();

export function audioContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtor({ latencyHint: 'interactive' });
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = level;
    master.connect(limiter);
    limiter.connect(ctx.destination);

    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // A small room, so notes do not sound like they come from inside a box.
    const tail = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.9), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const wet = tail.getChannelData(c);
      for (let i = 0; i < wet.length; i++) wet[i] = (Math.random() * 2 - 1) * (1 - i / wet.length) ** 3.5;
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = tail;
    room = ctx.createGain();
    room.gain.value = 0.16;
    room.connect(reverb);
    reverb.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Browsers only allow sound after a tap, so the first tap anywhere wakes the audio engine. */
export function unlockOnFirstTap() {
  const wake = () => audioContext();
  document.addEventListener('pointerdown', wake, { once: true, capture: true });
  document.addEventListener('keydown', wake, { once: true, capture: true });
}

export function setVolume(value) {
  level = value;
  if (master) master.gain.value = value;
}

const startTime = (when) => {
  const ac = audioContext();
  return when && when > ac.currentTime ? when : ac.currentTime + 0.01;
};

const strings = new Map(); // midi → AudioBuffer

/** A rendered string, kept after its first use. */
function stringBuffer(midi) {
  if (!strings.has(midi)) {
    const samples = renderString(freqOf(midi), ctx.sampleRate);
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    strings.set(midi, buffer);
  }
  return strings.get(midi);
}

/**
 * Play one note. `bend` glides the pitch up by that many semitones, like bending a string.
 * Returns a handle whose stop(time) damps the note.
 */
export function pluck(midi, { when = 0, duration = 2.4, gain = 0.5, bend = 0 } = {}) {
  const ac = audioContext();
  const t = startTime(when);

  const osc = ac.createBufferSource();
  osc.buffer = stringBuffer(midi);
  if (bend) {
    osc.playbackRate.setValueAtTime(1, t + 0.06);
    osc.playbackRate.exponentialRampToValueAtTime(2 ** (bend / 12), t + 0.3);
  }

  const env = ac.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.setValueAtTime(gain, t + duration * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  osc.connect(env);
  env.connect(master);
  env.connect(room);
  osc.start(t);
  osc.stop(t + duration + 0.05);

  const voice = {
    stop(at = 0) {
      const off = Math.max(at, ac.currentTime);
      env.gain.cancelScheduledValues(off);
      env.gain.setTargetAtTime(0.0001, off, 0.015);
      try { osc.stop(off + 0.15); } catch { /* already stopped */ }
    },
  };
  live.add(voice);
  osc.onended = () => live.delete(voice);
  return voice;
}

/** Play notes one after another. Returns the total length in seconds. */
export function playSequence(midis, { gap = 0.38, duration = 1.2, gain = 0.5 } = {}) {
  const t = startTime(0);
  midis.forEach((midi, i) => pluck(midi, { when: t + i * gap, duration, gain }));
  return midis.length * gap;
}

/** Play notes together. */
export function playTogether(midis, { duration = 2.6, gain = 0.32, when = 0 } = {}) {
  const t = startTime(when);
  return midis.map((midi) => pluck(midi, { when: t, duration, gain }));
}

/**
 * Strum a chord. Down-strums run low string to high; up-strums run high to low and,
 * as on a real guitar, mostly catch the top strings.
 */
export function strum(midis, { when = 0, direction = 'down', gain = 0.3, duration = 2.4, spread = 0.014, accent = false } = {}) {
  const t = startTime(when);
  const order = direction === 'up' ? [...midis].reverse().slice(0, 4) : midis;
  return order.map((midi, i) => pluck(midi, { when: t + i * spread, duration, gain: gain * (accent ? 1.35 : 1) }));
}

/** The percussive “chk” of strumming muted strings. */
export function chuck({ when = 0, gain = 0.35 } = {}) {
  const ac = audioContext();
  const t = startTime(when);
  const source = ac.createBufferSource();
  source.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;
  const env = ac.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  source.connect(filter);
  filter.connect(env);
  env.connect(master);
  source.start(t);
  source.stop(t + 0.1);
}

/** Metronome tick, like a wood block: `kind` is "accent" (beat 1), "beat" or "sub" (the &s in between). */
export function click({ when = 0, kind = 'beat' } = {}) {
  const [freq, peak] = { accent: [1560, 0.62], beat: [1080, 0.42], sub: [840, 0.17] }[kind];
  thump(startTime(when), { from: freq * 1.25, to: freq, glide: 0.012, peak, decay: 0.06, type: 'triangle' });
}

// ---------------------------------------------------------------- the band

function thump(t, { from, to, glide, peak, decay, type = 'sine' }) {
  const ac = audioContext();
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + glide);
  const env = ac.createGain();
  env.gain.setValueAtTime(peak, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(env);
  env.connect(master);
  osc.start(t);
  osc.stop(t + decay + 0.02);
}

function hiss(t, { type, freq, peak, decay, wet = false }) {
  const ac = audioContext();
  const source = ac.createBufferSource();
  source.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const env = ac.createGain();
  env.gain.setValueAtTime(peak, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  source.connect(filter);
  filter.connect(env);
  env.connect(master);
  if (wet) env.connect(room);
  source.start(t);
  source.stop(t + decay + 0.02);
}

export const drums = {
  kick: (when) => thump(startTime(when), { from: 130, to: 46, glide: 0.09, peak: 0.85, decay: 0.26 }),
  snare: (when, soft = false) => {
    const t = startTime(when);
    thump(t, { from: 230, to: 170, glide: 0.04, peak: soft ? 0.12 : 0.26, decay: 0.1, type: 'triangle' });
    hiss(t, { type: 'highpass', freq: 1500, peak: soft ? 0.09 : 0.22, decay: soft ? 0.09 : 0.17, wet: true });
  },
  hat: (when, loud = false) => hiss(startTime(when), { type: 'highpass', freq: 7600, peak: loud ? 0.12 : 0.065, decay: 0.05 }),
};

/** One bass note, round and short enough to leave room for the guitar. */
export function bass(midi, { when = 0, duration = 0.5 } = {}) {
  const ac = audioContext();
  const t = startTime(when);
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freqOf(midi);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.5, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.22, t + duration * 0.7);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(env);
  env.connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** Two rising notes: the practice timer has finished. */
export function chime() {
  const t = startTime(0);
  [76, 81, 88].forEach((midi, i) => pluck(midi, { when: t + i * 0.16, duration: 1.4, gain: 0.4 }));
}

export function silence() {
  for (const voice of live) voice.stop();
}

/** Run a function on the page when the audio clock reaches `time` (for lights and highlights). */
export function atTime(time, fn) {
  const delay = Math.max(0, (time - audioContext().currentTime) * 1000);
  return setTimeout(fn, delay);
}

/**
 * A steady pulse. Calls onStep(index, time) slightly ahead of each step so sounds can be
 * scheduled exactly on `time`. Tempo can change while it runs.
 */
export class Clock {
  constructor({ bpm = 80, stepsPerBeat = 1, onStep }) {
    this.bpm = bpm;
    this.stepsPerBeat = stepsPerBeat;
    this.onStep = onStep;
    this.running = false;
  }

  start() {
    if (this.running) return;
    const ac = audioContext();
    this.running = true;
    this.index = 0;
    this.next = ac.currentTime + 0.1;
    const tick = () => {
      while (this.running && this.next < ac.currentTime + 0.12) {
        this.onStep(this.index, this.next);
        this.next += 60 / this.bpm / this.stepsPerBeat;
        this.index++;
      }
    };
    this.interval = setInterval(tick, 25);
    tick();
  }

  stop() {
    this.running = false;
    clearInterval(this.interval);
  }
}
