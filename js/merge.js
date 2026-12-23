// Combines progress from two browsers, so practice on either one is kept. The sync server and the app both use it.
// The result is the same whichever side comes first, and merging it again with either side changes nothing,
// so browsers that sync at different times all settle on the same progress.

const max = (a, b) => Math.max(a || 0, b || 0);
const union = (a, b) => (a || b ? [...new Set([...(a ?? []), ...(b ?? [])])].sort((x, y) => x - y) : undefined);

/** Keys from both maps; a key on both sides goes through `both`. */
function mergeMaps(a = {}, b = {}, both) {
  const out = { ...a, ...b };
  for (const key of Object.keys(a)) if (key in b) out[key] = both(a[key], b[key]);
  return out;
}

/** `older` and `newer` come from the progress saved earlier and later, for fields where the latest choice wins. */
function mergeLesson(older, newer) {
  const out = {
    ...older, ...newer,
    passed: union(older.passed, newer.passed),
    missed: union(older.missed, newer.missed),
    ticks: (older.ticks || newer.ticks) && { ...older.ticks, ...newer.ticks },
  };
  if (older.done || newer.done) Object.assign(out, { done: true, step: 0, at: [older, newer].filter((l) => l.done).map((l) => l.at).sort()[0] });
  return out;
}

const mergeDay = (a, b) => ({
  seconds: max(a.seconds, b.seconds),
  lessons: max(a.lessons, b.lessons),
  drills: max(a.drills, b.drills),
  blocks: mergeMaps(a.blocks, b.blocks, (x, y) => x || y),
});

// Drill totals only add up on one browser, so keep the one with more rounds.
const mergeDrill = (a, b) => ({ ...(b.rounds > a.rounds || (b.rounds === a.rounds && JSON.stringify(b) > JSON.stringify(a)) ? b : a), best: max(a.best, b.best) });

const mergeSong = (a, b) => ({ plays: max(a.plays, b.plays), best: max(a.best, b.best), last: [a.last, b.last].filter(Boolean).sort().at(-1) });
const newest = (older, newer) => ((older.day ?? '') > (newer.day ?? '') ? older : newer);
/** For maps that only exist once they hold something. */
const optional = (a, b, both) => (a || b ? mergeMaps(a, b, both) : undefined);

function mergeRows(a, b) {
  const seen = new Set();
  return [...a, ...b].map((row) => JSON.stringify(canonical(row))).sort()
    .filter((key) => !seen.has(key) && seen.add(key)).map((key) => JSON.parse(key))
    .sort((x, y) => x.day.localeCompare(y.day)).slice(-60);
}

/** The same data with keys in sorted order and empty values dropped, so equal progress always serializes to the same text. */
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().filter((key) => value[key] !== undefined).map((key) => [key, canonical(value[key])]));
}

export function mergeProgress(a, b) {
  const [older, newer] = (a.savedAt ?? 0) > (b.savedAt ?? 0) ? [b, a] : [a, b];
  return canonical({
    ...older, ...newer,
    startedOn: [a.startedOn, b.startedOn].filter(Boolean).sort()[0],
    savedAt: max(a.savedAt, b.savedAt) || undefined,
    lessons: mergeMaps(older.lessons, newer.lessons, mergeLesson),
    checks: mergeMaps(a.checks, b.checks, (x, y) => x || y),
    days: mergeMaps(a.days, b.days, mergeDay),
    drills: mergeMaps(a.drills, b.drills, mergeDrill),
    songs: optional(a.songs, b.songs, mergeSong),
    tempos: optional(older.tempos, newer.tempos, newest),
    notes: optional(older.notes, newer.notes, (x, y) => y || x),
    records: {
      changes: mergeMaps(a.records?.changes, b.records?.changes, mergeRows),
      tempo: mergeMaps(a.records?.tempo, b.records?.tempo, mergeRows),
    },
  });
}
