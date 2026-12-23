// App shell: navigation, the hash router and the floating practice-timer bar.
import { h, mount, fmtTime } from './dom.js';
import { setVolume, silence, unlockOnFirstTap } from './audio.js';
import { wearFinish } from './finish.js';
import { flushPage } from './lifecycle.js';
import { store } from './store.js';
import { sync } from './sync.js';
import { timer } from './timer.js';
import { route } from './ui.js';
import { chordsView } from './views/chords.js';
import { drillsView } from './views/drills.js';
import { fretboardView } from './views/explorer.js';
import { gearView } from './views/gear.js';
import { learnView } from './views/learn.js';
import { lessonView } from './views/lesson.js';
import { progressView } from './views/progress.js';
import { rhythmView } from './views/rhythm.js';
import { sessionView } from './views/session.js';
import { settingsView } from './views/settings.js';
import { jamView, riffView, songsView } from './views/songs.js';
import { isNew, todayView } from './views/today.js';
import { TOOL_SCREENS, toolsView } from './views/tools.js';
import { welcomeView } from './views/welcome.js';

const icon = (d) => h('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d }));
const ICONS = {
  today: 'M8 5.5v13l11-6.5z',
  learn: 'M8 3v18M16 3v18M8 8h8M8 13.5h8M8 19h8',
  songs: 'M9 18V6l10-2v12M9 18a2.7 2.7 0 1 1-5.4 0A2.7 2.7 0 0 1 9 18zM19 16a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0z',
  tools: 'M6 4v16M12 4v16M18 4v16M4 9h4M10 15h4M16 8h4',
  progress: 'M4 19l5-6 4 3 7-10',
  tuner: 'M12 21v-7M8 3v6a4 4 0 0 0 8 0V3',
  settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8',
};

/** Screens by the first part of the address. `nav` is the main section it lights up. */
const SCREENS = {
  '': { label: 'Today', nav: 'today', view: (r) => (isNew() ? welcomeView(r) : todayView(r)) },
  session: { label: 'Practice', nav: 'today', view: sessionView },
  learn: { label: 'Learn', nav: 'learn', view: (r) => (r.parts[1] ? lessonView(r) : learnView(r)) },
  songs: { label: 'Songs', nav: 'songs', view: songsView },
  jam: { label: 'Jam', nav: 'songs', view: jamView },
  riffs: { label: 'Riffs', nav: 'songs', view: riffView },
  tools: { label: 'Tools', nav: 'tools', view: toolsView },
  fretboard: { label: 'Fretboard', nav: 'tools', view: fretboardView },
  chords: { label: 'Chords', nav: 'tools', view: chordsView },
  rhythm: { label: 'Rhythm', nav: 'tools', view: rhythmView },
  drills: { label: 'Drills', nav: 'tools', view: drillsView },
  gear: { label: 'Gear', nav: 'tools', view: gearView },
  // Sync and transfer links made before Settings had its own page point at Progress.
  progress: { label: 'Progress', nav: 'progress', view: (r) => (r.query.has('sync') || r.query.has('import') ? settingsView(r) : progressView(r)) },
  settings: { label: 'Settings', nav: 'settings', view: settingsView },
};

const NAV = [['today', '#/', 'Today'], ['learn', '#/learn', 'Learn'], ['songs', '#/songs', 'Songs'], ['tools', '#/tools', 'Tools'], ['progress', '#/progress', 'Progress']];
const link = (id, href, label, cls = '') => h('a', { href, class: cls, 'data-nav': id, title: label }, icon(ICONS[id]), h('span', null, label));
const view = h('main', { id: 'view', tabindex: -1 });
const timerBar = h('aside', { class: 'timerbar', hidden: true, 'aria-live': 'off' });

mount(document.getElementById('app'),
  h('header', { class: 'topbar' },
    h('a', { class: 'brand', href: '#/' }, 'Guitar Coach'),
    h('nav', { class: 'nav', 'aria-label': 'Main' }, NAV.map(([id, href, label]) => link(id, href, label))),
    h('div', { class: 'topbar-side' }, link('tuner', '#/gear?tab=tuner', 'Tuner'), link('settings', '#/settings', 'Settings', 'icon-only'))),
  view, timerBar);

function paintTimer(current) {
  timerBar.hidden = !current;
  document.body.classList.toggle('has-timer', Boolean(current));
  if (!current) return;
  const time = current.total ? fmtTime(current.total - current.elapsed) : fmtTime(current.elapsed);
  mount(timerBar,
    h('div', { class: 'timer-text' }, h('b', { class: 'mono' }, current.done ? 'Done' : time), h('span', null, current.label)),
    current.total > 0 && h('span', { class: 'bar small' }, h('i', { style: `width: ${Math.min(100, (current.elapsed / current.total) * 100)}%` })),
    h('div', { class: 'row' },
      !current.done && h('button', { type: 'button', class: 'btn small', onclick: () => timer.toggle() }, current.running ? 'Pause' : 'Resume'),
      h('button', { type: 'button', class: 'btn small', onclick: () => timer.stop() }, current.done ? 'Close' : 'End')));
}

function render() {
  flushPage();
  silence();
  const current = route();
  const id = current.parts[0] ?? '';
  const screen = SCREENS[id];
  for (const a of document.querySelectorAll('[data-nav]')) a.setAttribute('aria-current', a.dataset.nav === screen?.nav ? 'page' : 'false');
  document.body.classList.toggle('at-home', id === '');
  try {
    mount(view, screen && TOOL_SCREENS.has(id) && id !== 'tools' && h('a', { class: 'back', href: '#/tools' }, '← Tools'),
      screen ? screen.view(current) : h('div', { class: 'stack' }, h('h1', null, 'There is nothing at this address'), h('a', { class: 'btn', href: '#/' }, 'Go to today')));
  } catch (error) {
    console.error(error);
    mount(view, h('div', { class: 'stack' }, h('h1', null, 'This screen would not open'), h('p', { class: 'feedback bad' }, String(error?.message ?? error)), h('a', { class: 'btn', href: '#/' }, 'Go to today')));
  }
  document.title = `${screen?.label ?? 'Not found'} · Guitar Coach`;
  window.scrollTo(0, 0);
}

wearFinish();
setVolume(store.state.settings.volume);
unlockOnFirstTap();
timer.on(paintTimer);
window.addEventListener('hashchange', render);
render();
sync.resume();

// Works offline once opened, and can be installed. Not on localhost, where a cache gets in the way of editing.
if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') navigator.serviceWorker.register('sw.js');
