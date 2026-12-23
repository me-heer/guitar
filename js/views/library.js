// Free lessons by other teachers, sorted by skill.
import { h } from '../dom.js';
import { store } from '../store.js';
import { LIBRARY } from '../data/library.js';

const KIND = { video: 'Video', lesson: 'Lesson', interactive: 'Interactive', reference: 'Handbook', course: 'Course' };

export const resourceList = (items) => h('ul', { class: 'resources' }, items.map((item) => h('li', null,
  h('a', { href: item.url, target: '_blank', rel: 'noopener' }, h('b', null, item.title), h('span', { class: 'legend' }, `${KIND[item.kind]} by ${item.teacher}`)),
  h('p', null, item.why))));

export function libraryTab() {
  const { stage } = store.state;
  // What fits your stage first, keeping the order inside each half.
  const groups = [...LIBRARY.filter((g) => g.from <= stage), ...LIBRARY.filter((g) => g.from > stage)];
  return h('div', { class: 'stack-l' },
    h('p', { class: 'measure' }, 'Free lessons from teachers worth your time. Each one also shows up beside the lesson it helps with. Links open in a new tab.'),
    groups.map((group) => h('section', { class: 'library-group' },
      h('div', null, h('h2', null, group.name), group.from > stage && h('p', { class: 'legend' }, `From stage ${group.from}`)),
      resourceList(group.items))));
}
