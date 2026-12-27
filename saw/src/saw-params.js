// saw-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const time = (v) => (v < 1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} ms` : `${v.toFixed(2)} s`);
const secs = (v) => `${v.toFixed(v < 10 ? 1 : 0)} s`;
const hz = (v) => `${v.toFixed(1)} Hz`;
const cm = (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} cm`;

export const GROUPS = [
  {
    title: 'Playing',
    params: [
      { id: 'mode', label: 'Playing', type: 'select', def: 'keys', perform: true, options: [['keys', 'Keys: a saw for every key'], ['saw', 'One saw: the note slides from key to key']], hint: 'A musical saw is one blade, and the player moves its note by bending it, so it plays one note at a time and slides between them. Keys gives every key a saw of its own, so chords play; One saw is the instrument as played, a single note that slides to each key pressed while another is held, and back when it lets go.' },
      { id: 'glide', label: 'Re-bending (key to key)', perform: true, min: 0.005, max: 1.5, def: 0.15, log: true, fmt: time, showIf: (P) => P.mode === 'saw', hint: 'How long the player takes to bend the blade from one note to the next, while the first key is held or its note still rings: the S slides along the blade and the note slides with it, evenly in semitones.' },
      { id: 'excite', label: 'Played with', type: 'select', def: 'bow', perform: true, options: [['bow', 'A bow, on the smooth edge'], ['mallet', 'A felt mallet, on the face']],
        shortLabels: ['Bow', 'Mallet'],
        hint: 'Saws are bowed on their back edge with a cello or double-bass bow, which sustains the note while the key is down, or struck with a soft mallet, which lets it ring.' },
      { id: 'vibrato', label: 'Vibrato (the knee shakes)', perform: true, min: 0, max: 60, def: 12, step: 0.5, fmt: (v) => `±${v.toFixed(v < 10 ? 1 : 0)} ¢`, hint: 'The handle is held between the knees, and a shaking knee wobbles the bend, and with it the note: the saw’s singing vibrato. It comes in once the note has started. The mod wheel shakes it from here.' },
      { id: 'vibRate', label: 'Vibrato rate', min: 2, max: 9, def: 5.5, step: 0.1, fmt: hz, hint: 'How many times a second the knee shakes.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys play: how hard the bow presses, which makes the note speak sooner, and how fast it draws, which makes it louder; or how fast the mallet comes down.' },
    ],
  },
  {
    title: 'The bend',
    params: [
      { id: 'shape', label: 'Bent into', type: 'select', def: 'S', perform: true, options: [['S', 'An S: the curvature turns over'], ['J', 'A J: bent one way only']],
        shortLabels: ['S', 'J'],
        hint: 'Bent into an S, the blade’s curvature changes sign along a line across it, its inflection, and a mode is trapped there: the curved blade on either side cannot carry it, so it rings on, untouched by the hands. Bent into a J there is no inflection and nothing is trapped: the same waves run out to the hands and die at once.' },
      { id: 'bend', label: 'How tight the S (curvature gradient)', perform: true, min: 1.5, max: 20, def: 6, log: true, fmt: (v) => `${v.toFixed(1)} /m²`, hint: 'How fast the curvature changes through the inflection, halfway along a blade 0.75 mm thick (a thicker one is bent tighter in proportion). Tighter squeezes the trapped mode into a narrower band across the blade and raises its pitch, so for the same note the S sits further back toward the handle; looser lets the mode spread out until it reaches the hands, and the note dies away.' },
      { id: 'thickness', label: 'Blade thickness', min: 0.5, max: 1.2, def: 0.75, step: 0.01, fmt: (v) => `${v.toFixed(2)} mm`, hint: 'A thicker blade is stiffer, so each place along it rings higher and every note sits further toward the wide handle end. Bowed, that hardly changes the tone; struck, it changes how much of the mallet’s blow the note takes.' },
      { id: 'ring', label: 'Ring time (at A4)', min: 0.5, max: 12, def: 2.5, log: true, fmt: secs, hint: 'How long the trapped note rings once the bow lifts or the mallet has struck, while the pedal or a held key keeps the hand off the blade, from the steel’s own losses and the sound it gives off, before any of it leaks to the hands. Lower notes ring longer, higher ones shorter.' },
      { id: 'hand', label: 'Hand damping', min: 0.3, max: 6, def: 0.3, log: true, fmt: secs, hint: 'How long the hand takes to quiet the blade once the key comes up, to a thousandth, if the steel lost nothing itself. A firm hand (0.3 s) stops each note; a light one lets it sing on under the next, though never longer than Ring time. The pedal keeps the hand off altogether.' },
    ],
  },
  {
    title: 'Bow and mallet',
    params: [
      { id: 'place', label: 'Where it is played (from the sweet spot)', perform: true, min: -8, max: 8, def: 0, step: 0.1, fmt: cm, hint: 'Where the bow crosses the edge, or the mallet lands, along the blade from the inflection: plus toward the tip. At the inflection the bow drives the trapped mode best. Off it the mode moves less under the bow, so it needs more pressure: five to seven centimetres off, the saw falls silent, or, pressed hard, jumps to the second trapped mode, which moves most there.' },
      { id: 'force', label: 'Bow pressure (× threshold)', perform: true, min: 0.3, max: 12, def: 2.5, log: true, fmt: (v) => `${v.toFixed(1)}×`, showIf: (P) => P.excite === 'bow', hint: 'How hard the bow presses on the edge, as a multiple of the force at which the trapped mode just starts to grow (where the rosin’s fall in friction with speed pays for the mode’s losses) on a blade that rings 2.5 s or less; one that rings longer needs less. Well under 1 the saw stays silent; well above, it speaks at once, bites and can squeal. Velocity and aftertouch press harder.' },
      { id: 'speed', label: 'Bow speed', min: 0.05, max: 0.6, def: 0.2, log: true, fmt: (v) => `${(v * 100).toFixed(0)} cm/s`, showIf: (P) => P.excite === 'bow', hint: 'How fast the bow is drawn across the edge, at a velocity of 0.7 (a harder key draws it faster). Faster is louder, about 6 dB for twice the speed; the tone hardly changes.' },
      { id: 'contact', label: 'Mallet contact time', min: 0.2, max: 6, def: 1.5, log: true, fmt: (v) => `${v.toFixed(v < 1 ? 2 : 1)} ms`, showIf: (P) => P.excite === 'mallet', hint: 'How long the felt stays on the steel. Soft and long reaches only the trapped note; hard and short knocks the higher modes too.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.35, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Bowed saw', p: {} },
    { name: 'Ballad: one saw, wide slides, a slow knee', p: { mode: 'saw', glide: 0.35, vibrato: 26, vibRate: 5, ring: 5, speed: 0.16, force: 2.5, room: 0.45, venue: 'recital' } },
    { name: 'One saw, sliding slowly from note to note', p: { mode: 'saw', glide: 0.9, vibrato: 40, vibRate: 3.5, ring: 8, force: 3 } },
    { name: 'Saws in a cathedral: a wordless choir', p: { vibrato: 25, vibRate: 5, ring: 5, force: 2.5, speed: 0.15, venue: 'cathedral', room: 0.6 } },
    { name: 'Quick saw: clean steps, speaks at once', p: { mode: 'saw', glide: 0.03, force: 3.5, speed: 0.22, vibrato: 14, vibRate: 6 } },
    { name: 'Light bow, drawn fast: each note swells in', p: { force: 1.5, speed: 0.4, vibrato: 14 } },
    { name: 'Thin blade, gentle bend: quick to sing', p: { thickness: 0.5, bend: 5.25, vibrato: 20, force: 3 } },
    { name: 'Flying saucer: long swoops, a wide fast shake', p: { mode: 'saw', glide: 0.9, vibrato: 48, vibRate: 6.8, force: 3.5 } },
    { name: 'Slow, wide vibrato, long ring', p: { mode: 'saw', vibrato: 30, vibRate: 4, ring: 6, glide: 0.3 } },
  ]),
  ...under('Struck, not bowed', [
    { name: 'Struck with a felt mallet', p: { excite: 'mallet' } },
    { name: 'Steel chimes: a soft mallet and a long ring', p: { excite: 'mallet', ring: 12, bend: 17.5, contact: 3, vibrato: 0, thickness: 0.6 } },
    { name: 'Struck, a tight S: trapped, it rings on', p: { excite: 'mallet', bend: 16, ring: 12, contact: 3 } },
    { name: 'Soft mallet, long ring: glassy chimes', p: { excite: 'mallet', contact: 3, ring: 10, vibrato: 6, bend: 12 } },
    { name: 'Struck once, then bent: one ring, many notes', p: { mode: 'saw', excite: 'mallet', glide: 0.35, ring: 12, vibrato: 30, vibRate: 4.5, contact: 1 } },
    { name: 'One saw, struck, then bent while it rings', p: { mode: 'saw', excite: 'mallet', ring: 12, glide: 0.5, vibrato: 20, contact: 3 } },
    { name: 'Struck, then shaken: one blade, sliding', p: { mode: 'saw', excite: 'mallet', contact: 0.4, vibrato: 30, vibRate: 6.5, glide: 0.1, ring: 4 } },
    { name: 'Hard beater, fast deep shake: a cartoon ghost', p: { excite: 'mallet', contact: 0.2, vibrato: 55, vibRate: 8.5, ring: 2, thickness: 0.5, bend: 15 } },
    { name: 'Dry knocks: a stiff blade, barely bent', p: { excite: 'mallet', bend: 1.5, thickness: 1.2, contact: 0.8, vibrato: 0 } },
    { name: 'Loose bend, hard beater: plucked tin', p: { excite: 'mallet', contact: 0.3, bend: 2.2, vibrato: 0, ring: 1.5 } },
  ]),
  ...under('Played another way', [
    { name: 'A still knee: no vibrato', p: { vibrato: 0 } },
    { name: 'Heavy bow, drawn slowly: it speaks at once', p: { force: 4, speed: 0.12, vibrato: 20, vibRate: 4.5 } },
    { name: 'Quick blade, quick bow: short notes speak', p: { ring: 0.9, force: 1.7, speed: 0.25, vibrato: 0 } },
    { name: 'A shaking leg: ±60 ¢, nine times a second', p: { vibrato: 60, vibRate: 9 } },
    { name: 'Siren: the widest, slowest sway', p: { mode: 'saw', vibrato: 60, vibRate: 2, glide: 1.5, force: 3 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Barely past the threshold: one pure line', p: { force: 1.5, speed: 0.08, vibrato: 0, ring: 2 } },
    { name: 'Bent into a J: no inflection, no note', p: { shape: 'J', excite: 'mallet' } },
    { name: 'A hard mallet off centre: three trapped modes', p: { excite: 'mallet', contact: 0.2, place: 5, ring: 8, vibrato: 0 } },
    { name: 'Struck, a loose S: it leaks into the hands', p: { excite: 'mallet', bend: 1.8, contact: 3 } },
    { name: 'Bowed 7 cm off the spot: other modes answer', p: { place: 7, force: 6, speed: 0.12 } },
    { name: 'Hard mallet, dead steel: a tuned tick', p: { excite: 'mallet', contact: 0.2, ring: 0.6, vibrato: 0 } },
    { name: 'Pressing too hard: some notes leap up a tenth', p: { force: 9, speed: 0.11 } },
    { name: 'Whistling blade: every note jumps up a tenth', p: { bend: 3.75, force: 9, vibrato: 0, speed: 0.12, thickness: 0.6 } },
  ]),
];
