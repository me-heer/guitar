// Progress: streak, time, the calendar, records, and settings.
import { h, mount, segmented, select } from '../dom.js';
import { setVolume } from '../audio.js';
import { onLeave } from '../lifecycle.js';
import { dayKey, practised, store, streak, totalSeconds } from '../store.js';
import { sync } from '../sync.js';
import { pretty } from '../theory.js';
import { page, setQuery } from '../ui.js';
import qrcode from '../vendor/qrcode.js';
import { STAGES } from '../data/curriculum.js';
import { LESSONS } from '../data/lessons/index.js';
import { EXERCISES } from '../data/rhythm.js';
import { DRILLS } from './drills.js';

const WEEKS = 16;
const hoursText = (seconds) => (seconds >= 3600 ? `${(seconds / 3600).toFixed(1)} h` : `${Math.round(seconds / 60)} min`);

function calendar() {
  const s = store.state;
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7); // Monday, 16 weeks back
  const columns = [];
  for (let w = 0; w < WEEKS; w++) {
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const day = s.days[dayKey(date)];
      const minutes = Math.floor((day?.seconds || 0) / 60);
      const level = date > today ? 'future' : !practised(day) ? 0 : minutes >= s.settings.minutes ? 3 : minutes >= s.settings.minutes / 2 ? 2 : 1;
      cells.push(h('i', { class: `cal-cell l${level}`, title: `${date.toLocaleDateString()}: ${minutes} min` }));
    }
    columns.push(h('div', { class: 'cal-col' }, cells));
  }
  return h('div', { class: 'stack-s' },
    h('div', { class: 'cal', role: 'img', 'aria-label': `Practice calendar for the last ${WEEKS} weeks` }, columns),
    h('p', { class: 'legend' }, `Last ${WEEKS} weeks, Monday at the top. Darker means closer to your daily goal.`));
}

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

export function progressView({ query }) {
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
    const days = Object.values(s.days).filter(practised).length;
    const lessonsDone = LESSONS.filter((l) => s.lessons[l.id]?.done).length;
    const changes = Object.entries(s.records.changes).map(([key, rows]) => [key.split('|').map(pretty).join(' ↔ '), Math.max(...rows.map((r) => r.count)), rows.at(-1).count]);
    const tempos = Object.entries(s.records.tempo).map(([id, rows]) => [EXERCISES.find((e) => e.id === id)?.name ?? id, Math.max(...rows.map((r) => r.bpm)), rows.at(-1).bpm]);
    const drills = DRILLS.filter((d) => s.drills[d.id]);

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
      h('header', { class: 'page-head' }, h('h1', null, 'Progress'), h('p', { class: 'lead' }, `Started ${new Date(`${s.startedOn}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}. Everything here is saved in this browser only.`)),
      h('div', { class: 'stats four' },
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, streak()), h('span', null, 'days in a row')),
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, days), h('span', null, 'days practised')),
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, hoursText(totalSeconds())), h('span', null, 'on the timer')),
        h('div', { class: 'stat' }, h('b', { class: 'mono' }, `${lessonsDone}/${LESSONS.length}`), h('span', null, 'lessons done'))),
      h('section', { class: 'card stack' }, h('h2', null, 'Calendar'), calendar()),
      h('section', { class: 'card stack' },
        h('h2', null, 'Stages'),
        h('ol', { class: 'ladder' }, STAGES.map((stage) => {
          const done = stage.lessons.filter((id) => s.lessons[id]?.done).length;
          const checks = stage.checks.filter((_, i) => s.checks[`${stage.id}:${i}`]).length;
          return h('li', { class: stage.id === s.stage ? 'now' : stage.id < s.stage ? 'past' : '' },
            h('span', { class: 'stage-num mono' }, stage.id),
            h('span', { class: 'stage-name' }, h('b', null, stage.name), h('small', null, `${done} of ${stage.lessons.length} lessons · ${checks} of ${stage.checks.length} checkpoints`)),
            h('span', { class: 'bar small' }, h('i', { style: `width: ${((done + checks) / (stage.lessons.length + stage.checks.length)) * 100}%` })));
        }))),
      h('section', { class: 'card stack' },
        h('h2', null, 'Records'),
        changes.length + tempos.length + drills.length === 0 && h('p', { class: 'legend' }, 'Nothing logged yet. Scores from one-minute changes, clean tempos and drill rounds appear here.'),
        changes.length > 0 && [h('h3', null, 'Chord changes in one minute'), h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
          h('thead', null, h('tr', null, h('th', null, 'Pair'), h('th', null, 'Best'), h('th', null, 'Latest'))),
          h('tbody', null, changes.map(([name, best, last]) => h('tr', null, h('td', null, name), h('td', { class: 'mono' }, best), h('td', { class: 'mono' }, last))))))],
        tempos.length > 0 && [h('h3', null, 'Clean tempo (BPM)'), h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
          h('thead', null, h('tr', null, h('th', null, 'Exercise'), h('th', null, 'Best'), h('th', null, 'Latest'))),
          h('tbody', null, tempos.map(([name, best, last]) => h('tr', null, h('td', null, name), h('td', { class: 'mono' }, best), h('td', { class: 'mono' }, last))))))],
        drills.length > 0 && [h('h3', null, 'Drills'), h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
          h('thead', null, h('tr', null, h('th', null, 'Drill'), h('th', null, 'Rounds'), h('th', null, 'Overall'), h('th', null, 'Best round'))),
          h('tbody', null, drills.map((d) => { const r = s.drills[d.id]; return h('tr', null, h('td', null, d.name), h('td', { class: 'mono' }, r.rounds), h('td', { class: 'mono' }, `${Math.round((r.correct / r.total) * 100)}%`), h('td', { class: 'mono' }, `${r.best}%`)); }))))]),
      h('section', { class: 'card stack' },
        h('h2', null, 'Settings'),
        h('div', { class: 'controls' },
          h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Minutes a day'),
            segmented([[15, '15'], [30, '30'], [45, '45'], [60, '60']], s.settings.minutes, (v) => { store.update((st) => { st.settings.minutes = Number(v); }); paint(); }, { label: 'Minutes a day' })),
          h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Plan length'),
            segmented([[6, '6 months'], [9, '9 months'], [12, '12 months']], s.settings.pace, (v) => { store.update((st) => { st.settings.pace = Number(v); }); paint(); }, { label: 'Plan length' })),
          select('Current stage', STAGES.map((stage) => [stage.id, `${stage.id}. ${stage.name}`]), s.stage, (v) => { store.update((st) => { st.stage = Number(v); }); paint(); }),
          h('label', { class: 'field' }, h('span', { class: 'legend' }, 'App volume'),
            h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.settings.volume, oninput: (e) => { const value = Number(e.target.value); setVolume(value); store.update((st) => { st.settings.volume = value; }); } }))),
        h('p', { class: 'legend' }, 'The plan length only changes how many weeks each stage is expected to take. Move on when the checkpoints are true.')),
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
