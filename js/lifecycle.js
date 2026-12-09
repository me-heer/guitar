// Things that must stop when you leave a screen or switch a tab: clocks, the microphone.

const pending = new Set();

/** Register a function to run when the current screen or tab goes away. */
export function onLeave(fn) {
  pending.add(fn);
  return fn;
}

export function flushLeave() {
  for (const fn of [...pending]) {
    pending.delete(fn);
    try { fn(); } catch (error) { console.error(error); }
  }
}
