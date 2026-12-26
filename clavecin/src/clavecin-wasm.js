// clavecin-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/clavecin): ClavecinWasmEngine, with the engine contract, and the model's
// functions for the views and the tests.

import { GROUPS } from './clavecin-params.js';
import { wasmEngine, scratch } from '../../shared/wasm.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'clavecin', name: 'ClavecinWasmEngine', groups: GROUPS, binary: () => new URL('../wasm/clavecin.wasm', import.meta.url).href };

const STATE = ['V', 'globe', 'leak', 'corona', 'load', 'VB', 'x', 'v', 'qRel', 'lever', 'Vi', 'sparkRate', 'strokeRate', 'sparkUJ', 'strokeV', 'D', 'gap', 'ball'];

// The C++ engine's messages (clavecin-engine.h, msg) into the page's 'charge': the pairs sounding
// come first, the state after. One object, kept.
function views(m, e) {
  const s = (e.view ??= { type: 'charge', key: 0, fs: e.fs, pairs: [] });
  const v = m.values;
  if (m.type === 2) { s.pairs = Array.from({ length: v.length / 3 }, (_, i) => ({ key: v[3 * i], x: v[3 * i + 1], flags: v[3 * i + 2] })); return null; }
  if (m.type !== 1) return null;
  STATE.forEach((k, i) => { s[k] = v[i]; });
  s.key = m.key;
  return s;
}

const Base = wasmEngine(BUILD, { messages: views });

// The engine's state (the tests read it), over the C++ engine's memory.
const CHARGE = { V: 0, Vi: 1, load: 2, leak: 3, corona: 4, globe: 5, C: 6 };
const PAIR = { key: 0, down: 1, x: 2, v: 3, q: 4, y: 5, VB: 6, strokes: 7, sparks: 8, stroke: 9, spark: 10, D: 11, modes: 12, level: 13, m: 14, leverSparks: 15, lever: 16, bounce: 17, EA: 18, EB: 19 };

const freed = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry((h) => Base.exports.forte_destroy(h)) : null;

// The engine, with test hooks: e.charge() (the conductor), e.setCharge(V), and e.pair(key) (a key's
// clapper, lever and bells, or null).
export class ClavecinWasmEngine extends Base {
  constructor(fs) {
    super(fs);
    this.e = Base.exports.forte_engine(this.h);
    freed?.register(this, this.h, this);
  }
  destroy() { freed?.unregister(this); super.destroy(); }
  charge() { const x = Base.exports; return Object.fromEntries(Object.entries(CHARGE).map(([k, i]) => [k, x.clavecin_charge(this.e, i)])); }
  setCharge(V) { Base.exports.clavecin_set_charge(this.e, V); }
  pair(key) {
    const x = Base.exports, p = x.clavecin_pair(this.e, key);
    return p ? Object.fromEntries(Object.entries(PAIR).map(([k, i]) => [k, x.clavecin_pair_get(p, i)])) : null;
  }
}
export const ready = () => ClavecinWasmEngine.ready();

// The model's functions (clavecin-model.h), computed by the WebAssembly.
const CONSTANTS = ['KEY_LO', 'KEY_HI', 'C_COND', 'C_JAR', 'LEVER_GAP', 'EPS0', 'GRAV', 'TIMBRE_T', 'TIMBRE_H', 'TIMBRE_VOLUME', 'TIMBRE_LAM2'];
export async function wasmModel() {
  const x = await ready(), s = scratch(x);
  x.clavecin_constants(s.at);
  const C = Object.fromEntries(CONSTANTS.map((k, i) => [k, s.f64(CONSTANTS.length)[i]]));
  return {
    ...C,
    // a bell cast for f: { f2, D, H, mass, C, modes: [{ m, k, f, sigma, reach, rad }] }
    bell(f, { eta = 2.5e-4, strike = 0.06, fMax = 20000 } = {}) {
      x.clavecin_bell(f, eta, strike, fMax, s.at);
      const a = s.f64(6 + 6 * 64), n = a[5];
      return {
        f2: a[0], D: a[1], H: a[2], mass: a[3], C: a[4],
        modes: Array.from({ length: n }, (_, j) => { const o = 6 + 6 * j; return { m: a[o], k: a[o + 1], f: a[o + 2], sigma: a[o + 3], reach: a[o + 4], rad: a[o + 5] }; }),
      };
    },
    breakdown: (d) => x.clavecin_breakdown(d),
    sparkGap: (dV) => x.clavecin_spark_gap(dV),
    contactCharge: (r, E) => x.clavecin_contact_charge(r, E),
    clapperCap: (r) => x.clavecin_clapper_cap(r),
    clapperMass: (r) => x.clavecin_clapper_mass(r),
    hertzK: (r) => x.clavecin_hertz_k(r),
    hertzTime: (m, K, v) => x.clavecin_hertz_time(m, K, v),
    ionCharge: (r, E) => x.clavecin_ion_charge(r, E),
    clapperRadius: (r, key) => x.clavecin_clapper_radius(r, key),
    // a ball of radius r landing at `speed` on a bell cast for f
    blow(f, r, { strike = 0.06, metal = 0.9, speed = 0.15 } = {}) {
      const n = x.clavecin_blow(f, r, strike, metal, speed, s.at), a = s.f64(n);
      return { bounce: a[0], time: a[1], hits: a[2], heard: a[3], rest: a[4], ball: a[5], amp: Array.from(a.subarray(6, n)) };
    },
    radiation: (l, ka) => x.clavecin_radiation(l, ka),
    corona: (V, V0) => x.clavecin_corona(V, V0),
    keyTime: (ms, v) => x.clavecin_key_time(ms, v),
    rowPan: (key) => x.clavecin_row_pan(key),
  };
}

globalThis.ClavecinWasmEngine = ClavecinWasmEngine;
