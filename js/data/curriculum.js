// The plan: eight stages, about 39 weeks at the default pace.
// Each stage has lessons (in order), a daily routine, and checkpoints that say when to move on.
// Routine blocks carry a share of the daily minutes; shares in a stage add up to 1.

const block = (id, title, share, what, href, label) => ({ id, title, share, what, href, label });
const WARM = (what = 'Tune first. Then the 1-2-3-4 exercise, slow and relaxed.') => block('warm', 'Tune and warm up', 0.12, what, '#/rhythm?tab=picking&ex=spider', 'Open the exercise');
const LESSON = (share = 0.25) => block('lesson', 'Lesson', share, 'Do the next lesson. If there is none today, repeat the “play” steps of the last one.', '#/learn', 'Go to lessons');

export const STAGES = [
  {
    id: 1, name: 'First sounds', weeks: 3,
    goal: 'Tune the guitar, hold it and the pick well, read tab and chord boxes, and play Em and Am in time.',
    lessons: ['setup', 'posture', 'tab', 'em-am', 'beat', 'first-song', 'alphabet'],
    routine: [
      block('warm', 'Tune and warm up', 0.15, 'Tune all six strings. Then pick each open string four times, slowly, with the click.', '#/gear?tab=tuner', 'Open the tuner'),
      LESSON(0.3),
      block('chords', 'Em and Am', 0.25, 'Hold each chord and pick its strings one by one until all ring. Then change slowly between them.', '#/chords?tab=changes&a=Em&b=Am', 'Open chord changes'),
      block('rhythm', 'Four downs with the click', 0.2, 'First, clap four beats. Once you know Em and Am, play two bars of each. Finish with the verse and chorus from Evening walk.', '#/rhythm?tab=strum&pattern=downs4&prog=em-am', 'Open the strum player'),
      block('fretboard', 'String names and string 6', 0.1, 'Say the open strings from 6 to 1. When you reach the alphabet lesson, use its neck diagram to find the natural notes on string 6.', '#/learn/alphabet', 'Open the alphabet lesson'),
    ],
    checks: [
      'I can tune all six strings on my own',
      'I can name the open strings from 6 to 1 without thinking',
      'Em and Am ring clean, every string',
      'I can strum four downs per bar at 60 BPM while changing Em ↔ Am',
      'The 1-2-3-4 exercise is clean at 50 BPM',
    ],
  },
  {
    id: 2, name: 'Open chords', weeks: 5,
    goal: 'Eight open chords, changes fast enough for songs, down-up strumming, and the notes on strings 6 and 5.',
    lessons: ['e-a-d', 'downup', 'g-c', 'strings56', 'changes'],
    routine: [
      WARM(),
      LESSON(0.23),
      block('chords', 'One-minute changes', 0.25, 'Three chord pairs, one minute each. Log the counts and beat yesterday. Start with the pair you find hardest.', '#/chords?tab=changes', 'Open one-minute changes'),
      block('rhythm', 'Strumming over a progression', 0.25, 'Down-up patterns over A–D–E and G–C–D. Keep the hand moving through every change.', '#/rhythm?tab=strum&pattern=d-du&prog=g-c-d', 'Open the strum player'),
      block('fretboard', 'Notes on strings 6 and 5', 0.15, 'One or two rounds of “Find the note” on strings 6 and 5.', '#/drills/find', 'Open the drill'),
    ],
    checks: [
      'I can play Em, Am, E, A, D, G, C and Dm from memory',
      '30 changes a minute on three different chord pairs',
      'Down-up strumming over G–C–D at 70 BPM without stopping',
      '80% or better in “Find the note” on strings 6 and 5',
    ],
  },
  {
    id: 3, name: 'Rhythm and first lead', weeks: 5,
    goal: 'The all-purpose strum, F and 7th chords, alternate picking, the major scale, and your first pentatonic shape.',
    lessons: ['faithful', 'alt-picking', 'f-sevenths', 'octaves', 'steps', 'pent1'],
    routine: [
      WARM('Tune. Then the 1-2-3-4 exercise with alternate picking. Log your clean tempo.'),
      LESSON(0.2),
      block('picking', 'Picking and scale', 0.18, 'String-crossing drill, then A minor pentatonic shape 1 up and down with the click.', '#/rhythm?tab=picking&ex=pent1', 'Open picking exercises'),
      block('chords', 'Chord changes', 0.15, 'One-minute changes with C ↔ F (or Fmaj7) and one pair of 7th chords.', '#/chords?tab=changes&a=C&b=F', 'Open one-minute changes'),
      block('rhythm', 'Strum songs', 0.2, 'The “old faithful” pattern over G–Em–C–D and C–G–Am–F.', '#/rhythm?tab=strum&pattern=faithful&prog=g-em-c-d', 'Open the strum player'),
      block('fretboard', 'Fretboard drill', 0.15, '“Find the note” on all strings, using octave shapes from strings 6 and 5.', '#/drills/find', 'Open the drill'),
    ],
    checks: [
      'The “old faithful” strum over G–Em–C–D at 80 BPM',
      'I can use F or Fmaj7 inside a progression',
      'Alternate-picked 1-2-3-4 exercise clean at 80 BPM',
      'A minor pentatonic shape 1 from memory at 70 BPM',
      'I can say the major scale recipe and spell C major and G major',
      'I can find any natural note on any string',
    ],
  },
  {
    id: 4, name: 'Power chords, riffs and blues', weeks: 5,
    goal: 'Movable power chords, palm muting, hammer-ons and pull-offs, the 12-bar blues, intervals, and how chords are built.',
    lessons: ['power', 'intervals', 'legato', 'blues', 'chord-building'],
    routine: [
      WARM('Tune. 1-2-3-4 exercise, then hammer-ons and pull-offs through pentatonic shape 1.'),
      LESSON(0.2),
      block('riffs', 'Power chords and riffs', 0.2, 'Palm-muted riff, then G5–C5–D5 with driving eighths. Use the crunch setting.', '#/rhythm?tab=picking&ex=rock-riff', 'Open riffs'),
      block('blues', '12-bar blues', 0.2, 'Play the 12 bars with shuffle strumming or the shuffle riff. Then improvise over it with shape 1.', '#/rhythm?tab=strum&pattern=shuffle&prog=blues-a', 'Open the blues loop'),
      block('ear', 'Ear training', 0.13, 'One round of the interval drill and one of the chord drill.', '#/drills/ear-interval', 'Open ear drills'),
      block('fretboard', 'Fretboard drill', 0.15, '“Name the note” on all strings, then “Interval shapes”.', '#/drills/name', 'Open the drill'),
    ],
    checks: [
      'I can play a power chord from any root on strings 6 and 5 and name it',
      'Palm-muted riff clean at 100 BPM',
      'The 12-bar blues in A from memory, with a shuffle feel',
      'Hammer-ons and pull-offs sound nearly as loud as picked notes',
      '80% or better on level 1 of the interval ear drill',
      'I can spell any major or minor chord from its scale (1 3 5, 1 ♭3 5)',
    ],
  },
  {
    id: 5, name: 'Barre chords and keys', weeks: 6,
    goal: 'Both barre shapes, the chords that belong to a key, the minor scale, and fingerpicking.',
    lessons: ['barre-e', 'keys', 'fingerpicking', 'barre-a', 'minor'],
    routine: [
      WARM(),
      LESSON(0.2),
      block('barre', 'Barre chords', 0.2, 'Short bursts. Hold a barre chord, pick each string, release, repeat. Then F♯m–Bm–E–A in time.', '#/chords?tab=movable', 'Open movable shapes'),
      block('finger', 'Fingerpicking', 0.15, 'One pattern over Am–C–G–Em. Slow and even.', '#/rhythm?tab=finger', 'Open fingerpicking'),
      block('scale', 'Scales', 0.15, 'A natural minor at fret 5 and A minor pentatonic. Improvise a little over Am–Dm–E.', '#/rhythm?tab=picking&ex=a-minor', 'Open scale exercises'),
      block('theory', 'Keys quiz', 0.18, 'One round of the theory quiz, then the chord ear drill.', '#/drills/theory', 'Open the quiz'),
    ],
    checks: [
      'E-shape and A-shape barre chords ring clean, major and minor',
      'F♯m–Bm–E–A in time at 70 BPM',
      'I can name the I, IV, V and vi chords in C, G, D, A and E',
      'I can find the relative minor of any major key',
      'Two fingerpicking patterns over a four-chord progression',
    ],
  },
  {
    id: 6, name: 'Lead guitar across the neck', weeks: 5,
    goal: 'All five pentatonic shapes in any key, the blues scale, bends, vibrato and sixteenth-note rhythm.',
    lessons: ['five-shapes', 'sixteenths', 'blues-scale', 'bends'],
    routine: [
      WARM('Tune. 1-2-3-4 exercise, then five slow bends, checking each against its target note.'),
      LESSON(0.18),
      block('shapes', 'Pentatonic shapes', 0.22, 'This week’s shape up and down, then link it to the shape below it. Change key every other day.', '#/fretboard?tab=scales&scale=minorPentatonic&root=A', 'Open the shapes'),
      block('improv', 'Improvise', 0.23, 'Loop the 12-bar blues or Am–F–C–G. Short phrases, rests, one bend per phrase.', '#/rhythm?tab=strum&pattern=shuffle&prog=blues-a', 'Open a backing loop'),
      block('rhythm', 'Sixteenth-note strumming', 0.13, 'Muted sixteenths, then the sixteenth groove at a slow tempo.', '#/rhythm?tab=strum&pattern=sixteen&prog=am-f-c-g', 'Open the strum player'),
      block('ear', 'Ear and fretboard', 0.12, 'Interval ear drill, level 2. Then “Name the note”.', '#/drills/ear-interval', 'Open ear drills'),
    ],
    checks: [
      'All five A minor pentatonic shapes from memory',
      'I can link neighbouring shapes with a slide',
      'I can move shape 1 to any key and name it',
      'Whole-step bends reach the target pitch',
      'Sixteenth-note strumming is even at 60 BPM',
      'I can improvise 12 bars with clear phrases and rests',
    ],
  },
  {
    id: 7, name: 'Major scale, modes and 7th chords', weeks: 6,
    goal: 'The major scale in five positions, what the modes are and how they sound, and the 7th chords of a key.',
    lessons: ['caged', 'modes', 'three-nps', 'sevenths'],
    routine: [
      WARM(),
      LESSON(0.18),
      block('scale', 'Major scale patterns', 0.22, 'This week’s pattern, saying the degree numbers. Then connect it to its neighbour.', '#/fretboard?tab=scales&scale=major&root=G', 'Open the patterns'),
      block('modes', 'Mode of the week', 0.2, 'Pick one mode. Look at its formula, play it from one root, and improvise over its two-chord loop.', '#/fretboard?tab=scales&scale=dorian&root=A', 'Open the modes'),
      block('chords', '7th chords', 0.13, 'Cmaj7–Am7–Dm7–G7, then the same idea in G with barre shapes.', '#/rhythm?tab=strum&pattern=faithful&prog=jazzy', 'Open the strum player'),
      block('theory', 'Quiz and ear', 0.15, 'Theory quiz, then the chord ear drill at level 2.', '#/drills/theory', 'Open the quiz'),
    ],
    checks: [
      'All five G major patterns from memory',
      'I can play a major scale pattern in a second key',
      'I can give the formula and parent major scale of each mode',
      'I can hear Dorian against natural minor, and Mixolydian against major',
      'I know the seven 7th chords of a major key',
    ],
  },
  {
    id: 8, name: 'Making music', weeks: 4,
    goal: 'Whole songs from start to finish, improvising with intent, and working things out by ear.',
    lessons: ['improv', 'songs', 'own-practice'],
    routine: [
      WARM(),
      block('lesson', 'Lesson or weak spot', 0.13, 'Do a remaining lesson, or revisit the checkpoint you are least sure about.', '#/learn', 'Go to lessons'),
      block('songs', 'Song in progress', 0.35, 'Work on your current song. Loop the hard bars slowly, then play it through without stopping.', '#/rhythm?tab=metronome', 'Open the metronome'),
      block('improv', 'Improvise', 0.2, 'Over a blues or a four-chord loop. Aim your phrase endings at chord notes.', '#/rhythm?tab=strum&pattern=faithful&prog=am-f-c-g', 'Open a backing loop'),
      block('ear', 'Ear and fretboard', 0.2, 'Any two drills. Or work out a melody you know by ear.', '#/drills', 'Open drills'),
    ],
    checks: [
      'I can play three complete songs from start to finish',
      'I have recorded myself and listened back',
      'I can improvise over a blues and over a major-key progression',
      'I worked out the chords of a simple song by ear',
      'I have my own practice plan for the next month',
    ],
  },
];

