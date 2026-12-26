// planets-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const deg = (v) => `${v.toFixed(0)}°`;

export const PLANET_OPTIONS = [
  ['earth', 'Earth'],
  ['mars', 'Mars'],
  ['moon', 'Moon'],
];
export const MECHANISMS = [
  ['thrust', 'Megathrust (a fault dipping 10°)'],
  ['strikeslip', 'Strike-slip (a vertical fault)'],
  ['normal', 'Normal fault (dipping 45°)'],
  ['explosion', 'Explosion or impact (no fault)'],
];
export const SENSORS = [
  ['displacement', 'Up and down: how far the ground moves'],
  ['vertical', 'Up and down: how fast (a seismometer)'],
  ['gravimeter', 'Gravity (a gravimeter)'],
  ['horizontal', 'North (left) and east (right): how far'],
];

export const GROUPS = [
  {
    title: 'Planet',
    params: [
      { id: 'planet', label: 'Planet', type: 'select', options: PLANET_OPTIONS, def: 'earth', perform: true, strip: true,
        hint: 'Earth is PREM, the reference Earth its free oscillations helped build. Mars and the Moon are models built from what InSight and Apollo measured: nobody has yet recorded either ring.' },
      { id: 'spin', label: 'Spin (× its own)', min: 0, max: 10, def: 1, step: 0.01, perform: true, fmt: (v) => `${v.toFixed(2)}×`,
        hint: 'The planet’s rotation splits each tone into 2l + 1, which beat: the Earth’s gravest, ₀S₂, into five, each a quarter of a semitone from the next. 0 stops it; the Moon, turning once a month, hardly splits at all.' },
      { id: 'atten', label: 'Attenuation (× its own)', min: 0.1, max: 4, def: 1, log: true, fmt: (v) => `${v.toFixed(2)}×`,
        hint: 'How fast the rock turns the ringing into heat (1/Q). The Earth’s mantle is lossy; the dry Moon hardly at all, so it rings on.' },
    ],
  },
  {
    title: 'Quake',
    params: [
      { id: 'mech', label: 'Fault', type: 'select', options: MECHANISMS, def: 'thrust', perform: true,
        hint: 'How the rock broke, which sets which modes ring and how loud each is in each direction. An explosion pushes out equally all round.' },
      { id: 'strike', label: 'Fault direction (strike)', min: 0, max: 360, def: 330, step: 1, fmt: deg,
        hint: 'The compass direction the fault runs. It turns the pattern the fault radiates relative to the station. An explosion has no direction, so it does nothing there.' },
      { id: 'depth', label: 'Depth', min: 0, max: 1200, def: 30, step: 1, perform: true, fmt: (v) => `${v.toFixed(0)} km`,
        hint: 'Shallow quakes ring mostly the fundamental modes, which live near the surface. Deep ones (Bolivia, 1994, 640 km down) bring out the Earth’s overtones, and on the Moon sound darker. The crack is weaker from deeper down, except from a megathrust, where it is a little stronger. Kept within each planet’s table: 700 km on Earth, 800 on Mars, 1200 on the Moon, whose deep quakes are near 900 km.' },
      { id: 'mwTop', label: 'Magnitude, hardest key', min: 8, max: 9.5, def: 9.1, step: 0.05, fmt: (v) => `Mw ${v.toFixed(2)}`,
        hint: 'A key at full velocity is a quake this size; softer ones down to one magnitude less. A bigger quake is louder and, rupturing for longer, darker.' },
      { id: 'rupture', label: 'Rupture time (× usual)', min: 0.25, max: 4, def: 1, log: true, fmt: (v) => `${v.toFixed(2)}×`,
        hint: 'How long the fault takes to break, against the usual for its size (a half-duration of 77 s at Mw 9). A slow rupture cannot ring the higher modes.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same): the quake’s magnitude, from Magnitude, hardest key down to one magnitude less (32 times less motion). A bigger quake also breaks for longer, which leaves out the modes it cannot keep up with: louder and a little darker.' },
    ],
  },
  {
    title: 'Station',
    params: [
      { id: 'distance', label: 'Distance from the quake', min: 0, max: 180, def: 60, step: 0.5, perform: true, fmt: deg,
        hint: 'Degrees round the planet. Each mode’s pattern has nodal lines: at 90° from an explosion every odd degree is silent, on a planet that stands still (Spin 0), and at 180° (the antipode) every wave comes back together.' },
      { id: 'azimuth', label: 'Direction from the quake', min: 0, max: 360, def: 45, step: 1, fmt: deg,
        hint: 'Compass direction from the quake to the station: a fault rings each direction differently.' },
      { id: 'lat', label: 'Quake latitude', min: -89, max: 89, def: -61, step: 0.5, fmt: (v) => `${Math.abs(v).toFixed(1)}° ${v < 0 ? 'S' : 'N'}`,
        hint: 'Where the quake is relative to the spin axis, which sets how the split tones share the sound. Near the equator the Earth’s ₀S₂ is mostly two tones, half a semitone either side of the note; from 61° S, where it starts, or near a pole it is mostly one, on the note. With Spin at 0 it changes only what the north and east pair hears.' },
      { id: 'sensor', label: 'Listening to', type: 'select', options: SENSORS, def: 'displacement',
        hint: 'How far the ground moves brings out the low tones; a seismometer hears its speed, brighter. A gravimeter hears gravity: the ground’s acceleration, plus gravity weakening as the ground rises and strengthening with the mass that rose; quiet at the longest periods, it is what first caught the gravest modes clearly. The horizontal pair hears the toroidal (twisting) modes too, in stereo.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', perform: true, min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Earth’s great quakes', [
    { name: 'Earth: a great megathrust quake', p: {} },
    { name: 'Earth: Chile 1960 on a gravimeter in California', p: { sensor: 'gravimeter', mwTop: 9.5, lat: -38.1, strike: 7, depth: 25, distance: 83, azimuth: 324 } },
    { name: 'Earth: a deep quake 640 km down (like Bolivia, 1994)', p: { mech: 'normal', depth: 640, lat: -13.8, strike: 300, mwTop: 9.0, distance: 80, azimuth: 20 } },
    { name: 'Earth: Sumatra 2004, a slow rupture', p: { mwTop: 9.2, rupture: 2.7, distance: 86, azimuth: 318, strike: 329, lat: 3.3 } },
    { name: 'Earth: Tohoku 2011, heard sideways', p: { sensor: 'horizontal', lat: 37.5, strike: 203, depth: 20, distance: 82, azimuth: 329, rupture: 0.9 } },
    { name: 'Earth: Indian Ocean 2012, plates sliding past', p: { mech: 'strikeslip', mwTop: 8.8, lat: 2.3, strike: 199, distance: 85, azimuth: 318, sensor: 'horizontal', rupture: 0.95 } },
    { name: 'Earth: Alaska 1964, felt in California', p: { mwTop: 9.2, lat: 60.9, strike: 246, depth: 25, distance: 31, azimuth: 131, sensor: 'horizontal' } },
  ]),
  ...under('Mars and the Moon', [
    { name: 'Mars: where its largest quake struck, 2022', p: { planet: 'mars', depth: 40, distance: 37, lat: -3, azimuth: 281 } },
    { name: 'Mars: a crater 150 m wide, 24 December 2021', p: { planet: 'mars', mech: 'explosion', depth: 0, distance: 58.5, mwTop: 9, lat: 35, azimuth: 252 } },
    { name: 'Moon: a deep moonquake (900 km)', p: { planet: 'moon', mech: 'normal', depth: 900, distance: 90, mwTop: 8.95 } },
    { name: 'Moon: Apollo 13’s rocket stage strikes, 1970', p: { planet: 'moon', mech: 'explosion', depth: 0, distance: 4.5, lat: -3, mwTop: 8.45, sensor: 'vertical', azimuth: 93 } },
    { name: 'Moon: the A1 nest, heard by Apollo 12', p: { planet: 'moon', mech: 'normal', depth: 867, distance: 18, lat: -15.7, mwTop: 8.95, azimuth: 47 } },
    { name: 'Moon: a meteorite strikes', p: { planet: 'moon', mech: 'explosion', depth: 0, distance: 40, mwTop: 8.95 } },
  ]),
  ...under('Voices to play', [
    { name: 'The Moon as a singing bowl: a soft, slow impact', p: { planet: 'moon', mech: 'explosion', depth: 0, rupture: 2.6, mwTop: 9.5 } },
    { name: 'The Moon in wide stereo: twisting modes', p: { planet: 'moon', mech: 'strikeslip', depth: 60, sensor: 'horizontal', azimuth: 30, distance: 70, mwTop: 9 } },
    { name: 'Felt mallets: a quake that takes its time', p: { rupture: 4, mwTop: 9.5, atten: 0.5 } },
    { name: 'Mars as a drum: heavy losses, a slow break', p: { planet: 'mars', atten: 4, rupture: 3, mwTop: 9.4, mech: 'explosion', depth: 60, distance: 50 } },
    { name: 'A shimmering gong: ten turns a day', p: { atten: 0.2, spin: 10, lat: 45, mwTop: 9, depth: 60 } },
    { name: 'Glass: Mars on a seismometer, a sharp break', p: { planet: 'mars', sensor: 'vertical', rupture: 0.25, mwTop: 8.6, atten: 0.5, depth: 300 } },
    { name: 'Bells: an Earth as dry as the Moon', p: { atten: 0.1, rupture: 2, spin: 0, mwTop: 8.95 } },
    { name: 'Earth bell: a slow push, from the far side', p: { mech: 'explosion', distance: 180, mwTop: 9, rupture: 4, spin: 0, atten: 0.4 } },
  ]),
  ...under('Where you listen', [
    { name: 'Earth: at the antipode, every wave comes back', p: { distance: 179, azimuth: 0, mwTop: 8.6 } },
    { name: 'Earth: an asteroid’s blow, at its antipode', p: { mech: 'explosion', mwTop: 8.5, lat: 21.3, depth: 0, distance: 180 } },
    { name: 'Earth: an explosion heard 90° away (odd degrees silent)', p: { mech: 'explosion', distance: 90, depth: 10, spin: 0 } },
    { name: 'Earth: twisting modes, heard sideways', p: { sensor: 'horizontal', mech: 'strikeslip', strike: 0, azimuth: 30, depth: 15, mwTop: 8.8 } },
    { name: 'On the note’s own nodal line (54.7°)', p: { mech: 'explosion', distance: 54.74, depth: 10, spin: 0 } },
    { name: 'On the nodal line, turning: the note creeps in', p: { mech: 'explosion', distance: 54.74, depth: 10, spin: 0.15, lat: 0 } },
    { name: 'Twisting modes alone: standing along the fault', p: { sensor: 'horizontal', mech: 'strikeslip', strike: 45, depth: 15, spin: 0, mwTop: 8.8 } },
    { name: 'A crack on the Moon’s far side', p: { planet: 'moon', mech: 'explosion', depth: 0, distance: 180, sensor: 'vertical', atten: 4, mwTop: 8.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Earth, not turning: one tone each', p: { spin: 0 } },
    { name: 'The slowest rupture: only the gravest tones', p: { mwTop: 9.5, rupture: 4 } },
    { name: 'The quickest rupture, on a seismometer: a crack', p: { sensor: 'vertical', rupture: 0.25, mwTop: 9.2 } },
    { name: 'A dry Earth: losses like the Moon’s', p: { atten: 0.15, mwTop: 8.9 } },
    { name: 'A soft Earth: four times the losses', p: { atten: 4, mwTop: 9.3 } },
  ]),
  ...under('Beyond real planets', [
    { name: 'A newborn Earth, a day under four hours', p: { spin: 6.35, lat: 60 } },
    { name: 'A 2.4-hour day: tones that come in swarms', p: { spin: 10, lat: 60, atten: 0.3, mwTop: 9.3, rupture: 3 } },
  ]),
];
