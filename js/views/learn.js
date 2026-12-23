// Learn: the course drawn down a guitar neck, and the library of outside lessons.
import { h, mount } from '../dom.js';
import { settled, store } from '../store.js';
import { page, tabView } from '../ui.js';
import { LESSON_ORDER, STAGES, plannedStage, weeksFor } from '../data/curriculum.js';
import { LESSONS, TRACKS, lessonById } from '../data/lessons/index.js';
import { libraryTab } from './library.js';

/** The checkpoints of a stage, and the button that opens the next one. */
export function checkpoints(stage, onChange) {
  const s = store.state;
  const key = (i) => `${stage.id}:${i}`;
  const ticked = stage.checks.filter((_, i) => s.checks[key(i)]).length;
  const next = STAGES.find((st) => st.id === stage.id + 1);
  return h('div', { class: 'stack' },
    h('div', { class: 'checks plain' }, stage.checks.map((text, i) => h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: Boolean(s.checks[key(i)]), onchange: (e) => { store.update((st) => { st.checks[key(i)] = e.target.checked; }); onChange(); } }),
      h('span', null, text)))),
    stage.id === s.stage && next && h('div', { class: 'row' }, h('button', {
      type: 'button', class: `btn${ticked === stage.checks.length ? ' primary' : ''}`,
      onclick: () => {
        if (ticked < stage.checks.length && !confirm('Some of these are not ticked yet. Move to the next stage anyway?')) return;
        store.update((st) => { st.stage = next.id; });
        onChange();
      },
    }, `Move on to ${next.name}`), h('span', { class: 'legend' }, `${ticked} of ${stage.checks.length} ticked`)));
}

function courseTab() {
  const root = h('div', { class: 'neck' });
  const paint = () => {
    const s = store.state;
    const stageNow = STAGES.find((stage) => stage.id === s.stage);
    const nextId = stageNow.lessons.find((id) => !settled(s.lessons[id])) ?? LESSON_ORDER.find((id) => !settled(s.lessons[id]));
    const plan = plannedStage(s.startedOn, s.settings.pace);
    mount(root, STAGES.map((stage) => {
      const done = stage.lessons.filter((id) => s.lessons[id]?.done).length;
      const current = stage.id === s.stage;
      return h('details', { class: `fret-stage${current ? ' current' : ''}`, open: current },
        h('summary', null,
          h('span', { class: 'inlay' }, stage.id),
          h('span', { class: 'stage-name' }, h('b', null, stage.name),
            h('small', null, `${done} of ${stage.lessons.length} lessons`, current ? ', you are here' : ` over about ${weeksFor(stage, s.settings.pace)} weeks`))),
        h('p', { class: 'measure' }, stage.goal),
        h('ol', { class: 'lesson-list' }, stage.lessons.map((id, i) => {
          const lesson = lessonById(id);
          const state = s.lessons[id]?.done ? 'done' : s.lessons[id]?.skipped ? 'skipped' : id === nextId ? 'next' : '';
          return h('li', { style: `--string: ${[4, 1, 3, 0, 2, 5][i % 6]}` }, h('a', { class: `lesson-row ${state}`, href: `#/learn/${id}` },
            h('span', { class: 'lesson-title' }, lesson.title),
            h('span', { class: 'legend' }, `${state === 'done' ? 'Done' : state === 'skipped' ? 'Skipped' : state === 'next' ? 'Up next' : TRACKS[lesson.track]}, ${lesson.minutes} min`)));
        })),
        h('div', { class: 'stage-checks stack' }, h('h3', null, 'Ready to move on when'), checkpoints(stage, paint),
          current && plan.stage.id > stage.id && h('p', { class: 'legend' }, 'The calendar thinks you should be further on. Ignore it: move when these are true.')));
    }));
  };
  paint();
  return root;
}

export function learnView({ query }) {
  const done = LESSONS.filter((lesson) => store.state.lessons[lesson.id]?.done).length;
  return page('Learn', done ? `${done} of ${LESSONS.length} lessons done. Everything is open, but each lesson leans on the one before.` : `${LESSONS.length} short lessons, from plugging in to playing your own solos.`,
    tabView([['course', 'Your course', courseTab], ['library', 'Free lessons elsewhere', libraryTab]], query));
}
