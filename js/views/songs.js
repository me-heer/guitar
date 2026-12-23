// Songs: play-along songs, jam tracks to improvise over, and a shelf of short riffs.
import { createBacking } from '../backing.js';
import { h, mount, segmented } from '../dom.js';
import { fretboard, toneMarks } from '../fretboard.js';
import { onLeave } from '../lifecycle.js';
import { tempoControl } from '../metronome.js';
import { feelBar } from '../feel.js';
import { songPlayer } from '../songPlayer.js';
import { recordBest, recordDrill, settled, store } from '../store.js';
import { tabPlayer, toggle } from '../tab.js';
import { recorder } from '../takes.js';
import { SCALES, chordPcs, midiAt, mod, pretty, scaleNotes } from '../theory.js';
import { page, tabView } from '../ui.js';
import { parseChord } from '../data/chords.js';
import { STAGES } from '../data/curriculum.js';
import { lessonById } from '../data/lessons/index.js';
import { strumPattern } from '../data/rhythm.js';
import { RIFFS, riffById, riffOfDay } from '../data/riffs.js';
import { JAMS, SONGS, jamById, lessonForChord, songById } from '../data/songs.js';

/** Chords of a song you have not been taught yet. Stages behind you count as known. */
export function missingChords(song, state = store.state) {
  const passed = new Set(STAGES.filter((stage) => stage.id < state.stage).flatMap((stage) => stage.lessons));
  return song.chords.filter((chord) => { const id = lessonForChord(chord); return !passed.has(id) && !settled(state.lessons[id]); });
}

/** The best song to reach for now: ready to play, least played first. */
export function suggestedSongs(count = 3) {
  const plays = (song) => store.state.songs?.[song.id]?.plays ?? 0;
  return [...SONGS].sort((a, b) => missingChords(a).length - missingChords(b).length || plays(a) - plays(b)).slice(0, count);
}

const chips = (names, missing = []) => h('span', { class: 'chips' }, names.map((name) => h('span', { class: `chip${missing.includes(name) ? ' dim' : ''}` }, pretty(name))));

export function songRow(song) {
  const missing = missingChords(song);
  const record = store.state.songs?.[song.id];
  return h('a', { class: 'song-row', href: `#/songs/${song.id}` },
    h('span', { class: 'song-title' }, song.title),
    h('span', { class: 'legend' }, song.mood),
    chips(song.chords, missing),
    h('span', { class: 'legend song-count' }, record ? `Played ${record.plays}×` : missing.length ? `${missing.length} new ${missing.length === 1 ? 'chord' : 'chords'}` : 'Ready to play'));
}

function songsTab() {
  const groups = [
    ['You can play these now', (n) => n === 0],
    ['One or two chords away', (n) => n === 1 || n === 2],
    ['Further along', (n) => n > 2],
  ].map(([title, fits]) => [title, SONGS.filter((song) => fits(missingChords(song).length))]).filter(([, list]) => list.length);
  return h('div', { class: 'stack-l' },
    groups.map(([title, list]) => h('section', { class: 'stack' }, h('h2', null, title), h('div', { class: 'song-list' }, list.map(songRow)))),
    h('p', { class: 'legend' }, 'Want something from the radio? ',
      h('a', { href: 'https://www.justinguitar.com/songs', target: '_blank', rel: 'noopener' }, 'JustinGuitar has free lessons for hundreds of well-known songs'), '.'));
}

const jamsTab = () => h('div', { class: 'stack' },
  h('p', { class: 'measure' }, 'A band that waits for you. Pick a track, play the lit notes in any order, and leave gaps.'),
  h('div', { class: 'song-list' }, JAMS.map((jam) => h('a', { class: 'song-row', href: `#/jam/${jam.id}` },
    h('span', { class: 'song-title' }, jam.name), h('span', { class: 'legend' }, jam.mood), chips([...new Set(jam.bars)]),
    h('span', { class: 'legend song-count' }, `${pretty(jam.key)} ${SCALES[jam.scale].name.toLowerCase()}`)))));

/** A riff with its player and a way to say you have got it. */
export function riffCard(riff, { today = false } = {}) {
  const player = tabPlayer({ ...riff, record: false });
  const done = h('button', {
    type: 'button', class: 'btn',
    onclick: () => {
      recordDrill('riff', 1, 1);
      recordBest('tempo', riff.id, 'bpm', player.tempo.now());
      done.textContent = `Counted, at ${player.tempo.now()} BPM`;
      done.disabled = true;
    },
  }, 'I can play it');
  return h('div', { class: 'stack riff' },
    h('div', null, h('h2', null, riff.name), h('p', { class: 'measure' }, today && 'Today’s riff. ', riff.how)),
    player, h('div', { class: 'row' }, done, today && h('a', { class: 'btn quiet', href: '#/songs?tab=riffs' }, 'All riffs')));
}

const LEVELS = { 1: 'Open strings', 2: 'Around fret 5', 3: 'All over the neck' };
const riffsTab = () => h('div', { class: 'stack-l' }, [1, 2, 3].map((level) => h('section', { class: 'stack' }, h('h2', null, LEVELS[level]),
  h('div', { class: 'song-list' }, RIFFS.filter((r) => r.level === level).map((r) => h('a', { class: 'song-row', href: `#/riffs/${r.id}` },
    h('span', { class: 'song-title' }, r.name), h('span', { class: 'legend' }, r.how), h('span'),
    h('span', { class: 'legend song-count' }, r.id === riffOfDay(new Date(), store.state.stage).id ? 'Today’s riff' : `${pretty(r.key)} ${SCALES[r.scale].name.toLowerCase()}`)))))));

