// dropdown.js — what a dropdown opens, drawn as Forte's panels are. A <select> pressed with a
// mouse or a trackpad opens a panel, as the instrument menu in the title does
// (shared/forte.css): its choices in rows, the chosen one ticked in the instrument's colour,
// its groups under their headings. A finger keeps the system's own picker (the iPhone's
// wheel, Android's sheet), and so does a dropdown opened from the keyboard (Tab, then Space or
// Alt+Down), which screen readers know. The <select> stays the control: a pick sets its value
// and fires its input and change events, as the system's list would, so no page changes.
// The presets' menu (presetOptions, below) opens on the instrument's eight picks, under Start here, with
// its other headings folded, each a press away; a finger gets this panel there too, since the system's
// picker can't fold. Beside a menu of its headings (shared/preset-menus.js) it lists one alone.
// Imported by shared/layout.js on every page, and by the plugins' window (native/plugin/editor.html).

const TICK = 'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 12 10%22%3E%3Cpath d=%22M1.5 5.2 4.6 8.2 10.5 1.6%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%221.8%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/%3E%3C/svg%3E")';
const CSS = `
.forte-dropdown {
  position: fixed; z-index: 2147483000; box-sizing: border-box; overflow-y: auto; overscroll-behavior: contain;
  padding: 6px; border-radius: 13px; border: 1px solid rgb(255 255 255 / 0.12);
  background: var(--sheet, #11131a); box-shadow: 0 14px 40px rgb(0 0 0 / 0.6);
  font: 13px/1.3 var(--sans, system-ui, sans-serif); color: var(--text, #f2f2f0);
  -webkit-user-select: none; user-select: none;
}
.forte-dropdown:focus { outline: none; }
.forte-dropdown-group { margin: 8px 9px 3px; color: var(--muted, #a9abb2); font-size: 12px; line-height: 1.25; }
.forte-dropdown.long .forte-dropdown-group { /* a long list keeps in sight the heading its rows are under */
  position: sticky; top: -6px; z-index: 1; margin: 5px 0 1px; padding: 6px 9px 4px; background: var(--sheet, #11131a);
}
.forte-dropdown-group:first-child { margin-top: 3px; }
.forte-dropdown-option {
  position: relative; padding: 6px 12px 6px 28px; border-radius: 8px; cursor: pointer; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis;
}
.forte-dropdown-option[aria-selected="true"]::before { /* the one chosen */
  content: ""; position: absolute; left: 9px; top: 50%; width: 12px; height: 10px; margin-top: -5px; background: var(--accent, #f0b35a);
  -webkit-mask: ${TICK} no-repeat center / contain; mask: ${TICK} no-repeat center / contain;
}
.forte-dropdown-option.active { background: rgb(255 255 255 / 0.1); } /* the row the pointer or the arrows are on */
.forte-dropdown-option[aria-disabled="true"] { opacity: 0.45; cursor: default; }
.forte-dropdown-fold { /* a heading that opens and shuts what is under it: how many there are, and its caret */
  display: flex; align-items: center; gap: 8px; cursor: pointer; border-radius: 8px;
}
.forte-dropdown-fold::after {
  content: ""; width: 5px; height: 5px; margin: 0 2px 0 0; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(-45deg);
}
.forte-dropdown-fold[aria-expanded="true"]::after { transform: translateY(-1px) rotate(45deg); }
.forte-dropdown-fold > :first-child { flex: 1; }
.forte-dropdown-fold > :last-child { font-variant-numeric: tabular-nums; opacity: 0.8; }
.forte-dropdown.folds .forte-dropdown-fold { margin: 2px 0 0; padding: 6px 8px; }
.forte-dropdown-fold.active { color: var(--text, #f2f2f0); background: rgb(255 255 255 / 0.1); }
.forte-dropdown.touch { font-size: 16px; -webkit-tap-highlight-color: transparent; touch-action: pan-y; }
.forte-dropdown.touch .forte-dropdown-option { padding-block: 9px; white-space: normal; } /* no pointer to rest on a cut name */
.forte-dropdown.touch .forte-dropdown-group { font-size: 13px; }
.forte-dropdown.touch .forte-dropdown-fold { padding-block: 12px; }
/* a finger on the presets presses what is round them, and the system picker stays shut (openPresets) */
@media (any-pointer: coarse) { .forte-presets { cursor: pointer; } .forte-presets > select { pointer-events: none; } }
`;

let installed = false, open = null, lastPointer = 'mouse', shut = null; // shut: the dropdown whose panel this press closed

/** Install the panel for every <select> in this document (once). */
export function installDropdowns() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.addEventListener('pointerdown', (e) => {
    lastPointer = e.pointerType;
    shut = null;
    if (open && e.target.closest?.('.forte-presets')?.contains(open.sel) && e.target !== open.sel) shut = open.sel;
    if (open && !open.panel.contains(e.target) && e.target !== open.sel) close();
  }, true);
  document.addEventListener('mousedown', (e) => {
    const sel = e.target?.closest?.('select');
    if (!sel || e.button !== 0 || lastPointer !== 'mouse' || sel.multiple || sel.size > 1 || sel.disabled) return;
    e.preventDefault(); // the system's list stays shut
    if (open?.sel === sel) { close(); return; }
    close();
    sel.focus({ preventScroll: true });
    show(sel);
  }, true);
  document.addEventListener('click', openPresets);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('scroll', (e) => { if (open && !open.panel.contains(e.target)) close(); }, true);
  addEventListener('resize', () => close());
  addEventListener('blur', () => close());
}

