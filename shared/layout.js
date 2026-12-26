// layout.js — the layout of every instrument page, the same on a phone, a tablet
// and a desktop. Top to bottom:
//   header    the instrument's name, which is also the menu (shared/nav.js); How it
//             works; audio, Enable MIDI (until MIDI is on: the MIDI devices drawer is its
//             status) and Panic;
//   views     a bar, then the pictures only, the ones turned on sharing the space in rows.
//             The bar has a toggle for each view (a tap turns it on or off: at first the
//             main views, cards marked data-perform, are on and the rest off), then its
//             tools (Discover | Perform) and a button that folds the views away;
//   controls  a bar, then the Controls panel (#controls), which opens on the instrument's main
//             controls: any control surface a page marks data-control, such as the organ's
//             drawbars, then those its descriptor lists (main), a real instrument's own and the
//             few that most change its physics. The bar's All controls brings every control
//             instead, the groups side by side; then come its tools (the presets, with "Default
//             settings", which stands in for the page's Reset button) and a button that folds the
//             panel away. The main controls take the height they need and the views the rest;
//             with every control on show the bar's top edge is a handle: dragged, it shares the
//             height between the views and the controls, down to nothing for either (the bars stay);
//   footer    the keyboard bar (⌨ for the page's computer-keyboard and MIDI hints, key size, ◀ an
//             overview of the whole range ▶, the few small controls you reach for mid-phrase,
//             marked `strip: true` (which the page gives data-perform): the volume, a pedal;
//             then the pedal button) and the
//             keys: as many as fit the width at the chosen key size.
// A phone has no room to share: there the page scrolls, the views above the controls, and
// the controls' bar sticks above the keys; its chevron scrolls the controls up into view.
// Explanations wait behind ⓘ buttons: a parameter's hint, a view's caption. Each opens in a
// small window over the page (shared/info.js), one at a time, and nothing moves for it.
// Discover shows the toggles and every explanation. Perform is for playing and for a
// projector: the views turned on fill the screen with no toggles, no Controls panel
// until More controls, and no text in them
// (no titles, readouts, captions, legends or tables, and nothing drawn by fillText on
// their canvases; a card with data-keep-text keeps its own). The mode is the same on
// every page, and so are All controls and how the height is shared; everything else, what's turned
// on among it, is remembered per instrument. In Perform the controls' bar gives the views its room: the
// presets and More controls (its chevron) move to the keyboard bar's end, and back in Discover.
// Also handles iOS audio quirks, and keeps the screen awake in Perform while audio runs. Imported by
// shared/nav.js, so it runs before the page's own scripts. Other code can add its own
// tools to either bar: barTools('views') or barTools('controls').

import { rotaryKnob, fillOf } from './faces.js';
import { focusedByPointer, unfocus } from './focus.js';
import { explains } from './info.js';
import { installDropdowns } from './dropdown.js';
import { inPlugin } from './in-plugin.js';
import { midiSettings, midiDevices, midiLamp, touchControl } from './midi.js';
import { latencyOf, LATE_MS } from './latency.js';

const body = document.body;
installDropdowns(); // what a dropdown opens, as a panel (shared/dropdown.js)
const STORE = `forte/${body.dataset.instrument || 'page'}/layout/v1`;
const MODE = 'forte/mode/v1';
const touch = matchMedia('(pointer: coarse)').matches;
// (in a plugin's window, never: it is a desktop's, however short the views' frame; shared/in-plugin.js)
const phoneQuery = matchMedia(inPlugin ? 'not all' : '(max-width: 600px), (max-width: 1050px) and (max-height: 500px)'); // as shared/layout.css
const sidewaysQuery = matchMedia(inPlugin ? 'not all' : '(max-width: 1050px) and (max-height: 500px)'); // a phone held sideways, as layout.css
const SIZES = ['s', 'm', 'l', 'xl'];
const KEY_W = { s: 22, m: 30, l: 42, xl: 56 }; // the narrowest a white key may be, px
if (!navigator.requestMIDIAccess) body.classList.add('no-midi'); // Safari, and every browser on iPhone and iPad: no MIDI button (About Forte says where MIDI works)
const prefs = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { /* corrupt */ }
  const bool = (v, d) => (typeof v === 'boolean' ? v : d);
  const flags = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => typeof v === 'boolean'));
  return { // keep only well-formed stored values
    perform: { controls: bool(s.perform?.controls, false) }, // the controls panel in Perform (More controls)
    views: flags(s.views), // each view turned on or off; the rest as the page has them
    kb: SIZES.includes(s.kb) ? s.kb : touch ? 'l' : 'm',
    start: Number.isInteger(s.start) ? s.start : null, // the first key shown
  };
})();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch { /* storage unavailable */ } };
let mode = (() => { try { return !inPlugin && localStorage.getItem(MODE) === 'perform' ? 'perform' : 'discover'; } catch { return 'discover'; } })();
const performing = () => mode === 'perform';
// The views' share of the height the views and the controls have between them, on every page:
// 0 folds the views away, 1 the controls; `open` is the share to go back to from either.
const SPLIT = 'forte/split/v1', SHARE = 0.6;
const split = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SPLIT) || '{}') || {}; } catch { /* corrupt */ }
  const share = (v, d, ends) => (Number.isFinite(v) && v >= 0 && v <= 1 && (ends || (v > 0 && v < 1)) ? v : d);
  return { views: share(s.views, SHARE, true), open: share(s.open, SHARE, false) };
})();
// The Controls panel's main controls, or every control: the same on every page.
const CONTROLS = 'forte/controls/v1';
let every = (() => { try { return localStorage.getItem(CONTROLS) === 'all'; } catch { return false; } })();
const saveSplit = () => { try { localStorage.setItem(SPLIT, JSON.stringify(split)); } catch { /* storage unavailable */ } };

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
// (a button drawn with a symbol, ◀ ⌨ +, is named by its title: a screen reader can't say a glyph)
function button(text, title) {
  const b = el('button', '', text); b.type = 'button';
  if (title) { b.title = title; if (!/[\p{L}\p{N}]/u.test(text)) b.setAttribute('aria-label', title); }
  return b;
}
function infoButton(label) {
  const b = button('i');
  b.className = 'forte-info';
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-expanded', 'false');
  return b;
}

const header = document.querySelector('body > header');
const mainEl = document.querySelector('body > main');
const sidebar = document.querySelector('#controls');
const footer = document.querySelector('body > footer');
const viewsEl = document.querySelector('#views');

// ---------------------------------------------------------------------------
// the bars: one heads the views and one the controls. Each has its toggles (which take what
// room is left, wrapping, or on a phone sliding sideways), then its tools, then a button
// that folds its panel away.

const CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>';
function makeBar(kind, label, aria, panel) {
  const bar = el('div', `forte-bar forte-${kind}-bar`);
  const toggles = el('div', 'forte-toggles'), row = el('div', `forte-${kind === 'views' ? 'view' : 'control'}-toggles`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', aria);
  row.appendChild(el('span', 'forte-toggles-label', label));
  toggles.appendChild(row);
  const tools = el('div', 'forte-bar-tools');
  const fold = button('');
  fold.className = 'forte-fold';
  fold.innerHTML = CHEVRON;
  fold.setAttribute('aria-controls', panel.id);
  bar.append(toggles, tools, fold);
  panel.before(bar);
  return { bar, row, tools, fold };
}
const bars = {};
export function barTools(kind) { return bars[kind]?.tools ?? null; }
// What a guided tour (shared/tour.js) needs of the layout: the views by name, only some of them
// shown for a while, the keys (to play them and bring them into sight) and whether audio runs.
export const tourLayout = {
  views: () => views.map(({ key, name }) => ({ key, name })),
  show(keys) { touring = keys ? new Set(keys) : null; body.classList.toggle('touring', !!touring); apply(); },
  // the controls a step is about, shown for a while among the main ones
  mark(controls) { marked = new Set(controls); placeMain(); },
  keys: null, // { kb, reveal(lo, hi) }, once the page builds its keys (attachKeyboard)
  audio: () => [...contexts].some((c) => c.state === 'running'),
};

// ---------------------------------------------------------------------------
// views: a toggle for each view in the views' bar, and the views turned on, in a grid

const cards = viewsEl ? [...viewsEl.querySelectorAll('.card')] : [];
const surfaces = cards.filter((c) => c.hasAttribute('data-control')); // controls, not views
let shown = cards.filter((c) => !surfaces.includes(c));
let main = shown.filter((c) => c.hasAttribute('data-perform'));
if (!main.length) main = shown.filter((c) => c.querySelector('canvas')).slice(0, 2);
shown = [...main, ...shown.filter((c) => !main.includes(c))]; // the main ones first
const viewName = (c, i) => c.dataset.view || c.querySelector('h2')?.textContent.trim() || `View ${i + 1}`;
const viewKey = (c, i) => c.id || viewName(c, i).toLowerCase().replace(/[^a-z0-9]+/g, '-');
// the key once, from the page as written: a title changes (its note, its ⓘ), the key mustn't
// A guided tour (shared/tour.js) shows, for a while, only the views it is about (`touring`, their
// keys), without changing which the player turned on.
let touring = null;
const views = shown.map((card, i) => {
  const key = viewKey(card, i);
  return { card, key, name: viewName(card, i), on: () => (touring ? touring.has(key) : prefs.views[key] ?? main.includes(card)) };
});
// A view's canvas is a picture to a screen reader: named by its view and described by its
// caption (which waits behind the view's ⓘ).
for (const { card, key, name } of views) {
  const cvs = [...card.querySelectorAll('canvas')].filter((cv) => !cv.hasAttribute('aria-label') && cv.getAttribute('aria-hidden') !== 'true');
  const cap = card.querySelector('.caption');
  if (cap && !cap.id) cap.id = `forte-caption-${key}`;
  cvs.forEach((cv, i) => {
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', cvs.length > 1 ? `${name}, ${i + 1} of ${cvs.length}` : name);
    if (cap) cv.setAttribute('aria-describedby', cap.id);
  });
}
let stage = null, hint = null;
if (viewsEl && shown.length && mainEl) {
  bars.views = makeBar('views', 'Views', 'Views to show', viewsEl);
  for (const v of views) {
    v.toggle = button(viewName(v.card, 0), 'Show or hide this view');
    v.toggle.addEventListener('click', () => {
      if (touring) { if (!touring.delete(v.key)) touring.add(v.key); } // for this step of the tour only
      else { prefs.views[v.key] = !v.on(); save(); }
      apply(); unfocus(v.toggle);
    });
    bars.views.row.appendChild(v.toggle);
  }
  stage = el('div', 'forte-stage');
  hint = el('p', 'forte-no-view', 'Every view is off: turn one on above.');
  stage.append(...shown, hint);
  viewsEl.replaceChildren(stage);
}
// The views turned on fill the stage in rows, as even as they go: the first rows take the
// extra one, and a short last row stretches across. As many abreast (up to four) as gives
// each the most room, so a short stage puts them side by side and a tall one stacks them;
// on a phone, where the page scrolls, one above another (two abreast in landscape).
const tall = matchMedia('(orientation: portrait)');
const GAP = 12, ASPECT = 1.6, NARROWEST = 260; // the stage's gap; a view's shape, and its narrowest, px
function columns(n) {
  if (phoneQuery.matches) return tall.matches ? 1 : Math.min(n, 2);
  const W = stage.clientWidth, H = stage.clientHeight;
  if (!W || !H) return null; // folded away: as it was
  let best = 1, room = 0;
  for (let c = 1; c <= Math.min(n, 4); c++) {
    const r = Math.ceil(n / c), w = (W - GAP * (c - 1)) / c, h = (H - GAP * (r - 1)) / r;
    if (c > 1 && w < NARROWEST) break;
    const fit = Math.min(w / ASPECT, h); // the largest view of that shape the cell holds
    if (fit > room + 1) { room = fit; best = c; }
  }
  return best;
}
let cols = 1;
function arrange() {
  if (!stage) return;
  const on = views.filter((v) => v.on()), n = on.length;
  cols = columns(n) ?? cols;
  const rows = Math.ceil(n / Math.max(1, Math.min(cols, n)));
  let i = 0;
  for (let r = 0; r < rows; r++) {
    const k = Math.ceil((n - i) / (rows - r)); // views in this row
    for (let j = 0; j < k; j++, i++) on[i].card.style.gridColumn = `span ${12 / k}`;
  }
  for (const v of views) {
    v.card.hidden = !v.on();
    v.toggle.setAttribute('aria-pressed', String(v.on()));
  }
  stage.style.setProperty('--rows', rows);
  hint.hidden = n > 0;
}

// The controls: the Controls panel, and the groups the page builds in it (maybe after this runs).
// A group whose parameters have all moved above the keys has none.
const groups = [];
let mainBox = null, mainHome = null, allButton = null, controlsLabel = null;
if (sidebar && mainEl) {
  bars.controls = makeBar('controls', 'Controls', 'Controls to show', sidebar);
  // the views first in the page's order too, as on screen: Tab and screen readers reach them before the controls
  if (bars.views && viewsEl.parentElement === bars.controls.bar.parentElement) bars.controls.bar.before(bars.views.bar, viewsEl);
  controlsLabel = bars.controls.row.querySelector('.forte-toggles-label');
  allButton = button('All controls', 'Show every control of the instrument');
  allButton.className = 'forte-all';
  allButton.hidden = true; // until the page has main controls (placeMain)
  allButton.addEventListener('click', () => {
    every = !every;
    try { localStorage.setItem(CONTROLS, every ? 'all' : 'main'); } catch { /* storage unavailable */ }
    apply(); unfocus(allButton);
  });
  bars.controls.row.appendChild(allButton);
  mainBox = el('div', 'forte-main');
  mainBox.setAttribute('role', 'group');
  mainBox.setAttribute('aria-label', 'Main controls');
  sidebar.prepend(mainBox);
}
// A control surface (the organ's drawbars) comes first among the groups, two columns wide.
if (bars.controls && surfaces.length) {
  const at = sidebar.querySelector('#groups');
  for (const s of [...surfaces].reverse()) {
    s.classList.add('forte-surface');
    if (at) at.prepend(s); else sidebar.appendChild(s);
  }
}
function addGroups() {
  if (!bars.controls) return;
  for (const det of sidebar.querySelectorAll('.forte-surface:not([data-key]), details.group:not([data-key])')) {
    const surface = det.classList.contains('forte-surface');
    if (!surface && !det.querySelector('.param')) continue;
    const sum = det.querySelector('summary'), name = (surface ? det.dataset.view : sum?.textContent.trim()) || `Controls ${groups.length + 1}`;
    det.dataset.key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    sum?.addEventListener('click', (e) => e.preventDefault());
    // its title opens nothing: no stop for Tab, and it names the group
    if (sum) sum.tabIndex = -1;
    det.setAttribute('role', 'group');
    det.setAttribute('aria-label', name);
    groups.push(det);
  }
  for (const det of groups) if (det.tagName === 'DETAILS') det.open = true;
}
// The main controls: the surfaces, then what the page marks data-main (the descriptor's main,
// shared/shell.js; the organ's switches), in that order. While they alone are on show they stand in
// a box of their own, each leaving a mark where it came from, to go back to with All controls: the
// ones drawn as the instrument has them (stops, tabs, knobs: shared/faces.js) by their groups, and
// so is a long run of sliders (the Telharmonium's stops); the rest side by side.
const homes = new Map(); // a main control → the mark where it came from
let marked = new Set(); // what a tour's step is about (tourLayout.mark)
let laid = []; // the main controls on show, in order
const LONG = 6; // sliders of one group, or more, stand together
function placeMain() {
  if (!mainBox) return;
  const own = [...sidebar.querySelectorAll('[data-main]')].sort((a, b) => a.dataset.main - b.dataset.main);
  const some = own.length > 0 || homes.size > 0;
  const showing = some && !every;
  body.classList.toggle('main-controls', showing);
  allButton.hidden = !some;
  allButton.setAttribute('aria-pressed', String(every));
  allButton.title = every ? 'Show only the main controls' : 'Show every control of the instrument';
  controlsLabel.textContent = showing ? 'Main controls' : 'Controls';
  const also = [...marked].filter((p) => !p.hasAttribute('data-main') && !p.hasAttribute('data-twin') && (homes.has(p) || p.closest('#groups')));
  const want = showing ? [...surfaces, ...own, ...also] : [];
  if (want.length === laid.length && want.every((p, i) => p === laid[i])) return;
  for (const [p, home] of homes) home.replaceWith(p);
  homes.clear();
  laid = want;
  const from = new Map(want.map((p) => [p, p.closest('details.group')])), faced = (p) => p.hasAttribute('data-face');
  const sliders = new Map(), sets = new Map(), boxes = [], rest = el('div', 'forte-main-row');
  for (const [p, g] of from) if (g && p.querySelector('input[type=range]') && !faced(p)) sliders.set(g, (sliders.get(g) ?? 0) + 1);
  for (const p of want) {
    const g = from.get(p), long = !faced(p) && sliders.get(g) >= LONG;
    homes.set(p, document.createComment(''));
    p.replaceWith(homes.get(p));
    if (!p.classList.contains('param')) boxes.push(p);
    else if (also.includes(p) || !(faced(p) || long)) rest.append(p);
    else {
      let set = sets.get(g);
      if (!set) {
        set = el('div', `forte-main-set${long ? ' sliders' : ''}`);
        set.setAttribute('role', 'group');
        sets.set(g, set); boxes.push(set);
      }
      set.append(p);
    }
  }
  for (const [g, set] of sets) { // headed by the group's name, where there is more than one
    const name = g.querySelector('summary')?.textContent.trim() ?? '';
    set.setAttribute('aria-label', name);
    if (set.childElementCount > 1) set.prepend(el('h3', '', name));
  }
  mainBox.replaceChildren(...boxes, ...(rest.childElementCount ? [rest] : []));
}
// a view's caption waits behind ⓘ in its title; its window opens beside the view, not over it
for (const { card, name } of views) {
  const h2 = card.querySelector('.card-head h2') || card.querySelector('h2'), cap = card.querySelector('.caption');
  if (!h2 || !cap) continue;
  const b = infoButton(`What ${name} shows`);
  explains(b, { title: name, text: cap, near: card, sides: ['right', 'left', 'below', 'above'] });
  h2.appendChild(b);
  card.classList.add('has-notes');
}

// In Perform the views carry no text, including what their canvases draw: fillText and
// strokeText do nothing on a canvas in #views, unless its card has data-keep-text.
const quiet = new WeakMap();
const silenced = (cv) => {
  if (!quiet.has(cv)) quiet.set(cv, !!cv?.closest?.('#views') && !cv.closest('[data-keep-text]'));
  return quiet.get(cv);
};
for (const name of ['fillText', 'strokeText']) {
  const proto = window.CanvasRenderingContext2D?.prototype, draw = proto?.[name];
  if (draw) proto[name] = function (...args) { if (!(performing() && silenced(this.canvas))) draw.apply(this, args); };
}

// ---------------------------------------------------------------------------
// sharing the height: the views' share, as shown. In Discover it is the one chosen; in Perform
// the views fill the room until More controls, which opens the panel at the share last chosen
// short of either end (on a phone, in place of the views).

function share() {
  const v = chosenShare();
  return touring && v === 0 ? (performing() ? 1 : split.open) : v; // a tour shows its views, folded or not
}
function chosenShare() {
  if (!bars.controls || inPlugin) return 1; // in a plugin's window, the views alone: the window has the controls
  if (!bars.views) return 0;
  if (performing()) return !prefs.perform.controls ? 1 : phoneQuery.matches ? 0 : split.views > 0 && split.views < 1 ? split.views : split.open;
  return groups.length ? split.views : 1;
}
// what the handle and the fold buttons do: only in Discover, with both bars
const sharing = () => !performing() && !!bars.views && !!bars.controls && !body.classList.contains('main-controls');
function setShare(v, keep = true) {
  split.views = clamp(v, 0, 1);
  if (keep) {
    if (split.views > 0 && split.views < 1) split.open = split.views;
    saveSplit();
  }
  apply();
}
let handle = null;
if (bars.views && bars.controls) {
  // the handle on the controls' bar's top edge: drag it, or the bar itself where it has
  // nothing to tap; arrows, Home and End move it from the keyboard; a double click goes back
  // to the usual share
  handle = el('div', 'forte-split');
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'horizontal');
  handle.setAttribute('aria-controls', `${viewsEl.id} ${sidebar.id}`);
  handle.setAttribute('aria-label', 'Share the height between the views and the controls');
  handle.setAttribute('aria-valuemin', '0');
  handle.setAttribute('aria-valuemax', '100');
  handle.title = 'Drag to share the height between the views and the controls (double-click: as it was)';
  bars.controls.bar.prepend(handle);
  const SNAP = 56; // px: a panel smaller than this folds away
  let drag = null, tapped = 0;
  const grab = (e) => {
    if (!sharing() || phoneQuery.matches || e.button > 0) return;
    if (e.target !== handle && e.target.closest('button, select, input, a, label')) return;
    e.preventDefault();
    try { bars.controls.bar.setPointerCapture(e.pointerId); } catch { /* gone */ }
    const v = viewsEl.getBoundingClientRect().height, c = sidebar.getBoundingClientRect().height;
    drag = { id: e.pointerId, y: e.clientY, v, total: v + c, moved: false, onHandle: e.target === handle };
    body.classList.add('sharing');
  };
  bars.controls.bar.addEventListener('pointerdown', grab);
  bars.controls.bar.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !drag.total) return;
    if (Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
    if (!drag.moved) return;
    let v = clamp(drag.v + e.clientY - drag.y, 0, drag.total);
    if (v < SNAP) v = 0; else if (drag.total - v < SNAP) v = drag.total;
    setShare(v / drag.total, false);
  });
  for (const ev of ['pointerup', 'pointercancel']) {
    bars.controls.bar.addEventListener(ev, (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, onHandle } = drag;
      drag = null; body.classList.remove('sharing');
      if (moved) { setShare(split.views); return; }
      // two taps on the handle: the usual share
      if (onHandle && e.timeStamp - tapped < 400) { tapped = 0; setShare(SHARE); } else tapped = onHandle ? e.timeStamp : 0;
    });
  }
  handle.addEventListener('keydown', (e) => {
    const to = { ArrowUp: split.views - 0.05, ArrowDown: split.views + 0.05, Home: 0, End: 1 }[e.key];
    if (to === undefined || !sharing()) return;
    e.preventDefault();
    setShare(Math.round(to * 20) / 20);
  });
}
// Each bar's fold button folds its panel away, and brings it back at the share it had.
// In Perform the controls' one is More controls.
function fold(kind) {
  if (kind === 'controls' && performing()) { prefs.perform.controls = !prefs.perform.controls; save(); apply(); return; }
  const end = kind === 'views' ? 0 : 1;
  if (kind === 'controls' && phoneQuery.matches) {
    // a phone scrolls instead: controls out of sight below come up, rather than fold away unseen,
    // and controls opened are scrolled to
    if (controlsBelow()) { toControls(); return; }
    if (split.views === end) { setShare(split.open); toControls(); return; }
  }
  setShare(split.views === end ? split.open : end);
}
for (const kind of ['views', 'controls']) {
  const b = bars[kind]?.fold;
  b?.addEventListener('click', () => { fold(kind); unfocus(b); });
}
// On a phone the controls' bar sticks above the keys with the controls out of sight below it
// until the page scrolls them up: so long as it does, its chevron points up and brings them up.
function controlsBelow() {
  if (!bars.controls || !phoneQuery.matches || performing() || body.classList.contains('controls-folded')) return false;
  const kb = footer?.getBoundingClientRect().top ?? innerHeight;
  return sidebar.getBoundingClientRect().top > Math.min(kb, innerHeight) - 48; // less than a row of them shows
}
function toControls() {
  const bar = bars.controls.bar, stuck = parseFloat(getComputedStyle(bar).top) || 0; // under the status bar
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollTo({ top: scrollY + sidebar.getBoundingClientRect().top - bar.offsetHeight - stuck, behavior: smooth ? 'smooth' : 'auto' });
}
// the fold buttons' labels, and which way they point
function labelFolds() {
  const v = share();
  for (const [kind, folded, name] of [['views', v === 0, 'views'], ['controls', v === 1, 'controls']]) {
    const b = bars[kind]?.fold;
    if (!b) continue;
    const below = kind === 'controls' && controlsBelow();
    bars[kind].bar.classList.toggle('below', below);
    b.setAttribute('aria-expanded', String(!folded));
    b.title = kind === 'controls' && performing() ? (folded ? 'More controls' : 'Fewer controls: the views take the room')
      : below ? 'Show the controls'
      : folded ? `Show the ${name}` : `Hide the ${name}: the ${name === 'views' ? 'controls' : 'views'} take their room`;
    b.setAttribute('aria-label', b.title);
  }
}
if (bars.controls) {
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; labelFolds(); }); } };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
}

