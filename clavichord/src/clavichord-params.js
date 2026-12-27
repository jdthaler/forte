// clavichord-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// The model's constants that the page needs (as clavichord-model.h has them).
export const KEY_LO = 29, KEY_HI = 89;    // FF – f³: the compass
export const KEY_MIN = 21, KEY_MAX = 108; // with the full range open
export const OCTAVE_TOP = 52;             // the highest key with a 4′ string
// Velocity 0..1 → the tangent's speed onto the strings: 12 cm/s (pp) … 1.2 m/s (ff).
export const tangentSpeed = (vel) => 0.12 * 10 ** Math.min(1, Math.max(0, vel));
const grams = (n) => `${((n * 1000) / 9.81).toFixed(0)} g`;

export const GROUPS = [
  {
    title: 'Touch',
    params: [
      { id: 'press', label: 'Finger pressure (on the key)', perform: true, min: 0.5, max: 6, def: 2, log: true, fmt: (v) => `${v.toFixed(2)} N (${grams(v)})`,
        hint: 'How hard the finger holds the key down once it has struck. The tangent stays on the strings, so it holds them up, stretched: press harder and the note goes sharp, lighter and it goes slightly flat; its loudness and tone hardly change. The strings were tuned at 2 N.' },
      { id: 'bebung', label: 'Bebung (finger vibrato)', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off' : `± ${(v * 90).toFixed(0)} %`),
        hint: 'The clavichord’s own vibrato: the finger rocks its pressure on the held key, the tangent lifts the strings and lets them back, and the pitch wavers with it. How far the pressure swings (the mod wheel). With aftertouch or MPE pressure you can do it yourself.' },
      { id: 'rate', label: 'Bebung rate', perform: true, min: 2, max: 9, def: 5, step: 0.1, fmt: (v) => `${v.toFixed(1)} Hz`,
        showIf: (P) => P.bebung > 0, hint: 'How fast the finger rocks.' },
      { id: 'mass', label: 'Key and finger (mass at the tangent)', min: 4, max: 40, def: 12, log: true, fmt: (v) => `${v.toFixed(0)} g`,
        hint: 'What holds the strings’ end: the key and the finger on it. A heavy one stays put, for a firm, long note. A light one gives as the strings swing, so the note leaks into the finger: it dies much sooner, and in the bass it sounds sharp.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.6, step: 0.01, fmt: (v) => `${v.toFixed(2)} · tangent ${(12 * 10 ** v).toFixed(0)} cm/s`,
        hint: 'How fast the tangent meets the strings. Faster is louder, and the note starts a little sharp before it settles; the tone hardly changes.' },
    ],
  },
  {
    title: 'Strings',
    params: [
      { id: 'fretting', label: 'Fretting', type: 'select', def: 'unfretted',
        options: [['unfretted', 'Unfretted (bundfrei): two strings to every key'], ['fretted', 'Double-fretted (gebunden): neighbours share, D and A free']],
        hint: 'On a fretted clavichord two neighbouring keys share a pair of strings, their tangents a semitone apart along it: the one nearer the bridge sounds, so C and C♯ cannot sound together. Let the upper go while the lower is held, and the lower speaks again, plucked by the string springing back.' },
      { id: 'wire', label: 'Wire', type: 'select', def: 'iron',
        options: [['iron', 'Brass in the bass, iron from c up'], ['brass', 'Brass throughout']], shortLabels: ['Brass and iron', 'Brass'],
        hint: 'What the strings from c up are made of; those below are brass either way. Brass throughout is how the clavichords whose sound has been measured are strung. It stretches twice as easily as iron, so a pressed key and the bebung bend the note less than half as far, and it loses less within itself, so the note rings about a tenth longer. Changing it lets what sounds die away.' },
      { id: 'octave', label: '4′ strings (in the bass)', type: 'checkbox', def: false,
        hint: 'A third string an octave up beside each pair in the bass (to e), struck by the same tangent and tuned to the pair, as on some of Hieronymus Albrecht Hass’s large clavichords. It adds to the note’s 4th and 8th partials and takes from its 2nd: a brighter, leaner bass.' },
      { id: 'detune', label: 'Unison spread (the pair)', min: 0, max: 8, def: 1.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'No two strings of a pair are ever exactly in tune: a cent or two apart, they beat slowly. Applies to new notes.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond the five-octave FF–f³ compass: the same scale of strings, carried on down to A0 and up to C8.' },
    ],
  },
  {
    title: 'Damping and soundboard',
    params: [
      { id: 'listing', label: 'Listing cloth', min: 0.02, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'The cloth woven between the strings by the hitchpins. It holds them a few centimetres behind the tangent, damps the stretch between, which would otherwise ring at a pitch of its own, and stops the whole string when the key lets go. Thin it out to hear the afterlengths and a long, open-string release, under a softer touch that bends the note further.' },
      { id: 'loss', label: 'String losses (air and wire)', min: 0.25, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'Scales the air’s drag on the wire and its internal friction. More: every note is duller and dies sooner. Applies to new notes.' },
      { id: 'soundboard', label: 'Soundboard', type: 'checkbox', def: true,
        hint: 'The strings themselves make almost no sound; the small, thin board under the bridge does. Off, you hear the force on the bridge directly, as a contact pickup would.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Unfretted: two strings to every key', p: {} },
    { name: 'Singing slow movement: long notes, wide bebung', p: { bebung: 0.9, rate: 3, loss: 0.4, press: 2.6 } },
    { name: 'Freshly strung: a long, clear ring', p: { loss: 0.3, detune: 0.5 } },
    { name: 'Fretless bass: heavy fingers, long strings', p: { mass: 28, loss: 0.3, bebung: 0.2, rate: 5.2, fullRange: true } },
    { name: 'Zither: nothing stops the strings', p: { listing: 0.02, detune: 4, octave: true, loss: 0.25 } },
    { name: 'Mandolin mutes: thick listing, dead strings', p: { loss: 4, listing: 4 } },
    { name: 'Electric clavichord: a pickup on the bridge', p: { soundboard: false, octave: true, loss: 0.3, listing: 0.15, press: 0.8, detune: 4, mass: 6 } },
  ]),
  ...under('Makers and regions', [
    { name: 'After Hass, Hamburg 1743: 4′ strings in the bass', p: { octave: true } },
    { name: 'Classical clavichord, A = 430, Kirnberger III', p: { pitch: 430, temperament: 'kirnberger' } },
    { name: 'Organist’s practice clavichord, at Chorton', p: { fretting: 'fretted', pitch: 466, temperament: 'meantone', press: 2.5 } },
    { name: 'Fretted clavichord at A = 392: slack strings', p: { fretting: 'fretted', pitch: 392, press: 1.5 } },
    { name: 'Double-fretted: neighbours cut each other off', p: { fretting: 'fretted' } },
    { name: 'Fretted in ¼-comma meantone, at A = 415 Hz', p: { fretting: 'fretted', pitch: 415, temperament: 'meantone' } },
    { name: 'Unrestored: dull wire, thin listing', p: { loss: 2.8, detune: 6, listing: 0.12 } },
  ]),
  ...under('Played another way', [
    { name: 'Bebung: the finger rocks the key', p: { bebung: 0.45 } },
    { name: 'Light touch: a shade flat', p: { press: 0.9 } },
    { name: 'Heavy touch: pressed sharp', p: { press: 5 } },
    { name: 'Heavy key, heavy finger: a firmer, longer note', p: { mass: 32 } },
    { name: 'Light key, light finger: quick, short notes', p: { mass: 5, press: 1.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'No listing: the afterlengths ring', p: { listing: 0.03 } },
    { name: 'Ghosts: bare afterlengths under a light touch', p: { listing: 0.02, loss: 0.4, press: 1.5 } },
    { name: 'Sour pairs: strings eight cents apart', p: { detune: 8, octave: true, loss: 0.4 } },
    { name: 'A 4 g key: the note leaks into the finger', p: { mass: 4 } },
    { name: 'Below the compass: pitch without a fundamental', p: { fullRange: true, loss: 0.6 } },
    { name: 'No soundboard: the bridge alone', p: { soundboard: false, press: 1, mass: 6 } },
  ]),
];
