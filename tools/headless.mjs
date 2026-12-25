// headless.mjs — play an instrument in Node from its descriptor
// (<slug>/src/<slug>-instrument.js), as its page does: the parameters, the Space mode and the
// mod wheel, through its engine (tools/engine.mjs: the C++ built as WebAssembly), and then its
// output chain.

import { existsSync } from 'node:fs';
import { loadEngine } from './engine.mjs';
import { convolve, FS_SHIM, webAudioIR } from './audio-util.mjs';
import { soundboardIR, venueIR, venueGain } from '../shared/impulses.js';
import { chainGains, ROOM, TONE_Q } from '../shared/chain.js';
import { wheelValue, slideValue, controllersOf, controlled } from '../shared/midi.js';
import { bendRatio } from '../shared/mpe.js';
import { byId } from '../shared/registry.js';
import { slideOf } from '../shared/expression.js';

const R = new URL('../', import.meta.url);

// Where an instrument lives: <slug>/, or docs/template/ for the template.
export const instrumentDir = (slug) => (slug === 'template' ? 'docs/template' : slug);

export async function loadInstrument(slug) {
  const url = new URL(`${instrumentDir(slug)}/src/${slug}-instrument.js`, R);
  if (!existsSync(url)) throw new Error(`${slug}: no ${instrumentDir(slug)}/src/${slug}-instrument.js`);
  const { INSTRUMENT } = await import(url);
  await INSTRUMENT.load?.();
  return INSTRUMENT;
}

export const paramsOf = (I) => I.groups.flatMap((g) => g.params);
// (with a console's state, which the page keeps in P beside the groups: the organ's drawbars)
export const defaultsOf = (I) => ({ ...Object.fromEntries(paramsOf(I).map((p) => [p.id, p.def])), ...structuredClone(I.console?.defaults ?? {}) });

// Parameters after choosing preset i from P (the shell's rule: defaults, then the kept
// parameters, then the preset's own values).
export function withPreset(I, i, P = defaultsOf(I)) {
  const keep = Object.fromEntries((I.keep || []).map((k) => [k, P[k]]));
  return { ...defaultsOf(I), ...keep, ...I.presets[i].p };
}

// One instrument, played block by block (128 samples, like the AudioWorklet).
export class Player {
  // quality: the device's Quality ('high', 'medium', 'low'; shared/quality.js), High unless given;
  // oneWay: the player's One-way slide ('both' or 'up'; shared/midi.js oneWaySlide), Both ways unless given
  constructor(I, Engine, fs, P = defaultsOf(I), { quality, oneWay = 'both' } = {}) {
    this.I = I; this.fs = fs; this.engine = new Engine(fs); this.oneWay = oneWay;
    if (quality) this.engine.setQuality(quality);
    this.sustained = false; this.latched = new Set();
    this.setParams(P);
    if (I.space === 'sustain') this.engine.setSustain?.(false);
  }
  // the engine takes all the parameters and computes its own per-note data
  setParams(P) { this.P = { ...P }; this.engine.setParams({ ...this.P }); }
  set(id, v) { this.setParams({ ...this.P, [id]: v }); }
  noteOn(key, vel) {
    const [lo, hi] = this.I.range || [36, 96];
    if (key < lo || key > hi) return;
    this.latched.delete(key);
    this.engine.noteOn(key, vel);
  }
  noteOff(key, vel) {
    if (this.I.space === 'hold' && this.sustained) { this.latched.add(key); return; }
    this.engine.noteOff(key, vel);
  }
  // Space (true, false) or CC64 (0 … 1, where it stands): the damper ('sustain') or the latch ('hold')
  pedal(at) {
    this.sustained = at >= 0.5;
    if (this.I.space === 'sustain') this.engine.setSustain?.(at);
    if (this.I.space === 'hold' && !this.sustained) { for (const k of this.latched) this.engine.noteOff(k); this.latched.clear(); }
  }
  // CC1, 0..127: rest = the parameter's default, full = its maximum (or the descriptor's max)
  modWheel(v) {
    if (!this.I.modWheel) return;
    const mw = typeof this.I.modWheel === 'string' ? { param: this.I.modWheel } : this.I.modWheel;
    const p = paramsOf(this.I).find((q) => q.id === mw.param);
    this.set(p.id, wheelValue(p, v, mw.max ?? p.max));
  }
  // another controller (the descriptor's controllers and faders, shared/midi.js controlled): a
  // parameter across its range, or a switch between two of its values. A console's parameter (the
  // organ's drawbars) goes through the console's own state.
  cc(n, v) {
    const C = this.I.console, params = [...paramsOf(this.I), ...(C?.groups.flatMap((g) => g.params) ?? [])];
    const set = controlled(controllersOf(this.I), params, { ...this.P, ...C?.get(this.P) }, n, v, (this.ccs ??= {}));
    if (!set) return;
    if (C && !paramsOf(this.I).some((p) => p.id === set[0])) this.setParams({ ...this.P, ...C.put({ ...C.get(this.P), [set[0]]: set[1] }, this.P) });
    else this.set(...set);
  }
  pressure(value, key = null, own = false) { this.engine.handle?.({ type: 'pressure', value, key, ...(own ? { own } : {}) }); }
  bend(value) { this.engine.handle?.({ type: 'bend', value }); }
  // one note's own (MPE, as shared/shell.js sends it): its bend in semitones along the tuning, and
  // its slide −1..1 (down or up the key from where it landed; NaN: none) on what its slide moves
  noteBend(key, semitones) { this.engine.handle?.({ type: 'noteBend', key, value: bendRatio(this.P, key, semitones) }); }
  slide(key, s) { // as the page's (shared/midi.js pageMpe): what the slide moves (shared/expression.js slideOf)
    const sl = slideOf(this.I);
    if (!sl) return;
    const p = paramsOf(this.I).find((q) => q.id === sl.param);
    this.engine.handle?.({ type: 'slide', key, value: Number.isNaN(s) ? NaN : slideValue(p, s, sl, this.oneWay) });
  }
  panic() { this.latched.clear(); this.sustained = false; this.engine.allNotesOff?.(); }

