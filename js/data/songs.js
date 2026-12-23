// Songs you can play along with. All of them are traditional and out of copyright, or written for this app.
// Lyrics carry their chords: "[G] Jingle bells" is one bar of G, "[G D]" a bar that changes half way.
// Words before the first bracket are the pick-up: you sing them before beat 1.
import { slotsOf } from '../backing.js';
import { strumPattern } from './rhythm.js';

const MUTED = 'D . . . x . . .';

const SONGS_DATA = [
  { id: 'evening-walk', title: 'Evening Walk', by: 'Written for this app', bpm: 60, pattern: 'downs4', mood: 'Calm, two chords',
    why: 'Your first whole song: two chords, a quiet verse, a full chorus and an ending you choose.',
    sections: [
      { name: 'Verse', strokes: MUTED, note: 'Strum on 1, let it ring, then lay your hand on the strings on 3.', lines: ['[Em] Lamps come on a-[Em]long the lane,', '[Am] coat still heavy [Am] with the rain.'] },
      { name: 'Chorus', note: 'Four even downs in every bar.', lines: ['[Em] Walk on, [Em] walk on,', '[Am] nearly there, [Am] nearly home.'] },
      { name: 'Verse', strokes: MUTED, lines: ['[Em] Someone’s radio [Em] down below', '[Am] plays the only [Am] tune I know.'] },
      { name: 'Chorus', lines: ['[Em] Walk on, [Em] walk on,', '[Am] nearly there, [Am] nearly home.'] },
      { name: 'Ending', strokes: 'D . . . . . . .', note: 'One strum. Let it ring for four beats, then stop it with your hand.', lines: ['[Em]'] },
    ] },
  { id: 'drunken-sailor', title: 'Drunken Sailor', by: 'Sea shanty', bpm: 84, pattern: 'd-du', mood: 'Loud and rolling',
    why: 'Two chords and a stomp. The change comes every two bars, so you have time to get there.',
    sections: [
      { name: 'Verse', lines: ['[Em] What shall we do with a [Em] drunken sailor,', '[D] what shall we do with a [D] drunken sailor,', '[Em] what shall we do with a [Em] drunken sailor,', '[D] early in the [Em] morning?'] },
      { name: 'Chorus', lines: ['[Em] Way, hey, and [Em] up she rises,', '[D] way, hey, and [D] up she rises,', '[Em] way, hey, and [Em] up she rises,', '[D] early in the [Em] morning.'] },
    ] },
  { id: 'skip-to-my-lou', title: 'Skip to My Lou', by: 'American folk song', bpm: 80, pattern: 'downs4', mood: 'Bright and simple',
    why: 'A and E only, two bars each. Good for making the A–E change automatic.',
    sections: [
      { name: 'Verse', lines: ['[A] Flies in the buttermilk, [A] shoo, fly, shoo,', '[E] flies in the buttermilk, [E] shoo, fly, shoo,', '[A] flies in the buttermilk, [A] shoo, fly, shoo,', '[E] skip to my Lou, my [A] darling.'] },
      { name: 'Chorus', lines: ['[A] Lou, Lou, [A] skip to my Lou,', '[E] Lou, Lou, [E] skip to my Lou,', '[A] Lou, Lou, [A] skip to my Lou,', '[E] skip to my Lou, my [A] darling.'] },
    ] },
  { id: 'whole-world', title: 'He’s Got the Whole World', by: 'Spiritual', bpm: 76, pattern: 'd-du', mood: 'Warm, easy swing',
    why: 'D and A, with one finger that never leaves its string. Listen for the last line, where the change comes sooner.',
    sections: [
      { name: 'Verse', lines: ['He’s got the [D] whole world [D] in his hands, he’s got the', '[A] whole wide world [A] in his hands, he’s got the', '[D] whole world [D] in his hands, he’s got the', '[A] whole world in his [D] hands.'] },
    ] },
  { id: 'swing-low', title: 'Swing Low, Sweet Chariot', by: 'Spiritual', bpm: 66, pattern: 'ballad', mood: 'Slow and wide',
    why: 'Three chords, and your first bars that change half way through.',
    sections: [
      { name: 'Chorus', lines: ['[D] Swing low, sweet [G D] chariot,', '[D] coming for to carry me [A] home.', '[D] Swing low, sweet [G D] chariot,', '[D A] coming for to carry me [D] home.'] },
      { name: 'Verse', lines: ['I [D] looked over Jordan, and [G D] what did I see,', '[D] coming for to carry me [A] home?', 'A [D] band of angels [G D] coming after me,', '[D A] coming for to carry me [D] home.'] },
    ] },
  { id: 'saints', title: 'When the Saints Go Marching In', by: 'New Orleans standard', bpm: 92, pattern: 'downup', mood: 'A street parade',
    why: 'Long stretches of G let you settle into the strum before C and D arrive.',
    sections: [
      { name: 'Verse', lines: ['Oh, when the [G] saints [G] go marching [G] in, [G] oh, when the', '[G] saints go [G] marching [D] in, [D] oh Lord, I', '[G] want to [G] be in that [C] number, [C] when the', '[G] saints go [D] marching [G] in. [G]'] },
    ] },
  { id: 'worried-man', title: 'Worried Man Blues', by: 'Traditional', bpm: 88, pattern: 'faithful', mood: 'Front-porch country',
    why: 'G, C and D with the most useful strum in pop. Sixteen bars, then round again.',
    sections: [
      { name: 'Verse', lines: ['It takes a [G] worried man to [G] sing a worried [G] song. [G] It takes a', '[C] worried man to [C] sing a worried [G] song. [G] It takes a', '[G] worried man to [G] sing a worried [G] song. [G] I’m', '[D] worried now, but I [D] won’t be worried [G] long. [G]'] },
    ] },
  { id: 'jingle-bells', title: 'Jingle Bells', by: 'J. Pierpont, 1857', bpm: 92, pattern: 'downup', mood: 'You know this one',
    why: 'Everyone can sing it, so you will hear at once if a change is late.',
    sections: [
      { name: 'Chorus', lines: ['[G] Jingle bells, [G] jingle bells, [G] jingle all the [G] way!', '[C] Oh, what fun it [G] is to ride in a [A] one-horse open [D] sleigh, hey!', '[G] Jingle bells, [G] jingle bells, [G] jingle all the [G] way!', '[C] Oh, what fun it [G] is to ride in a [D] one-horse open [G] sleigh.'] },
    ] },
  { id: 'silent-night', title: 'Silent Night', by: 'F. X. Gruber, 1818', bpm: 84, pattern: 'waltz', mood: 'Soft, in three',
    why: 'Three beats in a bar. Lean on beat 1 and let the other two float.',
    sections: [
      { name: 'Verse', lines: ['[G] Silent [G] night, [G] holy [G] night,', '[D] all is [D] calm, [G] all is [G] bright,', '[C] round yon [C] virgin, [G] mother and [G] child,', '[C] holy [C] infant so [G] tender and [G] mild,', '[D] sleep in [D] heavenly [G] peace, [G]', '[G] sleep in [D] heavenly [G] peace. [G]'] },
    ] },
  { id: 'auld-lang-syne', title: 'Auld Lang Syne', by: 'Scottish, words by R. Burns', bpm: 80, pattern: 'ballad', mood: 'Arms round shoulders',
    why: 'One change per bar: the steady four-chord workout most pop songs ask for.',
    sections: [
      { name: 'Verse', lines: ['Should [G] auld acquaintance [D] be forgot, and [G] never brought to [C] mind? Should', '[G] auld acquaintance [D] be forgot, and [C D] auld lang [G] syne?'] },
      { name: 'Chorus', lines: ['For [G] auld lang [D] syne, my dear, for [G] auld lang [C] syne, we’ll', '[G] take a cup of [D] kindness yet, for [C D] auld lang [G] syne.'] },
    ] },
  { id: 'amazing-grace', title: 'Amazing Grace', by: 'Hymn, 1779', bpm: 80, pattern: 'waltz', mood: 'Open and slow',
    why: 'Four open chords in three-time. Try it with your thumb instead of a pick.',
    sections: [
      { name: 'Verse', lines: ['A-[G]mazing [G] grace, how [C] sweet the [G] sound, that', '[G] saved a [G] wretch like [D] me. [D] I', '[G] once was [G] lost, but [C] now am [G] found, was', '[Em] blind, but [D] now I [G] see. [G]'] },
    ] },
  { id: 'rising-sun', title: 'House of the Rising Sun', by: 'American folk song', bpm: 58, pattern: 'sixeight', mood: 'Dark, rolling six-eight',
    why: 'Five chords, one per bar, with your F chord in the middle of a real song.',
    sections: [
      { name: 'Verse 1', lines: ['There [Am] is a [C] house in [D] New Or-[F]leans, they', '[Am] call the [C] Rising [E] Sun, [E] and it’s', '[Am] been the [C] ruin of [D] many a poor [F] boy, and', '[Am] God, I [E] know I’m [Am] one. [E]'] },
      { name: 'Verse 2', lines: ['My [Am] mother [C] was a [D] tail-[F]or, she', '[Am] sewed my [C] new blue [E] jeans. [E] My', '[Am] father [C] was a [D] gambling [F] man', '[Am] down in [E] New Or-[Am]leans. [E]'] },
    ] },
  { id: 'one-song-more', title: 'One Song More', by: 'Written for this app', bpm: 84, pattern: 'shuffle', mood: 'Late-night 12-bar',
    why: 'The 12-bar blues with words, so you always know where you are in the form.',
    sections: [
      { name: 'Verse', lines: ['[A7] Came home this evening, [A7] six strings by the door. [A7] [A7]', '[D7] Said I came home this evening, [D7] six strings by the door. [A7] [A7]', '[E7] Fingers say tomorrow, [D7] heart says one song [A7] more. [E7]'] },
    ] },
];

