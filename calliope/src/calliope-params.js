// calliope-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const PSI = 6894.757;
const kpa = (v) => `${(v / 1000).toFixed(0)} kPa (${(v / PSI).toFixed(0)} psi)`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;
// how long a bell's copper wall takes to warm while it blows, and to cool while it rests
// (calliope-model.h: ρc t / H_IN and ρc t / H_OUT)
export const warmTime = (t) => (8960 * 385 * t) / 1500;
export const coolTime = (t) => (8960 * 385 * t) / 15;
const HOT = 82; // °C: how warm a blowing bell gets, the dew point of what its jet brings it (tHot)

export const GROUPS = [
  {
    title: 'Steam',
    params: [
      { id: 'pressure', label: 'Steam pressure', perform: true, min: 35000, max: 700000, def: 275790, log: true, fmt: kpa,
        hint: 'What the reducing valve holds the whistles’ manifold at, above the air’s pressure. Calliopes play on tens of psi (the Mississippi Queen’s is tuned at up to 15, from steam reduced to 50); these whistles are voiced for 40. More pressure drives a faster jet of denser steam: louder and sharper (at 100 psi about 3 dB up and 20 to 40 cents sharp). Less, and they speak softer and flatter: about 8 dB down and half a semitone flat at 15 psi. Below about 12 psi they only hiss, unless their bells are lowered. The valve gives a little as the whistles draw, so a big chord pulls the manifold down a few psi.' },
      { id: 'raise', label: 'Pressure pedal', perform: true, min: 0, max: 1, def: 0, step: 0.01,
        fmt: (v) => `${(v * 100).toFixed(0)} % of the way to the boiler’s`,
        hint: 'Opens the reducing valve towards the boiler’s own pressure, as a pedal once did on the Delta Queen’s calliope: louder and a little sharper, and the steam goes faster. Mod wheel and key pressure.' },
      { id: 'boiler', label: 'Boiler pressure', min: 100000, max: 1400000, def: 689476, log: true, fmt: kpa,
        hint: 'What the fire and the safety valve hold the boiler at, at rest. The reducing valve takes the whistles’ steam from it, and the pressure pedal opens towards it. Set it at or below the steam pressure and the whistles take the boiler’s steam straight, and sag with it as chords draw it down.' },
      { id: 'water', label: 'Boiler water', min: 10, max: 2000, def: 80, log: true, fmt: (v) => `${v < 100 ? v.toFixed(0) : (10 * Math.round(v / 10)).toFixed(0)} kg`,
        hint: 'The water in the boiler, which flashes to steam as its pressure falls and so stores it: each kilogram gives up about 0.1 to 0.2 g of steam for every kilopascal it falls (less the higher the pressure). A small boiler’s pressure falls quickly when the whistles draw more than the fire makes; a big one rides out long chords.' },
      { id: 'steaming', label: 'Steaming rate', min: 0.05, max: 5, def: 0.3, log: true, fmt: (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} kg/s (${(v * 7936.6).toFixed(0)} lb/h)`,
        hint: 'The most steam the fire can make. The c² whistle draws about a tenth of a kilogram a second and c¹ more than a quarter: chords that draw more than this run the boiler’s pressure down, and the whistles sag with it once it reaches the steam pressure. The fire builds it back when they stop.' },
      { id: 'line', label: 'Steam line', min: 0.025, max: 0.15, def: 0.065, log: true, fmt: (v) => `${(v * 1000).toFixed(0)} mm (${(v / 0.0254).toFixed(1)} in)`,
        hint: 'The bore of the pipe from the boiler to the whistles’ manifold. Its steam costs pressure as the square of its flow: at 0.3 kg/s about 2 psi through 65 mm and 14 psi through 40 mm. When the boiler has less pressure to spare than the line costs, a chord sags the manifold at once and softens and flattens; a single whistle hardly at all.' },
    ],
  },
  {
    title: 'Whistles',
    params: [
      { id: 'wall', label: 'Bell wall (copper)', min: 0.0003, max: 0.004, def: 0.001, log: true, fmt: (v) => `${(v * 1000).toFixed(1)} mm · warms in ${warmTime(v).toFixed(1)} s`,
        hint: 'The thickness of each bell’s rolled copper (Nichol’s). A bell sounds as the gas it holds lets it: cold, steam condenses on its wall and it is full of air, so it sounds about three semitones flat; as it warms it holds more steam, up to about half, and climbs to its note. A thicker wall takes longer to warm (the time shown is its time constant; the note comes within a quarter tone of its pitch in two or three times that) and longer to cool.' },
      { id: 'held', label: 'Manifold heat (that keeps the bells warm)', min: 0, max: 1, def: 0.97, step: 0.01, fmt: (v) => `idle bells ${(v * 100).toFixed(0)} % of the way to ${HOT} °C`,
        hint: 'How warm a resting bell stays, from the heat up its valve and the steam leaking past it. Bells left to cool sound flat when they are next played, and slide up to pitch as they warm: lower, and every note not played for a while starts further flat. At 0 a note starts about a semitone flat after a minute’s rest.' },
      { id: 'start', label: 'Whistles start', type: 'select', def: 'warm', options: [['warm', 'Warm (just played)'], ['cold', 'Cold (just steamed up)']],
        hint: 'Cold: every bell starts at the air’s temperature, so each note starts about three semitones flat and climbs to pitch over about ten seconds of blowing; play each whistle a while to warm it, as calliope players do. Choosing it again starts the bells over.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys past the 32 whistles c¹–g³: the same scale carried on, down to a bell nearly half a metre across and three and a half metres long, which draws about 1.5 kg of steam a second.' },
    ],
  },
  {
    title: 'Voicing',
    params: [
      { id: 'cutup', label: 'Bell height (over the cup)', min: 0.6, max: 1.6, def: 1, log: true, fmt: times,
        hint: 'The gap the steam jet crosses from its slit to the bell’s lip (the cut-up): the whistles are voiced at × 1. Lower, a little softer, and they speak on less steam: at × 0.6, on 5 psi. On 100 psi bells that low jump to their twelfth from about c¹ down. Higher, softer and slower to speak (about 5 dB down at × 1.3), and from about × 1.5 there is steam and no note. Applies to new notes.' },
      { id: 'gain', label: 'Jet gain', min: 0.4, max: 2.5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'How strongly the jet amplifies what it picks up on its way to the lip. Less: slow, soft, pure speech. More: prompt speech, with more of the upper partials. Applies to new notes.' },
      { id: 'offset', label: 'Lip offset', min: 0, max: 1.5, def: 0.4, step: 0.01, fmt: (v) => `${v.toFixed(2)} jet widths`,
        hint: 'How far the bell’s lip sits off the jet’s centre line. Centred, the jet splits evenly and the tone is purer; set well off, it is a little louder and harsher. Applies to new notes.' },
      { id: 'noise', label: 'Steam hiss', min: 0, max: 4, def: 1, step: 0.05, fmt: times,
        hint: 'The turbulence of the steam jets: hiss in the tone, and the seed the oscillation grows from.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'open', label: 'Valve: opening time', min: 1, max: 300, def: 6, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms at velocity 0.7`,
        hint: 'How long a key takes to lift its valve. A slow lift (over 100 ms or so) lets the steam swell in, so the whistle starts low and soft and slides up as the pressure under it rises; a quick one makes it speak at once. Velocity scales it (twice as fast per +0.3).' },
      { id: 'close', label: 'Valve closing (time)', min: 2, max: 300, def: 8, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms`,
        hint: 'How long the steam and its spring take to shut a valve when the key comes up. Slow (over 100 ms or so), and the note droops in pitch as it dies.' },
      { id: 'travel', label: 'Valve travel (how far it opens)', min: 0.05, max: 1, def: 1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of its lift`,
        hint: 'How far a key lifts its valve. Part way, the valve throttles the steam before the slit: a softer, flatter note (at a quarter of its lift, about 7 dB down and 40 cents flat), as an engineer quills a locomotive’s whistle. Under a fifth, hiss and hardly a note. A note’s own slide does this for one key.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · valve opens in ${(2 ** ((0.7 - v) / 0.3)).toFixed(2)} × its time`, // ×2 per −0.3, as the engine's openTime
        hint: 'Velocity only sets how fast the valve opens, which shapes the attack, not the level: a calliope plays at one loudness.' },
    ],
  },
  {
    title: 'The air, and where you listen',
    params: [
      { id: 'listen', label: 'Where you listen', perform: true, type: 'select', def: 'deck', options: [['deck', 'On the deck (10 m)'], ['levee', 'On the levee (200 m)'], ['river', 'Across the river (a mile)'], ['miles', 'Five miles off']],
        shortLabels: ['Deck', 'Levee', 'Far bank', '5 miles'],
        hint: 'Calliopes are heard for miles. Further off, the air absorbs the high harmonics first (ISO 9613-1, at the air temperature and humidity above), and the river’s surface reflects a second copy that cancels some frequencies: on the levee the first notch falls near 1 kHz. The loss to spreading is made up, so the lowest notes arrive as loud as they left, and the time the sound takes to arrive is left out.' },
      { id: 'airTemp', label: 'Air temperature', min: -10, max: 40, def: 20, step: 0.5, fmt: (v) => `${v.toFixed(1)} °C`,
        hint: 'The day’s air: what idle bells cool towards and cold ones start at (a colder bell is flatter), and the air’s absorption on the way to a distant listener.' },
      { id: 'humidity', label: 'Humidity', min: 10, max: 100, def: 70, step: 1, fmt: (v) => `${v.toFixed(0)} %`,
        hint: 'The air’s relative humidity, which sets how much of the high end it absorbs over a distance (ISO 9613-1): drier air takes more of the top. No effect on the deck.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room (arena)', min: 0, max: 1, def: 0.15, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('On the river', [
    { name: 'Riverboat calliope: 40 psi, warm whistles', p: {} },
    { name: 'The Mississippi Queen’s way: tuned at 15 psi', p: { pressure: 103400, boiler: 344700, cutup: 0.75 } },
    { name: 'Summer evening on the levee: soft valves, 16 psi', p: { pressure: 110000, cutup: 0.75, open: 60, close: 120, listen: 'levee' } },
    { name: 'Heard from the levee', p: { listen: 'levee' } },
    { name: 'Across the river, a mile off', p: { listen: 'river' } },
    { name: 'Five miles off on a dry day', p: { listen: 'miles', humidity: 25 } },
    { name: 'Winter morning on the levee: cold, out of tune', p: { start: 'cold', airTemp: -5, held: 0.5, listen: 'levee' } },
    { name: 'Bass calliope: the scale carried down to A₀', p: { fullRange: true, open: 3, close: 4, water: 2000, steaming: 5, line: 0.15 } },
  ]),
  ...under('Voices to play', [
    { name: 'Softly: 20 psi, no hiss, gentle jets', p: { pressure: 137900, cutup: 0.85, noise: 0.3, offset: 0.1, gain: 0.7, open: 25, close: 30 } },
    { name: 'A flute choir of steam: 17 psi, centred lips', p: { pressure: 120000, cutup: 0.75, offset: 0.1, open: 25, close: 40, noise: 0.3 } },
    { name: 'Steam lead: lips well off centre, a strong jet', p: { offset: 1.5, gain: 2, open: 3, cutup: 0.85 } },
    { name: 'Tail of the circus parade: raw boiler steam', p: { pressure: 620500, boiler: 620500, water: 60, steaming: 0.2, noise: 2, held: 0.9, room: 0, offset: 0.8 } },
    { name: 'Locomotive whistles, quilled', p: { travel: 0.4, open: 200, close: 200, noise: 2.5, wall: 0.003, gain: 1.5 } },
    { name: 'Night train, a mile off: slow, half-open valves', p: { travel: 0.35, open: 140, close: 280, listen: 'river', fullRange: true } },
    { name: 'Paper-thin bells on a cold day: notes swoop up', p: { wall: 0.0003, held: 0, airTemp: -5, start: 'cold' } },
    { name: 'A great whistle a mile off, on slow valves', p: { fullRange: true, open: 200, close: 300, listen: 'river', travel: 0.5 } },
  ]),
  ...under('Steam and boiler', [
    { name: 'Crystal Palace, 1859: the player rules the steam', p: { pressure: 68948, cutup: 0.75, boiler: 1034000, water: 1000, steaming: 2, line: 0.12 } },
    { name: 'High steam: louder (80 psi)', p: { pressure: 551580 } },
    { name: 'Pressure pedal down on a 200 psi boiler', p: { raise: 1, boiler: 1400000 } },
    { name: 'Five pounds of steam: soft, hollow and flat', p: { pressure: 35000, cutup: 0.6, noise: 0.3 } },
    { name: 'Straight from a small boiler: chords sag', p: { boiler: 275790, water: 40, steaming: 0.15 } },
    { name: 'The fire is out: chords use up the steam', p: { boiler: 200000, water: 15, steaming: 0.05 } },
    { name: 'Abandoned fairground: cold bells, a dying boiler', p: { start: 'cold', held: 0.4, boiler: 275800, water: 25, steaming: 0.12, wall: 0.0015 } },
    { name: 'A big boiler: full chords never sag', p: { water: 2000, steaming: 5, line: 0.15 } },
    { name: 'Narrow steam line: chords sag at once', p: { line: 0.03 } },
  ]),
  ...under('At the valves', [
    { name: 'Quilled: valves part open', p: { travel: 0.25 } },
    { name: 'Slow valves: every note slides up', p: { open: 150, close: 120 } },
    { name: 'Mostly steam: chuffs with hardly a note', p: { noise: 4, travel: 0.17, gain: 0.8, open: 3, close: 60 } },
    { name: 'Hissing steam: leaky, windy whistles', p: { noise: 3 } },
  ]),
  ...under('Bells and lips', [
    { name: 'Just steamed up: cold whistles', p: { start: 'cold' } },
    { name: 'Thick bells from cold: half a minute to pitch', p: { start: 'cold', wall: 0.004 } },
    { name: 'Thin bells from cold: they swoop up to pitch', p: { start: 'cold', wall: 0.0003, held: 0 } },
    { name: 'Cast bronze whistles, just steamed up', p: { wall: 0.004, held: 0.65, start: 'cold', noise: 1.6 } },
    { name: 'Cold day, cooling bells', p: { airTemp: -10, held: 0, start: 'cold' } },
    { name: 'Raised bells: soft and slow to speak', p: { cutup: 1.25 } },
    { name: 'Jets turned up: raw, loud and piercing', p: { gain: 2.5, offset: 1.5, noise: 2, pressure: 551580 } },
    { name: 'Centred lips, no hiss: nearly a pure tone', p: { gain: 0.4, noise: 0, offset: 0 } },
    { name: 'Bells too high for the jet: steam and no note', p: { cutup: 1.6, noise: 4, gain: 0.4, open: 20, close: 60 } },
  ]),
];
