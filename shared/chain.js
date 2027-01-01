// chain.js — the output chain after the engine, built from an instrument's `chain`
// (in its descriptor, <slug>/src/<slug>-instrument.js). Every page uses it; the native
// plugins rebuild the same chain in C++.
//
//   node → hush → [tone low-pass] → [body: dry + soundboard convolution] → master (+ room) → limiter → pedal → hush → out
//   (pedal: the volume and expression pedals, CC7 and CC11, shared/midi.js pedalGain; hush: silence(), for Panic)
//
// chain = {
//   volume: id,            master gain = P[volume] × the registry's trim
//   room?: id,             room reverb at roomGain × P[room]
//   venue?: id,            the space the room is: P[venue] one of shared/impulses.js VENUES (VENUE, the
//                          parameter); without it, or at 'room', roomIR roomSeconds long
//   roomSeconds?: 2.0, roomGain?: 0.6,
//   tone?: id,             low-pass at P[tone] Hz, Q 0.6 (dB, as Web Audio reads it)
//   body?: { param, seconds, dry, wet },   a soundboard or body (shared/impulses.js soundboardIR):
//                          dry signal × (1 − dry·P[param]) + convolved × wet·P[param]
//   limiter?: { threshold?, knee?, ratio?, attack?, release? },   overrides of LIMITER
// }

import { soundboardIR, venueIR, venueGain, venueOf, VENUES } from './impulses.js';
import { onPedalGain } from './midi.js';
/** @import { Param } from './types.js' */

export const LIMITER = { threshold: -3, knee: 3, ratio: 12, attack: 0.002, release: 0.15 };
export const ROOM = { seconds: 2.0, gain: 0.6 };
export const TONE_Q = 0.6;

// The venue parameter, for an instrument's Output group beside `room` (and in its `keep`). kind
// 'mix': the older pages apply the chain, not the engine, when it changes.
/** @type {Param} */
export const VENUE = {
  id: 'venue', label: 'Venue', type: 'select', kind: 'mix', def: 'room', options: VENUES.map((v) => [v.id, v.name]),
  hint: 'The space the room reverb is. Room is Forte’s original room; the studio and the halls are built from their physics: image sources for the early reflections, then a tail that dies away in each octave in the time the room’s size, walls and air give it (Eyring).',
};

// The room's and the volume's own parameters, the same on every instrument but for where they start
// (`more`: what an instrument says otherwise, e.g. its label).
/** @type {(def: number, more?: Partial<Param>) => Param} */
export const roomParam = (def, more) => ({ id: 'room', label: 'Room', min: 0, max: 1, def, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`, ...more });
/** @type {(def: number, more?: Partial<Param>) => Param} */
export const volumeParam = (def, more) => ({
  id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB`, ...more,
});

// The gains the chain sets from the parameters (what `apply` ramps to).
export function chainGains(chain, P, trim = 1) {
  const g = { master: chain.volume ? P[chain.volume] * trim : 1 };
  if (chain.room) g.room = (chain.roomGain ?? ROOM.gain) * P[chain.room];
  if (chain.tone) g.tone = P[chain.tone];
  if (chain.body) { const x = P[chain.body.param]; g.dry = 1 - chain.body.dry * x; g.body = chain.body.wet * x; }
  return g;
}

// The limiter: shared/limiter.js in the 'forte-limiter' processor that shared/worklet.js
// registers (the page adds that module before building the chain). Web Audio's
// DynamicsCompressorNode, the fallback, delays everything 6 ms to look ahead.
export function createLimiter(ctx, L) {
  try {
    return new AudioWorkletNode(ctx, 'forte-limiter', {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
      channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
      processorOptions: L,
    });
  } catch {
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = L.threshold; c.knee.value = L.knee; c.ratio.value = L.ratio;
    c.attack.value = L.attack; c.release.value = L.release;
    return c;
  }
}

// Several instruments on one context (the Combinations page, stashed: docs/ROADMAP.md) go out
// through one more limiter, at −1 dB with no makeup gain, which only catches what they add up to.
export const SUM_LIMITER = { ...LIMITER, threshold: -1, knee: 0, ratio: 20, attack: 0.001, release: 0.1, makeup: false };

