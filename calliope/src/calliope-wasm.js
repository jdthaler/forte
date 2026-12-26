// calliope-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/calliope): CalliopeWasmEngine, with the engine contract, and the model's
// functions for the views and the tests.

import { GROUPS } from './calliope-params.js';
import { wasmEngine, nativeParams, nativeValue, scratch } from '../../shared/wasm.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'calliope', name: 'CalliopeWasmEngine', groups: GROUPS, binary: () => new URL('../wasm/calliope.wasm', import.meta.url).href };

const STATE = ['pb', 'pm', 'pr', 'mIn', 'draw', 'fire', 'store', 'pSet', 'pBoiler', 'whistles', 'lift', 'pSlit', 'Ux', 'Ue', 'theta', 'wall', 'steam', 'c', 'cents', 'Uj'];

// The C++ engine's messages (calliope-engine.h, msg) into the page's 'steam': the keys sounding and
// the walls come first, the state after. One object, kept.
function views(m, e) {
  const s = (e.view ??= { type: 'steam', key: 0, fs: e.fs, keys: [], walls: {} });
  const v = m.values;
  if (m.type === 2) { s.keys = Array.from({ length: v.length / 2 }, (_, i) => ({ key: v[2 * i], lift: v[2 * i + 1] })); return null; }
  if (m.type === 3) { for (let i = 0; i < v.length; i++) s.walls[m.key + i] = v[i]; return null; }
  if (m.type !== 1) return null;
  STATE.forEach((k, i) => { s[k] = v[i]; });
  s.key = m.key;
  return s;
}

const Base = wasmEngine(BUILD, { messages: views });

// The engine's state (the tests read some of it), over the C++ engine's memory.
const STEAM = { pb: 0, pm: 1, pr: 2, mIn: 3, draw: 4, fired: 5, store: 6 };
const VOICE = { key: 0, down: 1, fading: 2, lift: 3, env: 4, fade: 5, pSlit: 6, Ux: 7, Ue: 8, rGas: 9 };
const PIPE = { freq: 0, Uj: 1, asleep: 2, os: 3, modes: 4, f: 5, rt: 6 };

const freed = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry((h) => Base.exports.forte_destroy(h)) : null;

// The engine, with the constructor (fs, seed, { track, still }) and test hooks: e.steam() (the
// pressures and flows), e.setSteam(field, value), e.wall(key) and e.setWall(key, T) (a bell's wall, K),
// e.voices() (each voice's valve and its whistle) and e.ready(key). A note may bring its key's
// whistle, packed by the page's WebAssembly model (wasmModel().keyModels), so the audio thread
// needn't voice it.
export class CalliopeWasmEngine extends Base {
  constructor(fs, seed, { track, still } = {}) {
    super(fs);
    this.e = Base.exports.forte_engine(this.h);
    if ((seed !== undefined && seed !== 1) || track || still) Base.exports.calliope_configure(this.e, (seed ?? 1) >>> 0, track ? 1 : 0, still ? 1 : 0);
    freed?.register(this, this.h, this);
  }
  destroy() { freed?.unregister(this); super.destroy(); }
  noteOn(key, velocity = 0.7, data) {
    const x = Base.exports;
    const packed = this.modelsFor ? this.modelsFor(key) : data instanceof Float64Array ? data : null;
    if (packed) {
      const s = scratch(x);
      if (packed.length * 8 <= s.size) { s.f64(packed.length).set(packed); (this.modelsFor ? x.calliope_use_models : x.calliope_offer)(this.e, s.at, packed.length); }
    }
    super.noteOn(key, velocity);
  }
  ready(key) { return Base.exports.calliope_ready(this.e, key) !== 0; }
  steam() { const x = Base.exports; return Object.fromEntries(Object.entries(STEAM).map(([k, i]) => [k, x.calliope_steam(this.e, i)])); }
  setSteam(k, v) { Base.exports.calliope_set_steam(this.e, STEAM[k], v); }
  wall(key) { return Base.exports.calliope_wall(this.e, key); }
  setWall(key, T) { Base.exports.calliope_set_wall(this.e, key, T); }
  voices() {
    const x = Base.exports;
    return Array.from({ length: x.calliope_voices(this.e) }, (_, i) => {
      const p = x.calliope_voice(this.e, i);
      const v = Object.fromEntries(Object.entries(VOICE).map(([k, j]) => [k, x.calliope_voice_get(p, j)]));
      v.pipe = Object.fromEntries(Object.entries(PIPE).map(([k, j]) => [k, x.calliope_pipe_get(p, j)]));
      return v;
    });
  }
}
export const ready = () => CalliopeWasmEngine.ready();

