// The sound of a plucked string, worked out sample by sample (Karplus-Strong). Pure, so it can be tested.

// A small fixed noise source keeps every rendering of a note the same.
function noiseSource(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  };
}

/**
 * A burst of noise goes round a loop as long as one wave of the note. Each trip loses a little
 * brightness and a little level, which is what a real string does.
 */
export function renderString(freq, sampleRate, seconds = 3.4) {
  const out = new Float32Array(Math.floor(sampleRate * seconds));
  const random = noiseSource(Math.round(freq * 1000) + 7);
  const period = sampleRate / freq;
  const damp = Math.min(0.4, 0.36 * Math.sqrt(165 / freq)); // how much of the previous sample is mixed in per trip; also its delay in samples
  const whole = Math.floor(period - damp - 0.25);
  const fraction = period - damp - whole;
  const tune = (1 - fraction) / (1 + fraction); // all-pass filter that supplies the rest of a sample of delay
  const ringFor = Math.min(8, 2.6 + 700 / freq); // thick strings ring longer
  const keep = 10 ** ((-3 * period) / (sampleRate * ringFor));

  // The pluck: soft-edged noise, with the notch that picking near the bridge puts in the tone.
  const burst = new Float32Array(whole);
  let soft = 0;
  for (let i = 0; i < whole; i++) { soft += 0.55 * (random() - soft); burst[i] = soft; }
  const mean = burst.reduce((sum, v) => sum + v, 0) / whole;
  const pick = Math.max(1, Math.round(whole * 0.17));

  let lastIn = 0;
  let lastMixed = 0;
  let lastTuned = 0;
  let peak = 0;
  for (let n = 0; n < out.length; n++) {
    const back = n >= whole ? out[n - whole] : 0;
    const mixed = (1 - damp) * back + damp * lastIn;
    const tuned = tune * mixed + lastMixed - tune * lastTuned;
    lastIn = back;
    lastMixed = mixed;
    lastTuned = tuned;
    const strike = n < whole ? burst[n] - mean - 0.8 * (burst[(n - pick + whole) % whole] - mean) : 0;
    out[n] = strike + keep * tuned;
    peak = Math.max(peak, Math.abs(out[n]));
  }
  // Even out the level between notes and round off the attack, as a pickup and a warm amp would.
  const drive = 1.5 / (peak || 1);
  let warm = 0;
  for (let n = 0; n < out.length; n++) {
    warm += 0.42 * (Math.tanh(out[n] * drive) - warm);
    out[n] = warm;
  }
  return out;
}
