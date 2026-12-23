// Things that must stop when you leave a screen or switch a tab: clocks, the microphone.
// A practice session holds other tools inside it, so it registers with onPageLeave and outlives them.

const inner = new Set();
const page = new Set();

const flush = (pending) => {
  for (const fn of [...pending]) {
    pending.delete(fn);
    try { fn(); } catch (error) { console.error(error); }
  }
};

/** Register a function to run when the current tool, tab or screen goes away. */
export function onLeave(fn) {
  inner.add(fn);
  return fn;
}

/** Register a function to run only when the whole screen goes away. */
export function onPageLeave(fn) {
  page.add(fn);
  return fn;
}

export const flushLeave = () => flush(inner);
export const flushPage = () => { flush(inner); flush(page); };
