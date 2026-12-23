// Free lessons by other teachers. Every link was checked and matched to its title on 22 December 2026.
// `lessons` lists the lessons in this app that a resource helps with.
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const JG = 'https://www.justinguitar.com/guitar-lessons/';
const GL = 'https://www.guitarlessons.com/guitar-lessons/';
const res = (title, teacher, kind, url, why, lessons = []) => ({ title, teacher, kind, url, why, lessons });

export const LIBRARY = [
  { id: 'start', name: 'Getting started', from: 1, items: [
    res('Your very first electric guitar lesson', 'Marty Music', 'video', yt('RY3AvEGKfZ0'), 'Someone holding the same kind of guitar as you, starting from zero.', ['setup']),
    res('How to hold the guitar', 'GuitarLessons.com', 'lesson', `${GL}beginner-guitar-quick-start-series/how-to-hold-the-guitar/`, 'Look at where the guitar rests and how relaxed the wrist is.', ['posture']),
    res('How to hold a guitar pick', 'JustinGuitar', 'video', yt('-04Et5qIoa4'), 'The grip is much easier to copy than to read about.', ['posture']),
    res('Get your guitar in tune', 'JustinGuitar', 'video', yt('Q3I1wRc0ikw'), 'What turning the pegs should sound like.', ['setup']),
    res('How to read tab and chord boxes', 'JustinGuitar', 'video', yt('4-JTCASlh-w'), 'The two kinds of diagram you will see everywhere.', ['tab']),
    res('ID:CORE V4 controls and handbook', 'Blackstar', 'reference', 'https://blackstaramps.com/idcore-v4/', 'The maker’s own guide to the amp the Gear screen describes.', ['setup']),
  ] },
  { id: 'chords', name: 'Chords and changes', from: 1, items: [
    res('The E minor chord', 'JustinGuitar', 'lesson', `${JG}the-e-minor-chord-b1-302`, 'Two fingers, shown close up.', ['em-am']),
    res('The A minor chord', 'JustinGuitar', 'lesson', `${JG}the-a-minor-chord-b1-303`, 'What to do when string 1 will not ring.', ['em-am']),
    res('A, D and E: changes with anchor fingers', 'JustinGuitar', 'video', yt('pBacbX9yefA'), 'Which finger stays down, and why that makes changes quick.', ['e-a-d']),
    res('One-minute changes', 'JustinGuitar', 'video', yt('qXK_If0QzDM'), 'The exercise this app times for you, explained by the teacher known for it.', ['changes', 'g-c']),
    res('The easiest F chord lesson', 'JustinGuitar', 'video', yt('4cR1sa1_d_8'), 'Thumb, wrist and rotation: the three things that fix a buzzing F.', ['f-sevenths', 'barre-e']),
    res('Asus, Dsus and Esus chords', 'JustinGuitar', 'video', yt('16d6nx_pSrs'), 'Small moves that make open chords sing.', ['chord-building']),
  ] },
  { id: 'rhythm', name: 'Strumming and timing', from: 1, items: [
    res('Four downs in a bar', 'JustinGuitar', 'video', yt('NNl9OpLQzmk'), 'Watch the hand keep moving between strums.', ['beat', 'first-song']),
    res('A groovy strum in three steps', 'JustinGuitar', 'video', yt('ImPcqr6w6zM'), 'Builds one pattern up a layer at a time.', ['downup']),
    res('The strumming pattern (Old Faithful)', 'JustinGuitar', 'lesson', `${JG}the-strumming-pattern-b1-404`, 'If you only learn one strum, his argument goes, learn this one.', ['faithful']),
    res('Make beats', 'Ableton Learning Music', 'interactive', 'https://learningmusic.ableton.com/make-beats/make-beats.html', 'Tap out a drum beat in the browser and hear what a groove is made of.', ['beat', 'sixteenths']),
  ] },
  { id: 'riffs', name: 'Riffs, power chords and blues', from: 4, items: [
    res('Power chords', 'Marty Music', 'video', yt('tWhmSvp1YUY'), 'On an electric, with the sound you are after.', ['power']),
    res('Power chords, part 1', 'JustinGuitar', 'video', yt('trf80-R41X8'), 'Slower and more detailed on muting.', ['power']),
    res('How rock players palm mute', 'JustinGuitar', 'video', yt('5H7Q6dSxuQc'), 'A few millimetres of hand position make all the difference.', ['power']),
    res('Muting unwanted notes', 'JustinGuitar', 'video', yt('4SPgTAAiPw4'), 'The skill that separates noise from tone once you add gain.', ['power', 'alt-picking']),
    res('How to play the 12-bar blues', 'JustinGuitar', 'video', yt('rLm99QI8eWs'), 'The form, then the quick change and the slow change.', ['blues']),
    res('12-bar blues for beginners', 'Marty Music', 'video', yt('XFuXLSIYH7s'), 'Adds the classic riff, a turnaround and an ending.', ['blues']),
    res('The basic 12-bar blues riff', 'GuitarLessons.com', 'lesson', `${GL}blues-guitar-quick-start-series/the-basic-12-bar-blues-riff/`, 'The same shuffle as the riff in this app, on video.', ['blues']),
    res('Gain, overdrive, distortion and fuzz', 'JustinGuitar', 'video', yt('_ZxZfbkW86M'), 'What those amp words mean, with examples.', ['power']),
  ] },
  { id: 'lead', name: 'Lead guitar', from: 3, items: [
    res('Three tips for alternate picking', 'JustinGuitar', 'video', yt('q8SHmo1-dac'), 'Short, and the third tip is the one people skip.', ['alt-picking']),
    res('The first scale for blues guitar', 'JustinGuitar', 'video', yt('EILFkSGNkdA'), 'Minor pentatonic shape 1, the way it is used.', ['pent1']),
    res('Hammer-ons', 'GuitarLessons365', 'video', yt('X8Hf6clZfU0'), 'How hard is hard enough.', ['legato']),
    res('Pull-offs', 'GuitarLessons365', 'video', yt('JCq1r_3JpUs'), 'The sideways flick, close up.', ['legato']),
    res('Five positions of the minor pentatonic', 'JustinGuitar', 'video', yt('ZHBomQaAvQo'), 'All five shapes in one sitting.', ['five-shapes']),
    res('String bending technique', 'JustinGuitar', 'lesson', `${JG}string-bending-technique-te-106`, 'Why the bend comes from the arm, and how to land it in tune.', ['bends']),
    res('Guitar bends for beginners', 'GuitarLessons365', 'video', yt('aSUvcux5sDM'), 'A second explanation, if the first does not click.', ['bends']),
  ] },
  { id: 'theory', name: 'Fretboard, ear and theory', from: 1, items: [
    res('Open notes on the guitar', 'JustinGuitar', 'video', yt('Abrd0c92xRE'), 'The notes in the first few frets, put to use.', ['alphabet', 'strings56']),
    res('Fretboard note trainer', 'musictheory.net', 'interactive', 'https://www.musictheory.net/exercises/fretboard', 'Endless note questions, with settings for strings and frets.', ['strings56', 'octaves']),
    res('Mastering octaves', 'GuitarLessons365', 'video', yt('XsQ6WFJweyU'), 'The shapes that unlock the whole neck, used as a sound.', ['octaves']),
    res('Music theory that isn’t boring', 'Lightnote', 'interactive', 'https://www.lightnote.co/', 'See and hear why some notes sound good together.', ['steps', 'intervals', 'chord-building']),
    res('Interval ear training', 'ToneDear', 'interactive', 'https://tonedear.com/ear-training/intervals', 'More of the ear drill, with every interval you like.', ['intervals']),
    res('Interactive circle of fifths', 'muted.io', 'interactive', 'https://muted.io/circle-of-fifths/', 'Click a key and see its chords.', ['keys', 'minor']),
    res('Chord namer', 'Oolimo', 'interactive', 'https://www.oolimo.com/en/guitar-chords/analyze', 'Put your fingers on a drawn neck and find out what you are playing.', ['chord-building', 'sevenths']),
    res('Chords behind real songs', 'Hooktheory', 'interactive', 'https://www.hooktheory.com/theorytab', 'Search a song you like and see how its chords fit the key.', ['songs', 'keys', 'modes']),
  ] },
  { id: 'courses', name: 'Whole courses', from: 1, items: [
    res('Beginner guitar course, grade 1', 'JustinGuitar', 'course', 'https://www.youtube.com/playlist?list=PLlwfspJqZ126JHOY5rTkKCSAp2Ua907-v', 'The best-known free course. It covers much the same ground as stages 1 and 2.'),
    res('Beginner guitar course, grade 2', 'JustinGuitar', 'course', 'https://www.youtube.com/playlist?list=PLlwfspJqZ127Mf3ilux771YB9BYgEu917', 'A good companion to stages 3 to 5.'),
    res('Song lessons', 'JustinGuitar', 'course', 'https://www.justinguitar.com/songs', 'Hundreds of well-known songs, sorted by difficulty.', ['songs']),
    res('A five-minute daily routine', 'Marty Music', 'video', yt('9QPZUf41FT4'), 'For the days when five minutes is what you have.', ['own-practice']),
  ] },
];

const ALL = LIBRARY.flatMap((group) => group.items);

/** Other teachers on the subject of a lesson in this app. */
export const resourcesFor = (lessonId) => ALL.filter((item) => item.lessons.includes(lessonId));
