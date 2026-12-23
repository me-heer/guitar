// Recordings of your own playing. They stay in this browser (IndexedDB) and are not part of sync or backups.
import { audioContext } from './audio.js';
import { h, mount } from './dom.js';
import { onLeave } from './lifecycle.js';
import { micAvailable, micErrorText } from './mic.js';
import { dayKey } from './store.js';

const LONGEST = 180; // seconds

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('guitar-coach', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('takes', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('takes', mode);
      const request = action(tx.objectStore('takes'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

/** Every take, newest first. An empty list when the browser has no storage to offer. */
export const allTakes = () => run('readonly', (s) => s.getAll()).then((list) => list.sort((a, b) => b.id - a.id), () => []);
const save = (take) => run('readwrite', (s) => s.put(take));
const remove = (id) => run('readwrite', (s) => s.delete(id));

const dateText = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function takeRow(take, note, onRemove) {
  const url = URL.createObjectURL(take.blob);
  onLeave(() => URL.revokeObjectURL(url));
  return h('li', { class: 'take' },
    h('span', null, h('b', null, take.title), h('small', { class: 'legend' }, note ? `${note} · ${dateText(take.day)}` : dateText(take.day))),
    h('audio', { controls: true, src: url, preload: 'metadata' }),
    h('button', { type: 'button', class: 'btn small quiet', onclick: async () => { if (confirm(`Delete this take of ${take.title}?`)) { await remove(take.id); onRemove(); } } }, 'Delete'));
}

/** All takes, grouped by piece, with the first and latest side by side: the point is to hear the difference. */
export function takeShelf() {
  const root = h('div', { class: 'stack' });
  const paint = async () => {
    const takes = await allTakes();
    const pieces = [...new Set(takes.map((t) => t.title))];
    mount(root, takes.length === 0
      ? h('p', { class: 'legend' }, 'No takes yet. Record one at the end of a session or on any song, then again in a month.')
      : h('ul', { class: 'takes' }, pieces.flatMap((title) => {
        const list = takes.filter((t) => t.title === title);
        return list.map((take, i) => takeRow(take, list.length < 2 ? '' : i === 0 ? 'Latest' : i === list.length - 1 ? 'First' : '', paint));
      })));
  };
  paint();
  return root;
}

/** A record button for one piece, with its last take underneath. */
export function recorder(title) {
  const root = h('div', { class: 'stack-s recorder' });
  const list = h('ul', { class: 'takes' });
  const message = h('span', { class: 'legend', 'aria-live': 'polite' });
  let active = null;

  const paintLast = async () => {
    const takes = (await allTakes()).filter((t) => t.title === title);
    mount(list, takes.slice(0, 1).map((take) => takeRow(take, 'Latest', paintLast)));
  };

  const start = async () => {
    try {
      audioContext();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const media = new MediaRecorder(stream);
      const parts = [];
      const began = Date.now();
      const clock = setInterval(() => {
        const seconds = Math.floor((Date.now() - began) / 1000);
        message.textContent = `Recording, ${seconds} s`;
        if (seconds >= LONGEST) stop();
      }, 500);
      media.ondataavailable = (event) => parts.push(event.data);
      media.onstop = async () => {
        clearInterval(clock);
        for (const track of stream.getTracks()) track.stop();
        try {
          await save({ id: began, title, day: dayKey(), blob: new Blob(parts, { type: media.mimeType }) });
          message.textContent = 'Saved on this device.';
        } catch { message.textContent = 'This browser would not store the recording.'; }
        paintLast();
      };
      media.start();
      active = media;
      message.textContent = 'Recording';
      button.textContent = 'Stop recording';
      button.classList.add('recording');
    } catch (error) { message.textContent = micErrorText(error); }
  };
  const stop = () => {
    if (active?.state === 'recording') active.stop();
    active = null;
    button.textContent = 'Record a take';
    button.classList.remove('recording');
  };
  const button = h('button', { type: 'button', class: 'btn', onclick: () => (active ? stop() : start()) }, 'Record a take');
  onLeave(stop);
  paintLast();
  mount(root, micAvailable() && window.MediaRecorder
    ? h('div', { class: 'row' }, button, message)
    : h('p', { class: 'legend' }, 'Recording needs a secure page (https) and a browser that can record audio.'), list);
  return root;
}
