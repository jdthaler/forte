// brass-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const kpa = (v) => `${v.toFixed(1)} kPa`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;
const pct = (v) => `${(v * 100).toFixed(0)} %`;

// The horns: the order is the contract's (append only).
export const HORNS = [
  ['trombone', 'Tenor trombone in B♭ (slide)'],
  ['trumpet', 'Trumpet in B♭ (valves)'],
  ['flugelhorn', 'Flugelhorn in B♭ (mostly cone)'],
];

export const GROUPS = [
  {
    title: 'Horn',
    params: [
      { id: 'horn', label: 'Horn', face: 'selector', perform: true, type: 'select', def: 'trombone', options: HORNS,
        shortLabels: ['Trombone', 'Trumpet', 'Flugelhorn'],
        hint: 'Which bore the lips blow into. The trombone and trumpet are mostly narrow cylinder, so a loud note steepens into a shock wave on its way to the bell: brassy. The flugelhorn is mostly cone, widening all the way, so the same note stays round and mellow. Each plays its own compass on its partials; beyond it the same horn is built bigger or smaller by octaves. Applies to new notes.' },
      { id: 'shock', label: 'Air nonlinearity (shock waves)', perform: true, min: 0, max: 2, def: 1, step: 0.01, fmt: (v) => (v === 0 ? 'off: linear acoustics' : `${times(v)} real air`),
        hint: 'Loud sound in air travels faster where the pressure is high, (γ + 1)/2 × the flow faster, so the crests of a loud wave catch up with the troughs and steepen into a shock wave inside the tube (Hirschberg et al., 1996). This is the brassy blare of a fortissimo trombone. 0 is the linear acoustics of textbooks: loud notes only get louder, never brassier.' },
      { id: 'plunger', label: 'Plunger mute (over the bell)', perform: true, strip: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${pct(v)} closed`),
        hint: 'A rubber plunger held over the bell. Closing it reflects the treble back into the horn instead of letting it out: the classic wah. Mod wheel and an MPE slide move it.' },
      { id: 'bellSize', label: 'Bell size', min: 0.6, max: 1.5, def: 1, step: 0.01, fmt: times,
        hint: 'The bell’s mouth wider or narrower, its flare redrawn to meet it. A wide bell lets the treble out sooner (bright and open); a narrow one keeps more of it in the horn (darker, and the high partials stronger and easier). Applies to new notes.' },
    ],
  },
  {
    title: 'Player',
    params: [
      { id: 'breath', label: 'Breath (blowing pressure)', perform: true, min: 0.3, max: 2, def: 1, step: 0.01, fmt: times,
        hint: 'How hard the player blows for each velocity: the pressure in the mouth, from about 0.5 kPa (pianissimo) to 5.5 kPa (fortissimo) at C4, a little less for low notes, and above C4 in proportion to the pitch: four times as much at C6. Aftertouch blows up to half as hard again, a crescendo on a held note.' },
      { id: 'lipTension', label: 'Lip tension', min: -300, max: 300, def: 0, step: 1, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} ¢ from the usual`,
        hint: 'How tight the lips are for each note: their own resonance against the horn’s. Tighter lips speak a little sooner and sound a little softer and duller, and far above the usual some notes jump to the next partial up; looser ones are slower to speak and a little brighter, and far below it the lowest notes no longer start when blown softly. The player’s ear moves the slide to keep the note in tune, as far as it can.' },
      { id: 'lipQ', label: 'Lip damping (Q)', min: 5, max: 20, def: 10, step: 0.1, log: true, fmt: (v) => `Q ${v.toFixed(1)}`,
        hint: 'How long the lips would ring on their own. Soft, damp lips (low Q) need more breath to start and are slower to speak; firmer ones (high Q) start sooner, and sound a little brighter.' },
      { id: 'tongue', label: 'Tonguing (attack)', min: 2, max: 80, def: 12, log: true, fmt: (v) => `${v.toFixed(0)} ms`,
        hint: 'How quickly the breath arrives when the tongue lets it go: a hard "t" attack in a few milliseconds, or a soft "d" or breath attack over tens.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys blow.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Trombone', [
    { name: 'Tenor trombone', p: {} },
    { name: 'Ballad trombone: soft breath, open bell', p: { breath: 0.75, tongue: 35, lipQ: 14, bellSize: 1.15 } },
    { name: 'Trombone marcato: hard tongue, firm lips', p: { tongue: 2, lipQ: 20, breath: 1.2 } },
    { name: 'Trombone chorale in a cathedral', p: { breath: 0.7, plunger: 0.3, tongue: 45, lipQ: 14, bellSize: 0.85, venue: 'cathedral', room: 0.7 } },
    { name: 'Brass bass: firm lips, quick and biting', p: { breath: 1.2, tongue: 2, lipQ: 18, lipTension: 70 } },
    { name: 'Soft breath attacks', p: { tongue: 60, breath: 0.7 } },
    { name: 'Narrow bell, softly blown: dark and covered', p: { bellSize: 0.6, breath: 0.8, tongue: 25, shock: 0.5 } },
    { name: 'Wide bell, firm lips, hard tongue: big and open', p: { bellSize: 1.5, lipQ: 15, tongue: 5, breath: 1.25 } },
  ]),
  ...under('Trumpet', [
    { name: 'Trumpet', p: { horn: 'trumpet' } },
    { name: 'Lead trumpet: a hard tongue and tight lips', p: { horn: 'trumpet', breath: 1.1, tongue: 4, lipQ: 12, bellSize: 1.3, shock: 1.2, lipTension: 60 } },
    { name: 'Fanfare trumpets under a high vault', p: { horn: 'trumpet', breath: 1.15, tongue: 3, bellSize: 0.85, lipQ: 13, venue: 'cathedral', room: 0.45 } },
    { name: 'Offstage trumpet, as in Leonore No. 3', p: { horn: 'trumpet', breath: 0.75, venue: 'hall', room: 0.85 } },
    { name: 'Trumpet at a whisper: loose lips, wide bell', p: { horn: 'trumpet', breath: 0.7, tongue: 40, lipTension: -30, bellSize: 1.4 } },
  ]),
  ...under('Flugelhorn', [
    { name: 'Flugelhorn ballad: soft breath, no edge', p: { horn: 'flugelhorn', breath: 0.9, tongue: 45, lipQ: 7 } },
    { name: 'Late-night flugelhorn: barely blown', p: { horn: 'flugelhorn', breath: 0.75, tongue: 40, lipQ: 12, bellSize: 1.1 } },
    { name: 'Round bass: the flugelhorn built big', p: { horn: 'flugelhorn', breath: 1.3, tongue: 6, lipQ: 20, lipTension: 40, bellSize: 1.3 } },
  ]),
  ...under('Under a plunger', [
    { name: 'Plunger half closed: wah', p: { plunger: 0.6 } },
    { name: 'Plunger trombone, nearly shut: talking', p: { plunger: 0.88, breath: 1.5, lipQ: 14, tongue: 6 } },
    { name: 'Plunger shut and blown hard: pinched and nasal', p: { plunger: 0.95, breath: 1.5, lipQ: 14, tongue: 5 } },
    { name: 'Plunger shut tight: only low harmonics get out', p: { plunger: 1 } },
    { name: 'Plunger trumpet, half shut: hollow as a voice', p: { horn: 'trumpet', plunger: 0.7, breath: 1.15, tongue: 6 } },
    { name: 'Trumpet, plunger shut: a small far-off horn', p: { horn: 'trumpet', plunger: 0.9, breath: 1.15 } },
    { name: 'Flugelhorn in a cupped hand', p: { horn: 'flugelhorn', plunger: 0.7, breath: 1.2, tongue: 25 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Trombone fortissimo: shock waves', p: { breath: 1.6 } },
    { name: 'The same fortissimo, linear air: never brassy', p: { breath: 1.6, shock: 0 } },
    { name: 'Trumpet fortissimo: mostly cylinder, it blazes', p: { horn: 'trumpet', breath: 1.4 } },
    { name: 'Trumpet fortissimo in linear air: only louder', p: { horn: 'trumpet', breath: 1.4, shock: 0 } },
    { name: 'Flugelhorn fortissimo: mostly cone, mellow', p: { horn: 'flugelhorn', breath: 1.4 } },
    { name: 'Flugelhorn, air twice as nonlinear: mellow until loud', p: { horn: 'flugelhorn', breath: 1.4, shock: 2 } },
    { name: 'Half the breath, air twice as nonlinear: brassy', p: { breath: 0.8, shock: 2 } },
    { name: 'Tight lips: quick to speak, a little duller', p: { lipTension: 120 } },
    { name: 'Lips too tight: some notes crack and split', p: { lipTension: 280, breath: 0.9 } },
    { name: 'Loose lips: slower to speak, a little brighter', p: { breath: 1.2, tongue: 20, lipTension: -90 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Twice as nonlinear as air', p: { shock: 2, breath: 1.1 } },
    { name: 'As brassy as it gets: wide bell, double shocks', p: { bellSize: 1.5, breath: 1.3, shock: 2, lipQ: 14 } },
    { name: 'Flugelhorn in denser shocks: the cone buzzes too', p: { horn: 'flugelhorn', breath: 1.2, shock: 2, lipQ: 16, tongue: 6 } },
    { name: 'Film-score brass: a wall of shock waves', p: { breath: 1.1, shock: 1.5, bellSize: 1.5, tongue: 30, lipQ: 18, venue: 'hall', room: 0.5 } },
  ]),
];
