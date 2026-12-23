// Today: one button to start practising, what the session holds, and something fun to play.
import { fmtTime, h, mount, segmented } from '../dom.js';
import { finishPicker } from '../finish.js';
import { heroGuitar } from '../guitar.js';
import { LENGTHS } from '../plan.js';
import { dayKey, daysInWeek, practised, settled, store, weekOf, weeksOnTrack } from '../store.js';
import { stageById } from '../data/curriculum.js';
import { lessonById } from '../data/lessons/index.js';
import { riffOfDay } from '../data/riffs.js';
import { songById } from '../data/songs.js';
import { checkpoints } from './learn.js';
import { lessonForToday, todaysSteps } from './session.js';
import { riffCard, songRow, suggestedSongs } from './songs.js';

// What each stage is working toward, and where to hear it.
const AIM = {
  1: ['Your first song is Evening Walk.', '#/songs/evening-walk'],
  2: ['Next up: When the Saints Go Marching In.', '#/songs/saints'],
  3: ['Working toward Worried Man Blues.', '#/songs/worried-man'],
  4: ['Working toward a real 12-bar blues.', '#/songs/one-song-more'],
  5: ['Working toward House of the Rising Sun.', '#/songs/rising-sun'],
  6: ['Working toward your own blues solo.', '#/jam/slow-blues'],
  7: ['Working toward soloing in any mode.', '#/jam/bright-minor'],
  8: ['Working toward a set of your own.', '#/songs'],
};

/** The week so far: how long you played each day. */
export function weekStrip() {
  const s = store.state;
  const goal = s.settings.days ?? 4;
  const today = dayKey();
  const count = daysInWeek();
  const weeks = weeksOnTrack(goal);
  return h('div', { class: 'stack-s' },
    h('h2', null, count >= goal ? `${count} days this week` : `${count} of ${goal} days this week`),
    h('div', { class: 'week', role: 'img', 'aria-label': `Practised on ${count} days this week` }, weekOf().map((key) => {
      const day = s.days[key];
      const minutes = Math.round((day?.seconds ?? 0) / 60);
      return h('div', { class: `week-day${key === today ? ' is-today' : ''}${practised(day) ? ' on' : ''}` },
        h('i', { style: `--fill: ${practised(day) ? Math.max(0.22, Math.min(1, minutes / s.settings.minutes)) : 0}` }),
        h('span', null, new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })));
    })),
    h('p', { class: 'legend' }, weeks > 1 ? `${weeks} weeks in a row on goal.` : count >= goal ? 'Goal met. The rest is for fun.' : 'Any day with two minutes of playing counts.'));
}

export function todayView() {
  const guitar = heroGuitar();
  const text = h('div', { class: 'hero-text' });
  const body = h('div', { class: 'today stack-xl' });

  const paint = () => {
    const s = store.state;
    const stage = stageById(s.stage);
    const steps = todaysSteps(s);
    const { blocks, seconds } = store.today();
    const doneCount = steps.filter((step) => blocks[step.id]).length;
    const finished = doneCount === steps.length;
    const left = steps.filter((step) => !blocks[step.id]);
    const [aim, aimHref] = AIM[stage.id];
    const minutes = Math.round(seconds / 60);
    const lesson = lessonForToday();
    const titleOf = (step) => (step.id === 'lesson' && lesson ? lessonById(lesson).title : step.title);
    const [song] = suggestedSongs(1);

    mount(text,
      h('h1', null, finished ? 'Done for today. Play what you like.' : doneCount ? 'Pick up where you stopped.' : aim),
      h('p', { class: 'lead' }, finished ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} on the guitar today.`
        : `${doneCount ? 'Still to come: ' : ''}${left.length} ${left.length === 1 ? 'step' : 'steps'}, about ${left.reduce((sum, step) => sum + step.minutes, 0)} minutes. ${doneCount ? `Next is ${titleOf(left[0])}.` : 'Each one opens by itself, so just follow along.'}`),
      h('div', { class: 'row hero-actions' },
        finished
          ? [h('a', { class: 'btn primary big', href: `#/songs/${song.id}` }, `Play ${song.title}`), h('a', { class: 'btn big glass', href: '#/songs?tab=jam' }, 'Jam with the band')]
          : [h('a', { class: 'btn primary big', href: '#/session' }, doneCount ? 'Resume practice' : 'Start practice'), !doneCount && h('a', { class: 'btn big glass', href: aimHref }, 'Hear where this goes')]),
      !doneCount && h('div', { class: 'hero-length' }, h('span', null, 'I have'),
        segmented(LENGTHS.map((n) => [n, String(n)]), s.settings.minutes, (v) => { store.update((st) => { st.settings.minutes = Number(v); }); paint(); }, { label: 'Minutes today' }),
        h('span', null, 'minutes')));

    const yesterday = Object.keys(s.notes ?? {}).filter((key) => key < dayKey() && s.notes[key]).sort().at(-1);
    const stageDone = !lesson && stage.lessons.some((id) => s.lessons[id]?.done);
    mount(body,
      h('div', { class: 'today-top' },
        h('section', { class: 'stack' }, h('h2', null, 'Today’s set'),
          h('ol', { class: 'setlist' }, steps.map((step) => h('li', { class: blocks[step.id] ? 'done' : step === left[0] ? 'next' : '' },
            h('a', { href: `#/session?step=${step.id}` }, h('b', null, titleOf(step)), h('span', { class: 'legend' }, blocks[step.id] ? 'Done' : fmtTime(step.minutes * 60))))))),
        h('aside', { class: 'stack-l' }, weekStrip(),
          yesterday && h('div', { class: 'stack-s' }, h('h3', null, 'Your note from last time'), h('p', { class: 'last-note' }, s.notes[yesterday])),
          h('div', { class: 'stack-s' }, h('h3', null, 'Your finish'), finishPicker()))),
      stageDone && h('section', { class: 'guard stack' }, h('h2', null, `Is ${stage.name.toLowerCase()} behind you?`), h('p', null, 'You have been through every lesson in this stage. Tick what is true.'), checkpoints(stage, paint)),
      riffBox,
      h('section', { class: 'stack' }, h('div', { class: 'row between' }, h('h2', null, 'Songs within reach'), h('a', { href: '#/songs' }, 'All songs')),
        h('div', { class: 'song-list' }, suggestedSongs(3).map(songRow))));
  };
  // Built once: repainting must not cut off a riff that is playing.
  const riffBox = h('section', { class: 'guard' }, riffCard(riffOfDay(new Date(), store.state.stage), { today: true }));
  paint();
  setTimeout(() => guitar.isConnected && guitar.strum({ sound: false, size: 5 }), 500);
  return h('div', { class: 'home' }, h('header', { class: 'hero' }, text, guitar), body);
}

/** True for someone who has never used the app, on this browser or a synced one. */
export const isNew = (s = store.state) => !s.settings.onboarded && !Object.keys(s.days).length && !Object.values(s.lessons).some(settled);
