// layout.js — the layout of every instrument page, the same on a phone, a tablet
// and a desktop. Top to bottom:
//   header    the instrument's name, which is also the menu (shared/nav.js); How it
//             works; audio, Enable MIDI (until MIDI is on: the MIDI panel is its
//             status) and Panic;
//   views     a bar, then the pictures only, the ones turned on sharing the space in rows.
//             The bar has a toggle for each view (a tap turns it on or off: at first the
//             main views, cards marked data-perform, are on and the rest off), then a
//             button that folds the views away;
//   controls  a bar, with the presets (and "Default settings", which stands in for the page's
//             Reset button) at its left and at its right how many controls to show, Minimal | Basic |
//             Advanced, and the button that hides them; then the Controls panel (#controls). Minimal,
//             which it opens on, is about a row: the volume, any control surface a page marks
//             data-control, such as the organ's drawbars, then those its descriptor lists (main), a
//             real instrument's own and the few that most change its physics. Basic adds about
//             another row, the next few (basic), and Advanced is every control, the groups side by
//             side. The first two take the height they need and the views the rest. The bar's top
//             edge is a handle: dragged up it goes from none to Minimal, Basic and Advanced, and then
//             shares the height between the views and the controls, down to nothing for either (the
//             bars stay);
//   footer    the keyboard bar (⌨ for the page's computer-keyboard and MIDI hints, key size, ◀ an
//             overview of the whole range ▶, the few small controls you reach for mid-phrase,
//             marked `strip: true` (which the page gives data-perform): a pedal, a mute;
//             then the pedal button) and the
//             keys: as many as fit the width at the chosen key size.
// A phone has no room to share: there the page scrolls, the views above the controls, and
// the controls' bar sticks above the keys, and its chevron scrolls the controls up into view and
// back. Held upright, it has no room for Minimal | Basic | Advanced, which heads the controls instead.
// Explanations wait behind ⓘ buttons: a parameter's hint, a view's caption. Each opens in a
// small window over the page (shared/info.js), one at a time, and nothing moves for it.
// How many controls show and how the height is shared are the same on every page; everything else,
// what's turned on among it, is remembered per instrument. Also handles iOS audio quirks. Imported by
// shared/nav.js, so it runs before the page's own scripts. Other code can add its own
// tools to either bar: barTools('views') or barTools('controls').

import { VIEW_LEVELS, viewLevel, setViewLevel } from './plot.js';
import { rotaryKnob, fillOf } from './faces.js';
import { focusedByPointer, unfocus } from './focus.js';
import { explains } from './info.js';
import { installDropdowns } from './dropdown.js';
import { presetMenus } from './preset-menus.js';
import { inPlugin } from './in-plugin.js';
import { midiLamp, midiState, touchControl } from './midi.js';
import { midiPanel, panelPrefs } from './midi-panel.js';
import { latencyOf, LATE_MS } from './latency.js';

const body = document.body;
installDropdowns(); // what a dropdown opens, as a panel (shared/dropdown.js)
const STORE = `forte/${body.dataset.instrument || 'page'}/layout/v1`;
const touch = matchMedia('(pointer: coarse)').matches;
// (in a plugin's window, never: it is a desktop's, however short the views' frame; shared/in-plugin.js)
const phoneQuery = matchMedia(inPlugin ? 'not all' : '(max-width: 600px), (max-width: 1050px) and (max-height: 500px)'); // as shared/layout.css
const uprightQuery = matchMedia('(max-width: 600px)'); // a phone held upright: one Presets menu, not two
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
    views: flags(s.views), // each view turned on or off; the rest as the page has them
    kb: SIZES.includes(s.kb) ? s.kb : touch ? 'l' : 'm',
    start: Number.isInteger(s.start) ? s.start : null, // the first key shown
  };
})();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch { /* storage unavailable */ } };
// The views' share of the height the views and the controls have between them, on every page:
// 0 folds the views away, 1 the controls; `open` is the share to go back to from either.
const SPLIT = 'forte/split/v1', SHARE = 0.6;
const split = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SPLIT) || '{}') || {}; } catch { /* corrupt */ }
  const share = (v, d, ends) => (Number.isFinite(v) && v >= 0 && v <= 1 && (ends || (v > 0 && v < 1)) ? v : d);
  return { views: share(s.views, SHARE, true), open: share(s.open, SHARE, false) };
})();
// How many controls the Controls panel shows: the same on every page.
const CONTROLS = 'forte/controls/v2', LEVELS = ['minimal', 'basic', 'advanced'];
let level = (() => { try { const s = localStorage.getItem(CONTROLS); return LEVELS.includes(s) ? s : 'minimal'; } catch { return 'minimal'; } })();
function setLevel(to) {
  level = to;
  try { localStorage.setItem(CONTROLS, to); } catch { /* storage unavailable */ }
}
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
// the bars: one heads the views and one the controls. The views' has a toggle for each (they take
// what room is left, wrapping, or on a phone sliding sideways); then come the bar's tools, and a
// button that folds the panel away, or for the controls opens it further.

