// fortepiano-params.js — the knobs. Every parameter has a physical meaning and a
// unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// Key velocity 0..1 → hammer speed, 0.2 … 4 m/s, as the engine maps it (fortepiano-model.h), for the readout.
export const hammerSpeed = (vel) => 0.2 * 20 ** Math.min(1, Math.max(0, vel));

const x = (v) => `×${v < 1 ? v.toFixed(2) : v.toFixed(v < 10 ? 2 : 1)}`;
const sci = (v) => { const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(1)}e${e}`; };

export const GROUPS = [
  {
    title: 'Action',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, step: 0.01, def: 0.6, fmt: (v) => `${v.toFixed(2)} · hammer ${hammerSpeed(v).toFixed(2)} m/s`, hint: 'Hammer speed at the strings. MIDI velocity maps to 0.2–4 m/s.' },
      { id: 'hardness', label: 'Leather hardness', min: 0.2, max: 5, def: 1, log: true, fmt: x, hint: 'Stiffness K of the leather on the hammer, in F = Kδᵖ. Harder (worn, packed) leather: a shorter blow and a slightly brighter, louder note; softer: rounder. In the bass and middle the hammer is lighter than its strings, whose reflections throw it off, so the leather matters less there than a modern hammer’s felt. Applies to new notes.' },
      { id: 'hammerMass', label: 'Hammer mass', min: 0.5, max: 8, def: 1, log: true, fmt: (v) => (v === 1 ? '×1 (about a gram)' : x(v)), hint: 'A Viennese hammer weighs about a gram. Heavier: it stays on the strings longer; in the bass and middle the note comes out rounder and, up to about four times the mass, louder. The treble hardly changes in loudness. Applies to new notes.' },
      { id: 'strike', label: 'Strike position', perform: true, min: 0.03, max: 0.5, step: 0.001, def: 0.11, fmt: (v) => `${v.toFixed(3)} L (1/${(1 / v).toFixed(1)})`, hint: 'Partials with a node at the hammer are missing: striking at 1/9 removes the 9th, 18th, …; at the middle, every even partial. Applies to new notes.' },
      { id: 'damper', label: 'Dampers', min: 0.5, max: 80, def: 20, log: true, fmt: (v) => `${v.toFixed(v < 9.95 ? 1 : 0)} s⁻¹`, hint: 'Decay rate the dampers add as a key comes up, at middle C and below: higher stops a note sooner. Above middle C each pad takes the same share of a wave from a shorter string, so the rate doubles with every octave. Partials with a node under the damper are hardly touched and ring on a moment. The keys above the compass have none.' },
      { id: 'sympathy', label: 'Sympathetic resonance', min: 0, max: 1, step: 0.01, def: 0.3, fmt: (v) => (v === 0 ? 'off' : `${(v * 100).toFixed(0)} %`), hint: 'Every string whose damper is up (the knee lever, a held key) rings along through the bridge. The share of the bridge’s motion one string feels from another: 100 % if they all met it at one point.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false, hint: 'Opens the keys beyond Walter’s FF–g³ compass: the same scale of strings carried on, down to A0 and up to C8.' },
    ],
  },
  {
    title: 'Knee levers',
    params: [
      { id: 'moderator', label: 'Moderator (left knee lever)', pedal: true, perform: true, strip: true, type: 'checkbox', def: false, hint: 'Slides a strip of cloth between the hammers and the strings, so every hammer strikes through it: softer, veiled and quieter. The right knee lever, which lifts the dampers, is Space and the sustain pedal.' },
      { id: 'cloth', label: 'Moderator cloth', perform: true, min: 0.3, max: 3, step: 0.05, def: 1, fmt: (v) => `${v.toFixed(2)} mm`, showIf: (P) => P.moderator, hint: 'Thickness of the cloth the hammers strike through. Thicker: softer still, and the blow loses more of its energy in the cloth. Applies to new notes.' },
    ],
  },
  {
    title: 'Strings',
    params: [
      { id: 'wire', label: 'Wire', type: 'select', def: 'walter', options: [['walter', 'Brass in the bass (to B), iron from c'], ['iron', 'Iron throughout'], ['brass', 'Brass throughout']], hint: 'Brass is denser, half as stiff and lossier than iron, so a brass string is less inharmonic and duller; the scale stays the same, though real brass would break on it from about middle C up. Applies to new notes.' },
      { id: 'stringing', label: 'Strings per note', type: 'select', def: 'two', options: [['two', 'Two throughout'], ['three', 'Two, three from c² up'], ['one', 'One string everywhere']], hint: 'Unison strings beat against each other and share the bridge (Weinreich). One string: about 4 dB softer, a slower first fall and no aftersound. Three: from c² up the note starts stronger and falls faster. Applies to new notes.' },
      { id: 'detune', label: 'Unison mistuning', min: 0, max: 12, step: 0.1, def: 1.5, fmt: (v) => `${v.toFixed(1)} ¢`, hint: 'Spread between a note’s strings (varies a little key to key, as a tuner’s would). A few cents: chorus; 10 ¢: honky-tonk. Applies to new notes.' },
      { id: 'stiffness', label: 'Wire bending stiffness', min: 0, max: 4, step: 0.01, def: 1, fmt: (v) => (v === 0 ? 'none (ideal string)' : x(v)), hint: 'Scales EI and so the inharmonicity B. 0 makes the partials exactly harmonic. Applies to new notes.' },
      { id: 'stretch', label: 'Stretch tuning', type: 'checkbox', def: true, hint: 'Tune each octave beatless, as a tuner would: partial 2 of the lower note on the fundamental of the upper. The thin strings stretch the scale only a little. Off: every fundamental on its temperament, and the octaves beat, fastest in the treble. Applies to new notes.' },
      { id: 'loss', label: 'String losses', min: 0.25, max: 4, def: 1, log: true, fmt: x, hint: 'Air drag and internal friction of the wire, σ = b₁ + b₃ω² (higher for brass). More: the upper partials and the aftersound go sooner, so the note is duller and shorter. Applies to new notes.' },
      { id: 'kc', label: 'Tension modulation (pitch glide)', type: 'checkbox', def: true, hint: 'A hard blow stretches the string, so its tension and pitch rise, then glide back as it decays. The short treble strings glide the most: about 10 ¢ at the top under the hardest blow, 3 to 6 ¢ below.' },
      { id: 'longi', label: 'Longitudinal modes (phantom partials)', min: 0, max: 4, step: 0.05, def: 1, fmt: (v) => (v === 0 ? 'off' : `×${v.toFixed(2)}`),
        hint: 'A string stretched by its own swing pulls on the bridge along its length, and that pull rings in the string’s longitudinal modes, about twenty times its pitch: phantom partials between the overtones, a metallic edge to the bass that grows with the square of the blow. Heard mostly in the lowest fifth, under the hardest blows.' },
      { id: 'maxFreq', label: 'Highest partial', min: 3000, max: 16000, def: 10000, log: true, fmt: (v) => `${(v / 1000).toFixed(1)} kHz`, hint: 'Partials above this are left out (new notes). Lower it if the CPU meter runs hot; the engine also sheds the quietest voices when the audio thread is overloaded.' },
    ],
  },
  {
    title: 'Soundboard',
    params: [
      { id: 'boardH', label: 'Soundboard thickness', min: 2, max: 9, step: 0.1, def: 4, fmt: (v) => `${v.toFixed(1)} mm`, hint: 'A Viennese soundboard is a thin spruce plate. Thinner: more mobile (G ∝ 1/h²), so the strings give it their energy faster and the note dies sooner; its modes are lower and denser. The strings’ drain applies to new notes; the board itself changes at once.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, step: 0.01, def: 0.18, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, step: 0.01, def: 0.8, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Viennese fortepiano, after Walter', p: {} },
    { name: 'Nocturne: moderator, with long, soft tails', p: { moderator: true, cloth: 0.7, loss: 0.35, sympathy: 0.7, boardH: 6.5, damper: 3 } },
    { name: 'Parlour piano: three soft strings, a bit sour', p: { detune: 5, hardness: 0.35, stringing: 'three', boardH: 5, hammerMass: 2.5 } },
    { name: 'Moderator: through the cloth', p: { moderator: true } },
    { name: 'Veiled and lingering: thick cloth, thick board', p: { moderator: true, cloth: 3, hammerMass: 3, boardH: 7, sympathy: 0.8 } },
    { name: 'Dulcimer: hard hammers, spread strings', p: { hardness: 5, detune: 8, stringing: 'three', strike: 0.05, damper: 1, loss: 0.4, boardH: 5 } },
    { name: 'Long song: iron, three strings, a thick board', p: { boardH: 9, stringing: 'three', wire: 'iron', loss: 0.25, hammerMass: 3 } },
    { name: 'Music box: one hard-struck string that rings', p: { stringing: 'one', boardH: 9, loss: 0.25, hardness: 5, hammerMass: 0.5, strike: 0.04, damper: 1.5 } },
    { name: 'Brass bass: single strings and a long growl', p: { wire: 'brass', hammerMass: 7, fullRange: true, longi: 4, loss: 0.4, boardH: 7, stringing: 'one' } },
  ]),
  ...under('Makers and dates', [
    { name: 'After Cristofori, 1726: brass, tiny hammers', p: { wire: 'brass', boardH: 3.5, hammerMass: 0.8, hardness: 0.7, pitch: 415 } },
    { name: 'Cristofori’s una corda: one string of each pair', p: { stringing: 'one', wire: 'brass', boardH: 3.5, hammerMass: 0.8, hardness: 0.7, pitch: 415 } },
    { name: 'After Walter, about 1796: three-string treble', p: { stringing: 'three' } },
    { name: 'Vienna, 1780s: A = 430, Kirnberger tuning', p: { pitch: 430, temperament: 'kirnberger', damper: 28 } },
    { name: 'After Nannette Streicher, 1813: a fuller tone', p: { stringing: 'three', boardH: 5.5, hammerMass: 1.8, hardness: 0.7, pitch: 435, fullRange: true } },
    { name: 'After Graf, 1830s: three strings, big hammers', p: { stringing: 'three', boardH: 8, hammerMass: 3, hardness: 0.5, pitch: 435, fullRange: true } },
    { name: 'Graf’s double moderator: two layers of cloth', p: { stringing: 'three', boardH: 8, hammerMass: 3, hardness: 0.5, moderator: true, cloth: 2.2, pitch: 435, fullRange: true } },
    { name: 'Tangent piano: bare wood on the strings', p: { hardness: 5, hammerMass: 0.5, strike: 0.04, longi: 2 } },
  ]),
  ...under('Built another way', [
    { name: 'Brass strings throughout', p: { wire: 'brass' } },
    { name: 'Iron, three strings, heavier hammers', p: { wire: 'iron', stringing: 'three', hammerMass: 2, boardH: 5 } },
    { name: 'Heavy hammers (eight times the mass)', p: { hammerMass: 8, hardness: 0.5 } },
    { name: 'Thick soundboard (7 mm): a longer sustain', p: { boardH: 7 } },
    { name: '2 mm soundboard: sooner gone', p: { boardH: 2 } },
    { name: 'Worn, hard leather (brighter)', p: { hardness: 4 } },
    { name: 'Soft, thick leather: a rounder Walter', p: { hardness: 0.2, hammerMass: 2.5 } },
    { name: 'Light domestic piano: thin board, light hammers', p: { boardH: 2.5, hammerMass: 0.6, hardness: 2, loss: 1.6 } },
    { name: 'Slack brass, soft leather: almost a guitar', p: { wire: 'brass', stringing: 'one', hardness: 0.2, strike: 0.25, boardH: 2.5, loss: 2.5 } },
    { name: 'As found: hard leather, tired wire', p: { hardness: 4.5, detune: 8, loss: 2.2, boardH: 3 } },
  ]),
  ...under('Played another way', [
    { name: 'Whisper: thick cloth, soft leather', p: { moderator: true, cloth: 3, hardness: 0.3 } },
    { name: 'Moderator bass: 3 mm of cloth, heavy hammers', p: { moderator: true, cloth: 3, hammerMass: 8, strike: 0.3, stringing: 'one' } },
    { name: 'Pantalon: bare hammers, no dampers', p: { hardness: 5, hammerMass: 0.6, damper: 0.5, sympathy: 1, detune: 4 } },
    { name: 'Halo: hold the knee lever and strings answer', p: { sympathy: 0.8 } },
    { name: 'Harp-like: single strings through thick cloth', p: { stringing: 'one', moderator: true, cloth: 2.5, damper: 2, boardH: 5 } },
  ]),
  ...under('Physics to hear', [
    { name: 'One string a note: a single decay', p: { stringing: 'one' } },
    { name: 'Two in perfect unison: no aftersound', p: { detune: 0 } },
    { name: 'Honky-tonk unisons (10 ¢)', p: { detune: 10 } },
    { name: 'Struck at the middle (odd partials)', p: { strike: 0.5 } },
    { name: 'Moderator through 2 mm of cloth', p: { moderator: true, cloth: 2 } },
  ]),
  ...under('Beyond what could be built', [
    { name: '9 mm soundboard, single strings: it rings on', p: { boardH: 9, loss: 0.25, stringing: 'one' } },
    { name: 'Stiff wire, tiny hard hammers: a music box', p: { stiffness: 4, hammerMass: 0.5, hardness: 5, stringing: 'one', strike: 0.03, boardH: 8 } },
    { name: 'Gone in half a second', p: { loss: 4, boardH: 2, hardness: 0.3, hammerMass: 3 } },
    { name: 'Glass tones: struck in the middle, no stiffness', p: { stiffness: 0, strike: 0.5, hardness: 0.2, loss: 0.25, boardH: 8, hammerMass: 4, stringing: 'one', damper: 2 } },
  ]),
];
