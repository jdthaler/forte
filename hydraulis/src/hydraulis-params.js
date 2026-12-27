// hydraulis-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pa = (v) => `${v.toFixed(0)} Pa (${(v / 9.81).toFixed(0)} mm of water)`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;
// a pump's cycle at this effort, as hydraulis-model.h's strokeTime: 4 s down to 0.4 s
export const strokeTime = (e) => 4 * 0.1 ** e;

export const GROUPS = [
  {
    title: 'Ranks',
    params: [
      { id: 'open', face: 'lever', label: 'Open rank', perform: true, type: 'checkbox', def: true,
        hint: 'Open bronze pipes at the written pitch, of nearly one bore as the Dion organ’s are, so slender in the bass and wide in the treble: the hydraulis’s bright, reedy voice, which sounds from the pipes’ tops as well as their mouths. A stopcock turns the rank’s channel on.' },
      { id: 'stopped', face: 'lever', label: 'Stopped rank', perform: true, type: 'checkbox', def: false,
        hint: 'Pipes capped at the top, so half as long for the same pitch and sounding only the odd harmonics (1, 3, 5…): a hollow flute, softer than the open rank. Aquincum’s organ had three stopped ranks to its one open one.' },
      { id: 'low', face: 'lever', label: 'Low stopped (rank, an octave down)', perform: true, type: 'checkbox', def: false,
        hint: 'Stopped pipes an octave down, as long as the open rank’s: a dark hum under the note. Below A1 it breaks back to the unison, so that no pipe sounds under 27.5 Hz.' },
      { id: 'high', face: 'lever', label: 'High stopped (rank, an octave up)', perform: true, type: 'checkbox', def: false,
        hint: 'Stopped pipes an octave up, a quarter of the open rank’s length: a whistling edge over the note.' },
    ],
  },
  {
    title: 'Pumps and water',
    params: [
      { id: 'effort', label: 'Pumping effort', perform: true, min: 0, max: 1, def: 0.5, step: 0.01,
        fmt: (v) => `up to ${(60 / strokeTime(v)).toFixed(0)} strokes/min`,
        hint: 'How fast and how hard the pumpers work the levers (strokes a minute from each pump): each stroke of a piston pushes 2 litres of air through its valve into the bowl under the water, faster the more the wind has sagged. They rest while the bowl is full, and near full effort they fall a little short of the pace. Too slow for the pipes and the wind sags under chords (all four ranks need hard pumping); fast, and the bowl stays full, air gurgling out under its rim. Mod wheel and key pressure: harder pumping.' },
      { id: 'pumps', label: 'Pumps', type: 'select', def: 'two', options: [['one', 'One pump (Hero)'], ['two', 'Two pumps, in turn (Vitruvius)']],
        shortLabels: ['One', 'Two'],
        hint: 'Hero describes one cylinder and piston; Vitruvius two, worked in turn by a rocking lever, so the strokes can come twice as often for the same effort. You hear it when the pipes draw more than one pump gives: at the default effort, one rank’s chords sound the same on either.' },
      { id: 'rim', label: 'Water height (over the rim, at full wind)', min: 200, max: 2500, def: 700, log: true, fmt: (v) => `${(v / 9.81).toFixed(0)} mm of water (${v.toFixed(0)} Pa)`, // (a height, so the water first)
        hint: 'How deep the inverted bowl (the pnigeus) stands in the cistern. The air in it pushes the water down inside and up outside; once the water inside reaches the rim, air bubbles out under it, so the depth sets the most wind the bowl can hold. The pipes are voiced for 700 Pa: more and they sound louder, brighter and sharp (at 1500 Pa, 7 cents at G3 and 24 at G5), and overblow when pushed.' },
      { id: 'cistern', label: 'Cistern size', min: 0.4, max: 2.5, def: 1, log: true, fmt: (v) => `${times(v)} (bowl ${(60 * Math.sqrt(v)).toFixed(0)} cm across)`,
        hint: 'The width of the bowl and the cistern. Wider water takes more air for the same rise in pressure, so each stroke and each chord moves the wind less, and the water under the rim bounces more slowly. A small cistern makes the wind wobble with every stroke.' },
      { id: 'gurgle', label: 'Gurgle (air bubbling under the rim)', min: 0, max: 2, def: 1, step: 0.01, fmt: times,
        hint: 'How loud the bubbles are that escape under the bowl’s rim when the pumpers overfill it: each one rings at its Minnaert frequency as it breaks away.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'push', label: 'Slide: push time', min: 2, max: 60, def: 10, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms at velocity 0.7`,
        hint: 'How long a key takes to push its perforated slide across, until its holes line up under the pipes. The holes open as two circles sliding over each other, so a slow push lets the jets swell in; a quick one makes them speak at once, with a chiff. Velocity scales it (twice as fast per +0.3).' },
      { id: 'travel', label: 'Slide travel (how far it goes in)', min: 0.05, max: 1, def: 1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of its travel`,
        hint: 'How far a key pushes its slide across. All the way, its holes line up under the pipes; part way, they only overlap, and less wind reaches the feet: at half way the note is softer and about 10 cents flat, and short of that the pipes begin to jump to a higher note or fall silent (the lowest open pipe sooner). A player holds a key part way in to do this (a note’s own slide). Applies to the keys as they push.' },
      { id: 'spring', label: 'Return spring', min: 4, max: 80, def: 15, log: true, fmt: (v) => `shuts in ${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms`,
        hint: 'The spring that pulls the slide back when the key comes up (strips of horn in Hero, iron in Vitruvius). Stiff: the note stops short. Soft: the holes close lazily and the note dies away as its wind is cut.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · slide in ${(2 ** ((0.7 - v) / 0.3)).toFixed(2)} × its time`, // ×2 per −0.3, as the engine's pushTime
        hint: 'Velocity only sets how fast the slide is pushed, which shapes the attack, not the level.' },
    ],
  },
  {
    title: 'Pipes',
    params: [
      { id: 'bore', label: 'Bore scaling', min: 0.05, max: 0.9, def: 0.21, step: 0.01, fmt: (v) => `width halves over ${(1 / v).toFixed(1)} octaves`,
        hint: 'How fast the pipes narrow up the compass. Ancient pipes were of nearly one bore (of Dion’s 40, 24 are 18 mm across and 16 about 10); here they narrow by a quarter over the two octaves (0.21), so the bass pipes are slender and reedy and the treble ones wide and fluty. 0.75 narrows as fast as a modern organ’s normal scale (Töpfer’s, halving on the seventeenth pipe). The pipes keep 34 mm at G3: at 18 mm they overblow in this model. Applies to new notes.' },
      { id: 'cutup', label: 'Mouth cut-up', min: 0.5, max: 2, def: 1, log: true, fmt: times,
        hint: 'The height of the mouth, the distance the jet crosses. Low: brighter, chiffier and quicker to overblow. High: rounder and slower, and too high it will not speak. Applies to new notes.' },
      { id: 'gain', label: 'Jet gain (flue and languid)', min: 0.4, max: 2.5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'How strongly the jet amplifies what it picks up on its way to the edge. Less: slow, gentle speech. More: prompt, chiffy, loud speech. Applies to new notes.' },
      { id: 'offset', label: 'Labium offset', min: 0, max: 1.5, def: 0.4, step: 0.01, fmt: (v) => `${v.toFixed(2)} jet widths`,
        hint: 'How far the edge sits off the jet’s centre line. Centred, the even harmonics vanish; set off, they grow. Applies to new notes.' },
      { id: 'noise', label: 'Jet turbulence', min: 0, max: 4, def: 1, step: 0.05, fmt: times,
        hint: 'The random flutter of the jets: wind noise in the tone, and the seed the oscillation grows from.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys past the two octaves G3–G5 (Aquincum’s thirteen keys spanned about a twelfth): the same voicing carried on, the bass pipes widening and the treble ones narrowing as a modern organ’s, down to an open pipe nearly 6 m long and up to C8.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room (arena)', min: 0, max: 1, def: 0.4, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('The ranks', [
    { name: 'Open rank: bronze pipes, bright and reedy', p: {} },
    { name: 'Stopped rank alone: soft and hollow', p: { open: false, stopped: true } },
    { name: 'Open and stopped ranks together', p: { stopped: true } },
    { name: 'Open rank with a hum an octave below', p: { low: true, effort: 0.65 } },
    { name: 'Stopped octaves below and above', p: { open: false, low: true, high: true } },
    { name: 'All four ranks, as at Aquincum (hard pumping)', p: { stopped: true, low: true, high: true, effort: 0.9 } },
    { name: 'The three stopped ranks, without the open one', p: { open: false, stopped: true, low: true, high: true, effort: 0.9 } },
    { name: 'Stopped octave below, alone: a dark hum', p: { open: false, low: true, effort: 0.4 } },
    { name: 'Stopped octave above, alone: a little whistle', p: { open: false, high: true } },
    { name: 'Warm hum: stopped pipes and their octave below', p: { cutup: 1.2, open: false, stopped: true, low: true, push: 25, noise: 0.3, cistern: 2 } },
    { name: 'Water bass: stopped ranks, slow and deep', p: { open: false, stopped: true, low: true, fullRange: true, effort: 1, cistern: 2 } },
    { name: 'Soft flute: high mouths, slow slides', p: { open: false, stopped: true, cutup: 1.3, push: 30, spring: 50 } },
  ]),
  ...under('Ancient organs and their tunings', [
    { name: 'Vitruvius’s organ: two pumps, iron springs', p: { stopped: true, high: true, effort: 0.85, spring: 6, push: 7, temperament: 'pythagorean' } },
    { name: 'Hero’s organ: one pump, slides on horn springs', p: { pumps: 'one', effort: 0.35, spring: 60, push: 40 } },
    { name: 'Arena: open pipes and whistles on a strong wind', p: { high: true, rim: 1300, effort: 1, push: 4, spring: 6 } },
    { name: 'Indoors: stopped ranks on shallow, wide water', p: { open: false, stopped: true, low: true, rim: 500, cistern: 2, push: 25, spring: 35, gurgle: 0.3, effort: 0.4 } },
    { name: 'Archytas’s enharmonic: quarter tones on E and B', p: { low: true, effort: 0.6, temperament: 'custom', tuningRoot: 4, cents1: -37.04, cents2: -88.27, cents3: -5.87, cents5: -1.96, cents7: 1.96, cents8: -35.08, cents9: -86.31, cents10: -3.91 } },
    { name: 'Archytas’s diatonic: a low F and C, 28/27 above E and B', p: { low: true, effort: 0.6, temperament: 'custom', tuningRoot: 4, cents1: -37.04, cents2: 3.91, cents3: -5.87, cents4: 7.82, cents5: -1.96, cents6: -38.99, cents7: 1.96, cents8: -35.08, cents9: 5.87, cents10: -3.91, cents11: 9.78 } },
    { name: 'Didymus’s diatonic: E F G A as 16/15, 10/9, 9/8', p: { low: true, effort: 0.6, temperament: 'custom', tuningRoot: 4, cents1: 11.73, cents2: -17.6, cents3: -5.87, cents4: 7.82, cents5: -1.96, cents6: 9.78, cents7: 1.96, cents8: 13.69, cents9: -15.64, cents10: -3.91, cents11: 9.78 } },
    { name: 'Ptolemy’s even diatonic: E F G A as 12/11, 11/10, 10/9', p: { low: true, effort: 0.6, temperament: 'custom', tuningRoot: 4, cents1: 50.64, cents2: 31.17, cents3: 15.64, cents4: 7.82, cents5: -1.96, cents6: 48.68, cents7: 1.96, cents8: 52.59, cents9: 33.13, cents10: 17.6, cents11: 9.78 } },
    { name: 'Pythagorean tuning: pure fifths over a drone', p: { temperament: 'pythagorean', tuningRoot: 7, stopped: true, low: true, effort: 0.8 } },
  ]),
  ...under('Pumps, water and wind', [
    { name: 'Small cistern: the wind wobbles', p: { cistern: 0.45, stopped: true } },
    { name: 'Wide cistern: a steady wind', p: { cistern: 2.4, stopped: true } },
    { name: 'One pump (Hero): a stroke at a time', p: { pumps: 'one', effort: 0.4, stopped: true, low: true, cistern: 0.45 } },
    { name: 'Tired pumpers: chords sag, single notes hold', p: { effort: 0.25, stopped: true, low: true } },
    { name: 'Pumpers nearly asleep: a chord runs out of wind', p: { effort: 0, stopped: true, low: true, high: true, cistern: 0.7 } },
    { name: 'Eager pumpers: a full bowl, gurgling', p: { open: false, stopped: true, effort: 1, gurgle: 2, rim: 350 } },
    { name: 'Shallow water: a gentle wind', p: { rim: 350, open: false, stopped: true } },
    { name: 'Deep water, mouths cut higher: loud and sure', p: { rim: 1250, cutup: 1.35 } },
    { name: 'Lullaby: stopped pipes, one pump, uneasy wind', p: { open: false, stopped: true, high: true, cistern: 0.4, pumps: 'one', effort: 0.55, gurgle: 0.3 } },
  ]),
  ...under('Keys, slides and jets', [
    { name: 'Quick slides and a stiff iron spring', p: { push: 3, spring: 5 } },
    { name: 'Slow slides and a soft horn spring', p: { push: 40, spring: 60 } },
    { name: 'Keys half pushed: a soft, flat sigh', p: { open: false, stopped: true, travel: 0.4, push: 30, noise: 2 } },
    { name: 'Turbulent jets: breathy', p: { noise: 3 } },
    { name: 'Modern bore: narrowing as Töpfer’s scale', p: { bore: 0.75 } },
    { name: 'Lips off centre: a buzzing, nasal rank', p: { offset: 1.5, gain: 0.8 } },
    { name: 'Lips on centre: bronze pipes lose their octaves', p: { offset: 0 } },
    { name: 'Half the jet’s gain: pipes slow to wake', p: { gain: 0.5, push: 40 } },
    { name: 'Open pipes overblown: the octave', p: { cutup: 0.65, rim: 1000 } },
    { name: 'Stopped pipes overblown: a flat twelfth', p: { open: false, stopped: true, cutup: 0.5, rim: 1300 } },
  ]),
];
