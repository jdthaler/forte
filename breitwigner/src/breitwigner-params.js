// breitwigner-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// A width over a mass, Γ/M: per cent, or parts per million below a thousandth (three figures)
const figures = (x) => (x < 9.995 ? x.toFixed(2) : x < 99.95 ? x.toFixed(1) : x.toFixed(0));
export const share = (v) => (v >= 0.0009995 ? `${figures(v * 100)} %` : `${figures(v * 1e6)} ppm`);
const hz = (v) => `${figures(v)} Hz`;

// Real resonances, by their width over their mass (Particle Data Group, Review of Particle
// Physics 2026: the README's table has the masses and widths).
export const PARTICLES = {
  rho: 147.4 / 775.26,          // ρ(770)
  delta: 117 / 1232,            // Δ(1232)
  Z: 2.4955 / 91.1879,          // Z boson
  omega: 8.68 / 782.66,         // ω(782)
  phi: 4.249 / 1019.460,        // φ(1020)
  etaprime: 0.188 / 957.78,     // η′(958)
  higgs: 3.0e-3 / 125.13,       // Higgs boson (its width as measured so far: 3.0 +1.5 −0.7 MeV)
  jpsi: 92.6e-6 / 3.0969,       // J/ψ(1S)
  psi2S: 293e-6 / 3.686097,     // ψ(2S), the same quarks in the next state up
  upsilon: 54.02e-6 / 9.4604,   // Υ(1S)
};