export const TOTAL_WEEKS = STAGES.reduce((sum, stage) => sum + stage.weeks, 0);
export const stageById = (id) => STAGES.find((stage) => stage.id === id) ?? STAGES[0];
export const stageOfLesson = (lessonId) => STAGES.find((stage) => stage.lessons.includes(lessonId));
export const LESSON_ORDER = STAGES.flatMap((stage) => stage.lessons);

/** Weeks per stage for a pace given in months (6, 9 or 12). */
export function weeksFor(stage, paceMonths) {
  return Math.max(2, Math.round((stage.weeks * paceMonths * 4.345) / TOTAL_WEEKS));
}

/** Which stage the calendar expects by now, given the start date and pace. */
export function plannedStage(startedOn, paceMonths, today = new Date()) {
  const week = Math.floor((today - new Date(`${startedOn}T00:00:00`)) / (7 * 864e5)) + 1;
  let end = 0;
  for (const stage of STAGES) {
    end += weeksFor(stage, paceMonths);
    if (week <= end) return { week, stage };
  }
  return { week, stage: STAGES.at(-1) };
}

/** Minutes for each block of a routine, adding up to the daily total. */
export function routineMinutes(stage, minutes) {
  const raw = stage.routine.map((b) => Math.max(2, Math.round(b.share * minutes)));
  raw[raw.indexOf(Math.max(...raw))] += minutes - raw.reduce((a, b) => a + b, 0);
  return stage.routine.map((b, i) => ({ ...b, minutes: raw[i] }));
}