// ---------------------------------------------------------------------------
// the strip: the few small controls you play with, in the keyboard bar (shared/keyboard.js has it
// call attachKeyboard; until then, at the top of the footer)

const strip = el('div', 'forte-perform');
strip.setAttribute('role', 'group');
strip.setAttribute('aria-label', 'Controls to play with');
if (footer && sidebar) footer.prepend(strip);

// Call fn after every assignment to el[prop] (a page setting a control's value itself, after a
// preset or a MIDI fader), wrapping whatever setter it has: the element's own, if code here
// already wrapped it, or its prototype's.
function onAssign(el, prop, fn) {
  let o = el, d;
  while (o && !(d = Object.getOwnPropertyDescriptor(o, prop))) o = Object.getPrototypeOf(o);
  if (!d?.set) return;
  Object.defineProperty(el, prop, { configurable: true, get() { return d.get.call(this); }, set(x) { d.set.call(this, x); fn(); } });
}

// A control in the strip above the keys stays in its group in the Controls panel too: a twin,
// left where the page built it, that moves with it both ways. The page keeps the one it built
// (in the strip) and never sees the twin: the twin's moves are made on the page's control, as
// if the player had made them there, and the page's own changes (presets, Reset, MIDI) show on
// the twin as they happen. Its ids end in -panel.
const TWIN = '-panel', MARKS = ['--marks', '--trail', '--ring'];
function twin(p) {
  const t = p.cloneNode(true);
  t.removeAttribute('data-perform');
  t.removeAttribute('title');
  t.dataset.placed = '';
  t.dataset.twin = '';
  for (const n of t.querySelectorAll('[id]')) n.id += TWIN;
  for (const n of t.querySelectorAll('[aria-describedby]')) n.setAttribute('aria-describedby', n.getAttribute('aria-describedby') + TWIN);
  for (const l of t.querySelectorAll('label[for]')) l.htmlFor += TWIN;
  const a = p.querySelector('input, select'), b = t.querySelector('input, select');
  if (!a || !b) return null;
  const range = a.type === 'range', check = a.type === 'checkbox';
  const knob = t.querySelector('.forte-knob');
  let turn = null;
  if (knob) { // a knob's face needs its own hands (shared/faces.js)
    const k = rotaryKnob(b, () => b.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })), 0, knob.classList.contains('forte-dial') ? 'dial' : 'knob');
    knob.replaceWith(k.el); turn = k.show;
  }
  for (const f of t.querySelectorAll('.forte-selector, .forte-rockers')) { f.remove(); t.removeAttribute('data-face'); } // a plain dropdown
  const valA = p.querySelector('.val'), valB = t.querySelector('.val');
  // the page's control → the twin
  const pull = () => {
    if (range && b.max !== a.max) b.max = a.max; // (a slider whose stops follow the settings)
    if (check) b.checked = a.checked;
    else b.value = a.value;
    b.disabled = a.disabled;
    if (range) {
      b.style.setProperty('--fill', a.style.getPropertyValue('--fill') || fillOf(a));
      if (a.style.getPropertyValue('--stops') !== b.style.getPropertyValue('--stops')) b.style.setProperty('--stops', a.style.getPropertyValue('--stops'));
      const vt = a.getAttribute('aria-valuetext');
      if (vt !== null) b.setAttribute('aria-valuetext', vt);
      turn?.();
    }
    if (valA && valB && valB.textContent !== valA.textContent) valB.textContent = valA.textContent;
    if (t.hidden !== p.hidden) t.hidden = p.hidden;
    for (const v of MARKS) if (t.style.getPropertyValue(v) !== p.style.getPropertyValue(v)) t.style.setProperty(v, p.style.getPropertyValue(v)); // where MPE has moved it (shared/moves.js)
    if ('moved' in p.dataset) t.dataset.moved = ''; else delete t.dataset.moved;
  };
  onAssign(a, check ? 'checked' : 'value', pull);
  if (a.tagName === 'SELECT') onAssign(a, 'selectedIndex', pull);
  for (const ev of ['input', 'change']) a.addEventListener(ev, pull);
  new MutationObserver(pull).observe(p, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'style', 'aria-valuetext', 'max', 'data-moved'] });
  // the twin → the page's control, then its own event there
  const push = (type) => () => {
    if (check) a.checked = b.checked;
    else a.value = b.value;
    a.dispatchEvent(new Event(type, { bubbles: true }));
    if (type === 'change' && focusedByPointer(b)) b.blur(); // the keys go back to the instrument
  };
  b.addEventListener('input', push('input'));
  b.addEventListener('change', push('change'));
  if (range) b.addEventListener('dblclick', () => a.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
  if (range) b.addEventListener('input', () => b.style.setProperty('--fill', fillOf(b)));
  pull();
  return t;
}