const CHEVRON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>';
function makeBar(kind, label, aria, panel) {
  const bar = el('div', `forte-bar forte-${kind}-bar`);
  let row = null;
  if (label) {
    const toggles = el('div', 'forte-toggles');
    row = el('div', 'forte-view-toggles');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', aria);
    row.appendChild(el('span', 'forte-toggles-label', label));
    toggles.appendChild(row);
    bar.append(toggles);
  }
  const tools = el('div', 'forte-bar-tools');
  const fold = button('');
  fold.className = 'forte-fold';
  fold.innerHTML = CHEVRON;
  fold.setAttribute('aria-controls', panel.id);
  bar.append(tools, fold);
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
let viewLevels = null, stage = null, hint = null;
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
  const say = { minimal: ['Minimal', 'The pictures alone'], basic: ['Basic', 'A few plain words on each picture'], advanced: ['Advanced', 'Axes, units and numbers on each picture, and tools to change how it is drawn'] };
  viewLevels = el('div', 'forte-swap forte-view-levels');
  viewLevels.setAttribute('role', 'group');
  viewLevels.setAttribute('aria-label', 'How much the views say');
  for (const id of VIEW_LEVELS) {
    const b = button(...say[id]);
    b.dataset.level = id;
    b.addEventListener('click', () => {
      const was = b.getBoundingClientRect().top;
      setViewLevel(id); placeViewLevels(); unfocus(b);
      if (uprightQuery.matches) window.scrollBy(0, b.getBoundingClientRect().top - was); // under views that grow or shrink, it stays under the finger
    });
    viewLevels.append(b);
  }
  stage = el('div', 'forte-stage');
  hint = el('p', 'forte-no-view', 'Every view is off: turn one on above.');
  stage.append(...shown, hint);
  viewsEl.replaceChildren(stage);
  placeViewLevels();
  uprightQuery.addEventListener('change', placeViewLevels);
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

// Minimal | Basic | Advanced for the views, in their bar (on a phone held upright, under the views,
// so the first picture keeps its place)
function placeViewLevels() {
  if (uprightQuery.matches) { if (viewsEl.lastElementChild !== viewLevels) viewsEl.append(viewLevels); }
  else if (viewLevels.nextElementSibling !== bars.views.fold) bars.views.fold.before(viewLevels);
  for (const b of viewLevels.children) b.setAttribute('aria-pressed', String(b.dataset.level === VIEW_LEVELS[viewLevel()]));
}

// The controls: the Controls panel, and the groups the page builds in it (maybe after this runs).
// A group whose parameters have all moved above the keys has none.
const groups = [];
let mainBox = null, hasMain = false;
// Minimal | Basic | Advanced, in the controls' bar (on a phone held upright, over the controls)
const LEVEL_SAYS = { minimal: ['Minimal', 'The few controls that matter most'], basic: ['Basic', 'The main controls'], advanced: ['Advanced', 'Every control of the instrument'] };
const levels = el('div', 'forte-swap forte-levels');
levels.setAttribute('role', 'group');
levels.setAttribute('aria-label', 'How many controls to show');
for (const id of LEVELS) {
  const b = button(...LEVEL_SAYS[id]);
  b.dataset.level = id;
  b.addEventListener('click', () => {
    setLevel(id);
    if (share() === 1) setShare(split.open); else apply(); // hidden: back, as many as this
    unfocus(b);
    if (controlsBelow()) toControls();
  });
  levels.append(b);
}
if (sidebar && mainEl) {
  bars.controls = makeBar('controls', '', '', sidebar);
  // the views first in the page's order too, as on screen: Tab and screen readers reach them before the controls
  if (bars.views && viewsEl.parentElement === bars.controls.bar.parentElement) bars.controls.bar.before(bars.views.bar, viewsEl);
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
// Minimal's controls: the volume, the surfaces, then what the page marks data-main (the descriptor's
// main, shared/shell.js; the organ's switches), in that order. Basic's: those, then what it marks
// data-basic (the descriptor's basic). While they alone are on show they stand in a box of their
// own, each leaving a mark where it came from, to go back to with Advanced: the ones drawn as the
// instrument has them (stops, tabs, knobs: shared/faces.js) by their groups, and so is a bank of
// sliders (data-bank: a manual of the Telharmonium's stops); the rest side by side.
const homes = new Map(); // one of these controls → the mark where it came from
let marked = new Set(); // what a tour's step is about (tourLayout.mark)
let laid = []; // the controls on show in the box, in order
function placeMain() {
  if (!mainBox) return;
  const listed = (which) => [...sidebar.querySelectorAll(`[data-${which}]`)].sort((a, b) => a.dataset[which] - b.dataset[which]);
  const own = [...listed('main'), ...(level === 'basic' ? listed('basic') : [])];
  hasMain = own.length > 0 || homes.size > 0;
  const showing = hasMain && level !== 'advanced';
  body.classList.toggle('main-controls', showing);
  levels.hidden = !hasMain;
  for (const b of levels.children) b.setAttribute('aria-pressed', String(b.dataset.level === level));
  if (uprightQuery.matches) { if (sidebar.firstElementChild !== levels) sidebar.prepend(levels); } // its place
  else if (levels.nextElementSibling !== bars.controls.fold) bars.controls.fold.before(levels);
  const also = [...marked].filter((p) => !own.includes(p) && !p.hasAttribute('data-twin') && (homes.has(p) || p.closest('#groups')));
  const want = showing ? [own[0], ...surfaces, ...own.slice(1), ...also] : []; // (the volume, then the surfaces)
  if (want.length === laid.length && want.every((p, i) => p === laid[i])) return;
  for (const [p, home] of homes) home.replaceWith(p);
  homes.clear();
  laid = want;
  const from = new Map(want.map((p) => [p, p.closest('details.group')])), faced = (p) => p.hasAttribute('data-face');
  const sets = new Map(), boxes = [], rest = el('div', 'forte-main-row');
  for (const p of want) {
    const g = from.get(p), bank = !!g?.hasAttribute('data-bank');
    homes.set(p, document.createComment(''));
    p.replaceWith(homes.get(p));
    if (!p.classList.contains('param')) boxes.push(p);
    else if (also.includes(p) || !(faced(p) || bank)) rest.append(p);
    else {
      let set = sets.get(g);
      if (!set) {
        set = el('div', `forte-main-set${bank ? ' bank' : ''}`);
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
  // the sliders first, so that the volume is always in the same place; beside them the boxes, which are
  // about three sliders high, where they fit. A surface and a bank are wide: beside one goes a single
  // column (a bank is one slider high), and more have a line of their own above it
  const n = rest.childElementCount, most = surfaces.length ? 3 : boxes.some((b) => b.classList.contains('bank')) ? 1 : Infinity;
  rest.style.setProperty('--columns', n > most ? 6 : Math.ceil(n / 3));
  mainBox.replaceChildren(...[rest, ...boxes].filter((b) => b.childElementCount));
}
// a view's caption and its numbers (.details: a mode table, a string's length and tension) wait
// behind ⓘ in its title; its window opens beside the view, not over it, and stays while you play
for (const { card, name } of views) {
  const h2 = card.querySelector('.card-head h2') || card.querySelector('h2');
  const notes = card.querySelectorAll('.caption'), numbers = card.querySelectorAll('.details');
  if (!h2 || !(notes.length || numbers.length)) continue;
  for (const d of numbers) d.setAttribute('aria-live', 'off'); // they change as you play: read when asked for
  const b = infoButton(`What ${name} shows${numbers.length ? ', in numbers too' : ''}`);
  explains(b, { title: name, text: [...notes, ...numbers], near: card, sides: ['right', 'left', 'below', 'above'] });
  h2.appendChild(b);
  card.classList.add('has-notes');
}

// ---------------------------------------------------------------------------
// sharing the height: the views' share, as shown

function share() {
  const v = chosenShare();
  return touring && v === 0 ? split.open : v; // a tour shows its views, folded or not
}
function chosenShare() {
  if (!bars.controls || inPlugin) return 1; // in a plugin's window, the views alone: the window has the controls
  if (!bars.views) return 0;
  if (phoneQuery.matches && split.views === 1) return split.open; // a phone's page scrolls: its controls never fold
  return groups.length ? split.views : 1;
}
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
  // to the usual share. Minimal and Basic have the height they need, so it goes from one to the
  // other, up to every control and down to none.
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
  // the heights Minimal and Basic take in this window, laying each out for a moment
  const heights = () => {
    const was = level, open = split.views;
    const [minimal, basic] = LEVELS.map((id) => {
      if (id === 'advanced') return 0;
      level = id; if (split.views === 1) split.views = split.open;
      apply();
      return sidebar.getBoundingClientRect().height;
    });
    level = was; split.views = open;
    apply();
    return { minimal, basic: Math.max(basic, minimal + SNAP) }; // apart, where both take the same rows
  };
  const grab = (e) => {
    if (phoneQuery.matches || e.button > 0) return;
    if (e.target !== handle && e.target.closest('button, select, input, a, label')) return;
    e.preventDefault();
    try { bars.controls.bar.setPointerCapture(e.pointerId); } catch { /* gone */ }
    const v = viewsEl.getBoundingClientRect().height, c = sidebar.getBoundingClientRect().height;
    drag = { id: e.pointerId, y: e.clientY, v, total: v + c, few: null, moved: false, onHandle: e.target === handle };
    body.classList.add('sharing');
  };
  bars.controls.bar.addEventListener('pointerdown', grab);
  bars.controls.bar.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !drag.total) return;
    if (Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
    if (!drag.moved) return;
    let v = clamp(drag.v + e.clientY - drag.y, 0, drag.total);
    if (hasMain && level !== 'advanced' && !drag.few) { drag.few = heights(); drag.from = split.views === 1 ? 0 : drag.few[level]; }
    if (drag.few) {
      const { minimal, basic } = drag.few, high = drag.from + drag.y - e.clientY; // what the controls need, and are given
      setLevel(high > basic + SNAP ? 'advanced' : high > (minimal + basic) / 2 ? 'basic' : 'minimal');
      if (level !== 'advanced') { setShare(high < minimal / 2 ? 1 : split.open, false); return; }
    }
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
    if (to === undefined) return;
    e.preventDefault();
    if (hasMain && level !== 'advanced') { // from one level to the next, or to and from none
      const at = LEVELS.indexOf(level);
      if (to > split.views || e.key === 'End') {
        if (e.key === 'End' || at === 0 || split.views === 1) setShare(1); else { setLevel(LEVELS[at - 1]); apply(); }
      } else if (split.views === 1) setShare(split.open);
      else {
        setLevel(e.key === 'Home' ? 'advanced' : LEVELS[at + 1]);
        setShare(e.key === 'Home' ? 0 : split.views);
      }
      return;
    }
    setShare(Math.round(to * 20) / 20);
  });
}
// The views' button folds them away, and brings them back at the share they had, and so does the
// controls'. A phone scrolls instead: up to the controls, and back to the views.
function fold(kind) {
  if (kind === 'views') { setShare(split.views === 0 ? split.open : 0); return; }
  if (phoneQuery.matches) {
    if (controlsBelow()) { toControls(); return; }
    if (split.views === 0) setShare(split.open);
    scrollTo({ top: 0, behavior: smoothly() });
    return;
  }
  setShare(split.views === 1 ? split.open : 1);
}
const smoothly = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
for (const kind of ['views', 'controls']) {
  const b = bars[kind]?.fold;
  b?.addEventListener('click', () => { fold(kind); unfocus(b); });
}
// On a phone the controls' bar sticks above the keys with the controls out of sight below it
// until the page scrolls them up: so long as it does, its chevron points up.
function controlsBelow() {
  if (!bars.controls || !phoneQuery.matches) return false;
  const kb = footer?.getBoundingClientRect().top ?? innerHeight;
  return sidebar.getBoundingClientRect().top > Math.min(kb, innerHeight) - 48; // less than a row of them shows
}
function toControls() {
  const bar = bars.controls.bar, stuck = header?.offsetHeight ?? 0; // the bar under the header, which sticks
  scrollTo({ top: scrollY + sidebar.getBoundingClientRect().top - bar.offsetHeight - stuck, behavior: smoothly() });
}
// the fold buttons' labels, and which way they point
function labelFolds() {
  const v = share();
  const say = (b, open, title) => { b.setAttribute('aria-expanded', String(open)); b.title = title; b.setAttribute('aria-label', title); };
  if (bars.views) say(bars.views.fold, v !== 0, v === 0 ? 'Show the views' : 'Hide the views: the controls take their room');
  if (!bars.controls) return;
  const b = bars.controls.fold;
  if (phoneQuery.matches) { const below = controlsBelow(); say(b, !below, below ? 'Show the controls' : 'Back to the views'); return; }
  say(b, v !== 1, v === 1 ? 'Show the controls' : 'Hide the controls: the views take their room');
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

// What every instrument has alike is in one place whatever the instrument. Output (the volume, the
// room and the venue) comes first, so that the volume is where Minimal and Basic have it; last go
// Velocity (the computer keys', and where the browser has Web MIDI the MIDI keys' curve:
// shared/midi.js touchControl), then Tuning.
const SHARED = ['velocity', 'tuning'];
let velocityBox = null; // the Velocity group's place for the computer keys' velocity (placeControls)
function placeShared() {
  const home = sidebar.querySelector('#groups');
  if (!home || inPlugin) return;
  if (!velocityBox) {
    velocityBox = el('div', 'forte-velocity-keys');
    const det = el('details', 'group forte-velocity');
    det.open = true;
    det.append(el('summary', '', 'Velocity'), velocityBox);
    if (navigator.requestMIDIAccess) det.append(touchControl());
    home.append(det);
  }
  const title = (g) => g.querySelector('summary')?.textContent.trim().toLowerCase() ?? '', rank = (g) => SHARED.indexOf(title(g));
  const output = [...home.children].find((g) => title(g) === 'output');
  const volume = output?.querySelector('#p-volume')?.closest('.param');
  if (output && home.firstElementChild !== output) home.prepend(output);
  if (volume && volume.previousElementSibling?.tagName !== 'SUMMARY') output.querySelector('summary').after(volume);
  const last = [...home.children].filter((g) => rank(g) >= 0).sort((a, b) => rank(a) - rank(b));
  // (moved only when they are out of place: the panel is watched for changes)
  if (last.some((g, i) => home.children[home.children.length - last.length + i] !== g)) home.append(...last);
}
// What only a controller plays, the Expression switches, is in the MIDI panel, beside what each finger
// moves (shared/midi-panel.js): not among the controls. Where there is no Web MIDI there is nothing to
// switch but what a finger does on a key (lower is louder, a slide along it presses): each instrument
// plays as it is set.
function dropController() {
  if (inPlugin) return;
  for (const det of sidebar.querySelectorAll('#groups > details.group')) if (det.querySelector('summary')?.textContent.trim() === 'Expression') det.remove();
}

// Once the page has built its parameters: each gets its ⓘ, and the ones marked
// data-perform move to the strip in the keyboard bar (the page keeps its references to them),
// leaving a twin in their place in the Controls panel.
function placeControls() {
  if (!sidebar) return;
  placeShared();
  placePedal();
  const fresh = [...sidebar.querySelectorAll('.param:not([data-placed])')];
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
    // the computer keys' velocity: in the Velocity group, and only there (↑ and ↓ set it too)
    const group = p.closest('details.group'), keysVelocity = velocityBox && p.querySelector('#p-velocity');
    if (keysVelocity) { group?.setAttribute('data-velocity', ''); p.removeAttribute('data-perform'); }
    if (p.hasAttribute('data-perform')) {
      const t = twin(p); // it stays in the panel, in its group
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
  dropController();
}

// The presets menu offers "Default settings", which presses the page's Reset.
function addDefaults() {
  const ps = document.querySelector('#preset'), reset = document.querySelector('#reset');
  const blank = ps && [...ps.options].findIndex((o) => o.value === ''); // "Custom configuration", once the page has filled the menu
  if (!reset || !(blank >= 0) || ps.querySelector('option[value="__default"]')) return;
  ps.options[blank].after(new Option('Default settings', '__default')); // (add() would put it under the next one's heading)
}

// ---------------------------------------------------------------------------
// the controls' bar's tools: the presets at its left, named as the views are on theirs

const presets = sidebar?.querySelector('.preset-row');
if (presets) {
  presets.classList.add('forte-presets');
  const menu = presets.querySelector('#preset');
  bars.controls?.tools.append(el('span', 'forte-toggles-label', 'Presets'), ...(menu && !inPlugin ? [presetMenus(menu, uprightQuery)] : []), presets);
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
// the MIDI panel (shared/midi-panel.js), in place of the keys while the player has it on show, once MIDI
// is on (Enable MIDI in the header, and from then on every page by itself), where the browser has Web
// MIDI. The MIDI | Keys switch in the keyboard bar (attachKeyboard) chooses, for every page; its MIDI side
// has a lamp that lights as any device plays, and is the page's MIDI status (the header has none). A page
// opens on the keys all the same while nothing is plugged in. It hides as the keys do (keys-folded).
// Body classes: midi-on, and midi-shown while the panel has the keys' place.

let panel = null;      // the panel, where there is Web MIDI
let devicesIn = false; // a MIDI device plugged in (shared/midi.js's forte-midi-devices event)
let picked = false;    // the player has chosen on this page
const midiShown = () => body.classList.contains('midi-on') && panelPrefs().shown === true && (picked || devicesIn);
let showSwap = () => {}; // the switch (attachKeyboard)
function showMidi(on = midiShown()) {
  if (on) panel.fill();
  const was = body.classList.contains('midi-shown');
  body.classList.toggle('midi-shown', on);
  showSwap();
  if (was !== on) window.dispatchEvent(new Event('resize')); // the views have a new height
}
if (footer && sidebar && !inPlugin && navigator.requestMIDIAccess) {
  panel = midiPanel();
  footer.append(panel.element);
  document.addEventListener('forte-midi-devices', (e) => {
    body.classList.add('midi-on');
    devicesIn = e.detail > 0;
    showMidi(midiState() === 'denied' || midiShown()); // (denied: it says why)
  });
}

let restack = () => {}; // the keyboard bar's fitting (attachKeyboard)
if (header) {
  // "MIDI off" says no more than "Enable MIDI" does: the status shows once MIDI is asked for
  // (by the button, or by MIDI turning itself on again, which hides the button with no click);
  // with a MIDI panel, never: that is the status
  const midi = header.querySelector('#midi');
  if (midi && panel) midi.hidden = true;
  else if (midi && header.querySelector('#midi-btn')) {
    midi.hidden = true;
    new MutationObserver(() => { midi.hidden = false; }).observe(midi, { childList: true, characterData: true, subtree: true });
  }
}

// ---------------------------------------------------------------------------

function apply() {
  placeControls();
  addDefaults();
  body.classList.toggle('no-views', !shown.length);
  addGroups();
  placeMain();
  // the height, shared: a panel with no share folds away, leaving its bar; the main controls
  // take what they need, up to half
  const v = share(), mains = body.classList.contains('main-controls') && v > 0 && v < 1;
  body.classList.toggle('views-folded', !!bars.views && v === 0);
  body.classList.toggle('controls-folded', !!bars.controls && v === 1);
  body.style.setProperty('--split-rows', mains ? 'auto minmax(0, 1fr) auto fit-content(56%)' : `auto minmax(0, ${v}fr) auto minmax(0, ${1 - v}fr)`);
  if (handle) {
    handle.setAttribute('aria-valuenow', String(Math.round(100 * split.views)));
    handle.setAttribute('aria-valuetext', `views ${Math.round(100 * split.views)} %, controls ${Math.round(100 * (1 - split.views))} %`);
  }
  arrange();
  labelFolds(); // once laid out: on a phone, whether the controls are out of sight below
  for (const s of SIZES) body.classList.toggle(`kb-${s}`, prefs.kb === s);
  window.dispatchEvent(new Event('resize')); // let pages that size on resize refit
}
// The page's script builds its controls after this module runs: place them once it has.
// DOMContentLoaded and load are not enough, as a page that awaits its model (top-level
// await) builds them after both, so new parameters and presets also apply when they land.
// apply() can run more than once.
document.addEventListener('DOMContentLoaded', apply);
window.addEventListener('load', apply);
const unplaced = () => sidebar?.querySelector('.param:not([data-placed])')
  || (document.querySelector('#reset') && document.querySelector('#preset option[value=""]') && !document.querySelector('#preset option[value="__default"]'));
const lateControls = new MutationObserver(() => { if (unplaced()) apply(); });
for (const t of [sidebar, document.querySelector('#preset')]) if (t) lateControls.observe(t, { childList: true, subtree: true });
phoneQuery.addEventListener('change', apply);
uprightQuery.addEventListener('change', apply);
sidewaysQuery.addEventListener('change', () => restack());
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
export function attachKeyboard(kb) {
  const kbEl = document.querySelector('#keyboard');
  let row = document.querySelector('footer .kb-help');
  if (!row) { row = el('div', 'kb-help'); kbEl.before(row); }
  // the bar in three parts: at its left ⌨ and what you play with (the strip and the pedal), in its middle
  // the overview of the range with ◀ ▶, at its right the key size, MIDI | Keys and the button that hides them
  const bar = el('div', 'forte-kbbar');
  const play = el('div', 'forte-kbplay'), middle = el('div', 'forte-kbrange'), end = el('div', 'forte-kbend');
  bar.append(play, middle, end);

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
    play.appendChild(kbtn);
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
  let fitted = false;
  function fit(zooming = false) {
    if (fitted && !kbEl.clientWidth) { stack(); draw(); return; } // out of sight: as they were
    fitted = true;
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
  // The overview is in the middle of the window wherever there is room for it between the two sides
  // (centred: each side as wide as the wider, --side), or between them as they are; where there is
  // neither, the strip takes a line of its own above the rest (stacked). A phone held sideways keeps one
  // line: where that squeezes something (a pedal button or a control's name cut short), the overview gives
  // up its ◀ ▶ (it still scrolls the keys when dragged or tapped), and where that isn't enough, the key
  // size's − + go too (the size stays as set with the phone upright).
  const GUTTER = 14, STEPS = 84, LEAST_MAP = 140, TIGHT_MAP = 88; // px: between the parts; ◀ ▶ and their gaps; the narrowest overview, and on a phone
  function stack() {
    bar.classList.remove('stacked', 'centred', 'tight', 'lone', 'tighter');
    if (!bar.isConnected) return;
    const stripped = bar.contains(strip) && strip.childElementCount > 0;
    const above = (on) => { if (on !== (strip.parentNode === bar)) if (on) bar.prepend(strip); else play.insertBefore(strip, play.querySelector(':scope > .forte-pedal')); };
    if (sidewaysQuery.matches) {
      if (!stripped) return;
      above(false);
      const squeezed = (e) => e.scrollWidth > e.clientWidth + 1;
      // a name cut inside its control (an ellipsis), which the control's own width doesn't show; a
      // fraction of a pixel short is enough to cut it, and scrollWidth rounds that away
      const named = (e) => { const r = document.createRange(); r.selectNodeContents(e); const s = getComputedStyle(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 0.01; };
      const cut = () => [bar, play, ...play.children, ...strip.children].some(squeezed) || [...strip.querySelectorAll('label')].some(named);
      for (const step of ['tight', 'lone', 'tighter']) if (cut()) bar.classList.add(step);
      return;
    }
    bar.classList.add('measure'); // nothing shrunk
    const W = bar.clientWidth, wide = (e) => (e?.offsetWidth ?? 0), right = wide(end), its = wide(strip);
    const alone = wide(play) - (strip.parentNode === play && its ? its + (play.childElementCount > 1 ? 6 : 0) : 0), left = alone + (its ? its + (alone ? 6 : 0) : 0); // the left side without the strip, and with
    const map = middle.getClientRects().length > 0; // (not while the keys are folded away, or all on screen)
    bar.classList.remove('measure');
    const need = map ? STEPS + LEAST_MAP : 0, room = (a, b) => W - a - b - (map ? 2 : 1) * GUTTER;
    const stacked = stripped && room(left, right) < need, l = stacked ? alone : left;
    bar.classList.toggle('stacked', stacked);
    if (stripped) above(stacked);
    if (map && room(l, right) < need) { // a phone: the overview alone; then of MIDI | Keys the one not shown; then no − +
      bar.classList.add('tight');
      for (const step of ['lone', 'tighter']) if (W - l - wide(end) - 2 * GUTTER < TIGHT_MAP) bar.classList.add(step);
    }
    const side = Math.max(l, right);
    bar.classList.toggle('centred', room(side, side) >= need);
    bar.style.setProperty('--side', `${side}px`);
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
    if (!kbEl.clientWidth) return; // no keys on show: only what sounds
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
  // MIDI | Keys: which of them is below the bar, once MIDI is on (the MIDI panel above)
  const swap = el('div', 'forte-swap');
  swap.setAttribute('role', 'group');
  swap.setAttribute('aria-label', 'Below: MIDI or the keys');
  const midiB = button(''), keysB = button('Keys', 'The keys');
  midiB.append(midiLamp(), 'MIDI');
  midiB.title = 'Your MIDI devices, and what a controller moves here, in place of the keys';
  swap.append(midiB, keysB);
  for (const [b, on] of [[midiB, true], [keysB, false]]) b.addEventListener('click', () => {
    picked = true; panelPrefs({ shown: on });
    if (body.classList.contains('keys-folded')) unfold(true);
    showMidi(); unfocus(b);
  });
  showSwap = () => {
    const on = body.classList.contains('midi-shown');
    midiB.setAttribute('aria-pressed', String(on)); keysB.setAttribute('aria-pressed', String(!on));
    foldKeys(body.classList.contains('keys-folded')); // its words
    fit(); draw();
  };
  // The keys, or the MIDI panel in their place, fold away (a MIDI keyboard plays, or nothing does), leaving
  // the bar: the views and the controls take their room, and the computer keys still play. Every page
  // remembers it alike.
  const keysFold = button('');
  keysFold.className = 'forte-fold forte-keys-fold';
  keysFold.innerHTML = CHEVRON;
  keysFold.setAttribute('aria-controls', kbEl.id || 'keyboard');
  const foldKeys = (on) => {
    body.classList.toggle('keys-folded', on);
    keysFold.setAttribute('aria-expanded', String(!on));
    const them = body.classList.contains('midi-shown') ? 'the MIDI panel' : 'the keys';
    keysFold.title = on ? `Show ${them}` : `Hide ${them}: the views and the controls take their room`;
    keysFold.setAttribute('aria-label', keysFold.title);
  };
  function unfold(show) {
    try { localStorage.setItem(KEYS, JSON.stringify({ folded: !show })); } catch { /* storage unavailable */ }
    foldKeys(!show);
    if (show) requestAnimationFrame(() => fit()); else stack();
    window.dispatchEvent(new Event('resize'));
  }
  keysFold.addEventListener('click', () => { unfold(body.classList.contains('keys-folded')); unfocus(keysFold); });
  foldKeys((() => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}')?.folded === true; } catch { return false; } })());
  middle.append(prev, map, next);
  end.append(sizes, swap, keysFold);
  if (strip.parentNode === footer) play.append(strip); // the page's own strip, if any

  // The pedal: a button that presses Space, so pages need no touch-specific code.
  const label = body.dataset.space;
  if (label) {
    const space = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ' }));
    const pedal = button(label, `Same as holding Space`);
    pedal.className = 'forte-pedal';
    if (label === 'Sustain' || label === 'Hold') pedal.prepend(pedalGlyph()); // a pedal (not the organ's Leslie switch or the Clavinet's mute bar)
    if (body.dataset.spaceMode === 'tap') {
      pedal.addEventListener('click', () => { space('keydown'); space('keyup'); });
      play.append(pedal);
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
        kept = on && (e.detail.kept || kept); // a preset can keep it down too (shared/shell.js presetPedal)
        for (const b of pedals) b.style.setProperty('--at', e.detail.at); // drawn as far down as a continuous pedal is
        showAll();
      });
      if (stays) pedal.title = `Hold it down, or tap it to keep it down. Same as holding Space`;
      play.append(wire(pedal));
      const twinPedal = button(label, pedal.title);
      twinPedal.className = 'forte-pedal';
      if (pedal.firstChild?.nodeName === 'svg') twinPedal.prepend(pedalGlyph());
      pedalRow = pedalParam(label, wire(twinPedal), stays);
      showAll();
      placePedal();
    }
  }
  row.appendChild(bar);
  restack = stack;
  new MutationObserver(stack).observe(strip, { childList: true }); // the page builds its controls later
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
  if (window.ResizeObserver) { const seen = new ResizeObserver(() => fit()); seen.observe(kbEl); seen.observe(bar); }
  else window.addEventListener('resize', () => fit());
  fit(); showSwap();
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
      });
    }
  };
}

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
