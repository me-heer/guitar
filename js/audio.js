// Sound: a plucked-string voice, strums, metronome clicks and a steady clock.
// Everything is synthesised with Web Audio, so there are no sound files.
import { freqOf } from './theory.js';

let ctx;
let master;
let wave;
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

    // Plucked-string colour: every harmonic present, falling away, odd ones a little stronger.
    const partials = 14;
    const real = new Float32Array(partials + 1);
    const imag = new Float32Array(partials + 1);
    for (let k = 1; k <= partials; k++) imag[k] = (k % 2 ? 1 : 0.6) / k ** 1.15;
    wave = ctx.createPeriodicWave(real, imag);

    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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

/**
 * Play one note. `bend` glides the pitch up by that many semitones, like bending a string.
 * Returns a handle whose stop(time) damps the note.
 */
export function pluck(midi, { when = 0, duration = 2.4, gain = 0.5, bend = 0 } = {}) {
  const ac = audioContext();
  const t = startTime(when);
  const freq = freqOf(midi);

  const osc = ac.createOscillator();
  osc.setPeriodicWave(wave);
  osc.frequency.setValueAtTime(freq, t);
  if (bend) {
    osc.frequency.setValueAtTime(freq, t + 0.06);
    osc.frequency.exponentialRampToValueAtTime(freqOf(midi + bend), t + 0.3);
  }

  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 0.6;
  filter.frequency.setValueAtTime(Math.min(freq * 10, 9000), t);
  filter.frequency.exponentialRampToValueAtTime(Math.min(freq * 3, 3500), t + 0.45);

  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  env.gain.exponentialRampToValueAtTime(gain * 0.4, t + Math.min(0.22, duration / 2));
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(master);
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

/** Metronome tick: `kind` is "accent" (beat 1), "beat" or "sub" (the &s in between). */
export function click({ when = 0, kind = 'beat' } = {}) {
  const ac = audioContext();
  const t = startTime(when);
  const osc = ac.createOscillator();
  osc.type = 'square';
  osc.frequency.value = kind === 'accent' ? 1760 : kind === 'beat' ? 1175 : 880;
  const env = ac.createGain();
  const peak = kind === 'accent' ? 0.5 : kind === 'beat' ? 0.34 : 0.14;
  env.gain.setValueAtTime(peak, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  osc.connect(env);
  env.connect(master);
  osc.start(t);
  osc.stop(t + 0.06);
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