// Whether a page's sound still rings: its analyser hears more than −60 dBFS while its context runs.
// A reload into a new release (shared/boot.js) waits for it, so it never cuts a note short.
export function ringing(ctx, analyser) {
  if (!ctx || ctx.state !== 'running' || typeof analyser?.getFloatTimeDomainData !== 'function') return false;
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  for (const x of buf) if (Math.abs(x) > 1e-3) return true;
  return false;
}

// Build the chain on `ctx` after `node`. Returns the nodes, `tap` (the signal before the
// body and room, for an analyser), apply(P, trim), which ramps the gains (20 ms), silence(on), which
// fades everything out, what needs no key (a drone, a hiss) and the room's tail with it, or lets it
// sound again, and dispose(), which takes it off the speakers.
export function createChain(ctx, node, chain, destination = ctx.destination) {
  // shut at both ends: at the first nothing more goes into the views and the room, at the last its tail stops
  const hush = [ctx.createGain(), ctx.createGain()];
  let tap = node.connect(hush[0]), tone = null;
  if (chain.tone) { tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = TONE_Q; tap.connect(tone); tap = tone; }
  let bus = tap, dry = null, bodyGain = null;
  if (chain.body) {
    const body = ctx.createConvolver();
    body.buffer = soundboardIR(ctx, chain.body.seconds);
    dry = ctx.createGain(); bodyGain = ctx.createGain(); bus = ctx.createGain();
    tap.connect(dry).connect(bus);
    tap.connect(body).connect(bodyGain).connect(bus);
  }
  const master = ctx.createGain(), limiter = createLimiter(ctx, { ...LIMITER, ...chain.limiter });
  bus.connect(master);
  let roomGain = null;
  /** @type {(id: string | null) => void} */
  let useVenue = () => {};
  if (chain.room) {
    // Each venue's response is built once, the first time it is chosen. A new choice gets its own
    // convolver; the one it replaces stops hearing the bus and rings out its tail, then goes.
    roomGain = ctx.createGain(); roomGain.connect(master);
    const buffers = new Map();
    let playing = null, current = null;
    useVenue = (id) => {
      id = venueOf(id).id;
      if (id === current) return;
      current = id;
      if (!buffers.has(id)) buffers.set(id, venueIR(ctx, id, chain.roomSeconds ?? ROOM.seconds));
      const buffer = buffers.get(id), conv = ctx.createConvolver(), gain = ctx.createGain();
      conv.buffer = buffer;
      gain.gain.value = venueGain(id, buffer.length, ctx.sampleRate);
      bus.connect(conv).connect(gain).connect(roomGain);
      if (playing) {
        const was = playing;
        bus.disconnect(was.conv);
        setTimeout(() => was.gain.disconnect(), 1000 * was.conv.buffer.duration + 500);
      }
      playing = { conv, gain };
    };
    if (!chain.venue) useVenue(null); // else the first apply picks it
  }
  // the volume and expression pedals last, as a volume pedal after an amplifier: they turn the
  // whole sound down, the room's tail with it, and never push the limiter
  const pedal = ctx.createGain();
  master.connect(limiter).connect(pedal).connect(hush[1]).connect(destination);
  let first = true;
  const unpedal = onPedalGain((g) => {
    if (first) { pedal.gain.value = g; first = false; } else pedal.gain.setTargetAtTime(g, ctx.currentTime, 0.01);
  });
  const apply = (P, trim = 1) => {
    if (chain.venue) useVenue(P[chain.venue]);
    const t = ctx.currentTime, g = chainGains(chain, P, trim);
    if (tone) tone.frequency.setTargetAtTime(g.tone, t, 0.02);
    if (dry) { dry.gain.setTargetAtTime(g.dry, t, 0.02); bodyGain.gain.setTargetAtTime(g.body, t, 0.02); }
    if (roomGain) roomGain.gain.setTargetAtTime(g.room, t, 0.02);
    master.gain.setTargetAtTime(g.master, t, 0.02);
  };
  let silent = false;
  const silence = (on) => {
    if (on === silent) return;
    silent = on;
    const t = ctx.currentTime;
    for (const { gain } of hush) {
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(on ? 0 : 1, t, on ? 0.015 : 0.001); // gone in a tenth of a second; back before a note's attack is over
      if (on) gain.setValueAtTime(0, t + 0.2);
    }
  };
  const dispose = () => {
    unpedal();
    try { hush[1].disconnect(); } catch { /* already */ }
  };
  return { tap, tone, dry, bodyGain, master, roomGain, limiter, pedal, apply, silence, dispose };
}