// A press on the presets where a finger is one of the pointers: it lands on what is round the <select>
function openPresets(e) {
  const box = e.target.classList?.contains('forte-presets') ? e.target : null, sel = box?.querySelector('select');
  if (!sel || sel.disabled || shut === sel) return;
  close();
  show(sel, lastPointer !== 'mouse');
}

/**
 * A menu's options for an instrument's presets, in order, those with a group (2d CFTs has 88
 * presets) under its heading. option(preset, index) makes each one. The menu opens on the picks
 * (names), if there are any, with the headings folded.
 */
export function presetOptions(presets, option, picks = []) {
  const make = option;
  option = (pr, i) => { const o = make(pr, i), at = picks.indexOf(pr.name); if (at >= 0) o.dataset.pick = at; return o; };
  const out = [];
  let under = null;
  presets.forEach((pr, i) => {
    if (!pr.group) under = null;
    else if (under?.label !== pr.group) { under = document.createElement('optgroup'); under.label = pr.group; if (picks.length) under.dataset.fold = ''; out.push(under); }
    if (under) under.append(option(pr, i)); else out.push(option(pr, i));
  });
  return out;
}

/** Open a <select>'s panel, as a press on it would (touch: with rows a finger can hit). */
export function openDropdown(sel, touch = false) { close(); if (!touch) sel.focus({ preventScroll: true }); show(sel, touch); }

function show(sel, touch = false) {
  sel.dispatchEvent(new Event('forte-open')); // (shared/user-presets.js notes what was chosen)
  let options = [...sel.options].filter((o) => !o.hidden && !('off' in o.dataset));
  let picks = options.filter((o) => o.dataset.pick).sort((a, b) => a.dataset.pick - b.dataset.pick);
  const one = sel.dataset.kind; // one kind of preset alone (shared/preset-menus.js): the menu beside it names it, so no headings, but between your own and what saves them
  if (one === 'start') options = [...options.filter((o) => !o.dataset.pick), ...picks];
  if (one) picks = [];
  const panel = el('forte-dropdown');
  panel.classList.toggle('long', options.length > 30);
  panel.classList.toggle('folds', picks.length > 0);
  panel.classList.toggle('touch', touch);
  panel.tabIndex = -1;
  panel.setAttribute('role', picks.length ? 'tree' : 'listbox');
  panel.setAttribute('aria-label', sel.getAttribute('aria-label') || sel.title || sel.labels?.[0]?.textContent || 'Choices');
  const accent = getComputedStyle(sel).getPropertyValue('--accent').trim();
  if (accent) panel.style.setProperty('--accent', accent);
  const rows = [];
  const pointed = (entry) => entry.r.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && !entry.disabled) activate(rows.indexOf(entry)); });
  const row = (o, into, under = null) => {
    const r = el('forte-dropdown-option', 'on' in o.dataset ? o.text : o.label || o.text);
    r.setAttribute('role', picks.length ? 'treeitem' : 'option');
    r.title = r.textContent;
    r.setAttribute('aria-selected', String(o.selected || 'on' in o.dataset)); // (data-on: a second choice in one menu, shared/quality.js)
    const entry = { r, o, under, disabled: o.disabled || (o.parentElement?.tagName === 'OPTGROUP' && o.parentElement.disabled) };
    if (entry.disabled) r.setAttribute('aria-disabled', 'true');
    if (into === panel && o.dataset.pick && (!one || one === 'start')) r.dataset.pick = o.dataset.pick;
    r.addEventListener('click', () => { if (!entry.disabled) choose(o); });
    pointed(entry);
    rows.push(entry);
    into.appendChild(r);
  };
  const heading = (g) => { // a heading that folds: { r, list }, a row of its own
    const r = el('forte-dropdown-group forte-dropdown-fold'), list = el(''), entry = { r, list };
    r.append(el('', g.label), el('', String(g.children.length)));
    r.setAttribute('role', 'treeitem');
    list.setAttribute('role', 'group');
    r.addEventListener('click', () => fold(entry, !list.hidden));
    pointed(entry);
    rows.push(entry);
    panel.append(r, list);
    fold(entry, true);
    return entry;
  };
  const start = () => { panel.appendChild(el('forte-dropdown-group', 'Start here')); for (const o of picks) row(o, panel); };
  let group = null, into = panel, under = null, started = !picks.length;
  for (const o of options) {
    const g = o.parentElement?.tagName === 'OPTGROUP' && (!one || one === 'yours') ? o.parentElement : null;
    if (g && !started) { started = true; start(); } // after what stands above the headings (Default settings)
    if (g !== group) {
      into = panel; under = null;
      if (g && 'fold' in g.dataset) { under = heading(g); into = under.list; } else if (g) panel.appendChild(el('forte-dropdown-group', g.label));
    }
    group = g;
    row(o, into, under);
  }
  document.body.appendChild(panel);
  sel.classList.add('forte-open');
  open = { sel, panel, rows, at: -1, touch };
  if (picks.length) { // as wide as it gets, so opening a heading moves nothing sideways
    const lists = rows.filter((x) => x.list);
    for (const x of lists) x.list.hidden = false;
    place(sel, panel);
    panel.style.width = `${Math.ceil(panel.getBoundingClientRect().width)}px`;
    for (const x of lists) x.list.hidden = true;
  }
  const at = rows.findIndex((x) => x.o?.selected); // a pick's own row, before the one under its heading
  if (rows[at]?.under) fold(rows[at].under, false);
  place(sel, panel);
  activate(at >= 0 ? at : rows.findIndex((x) => !x.disabled), true);
  if (touch) panel.focus({ preventScroll: true }); // (focusing the <select> would open the system's picker)
}