// A dropdown above the keys with a few short choices becomes a row of buttons: one tap.
function shortLabels(texts) {
  for (const cut of [/\s*[(:,].*$/, /\s*\(.*$/, null]) {
    const s = texts.map((t) => (cut ? t.replace(cut, '') : t).trim());
    if (new Set(s).size === s.length && s.every((x) => x && x.length <= 18)) return s;
  }
  return null;
}
function segment(p, label) {
  const sel = p.querySelector('select');
  if (!sel || sel.options.length < 2 || sel.options.length > 4) return;
  const opts = [...sel.options], names = shortLabels(opts.map((o) => o.text));
  if (!names) return;
  const seg = el('div', 'forte-seg');
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', label);
  const btns = opts.map((o, i) => {
    const b = button(names[i], o.text);
    b.addEventListener('click', () => {
      if (sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      unfocus(b);
    });
    return b;
  });
  const sync = () => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i].selected)));
  // the page sets the dropdown's value itself (presets, Reset): follow it
  onAssign(sel, 'value', sync);
  onAssign(sel, 'selectedIndex', sync);
  sel.addEventListener('change', sync);
  seg.append(...btns);
  sel.hidden = true; sel.after(seg);
  p.classList.add('segmented');
  sync();
}

// A tile above the keys shows its label, slider and value on one line; its tooltip has the
// whole name and the value.
function titled(p, name) {
  const val = p.querySelector('.val');
  if (!val) return;
  const title = () => { p.title = `${name}: ${val.textContent}`; };
  new MutationObserver(title).observe(val, { childList: true, characterData: true, subtree: true });
  title();
}
// A pedal, drawn: a brass shoe that goes down when it's on (shared/layout.css), for the pedal button
// and a checkbox marked `pedal` above the keys. Its brass is defined once, in a hidden <svg>.
const SVG = 'http://www.w3.org/2000/svg';
function pedalGlyph() {
  if (!document.querySelector('#forte-brass')) {
    const defs = document.createElementNS(SVG, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0';
    defs.innerHTML = '<defs><linearGradient id="forte-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#d4a63e"/><stop offset="1" stop-color="#7c5a1c"/></linearGradient>' +
      '<linearGradient id="forte-brass-down" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9b75e"/><stop offset=".5" stop-color="#9c7526"/><stop offset="1" stop-color="#5a3f12"/></linearGradient></defs>';
    document.body.appendChild(defs);
  }
  const g = document.createElementNS(SVG, 'svg');
  g.setAttribute('class', 'forte-pedal-glyph');
  g.setAttribute('viewBox', '0 0 18 22');
  g.setAttribute('aria-hidden', 'true');
  g.innerHTML = '<rect x="7" y="0" width="4" height="4" rx="1" fill="#55555e"/><path d="M5 3h8l2 13c.3 3-2.4 5-6 5s-6.3-2-6-5z"/>';
  return g;
}
// The pedal's twin in the Controls panel: its name, an ⓘ and the pedal.
let pedalRow = null;
function pedalParam(label, pedalButton, stays) {
  const p = el('div', 'param forte-pedal-param');
  p.dataset.placed = '';
  p.setAttribute('role', 'group');
  const pedal = /^(Sustain|Hold)$/.test(label), name = pedal ? `${label} pedal` : label;
  p.setAttribute('aria-label', name);
  const head = el('div', 'forte-param-head'), info = infoButton(`About ${name}`);
  head.append(el('span', 'forte-pedal-name', name), info);
  const hint = el('div', 'hint', `${pedal ? `The ${label.toLowerCase()} pedal: the` : 'The'} same as holding the Space bar, or a MIDI sustain pedal (CC64). Press and hold it${stays ? ', or tap it to keep it down until you tap it again' : ''}. It is the one above the keys too.${document.body.dataset.partPedal === undefined ? '' : ' A continuous MIDI pedal plays part way down too: the felts only just touch, and a note dies away slowly under them.'}`);
  explains(info, { title: name, text: hint, near: p });
  p.append(head, pedalButton, hint);
  return p;
}
// Its place: with the dampers or the pedals if the instrument has them, else with the keys (how
// they are played), else with the computer keys' velocity, else in the first group.
function placePedal() {
  if (!pedalRow || pedalRow.isConnected || !sidebar) return;
  const groups = [...sidebar.querySelectorAll('details.group')].filter((g) => g.querySelector('.param'));
  const titled = (re) => groups.find((g) => re.test(g.querySelector('summary')?.textContent ?? ''));
  const home = titled(/damp|pedal|mute|hands/i) ?? groups.find((g) => g.querySelector('.param[data-pedal]'))
    ?? titled(/\bkeys?\b|touch|playing/i) ?? groups.find((g) => g.querySelector('[id^="p-velocity"]') || g.hasAttribute('data-velocity')) ?? groups[0];
  if (!home) return;
  const after = home.querySelector('.param[data-pedal]');
  if (after) after.after(pedalRow); else home.appendChild(pedalRow);
}

// What a screen reader says of a control: a slider's value as the page shows it (10.0 ‰, not 523),
// and its hint, read after its name.
let hints = 0;
function speak(p) {
  const c = p.querySelector('input, select'), val = p.querySelector('.val'), hint = p.querySelector('.hint');
  if (!c) return;
  if (c.type === 'range' && val) {
    const say = () => { const t = val.textContent.trim(); if (t && c.getAttribute('aria-valuetext') !== t) c.setAttribute('aria-valuetext', t); };
    new MutationObserver(say).observe(val, { childList: true, characterData: true, subtree: true });
    say();
  }
  if (hint && !c.hasAttribute('aria-describedby')) {
    if (!hint.id) hint.id = `forte-hint-${++hints}`;
    c.setAttribute('aria-describedby', hint.id);
  }
}

// Above the keys a label drops its explanation, "(…)" or "= …": "Dome rise (curvature)" is
// "Dome rise". The whole name stays the control's name, its tooltip and its ⓘ's title.
const shortLabel = (t) => t.replace(/\s*\([^()]*\)\s*$/, '').replace(/\s+=\s.*$/, '').trim() || t;

// Once the page has built its parameters: each gets its ⓘ, and the ones marked
// data-perform move to the strip in the keyboard bar (the page keeps its references to them),
// leaving a twin in their place in the Controls panel.
function placeControls() {
  if (!sidebar) return;
  placePedal();
  const fresh = [sidebar, drawerBody].flatMap((e) => (e ? [...e.querySelectorAll('.param:not([data-placed])')] : []));
  for (const p of fresh) {
    p.dataset.placed = '';
    speak(p);
    // (a face's label is short, perhaps hyphenated: its control's accessible name is the whole one)
    const lab = p.querySelector('label'), hint = p.querySelector('.hint');
    const label = (p.dataset.face && p.querySelector('input, select')?.getAttribute('aria-label')) || (lab?.textContent ?? '').replace(/\u00ad/g, '');
    const row = lab?.closest('.row');
    let info = null;
    if (hint && lab) {
      info = infoButton(`About ${label}`);
      if (row) lab.after(info);
      else if (p.classList.contains('check')) lab.after(info);
      else { const head = el('div', 'forte-param-head'); lab.before(head); head.append(lab, info); }
    }
    // the computer keys' velocity: in the drawer's Velocity section, where there is one, and only
    // there (↑ and ↓ set it too)
    const group = p.closest('details.group'), keysVelocity = velocityBox && p.querySelector('#p-velocity');
    if (keysVelocity) { group?.setAttribute('data-velocity', ''); p.removeAttribute('data-perform'); }
    if (p.hasAttribute('data-perform')) {
      // its twin stays in the panel, in its group; the volume (the Output group's) has none
      const t = group?.querySelector('summary')?.textContent.trim() === 'Output' ? null : twin(p);
      if (t) {
        p.before(t);
        const ti = t.querySelector('.forte-info');
        if (ti) explains(ti, { title: label, text: hint, near: t });
      }
      if (!p.title) p.title = label; // the whole name, when the tile cuts it short
      if (info) explains(info, { title: label, text: hint, near: p });
      // a switch drawn as the instrument has it (a regal's drawknob) is too big for the bar: there
      // it is a plain checkbox, named as the parameter is; its twin in the panel keeps the face
      if (p.dataset.face && p.classList.contains('check') && lab) {
        p.removeAttribute('data-face');
        lab.textContent = label;
      }
      segment(p, label);
      const short = shortLabel(label);
      if (lab && short !== label) {
        lab.textContent = short;
        p.querySelector('input, select')?.setAttribute('aria-label', label);
      }
      titled(p, label);
      if (p.hasAttribute('data-pedal') && lab) lab.prepend(pedalGlyph());
      strip.appendChild(p);
    } else {
      if (keysVelocity) velocityBox.append(p);
      if (info) explains(info, { title: label, text: hint, near: p });
    }
  }
}

// The presets menu offers "Default settings", which presses the page's Reset.
function addDefaults() {
  const ps = document.querySelector('#preset'), reset = document.querySelector('#reset');
  const blank = ps && [...ps.options].findIndex((o) => o.value === ''); // "Custom configuration", once the page has filled the menu
  if (!reset || !(blank >= 0) || ps.querySelector('option[value="__default"]')) return;
  ps.options[blank].after(new Option('Default settings', '__default')); // (add() would put it under the next one's heading)
}

// ---------------------------------------------------------------------------
// the bars' tools: Discover | Perform for the views, the presets for the controls; and in the
// header Full screen and MIDI

const modeBtns = [];
function setMode(m) {
  if (m === mode) return;
  mode = m;
  try { localStorage.setItem(MODE, m); } catch { /* storage unavailable */ }
  apply();
}
{
  const seg = el('div', 'forte-mode');
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', 'Mode');
  for (const [m, text, title] of [
    ['discover', 'Discover', 'Every control, the views you chose and the explanations'],
    ['perform', 'Perform', 'The views you chose filling the screen, for playing or a projector'],
  ]) {
    const b = button(text, title);
    b.dataset.mode = m;
    b.addEventListener('click', () => { setMode(m); unfocus(b); });
    seg.appendChild(b); modeBtns.push(b);
  }
  if (bars.views) bars.views.tools.appendChild(seg);
  else if (header) header.insertBefore(seg, header.querySelector('.status'));
}
const presets = sidebar?.querySelector('.preset-row');
if (presets) {
  presets.classList.add('forte-presets');
  bars.controls?.tools.appendChild(presets); // (then into the drawer, below)
  // "Default settings": stop the page seeing it as a preset, and reset instead
  presets.addEventListener('change', (e) => {
    if (e.target.value !== '__default') return;
    e.stopPropagation();
    e.target.value = '';
    presets.querySelector('#reset')?.click();
    unfocus(e.target);
  }, true);
}
// ---------------------------------------------------------------------------
// the drawers, each folding to a rail. At the left of every instrument page, Global settings: what
// every instrument has alike: the Presets menu (in Perform it goes above the keys instead) with
// Morph's switch at its head and, while Morph is on, To and its slider under it (shared/morph.js),
// the Output group, Velocity (the computer keys' velocity, only here, and where the
// browser has Web MIDI the MIDI keys' velocity curve: shared/midi.js touchControl), and the Tuning
// and Expression groups (the groups moved here from the Controls panel, which keeps the
// instrument's own). At the right, where the browser has Web MIDI, the MIDI devices, which are the
// page's MIDI status (the header has none): those plugged in, each with a lamp that lights as it
// plays, under the MPE switch (shared/midi.js midiDevices, mpeSwitch), a Seaboard RISE's panel while
// one is plugged in (shared/rise.js), a Roland FC-300's once one is seen (shared/fc300.js), and the
// MIDI settings, One-way slide, Octave and Transpose (midiSettings); folded, its rail has a lamp for them all. Each
// section folds, as the browser remembers. On a desktop each drawer is a column beside the views and
// the controls, or folded a rail; in a narrower window (a tablet upright) the rails stay and a drawer
// opens over the views; on a phone it is a sheet over all but the keys, each from its button in
// the header (the MIDI devices' at its right). Either way the keys stay playable
// while one is open, to try presets with. Docked, each stays as it was left (at first, in
// Discover the presets' open and the MIDI devices' open once a device is plugged in; in Perform
// both folded); over the page, one opens at a time, and only when asked.

const narrowQuery = matchMedia(inPlugin ? 'not all' : '(max-width: 1099px)'); // as shared/layout.css
const drawerMode = () => (phoneQuery.matches ? 'sheet' : narrowQuery.matches ? 'over' : 'docked');
// the groups every instrument has, by their titles, in the drawer's order
const SHARED = ['output', 'tuning', 'expression'];
// each drawer's sections: their place in it, and whether each starts open (a key not in either
// goes last in the presets' drawer, open). A controller's panel comes after the devices plugged in.
const LEFT = { presets: [10, true], output: [40, true], velocity: [45, true], tuning: [50, false], expression: [60, false] };
const RIGHT = { devices: [10, true], rise: [30, true], fc300: [35, true], midi: [70, true] };
const SIDE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5"/></svg>';
// a MIDI socket: five pins in a ring, its key at the bottom
const SOCKET = '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.2"/><path d="M7.6 16.1v-1.8h2.8v1.8"/><circle class="pin" cx="4.6" cy="9.4" r="0.9"/><circle class="pin" cx="13.4" cy="9.4" r="0.9"/><circle class="pin" cx="5.9" cy="5.6" r="0.9"/><circle class="pin" cx="12.1" cy="5.6" r="0.9"/><circle class="pin" cx="9" cy="4.4" r="0.9"/></svg>';
const PANEL = '<svg viewBox="0 0 18 16" aria-hidden="true"><rect x="1.5" y="2" width="15" height="12" rx="2"/><path d="M6.5 2v12M3.4 5.2h1.4M3.4 7.6h1.4M3.4 10h1.4"/></svg>';
const drawers = [];
let drawer = null, drawerBody = null; // Global settings, and its body (placeTools, placeDrawer)
let velocityBox = null; // its Velocity section's place for the computer keys' velocity (placeControls)
let midiDrawer = null; // the MIDI devices', where there is Web MIDI
let devicesIn = false; // a MIDI device plugged in (shared/midi.js's forte-midi-devices event)

// a drawer: side 'left' or 'right'; opens() whether it starts open, docked in Discover, until
// the player opens or folds it (then as they left it); flag the body's class while it is open
function makeDrawer({ id, side, name, fold: foldText, store, sections, opens, flag, lamp = null }) {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(store) || '{}') || {}; } catch { /* corrupt */ }
  const bool = (v) => (typeof v === 'boolean' ? v : null);
  const prefs = {
    open: bool(s.open), perform: bool(s.perform) ?? false,
    sections: Object.fromEntries(Object.entries(s.sections && typeof s.sections === 'object' ? s.sections : {}).filter(([, v]) => typeof v === 'boolean')),
  };
  const aside = el('aside', `forte-drawer forte-drawer-${side}`);
  aside.id = id;
  aside.setAttribute('aria-label', name);
  const head = el('div', 'forte-drawer-head');
  const fold = button('');
  fold.className = 'forte-fold forte-drawer-fold';
  fold.innerHTML = SIDE;
  fold.setAttribute('aria-controls', id);
  head.append(el('b', '', name), ...(lamp ? [lamp] : []), fold);
  const inner = el('div', 'forte-drawer-body');
  aside.append(head, inner);
  // over the page: a tap outside it (but on the keys) folds it
  const shade = el('div', 'forte-drawer-shade');
  if (side === 'left') mainEl.prepend(aside); else mainEl.append(aside);
  mainEl.prepend(shade);
  const d = {
    el: aside, body: inner, side, sections, flag, floating: false, openers: [fold],
    save: () => { try { localStorage.setItem(store, JSON.stringify(prefs)); } catch { /* storage unavailable */ } },
    isOpen: () => (drawerMode() === 'docked' ? (performing() ? prefs.perform : prefs.open ?? opens()) : d.floating),
    set(on) {
      if (drawerMode() === 'docked') { prefs[performing() ? 'perform' : 'open'] = on; d.save(); } else {
        d.floating = on;
        if (on) for (const o of drawers) if (o !== d) o.floating = false; // over the page, one at a time
      }
      showDrawers();
    },
    show() {
      const on = d.isOpen(), mode = drawerMode(), was = aside.classList.contains('is-open');
      aside.classList.toggle('is-open', on);
      shade.classList.toggle('is-open', on && mode !== 'docked');
      body.classList.toggle(flag, on);
      const say = on ? foldText : name;
      for (const b of d.openers) { b.setAttribute('aria-expanded', String(on)); b.title = say; b.setAttribute('aria-label', say); }
      inner.inert = !on; // a rail, or a sheet out of sight: nothing in it to reach
      aside.inert = mode === 'sheet' && !on;
      return was !== on && mode === 'docked'; // the views and the controls have a new width
    },
    // a section: a fold of its own, open as it was left
    section(key, det) {
      const [order, open] = sections[key] ?? [80, true];
      det.dataset.drawer = key;
      det.dataset.order = String(order);
      det.classList.add('forte-drawer-section');
      if (det.tagName === 'DETAILS') {
        det.open = prefs.sections[key] ?? open;
        if (!det.dataset.remembers) {
          det.dataset.remembers = '';
          det.addEventListener('toggle', () => { prefs.sections[key] = det.open; d.save(); });
        }
      }
      const after = [...inner.children].find((c) => c !== det && +c.dataset.order > order);
      if (det.parentNode !== inner || det.nextElementSibling !== (after ?? null)) inner.insertBefore(det, after ?? null);
    },
  };
  fold.addEventListener('click', () => { d.set(!d.isOpen()); unfocus(fold); });
  // folded, the rail opens it wherever it is tapped
  head.addEventListener('click', (e) => { if (!d.isOpen() && !fold.contains(e.target)) d.set(true); });
  shade.addEventListener('click', () => d.set(false));
  drawers.push(d);
  return d;
}
function showDrawers() {
  const mode = drawerMode();
  for (const m of ['docked', 'over', 'sheet']) body.classList.toggle(`drawer-${m}`, m === mode);
  let resized = false;
  for (const d of drawers) resized = d.show() || resized;
  if (resized) window.dispatchEvent(new Event('resize'));
}
function details(name) {
  const det = el('details', 'forte-drawer-own');
  det.append(el('summary', '', name));
  return det;
}
// the groups every instrument has, from the Controls panel into the drawer (each time the page
// builds controls)
function placeDrawer() {
  if (!drawer || !sidebar) return;
  for (const det of sidebar.querySelectorAll('details.group')) {
    const name = det.querySelector('summary')?.textContent.trim().toLowerCase() ?? '';
    if (SHARED.includes(name)) drawer.section(name, det);
  }
}
if (mainEl && sidebar && !inPlugin) {
  drawer = makeDrawer({
    id: 'forte-drawer', side: 'left', name: 'Global settings', fold: 'Fold the global settings away',
    store: 'forte/drawer/v1', sections: LEFT, opens: () => true, flag: 'drawer-open',
  });
  drawerBody = drawer.body;
  body.classList.add('has-drawer');
  // on a phone, the header opens it
  if (header) {
    const opener = button('');
    opener.className = 'forte-drawer-open';
    opener.innerHTML = PANEL;
    opener.setAttribute('aria-controls', drawer.el.id);
    opener.addEventListener('click', () => { drawer.set(!drawer.isOpen()); unfocus(opener); });
    (header.querySelector('.brand') ?? header).prepend(opener);
    drawer.openers.push(opener);
  }
  // the presets, first: a head (Morph puts its switch there), the page's own menu (placeTools
  // puts it here in Discover), then To and the slider while Morph is on (shared/morph.js)
  if (presets) {
    const name = presets.querySelector('select')?.getAttribute('aria-label');
    const sec = el('div', 'forte-drawer-presets'), top = el('div', 'forte-drawer-presets-head');
    top.append(el('h3', '', !name || name === 'Preset' ? 'Presets' : name));
    sec.append(top, el('div', 'forte-drawer-menu'));
    drawer.section('presets', sec);
  }
  // Velocity: the computer keys' (placeControls brings it from the Controls panel), then the MIDI
  // keys' velocity curve where there is Web MIDI; hidden while it has neither
  {
    const det = details('Velocity');
    det.classList.add('forte-drawer-velocity');
    velocityBox = el('div', 'forte-velocity-keys');
    det.append(velocityBox);
    if (navigator.requestMIDIAccess) det.append(touchControl());
    drawer.section('velocity', det);
  }
  // the MIDI devices, where there is Web MIDI: those plugged in, then the MIDI settings. They are
  // the MIDI status: the header's goes, and folded, the rail has a lamp that lights as any plays
  if (navigator.requestMIDIAccess) {
    midiDrawer = makeDrawer({
      id: 'forte-midi', side: 'right', name: 'MIDI devices', fold: 'Fold the MIDI devices away',
      store: 'forte/midi-drawer/v1', sections: RIGHT, opens: () => devicesIn, flag: 'midi-open', lamp: midiLamp(),
    });
    body.classList.add('has-midi-drawer');
    midiDrawer.section('devices', midiDevices());
    const det = details('MIDI settings');
    det.append(midiSettings());
    midiDrawer.section('midi', det);
    document.addEventListener('forte-midi-devices', (e) => {
      const any = e.detail > 0;
      if (any !== devicesIn) { devicesIn = any; showDrawers(); }
    });
    // on a phone, the header's right end opens it, as its left end opens Global settings
    const status = header?.querySelector('.status');
    if (status) {
      const opener = button('');
      opener.className = 'forte-midi-open';
      opener.innerHTML = SOCKET;
      opener.setAttribute('aria-controls', midiDrawer.el.id);
      opener.addEventListener('click', () => { midiDrawer.set(!midiDrawer.isOpen()); unfocus(opener); });
      status.append(opener);
      midiDrawer.openers.push(opener);
    }
  }
  // over the page, Esc folds it
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || drawerMode() === 'docked' || document.querySelector('dialog[open]')) return;
    for (const d of drawers) if (d.isOpen()) d.set(false);
  });
  // a section by its key, in its drawer: { section, element } adds it (shared/rise.js, shared/fc300.js);
  // { section } alone opens the drawer at it (shared/midi.js: the MIDI status, { section: 'devices' })
  document.addEventListener('forte-drawer', (e) => {
    const s = typeof e.detail === 'string' ? { section: e.detail } : e.detail ?? {};
    const d = midiDrawer && s.section in RIGHT ? midiDrawer : drawer;
    if (s.element) { d.section(s.section, s.element); return; }
    const sec = d.body.querySelector(`[data-drawer="${s.section}"]`);
    if (!sec) return;
    if (sec.tagName === 'DETAILS') sec.open = true;
    d.set(true);
    requestAnimationFrame(() => sec.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  });
  const reset = () => { for (const d of drawers) d.floating = false; showDrawers(); };
  phoneQuery.addEventListener('change', reset);
  narrowQuery.addEventListener('change', reset);
  showDrawers();
}