// The model's functions (calliope-model.h), computed by the WebAssembly.
const WHISTLE = ['f', 'D', 'h', 'W', 'Ux', 'Ue', 'slit', 'fe', 'theta', 'A', 'M', 'Le', 'L', 'fRes', 'Q1', 'gain', 'H', 'nModes'];
const CONSTANTS = ['P_A', 'T_HOT', 'T_COLD', 'STEAM_RATIO', 'P_DESIGN', 'THETA', 'K_JET', 'CD_SLIT', 'VALVE_SLIT', 'D_REF', 'H_REF', 'MOUTH', 'K_LINE', 'V_M', 'H_SOURCE', 'H_EAR', 'KEY_LO', 'KEY_HI', 'GAMMA_S', 'R_S', 'D_DECK', 'D_LEVEE', 'D_RIVER', 'D_MILES'];
export async function wasmModel() {
  const x = await ready(), s = scratch(x), OUT = 8 * 256, params = nativeParams(BUILD);
  const setP = (P) => { s.f64(params.length, OUT).set(params.map((p) => nativeValue(p, P[p.id]))); return s.at + OUT; };
  x.calliope_constants(s.at);
  const C = Object.fromEntries(CONSTANTS.map((k, i) => [k, s.f64(CONSTANTS.length)[i]]));
  return {
    ...C,
    // a whistle for f and its bell, voiced (fe: the air-equivalent pipe's frequency)
    whistle(f, P = {}, tune = 0) {
      const n = x.calliope_whistle(f, P.cutup ?? 1, P.gain ?? 1, P.offset ?? 0.4, tune, s.at), a = s.f64(n);
      const R = Object.fromEntries(WHISTLE.map((k, i) => [k, a[i]]));
      R.modes = Array.from({ length: R.nModes }, (_, j) => ({ f: a[WHISTLE.length + 3 * j], sigma: a[WHISTLE.length + 3 * j + 1], Q: a[WHISTLE.length + 3 * j + 2] }));
      delete R.nModes;
      return R;
    },
    // mode n's root of the air-equivalent bell at jet pressure p (½ρU²), { re, im } (Re s > 0: it grows), or null
    linearRoot(f, P = {}, p, n = 0, tune = 0) {
      return x.calliope_linear_root(f, P.cutup ?? 1, P.gain ?? 1, P.offset ?? 0.4, tune, p, n, s.at) ? (([re, im]) => ({ re, im }))(s.f64(2)) : null;
    },
    tuning: (f) => x.calliope_tuning(f),
    satPressure: (T) => x.calliope_sat_pressure(T),
    satTemp: (p) => x.calliope_sat_temp(p),
    satSlope: (p) => x.calliope_sat_slope(p),
    latentHeat: (T) => x.calliope_latent(T),
    mixSound: (T, xs) => x.calliope_mix_sound(T, xs),
    bellSteam: (T) => x.calliope_bell_steam(T),
    bellSound: (T) => x.calliope_bell_sound(T),
    xHot: () => x.calliope_x_hot(),
    cHot: () => x.calliope_c_hot(),
    jetSpeed: (p0) => x.calliope_jet_speed(p0),
    massFlux: (p0) => x.calliope_mass_flux(p0),
    jetReach: (p0) => x.calliope_jet_reach(p0),
    jetSpread: (h, W) => x.calliope_spread(h, W),
    cutW: (f) => x.calliope_cut_w(f),
    bellD: (f) => x.calliope_bell_d(f),
    slitH: (D) => x.calliope_slit_h(D),
    slitShare: (lift) => x.calliope_slit_share(lift),
    openTime: (v, ms) => x.calliope_open_time(v, ms),
    boilerStore: (mw, p) => x.calliope_boiler_store(mw, p),
    fire: (rate, pb, pSet) => x.calliope_fire(rate, pb, pSet),
    lineFlow: (d, pb, pm) => x.calliope_line_flow(d, pb, pm),
    steamDensity: (p) => x.calliope_steam_density(p),
    whistleFlow: (f, p0, cutup = 1) => x.calliope_whistle_flow(f, cutup, p0),
    warmTime: (t) => x.calliope_warm_time(t),
    coolTime: (t) => x.calliope_cool_time(t),
    airAbsorption: (f, T, rh, p = 101325) => x.calliope_air_absorption(f, T, rh, p),
    reflectionPath: (d) => x.calliope_reflection_path(d),
    rowPan: (key) => x.calliope_row_pan(key),
    whistlePacked(f, P = {}, tune = 0) { // one whistle, packed (for the engine's modelsFor)
      const n = x.calliope_whistle_packed(f, P.cutup ?? 1, P.gain ?? 1, P.offset ?? 0.4, tune, s.at);
      return s.f64(n).slice();
    },
    keyModels(key, P) { const n = x.calliope_key_models(key, setP(P), s.at); return s.f64(n).slice(); }, // (cut for the keyboard's tuning, P's)
  };
}

globalThis.CalliopeWasmEngine = CalliopeWasmEngine;
