// Microphone input for the tuner and the "play it" checks.
// Audio is analysed in the browser and never leaves this device.
import { audioContext } from './audio.js';
import { detectPitch } from './pitch.js';

export const micAvailable = () => Boolean(navigator.mediaDevices?.getUserMedia);

/**
 * Start listening. Calls onPitch({ freq, clarity } | null) about 14 times a second.
 * Resolves to a function that stops listening and releases the microphone.
 */
export async function listen(onPitch) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ac = audioContext();
  const source = ac.createMediaStreamSource(stream);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 4096;
  source.connect(analyser);
  const buffer = new Float32Array(analyser.fftSize);
  const interval = setInterval(() => {
    analyser.getFloatTimeDomainData(buffer);
    onPitch(detectPitch(buffer, ac.sampleRate));
  }, 70);
  return () => {
    clearInterval(interval);
    source.disconnect();
    for (const track of stream.getTracks()) track.stop();
  };
}

export function micErrorText(error) {
  if (error?.name === 'NotAllowedError') return 'Microphone access was blocked. Allow it in the browser’s site settings, then try again.';
  if (error?.name === 'NotFoundError') return 'No microphone was found on this device.';
  return 'The microphone could not be started.';
}
