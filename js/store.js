// Progress and settings, saved in this browser's localStorage. No server.

const KEY = 'guitar-coach.v1';

export const dayKey = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const fresh = () => ({
  version: 1,
  startedOn: dayKey(),
  settings: { minutes: 30, pace: 9, volume: 0.8, tuning: 'standard' },
  stage: 1,
  lessons: {},   // id → { done, at, step }
  checks: {},    // "stage:index" → true (stage checkpoints)
  days: {},      // "YYYY-MM-DD" → { seconds, blocks: { id: true }, lessons, drills }
  drills: {},    // id → { rounds, correct, total, best, last }
  records: { changes: {}, tempo: {} }, // "Em→Am" → [{ day, count }], exercise id → [{ day, bpm }]
});

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === 1) {
      const base = fresh();
      return { ...base, ...saved, settings: { ...base.settings, ...saved.settings }, records: { ...base.records, ...saved.records } };
    }
  } catch { /* corrupt or unavailable storage: start fresh in memory */ }
  return fresh();
}

let state = load();
const listeners = new Set();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

export const store = {
  get state() { return state; },

  /** Change the state with a function, save it, and tell every listener. */
  update(change) {
    change(state);
    save();
    for (const listener of listeners) listener(state);
  },

  on(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  today() {
    return state.days[dayKey()] || { seconds: 0, blocks: {}, lessons: 0, drills: 0 };
  },

  /** Like update(), but hands the function today's record (created if needed). */
  updateToday(change) {
    this.update((s) => {
      s.days[dayKey()] ||= { seconds: 0, blocks: {}, lessons: 0, drills: 0 };
      change(s.days[dayKey()]);
    });
  },

  exportJson: () => JSON.stringify(state, null, 2),

  /** All progress packed into a short, URL-safe code (deflated JSON in base64url) for a transfer link. */
  async transferCode() {
    const packed = await new Response(new Blob([JSON.stringify(state)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    let binary = '';
    for (const byte of new Uint8Array(packed)) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },

  /** Replace this browser's progress with the progress in a transfer code. */
  async importTransferCode(code) {
    let text;
    try {
      const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    } catch {
      throw new Error('That transfer link is damaged or incomplete. Copy it again from the other browser.');
    }
    this.importJson(text);
  },

  importJson(text) {
    const data = JSON.parse(text);
    if (!data || data.version !== 1 || typeof data.days !== 'object') throw new Error('That file is not a Guitar Coach backup.');
    localStorage.setItem(KEY, JSON.stringify(data));
    state = load();
    for (const listener of listeners) listener(state);
  },

  reset() {
    state = fresh();
    save();
    for (const listener of listeners) listener(state);
  },
};

/** A day counts as practised after two minutes on the timer, a finished lesson or a drill round. */
export const practised = (day) => Boolean(day && (day.seconds >= 120 || day.lessons > 0 || day.drills > 0));

/** Days in a row, ending today (or yesterday, so the streak survives until you practise today). */
export function streak(days = state.days, from = new Date()) {
  const cursor = new Date(from);
  if (!practised(days[dayKey(cursor)])) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (practised(days[dayKey(cursor)])) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export const totalSeconds = (days = state.days) => Object.values(days).reduce((sum, d) => sum + (d.seconds || 0), 0);

export function recordDrill(id, correct, total) {
  store.update((s) => {
    const d = (s.drills[id] ||= { rounds: 0, correct: 0, total: 0, best: 0, last: null });
    d.rounds++;
    d.correct += correct;
    d.total += total;
    d.best = Math.max(d.best, Math.round((correct / total) * 100));
    d.last = { day: dayKey(), correct, total };
    s.days[dayKey()] ||= { seconds: 0, blocks: {}, lessons: 0, drills: 0 };
    s.days[dayKey()].drills = (s.days[dayKey()].drills || 0) + 1;
  });
}

export function recordBest(kind, id, field, value) {
  store.update((s) => {
    const list = (s.records[kind][id] ||= []);
    list.push({ day: dayKey(), [field]: value });
    if (list.length > 60) list.shift();
  });
}

export const bestOf = (kind, id, field) => Math.max(0, ...(state.records[kind][id] || []).map((r) => r[field]));
