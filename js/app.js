// Startpunkt: Hauptmenü, Einstellungen und Navigation zwischen den Modi.
import { settings, unlockAudio, keepAwake, sfx, haptic } from './fx.js';
import { h } from './ui.js';
import { fingerMode, tapMode } from './modes/finger.js';
import { bombMode } from './modes/bomb.js';
import { bottleMode } from './modes/bottle.js';
import { matchesMode } from './modes/matches.js';
import { wheelMode } from './modes/wheel.js';
import { numberMode } from './modes/number.js';

const MODES = [fingerMode, tapMode, bombMode, bottleMode, matchesMode, wheelMode, numberMode];
const root = document.getElementById('app');
let cleanup = null;

/* ---------- Hauptmenü ---------- */
function renderHome() {
  const isStandalone = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

  root.append(h('section', { class: 'home' },
    h('header', { class: 'home-head' },
      h('div', {},
        h('h1', { class: 'logo' }, 'Chooser')),
      h('button', {
        class: 'icon-btn', type: 'button', 'aria-label': 'Einstellungen', onclick: openSettings,
        html: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
      })),
    h('nav', { class: 'mode-grid' },
      MODES.map(m => h('a', { class: 'mode-card', href: `#${m.id}`, style: `--c:${m.color}` },
        h('span', { class: 'mode-icon' }, m.icon),
        h('span', { class: 'mode-title' }, m.title),
        h('span', { class: 'mode-desc' }, m.desc)))),
    !isStandalone && h('div', { class: 'install-hint' },
      h('strong', {}, 'Als App installieren'),
      h('span', {}, isIOS
        ? 'In Safari unten auf „Teilen“ (□↑) tippen → „Zum Home-Bildschirm“.'
        : 'Im Browser-Menü „Zum Startbildschirm hinzufügen“ wählen.'))));
}

/* ---------- Einstellungen ---------- */
function openSettings() {
  const row = (title, sub, key) => {
    const input = h('input', { type: 'checkbox', switch: true });
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      if (input.checked && key === 'sound') sfx.win();
      if (input.checked && key === 'haptics') haptic(30);
    });
    return h('label', { class: 'set-row' }, h('span', {}, h('strong', {}, title), h('small', {}, sub)), input);
  };
  const close = () => backdrop.remove();
  const backdrop = h('div', { class: 'sheet-backdrop', onclick: e => { if (e.target === backdrop) close(); } },
    h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Einstellungen' },
      h('div', { class: 'sheet-head' },
        h('h3', {}, 'Einstellungen'),
        h('button', { class: 'link-btn', type: 'button', onclick: close }, 'Fertig')),
      row('Töne', 'Stumm, solange der Lautlos-Schalter an ist', 'sound'),
      row('Vibration', 'iPhone: ab iOS 18 und nicht bei jedem Effekt', 'haptics'),
      h('p', { class: 'sheet-foot' },
        'Alle Auslosungen nutzen den sicheren Zufallsgenerator deines Geräts. ' +
        'Es werden keine Daten verschickt – Namen und Einstellungen bleiben auf diesem iPhone.')));
  document.body.append(backdrop);
}

/* ---------- Navigation (#finger, #bombe …) ---------- */
function route() {
  if (cleanup) {
    try { cleanup(); } catch (err) { console.error(err); }
    cleanup = null;
  }
  document.querySelector('.sheet-backdrop')?.remove();
  root.replaceChildren();
  const mode = MODES.find(m => m.id === location.hash.slice(1));
  if (mode) cleanup = mode.mount(root) || null;
  else renderHome();
}
window.addEventListener('hashchange', route);
route();

/* ---------- iOS-Feinheiten ---------- */
// Ton freischalten und Bildschirm wach halten (geht nur nach einer Berührung).
const wake = () => { unlockAudio(); keepAwake(); };
document.addEventListener('pointerdown', wake, { passive: true });
document.addEventListener('touchend', wake, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
// Kein Zoomen per Zwei-Finger-Geste.
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- Offline-Fähigkeit ---------- */
// Kommt eine neue Version an, lädt die App sich einmal neu – aber nur im Hauptmenü,
// damit keine laufende Runde unterbrochen wird.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  let pending = false;
  const reloadWhenIdle = () => {
    if (!location.hash || location.hash === '#') location.reload();
    else pending = true;
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadWhenIdle(); });
  window.addEventListener('hashchange', () => { if (pending) reloadWhenIdle(); });
  navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Service Worker:', err));
}
