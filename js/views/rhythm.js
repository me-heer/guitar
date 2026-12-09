// Rhythm: metronome, strumming patterns, fingerpicking patterns and picking exercises.
import { h, mount, select } from '../dom.js';
import { silence } from '../audio.js';
import { flushLeave } from '../lifecycle.js';
import { metronomePanel } from '../metronome.js';
import { fingerPlayer, strumPlayer, tabPlayer } from '../tab.js';
import { page, rich, setQuery, tabView } from '../ui.js';
import { EXERCISES, FINGER_PATTERNS, PROGRESSIONS, STRUM_PATTERNS } from '../data/rhythm.js';

const LEVELS = { 1: 'Beginner', 2: 'After a few weeks', 3: 'Intermediate', 4: 'Harder' };
const fresh = () => { flushLeave(); silence(); };

function metronomeTab() {
  return h('div', { class: 'stack' },
    h('section', { class: 'card stack' }, metronomePanel()),
    h('section', { class: 'card stack' },
      h('h3', null, 'How to use it'),
      h('ul', { class: 'tips' },
        h('li', null, rich('Find the fastest tempo at which you can play something **cleanly and relaxed**. That is your working tempo.')),
        h('li', null, rich('Play it right **three times in a row**, then raise the tempo by 4 BPM. If it falls apart, go back down.')),
        h('li', null, rich('When your note lands exactly on the click, the click seems to **disappear**. That is the goal.')),
        h('li', null, rich('Counting: “1 2 3 4” for beats, “1 **&** 2 **&**” for eighth notes, “1 **e & a**” for sixteenths.')))));
}

function strumTab(query) {
  const state = {
    pattern: STRUM_PATTERNS.some((p) => p.id === query.get('pattern')) ? query.get('pattern') : 'downs4',
    prog: PROGRESSIONS.some((p) => p.id === query.get('prog')) ? query.get('prog') : 'em-am',
  };
  const wrap = h('div', { class: 'stack' });
  const paint = () => {
    const pattern = STRUM_PATTERNS.find((p) => p.id === state.pattern);
    setQuery({ tab: 'strum', pattern: state.pattern, prog: state.prog });
    mount(wrap,
      h('div', { class: 'controls' },
        select('Pattern', STRUM_PATTERNS.map((p) => [p.id, `${p.name} · ${LEVELS[p.level]}`]), state.pattern, (value) => { fresh(); state.pattern = value; paint(); })),
      h('section', { class: 'card stack' },
        h('h2', null, pattern.name),
        h('p', null, pattern.how),
        strumPlayer({ pattern, progression: state.prog, bpm: pattern.stepsPerBeat === 4 ? 56 : 70 })),
      h('section', { class: 'card stack' },
        h('h3', null, 'Strumming technique'),
        h('ul', { class: 'tips' },
          h('li', null, rich('The hand swings **down-up without stopping**, from the forearm and a loose wrist. Patterns come from which swings touch the strings.')),
          h('li', null, rich('With alternating eighths, play **down on numbers, up on &**. For sixteenths, count **1 e & a** as down-up-down-up. Follow the arrows for all-down patterns.')),
          h('li', null, rich('Hold the pick a little looser than for single notes and let it tilt as it brushes across.')),
          h('li', null, rich('Up-strums only need the thinnest three or four strings.')),
          h('li', null, rich('The player strums the chord for you with a quiet click on each beat. Play along, then stop it and keep going alone.')))));
  };
  paint();
  return wrap;
}

function fingerTab(query) {
  const state = { pattern: FINGER_PATTERNS.some((p) => p.id === query.get('pattern')) ? query.get('pattern') : 'pima' };
  const wrap = h('div', { class: 'stack' });
  const paint = () => {
    const pattern = FINGER_PATTERNS.find((p) => p.id === state.pattern);
    setQuery({ tab: 'finger', pattern: state.pattern });
    mount(wrap,
      h('div', { class: 'controls' },
        select('Pattern', FINGER_PATTERNS.map((p) => [p.id, `${p.name} · ${LEVELS[p.level]}`]), state.pattern, (value) => { fresh(); state.pattern = value; paint(); })),
      h('section', { class: 'card stack' },
        h('h2', null, pattern.name),
        h('p', null, pattern.how),
        fingerPlayer({ pattern, progression: 'em', bpm: 56 })),
      h('section', { class: 'card stack' },
        h('h3', null, 'Fingerpicking technique'),
        h('ul', { class: 'tips' },
          h('li', null, rich('**p** = thumb, **i** = index, **m** = middle, **a** = ring. The pinky is not used.')),
          h('li', null, rich('Thumb plays strings 6, 5 and 4. Index plays string 3, middle string 2, ring string 1.')),
          h('li', null, rich('Hold the chord down the whole bar and let every note ring into the next.')),
          h('li', null, rich('Pluck by curling the finger toward your palm. Keep the hand still; only fingers move.')),
          h('li', null, rich('Use the clean amp setting and pick softly. Fingers are quieter than a pick, so raise the amp volume a little.')))));
  };
  paint();
  return wrap;
}

function pickingTab(query) {
  const state = { ex: EXERCISES.some((e) => e.id === query.get('ex')) ? query.get('ex') : 'open-downs' };
  const wrap = h('div', { class: 'stack' });
  const groups = [...new Set(EXERCISES.map((e) => e.group))].map((group) => ({
    group, options: EXERCISES.filter((e) => e.group === group).map((e) => [e.id, e.name]),
  }));
  const paint = () => {
    const ex = EXERCISES.find((e) => e.id === state.ex);
    setQuery({ tab: 'picking', ex: state.ex });
    mount(wrap,
      h('div', { class: 'controls' }, select('Exercise', groups, state.ex, (value) => { fresh(); state.ex = value; paint(); })),
      h('section', { class: 'card stack' },
        h('p', { class: 'eyebrow' }, ex.group),
        h('h2', null, ex.name),
        h('p', null, ex.how),
        tabPlayer(ex)),
      h('section', { class: 'card stack' },
        h('h3', null, 'Pick technique'),
        h('ul', { class: 'tips' },
          h('li', null, rich('**Grip:** pick on the side of the index finger’s last joint, thumb pad on top, only 2–3 mm of the tip showing. Firm, not clenched.')),
          h('li', null, rich('**Motion:** a small turn of the wrist. The forearm rests on the guitar body; the elbow stays quiet.')),
          h('li', null, rich('**Alternate picking:** down on the beat, up on the “&”, even when you change string. Π = down, V = up.')),
          h('li', null, rich('**String crossing:** keep the strokes tiny so the pick just clears the string it leaves.')),
          h('li', null, rich('**Muting:** let the side of your picking hand rest on the thicker strings you are not playing, so they stay quiet.')),
          h('li', null, rich('**Tempo:** press “Log this tempo as clean” when a tempo is easy. Your best is kept in Progress.')))));
  };
  paint();
  return wrap;
}

export function rhythmView({ query }) {
  return page('Rhythm & picking', 'Play along in time. Every player counts you in for one bar first.',
    tabView([
      ['metronome', 'Metronome', metronomeTab],
      ['strum', 'Strumming', strumTab],
      ['finger', 'Fingerpicking', fingerTab],
      ['picking', 'Picking & riffs', pickingTab],
    ], query));
}
