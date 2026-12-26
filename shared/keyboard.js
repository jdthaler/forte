// keyboard.js — the on-screen keyboard on every Forte page. Multi-touch,
// glissando (slide a finger across the keys), velocity from how far down the
// key you strike it (or from Apple Pencil pressure), and a window onto the
// instrument's range that shared/layout.js sizes to the screen: as many keys as
// fit at the chosen key width, moved with ◀ ▶ or the overview above the keys.
//
//   const kb = createKeyboard(root, { lo, hi, onDown(key, f), onUp(key), onPressure?(key, p) })
//   f ∈ [0, 1]: 0 at the top of the key, 1 at the front edge (map it to your velocity)
//   p ∈ [0, 1]: aftertouch from a held key — Pencil pressure, or leaning: sliding the finger
//               along the key, toward you or away, by a third of a white key's length (past a
//               few pixels, so an ordinary touch, which wobbles, sends 0). A slide along the key
//               stays on it; a glissando is a slide across the keys. A finger that leaned sends
//               0 as it leaves the key (lifted or gliding on), as a keyboard's aftertouch falls.
//   kb.set(key, on)  kb.focus(key)  kb.clearAll()  kb.labels(Map key → text)
//   kb.silent(key, on)     a key held down that plays nothing (past the instrument's keys, or named by
//                          no name): hatched and outlined where a sounding key is lit, with its note's
//                          name, so a player finds their hands by it; one that is not on screen (past
//                          the range, or the window) is named at the edge it lies beyond. A key set on
//                          that kb.names then leaves out looks the same
//   kb.names(Map key → text | null)   what each key plays, on keys whose notes are not all notes (2d CFTs'
//                          Primaries keyboard: a primary each): each named key shows its name, and every other key
//                          is dimmed, as it plays nothing; null: every key plays its note. The window
//                          moves to show the named keys where they are out of it (shared/layout.js)
//   kb.setBounds(lo, hi)   a new range (an instrument's compass opened or closed)
//   kb.press(key, f)  kb.release(key)   a key played by code (shared/tour.js), as by a finger
//   kb.onPress(fn)          fn(key, on) at every kb.set: a key going down again too, which onKeys can't tell
//   kb.cue(now, then)       the keys to play next, ringed, and those after them, faintly (shared/songs.js); cue() none
//   kb.letters()            Map key → its computer-key letter, as kb.labels last gave them
//   kb.zones(fn | null)    which instruments each key plays (for the Combinations page, stashed:
//                          docs/ROADMAP.md): fn(key) → one colour (or null) per instrument, drawn as a
//                          band of stripes along the key's front edge, one row per instrument

import { attachKeyboard } from './layout.js';

