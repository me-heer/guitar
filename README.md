# Guitar Coach

A daily guitar teacher that runs in the browser. Built for a complete beginner with an electric guitar
(Yamaha Pacifica 012), aiming to play in 6 to 12 months. Model-specific amp examples are for the Blackstar ID:CORE V4 family; other amps can use a low-gain clean channel.

No backend, no build step, no dependencies. Plain HTML, CSS and JavaScript modules. Progress is saved in
the browser's `localStorage`.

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
per browser, so use **Progress → Export / Import** to move it between devices.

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
redeploy with `npx wrangler deploy` in `worker/`. The sync section on the Progress page stays hidden while
`SERVER` is empty. To try it locally, run
`npx wrangler dev --port 8787` in `worker/` and set `SERVER` to `http://127.0.0.1:8787`.

## What is in it

| Screen | What it does |
| --- | --- |
| **Today** | The daily routine for your stage, a timer per block, the next lesson, and the stage checkpoints. |
| **Learn** | 39 short lessons in 8 stages, including a two-chord verse, chorus and ending, and lead practice over changing chords. |
| **Fretboard** | Major, natural/harmonic/melodic minor, all seven major-scale modes, major/minor pentatonic and blues in any key; chord tones, intervals and the circle of fifths. |
| **Chords** | Open chords with fingering and tips, movable power and barre shapes, one-minute chord changes. |
| **Rhythm** | Metronome, strumming patterns, fingerpicking patterns, picking exercises and riffs as playable tab. |
| **Drills** | Find/name notes, interval shapes, play-it (microphone), ear training, theory quiz. |
| **Gear** | Tuner (reference tones and microphone), amp settings, notes on the guitar. |
| **Progress** | Streak, calendar, records, settings, backup. |

## Code map

```text
index.html            shell
server.mjs            static file server (reads PORT and HOST)
css/app.css           all styling
js/theory.js          notes, intervals, scales, modes, chords, keys, fretboard positions (pure)
js/pitch.js           pitch detection for the tuner (pure)
js/audio.js           Web Audio: plucked notes, strums, clicks, a steady clock
js/fretboard.js       the SVG neck          js/chordDiagram.js   chord boxes
js/tab.js             tab, strumming and fingerpicking players
js/kit.js             small pieces lessons use to show and play things
js/store.js           progress in localStorage        js/timer.js   practice timer
js/merge.js           combines progress from two browsers (pure; the app and the sync server share it)
js/sync.js            syncing with the sync server    js/vendor/    the QR code encoder
worker/               the sync server, a Cloudflare Worker
js/data/              chords, rhythm patterns, exercises, the curriculum, the lessons
js/views/             one file per screen
test/                 node --test: theory facts, fingerings, lesson and plan integrity
```

## Tests

```bash
npm test
```

The theory tests compare the code against hand-written facts (scale spellings, mode formulas, the five
pentatonic shapes, CAGED patterns, chord fingerings), not against its own output.

## Adding a lesson

Add an object to a file in `js/data/lessons/` and put its `id` in a stage in `js/data/curriculum.js`.
A lesson is a list of steps of four kinds: `read` (explain), `do` (try it, then tick the checks),
`choice` (pick an answer) and `tap` (answer on the fretboard). `npm test` checks that every step is
well formed and every check has a reachable right answer.

Fonts (Fraunces, Atkinson Hyperlegible, JetBrains Mono) are bundled under the SIL Open Font License.