/** "He’s got the [D] whole world [G D] …" → { pickup, bars: [{ chords, words }] } */
export function parseLine(text) {
  const [pickup, ...parts] = text.split('[');
  return { pickup: pickup.trim(), bars: parts.map((part) => {
    const [chords, words] = part.split(']');
    return { chords: chords.split(' '), words: words.trim() };
  }) };
}

export const SONGS = SONGS_DATA.map((song) => {
  const sections = song.sections.map((section) => ({ ...section, lines: section.lines.map(parseLine) }));
  const bars = sections.flatMap((section, s) => section.lines.flatMap((line) => line.bars.map((bar) => ({ ...bar, section: s }))));
  return { ...song, sections, bars, chords: [...new Set(bars.flatMap((bar) => bar.chords))] };
});

export const songById = (id) => SONGS.find((song) => song.id === id);

/** The strokes of one section, when it differs from the song's own pattern. */
export const strokesOf = (song, section) => slotsOf(section.strokes ? { slots: section.strokes } : strumPattern(song.pattern));

// The lesson that teaches each chord, to say which songs are within reach.
const TAUGHT_IN = {
  Em: 'em-am', Am: 'em-am', E: 'e-a-d', A: 'e-a-d', D: 'e-a-d', G: 'g-c', C: 'g-c', Dm: 'changes', F: 'f-sevenths', A7: 'f-sevenths', D7: 'f-sevenths', E7: 'f-sevenths',
};
export const lessonForChord = (chord) => TAUGHT_IN[chord];

