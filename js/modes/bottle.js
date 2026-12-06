// Flaschendrehen: Handy liegt in der Tischmitte, die Flasche zeigt auf den Verlierer.
// Bei jedem Drehen wird zufällig eine andere Flasche gezeigt (eigene Designs, keine Markenlogos).
import { COLORS, sfx, haptic, randInt, randFloat } from '../fx.js';
import { h, screen } from '../ui.js';

/* ---------- Flaschenformen (viewBox 0 0 80 240, Hals zeigt nach oben) ---------- */
const SHAPES = {
  // schlanke Longneck-Flasche
  longneck: { tip: 8, body: [12, 68], neckEnd: 66, bottom: 232,
    d: 'M31 8h18v60c0 14 19 22 19 44v110a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V112c0-22 19-30 19-44z' },
  // kurze 0,33-Flasche mit breiter Schulter
  nrw: { tip: 22, body: [10, 70], neckEnd: 58, bottom: 232,
    d: 'M30 22h20v34c0 16 20 24 20 50v116a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V106c0-26 20-34 20-50z' },
  // klassische 0,5-Flasche
  euro: { tip: 6, body: [8, 72], neckEnd: 48, bottom: 238,
    d: 'M31 6h18v40c0 22 23 30 23 60v122a10 10 0 0 1-10 10H18a10 10 0 0 1-10-10V106c0-30 23-38 23-60z' },
  // kleine, bauchige Flasche
  stubby: { tip: 34, body: [6, 74], neckEnd: 54, bottom: 208,
    d: 'M30 34h20v18c0 18 24 22 24 46v98a12 12 0 0 1-12 12H18a12 12 0 0 1-12-12V98c0-24 24-28 24-46z' },
  // schmale, gerade Limo-Flasche
  slim: { tip: 8, body: [19, 61], neckEnd: 52, bottom: 232,
    d: 'M32 8h16v44c0 18 13 22 13 44v124a12 12 0 0 1-12 12H31a12 12 0 0 1-12-12V96c0-22 13-26 13-44z' },
};

const GLASS = {
  green: ['#0c3d1c', '#35b863', '#1a7a3e', '#082a12'],
  darkGreen: ['#0a3318', '#2c9e55', '#14652f', '#06210d'],
  brown: ['#2e1404', '#9a5418', '#62300c', '#200d02'],
  amber: ['#3a1a06', '#b0652a', '#70380f', '#2a1203'],
  clear: ['#ffffff1c', '#ffffff59', '#ffffff1a', '#ffffff0d'],
};

/* ---------- Die sieben Flaschen ----------
   Angelehnt an Flaschentypen (Pils, Helles, Cola, mexikanisches Bier …),
   aber mit eigenen, neutralen Etiketten. Wer mag, kann `text`/`sub` selbst ändern. */
const BOTTLES = [
  { name: 'Pils', shape: 'longneck', glass: 'green', glow: '#7cff6b',
    top: { type: 'foil', color: '#e3b94f' },
    label: { shape: 'oval', y: 134, h: 56, bg: '#f7f1df', fg: '#17602f', text: 'PILS', sub: 'Premium' } },
  { name: 'Pilsener', shape: 'nrw', glass: 'darkGreen', glow: '#7cff6b',
    top: { type: 'foil', color: '#d5dbe2' },
    label: { shape: 'rect', y: 128, h: 58, bg: '#fbfbf7', fg: '#1b5e34', text: 'PILSENER', sub: 'herb & frisch' } },
  { name: 'Helles', shape: 'euro', glass: 'brown', glow: '#ffb35c',
    top: { type: 'crown', color: '#2f6fd1' },
    label: { shape: 'rect', y: 132, h: 62, bg: '#eef4fc', fg: '#1f4fa0', text: 'HELL', sub: 'Lagerbier' } },
  { name: 'Stubbi', shape: 'stubby', glass: 'brown', glow: '#ffb35c',
    top: { type: 'crown', color: '#d6b25a' },
    label: { shape: 'oval', y: 124, h: 54, bg: '#ffd23b', fg: '#3a1a05', text: 'STUBBI', sub: '0,33 l' } },
  { name: 'Cola', shape: 'slim', glass: 'clear', liquid: { color: '#2b0f08', top: 44 }, glow: '#ff3b5c',
    top: { type: 'crown', color: '#e4002b' },
    label: { shape: 'band', y: 124, h: 50, bg: '#141414', fg: '#ff2a45', text: 'COLA', sub: 'zero' } },
  { name: 'Cerveza', shape: 'longneck', glass: 'clear', liquid: { color: '#f5c542', top: 40 }, glow: '#ffd23b',
    top: { type: 'lime' },
    label: { shape: 'rect', y: 140, h: 48, bg: '#f5efe0', fg: '#1d3f8f', text: 'CERVEZA', sub: 'con limón' } },
  { name: 'Landbier', shape: 'euro', glass: 'amber', glow: '#ffb35c',
    top: { type: 'swing' },
    label: { shape: 'oval', y: 132, h: 60, bg: '#fff3d4', fg: '#7a1f1f', text: 'LANDBIER', sub: 'naturtrüb' } },
];

let uid = 0;