const back = (href, label) => h('a', { class: 'back', href }, `← ${label}`);
const missingPage = (href) => h('div', { class: 'stack' }, h('h1', null, 'That one is not here'), h('a', { class: 'btn', href }, 'Back to songs'));

function songPage(song) {
  const missing = missingChords(song);
  const lessons = [...new Set(missing.map(lessonForChord))].map(lessonById);
  const feel = h('div');
  const player = songPlayer(song, { onFinished: () => mount(feel, feelBar(player.tempo)) });
  return h('div', { class: 'stack-l' },
    h('header', { class: 'page-head' }, back('#/songs', 'Songs'), h('h1', null, song.title), h('p', { class: 'lead' }, song.why), h('p', { class: 'legend' }, song.by)),
    lessons.length > 0 && h('p', { class: 'feedback' }, `New to you: ${missing.map(pretty).join(', ')}. Learn ${missing.length === 1 ? 'it' : 'them'} in `,
      lessons.map((lesson, i) => [i > 0 && ' and ', h('a', { href: `#/learn/${lesson.id}` }, lesson.title)]), ', or have a go anyway.'),
    player, feel,
    h('section', { class: 'stack' }, h('h2', null, 'Hear yourself'), h('p', { class: 'measure legend' }, 'Record it now, however it goes. In a few weeks you will be glad you did.'), recorder(song.title)));
}

/** Improvise over a loop: the scale stays lit, and the notes of the chord playing now stand out. */
export function jamPlayer(jam) {
  const notes = scaleNotes(jam.key, jam.scale);
  const { degrees } = SCALES[jam.scale];
  const fb = fretboard({ from: jam.from, to: jam.to });
  let label = 'name';
  let current = jam.bars[0];
  const paint = () => {
    const { root, type } = parseChord(current);
    const tones = chordPcs(root, type);
    fb.show(toneMarks(notes, degrees, { from: jam.from, to: jam.to, label }).map((mark) => {
      const pc = mod(midiAt(mark.string, mark.fret), 12);
      return { ...mark, kind: pc === tones[0] ? 'root' : tones.includes(pc) ? 'note' : 'dim' };
    }));
  };
  const chords = h('div', { class: 'jam-bars' }, jam.bars.map((name) => h('span', { class: 'chip' }, pretty(name))));
  const status = h('span', { class: 'tab-status', 'aria-live': 'polite' });
  const backing = createBacking({
    pattern: strumPattern(jam.pattern), bars: jam.bars.map((name) => [name]), bpm: jam.bpm, mix: { band: true, click: false },
    onCount: (n) => { status.textContent = `Get ready: ${n}`; },
    onStep: ({ bar, slot, chord }) => {
      if (slot) return;
      status.textContent = '';
      [...chords.children].forEach((chip, i) => chip.classList.toggle('now', i === bar));
      if (chord !== current) { current = chord; paint(); }
    },
    onStop: () => { for (const chip of chords.children) chip.classList.remove('now'); play.textContent = 'Start the band'; play.classList.remove('stop'); },
  });
  const play = h('button', {
    type: 'button', class: 'btn primary big play', 'data-play': true,
    onclick: () => { if (backing.running) { backing.stop(); return; } backing.start(); play.textContent = 'Stop the band'; play.classList.add('stop'); },
  }, 'Start the band');
  onLeave(() => backing.stop());
  paint();
  return h('div', { class: 'stack jam' }, h('div', { class: 'row' }, play, status), chords, fb.el,
    h('p', { class: 'legend' }, 'Coloured dots are home for the chord playing now. White dots belong to it too. Faint dots are good for passing through.'),
    h('div', { class: 'controls' }, tempoControl(() => backing.clock.bpm, (bpm) => { backing.clock.bpm = bpm; }, { min: 40, max: 160 }),
      toggle('Chords', true, (on) => { backing.mix.guitar = on; }),
      segmented([['name', 'Notes'], ['degree', 'Numbers'], ['none', 'Dots']], label, (v) => { label = v; paint(); }, { label: 'Labels' })));
}

export function songsView({ parts, query }) {
  if (parts[1]) { const song = songById(parts[1]); return song ? songPage(song) : missingPage('#/songs'); }
  return page('Songs', 'Whole songs with a band, loops to improvise over, and a riff for every day.',
    tabView([['songs', 'Songs', songsTab], ['jam', 'Jam', jamsTab], ['riffs', 'Riffs', riffsTab]], query));
}

export function jamView({ parts }) {
  const jam = jamById(parts[1]);
  if (!jam) return missingPage('#/songs?tab=jam');
  return h('div', { class: 'stack-l' },
    h('header', { class: 'page-head' }, back('#/songs?tab=jam', 'Jam'), h('h1', null, jam.name), h('p', { class: 'lead' }, jam.mood)),
    jamPlayer(jam), h('section', { class: 'stack' }, h('h2', null, 'Keep one'), recorder(`Jam: ${jam.name}`)));
}

export function riffView({ parts }) {
  const riff = riffById(parts[1]);
  if (!riff) return missingPage('#/songs?tab=riffs');
  return h('div', { class: 'stack' }, back('#/songs?tab=riffs', 'Riffs'), riffCard(riff));
}
