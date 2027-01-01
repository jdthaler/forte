// shell-midi.js — what a MIDI message does on an instrument page (shared/shell.js); shared/midi.js listens to the
// inputs and cleans their notes. Also the volume pedal (CC7), and the mod wheel's rest.

import { startMIDI, pageMIDI, volumePedal, pedalVolume, wheelMove, SOFT_PEDAL, touched, controlled, tellFader } from './midi.js';
/** @import { Config, Param, Shell } from './types.js' */

/**
 * `notes` is createNotes's, `mpe` midi.js pageMpe's, `moves` the page's (shared/moves.js); `desk` the console's
 * parameters (cfg.console); `velocity(v)` a velocity 0 … 1 in the engine's units.
 * @param {{ cfg: Config, shell: Shell, settings: any, params: Param[],
 *   desk: Param[], notes: any, mpe: any, moves: any, velocity: (v: number) => number }} how
 */
export function createMidi({ cfg, shell, settings, params, desk, notes, mpe, moves, velocity }) {
  const ccs = moves.map, last = {}; // the descriptor's controllers, and the faders as the player has them
  let soft = false; // CC67
  // the mod wheel's rest and what it set (wheelMove), kept with the settings: a page left with the
  // wheel up comes back to the same rest
  let wheel = settings.recall('wheel');

  // The wheel rests at 0, so rest = where the control stands and full = its maximum (a resting
  // wheel must neither drag the instrument to the bottom of its range nor undo its preset).
  function turnWheel(at) {
    /** @type {{ param: string, max?: number }} */
    const mw = typeof cfg.modWheel === 'string' ? { param: cfg.modWheel } : cfg.modWheel;
    const p = params.find((q) => q.id === mw.param);
    wheel = wheelMove(p, at, mw.max ?? p.max, shell.P[p.id], wheel);
    settings.remember('wheel', wheel);
    shell.setParam(p.id, wheel.set);
  }
  // a fader, a pad, or a controller the descriptor names
  function fader(cc, at) {
    const set = controlled(ccs, [...params, ...desk], shell.values(), cc, at, last);
    if (!set) return;
    const [id, value] = set, own = desk.find((q) => q.id === id); // a console's: through its state
    if (own) shell.set(cfg.console.put({ ...cfg.console.get(shell.P), [id]: value }, shell.P)); else shell.setParam(id, value);
    tellFader(cc, own ?? params.find((q) => q.id === id));
  }
  function control(cc, at) {
    if (cc === 64 && cfg.space) notes.setSustain(at / 127);
    else if (cc === 66 && !(66 in ccs)) notes.setSostenuto(at >= 64);
    else if (cc === 67 && !(67 in ccs)) soft = at >= 64; // unless the descriptor gives it a parameter (the Regal's tremulant), as the plugins do
    else if (cc === 1 && cfg.modWheel) turnWheel(at);
    else if (cc === 120) shell.panic(); // (All Notes Off, 123, comes as note-offs: createInput)
    else fader(cc, at);
    cfg.onCC?.(cc, at);
  }

  function onMIDI(ev) {
    const [st, d1, d2] = ev.data, cmd = st & 0xf0;
    const { own: its, with: own } = mpe.midi(ev.data);
    if (its) return;
    if (cmd === 0x90 && d2 > 0) { // the velocity curve, the soft pedal
      const hard = touched(d2 / 127) * (soft ? SOFT_PEDAL : 1);
      notes.down(d1, velocity(hard), own, true, hard);
    } else if (cmd === 0x80 || cmd === 0x90) notes.up(d1, cmd === 0x80 ? d2 / 127 : undefined);
    else if (cmd === 0xb0) control(d1, d2);
    else if (cmd === 0xd0) notes.press(null, d1 / 127); // channel aftertouch
    else if (cmd === 0xa0) notes.press(d1, d2 / 127);   // polyphonic
    else if (cmd === 0xe0) { // pitch bend, −1 … 1
      const value = Math.max(-1, ((d2 << 7) + d1 - 8192) / 8191);
      shell.post({ type: 'bend', value });
      cfg.onBend?.(value);
    }
  }

  pageMIDI({ onMIDI, controllers: ccs }); // for what plays the page as a keyboard would (shared/fc300.js)
  // a volume pedal (CC7) moves the Volume control, as the mod wheel moves its control
  const volume = cfg.chain?.volume && params.find((q) => q.id === cfg.chain.volume);
  if (volume) volumePedal((v) => shell.setParam(volume.id, pedalVolume(volume, v)));

  const $ = (s) => document.querySelector(s);
  return {
    start() { startMIDI({ onMIDI, status: (t) => { if ($('#midi')) $('#midi').textContent = t; }, button: $('#midi-btn'), controllers: ccs }); },
    /** The wheel starts from where the control now stands (a preset set it). */
    restWheel() { wheel = null; },
    /** The soft pedal let go (Panic). */
    clear() { soft = false; },
  };
}
