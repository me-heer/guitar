// The lesson player: one step at a time. Explain, try, check, move on.
import { h, mount } from '../dom.js';
import { silence } from '../audio.js';
import { fretboard } from '../fretboard.js';
import { flushLeave } from '../lifecycle.js';
import { tapNeed, tapTargets } from '../lessonLogic.js';
import { dayKey, settled, skipLesson, store } from '../store.js';
import { midiAt, namer, pretty } from '../theory.js';
import { paras, rich } from '../ui.js';
import { LESSON_ORDER, stageOfLesson } from '../data/curriculum.js';
import { resourceList } from './library.js';
import { resourcesFor } from '../data/library.js';
import { TRACKS, lessonById } from '../data/lessons/index.js';

const KIND_LABEL = { read: 'Learn', do: 'Your turn', choice: 'Quick check', tap: 'Find it' };
const shown = (step) => step.show && h('div', { class: 'show stack' }, step.show());

function readStep(step, { ready }) {
  ready();
  return [paras(step.text), shown(step)];
}

function doStep(step, { ready, unready, ticks, tick }) {
  const boxes = step.checks.map((_, i) => h('input', {
    type: 'checkbox', checked: Boolean(ticks[i]),
    onchange: () => { tick(boxes.map((b) => b.checked)); if (boxes.every((b) => b.checked)) ready(); else unready(); },
  }));
  if (boxes.every((b) => b.checked)) ready();
  return [
    paras(step.text),
    shown(step),
    h('fieldset', { class: 'checks' }, h('legend', null, 'Tick each one when it is true'),
      step.checks.map((text, i) => h('label', { class: 'check' }, boxes[i], h('span', null, rich(text))))),
  ];
}

function choiceStep(step, { ready, miss, passed }) {
  const feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const correct = () => {
    for (const button of buttons) button.disabled = true;
    buttons[step.answer].classList.add('good');
    feedback.className = 'feedback good';
    mount(feedback, h('strong', null, 'Correct. '), rich(step.why), step.after && h('div', { class: 'after' }, step.after()));
    ready();
  };
  const buttons = step.options.map((text, i) => h('button', {
    type: 'button', class: 'option',
    onclick: () => {
      if (i === step.answer) {
        correct();
      } else {
        buttons[i].disabled = true;
        buttons[i].classList.add('bad');
        feedback.className = 'feedback bad';
        mount(feedback, 'Not that one. Have another go.');
        miss();
      }
    },
  }, rich(text)));
  if (passed) correct();
  return [h('p', { class: 'q' }, rich(step.q)), shown(step), h('div', { class: 'options' }, buttons), feedback];
}

function tapStep(step, { ready, miss, passed }) {
  const targets = tapTargets(step);
  const need = tapNeed(step);
  const base = typeof step.marks === 'function' ? step.marks() : step.marks ?? [];
  const nameOf = namer(step.find?.notes ?? []);
  const noteAt = (string, fret) => pretty(nameOf(midiAt(string, fret)));
  const found = passed ? targets.slice(0, need) : [];
  const fb = fretboard(step.board);
  const count = h('span', { class: 'legend' });
  const feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const paint = () => {
    fb.show([...base, ...found.map((c) => ({ ...c, label: noteAt(c.string, c.fret), kind: 'good' }))]);
    count.textContent = need > 1 ? `${found.length} of ${need} found` : '';
  };
  fb.onTap = ({ string, fret }) => {
    if (found.length >= need) return;
    const hit = targets.find((t) => t.string === string && t.fret === fret);
    if (!hit) {
      miss();
      fb.flash(string, fret, 'bad', noteAt(string, fret), 900);
      feedback.className = 'feedback bad';
      mount(feedback, `That is ${noteAt(string, fret)}: string ${6 - string}, ${fret ? `fret ${fret}` : 'open'}. Try again.`);
      return;
    }
    if (!found.includes(hit)) found.push(hit);
    paint();
    if (found.length >= need) {
      feedback.className = 'feedback good';
      mount(feedback, h('strong', null, 'Correct. '), rich(step.why), step.after && h('div', { class: 'after' }, step.after()));
      ready();
    } else {
      feedback.className = 'feedback';
      mount(feedback, 'Yes. Keep going.');
    }
  };
  paint();
  if (passed) {
    feedback.className = 'feedback good';
    mount(feedback, h('strong', null, 'Correct. '), rich(step.why), step.after && h('div', { class: 'after' }, step.after()));
    ready();
  }
  return [h('p', { class: 'q' }, rich(step.q)), shown(step), fb.el, count, feedback];
}

const RENDER = { read: readStep, do: doStep, choice: choiceStep, tap: tapStep };

