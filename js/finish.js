// The app wears your guitar's finish. css/app.css defines the colours; this picks which set is on.
import { h } from './dom.js';
import { store } from './store.js';

export const FINISHES = [
  ['surf', 'Surf green'], ['blue', 'Dark blue'], ['red', 'Red metallic'],
  ['sunburst', 'Sunburst'], ['white', 'Vintage white'], ['black', 'Black'],
];

const dark = matchMedia('(prefers-color-scheme: dark)');

function apply() {
  const { finish = 'surf', theme = 'auto' } = store.state.settings;
  document.documentElement.dataset.finish = finish;
  document.documentElement.dataset.theme = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme;
  const lacquer = getComputedStyle(document.documentElement).getPropertyValue('--lacquer').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', lacquer);
}

export function wearFinish() {
  apply();
  store.on(apply);
  dark.addEventListener('change', apply);
}

/** Swatches that repaint the guitar, and the app with it. */
export function finishPicker() {
  const buttons = FINISHES.map(([id, name]) => h('button', {
    type: 'button', class: 'swatch', 'data-finish': id, title: name, 'aria-label': `${name} finish`,
    onclick: () => { store.update((s) => { s.settings.finish = id; }); paint(); },
  }));
  const paint = () => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.finish === (store.state.settings.finish ?? 'surf'))); };
  paint();
  return h('div', { class: 'swatches', role: 'group', 'aria-label': 'Guitar finish' }, buttons);
}
