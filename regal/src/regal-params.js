// regal-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pa = (v) => `${v.toFixed(0)} Pa (${(v / 9.81).toFixed(0)} mm of water)`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;

// The resonators, as Praetorius drew them (Syntagma musicum II, 1619, in its Theatrum instrumentorum): the order is
// the contract's (append only).
export const RESONATORS = [
  ['regal', 'Short cylinders (Jungfernregal)'],
  ['funnel', 'Short funnels (Trichterregal)'],
  ['apple', 'Capped balls with holes (Apfelregal)'],
  ['none', 'None: bare shallots'],
];

export const GROUPS = [
  {
    title: 'Stops',
    params: [
      { id: 'regal8', face: 'drawknob', faceLabel: 'Regal 8′', label: 'Regal 8′ (one reed a key)', perform: true, type: 'checkbox', def: true,
        hint: 'The regal itself: one beating reed a key, sounding the written pitch.' },
      { id: 'regal4', face: 'drawknob', faceLabel: 'Regal 4′', label: 'Regal 4′ (an octave up)', perform: true, type: 'checkbox', def: false,
        hint: 'A second rank of reeds an octave higher, half the size: a brighter, more singing regal.' },
      { id: 'regal16', face: 'drawknob', faceLabel: 'Sordun 16′', label: 'Sordun 16′ (an octave down)', perform: true, type: 'checkbox', def: false,
        hint: 'A rank of long reeds an octave lower, as in the bigger regals Praetorius describes: a dark, buzzing bass.' },
      { id: 'tremulant', face: 'drawknob', faceLabel: 'Tremu­lant', label: 'Tremulant', perform: true, type: 'checkbox', def: false,
        hint: 'A sprung pallet in the wind trunk that opens a vent a few times a second: the wind, and so every reed’s loudness and pitch, pulses.' },
      { id: 'tremRate', label: 'Tremulant rate', min: 3, max: 9, def: 5.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} beats/s`, showIf: (P) => P.tremulant,
        hint: 'How fast the flap beats: set by its spring and weight.' },
    ],
  },
  {
    title: 'Resonators',
    params: [
      { id: 'resonator', label: 'Resonators', perform: true, type: 'select', def: 'regal', options: RESONATORS, shortLabels: ['Cylinder', 'Funnel', 'Apple', 'None'],
        hint: 'What sits on each reed’s shallot. A regal’s resonators are a small fraction of a pipe’s length, so the tongue sets the pitch and they only colour it, each with a formant of its own: a cylinder’s nasal buzz, a funnel’s open brightness, a capped ball’s muffled hum, or the bare shallot’s raw rasp. Each kind is retuned for its reeds.' },
      { id: 'resLength', label: 'Resonator length', min: 0.6, max: 1.7, def: 1, log: true, fmt: times,
        hint: 'Each resonator longer or shorter than the voicer cut it: its formant moves, longer darker and more nasal, shorter thinner and brighter. The reeds are retuned for it. Applies to new notes.' },
    ],
  },
  {
    title: 'Wind',
    params: [
      { id: 'pressure', label: 'Wind pressure', perform: true, min: 400, max: 1000, def: 600, log: true, fmt: pa,
        hint: 'The weight on the bellows. More wind: louder, brassier and quicker to speak, since the tongue slaps harder; less, and the treble stops first. A reed sounds sharper on more wind, and the reeds are retuned as the weight changes; the wind’s own movements (a chord drawing it down, a bellows sinking, the tremulant) still move the pitch. Mod wheel up and aftertouch lean on the bellows (aftertouch up to a quarter more).' },
      { id: 'bellows', label: 'Bellows', type: 'select', def: 'hand', options: [['hand', 'Two wedge bellows, worked by hand'], ['blower', 'A steady blower and reservoir']],
        shortLabels: ['By hand', 'Blower'],
        hint: 'A regal’s two weighted wedge bellows, one sinking while the calcant raises the other: the wind gives a little as a chord comes in, rises as a bellows sinks, and shakes when the other takes over. Or a modern blower’s steady wind.' },
      { id: 'pallet', label: 'Pallet opening (how far)', min: 0.01, max: 1, def: 1, log: true, fmt: (v) => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)} %`,
        hint: 'How far a key opens its pallet, the valve between the wind and its reeds’ boots. Fully, the boot fills to the bellows’ pressure; part open, the pallet throttles the wind: a softer, duller note, and at a little the tongues barely beat. A player holds a key part way down to do this (a note’s own slide). Applies to the keys as they open.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · pallet opens in ${(3 + 27 * (1 - v) ** 2).toFixed(0)} ms`,
        hint: 'How fast the key opens the pallet: a fast pallet slams the wind into the reed’s boot and starts it sooner.' },
    ],
  },
  {
    title: 'Tongues (voicing)',
    params: [
      { id: 'curve', label: 'Tongue curve (tip off the shallot)', min: 0.3, max: 1.2, def: 0.6, step: 0.01, fmt: (v) => `${v.toFixed(2)} mm at C4`,
        hint: 'How far the voicer curved the tongue up off the shallot (scaled with the reed). More curve: the tongue swings further and slaps harder, louder and brassier. Little curve: a thin, quiet buzz. Applies to new notes.' },
      { id: 'thickness', label: 'Tongue thickness', min: 0.7, max: 1.4, def: 1, step: 0.01, fmt: times,
        hint: 'Thicker brass, recut longer to keep its note: a heavier tongue that the wind moves less, darker and slower to speak. Thinner: lighter, quicker and more fiery. Applies to new notes.' },
      { id: 'facing', label: 'Shallot facing', type: 'select', def: 'brass', options: [['brass', 'Bare brass: a hard slap'], ['leather', 'Leathered: a soft, padded close']],
        shortLabels: ['Brass', 'Leather'],
        hint: 'What the tongue beats on. Bare brass stops the tongue dead and the flow with it: a bright, buzzing regal. A leathered shallot cushions the close: rounder and quieter, as some regals and later reed stops were voiced. Applies to new notes.' },
      { id: 'q', label: 'Tongue Q (mechanical)', min: 30, max: 400, def: 120, log: true, fmt: (v) => v.toFixed(0),
        hint: 'The brass tongue’s own losses, with its wedge and tuning wire. A lossier tongue needs more wind to start. Applies to new notes.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the regal’s C2–C6: the same reeds, shallots and resonators carried on down to A0 and up to C8.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Regal 8′: short brass resonators', p: {} },
    { name: 'Brass section: leathered funnels, 16′ and 8′', p: { regal16: true, resonator: 'funnel', facing: 'leather', bellows: 'blower' } },
    { name: 'Muted horns: leathered apples, 16′ and 8′', p: { regal16: true, resonator: 'apple', facing: 'leather' } },
    { name: 'Reed bass: the Sordun 16′ alone', p: { regal8: false, regal16: true } },
    { name: 'Street organ: funnels and a quick tremulant', p: { resonator: 'funnel', regal4: true, facing: 'leather', tremulant: true, tremRate: 6.5 } },
    { name: 'Fuzz: 16′ and 8′ on bare shallots, strong wind', p: { regal16: true, resonator: 'none', pressure: 950, bellows: 'blower' } },
    { name: 'Leathered apple regal: a muffled hum', p: { facing: 'leather', resonator: 'apple' } },
    { name: 'Hollow octaves: 16′ and 4′ with nothing between', p: { regal8: false, regal16: true, regal4: true, resonator: 'apple', facing: 'leather' } },
    { name: 'Little voice: the 4′ on leather, no resonators', p: { regal8: false, regal4: true, resonator: 'none', facing: 'leather' } },
    { name: 'Bees in a box: bare 4′ tongues, hardly curved', p: { regal8: false, regal4: true, resonator: 'none', curve: 0.3 } },
  ]),
  ...under('Regals great and small', [
    { name: 'Bible regal: bare reeds that fold into a book', p: { resonator: 'none', pressure: 850, pitch: 466, temperament: 'meantone' } },
    { name: 'Regal 8′ and 4′: brighter, singing', p: { regal4: true } },
    { name: 'Charon’s regal: a growl at Hades (Orfeo, 1607)', p: { resonator: 'funnel', regal16: true, pitch: 466, temperament: 'meantone', venue: 'recital' } },
    { name: 'Great court regal: 16′, 8′ and 4′ in meantone', p: { regal16: true, regal4: true, pitch: 466, temperament: 'meantone', venue: 'recital' } },
    { name: 'Full regal: Sordun 16′, 8′ and 4′', p: { regal16: true, regal4: true } },
    { name: 'Vox humana: capped reeds and a slow tremulant', p: { resonator: 'apple', tremulant: true, tremRate: 4.5 } },
    { name: 'Rankett 16′: a humming bass (Compenius, 1610)', p: { regal8: false, regal16: true, resonator: 'apple', temperament: 'meantone' } },
    { name: 'Klein Regal 4′ alone: a tune an octave up', p: { regal8: false, regal4: true, temperament: 'meantone' } },
    { name: 'Sordun 16′ alone, leathered: a soft bassoon', p: { regal8: false, regal16: true, facing: 'leather' } },
    { name: 'Funnels at 8′ and 4′: a small brass band', p: { resonator: 'funnel', regal4: true, pressure: 775 } },
  ]),
  ...under('What sits on the reed', [
    { name: 'Funnel regal (Trichterregal): open and bright', p: { resonator: 'funnel' } },
    { name: 'Apple regal (Apfelregal): capped and muffled', p: { resonator: 'apple' } },
    { name: 'Bare shallots: the tongues alone', p: { resonator: 'none' } },
    { name: 'Long resonators: darker, more nasal', p: { resLength: 1.6 } },
    { name: 'Long funnels: a formant near the 3rd harmonic', p: { resonator: 'funnel', resLength: 1.7 } },
    { name: 'Short funnels: a formant near the 7th harmonic', p: { resonator: 'funnel', resLength: 0.6 } },
    { name: 'Regal 4′ alone, on capped balls', p: { regal8: false, regal4: true, resonator: 'apple' } },
    { name: 'Full regal on funnels: 16′, 8′ and 4′', p: { regal16: true, regal4: true, resonator: 'funnel' } },
  ]),
  ...under('Wind and pallets', [
    { name: 'Tremulant: the wind shakes the pitch', p: { tremulant: true } },
    { name: 'Slow tremulant on leather: the pitch rocks', p: { tremulant: true, tremRate: 3, facing: 'leather', regal4: true, bellows: 'blower' } },
    { name: 'Bleating: the tremulant at nine beats a second', p: { tremulant: true, tremRate: 9, regal4: true, resLength: 0.6 } },
    { name: 'Underworld: Sordun 16′, capped, a slow tremulant', p: { regal8: false, regal16: true, resonator: 'apple', tremulant: true, tremRate: 3, venue: 'cathedral', room: 0.6 } },
    { name: 'Strong wind: loud and brassy', p: { pressure: 950 } },
    { name: 'Gentle wind: slow to speak, the treble shy', p: { pressure: 450 } },
    { name: 'Steady blower: hold a chord, nothing shakes', p: { bellows: 'blower' } },
  ]),
  ...under('The tongue cutter’s bench', [
    { name: 'Leathered shallots: soft and round', p: { facing: 'leather' } },
    { name: 'Much curve: loud and brassy', p: { curve: 1.2 } },
    { name: 'Little curve: a thin, quiet buzz', p: { curve: 0.3 } },
    { name: 'Heavy tongues on leather: dark and slow', p: { thickness: 1.4, facing: 'leather' } },
    { name: 'Thin tongues on bare brass: quick and light', p: { thickness: 0.7 } },
    { name: 'Bare leathered shallots: a soft purr', p: { resonator: 'none', facing: 'leather' } },
    { name: 'Meantone regal on leather: thirds that settle', p: { temperament: 'meantone', regal4: true, facing: 'leather' } },
  ]),
];
