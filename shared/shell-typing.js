// shell-typing.js — the computer's keyboard plays an instrument page (shared/shell.js): two rows of keys from
// `shell.base`, Space for the pedal, ← → for the octave and ↑ ↓ for one control (cfg.arrows).

import { controlOwns } from './focus.js';
/** @import { Config, Param, Shell } from './types.js' */

const LOW = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'];
const LOW_LBL = ['z', 's', 'x', 'd', 'c', 'v', 'g', 'b', 'h', 'n', 'j', 'm', ',', 'l', '.', ';', '/'];
const HIGH = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP', 'BracketLeft', 'Equal', 'BracketRight'];
const HIGH_LBL = ['q', '2', 'w', '3', 'e', 'r', '5', 't', '6', 'y', '7', 'u', 'i', '9', 'o', '0', 'p', '[', '=', ']'];

const writing = (t) => t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['range', 'checkbox'].includes(t.type)));

/**
 * `plays` and `notes` as createNotes has them; `moved()` after the octave has changed.
 * @param {{ cfg: Config, shell: Shell, params: Param[],
 *   plays: { lo: number, hi: number }, notes: any, moved: () => void }} how
 */
export function createTyping({ cfg, shell, params, plays, notes, moved }) {
  const held = new Map(); // the computer key down → the note it plays
  let spaceHeld = false;  // the real Space bar (the on-screen pedal sends synthetic events)

  const keyOf = (code) => {
    let i = LOW.indexOf(code);
    if (i >= 0) return shell.base + i;
    i = HIGH.indexOf(code);
    return i >= 0 ? shell.base + 12 + i : null;
  };
  /** Which computer key plays each note, for the keyboard to show; a note both rows have shows the lower. */
  const labels = () => {
    const m = new Map();
    LOW_LBL.forEach((l, i) => m.set(shell.base + i, l));
    HIGH_LBL.forEach((l, i) => { if (!m.has(shell.base + 12 + i)) m.set(shell.base + 12 + i, l); });
    return m;
  };

  function nudge(up) {
    const p = params.find((q) => q.id === cfg.arrows.param), dir = up ? 1 : -1;
    // linear parameters step by `step`; log parameters by 1/24 of the slider's travel
    let v = p.log ? shell.P[p.id] * (p.max / p.min) ** (dir / 24) : shell.P[p.id] + dir * cfg.arrows.step;
    if (p.step) v = Math.round(v / p.step) * p.step;
    shell.setParam(p.id, Math.min(p.max, Math.max(p.min, v)));
  }
  const lift = () => { for (const k of held.values()) notes.up(k); held.clear(); };
  function shiftOctave(d) {
    const nb = shell.base + d;
    if (nb + 11 < plays.lo || nb > plays.hi - 12) return; // never a whole row of computer keys out of range
    lift();
    shell.base = nb; shell.keys.labels(labels()); moved();
  }
  // the base for a whole row of computer keys in range: where it is, or as near as it can be
  const within = () => {
    const { lo, hi } = plays;
    return shell.base + 11 < lo || shell.base > hi - 12 ? Math.min(Math.ceil(lo / 12) * 12, Math.max(lo, hi - 12)) : shell.base;
  };

  window.addEventListener('keydown', (e) => {
    // macOS sends no keyup for a key let go while ⌘ is down, and its note would hang: ⌘ lets the keys go
    if (e.key === 'Meta') letGo();
    if (e.metaKey || e.ctrlKey || e.altKey || writing(e.target)) return;
    // a control reached with Tab keeps its own keys (Space ticks a stop, arrows move a slider);
    // one last touched with the mouse or a finger hands them back (shared/focus.js)
    if (controlOwns(e)) return;
    // a <select> picked from with the pointer would swallow note keys, or step to the next preset
    // on an arrow: hand them back
    if (e.target?.tagName === 'SELECT') {
      if (e.code !== 'Space' && !e.code.startsWith('Arrow') && keyOf(e.code) === null) return;
      /** @type {HTMLSelectElement} */ (e.target).blur();
    }
    if (e.code === 'Space' && cfg.space) { e.preventDefault(); if (e.isTrusted) spaceHeld = true; if (!e.repeat) notes.setSustain(true); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); shiftOctave(e.code === 'ArrowLeft' ? -12 : 12); return; }
    if (cfg.arrows && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) { e.preventDefault(); nudge(e.code === 'ArrowUp'); return; }
    const key = keyOf(e.code);
    if (key === null) return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    held.set(e.code, key);
    notes.down(key, shell.P.velocity ?? cfg.keyVelocity ?? 0.75);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && cfg.space && !controlOwns(e)) { if (e.isTrusted) spaceHeld = false; notes.setSustain(false); return; }
    const key = held.get(e.code);
    if (key !== undefined) { held.delete(e.code); notes.up(key); }
  });
  // Losing focus means no keyup will come: release held keys and a held Space bar.
  const letGo = () => { lift(); if (spaceHeld) { spaceHeld = false; notes.setSustain(false); } };
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

  shell.base = within(); // at the start; as shiftOctave and confine keep it
  return {
    labels,
    /** The range has changed (`plays`): the rows follow it. */
    confine() { const base = within(); if (base !== shell.base) shiftOctave(base - shell.base); },
    /** The keys down forgotten (Panic). */
    clear: () => held.clear(),
  };
}