function bottleSvg(b) {
  const s = SHAPES[b.shape];
  const id = `b${++uid}`;
  const [g0, g1, g2, g3] = GLASS[b.glass];
  const [x0, x1] = s.body;
  const parts = [];

  parts.push(`<defs>
    <linearGradient id="${id}g" x1="0" x2="1">
      <stop offset="0" stop-color="${g0}"/><stop offset=".3" stop-color="${g1}"/>
      <stop offset=".58" stop-color="${g2}"/><stop offset="1" stop-color="${g3}"/>
    </linearGradient>
    <clipPath id="${id}c"><path d="${s.d}"/></clipPath>
  </defs>`);

  // Inhalt (nur bei klarem Glas sichtbar)
  if (b.liquid) {
    parts.push(`<rect x="0" y="${b.liquid.top}" width="80" height="240" fill="${b.liquid.color}" clip-path="url(#${id}c)"/>`);
  }
  parts.push(`<path d="${s.d}" fill="url(#${id}g)" stroke="${b.glow}" stroke-width="2"/>`);

  // Verschluss
  const t = s.tip;
  if (b.top.type === 'foil') {
    parts.push(`<path d="M29 ${t - 3}h22v${s.neckEnd - t}c0 4-22 4-22 0z" fill="${b.top.color}"/>`);
    parts.push(`<rect x="33" y="${t}" width="3" height="${s.neckEnd - t - 4}" fill="#fff" opacity=".35"/>`);
  } else if (b.top.type === 'crown') {
    parts.push(`<rect x="28" y="${t - 5}" width="24" height="11" rx="2.5" fill="${b.top.color}"/>`);
  } else if (b.top.type === 'lime') {
    parts.push(`<rect x="29" y="${t - 4}" width="22" height="9" rx="2.5" fill="#d9d9d9"/>`);
    parts.push(`<path d="M23 ${t - 2}a17 17 0 0 1 34 0z" fill="#9be15d" stroke="#3f8f1f" stroke-width="2.5"/>`);
    parts.push(`<path d="M40 ${t - 2}v-14M40 ${t - 2}l-10-10M40 ${t - 2}l10-10" stroke="#e8f7d0" stroke-width="1.5"/>`);
  } else if (b.top.type === 'swing') {
    parts.push(`<path d="M28 ${t + 4}l-6 28 8 10M52 ${t + 4}l6 28-8 10" fill="none" stroke="#c9ccd3" stroke-width="2.5" stroke-linecap="round"/>`);
    parts.push(`<rect x="29" y="${t - 4}" width="22" height="5" fill="#d6283c"/>`);
    parts.push(`<ellipse cx="40" cy="${t - 7}" rx="13" ry="7" fill="#f4f4f2" stroke="#c9ccd3"/>`);
  }

  // Etikett
  const L = b.label;
  const lx0 = x0 + 3;
  const lx1 = x1 - 3;
  const lw = lx1 - lx0;
  if (L.shape === 'oval') {
    parts.push(`<ellipse cx="40" cy="${L.y + L.h / 2}" rx="${lw / 2}" ry="${L.h / 2}" fill="${L.bg}" stroke="${L.fg}" stroke-width="1.5"/>`);
  } else if (L.shape === 'band') {
    parts.push(`<rect x="${x0}" y="${L.y}" width="${x1 - x0}" height="${L.h}" fill="${L.bg}"/>`);
  } else {
    parts.push(`<rect x="${lx0}" y="${L.y}" width="${lw}" height="${L.h}" rx="5" fill="${L.bg}" stroke="${L.fg}" stroke-width="1.5"/>`);
  }
  const size = Math.min(16, (lw - 8) / (L.text.length * 0.68));
  const font = 'font-family="ui-rounded, system-ui, sans-serif" text-anchor="middle"';
  parts.push(`<text x="40" y="${L.y + L.h / 2 + size * 0.2}" font-size="${size.toFixed(1)}" font-weight="900" fill="${L.fg}" ${font}>${L.text}</text>`);
  if (L.sub) {
    parts.push(`<text x="40" y="${L.y + L.h / 2 + size * 0.2 + 12}" font-size="${Math.min(8, (lw - 8) / (L.sub.length * 0.56)).toFixed(1)}" font-weight="700" fill="${L.fg}" opacity=".8" ${font}>${L.sub}</text>`);
  }

  // Glanzlicht
  parts.push(`<path d="M${x0 + 8} ${s.bottom - 120}v${100}" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>`);

  return `<svg viewBox="0 0 80 240" class="bottle-svg" aria-hidden="true" style="--glow:${b.glow}">${parts.join('')}</svg>`;
}

export const bottleMode = {
  id: 'flasche', icon: '🍾', title: 'Flaschendrehen', desc: 'Handy in die Tischmitte legen', color: COLORS[3],
  mount,
};

function mount(root) {
  const ui = screen(root, { title: 'Flaschendrehen', cls: 'bottle' });
  const beam = h('div', { class: 'beam' });
  const art = h('div', { class: 'bottle-art' });
  const bottle = h('div', { class: 'bottle-wrap' }, beam, art);
  const table = h('div', { class: 'table' }, bottle);
  const hint = h('p', { class: 'lead' }, 'Handy flach in die Tischmitte legen – dann die Flasche anschubsen (wischen) oder antippen.');
  ui.stage.append(h('div', { class: 'center-col' }, table, hint));

  let current = -1;
  function nextBottle() {
    // immer eine andere als vorher
    let i = randInt(BOTTLES.length - 1);
    if (i >= current && current >= 0) i++;
    current = i;
    const b = BOTTLES[i];
    art.innerHTML = bottleSvg(b);
    art.classList.remove('swap');
    void art.offsetWidth;
    art.classList.add('swap');
    // Lichtstrahl beginnt genau am Flaschenhals
    beam.style.bottom = `${100 - (SHAPES[b.shape].tip / 240) * 100 - 1}%`;
  }
  nextBottle();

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
    if (table.classList.contains('done')) nextBottle(); // ab der zweiten Runde neue Flasche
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
