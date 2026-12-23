// Drills: ten-question rounds for the fretboard, the ear and theory.
import { h, mount, pick, segmented, shuffle } from '../dom.js';
import { playSequence, strum } from '../audio.js';
import { allCells, fretboard } from '../fretboard.js';
import { onLeave } from '../lifecycle.js';
import { listen, micAvailable, micErrorText } from '../mic.js';
import { nearestNote } from '../pitch.js';
import { recordDrill, store } from '../store.js';
import {
  CHORDS, FLAT_NAMES, INTERVALS, MAJOR_KEYS, MODE_ORDER, NATURALS, SCALES, SHARP_NAMES, bestRoot, cellsOf, chordName, chordNotes,
  degreeSemitones, diatonicChords, keySignature, midiAt, mod, parentMajor, pcOf, pretty, relativeMinor, scaleNotes, scaleSemitones,
  simplify, spellDegree,
} from '../theory.js';
import { page, rich } from '../ui.js';

const ROUND = 10;
const ACCIDENTALS = ['F#', 'C#', 'G#', 'D#', 'A#', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'];
const BOTH = (pc) => (SHARP_NAMES[pc] === FLAT_NAMES[pc] ? SHARP_NAMES[pc] : `${pretty(SHARP_NAMES[pc])}/${pretty(FLAT_NAMES[pc])}`);
const where = (string, fret) => `string ${6 - string}, ${fret ? `fret ${fret}` : 'open'}`;
const stringSet = (o) => (o.strings === 'low' ? [0, 1] : [0, 1, 2, 3, 4, 5]);

const STRINGS_OPT = { key: 'strings', label: 'Strings', choices: [['low', 'Strings 6 and 5'], ['all', 'All six']], initial: 'low' };
const NOTES_OPT = { key: 'notes', label: 'Notes', choices: [['natural', 'Natural notes'], ['all', 'With sharps and flats']], initial: 'natural' };
const LEVEL_OPT = (labels) => ({ key: 'level', label: 'Level', choices: labels.map((label, i) => [String(i + 1), label]), initial: '1' });

/** Buttons for a multiple-choice answer. `options` is [[value, label], …]. */
function answers(options, correct, done, explain) {
  const buttons = options.map(([value, label]) => h('button', {
    type: 'button', class: 'option',
    onclick: () => {
      for (const button of buttons) button.disabled = true;
      buttons[options.findIndex(([v]) => v === correct)].classList.add('good');
      if (value !== correct) buttons[options.findIndex(([v]) => v === value)].classList.add('bad');
      done(value === correct, explain);
    },
  }, label));
  return h('div', { class: 'options grid' }, buttons);
}

// ---------------------------------------------------------- fretboard drills

function findQuestion(o) {
  const string = pick(stringSet(o));
  const name = pick(o.notes === 'natural' ? NATURALS : [...NATURALS, ...ACCIDENTALS]);
  const pc = pcOf(name);
  return {
    prompt: `Find **${pretty(name)}** on **string ${6 - string}**`,
    render({ done }) {
      const fb = fretboard({ from: 0, to: 12 });
      const targets = cellsOf(pc, { from: 0, to: 12, strings: [string] });
      let open = true;
      fb.onTap = (tap) => {
        if (!open) return;
        open = false;
        const ok = tap.string === string && mod(tap.midi, 12) === pc;
        const marks = targets.map((t) => ({ ...t, label: pretty(name), kind: 'good' }));
        if (!ok) marks.push({ string: tap.string, fret: tap.fret, label: pretty(SHARP_NAMES[mod(tap.midi, 12)]), kind: 'bad' });
        fb.show(marks);
        done(ok, ok ? `${pretty(name)} is at ${where(tap.string, tap.fret)}.`
          : `You tapped ${BOTH(mod(tap.midi, 12))} at ${where(tap.string, tap.fret)}. ${pretty(name)} on string ${6 - string} is at ${targets.map((t) => (t.fret ? `fret ${t.fret}` : 'the open string')).join(' and ')}.`);
      };
      return fb.el;
    },
  };
}

function nameQuestion(o) {
  const natural = o.notes === 'natural';
  let cell;
  do cell = pick(allCells(0, 12, stringSet(o))); while (natural && !NATURALS.includes(SHARP_NAMES[mod(cell.midi, 12)]));
  const pc = mod(cell.midi, 12);
  const options = (natural ? NATURALS.map(pcOf) : SHARP_NAMES.map((_, i) => i)).map((p) => [p, BOTH(p)]);
  return {
    prompt: `Which note is this? (${where(cell.string, cell.fret)})`,
    render({ done }) {
      const fb = fretboard({ from: 0, to: 12 });
      fb.show([{ ...cell, label: '?', kind: 'ask' }]);
      return [fb.el, answers(options, pc, (ok, text) => { fb.show([{ ...cell, label: pretty(SHARP_NAMES[pc]), kind: ok ? 'good' : 'bad' }]); done(ok, text); },
        `It is ${BOTH(pc)}.`)];
    },
  };
}

const SHAPE_SETS = { 1: [3, 4, 5, 7, 12], 2: [2, 3, 4, 5, 7, 9, 10, 11, 12] };

function shapeQuestion(o) {
  const string = pick(o.level === '2' ? [0, 1, 2, 3] : [0, 1]);
  const fret = 1 + Math.floor(Math.random() * 7);
  const iv = INTERVALS[pick(SHAPE_SETS[o.level] ?? SHAPE_SETS[1])];
  const rootMidi = midiAt(string, fret);
  const rootName = bestRoot(mod(rootMidi, 12), 'major');
  const targetName = simplify(spellDegree(rootName, iv.degree));
  const targets = allCells(0, 12).filter((c) => c.midi === rootMidi + iv.semitones);
  return {
    prompt: `Tap the **${iv.name.toLowerCase()}** above the root **${pretty(rootName)}**`,
    render({ done }) {
      const fb = fretboard({ from: 0, to: 12 });
      const root = { string, fret, label: 'R', kind: 'root' };
      fb.show([root]);
      let open = true;
      fb.onTap = (tap) => {
        if (!open) return;
        open = false;
        const ok = tap.midi === rootMidi + iv.semitones;
        const marks = [root, ...targets.map((t) => ({ ...t, label: pretty(iv.degree), kind: 'good' }))];
        if (!ok) marks.push({ string: tap.string, fret: tap.fret, label: '', kind: 'bad' });
        fb.show(marks);
        done(ok, `A ${iv.name.toLowerCase()} is ${iv.semitones} frets: ${pretty(rootName)} up to ${pretty(targetName)}. The green dots show every place it can be played.`);
      };
      return [fb.el, h('p', { class: 'legend' }, 'Any place that gives the right pitch counts. The nearest is usually on the next string.')];
    },
  };
}

// ------------------------------------------------------------- "play it" drill

let micStop = null;
let micHandler = null;
async function ensureMic() {
  if (micStop) return;
  micStop = await listen((pitch) => micHandler?.(pitch));
  onLeave(() => { micStop?.(); micStop = null; micHandler = null; });
}

function playQuestion(o) {
  const string = pick(stringSet(o));
  const name = pick(NATURALS);
  const [target] = cellsOf(pcOf(name), { from: 0, to: 11, strings: [string] });
  return {
    prompt: `Play **${name}** on **string ${6 - string}** on your guitar`,
    render({ done }) {
      const fb = fretboard({ from: 0, to: 12, sound: false });
      const heard = h('p', { class: 'feedback', 'aria-live': 'polite' }, micStop ? 'Listening… play the note and let it ring.' : 'Turn the microphone on, then play the note.');
      let hits = 0;
      let open = true;
      const end = (ok) => {
        if (!open) return;
        open = false;
        micHandler = null;
        fb.show([{ ...target, label: name, kind: ok ? 'good' : 'ask' }]);
        done(ok, `${name} on string ${6 - string} is at ${target.fret ? `fret ${target.fret}` : 'the open string'}.`);
      };
      micHandler = (pitch) => {
        if (!open || !pitch) { hits = 0; return; }
        const near = nearestNote(pitch.freq);
        heard.textContent = `I hear ${pretty(SHARP_NAMES[mod(near.midi, 12)])}.`;
        hits = near.midi === target.midi && Math.abs(near.cents) < 40 ? hits + 1 : 0;
        if (hits >= 3) end(true);
      };
      const micButton = !micStop && h('button', {
        type: 'button', class: 'btn primary',
        onclick: async () => {
          try { await ensureMic(); micButton.remove(); heard.textContent = 'Listening… play the note and let it ring.'; } catch (error) { heard.textContent = micErrorText(error); }
        },
      }, 'Turn on the microphone');
      return [fb.el, heard, h('div', { class: 'row' }, micButton, h('button', { type: 'button', class: 'btn', onclick: () => end(false) }, 'Show me where it is'))];
    },
  };
}

// ---------------------------------------------------------------- ear drills

const EAR_INTERVALS = { 1: [3, 4, 7, 12], 2: [2, 3, 4, 5, 7, 12], 3: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
const EAR_CHORDS = { 1: ['maj', 'min'], 2: ['maj', 'min', '7', 'sus4'], 3: ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'sus4'] };
const EAR_SCALES = { 1: ['major', 'minor'], 2: ['major', 'minor', 'majorPentatonic', 'minorPentatonic', 'blues'], 3: MODE_ORDER };

const earQuestion = ({ prompt, play, options, correct, explain }) => ({
  prompt,
  onShow: play,
  render: ({ done }) => [
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary play', onclick: play }, 'Play again')),
    answers(options, correct, done, explain),
  ],
});

function earIntervalQuestion(o) {
  const semis = pick(EAR_INTERVALS[o.level]);
  const root = 48 + Math.floor(Math.random() * 12);
  const iv = INTERVALS[semis];
  return earQuestion({
    prompt: 'Which interval do you hear?',
    play: () => playSequence([root, root + semis], { gap: 0.65, duration: 1.4 }),
    options: EAR_INTERVALS[o.level].map((s) => [s, INTERVALS[s].name]),
    correct: semis,
    explain: `${iv.name}: ${iv.semitones} ${iv.semitones === 1 ? 'fret' : 'frets'} apart.`,
  });
}

function earChordQuestion(o) {
  const type = pick(EAR_CHORDS[o.level]);
  const root = 45 + Math.floor(Math.random() * 10);
  const tones = CHORDS[type].degrees.map((d) => root + degreeSemitones(d));
  const midis = tones.length === 3 ? [...tones, root + 12] : tones;
  return earQuestion({
    prompt: 'Which kind of chord do you hear?',
    play: () => strum(midis, { spread: 0.025 }),
    options: EAR_CHORDS[o.level].map((t) => [t, CHORDS[t].name]),
    correct: type,
    explain: `${CHORDS[type].name}: ${pretty(CHORDS[type].degrees.join(' '))}.`,
  });
}

function earScaleQuestion(o) {
  const id = pick(EAR_SCALES[o.level]);
  const root = 48 + Math.floor(Math.random() * 8);
  const up = [...scaleSemitones(id), 12].map((s) => root + s);
  return earQuestion({
    prompt: 'Which scale do you hear?',
    play: () => playSequence([...up, ...up.slice(0, -1).reverse()], { gap: 0.26, duration: 0.9 }),
    options: EAR_SCALES[o.level].map((s) => [s, SCALES[s].name]),
    correct: id,
    explain: `${SCALES[id].name}: ${pretty(SCALES[id].degrees.join(' '))}.`,
  });
}

// --------------------------------------------------------------- theory quiz

const EASY_KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb'];
const show = (notes) => notes.map(pretty).join(' ');
const mc = (prompt, correct, wrongs, explain) => {
  const options = shuffle([correct, ...shuffle([...new Set(wrongs)].filter((w) => w !== correct)).slice(0, 3)]);
  return { prompt, render: ({ done }) => answers(options.map((text) => [text, text]), correct, done, explain) };
};

const THEORY_BASIC = [
  () => {
    const root = pick(EASY_KEYS);
    const type = pick(['maj', 'min']);
    return mc(`Which notes make a **${pretty(chordName(root, type))}** chord?`, show(chordNotes(root, type)),
      ['maj', 'min', 'dim', 'aug', 'sus4', 'sus2'].map((t) => show(chordNotes(root, t))), `${CHORDS[type].name} = ${pretty(CHORDS[type].degrees.join(' '))} of the ${pretty(root)} major scale.`);
  },
  () => {
    const root = pick(EASY_KEYS);
    const n = 2 + Math.floor(Math.random() * 6);
    const notes = scaleNotes(root, 'major');
    return mc(`What is note **${n}** of the **${pretty(root)} major** scale?`, pretty(notes[n - 1]), notes.map(pretty), `${pretty(root)} major: ${show(notes)}.`);
  },
  () => {
    const root = pick(NATURALS);
    const iv = INTERVALS[pick([3, 4, 5, 7, 10, 11])];
    return mc(`Which note is a **${iv.name.toLowerCase()}** above **${root}**?`, pretty(spellDegree(root, iv.degree)),
      ['2', 'b3', '3', '4', '5', '6', 'b7', '7'].map((d) => pretty(spellDegree(root, d))), `A ${iv.name.toLowerCase()} is ${iv.semitones} frets.`);
  },
  () => {
    const key = pick(EASY_KEYS);
    const chords = diatonicChords(key, 'major');
    const i = pick([0, 1, 2, 3, 4, 5]);
    const flip = chordName(chords[i].root, chords[i].type === 'maj' ? 'min' : 'maj');
    return mc(`What is the **${chords[i].numeral}** chord in the key of **${pretty(key)} major**?`, pretty(chords[i].name),
      [flip, ...chords.map((c) => c.name)].map(pretty), `${pretty(key)} major: ${chords.map((c) => pretty(c.name)).join(' ')}.`);
  },
];

const THEORY_MORE = [
  () => {
    const key = pick(MAJOR_KEYS);
    return mc(`What is the relative minor of **${pretty(key)} major**?`, `${pretty(relativeMinor(key))} minor`,
      ['2', '3', '4', '5'].map((d) => `${pretty(spellDegree(key, d))} minor`), 'The relative minor starts on the 6th note of the major scale: three frets below the root.');
  },
  () => {
    const mode = pick(MODE_ORDER);
    return mc(`Which mode has the formula **${pretty(SCALES[mode].degrees.join(' '))}**?`, SCALES[mode].name, MODE_ORDER.map((m) => SCALES[m].name), SCALES[mode].feel);
  },
  () => {
    const mode = pick(MODE_ORDER.slice(1));
    const root = pick(NATURALS);
    return mc(`**${root} ${SCALES[mode].name}** uses the same notes as which major scale?`, `${pretty(parentMajor(root, mode))} major`,
      MODE_ORDER.map((m) => `${pretty(parentMajor(root, m))} major`), `${SCALES[mode].name} is mode ${SCALES[mode].mode + 1} of the major scale.`);
  },
  () => {
    const key = pick(['G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab']);
    const sig = keySignature(key);
    const n = sig.sharps.length || sig.flats.length;
    const kind = sig.sharps.length ? 'sharp' : 'flat';
    return mc(`Which major key has **${n} ${kind}${n === 1 ? '' : 's'}**?`, pretty(key), MAJOR_KEYS.map(pretty), `${pretty(key)} major: ${show(sig.sharps.length ? sig.sharps : sig.flats)}.`);
  },
  () => {
    const root = pick(['A', 'E', 'D', 'G', 'B', 'C']);
    return mc(`**${root} minor pentatonic** is…`, show(scaleNotes(root, 'minorPentatonic')),
      [scaleNotes(root, 'majorPentatonic'), scaleNotes(root, 'minor').slice(0, 5), scaleNotes(spellDegree(root, '5'), 'minorPentatonic')].map(show), 'Minor pentatonic = 1 ♭3 4 5 ♭7.');
  },
  () => {
    const key = pick(EASY_KEYS);
    const sevenths = diatonicChords(key, 'major', true);
    return mc(`What is the **V7** chord in **${pretty(key)} major**?`, pretty(sevenths[4].name), [0, 1, 3, 5].map((i) => pretty(chordName(sevenths[i].root, '7'))), 'V7 is built on the 5th note of the scale.');
  },
];

// ------------------------------------------------------------------- catalogue

export const DRILLS = [
  { id: 'find', group: 'Fretboard', name: 'Find the note', what: 'A note name and a string. Tap where it lives.', options: [STRINGS_OPT, NOTES_OPT], make: findQuestion },
  { id: 'name', group: 'Fretboard', name: 'Name the note', what: 'A dot on the neck. Say which note it is.', options: [STRINGS_OPT, NOTES_OPT], make: nameQuestion },
  { id: 'shapes', group: 'Fretboard', name: 'Interval shapes', what: 'From a root, tap a 3rd, 4th, 5th or octave above it.', options: [LEVEL_OPT(['3rds, 4th, 5th, octave', 'All common intervals'])], make: shapeQuestion },
  { id: 'play', group: 'Fretboard', name: 'Play it on your guitar', what: 'The app names a note; you play it. The microphone checks the pitch.', options: [STRINGS_OPT], make: playQuestion, needsMic: true },
  { id: 'ear-interval', group: 'Ear', name: 'Intervals by ear', what: 'Two notes, one after the other. Which interval?', options: [LEVEL_OPT(['3rds, 5th, octave', 'Add 2nd and 4th', 'All twelve'])], make: earIntervalQuestion },
  { id: 'ear-chord', group: 'Ear', name: 'Chords by ear', what: 'One chord. Major, minor, or something else?', options: [LEVEL_OPT(['Major or minor', 'Add 7 and sus4', 'Seven chord types'])], make: earChordQuestion },
  { id: 'ear-scale', group: 'Ear', name: 'Scales by ear', what: 'A scale up and down. Which one?', options: [LEVEL_OPT(['Major or minor', 'Add pentatonics and blues', 'The seven modes'])], make: earScaleQuestion },
  { id: 'theory', group: 'Theory', name: 'Theory quiz', what: 'Scales, intervals, chords and keys in words.', options: [LEVEL_OPT(['Scales, intervals, chords, keys', 'Add modes, relatives and key signatures'])],
    make: (o) => pick(o.level === '2' ? [...THEORY_BASIC, ...THEORY_MORE] : THEORY_BASIC)() },
];

const statLine = (id) => {
  const d = store.state.drills[id];
  return d ? `${d.rounds} ${d.rounds === 1 ? 'round' : 'rounds'} · ${Math.round((d.correct / d.total) * 100)}% overall · best ${d.best}%` : 'Not tried yet';
};

/** `embedded` leaves out the link back to the drills list, for use inside a session. */
export function runDrill(drill, { embedded = false } = {}) {
  const saved = store.state.settings.drillOpts?.[drill.id] ?? {};
  const opts = Object.fromEntries(drill.options.map((o) => [o.key, o.choices.some(([v]) => v === saved[o.key]) ? saved[o.key] : o.initial]));
  const root = h('div', { class: 'stack' });

  const intro = () => mount(root,
    h('section', { class: 'card stack' },
      h('p', null, drill.what, ` ${ROUND} questions a round.`),
      drill.needsMic && !micAvailable() && h('p', { class: 'feedback bad' }, 'This drill needs the microphone, which browsers only allow on a secure page (https or localhost).'),
      drill.options.map((o) => h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, o.label),
        segmented(o.choices, opts[o.key], (value) => {
          opts[o.key] = value;
          store.update((s) => { (s.settings.drillOpts ||= {})[drill.id] = { ...opts }; });
        }, { label: o.label, cls: 'wrap' }))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary big', onclick: start }, 'Start round'), h('span', { class: 'legend' }, statLine(drill.id)))));

  function start() {
    let n = 0;
    let right = 0;
    const next = () => {
      if (n === ROUND) return finish(right);
      n++;
      const question = drill.make(opts);
      const feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
      const nextButton = h('button', { type: 'button', class: 'btn primary', disabled: true, onclick: next }, n === ROUND ? 'See my score' : 'Next question');
      let answered = false;
      const done = (ok, explain = '') => {
        if (answered) return;
        answered = true;
        if (ok) right++;
        feedback.className = `feedback ${ok ? 'good' : 'bad'}`;
        mount(feedback, h('strong', null, ok ? 'Correct. ' : 'Not quite. '), rich(explain));
        nextButton.disabled = false;
        nextButton.focus({ preventScroll: true });
      };
      mount(root,
        h('p', { class: 'eyebrow' }, `Question ${n} of ${ROUND} · ${right} right so far`),
        h('h2', { class: 'q' }, rich(question.prompt)),
        question.render({ done }), feedback, h('div', { class: 'row' }, nextButton));
      question.onShow?.();
    };
    next();
  }

  function finish(right) {
    recordDrill(drill.id, right, ROUND);
    const percent = Math.round((right / ROUND) * 100);
    mount(root, h('section', { class: 'card stack done-card' },
      h('p', { class: 'eyebrow' }, 'Round finished'),
      h('h2', null, `${right} of ${ROUND} right`),
      h('p', null, percent >= 90 ? 'Solid. Try a harder setting next time.' : percent >= 70 ? 'Good. One more round tomorrow will lock it in.' : 'This one needs a few short rounds over the next days. That is normal.'),
      h('p', { class: 'legend' }, statLine(drill.id)),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: start }, 'Another round'),
        h('button', { type: 'button', class: 'btn', onclick: intro }, 'Change settings'), !embedded && h('a', { class: 'btn', href: '#/drills' }, 'All drills'))));
  }

  intro();
  return root;
}

export function drillsView({ parts }) {
  const drill = DRILLS.find((d) => d.id === parts[1]);
  if (drill) {
    return h('div', { class: 'stack-l' },
      h('header', { class: 'page-head' }, h('a', { class: 'back', href: '#/drills' }, '← Drills'), h('p', { class: 'eyebrow' }, drill.group), h('h1', null, drill.name)),
      runDrill(drill));
  }
  return page('Drills', 'Short tests for your fretboard knowledge, your ear and your theory. Two rounds a day is plenty.',
    [...new Set(DRILLS.map((d) => d.group))].map((group) => h('section', { class: 'stack' }, h('h2', null, group),
      h('div', { class: 'tiles' }, DRILLS.filter((d) => d.group === group).map((d) => h('a', { class: 'tile', href: `#/drills/${d.id}` },
        h('b', null, d.name), h('span', null, d.what), h('small', { class: 'legend' }, statLine(d.id))))))));
}