/** Jam tracks: a loop to improvise over, with the scale that fits it. */
export const JAMS = [
  { id: 'low-e', name: 'One Low String', key: 'E', scale: 'minorPentatonic', bars: ['Em'], pattern: 'downs4', bpm: 72, from: 0, to: 5, mood: 'One chord. Any open string sounds right.', stage: 1 },
  { id: 'two-lamps', name: 'Two Lamps', key: 'E', scale: 'minorPentatonic', bars: ['Em', 'Em', 'Am', 'Am'], pattern: 'd-du', bpm: 70, from: 0, to: 5, mood: 'Em and Am, slow and moody.', stage: 1 },
  { id: 'slow-blues', name: 'Slow Blues in A', key: 'A', scale: 'blues', bars: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], pattern: 'shuffle', bpm: 66, from: 3, to: 10, mood: 'Twelve bars. Say something, then leave a gap.', stage: 3 },
  { id: 'four-chord', name: 'Four-Chord Sky', key: 'A', scale: 'minorPentatonic', bars: ['Am', 'F', 'C', 'G'], pattern: 'faithful', bpm: 84, from: 3, to: 10, mood: 'The loop behind half the songs on the radio.', stage: 3 },
  { id: 'open-road', name: 'Open Road', key: 'G', scale: 'majorPentatonic', bars: ['G', 'Em', 'C', 'D'], pattern: 'faithful', bpm: 88, from: 0, to: 5, mood: 'Sunny. Stay near the open strings.', stage: 3 },
  { id: 'bright-minor', name: 'Bright Minor', key: 'A', scale: 'dorian', bars: ['Am', 'Am', 'D', 'Am'], pattern: 'chuck', bpm: 92, from: 3, to: 10, mood: 'A Dorian. The F♯ is the note that gives it away.', stage: 6 },
  { id: 'lydian', name: 'Weightless', key: 'C', scale: 'lydian', bars: ['C', 'C', 'D', 'C'], pattern: 'ballad', bpm: 72, from: 2, to: 9, mood: 'C Lydian. Float on the F♯.', stage: 7 },
];
export const jamById = (id) => JAMS.find((jam) => jam.id === id);
