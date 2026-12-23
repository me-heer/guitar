// Shared page furniture: rich text, routing helpers, tabs.
import { h, mount, segmented } from './dom.js';
import { silence } from './audio.js';
import { flushLeave } from './lifecycle.js';

/** "**bold** and _italic_" → DOM nodes. */
export function rich(text) {
  return String(text).split(/(\*\*[^*]+\*\*|_[^_]+_)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return h('strong', null, part.slice(2, -2));
    if (part.length > 2 && part.startsWith('_') && part.endsWith('_')) return h('em', null, part.slice(1, -1));
    return part;
  });
}

export const paras = (texts = []) => texts.map((text) => h('p', null, rich(text)));

/** The current address: "#/chords?tab=changes" → { parts: ["chords"], query }. */
export function route() {
  const [path, qs = ''] = location.hash.replace(/^#\/?/, '').split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
}

/** Rewrite the query part of the address without re-rendering, so a screen can be bookmarked. */
export function setQuery(params) {
  const { parts } = route();
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
  history.replaceState(null, '', `#/${parts.join('/')}${qs ? `?${qs}` : ''}`);
}

export const page = (title, lead, ...children) => h('div', { class: 'stack-l' },
  h('header', { class: 'page-head' }, h('h1', null, title), lead && h('p', { class: 'lead' }, lead)), children);

export const card = (...children) => h('section', { class: 'card stack' }, children);

/**
 * Tabs inside a screen. `items` is [[id, label, render(query)], …].
 * Switching tabs stops anything that is playing.
 */
export function tabView(items, query) {
  const ids = items.map(([id]) => id);
  const current = ids.includes(query.get('tab')) ? query.get('tab') : ids[0];
  const body = h('div', { class: 'stack' });
  const show = (id, q) => mount(body, items.find(([itemId]) => itemId === id)[2](q));
  const bar = segmented(items.map(([id, label]) => [id, label]), current, (id) => {
    flushLeave();
    silence();
    setQuery({ tab: id });
    show(id, new URLSearchParams());
  }, { label: 'Sections', cls: 'tabs' });
  show(current, query);
  // A phone may not fit every tab: start with the open one in sight.
  requestAnimationFrame(() => { bar.scrollLeft = bar.querySelector('[aria-pressed="true"]').offsetLeft - bar.offsetLeft - 40; });
  return h('div', { class: 'stack' }, bar, body);
}