  // Play `events` for `seconds`: [t, 'on', key, vel] | [t, 'off', key] | [t, 'pedal', bool or 0..1] |
  // [t, 'wheel', 0..127] | [t, 'cc', n, 0..127] | [t, 'pressure', value, key?] | [t, 'notePressure', value, key]
  // (a note's own, as MPE sends it) | [t, 'bend', value] |
  // [t, 'noteBend', key, semitones] | [t, 'slide', key, −1..1] | [t, 'param', id, value] | [t, 'preset', i]
  render(seconds, events = []) {
    const n = Math.round(seconds * this.fs), L = new Float64Array(n), Rr = new Float64Array(n);
    const bl = 128, bL = new Float32Array(bl), bR = new Float32Array(bl);
    const ev = events.map(([t, ...a]) => ({ s: Math.round(t * this.fs), a })).sort((x, y) => x.s - y.s);
    let j = 0;
    for (let s = 0; s < n; s += bl) {
      while (j < ev.length && ev[j].s <= s) this.event(ev[j++].a);
      this.engine.process(bL, bR, bl);
      for (let i = 0; i < bl && s + i < n; i++) { L[s + i] = bL[i]; Rr[s + i] = bR[i]; }
    }
    return [L, Rr];
  }
  event([type, a, b]) {
    if (type === 'on') this.noteOn(a, b);
    else if (type === 'cc') this.cc(a, b);
    else if (type === 'off') this.noteOff(a, b);
    else if (type === 'pedal') this.pedal(a);
    else if (type === 'wheel') this.modWheel(a);
    else if (type === 'pressure') this.pressure(a, b ?? null);
    else if (type === 'notePressure') this.pressure(a, b, true); // a note's own (MPE)
    else if (type === 'bend') this.bend(a);
    else if (type === 'noteBend') this.noteBend(a, b);
    else if (type === 'slide') this.slide(a, b);
    else if (type === 'param') this.set(a, b);
    else if (type === 'preset') this.setParams(withPreset(this.I, a, this.P));
    else throw new Error(`unknown event ${type}`);
  }
}

export async function player(slug, fs = 48000, P, options) {
  const I = await loadInstrument(slug);
  return new Player(I, await loadEngine(I), fs, P, options);
}

// The output chain offline (shared/chain.js), without the limiter: tone low-pass, body,
// room, volume × the registry's trim. Gains are applied as constants.
export function applyChain(I, [L, Rr], P, fs, { room = true } = {}) {
  const ch = I.chain, g = chainGains(ch, P, 10 ** ((byId(I.id)?.trim ?? 0) / 20));
  let out = [L, Rr];
  if (ch.tone) out = out.map((x) => lowpass(x, g.tone, fs));
  if (ch.body) {
    const ir = webAudioIR(soundboardIR(FS_SHIM(fs), ch.body.seconds), fs);
    out = out.map((x, c) => { const w = convolve(x, ir[c]); return x.map((v, i) => g.dry * v + g.body * w[i]); });
  }
  if (ch.room && room) {
    const venue = ch.venue ? P[ch.venue] : 'room', buf = venueIR(FS_SHIM(fs), venue, ch.roomSeconds ?? ROOM.seconds);
    const ir = webAudioIR(buf, fs), k = venueGain(venue, buf.getChannelData(0).length, fs);
    out = out.map((x, c) => { const w = convolve(x, ir[c]); return x.map((v, i) => v + g.room * k * w[i]); });
  }
  return out.map((x) => x.map((v) => g.master * v));
}

// Web Audio's low-pass BiquadFilterNode (its Q is in dB)
export function lowpass(x, f, fs, Qdb = TONE_Q) {
  const w0 = (2 * Math.PI * f) / fs, Q = 10 ** (Qdb / 20), al = Math.sin(w0) / (2 * Q), c = Math.cos(w0), a0 = 1 + al;
  const b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