// In Perform the presets and More controls join the keyboard bar (once it's built), and the
// controls' bar goes, so the views have its room; in Discover they go back. Not on a phone held
// sideways: its keyboard bar has no room, and its controls' bar scrolls with the panel, out of sight.
let kbTools = null, restack = () => {};
function placeTools() {
  const perf = performing() && !!kbTools && !sidewaysQuery.matches;
  const home = drawerBody?.querySelector('[data-drawer="presets"] .forte-drawer-menu') ?? bars.controls?.tools;
  if (presets && home) (perf ? kbTools : home).appendChild(presets);
  const f = bars.controls?.fold;
  if (f) (perf ? kbTools : bars.controls.bar).appendChild(f);
  body.classList.toggle('tools-below', perf && !!bars.controls);
  restack();
}
if (header) {
  const status = header.querySelector('.status');
  // Full screen, for a projector or a stage (not on iPhone, which has no such thing for pages)
  const d = document, root = d.documentElement;
  if (d.fullscreenEnabled || d.webkitFullscreenEnabled) {
    const fs = button('Full screen', 'Fill the screen with the instrument (Esc to leave)');
    fs.className = 'forte-fullscreen';
    const isFull = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
    fs.addEventListener('click', () => {
      if (isFull()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else Promise.resolve((root.requestFullscreen || root.webkitRequestFullscreen).call(root)).catch(() => {});
      unfocus(fs);
    });
    const label = () => { fs.textContent = isFull() ? 'Leave full screen' : 'Full screen'; };
    d.addEventListener('fullscreenchange', label);
    d.addEventListener('webkitfullscreenchange', label);
    if (status) status.prepend(fs); else header.appendChild(fs);
  }
  // "MIDI off" says no more than "Enable MIDI" does: the status shows once MIDI is asked for
  // (by the button, or by MIDI turning itself on again, which hides the button with no click);
  // with a MIDI devices drawer, never: that is the status
  const midi = header.querySelector('#midi');
  if (midi && midiDrawer) midi.hidden = true;
  else if (midi && header.querySelector('#midi-btn')) {
    midi.hidden = true;
    new MutationObserver(() => { midi.hidden = false; }).observe(midi, { childList: true, characterData: true, subtree: true });
  }
}

// ---------------------------------------------------------------------------

function apply() {
  placeControls();
  placeDrawer();
  addDefaults();
  body.classList.toggle('perform', performing());
  placeTools();
  showDrawers(); // (Perform has its own: folded at first)
  document.documentElement.classList.toggle('perform', performing()); // for :root's colours (shared/layout.css)
  for (const b of modeBtns) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  body.classList.toggle('no-views', !shown.length);
  addGroups();
  placeMain();
  // the height, shared: a panel with no share folds away, leaving its bar; the main controls
  // take what they need, up to half
  const v = share(), mains = body.classList.contains('main-controls') && v > 0 && v < 1;
  body.classList.toggle('views-folded', !!bars.views && v === 0);
  body.classList.toggle('controls-folded', !!bars.controls && v === 1);
  body.style.setProperty('--split-rows', mains ? 'auto minmax(0, 1fr) auto fit-content(50%)' : `auto minmax(0, ${v}fr) auto minmax(0, ${1 - v}fr)`);
  if (handle) {
    handle.setAttribute('aria-valuenow', String(Math.round(100 * split.views)));
    handle.setAttribute('aria-valuetext', `views ${Math.round(100 * split.views)} %, controls ${Math.round(100 * (1 - split.views))} %`);
  }
  arrange();
  labelFolds(); // once laid out: on a phone, whether the controls are out of sight below
  for (const s of SIZES) body.classList.toggle(`kb-${s}`, prefs.kb === s);
  window.dispatchEvent(new Event('resize')); // let pages that size on resize refit
  document.dispatchEvent(new Event('forte-layout')); // for the wake lock, below
}
// The page's script builds its controls after this module runs: place them once it has.
// DOMContentLoaded and load are not enough, as a page that awaits its model (top-level
// await) builds them after both, so new parameters and presets also apply when they land.
// apply() can run more than once.
document.addEventListener('DOMContentLoaded', apply);
window.addEventListener('load', apply);
const unplaced = () => sidebar?.querySelector('.param:not([data-placed])') || drawerBody?.querySelector('.param:not([data-placed])')
  || (document.querySelector('#reset') && document.querySelector('#preset option[value=""]') && !document.querySelector('#preset option[value="__default"]'));
const lateControls = new MutationObserver(() => { if (unplaced()) apply(); });
for (const t of [sidebar, drawerBody, document.querySelector('#preset')]) if (t) lateControls.observe(t, { childList: true, subtree: true });
phoneQuery.addEventListener('change', apply);
sidewaysQuery.addEventListener('change', placeTools);
tall.addEventListener('change', arrange);
apply();
document.querySelector('#toast')?.setAttribute('role', 'status');
document.querySelector('#midi')?.setAttribute('role', 'status'); // MIDI on, a device connected
if (window.ResizeObserver) {
  // the views rearrange as their room changes shape (a drag of the handle, the window)
  if (stage) new ResizeObserver(() => { const c = cols; arrange(); if (cols !== c) window.dispatchEvent(new Event('resize')); }).observe(stage);
  // --footer-h: toasts sit just above the keyboard and its tools, however they wrap;
  // --bar-h: on a phone the controls' bar sticks above them; --header-h: and below the header
  if (footer) new ResizeObserver(() => body.style.setProperty('--footer-h', `${footer.offsetHeight}px`)).observe(footer);
  if (bars.controls) new ResizeObserver(() => body.style.setProperty('--bar-h', `${bars.controls.bar.offsetHeight}px`)).observe(bars.controls.bar);
  if (header) new ResizeObserver(() => body.style.setProperty('--header-h', `${header.offsetHeight}px`)).observe(header);
}

// ---------------------------------------------------------------------------
// the keyboard bar (called by shared/keyboard.js once the page builds its keys)

const KEYS = 'forte/keys/v1';
// a keyboard's three white keys and two black ones, with the chevron that folds them (layout.css turns it)
const KEYS_ICON = '<svg viewBox="0 0 22 16" aria-hidden="true"><rect class="k" x="1.5" y="3.5" width="13" height="10" rx="1.5"/><path class="k" d="M5.8 3.5v10M10.2 3.5v10"/><rect class="b" x="4.6" y="3.5" width="2.4" height="5.5"/><rect class="b" x="9" y="3.5" width="2.4" height="5.5"/><path class="c" d="M17 7l2.5 2.5L22 7" transform="translate(-1.5 -0.5)"/></svg>';
export function attachKeyboard(kb) {
  const kbEl = document.querySelector('#keyboard');
  let row = document.querySelector('footer .kb-help');
  if (!row) { row = el('div', 'kb-help'); kbEl.before(row); }
  const bar = el('div', 'forte-kbbar');

  // The page's hints (computer keys, MIDI) and readouts wait behind ⌨.
  const hints = [...row.children];
  if (hints.length) {
    const pop = el('div', 'forte-keys-pop');
    pop.id = 'forte-keys-pop';
    pop.hidden = true;
    pop.append(...hints);
    const kbtn = button('⌨', 'The computer keyboard and MIDI: which keys do what');
    kbtn.className = 'forte-keys';
    kbtn.setAttribute('aria-expanded', 'false');
    kbtn.setAttribute('aria-controls', pop.id);
    const show = (on) => { pop.hidden = !on; kbtn.setAttribute('aria-expanded', String(on)); };
    kbtn.addEventListener('click', () => { show(pop.hidden); unfocus(kbtn); });
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !kbtn.contains(e.target)) show(false); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
    bar.appendChild(kbtn);
    row.appendChild(pop);
  }

  // The window onto the range: as many white keys as fit at the chosen width, moved
  // an octave at a time with ◀ ▶ or anywhere by dragging the overview.
  let [lo, hi] = kb.bounds(), whites = [];
  for (let m = lo; m <= hi; m++) if (!kb.isBlack(m)) whites.push(m);
  let first = 0, count = whites.length;
  const prev = button('◀', 'Lower keys (an octave)'), next = button('▶', 'Higher keys (an octave)');
  prev.className = next.className = 'forte-kbstep';
  const map = el('div', 'forte-kbmap');
  map.setAttribute('role', 'slider');
  map.setAttribute('aria-label', 'Which keys are shown');
  map.tabIndex = 0;
  const cv = el('canvas');
  cv.setAttribute('aria-hidden', 'true'); // the slider says what it shows
  map.appendChild(cv);
  const show = (f, remember = true) => {
    first = clamp(Math.round(f), 0, whites.length - count);
    kb.setWindow(whites[first], whites[first + count - 1]);
    if (remember) { prefs.start = whites[first]; save(); }
    draw();
  };
  // keys named by what they play (keyboard.js names, 2d CFTs' Primaries keyboard): a window that leaves
  // some of them out moves to start at the C under the lowest (or nowhere: null)
  const toNames = () => {
    const map = kb.named?.();
    if (!map?.size || count === whites.length) return null;
    const keys = [...map.keys()], low = Math.min(...keys), high = Math.max(...keys);
    if (low >= whites[first] && high <= whites[first + count - 1]) return null;
    const at = whites.findIndex((m) => m >= low - (((low % 12) + 12) % 12));
    return at >= 0 && at !== first ? at : null;
  };
  kb.onNames?.(() => { const at = toNames(); if (at !== null) show(at, false); });
  function fit(zooming = false) {
    const w = kbEl.clientWidth || innerWidth;
    const n = Math.min(whites.length, Math.max(5, Math.floor(w / KEY_W[prefs.kb])));
    if (first === 0 && count === whites.length && n < whites.length && !zooming) {
      // first fit: where the player left it, or the octaves around middle C
      const at = prefs.start !== null ? whites.findIndex((m) => m >= prefs.start) : -1;
      count = n;
      if (at >= 0) first = at;
      else { first = Math.max(0, whites.indexOf(60) - Math.floor(n / 2)); while (first > 0 && whites[first] % 12) first--; }
      first = toNames() ?? first;
    } else if (n !== count) {
      first += Math.round((count - n) / 2); // zoom about the middle
      count = n;
    }
    bar.classList.toggle('all-keys', count === whites.length);
    stack();
    show(first, false);
  }
  // The strip (and in Perform the presets) shares the bar's line where it fits beside the rest,
  // with room left for the overview; otherwise it takes a line of its own above it. A phone held
  // sideways keeps one line: where that squeezes something (a pedal button or a control's name cut
  // short), the overview gives up its ◀ ▶ (it still scrolls the keys when dragged or tapped), and
  // where that isn't enough, the key size's − + go too (the size stays as set with the phone upright).
  function stack() {
    bar.classList.remove('stacked', 'tight', 'tighter');
    if (!(strip.parentNode === bar && strip.childElementCount) && !kbTools?.childElementCount || !bar.isConnected) return;
    if (sidewaysQuery.matches) {
      const squeezed = (e) => e.scrollWidth > e.clientWidth + 1;
      // a name cut inside its control (an ellipsis), which the control's own width doesn't show; a
      // fraction of a pixel short is enough to cut it, and scrollWidth rounds that away
      const named = (e) => { const r = document.createRange(); r.selectNodeContents(e); const s = getComputedStyle(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 0.01; };
      const cut = () => [...bar.children, ...strip.children].some(squeezed) || [...strip.querySelectorAll('label')].some(named);
      if (cut()) { bar.classList.add('tight'); if (cut()) bar.classList.add('tighter'); }
      return;
    }
    bar.classList.add('measure');
    const over = bar.scrollWidth > bar.clientWidth + 1;
    bar.classList.remove('measure');
    bar.classList.toggle('stacked', over);
    // a phone held upright: when what's left wraps onto a second line, ◀ ▶ go (the overview
    // still pans) if that brings it back to one, leaving the views a line more
    if (over && phoneQuery.matches && wraps()) {
      bar.classList.add('tight');
      if (wraps()) bar.classList.remove('tight');
    }
  }
  function wraps() {
    const tops = [...bar.children].filter((e) => e !== strip && e !== kbTools && e.offsetWidth).map((e) => e.getBoundingClientRect().top);
    return Math.max(...tops) - Math.min(...tops) > 20; // the overview sits lower than the buttons beside it
  }
  prev.addEventListener('click', () => { show(first - 7); unfocus(prev); });
  next.addEventListener('click', () => { show(first + 7); unfocus(next); });
  map.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -7, PageUp: 7 }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); show(first + d); }
  });
  // drag the window, or tap elsewhere on the overview to jump there
  let drag = null;
  map.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { map.setPointerCapture(e.pointerId); } catch { /* gone */ }
    const r = map.getBoundingClientRect(), per = r.width / whites.length, at = (e.clientX - r.left) / per;
    if (at < first || at > first + count) show(at - count / 2);
    drag = { x: e.clientX, first, per };
  });
  map.addEventListener('pointermove', (e) => { if (drag) show(drag.first + (e.clientX - drag.x) / drag.per); });
  for (const ev of ['pointerup', 'pointercancel']) map.addEventListener(ev, () => { drag = null; });
  let down = new Set(), silent = () => false;
  kb.onKeys((keys, unheard) => { down = keys; silent = unheard; draw(); });
  function draw() {
    const dpr = window.devicePixelRatio || 1, r = map.getBoundingClientRect();
    if (!r.width) return;
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = r.width, h = r.height, per = w / whites.length, css = getComputedStyle(body);
    const accent = css.getPropertyValue('--accent').trim() || '#f0b35a';
    const colour = (m, up) => (silent(m) ? '#7d7d88' : down.has(m) ? accent : up); // (a silent key held, grey)
    g.clearRect(0, 0, w, h);
    whites.forEach((m, i) => { g.fillStyle = colour(m, '#d9d9d4'); g.fillRect(i * per + 0.5, 0, per - 1, h); });
    whites.forEach((m, i) => {
      if (m + 1 > hi || !kb.isBlack(m + 1)) return;
      g.fillStyle = colour(m + 1, '#1b1b1f');
      g.fillRect((i + 1) * per - per * 0.3, 0, per * 0.6, h * 0.6);
    });
    // dim what is off the keyboard; frame what is on it
    const x0 = first * per, x1 = (first + count) * per;
    g.fillStyle = 'rgba(10, 10, 14, 0.62)';
    g.fillRect(0, 0, x0, h); g.fillRect(x1, 0, w - x1, h);
    g.strokeStyle = accent; g.lineWidth = 2;
    g.strokeRect(x0 + 1, 1, x1 - x0 - 2, h - 2);
    const [a, b] = kb.range();
    map.setAttribute('aria-valuetext', `${noteName(a)} to ${noteName(b)}`);
    map.title = `${noteName(a)}–${noteName(b)}: drag to move`;
    prev.disabled = first <= 0;
    next.disabled = first + count >= whites.length;
  }

  // key size: wider keys, fewer of them
  const smaller = button('−', 'Smaller keys (more of them)'), larger = button('+', 'Larger keys (fewer of them)');
  const zoomed = () => { smaller.disabled = prefs.kb === SIZES[0]; larger.disabled = prefs.kb === SIZES.at(-1); };
  const zoom = (d) => {
    prefs.kb = SIZES[clamp(SIZES.indexOf(prefs.kb) + d, 0, SIZES.length - 1)];
    save(); apply(); fit(true); zoomed();
  };
  smaller.addEventListener('click', () => { zoom(-1); unfocus(smaller); });
  larger.addEventListener('click', () => { zoom(1); unfocus(larger); });
  zoomed();
  const sizes = el('div', 'forte-kbsize');
  sizes.setAttribute('role', 'group');
  sizes.setAttribute('aria-label', 'Key size');
  sizes.append(smaller, larger);
  // The keys fold away (a MIDI keyboard plays, or nothing does), leaving the bar: the views and the
  // controls take their room, and the computer keys still play. Every page remembers it alike.
  const keysFold = button('');
  keysFold.className = 'forte-keys-fold';
  keysFold.innerHTML = KEYS_ICON;
  keysFold.setAttribute('aria-controls', kbEl.id || 'keyboard');
  const foldKeys = (on) => {
    body.classList.toggle('keys-folded', on);
    keysFold.setAttribute('aria-expanded', String(!on));
    keysFold.title = on ? 'Show the keys' : 'Hide the keys: the views and the controls take their room';
    keysFold.setAttribute('aria-label', keysFold.title);
  };
  keysFold.addEventListener('click', () => {
    const on = !body.classList.contains('keys-folded');
    try { localStorage.setItem(KEYS, JSON.stringify({ folded: on })); } catch { /* storage unavailable */ }
    foldKeys(on); unfocus(keysFold);
    if (!on) requestAnimationFrame(() => fit());
    window.dispatchEvent(new Event('resize'));
  });
  foldKeys((() => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}')?.folded === true; } catch { return false; } })());
  // the keyboard's own tools on the left (whether it shows, key size, then which keys), what you play with on the right
  bar.append(keysFold, sizes, prev, map, next);
  if (strip.parentNode === footer) bar.appendChild(strip); // the page's own strip, if any

  // The pedal: a button that presses Space, so pages need no touch-specific code.
  const label = body.dataset.space;
  if (label) {
    const space = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ' }));
    const pedal = button(label, `Same as holding Space`);
    pedal.className = 'forte-pedal';
    if (label === 'Sustain' || label === 'Hold') pedal.prepend(pedalGlyph()); // a pedal (not the organ's Leslie switch or the Clavinet's mute bar)
    if (body.dataset.spaceMode === 'tap') {
      pedal.addEventListener('click', () => { space('keydown'); space('keyup'); });
      bar.appendChild(pedal);
    } else {
      // two of them: above the keys, and in the Controls panel (placePedal), lit together. Held, it
      // is down while a finger is on it; tapped, it stays down until the next tap, but for one that does
      // its work as it goes down (data-space-mode "press": a coup of the crank, a π pulse)
      const stays = body.dataset.spaceMode !== 'press', TAP = 300; // ms
      let on = false, kept = false;
      const pedals = [];
      // on or off for a screen reader too, as the toggles say
      const showAll = () => { for (const b of pedals) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } };
      const set = (v) => { if (v === on) return; on = v; space(v ? 'keydown' : 'keyup'); showAll(); };
      const wire = (p) => {
        let since = 0, up = false; // when it went down; whether this press is to let a kept pedal up
        p.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          try { p.setPointerCapture(e.pointerId); } catch { /* gone */ }
          since = e.timeStamp; up = kept;
          kept = false; set(!up);
        });
        p.addEventListener('pointerup', (e) => {
          if (up) return;
          kept = stays && on && e.timeStamp - since < TAP;
          if (!kept) set(false);
        });
        p.addEventListener('pointercancel', () => { if (!kept) set(false); });
        // from the keyboard, or a screen reader (a click no pointer made): down, then up
        p.addEventListener('click', (e) => {
          if (e.detail || since && e.timeStamp - since < 700) return;
          if (stays) { kept = !on; set(!on); } else { set(true); setTimeout(() => set(false), TAP); }
        });
        pedals.push(p);
        return p;
      };
      // the pedal follows the page: Space, a MIDI pedal and Panic light it or let it go too
      document.addEventListener('forte-sustain', (e) => {
        on = e.detail.on;
        if (!on) kept = false;
        for (const b of pedals) b.style.setProperty('--at', e.detail.at); // drawn as far down as a continuous pedal is
        showAll();
      });
      if (stays) pedal.title = `Hold it down, or tap it to keep it down. Same as holding Space`;
      bar.append(wire(pedal));
      const twinPedal = button(label, pedal.title);
      twinPedal.className = 'forte-pedal';
      if (pedal.firstChild?.nodeName === 'svg') twinPedal.prepend(pedalGlyph());
      pedalRow = pedalParam(label, wire(twinPedal), stays);
      showAll();
      placePedal();
    }
  }
  // in Perform, the presets and More controls, at the end (placeTools)
  kbTools = el('div', 'forte-kbtools');
  bar.appendChild(kbTools);
  row.appendChild(bar);
  restack = stack;
  placeTools();
  new MutationObserver(stack).observe(strip, { childList: true }); // the page builds its controls later
  // (and one of them can come and go with the settings: 2d CFTs' Answer after)
  new MutationObserver(stack).observe(strip, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  document.fonts?.ready.then(stack);
  // the range can change (a historical compass opened to every key): the window keeps its first key
  kb.onBounds(() => {
    const start = whites[first];
    [lo, hi] = kb.bounds(); whites = [];
    for (let m = lo; m <= hi; m++) if (!kb.isBlack(m)) whites.push(m);
    first = Math.max(0, whites.findIndex((m) => m >= start));
    count = Math.min(count, whites.length);
    fit(true);
  });
  // a tour brings the keys it plays into sight, keeping the window's size
  tourLayout.keys = {
    kb,
    reveal(a, b) {
      const i = whites.findIndex((m) => m >= a - 1), j = whites.findLastIndex((m) => m <= b + 1);
      if (i < 0 || j < 0 || (i >= first && j < first + count)) return;
      show((i + j + 1 - count) / 2, false);
    },
  };
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(kbEl);
  else window.addEventListener('resize', () => fit());
  fit();
}

