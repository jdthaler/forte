// cyclotron-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/cyclotron): CyclotronWasmEngine, with the engine contract, and the model's
// functions for the views and the tests.

import { GROUPS } from './cyclotron-params.js';
import { wasmEngine, nativeParams, nativeValue, scratch } from '../../shared/wasm.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'cyclotron', name: 'CyclotronWasmEngine', groups: GROUPS, binary: () => new URL('../wasm/cyclotron.wasm', import.meta.url).href };
export const CyclotronWasmEngine = wasmEngine(BUILD);
export const ready = () => CyclotronWasmEngine.ready();

// The model (cyclotron-model.cpp), computed by the WebAssembly.
export async function wasmModel() {
  const x = await ready(), s = scratch(x);
  const params = nativeParams(BUILD);
  const put = (P) => { s.f64(params.length).set(params.map((p) => nativeValue(p, P[p.id]))); return s.at; }; // a choice as its index, as the engine gets it
  const after = s.at + 8 * params.length, PAIRS = 1024;

  // A beam of its own, which goes the way the engine's do: the views', and the tests'.
  class Beam {
    constructor() { this.ptr = x.cyclotron_beam(); }
    inject(f, P, particles = 2048) { x.cyclotron_beam_inject(this.ptr, f, put(P), particles); return this; }
    // on by `seconds`, struck at velocity v, in steps of at most eps of a radian of its core's turning; how many
    run(v, P, seconds, eps = 0.35) { return x.cyclotron_beam_run(this.ptr, v, put(P), seconds, eps); }
    release(seconds) { x.cyclotron_beam_release(this.ptr, seconds); }
    // left and charge: shares; orbit, cx, cy, spreadX, spreadY: mm; spin: rad/s; time: s;
    // mid, broad: mm, how far out its particles go round, over the orbit (mean, rms)
    get state() {
      x.cyclotron_beam_state(this.ptr, after);
      const [left, orbit, cx, cy, spreadX, spreadY, spin, charge, time, mid, broad] = new Float64Array(x.memory.buffer, after, 11);
      return { left, orbit, cx, cy, spreadX, spreadY, spin, charge, time, mid, broad };
    }
    // x0, y0, x1, y1, …: each particle's place outward and forward of the reference orbit's, mm (NaN: lost). Valid until the next call.
    get particles() { return new Float32Array(x.memory.buffer, x.cyclotron_beam_particles(this.ptr), 2 * x.cyclotron_beam_count(this.ptr)); }
    // what the two cups hear in a turn: inner, outer, inner, …, the reference orbit's own moment first. Valid until the next call.
    pulse(P, f, { probe = P.probe, top = 17000 } = {}) { return new Float32Array(x.memory.buffer,
      x.cyclotron_beam_pulse(this.ptr, put(P), probe, f, top), 2 * PAIRS); }
    drop() { x.cyclotron_beam_drop(this.ptr); this.ptr = 0; }
  }
  return {
    Beam, PAIRS,
    firstOrbit: (f) => x.cyclotron_first_orbit(f),                          // mm
    chargeShare: (f, v, P) => x.cyclotron_charge_share(f, v, put(P)),       // of the most the machine could hold
    turnRate: (f, share) => x.cyclotron_turn_rate(f, share),                // rad/s: a round bunch of even density
  };
}

globalThis.CyclotronWasmEngine = CyclotronWasmEngine;
