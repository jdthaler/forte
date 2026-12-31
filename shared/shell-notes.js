// shell-notes.js — the notes of an instrument page (shared/shell.js): a key pressed and let go by a hand, a MIDI
// key or the computer's; the pedals that hold it (Sustain, Hold, sostenuto), a finger's pressure, and Panic.

import { ringing } from './chain.js';
import { createSostenuto, rangeWarning, shiftOf } from './midi.js';
import { sliderAt } from './moves.js';
import { toast } from './toast.js';
/** @import { Config, Param, Shell } from './types.js' */

/**
 * `plays` is what plays now: { lo, hi, names }, the lowest and highest key, and the keys that play among them with
 * their names where not all are notes (cfg.keyNames), or null. `mpe` is midi.js pageMpe's, `whenOn` createAudio's.
 * @param {{ cfg: Config, shell: Shell, params: Param[],
 *   range: [number, number], plays: { lo: number, hi: number, names: Map<number, string> | null }, moves: any, mpe: any,
 *   whenOn: (fn: () => void) => void }} how
 */
export function createNotes({ cfg, shell, params, range, plays, moves, mpe, whenOn }) {
  const sounding = new Map(); // key → how many hands are on it
  const latched = new Set();  // keys that Hold keeps
  // the keys held that play nothing (past the ends, or without a name) and how many hands hold each:
  // the keyboard marks them, so a player sees where their hands are
  const quiet = new Map();
  const sost = createSostenuto(); // CC66
  // an instrument that speaks only while held says so the first time a key is let go too soon
  const pressedAt = new Map();
  let holdHinted = false;
  const velocity = params.find((p) => p.id === 'velocity');

  // a key outside the keys that play (a MIDI key, or a computer key past the end) says so; a
  // historical compass says what opens it
  function outside(key, midi) {
    const closed = cfg.compass && !shell.P[cfg.compass.param] && key >= range[0] && key <= range[1];
    toast(rangeWarning(key, plays.lo, plays.hi, { ...(midi && shiftOf()), open: closed ? params.find((p) => p.id === cfg.compass.param)?.label : '' }));
  }
  function hush(key) { quiet.set(key, (quiet.get(key) || 0) + 1); shell.keys.silent(key, true); }

  // own: the note's own expression (MPE), posted just before it; without, a key that had some
  // starts plain again; midi: from a MIDI key
  // hard: the strike, 0…1, where vel is in the engine's units
  async function down(key, vel, own, midi = false, hard = velocity ? sliderAt(velocity, vel) : vel) {
    if (key < plays.lo || key > plays.hi) { hush(key); outside(key, midi); return; }
    if (plays.names && !plays.names.has(key)) { hush(key); toast(cfg.silentKey?.(shell.P, key) ?? 'This key plays nothing with these settings.'); return; }
    if (cfg.holdHint) pressedAt.set(key, performance.now());
    latched.delete(key); sost.strike(key);
    // (hands already on it, silent until a setting gave it a sound, hold its note too)
    sounding.set(key, (sounding.get(key) || 0) + (quiet.get(key) || 0) + 1);
    if (quiet.delete(key)) shell.keys.silent(key, false);
    shell.keys.set(key, true);
    if (shell.audio) shell.startAudio(); // resumes a suspended context; no await, so order is kept
    else try { await shell.startAudio(); } catch { return; }
    shell.audio.chain?.silence(false); // (after Panic)
    moves.strike(key, hard); moves.flush(); // (the engine has what the strike moved before the note)
    for (const m of mpe.strike(key, own)) shell.post(m);
    shell.post({ type: 'noteOn', key, velocity: vel, data: cfg.noteData?.(key, vel, moves.apply(shell.P), shell.audio.ctx.sampleRate) });
    cfg.onNoteOn?.(key, vel);
  }

  function up(key, lift) { // lift: a MIDI note-off's release velocity (0..1), if it sent one
    if (quiet.has(key)) { // a key that never sounded (past the ends, or silent): Hold mustn't latch it
      const n = quiet.get(key) - 1;
      if (n > 0) { quiet.set(key, n); return; }
      quiet.delete(key); shell.keys.silent(key, false);
      if (!sounding.has(key)) moves.lift(key);
      return;
    }
    if (!sounding.has(key)) { moves.lift(key); return; } // (Panic let it go already)
    const n = (sounding.get(key) || 0) - 1;
    if (n > 0) { sounding.set(key, n); return; }
    sounding.delete(key);
    moves.lift(key, lift);
    if (cfg.holdHint && !holdHinted && !shell.sustain && performance.now() - (pressedAt.get(key) ?? -Infinity) < (cfg.holdHint.ms ?? 300)) {
      holdHinted = true; toast(cfg.holdHint.text);
    }
    if (sost.holds(key)) return;
    release(key, lift);
  }

  // the note's end, for the engine and the page
  const ended = (key, lift) => { shell.post({ type: 'noteOff', key, velocity: lift }); cfg.onNoteOff?.(key); };
  // a key no hand or sostenuto holds: Hold latches it, else its note ends
  function release(key, lift) {
    if (cfg.space === 'hold' && shell.sustain) { latched.add(key); return; }
    shell.keys.set(key, false);
    whenOn(() => ended(key, lift));
  }

  // the pedal, down (true) or up (false), or where a continuous one stands, 0 … 1: an engine whose
  // dampers can rest part way takes that (native/core forte/damper.h); all else is on from half way
  // kept: it stays down, as after a tap on its button, until the next one (presetPedal)
  function setSustain(at, kept = false) {
    const on = at >= 0.5, turned = on !== shell.sustain;
    shell.pedal = +at; shell.sustain = on;
    if (!on) byPreset = false;
    if (cfg.space === 'sustain') shell.post({ type: 'sustain', value: shell.pedal });
    document.dispatchEvent(new CustomEvent('forte-sustain', { detail: { on, at: shell.pedal, kept } })); // the on-screen pedal follows
    if (!turned) return;
    const el = document.querySelector('#hold');
    if (el) { el.textContent = on ? 'on' : 'off'; el.className = on ? 'on' : 'off'; }
    if (cfg.space === 'hold' && !on) { for (const k of latched) { shell.keys.set(k, false); ended(k); } latched.clear(); }
    cfg.onSustain?.(on);
  }
  // a preset played with the pedal down (pedal: true) presses it, and the next one chosen lets it go again
  let byPreset = false;
  function presetPedal(pressed) {
    if (!cfg.space) return;
    if (pressed) { setSustain(1, true); byPreset = true; } else if (byPreset) setSustain(0);
  }

  // a reload into a new release of Forte (shared/boot.js) waits while a key or the pedal is held, or the sound rings
  document.addEventListener('forte-can-reload', (e) => {
    if (sounding.size || latched.size || shell.sustain || ringing(shell.audio?.ctx, shell.audio?.analyser)) e.preventDefault();
  });

  shell.activeKeys = () => [...new Set([...sounding.keys(), ...latched, ...sost.keys()])].sort((a, b) => a - b);

  return {
    down, up, setSustain, presetPedal,
    setSostenuto(on) { for (const k of sost.set(on, [...sounding.keys(), ...latched])) if (!sounding.has(k)) release(k); },
    // aftertouch, a key's or (null) the channel's
    press(key, value) {
      moves.press(key, value);
      if (!moves.takes('press')) shell.post({ type: 'pressure', value, key });
      cfg.onPressure?.(value, key);
    },
    /** The keys that play have changed (`plays`): one that no longer does lets its note go. */
    confine() {
      for (const k of shell.activeKeys()) {
        if (k >= plays.lo && k <= plays.hi) continue;
        const hands = sounding.get(k); // still on it, though it plays nothing now
        if (hands) { quiet.set(k, hands); shell.keys.silent(k, true); }
        sounding.delete(k); latched.delete(k); sost.strike(k); shell.keys.set(k, false);
        ended(k);
      }
    },
    /** Every key forgotten, the pedal let go (Panic). */
    clear() {
      sounding.clear(); quiet.clear(); latched.clear(); sost.clear();
      shell.keys.clearAll();
      if (shell.pedal) setSustain(false);
    },
  };
}
