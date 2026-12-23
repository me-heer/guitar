// The practice session: every step opens its own tool right here, so there is nothing to go and find.
import { AMP_PRESETS } from '../amp.js';
import { chime, silence } from '../audio.js';
import { fmtTime, h, mount } from '../dom.js';
import { feelBar } from '../feel.js';
import { stringBed } from '../guitar.js';
import { board, m, notesBoard } from '../kit.js';
import { flushLeave, onPageLeave } from '../lifecycle.js';
import { metronomePanel } from '../metronome.js';
import { micAvailable } from '../mic.js';
import { dayNumber, nextStep, sessionSteps } from '../plan.js';
import { songPlayer } from '../songPlayer.js';
import { dayKey, daysInWeek, practised, settled, store } from '../store.js';
import { fingerPlayer, strumPlayer, tabPlayer } from '../tab.js';
import { recorder } from '../takes.js';
import { timer } from '../timer.js';
import { tuner } from '../tuner.js';
import { NATURALS } from '../theory.js';
import { stageById } from '../data/curriculum.js';
import { lessonById } from '../data/lessons/index.js';
import { resourcesFor } from '../data/library.js';
import { reached } from '../data/milestones.js';
import { FINGER_PATTERNS, PROGRESSIONS, exercise, strumPattern } from '../data/rhythm.js';
import { changesTab, movableTab } from './chords.js';
import { DRILLS, runDrill } from './drills.js';
import { scalesTab } from './explorer.js';
import { lessonView } from './lesson.js';
import { suggestedSongs } from './songs.js';

// The amp sound and the outside lesson that go with a block, by block id.
const AMP_FOR = { riffs: 'crunch', blues: 'edge', improv: 'lead', shapes: 'lead', modes: 'lead' };
const LESSON_FOR = {
  tune: 'setup', warm: 'alt-picking', chords: 'changes', rhythm: 'faithful', picking: 'pent1', riffs: 'power', blues: 'blues', barre: 'barre-e',
  shapes: 'five-shapes', improv: 'pent1', ear: 'intervals', theory: 'keys', groove: 'beat', scale: 'steps', songs: 'songs',
};

const isFirst = (s) => s.stage === 1 && !Object.values(s.days).some(practised) && !Object.values(s.lessons).some((l) => settled(l));

/** Today's steps for the current stage and chosen minutes. */
export function todaysSteps(s = store.state) {
  const blocks = store.today().blocks;
  // The first session keeps its shape until it is finished, even once part of it counts as practice.
  const first = isFirst(s) || Boolean(blocks.groove && !blocks.lesson && s.stage === 1);
  return sessionSteps(stageById(s.stage), s.settings.minutes, { day: dayNumber(new Date()), first });
}

export const lessonForToday = () => stageById(store.state.stage).lessons.find((id) => !settled(store.state.lessons[id]));

/** The tool for a step, worked out from the address its routine block points to. */
function toolFor(step, { done }) {
  const [path, qs = ''] = step.href.replace('#/', '').split('?');
  const [screen, item] = path.split('/');
  const query = new URLSearchParams(qs);
  const tab = query.get('tab');
  const today = dayNumber(new Date());

  if (screen === 'gear') return tuner({ onTuned: () => done('All six in tune.') });
  if (screen === 'learn') {
    // The stage 1 fretboard block points at a lesson: use its picture until the lesson is done, then drill it.
    if (item) return settled(store.state.lessons[item]) ? runDrill(DRILLS.find((d) => d.id === 'find'), { embedded: true })
      : h('div', { class: 'stack' }, board({ from: 0, to: 4, marks: [m(6, 0, 'E'), m(5, 0, 'A'), m(4, 0, 'D'), m(3, 0, 'G'), m(2, 0, 'B'), m(1, 0, 'E')] }), notesBoard(NATURALS, { strings: [6] }));
    const finished = stageById(store.state.stage).lessons;
    return lessonView({ parts: ['learn', lessonForToday() ?? finished[today % finished.length]] }, { onDone: () => done('Lesson complete.') });
  }
  if (screen === 'rhythm') {
    if (tab === 'picking') return tabPlayer(exercise(query.get('ex')));
    if (tab === 'finger') return fingerPlayer({ pattern: FINGER_PATTERNS[today % 3], progression: 'am-c-g-em' });
    if (tab === 'strum') {
      const pattern = strumPattern(query.get('pattern'));
      return strumPlayer({ pattern, progression: PROGRESSIONS.some((p) => p.id === query.get('prog')) ? query.get('prog') : 'em-am', bpm: pattern.stepsPerBeat === 4 ? 56 : 66, band: true });
    }
    return step.id === 'songs' ? songPlayer(suggestedSongs(1)[0]) : metronomePanel();
  }
  if (screen === 'chords') return tab === 'movable' ? movableTab(query) : changesTab(query);
  if (screen === 'fretboard') return scalesTab(query);
  if (screen === 'drills') {
    const usable = DRILLS.filter((d) => !d.needsMic || micAvailable());
    return runDrill(DRILLS.find((d) => d.id === item) ?? usable[today % usable.length], { embedded: true });
  }
  return metronomePanel();
}

