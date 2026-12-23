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
  // Added once there is something to keep:
  // tempos: "tab:spider" → { bpm, feel, day }, songs: id → { plays, best, last }, notes: day → text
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

const DAY_MS = 86400000;

/** Days as flat rows of [days since the previous day, seconds, lessons, drills, routine blocks as bits]: half the size once deflated. */
function packDays(days) {
  const keys = Object.keys(days).sort();
  const blocks = [...new Set(keys.flatMap((key) => Object.keys(days[key].blocks ?? {})))];
  const rows = [];
  let last = 0;
  for (const key of keys) {
    const day = days[key];
    const n = Date.parse(`${key}T00:00:00Z`) / DAY_MS;
    rows.push(n - last, day.seconds || 0, day.lessons || 0, day.drills || 0, blocks.reduce((bits, id, i) => (day.blocks?.[id] ? bits + 2 ** i : bits), 0));
    last = n;
  }
  return { blocks, rows };
}

function unpackDays({ blocks, rows }) {
  const days = {};
  let n = 0;
  for (let i = 0; i < rows.length; i += 5) {
    const [gap, seconds, lessons, drills, bits] = rows.slice(i, i + 5);
    n += gap;
    days[new Date(n * DAY_MS).toISOString().slice(0, 10)] = {
      seconds, lessons, drills, blocks: Object.fromEntries(blocks.filter((_, b) => Math.floor(bits / 2 ** b) % 2).map((id) => [id, true])),
    };
  }
  return days;
}

// Every 7 bytes become 17 digits. QR codes store digits in about 3.3 bits each, so this wastes almost nothing.
const DIGITS_FOR_BYTES = [0, 3, 5, 8, 10, 13, 15, 17];

function toDigits(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 7) {
    const group = bytes.subarray(i, i + 7);
    out += group.reduce((value, byte) => value * 256n + BigInt(byte), 0n).toString().padStart(DIGITS_FOR_BYTES[group.length], '0');
  }
  return out;
}

function fromDigits(text) {
  if (!/^\d+$/.test(text)) throw new Error('not digits');
  const bytes = [];
  for (let i = 0; i < text.length; i += 17) {
    const chunk = text.slice(i, i + 17);
    const count = DIGITS_FOR_BYTES.indexOf(chunk.length);
    let value = BigInt(chunk);
    const group = [];
    for (let k = 0; k < count; k++) { group.unshift(Number(value % 256n)); value /= 256n; }
    if (count < 0 || value) throw new Error('bad group');
    bytes.push(...group);
  }
  return Uint8Array.from(bytes);
}

export const store = {
  get state() { return state; },

  /** Change the state with a function, save it, and tell every listener. */
  update(change) {
    change(state);
    state.savedAt = Date.now();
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

  /** Swap in progress merged from another browser. Unlike update(), this does not count as a new edit here. */
  replace(next) {
    state = next;
    save();
    for (const listener of listeners) listener(state);
  },

  exportJson: () => JSON.stringify(state, null, 2),

  /** All progress as a code of digits for a transfer link: days packed into columns, deflated, then written as digits. */
  async transferCode() {
    const text = JSON.stringify({ ...state, days: packDays(state.days) });
    return toDigits(new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
  },

  /** Replace this browser's progress with the progress in a transfer code. */
  async importTransferCode(code) {
    let data;
    try {
      data = JSON.parse(await new Response(new Blob([fromDigits(code)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
      data.days = unpackDays(data.days);
    } catch {
      throw new Error('That transfer link is damaged, incomplete or from an older version. Copy it again from the other browser.');
    }
    this.importJson(JSON.stringify(data));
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

/** A lesson you have finished or chosen to skip, so "up next" moves past it. */
export const settled = (record) => Boolean(record?.done || record?.skipped);

/** Mark a lesson skipped. Finishing it later counts it as done. */
export const skipLesson = (id) => store.update((s) => { s.lessons[id] = { ...s.lessons[id], skipped: true }; });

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

/** Monday to Sunday of the week holding `date`, as day keys. */
export function weekOf(date = new Date()) {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return dayKey(day);
  });
}

/** Days practised in the week holding `date`. */
export const daysInWeek = (date = new Date(), days = state.days) => weekOf(date).filter((key) => practised(days[key])).length;

/** Weeks in a row that reached the goal. This week counts once it gets there, and never breaks the run before it ends. */
export function weeksOnTrack(goal, days = state.days, from = new Date()) {
  const cursor = new Date(from);
  let count = daysInWeek(cursor, days) >= goal ? 1 : 0;
  for (cursor.setDate(cursor.getDate() - 7); daysInWeek(cursor, days) >= goal; cursor.setDate(cursor.getDate() - 7)) count++;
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

/** The tempo to start a tool at: where you last found it comfortable, or the exercise's own starting tempo. */
export const workingTempo = (key, fallback) => state.tempos?.[key]?.bpm ?? fallback;

const FEEL_STEP = { hard: -8, right: 0, easy: 4 };

/** Remember how an exercise felt at this tempo, so next time starts slower, the same or a little faster. */
export function recordFeel(key, bpm, feel) {
  const next = Math.min(200, Math.max(40, Math.round(bpm + FEEL_STEP[feel])));
  store.update((s) => { (s.tempos ||= {})[key] = { bpm: next, feel, day: dayKey() }; });
  return next;
}

/** Count a full run through a song. */
export function recordSong(id, bpm) {
  store.updateToday((day) => { day.drills = (day.drills || 0) + 1; });
  store.update((s) => {
    const song = ((s.songs ||= {})[id] ||= { plays: 0, best: 0 });
    song.plays++;
    song.best = Math.max(song.best, Math.round(bpm));
    song.last = dayKey();
  });
}

export const bestOf = (kind, id, field) => Math.max(0, ...(state.records[kind][id] || []).map((r) => r[field]));
