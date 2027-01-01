// cyclotron-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint
// says what it does to the sound. The machine is scaled to sound: a key's revolution frequency is
// its note, so a bunch passes the probe a few hundred times a second instead of eight million.

import { VENUE, roomParam, volumeParam } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (d) => (v) => `${(v * 100).toFixed(d)} %`;
const sec = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);
const mm = (d) => (v) => `${v.toFixed(d)} mm`;

export const JAW_OPEN = 120; // mm: the collimators' widest gap, which touches nothing

/** @type {import('../../shared/types.js').Group[]} */
export const GROUPS = [
  {
    title: 'Injection',
    params: [
      { id: 'current', label: 'Beam current', perform: true, min: 0, max: 0.4, def: 0.16, step: 0.005, fmt: pct(1),
        hint: 'How much charge the hardest strike injects, as a share of the most a C4 machine could hold in the standard bunch. The bunch’s own charge is what winds it up: more, and a note opens up sooner. At 0 nothing turns, and the note stays as mellow as it began.' },
      { id: 'length', label: 'Bunch length', min: 0.004, max: 0.12, def: 0.04, log: true, fmt: pct(1),
        hint: 'The bunch’s rms length as it is injected, as a share of the first turn of the C4 machine (the same millimetres in every machine). Long: a note starts dark and has far to open. Short: it is bright from the start.' },
      { id: 'width', label: 'Bunch width', min: 1, max: 20, def: 10, log: true, fmt: mm(1),
        hint: 'The bunch’s rms width across the orbit as it is injected. As wide as it is long, it is round already and hardly changes. Thin and long, it breaks up into beads, which swirl round each other and merge.' },
      { id: 'height', label: 'Bunch height', min: 2, max: 20, def: 12, log: true, fmt: mm(1),
        hint: 'The bunch’s rms height, which the magnet’s focusing holds. A flat bunch’s charge acts mostly on what is near it, so small features turn faster: filaments and beads come out sharper.' },
      { id: 'edge', label: 'Sharp edge', min: 0, max: 1, def: 0.5, step: 0.01, fmt: pct(0),
        hint: 'How sharply the bunch ends. At 0 % it thins out smoothly (a Gaussian), and soon settles into a round core. At 100 % it is an evenly filled oval with an edge, which stays an oval and keeps turning: the brightness wobbles for as long as the note lasts.' },
      { id: 'swirl', label: 'Own circles', min: 0.2, max: 10, def: 1.5, log: true, fmt: mm(1),
        hint: 'How far each particle swings about its own mean orbit (the betatron motion, from the beam’s emittance). It blurs the bunch as the probe hears it, and takes the top off the sound.' },
    ],
  },
  {
    title: 'Machine',
    params: [
      { id: 'climb', label: 'Climb time', min: 0.05, max: 10, def: 1.5, log: true, fmt: sec,
        hint: 'How long the accelerating voltage takes to bring the beam from the first orbit to the last. The pitch holds, since every orbit takes the same time, but the bunch becomes a smaller share of a longer orbit, and the note brightens as it climbs.' },
      { id: 'grow', label: 'Last orbit', perform: true, min: 1, max: 6, def: 3, step: 0.05, fmt: (v) => `×${v.toFixed(2)}`,
        hint: 'The radius of the last orbit over the first one’s, and so the beam’s final speed over its first. A bigger machine ends brighter. A held note circles there until the key comes up.' },
      { id: 'harmonic', label: 'RF harmonic', type: 'select', def: '1', options: [['1', '1st'], ['2', '2nd'], ['4', '4th'], ['6', '6th']],
        hint: 'How many times the accelerating voltage swings in a turn. On a high harmonic the head and the tail of a long bunch miss its crest and gain less, so they fall behind onto smaller orbits, and the bunch bends into an arc that winds into arms. IsoDAR’s runs on the 4th.' },
      { id: 'phase', label: 'RF phase', min: -40, max: 40, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'How far off the crest of the accelerating voltage the bunch’s middle crosses the gaps. Off crest, its head gains more than its tail, or less, and the bunch leans. Heard mostly on a long bunch, or on a high harmonic.' },
      { id: 'jaw', label: 'Collimator gap', min: 10, max: JAW_OPEN, def: JAW_OPEN, step: 1, fmt: (v) => (v >= JAW_OPEN ? 'open' : `${v.toFixed(0)} mm`),
        hint: 'The gap between the jaws that scrape the beam while it climbs. Narrow, they trim the halo and the spiral arms from round the core, for a cleaner, quieter tone.' },
      { id: 'lifetime', label: 'Beam lifetime', min: 0.3, max: 600, def: 120, log: true, fmt: sec,
        hint: 'How long the beam lasts while it circles. H₂⁺ breaks up on what gas is left in the chamber and is lost. Short: notes fade like a plucked string’s.' },
      { id: 'extract', label: 'Extraction time', min: 0.01, max: 3, def: 0.12, log: true, fmt: sec,
        hint: 'Letting go of a key moves a thin electrode, the septum, into the beam, which peels it off and out of the machine in this time, from the outside in. The pedal (Space) keeps the beam circling.' },
    ],
  },
  {
    title: 'Probe',
    params: [
      { id: 'probe', label: 'Probe position', perform: true, min: -40, max: 40, def: 0, step: 0.5, fmt: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} mm`,
        hint: 'Where the two cups stand, from the middle of the bunch: outward (+) or inward (−). Near the middle they hear the core go by. Farther out they hear its edge and the spiral arms: thinner, more hollow, and moving more. The mod wheel moves them outward.' },
      { id: 'spacing', label: 'Cup spacing', min: 0, max: 60, def: 16, step: 1, fmt: mm(0),
        hint: 'The distance between the two cups: the inner one is the left channel, the outer one the right. At 0 both hear the same.' },
      { id: 'slit', label: 'Cup width', min: 4, max: 80, def: 30, log: true, fmt: mm(0),
        hint: 'How wide a part of the beam each cup catches. Narrow cups hear the spiral arms one by one as they pass; wide ones hear the whole bunch at once.' },
      { id: 'cutoff', label: 'Cup cutoff', min: 10, max: 3000, def: 120, log: true, fmt: (v) => `${v.toFixed(0)} Hz`,
        hint: 'The cup’s amplifier is coupled through a capacitor: it passes the harmonics above this and weakens those below.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'The bunch charge the computer keys inject (a MIDI keyboard’s velocity does the same).' },
    ],
  },
  {
    title: 'Output',
    params: [
      roomParam(0.2),
      VENUE,
      volumeParam(0.8),
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

/** @type {import('../../shared/types.js').Preset[]} */
export const PRESETS = [
  ...under('The vortex', [
    { name: 'A bunch winds up', p: {} },
    { name: 'No charge: it never turns', p: { current: 0 } },
    { name: 'Full charge: round at once', p: { current: 0.4, climb: 1 } },
    { name: 'A sharp oval that keeps turning', p: { edge: 1, current: 0.2, width: 9, height: 20, climb: 0.5, grow: 1.3 } },
    { name: 'Beads that swirl and merge', p: { current: 0.06, width: 2, length: 0.07, height: 4, edge: 0.3, swirl: 0.3, climb: 1, grow: 1.2, slit: 60 } },
    { name: 'A slow bloom', p: { current: 0.07, length: 0.07, width: 8, climb: 5, grow: 4, extract: 0.5 } },
  ]),
  ...under('The machine', [
    { name: 'IsoDAR: a tiny, tight bunch', p: { current: 0.3, length: 0.005, width: 2,
      height: 5, edge: 0, swirl: 0.5, harmonic: '4', climb: 0.4, grow: 6, jaw: 30, cutoff: 500 } },
    { name: '4th harmonic: an arc winds into arms', p: { harmonic: '4', length: 0.09, width: 6, current: 0.1, edge: 0.2, climb: 1.2, grow: 2.5, slit: 20 } },
    { name: 'Off the crest: a leaning bunch', p: { harmonic: '4', phase: 35, length: 0.05, width: 6, current: 0.04, climb: 2, grow: 3 } },
    { name: 'Tight collimators: the core alone', p: { jaw: 26, current: 0.2, length: 0.05, climb: 0.8 } },
    { name: 'The biggest machine', p: { grow: 6, climb: 3, length: 0.05 } },
    { name: 'A bad vacuum: the beam dies away', p: { lifetime: 0.7, climb: 0.3, length: 0.02 } },
  ]),
  ...under('The probe', [
    { name: 'Out in the spiral arms', p: { probe: 26, slit: 12, spacing: 8, width: 7, length: 0.06, edge: 0.8, current: 0.1 } },
    { name: 'A cup on either side', p: { spacing: 50, slit: 20, edge: 1, width: 8, length: 0.05, height: 16, current: 0.12, climb: 0.8, grow: 1.8 } },
    { name: 'The whole beam at once', p: { spacing: 0, slit: 80 } },
  ]),
  ...under('Voices to play', [
    { name: 'Reed organ: no climb at all', p: { climb: 0.05, grow: 1.5, length: 0.015, width: 10, edge: 0, extract: 0.05, cutoff: 40 } },
    { name: 'Soft flute', p: { current: 0.02, length: 0.05, width: 14, grow: 1, climb: 0.05, swirl: 6, slit: 80, cutoff: 10, extract: 0.15 } },
    { name: 'Slow strings', p: { current: 0.12, length: 0.08, width: 7, height: 18, edge: 1, climb: 2.5, grow: 2, swirl: 2.5, spacing: 30, extract: 0.8 } },
    { name: 'Plucked wire', p: { lifetime: 0.9, length: 0.008, width: 6, climb: 0.1, grow: 2, edge: 0, extract: 0.2, cutoff: 300 } },
    { name: 'Deep bass', p: { length: 0.03, width: 14, climb: 0.25, grow: 2, swirl: 3, spacing: 0, slit: 60, cutoff: 20, extract: 0.08 } },
    { name: 'Opening brass', p: { current: 0.25, length: 0.09, width: 9, climb: 0.35, grow: 3, swirl: 2, extract: 0.08, cutoff: 60 } },
    { name: 'A pad that outlasts the key', p: { length: 0.06, width: 8, edge: 1, height: 20, climb: 4, grow: 2.5, swirl: 3, spacing: 36, slit: 24, extract: 3 } },
  ]),
];
