// rhodes-params.js — knobs, grouped for the UI, and presets.
//
// kind: 'model'  → recompute the key mechanics (modes); heard from the next note
//       'pickup' → the pickups' placement and voicing: live, even on ringing notes
//       'engine' → audio thread only
//       'mix'    → Web Audio graph
//       'play'   → computer-keyboard velocity

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const x = (v) => `×${v < 1 ? v.toFixed(2) : v.toFixed(v < 10 ? 2 : 0)}`;
// MIDI velocity (0..1) → the hammer's speed, 0.25 … 5 m/s (the descriptor's midiVelocity), and back
export const hammerSpeed = (v) => 0.25 * 20 ** v;
const touchOf = (speed) => Math.log(speed / 0.25) / Math.log(20);

export const GROUPS = [
  {
    id: 'tine', title: 'Tine',
    params: [
      { id: 'tineDiameter', label: 'Tine diameter', kind: 'model', min: 1.2, max: 2.8, step: 0.01, def: 1.9, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'Length is solved per key to hit the pitch: thicker tines are longer. Thinner tines swing wider under the same blow: louder, with more bark, most of all in the bass.' },
      { id: 'springMass', label: 'Tuning spring mass', kind: 'model', min: 0, max: 1.5, step: 0.01, def: 0.16, fmt: (v) => `${(v * 100).toFixed(0)} % of tine`,
        hint: 'A point mass on the tine. It lowers f₁ more than the overtones, so it raises the bell partial against the note: from 6.3 times the note without one to 7.3 at 16 % and 13 at 150 %.' },
      { id: 'springPos', label: 'Spring position', kind: 'model', min: 0.2, max: 1, step: 0.01, def: 0.83, fmt: (v) => `${(v * 100).toFixed(0)} % of length`,
        hint: 'Where the tuning spring sits along the tine. Its mass lowers each partial by how far that partial swings there, so it retunes the bell partial against the note: 7.3 × f₁ at 83 % of the length (near the second mode’s node), 5.6 × at 40 %, against 6.3 × without a spring. The tine’s length is solved to keep the pitch.' },
      { id: 'strike', label: 'Hammer strike point', kind: 'model', min: 0.25, max: 2.5, step: 0.01, def: 1, fmt: (v) => `${v.toFixed(2)} × factory line`,
        hint: 'Where the hammers meet the tines, as a multiple of the factory’s striking line: 57 mm from the clamp at A0, 16 at C4 and 3 at C8. Nearer the clamp: quieter, with more bell. Further out: louder and rounder, and it barks sooner. (Next note.)' },
    ],
  },
  {
    id: 'bar', title: 'Tone bar and mount',
    params: [
      { id: 'barMass', label: 'Tone bar mass', kind: 'model', min: 0.01, max: 60, def: 25, log: true, fmt: x,
        hint: '× tine mass. Tiny = no tone bar: the tine shakes its block, so the note dies within a second and sounds about a semitone sharp. (Next note.)' },
      { id: 'barTune', label: 'Tone bar tuning', kind: 'model', min: -100, max: 100, step: 1, def: 0, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢`,
        hint: 'Tuned to the tine, the bar holds their block still and the note lasts. On a light block a bar off tune costs little: 100 ¢ takes about a tenth of the sustain and moves the note by 4 ¢. On a heavy, damped one (the preset Detuned tone bar) 40 ¢ takes about half. (Next note.)' },
      { id: 'blockMass', label: 'Block + harp mass', kind: 'model', min: 5, max: 2000, def: 12, log: true, fmt: x,
        hint: '× tine mass: what the tine and the tone bar are clamped to. The fork has a second note, a short clank in the attack, and this sets its pitch: 1.5 times the note at the default, higher on a lighter block, and down close beside the note on a heavy one, where the two beat. (Next note.)' },
      { id: 'mountRatio', label: 'Mount resonance', kind: 'model', min: 0.1, max: 3, def: 0.9, log: true, fmt: (v) => `${v.toFixed(2)} × f₀`,
        hint: 'How stiffly the grommets hold the block: the pitch it would sway at on its own; with the tone bar’s weight on it, about half that. Soft: the thump under the attack is lower, and the clank above the note rings longer. Stiff: a higher, shorter clank. (Next note.)' },
      { id: 'mountDamp', label: 'Grommet damping ζ', kind: 'model', min: 0.02, max: 2, def: 0.065, log: true, fmt: (v) => v.toFixed(v < 0.1 ? 3 : 2),
        hint: 'How fast the rubber takes the knock out of the attack: at 0.02 the clank rings 1.7 s at E2, at 2 it is gone in 20 ms. The note itself hardly changes, since the tone bar holds the block still. (Next note.)' },
    ],
  },
  {
    id: 'hammer', title: 'Hammer',
    params: [
      { id: 'hardness', label: 'Tip hardness', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'Neoprene tips, graded softer in the bass. Harder = shorter contact = brighter.' },
      { id: 'tipExp', label: 'Tip nonlinearity Δp', kind: 'model', min: -0.5, max: 1, step: 0.05, def: 0, fmt: (v) => (v >= 0 ? '+' : '') + v.toFixed(2),
        hint: 'Changes the exponent of the neoprene tip’s force, F = K δ^p, keeping K. Up: a softer tip at every real squeeze, so a darker and much quieter note, the soft and the high ones most of all. Down: harder, brighter and louder.' },
      { id: 'hammerMass', label: 'Hammer mass', kind: 'model', min: 0.3, max: 3, def: 1, log: true, fmt: x,
        hint: 'Scales the hammer’s mass. A heavier hammer at the same speed carries more energy into the tine: louder, with more bark (three times the mass, two to three times the peak). A lighter one leaves sooner: quieter, with more bell.' },
      { id: 'hysteresis', label: 'Tip hysteresis α', kind: 'model', min: 0, max: 1e-3, step: 1e-5, def: 2e-4, fmt: (v) => `${(v * 1e6).toFixed(0)} µs`,
        hint: 'The tip’s hysteresis, F = K[δ^p + α d(δ^p)/dt]: it pushes back harder while it is squeezed than as it lets go, and so keeps part of the blow. 0: a perfectly elastic tip, louder and brighter. More: a little quieter.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, kind: 'play', min: 0.25, max: 5, step: 0.01, def: 1.8, log: true, fmt: (v) => `${touchOf(v).toFixed(2)} · hammer ${v.toFixed(2)} m/s`, hint: 'The computer keys’ hammer speed, and the MIDI velocity that would give it. ↑ / ↓ arrows. MIDI uses key velocity.' },
    ],
  },
  {
    id: 'pickup', title: 'Pickup',
    params: [
      { id: 'gap', label: 'Tine-to-pickup gap', kind: 'pickup', min: 0.4, max: 5, step: 0.05, def: 1.7, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'At middle C; the bass pickups stand further off, nearly twice as far at E1, and the top ones closer. Closer = narrower flux bump = more harmonics for the same swing ("bark"). Live, even on ringing notes.' },
      { id: 'offset', label: 'Vertical voicing', kind: 'pickup', min: -1.2, max: 1.2, step: 0.01, def: 0.4, fmt: (v) => (Math.abs(v) < 0.005 ? 'centred' : `${v > 0 ? '+' : ''}${v.toFixed(2)} w`),
        hint: 'Tine rest position relative to the pole axis. Centred: only the even harmonics, so the octave, hollow. Off-centre: the fundamental and the odd harmonics come back. Live.' },
      { id: 'poleRadius', label: 'Pole piece radius', kind: 'pickup', min: 0.3, max: 4, step: 0.05, def: 1, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'The pickup’s pole. Wider spreads its field, as a wider gap does: quieter and purer. Thinner: louder, with a little more bark. Live, even on ringing notes.' },
      { id: 'cable', label: 'Cable capacitance', kind: 'engine', min: 100, max: 6000, def: 1000, log: true,
        fmt: (v) => `${v.toFixed(0)} pF → ${(1 / (2 * Math.PI * Math.sqrt(v * 1e-12)) / 1000).toFixed(1)} kHz`,
        hint: 'Resonates with the ~1 H of pickup coils: a long cable is a low-pass.' },
      { id: 'resQ', label: 'Pickup resonance Q', kind: 'engine', min: 0.5, max: 6, step: 0.05, def: 2, fmt: (v) => v.toFixed(2),
        hint: 'How sharp the resonance of the pickups’ coils with the cable’s capacitance is: a peak at the cable’s corner (Cable capacitance) that lifts the partials there. Low Q: a smooth roll-off instead.' },
    ],
  },
  {
    id: 'damping', title: 'Damping',
    params: [
      { id: 'tineLoss', label: 'Tine loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'What the tine loses at any pitch. More: notes die sooner, the low ones most of all (ten times: E2 in 3 s, not 27). Less: they ring longer, up to where the high-mode loss ends them. (Next note.)' },
      { id: 'hfLoss', label: 'High-mode loss', kind: 'model', min: 0.1, max: 10, def: 0.7, log: true, fmt: x, hint: 'Loss that grows with frequency. More: the bell dies sooner, and so do the high notes. Less: both ring longer. (Next note.)' },
      { id: 'barLoss', label: 'Tone bar loss', kind: 'model', min: 0.1, max: 10, def: 1, log: true, fmt: x,
        hint: 'What the tone bar loses. It carries only about 3 % of the note’s energy, so this matters little: ten times the loss shortens a low note by about a tenth. With a light tone bar, which carries more, it matters more. (Next note.)' },
      { id: 'damper', label: 'Damper felt', kind: 'engine', min: 2, max: 150, def: 35, log: true, fmt: (v) => `${v.toFixed(0)} s⁻¹`,
        hint: 'How fast the damper felt stops a tine when its key is let go without the pedal: the decay rate it adds, 35 s⁻¹ falling to 1/e in 29 ms.' },
    ],
  },
  {
    id: 'amp', title: 'Suitcase and amp',
    params: [
      { id: 'tremDepth', face: 'knob', label: 'Stereo vibrato depth', perform: true, kind: 'engine', min: 0, max: 1, step: 0.01, def: 0, fmt: (v) => v.toFixed(2),
        hint: 'How far the suitcase’s vibrato, really an auto-pan, swings the sound between the two speakers: at 1 each side falls silent in turn. 0: off.' },
      { id: 'tremRate', face: 'knob', label: 'Stereo vibrato rate', perform: true, kind: 'engine', min: 0.5, max: 10, step: 0.05, def: 4, fmt: (v) => `${v.toFixed(2)} Hz`,
        hint: 'How fast the suitcase’s vibrato pans from one speaker to the other and back.' },
      { id: 'drive', face: 'knob', label: 'Amp drive', kind: 'engine', min: 0, max: 1, step: 0.01, def: 0.15, fmt: (v) => v.toFixed(2),
        hint: 'How hard the power amp is driven into its soft clipping: loud notes’ peaks are rounded off, warm at first, then gritty. Below 0.02 it is a straight wire.' },
      { id: 'tone', face: 'knob', label: 'Speaker top end', kind: 'engine', min: 1500, max: 14000, def: 6000, log: true, fmt: (v) => `${(v / 1000).toFixed(1)} kHz`,
        hint: 'The corner of the speakers’ roll-off (a second-order low-pass): the bell partials and the bark above it fall away. Lower is darker.' },
      { id: 'voicing', label: 'Register voicing', kind: 'pickup', min: -8, max: 4, step: 0.1, def: -3, fmt: (v) => `${v.toFixed(1)} dB/oct`,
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
  ...under('Voices to play', [
    { name: 'Stage piano (default voicing)', p: {} },
    { name: 'Smoky ballad: dark, with a slow drift', p: { gap: 2.3, offset: 0.45, tone: 1900, cable: 3000, tremDepth: 0.5, tremRate: 1.4, hardness: 0.35, drive: 0.35, damper: 14 } },
    { name: 'Bark: pickups close, voiced off-centre', p: { gap: 0.85, offset: 0.55, drive: 0.35 } },
    { name: 'Mellow: pickups pulled back', p: { gap: 4, offset: 0.3, tone: 4000 } },
    { name: 'Eighties glass: hard tips, bright bells', p: { hardness: 5, strike: 0.45, gap: 1.1, tone: 14000, cable: 250, drive: 0.03, tremDepth: 0.35, tremRate: 5, hfLoss: 0.4, hammerMass: 2 } },
    { name: 'Tine bass: thick tines, soft tips, warm amp', p: { tineDiameter: 2.7, hardness: 0.35, gap: 1, offset: 0.55, tone: 2500, voicing: -5.5, drive: 0.45, hammerMass: 1.8 } },
    { name: 'Quack: a long cable, sharply resonant', p: { cable: 3500, resQ: 6, gap: 1.55, offset: 0.55, drive: 0.35, hardness: 2.5 } },
    { name: 'Vibes: pure tines and a motor’s throb', p: { gap: 4.2, offset: 1, tineLoss: 0.25, hfLoss: 6, tremDepth: 0.8, tremRate: 6.5, hardness: 0.8, strike: 1.5, voicing: -1 } },
    { name: 'Overdriven lead: pickups close, dark speaker', p: { drive: 1, gap: 0.7, offset: 0.9, tone: 4500 } },
    { name: 'Underwater: slow, soft, and dim', p: { hardness: 0.2, tone: 1500, tremDepth: 0.8, tremRate: 0.5, tineLoss: 0.3, damper: 3, gap: 1.3, hammerMass: 2 } },
    { name: 'Studio bell: close to the clamp, slow vibrato', p: { strike: 0.5, gap: 1.4, offset: 0.95, hfLoss: 0.4, hardness: 2.5, tone: 13000, cable: 300, tremDepth: 0.45, tremRate: 5.5 } },
    { name: 'Thumb piano: no tone bars, quick to die', p: { barMass: 0.01, tineLoss: 10, hfLoss: 3, hardness: 0.5, strike: 2.5, gap: 3.5, mountRatio: 0.2, mountDamp: 0.1, blockMass: 400, voicing: -0.5 } },
  ]),
  ...under('Years and models', [
    { name: 'Felt hammer tips, 1969: dark and mellow', p: { hardness: 0.25, hysteresis: 6e-4, hammerMass: 1.3 } },
    { name: 'Early seventies: cube tips, a harder front', p: { hardness: 2.2, drive: 0.25 } },
    { name: 'Mark II, 1979: more bell, less bark', p: { strike: 0.63, gap: 2.4, offset: 0.55, hfLoss: 0.45, hardness: 1.6, tone: 11000 } },
    { name: 'The 1984 action: heavier blow, wider range', p: { hammerMass: 1.8, hardness: 1.3, gap: 1.3, offset: 0.5, drive: 0.1, tone: 9000 } },
    { name: 'Neglected: grooved tips, tone bars adrift', p: { barTune: -60, offset: 0.1, hardness: 4, gap: 2.8, tineLoss: 2, blockMass: 100, mountRatio: 0.45, mountDamp: 0.8 } },
  ]),
  ...under('Built another way', [
    { name: 'Bell: struck right at the clamp', p: { strike: 0.38, hfLoss: 0.4, hammerMass: 2.5, gap: 1.3 } },
    { name: 'Heavy tuning springs (stretched bell)', p: { springMass: 1.2, springPos: 0.95 } },
    { name: 'No tuning springs: the bell sits lower', p: { springMass: 0, strike: 0.63 } },
    { name: 'Thin tines: a big swing, growl at any touch', p: { tineDiameter: 1.3, hammerMass: 0.8, drive: 0.05, offset: 0.6 } },
    { name: 'Fat 2.6 mm tines', p: { tineDiameter: 2.6, gap: 1.15, offset: 0.45 } },
    { name: 'No tone bar: a bare tine soon dies', p: { barMass: 0.01, blockMass: 100, mountRatio: 0.45, mountDamp: 0.8 } },
    { name: 'Perished grommets: the harp shakes', p: { mountRatio: 0.12, mountDamp: 0.05, blockMass: 20 } },
    { name: 'Loose harp: every stroke shakes the frame', p: { barTune: 70, blockMass: 5, mountDamp: 0.02 } },
    { name: 'Suitcase stereo vibrato', p: { tremDepth: 0.7, tremRate: 4.5 } },
    { name: 'Amp pushed: tines into a breaking amp', p: { drive: 0.8 } },
    { name: 'Lead on fire: tines through a dying amp', p: { gap: 0.55, offset: 1, poleRadius: 0.3, drive: 1, cable: 2500, resQ: 4, hardness: 2, tineLoss: 0.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Centred tine: the octave trick', p: { offset: 0 } },
    { name: 'Centred over a needle pole: buzzing octaves', p: { gap: 0.7, poleRadius: 0.3, offset: 0, drive: 0.05 } },
    { name: 'Bell in tune: 4 and 16 times the note', p: { springMass: 1.46, springPos: 0.378, strike: 0.5, hfLoss: 0.15, hardness: 3, hammerMass: 1.5 } },
    { name: 'Bell a pure third: 5 times the note', p: { springMass: 0.5, springPos: 0.321, strike: 0.5, hfLoss: 0.15, hardness: 3, hammerMass: 1.5 } },
    { name: 'Celesta tines: a bell tuned three octaves up', p: { springMass: 0.28, strike: 0.29, hardness: 10, hammerMass: 1.2, hfLoss: 0.15, gap: 1, tone: 14000, cable: 250, drive: 0.02 } },
    { name: 'Detuned tone bar (+40 ¢)', p: { barTune: 40, barMass: 15, blockMass: 100, mountRatio: 0.45, mountDamp: 0.8 } },
    { name: 'Tone bar a semitone flat: the fork fails', p: { barTune: -100, hammerMass: 2, barMass: 15, blockMass: 100, mountRatio: 0.45, mountDamp: 0.8 } },
    { name: 'Coupled pendulums: tine and bar trade energy', p: { barMass: 1.5, mountRatio: 3, mountDamp: 0.02, blockMass: 10 } },
    { name: 'Mount tuned to the tine: a note split in two', p: { barMass: 0.01, mountRatio: 1, mountDamp: 0.02, blockMass: 400, hardness: 0.5 } },
    { name: 'A bare bar: its overtone 6.27 times up', p: { barMass: 0.01, blockMass: 100, mountRatio: 0.45, mountDamp: 0.8, hardness: 5, hammerMass: 0.3, strike: 0.75, tineDiameter: 1.4, springMass: 0, drive: 0, gap: 2.8, poleRadius: 2 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Frictionless steel: a chord for a minute', p: { tineLoss: 0.1, barLoss: 0.1, hfLoss: 0.1 } },
    { name: 'Octave flute: centred tines without a bell', p: { offset: 0, gap: 1.4, hfLoss: 8, tineLoss: 0.2, hardness: 0.8, drive: 0.3, hammerMass: 2 } },
  ]),
];
