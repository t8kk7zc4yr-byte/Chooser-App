// Kleine Bausteine für die Oberfläche.

/** Element bauen: h('div', { class: 'x', onclick: fn }, 'Text', kindElement) */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'html') el.innerHTML = value;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'hidden') el.hidden = !!value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const BACK_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Grundgerüst eines Modus: Kopfzeile mit Zurück-Pfeil + Spielfläche. */
export function screen(root, { title, cls = '' }) {
  const right = h('div', { class: 'bar-right' });
  const bar = h('header', { class: 'bar' },
    h('a', { class: 'icon-btn back', href: '#', 'aria-label': 'Zurück', html: BACK_ICON }),
    h('h2', {}, title),
    right);
  const stage = h('div', { class: 'stage' });
  const el = h('section', { class: `screen ${cls}` }, bar, stage);
  root.append(el);
  return { el, bar, stage, right };
}

/** Umschalter mit mehreren Optionen. */
export function segmented(options, value, onChange) {
  const el = h('div', { class: 'seg', role: 'radiogroup' });
  const buttons = options.map(opt => {
    const b = h('button', { type: 'button', role: 'radio' }, opt.label);
    b.addEventListener('click', () => {
      if (opt.value === value) return;
      set(opt.value);
      onChange(opt.value);
    });
    el.append(b);
    return [opt.value, b];
  });
  function set(v) {
    value = v;
    for (const [val, b] of buttons) {
      b.classList.toggle('on', val === v);
      b.setAttribute('aria-checked', String(val === v));
    }
  }
  set(value);
  return { el, set };
}

/** Plus/Minus-Zähler. */
export function stepper({ label, min, max, value, onChange }) {
  const labelEl = h('span', { class: 'step-label' });
  const valEl = h('span', { class: 'val' });
  const minus = h('button', { type: 'button', 'aria-label': 'weniger' }, '−');
  const plus = h('button', { type: 'button', 'aria-label': 'mehr' }, '+');
  const el = h('div', { class: 'stepper' }, labelEl, minus, valEl, plus);

  function render() {
    labelEl.textContent = label;
    valEl.textContent = value;
    minus.disabled = value <= min;
    plus.disabled = value >= max;
  }
  function change(d) {
    const v = Math.min(max, Math.max(min, value + d));
    if (v === value) return;
    value = v;
    render();
    onChange(v);
  }
  minus.addEventListener('click', () => change(-1));
  plus.addEventListener('click', () => change(1));

  function config(opts) {
    ({ label = label, min = min, max = max } = opts);
    const v = Math.min(max, Math.max(min, opts.value ?? value));
    const changed = v !== value;
    value = v;
    render();
    return changed ? v : null;
  }
  render();
  return { el, config, get value() { return value; } };
}
