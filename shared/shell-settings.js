// shell-settings.js — an instrument's settings in this browser (shared/shell.js): kept in localStorage under
// paramsStore(id), and what goes with them (`recall` and `remember`: the mod wheel's rest, what a preset borrowed).

import { paramsStore } from './registry.js';
import { host } from './in-plugin.js';
/** @import { Param, Params } from './types.js' */

// a console's state as P keeps it: a stored value of the same shape as its default
const sameShape = (v, d) => typeof v === typeof d && Array.isArray(v) === Array.isArray(d) && (!Array.isArray(d) || v.length === d.length);
// Stored settings may name parameters that are gone or values out of range: only known ids are kept, with valid values.
const valid = (p, v) => {
  if (p.type === 'select') return p.options.some(([k]) => k === v) ? v : p.def;
  if (p.type === 'checkbox') return typeof v === 'boolean' ? v : p.def;
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.def;
};

/**
 * The settings of the instrument `id`: `params` are its parameters, `desk` its console's defaults (shell.js).
 * `P` is what was stored, or the defaults; `distrusted` says the page froze at the stored ones, which it then left.
 * @param {{ id: string, params: Param[], desk?: Params }} how
 */
export function createSettings({ id, params, desk = {} }) {
  const STORE = paramsStore(id);
  // Settings the page froze at (a sum that never ends, say) would freeze it again at every load. So settings
  // are kept with a mark (UNSURE) that a timer takes off a second later, once the page has run on; the page
  // takes it off too as it goes (pagehide) or goes out of sight, where a phone may end it. A load that finds it
  // (the page stopped within that second and was reloaded or closed) starts from the defaults instead, unless the
  // mark is fresh: then another tab of this instrument put it there just now (a browser reopening its tabs), for
  // nobody closes a frozen page that fast. (Not in a plugin's window: the host keeps its settings.)
  const UNSURE = `${STORE}/unsure`;
  let sureTimer = 0, distrusted = false;
  const unsure = () => {
    if (host) return;
    try { localStorage.setItem(UNSURE, String(Date.now())); } catch { return; }
    clearTimeout(sureTimer);
    sureTimer = setTimeout(sure, 1000);
  };
  const sure = () => { clearTimeout(sureTimer); try { localStorage.removeItem(UNSURE); } catch { /* storage unavailable */ } };
  const load = () => {
    let s = null;
    try {
      const mark = localStorage.getItem(UNSURE);
      if (!host && mark && !(Math.abs(Date.now() - +mark) < 1500) && localStorage.getItem(STORE)) { distrusted = true; localStorage.removeItem(STORE); }
      s = JSON.parse(localStorage.getItem(STORE) || 'null');
    } catch { /* corrupt */ }
    if (typeof s !== 'object') s = null; // (valid JSON, but no settings: a number, say)
    const P = Object.fromEntries(params.map((p) => [p.id, s && p.id in s ? valid(p, s[p.id]) : p.def]));
    for (const [k, d] of Object.entries(desk)) P[k] = structuredClone(s && sameShape(s[k], d) ? s[k] : d);
    if (s) unsure(); else sure();
    return P;
  };
  const save = (P) => { try { localStorage.setItem(STORE, JSON.stringify(P)); unsure(); } catch { /* storage unavailable */ } };
  const forget = () => { try { localStorage.removeItem(STORE); } catch { /* storage unavailable */ } sure(); };
  addEventListener('pagehide', sure);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sure(); });

  const P = load(); // (which says whether they were distrusted)
  return {
    P,
    distrusted,
    save,
    forget,
    /** What `remember` kept beside the settings under a name; null if nothing. */
    recall(name) { try { return JSON.parse(localStorage.getItem(`${STORE}/${name}`) || 'null'); } catch { return null; } },
    remember(name, value) {
      try {
        if (value === null) localStorage.removeItem(`${STORE}/${name}`); else localStorage.setItem(`${STORE}/${name}`, JSON.stringify(value));
      } catch { /* storage unavailable */ }
    },
  };
}
