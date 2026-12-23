// First visit: four short questions around a guitar you can already strum, then straight into playing.
import { h, mount, segmented } from '../dom.js';
import { finishPicker } from '../finish.js';
import { heroGuitar } from '../guitar.js';
import { LENGTHS } from '../plan.js';
import { reminderControl } from '../reminder.js';
import { store } from '../store.js';

const STARTS = [
  [1, 'I have never played', 'Tuning, holding it, first sounds.'],
  [2, 'I know a chord or two', 'More open chords and quicker changes.'],
  [3, 'I can strum a few songs', 'Better rhythm, F, and your first lead lines.'],
  [5, 'I play barre chords or solos', 'Keys, the whole neck, improvising.'],
];

export function welcomeView() {
  const guitar = heroGuitar();
  const text = h('div', { class: 'hero-text' });
  let step = 0;
  const go = (to) => { step = to; paint(); };
  const nav = (label = 'Next') => h('div', { class: 'row' },
    step > 0 && h('button', { type: 'button', class: 'btn big glass', onclick: () => go(step - 1) }, 'Back'),
    h('button', { type: 'button', class: 'btn primary big', onclick: () => go(step + 1) }, label));

  const leave = (hash) => {
    store.update((s) => { s.settings.onboarded = true; });
    location.hash = hash;
  };

  const SCREENS = [
    () => [h('h1', null, 'Play guitar every day.'),
      h('p', { class: 'lead' }, 'A plan for each day, a band to play it with, and lessons that go one small step at a time. Go on, press and drag across the strings.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary big', onclick: () => go(1) }, 'Set it up for me'),
        h('a', { class: 'btn big glass', href: '#/settings' }, 'I use this on another device'))],
    () => [h('h1', null, 'Which one looks like yours?'),
      h('p', { class: 'lead' }, 'The whole app takes its colour from your guitar.'), finishPicker(), nav()],
    () => [h('h1', null, 'Where are you starting from?'),
      h('div', { class: 'starts' }, STARTS.map(([stage, name, what]) => h('button', {
        type: 'button', class: 'start', 'aria-pressed': String(store.state.stage === stage),
        onclick: () => { store.update((s) => { s.stage = stage; }); go(3); },
      }, h('b', null, name), h('span', null, what)))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn big glass', onclick: () => go(1) }, 'Back'))],
    () => [h('h1', null, 'Small and often wins.'),
      h('div', { class: 'plan-pick' },
        h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Minutes a day'),
          segmented(LENGTHS.map((n) => [n, String(n)]), store.state.settings.minutes, (v) => store.update((s) => { s.settings.minutes = Number(v); }), { label: 'Minutes a day' })),
        h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Days a week'),
          segmented([3, 4, 5, 6, 7].map((n) => [n, String(n)]), store.state.settings.days ?? 4, (v) => store.update((s) => { s.settings.days = Number(v); }), { label: 'Days a week' })),
        reminderControl()),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn big glass', onclick: () => go(2) }, 'Back'),
        h('button', { type: 'button', class: 'btn primary big', onclick: () => leave('#/session') }, store.state.stage === 1 ? 'Play my first notes' : 'Start my first session'),
        h('button', { type: 'button', class: 'btn big glass', onclick: () => { leave('#/'); window.dispatchEvent(new HashChangeEvent('hashchange')); } }, 'Look around first'))],
  ];

  function paint() {
    mount(text, SCREENS[step]());
    if (step) guitar.strum({ sound: false, size: 4 });
  }
  paint();
  setTimeout(() => guitar.isConnected && guitar.strum({ sound: false }), 600);
  return h('div', { class: 'home welcome' }, h('header', { class: 'hero' }, text, guitar));
}
