// Flaschendrehen: Handy liegt in der Tischmitte, die Flasche zeigt auf den Verlierer.
import { COLORS, sfx, haptic, randInt, randFloat } from '../fx.js';
import { h, screen } from '../ui.js';

const BOTTLE_SVG = `
<svg viewBox="0 0 80 240" class="bottle-svg" aria-hidden="true">
  <defs>
    <linearGradient id="glass" x1="0" x2="1">
      <stop offset="0" stop-color="#0f4a22"/>
      <stop offset=".3" stop-color="#3fdc75"/>
      <stop offset=".55" stop-color="#22a04f"/>
      <stop offset="1" stop-color="#0b3519"/>
    </linearGradient>
  </defs>
  <path d="M30 10h20v42c0 14 22 26 22 54v118a12 12 0 0 1-12 12H20a12 12 0 0 1-12-12V106c0-28 22-40 22-54z"
        fill="url(#glass)" stroke="#7cff6b" stroke-width="2"/>
  <rect x="27" y="2" width="26" height="13" rx="3" fill="#ffd23b"/>
  <rect x="13" y="128" width="54" height="58" rx="7" fill="#07060d" opacity=".6"/>
  <text x="40" y="164" text-anchor="middle" font-size="21" font-weight="900" fill="#ffd23b"
        font-family="ui-rounded, system-ui, sans-serif">LOS!</text>
  <path d="M23 72c-6 14-8 30-8 50v98" stroke="#fff" stroke-opacity=".35" stroke-width="5" fill="none" stroke-linecap="round"/>
</svg>`;

export const bottleMode = {
  id: 'flasche', icon: '🍾', title: 'Flaschendrehen', desc: 'Handy in die Tischmitte legen', color: COLORS[3],
  mount,
};

function mount(root) {
  const ui = screen(root, { title: 'Flaschendrehen', cls: 'bottle' });
  const bottle = h('div', { class: 'bottle-wrap' }, h('div', { class: 'beam' }), h('div', { class: 'bottle-art', html: BOTTLE_SVG }));
  const table = h('div', { class: 'table' }, bottle);
  const hint = h('p', { class: 'lead' }, 'Handy flach in die Tischmitte legen – dann die Flasche anschubsen (wischen) oder antippen.');
  ui.stage.append(h('div', { class: 'center-col' }, table, hint));

  let angle = 0;
  let spinning = false;
  let alive = true;
  let raf = 0;
  const setAngle = a => {
    angle = a;
    bottle.style.transform = `rotate(${a}deg)`;
  };
  setAngle(randInt(360));

  /* Anschubsen: Finger kreist um die Mitte, beim Loslassen dreht die Flasche in diese Richtung. */
  let dragging = false;
  let last = 0;
  let dir = 1;
  const centerAngle = e => {
    const r = table.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  ui.stage.addEventListener('pointerdown', e => {
    if (spinning) return;
    dragging = true;
    last = centerAngle(e);
    dir = 1;
  });
  ui.stage.addEventListener('pointermove', e => {
    if (!dragging || spinning) return;
    const a = centerAngle(e);
    let d = a - last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    if (Math.abs(d) > 0.5) dir = Math.sign(d);
    setAngle(angle + d);
    last = a;
  });
  ui.stage.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    spin(dir);
  });
  ui.stage.addEventListener('pointercancel', () => { dragging = false; });

  function spin(direction) {
    if (spinning) return;
    spinning = true;
    ui.el.classList.add('busy');
    table.classList.remove('done');
    hint.textContent = 'Dreht sich …';
    sfx.whoosh();

    // Endwinkel ist gleichverteilt: mehrere volle Umdrehungen + zufälliger Rest.
    const total = direction * ((4 + randInt(3)) * 360 + randFloat() * 360);
    const from = angle;
    const dur = 4200 + randInt(1600);
    const t0 = performance.now();
    let lastSeg = Math.floor(from / 30);
    let lastTick = 0;

    const frame = now => {
      if (!alive) return;
      const t = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - t, 3.2);
      setAngle(from + total * eased);
      const s = Math.floor(angle / 30);
      if (s !== lastSeg && now - lastTick > 45) {
        lastSeg = s;
        lastTick = now;
        sfx.tick(1 - t);
      }
      if (t < 1) raf = requestAnimationFrame(frame);
      else done();
    };
    raf = requestAnimationFrame(frame);
  }

  function done() {
    spinning = false;
    ui.el.classList.remove('busy');
    table.classList.add('done');
    hint.textContent = 'Auf wen der Flaschenhals zeigt, der hat verloren! Nochmal: wischen oder antippen.';
    sfx.lose();
    haptic([90, 60, 180]);
  }

  return () => { alive = false; cancelAnimationFrame(raf); };
}