// ---------------------------------------------------------------------------
// A second finger: while one finger holds a key, a tap with another gets no click from the
// browser (it sees a two-finger gesture), so a stop, ◀ ▶ or a tab would not answer.
// Such a tap, lifted where it landed, clicks the control itself.

const TAPPABLE = 'button, label, summary, input[type=checkbox], input[type=radio], [role=button], [role=tab], [role=switch]';
const taps = new Map(); // pointer id → the control it landed on, and where
let tapped = null;      // our click, should the browser click as well
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || e.isPrimary) return;
  const t = e.target.closest?.(TAPPABLE);
  if (t && !t.closest('#keyboard')) taps.set(e.pointerId, { t, x: e.clientX, y: e.clientY });
}, true);
document.addEventListener('pointercancel', (e) => taps.delete(e.pointerId), true);
document.addEventListener('pointerup', (e) => {
  const tap = taps.get(e.pointerId);
  if (!tap) return;
  taps.delete(e.pointerId);
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(TAPPABLE);
  if (over !== tap.t || tap.t.disabled || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) return;
  tapped = { t: tap.t, at: performance.now() };
  tap.t.click();
}, true);
document.addEventListener('click', (e) => {
  if (!tapped || !e.isTrusted) return;
  const mine = performance.now() - tapped.at < 700 && tapped.t.contains(e.target);
  tapped = null;
  if (mine) { e.preventDefault(); e.stopImmediatePropagation(); } // one tap, one click
}, true);

