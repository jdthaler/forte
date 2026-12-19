// rhodes-params.js — knobs, grouped for the UI, and presets.
//
// kind: 'model'  → recompute the key mechanics (modes); heard from the next note
//       'pickup' → the pickups' placement and voicing: live, even on ringing notes
//       'engine' → audio thread only
//       'mix'    → Web Audio graph
//       'play'   → computer-keyboard velocity

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';

const x = (v) => `×${v < 1 ? v.toFixed(2) : v.toFixed(v < 10 ? 2 : 0)}`;
// MIDI velocity (0..1) → the hammer's speed, 0.25 … 5 m/s (the descriptor's midiVelocity), and back
export const hammerSpeed = (v) => 0.25 * 20 ** v;
const touchOf = (speed) => Math.log(speed / 0.25) / Math.log(20);

export const GROUPS = [
  {
    id: 'tine', title: 'Tine',
    params: [
      { id: 'tineDiameter', label: 'Tine diameter', kind: 'model', min: 1.2, max: 2.8, step: 0.01, def: 1.9, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'Length is solved per key to hit the pitch: thicker tines are longer.' },
      { id: 'springMass', label: 'Tuning spring mass', kind: 'model', min: 0, max: 1.5, step: 0.01, def: 0.35, fmt: (v) => `${(v * 100).toFixed(0)} % of tine`,
        hint: 'A point mass on the tine. It lowers f₁ more than the overtones, stretching the bell partial.' },
      { id: 'springPos', label: 'Spring position', kind: 'model', min: 0.2, max: 1, step: 0.01, def: 0.8, fmt: (v) => `${(v * 100).toFixed(0)} % of length`,
        hint: 'Where the tuning spring sits along the tine. Its mass lowers each partial by how far that partial swings there, so it retunes the bell partial against the note: 8.2 × f₁ at 80 % of the length (near the second mode\'s node), 5.1 × at 40 %, against 6.27 × for a bare tine. The tine\'s length is solved to keep the pitch.' },
      { id: 'strike', label: 'Hammer strike point', kind: 'model', min: 2, max: 40, step: 0.5, def: 8, fmt: (v) => `${v.toFixed(1)} mm from clamp`,
        hint: 'Near the clamp every mode shape goes like x², so higher modes (the bell) are excited relatively more.' },
    ],
  },
  {
    id: 'bar', title: 'Tone bar and mount',
    params: [
      { id: 'barMass', label: 'Tone bar mass', kind: 'model', min: 0.01, max: 60, def: 15, log: true, fmt: x,
        hint: '× tine mass. Tiny = no tone bar: the tine shakes its mount and dies fast. (Next note.)' },
      { id: 'barTune', label: 'Tone bar tuning', kind: 'model', min: -100, max: 100, step: 1, def: 0, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢`,
        hint: 'Matched to the tine, the fork’s antisymmetric mode leaves the block still and sustains. (Next note.)' },
      { id: 'blockMass', label: 'Block + harp mass', kind: 'model', min: 5, max: 2000, def: 100, log: true, fmt: x, hint: '(Next note.)' },
      { id: 'mountRatio', label: 'Mount resonance', kind: 'model', min: 0.1, max: 3, def: 0.45, log: true, fmt: (v) => `${v.toFixed(2)} × f₀`, hint: '(Next note.)' },
      { id: 'mountDamp', label: 'Grommet damping ζ', kind: 'model', min: 0.02, max: 2, def: 0.8, log: true, fmt: (v) => v.toFixed(2), hint: '(Next note.)' },
    ],
  },
  {
    id: 'hammer', title: 'Hammer',
    params: [
      { id: 'hardness', label: 'Tip hardness', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'Neoprene tips, graded softer in the bass. Harder = shorter contact = brighter.' },
      { id: 'tipExp', label: 'Tip nonlinearity Δp', kind: 'model', min: -0.5, max: 1, step: 0.05, def: 0, fmt: (v) => (v >= 0 ? '+' : '') + v.toFixed(2),
        hint: 'Changes the exponent of the neoprene tip\'s force, F = K δ^p, keeping K. Up: a softer tip at every real squeeze, so a darker and much quieter note, the soft ones most of all. Down: harder, brighter and louder.' },
      { id: 'hammerMass', label: 'Hammer mass', kind: 'model', min: 0.3, max: 3, def: 1, log: true, fmt: x,
        hint: 'Scales the hammer\'s mass. A heavier hammer at the same speed carries more energy into the tine: louder (three times the mass, about two and a half times the peak). A lighter one leaves sooner, which favours the bell partial.' },
      { id: 'hysteresis', label: 'Tip hysteresis α', kind: 'model', min: 0, max: 1e-3, step: 1e-5, def: 2e-4, fmt: (v) => `${(v * 1e6).toFixed(0)} µs`,
        hint: 'The tip\'s hysteresis, F = K[δ^p + α d(δ^p)/dt]: it pushes back harder while it is squeezed than as it lets go. More α stiffens the blow as it lands: brighter, and louder on hard blows. 0: a perfectly elastic tip.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, kind: 'play', min: 0.25, max: 5, step: 0.01, def: 1.8, log: true, fmt: (v) => `${touchOf(v).toFixed(2)} · hammer ${v.toFixed(2)} m/s`, hint: 'The computer keys’ hammer speed, and the MIDI velocity that would give it. ↑ / ↓ arrows. MIDI uses key velocity.' },
    ],
  },
  {
    id: 'pickup', title: 'Pickup',
    params: [
      { id: 'gap', label: 'Tine-to-pickup gap', kind: 'pickup', min: 0.4, max: 5, step: 0.05, def: 1.2, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'Closer = narrower flux bump = more harmonics for the same swing ("bark"). Live, even on ringing notes.' },
      { id: 'offset', label: 'Vertical voicing', kind: 'pickup', min: -1.2, max: 1.2, step: 0.01, def: 0.4, fmt: (v) => (Math.abs(v) < 0.005 ? 'centred' : `${v > 0 ? '+' : ''}${v.toFixed(2)} w`),
        hint: 'Tine rest position relative to the pole axis. Centred → mostly the octave; off-centre → fundamental + even harmonics. Live.' },
      { id: 'poleRadius', label: 'Pole piece radius', kind: 'pickup', min: 0.3, max: 4, step: 0.05, def: 1, fmt: (v) => `${v.toFixed(2)} mm`, hint: 'Live.' },
      { id: 'cable', label: 'Cable capacitance', kind: 'engine', min: 100, max: 6000, def: 1000, log: true,
        fmt: (v) => `${v.toFixed(0)} pF → ${(1 / (2 * Math.PI * Math.sqrt(v * 1e-12)) / 1000).toFixed(1)} kHz`,
        hint: 'Resonates with the ~1 H of pickup coils: a long cable is a low-pass.' },
      { id: 'resQ', label: 'Pickup resonance Q', kind: 'engine', min: 0.5, max: 6, step: 0.05, def: 2, fmt: (v) => v.toFixed(2),
        hint: 'How sharp the resonance of the pickups\' coils with the cable\'s capacitance is: a peak at the cable\'s corner (Cable capacitance) that lifts the partials there. Low Q: a smooth roll-off instead.' },
    ],
  },
  {
    id: 'damping', title: 'Damping',
    params: [
      { id: 'tineLoss', label: 'Tine loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x, hint: '(Next note.)' },
      { id: 'hfLoss', label: 'High-mode loss', kind: 'model', min: 0.1, max: 10, def: 0.7, log: true, fmt: x, hint: 'How long the bell partial rings. (Next note.)' },
      { id: 'barLoss', label: 'Tone bar loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x, hint: '(Next note.)' },
      { id: 'damper', label: 'Damper felt', kind: 'engine', min: 2, max: 150, def: 35, log: true, fmt: (v) => `${v.toFixed(0)} s⁻¹`,
        hint: 'How fast the damper felt stops a tine when its key is let go without the pedal: the decay rate it adds, 35 s⁻¹ falling to 1/e in 29 ms.' },
    ],
  },
  {
    id: 'amp', title: 'Suitcase and amp',
    params: [
      { id: 'tremDepth', face: 'knob', label: 'Stereo vibrato depth', perform: true, kind: 'engine', min: 0, max: 1, step: 0.01, def: 0, fmt: (v) => v.toFixed(2),
        hint: 'How far the suitcase\'s vibrato, really an auto-pan, swings the sound between the two speakers: at 1 each side falls silent in turn. 0: off.' },
      { id: 'tremRate', face: 'knob', label: 'Stereo vibrato rate', perform: true, kind: 'engine', min: 0.5, max: 10, step: 0.05, def: 4, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast the suitcase\'s vibrato pans from one speaker to the other and back.' },
      { id: 'drive', face: 'knob', label: 'Amp drive', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.15, fmt: (v) => v.toFixed(2),
        hint: 'How hard the power amp is driven into its soft clipping: loud notes\' peaks are rounded off, warm at first, then gritty. Below 0.02 it is a straight wire.' },
      { id: 'tone', face: 'knob', label: 'Speaker top end', kind: 'engine', min: 1500, max: 14000, def: 6000, log: true, fmt: (v) => `${(v / 1000).toFixed(1)} kHz`,
        hint: 'The corner of the speakers\' roll-off (a second-order low-pass): the bell partials and the bark above it fall away. Lower is darker.' },
      { id: 'voicing', label: 'Register voicing', kind: 'pickup', min: -8, max: 4, step: 0.1, def: -3.5, fmt: (v) => `${v.toFixed(1)} dB/oct`,
        hint: 'Pickup emf ∝ frequency, so an unvoiced bass is quiet. Real instruments are balanced by voicing. Live.' },
    ],
  },
  {
    id: 'output', title: 'Output',
    params: [
      { id: 'room', label: 'Room', kind: 'mix', min: 0, max: 1, step: 0.01, def: 0.2, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, kind: 'mix', min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const ALL_PARAMS = GROUPS.flatMap((g) => g.params);
export const DEFAULTS = Object.fromEntries(ALL_PARAMS.map((p) => [p.id, p.def]));

export const PRESETS = [
  { name: 'Stage piano (default voicing)', p: {} },
  { name: 'Bark — pickups close, voiced off-centre', p: { gap: 0.6, offset: 0.55, drive: 0.35 } },
  { name: 'Mellow — pickups pulled back', p: { gap: 2.8, offset: 0.3, tone: 4000 } },
  { name: 'Centred tine — the octave trick', p: { offset: 0 } },
  { name: 'Bell — strike right at the clamp', p: { strike: 3, hfLoss: 0.4 } },
  { name: 'No tone bar — bare tine on its mount', p: { barMass: 0.01 } },
  { name: 'Detuned tone bar (+40 ¢)', p: { barTune: 40 } },
  { name: 'Soft felt hammers (early style)', p: { hardness: 0.25, hysteresis: 6e-4, hammerMass: 1.3 } },
  { name: 'Suitcase stereo vibrato', p: { tremDepth: 0.7, tremRate: 4.5 } },
  { name: 'Heavy tuning springs (stretched bell)', p: { springMass: 1.2, springPos: 0.95 } },
  { name: 'Long cable: the top end rolled off', p: { cable: 5000 } },
  { name: 'Amp pushed: tines into a breaking amp', p: { drive: 0.8 } },
];
