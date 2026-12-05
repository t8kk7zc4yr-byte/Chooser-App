// Bombe / Heiße Kartoffel: Handy weiterreichen, bis es zu einem geheimen Zeitpunkt explodiert.
import { COLORS, sfx, haptic, randFloat, store } from '../fx.js';
import { h, screen, segmented } from '../ui.js';

const DURATIONS = { kurz: [8, 20], mittel: [15, 40], lang: [30, 75] }; // Sekunden (min, max)

const BOMB_SVG = `
<svg viewBox="0 0 200 220" class="bomb-svg" aria-hidden="true">
  <defs>
    <radialGradient id="bombBody" cx="35%" cy="32%" r="72%">
      <stop offset="0" stop-color="#6b6688"/>
      <stop offset=".45" stop-color="#25222f"/>
      <stop offset="1" stop-color="#07060d"/>
    </radialGradient>
  </defs>
  <path class="fuse" d="M122 66 C 136 40, 158 52, 166 26" stroke="#d6b27a" stroke-width="6" fill="none" stroke-linecap="round"/>
  <rect x="102" y="56" width="34" height="24" rx="5" transform="rotate(32 119 68)" fill="#34313f" stroke="#ff8a3b" stroke-opacity=".5"/>
  <circle cx="96" cy="136" r="72" fill="url(#bombBody)" stroke="#ff8a3b" stroke-opacity=".45" stroke-width="2"/>
  <ellipse cx="70" cy="106" rx="17" ry="10" fill="#ffffff" opacity=".16" transform="rotate(-32 70 106)"/>
  <g transform="translate(166 26)">
    <g class="spark">
      <circle r="7" fill="#fff6b0"/>
      <path d="M0-16V16M-16 0H16M-11-11 11 11M-11 11 11-11" stroke="#ffd23b" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;

export const bombMode = {
  id: 'bombe', icon: '💣', title: 'Bombe', desc: 'Handy weitergeben, bis es knallt', color: COLORS[5],
  mount,
};

function mount(root) {
  const ui = screen(root, { title: 'Bombe', cls: 'bomb' });
  let duration = store.get('bombDuration', 'mittel');
  let state = 'idle';
  let timer = null;
  let alive = true;

  const bomb = h('div', { class: 'bomb-wrap', html: BOMB_SVG }, h('div', { class: 'explosion' }, '💥'));
  const title = h('div', { class: 'big-title' });
  const text = h('p', { class: 'lead' });
  const seg = segmented(
    [{ value: 'kurz', label: 'Kurz' }, { value: 'mittel', label: 'Mittel' }, { value: 'lang', label: 'Lang' }],
    duration, v => { duration = v; store.set('bombDuration', v); });
  const options = h('div', { class: 'option-row' }, h('span', { class: 'muted' }, 'Zündschnur'), seg.el);
  const actions = h('div', { class: 'center-actions' });
  ui.stage.append(h('div', { class: 'center-col' }, bomb, title, text, options, actions));

  function idle() {
    state = 'idle';
    ui.el.classList.remove('busy', 'armed', 'boom');
    title.textContent = 'Heiße Kartoffel';
    text.textContent = 'Start drücken und das Handy sofort weitergeben. Niemand weiß, wann die Bombe hochgeht – wer sie dann hält, hat verloren!';
    options.hidden = false;
    actions.replaceChildren(h('button', { class: 'btn big', type: 'button', style: '--c:var(--orange)', onclick: arm }, 'Start'));
  }

  function arm() {
    state = 'armed';
    ui.el.classList.add('busy', 'armed');
    options.hidden = true;
    title.textContent = 'Weitergeben!';
    text.textContent = 'Schnell, schnell …';
    actions.replaceChildren(cancelButton());

    const [min, max] = DURATIONS[duration] || DURATIONS.mittel;
    const total = (min + randFloat() * (max - min)) * 1000; // geheim
    const t0 = performance.now();

    const tick = () => {
      if (!alive || state !== 'armed') return;
      const elapsed = performance.now() - t0;
      if (elapsed >= total) return explode();
      const p = elapsed / total;
      sfx.tick(p);
      bomb.classList.remove('beat');
      void bomb.offsetWidth; // Animation neu starten
      bomb.classList.add('beat');
      if (p > 0.65) haptic(8);
      // Ticken wird schneller – mit etwas Zufall, damit man das Ende nicht genau abschätzen kann.
      const gap = (720 - 560 * p) * (0.85 + randFloat() * 0.3);
      timer = setTimeout(tick, Math.max(60, Math.min(gap, total - elapsed)));
    };
    tick();
  }

  function cancelButton() {
    let confirm = false;
    let reset = null;
    const b = h('button', { class: 'btn ghost small', type: 'button' }, 'Abbrechen');
    b.addEventListener('click', () => {
      if (!confirm) {
        confirm = true;
        b.textContent = 'Wirklich abbrechen?';
        reset = setTimeout(() => { confirm = false; b.textContent = 'Abbrechen'; }, 2500);
        return;
      }
      clearTimeout(reset);
      clearTimeout(timer);
      idle();
    });
    return b;
  }

  function explode() {
    state = 'boom';
    clearTimeout(timer);
    ui.el.classList.remove('armed');
    ui.el.classList.add('boom');
    sfx.boom();
    haptic([250, 80, 350]);
    title.textContent = 'BUMM!';
    text.textContent = 'Wer das Handy jetzt in der Hand hält, hat verloren!';
    actions.replaceChildren();
    // Kurz warten, damit niemand aus Schreck sofort neu startet.
    setTimeout(() => {
      if (!alive || state !== 'boom') return;
      ui.el.classList.remove('busy');
      actions.replaceChildren(h('button', { class: 'btn big', type: 'button', style: '--c:var(--orange)', onclick: idle }, 'Nochmal'));
    }, 1500);
  }

  idle();
  return () => { alive = false; clearTimeout(timer); };
}