// ---------------------------------------------------------------------------
// iOS / Safari audio: resume any AudioContext on the next touch (a context made
// in pointerdown can start suspended), and play through the silent switch.

const contexts = new Set();
for (const name of ['AudioContext', 'webkitAudioContext']) {
  const Base = window[name];
  if (!Base) continue;
  window[name] = class extends Base {
    constructor(...a) {
      super(...a);
      contexts.add(this);
      this.addEventListener('statechange', () => {
        if (this.state === 'closed') contexts.delete(this);
        if (this.state === 'running') setTimeout(() => warnLatency(this), 1500); // outputLatency settles once sound flows
        keepAwake();
      });
    }
  };
}

// Perform keeps the screen awake while the audio runs (where the browser can: the Screen Wake
// Lock API, Safari 16.4 on), so a phone or tablet on a stand doesn't dim mid-piece; Discover
// lets it sleep. The browser lets go when the page is hidden: it's asked again on coming back.
let wakeLock = null, asking = false;
async function keepAwake() {
  if (!navigator.wakeLock || asking) return;
  const want = performing() && document.visibilityState === 'visible' && [...contexts].some((c) => c.state === 'running');
  if (!want) { const l = wakeLock; wakeLock = null; l?.release().catch(() => {}); return; }
  if (wakeLock && !wakeLock.released) return;
  asking = true;
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch { wakeLock = null; } // refused (battery saver, a frame)
  asking = false;
  if (wakeLock) keepAwake(); // the mode or the audio may have changed meanwhile
}
document.addEventListener('forte-layout', keepAwake);
document.addEventListener('visibilitychange', keepAwake);

