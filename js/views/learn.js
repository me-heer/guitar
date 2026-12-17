// Learn: every lesson, grouped by stage.
import { h } from '../dom.js';
import { settled, store } from '../store.js';
import { page } from '../ui.js';
import { LESSON_ORDER, STAGES, TOTAL_WEEKS, weeksFor } from '../data/curriculum.js';
import { LESSONS, TRACKS, lessonById } from '../data/lessons/index.js';

export function learnView() {
  const s = store.state;
  const nextId = LESSON_ORDER.find((id) => !settled(s.lessons[id]));
  const doneCount = LESSONS.filter((lesson) => s.lessons[lesson.id]?.done).length;

  return page('Lessons', `${LESSONS.length} short lessons in ${STAGES.length} stages, about ${TOTAL_WEEKS} weeks at the standard pace. ${doneCount} done. Every lesson is open, but they build on each other, so the order matters.`,
    STAGES.map((stage) => {
      const done = stage.lessons.filter((id) => s.lessons[id]?.done).length;
      return h('details', { class: 'card stage', open: stage.id === s.stage },
        h('summary', null,
          h('span', { class: 'stage-num mono' }, stage.id),
          h('span', { class: 'stage-name' }, h('b', null, stage.name),
            h('small', null, `about ${weeksFor(stage, s.settings.pace)} weeks · ${done} of ${stage.lessons.length} lessons done${stage.id === s.stage ? ' · your stage' : ''}`))),
        h('p', null, stage.goal),
        h('ol', { class: 'lesson-list' }, stage.lessons.map((id) => {
          const lesson = lessonById(id);
          const state = s.lessons[id]?.done ? 'done' : s.lessons[id]?.skipped ? 'skipped' : id === nextId ? 'next' : '';
          return h('li', null, h('a', { class: `lesson-row ${state}`, href: `#/learn/${id}` },
            h('span', { class: 'tick', 'aria-hidden': 'true' }, state === 'done' ? '✓' : state === 'skipped' ? '–' : ''),
            h('span', { class: 'lesson-title' }, lesson.title, state === 'next' && h('em', null, ' · up next'), state === 'skipped' && h('small', { class: 'legend' }, ' · skipped')),
            h('span', { class: 'legend' }, `${TRACKS[lesson.track]} · ${lesson.minutes} min`)));
        })));
    }));
}
