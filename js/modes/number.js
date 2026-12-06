// Zufallszahl: eine Zahl zwischen selbst gewählter Unter- und Obergrenze (beide inklusive).
import { COLORS, sfx, haptic, randInt, sleep, store } from '../fx.js';
import { h, screen } from '../ui.js';

const LIMIT = 999999;
const PRESETS = [
  { label: '🎲 1–6', min: 1, max: 6 },
  { label: '0–10', min: 0, max: 10 },
  { label: '1–100', min: 1, max: 100 },
];

export const numberMode = {
  id: 'zahl', icon: '🔢', title: 'Zufallszahl', desc: 'Zwischen zwei Zahlen deiner Wahl', color: COLORS[6],
  mount,
};

const clamp = v => Math.max(-LIMIT, Math.min(LIMIT, v));

/** Zahlenfeld mit − und + daneben; Eintippen ist auch möglich. */
function numberField(label, initial, onChange) {
  let value = initial;
  const input = h('input', {
    class: 'num-input', type: 'text', inputmode: 'numeric', value: String(initial),
    enterkeyhint: 'done', autocomplete: 'off', 'aria-label': label,
  });
  function set(v, notify = true) {
    value = clamp(v);
    input.value = String(value);
    if (notify) onChange(value);
  }
  const commit = () => {
    const v = parseInt(input.value.replace(/[^\d-]/g, ''), 10);
    if (Number.isFinite(v)) set(v);
    else input.value = String(value);
  };
  input.addEventListener('change', commit);
  input.addEventListener('blur', commit);
  input.addEventListener('focus', () => input.select());
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  const btn = (text, d, aria) => h('button', { type: 'button', class: 'num-btn', 'aria-label': aria, onclick: () => set(value + d) }, text);
  const el = h('div', { class: 'num-field' },
    h('span', { class: 'num-label' }, label),
    h('div', { class: 'num-row' }, btn('−', -1, `${label} verringern`), input, btn('+', 1, `${label} erhöhen`)));
  return { el, set, get value() { return value; } };
}

function mount(root) {
  const ui = screen(root, { title: 'Zufallszahl', cls: 'number' });
  let alive = true;
  let rolling = false;
  let history = [];

  const display = h('div', { class: 'num-display' }, '?');
  const rangeText = h('div', { class: 'muted' });
  const from = numberField('Von', store.get('numMin', 0), v => { store.set('numMin', v); renderRange(); });
  const to = numberField('Bis', store.get('numMax', 10), v => { store.set('numMax', v); renderRange(); });
  const presets = h('div', { class: 'center-actions' }, PRESETS.map(p =>
    h('button', {
      type: 'button', class: 'preset',
      onclick: () => { from.set(p.min); to.set(p.max); sfx.click(); },
    }, p.label)));
  const go = h('button', { class: 'btn big', type: 'button', style: '--c:#3bffc4', onclick: roll }, 'Zahl ziehen');
  const hist = h('div', { class: 'num-history muted' });

  ui.stage.append(h('div', { class: 'center-col num-col' },
    h('div', { class: 'num-card' }, display, rangeText),
    h('div', { class: 'num-fields' }, from.el, to.el),
    presets,
    go,
    hist));

  function renderRange() {
    const a = Math.min(from.value, to.value);
    const b = Math.max(from.value, to.value);
    rangeText.textContent = `zwischen ${a} und ${b} (beide möglich)`;
  }

  function show(n, final = false) {
    const text = String(n);
    display.textContent = text;
    display.dataset.len = text.length > 6 ? 'xl' : text.length > 4 ? 'l' : '';
    if (final) {
      display.classList.remove('final');
      void display.offsetWidth;
      display.classList.add('final');
    } else {
      display.classList.remove('final');
    }
  }

  async function roll() {
    if (rolling) return;
    document.activeElement?.blur();
    let a = from.value;
    let b = to.value;
    if (a > b) { [a, b] = [b, a]; from.set(a, false); to.set(b, false); store.set('numMin', a); store.set('numMax', b); }
    rolling = true;
    go.disabled = true;
    ui.el.classList.add('busy');

    const result = a + randInt(b - a + 1); // die eigentliche Auslosung
    if (b > a) {
      // Zahlen rattern durch und werden langsamer
      for (let delay = 40; delay < 220; delay *= 1.18) {
        show(a + randInt(b - a + 1));
        sfx.tick(0.5);
        await sleep(delay);
        if (!alive) return;
      }
    }
    show(result, true);
    sfx.win();
    haptic(30);
    history = [result, ...history].slice(0, 10);
    hist.textContent = history.length > 1 ? `Zuletzt: ${history.slice(1).join(' · ')}` : '';
    rolling = false;
    go.disabled = false;
    ui.el.classList.remove('busy');
  }

  renderRange();
  return () => { alive = false; };
}
