# Guitar Coach

A daily guitar teacher that runs in the browser: a guided session for each day, songs and jams with a band,
39 lessons, a tuner and practice tools. It starts from never having held a guitar and aims at playing in
6 to 12 months. Notes on the guitar are for a Yamaha Pacifica 012 and amp examples are for the Blackstar
ID:CORE V4 family; other amps can use a low-gain clean channel.

No build step and no dependencies. Plain HTML, CSS and JavaScript modules. Progress is saved in the browser's
`localStorage`, and can be synced between browsers through a small server.

## Run it

Needs Node.js 18 or newer (only to serve the files).

```bash
cd guitar-coach
portless            # https://guitar-coach.localhost:<proxy port>, printed on start
# or, without Portless:
npm start           # http://127.0.0.1:4173
```

On a phone on the same Wi-Fi, without Portless:

```bash
HOST=0.0.0.0 npm start      # then open http://<this computer's IP>:4173 on the phone
```

Browsers only allow the microphone on `https` or `localhost`, so over plain `http://<IP>` the microphone
tuner and the "Play it on your guitar" drill are unavailable; everything else works. Progress is stored
per browser, so turn on sync in **Settings**, or copy a transfer link there, to have it on another device.

## Deploy

The app is live at <https://guitar.mihirj.in>, served by GitHub Pages from
<https://github.com/me-heer/guitar>. Pushing to `main` deploys within a minute or two, with
no test step, so run `npm test` before pushing. The DNS record for
`guitar.mihirj.in` in Cloudflare is a DNS-only CNAME to `me-heer.github.io`, so GitHub serves HTTPS
with its own certificate.

### Sync server

Syncing between browsers goes through a Cloudflare Worker in `worker/`, which keeps one merged copy of
progress per sync code in Workers KV. It fits the free plan for personal use: browsers send changes at most
once a minute, and the Worker only writes when something changed. To deploy it, with a Cloudflare API token
made from the "Edit Cloudflare Workers" template:

```bash
cd worker
CLOUDFLARE_API_TOKEN=… npx wrangler deploy    # creates the KV namespace on first deploy and prints the URL
```

It is deployed at <https://guitar-sync.mihirj.workers.dev>, which `SERVER` in `js/sync.js` points to.
The Amp project `mihirj/guitar` holds `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, so its threads can
redeploy with `npx wrangler deploy` in `worker/`. The sync section in Settings stays hidden while
`SERVER` is empty. To try it locally, run
`npx wrangler dev --port 8787` in `worker/` and set `SERVER` to `http://127.0.0.1:8787`.

## What is in it

| Screen | What it does |
| --- | --- |
| **Today** | One button that starts the day's session, the steps in it, the week so far, a riff of the day and songs within reach. New players get a short set-up first. |
| **Session** | Every step opens its tool in place, with a clock, amp settings and a video for when you are stuck. "How did that feel?" sets the tempo for next time. Ends with a note and a recording. Space plays, the arrow keys move between steps. |
| **Learn** | The course: 39 short lessons in 8 stages, drawn down a guitar neck. A second tab lists free lessons by other teachers, and each also shows beside the lesson it helps with. |
| **Songs** | 13 songs to play with a band, 7 jam tracks with the scale lit up on the neck, 19 riffs. |
| **Tools** | Tuner, metronome, strumming, picking, fingerpicking, chord book, one-minute changes, fretboard explorer, drills, amp and guitar notes. |
| **Progress** | Weekly goal, calendar, milestones, recordings, records and notes. |
| **Settings** | Minutes and days, reminder, guitar finish, light or dark, sync, backup. |

The page is painted like the player's guitar. The six finishes are sets of colours at the top of `css/app.css`.

Recordings stay in the browser that made them (IndexedDB). They are not part of sync, transfer links or backups.

### Offline

`sw.js` keeps a copy of the app for use without a connection. Online it always asks the server first, so a
deploy shows up on the next visit. It does not run on `localhost`. A new file has to be added to its list;
`npm test` says so when one is missing.

## Code map

```text
index.html            shell                    manifest.webmanifest   what an installed app looks like
sw.js                 the offline copy
server.mjs            static file server (reads PORT and HOST)
css/app.css           all styling, starting with the guitar finishes
js/main.js            navigation and routes
js/plan.js            what goes into a session (pure)
js/theory.js          notes, intervals, scales, modes, chords, keys, fretboard positions (pure)
js/pitch.js           pitch detection for the tuner (pure)
js/string.js          the sound of a plucked string (pure)
js/audio.js           Web Audio: strings, drums, bass, clicks, a steady clock
js/backing.js         the band behind strumming, songs and jams
js/songPlayer.js      plays a song with chords and words
js/tab.js             tab, strumming and fingerpicking players
js/guitar.js          the strummable guitar and vibrating strings
js/fretboard.js       the SVG neck          js/chordDiagram.js   chord boxes
js/tuner.js           the tuner             js/takes.js          recordings
js/feel.js            "How did that feel?"  js/reminder.js       the calendar file
js/finish.js          guitar finishes and light or dark
js/kit.js             small pieces lessons use to show and play things
js/store.js           progress in localStorage        js/timer.js   practice timer
js/merge.js           combines progress from two browsers (pure; the app and the sync server share it)
js/sync.js            syncing with the sync server    js/vendor/    the QR code encoder
worker/               the sync server, a Cloudflare Worker (deploy it again after changing js/merge.js)
js/data/              chords, rhythm patterns, songs, riffs, the curriculum, the lessons, outside lessons, milestones
js/views/             one file per screen
test/                 node --test
```

## Tests

```bash
npm test
```

The theory tests compare the code against hand-written facts (scale spellings, mode formulas, the five
pentatonic shapes, CAGED patterns, chord fingerings), not against its own output. The practice tests check that
sessions fit the chosen minutes, songs only use chords the course teaches, and riffs stay in their scale.

## Adding a song, riff or lesson

Songs are in `js/data/songs.js`, with chords written into the words: `[G] Jingle bells` is one bar of G and
`[G D]` is a bar that changes half way. Only add songs that are out of copyright or your own. Riffs are one
line of tab each in `js/data/riffs.js`.

For a lesson, add an object to a file in `js/data/lessons/` and put its `id` in a stage in `js/data/curriculum.js`.
A lesson is a list of steps of four kinds: `read` (explain), `do` (try it, then tick the checks),
`choice` (pick an answer) and `tap` (answer on the fretboard). `npm test` checks that every step is
well formed and every check has a reachable right answer.

The font, Mona Sans, is bundled under the SIL Open Font License.
