// cimbalom-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;

export const BUILDS = [
  ['cimbalom', 'Concert cimbalom (Schunda)'],
  ['dulcimer', 'Hammered dulcimer'],
];
export const HEADS = [
  ['cotton', 'Cotton-wound tips'],
  ['leather', 'Leather faces'],
  ['wood', 'Bare wood'],
];

export const DAMPERS = [
  ['keys', 'Damper bar, lifted by a held key or the pedal'],
  ['pedal', 'Damper bar, lifted only by the pedal (the cimbalom)'],
  ['none', 'No dampers (the dulcimer)'],
];

export const GROUPS = [
  {
    title: 'Instrument',
    params: [
      { id: 'build', label: 'Instrument', type: 'select', options: BUILDS, def: 'cimbalom', face: 'selector', shortLabels: ['Cimbalom', 'Dulcimer'],
        hint: 'The concert cimbalom has four steel strings to a note in the treble and three copper-wound in the bass. The hammered dulcimer has two, and its treble bridge divides each string into two notes a fifth apart: strike one side and the other rings along.' },
      { id: 'detune', label: 'Unison spread', min: 0, max: 8, def: 1, step: 0.05, fmt: (v) => `${v.toFixed(2)} ¢`,
        hint: 'How far apart the tuner left the strings of each note. A little spread makes the note bloom and decay in two stages (the strings fall out of step and stop driving the bridge together); more beats.' },
      { id: 'bridge', label: 'Bridge mobility', min: 0.25, max: 4, def: 1, log: true, fmt: times,
        hint: 'How freely the bridge moves on the soundboard. More: louder and shorter notes, and more of the other strings ringing along.' },
      { id: 'loss', label: 'String losses', min: 0.25, max: 4, def: 1, log: true, fmt: times,
        hint: 'Air drag and the wire’s internal friction. More dulls the upper partials sooner.' },
    ],
  },
  {
    title: 'Hammers',
    params: [
      { id: 'head', label: 'Hammer head', type: 'select', options: HEADS, def: 'cotton', perform: true, face: 'rockers', shortLabels: ['Cotton', 'Leather', 'Wood'],
        hint: 'Cotton wool wound on the tips (the cimbalom’s) presses in gently and leaves the high partials out; leather is firmer; bare wood jumps at once and rings them: the bright, metallic dulcimer. All three stay on the strings for about two milliseconds.' },
      { id: 'mass', label: 'Hammer mass', min: 1, max: 40, def: 6, log: true, fmt: (v) => `${v.toFixed(1)} g`,
        hint: 'The hammer as the strings feel it, its head and the stick behind it: about 6 g for the cimbalom’s, 3 g for a dulcimer’s. Light hammers are thrown back by the wave reflected from the near bridge; heavy ones stay on longer and sound louder, darker and fuller.' },
      { id: 'stick', label: 'Stick stiffness', min: 20, max: 2000, def: 800, log: true, fmt: (v) => `${v.toFixed(0)} Hz`,
        hint: 'How stiffly the stick holds the head: the frequency the head would bob at on it. A whippy stick (low) leaves the head to strike alone, a lighter blow, quieter and brighter, and its follow-through can strike again; a stiff one puts the whole hammer behind the head.' },
      { id: 'strike', label: 'Strike point (from the bridge)', perform: true, min: 0.03, max: 0.5, def: 0.12, step: 0.005, fmt: pct,
        hint: 'Where along the string the hammer lands. Near the bridge the short stretch of string drives it hard and high (brilliant and thin); at the middle the even partials vanish (hollow).' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys strike (a MIDI keyboard’s velocity does the same): the speed the hammer is thrown at, 0.29 m/s at the softest to 5 m/s at the hardest. A faster hammer is louder, and its face’s force rises more sharply: more of the top of the spectrum.' },
    ],
  },
  {
    title: 'Playing',
    params: [
      { id: 'roll', label: 'Tremolo (strokes a second)', perform: true, strip: true, min: 0, max: 20, def: 0, step: 0.5, fmt: (v) => (v > 0 ? `${v.toFixed(1)} /s` : 'off'),
        hint: 'The cimbalom’s tremolo: while a key is held, the two hammers strike it again and again, the hands alternating. Aftertouch sets how hard.' },
      { id: 'dampers', label: 'Dampers', type: 'select', options: DAMPERS, def: 'keys', perform: true, face: 'rockers', shortLabels: ['Keys', 'Pedal', 'None'],
        hint: 'The concert cimbalom’s felt damper bar rests on every string until the pedal (Space) lifts it: notes are short unless the pedal is down. "Keys" lets a held key keep its own strings free too, as a keyboard player expects. The hammered dulcimer has no dampers: every string rings until it dies away.' },
      { id: 'sympathy', label: 'Sympathetic strings', perform: true, min: 0, max: 1, def: 0.5, step: 0.01, fmt: pct,
        hint: 'How much the undamped strings of the other notes ring along through the bridge they share: the cloud of sound around a dulcimer, or a cimbalom with the pedal down.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', perform: true, min: 0, max: 1, def: 0.25, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Concert cimbalom, cotton hammers', p: {} },
    { name: 'Cimbalom tremolo', p: { roll: 12 } },
    { name: 'Cimbalom as built: the pedal lifts the dampers', p: { dampers: 'pedal' } },
    { name: 'Out-of-tune tavern cimbalom', p: { detune: 6, bridge: 1.5 } },
    { name: 'Spy film: nervous leather near the bridge', p: { head: 'leather', strike: 0.06, detune: 3, mass: 3.6, stick: 300, bridge: 1.4, sympathy: 0.7 } },
    { name: 'Cimbalom bass: heavy stiff hammers', p: { mass: 40, stick: 2000, strike: 0.22, bridge: 0.5, sympathy: 0.1, detune: 0.3 } },
    { name: 'Dry and short: a plucked groove', p: { loss: 4, bridge: 4, head: 'leather', mass: 4, strike: 0.15, sympathy: 0 } },
    { name: 'Pulse: hold a chord, hear sixteenths at 120', p: { roll: 8, head: 'leather', mass: 5, sympathy: 0.2, loss: 1.6 } },
    { name: 'Tremolo cloud: soft hammers, nothing damped', p: { roll: 18, dampers: 'none', sympathy: 1, mass: 8, strike: 0.35, bridge: 0.6 } },
  ]),
  ...under('Dulcimer and its relatives', [
    { name: 'Hammered dulcimer, bare wood', p: { build: 'dulcimer', head: 'wood', mass: 3, dampers: 'none', strike: 0.1, detune: 1.5 } },
    { name: 'Dulcimer with light leather near the bridge', p: { build: 'dulcimer', head: 'leather', dampers: 'none', mass: 2, strike: 0.06, detune: 2 } },
    { name: 'Dulcimer drone cloud', p: { build: 'dulcimer', head: 'wood', mass: 3, dampers: 'none', sympathy: 1, bridge: 1.6 } },
    { name: 'Dulcimer struck mid-string: a wooden flute', p: { build: 'dulcimer', head: 'wood', strike: 0.5, dampers: 'none', detune: 0.5, sympathy: 0.3, mass: 6 } },
    { name: 'East Anglian dulcimer: cane bound with wool', p: { build: 'dulcimer', stick: 45, mass: 2.5, dampers: 'none', detune: 3 } },
    { name: 'Hebenstreit’s pantaleon: one cloud of strings', p: { head: 'wood', dampers: 'none', sympathy: 1, mass: 12, pitch: 415, bridge: 0.7 } },
    { name: 'Țambal: a small cimbalom round the neck', p: { dampers: 'none', bridge: 2.8, mass: 4, detune: 2.5 } },
    { name: 'Persian santur in Shur: light wooden sticks', p: { head: 'wood', mass: 2.6, dampers: 'none', strike: 0.08, detune: 1.5, bridge: 1.5, temperament: 'custom', tuningRoot: 7, cents1: -10, cents2: -65, cents3: -5, cents4: -60, cents6: 30, cents8: -10, cents9: -65, cents10: -5 } },
    { name: 'Yangqin: springy bamboo beaters', p: { head: 'leather', stick: 90, mass: 4, dampers: 'none', strike: 0.09 } },
  ]),
  ...under('Played another way', [
    { name: 'Struck near the bridge', p: { strike: 0.04, head: 'leather' } },
    { name: 'Struck at the middle: hollow', p: { strike: 0.5 } },
    { name: 'Heavy hammers', p: { mass: 24 } },
    { name: 'Twenty strokes a second: nearly a bow', p: { roll: 20, mass: 10, strike: 0.2, velocity: 0.5 } },
    { name: 'Dulcimer roll on whippy sticks', p: { build: 'dulcimer', roll: 14, head: 'leather', mass: 3, dampers: 'none', stick: 60 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Unisons in perfect tune: one straight decay', p: { bridge: 4, detune: 0, loss: 0.25, sympathy: 0 } },
    { name: 'Two-stage decay: a quick fall, a long tail', p: { bridge: 4, detune: 3, loss: 0.25, sympathy: 0 } },
    { name: 'Struck at a third: every third partial missing', p: { strike: 0.3333, head: 'leather', mass: 4 } },
    { name: 'Featherweight wooden hammers: one gram', p: { mass: 1, head: 'wood', strike: 0.08, stick: 2000 } },
    { name: 'Strings 8 ¢ apart: every note a chorus', p: { detune: 8, bridge: 0.5, loss: 0.5 } },
    { name: 'Wire-bright: tiny wooden hammers at the bridge', p: { head: 'wood', mass: 1, stick: 2000, strike: 0.03, loss: 0.4, sympathy: 0.2, detune: 0.5 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Frozen strings: a stiff bridge, hardly any loss', p: { loss: 0.25, bridge: 0.25, detune: 0.4, head: 'leather', strike: 0.2 } },
    { name: 'Eight cents of chorus: struck mid-string', p: { detune: 8, strike: 0.3, bridge: 0.4, mass: 12, loss: 0.5 } },
  ]),
];
