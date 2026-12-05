// Gemeinsame Helfer: Zufall, Speicher, Töne, Vibration, Bildschirm-wach-halten.

/* ---------- Farben ---------- */
export const COLORS = ['#ff3b6b', '#3bd1ff', '#ffd23b', '#7cff6b', '#b86bff', '#ff8a3b', '#3bffc4', '#ff6bd6'];
export const TEAM_COLORS = ['#ff3b6b', '#3bd1ff', '#ffd23b', '#7cff6b'];
export const TEAM_NAMES = ['Team Rot', 'Team Blau', 'Team Gelb', 'Team Grün'];

/* ---------- Speicher (bleibt auf dem Gerät) ---------- */
export const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('los:' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem('los:' + key, JSON.stringify(value)); } catch { /* privater Modus */ }
  },
};

export const settings = {
  get sound() { return store.get('sound', true); },
  set sound(v) { store.set('sound', !!v); },
  get haptics() { return store.get('haptics', true); },
  set haptics(v) { store.set('haptics', !!v); },
};

/* ---------- Zufall (kryptografisch, ohne Verzerrung) ---------- */
const u32 = new Uint32Array(1);
function rand32() {
  crypto.getRandomValues(u32);
  return u32[0];
}

/** Ganze Zufallszahl von 0 bis n-1, gleichverteilt. */
export function randInt(n) {
  if (n <= 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  let x;
  do { x = rand32(); } while (x >= limit);
  return x % n;
}

/** Zufallszahl in [0, 1). */
export function randFloat() {
  return rand32() / 0x100000000;
}

/** Gemischte Kopie (Fisher-Yates). */
export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Töne (werden live erzeugt, keine Audiodateien) ---------- */
let audio = null;
function ctx() {
  if (!settings.sound) return null;
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

/** Muss einmal durch eine Berührung ausgelöst werden, sonst bleibt iOS stumm. */
export function unlockAudio() { ctx(); }

function tone({ freq = 440, to = null, dur = 0.1, type = 'sine', vol = 0.2, delay = 0 }) {
  const c = ctx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ dur = 1, vol = 0.6, from = 2000, to = 80, delay = 0 }) {
  const c = ctx();
  if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t);
}

export const sfx = {
  pop: () => tone({ freq: 480 + randInt(260), to: 980, dur: 0.09, type: 'triangle', vol: 0.16 }),
  click: () => tone({ freq: 300, to: 160, dur: 0.06, type: 'triangle', vol: 0.12 }),
  /** p = Fortschritt 0..1, macht den Tick höher */
  tick: (p = 0) => tone({ freq: 900 + 900 * p, dur: 0.035, type: 'square', vol: 0.05 }),
  note: i => tone({ freq: 392 * Math.pow(2, (i * 2) / 12), dur: 0.16, type: 'triangle', vol: 0.15 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'triangle', vol: 0.13, delay: i * 0.08 })),
  lose: () => [392, 370, 349, 294].forEach((f, i) =>
    tone({ freq: f, to: i === 3 ? 220 : null, dur: i === 3 ? 0.6 : 0.22, type: 'sawtooth', vol: 0.07, delay: i * 0.22 })),
  whoosh: () => noise({ dur: 0.5, vol: 0.18, from: 3000, to: 300 }),
  boom: () => {
    noise({ dur: 1.6, vol: 0.9, from: 1800, to: 50 });
    tone({ freq: 140, to: 30, dur: 0.9, type: 'sine', vol: 0.6 });
  },
};

/* ---------- Vibration ---------- */
// Android: navigator.vibrate. iPhone (ab iOS 18): Safari kennt kein vibrate,
// aber das Umschalten eines versteckten <input switch> löst eine kurze Haptik aus.
function iosTap() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

/** pattern: Millisekunden oder Muster wie [80, 60, 160] (an, aus, an …) */
export function haptic(pattern = 12) {
  if (!settings.haptics) return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
      return;
    }
    const steps = Array.isArray(pattern) ? pattern : [pattern];
    let t = 0;
    steps.forEach((ms, i) => {
      if (i % 2 === 0) setTimeout(iosTap, t);
      t += ms;
    });
  } catch { /* egal */ }
}

/* ---------- Bildschirm nicht ausschalten ---------- */
let wakeLock = null;
export async function keepAwake() {
  try {
    if (!('wakeLock' in navigator) || wakeLock || document.visibilityState !== 'visible') return;
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* nicht unterstützt */ }
}