/** With onDone, the lesson runs inside a session: no links away, and onDone when it is finished. */
export function lessonView({ parts }, { onDone } = {}) {
  const lesson = lessonById(parts[1]);
  if (!lesson) return h('div', { class: 'stack' }, h('h1', null, 'Lesson not found'), h('a', { class: 'btn', href: '#/learn' }, 'All lessons'));

  const saved = store.state.lessons[lesson.id] ?? {};
  const review = Boolean(saved.done);
  const stage = stageOfLesson(lesson.id);
  const missed = new Set(saved.missed ?? []);
  const passed = new Set(saved.passed ?? []);
  const ticks = saved.ticks ?? {};
  let index = review ? 0 : Math.min(saved.step ?? 0, lesson.steps.length - 1);
  const root = h('article', { class: 'lesson stack' });
  const watch = resourcesFor(lesson.id);

  const upNext = () => lessonById(LESSON_ORDER.find((id) => id !== lesson.id && !settled(store.state.lessons[id])));
  const head = () => h('header', { class: 'lesson-head' },
    !onDone && h('div', { class: 'row between' },
      h('a', { class: 'back', href: '#/learn' }, '← Your course'),
      !review && h('button', {
        type: 'button', class: 'btn small quiet',
        onclick: () => { skipLesson(lesson.id); location.hash = upNext() ? `#/learn/${upNext().id}` : '#/learn'; },
      }, upNext() ? 'Skip to next lesson →' : 'Skip this lesson')),
    !onDone && [h('h1', null, lesson.title),
      h('p', { class: 'legend' }, `Stage ${stage?.id ?? ''}, ${TRACKS[lesson.track].toLowerCase()}. About ${lesson.minutes} minutes.`)],
    h('ol', { class: 'dots', 'aria-label': `Step ${index + 1} of ${lesson.steps.length}` },
      lesson.steps.map((_, i) => h('li', { class: i < index ? 'done' : i === index ? 'now' : '' }))));

  const move = (to) => {
    index = to;
    store.update((s) => { s.lessons[lesson.id] = { ...s.lessons[lesson.id], step: to }; });
    show();
  };

  const finish = () => {
    flushLeave();
    silence();
    store.update((s) => { s.lessons[lesson.id] = { ...s.lessons[lesson.id], done: true, skipped: undefined, at: dayKey(), step: 0 }; });
    store.updateToday((day) => { day.lessons = (day.lessons || 0) + 1; });
    const checks = lesson.steps.filter((s) => s.kind === 'choice' || s.kind === 'tap').length;
    const next = lessonById(LESSON_ORDER.find((id) => !settled(store.state.lessons[id])));
    onDone?.();
    mount(root,
      h('section', { class: 'card stack done-card' },
        h('h1', null, `${lesson.title}: done.`),
        !review && checks > 0 && h('p', null, `Checks right first time: ${checks - missed.size} of ${checks}.`,
          missed.size > 0 && ' Repeat the lesson in a day or two and see if you get them all.'),
        h('p', null, 'The “your turn” steps are worth repeating in your daily routine until they feel easy.'),
        onDone ? h('p', null, 'Carry on with the session when you are ready.') : h('div', { class: 'row' },
          next && h('a', { class: 'btn primary', href: `#/learn/${next.id}` }, `Next: ${next.title}`),
          h('a', { class: 'btn', href: '#/' }, 'Back to today'))));
    window.scrollTo(0, 0);
  };

  function show() {
    flushLeave();
    silence();
    const step = lesson.steps[index];
    const last = index === lesson.steps.length - 1;
    const next = h('button', {
      type: 'button', class: 'btn primary', disabled: true,
      onclick: () => (last ? finish() : move(index + 1)),
    }, last ? 'Finish lesson' : 'Continue');
    // Lets you move on without answering, for steps you already know or can't do right now.
    const skip = h('button', { type: 'button', class: 'btn link', onclick: () => (last ? finish() : move(index + 1)) }, last ? 'Skip and finish' : 'Skip step');
    const save = (change) => store.update((s) => { s.lessons[lesson.id] = { ...s.lessons[lesson.id], ...change }; });
    const ctx = {
      passed: review || passed.has(index),
      ticks: review && !ticks[index] ? step.checks?.map(() => true) ?? [] : ticks[index] ?? [],
      tick: (states) => { ticks[index] = states; save({ ticks }); },
      ready: () => {
        next.disabled = false;
        skip.hidden = true;
        if (!passed.has(index)) { passed.add(index); save({ passed: [...passed] }); }
      },
      unready: () => {
        next.disabled = !review;
        skip.hidden = review;
        if (passed.delete(index)) save({ passed: [...passed] });
      },
      miss: () => {
        if (review || missed.has(index)) return;
        missed.add(index);
        save({ step: index, missed: [...missed] });
      },
    };
    const body = RENDER[step.kind](step, ctx);
    if (review) next.disabled = false;
    if (!next.disabled) skip.hidden = true;
    mount(root, head(),
      h('section', { class: `step step-${step.kind} stack` },
        h('h2', null, step.title),
        h('p', { class: 'step-kind' }, KIND_LABEL[step.kind]),
        body),
      h('div', { class: 'step-nav' },
        index > 0 ? h('button', { type: 'button', class: 'btn', onclick: () => move(index - 1) }, 'Back') : h('span'),
        h('div', { class: 'row' }, skip, next)),
      !onDone && watch.length > 0 && h('section', { class: 'stack lesson-watch' }, h('h2', null, 'See someone else do it'), resourceList(watch)));
    window.scrollTo(0, 0);
  }

  show();
  return root;
}
