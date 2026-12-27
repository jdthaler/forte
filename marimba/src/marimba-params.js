// marimba-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const head = (v) => (v < 120 ? 'soft yarn' : v < 400 ? 'medium-soft yarn' : v < 1500 ? 'medium yarn' : v < 4000 ? 'hard yarn or rubber' : 'hard rubber or plastic');

export const KINDS = [['marimba', 'Marimba (1 : 4 : 10)'], ['xylophone', 'Xylophone (1 : 3)']];

export const GROUPS = [
  {
    title: 'Bars',
    params: [
      { id: 'kind', label: 'Instrument', perform: true, type: 'select', def: 'marimba', options: KINDS,
        hint: 'Both are rosewood bars over stopped tubes; they differ in how the bars are cut. The marimba’s wide, deep arch puts the first three modes at 1 : 4 : 10, two octaves and then three octaves and a third above the note: a round, mellow tone. The xylophone’s narrower bars have a shallower cut that puts the first overtone a twelfth up (1 : 3): bright and dry. On the short bars at the top of both, the overtones are left to fall closer to the note.' },
      { id: 'depth', label: 'Undercut depth', min: 0, max: 1.2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'none: a plain bar' : v === 1 ? 'tuned' : `${(v * 100).toFixed(0)} % of the tuned cut`),
        hint: 'The arch cut under each bar. Tuned (100 %), the marimba’s modes sit at 1 : 4 : 10 and the xylophone’s at 1 : 3 (less in the top octaves); a plain bar rings at 1 : 2.76 : 5.40, not a chord. Each bar is cut to the length that keeps it on pitch. Applies to the next strike.' },
      { id: 'eta', label: 'Internal friction η (of the wood)', min: 1e-3, max: 3e-2, def: 4e-3, log: true, fmt: sci,
        hint: 'The rosewood’s loss factor along the grain. Wood loses forty times more than the vibraphone’s aluminium: it is why a marimba’s note dies in a second or two and its upper partials far sooner. Lower: a ringing bar; higher: a dry, dead one.' },
    ],
  },
  {
    title: 'Resonators',
    params: [
      { id: 'tubes', label: 'Resonators (a tube under each bar)', type: 'checkbox', def: true,
        hint: 'A stopped tube under each bar, tuned to its fundamental. Off: the bar alone, a weak radiator of its own fundamental.' },
      { id: 'gap', label: 'Bar–tube gap', min: 5, max: 80, def: 28, log: true, fmt: (v) => `${v.toFixed(1)} mm`,
        hint: 'How far below the bar the tube’s mouth sits. Closer: more of the bar’s air is pushed into the tube, a louder, shorter note. Very close, the tube takes nearly all the bar’s energy and hands a little of it back.' },
      { id: 'detune', label: 'Tube tuning', min: -200, max: 200, def: 0, step: 1, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢`,
        hint: 'The tube’s own pitch relative to its bar. Off tune, it takes less energy from the bar: a quieter, longer note.' },
      { id: 'offset', label: 'Tube offset (its mouth, off centre)', min: 0, max: 0.3, def: 0, step: 0.005, fmt: (v) => (v === 0 ? 'centred' : `${(v * 100).toFixed(1)} % of the bar’s length`),
        hint: 'A stopped tube also resonates three times higher, right on a xylophone bar’s first overtone (1 : 3). But that mode rocks the bar about its centre, so a centred mouth gets nothing from it. Move the mouth towards one end and the fundamental loses its tube; on the xylophone the twelfth then stands out.' },
    ],
  },
  {
    title: 'Mallets',
    params: [
      { id: 'hardness', label: 'Mallet hardness', min: 30, max: 30000, def: 400, log: true, fmt: (v) => `${v.toFixed(0)} N at 1 mm (${head(v)})`,
        hint: 'The head’s force when squashed by 1 mm (F = Kδ^2.3). Harder heads leave the bar sooner and reach the upper modes; softer ones give a round, dark tone. Marimbists use yarn; xylophonists hard rubber or plastic.' },
      { id: 'mass', label: 'Mallet head mass', min: 5, max: 40, def: 20, step: 0.5, fmt: (v) => `${v.toFixed(1)} g`,
        hint: 'A heavier head stays on the bar longer: more fundamental, fewer upper partials.' },
      { id: 'strike', label: 'Strike point', perform: true, min: 0.02, max: 0.5, def: 0.475, step: 0.005, fmt: (v) => (v >= 0.5 ? 'the centre' : `${(v * 100).toFixed(1)} % from the end`),
        hint: 'At the centre, mode 2 has a node and stays silent. At the end every mode speaks; on mode 1’s node (about 20 %) the fundamental drops out.' },
      { id: 'across', label: 'Off the centre line', min: 0, max: 0.9, def: 0.1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the half-width`,
        hint: 'Striking towards a long edge twists the bar: its torsional modes join in.' },
      { id: 'speedMax', label: 'Mallet speed (at full velocity)', min: 0.5, max: 5, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)} m/s`,
        hint: 'The head’s speed for velocity 1. Faster strikes squash the head further and stiffen the contact: louder and brighter, not just louder.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the mallet’s speed, Mallet speed × this. The head stiffens as it squashes, so a faster mallet leaves sooner: louder, with more of the upper partials.' },
    ],
  },
  {
    title: 'Roll',
    params: [
      { id: 'roll', label: 'Roll', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} % of the stroke`),
        hint: 'A bar can’t be made to sustain, so a marimbist rolls: held notes are struck again and again, the two mallets in turn, at this fraction of the first stroke. The mod wheel sets it.' },
      { id: 'rollRate', label: 'Roll speed', min: 4, max: 24, def: 12, step: 0.5, fmt: (v) => `${v.toFixed(1)} strokes/s`,
        hint: 'Strokes per second, both mallets together. Marimbists roll slower in the bass, where a bar rings longer.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Marimba', [
    { name: 'Marimba: medium yarn mallets', p: {} },
    { name: 'Bass marimba: great soft heads for the low bars', p: { hardness: 70, mass: 35, gap: 5, strike: 0.5, eta: 0.0025, across: 0, speedMax: 2.1 } },
    { name: 'Marimba rolled: a chorale', p: { roll: 0.55, rollRate: 10, hardness: 200 } },
    { name: 'Rubber mallets: a cutting lead', p: { hardness: 4000, mass: 9, strike: 0.3, gap: 5, across: 0.25, speedMax: 4 } },
    { name: 'Lullaby: soft heads on wood that rings', p: { hardness: 110, strike: 0.5, across: 0, eta: 0.0012, gap: 50 } },
    { name: 'Muffled bass: heavy heads on dead wood', p: { eta: 0.02, hardness: 250, mass: 40, gap: 5, strike: 0.5, speedMax: 2.2 } },
    { name: 'Bass roll: soft, heavy mallets', p: { hardness: 60, mass: 30, strike: 0.5, roll: 0.6, rollRate: 8, speedMax: 3 } },
    { name: 'Pulse: hold a chord, hear sixteenths at 120', p: { roll: 0.85, rollRate: 8, hardness: 1200, gap: 5, strike: 0.35, speedMax: 2.5 } },
  ]),
  ...under('Xylophone', [
    { name: 'Xylophone: hard plastic mallets', p: { kind: 'xylophone', hardness: 12000, mass: 12, strike: 0.45, speedMax: 2.3 } },
    { name: 'Ragtime solo: hard mallets, dry bars', p: { kind: 'xylophone', hardness: 25000, mass: 16, strike: 0.33, gap: 5, eta: 0.007, speedMax: 2.2 } },
    { name: 'Xylophone with yarn mallets', p: { kind: 'xylophone' } },
    { name: 'Xylophone tremolo', p: { kind: 'xylophone', hardness: 12000, mass: 12, strike: 0.45, roll: 0.75, rollRate: 14, speedMax: 2.3 } },
    { name: 'Xylophone, tubes off centre: the twelfth sings', p: { kind: 'xylophone', offset: 0.3, strike: 0.33, gap: 5, hardness: 8000, mass: 12, eta: 0.001, speedMax: 2.7 } },
    { name: 'Xylophone without tubes: bare and dry', p: { kind: 'xylophone', hardness: 30000, mass: 10, tubes: false, strike: 0.1, speedMax: 3.2 } },
  ]),
  ...under('Wooden bars around the world', [
    { name: 'Amadinda of Buganda: logs on banana stems', p: { kind: 'xylophone', tubes: false, depth: 0.15, strike: 0.03, hardness: 25000, mass: 30, eta: 0.01, speedMax: 1.7, temperament: 'custom', tuningRoot: 6, cents2: 40, cents4: 80, cents7: 20, cents9: 60 } },
    { name: 'Ranat ek, hard mallets: seven equal steps', p: { kind: 'xylophone', depth: 0.6, gap: 80, hardness: 20000, mass: 10, eta: 0.007, strike: 0.4, speedMax: 1.9, temperament: 'custom', cents2: -28.57, cents4: -57.14, cents5: 14.29, cents7: -14.29, cents9: -42.86, cents11: -71.43 } },
    { name: 'Ranat ek, padded mallets: for slower tunes', p: { kind: 'xylophone', depth: 0.6, gap: 80, hardness: 400, mass: 16, eta: 0.007, strike: 0.4, speedMax: 2.2, temperament: 'custom', cents2: -28.57, cents4: -57.14, cents5: 14.29, cents7: -14.29, cents9: -42.86, cents11: -71.43 } },
    { name: 'Marimba de chonta: palm wood over bamboo', p: { eta: 0.014, depth: 0.5, gap: 6, hardness: 2000, mass: 20, strike: 0.4, speedMax: 3.5, temperament: 'custom', cents2: -28.57, cents4: -57.14, cents5: 14.29, cents7: -14.29, cents9: -42.86, cents11: -71.43 } },
    { name: 'Straw fiddle, 1830s: crude bars, spoon sticks', p: { kind: 'xylophone', depth: 0, tubes: false, hardness: 30000, mass: 7, eta: 0.012, strike: 0.35, speedMax: 1.7 } },
    { name: 'Txalaparta: two planks, heavy wooden sticks', p: { tubes: false, depth: 0, eta: 0.01, hardness: 15000, mass: 40, strike: 0.4, speedMax: 3.2 } },
  ]),
  ...under('Played another way', [
    { name: 'Marimba with xylophone mallets', p: { hardness: 12000, mass: 12 } },
    { name: 'Struck near the long edge: the bars twist', p: { across: 0.85, hardness: 1500 } },
    { name: 'Slow roll: five strokes you can count', p: { roll: 0.8, rollRate: 5, hardness: 180, mass: 18, speedMax: 4 } },
    { name: 'Storm: hard mallets rolled on bare bars', p: { roll: 1, rollRate: 18, hardness: 9000, mass: 30, strike: 0.05, eta: 0.002, across: 0.6, tubes: false, speedMax: 1.7 } },
    { name: 'Wooden organ: rolled until the strokes vanish', p: { roll: 0.6, rollRate: 24, eta: 0.001, hardness: 130, mass: 16, strike: 0.5, across: 0, gap: 40, speedMax: 3.2 } },
  ]),
  ...under('Built another way', [
    { name: 'Dry wood: a dead, lossy bar', p: { eta: 0.025 } },
    { name: 'A ringing bar: low-loss wood', p: { eta: 0.0012 } },
    { name: 'Woodblocks: short plain bars, no tubes', p: { depth: 0, tubes: false, eta: 0.03, hardness: 20000, mass: 20, strike: 0.4, across: 0.5, speedMax: 3.1 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Tubes pressed close: bar and tube trade energy', p: { gap: 5 } },
    { name: 'Tubes a semitone sharp', p: { detune: 100 } },
    { name: 'Struck at the node: the fundamental drops out', p: { strike: 0.2, hardness: 1500 } },
    { name: 'Plain bars, 1 : 2.76 : 5.40', p: { depth: 0 } },
    { name: 'No resonators: the bars alone', p: { tubes: false } },
    { name: 'Cut too deep: 1 : 4.4 : 13', p: { depth: 1.18, hardness: 4000, strike: 0.35 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Plain bars that hardly lose: a stony ring', p: { kind: 'xylophone', depth: 0, eta: 0.001, tubes: false, hardness: 20000, strike: 0.1, speedMax: 2.1 } },
    { name: 'Wood that hardly loses, over low tubes: 7 s', p: { eta: 0.001, gap: 80, hardness: 900 } },
    { name: 'Glass xylophone: no loss, tubes out of tune', p: { kind: 'xylophone', eta: 0.001, hardness: 20000, mass: 10, strike: 0.12, detune: 80, speedMax: 2.3 } },
  ]),
];
