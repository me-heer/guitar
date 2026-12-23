// Settings: practice goals, the look, sync between devices and backups.
import { h, mount, segmented, select } from '../dom.js';
import { setVolume } from '../audio.js';
import { finishPicker } from '../finish.js';
import { onLeave } from '../lifecycle.js';
import { LENGTHS } from '../plan.js';
import { reminderControl } from '../reminder.js';
import { dayKey, store } from '../store.js';
import { sync } from '../sync.js';
import { setQuery } from '../ui.js';
import qrcode from '../vendor/qrcode.js';
import { STAGES } from '../data/curriculum.js';

/** A labelled row of choices that saves itself. */
const pick = (label, options, current, change) => h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, label),
  segmented(options, current, (value) => store.update((s) => change(s, value)), { label }));

/** The link as a QR code for a phone camera, or null when it holds more than a QR code can. */
function qrOf(link) {
  const qr = qrcode(0, 'L');
  const [, address, code] = link.match(/^(.*=)(\d+)$/);
  qr.addData(address);
  qr.addData(code, 'Numeric');
  try { qr.make(); } catch { return null; }
  const size = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return h('svg', { class: 'transfer-qr', viewBox: `0 0 ${size + 8} ${size + 8}`, role: 'img', 'aria-label': 'QR code of the transfer link', 'shape-rendering': 'crispEdges',
    style: `max-width: ${Math.max(300, (size + 8) * 3)}px` },
    h('rect', { width: size + 8, height: size + 8, fill: '#fff' }), h('path', { d, fill: '#000' }));
}

