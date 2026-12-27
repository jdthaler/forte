// midi-panel.js — the MIDI panel, which takes the keys' place at the foot of an instrument page while the
// player has it on show (the MIDI | Keys switch in the keyboard bar: shared/layout.js), once MIDI is on.
// Only where the browser has Web MIDI. It is the page's MIDI status, and all of a controller's settings:
//   the devices plugged in, each with a lamp that lights as it plays, under the MPE switch, then
//   while there is one the settings only its keys follow, Velocity curve, One-way slide, Octave and
//   Transpose (shared/midi.js midiDevices, midiSettings);
//   what the faders and the pad move: on a Seaboard RISE's drawing while one is plugged in (shared/rise.js),
//   else a dropdown each;
//   what each finger does: Strike, Glide, Slide, Press and Lift, each on a line, with a lamp lit while it
//   comes in, what it moves (a dropdown: shared/moves.js), how far it is, and its Expression switch;
//   a Roland FC-300 once one is seen (shared/fc300.js), and a RISE's own settings.
//
//   const panel = midiPanel();   panel.element; panel.section(key, element) puts a section in its place
// Other code adds one with a `forte-midi-section` event on document, { section, element } (rise.js, fc300.js).

import { FADERS, midiDevices, midiSettings, mpeMode } from './midi.js';
import { DIMENSIONS, GLIDE_REACH, SLOTS, movePicker, moveReach, pageMoves, slotHint } from './moves.js';
import { EXPRESSION } from './expression.js';
import { explains } from './info.js';
import { unfocus } from './focus.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const FLASH = 600; // ms: Strike's and Lift's lamps stay lit this long
// The sections in order; with no RISE plugged in, an FC-300 stands where its drawing would, before the rest
const ORDER = { devices: 0, rise: 2, faders: 3, fingers: 4, own: 6 };
const STORE = 'forte/midi-panel/v1'; // (shared/layout.js keeps whether it is on show there too)

/** What is kept of the panel in this browser, on every page: { shown, open: { section: whether its fold is open } }. */
export const panelPrefs = (change) => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { /* corrupt, or storage blocked */ }
  if (change) try { localStorage.setItem(STORE, JSON.stringify(s = { ...s, ...change })); } catch { /* storage blocked */ }
  return s;
};

/** An ⓘ that opens `text` (a string, or an element kept out of sight in the panel). */
export function panelInfo(title, text, near) {
  const b = el('button', 'forte-info', 'i');
  b.type = 'button';
  b.setAttribute('aria-label', `About ${title}`);
  b.setAttribute('aria-expanded', 'false');
  explains(b, { title, text, near });
  return b;
}

export function midiPanel() {
  const panel = el('section', 'forte-midi');
  panel.id = 'forte-midi';
  panel.setAttribute('aria-label', 'MIDI');
  const parts = new Map(); // key → element
  // each section where it belongs, whatever order they come in
  function order() {
    const rise = parts.get('rise')?.isConnected;
    const at = (key) => (key === 'fc300' ? (rise ? 7 : 1) : ORDER[key] ?? 8);
    const list = [...parts].filter(([key, e]) => e.isConnected && (key !== 'faders' || !rise)).sort(([a], [b]) => at(a) - at(b)).map(([, e]) => e);
    parts.get('faders')?.toggleAttribute('hidden', !!rise);
    if (list.some((e, i) => panel.children[i] !== e)) panel.prepend(...list);
    // (a fold that opens as the player left it; an FC-300's starts shut beside a RISE, which has the room)
    for (const [key, e] of parts) if (e.tagName === 'DETAILS') { const open = panelPrefs().open?.[key] ?? (key === 'fc300' && !rise); if (e.open !== open) e.open = open; }
  }
  const p = {
    element: panel,
    section(key, element) {
      if (!parts.has(key) && element.tagName === 'DETAILS') element.querySelector('summary').addEventListener('click', () => panelPrefs({ open: { ...panelPrefs().open, [key]: !element.open } }));
      parts.set(key, element);
      if (!element.isConnected) panel.append(element);
      order();
    },
    /** What the faders and the fingers move, once the page has its instrument's moves (shared/shell.js). */
    fill() {
      const moves = pageMoves();
      if (!moves || parts.has('fingers')) return;
      p.section('faders', faders(moves));
      p.section('fingers', fingers(moves));
    },
  };
  const devices = el('div', 'forte-midi-in'), settings = midiSettings();
  settings.hidden = true; // with nothing plugged in they would do nothing (Jesse asked it of Velocity curve, 2026-12-27)
  document.addEventListener('forte-midi-devices', (e) => { settings.hidden = !e.detail; });
  devices.append(midiDevices(), settings);
  p.section('devices', devices);
  document.addEventListener('forte-midi-section', (e) => { if (e.detail.element) p.section(e.detail.section, e.detail.element); else order(); });
  return p;
}

// ---- what the faders and the pad move, for any controller that sends their CCs --------------------------

function faders(moves) {
  const box = el('section', 'forte-midi-faders'), head = el('div', 'forte-midi-head'), list = el('div', 'forte-midi-rows');
  head.append(el('h3', '', 'Faders and pad'), panelInfo('Faders and pad', slotHint('fader1'), box));
  for (const [cc, name] of FADERS) {
    const row = el('div', 'forte-midi-fader');
    row.append(el('b', '', name), el('small', '', `CC ${cc}`), movePicker(moves, SLOTS.find((s) => s.cc === cc).id));
    list.append(row);
  }
  box.append(head, list);
  return box;
}

