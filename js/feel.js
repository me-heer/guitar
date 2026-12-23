// "How did that feel?" The answer sets the tempo you start from next time.
import { h, mount } from './dom.js';
import { recordFeel } from './store.js';

export const FEELS = [['hard', 'Too hard'], ['right', 'About right'], ['easy', 'Easy']];

/** Asks once, then says what will change. onPick runs after the answer. */
export function feelBar(tempo, onPick) {
  const root = h('div', { class: 'feel', role: 'group', 'aria-label': 'How did that feel?' });
  mount(root, h('b', null, 'How did that feel?'), h('div', { class: 'row' }, FEELS.map(([id, label]) => h('button', {
    type: 'button', class: 'btn', 'data-feel': id,
    onclick: () => {
      const next = recordFeel(tempo.key, tempo.now(), id);
      mount(root, h('span', null, `Next time starts at ${next} BPM.`));
      onPick?.(next);
    },
  }, label))));
  return root;
}
