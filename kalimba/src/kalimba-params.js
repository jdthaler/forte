// kalimba-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const ms = (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} ms`;
const thumb = (v) => (v < 0.3 ? 'thumbnail' : v < 1.5 ? 'nail and flesh' : 'flesh');

export const GROUPS = [
  {
    title: 'Tines',
    params: [
      { id: 'back', label: 'Back length (clamp to bridge)', min: 0, max: 1.5, def: 0.35, step: 0.01, fmt: (v) => (v === 0 ? 'none: clamped at the bridge' : `${(v * 100).toFixed(0)} % of the front`),
        hint: 'Each tine is clamped under a bar, rests on the bridge and is free at the tip. The part behind the bridge vibrates too, and its length relative to the front sets the overtones. On real kalimbas it is about a third: the first overtone is then near 6.5 times the fundamental, as in recordings. Clamped right at the bridge it is 6.27; equal lengths put the third mode on exactly the 9th harmonic. Applies to the next pluck.' },
      { id: 'thick', label: 'Tine thickness', min: 0.6, max: 2.5, def: 1.2, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'Spring steel, 5 mm wide. A thicker tine is cut longer for the same note and is stiffer: the thumb’s 3 mm push takes more force, and puts more into the box (up to the 8 N a thumb gives, which the short treble tines need anyway). Thinner than 1.2 mm is quieter, most of all from C4 down. Thicker makes only the tines below C4 louder (Full range).' },
      { id: 't60', label: 'Ring time (C4 fundamental)', min: 0.5, max: 30, def: 6, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} s`,
        hint: 'Time for C4’s fundamental to fall 60 dB, with nothing touching the tine.' },
      { id: 'damping', label: 'Damping slope (how it grows with frequency)', min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `σ ∝ f^${v.toFixed(2)}`,
        hint: 'How much faster high notes die than low ones. Across the modes of one tine it counts double: at the default the overtones fade within a fraction of a second, as on recorded kalimbas, while the fundamental sings on. At 0 they all ring equally long.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond C4–E6, the span of a 17-tine kalimba: tines of the same steel, cut longer down to A0 (a bass box’s tongues) and shorter up to C8.' },
    ],
  },
  {
    title: 'Thumb',
    params: [
      { id: 'pluck', label: 'Pluck point', min: 0.3, max: 1, def: 0.9, step: 0.005, fmt: (v) => `${(v * 100).toFixed(1)} % of the front from the bridge`,
        hint: 'Where the thumb pushes the tine down. Near the tip the fundamental dominates; closer to the bridge the overtones speak more. On a mode’s node it stays silent.' },
      { id: 'thumb', label: 'Release', min: 0.05, max: 5, def: 0.12, log: true, fmt: (v) => `${ms(v)} (${thumb(v)})`,
        hint: 'How long the thumb takes to let go. A nail flicks off at once and every mode rings: a bright ping. Soft flesh rolls off slowly and cannot reach modes above about 1.5 / release time; from about 0.6 ms up the highest tines’ own notes grow quieter too.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys pluck (a MIDI keyboard’s velocity does the same): how far the thumb pushes the tine before it lets go, 3 mm at full, or as far as 8 N takes a stiff treble tine. The tine and box are linear, so a harder pluck is louder in the same tone; with Buzzers on, it also throws the caps.' },
      { id: 'ring', label: 'Let the tines ring', perform: true, strip: true, type: 'checkbox', def: true,
        hint: 'A kalimba has no dampers: every tine rings until it dies away. Off, releasing a key lays a fingertip on its tine (unless Space or the pedal is down).' },
    ],
  },
  {
    title: 'Box',
    params: [
      { id: 'box', label: 'Box size (volume)', min: 0.2, max: 30, def: 0.88, log: true, fmt: (v) => `${v < 10 ? v.toFixed(2) : v.toFixed(1)} L`,
        hint: 'The hollow box under the tines, its top and walls scaled with it. A bigger box has a lower top and a lower air resonance: more body under the low notes.' },
      { id: 'hole', label: 'Sound hole', min: 0, max: 100, def: 25, step: 1, fmt: (v) => (v === 0 ? 'none' : `${v.toFixed(0)} mm across`),
        hint: 'The air in the hole bounces on the air in the box (a Helmholtz resonator) and pairs with the top’s first mode: two resonances, the lower one boosting the low tines. Smaller holes tune it down.' },
      { id: 'cover', label: 'Hole covered', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'A finger over the hole, as kalimba players do for a wah: covering it tunes the air resonance down until it vanishes and the top alone is left. On the default box it is heard most from C4 to F4 (shut, C4 is 19 dB quieter); above C5 almost nothing changes. The mod wheel moves it.' },
      { id: 'buzz', label: 'Buzzers (bottle caps)', min: 0, max: 8, def: 0, step: 1, fmt: (v) => (v === 0 ? 'none' : `${v.toFixed(0)} cap${v === 1 ? '' : 's'}`),
        hint: 'Loose caps on the top, as on an mbira. A cap stays put until the top under it accelerates downward faster than gravity; then it flies, lands and rattles. The softest notes leave them silent; louder ones buzz. They stir sooner after a thumbnail’s quick release, and on a smaller box.' },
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
  ...under('Voices to play', [
    { name: 'Box kalimba', p: {} },
    { name: 'Thumbnail ping', p: { thumb: 0.05, pluck: 1, damping: 0.6 } },
    { name: 'Soft thumb, hole half covered', p: { thumb: 2.5, cover: 0.5 } },
    { name: 'Still water: tines that ring for half a minute', p: { t60: 30, damping: 0.6, thumb: 1.2, box: 3, hole: 40, thick: 2, fullRange: true } },
    { name: 'Dub bass: round tines on a 30 L box', p: { fullRange: true, back: 1.12, thick: 2.5, box: 30, hole: 100, thumb: 0.9, t60: 3, damping: 0.4, ring: false, pluck: 0.85 } },
    { name: 'Log-drum bass: thick tines that stop dead', p: { t60: 0.5, damping: 0.1, thumb: 0.3, pluck: 0.6, back: 1.12, thick: 2.5, box: 2, hole: 50, fullRange: true } },
    { name: 'Stopped short: a dry part for two thumbs', p: { ring: false, t60: 0.9, thumb: 0.4, box: 3, hole: 60, thick: 1.8 } },
    { name: 'Pocket kalimba: a glass-sized box', p: { box: 0.2, hole: 12, thick: 0.9, t60: 2.5, damping: 0.4 } },
    { name: 'Wah: a small box with a big hole', p: { cover: 0.85, hole: 100, box: 0.5, thick: 1.6, t60: 5, damping: 0.4 } },
    { name: 'Two bottle caps on a box kalimba', p: { buzz: 2 } },
  ]),
  // (an mbira’s forged keys have a first overtone near 5 times the fundamental, not a kalimba’s 6.5: a long
  // back brings the straight tine’s down to 5.6. The bass boxes have one too: its overtones, lower and
  // closer together, carry the notes that lie under the box’s resonances.)
  ...under('African lamellaphones', [
    { name: 'Mbira in its gourd: bottle caps buzzing', p: { back: 1.12, buzz: 8, box: 14, hole: 100, thick: 1.7, damping: 0.4, fullRange: true } },
    { name: 'The mbira played softly: the caps lie still', p: { back: 1.12, buzz: 5, box: 6, hole: 90, thick: 1.4, t60: 8, thumb: 0.6, velocity: 0.15 } },
    { name: 'Likembe: a small carved box, iron rattles', p: { box: 0.8, hole: 12, buzz: 2, thick: 1, thumb: 0.2, back: 0.6 } },
    { name: 'Ilimba of the Gogo: tuned to the harmonics', p: { box: 4.5, buzz: 1, thick: 1.4, t60: 10, thumb: 0.3, temperament: 'custom', cents2: 3.91, cents4: -13.69, cents6: -48.68, cents7: 1.96, cents8: 40.53, cents10: -31.17, cents11: -11.73 } },
  ]),
  ...under('Bass boxes', [
    { name: 'Marimbula (bass box)', p: { back: 1.12, box: 25, hole: 90, thick: 2.5, t60: 10, damping: 0.4, thumb: 0.6, fullRange: true } },
    { name: 'Rumba box: thumped with soft fingertips', p: { back: 1.12, box: 30, hole: 100, thick: 2.5, t60: 3, damping: 0.4, thumb: 2, pluck: 0.95, fullRange: true } },
    { name: 'Rattling bass: eight caps on a big box', p: { back: 1.12, buzz: 8, thick: 2.5, box: 10, hole: 60, t60: 4, damping: 0.4, fullRange: true, thumb: 0.3 } },
    { name: 'Saw blades on a crate: a home-made marimbula', p: { box: 30, hole: 100, thick: 0.65, t60: 5, buzz: 4, back: 0.5, fullRange: true } },
  ]),
  ...under('Built another way', [
    { name: 'Music box: a steel comb, plucked at the tips', p: { back: 0, thumb: 0.05, pluck: 0.98, thick: 0.7, box: 0.35, hole: 0, t60: 5, damping: 0.25, fullRange: true } },
    { name: 'Small sealed box: no hole, no air note', p: { box: 0.2, hole: 0, t60: 9, damping: 0.4 } },
    { name: 'A 0.2-litre box: thin and bright', p: { box: 0.2, hole: 15, thumb: 0.05, damping: 0.4 } },
    { name: 'Eight caps on a small box: every note rattles', p: { buzz: 8, thick: 2.5, box: 0.5, hole: 60 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Clamped at the bridge: overtone at 6.27', p: { back: 0, thumb: 0.1, pluck: 0.55, damping: 0.4 } },
    { name: 'Back as long as the front: 9th harmonic', p: { back: 1, thumb: 0.1, pluck: 0.736, damping: 0.3 } },
    { name: 'Overtone at the double octave (1 : 4)', p: { back: 1.458, thumb: 0.08, pluck: 0.76, damping: 0.4, t60: 8 } },
    { name: 'Overtone two octaves and a third up (1 : 5)', p: { back: 1.237, thumb: 0.08, pluck: 0.77, damping: 0.4, t60: 8 } },
    { name: 'Plucked near the bridge: bright overtones', p: { pluck: 0.4, thumb: 0.08, damping: 0.3 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Overtones that never fade: a pocket gong', p: { damping: 0, pluck: 0.35, thumb: 0.1, back: 0.4 } },
    { name: 'Thirty seconds of one note', p: { t60: 30, thumb: 1, damping: 0.2, pluck: 0.95, box: 2, hole: 50 } },
  ]),
];
