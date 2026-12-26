// glass-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Finger',
    params: [
      { id: 'press', label: 'Finger pressure', perform: true, min: 0.1, max: 20, def: 6, log: true, fmt: (v) => `${v.toFixed(1)} × speaking threshold`, hint: 'Normal force, as a multiple of each bowl’s threshold (velocity scales it 0.6–1.4×). Below 1 the skin just slides; above, the bowl swells in faster the harder you press; far above, the skin squeals in the higher modes. MIDI aftertouch presses harder.' },
      { id: 'rub', label: 'Finger below the rim', min: 0, max: 10, def: 0, step: 0.5, fmt: (v) => (v < 0.25 ? 'at the rim' : `${v.toFixed(1)}° below the rim`), hint: 'Where the finger rubs: at the rim, or lower on the wall, where the bowl moves less and turns slower under it. Lower, the higher families fall away first: a note a little darker, as loud, and slower to speak; past about 7° most bowls played gently stay silent. Moves a sounding bowl.' },
      { id: 'wet', label: 'Skin moisture', min: 0, max: 1, def: 0.85, step: 0.01, fmt: (v) => `${v < 0.25 ? 'dry' : v < 0.6 ? 'damp' : 'wet'} · ${pct(v)}`, hint: 'Wet skin on clean glass grabs: its friction falls steeply with slip speed. Dry fingers only whisper.' },
      { id: 'v0', label: 'Stribeck speed v₀', min: 0.05, max: 2, def: 0.5, log: true, fmt: (v) => `${(v * 100).toFixed(0)} cm/s`, hint: 'Slip speed over which wet-skin friction falls from static to sliding. The rims move at 10–40 cm/s.' },
      { id: 'rough', label: 'Skin ridges (friction noise)', min: 0, max: 0.1, def: 0.02, step: 0.001, fmt: pct, hint: 'Random friction from fingerprint ridges passing the rim: a breath of hiss, and the seed each note grows from. For wet skin; drier ridges catch more (up to 6×).' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How firmly the finger lands.' },
    ],
  },
  {
    title: 'Spindle',
    params: [
      { id: 'speed', label: 'Treadle speed', perform: true, min: 0.1, max: 3, def: 0.5, log: true, fmt: (v) => `${v.toFixed(2)} rev/s · ${(v * 60).toFixed(0)} rpm`, hint: 'Rim speed under the finger (how loud a bowl can sing) and the warble rate. Too fast and the big bowls cannot hold their pattern still.' },
      { id: 'treadle', label: 'Treadle unevenness', min: 0, max: 0.3, def: 0.06, step: 0.005, fmt: pct, hint: 'Speed swing once per turn from the foot’s push, smoothed by the flywheel.' },
    ],
  },
  {
    title: 'Glass',
    params: [
      { id: 'split', label: 'Doublet split (irregularity)', min: 0, max: 40, def: 12, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢`, hint: 'Uneven walls split each mode in two. Turning under the finger, the bowl offers it each in turn: a warble of ±half the split at 4× the rotation rate. Above about 25 ¢ the upper bowls need more pressure to speak.' },
      { id: 'loss', label: 'Glass loss factor', min: 3e-5, max: 3e-3, def: 4e-4, log: true, fmt: (v) => `η = ${(v * 1e4).toFixed(1)}·10⁻⁴ (Q ${(1 / v).toFixed(0)})`, hint: 'Internal friction of the glass: how long a bowl rings after the finger lifts. The sound it sends out ends its ringing too, a small bowl’s most.' },
      { id: 'water', label: 'Water in the bowls', min: 0, max: 0.8, def: 0, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the depth`, hint: 'Liquid moving with the wall lowers every bowl (French 1983), most when filled near the rim. Nothing retunes. Very full bowls jump to the (3,0) mode.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the F3–A6 compass: Franklin’s scale of bowls carried on, down to a 15-inch bowl at A0 and up to a 1.7-inch one at C8, each walled to sound its note.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Franklin’s armonica', p: {} },
    { name: 'Pure quartz bowls on a motor', p: { loss: 3e-5, split: 3, treadle: 0, speed: 0.6 } },
    { name: 'Glass choir in a cathedral', p: { loss: 4e-5, split: 16, press: 5, speed: 0.4, rough: 0.05, room: 0.6, venue: 'cathedral' } },
    { name: 'Slow foot, light fingers: soft and steady', p: { press: 5, speed: 0.35, loss: 0.0002, split: 8 } },
    { name: 'Singing vibrato: wavy bowls, a quick treadle', p: { split: 34, speed: 1, press: 12, treadle: 0.03 } },
    { name: 'Rubbed below the rim, firmly: full and calm', p: { rub: 3.5, press: 9, split: 4, speed: 0.6 } },
    { name: 'Quick wet fingers: a tune at walking pace', p: { press: 5.5, loss: 0.0025, rough: 0.1, speed: 0.55, wet: 0.95, split: 3 } },
    { name: 'Breath on the glass: half-dry fingers', p: { rough: 0.1, wet: 0.5, press: 12, speed: 0.35, loss: 0.0002 } },
  ]),
  ...under('Glasses of the past', [
    { name: 'Musical glasses tuned with water, pre-Franklin', p: { water: 0.45, split: 8, treadle: 0, speed: 0.7, loss: 0.0006 } },
    { name: 'A few wine glasses, a third full', p: { speed: 0.8, split: 10, treadle: 0.2, loss: 0.0008, press: 10, rough: 0.06, water: 0.3 } },
    { name: 'Uneven tavern glasses: a wobble, soon silent', p: { split: 35, loss: 0.0015, speed: 0.8, treadle: 0, press: 10 } },
    { name: 'Wine glasses spun quickly: a light vibrato', p: { speed: 1, split: 20, treadle: 0, press: 10 } },
  ]),
  ...under('Played another way', [
    { name: 'Lazy treadle: a slow warble', p: { speed: 0.25 } },
    { name: 'Fast treadle: the big bowls struggle', p: { speed: 1.2 } },
    { name: 'Chalk on wet fingers: the bowls catch at once', p: { wet: 1, press: 4.5, rough: 0.05, v0: 0.3 } },
    { name: 'Rubbed below the rim: a darker voice', p: { rub: 4, press: 7, split: 16, speed: 0.6 } },
    { name: 'Ridged fingertips: a breath of hiss', p: { rough: 0.08 } },
    { name: 'Half-dry fingers: a chirp, then the note', p: { wet: 0.5, press: 14, rough: 0.05 } },
    { name: 'Damp fingers: half breath, half note', p: { wet: 0.55, rough: 0.1, press: 8 } },
    { name: 'Dry fingers: no grip', p: { wet: 0.1, press: 20 } },
  ]),
  ...under('Built another way', [
    { name: 'Perfect bowls, even treadle: no warble', p: { split: 0, treadle: 0 } },
    { name: 'Badly blown bowls: a deep warble', p: { split: 30, press: 8 } },
    { name: 'Lead crystal: rings for ages', p: { loss: 1e-4 } },
    { name: 'Lossy glass: the bowls stop soon after the finger', p: { loss: 0.002 } },
    { name: 'Bowls half full of water', p: { water: 0.5 } },
    { name: 'Nearly full bowls: a scale stretched wide', p: { water: 0.6, press: 5, split: 8 } },
    { name: 'Whole keyboard: bowls for all 88 keys', p: { fullRange: true, press: 5, loss: 0.0002 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Finger lifted: the note circles round you', p: { split: 0, treadle: 0, loss: 0.0001 } },
    { name: 'Just past the threshold: notes slow to come', p: { press: 3.2, rough: 0.04 } },
    { name: 'Slowly turning: the pitch wanders ±14 ¢', p: { split: 30, speed: 0.3, v0: 0.42, press: 7.5 } },
    { name: 'Barely turning: every bowl sings its next mode', p: { speed: 0.1, v0: 0.1, split: 4 } },
    { name: 'A seasick foot: pitch and loudness both sway', p: { treadle: 0.3, split: 30, speed: 0.35, v0: 0.4 } },
    { name: 'Pressing hard: the bass bowls squeal', p: { press: 10, speed: 0.25 } },
    { name: 'Fast bowls, uneven glass: a vibrato', p: { split: 40, speed: 1.2, v0: 0.8, press: 14 } },
  ]),
];
