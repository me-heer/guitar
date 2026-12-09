// Pitch detection for the tuner (McLeod's normalised square difference function).
// Pure maths so it can be tested without a microphone.

/**
 * @param {Float32Array} samples  mono audio, roughly -1..1
 * @param {number} sampleRate
 * @returns {{ freq: number, clarity: number } | null} null when the input is too quiet or unpitched
 */
export function detectPitch(samples, sampleRate, { minHz = 60, maxHz = 1400, quiet = 0.01 } = {}) {
  const n = samples.length;
  let power = 0;
  for (let i = 0; i < n; i++) power += samples[i] * samples[i];
  if (Math.sqrt(power / n) < quiet) return null;

  const maxLag = Math.min(Math.floor(sampleRate / minHz), (n >> 1) - 1);
  const nsdf = new Float32Array(maxLag + 2);
  for (let lag = 0; lag <= maxLag + 1; lag++) {
    let acf = 0;
    let energy = 0;
    for (let i = 0; i < n - lag; i++) {
      acf += samples[i] * samples[i + lag];
      energy += samples[i] * samples[i] + samples[i + lag] * samples[i + lag];
    }
    nsdf[lag] = energy > 0 ? (2 * acf) / energy : 0;
  }

  // Leave the lobe around lag 0, then collect the highest point of every positive lobe.
  let lag = 1;
  while (lag <= maxLag && nsdf[lag] > 0) lag++;
  const peaks = [];
  while (lag <= maxLag) {
    while (lag <= maxLag && nsdf[lag] <= 0) lag++;
    let peak = lag;
    while (lag <= maxLag && nsdf[lag] > 0) {
      if (nsdf[lag] > nsdf[peak]) peak = lag;
      lag++;
    }
    if (peak < maxLag && nsdf[peak] > 0) peaks.push(peak);
  }
  if (!peaks.length) return null;

  // The first lobe nearly as tall as the tallest is the true period (later ones are multiples).
  const tallest = Math.max(...peaks.map((p) => nsdf[p]));
  const peak = peaks.find((p) => nsdf[p] >= 0.9 * tallest);
  const clarity = nsdf[peak];
  if (clarity < 0.6) return null;

  const a = nsdf[peak - 1];
  const b = nsdf[peak];
  const c = nsdf[peak + 1];
  const curve = a - 2 * b + c;
  const exact = peak + (curve ? (a - c) / (2 * curve) : 0);
  const freq = sampleRate / exact;
  return freq <= maxHz ? { freq, clarity } : null;
}

/** Nearest MIDI note and how many cents the frequency is above (+) or below (−) it. */
export function nearestNote(freq) {
  const exact = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}

/** Cents from a frequency to a target MIDI note. Positive means sharp. */
export const centsFrom = (freq, midi) => 1200 * Math.log2(freq / (440 * 2 ** ((midi - 69) / 12)));
