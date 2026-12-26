// harpsichord-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const mm = (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} mm`;

// The model's constants that the page needs (as harpsichord-model.h has them).
export const KEY_LO = 29, KEY_HI = 89;        // FF – f³, 61 keys: the compass
export const KEY_MIN = 21, KEY_MAX = 108;     // with the full range open
// Registers: which jacks pluck which strings, from which manual.
export const ROWS = {
  front: { string: 'front', manual: 'upper', name: 'front 8′' },
  back: { string: 'back', manual: 'lower', name: 'back 8′' },
  four: { string: 'four', manual: 'lower', name: '4′' },
  lute: { string: 'back', manual: 'upper', name: 'lute' },
};
// What is built (harpsichord-model.h, Build): the harpsichord, the two virginals, the lute-harpsichord.
export const BUILDS = ['double', 'muselar', 'spinett', 'lauten'];
export const isVirginal = (P) => P.build === 'muselar' || P.build === 'spinett';
const winged = (P) => !isVirginal(P); // the wing-shaped ones: the harpsichord and the lute-harpsichord
// Velocity 0..1 → jack speed: 6 cm/s (pp) … 60 cm/s (ff).
export const jackSpeed = (vel) => 0.06 * 10 ** Math.min(1, Math.max(0, vel));

export const GROUPS = [
  {
    title: 'Instrument',
    params: [
      { id: 'build', label: 'Instrument', type: 'select', def: 'double',
        options: [['double', 'Harpsichord (Flemish double, wire strings)'], ['muselar', 'Virginal: muselar (plucked near the middle)'], ['spinett', 'Virginal: spinett (plucked near one end)'], ['lauten', 'Lute-harpsichord (Lautenwerck: gut strings)']],
        shortLabels: ['Harpsichord', 'Muselar', 'Spinett', 'Lute-harpsichord'],
        hint: 'The same jacks, plectra and strings, built three ways. A virginal has one set of strings running across a box, both of its bridges on the soundboard, so each string drives the board at both ends: the muselar plucks them near the middle (round, flute-like), the spinett near one end (bright). The lute-harpsichord, Bach’s Lautenwerck, is a harpsichord strung in gut on a shorter scale, with a brass 4′: the gut’s own losses soak up the upper partials, so the tone is darker and dies sooner, like a lute’s.' },
    ],
  },
  {
    title: 'Registration',
    params: [
      { id: 'manual', showIf: winged, label: 'Play on', perform: true, type: 'select', def: 'lower',
        options: [['lower', 'Lower manual (back 8′, 4′)'], ['upper', 'Upper manual (front 8′, lute)']],
        hint: 'A French double: the upper manual plucks the front 8′ strings nearest the nut; the lower plucks the back 8′ (rounder) and the 4′. The keys here play whichever you choose.' },
      { id: 'coupler', showIf: winged, face: 'lever', label: 'Coupler', perform: true, type: 'checkbox', def: true,
        hint: 'The shove coupler: the lower manual’s keys lift the upper manual’s, so its jacks pluck as well. Two 8′s together, a little apart in pitch and plucking point.' },
      { id: 'front8', showIf: winged, face: 'lever', label: 'Front 8′ (upper manual)', perform: true, type: 'checkbox', def: true,
        hint: 'Plucks nearest the nut (80 mm from it at c²): the brighter of the two 8′s, a little nasal.' },
      { id: 'back8', showIf: winged, face: 'lever', label: 'Back 8′ (lower manual)', perform: true, type: 'checkbox', def: true,
        hint: 'Plucks further from the nut (105 mm at c²): rounder.' },
      { id: 'four', showIf: winged, face: 'lever', label: '4′ (lower manual)', perform: true, type: 'checkbox', def: false,
        hint: 'Its own strings, half as long, an octave up: adds brilliance.' },
      { id: 'lute', showIf: winged, face: 'lever', label: 'Lute row (upper manual)', perform: true, type: 'checkbox', def: false,
        hint: 'A row of jacks plucking the back 8′ strings 24 mm from the nut (at c²): thin and nasal, the fundamental weak. With the back 8′ also rising, the lute plucks those strings instead. An English and German addition, not on a Ruckers.' },
      { id: 'buff', face: 'lever', label: 'Buff stop (back 8′)', perform: true, type: 'checkbox', def: false,
        hint: 'Leather pads pressed against the back 8′ strings 10 mm from the nut (on a virginal, its one set of strings). They barely touch the fundamental and soak up the upper partials: a short, dull, pizzicato tone.' },
      { id: 'hooks', face: 'lever', label: 'Arpichordium (bass hooks)', perform: true, type: 'checkbox', def: false, showIf: isVirginal,
        hint: 'A muselar’s stop: a batten of lead hooks set just under the bass strings (up to e) by the bridge. The strings rattle against them as they swing: a buzzing, harp-like bass. Off, a muselar’s bass still grunts on fast repeated notes, as van Blankenburg complained (1739): its strings, plucked near the middle, swing widest where the plectrum comes back.' },
    ],
  },
  {
    title: 'Plectra',
    params: [
      { id: 'material', label: 'Plectrum', type: 'select', def: 'delrin',
        options: [['delrin', 'Delrin (flat, slippery: μ = 0.2)'], ['quill', 'Bird quill (tapered, μ = 0.3)']],
        hint: 'Its shape and its friction on the wire. A quill is cut thin towards the tip and grips the wire more, so at the same stiffness it holds the string a little longer and lets go a little harder: a touch louder.' },
      { id: 'stiff', label: 'Voicing: stiffness at the tip', min: 250, max: 2500, def: 1000, log: true, fmt: (v) => `${v.toFixed(0)} N/m`,
        hint: 'How stiff the voicer has left the plectra (about this value at the top of the keyboard; the slacker strings below get weaker ones). Stiffer plectra carry the string further before it slips off: louder, and a heavier touch. Too stiff, and a plectrum lifts its string to the jack rail without letting go: no pluck.' },
      { id: 'overlap', label: 'Overlap past the string', min: 0.2, max: 1.0, def: 0.6, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'How far the plectrum reaches past the string. More overlap: the string slides further before it slips off, at a larger force.' },
      { id: 'stagger', showIf: winged, label: 'Stagger between rows', min: 0, max: 2, def: 0.5, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm`,
        hint: 'The rows are set at slightly different heights, so they pluck one after another (back 8′, front 8′, 4′) rather than all at once.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · jack ${(100 * jackSpeed(v)).toFixed(0)} cm/s`,
        hint: 'How fast the key lifts the jack. It hardly changes the loudness or the tone of one set of strings: the plectrum lets go where it lets go. Faster keys pluck sooner, with a louder knock, and pluck two sets closer together.' },
    ],
  },
  {
    title: 'Plucking points (at c²)',
    params: [
      { id: 'xFront', showIf: winged, label: 'Front 8′ from the nut', min: 10, max: 180, def: 80, step: 1, fmt: mm,
        hint: 'A partial whose node falls on the plucking point is not excited: plucked at 1/n of the string, partial n and its multiples are missing (the comb). Nearer the nut, more upper partials: brighter, thinner.' },
      { id: 'xBack', showIf: winged, label: 'Back 8′ from the nut', min: 10, max: 180, def: 105, step: 1, fmt: mm,
        hint: 'Where the back 8′ jacks pluck at c², measured from the nut (the row runs straight and the nut curves away from it, so further in the bass, nearer in the treble). Plucked at 1/n of the string, partial n and its multiples are missing; further from the nut than the front 8′, so rounder.' },
      { id: 'xFour', showIf: winged, label: '4′ from its nut', min: 10, max: 80, def: 63, step: 1, fmt: mm,
        hint: 'Where the 4′ jacks pluck their own strings, half as long, at c², measured from their nut. Plucked at 1/n of the string, partial n and its multiples are missing; nearer the nut, brighter and thinner.' },
      { id: 'jackLine', showIf: isVirginal, label: 'Jack line moved (virginal)', min: -120, max: 120, def: 0, step: 1, fmt: (v) => (v === 0 ? 'as built' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(0)} mm`),
        hint: 'Slides the virginal’s row of jacks along its strings, every plucking point by the same distance: + towards the middle of the strings (rounder, the comb’s notches lower), − towards the nearer bridge (brighter). The muselar and the spinett are the same mechanism with the jacks in different places.' },
      { id: 'xLute', showIf: winged, label: 'Lute row from the nut', min: 4, max: 40, def: 24, step: 1, fmt: mm,
        hint: 'Where the lute row plucks at c², measured from the nut: much nearer it than the 8′ rows, so the comb’s first missing partial is far up and the tone is thin and nasal. Further out, rounder.' },
    ],
  },
  {
    title: 'Strings and soundboard',
    params: [
      { id: 'detune', showIf: winged, label: 'Unison spread (front vs back 8′)', min: 0, max: 8, def: 1.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'No two choirs are ever exactly in tune: a cent or two apart, they beat slowly. Applies to new notes.' },
      { id: 'loss', label: 'String losses (air and wire)', min: 0.25, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'Scales the air’s drag on the wire and its internal friction. Applies to new notes.' },
      { id: 'damper', label: 'Damper felt', min: 0.1, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'How strongly the damper cloth takes up the string’s motion once the jack has fallen. Less, and the bass rings on longer after you let go; the treble stops quickly either way. Applies to new notes.' },
      { id: 'sympathy', label: 'Sympathetic resonance', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} %`),
        hint: 'While a key is held, its strings are free of their dampers (the 4′ too, plucked or not) and ring along through the bridge with the strings that sound. So do the ends of the strings behind the bridge, which have no dampers: a faint high ring after you let go. The share of the bridge’s motion one string feels from another: 100 % if they all met it at one point.' },
      { id: 'fmax', label: 'Highest partial', min: 4, max: 16, def: 10, step: 0.5, fmt: (v) => `${v.toFixed(1)} kHz`,
        hint: 'Partials above this are left out (and at most 90 per string). Lower it if the CPU pill runs hot. Applies to new notes.' },
      { id: 'kc', label: 'Tension modulation (pitch glide)', type: 'checkbox', def: true,
        hint: 'A firm pluck stretches the wire, so its tension and pitch rise a little, then settle as the note decays. Short treble strings stretch the most.' },
      { id: 'side', label: 'Sideways motion (two-stage decay)', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} %`),
        hint: 'The plectrum drags the string sideways as it slides along it, so the string also swings sideways when it lets go. The bridge gives far less that way, only by rocking: this is how much, as a share of its give up and down. The sideways swing is quieter but drains more slowly, so it takes over as the note dies: the harpsichord’s two-stage decay. Higher: a louder, shorter aftersound.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the five-octave FF–f³ compass: the same scale of strings, carried on down to A0 and up to C8.' },
      { id: 'soundboard', label: 'Soundboard', type: 'checkbox', def: true,
        hint: 'The strings make little sound themselves; the board, driven by the bridge, does. Off, you hear the force on the bridge directly, as a contact pickup would: thin, without the board’s resonances.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.25, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Two 8′ stops coupled: the usual sound', p: {} },
    { name: 'Continuo for a singer: light quill, A = 415', p: { material: 'quill', coupler: false, front8: false, stiff: 640, overlap: 0.5, pitch: 415, temperament: 'vallotti' } },
    { name: 'Twelve-string: 8′ 8′ 4′ loosely tuned', p: { four: true, detune: 8, loss: 0.4, damper: 0.2, xFour: 80 } },
    { name: 'Muted lute row: a funky, clipped chop', p: { manual: 'upper', front8: false, lute: true, buff: true, soundboard: false, stiff: 2000, overlap: 1, damper: 3 } },
    { name: 'Electric harpsichord: strings into a pickup', p: { soundboard: false, four: true, detune: 4, loss: 0.5, stiff: 1400 } },
    { name: 'Walking bass: muselar, buffed and heavy', p: { build: 'muselar', buff: true, stiff: 1800, overlap: 0.9, jackLine: 80, fullRange: true } },
    { name: 'Gut harp: plucked at the middle, left to ring', p: { build: 'lauten', coupler: false, front8: false, xBack: 170, loss: 0.3, damper: 0.1, sympathy: 0.8 } },
  ]),
  ...under('Stops and registrations', [
    { name: 'Full: 8′ 8′ 4′ coupled', p: { four: true } },
    { name: 'Front 8′ alone: plucked near the nut, bright', p: { manual: 'upper', back8: false } },
    { name: 'Back 8′ alone: plucked further in, round', p: { coupler: false, front8: false } },
    { name: '4′ alone: its own strings, an octave up', p: { coupler: false, back8: false, front8: false, four: true } },
    { name: 'Lute row: plucked 24 mm from the nut', p: { manual: 'upper', front8: false, lute: true } },
    { name: 'Buff stop: leather on the back 8′', p: { coupler: false, front8: false, buff: true } },
    { name: 'C. P. E. Bach, 1747: buffed 8′ with the 4′', p: { coupler: false, front8: false, buff: true, four: true } },
    { name: 'Lute row and 4′: nasal, with an octave above', p: { lute: true, front8: false, back8: false, four: true } },
    { name: '4′ plucked close to its nut: tiny and bright', p: { coupler: false, back8: false, front8: false, four: true, xFour: 20 } },
    { name: 'Quill plectra', p: { material: 'quill' } },
    { name: 'Light voicing: soft plectra, little overlap', p: { stiff: 400, overlap: 0.35 } },
    { name: 'Heavy voicing: stiff plectra, deep overlap', p: { stiff: 1600, overlap: 0.9 } },
  ]),
  ...under('Schools and makers', [
    { name: 'Antwerp single: one 8′ and the 4′', p: { back8: false, four: true, material: 'quill', pitch: 415, temperament: 'meantone' } },
    { name: 'German, about 1630: 8′ with the nasal row', p: { back8: false, lute: true, material: 'quill', pitch: 466, temperament: 'meantone' } },
    { name: 'Venetian harpsichord, 1531: plucked far in', p: { coupler: false, front8: false, xBack: 117, material: 'quill', temperament: 'meantone' } },
    { name: 'French double, all stops, at A = 392', p: { four: true, material: 'quill', stiff: 800, pitch: 392 } },
    { name: 'French half voice: the upper manual alone', p: { manual: 'upper', back8: false, material: 'quill', stiff: 560, overlap: 0.4, pitch: 392 } },
    { name: 'English double, all stops, at Handel’s pitch', p: { four: true, material: 'quill', stiff: 1600, overlap: 0.8, pitch: 422.5 } },
    { name: 'Baroque pitch, ¼-comma meantone', p: { pitch: 415, temperament: 'meantone' } },
  ]),
  ...under('Virginals', [
    { name: 'Virginal: muselar, plucked near the middle', p: { build: 'muselar' } },
    { name: 'Virginal: spinett, plucked near one end', p: { build: 'spinett' } },
    { name: 'Muselar with the arpichordium: buzzing bass', p: { build: 'muselar', hooks: true } },
    { name: 'Muselar with the buff: a pizzicato virginal', p: { build: 'muselar', buff: true } },
    { name: 'Antwerp spinett: quill, meantone, A = 415', p: { build: 'spinett', material: 'quill', pitch: 415, temperament: 'meantone' } },
    { name: 'Venetian virginal, 1540: plucked a quarter along', p: { build: 'spinett', jackLine: 35, material: 'quill', temperament: 'meantone' } },
    { name: 'Muselar like the one Vermeer painted', p: { build: 'muselar', hooks: true, material: 'quill', pitch: 415, temperament: 'meantone' } },
    { name: 'Spinett with the arpichordium', p: { build: 'spinett', hooks: true } },
    { name: 'Banjo virginal: plucked at the very end', p: { build: 'spinett', jackLine: -120, loss: 4, damper: 3, stiff: 1400 } },
  ]),
  ...under('Lute-harpsichords', [
    { name: 'Lute-harpsichord: two gut 8′s coupled', p: { build: 'lauten' } },
    { name: 'Lute-harpsichord, one stop: like a theorbo', p: { build: 'lauten', coupler: false, front8: false, pitch: 415 } },
    { name: 'Lute-harpsichord: gut and the brass 4′', p: { build: 'lauten', four: true } },
    { name: 'Lute-harpsichord to fool a lutenist', p: { build: 'lauten', coupler: false, front8: false, buff: true, four: true, pitch: 415 } },
    { name: 'Lute-harpsichord with the buff: dry pizzicato', p: { build: 'lauten', coupler: false, front8: false, buff: true } },
    { name: 'Lute-harpsichord: lute row on gut', p: { build: 'lauten', manual: 'upper', front8: false, lute: true } },
  ]),
  ...under('Physics to hear', [
    { name: 'One string, two decays', p: { coupler: false, front8: false, loss: 0.25, side: 0.6 } },
    { name: 'Back 8′ plucked at the middle: hollow', p: { coupler: false, front8: false, xBack: 178 } },
    { name: 'Two 8′s 8 ¢ apart: a slow shimmer', p: { detune: 8 } },
    { name: 'Rows 2 mm apart: slow keys ripple', p: { four: true, stagger: 2 } },
    { name: 'No soundboard: the bridge alone, thin and dry', p: { soundboard: false } },
    { name: 'Hollow virginal: odd partials that sing', p: { build: 'muselar', jackLine: 120, loss: 0.25, stiff: 800, overlap: 0.7, side: 0 } },
    { name: '4′ plucked 10 mm from its nut: glass', p: { coupler: false, back8: false, front8: false, four: true, xFour: 10, loss: 0.25 } },
    { name: 'Buzzing drone: hooks on long-ringing strings', p: { build: 'spinett', hooks: true, loss: 0.25, damper: 0.15, sympathy: 1, jackLine: -60 } },
    { name: 'Haunted: gut and brass that hardly stop', p: { build: 'lauten', detune: 8, loss: 0.25, side: 1, damper: 0.1, four: true, sympathy: 1 } },
  ]),
];
