// Gear: tuner, amp settings for the Blackstar ID:Core V4, and the Yamaha Pacifica 012.
import { h, mount, segmented } from '../dom.js';
import { AMP_PRESETS, ampPanel } from '../amp.js';
import { tuner } from '../tuner.js';
import { page, rich, tabView } from '../ui.js';

const list = (...items) => h('ul', { class: 'tips' }, items.map((item) => h('li', null, rich(item))));

function tunerTab() {
  return h('div', { class: 'stack' },
    h('section', { class: 'card stack' }, tuner({ choose: true })),
    h('section', { class: 'card stack' },
      h('h3', null, 'Tuning well'),
      list(
        'Standard tuning from the thickest string: **E A D G B E**. To lower a string to another tuning, go a little below the new note, then tune up to it.',
        'Always tune **up** to the note. If you go past it, drop below and come up again; the string then holds its pitch better.',
        'Your Pacifica has a **tremolo bridge** that shifts a little as each string’s tension changes. Go round all six strings twice, sometimes three times.',
        'New strings stretch. For the first day or two, expect to retune every few minutes.',
        'Check by ear too: **fret 5** of a string sounds the same as the next thinner open string. The one exception is string 3, where it is **fret 4** that matches open string 2.')),
    h('section', { class: 'card stack' },
      h('h3', null, 'If your amp says ID:CORE V4'),
      list(
        'Hold **REV** for one second. The amp goes silent and the Recall light flashes. If the panel does not match, use the tuner above instead.',
        'Pluck one string at a time. Check the note and octave against the app’s reference tone before using the amp lights to fine-tune.',
        'The effect lights show how close you are: **MOD red** = too high, **DLY green** = in tune, **REV red** = too low.',
        'Press any button to leave the tuner.')));
}

function ampTab() {
  const state = { preset: 'clean' };
  const panel = h('div');
  const paint = () => mount(panel, h('h2', null, AMP_PRESETS.find((p) => p.id === state.preset).name), ampPanel(state.preset));
  paint();
  return h('div', { class: 'stack' },
    h('section', { class: 'card stack' },
      h('h2', null, 'Check the model on your amp'),
      h('p', null, 'These examples fit the Blackstar ID:CORE V4 family. Check the label, not just “V4”. Different panel? Choose a clean channel, low gain and effects off. Start with volume down, then raise it gently.'),
      h('p', { class: 'legend' }, 'On ID:CORE V4, tap Manual only if its light is off. With the light on, the sound follows the knobs. These are starting points, not factory presets. ', h('a', { href: 'https://blackstaramps.com/idcore-v4', target: '_blank', rel: 'noopener' }, 'Blackstar controls and handbooks ↗')),
      segmented(AMP_PRESETS.map((p) => [p.id, p.name]), state.preset, (value) => { state.preset = value; paint(); }, { label: 'Amp setting', cls: 'wrap' }),
      panel),
    h('section', { class: 'card stack' },
      h('h3', null, 'What each control does'),
      h('dl', { class: 'facts' },
        h('dt', null, 'Voice'), h('dd', null, 'Six amp characters, from cleanest to heaviest: Clean Warm, Clean Bright, Crunch, Super Crunch, OD 1, OD 2.'),
        h('dt', null, 'Gain'), h('dd', null, 'How much distortion. Low is clean; high is saturated. Less than you think usually sounds bigger and clearer.'),
        h('dt', null, 'Volume'), h('dd', null, 'How loud. Set it last.'),
        h('dt', null, 'ISF'), h('dd', null, 'The tone control. Fully left is a tighter, more aggressive “American” sound; fully right is a warmer, woodier “British” sound. Start in the middle.'),
        h('dt', null, 'MOD · DLY · REV'), h('dd', null, 'Switch the modulation, delay and reverb effects on and off. The Effect Type knob picks the kind, Effect Level sets how much, and Tap sets the speed. A little reverb is all you need at first.'),
        h('dt', null, 'Manual'), h('dd', null, 'Toggles between Manual mode (what you hear is where the knobs point) and Patch mode (each Voice recalls a saved sound). Hold it for two seconds to save the current sound to the selected Voice.'),
        h('dt', null, 'Power Reduction'), h('dd', null, 'Drops the amp to 1 watt for quiet practice.'),
        h('dt', null, 'CabRig & Phones'), h('dd', null, 'Headphone socket. Plugging in mutes the speakers.'),
        h('dt', null, 'Line In / Streaming'), h('dd', null, 'Plug in your phone with a 3.5 mm cable to play songs or backing tracks through the amp.'))),
    h('section', { class: 'card stack' },
      h('h3', null, 'Habits that help'),
      list(
        '**Learn on the clean setting.** Distortion smooths over buzzes and muted strings, so you stop hearing your mistakes.',
        'Use **crunch** for power chords and riffs, where it belongs.',
        'Practising with **headphones** is fine and lets you play at any hour.',
        'Play this app’s sounds from your phone or laptop speaker, not through the amp’s Line In, so the microphone tuner can still hear the guitar.')));
}

function guitarTab() {
  return h('div', { class: 'stack' },
    h('section', { class: 'card stack' },
      h('h3', null, 'Your Yamaha Pacifica 012'),
      h('dl', { class: 'facts' },
        h('dt', null, 'Pickups'), h('dd', null, 'Two single-coils (neck and middle) and one humbucker (bridge). The humbucker is louder and thicker; the single-coils are brighter and cleaner.'),
        h('dt', null, '5-way switch'), h('dd', null, 'On guitars with this layout the positions run from the bridge end: 1 bridge humbucker, 2 bridge + middle, 3 middle, 4 middle + neck, 5 neck. Check by ear: the bridge position is the brightest and the neck position the roundest.'),
        h('dt', null, 'Volume and tone'), h('dd', null, 'One of each. Leave both on full while learning. Rolling the tone knob down makes the sound darker.'),
        h('dt', null, 'Bridge'), h('dd', null, 'Vintage-style tremolo. The arm changes pitch; you do not need it for these lessons. Check your tuning after using it.'),
        h('dt', null, 'Neck'), h('dd', null, '22 frets, 25½-inch scale. Factory strings are gauge 9–42, a light set that is kind to new fingertips.'))),
    h('section', { class: 'card stack' },
      h('h3', null, 'Which pickup for what'),
      list(
        '**Position 5 or 4** (neck side): clean chords, fingerpicking, warm lead lines.',
        '**Position 3 or 2**: bright, “quacky” funk and clean rhythm.',
        '**Position 1** (bridge humbucker): crunch, power chords, riffs and solos with gain.')),
    h('section', { class: 'card stack' },
      h('h3', null, 'Looking after it'),
      list(
        'Wipe the strings with a dry cloth after playing. They last longer and stay in tune better.',
        'Change strings when they look dull or will not stay in tune: about every two to three months with daily playing.',
        'If strings feel very high above the frets or notes buzz everywhere, a guitar shop “setup” is inexpensive and makes a beginner guitar much easier to play.',
        'Sore fingertips are normal for the first two to three weeks. Sharp pain in the wrist or hand is not: stop, shake out, and check your posture.')));
}

export function gearView({ query }) {
  return page('Gear', 'Tuning, amp settings and what the knobs and switches on your guitar do.',
    tabView([
      ['tuner', 'Tuner', tunerTab],
      ['amp', 'Amp settings', ampTab],
      ['guitar', 'Your guitar', guitarTab],
    ], query));
}
