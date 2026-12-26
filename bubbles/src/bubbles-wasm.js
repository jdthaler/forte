// bubbles-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/bubbles): BubbleWasmEngine, with the engine contract, and the model's
// functions for the views and the tests.

import { GROUPS } from './bubbles-params.js';
import { GASES, LIQUIDS, KEY_LO, KEY_HI, gasOf, liquidOf } from './bubbles-tank.js';
import { wasmEngine, nativeParams, nativeValue, scratch } from '../../shared/wasm.js';
import { TUNING_KEEP } from '../../shared/tuning.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'bubbles', name: 'BubbleWasmEngine', groups: GROUPS, binary: () => new URL('../wasm/bubbles.wasm', import.meta.url).href };

// The C++ engine's messages (bubbles-engine.h, msg) into the page's: 'bubbles'
// (the releases since the last one, and how many bubbles ring) and 'wave' (the latest bubble's
// waveform, as it fills).
const EVF = 8, EV_MAX = 48, WAVE_N = 1024, HI = 16777216;
const WAVE_META = ['dt', 'R', 'fd', 'b', 'delta', 'dth', 'drad', 'dvis', 'kappa', 'd0', 'frameHi', 'frameLo', 'p0', 'chi', 'm', 'vel', 'U'];
function views(m, e) {
  const s = (e.views ??= {
    ev: new Float64Array(EV_MAX * EVF), n: 0,
    msg: { type: 'bubbles', frame: 0, fs: e.fs, n: 0, ev: null, active: 0 },
    wave: { type: 'wave', key: 0, buf: new Float32Array(WAVE_N), count: 0, frame: 0, done: false },
  });
  const v = m.values;
  switch (m.type) {
    case 1: { // a release: key; offset in the block, R, fd, b, U, d0, vel
      if (s.n >= EV_MAX) return null;
      const k = s.n++ * EVF;
      s.ev[k] = m.key;
      for (let i = 0; i < 7; i++) s.ev[k + 1 + i] = v[i];
      return null;
    }
    case 2: { // the block's end: frame, the block's length, bubbles ringing
      const frame = v[0] * HI + v[1], start = frame - v[2];
      for (let i = 0; i < s.n; i++) s.ev[i * EVF + 1] += start;
      Object.assign(s.msg, { frame, n: s.n, ev: s.ev, active: v[3] });
      s.n = 0;
      return s.msg;
    }
    case 3: { // a new waveform
      const w = s.wave;
      WAVE_META.forEach((k, i) => { w[k] = v[i]; });
      w.key = m.key; w.frame = w.frameHi * HI + w.frameLo; w.count = 0; w.done = false;
      return null;
    }
    case 4: s.wave.buf.set(v.subarray(1), v[0]); return null; // its samples
    case 5: s.wave.count = v[0]; s.wave.done = v[1] > 0; return s.wave; // shown
    default: return null;
  }
}

const Base = wasmEngine(BUILD, { messages: views });

// The engine, with the tests' hooks: new BubbleWasmEngine(fs, seed, { pool, soft }),
// e.log (set it to [] to record each release), e.pool and e.nozzles (their state, read back).
export class BubbleWasmEngine extends Base {
  constructor(fs, seed, { pool, soft } = {}) {
    super(fs);
    const x = Base.exports;
    this.e = x.forte_engine(this.h);
    if (seed !== undefined || pool !== undefined || soft !== undefined) {
      x.bubbles_configure(this.e, (seed ?? 0x5eed) >>> 0, pool ?? 192, Math.min(soft ?? 160, 0x7fffffff));
    }
  }
  set log(on) { this.logging = !!on; Base.exports.bubbles_log(this.e, on ? 1 : 0); }
  get log() {
    if (!this.logging) return null;
    const x = Base.exports, s = scratch(x), out = s.f64(5);
    return Array.from({ length: x.bubbles_log_count(this.e) }, (_, i) => {
      x.bubbles_log_entry(this.e, i, s.at);
      return { key: out[0], frame: out[1], R: out[2], vel: out[3], first: out[4] > 0 };
    });
  }
  get pool() {
    const x = Base.exports, s = scratch(x), out = s.f64(4);
    return Array.from({ length: x.bubbles_pool_size(this.e) }, (_, i) => {
      x.bubbles_pool_bubble(this.e, i, s.at);
      return { on: out[0] > 0, fadeStep: out[1], age: out[2], fade: out[3] };
    });
  }
  get nozzles() {
    const x = Base.exports;
    return Array.from({ length: KEY_HI - KEY_LO + 1 }, (_, i) => ({ key: KEY_LO + i, held: x.bubbles_nozzle_held(this.e, i) > 0 }));
  }
}
export const ready = () => BubbleWasmEngine.ready();

