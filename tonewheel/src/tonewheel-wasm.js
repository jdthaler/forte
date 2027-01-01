// tonewheel-wasm.js — the engine and model, built as WebAssembly from the physics in C++
// (native/instruments/tonewheel): OrganWasmEngine, with the engine contract, and the model's functions
// for the views and the tests.

import { GROUPS, DEFAULTS, CONSOLE } from './tonewheel-params.js';
import { DRAWBARS } from './tonewheels.js';
import { wasmEngine, scratch } from '../../shared/wasm.js';
import { tuningRatio } from '../../shared/tuning.js';

// (the descriptor's wasm field names it; this module also runs in the AudioWorklet, which has no URL)
const BUILD = { id: 'tonewheel', name: 'OrganWasmEngine', groups: GROUPS, console: CONSOLE, binary: () => new URL('../wasm/tonewheel.wasm', import.meta.url).href };

// The C++ engine's messages (tonewheel-engine.h, msg) for the page: its state for the views, every
// 768 samples, and the reset after a blow-up.
const STATE = ['shaft', 'hornAng', 'hornHz', 'drumAng', 'drumHz', 'scanPos', 'lcN', 'percEnv'];
function messages(m) {
  if (m.type === 1) return { type: 'state', ...Object.fromEntries(STATE.map((k, i) => [k, m.values[i]])) };
  if (m.type === 2) return { type: 'error', message: 'numerical instability — signal path reset' };
  return null;
}

const Base = wasmEngine(BUILD, { messages });

// The engine, with the fields the tests read: p (the parameters it was given, over its
// defaults), hornHz and drumHz (which a test may set), percEnv, peak, keys and keyArr.
const HOOK = ['hornHz', 'drumHz', 'percEnv', 'peak', 'keyArr', 'keys', 'speed', 'hornAng', 'drumAng', 'scanPos'];
export class OrganWasmEngine extends Base {
  constructor(fs) {
    super(fs);
    this.e = Base.exports.forte_engine(this.h);
    this.p = { ...DEFAULTS, drawbars: [...DEFAULTS.drawbars] };
  }
  setParams(P) {
    Object.assign(this.p, P);
    if (P.drawbars) this.p.drawbars = [...P.drawbars];
    super.setParams(P);
  }
  // velocity 0..1 (the computer keys play 100)
  noteOn(key, velocity = 100 / 127) { super.noteOn(key, velocity); }
  state() {
    const x = Base.exports, s = scratch(x);
    x.tonewheel_state(this.e, s.at);
    return s.f64(HOOK.length);
  }
  get hornHz() { return this.state()[0]; }
  set hornHz(v) { Base.exports.tonewheel_set_rotors(this.e, v, this.drumHz); }
  get drumHz() { return this.state()[1]; }
  set drumHz(v) { Base.exports.tonewheel_set_rotors(this.e, this.hornHz, v); }
  get percEnv() { return this.state()[2]; }
  get peak() { return this.state()[3]; }
  get keyArr() { return { length: this.state()[4] }; }
  get keys() { return { size: this.state()[5] }; }
  get speed() { return this.state()[6]; }
}
export const ready = () => OrganWasmEngine.ready();

// The model (tonewheel-model.h), computed by the WebAssembly: gearFreq(w), etFreq(w) and centsOff(w), a
// wheel's frequency on its gears, in equal temperament and between them; wheelSpec(w) { pc, octave,
// teeth, gear }; keyWheel(key, d) and percWheel(key, third), the wheel a drawbar or the percussion
// taps; drawbarGain(n); keyAnalysis(key, P), the nine tones a key sounds against the harmonic
// series, with their levels (in the keyboard's tuning, P's pitch and temperament); wheelLevelDb(w), wireOhms(key, d), filterGain(w, ratio, drift) and
// pickupHarmonics(w, relief) { h2, h3 }, the generator and its wiring; scannerTap(setting, plate, sections), the section of the delay line that the scanner hears on
// setting 1–3 with its rotor at plate 0…8; leslieGeometry(p) { wall, micDist }, the cabinet's rear wall and the microphones' distance.
export async function wasmModel() {
  const x = await ready(), s = scratch(x);
  const TUNING = { gears: 0, et: 1, harmonic: 2 }, LEVELS = { b3: 0, flat: 1 };
  return {
    gearFreq: (w) => x.tonewheel_gear_freq(w),
    etFreq: (w) => x.tonewheel_et_freq(w),
    centsOff: (w) => x.tonewheel_cents_off(w),
    keyWheel: (key, d) => x.tonewheel_key_wheel(key, d),
    percWheel: (key, third) => x.tonewheel_perc_wheel(key, third ? 1 : 0),
    drawbarGain: (n) => x.tonewheel_drawbar_gain(n),
    wheelSpec(w) {
      x.tonewheel_wheel_spec(w, s.at);
      const [pc, octave, teeth, driving, driven] = s.f64(5);
      return { w, pc, octave, teeth, gear: [driving, driven] };
    },
    keyAnalysis(key, P) {
      s.f64(12, 54 * 8).set(Array.from({ length: 12 }, (_, pc) => tuningRatio(P, 60 + pc))); // the keyboard's tuning, C first
      x.tonewheel_key_analysis(key, TUNING[P.tuning] ?? 0, LEVELS[P.levels] ?? 0, P.mains, s.at + 54 * 8, s.at);
      const a = s.f64(54);
      return DRAWBARS.map(({ name }, d) => ({ d, name, w: a[6 * d], actual: a[6 * d + 1], ideal: a[6 * d + 2], cents: a[6 * d + 3], folded: a[6 * d + 4] > 0, db: a[6 * d + 5] }));
    },
    wheelLevelDb: (w) => x.tonewheel_wheel_level_db(w),
    wireOhms: (key, d) => x.tonewheel_wire_ohms(key, d),
    filterGain: (w, ratio, drift = 0) => x.tonewheel_filter_gain(w, ratio, drift),
    pickupHarmonics(w, relief) {
      x.tonewheel_pickup_harmonics(w, relief, s.at);
      const [h2, h3] = s.f64(2);
      return { h2, h3 };
    },
    scannerTap: (setting, plate, sections) => x.tonewheel_scanner_tap(setting, plate, sections),
    leslieGeometry(p) {
      x.tonewheel_leslie_geometry(p.hornRadius, p.micDist, s.at);
      const [wall, micDist] = s.f64(2);
      return { wall, micDist };
    },
  };
}

globalThis.OrganWasmEngine = OrganWasmEngine;
