// clavier-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// The model's constants that the page and the knobs' readouts need (as clavier-model.h has them).
export const LO = 29, HI = 88;                 // F1 … E6, the D6's 60 keys: the compass
export const KEY_MIN = 21, KEY_MAX = 108;      // with the full range open
export const STRENGTH = 2.6e9;                 // Pa: the music wire's breaking stress
export const PRESS_MAX = 12;                   // N: extra key force at full aftertouch (or pitch wheel)
export const MUTE_K = 400, MUTE_R = 1.2;       // N/m, N·s/m: the mute felt at full pressure
export const REST_GAP = 1.5e-3;                // m: tangent tip above the string at rest

const mm = (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} mm`;
const cm = (v) => `${v.toFixed(1)} cm`;
export const strikeSpeed = (vel) => 0.3 + 3.7 * vel;   // m/s at the tangent

export const GROUPS = [
  {
    title: 'Key and tangent',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · tangent ${strikeSpeed(v).toFixed(1)} m/s`, hint: 'Speed of the tangent when it meets the string (0.3–4 m/s, MIDI velocity maps the same way).' },
      { id: 'press', label: 'Key pressure', min: 0.5, max: 20, def: 4, step: 0.1, fmt: (v) => `${v.toFixed(1)} N`, hint: 'How hard held keys push the tangent onto the anvil. Tuned at 4 N; press harder and the rubber wraps the string tighter and the pitch goes sharp (aftertouch and the pitch wheel add up to 12 N more). Below the string’s own pull (about 1.2 N in the top octave) it no longer reaches the anvil and buzzes on the rubber.' },
      { id: 'gap', label: 'String–anvil gap', min: 0.2, max: 2, def: 0.5, step: 0.05, fmt: mm, hint: 'How far the tangent carries the string before the anvil stops it. The carry time (gap ÷ speed) sets how bright the attack is; a wider gap also swings the string further (more pickup growl). Levels are matched across gaps (the output is scaled by 0.5 mm ÷ gap).' },
      { id: 'keyMass', label: 'Key mass (at the tangent)', min: 2, max: 40, def: 8, log: true, fmt: (v) => `${v.toFixed(1)} g`, hint: 'Heavier keys hit the anvil harder and bounce more slowly.' },
      { id: 'knock', label: 'Frame knock', min: 0, max: 4, def: 1, step: 0.05, fmt: (v) => (v === 0 ? 'off' : `× ${v.toFixed(2)}`), hint: 'Each strike slams the string onto its steel stud, and the stud’s rail and the case ring for a moment. The pickups sit on that frame, so they hear it move under all sixty strings: a short knock under every note, strongest beside the quieter strings round middle C, and in the clear under the high ones, whose partials lie above it. The frame is an estimate (three modes, 0.5–3.3 kHz); this scales how much of it the pickups hear.' },
    ],
  },
  {
    title: 'Rubber tip',
    params: [
      { id: 'tip', label: 'Tip squeeze (at 4 N)', min: 0.05, max: 1, def: 0.25, log: true, fmt: mm, hint: 'Compression of the tip (Hertzian, F ∝ δ^1.5). A softer tip squeezes further, wraps the string more and bends the pitch more per newton.' },
      { id: 'wrap', label: 'Tip half-width', min: 1, max: 10, def: 3, step: 0.1, fmt: mm, hint: 'Over this length the squeezed rubber bends the string round the anvil’s edge. Narrower = more pitch bend per newton (ΔL = δ²/2a).' },
      { id: 'tipLoss', label: 'Tip damping', min: 0, max: 3, def: 0.8, step: 0.01, fmt: (v) => `${v.toFixed(2)} s/m`, hint: 'Hysteresis of the rubber (Hunt–Crossley). Low = the key rebounds off the string and can strike twice.' },
    ],
  },
  {
    title: 'String',
    params: [
      { id: 't60', label: 'Sustain (A2 fundamental)', min: 1, max: 40, def: 14, log: true, fmt: (v) => `${v.toFixed(1)} s`, hint: 'T60 of a held A2’s fundamental. Lower strings ring longer, higher ones shorter (σ ∝ f^0.6).' },
      { id: 'hf', label: 'Treble loss', min: 0, max: 16, def: 1, step: 0.05, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'How much sooner the upper partials die than the fundamental: how fast the twang fades. × 1 is what the air and the friction inside clean steel wire take; more is an old, dirty string.' },
      { id: 'stiff', label: 'Bending stiffness', min: 0, max: 4, def: 1, step: 0.01, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Scales EI. 0 = an ideal flexible string with exactly harmonic partials; the real D6 bass has B ≈ 5·10⁻⁴.' },
      { id: 'kc', label: 'Tension modulation (pitch glide)', type: 'checkbox', def: true, hint: 'Kirchhoff–Carrier: a large swing stretches the string, so the tension and pitch rise, then glide back as it decays. Strongest in the bass at full velocity.' },
      { id: 'yarn', label: 'Yarn damping', min: 20, max: 8000, def: 2000, log: true, fmt: (v) => `${v.toFixed(0)} s⁻¹`, hint: 'Drag of the wool on the nonspeaking length. After release it stops the whole string; turn it down and the released string rings on, three semitones lower.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the D6’s F1–E6: the scale carried on down to A0, and up to C8 halving the length each octave on a wire one size lighter (0.008″).' },
    ],
  },
  {
    title: 'Pickups',
    params: [
      { id: 'pickup', label: 'Pickup selector', perform: true, type: 'select', def: 'sum', options: [['lower', 'A · lower (centre) pickup'], ['upper', 'B · upper (bridge) pickup'], ['sum', 'A + B in phase'], ['diff', 'A − B out of phase']], shortLabels: ['A', 'B', 'A + B', 'A − B'], hint: 'Each pickup hears mode n as sin(nπx/L). Out of phase, the low partials the two share cancel: thin and nasal.' },
      { id: 'xLower', label: 'Lower pickup (from the tailpiece, at C4)', min: 1, max: 30, def: 10.3, step: 0.1, fmt: cm, hint: 'Partials with a node at the pickup vanish: a comb with teeth every L/x partials (the bar is slanted, 15 cm at F1 to 6 cm at E6).' },
      { id: 'xUpper', label: 'Upper pickup (from the tailpiece, at C4)', min: 0.5, max: 15, def: 2.7, step: 0.1, fmt: cm, hint: 'Close to the tailpiece every partial is weak but the high ones less so: bright and quiet.' },
      { id: 'field', label: 'Pickup field depth', min: 0.5, max: 10, def: 2, log: true, fmt: mm, hint: 'Decay length λ of the magnet’s field, Φ ∝ e^(−distance/λ). Shorter = more second-harmonic growl on loud notes.' },
      { id: 'gain', label: 'Amplifier gain', min: -12, max: 24, def: 0, step: 0.5, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`, hint: 'The D6’s volume control. The tone tabs change the level a lot (Soft alone is 13 dB quieter than Medium and Treble in the bass, 25 dB at the top); this makes it up.' },
    ],
  },
  {
    title: 'Tone tabs',
    params: [
      { id: 'soft', face: 'tab', label: 'Soft (30 kΩ ‖ 0.1 µF)', perform: true, type: 'checkbox', def: false, hint: 'Lets the lowest partials through and dulls everything above about 120 Hz: round and quiet.' },
      { id: 'medium', face: 'tab', label: 'Medium (10 kΩ ‖ 15 nF)', perform: true, type: 'checkbox', def: true, hint: 'Keeps the body of the note and softens the edge above about 1.5 kHz.' },
      { id: 'treble', face: 'tab', label: 'Treble (2 H ‖ 4.7 nF)', perform: true, type: 'checkbox', def: true, hint: 'Brings out the partials around 1.6 kHz.' },
      { id: 'brilliant', face: 'tab', label: 'Brilliant (0.6 H)', perform: true, type: 'checkbox', def: false, hint: 'Thins the bass and keeps the edge, more the higher the partial. Each tab pressed lets its own part of the sound through, and with none down the D6 is silent. Treble and Brilliant together leave a hole near 3.4 kHz.' },
    ],
  },
  {
    title: 'Mute bar',
    params: [
      { id: 'muteOn', label: 'Mute engaged (or hold Space)', perform: true, strip: true, type: 'checkbox', def: false,
        hint: 'Presses the mute bar’s felt onto every string (Space or the sustain pedal does it while held). The high partials die first, the twang most and the fundamental least, and the felt nudges the pitch up.' },
      { id: 'mute', label: 'Felt pressure', min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => `${(MUTE_K * v).toFixed(0)} N/m · ${(MUTE_R * v).toFixed(2)} N·s/m`, hint: 'The felt is a spring and a dashpot on the string, solved against every mode. It kills the high partials first and nudges the pitch up.' },
      { id: 'muteX', label: 'Felt position', min: 3, max: 60, def: 14, step: 0.5, fmt: mm, hint: 'Distance from the tailpiece. Partials with a node at the felt escape it.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'D6: both pickups, medium and treble', p: {} },
    { name: 'Funk: upper pickup, brilliant, muted', p: { pickup: 'upper', medium: false, brilliant: true, muteOn: true, mute: 0.4, gain: 9 } },
    { name: 'Half-muted: a palm barely on the strings', p: { muteOn: true, mute: 0.12, muteX: 3, t60: 40, hf: 0, gain: 1 } },
    { name: 'Reggae bubble: soft tab under the mute', p: { pickup: 'lower', soft: true, medium: false, treble: false, muteOn: true, mute: 0.35, gain: 22 } },
    { name: 'Rhythm guitar: lower pickup, brilliant alone', p: { pickup: 'lower', medium: false, treble: false, brilliant: true, gain: 8 } },
    { name: 'Finger bass: soft tab, a touch of mute', p: { pickup: 'lower', soft: true, medium: false, treble: false, muteOn: true, mute: 0.25, muteX: 10, gain: 19 } },
    { name: 'Round bass: long strings, no twang', p: { pickup: 'lower', soft: true, medium: false, treble: false, t60: 30, hf: 8, stiff: 0.2, gap: 1.4, gain: 20.5, fullRange: true, knock: 0.3 } },
    { name: 'Nylon guitar: short, warm, no metal', p: { t60: 4, hf: 16, treble: false, pickup: 'lower', xLower: 25, gain: 13 } },
    { name: 'Dark lead: upper pickup, soft tab', p: { pickup: 'upper', soft: true, medium: false, treble: false, gain: 22 } },
    { name: 'Nasal lead: pickups moved out and opposed', p: { pickup: 'diff', xLower: 22, xUpper: 9, field: 0.7, t60: 30, hf: 0.2, gain: -2 } },
    { name: 'Zither: no yarn, brilliant, endless', p: { yarn: 20, t60: 40, hf: 0, brilliant: true, medium: false, pickup: 'upper', knock: 0, gain: 4.5 } },
  ]),
  ...under('Tabs and pickups', [
    { name: 'Mellow: lower pickup, soft tab', p: { pickup: 'lower', soft: true, medium: false, treble: false, gain: 21.5 } },
    { name: 'Bright: upper pickup, treble and brilliant', p: { pickup: 'upper', medium: false, brilliant: true, gain: 2.5 } },
    { name: 'Thin: pickups out of phase', p: { pickup: 'diff', medium: false, brilliant: true, gain: -1.5 } },
    { name: 'Hollow: pickups out of phase, warm tabs', p: { pickup: 'diff', soft: true, treble: false, gain: 9.5 } },
    { name: 'All four tabs down: full, with an edge', p: { soft: true, brilliant: true, gain: -1.5 } },
    { name: 'Brilliant tab alone: all edge', p: { medium: false, treble: false, brilliant: true, gain: 8 } },
    { name: 'Upper pickup, treble tab: ready for a wah pedal', p: { pickup: 'upper', medium: false, gain: 7 } },
    { name: 'Hollow: both pickups far from the end', p: { xLower: 30, xUpper: 15, treble: false, gain: 9 } },
    { name: 'Razor: a pickup at the string’s very end', p: { pickup: 'upper', xUpper: 1.2, medium: false, brilliant: true, gap: 0.2, hf: 0, t60: 25, gain: 0.5 } },
  ]),
  ...under('Mutes, tips and wear', [
    { name: 'Muted staccato', p: { muteOn: true, mute: 0.7 } },
    { name: 'Mute pushed far in: a wooden thud', p: { muteOn: true, mute: 1, muteX: 50, pickup: 'lower', gain: 5 } },
    { name: 'Ghost notes: all knock, hardly any string', p: { knock: 2, muteOn: true, mute: 1, muteX: 45 } },
    { name: 'Worn tips: bouncing, buzzing, flat', p: { tipLoss: 0.1, tip: 0.45, press: 2.2, keyMass: 14 } },
    { name: 'Soft tips: lean on a key and it bends far', p: { tip: 0.8, wrap: 1.2 } },
    { name: 'No yarn: release rings a minor third down', p: { yarn: 30 } },
    { name: 'New strings: a long, glassy twang', p: { hf: 0.1, t60: 32 } },
    { name: 'Old strings: the twang has gone', p: { hf: 12, t60: 5 } },
    { name: 'Baroque at home: A = 415, meantone', p: { press: 2.5, pickup: 'lower', pitch: 415, temperament: 'meantone' } },
  ]),
  ...under('Physics to hear', [
    { name: 'Ideal string: no stiffness, no friction', p: { t60: 40, hf: 0, stiff: 0, kc: false } },
    { name: 'Hairline gap: bright at any touch', p: { gap: 0.2, gain: -2 } },
    { name: '2 mm gap: dull until struck hard', p: { gap: 2, gain: 4 } },
    { name: 'Pickup at half the string: no even partials at C4', p: { pickup: 'lower', xLower: 24.9 } },
    { name: 'Pressed too lightly: strings slip the anvil', p: { press: 0.5 } },
    { name: 'Leaned on with 16 N: a sour, sharp bass', p: { press: 16 } },
    { name: 'Snarl: wide swings through a short field', p: { field: 0.5, gap: 2, hf: 2, xLower: 20, gain: 4.5 } },
    { name: 'Stray harmonics: the felt far along', p: { muteOn: true, muteX: 60, gain: 6, t60: 40, hf: 0 } },
    { name: 'A felt that lets one partial through', p: { muteOn: true, mute: 1, muteX: 45, gain: 6, hf: 0.2, t60: 40 } },
  ]),
];