// ---- what each finger does ----------------------------------------------------------------------------

const signed = (v, text) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${text}`;
// a dimension's value as its line says it: a glide in semitones, the rest out of 127 (a slide up or down from where it landed)
export function dimText(id, v) {
  if (!Number.isFinite(v)) return '–';
  if (id === 'glide') return signed(+v.toFixed(2), `${Math.abs(v).toFixed(Math.abs(v) < 10 ? 2 : 1)} st`);
  const n = Math.round(Math.abs(v) * 127);
  return id === 'slide' && n ? signed(v, n) : String(n);
}

function fingers(moves) {
  const box = el('section', 'forte-midi-fingers'), head = el('div', 'forte-midi-head'), list = el('div', 'forte-midi-rows');
  list.setAttribute('role', 'list');
  const about = el('div', 'forte-midi-about');
  const reset = el('button', 'forte-midi-reset', 'Reset');
  reset.type = 'button';
  reset.title = 'Every fader and finger back to what this instrument gives it';
  reset.addEventListener('click', () => { moves.reset(); unfocus(reset); });
  const rows = DIMENSIONS.map(([id, name, how]) => {
    const row = el('div', 'forte-midi-finger');
    row.setAttribute('role', 'listitem');
    row.dataset.dim = id;
    const meter = el('span', `forte-midi-meter${id === 'glide' || id === 'slide' ? ' signed' : ''}`), val = el('span', 'forte-midi-val');
    meter.append(el('i'));
    // its Expression switch (shared/expression.js), where the instrument answers to it: the page's own,
    // which the shell keeps in step (shared/shell.js: 'forte-switches', 'forte-switch')
    const p = EXPRESSION.params.find((q) => q.id === `${id}On`), sw = el('input', 'forte-midi-switch');
    sw.type = 'checkbox';
    sw.setAttribute('aria-label', p.label);
    sw.addEventListener('change', () => { document.dispatchEvent(new CustomEvent('forte-switch', { detail: { id: p.id, on: sw.checked } })); unfocus(sw); });
    row.append(el('i', 'forte-midi-lamp'), el('b', '', name), movePicker(moves, id), meter, val, sw, moveReach(moves, id));
    list.append(row);
    const said = el('p'), what = el('span');
    said.append(el('b', '', name), ` ${how}. Here: `, what, '.');
    about.append(said);
    return { id, row, meter, val, sw, p, what, at: -Infinity, was: NaN };
  });
  about.append(el('p', '', slotHint('chosen')));
  head.append(el('h3', '', 'What each finger does'), panelInfo('What each finger does', about, box), reset);
  box.append(head, list, about);

  let switches = {}; // the page's Expression switches, as the shell last told them (none: no switch here)
  function says() {
    reset.hidden = !moves.any();
    const off = mpeMode() === 'off';
    for (const r of rows) {
      const has = r.p.id in switches && !moves.takes(r.id); // (one with a control chosen for it needs no switch)
      const on = has ? switches[r.p.id] : true;
      r.sw.classList.toggle('none', !has); r.sw.disabled = !has; r.sw.checked = on;
      r.sw.title = has ? `${r.p.label}: ${on ? 'on' : 'off'}` : '';
      r.what.textContent = r.row.title = moves.says(r.id).replace(/\.$/, '');
      r.row.classList.toggle('off', !on || !moves.now(r.id) || (off && ['glide', 'slide'].includes(r.id)));
    }
  }
  document.addEventListener('forte-switches', (e) => { switches = e.detail ?? {}; says(); });
  document.addEventListener('forte-moves', says);
  document.addEventListener('forte-mpe', says);

  // drawn at most once a frame, while the panel is on show
  let frame = 0;
  const request = () => { if (!frame && box.offsetParent) frame = requestAnimationFrame(draw); };
  function draw() {
    frame = 0;
    const h = moves.hands(), t = performance.now();
    let more = false;
    for (const r of rows) {
      const v = h[r.id];
      if ((r.id === 'strike' || r.id === 'lift') && h.count[r.id] !== r.was) { r.was = h.count[r.id]; if (r.was) r.at = t; }
      const lit = r.id === 'strike' || r.id === 'lift' ? t - r.at < FLASH : h.down && Math.abs(v) > (r.id === 'glide' ? 0.05 : 0.01);
      more ||= lit && t - r.at < FLASH;
      r.row.classList.toggle('on', lit);
      r.row.firstChild.classList.toggle('on', lit);
      if (r.id === 'glide' || r.id === 'slide') { // from the middle, either way
        const R = r.id === 'slide' ? 1 : moves.takes('glide') ? GLIDE_REACH : moves.I.mpe?.bend || 12, u = Math.max(-1, Math.min(1, v / R)) / 2;
        r.meter.style.setProperty('--from', 0.5 + Math.min(0, u)); r.meter.style.setProperty('--w', Math.abs(u));
      } else r.meter.style.setProperty('--v', v);
      r.val.textContent = h.count.strike ? dimText(r.id, v) : '–';
    }
    if (more) request();
  }
  moves.watch(request);
  if (window.ResizeObserver) new ResizeObserver(request).observe(box); // … and as it comes on show
  says(); draw();
  document.dispatchEvent(new Event('forte-switches?')); // the page's switches as they are now
  return box;
}
