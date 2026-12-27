// dunes-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
// Folk and Ward's (1957) words for a sand's sorting, by its spread in φ units
export const SORTING_WORDS = [[0.35, 'very well sorted'], [0.5, 'well sorted'], [0.71, 'moderately well sorted'], [1, 'moderately sorted'], [2, 'poorly sorted'], [Infinity, 'very poorly sorted']];
export const sortingWord = (v) => SORTING_WORDS.find(([top]) => v < top)[1];

export const GROUPS = [
  {
    title: 'What sets the pitch',
    params: [
      { id: 'theory', label: 'Theory', type: 'select', def: 'grains', perform: true,
        options: [['grains', 'The grains, in step (Douady, Andreotti)'], ['layer', 'The dune’s layer, a waveguide (Vriend, Hunt)']], shortLabels: ['Grains', 'Layer'],
        hint: 'How dunes sing is still argued over, so this plays both sides. Grains: the avalanche’s sheared grains collide 0.4·√(g/d) times a second, and above a threshold the flowing layer’s own vibration pulls them into step, so the note is set by the grain size d (each key is a sand). Layer: the avalanche’s grains rattle at random, and a dry loose layer over firmer sand traps the waves and rings at its depth’s note (each key is a layer depth), with no threshold.' },
      { id: 'layerQ', label: 'Layer Q (how well it traps)', min: 5, max: 100, def: 30, log: true, fmt: (v) => v.toFixed(v < 10 ? 1 : 0),
        showIf: (P) => P.theory === 'layer',
        hint: 'How well the layer keeps its waves as they bounce between the dune’s surface and the firmer sand below: they leak away, down to 1/e, in Q/π cycles. High is a clear note; low is a breathy, wide drone.' },
    ],
  },
  {
    title: 'Sand',
    params: [
      { id: 'sorting', label: 'Sorting (grain-size spread)', min: 0.1, max: 1.5, def: 0.3, step: 0.01, fmt: (v) => `${v.toFixed(2)} φ, ${sortingWord(v)}`,
        showIf: (P) => P.theory === 'grains', hint: 'How much the grains’ sizes spread, as geologists measure it (Folk and Ward’s σ in φ, log₂ units of size). Smaller grains shear faster, so a spread of sizes is a spread of the grains’ own frequencies, which the avalanche must pull into step. Singing dunes are very well sorted; a poorly sorted sand only hisses, unless it is sieved. In the layer’s theory it changes nothing: the grains rattle at random anyway.' },
      { id: 'damp', label: 'Water in the sand', min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v < 0.005 ? 'bone dry' : `${v.toFixed(2)} % by weight`),
        hint: 'Dunes fall silent after rain. Water bridges between the grains make them stick and soak up their collisions, so the coupling that pulls them into step weakens (by e for every 0.15 % in this model, our choice of scale) and the threshold climbs out of reach. The hiss of the sliding sand quietens too, and in the layer’s theory the rattle that rings the layer.' },
      { id: 'contact', label: 'Collision length', min: 0.1, max: 0.5, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of a cycle`,
        hint: 'How long each push between sliding grain layers lasts, as a fraction of the cycle. Short pushes are a train of knocks, rich in harmonics: a buzzing boom. Long ones are close to a sine: a pure hum, like a cello’s open string far away. It changes nothing in the layer’s theory.' },
    ],
  },
  {
    title: 'Avalanche',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys go down: how fast the avalanche runs.' },
      { id: 'speed', label: 'Avalanche speed (full velocity)', min: 0.1, max: 2.5, def: 1, step: 0.01, fmt: (v) => `${v.toFixed(2)} m/s`,
        hint: 'How fast the sand slides down the slip face on a key struck as hard as it goes; the softest key runs it at 0.3 of this. Twice the speed is about 6 dB louder, and the grains fall into step sooner. People sliding down Dumont Dunes on their seats ran avalanches at 1 to 2 m/s. In the grains’ theory a dune’s sand starts to sing only above a speed: 0.23 m/s in the field at Tarfaya, Morocco, here for the default sand.' },
      { id: 'push', label: 'Push (more sand)', min: 0, max: 1, def: 0, step: 0.01, perform: true, fmt: pct,
        hint: 'Pushing more sand down the face (the mod wheel; aftertouch on one key, MPE slide too): the avalanche runs up toward its full speed whatever the velocity, so a soft note swells to a loud one, and in sand too mixed or too damp for a soft key to sing it crosses the threshold and starts to.' },
      { id: 'stop', label: 'Stopping time', min: 0.1, max: 3, def: 0.5, step: 0.01, fmt: (v) => `${v.toFixed(2)} s`,
        hint: 'How long the avalanche takes to come to rest once the key is up. As it slows, the coupling falls below the threshold and the grains fall out of step: the song breaks up into a rumble before it stops.' },
      { id: 'hiss', label: 'Sliding hiss', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct,
        hint: 'The rustle of the sliding sand: grains knocking at random, too short and too many to make a note. It grows with the avalanche’s speed.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.15, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Desert sand, very well sorted: in step', p: {} },
    { name: 'Dune bass: a pure hum that stops at once', p: { contact: 0.5, sorting: 0.1, hiss: 0, stop: 0.12, speed: 1.3 } },
    { name: 'Buzzing drone: short knocks, perfect sand', p: { contact: 0.1, sorting: 0.1, hiss: 0.15, speed: 1.4, stop: 0.3 } },
    { name: 'Breathy organ: a layer that traps its waves', p: { theory: 'layer', layerQ: 100, hiss: 0.05, stop: 0.15, speed: 1.3 } },
    { name: 'Shimmering choir: grains half in step', p: { sorting: 0.9, speed: 1.1, contact: 0.35, hiss: 0.1, stop: 1.2 } },
    { name: 'Desert wind: an avalanche with no edge', p: { theory: 'layer', layerQ: 5, hiss: 0.6, stop: 3, speed: 0.9 } },
    { name: 'Short knocks, dead stop: a bass to play tunes on', p: { sorting: 0.12, contact: 0.14, hiss: 0, stop: 0.12, speed: 1.3 } },
    { name: 'Damp sand shaker: only the rustle', p: { sorting: 1.5, damp: 0.15, contact: 0.5, hiss: 1, speed: 2.5, stop: 0.1 } },
  ]),
  ...under('Dunes and beaches', [
    { name: 'Tarfaya, Morocco: one clear note (G♯2)', p: { sorting: 0.1, contact: 0.2, speed: 0.7, stop: 1.2, hiss: 0.2 } },
    { name: 'Al-Askharah, Oman: mixed sand, a smear of pitches', p: { sorting: 0.52, contact: 0.2, speed: 0.55, stop: 1.2, hiss: 0.35 } },
    { name: 'Oman’s sand, sieved, in the laboratory', p: { sorting: 0.13, contact: 0.35, stop: 0.15, hiss: 0.05 } },
    { name: 'Squeaking beach: short, high footsteps', p: { stop: 0.1, sorting: 0.15, speed: 2.2, contact: 0.12, hiss: 0.1 } },
    { name: 'An ordinary dune: a rush of sand and no song', p: { sorting: 1.5, damp: 0.15, hiss: 1, speed: 2.5 } },
  ]),
  ...under('What the song is likened to', [
    { name: 'Drums in the sand', p: { sorting: 0.6, contact: 0.1, speed: 1.3, stop: 2, hiss: 0.1 } },
    { name: 'Propeller plane: loud, buzzing, all in step', p: { contact: 0.1, sorting: 0.2, speed: 1.8, hiss: 0.15, stop: 1.5 } },
    { name: 'A cello’s open string, far away', p: { sorting: 0.15, contact: 0.5, speed: 0.7, stop: 2, hiss: 0, venue: 'hall', room: 0.4 } },
  ]),
  ...under('How the sand slides', [
    { name: 'Just under the threshold: it only mutters', p: { speed: 0.32 } },
    { name: 'Just over the threshold: the grains fall in step', p: { speed: 0.4 } },
    { name: 'A long avalanche, slow to stop', p: { stop: 2.5 } },
    { name: 'Landslide: a coarse roar, slow to settle', p: { sorting: 1.5, speed: 2.2, contact: 0.12, stop: 3, hiss: 0.7 } },
    { name: 'Lean on the key: a hiss that breaks into song', p: { sorting: 0.9, speed: 1.8, velocity: 0.3, hiss: 1, stop: 1 } },
  ]),
  ...under('Sand and water', [
    { name: 'Moderately sorted: a rougher song', p: { sorting: 0.6 } },
    { name: 'Poorly sorted: it only hisses', p: { sorting: 1.5 } },
    { name: 'Badly sorted sand, run fast enough to sing', p: { sorting: 1.2, speed: 2.2 } },
    { name: 'Sieved sand: slow, and in step at once', p: { sorting: 0.1, speed: 0.4 } },
    { name: 'Damp after rain: the song dies', p: { damp: 0.3 } },
    { name: 'Damp sand, run fast: the song comes back', p: { damp: 0.25, speed: 2.5 } },
    { name: 'Short collisions: a buzzing boom', p: { contact: 0.12 } },
    { name: 'Long collisions: a pure hum', p: { contact: 0.45 } },
    { name: 'No hiss: only the song', p: { hiss: 0 } },
  ]),
  ...under('The other theory: the dune’s layer', [
    { name: 'Dumont Dunes’ layer: the waveguide sings', p: { theory: 'layer' } },
    { name: 'The same slow slide on a layered dune: it sings', p: { theory: 'layer', speed: 0.3, layerQ: 60 } },
    { name: 'A leaky layer: a breathy drone', p: { theory: 'layer', layerQ: 8 } },
    { name: 'Sliding down Dumont’s face at 2 m/s', p: { theory: 'layer', speed: 2, stop: 2.5, layerQ: 45, hiss: 0.15 } },
  ]),
];
