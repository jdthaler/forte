// shell-plugin.js — an instrument page in the plugin's window (shared/shell.js, shared/in-plugin.js): it follows the
// plugin's values, keys and pedal, and sends nothing of its own.

import { host, pageValue, keysFrom } from './in-plugin.js';
/** @import { Config, Param, Shell } from './types.js' */

/**
 * `desk` is the console's parameters (cfg.console). Returns what takes the plugin's messages (shell.fromPlugin).
 * @param {{ cfg: Config, shell: Shell, params: Param[],
 *   desk: Param[], controls: any, rebound: () => void, updateHelp: () => void }} how
 */
export function createFollower({ cfg, shell, params, desk, controls, rebound, updateHelp }) {
  const con = cfg.console;
  // The plugin's parameters, by its index: the page's own (a console's or the plugin's own, such as
  // the velocity curve, are not)
  const theirs = host ? host.describe.params.map((q) => [...params, ...desk].find((p) => p.id === q.id) ?? null) : [];
  const keys = keysFrom({
    on: (key, vel) => { shell.keys.set(key, true); cfg.onNoteOn?.(key, vel); },
    off: (key) => { shell.keys.set(key, false); cfg.onNoteOff?.(key); },
    pedal: (on) => {
      shell.sustain = on; shell.pedal = +on; cfg.onSustain?.(on);
      document.dispatchEvent(new CustomEvent('forte-sustain', { detail: { on, at: shell.pedal } }));
    },
  });
  return (u) => {
    const changed = [], put = {};
    for (const [i, , , v] of u.p || []) {
      const p = theirs[i];
      if (!p || v === undefined) continue;
      const value = pageValue(p, v);
      if (desk.includes(p)) { if (con.get(shell.P)[p.id] !== value) put[p.id] = value; continue; }
      if (shell.P[p.id] === value) continue;
      shell.P[p.id] = value;
      if (p.id === cfg.compass?.param) rebound();
      controls.refresh(p.id);
      changed.push(p);
    }
    if (Object.keys(put).length) { Object.assign(shell.P, structuredClone(con.put({ ...con.get(shell.P), ...put }, shell.P))); changed.push(null, null); }
    if (changed.length) {
      controls.show(); updateHelp();
      if (changed.length === 1) cfg.onParam?.(changed[0].id, shell.P[changed[0].id], shell.P, changed[0], false);
      else cfg.onParam?.('*', null, shell.P, null, false);
    }
    keys(u);
  };
}