const BLACK = new Set([1, 3, 6, 8, 10]);
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createKeyboard(root, { lo, hi, onDown, onUp, onPressure }) {
  let wLo = lo, wHi = hi, focusKey = null, labelMap = new Map(), nameMap = null;
  let zoneOf = null; // what zones() was given
  const isDown = new Set(), isSilent = new Set(), els = new Map(), listeners = [], keyListeners = [], boundListeners = [], nameListeners = [], pressListeners = [];
  let cued = new Set(), after = new Set();
  // whether a key is held and plays nothing
  const unheard = (m) => (isDown.has(m) ? !!nameMap && !nameMap.has(m) : isSilent.has(m));
  const keysChanged = () => { beyond(); for (const fn of keyListeners) fn(isDown, unheard); };

  function build() {
    root.replaceChildren(); els.clear();
    let nw = 0;
    for (let m = wLo; m <= wHi; m++) if (!BLACK.has(m % 12)) nw++;
    const ww = 100 / nw;
    let wi = 0;
    for (let m = wLo; m <= wHi; m++) {
      const el = document.createElement('div');
      el.dataset.key = m;
      if (BLACK.has(m % 12)) { el.className = 'bk'; el.style.left = `${(wi - 0.32) * ww}%`; el.style.width = `${0.64 * ww}%`; }
      else {
        el.className = 'wk'; el.style.left = `${wi * ww}%`; el.style.width = `${ww}%`;
        if (m % 12 === 0) { const c = document.createElement('span'); c.className = 'c-label'; c.textContent = noteName(m); el.appendChild(c); }
        wi++;
      }
      const lbl = document.createElement('span'); lbl.className = 'k-label'; lbl.textContent = labelMap.get(m) ?? '';
      el.appendChild(lbl);
      el.classList.toggle('mapped', labelMap.has(m));
      named(m, el);
      el.classList.toggle('focus', m === focusKey);
      if (zoneOf) zone(el, zoneOf(m));
      paint(m, el);
      root.appendChild(el); els.set(m, el);
    }
    beyond();
    // to a screen reader the keys are one picture, not a list of letters: they answer a finger or
    // the mouse, and the computer keys and MIDI play the same notes
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', `Keys from ${noteName(wLo)} to ${noteName(wHi)}: play them with the computer keyboard (⌨ says which keys), MIDI, a finger or the mouse`);
    for (const fn of listeners) fn(wLo, wHi);
  }

  // a key's name, and dimmed when it has none (kb.names); a name wider than its key goes on to another line before a
  // /, + or ± (13/12±, W+W̄)
  function named(m, el) {
    let n = el.querySelector('.n-label');
    const text = nameMap?.get(m) ?? '';
    if (text && !n) { n = document.createElement('span'); n.className = 'n-label'; el.appendChild(n); }
    if (n) n.textContent = text.replace(/(?<=.)(?=[/+±])/gu, '\u200b');
    el.classList.toggle('mute', !!nameMap && !nameMap.has(m));
  }

  function paint(m, el = els.get(m)) {
    if (!el) return;
    const quiet = unheard(m);
    el.classList.toggle('down', isDown.has(m) && !quiet);
    el.classList.toggle('silent', quiet);
    el.classList.toggle('next', cued.has(m));
    el.classList.toggle('soon', after.has(m) && !cued.has(m));
    let s = el.querySelector('.s-label');
    if (quiet && !s) { s = document.createElement('span'); s.className = 's-label'; s.textContent = noteName(m); el.appendChild(s); }
    else if (!quiet) s?.remove();
  }
  // the silent keys held that are not on screen, named at the edge they lie beyond, the nearest first
  function beyond() {
    const off = [...new Set([...isSilent, ...isDown])].filter((m) => (m < wLo || m > wHi) && unheard(m)).sort((a, b) => a - b);
    for (const [side, keys] of [['low', off.filter((m) => m < wLo).reverse()], ['high', off.filter((m) => m > wHi)]]) {
      let tag = root.querySelector(`.kb-beyond.${side}`);
      if (!keys.length) { tag?.remove(); continue; }
      if (!tag) { tag = document.createElement('span'); tag.className = `kb-beyond ${side}`; root.appendChild(tag); }
      const names = keys.slice(0, 3).map(noteName).join(' ') + (keys.length > 3 ? ' …' : '');
      tag.textContent = side === 'low' ? `← ${names}` : `${names} →`;
    }
  }
  // a key's band: a stripe for each instrument, in its row, coloured where it plays the key
  function zone(el, colours) {
    if (!colours?.some(Boolean)) return;
    const row = 4; // px
    el.classList.add('zoned');
    el.style.setProperty('--zone-h', `${row * colours.length}px`);
    el.style.setProperty('--zones', `linear-gradient(to bottom, ${colours.map((c, i) => `${c ?? 'transparent'} ${i * row}px ${(i + 1) * row}px`).join(', ')})`);
  }

  // ---- pointers: each finger is independent; a key sounds while any finger is on it
  const fingers = new Map(), count = new Map();
  const press = (key, f) => { const n = (count.get(key) || 0) + 1; count.set(key, n); if (n === 1) onDown(key, f); };
  const release = (key) => { const n = (count.get(key) || 0) - 1; if (n > 0) { count.set(key, n); return; } count.delete(key); onUp(key); };
  const depth = (e, el) => {
    if (e.pointerType === 'pen' && e.pressure > 0) return clamp(e.pressure, 0, 1);
    const r = el.getBoundingClientRect();
    return clamp((e.clientY - r.top) / r.height, 0, 1);
  };
  const keyAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest?.('[data-key]'); return el && root.contains(el) ? el : null; };
  // a finger leaving its key (lifted, or gliding to the next) leans on it no more: so the key's next
  // note starts unpressed
  const unlean = (p) => { if (p.p > 0 && onPressure) { p.p = 0; onPressure(p.key, 0); } };
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-key]');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try { root.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const key = +el.dataset.key, f = depth(e, el);
    fingers.set(e.pointerId, { key, f, y0: e.clientY, h: root.getBoundingClientRect().height, p: 0 });
    press(key, f);
  });
  root.addEventListener('pointermove', (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const el = keyAt(e.clientX, e.clientY);
    if (el && +el.dataset.key !== p.key) {
      // a glissando once the finger leaves the key sideways; up or down it is a lean (a black
      // key's finger slides onto the white key below it, and a white key's onto a black one)
      const r = els.get(p.key)?.getBoundingClientRect();
      if (!r || e.clientX < r.left || e.clientX >= r.right) {
        const key = +el.dataset.key;
        unlean(p); release(p.key); p.key = key; press(key, p.f); p.y0 = e.clientY;
        return;
      }
    }
    if (!onPressure) return;
    const v = e.pointerType === 'pen' ? clamp(e.pressure, 0, 1) : clamp((Math.abs(e.clientY - p.y0) - 4) / (p.h / 3), 0, 1);
    if (Math.abs(v - p.p) > 0.01 || (v === 0) !== (p.p === 0)) { p.p = v; onPressure(p.key, v); }
  });
  const end = (e) => { const p = fingers.get(e.pointerId); if (!p) return; fingers.delete(e.pointerId); unlean(p); release(p.key); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(ev, end);
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  const kb = {
    set(m, on) { if (on) isDown.add(m); else isDown.delete(m); paint(m); keysChanged(); for (const fn of pressListeners) fn(m, !!on); },
    silent(m, on) { if (on) isSilent.add(m); else isSilent.delete(m); paint(m); keysChanged(); },
    focus(m) { focusKey = m; for (const [k, el] of els) el.classList.toggle('focus', k === m); },
    clearAll() { isDown.clear(); isSilent.clear(); for (const [m, el] of els) paint(m, el); keysChanged(); },
    labels(map) { labelMap = map; for (const [m, el] of els) { el.querySelector('.k-label').textContent = map.get(m) ?? ''; el.classList.toggle('mapped', map.has(m)); } },
    names(map) { nameMap = map; for (const [m, el] of els) { named(m, el); paint(m, el); } keysChanged(); for (const fn of nameListeners) fn(map); },
    named: () => nameMap,
    onNames(fn) { nameListeners.push(fn); }, // fn(map), after names (shared/layout.js)
    // the window onto the range (used by shared/layout.js)
    range: () => [wLo, wHi],
    bounds: () => [lo, hi],
    isBlack: (m) => BLACK.has(((m % 12) + 12) % 12),
    setWindow(a, b) {
      a = clamp(a, lo, hi); b = clamp(b, a, hi);
      if (a === wLo && b === wHi && els.size) return;
      wLo = a; wHi = b; build();
    },
    onWindow(fn) { listeners.push(fn); },
    setBounds(a, b) {
      if (a === lo && b === hi) return;
      lo = a; hi = b;
      wLo = clamp(wLo, lo, hi); wHi = clamp(wHi, wLo, hi);
      build();
      for (const fn of boundListeners) fn(lo, hi);
    },
    zones(fn) { zoneOf = fn; build(); },
    onBounds(fn) { boundListeners.push(fn); }, // fn(lo, hi), after setBounds
    onKeys(fn) { keyListeners.push(fn); }, // fn(set of keys down, silent(key): whether one held plays nothing), on every change
    onPress(fn) { pressListeners.push(fn); },
    cue(now = [], then = []) { const was = [...cued, ...after]; cued = new Set(now); after = new Set(then); for (const m of new Set([...was, ...cued, ...after])) paint(m); },
    letters: () => labelMap,
    // a key pressed and let go by code (a guided tour, shared/tour.js), as a finger would
    press, release,
  };
  build();
  attachKeyboard(kb);
  return kb;
}
