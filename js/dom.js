// A tiny hyperscript helper: h('button', { class: 'btn', onclick }, 'Play').

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'g', 'line', 'rect', 'circle', 'text', 'path', 'polygon', 'polyline', 'ellipse', 'defs', 'linearGradient', 'stop']);

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
}

export function h(tag, props, ...children) {
  const el = SVG_TAGS.has(tag) ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'html') el.innerHTML = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key === 'value' || key === 'checked' || key === 'disabled' || key === 'selected') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  append(el, children);
  return el;
}

/** Replace an element's children. */
export function mount(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

/** A row of mutually exclusive buttons. `options` is [[value, label], …]. */
export function segmented(options, current, onChange, { label, cls = '' } = {}) {
  const group = h('div', { class: `seg ${cls}`, role: 'group', 'aria-label': label });
  const paint = (value) => {
    for (const button of group.children) button.setAttribute('aria-pressed', String(button.dataset.value === String(value)));
  };
  for (const [value, text] of options) {
    group.append(h('button', {
      type: 'button',
      'data-value': value,
      onclick: () => { paint(value); onChange(value); },
    }, text));
  }
  paint(current);
  group.set = paint;
  return group;
}

/** A labelled <select>. `options` is [[value, label], …] or [{ group, options }, …]. */
export function select(label, options, current, onChange) {
  const option = ([value, text]) => h('option', { value, selected: String(value) === String(current) }, text);
  const control = h('select', { onchange: (e) => onChange(e.target.value) },
    options.map((o) => (Array.isArray(o) ? option(o) : h('optgroup', { label: o.group }, o.options.map(option)))));
  control.value = current;
  return h('label', { class: 'field' }, h('span', { class: 'legend' }, label), control);
}

export const fmtTime = (seconds) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const shuffle = (items) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export const pick = (items) => items[Math.floor(Math.random() * items.length)];
