// Things worth noticing. Each one is worked out from saved progress, so nothing here can be lost or faked.
import { practised, totalSeconds, weeksOnTrack } from '../store.js';
import { SONGS } from './songs.js';

const bestChange = (s) => Math.max(0, ...Object.values(s.records.changes).flat().map((r) => r.count));
const bestTempo = (s, id) => Math.max(0, ...(s.records.tempo[id] ?? []).map((r) => r.bpm));
const lessons = (s) => Object.values(s.lessons).filter((l) => l.done).length;
const days = (s) => Object.values(s.days).filter(practised).length;
const songs = (s) => SONGS.filter((song) => s.songs?.[song.id]?.plays).length;
const hours = (s) => Math.floor(totalSeconds(s.days) / 360) / 10;
const drill = (s, id) => s.drills[id]?.best ?? 0;

const m = (id, name, what, goal, value, unit = '') => ({ id, name, what, goal, value, unit });

export const MILESTONES = [
  m('first-lesson', 'Plugged in', 'Finish your first lesson', 1, lessons),
  m('first-song', 'First song', 'Play one song from start to finish', 1, songs),
  m('week', 'Seven days with a guitar', 'Practise on seven days, in any order', 7, days, 'days'),
  m('changes-30', 'Song-ready hands', '30 clean chord changes in a minute', 30, bestChange, 'changes'),
  m('weeks-4', 'A month of showing up', 'Reach your weekly goal four weeks in a row', 4, (s) => weeksOnTrack(s.settings.days ?? 4, s.days), 'weeks'),
  m('songs-5', 'A small set', 'Play five different songs all the way through', 5, songs, 'songs'),
  m('hours-10', 'Ten hours', 'Ten hours on the timer', 10, hours, 'hours'),
  m('spider-80', 'Four free fingers', 'The 1-2-3-4 exercise, clean at 80 BPM', 80, (s) => bestTempo(s, 'spider'), 'BPM'),
  m('find-80', 'Knows the neck', '80% in Find the note', 80, (s) => drill(s, 'find'), '%'),
  m('ear-80', 'Good ear', '80% in Intervals by ear', 80, (s) => drill(s, 'ear-interval'), '%'),
  m('pent-100', 'Fast enough to solo', 'Pentatonic shape 1, clean at 100 BPM', 100, (s) => bestTempo(s, 'pent1'), 'BPM'),
  m('changes-60', 'Fluent changes', '60 clean chord changes in a minute', 60, bestChange, 'changes'),
  m('days-100', 'One hundred days', 'Practise on a hundred days', 100, days, 'days'),
  m('hours-50', 'Fifty hours', 'Fifty hours on the timer', 50, hours, 'hours'),
  m('lessons-39', 'The whole neck', 'Finish all 39 lessons', 39, lessons, 'lessons'),
];

export const reached = (state) => MILESTONES.filter((x) => x.value(state) >= x.goal);