// The model (bubbles-model.cpp), computed by the WebAssembly: ambient(P), the liquid pressure at the
// nozzles (Pa); nozzleEnv(P, env), the conditions there { liq, gas, d, p0, pv }; acoustics(R, env, out),
// one bubble's ring (the fields of ACOUSTICS; liq and gas entries of GASES and LIQUIDS, or of the
// tests' own); glide(R, env, t, pTank), its ring as it rises; keyRadius(key, P), the radius a key's
// nozzle releases; riseSpeed(R, liq) and riseDistance(t, U); fastestRate(R, liq), the most bubbles
// of radius R a second one nozzle can release;
// peakPressure(liq, velocity), the kick's pressure at the reference distance; snapGain(f, tau).
const ACOUSTICS = ['omega0', 'b', 'omegaD', 'f0', 'fd', 'delta', 'dvis', 'dth', 'drad', 'kappa', 'phiRe', 'phiIm', 'chi', 'D', 'pb', 'm', 'radFactor', 'R', 'pg'];
export async function wasmModel() {
  const x = await ready(), s = scratch(x), params = nativeParams(BUILD), at = 8 * params.length;
  const gasAt = (g) => Object.values(GASES).indexOf(g), liquidAt = (l) => Object.values(LIQUIDS).indexOf(l);
  const gas = (g) => Math.max(0, gasAt(g)), liquid = (l) => Math.max(0, liquidAt(l));
  const setP = (P) => { s.f64(params.length).set(params.map((p) => nativeValue(p, P[p.id]))); return s.at; };
  let radiiFor = '', radii = null; // every key's radius, for the conditions they were computed for
  const model = {
    ambient: (P) => x.bubbles_ambient(setP(P)),
    nozzleEnv(P, env = {}) {
      env.liq = liquidOf(P); env.gas = gasOf(P); env.d = P.depth; env.p0 = model.ambient(P); env.pv = P.vapour ? env.liq.pv : 0; env.phiFixed = null;
      return env;
    },
    acoustics(R, env, out = {}) {
      if (liquidAt(env.liq) >= 0 && gasAt(env.gas) >= 0) x.bubbles_acoustics(R, env.p0, env.d, liquid(env.liq), gas(env.gas), env.pv || 0, s.at);
      else { // a liquid or a gas of the caller's own (the tests')
        const { rho, mu, sigma, c } = env.liq, { gamma, M, K, cp } = env.gas;
        s.f64(8, 8 * ACOUSTICS.length).set([rho, mu, sigma, c, gamma, M, K, cp]);
        x.bubbles_acoustics_custom(R, env.p0, env.d, env.pv || 0, s.at + 8 * ACOUSTICS.length, s.at);
      }
      const a = s.f64(ACOUSTICS.length);
      ACOUSTICS.forEach((k, i) => { out[k] = a[i]; });
      return out;
    },
    keyRadius(key, P) {
      const id = [P.depth, P.pressure, P.gas, P.liquid, !!P.keepInTune, !!P.vapour, ...TUNING_KEEP.map((k) => P[k])].join(); // (each nozzle is cut for its key's tuned note)
      if (id !== radiiFor) {
        x.bubbles_key_radii(setP(P), s.at + at);
        radii = s.f64(KEY_HI - KEY_LO + 1, at).slice(); radiiFor = id;
      }
      return radii[Math.min(KEY_HI, Math.max(KEY_LO, key)) - KEY_LO];
    },
    // the glide, as the engine rings it: a bubble of radius R released under env (liq and gas
    // entries of GASES and LIQUIDS), at each of the times t (s) with the air above the liquid at
    // pTank (Pa; a number, or one per time); fd (Hz) and b (s⁻¹) at each
    glide(R, env, t, pTank) {
      const n = t.length, pT = typeof pTank === 'number' ? t.map(() => pTank) : pTank;
      s.f64(n).set(t); s.f64(n, 8 * n).set(pT);
      x.bubbles_glide(R, env.p0, env.d, liquid(env.liq), gas(env.gas), env.pv || 0, n, s.at, s.at + 8 * n, s.at + 16 * n);
      const o = s.f64(2 * n, 16 * n);
      return { fd: o.slice(0, n), b: o.slice(n) };
    },
    riseSpeed: (R, liq) => x.bubbles_rise_speed(R, liquid(liq)),
    riseDistance: (t, U) => x.bubbles_rise_distance(t, U),
    fastestRate: (R, liq) => x.bubbles_fastest_rate(R, liquid(liq)),
    peakPressure: (liq, velocity) => x.bubbles_peak_pressure(liquid(liq), velocity),
    snapGain: (f, tau) => x.bubbles_snap_gain(f, tau),
  };
  return model;
}

globalThis.BubbleWasmEngine = BubbleWasmEngine;