export const GROUPS = [
  {
    title: 'Resonance',
    params: [
      { id: 'width', label: 'Width Γ/M', perform: true, min: 1e-6, max: 1, def: 0.00417, log: true, fmt: share, hint: 'The line’s full width at half its height, over the mass. Width times lifetime is ħ, so a wider line is a shorter note: τ = ħ/Γ, or 1/2πΓ with Γ in hertz. Narrow, a pure tone that rings on; wide, a thud with hardly a pitch, and much quieter, as it is over so soon.' },
      { id: 'power', label: 'Width grows as Mⁿ', min: 0, max: 5, def: 1, step: 0.05, fmt: (v) => `Γ ∝ M^${v.toFixed(2)}`, hint: 'How the width changes from key to key, about A4. At 1 every key has the same Γ/M and rings as many cycles; at 0 every key lives as long; at 3 or 5 (Sargent’s rule for weak decays) the heavy treble dies far sooner than the bass.' },
      { id: 'formation', label: 'Formation time', perform: true, min: 0, max: 1, def: 0, step: 0.001, fmt: (v) => `${(v * 1000).toFixed(0)} ms`, hint: 'How long a held key’s source feeds its state. At 0 the state is made at once, struck; longer, the note swells for that long, or until the key comes up, then decays as before. A state that lives shorter than this holds a steady tone while formation balances decay. Never a click.' },
      { id: 'heavier', label: 'Heavier state ψ(2S)', type: 'checkbox', def: false, hint: 'A strike also makes the note’s heavier state, as far above it as charmonium’s ψ(2S) is above the J/ψ: a second tone 301 cents up, a minor third, 5 dB softer and dying about three times as fast, so a key rings like a small bell. A long Formation time or a press is a source tuned to the note, and hardly makes it.' },
    ],
  },
  {
    title: 'Decay and production',
    params: [
      { id: 'release', label: 'Key-up channel Γ₂', perform: true, min: 0.05, max: 500, def: 6, log: true, fmt: hz, hint: 'Letting a key go opens a second way to decay, this wide on every key (the pedal keeps it shut). Partial widths add, so the note dies sooner and its line widens: 6 Hz ends a note in about a third of a second.' },
      { id: 'press', label: 'Press production', min: 0.1, max: 3, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} ×`, hint: 'A firm press into a held key (aftertouch) keeps making its state, as a beam at its energy would: at full pressure it builds to this many times the amplitude a key struck at full velocity makes, however hard this one was struck, and holds there while pressed (a lighter press, lower). It swells at the line’s own rate, so a narrow line slowly. A note that has died away comes back, as long as its key is still down.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How loud the note is: the amplitude its state is made with. Its tone and how fast it dies stay the same.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', perform: true, min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

const of = (x) => Number(x.toPrecision(3));

export const PRESETS = [
  ...under('Particles', [
    { name: 'φ meson: 0.42 % wide, a soft mallet', p: {} },
    { name: 'ρ meson: 19 % wide, a thud with hardly a pitch', p: { width: of(PARTICLES.rho) } },
    { name: 'Δ(1232): 9.5 %, a tap', p: { width: of(PARTICLES.delta) } },
    { name: 'K*(892): 5.3 %, a woodblock', p: { width: 0.0528 } },
    { name: 'Z boson: 2.7 %, a knock on wood', p: { width: of(PARTICLES.Z) } },
    { name: 'Top quark: 0.8 %, a marimba bar', p: { width: 0.0082 } },
    { name: 'Υ(4S): 0.19 %, a B factory’s ringing bar', p: { width: 0.00194 } },
    { name: 'η′ meson: 196 ppm, a bar that rings for seconds', p: { width: of(PARTICLES.etaprime) } },
    { name: 'J/ψ: 30 ppm, a needle that rings for minutes', p: { width: of(PARTICLES.jpsi) } },
    { name: 'J/ψ with ψ(2S): a small bell, a minor third apart', p: { width: of(PARTICLES.jpsi), heavier: true } },
    { name: 'Higgs boson: 24 ppm, swelling in', p: { width: 2.4e-5, formation: 0.6 } },
    { name: 'Υ(1S), 5.7 ppm: two strikes add or cancel', p: { width: 5.71e-6, release: 0.4 } },
  ]),
  ...under('Nuclei and atoms', [
    { name: 'Cadmium-113 and a neutron: a soft organ thump', p: { width: 0.63, formation: 0.4 } },
    { name: 'Helium with both electrons raised: a bell', p: { width: 0.00062 } },
    { name: 'An atom’s light, Γ ∝ f³: the treble goes first', p: { width: 0.001, power: 3 } },
  ]),
  ...under('Voices to play', [
    { name: 'Sine vibraphone: rings, and stops with the key', p: { width: 0.001, release: 1.5 } },
    { name: 'Undamped harp: the key only plucks', p: { width: 0.0015, release: 0.05 } },
    { name: 'Round sine bass, the same length on every key', p: { width: 0.004, power: 0, formation: 0.012, release: 60 } },
    { name: 'Pad: seven tenths of a second to form', p: { width: 0.0008, formation: 0.7, release: 0.6 } },
    { name: 'Soft tubes: a breath, then a long ring', p: { width: 0.0002, formation: 0.12, release: 0.15 } },
    { name: 'Bowed: swells while held, then sighs', p: { width: 0.003, power: 0, formation: 0.18, release: 3 } },
    { name: 'Backwards tape: swells, then snaps shut', p: { width: 0.0005, formation: 1, release: 500 } },
    { name: 'Quarter-second gate: hold for a dotted groove', p: { width: 0.15, formation: 0.25, release: 500 } },
    { name: 'Bass under, wood blocks over', p: { width: 0.04, power: 3.5, release: 8 } },
    { name: 'Kick to tick: a drum kit of one sine', p: { width: 0.06, power: 0, release: 40 } },
  ]),
  ...under('Fed while held', [
    { name: 'Formed slowly: the η′ swells for 0.3 s, then rings', p: { width: of(PARTICLES.etaprime), formation: 0.3 } },
    { name: 'A ρ fed while held: a steady tone', p: { width: of(PARTICLES.rho), formation: 1 } },
    { name: 'Fed for a second: a flute that speaks slowly', p: { width: 0.011, formation: 1, release: 4 } },
    { name: '100 ppm, fed for most of a second: a rubbed glass', p: { width: 0.0001, formation: 0.9, release: 0.8 } },
    { name: 'The Z fed for 80 ms: a soft, clear thump', p: { width: 0.0274, formation: 0.08 } },
    { name: 'Fed for an eighth of a second: a soft blip', p: { width: 0.02, formation: 0.12, power: 0 } },
  ]),
  ...under('How the width runs', [
    { name: 'Sargent’s rule, Γ ∝ M⁵: ringing bass, ticking top', p: { width: 0.002, power: 5 } },
    { name: 'One lifetime for every key: Γ the same in hertz', p: { width: 0.002, power: 0 } },
    { name: 'Γ ∝ M²: a mallet keyboard’s balance', p: { width: 0.0025, power: 2, release: 2 } },
    { name: '8 ms on every key: a thud below, a pitch above', p: { width: 0.045, power: 0 } },
  ]),
];
