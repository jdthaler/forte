// clavicylinder-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Keys',
    params: [
      { id: 'press', label: 'Key pressure', perform: true, min: 0.1, max: 6, def: 0.8, log: true, fmt: (v) => `${(v * 1000 / 9.81).toFixed(0)} g on the glass`, hint: 'How hard the key presses its cloth against the wet glass, at middle C; every key is regulated to speak alike (velocity scales it 0.5–1.5×, aftertouch up to 2× more). The finger feels the bar and lets up once it is as loud as the key asks, as Chladni told his players to. Press harder and the note speaks sooner and sings louder, then with more and more edge; near the top of the slider some bars choke. Near the bottom they hardly speak, and a sounding bar dies away as the pressure is let off.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How firmly the computer keys press: a gentle key asks for a soft note, a firm one for a loud one. Struck hard, a bar knocks against the glass before it sings: Chladni’s keys were to be pressed, never struck.' },
    ],
  },
  {
    title: 'Cylinder',
    params: [
      { id: 'speed', label: 'Treadle speed', perform: true, min: 0.2, max: 3, def: 1, log: true, fmt: (v) => `${v.toFixed(2)} rev/s · ${(v * Math.PI * 6.8).toFixed(0)} cm/s at the glass`, hint: 'How fast the 6.8 cm glass cylinder turns under the cloth. The rubbed point swings about as fast as the glass moves, so a faster cylinder makes every note louder. But the cloth’s friction falls less steeply on fast glass: above about 1.5 turns a second the notes are slower to speak, the bass most, and by 3 they need the keys pressed harder.' },
      { id: 'flywheel', label: 'Flywheel lead', min: 0.3, max: 10, def: 3.5, log: true, fmt: (v) => `${v.toFixed(1)} kg`, hint: 'Lead cast round the 10-inch flywheel. Every pressed bar drags on the cylinder; a light wheel lets loud chords slow it down until the foot catches up.' },
      { id: 'treadle', label: 'Foot’s push (unevenness)', min: 0, max: 1, def: 0.5, step: 0.01, fmt: pct, hint: 'The foot pushes the crank down once a turn and Chladni’s off-centre weight brings it back up: the push swings by this much over a turn. It is felt only when the bars drag on the cylinder, and the flywheel smooths it.' },
    ],
  },
  {
    title: 'Cloth',
    params: [
      { id: 'wet', label: 'Cloth wetness', min: 0, max: 1, def: 0.45, step: 0.01, fmt: (v) => `${v < 0.2 ? 'nearly dry' : v < 0.7 ? 'damp' : 'soaked'} · ${pct(v)}`, hint: 'The glass is wiped with a wet sponge. Damp cloth grabs the glass and lets go; soaked cloth is heavy and soft, the tone goes dull and the high bars stop speaking, as Chladni found.' },
      { id: 'layers', label: 'Cloth layers (bass posts)', min: 1, max: 4, def: 3, step: 1, fmt: (v) => `${v.toFixed(0)} (${Math.max(1, v - 1).toFixed(0)} on the treble bars)`, hint: 'Strips of broadcloth tied over the rubbed point. More layers hide the knock of the key and soften the tone; too many and it buzzes.' },
      { id: 'grip', label: 'Grip (soap ← → pumice)', min: -1, max: 1, def: 0, step: 0.01, fmt: (v) => (Math.abs(v) < 0.005 ? 'clean wet glass' : v < 0 ? `soaped ${pct(-v)}` : `pumice ${pct(v)}`), hint: 'Chladni’s remedies: a touch of soap on a strip that sounds too cutting, fine pumice on glass that will not grip.' },
    ],
  },
  {
    title: 'Bars',
    params: [
      { id: 'thick', label: 'Bar thickness', min: 1.2, max: 4, def: 2.3, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm (${(v / 2.18).toFixed(2)} lines)`, hint: 'Iron bars “about a line thick, or a little more”. Thicker bars are longer and heavier for the same note: quieter, purer and slower to answer, and they need more pressure.' },
      { id: 't60', label: 'Ring after release (middle C)', min: 0.5, max: 30, def: 2.5, log: true, fmt: (v) => `${v.toFixed(1)} s`, hint: 'How long a free bar keeps ringing once its key lets go: the iron’s own loss, with the cords. Lower bars ring longer, C2 four times as long as middle C.' },
      { id: 'cords', label: 'Cords off the nodes', min: -0.1, max: 0.06, def: 0, step: 0.002, fmt: (v) => (Math.abs(v) < 0.001 ? 'on the nodes' : `${(v * 100).toFixed(1)} % of the length ${v < 0 ? 'outward' : 'inward'}`), hint: 'Each bar is tied down with thread on cork at its two nodes. Off the nodes the cords damp the note; at 9 % outward they sit on the second mode’s nodes, and that mode (an octave and a tritone up) rings free while the note is damped, until it takes over. Chladni heard upper tones sound along when a bar was badly fastened, “one of the most unbearable” faults.' },
      { id: 'contact', label: 'Where the glass touches the bar', min: 0, max: 0.12, def: 0, step: 0.002, fmt: (v) => (v < 0.001 ? 'where Chladni set it' : `${(v * 100).toFixed(1)} % of the length toward the node`), hint: 'Chladni rubbed each bar on its post, or on its bent-up end in the treble. Rubbed nearer the lowest mode’s node, the bar takes less from the cloth: the note is slower to speak, most of all in the bass, and near the end of the slider in the treble too. Press harder to help it. Applies to new notes.' },
      { id: 'build', label: 'Rubbed point', type: 'select', def: 0, options: [[0, 'Chladni’s: posts in the bass, bent ends above E4'], [1, 'Posts all the way up'], [2, 'Bent ends all the way down']],
        shortLabels: ['Chladni’s', 'Posts', 'Bent ends'],
        hint: 'Below E4 the cloth is tied over a short iron post riveted into the bar; above, over the bar’s bent-up back end, which Chladni found better in the treble. On a bent end the bar swings less for the same glass, and its tone has more edge.' },
      { id: 'board', label: 'Soundboard (thin fir)', min: 0, max: 1, def: 0.6, step: 0.01, fmt: pct, hint: 'The keys sit on the bridge of a thin fir board, which carries the bars’ sound into the room.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false, hint: 'Opens the keys beyond Chladni’s C2–F6: the same iron bars, longer and shorter.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Chladni’s clavicylinder', p: {} },
    { name: 'Small quiet organ: thick damp cloth, meantone', p: { layers: 4, wet: 0.6, grip: -0.4, t60: 1.2, speed: 0.7, flywheel: 10, treadle: 0, temperament: 'meantone' } },
    { name: 'Deep iron: a rubbed bass down to A0', p: { fullRange: true, build: 1, press: 2, speed: 2, t60: 1.5 } },
    { name: 'Heavy bars, slow to wake, for a solo line', p: { thick: 4, build: 2, press: 3.3, speed: 2.2, t60: 1.5 } },
    { name: 'Quick and dry: trills and runs', p: { press: 2, t60: 0.9, speed: 1.3, velocity: 0.7 } },
    { name: 'Fast glass with pumice: loud and cutting', p: { speed: 1.9, press: 1.7, grip: 0.7, layers: 2 } },
    { name: 'Iron that rings on, in a cathedral', p: { t60: 30, press: 0.55, thick: 2, speed: 0.7, room: 0.5, venue: 'cathedral' } },
    { name: 'Whole keyboard of thick iron bars', p: { fullRange: true, thick: 3, press: 1.3, t60: 12 } },
  ]),
  ...under('As its first listeners heard it', [
    { name: 'Thick iron, four cloths: a bassoon’s bass', p: { thick: 3.6, layers: 4, press: 2, t60: 8 } },
    { name: 'Thin bars on bent ends: flute and clarinet', p: { thick: 1.3, build: 2, press: 0.55, grip: 0.3, t60: 2, speed: 0.8 } },
    { name: 'From medium to nothing, as the Institut heard', p: { press: 0.35, grip: -0.4, speed: 0.7, flywheel: 8, t60: 8, layers: 4 } },
  ]),
  ...under('Played another way', [
    { name: 'Light touch: slow to speak', p: { press: 0.17 } },
    { name: 'Pressing hard: louder, harsher', p: { press: 2.7 } },
    { name: 'Cylinder at 3 turns a second: full voice', p: { speed: 3, press: 1.5, grip: 0.6 } },
    { name: 'Cylinder at a crawl: a whisper', p: { speed: 0.2, press: 0.35 } },
    { name: 'Stops dead: it sings only while you press', p: { t60: 0.5, press: 1.7 } },
  ]),
  ...under('Built another way', [
    { name: 'Cloth soaked: dull, and the treble fails', p: { wet: 0.95 } },
    { name: 'Everything soft: soap, four cloths, wet glass', p: { grip: -1, layers: 4, wet: 0.7, press: 1, board: 1, build: 1 } },
    { name: 'Pumice on the glass: cutting', p: { grip: 0.8, press: 2 } },
    { name: 'One layer of cloth: the key’s knock shows', p: { layers: 1 } },
    { name: 'Everything cutting: pumice, one cloth, bent ends', p: { grip: 0.7, build: 2, layers: 1, press: 1 } },
    { name: 'Iron that rings half a minute', p: { t60: 30, press: 0.2 } },
    { name: 'Thin bars: light and quick', p: { thick: 1.2, press: 0.4 } },
    { name: 'Thick bars, 4 mm: heavy and slow to answer', p: { thick: 4, press: 2 } },
    { name: 'Thick bars, bent ends all the way down', p: { build: 2, thick: 3, press: 1.7, grip: 0.5 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Rubbed near the node: a bass slow to wake', p: { contact: 0.1 } },
    { name: 'Cords on the wrong nodes: an overtone takes over', p: { cords: -0.092, press: 1, t60: 6 } },
    { name: 'Cords set inward: slow to wake, quick to stop', p: { cords: 0.05, press: 2, t60: 25 } },
    { name: 'A weak flywheel: big chords lurch with the foot', p: { flywheel: 0.3, treadle: 0.6, press: 2.7 } },
    { name: 'Out of nowhere: barely enough pressure', p: { press: 0.15, t60: 14, speed: 1.6, grip: -0.3 } },
    { name: 'Scraped iron: dry cloth, pumice, slow glass', p: { layers: 1, grip: 1, wet: 0.1, press: 6, speed: 0.3, cords: 0.04 } },
    { name: 'Buzzing cloth: four dry layers, hard pressed', p: { layers: 4, speed: 1.8, press: 6, grip: 1, wet: 0.25 } },
  ]),
];