const el = (cls, text = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = text; return e; };
const seen = (x) => !x.disabled && !x.under?.list.hidden;

// Shut a heading, or open it: what is under it comes into sight, with the heading at the top if it is long
function fold({ r, list }, shutIt) {
  list.hidden = shutIt;
  r.setAttribute('aria-expanded', String(!shutIt));
  if (!open || shutIt) return;
  const p = open.panel, over = list.offsetTop + list.offsetHeight + 5 - (p.scrollTop + p.clientHeight);
  if (over > 0) p.scrollTop += Math.min(over, r.offsetTop - p.scrollTop);
}

function place(sel, panel) {
  const r = sel.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, gap = 4, margin = 8;
  const width = Math.min(Math.max(r.width, 180), vw - 2 * margin);
  panel.style.minWidth = `${width}px`;
  panel.style.maxWidth = `${Math.max(width, Math.min(420, vw - 2 * margin))}px`;
  const below = vh - r.bottom - gap - margin, above = r.top - gap - margin;
  const natural = panel.scrollHeight + 2;
  const down = natural <= below || below >= above;
  const room = Math.max(120, down ? below : above);
  panel.style.maxHeight = `${room}px`;
  const h = Math.min(natural, room);
  panel.style.top = `${Math.max(margin, down ? r.bottom + gap : r.top - gap - h)}px`;
  const w = panel.getBoundingClientRect().width;
  panel.style.left = `${Math.max(margin, Math.min(r.left, vw - margin - w))}px`;
}

function activate(i, center) {
  if (!open || i < 0 || i >= open.rows.length) return;
  open.rows[open.at]?.r.classList.remove('active');
  open.at = i;
  const { r } = open.rows[i], p = open.panel;
  r.classList.add('active');
  if (center) p.scrollTop = r.offsetTop - (p.clientHeight - r.offsetHeight) / 2;
  else if (r.offsetTop < p.scrollTop) p.scrollTop = r.offsetTop - 5;
  else if (r.offsetTop + r.offsetHeight > p.scrollTop + p.clientHeight) p.scrollTop = r.offsetTop + r.offsetHeight - p.clientHeight + 5;
}

function step(dir) {
  const rows = open.rows;
  for (let i = open.at + dir; i >= 0 && i < rows.length; i += dir) if (seen(rows[i])) { activate(i); return; }
}
// → opens the heading the arrows are on; ← shuts it, or the one the row is under
function turn(opening) {
  const x = open.rows[open.at], h = x?.list ? x : opening ? null : x?.under;
  if (!h) return;
  fold(h, !opening);
  activate(open.rows.indexOf(h));
}

function onKey(e) {
  if (!open) return;
  const k = e.key;
  if (k === 'ArrowDown' || k === 'ArrowUp') step(k === 'ArrowDown' ? 1 : -1);
  else if (k === 'Home' || k === 'End') { const order = open.rows.map((_, i) => i); if (k === 'End') order.reverse(); const i = order.find((j) => seen(open.rows[j])); if (i !== undefined) activate(i); }
  else if ((k === 'ArrowRight' || k === 'ArrowLeft') && open.panel.classList.contains('folds')) turn(k === 'ArrowRight');
  else if (k === 'Enter' || k === ' ') { const x = open.rows[open.at]; if (x?.list) fold(x, !x.list.hidden); else if (x && !x.disabled) choose(x.o); else close(); }
  else if (k === 'Escape') close();
  else { close(); return; } // anything else (a note's key, Tab): the list shuts and the key goes on
  e.preventDefault();
  e.stopPropagation();
}

function choose(o) {
  const { sel, touch } = open;
  close();
  if (!touch) sel.focus({ preventScroll: true });
  if (!o.selected) { // as the system's list: picking what is shown changes nothing
    o.selected = true;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
  sel.dispatchEvent(new CustomEvent('forte-chosen', { detail: { touch } })); // (shared/preset-menus.js)
}

function close() {
  if (!open) return;
  const { sel, panel } = open;
  panel.remove();
  sel.classList.remove('forte-open');
  open = null;
  sel.dispatchEvent(new Event('forte-shut')); // (shared/preset-menus.js)
}