/** Keep the screen on while practising, where the browser allows it. */
function stayAwake() {
  let lock = null;
  const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { lock = l; }, () => {}); };
  ask();
  document.addEventListener('visibilitychange', ask);
  onPageLeave(() => { document.removeEventListener('visibilitychange', ask); lock?.release(); });
}

export function sessionView({ query }) {
  const steps = todaysSteps();
  const before = new Set(reached(store.state).map((x) => x.id));
  const asked = steps.findIndex((s) => s.id === query.get('step'));
  let index = asked >= 0 ? asked : nextStep(steps, store.today().blocks);
  let rang = false;
  const tempos = []; // what the "how did that feel" answers changed

  document.body.classList.add('in-session');
  onPageLeave(() => { document.body.classList.remove('in-session'); timer.stop(); });
  stayAwake();

  const track = h('ol', { class: 'session-track' });
  const clock = h('div', { class: 'session-clock' });
  const pause = h('button', { type: 'button', class: 'btn quiet', onclick: () => timer.toggle() }, 'Pause');
  const main = h('div', { class: 'session-main' });
  const foot = h('div', { class: 'session-foot' });
  const root = h('div', { class: 'session' },
    h('header', { class: 'session-head' },
      h('a', { class: 'btn quiet', href: '#/' }, 'Leave'), track, h('div', { class: 'row session-time' }, clock, pause)),
    main, foot);

  const paintClock = (current) => {
    if (!current || !steps[index]) return;
    const left = steps[index].minutes * 60 - current.elapsed;
    clock.textContent = left >= 0 ? fmtTime(left) : `+${fmtTime(-left)}`;
    clock.classList.toggle('over', left < 0);
    pause.textContent = current.running ? 'Pause' : 'Resume';
    root.classList.toggle('paused', !current.running);
    if (left <= 0 && !rang) { rang = true; chime(); foot.querySelector('.next')?.classList.add('ready'); }
  };
  onPageLeave(timer.on(paintClock));

  const paintTrack = () => mount(track, steps.map((step, i) => h('li', { class: i < index ? 'done' : i === index ? 'now' : '' },
    h('button', { type: 'button', title: step.title, 'aria-label': `Step ${i + 1}: ${step.title}`, 'aria-current': i === index ? 'step' : null, onclick: () => go(i) }))));

  const markDone = () => store.updateToday((day) => { day.blocks[steps[index].id] = true; });

  function go(to) {
    flushLeave();
    silence();
    index = to;
    rang = false;
    if (index >= steps.length) { finish(); return; }
    const step = steps[index];
    paintTrack();

    const note = h('p', { class: 'session-note', 'aria-live': 'polite' });
    // A tool that knows it is finished says so, and points at Next.
    const done = (text) => { note.textContent = text; foot.querySelector('.next')?.classList.add('ready'); };
    const tool = toolFor(step, { done });
    const lesson = step.id === 'lesson' && lessonById(lessonForToday());
    const amp = AMP_PRESETS.find((p) => p.id === (AMP_FOR[step.id] ?? 'clean'));
    const [video] = resourcesFor(lesson ? lesson.id : LESSON_FOR[step.id] ?? '');

    mount(main,
      h('div', { class: 'session-brief' },
        h('h1', null, lesson ? lesson.title : step.title),
        h('p', { class: 'session-what' }, lesson ? 'Read a little, try it, then tick what is true.' : step.what),
        note,
        h('div', { class: 'session-help' },
          !lesson && step.id !== 'tune' && h('p', null, h('b', null, 'Amp: '), `${amp.voice}, gain about ${amp.gain}. ${amp.pickup}.`),
          video && h('p', null, h('b', null, 'Stuck? '), h('a', { href: video.url, target: '_blank', rel: 'noopener', onclick: () => { silence(); if (timer.current?.running) timer.toggle(); } }, `Watch ${video.teacher}: ${video.title}`)))),
      h('div', { class: 'session-tool' }, tool));
    paintFoot(tool.tempo);
    timer.start({ id: null, label: step.title, seconds: 0 });
    window.scrollTo(0, 0);
  }

  function paintFoot(tempo) {
    const last = index === steps.length - 1;
    const next = h('button', {
      type: 'button', class: 'btn primary big next',
      onclick: () => {
        markDone();
        if (!tempo) { go(index + 1); return; }
        silence();
        flushLeave();
        const { title } = steps[index];
        mount(foot, feelBar(tempo, (bpm) => { tempos.push([title, bpm]); go(index + 1); }));
        foot.querySelector('[data-feel="right"]').focus({ preventScroll: true });
      },
    }, last ? 'Finish' : `Next: ${steps[index + 1].title}`);
    mount(foot,
      index > 0 ? h('button', { type: 'button', class: 'btn quiet', onclick: () => go(index - 1) }, 'Back') : h('span'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn quiet', onclick: () => go(index + 1) }, last ? 'Skip and finish' : 'Skip'), next));
  }

  function finish() {
    timer.stop();
    root.classList.add('finished');
    const s = store.state;
    const minutes = Math.round(store.today().seconds / 60);
    const goal = s.settings.days ?? 4;
    const week = daysInWeek();
    const fresh = reached(s).filter((x) => !before.has(x.id));
    const [song] = suggestedSongs(1);
    const bed = stringBed({ midis: [40, 47, 52, 56, 59, 64], gap: 60 });
    const line = h('input', { type: 'text', maxlength: 140, value: s.notes?.[dayKey()] ?? '', placeholder: 'The change to Am is nearly there', 'aria-label': 'A note for next time',
      onchange: (e) => store.update((st) => { (st.notes ||= {})[dayKey()] = e.target.value.trim(); }) });
    mount(root, bed, h('div', { class: 'finish' },
      h('h1', null, minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} with your guitar.` : 'That is practice for today.'),
      h('p', { class: 'lead' }, week >= goal ? `${week} days this week. That is your goal met.` : `${week} of ${goal} days this week.`),
      fresh.length > 0 && h('ul', { class: 'finish-new' }, fresh.map((x) => h('li', null, h('b', null, x.name), ` ${x.what}`))),
      tempos.length > 0 && h('p', null, 'Next time: ', tempos.map(([title, bpm]) => `${title} at ${bpm} BPM`).join(', '), '.'),
      h('div', { class: 'finish-panel stack' },
        h('label', { class: 'stack-s' }, h('b', null, 'A note for next time'), line),
        h('div', { class: 'stack-s' }, h('b', null, 'Keep a take of today'), recorder('End of practice'))),
      h('div', { class: 'row' }, h('a', { class: 'btn primary big', href: `#/songs/${song.id}` }, `Play ${song.title}`), h('a', { class: 'btn big', href: '#/' }, 'Done'))));
    setTimeout(() => bed.strum(), 350);
    window.scrollTo(0, 0);
  }

  // Hands are on the guitar, so the big moves have a key each.
  const onKey = (event) => {
    if (event.target.closest('input, select, textarea, button, a, summary')) return;
    if (event.key === ' ') { event.preventDefault(); main.querySelector('[data-play]')?.click(); }
    if (event.key === 'ArrowRight') foot.querySelector('.next')?.click();
    if (event.key === 'ArrowLeft' && index > 0 && index < steps.length) go(index - 1);
  };
  document.addEventListener('keydown', onKey);
  onPageLeave(() => document.removeEventListener('keydown', onKey));

  // Built before it is on the page, so the tools inside can measure themselves once it is.
  queueMicrotask(() => go(index));
  return root;
}