export function settingsView({ query }) {
  const root = h('div', { class: 'stack-l' });
  let incoming = query.get('import');
  let joining = query.get('sync') === sync.code ? null : query.get('sync');
  let transferLink = '';
  const syncLine = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const paintSyncLine = (st = sync.status) => {
    syncLine.className = `feedback${st.state === 'error' ? ' bad' : st.state === 'ok' ? ' good' : ''}`;
    syncLine.textContent = st.state === 'off' ? ''
      : st.state === 'error' ? st.error
        : st.state === 'ok' ? `In sync. Last synced at ${st.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : 'Syncing…';
  };
  paintSyncLine();
  onLeave(sync.on(paintSyncLine));
  // Repaint when synced progress arrives, unless someone is typing or dragging a control.
  onLeave(store.on(() => { if (document.activeElement?.tagName !== 'INPUT') paint(); }));

  /** A button that runs `action`, shows its error under the card, and repaints on success. */
  const act = (label, cls, action, note) => h('button', {
    type: 'button', class: `btn ${cls}`,
    onclick: async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try { await action(); setVolume(store.state.settings.volume); paint(); } catch (error) { note.className = 'feedback bad'; note.textContent = error.message; button.disabled = false; }
    },
  }, label);

  const joinCard = () => {
    const note = h('p', { class: 'feedback', 'aria-live': 'polite' });
    return h('section', { class: 'card stack' },
      h('h2', null, 'Sync this browser'),
      h('p', null, sync.code
        ? 'This link connects this browser to a different sync code. Progress here is combined with that code\'s progress, and this browser stops syncing with its current code.'
        : 'This link connects this browser to your other browsers. Progress here and there is combined, and stays in step from now on.'),
      h('div', { class: 'row' },
        act('Start syncing', 'primary', async () => { await sync.join(joining); joining = null; setQuery({}); }, note),
        h('button', { type: 'button', class: 'btn', onclick: () => { joining = null; setQuery({}); paint(); } }, 'Not now')),
      note);
  };

  const syncCard = () => {
    const note = h('p', { class: 'feedback', 'aria-live': 'polite' });
    if (!sync.code) {
      const input = h('input', { type: 'text', class: 'transfer-link', inputmode: 'numeric', autocomplete: 'off', placeholder: '36-digit sync code', 'aria-label': 'Sync code' });
      return h('section', { class: 'card stack' },
        h('h2', null, 'Sync between browsers'),
        h('p', null, 'Keep this browser, your phone and any other browser up to date with each other automatically. Practice on any of them is combined.'),
        h('div', { class: 'row' }, act('Turn on sync', 'primary', () => sync.start(), note)),
        h('p', { class: 'legend' }, 'Already syncing somewhere else? Scan its sync QR code, open its sync link, or enter its code here:'),
        h('div', { class: 'row' }, input, act('Join', '', () => sync.join(input.value), note)),
        note);
    }
    const link = sync.link();
    return h('section', { class: 'card stack' },
      h('h2', null, 'Sync between browsers'),
      h('p', null, 'This browser is syncing. To add your phone, scan this QR code with its camera. To add another browser, open the sync link there.'),
      syncLine,
      h('div', { class: 'stack-s' },
        h('input', { type: 'text', class: 'transfer-link', readonly: true, value: link, 'aria-label': 'Sync link', onfocus: (e) => e.target.select() }),
        h('div', { class: 'row' },
          h('button', {
            type: 'button', class: 'btn',
            onclick: async (e) => { e.currentTarget.textContent = await navigator.clipboard?.writeText(link).then(() => 'Copied', () => 'Copy failed: select the link above'); },
          }, 'Copy sync link'),
          act('Sync now', '', () => sync.resume(), note),
          h('button', { type: 'button', class: 'btn', onclick: () => { sync.stop(); paint(); } }, 'Stop syncing this browser')),
        qrOf(link)),
      h('p', { class: 'legend' }, 'Anyone with this link or code can see and change your progress, so share it only with your own devices.'),
      note);
  };
  const transferCard = () => {
    const status = h('p', { class: 'feedback', 'aria-live': 'polite' });
    return h('section', { class: 'card stack' },
      h('h2', null, 'Load progress from another browser'),
      h('p', null, 'This link carries progress from another browser. Loading it replaces everything saved in this browser.'),
      h('div', { class: 'row' },
        h('button', {
          type: 'button', class: 'btn primary',
          onclick: async () => {
            try {
              await store.importTransferCode(incoming);
              setVolume(store.state.settings.volume);
              incoming = null;
              setQuery({});
              paint();
            } catch (error) { status.className = 'feedback bad'; status.textContent = error.message; }
          },
        }, 'Load this progress'),
        h('button', { type: 'button', class: 'btn', onclick: () => { incoming = null; setQuery({}); paint(); } }, 'Keep my progress')),
      status);
  };
  const paint = () => {
    const s = store.state;

    const fileInput = h('input', {
      type: 'file', accept: 'application/json', hidden: true,
      onchange: async (e) => {
        const [file] = e.target.files;
        if (!file) return;
        try { store.importJson(await file.text()); setVolume(store.state.settings.volume); paint(); } catch (error) { alert(error.message); }
      },
    });

    mount(root,
      incoming && transferCard(),
      joining && sync.available && joinCard(),
      h('header', { class: 'page-head' }, h('h1', null, 'Settings'), h('p', { class: 'lead' }, 'Everything is saved in this browser. Turn on sync to have it on your phone too.')),
      h('section', { class: 'card stack-l' },
        h('h2', null, 'Practice'),
        h('div', { class: 'controls' },
          pick('Minutes a day', LENGTHS.map((n) => [n, String(n)]), s.settings.minutes, (st, v) => { st.settings.minutes = Number(v); }),
          pick('Days a week', [3, 4, 5, 6, 7].map((n) => [n, String(n)]), s.settings.days ?? 4, (st, v) => { st.settings.days = Number(v); }),
          select('Stage', STAGES.map((stage) => [stage.id, `${stage.id}. ${stage.name}`]), s.stage, (v) => { store.update((st) => { st.stage = Number(v); }); paint(); }),
          reminderControl()),
        pick('Length of the whole course', [[6, '6 months'], [9, '9 months'], [12, '12 months']], s.settings.pace, (st, v) => { st.settings.pace = Number(v); })),
      h('section', { class: 'card stack-l' },
        h('h2', null, 'Look and sound'),
        h('div', { class: 'controls' },
          h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Your guitar’s finish'), finishPicker()),
          pick('Light', [['auto', 'Follow device'], ['light', 'Light'], ['dark', 'Dark']], s.settings.theme ?? 'auto', (st, v) => { st.settings.theme = v; }),
          h('label', { class: 'field' }, h('span', { class: 'legend' }, 'Volume'),
            h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.settings.volume, oninput: (e) => { const value = Number(e.target.value); setVolume(value); store.update((st) => { st.settings.volume = value; }); } })))),
      sync.available && syncCard(),
      h('section', { class: 'card stack' },
        h('h2', null, 'Move or back up progress'),
        h('p', null, 'To copy progress once without syncing, open a transfer link in the other browser or scan its QR code with your phone camera. The link holds your progress as it is now, and loading it replaces the progress there.'),
        h('div', { class: 'row' },
          h('button', {
            type: 'button', class: 'btn primary',
            onclick: async (e) => {
              transferLink = `${location.origin}${location.pathname}#/progress?import=${await store.transferCode()}`;
              const copied = await navigator.clipboard?.writeText(transferLink).then(() => true, () => false);
              paint();
              if (copied) root.querySelector('.transfer-copied').textContent = 'Copied. Paste it into the other browser.';
            },
          }, 'Copy transfer link')),
        transferLink && h('div', { class: 'stack-s' },
          h('input', { type: 'text', class: 'transfer-link', readonly: true, value: transferLink, 'aria-label': 'Transfer link', onfocus: (e) => e.target.select() }),
          h('span', { class: 'legend transfer-copied', 'aria-live': 'polite' }),
          qrOf(transferLink) ?? h('p', { class: 'legend' }, 'Your progress is too big for a QR code. Send the link to your phone instead, or use a file below.')),
        h('p', { class: 'legend' }, 'Or keep a file copy:'),
        h('div', { class: 'row' },
          h('button', {
            type: 'button', class: 'btn',
            onclick: () => {
              const url = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' }));
              h('a', { href: url, download: `guitar-coach-${dayKey()}.json` }).click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            },
          }, 'Export progress'),
          h('button', { type: 'button', class: 'btn', onclick: () => fileInput.click() }, 'Import progress'), fileInput,
          h('button', {
            type: 'button', class: 'btn danger',
            onclick: () => {
              if (!confirm(sync.code ? 'Delete all progress in this browser and stop syncing it? Your other browsers keep their progress.' : 'Delete all progress in this browser? This cannot be undone.')) return;
              sync.stop();
              store.reset();
              paint();
            },
          }, 'Reset everything'))));
  };
  paint();
  return root;
}
