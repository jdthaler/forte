// birdsong-params.js — the knobs. Every parameter has a physical meaning and a unit (the
// normal form's two parameters are dimensionless, as in Mindlin's papers); the hint says what it
// does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const ms = (v) => (v < 0.01 ? `${(v * 1000).toFixed(1)} ms` : `${(v * 1000).toFixed(0)} ms`);
const khz = (v) => (v < 1000 ? `${v.toFixed(0)} Hz` : `${(v / 1000).toFixed(2)} kHz`);
const num = (d) => (v) => v.toFixed(d);

export const GROUPS = [
  {
    title: 'Syrinx',
    params: [
      { id: 'tension', label: 'Labial tension (−β)', perform: true, min: -0.2, max: 1, def: 0.5, step: 0.005, fmt: num(3), hint: 'How tightly the syringeal muscles stretch the labia: minus the normal form’s β. Above 0.25 a breath starts the labia through a Hopf bifurcation, a pure tone that grows from nothing, as a canary’s whistle. Below 0.25 it starts them through a saddle-node, at full swing: below about 0.1 the note is born at zero frequency, a rough slide up into a buzzy, harmonic-rich tone, as a zebra finch’s calls. Every key is retuned, so the pitch stays.' },
      { id: 'drive', label: 'Air sac pressure (beyond onset)', perform: true, min: 0.005, max: 0.4, def: 0.1, log: true, fmt: num(3), hint: 'How far a full breath pushes the normal form’s α past the onset of sound, at the hardest velocity (soft notes push a quarter as far, and aftertouch half as far again). Just past onset the labia barely swing: a faint pure tone after a Hopf onset, sparse sharp pulses after a saddle-node. Further on they swing wider and faster, so the pitch rises with the pressure, as in a real bird; each key is tuned at the pressure its velocity gives.' },
      { id: 'inhale', label: 'Breath in (attack)', min: 0.002, max: 0.2, def: 0.015, log: true, fmt: ms, hint: 'How long the expiratory muscles take to raise the air sac pressure when a key goes down. Even a sudden breath sounds only once the labia’s swing has grown, which takes longer the lower the note.' },
      { id: 'exhale', label: 'Breath out (release)', min: 0.002, max: 0.3, def: 0.025, log: true, fmt: ms, hint: 'How long the pressure takes to fall when the key is let go. Below the onset the labia stop within a few swings, and the trachea and mouth ring on for a moment.' },
      { id: 'noise', label: 'Turbulence in the airflow', min: 0, max: 0.05, def: 0.003, step: 0.0005, fmt: num(4), hint: 'Random pressure fluctuations of the airflow through the syrinx, as noise in α. They seed every onset and jitter the swing; near the onset they make it wander and rasp, and with enough of them the labia sputter.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.75, step: 0.01, fmt: num(2), hint: 'How hard a breath the computer keys give. Aftertouch adds more.' },
    ],
  },
  {
    title: 'Song',
    params: [
      { id: 'syllable', label: 'Syllable', type: 'select', def: 'whistle', perform: true, strip: true,
        options: [['whistle', 'Whistle'], ['trill', 'Trill'], ['up', 'Upsweeps'], ['down', 'Downsweeps'], ['warble', 'Warble']],
        hint: 'The gesture the bird makes with its muscles while a key is held, repeated at the syllable rate, as a canary repeats one syllable through a phrase. Whistle holds the breath and the tension. Trill breathes in briefly between syllables (mini-breaths), so each starts afresh. Upsweeps and Downsweeps slide the tension through each syllable. Warble rocks the tension back and forth on one breath.' },
      { id: 'rate', label: 'Syllable rate', perform: true, min: 1, max: 40, def: 8, log: true, fmt: (v) => `${v.toFixed(1)} /s`, showIf: (P) => P.syllable !== 'whistle', hint: 'Syllables a second, in every syllable but Whistle. Canaries snatch a mini-breath between syllables at up to about 30 a second; faster, they pulse a single breath. The mod wheel raises it from here.' },
      { id: 'duty', label: 'Sound in each syllable', min: 0.15, max: 0.95, def: 0.6, step: 0.01, fmt: pct, showIf: (P) => ['trill', 'up', 'down'].includes(P.syllable), hint: 'How much of each syllable the breath is on, in Trill and the sweeps; the rest is the mini-breath, silent.' },
      { id: 'sweep', label: 'Tension sweep', min: 0, max: 0.9, def: 0.5, step: 0.01, fmt: (v) => `±${(v * 100).toFixed(0)} %`, showIf: (P) => ['up', 'down', 'warble'].includes(P.syllable), hint: 'How far the sweeps and the warble move the labial tension about its setting. At the default tension, ±50 % moves the pitch over about 8 semitones and ±90 % over about an octave.' },
    ],
  },
  {
    title: 'Vocal tract',
    params: [
      { id: 'trachea', label: 'Trachea length', min: 1, max: 12, def: 3.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} cm`, hint: 'The windpipe between the syrinx and the mouth: a tube closed at the syrinx and open at the glottis, resonant at c/4L and its odd multiples (2.45 kHz and 7.4 kHz at a zebra finch’s 3.5 cm). Its resonances lift the harmonics near them.' },
      { id: 'reflect', label: 'Reflection at the glottis', min: 0, max: 0.95, def: 0.7, step: 0.01, fmt: num(2), hint: 'How much of each pressure wave the open top of the trachea sends back down it (r). Near 1 the tube resonates sharply; at 0 it only delays the sound.' },
      { id: 'track', label: 'Mouth tuned to the note', type: 'checkbox', def: true, perform: true, hint: 'Songbirds widen and narrow the cavity of the throat and upper oesophagus (the OEC) to keep its resonance on the note they sing (Riede and colleagues, 2006). It passes the fundamental and holds back the harmonics, so the song comes out as a pure whistle. The cavity reaches from about 1 to 9 kHz: on keys below C6 it rests at 1 kHz, and the harmonics near it come through. Off, it keeps one resonance, set below, which picks out whichever harmonics fall near it.' },
      { id: 'oec', label: 'Mouth resonance (fixed)', min: 300, max: 8000, def: 4000, log: true, fmt: khz, showIf: (P) => !P.track, hint: 'The Helmholtz resonance of the oropharyngeal–oesophageal cavity when it is not tuned to the note: about 4 kHz in a zebra finch. A songbird’s goes down to about 1 kHz; lower belongs to a bigger bird.' },
      { id: 'q', label: 'Mouth resonance (Q)', min: 0.7, max: 12, def: 2, log: true, fmt: (v) => `Q ${v.toFixed(1)}`, hint: 'How sharply the cavity’s resonance picks out the frequencies near it. Low, it passes the harmonics; high, a tuned cavity leaves the fundamental almost alone.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Birds', [
    { name: 'Canary whistle (Hopf onset)', p: {} },
    { name: 'Canary trill: a mini-breath a syllable', p: { syllable: 'trill', rate: 12, duty: 0.55 } },
    { name: 'Canary’s courting phrase: 17 broad sweeps a second', p: { syllable: 'down', rate: 17, duty: 0.5, sweep: 0.9, tension: 0.55, q: 1.5, inhale: 0.004, exhale: 0.006 } },
    { name: 'Zebra finch: born at zero frequency (SNILC)', p: { tension: 0, drive: 0.03, track: false, oec: 4000, q: 3, trachea: 3.5, reflect: 0.85 } },
    { name: 'Northern cardinal: long whistled slurs', p: { syllable: 'down', rate: 1.8, duty: 0.85, sweep: 0.9, tension: 0.7, q: 5, inhale: 0.02, exhale: 0.03 } },
    { name: 'Great kiskadee: the breath alone bends the pitch', p: { syllable: 'trill', rate: 1.6, duty: 0.7, tension: 0.02, drive: 0.2, inhale: 0.15, exhale: 0.2, track: false, oec: 2500, q: 1 } },
    { name: 'Rufous-collared sparrow: the closing trill', p: { syllable: 'down', rate: 9, duty: 0.5, sweep: 0.9, tension: 0.9, q: 5, inhale: 0.005, exhale: 0.008 } },
    { name: 'Hermit thrush: flute tones, just intonation', p: { tension: 1, q: 8, inhale: 0.05, exhale: 0.12, drive: 0.06, temperament: 'just', venue: 'recital', room: 0.45 } },
    { name: 'Winter wren: 36 notes a second', p: { syllable: 'up', rate: 36, duty: 0.7, sweep: 0.9, tension: 0.6, inhale: 0.002, exhale: 0.002 } },
    { name: 'Nightjar’s churr: 32 notes a second', p: { syllable: 'trill', rate: 32, inhale: 0.004, exhale: 0.006, tension: 0.1, drive: 0.05, track: false, oec: 1900, q: 1.5 } },
    { name: 'A crow’s caw', p: { syllable: 'trill', rate: 1.5, duty: 0.5, tension: -0.05, drive: 0.12, noise: 0.05, trachea: 10, reflect: 0.9, track: false, oec: 1500, q: 1, inhale: 0.03, exhale: 0.05 } },
  ]),
  ...under('Voices to play', [
    { name: 'Whistling lead: a slow breath and a vibrato', p: { syllable: 'warble', rate: 5.3, sweep: 0.05, tension: 0.8, inhale: 0.05, exhale: 0.1, noise: 0.008, q: 1.2 } },
    { name: 'Reedy lead: labia near the saddle-node', p: { tension: 0.02, drive: 0.12, track: false, oec: 1300, q: 1.2, trachea: 6, reflect: 0.6, noise: 0.004 } },
    { name: 'Buzzing bass: a giant bird’s throat', p: { tension: -0.1, drive: 0.05, track: false, oec: 500, q: 0.9, trachea: 12, reflect: 0.85, inhale: 0.004, exhale: 0.04 } },
    { name: 'Vowel bass: a mouth that rings at 900 Hz', p: { tension: 0, drive: 0.03, track: false, oec: 900, q: 9, trachea: 12, reflect: 0, inhale: 0.004 } },
    { name: 'Tremolo: 14 reedy strokes a second', p: { syllable: 'trill', rate: 14, duty: 0.8, tension: 0.05, drive: 0.05, track: false, oec: 1800, q: 1, inhale: 0.003, exhale: 0.008 } },
    { name: 'A low hoot, breathed slowly in', p: { syllable: 'warble', rate: 7, sweep: 0.06, inhale: 0.12, exhale: 0.2, track: false, oec: 300, q: 1.2, noise: 0.008, drive: 0.05 } },
    { name: 'Hoots from the woods at night', p: { tension: 1, trachea: 12, reflect: 0.9, inhale: 0.06, exhale: 0.12, q: 1, syllable: 'trill', rate: 1, duty: 0.45, noise: 0.012, venue: 'hall', room: 0.6 } },
  ]),
  ...under('Syllables', [
    { name: 'Upsweeps: the tension climbs in each syllable', p: { syllable: 'up', rate: 6, duty: 0.7, sweep: 0.6 } },
    { name: 'Downsweeps: the tension lets go in each syllable', p: { syllable: 'down', rate: 5, duty: 0.75, sweep: 0.6 } },
    { name: 'Warble: one breath, the pitch rocking', p: { syllable: 'warble', rate: 9, sweep: 0.35 } },
    { name: 'Fast trill (25 a second)', p: { syllable: 'trill', rate: 25, duty: 0.5, inhale: 0.004, exhale: 0.006 } },
    { name: 'Slow downslurs through a mouth that follows', p: { syllable: 'down', rate: 2.2, duty: 0.8, sweep: 0.9, tension: 0.6, q: 6, inhale: 0.03, exhale: 0.04 } },
    { name: 'Siren: one long rise a second', p: { syllable: 'up', rate: 1, sweep: 0.9, duty: 0.95 } },
    { name: 'Falling zaps: two a second', p: { syllable: 'down', rate: 2, sweep: 0.9, duty: 0.5, inhale: 0.002, exhale: 0.02, tension: 0.6 } },
    { name: 'Robot chatter: 13 upsweeps a second', p: { syllable: 'up', rate: 13, sweep: 0.9, track: false, oec: 2500, tension: 0.35 } },
    { name: 'Ticks: a dry pulse, eight a second', p: { syllable: 'trill', duty: 0.15, tension: -0.1, drive: 0.03, inhale: 0.002, exhale: 0.004, track: false, oec: 2200, q: 3 } },
    { name: 'Insect: 40 pulses a second', p: { syllable: 'trill', rate: 40, duty: 0.4, tension: 0.6, drive: 0.3, inhale: 0.002, exhale: 0.003 } },
    { name: 'Dawn chorus: hold a high chord', p: { syllable: 'warble', rate: 3, sweep: 0.6, tension: 0.6, noise: 0.012, drive: 0.12, venue: 'hall', room: 0.6 } },
  ]),
  ...under('How a note is born', [
    { name: 'Slow breath, Hopf onset: it swells from nothing', p: { inhale: 0.2, exhale: 0.2, noise: 0.001 } },
    { name: 'Slow breath, saddle-node: a low buzz climbs into the note', p: { tension: 0, drive: 0.03, inhale: 0.2, exhale: 0.2, noise: 0.001, track: false, q: 3, reflect: 0.85 } },
    { name: 'Barely past the saddle-node: a buzz of clicks', p: { tension: -0.1, drive: 0.005, noise: 0, track: false, oec: 5000, q: 1, reflect: 0.3 } },
    { name: 'Buzzy calls: trill near the saddle-node', p: { syllable: 'trill', rate: 7, duty: 0.6, tension: 0.05, drive: 0.02, track: false, oec: 3500, q: 2.5 } },
    { name: 'Sweeps across the bifurcation', p: { syllable: 'down', rate: 3, duty: 0.85, tension: 0.3, sweep: 0.9, drive: 0.05, track: false, oec: 3000, q: 1.5 } },
    { name: 'Barely past a Hopf onset, in rough air: it rasps', p: { drive: 0.012, noise: 0.03 } },
    { name: 'Turbulence flips the labia on and off: a sputter', p: { tension: 0, drive: 0.01, noise: 0.05, track: false, oec: 3500 } },
    { name: 'Hard, slow breath: pitch climbs with the pressure', p: { tension: 0.3, drive: 0.4, inhale: 0.2, exhale: 0.25, q: 3, noise: 0.001 } },
    { name: 'Hard breath: wide, fast swings', p: { drive: 0.4, q: 1, track: false, oec: 5000 } },
    { name: 'Sputtering engine: rough breath, slack labia', p: { tension: -0.2, drive: 0.01, noise: 0.05, track: false, oec: 700, q: 1, trachea: 10 } },
  ]),
  ...under('The mouth and the windpipe', [
    { name: 'Zebra finch, mouth tuned: the top two octaves whistle', p: { tension: 0, drive: 0.03, q: 8, reflect: 0.85 } },
    { name: 'The mouth held still: one harmonic lights up', p: { tension: -0.1, drive: 0.01, track: false, oec: 2000, q: 12, reflect: 0, noise: 0.001 } },
    { name: 'Bare syrinx: no windpipe, hardly a mouth', p: { tension: 0.05, track: false, oec: 1500, q: 0.7, reflect: 0, trachea: 1 } },
    { name: 'Long trachea (12 cm)', p: { trachea: 12, reflect: 0.9, track: false, oec: 2000, q: 1.2, tension: 0.15, drive: 0.06 } },
  ]),
  ...under('Beyond a songbird', [
    { name: 'Warble at 40 a second: a wobble becomes a colour', p: { syllable: 'warble', rate: 40, sweep: 0.6, q: 1 } },
  ]),
];
