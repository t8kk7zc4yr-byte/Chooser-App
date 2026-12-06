// Glücksrad mit Namen.
import { COLORS, sfx, haptic, randInt, randFloat, store } from '../fx.js';
import { h, screen } from '../ui.js';

const MAX_NAMES = 20;
const MAX_TEMPLATES = 20;

export const wheelMode = {
  id: 'rad', icon: '🎡', title: 'Glücksrad', desc: 'Mit euren Namen', color: COLORS[4],
  mount,
};

function mount(root) {
  const ui = screen(root, { title: 'Glücksrad', cls: 'wheel' });
  let names = store.get('wheelNames', []);
  let templates = store.get('wheelTemplates', []); // [{ name, names: [...] }]
  let rot = 0; // Grad
  let spinning = false;
  let alive = true;
  let raf = 0;

  const canvas = h('canvas', { class: 'wheel-canvas' });
  const hub = h('button', { class: 'wheel-hub', type: 'button', onclick: spin }, 'Drehen');
  const wrap = h('div', { class: 'wheel-wrap' }, canvas, h('div', { class: 'wheel-pointer' }), hub);

  const input = h('input', {
    class: 'name-input', type: 'text', placeholder: 'Name eingeben', maxlength: '18',
    enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Name',
  });
  const form = h('form', { class: 'name-form', onsubmit: e => { e.preventDefault(); add(); } },
    input, h('button', { class: 'btn small', type: 'submit', style: '--c:var(--violet)' }, 'Hinzufügen'));
  const note = h('p', { class: 'muted small-note' });
  const chips = h('div', { class: 'chips' });
  const clearBtn = h('button', { class: 'link-btn small-link', type: 'button', onclick: clearList }, 'Liste leeren');
  const result = h('div', { class: 'wheel-result', hidden: true });

  /* Vorlagen: gespeicherte Namenslisten zum schnellen Laden */
  const tplList = h('div', { class: 'tpl-list' });
  const tplInput = h('input', {
    class: 'name-input', type: 'text', placeholder: 'Name der Vorlage, z. B. WG', maxlength: '24',
    enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Name der Vorlage',
  });
  const saveForm = h('form', { class: 'name-form', hidden: true, onsubmit: e => { e.preventDefault(); saveTemplate(); } },
    tplInput, h('button', { class: 'btn small', type: 'submit', style: '--c:var(--violet)' }, 'Speichern'));
  const saveBtn = h('button', {
    class: 'btn ghost small', type: 'button',
    onclick: () => { saveForm.hidden = false; saveBtn.hidden = true; tplInput.focus(); },
  }, '+ Aktuelle Liste als Vorlage speichern');
  const tplSection = h('section', { class: 'tpl-section' },
    h('h3', { class: 'tpl-title' }, 'Vorlagen'), tplList, saveBtn, saveForm);

  ui.stage.append(h('div', { class: 'wheel-col' }, wrap, form, note, chips, clearBtn, tplSection), result);

  /* ---------- Zeichnen ---------- */
  function colorFor(i, n) {
    let c = i % COLORS.length;
    if (i === n - 1 && n > 1 && c === 0) c = 2; // erstes und letztes Feld nie gleich
    return COLORS[c];
  }

  function draw() {
    const size = canvas.clientWidth;
    if (!size) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = size / 2;
    c.translate(r, r);

    if (names.length < 2) {
      c.beginPath();
      c.arc(0, 0, r - 4, 0, Math.PI * 2);
      c.fillStyle = '#16142a';
      c.fill();
      c.strokeStyle = '#2a2742';
      c.lineWidth = 4;
      c.stroke();
      return;
    }

    const n = names.length;
    const seg = (Math.PI * 2) / n;
    const font = Math.max(12, Math.min(20, r * 0.11, 260 / n));
    names.forEach((name, i) => {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, r - 4, i * seg, (i + 1) * seg);
      c.closePath();
      c.fillStyle = colorFor(i, n);
      c.fill();
      c.strokeStyle = '#07060d';
      c.lineWidth = 3;
      c.stroke();

      c.save();
      c.rotate(i * seg + seg / 2);
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillStyle = '#0b0a12';
      c.font = `800 ${font}px ui-rounded, -apple-system, system-ui, sans-serif`;
      const label = name.length > 14 ? name.slice(0, 13) + '…' : name;
      c.fillText(label, r - 16, 0);
      c.restore();
    });
    c.beginPath();
    c.arc(0, 0, r - 3, 0, Math.PI * 2);
    c.strokeStyle = '#f4f2ff';
    c.lineWidth = 4;
    c.stroke();
  }

  function renderList() {
    chips.replaceChildren(...names.map((name, i) =>
      h('span', { class: 'chip', style: `--c:${colorFor(i, names.length)}` }, name,
        h('button', {
          type: 'button', 'aria-label': `${name} entfernen`,
          onclick: () => { if (!spinning) removeAt(i); },
        }, '×'))));
    note.textContent = names.length < 2
      ? 'Mindestens 2 Namen eintragen – sie bleiben auf diesem Gerät gespeichert.'
      : `${names.length} Namen · Rad in der Mitte antippen zum Drehen`;
    hub.disabled = names.length < 2;
    clearBtn.hidden = names.length === 0;
    renderTemplates();
    draw();
  }

  /* ---------- Vorlagen ---------- */
  const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  function renderTemplates() {
    saveBtn.disabled = names.length < 2;
    if (!templates.length) {
      tplList.replaceChildren(h('p', { class: 'muted small-note' },
        'Noch keine Vorlagen. Speichere z. B. eure WG oder den Stammtisch – dann lädst du die Namen später mit einem Tipp.'));
      return;
    }
    tplList.replaceChildren(...templates.map((t, i) => {
      const del = h('button', { type: 'button', class: 'tpl-del', 'aria-label': `Vorlage ${t.name} löschen` }, '×');
      let armed = null;
      del.addEventListener('click', e => {
        e.stopPropagation();
        if (!armed) {
          del.textContent = 'Löschen?';
          del.classList.add('armed');
          armed = setTimeout(() => { armed = null; del.textContent = '×'; del.classList.remove('armed'); }, 2500);
          return;
        }
        clearTimeout(armed);
        templates = templates.filter((_, j) => j !== i);
        store.set('wheelTemplates', templates);
        sfx.click();
        renderTemplates();
      });
      return h('div', { class: `tpl${sameList(t.names, names) ? ' on' : ''}` },
        h('button', { type: 'button', class: 'tpl-load', onclick: () => loadTemplate(t) },
          h('strong', {}, t.name), h('span', { class: 'muted' }, `${t.names.length} Namen`)),
        del);
    }));
  }

  function loadTemplate(t) {
    if (spinning) return;
    names = [...t.names];
    result.hidden = true;
    sfx.pop();
    save();
    note.textContent = `Vorlage „${t.name}“ geladen – ${names.length} Namen`;
  }

  function saveTemplate() {
    const name = tplInput.value.trim().replace(/\s+/g, ' ');
    if (!name || names.length < 2) return;
    const i = templates.findIndex(t => t.name.toLowerCase() === name.toLowerCase());
    if (i >= 0) templates[i] = { name: templates[i].name, names: [...names] }; // gleichnamige Vorlage überschreiben
    else if (templates.length >= MAX_TEMPLATES) { note.textContent = `Maximal ${MAX_TEMPLATES} Vorlagen.`; return; }
    else templates = [...templates, { name, names: [...names] }];
    store.set('wheelTemplates', templates);
    tplInput.value = '';
    tplInput.blur();
    saveForm.hidden = true;
    saveBtn.hidden = false;
    sfx.win();
    renderTemplates();
    note.textContent = i >= 0 ? `Vorlage „${name}“ aktualisiert` : `Vorlage „${name}“ gespeichert`;
  }

  function clearList() {
    if (spinning) return;
    names = [];
    result.hidden = true;
    sfx.click();
    save();
  }

  function save() { store.set('wheelNames', names); renderList(); }

  function add() {
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) return;
    if (names.length >= MAX_NAMES) { note.textContent = `Maximal ${MAX_NAMES} Namen.`; return; }
    if (names.some(x => x.toLowerCase() === name.toLowerCase())) { note.textContent = `„${name}“ ist schon dabei.`; return; }
    names = [...names, name];
    input.value = '';
    sfx.pop();
    save();
  }

  function removeAt(i) {
    names = names.filter((_, j) => j !== i);
    sfx.click();
    save();
  }

  /* ---------- Drehen ---------- */
  // Der Zeiger sitzt oben (270° im Canvas). Feld i liegt nach Drehung um rot bei rot + [i, i+1) * seg.
  const indexAt = deg => {
    const seg = 360 / names.length;
    return Math.floor((((270 - deg) % 360) + 360) % 360 / seg);
  };

  function spin() {
    if (spinning || names.length < 2) return;
    input.blur();
    result.hidden = true;
    spinning = true;
    ui.el.classList.add('busy');

    const n = names.length;
    const seg = 360 / n;
    const winner = randInt(n); // die eigentliche Auslosung
    const offset = 0.15 + randFloat() * 0.7; // nicht genau auf der Kante
    let target = 270 - (winner + offset) * seg;
    const minEnd = rot + 360 * (5 + randInt(2));
    target += Math.ceil((minEnd - target) / 360) * 360;

    const from = rot;
    const dist = target - from;
    const dur = 5200 + randInt(1200);
    const t0 = performance.now();
    let lastIdx = indexAt(from);
    let lastTick = 0;
    sfx.whoosh();

    const frame = now => {
      if (!alive) return;
      const t = Math.min(1, (now - t0) / dur);
      rot = from + dist * (1 - Math.pow(1 - t, 4));
      canvas.style.transform = `rotate(${rot}deg)`;
      const idx = indexAt(rot);
      if (idx !== lastIdx && now - lastTick > 40) {
        lastIdx = idx;
        lastTick = now;
        sfx.tick(0.3);
      }
      if (t < 1) raf = requestAnimationFrame(frame);
      else finish(winner);
    };
    raf = requestAnimationFrame(frame);
  }

  function finish(winner) {
    spinning = false;
    rot %= 360;
    canvas.style.transform = `rotate(${rot}deg)`;
    ui.el.classList.remove('busy');
    const name = names[winner];
    sfx.lose();
    haptic([90, 60, 180]);
    result.replaceChildren(h('div', { class: 'result-card', style: `--c:${colorFor(winner, names.length)}` },
      h('div', { class: 'result-emoji' }, '🍻'),
      h('div', { class: 'result-name' }, name),
      h('div', { class: 'muted' }, 'hat verloren!'),
      h('div', { class: 'center-actions' },
        h('button', { class: 'btn', type: 'button', style: '--c:var(--violet)', onclick: spin }, 'Nochmal drehen'),
        names.length > 2 && h('button', {
          class: 'btn ghost', type: 'button',
          onclick: () => { result.hidden = true; removeAt(winner); },
        }, `${name} rausnehmen`),
        h('button', { class: 'link-btn', type: 'button', onclick: () => { result.hidden = true; } }, 'Schließen'))));
    result.hidden = false;
  }

  const onResize = () => draw();
  window.addEventListener('resize', onResize);
  requestAnimationFrame(renderList);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
  };
}
