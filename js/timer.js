// The practice timer. It keeps running while you move between screens and
// adds the time you practise to today's total.
import { chime } from './audio.js';
import { store } from './store.js';

const listeners = new Set();
let current = null; // { id, label, total, elapsed, running, startedAt, base, done }
let interval = null;
let banked = 0;     // whole seconds already added to today's total for this run

const emit = () => { for (const listener of listeners) listener(current); };

function elapsedNow() {
  if (!current) return 0;
  return current.base + (current.running ? (Date.now() - current.startedAt) / 1000 : 0);
}

function bank() {
  const whole = Math.floor(elapsedNow());
  if (whole > banked) {
    const add = whole - banked;
    banked = whole;
    store.updateToday((day) => { day.seconds += add; });
  }
}

function tick() {
  current.elapsed = elapsedNow();
  if (Math.floor(current.elapsed) - banked >= 10) bank();
  if (current.total && current.elapsed >= current.total && !current.done) {
    current.done = true;
    current.running = false;
    current.base = current.total;
    current.elapsed = current.total;
    clearInterval(interval);
    bank();
    chime();
    if (current.id) store.updateToday((day) => { day.blocks[current.id] = true; });
  }
  emit();
}

export const timer = {
  get current() { return current; },

  /** Start a countdown of `seconds`, or a count-up stopwatch when seconds is 0. */
  start({ id = null, label, seconds = 0 }) {
    this.stop();
    banked = 0;
    current = { id, label, total: seconds, elapsed: 0, base: 0, running: true, startedAt: Date.now(), done: false };
    interval = setInterval(tick, 250);
    emit();
  },

  toggle() {
    if (!current || current.done) return;
    if (current.running) {
      current.base = elapsedNow();
      current.running = false;
      clearInterval(interval);
      bank();
    } else {
      current.running = true;
      current.startedAt = Date.now();
      interval = setInterval(tick, 250);
    }
    emit();
  },

  /** End the timer and keep the time practised so far. */
  stop() {
    if (!current) return;
    if (current.running) current.base = elapsedNow();
    current.running = false;
    clearInterval(interval);
    bank();
    current = null;
    emit();
  },

  on(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

window.addEventListener('pagehide', () => { if (current) bank(); });
