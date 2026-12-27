// stars-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// The speed-up K: chosen so that the Sun itself is a key, G6 (1568 Hz), on the 1 M☉ track.
export const K0 = 510700;

const dB = (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB`;
const kfmt = (v) => `${(Math.round(v / 100) * 100).toLocaleString('en-US')}×`;
const spinFmt = (v) => (v === 0 ? 'none' : `${(25.4 / v).toFixed(v > 25.4 ? 2 : 1)} d (× ${v < 10 ? v.toFixed(1) : v.toFixed(0)} Sun)`);

export const GROUPS = [
  {
    title: 'Stars',
    params: [
      { id: 'family', label: 'Kind of star', type: 'select', def: 'track', options: [['track', 'Sun-like: an evolutionary track'], ['dscuti', 'δ Scuti: self-excited (κ-mechanism)']],
        hint: 'Sun-like stars are rung at random by their convection: a comb of modes that breathes. δ Scuti stars drive a few modes themselves; they grow, then hold steady.' },
      { id: 'mass', label: 'Mass of the track', min: 0.9, max: 1.8, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} M☉`, showIf: (P) => P.family === 'track',
        hint: 'The keyboard follows one star as it ages: dwarfs on the top keys, subgiants in the middle, red giants below. A heavier star’s comb is a little denser at the same pitch, and its dwarfs are hotter, with broader modes.' },
      { id: 'speedup', label: 'Speed-up K', min: 350000, max: 1000000, def: K0, log: true, fmt: kfmt,
        hint: 'How many times faster than life you hear the stars: μHz × K = Hz. A larger K puts an older, larger star on each key, whose modes stand a little further apart and beat faster.' },
    ],
  },
  {
    title: 'Rotation and view',
    params: [
      { id: 'spin', label: 'Rotation period', min: 0, max: 30, def: 1, step: 0.1, fmt: spinFmt,
        hint: 'Splits each mode into 2l + 1 components, m·Ω/2π apart: slow beats at the Sun’s 25.4-day rate (0.46 μHz), a chorus when fast. The mod wheel spins the star up.' },
      { id: 'coreRatio', label: 'Core spin (times the envelope’s)', min: 1, max: 30, def: 5, step: 0.5, fmt: (v) => `× ${v.toFixed(1)}`, showIf: (P) => P.family === 'track',
        hint: 'Red giants’ cores spin faster than their envelopes. The dipole modes trapped in the core split by half the core’s rate: 1.1 μHz at × 5 of the Sun’s rate, where Kepler’s red giants show about 0.3, and 0.9 at most.' },
      { id: 'incl', label: 'Inclination', min: 0, max: 90, def: 60, step: 1, fmt: (v) => `${v.toFixed(0)}°${v === 0 ? ' (pole-on)' : v === 90 ? ' (equator-on)' : ''}`,
        hint: 'The angle between the rotation axis and your line of sight. From over the pole each mode is one tone (m = 0). From over the equator it splits into tones that beat, faster the faster the star spins.' },
    ],
  },
  {
    title: 'Convection',
    params: [
      { id: 'driving', label: 'Convective driving', perform: true, min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'off: only the flare' : dB(v)),
        hint: 'How hard the turbulence near the surface kicks the modes (their heights). The modes answer over their own lifetimes; at zero only the flare rings them.' },
      { id: 'flare', label: 'Flare kick (× the modes’ rms)', perform: true, min: 0, max: 3, def: 0.7, step: 0.01, fmt: (v) => (v === 0 ? 'none' : `× ${v.toFixed(2)}`),
        hint: 'A coherent kick to every mode at key-down (velocity sets its size), the wave packet echoing through the star at the large separation. At none a key finds its star already ringing; the bigger the kick, the quieter the star it strikes, silent from × 1 up.' },
      { id: 'growth', label: 'δ Scuti growth time', min: 0.05, max: 2, def: 0.25, log: true, fmt: (v) => `${v.toFixed(2)} s`, showIf: (P) => P.family === 'dscuti',
        hint: 'How fast an unstable mode grows (1/γ). Real growth times are years; here they are compressed.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same): how hard the convection drives the star’s modes and how big the flare’s kick is. The modes are linear, so a harder key is the same star, louder.' },
    ],
  },
  {
    title: 'Damping',
    params: [
      { id: 'damping', label: 'Damping (linewidths)', min: 0.1, max: 10, def: 1, log: true, fmt: (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`,
        hint: 'Multiplies every linewidth Γ: broader modes breathe faster and ring down sooner; narrow ones are near-steady tones.' },
      { id: 'slope', label: 'Linewidth slope', min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'off: one linewidth per star' : `× ${v.toFixed(2)}`), showIf: (P) => P.family === 'track',
        hint: 'Real modes damp faster the higher they sit. In the Sun and stars like it Γ is nearly level up to ν_max and then climbs steeply, about 4 times wider at 1.3 ν_max (Kepler’s measurements, by Lund et al.); in red giants it grows more evenly. This scales that growth: higher, the star’s upper modes breathe faster and die sooner; off, every mode of a star has one width.' },
      { id: 'letGo', label: 'Let go', type: 'select', def: 'ring', options: [['ring', 'Ring on, as a star would'], ['damp', 'Die away in 1.5 s']],
        shortLabels: ['Ring on', 'Die away'],
        hint: 'What a note does when the key comes up. A star rings on, each mode for its own lifetime: a red giant in the bass for ten seconds and more, so a bass line smears. Dying away in 1.5 s keeps it clear, which no star does.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: dB },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Kinds of star', [
    { name: 'The Sun’s track (1 M☉)', p: {} },
    { name: 'Procyon’s track (1.5 M☉): hot, broad modes', p: { mass: 1.5 } },
    { name: 'A smaller speed-up: younger stars on every key', p: { speedup: 350000 } },
    { name: 'Cores spun 30 times too fast: play the low keys', p: { coreRatio: 25, spin: 2 } },
    { name: 'Sped up a million times, as ξ Hydrae was', p: { speedup: 1000000, mass: 1.8 } },
    { name: 'Kepler-56: a giant leaning from its planets', p: { mass: 1.3, spin: 0.34, coreRatio: 12, incl: 47 } },
    { name: 'HD 52265: turning 2.3 times the Sun’s rate', p: { mass: 1.25, spin: 2.3, incl: 36 } },
    { name: 'EK Draconis: a young Sun, a 2.6-day turn', p: { mass: 0.95, spin: 9.8, flare: 2 } },
    { name: 'δ Scuti spinning fast: split nonradial modes', p: { family: 'dscuti', spin: 20, flare: 1 } },
    { name: 'High-amplitude δ Scuti: 1 : 1.29 : 1.61, steady', p: { family: 'dscuti', spin: 0, growth: 0.05, flare: 1 } },
    { name: 'KIC 11145123, the roundest star known', p: { family: 'dscuti', spin: 0.254, incl: 70, flare: 0.3, growth: 1.2 } },
  ]),
  ...under('Voices to play', [
    { name: 'Echoes in a red giant: one flare, play low', p: { driving: 0, flare: 2, damping: 0.3, slope: 0, spin: 0, incl: 0 } },
    { name: 'A breathy choir: broad modes, no flare', p: { damping: 6, slope: 0.3, flare: 0, mass: 1.3, driving: 1.2 } },
    { name: 'A glass organ: modes that hardly move', p: { damping: 0.1, spin: 0, slope: 0, flare: 1.8, driving: 0.4 } },
    { name: 'Pizzicato stars: a flare, damped at once', p: { driving: 0, flare: 3, damping: 10, spin: 0, slope: 0.5 } },
    { name: 'A string section: fast spinners, warm wind', p: { spin: 30, damping: 2, mass: 1.6, flare: 0.2 } },
    { name: 'A stormy surface: hard driving, a hard flare', p: { driving: 1.5, flare: 2.4, damping: 3, slope: 0, spin: 10 } },
    { name: 'δ Scuti swell: a second to bloom', p: { family: 'dscuti', growth: 0.4, spin: 3, flare: 0.15, incl: 45 } },
    { name: 'Pad: narrow modes that beat twice a second', p: { flare: 0.1, damping: 0.3, spin: 4, incl: 90 } },
  ]),
  ...under('Watching a star turn', [
    { name: 'The Sun as it is: side-on, nothing strikes it', p: { incl: 83, flare: 0 } },
    { name: 'Spinning fast, seen pole-on: no splitting', p: { spin: 15, incl: 0 } },
    { name: 'Spinning fast, seen equator-on: modes split', p: { incl: 90, spin: 15 } },
    { name: 'No rotation: single lines', p: { spin: 0 } },
    { name: 'A star that turns in 20 hours: glassy chorus', p: { flare: 0.3, damping: 0.1, spin: 30, incl: 90 } },
  ]),
  ...under('Convection and flares', [
    { name: 'Narrow modes: long lifetimes', p: { damping: 0.2 } },
    { name: 'Broad modes: quick breathing', p: { damping: 4 } },
    { name: 'Struck, not driven: the flare alone', p: { driving: 0, flare: 2 } },
    { name: 'Steep linewidths, struck: the top dies first', p: { slope: 2, damping: 2, driving: 0, flare: 2 } },
    { name: 'One linewidth for all, struck: the colour stays', p: { slope: 0, damping: 2, driving: 0, flare: 2 } },
    { name: 'Hot dwarfs, struck: a pitched knock', p: { mass: 1.8, speedup: 350000, driving: 0, flare: 3 } },
    { name: 'Red giants, struck: the cores ring on', p: { speedup: 1000000, driving: 0, flare: 2.5, spin: 0 } },
  ]),
];
