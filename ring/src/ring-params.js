// ring-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint
// says what it does to the sound. The rings are scaled to sound: a key's revolution frequency
// is its note, so a bunch passes the pickup a few hundred times a second instead of a million.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (d) => (v) => `${(v * 100).toFixed(d)} %`;
const sec = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);

export const GROUPS = [
  {
    title: 'Injection',
    params: [
      { id: 'kick', label: 'Injection kick', perform: true, min: 0, max: 6, def: 2.5, step: 0.05, fmt: (v) => `${v.toFixed(2)} σ`,
        hint: 'How far off the closed orbit the bunch arrives, in beam sizes. The kick sets the betatron oscillation the pickup hears as sidebands at (n ± Q)·f_rev; a big kick also filaments faster through the amplitude detuning. 0: a clean injection, a pure pulse train.' },
      { id: 'phase', label: 'Injection phase error', min: 0, max: 4, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} σ`,
        hint: 'How early or late the bunch arrives against the RF, in bunch lengths. It swings about the synchronous phase at the synchrotron frequency: a vibrato that the longitudinal damping slowly removes. With chromaticity the lowest sidebands swing farther than the harmonics.' },
      { id: 'size', label: 'Beam size (σ / aperture)', min: 0.01, max: 0.3, def: 0.16, log: true, fmt: pct(1),
        showIf: (P) => P.pickup !== 'delta', hint: 'The beam’s size against the pickup’s half-aperture: how strongly a betatron oscillation of one σ shows in a plate’s signal. The Difference pickup is read in units of the kick, so there this changes nothing.' },
      { id: 'lifetime', label: 'Beam lifetime', min: 1, max: 600, def: 60, log: true, fmt: sec,
        hint: 'How long the stored beam lasts while the key is down (Touschek scattering and the residual gas). Short: notes fade like a struck string.' },
      { id: 'scrape', label: 'Scraper time', min: 0.005, max: 2, def: 0.08, log: true, fmt: sec,
        hint: 'Letting go of a key closes the scrapers: the beam’s lifetime falls to this. The pedal (Space) keeps the beam stored.' },
    ],
  },
  {
    title: 'Lattice',
    params: [
      { id: 'tune', label: 'Betatron tune (fraction)', face: 'dial', min: 0.05, max: 0.95, def: 0.31, step: 0.001, fmt: (v) => `Q = ${v.toFixed(3)}`,
        hint: 'The fractional number of transverse oscillations per turn: where the sidebands sit between the harmonics. Near 0 or 1 they close in on the harmonics; near ½ they meet half way between them, an octave down.' },
      { id: 'chroma', label: 'Chromaticity', perform: true, min: 0, max: 60, def: 20, step: 0.1, fmt: (v) => `Q′ = ${v.toFixed(1)}`,
        hint: 'How much the tune changes with momentum. Particles of different momentum dephase, so the betatron sidebands fade within a synchrotron period, then come back as the synchrotron motion brings every particle’s momentum round again: recoherence. Each return is weaker, the more so the higher this is and the shorter the radiation damping. Given for the C4 ring; a bigger ring has more cells and more of it. The mod wheel turns it up.' },
      { id: 'octupole', label: 'Amplitude detuning', min: 0.1, max: 30, def: 2, log: true, fmt: (v) => `${v.toFixed(2)} ×10⁻⁴`,
        hint: 'The octupoles’ tune shift for a particle one σ out (in units of 10⁻⁴, in the C4 ring). It dephases particles by amplitude, which never recoheres: the sidebands fade for good, faster after a bigger kick, and slide in pitch as they go.' },
      { id: 'damping', label: 'Radiation damping time', min: 0.1, max: 1000, def: 5, log: true, fmt: sec,
        hint: 'Synchrotron radiation damps the betatron oscillation in this time, and the synchrotron oscillation in half of it. It leaves in quanta, which blur the particles’ energies, so the oscillation comes back weaker each time: long for returns that last.' },
    ],
  },
  {
    title: 'RF',
    params: [
      { id: 'synch', label: 'Synchrotron frequency', face: 'dial', min: 0.5, max: 20, def: 4, log: true, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast particles swing in energy in the RF bucket: the rate of the vibrato and of the recoherence. Pressing harder on a key raises the RF voltage, which raises it as √V.' },
      { id: 'bunch', label: 'Bunch length', min: 0.005, max: 0.15, def: 0.025, log: true, fmt: pct(1),
        hint: 'The bunch’s rms length as a share of the ring. A Gaussian bunch rolls the harmonics off as exp(−(2πnσ)²/2): short bunches are bright, long ones soft. More RF voltage (pressure) squeezes it as V^(−¼).' },
      { id: 'spread', label: 'Momentum spread', min: 0.0001, max: 0.005, def: 0.001, log: true, fmt: pct(3),
        hint: 'The rms momentum spread σδ. With the chromaticity it sets how far the betatron signal dephases before it recoheres: by the factor exp(−2(Q′σδ/Qs)²).' },
    ],
  },
  {
    title: 'Pickup',
    params: [
      { id: 'pickup', label: 'Pickup', face: 'selector', shortLabels: ['Two', 'One', 'Diff'], type: 'select', def: 'pair',
        options: [['pair', 'Two pickups'], ['single', 'One pickup'], ['delta', 'Difference']],
        hint: 'Each pickup is two plates, left and right of the beam. Two pickups: a plate of each on its own channel, a quarter of a betatron oscillation apart round the ring, so the oscillation moves between the ears. One pickup: one plate on both channels. Difference: its left plate minus its right, which hears only the oscillation, fading and recohering.' },
      { id: 'cutoff', label: 'Pickup cutoff', min: 10, max: 3000, def: 120, log: true, fmt: (v) => `${v.toFixed(0)} Hz`,
        hint: 'A pickup’s plate is a capacitor into a resistor: it passes the bunch’s harmonics above 1/(2πRC) and weakens those below.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'The bunch charge the computer keys inject (a MIDI keyboard’s velocity does the same).' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Kicked beams', [
    { name: 'Kicked beam, recohering', p: {} },
    { name: 'Octupoles on: filaments for good', p: { chroma: 2, octupole: 12, kick: 3.5, pickup: 'delta' } },
    { name: 'A soft kick through the octupoles: it lingers', p: { kick: 1, octupole: 4, chroma: 0, pickup: 'delta', damping: 20, phase: 0 } },
    { name: 'A hard kick through the same octupoles: a pluck', p: { kick: 6, octupole: 4, chroma: 0, pickup: 'delta', damping: 20, phase: 0 } },
    { name: 'Short lifetime: plucked beam', p: { lifetime: 1.5, bunch: 0.012, damping: 1.5, size: 0.12 } },
    { name: 'Betatron bells: struck, then damped', p: { pickup: 'delta', tune: 0.41, chroma: 0, octupole: 0.1, damping: 0.35, kick: 2, phase: 0, bunch: 0.045, scrape: 1.5 } },
    { name: 'Echoes: the oscillation is back twice a second', p: { pickup: 'delta', chroma: 40, synch: 2, octupole: 0.1, damping: 1000, kick: 2, phase: 0 } },
    { name: 'Recoherence at 12 Hz: a mandolin’s tremolo', p: { pickup: 'delta', synch: 12, chroma: 30, spread: 0.0038, octupole: 0.1, damping: 100, lifetime: 3, kick: 2, phase: 0, bunch: 0.02 } },
  ]),
  ...under('Voices to play', [
    { name: 'Clean injection: the bare bunch train', p: { kick: 0, phase: 0 } },
    { name: 'Hollow reed: tune ½ sounds an octave down', p: { pickup: 'delta', tune: 0.5, kick: 1, chroma: 0, octupole: 0.1, damping: 20, bunch: 0.03, phase: 0.3, cutoff: 60 } },
    { name: 'Plucked bass: tune ½, stopped by octupoles', p: { pickup: 'delta', tune: 0.5, kick: 2, chroma: 0, octupole: 1.5, damping: 1.2, bunch: 0.06, phase: 0, cutoff: 20, scrape: 0.12 } },
    { name: 'Singing lead: a late bunch, a steady vibrato', p: { kick: 0, phase: 2.5, synch: 5.5, bunch: 0.05, damping: 20, cutoff: 40, scrape: 0.15 } },
    { name: 'Soft flute: a long bunch', p: { kick: 0, synch: 5, bunch: 0.125, cutoff: 10, damping: 20, scrape: 0.25 } },
    { name: 'Slow tide: a pad that breathes every two seconds', p: { tune: 0.382, kick: 4, size: 0.25, synch: 0.5, chroma: 1, octupole: 0.1, damping: 20, bunch: 0.05, scrape: 2, phase: 2, lifetime: 600 } },
    { name: 'Eighth notes at 120: recoherence as a gate', p: { pickup: 'delta', tune: 0.5, kick: 1.5, chroma: 25, octupole: 0.1, damping: 100, bunch: 0.03, phase: 0 } },
    { name: 'Wire-thin lead: the shortest bunch', p: { bunch: 0.005, cutoff: 3000, kick: 0, phase: 0.5, synch: 6, damping: 20, scrape: 0.05 } },
    { name: 'A stored beam: notes that outlast the key', p: { lifetime: 600, damping: 60, scrape: 2, octupole: 0.3, kick: 3, size: 0.2 } },
  ]),
  ...under('Real machines', [
    { name: 'The LHC: the kick comes back every 2 s', p: { chroma: 15, synch: 0.5, spread: 0.00011, damping: 1000, lifetime: 600, bunch: 0.02, octupole: 0.2, kick: 3, phase: 0, size: 0.25, pickup: 'single' } },
    { name: 'LEP at 104 GeV: damped in 60 turns', p: { tune: 0.34, chroma: 2, synch: 20, spread: 0.0015, damping: 0.23, kick: 4, phase: 3, bunch: 0.02, size: 0.2, pickup: 'single', octupole: 0.2 } },
    { name: 'KEKB, tune 0.506: beats an octave down', p: { tune: 0.506, chroma: 1, synch: 6.4, spread: 0.0007, damping: 16, kick: 3, phase: 0, bunch: 0.03, octupole: 0.1, pickup: 'delta' } },
    { name: 'The Muon g−2 ring: a tremolo that decays', p: { tune: 0.944, chroma: 0, phase: 0, octupole: 0.6, kick: 3, size: 0.25, bunch: 0.13, lifetime: 1.65, damping: 20, scrape: 0.05, cutoff: 10, pickup: 'single' } },
    { name: 'SPS on the third integer: a twelfth down', p: { tune: 0.667, chroma: 0, phase: 0, octupole: 0.1, kick: 4, size: 0.2, bunch: 0.03, damping: 20, pickup: 'single', lifetime: 4.8 } },
    { name: 'IOTA’s octupoles: a quick sliding zap', p: { tune: 0.3, chroma: 0, phase: 0, octupole: 27, kick: 3, size: 0.2, bunch: 0.03, damping: 20, pickup: 'delta' } },
  ]),
  ...under('The tune', [
    { name: 'Near the half-integer: a throbbing octave down', p: { tune: 0.48, kick: 4, size: 0.25, chroma: 4, octupole: 0.1, damping: 15, pickup: 'single' } },
    { name: 'Tune ⅓: the root drops an octave and a fifth', p: { pickup: 'single', tune: 0.3333, chroma: 0, octupole: 0.1, damping: 20, kick: 3, size: 0.3, phase: 0 } },
    { name: 'Tune ¼: two octaves down', p: { pickup: 'delta', tune: 0.25, kick: 1.2, chroma: 0, octupole: 0.1, damping: 20, bunch: 0.05, phase: 0, cutoff: 20, scrape: 0.12 } },
    { name: 'Tune ⅖: every key plays a fifth', p: { pickup: 'delta', tune: 0.4, kick: 1, chroma: 0, octupole: 0.1, damping: 20, bunch: 0.06, phase: 0.5, cutoff: 20, scrape: 0.2 } },
    { name: 'The golden tune: a bell that never agrees', p: { pickup: 'delta', tune: 0.382, kick: 3, chroma: 0, octupole: 0.6, damping: 1.5, bunch: 0.05, phase: 0, scrape: 1.5 } },
    { name: 'Tune 0.382, the golden mean: nothing locks', p: { pickup: 'single', tune: 0.382, chroma: 0, octupole: 0.1, damping: 20, kick: 3, size: 0.3, phase: 0 } },
    { name: 'Tune 0.05: the sound swings from ear to ear', p: { tune: 0.05, chroma: 0, octupole: 0.1, damping: 20, kick: 3, size: 0.3, phase: 0 } },
    { name: 'Starts an octave low, settles on the key', p: { pickup: 'single', tune: 0.5, kick: 4, size: 0.25, chroma: 0, octupole: 0.1, damping: 0.7, phase: 0, bunch: 0.04, scrape: 0.2 } },
    { name: 'Tune ½, left and right: an octave apart', p: { tune: 0.5, kick: 4, size: 0.25, chroma: 0, octupole: 0.1, damping: 20, phase: 0, bunch: 0.05, scrape: 0.15 } },
  ]),
  ...under('The bunch and the pickup', [
    { name: 'Difference signal: only the oscillation', p: { pickup: 'delta', kick: 3, chroma: 28, damping: 12 } },
    { name: 'Long bunch, slow RF', p: { bunch: 0.08, synch: 1.2, chroma: 8, damping: 10 } },
    { name: 'A small plate: the low harmonics weakened', p: { cutoff: 1500 } },
    { name: 'A short bunch: a bright, reedy buzz', p: { bunch: 0.012, cutoff: 10, kick: 0.5, phase: 0.6, synch: 5, damping: 20 } },
    { name: 'Slow RF, tune near an integer: a breathing pad', p: { bunch: 0.045, size: 0.2, tune: 0.06, chroma: 4, synch: 0.7, octupole: 0.1, damping: 100, scrape: 1.2, phase: 0.5 } },
  ]),
];
