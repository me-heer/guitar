// App shell: navigation, the hash router and the floating practice-timer bar.
import { h, mount, fmtTime } from './dom.js';
import { setVolume, silence, unlockOnFirstTap } from './audio.js';
import { flushLeave } from './lifecycle.js';
import { store, streak } from './store.js';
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
import { todayView } from './views/today.js';

const dot = (cx, cy, r = 1.9) => h('circle', { cx, cy, r, class: 'fill' });
const path = (d) => h('path', { d });
const ICONS = {
  today: () => [path('M4 7h16v13H4zM4 11h16M8 4v4M16 4v4')],
  learn: () => [path('M6 4h12v16H6zM9 8h6M9 12h6')],
  fretboard: () => [path('M3 7h18v10H3zM9 7v10M15 7v10'), dot(6, 12), dot(12, 12)],
  chords: () => [path('M6 5v15M12 5v15M18 5v15M6 5h12M6 10h12M6 15h12'), dot(12, 7.5), dot(6, 12.5)],
  rhythm: () => [path('M9 3h6l4 18H5zM12 15l5-9')],
  drills: () => [h('circle', { cx: 12, cy: 12, r: 8.5 }), h('circle', { cx: 12, cy: 12, r: 4.5 }), dot(12, 12, 1.4)],
  gear: () => [h('circle', { cx: 12, cy: 12, r: 8 }), path('M12 12l4-5')],
  progress: () => [path('M5 20v-7M12 20V5M19 20v-10')],
};
const icon = (name) => h('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, ICONS[name]());

const NAV = [
  { id: '', icon: 'today', label: 'Today', view: todayView },
  { id: 'learn', icon: 'learn', label: 'Learn', view: (r) => (r.parts[1] ? lessonView(r) : learnView(r)) },
  { id: 'fretboard', icon: 'fretboard', label: 'Fretboard', view: fretboardView },
  { id: 'chords', icon: 'chords', label: 'Chords', view: chordsView },
  { id: 'rhythm', icon: 'rhythm', label: 'Rhythm', view: rhythmView },
  { id: 'drills', icon: 'drills', label: 'Drills', view: drillsView },
  { id: 'gear', icon: 'gear', label: 'Gear', view: gearView, secondary: true },
  { id: 'progress', icon: 'progress', label: 'Progress', view: progressView, secondary: true },
];

const links = NAV.map((item) => h('a', { href: `#/${item.id}`, class: item.secondary ? 'secondary' : '', 'data-id': item.id }, icon(item.icon), h('span', null, item.label)));
const streakChip = h('span', { class: 'chip-stat' });
const minuteChip = h('span', { class: 'chip-stat' });
const view = h('main', { id: 'view', tabindex: -1 });
const timerBar = h('aside', { class: 'timerbar', hidden: true, 'aria-live': 'off' });

mount(document.getElementById('app'),
  h('div', { class: 'side' },
    h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true' }), h('span', null, 'Guitar Coach')),
    h('div', { class: 'side-stats' }, streakChip, minuteChip),
    h('nav', { class: 'nav', 'aria-label': 'Main' }, links),
    h('div', { class: 'side-extra' }, NAV.filter((n) => n.secondary).map((n) => h('a', { href: `#/${n.id}`, 'data-id': n.id }, n.label)))),
  view, timerBar);

function paintStats() {
  const run = streak();
  streakChip.textContent = `${run} ${run === 1 ? 'day' : 'days'} in a row`;
  minuteChip.textContent = `${Math.floor(store.today().seconds / 60)} / ${store.state.settings.minutes} min today`;
}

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
  flushLeave();
  silence();
  const current = route();
  const item = NAV.find((n) => n.id === (current.parts[0] ?? ''));
  for (const link of document.querySelectorAll('[data-id]')) link.setAttribute('aria-current', link.dataset.id === (item?.id ?? null) ? 'page' : 'false');
  try {
    mount(view, item ? item.view(current) : h('div', { class: 'stack' }, h('h1', null, 'Page not found'), h('a', { class: 'btn', href: '#/' }, 'Go to today')));
  } catch (error) {
    console.error(error);
    mount(view, h('div', { class: 'stack' }, h('h1', null, 'Something went wrong on this screen'), h('p', { class: 'feedback bad' }, String(error?.message ?? error)), h('a', { class: 'btn', href: '#/' }, 'Go to today')));
  }
  document.title = `${item?.label ?? 'Guitar Coach'} · Guitar Coach`;
  window.scrollTo(0, 0);
}

setVolume(store.state.settings.volume);
unlockOnFirstTap();
store.on(paintStats);
timer.on(paintTimer);
window.addEventListener('hashchange', render);
paintStats();
render();
sync.resume();
