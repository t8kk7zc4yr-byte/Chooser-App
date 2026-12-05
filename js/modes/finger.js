// Finger- und Antipp-Modus: Kreise pro Person, Blinken, Auflösung.
import { COLORS, TEAM_COLORS, TEAM_NAMES, sfx, haptic, shuffle, randInt, store, sleep } from '../fx.js';
import { h, screen, segmented, stepper } from '../ui.js';

const MAX_PLAYERS = 8;
const START_DELAY = 1400; // so lange müssen die Finger ruhig liegen, bevor es losgeht
const BLOB = 110; // Kreisdurchmesser in px

const VARIANTS = [
  { value: 'loser', label: 'Verlierer' },
  { value: 'teams', label: 'Teams' },
  { value: 'order', label: 'Reihenfolge' },
];

export const fingerMode = {
  id: 'finger', icon: '☝️', title: 'Finger', desc: 'Alle legen einen Finger aufs Display', color: COLORS[0],
  mount: root => mountChooser(root, false),
};

export const tapMode = {
  id: 'tippen', icon: '👆', title: 'Antippen', desc: 'Bis zu 8 Personen tippen reihum', color: COLORS[1],
  mount: root => mountChooser(root, true),
};

function mountChooser(root, tapMode) {
  const ui = screen(root, { title: tapMode ? 'Antippen' : 'Finger', cls: 'chooser overlay' });
  const { stage } = ui;

  const cfg = {
    variant: store.get('variant', 'loser'),
    losers: store.get('losers', 1),
    teams: store.get('teams', 2),
  };

  const players = new Map(); // Schlüssel (Pointer-ID bzw. Zähler) -> Spieler
  const ignored = new Set(); // Finger, die wir bewusst nicht zählen
  let phase = 'idle'; // idle | choosing | result
  let run = 0; // erhöht sich bei jedem Abbruch, damit alte Animationen stoppen
  let startTimer = null;
  let resultAt = 0;
  let seq = 0;
  let alive = true;

  /* ---------- Oberfläche ---------- */
  const layer = h('div', { class: 'layer' });
  const hint = h('div', { class: 'hint' }, h('div', { class: 'hint-big' }), h('div', { class: 'hint-small' }));
  const seg = segmented(VARIANTS, cfg.variant, v => {
    cfg.variant = v;
    store.set('variant', v);
    leaveResult();
    syncControls();
    refresh();
  });
  const step = stepper({
    label: 'Verlierer', min: 1, max: 7, value: cfg.losers,
    onChange: v => {
      if (cfg.variant === 'teams') { cfg.teams = v; store.set('teams', v); }
      else { cfg.losers = v; store.set('losers', v); }
      leaveResult();
      refresh();
    },
  });
  const controls = h('div', { class: 'controls' }, seg.el, step.el);
  const actions = h('div', { class: 'actions' });
  stage.append(layer, hint, controls, actions);

  function syncControls() {
    step.el.hidden = cfg.variant === 'order';
    if (cfg.variant === 'teams') step.config({ label: 'Teams', min: 2, max: 4, value: cfg.teams });
    else step.config({ label: 'Verlierer', min: 1, max: 7, value: cfg.losers });
  }
  syncControls();

  const minPlayers = () =>
    cfg.variant === 'loser' ? cfg.losers + 1 : cfg.variant === 'teams' ? Math.max(2, cfg.teams) : 2;

  function setHint(big, small = '') {
    hint.firstChild.textContent = big;
    hint.lastChild.textContent = small;
  }

  function variantText() {
    if (cfg.variant === 'loser') return cfg.losers === 1 ? '1 Verlierer' : `${cfg.losers} Verlierer`;
    if (cfg.variant === 'teams') return `${cfg.teams} Teams`;
    return 'Zufällige Reihenfolge';
  }

  const anyDown = () => [...players.values()].some(p => p.down);

  function refresh() {
    const n = players.size;
    const min = minPlayers();

    const busy = tapMode
      ? phase === 'choosing'
      : phase === 'choosing' || (phase === 'idle' && n > 0) || (phase === 'result' && anyDown());
    ui.el.classList.toggle('busy', busy);

    if (phase === 'idle') {
      if (n === 0) {
        const mtp = navigator.maxTouchPoints || 0;
        const limit = !tapMode && mtp > 1 && mtp < MAX_PLAYERS
          ? ` · Dein Gerät erkennt bis zu ${mtp} Finger – für mehr Leute: „Antippen“`
          : '';
        setHint(tapMode ? 'Tippt nacheinander aufs Display' : 'Alle legen einen Finger aufs Display',
          `${variantText()} · ab ${min} ${tapMode ? 'Personen' : 'Fingern'}${limit}`);
      } else if (n < min) {
        const rest = min - n;
        setHint(`Noch ${rest} ${rest === 1 ? 'Person' : 'Personen'} …`, tapMode ? 'Kreis antippen = entfernen' : '');
      } else {
        setHint(tapMode ? `${n} dabei` : 'Gleich geht’s los …',
          tapMode ? 'Weitere dazu oder „Los!“ drücken' : 'Finger liegen lassen!');
      }
    } else if (phase === 'choosing') {
      setHint('');
    } else {
      setHint('', !tapMode && !anyDown() ? 'Neue Runde: einfach wieder Finger auflegen' : '');
    }

    if (tapMode) renderActions();
    else scheduleStart();
  }

  /* ---------- Spieler ---------- */
  function addPlayer(key, x, y) {
    if (players.size >= MAX_PLAYERS) return null;
    const used = new Set([...players.values()].map(p => p.color));
    const color = COLORS.find(c => !used.has(c)) || COLORS[0];
    const inner = h('div', { class: 'blob-inner' },
      h('div', { class: 'halo' }), h('div', { class: 'ring' }), h('div', { class: 'core' }));
    const el = h('div', { class: 'blob', style: `--c:${color}; --size:${BLOB}px` }, inner);
    layer.append(el);
    const p = { key, x, y, color, el, inner, down: true };
    players.set(key, p);
    place(p, x, y);
    sfx.pop();
    haptic(10);
    return p;
  }

  function place(p, x, y) {
    p.x = x;
    p.y = y;
    p.el.style.setProperty('--x', `${x}px`);
    p.el.style.setProperty('--y', `${y}px`);
  }

  function removePlayer(p) {
    players.delete(p.key);
    p.el.classList.add('gone');
    setTimeout(() => p.el.remove(), 300);
  }

  function clearBoard() {
    run++;
    players.clear();
    layer.replaceChildren();
    phase = 'idle';
  }

  /** Ergebnis zurücksetzen, Kreise bleiben (Antipp-Modus „Nochmal“). */
  function resetResult() {
    run++;
    layer.querySelectorAll('.burst').forEach(b => b.remove());
    for (const p of players.values()) {
      p.el.classList.remove('out', 'chosen', 'ranked', 'teamed', 'hot', 'blink');
      p.el.style.setProperty('--c', p.color);
      p.inner.querySelector('.badge')?.remove();
    }
    phase = 'idle';
  }

  /** Einstellung geändert, während ein Ergebnis angezeigt wird. */
  function leaveResult() {
    if (phase !== 'result') return;
    if (tapMode) resetResult(); // Kreise bleiben liegen
    else clearBoard(); // Finger sind schon weg
  }

  function pos(e) {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  /* ---------- Ablauf ---------- */
  function scheduleStart() {
    clearTimeout(startTimer);
    startTimer = null;
    if (phase === 'idle' && players.size >= minPlayers()) startTimer = setTimeout(choose, START_DELAY);
  }

  function abortChoosing() {
    run++;
    phase = 'idle';
    for (const p of players.values()) p.el.classList.remove('hot', 'blink');
  }

  async function choose() {
    if (phase !== 'idle' || players.size < minPlayers()) return;
    phase = 'choosing';
    const my = ++run;
    refresh();

    const list = [...players.values()];
    list.forEach(p => p.el.classList.add('blink'));

    // Ein Licht hüpft zwischen den Kreisen und wird immer langsamer.
    const hops = 14 + randInt(5);
    let prev = null;
    let delay = 55;
    for (let i = 0; i < hops; i++) {
      let p;
      do { p = list[randInt(list.length)]; } while (list.length > 1 && p === prev);
      prev?.el.classList.remove('hot');
      p.el.classList.add('hot');
      prev = p;
      sfx.tick(i / hops);
      haptic(6);
      await sleep(delay);
      if (my !== run || !alive) return;
      delay *= 1.12;
    }
    prev?.el.classList.remove('hot');
    list.forEach(p => p.el.classList.remove('blink'));
    reveal(list, my);
  }

  function badge(p, text, scale = 1.45) {
    p.inner.querySelector('.badge')?.remove();
    // Am Bildschirmrand nach innen schieben, damit das Schild nicht abgeschnitten wird.
    const half = (text.length * 10 + 26) / 2 * scale; // grobe Breite auf dem Bildschirm
    const W = stage.clientWidth;
    let shift = 0;
    if (p.x - half < 8) shift = 8 - (p.x - half);
    else if (p.x + half > W - 8) shift = W - 8 - (p.x + half);
    p.inner.append(h('div', {
      class: `badge${p.y < 150 ? ' below' : ''}`,
      style: `--shift:${(shift / scale).toFixed(1)}px`,
    }, text));
  }

  function reveal(list, my) {
    phase = 'result';
    resultAt = performance.now();
    const order = shuffle(list); // die eigentliche Auslosung

    if (cfg.variant === 'loser') {
      const losers = order.slice(0, cfg.losers);
      for (const p of list) if (!losers.includes(p)) p.el.classList.add('out');
      for (const p of losers) {
        p.el.classList.add('chosen');
        badge(p, 'Verloren!');
        layer.prepend(h('div', { class: 'burst', style: `--c:${p.color}; left:${p.x}px; top:${p.y}px` }));
      }
      sfx.lose();
      haptic([90, 60, 180]);
    } else if (cfg.variant === 'teams') {
      order.forEach((p, i) => {
        const t = i % cfg.teams;
        p.el.style.setProperty('--c', TEAM_COLORS[t]);
        p.el.classList.add('teamed');
        badge(p, TEAM_NAMES[t], 1.1);
      });
      sfx.win();
      haptic([40, 50, 40]);
    } else {
      order.forEach((p, i) => setTimeout(() => {
        if (my !== run || !alive) return;
        p.el.classList.add('ranked');
        badge(p, `${i + 1}.`, 1.1);
        sfx.note(i);
        haptic(14);
      }, 200 + i * 380));
    }
    refresh();
  }

  /* ---------- Antipp-Modus: Knöpfe ---------- */
  function renderActions() {
    actions.replaceChildren();
    if (phase === 'idle' && players.size >= minPlayers()) {
      actions.append(h('button', { class: 'btn big', type: 'button', onclick: choose }, 'Los!'));
    } else if (phase === 'result') {
      actions.append(
        h('button', { class: 'btn', type: 'button', onclick: () => { resetResult(); choose(); } }, 'Nochmal'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { clearBoard(); refresh(); } }, 'Neu'));
    }
  }

  /* ---------- Berührungen ---------- */
  const onUi = e => e.target.closest('.controls, .actions, .bar');

  if (!tapMode) {
    stage.addEventListener('pointerdown', e => {
      if (onUi(e)) return;
      e.preventDefault();
      if (phase === 'result') {
        // Neue Runde erst, wenn alle Finger weg sind (sonst kann sich niemand drücken).
        if (anyDown() || performance.now() - resultAt < 700) { ignored.add(e.pointerId); return; }
        clearBoard();
      }
      if (phase === 'choosing') abortChoosing();
      if (!addPlayer(e.pointerId, ...pos(e))) { ignored.add(e.pointerId); return; }
      refresh();
    });

    stage.addEventListener('pointermove', e => {
      const p = players.get(e.pointerId);
      if (p && p.down && phase !== 'result') place(p, ...pos(e));
    });

    const up = e => {
      if (ignored.delete(e.pointerId)) return;
      const p = players.get(e.pointerId);
      if (!p) return;
      if (phase === 'result') {
        p.down = false;
        refresh();
        return;
      }
      if (phase === 'choosing') abortChoosing(); // wer loslässt, startet die Runde neu
      removePlayer(p);
      refresh();
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
  } else {
    stage.addEventListener('pointerdown', e => {
      if (onUi(e) || phase !== 'idle') return;
      e.preventDefault();
      const [x, y] = pos(e);
      const hit = [...players.values()].find(p => Math.hypot(p.x - x, p.y - y) < BLOB / 2);
      if (hit) {
        removePlayer(hit);
        sfx.click();
      } else if (players.size >= MAX_PLAYERS) {
        setHint('Maximal 8 Personen', 'Kreis antippen = entfernen');
        return;
      } else {
        const p = addPlayer(++seq, x, y);
        p.down = false;
      }
      refresh();
    });
  }

  refresh();

  return () => {
    alive = false;
    run++;
    clearTimeout(startTimer);
  };
}
