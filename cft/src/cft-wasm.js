// cft-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/cft): CftWasmEngine, with the engine contract, and the model's functions
// for the views and the tests.

import { GROUPS } from './cft-params.js';
import { wasmEngine, scratch } from '../../shared/wasm.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'cft', name: 'CftWasmEngine', groups: GROUPS, binary: () => new URL('../wasm/cft.wasm', import.meta.url).href };

export const THEORIES = ['circle', 'orbifold', 'tetrahedral', 'octahedral', 'icosahedral'];

// The C++ engine's messages (cft-engine.h) into the page's: 'frame', every ring ringing now: its
// key, its energy and temperature (in quanta of its lightest state), its radius, the frequency of
// its lightest line (Hz) and its theory. The engine sends a frame as several messages, each saying
// how many rings are still to come.
function views(m, at) {
  if (m.type !== 0) return null;
  const v = m.values, rings = (at.frame ??= []);
  for (let i = 0; i + 5 < v.length; i += 6) rings.push({ key: v[i], eps: v[i + 1], kT: v[i + 2], R: v[i + 3], f: v[i + 4], theory: THEORIES[v[i + 5]] });
  if (m.key > 0) return null;
  at.frame = null;
  return { type: 'frame', rings };
}

export const CftWasmEngine = wasmEngine(BUILD, { messages: views });
export const ready = () => CftWasmEngine.ready();

// A family's key (cft-model.h): a fixed line's index, or MOVING + (m << 16) + (n << 8) + N.
export const MOVING = 2 ** 28;
export const family = (key) => (key >= MOVING ? { m: (key - MOVING) >> 16, n: ((key - MOVING) >> 8) & 255, N: (key - MOVING) & 255 } : { line: key });

// The model, computed by the WebAssembly (cft-model.cpp), theories by name (THEORIES).
export async function wasmModel() {
  const x = await ready(), s = scratch(x);
  const T = (t) => Math.max(0, THEORIES.indexOf(t));
  // a call that writes up to `max` records of `width` numbers: into the scratch, or a buffer of its own when bigger
  const call = (width, max, fn) => {
    const bytes = 8 * width * max, own = bytes > s.size ? x.malloc(bytes) : 0, at = own || s.at;
    try {
      const n = fn(at);
      const a = new Float64Array(x.memory.buffer, at, width * n);
      return Array.from({ length: n }, (_, i) => a.subarray(width * i, width * (i + 1)));
    } finally { if (own) x.free(own); }
  };
  return {
    THEORIES,
    // the theory's distinct dimensions up to D: [{ delta, count }]
    spectrum: (t, R, D, max = 4000) => call(2, max, (at) => x.cft_spectrum(T(t), R, D, at, max)).map(([delta, count]) => ({ delta, count })),
    // its states with h and h̄ apart: [{ h, hb, count }]
    states: (t, R, D, max = 20000) => call(3, max, (at) => x.cft_states(T(t), R, D, at, max)).map(([h, hb, count]) => ({ h, hb, count })),
    gap: (t, R) => x.cft_gap(T(t), R),       // from the spectrum
    gapOf: (t, R) => x.cft_gap_of(T(t), R),  // in closed form, as the engine has it
    // the torus partition function at τ = τ1 + iτ2
    partition: (t, R, tau1, tau2) => x.cft_partition(T(t), R, tau1, tau2),
    partitions: (k) => x.cft_partitions(k),
    partitions2: (N) => x.cft_partitions2(N),
    // the ring at β turning at Ω: { Z, mean: ⟨Δ⟩, slope: −∂⟨Δ⟩/∂β }
    ensemble(t, R, beta, omega = 0) {
      x.cft_ensemble(T(t), R, beta, omega, s.at);
      const [Z, mean, slope] = s.f64(3);
      return { Z, mean, slope };
    },
    solveBeta: (t, R, mean, omega = 0) => x.cft_solve_beta(T(t), R, mean, omega),
    // the lines as the engine lists them: fixed ones, and moving families at R: [{ key, m, n, d0, count }]
    fixedLines: (t, D, max = 4000) => call(5, max, (at) => x.cft_fixed_lines(T(t), D, at, max)).map(([key, m, n, d0, count]) => ({ key, m, n, d0, count })),
    fixedSpins: (t, D, max = 20000) => call(3, max, (at) => x.cft_fixed_spins(T(t), D, at, max)).map(([line, s, count]) => ({ line, s, count })),
    movingFamilies: (t, R, D, max = 4000) => call(5, max, (at) => x.cft_moving_families(T(t), R, D, at, max)).map(([key, m, n, d0, count]) => ({ key, m, n, d0, count })),
    // what a ring plays, as the engine does: { lines: [{ key, f, amp, cpsi, spsi }], kT, beta }
    ring({ theory = 'circle', R = 1, omega = 0, f = 261.63, eps = 1, fmax = 20000, K = 96, theta = 0 } = {}) {
      let kT = 0, beta = 0;
      const lines = call(5, K + 1, (at) => {
        const n = x.cft_ring_lines(T(theory), R, omega, f, eps, fmax, K, theta, at);
        const tail = new Float64Array(x.memory.buffer, at + 8 * 5 * K, 2);
        [kT, beta] = tail;
        return n;
      }).map(([key, fr, amp, cpsi, spsi]) => ({ key, f: fr, amp, cpsi, spsi }));
      return { lines, kT, beta };
    },
  };
}

globalThis.CftWasmEngine = CftWasmEngine;
