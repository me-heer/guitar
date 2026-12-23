// Progress: what you can do now, the proof, and how it got there.
import { h } from '../dom.js';
import { dayKey, practised, store, totalSeconds } from '../store.js';
import { takeShelf } from '../takes.js';
import { pretty } from '../theory.js';
import { page } from '../ui.js';
import { LESSONS } from '../data/lessons/index.js';
import { MILESTONES } from '../data/milestones.js';
import { EXERCISES } from '../data/rhythm.js';
import { SONGS } from '../data/songs.js';
import { DRILLS } from './drills.js';
import { weekStrip } from './today.js';

const WEEKS = 26;
const hoursText = (seconds) => (seconds >= 3600 ? `${(seconds / 3600).toFixed(1)} hours` : `${Math.round(seconds / 60)} minutes`);

function calendar() {
  const s = store.state;
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7); // Monday, WEEKS back
  const columns = [];
  for (let w = 0; w < WEEKS; w++) {
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const day = s.days[dayKey(date)];
      const minutes = Math.floor((day?.seconds || 0) / 60);
      const level = date > today ? 'future' : !practised(day) ? 0 : minutes >= s.settings.minutes ? 3 : minutes >= s.settings.minutes / 2 ? 2 : 1;
      cells.push(h('i', { class: `cal-cell l${level}`, title: `${date.toLocaleDateString()}: ${minutes} min` }));
    }
    columns.push(h('div', { class: 'cal-col' }, cells));
  }
  return h('div', { class: 'stack-s' },
    h('div', { class: 'cal', role: 'img', 'aria-label': `Practice calendar for the last ${WEEKS} weeks` }, columns),
    h('p', { class: 'legend' }, 'The last six months, Monday at the top. Stronger colour means closer to your daily minutes.'));
}


/** First and best side by side, so the distance covered is what you see. */
function climb(rows) {
  return h('table', { class: 'table' },
    h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'First'), h('th', null, 'Best'), h('th', null, 'Latest'))),
    h('tbody', null, rows.map(([name, values]) => h('tr', null, h('td', null, name),
      [values[0], Math.max(...values), values.at(-1)].map((v, i) => h('td', { class: i === 1 ? 'best' : '' }, v))))));
}

function milestoneList(s) {
  const scored = MILESTONES.map((x) => ({ ...x, now: x.value(s) }));
  const done = scored.filter((x) => x.now >= x.goal);
  const ahead = scored.filter((x) => x.now < x.goal).sort((a, b) => b.now / b.goal - a.now / a.goal).slice(0, 4);
  return h('div', { class: 'milestones' },
    h('section', { class: 'stack' }, h('h2', null, 'Within reach'), h('ul', { class: 'stack' }, ahead.map((x) => h('li', { class: 'milestone' }, h('b', null, x.name), h('span', null, x.what),
      h('span', { class: 'bar' }, h('i', { style: `width: ${(x.now / x.goal) * 100}%` })), h('span', { class: 'legend' }, x.unit === '%' ? `${x.now}% of ${x.goal}%` : `${x.now} of ${x.goal} ${x.unit}`.trim()))))),
    done.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Already yours'), h('ul', { class: 'stack' }, done.reverse().map((x) => h('li', { class: 'milestone done' }, h('b', null, x.name), h('span', null, x.what))))));
}

export function progressView() {
  const s = store.state;
  const days = Object.values(s.days).filter(practised).length;
  const lessons = LESSONS.filter((l) => s.lessons[l.id]?.done).length;
  const songs = SONGS.filter((song) => s.songs?.[song.id]?.plays);
  const changes = Object.entries(s.records.changes).map(([key, rows]) => [key.split('|').map(pretty).join(' ↔ '), rows.map((r) => r.count)]);
  const tempos = Object.entries(s.records.tempo).filter(([id]) => EXERCISES.some((e) => e.id === id)).map(([id, rows]) => [EXERCISES.find((e) => e.id === id).name, rows.map((r) => r.bpm)]);
  const drills = DRILLS.filter((d) => s.drills[d.id]);
  const notes = Object.entries(s.notes ?? {}).filter(([, text]) => text).sort().reverse().slice(0, 5);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  return page('Progress', days === 0 ? 'Play for two minutes and this page starts to fill in.'
    : `${hoursText(totalSeconds())} over ${count(days, 'day', 'days')}, ${count(lessons, 'lesson', 'lessons')} and ${count(songs.length, 'song', 'songs')} played to the end.`,
  h('div', { class: 'progress-top' }, weekStrip(), calendar()),
  milestoneList(s),
  h('section', { class: 'stack' }, h('h2', null, 'Hear the difference'), takeShelf()),
  songs.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Songs you have finished'),
    h('div', { class: 'song-list' }, songs.map((song) => h('a', { class: 'song-row', href: `#/songs/${song.id}` }, h('span', { class: 'song-title' }, song.title),
      h('span', { class: 'legend' }, `Fastest at ${s.songs[song.id].best} BPM`), h('span'), h('span', { class: 'legend song-count' }, `Played ${s.songs[song.id].plays}×`))))),
  changes.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Chord changes in a minute'), h('div', { class: 'table-wrap' }, climb(changes))),
  tempos.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Clean tempo, in BPM'), h('div', { class: 'table-wrap' }, climb(tempos))),
  drills.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Drills'), h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
    h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Rounds'), h('th', null, 'Overall'), h('th', null, 'Best round'))),
    h('tbody', null, drills.map((d) => { const r = s.drills[d.id]; return h('tr', null, h('td', null, d.name), h('td', null, r.rounds), h('td', null, `${Math.round((r.correct / r.total) * 100)}%`), h('td', { class: 'best' }, `${r.best}%`)); }))))),
  notes.length > 0 && h('section', { class: 'stack' }, h('h2', null, 'Notes to yourself'), h('ul', { class: 'notes' }, notes.map(([day, text]) => h('li', null,
    h('span', { class: 'legend' }, new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })), h('p', null, text))))));
}
