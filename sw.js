// Makes the app work without a connection. Online it always asks the server first, so a deploy shows up on the next visit;
// the saved copy is only used when the server cannot be reached.
// FILES is everything the app needs. `npm test` fails when a file is missing from it.
const CACHE = 'guitar-coach';
const FILES = [
  './',
  'assets/art/barre.svg',
  'assets/art/fret-placement.svg',
  'assets/art/fretting-hand.svg',
  'assets/art/guitar-parts.svg',
  'assets/art/sitting.svg',
  'assets/fonts/mona-sans-latin-wdth-normal.woff2',
  'assets/icon.svg',
  'css/app.css',
  'manifest.webmanifest',
  'js/amp.js',
  'js/audio.js',
  'js/backing.js',
  'js/chordDiagram.js',
  'js/data/chords.js',
  'js/data/curriculum.js',
  'js/data/lessons/chords.js',
  'js/data/lessons/index.js',
  'js/data/lessons/lead.js',
  'js/data/lessons/rhythm.js',
  'js/data/lessons/start.js',
  'js/data/lessons/theory.js',
  'js/data/library.js',
  'js/data/milestones.js',
  'js/data/rhythm.js',
  'js/data/riffs.js',
  'js/data/songs.js',
  'js/dom.js',
  'js/feel.js',
  'js/finish.js',
  'js/fretboard.js',
  'js/guitar.js',
  'js/kit.js',
  'js/lessonLogic.js',
  'js/lifecycle.js',
  'js/main.js',
  'js/merge.js',
  'js/metronome.js',
  'js/mic.js',
  'js/pitch.js',
  'js/plan.js',
  'js/reminder.js',
  'js/songPlayer.js',
  'js/store.js',
  'js/string.js',
  'js/sync.js',
  'js/tab.js',
  'js/takes.js',
  'js/theory.js',
  'js/timer.js',
  'js/tuner.js',
  'js/ui.js',
  'js/vendor/qrcode.js',
  'js/views/chords.js',
  'js/views/drills.js',
  'js/views/explorer.js',
  'js/views/gear.js',
  'js/views/learn.js',
  'js/views/lesson.js',
  'js/views/library.js',
  'js/views/progress.js',
  'js/views/rhythm.js',
  'js/views/session.js',
  'js/views/settings.js',
  'js/views/songs.js',
  'js/views/today.js',
  'js/views/tools.js',
  'js/views/welcome.js',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function answer(request) {
  try {
    // A page load goes through as it is, because it may be redirected. Everything else skips the ten minutes GitHub Pages lets browsers reuse a file.
    const response = await (request.mode === 'navigate' ? fetch(request) : fetch(request.url, { cache: 'no-cache' }));
    if (response.status >= 500) throw new Error(`The server answered ${response.status}`);
    if (response.ok && !response.redirected) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request.url.split('?')[0], copy));
    }
    return response;
  } catch (error) {
    const saved = await caches.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && new URL(event.request.url).origin === self.location.origin) event.respondWith(answer(event.request));
});