// Bluetooth headphones and speakers delay the sound 100–200 ms, more than everything else
// together: say so once per visit when the browser reports that much (a Safari before 18.4
// reports only its own buffer, so there the README's note has to do). The header shows the
// latency all along (shared/latency.js).
function warnLatency(ctx) {
  const { ms } = latencyOf(ctx);
  const t = document.getElementById('toast');
  if (ms < LATE_MS || !t || ctx.state !== 'running') return;
  try { if (sessionStorage.getItem('forte/latency-warned')) return; sessionStorage.setItem('forte/latency-warned', '1'); } catch { /* storage unavailable */ }
  t.textContent = `The sound reaches you about ${ms} ms after each key. Bluetooth headphones and speakers add most of that: wired ones play much sooner.`;
  t.hidden = false;
  setTimeout(() => { t.hidden = true; }, 8000);
}
// The browser lets a page sound once something on it is clicked or a key pressed. A key on the page is
// that click; a MIDI key isn't, so with a keyboard plugged in as the page opens, "Start audio" shows
// until something is (needs-click, layout.css).
let clicked = !!navigator.userActivation?.hasBeenActive;
const unlock = () => {
  clicked = true;
  body.classList.remove('needs-click');
  for (const c of contexts) if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {});
};
for (const ev of ['pointerup', 'touchend', 'keydown']) document.addEventListener(ev, unlock, true);
document.addEventListener('forte-midi-devices', (e) => body.classList.toggle('needs-click', e.detail > 0 && !clicked));
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
