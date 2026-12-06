// Hölzchen ziehen: Das Handy geht reihum, wer ein kurzes Hölzchen zieht, verliert.
import { COLORS, sfx, haptic, shuffle, store } from '../fx.js';
import { h, screen, stepper } from '../ui.js';

export const matchesMode = {
  id: 'hoelzchen', icon: '🔥', title: 'Hölzchen ziehen', desc: 'Wer zieht das kurze?', color: COLORS[2],
  mount,
};

function mount(root) {
  const ui = screen(root, { title: 'Hölzchen ziehen', cls: 'matches' });
  let people = store.get('matchPeople', 4);
  let shorts = Math.min(store.get('matchShorts', 1), people - 1);
  let alive = true;

  function setup() {
    ui.stage.replaceChildren();
    const shortStep = stepper({
      label: 'Kurze Hölzchen', min: 1, max: people - 1, value: shorts,
      onChange: v => { shorts = v; store.set('matchShorts', v); },
    });
    const peopleStep = stepper({
      label: 'Personen', min: 2, max: 8, value: people,
      onChange: v => {
        people = v;
        store.set('matchPeople', v);
        shorts = Math.min(shorts, people - 1);
        shortStep.config({ max: people - 1, value: shorts });
        store.set('matchShorts', shorts);
      },
    });
    ui.stage.append(h('div', { class: 'center-col' },
      h('div', { class: 'setup-icon' }, '🔥'),
      h('p', { class: 'lead' }, 'Das Handy geht reihum. Jede Person zieht ein Hölzchen – wer ein kurzes erwischt, hat verloren.'),
      h('div', { class: 'option-stack' }, peopleStep.el, shortStep.el),
      h('div', { class: 'center-actions' },
        h('button', { class: 'btn big', type: 'button', style: '--c:var(--yellow)', onclick: play }, 'Hölzchen mischen'))));
  }

  function play() {
    const kinds = shuffle(Array.from({ length: people }, (_, i) => (i < shorts ? 'short' : 'long')));
    let found = 0;
    let over = false;

    ui.stage.replaceChildren();
    const status = h('div', { class: 'm-status' });
    const field = h('div', { class: 'm-field' });
    const box = h('div', { class: 'm-box' }, h('span', {}, 'CHOOSER'));
    const actions = h('div', { class: 'center-actions m-actions' });
    field.append(box);
    ui.stage.append(status, field, actions);

    const setStatus = (big, small = '', tone = '') => {
      status.className = `m-status ${tone}`;
      status.replaceChildren(h('div', { class: 'big-title' }, big), h('div', { class: 'muted' }, small));
    };
    const left = () => `${shorts - found} ${shorts - found === 1 ? 'kurzes' : 'kurze'} noch im Spiel`;
    setStatus('Zieh ein Hölzchen!', left());

    // Größen erst nach dem Einfügen messen.
    requestAnimationFrame(() => {
      if (!alive) return;
      const W = field.clientWidth;
      const H = field.clientHeight;
      const boxH = Math.round(H * 0.42);
      const top = H - boxH - 50; // 50 px schauen oben aus der Schachtel
      const long = boxH + 34;
      const short = Math.round(long * 0.42);
      const gap = Math.min(58, (W - 40) / people);
      const x0 = W / 2 - (gap * (people - 1)) / 2;
      box.style.height = `${boxH}px`;

      kinds.forEach((kind, i) => {
        const len = kind === 'short' ? short : long;
        const m = h('button', {
          class: 'match', type: 'button', 'aria-label': `Hölzchen ${i + 1}`,
          style: `left:${x0 + i * gap}px; top:${top}px; --len:${len}px`,
        }, h('span', { class: 'stick' }), h('span', { class: 'head' }));
        m.addEventListener('click', () => draw(m, kind));
        field.insertBefore(m, box);
      });
    });

    function draw(m, kind) {
      if (over || m.classList.contains('pulled')) return;
      m.classList.add('pulled', kind);
      if (kind === 'short') {
        found++;
        sfx.lose();
        haptic([90, 60, 180]);
        ui.stage.classList.remove('flash');
        void ui.stage.offsetWidth;
        ui.stage.classList.add('flash');
        if (found >= shorts) {
          over = true;
          setStatus('Kurzes Hölzchen! 😬', shorts === 1 ? 'Du hast verloren!' : 'Du bist auch dran – alle kurzen sind gezogen!', 'bad');
          setTimeout(finish, 900);
        } else {
          setStatus('Kurzes Hölzchen! 😬', `Du hast verloren! ${left()} – weitergeben`, 'bad');
        }
      } else {
        sfx.win();
        haptic(20);
        setStatus('Glück gehabt! 😅', `${left()} – weitergeben`, 'good');
      }
    }

    function finish() {
      if (!alive) return;
      field.querySelectorAll('.match:not(.pulled)').forEach(m => m.classList.add('pulled', 'long', 'rest'));
      actions.append(
        h('button', { class: 'btn', type: 'button', style: '--c:var(--yellow)', onclick: play }, 'Nochmal'),
        h('button', { class: 'btn ghost', type: 'button', onclick: setup }, 'Einstellungen'));
    }
  }

  setup();
  return () => { alive = false; };
}
