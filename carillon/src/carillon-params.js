// carillon-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(1)}×10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`; };
const face = (v) => (v >= 150 ? 'iron' : v >= 70 ? 'bronze or brass' : v >= 15 ? 'hard insert' : v >= 4 ? 'hardwood or nylon insert' : 'soft insert');

export const GROUPS = [
  {
    title: 'Bells',
    params: [
      { id: 'profile', label: 'Bell profile', type: 'select', def: 'minor', options: [['minor', 'Minor-third bells (Hemony tradition)'], ['major', 'Major-third bells (Eijsbouts–TU Eindhoven)']],
        shortLabels: ['Minor third', 'Major third'],
        hint: 'The rib, the bell’s cross-section, tuned by the FEM: hum, prime, tierce, quint and nominal at 0.5 : 1 : 1.2 : 1.5 : 2, or with the tierce a major third up, 1.25. Applies to the next strike of each bell.' },
      { id: 'historic', label: 'Historic, untuned bells', min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'tuned (Simpson)' : `${(v * 100).toFixed(0)} % of a typical casting error`),
        hint: 'Bells as cast and never tuned: each region of the wall a few per cent off (seeded per bell), so every partial moves its own way against the nominal, and the casting is less round. Applies to the next strike.' },
      { id: 'asym', label: 'Asymmetry ε', min: 0, max: 3, def: 0.2, step: 0.01, fmt: (v) => `${v.toFixed(2)} % of the wall’s mass`,
        hint: 'An uneven wall, ε·cos 2mθ for every family m, splits each pair of modes by Δf/f ≈ εκ/2: the partials beat (warble). 0 = a perfectly round bell.' },
      { id: 'eta', label: 'Bronze loss factor η', min: 5e-5, max: 2e-3, def: 1e-4, log: true, fmt: sci,
        hint: 'Internal friction of the bronze, σ = πfη. Less: the hum rings on far longer. The partials from the quint up change less, since the air takes most of their energy.' },
      { id: 'fullRange', label: 'Full range (F2–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the four-octave C3–C7 compass: the bass rib cast larger down to F2 (a 4.6 m, 66 t bell; the largest ever hung in a carillon, a C3, is 3.1 m and 19 t) and the treble rib smaller up to C8.' },
    ],
  },
  {
    title: 'Clapper',
    params: [
      { id: 'hardness', label: 'Clapper face', min: 1, max: 210, def: 200, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} GPa (${face(v)})`,
        hint: 'Young’s modulus of the clapper where it hits. Iron (200 GPa) makes a short, hard impact that rings the upper partials; a softer insert stays on longer and the bell sounds rounder.' },
      { id: 'clapMass', label: 'Clapper mass', min: 0.5, max: 12, def: 6, step: 0.1, fmt: (v) => `${v.toFixed(1)} % of the bell’s`,
        hint: 'The ball’s effective mass on its pendulum. Heavier: longer contact, louder, darker.' },
      { id: 'strikeHeight', label: 'Strike height', min: 0.04, max: 0.45, def: 0.115, step: 0.005, fmt: (v) => `${(v * 100).toFixed(1)} % of the height above the lip`,
        hint: 'Where the ball hits the inside of the bell. The soundbow (about 12 %) wakes the rim partials; higher, on the waist, the prime and quint (whose motion is there) gain on the nominal.' },
      { id: 'strikeAngle', label: 'Strike angle', min: 0, max: 90, def: 20, step: 0.5, fmt: (v) => `${v.toFixed(1)}° from the heavy side`,
        showIf: (P) => P.asym > 0, hint: 'Where round the bell the clapper hits, from the asymmetry’s axis. On an axis of a doublet only one of its pair rings (no warble); between them both do, and beat.' },
      { id: 'speedMax', label: 'Clapper speed at full velocity', min: 0.2, max: 4, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} m/s`,
        hint: 'How fast a full baton stroke throws the ball against the bell. Faster: louder, a shorter contact and a brighter sound.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): C4’s clapper flies at Clapper speed at full velocity × this, and a smaller bell’s lighter clapper faster, though with less energy, as its baton takes less force. Hertz’s contact is shorter the faster it lands, so a harder stroke is louder and a little brighter.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'distance', label: 'Distance from the tower', perform: true, min: 10, max: 600, def: 30, log: true, fmt: (v) => `${v.toFixed(0)} m`,
        hint: 'Spreading (1/r) and air absorption (ISO 9613-1, 15 °C, 70 % humidity): from across a town square the upper partials fade and the bells sound darker.' },
      { id: 'around', label: 'Listener round the bell', min: 0, max: 90, def: 0, step: 0.5, fmt: (v) => `${v.toFixed(1)}° from the strike point`,
        hint: 'Each partial radiates in a pattern with 2m lobes round the bell; moving round changes which member of each doublet you hear and how they beat.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Belfry and square', min: 0, max: 1, def: 0.15, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Concert carillon: minor-third bells, iron clappers', p: {} },
    { name: 'Choir of bells: a soft pad on round bells', p: { hardness: 1.5, clapMass: 12, asym: 0, eta: 5e-5, speedMax: 3, strikeHeight: 0.12, distance: 15 } },
    { name: 'Major-third bells, soft clappers: for chords', p: { profile: 'major', hardness: 3, asym: 0, strikeHeight: 0.09, eta: 6e-5, speedMax: 2.5 } },
    { name: 'Bourdon: great bells to F2, heavy soft clapper', p: { fullRange: true, clapMass: 10, hardness: 3, strikeHeight: 0.13, eta: 6e-5, asym: 0.35, strikeAngle: 22.5, speedMax: 3 } },
    { name: 'Tapped on the lip: thin and glassy', p: { strikeHeight: 0.04, clapMass: 0.5, speedMax: 3, hardness: 210 } },
    { name: 'Lossy bronze: short notes, clean tunes', p: { eta: 0.002 } },
    { name: 'Heard inside the cathedral', p: { venue: 'cathedral', room: 0.8, distance: 100, hardness: 25, speedMax: 3, clapMass: 9 } },
  ]),
  ...under('Bells of the past', [
    { name: 'Utrecht, 1664: Hemony bells in meantone', p: { temperament: 'meantone', pitch: 415, distance: 100, room: 0.2 } },
    { name: 'Utrecht before 1972: worn out of tune', p: { historic: 0.35, asym: 0.8, strikeAngle: 11.25, temperament: 'meantone', pitch: 415, distance: 60 } },
    { name: 'Historic bells, never tuned', p: { historic: 1 } },
    { name: 'The great hour bell: play the low E', p: { clapMass: 4, distance: 60, speedMax: 1.5, historic: 0.6, asym: 1.5, strikeAngle: 22.5 } },
    { name: 'Russian zvon: bells left as they were cast', p: { historic: 1, asym: 1.5, clapMass: 8, distance: 25, speedMax: 1.5 } },
  ]),
  ...under('Built another way', [
    { name: 'Major-third bells (Eijsbouts–Eindhoven)', p: { profile: 'major' } },
    { name: 'Major-third bells, warbling', p: { profile: 'major', asym: 0.6, strikeAngle: 11.25 } },
    { name: 'Warbling bells: struck between the nominal’s axes', p: { asym: 0.6, strikeAngle: 11.25 } },
    { name: 'The same bells struck on an axis: no warble', p: { asym: 0.6, strikeAngle: 0 } },
    { name: 'Bass bells down to a 66-tonne F2', p: { fullRange: true, clapMass: 9, hardness: 30, speedMax: 2, distance: 40, room: 0.3 } },
  ]),
  ...under('The clapper', [
    { name: 'Soft clapper inserts', p: { hardness: 4, speedMax: 2 } },
    { name: 'Heavy clappers', p: { clapMass: 12 } },
    { name: 'Light clappers (1 % of the bell): thin, bright', p: { clapMass: 1 } },
    { name: 'Muffled for mourning: leather on the clappers', p: { hardness: 1.5, clapMass: 10, speedMax: 2, distance: 25 } },
    { name: 'Muffled clappers: the hum, and little else', p: { hardness: 1, clapMass: 12, speedMax: 2.5 } },
  ]),
  ...under('Where you listen', [
    { name: 'Across the town square (300 m)', p: { distance: 300, room: 0.3 } },
    { name: 'Heard from the side (90°): octaves, no third', p: { asym: 0, around: 90 } },
    { name: 'Heard from 45°: the hum and prime fall silent', p: { asym: 0, around: 45 } },
    { name: 'Heard from 22.5°: the nominal falls silent', p: { asym: 0, around: 22.5 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Struck high up: hum, prime and quint, 1 : 2 : 3', p: { strikeHeight: 0.45, asym: 0.1 } },
    { name: 'Struck at 22 % of the height: no prime', p: { strikeHeight: 0.22 } },
    { name: 'Uneven bells (3 %): every partial beats', p: { asym: 3, strikeAngle: 15 } },
    { name: 'The hum throbs while the nominal holds still', p: { asym: 1.2, strikeAngle: 22.5 } },
  ]),
];
