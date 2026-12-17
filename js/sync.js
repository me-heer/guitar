// Keeps progress in step across browsers through the sync server (see worker/). Each browser sends its
// progress under a shared sync code and gets back everything merged, when the app opens, a minute after
// changes, when the tab comes back into view and every five minutes while it is open.
import { mergeProgress } from './merge.js';
import { store } from './store.js';

// The deployed worker's address. Sync stays hidden until it is set.
const SERVER = 'https://guitar-sync.mihirj.workers.dev';
const KEY = 'guitar-coach.sync';

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (value) => { try { if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY); } catch { /* private mode */ } };

let code = read();
let synced = '';     // progress as last agreed with the server, to tell whether there is anything new to send
let pending = null;  // timer for the next send after a change
let running = null;  // the request in flight
let status = { state: code ? 'waiting' : 'off' };
const listeners = new Set();
const setStatus = (next) => { status = next; for (const listener of listeners) listener(status); };

const url = (c) => `${SERVER}/progress/${c}`;

async function exchange() {
  const sent = JSON.stringify(store.state);
  // text/plain keeps this a simple request, so browsers skip the extra CORS preflight.
  const response = await fetch(url(code), { method: 'POST', headers: { 'content-type': 'text/plain' }, body: sent });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? `Server said ${response.status}`);
  const remote = await response.json();
  synced = JSON.stringify(remote);
  // Progress may have changed while the request was out, so merge rather than overwrite.
  if (JSON.stringify(store.state) === sent) store.replace(remote);
  else store.replace(mergeProgress(store.state, remote));
}

async function now() {
  if (!code || !SERVER) return;
  if (running) return running;
  clearTimeout(pending);
  pending = null;
  setStatus({ state: 'syncing', at: status.at });
  running = exchange()
    .then(() => setStatus({ state: 'ok', at: new Date() }))
    .catch((error) => setStatus({ state: 'error', at: status.at, error: navigator.onLine === false ? 'You are offline. Progress will sync when you are back online.' : error.message }))
    .finally(() => { running = null; });
  return running;
}

store.on((state) => {
  if (code && !pending && JSON.stringify(state) !== synced) pending = setTimeout(now, 60_000);
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') now(); else if (pending) now(); });
window.addEventListener('online', () => now());
setInterval(() => { if (document.visibilityState === 'visible') now(); }, 5 * 60_000);

const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(36)), (byte) => byte % 10).join('');

export const sync = {
  available: Boolean(SERVER),
  get code() { return code; },
  get status() { return status; },
  /** A link that opens the app and offers to join this browser's sync. */
  link: () => `${location.origin}${location.pathname}#/progress?sync=${code}`,

  on(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Sync on opening the app. */
  resume: () => now(),

  /** Start a new sync code with this browser's progress. */
  async start() {
    code = newCode();
    await now();
    if (status.state === 'error') { code = null; const { error } = status; setStatus({ state: 'off' }); throw new Error(error); }
    write(code);
  },

  /** Join another browser's sync code and combine this browser's progress with it. */
  async join(text) {
    const wanted = text.replace(/\D/g, '');
    if (wanted.length !== 36) throw new Error('A sync code has 36 digits. Check it and try again.');
    const response = await fetch(url(wanted)).catch(() => { throw new Error('Could not reach the sync server. Check your connection.'); });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? `Server said ${response.status}`);
    store.replace(mergeProgress(store.state, await response.json()));
    code = wanted;
    write(code);
    await now();
  },

  /** Stop syncing this browser. Progress here stays, and other browsers keep syncing with each other. */
  stop() {
    clearTimeout(pending);
    pending = null;
    code = null;
    synced = '';
    write(null);
    setStatus({ state: 'off' });
  },
};
