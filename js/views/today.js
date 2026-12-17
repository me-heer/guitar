// Today: what to practise now, with a timer for each block and the stage checkpoints.
import { h, mount, segmented } from '../dom.js';
import { onLeave } from '../lifecycle.js';
import { settled, skipLesson, store, streak } from '../store.js';
import { timer } from '../timer.js';
import { rich } from '../ui.js';
import { STAGES, plannedStage, routineMinutes, stageById, weeksFor } from '../data/curriculum.js';
import { TRACKS, lessonById } from '../data/lessons/index.js';

export function todayView() {
  const root = h('div', { class: 'stack-l' });

  const hero = () => {
    const s = store.state;
    const stage = stageById(s.stage);
    const day = store.today();
    const minutes = Math.floor(day.seconds / 60);
    const plan = plannedStage(s.startedOn, s.settings.pace);
    const run = streak();
    return h('header', { class: 'hero' },
      h('p', { class: 'eyebrow' }, new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })),
      h('h1', null, 'Today’s practice'),
      h('p', { class: 'lead' }, `Stage ${stage.id} of ${STAGES.length}: ${stage.name}. `, stage.goal),
      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, run), h('span', null, run === 1 ? 'day in a row' : 'days in a row')),
        h('div', { class: 'stat' }, h('b', { class: 'mono', id: 'today-min' }, minutes), h('span', null, `of ${s.settings.minutes} min today`)),
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, plan.week), h('span', null, `week of your ${s.settings.pace}-month plan`))),
      h('div', { class: 'bar', role: 'img', 'aria-label': `${minutes} of ${s.settings.minutes} minutes practised today` },
        h('i', { id: 'today-bar', style: `width: ${Math.min(100, (day.seconds / 60 / s.settings.minutes) * 100)}%` })));
  };

  const welcome = () => {
    const s = store.state;
    if (Object.keys(s.days).length || Object.keys(s.lessons).length) return null;
    return h('section', { class: 'card stack welcome' },
      h('h2', null, 'Welcome. Here is how this works.'),
      h('p', null, rich('Each day you get a short **routine** below: tune, one **lesson**, then a few practice blocks with a timer. Lessons explain one idea, have you try it on the guitar, and check you before moving on.')),
      h('p', null, rich('**First day? Just do lesson 1.** The blocks below are targets for this stage, not homework you already need to know. Add a block when its lesson makes sense.')),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#/learn/setup' }, 'Start lesson 1')));
  };

  const nextLesson = () => {
    const s = store.state;
    const stage = stageById(s.stage);
    const id = stage.lessons.find((lessonId) => !settled(s.lessons[lessonId]));
    const done = stage.lessons.filter((lessonId) => s.lessons[lessonId]?.done).length;
    if (!id) {
      return h('section', { class: 'card stack' },
        h('p', { class: 'eyebrow' }, `Lessons · ${done} of ${stage.lessons.length} done`),
        h('h2', null, done === stage.lessons.length ? 'All lessons in this stage are done' : 'No lessons left to do in this stage'),
        h('p', null, 'Keep the daily routine going until the checkpoints at the bottom are true, then move to the next stage.'),
        h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/learn' }, done === stage.lessons.length ? 'Review a lesson' : 'See skipped lessons')));
    }
    const lesson = lessonById(id);
    const started = (s.lessons[id]?.step ?? 0) > 0;
    return h('section', { class: 'card stack next-lesson' },
      h('p', { class: 'eyebrow' }, `Next lesson · ${done} of ${stage.lessons.length} done in this stage`),
      h('h2', null, lesson.title),
      h('p', { class: 'legend' }, `${TRACKS[lesson.track]} · about ${lesson.minutes} minutes · ${lesson.steps.length} steps`),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/learn/${id}` }, started ? 'Continue lesson' : 'Start lesson'),
        h('button', { type: 'button', class: 'btn', onclick: () => { skipLesson(id); paint(); } }, 'Skip this lesson')));
  };

  const routineBox = h('section', { class: 'card stack' });
  const paintRoutine = () => {
    const s = store.state;
    const stage = stageById(s.stage);
    const day = store.today();
    const blocks = routineMinutes(stage, s.settings.minutes);
    const running = timer.current;
    const allDone = blocks.every((b) => day.blocks[b.id]);
    mount(routineBox,
      h('div', { class: 'row between' },
        h('div', null, h('p', { class: 'eyebrow' }, 'Daily routine'), h('h2', null, `${s.settings.minutes} minutes, ${blocks.length} blocks`)),
        h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Minutes a day'),
          segmented([[15, '15'], [30, '30'], [45, '45'], [60, '60']], s.settings.minutes, (value) => {
            store.update((st) => { st.settings.minutes = Number(value); });
            paint();
          }, { label: 'Minutes a day' }))),
      h('ol', { class: 'routine' }, blocks.map((b) => {
        const done = Boolean(day.blocks[b.id]);
        const active = running && running.id === b.id && !running.done;
        return h('li', { class: `block${done ? ' done' : ''}${active ? ' active' : ''}` },
          h('label', { class: 'check block-head' },
            h('input', {
              type: 'checkbox', checked: done, 'aria-label': `${b.title} done`,
              onchange: (e) => { store.updateToday((d) => { d.blocks[b.id] = e.target.checked; }); paintRoutine(); },
            }),
            h('span', { class: 'block-title' }, b.title),
            h('span', { class: 'block-min mono' }, `${b.minutes} min`)),
          h('p', null, b.what),
          h('div', { class: 'row' },
            active
              ? h('button', { type: 'button', class: 'btn small stop', onclick: () => timer.stop() }, 'Stop timer')
              : h('button', { type: 'button', class: 'btn small', onclick: () => timer.start({ id: b.id, label: b.title, seconds: b.minutes * 60 }) }, `▶ ${b.minutes}-minute timer`),
            h('a', { class: 'btn small link', href: b.href }, b.label, ' →')));
      })),
      allDone
        ? h('p', { class: 'feedback good' }, h('strong', null, 'Routine complete for today. '), 'Anything more is a bonus: play something just for fun.')
        : h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn small', onclick: () => timer.start({ label: 'Free practice', seconds: 0 }) }, 'Start a free stopwatch'),
          h('span', { class: 'legend' }, 'Timers add to today’s minutes.')));
  };

  const checkpoints = () => {
    const s = store.state;
    const stage = stageById(s.stage);
    const key = (i) => `${stage.id}:${i}`;
    const ticked = stage.checks.filter((_, i) => s.checks[key(i)]).length;
    const next = STAGES.find((st) => st.id === stage.id + 1);
    const plan = plannedStage(s.startedOn, s.settings.pace);
    return h('section', { class: 'card stack' },
      h('p', { class: 'eyebrow' }, `Stage ${stage.id} checkpoints · about ${weeksFor(stage, s.settings.pace)} weeks`),
      h('h2', null, 'Ready to move on?'),
      h('p', null, 'Tick these honestly. When they are all true, start the next stage. If the calendar runs ahead of you, ignore the calendar.'),
      h('div', { class: 'checks plain' }, stage.checks.map((text, i) => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: Boolean(s.checks[key(i)]), onchange: (e) => { store.update((st) => { st.checks[key(i)] = e.target.checked; }); paint(); } }),
        h('span', null, text)))),
      plan.stage.id > stage.id && h('p', { class: 'legend' }, `At a ${s.settings.pace}-month pace the calendar would be at stage ${plan.stage.id} by now. You can change the pace in Progress.`),
      next
        ? h('div', { class: 'row' }, h('button', {
          type: 'button', class: `btn${ticked === stage.checks.length ? ' primary' : ''}`,
          onclick: () => {
            if (ticked < stage.checks.length && !confirm('Some checkpoints are not ticked yet. Move to the next stage anyway?')) return;
            store.update((st) => { st.stage = next.id; });
            paint();
            window.scrollTo(0, 0);
          },
        }, `Start stage ${next.id}: ${next.name}`), h('span', { class: 'legend' }, `${ticked} of ${stage.checks.length} ticked`))
        : h('p', { class: 'legend' }, `${ticked} of ${stage.checks.length} ticked. This is the last stage: from here you set your own goals.`));
  };

  function paint() {
    paintRoutine();
    mount(root, hero(), welcome(), nextLesson(), routineBox, checkpoints());
  }

  let signature = '';
  onLeave(timer.on((current) => {
    const now = `${current?.id}|${current?.done}|${Boolean(current)}`;
    if (now !== signature) { signature = now; paintRoutine(); }
  }));
  onLeave(store.on(() => {
    const day = store.today();
    const min = root.querySelector('#today-min');
    const bar = root.querySelector('#today-bar');
    if (min) min.textContent = Math.floor(day.seconds / 60);
    if (bar) bar.style.width = `${Math.min(100, (day.seconds / 60 / store.state.settings.minutes) * 100)}%`;
  }));

  paint();
  return root;
}
