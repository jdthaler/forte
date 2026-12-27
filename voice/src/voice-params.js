// voice-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const time = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(2)} s`);

// The vowels the mod wheel sweeps, back to front (voice-vowels.h, Peterson and Barney 1952).
export const VOWEL_NAMES = [['oo', 'u', 'who’d'], ['aw', 'ɔ', 'hawed'], ['ah', 'ɑ', 'hod'], ['eh', 'ɛ', 'head'], ['ee', 'i', 'heed']];
export function vowelLabel(v) {
  const i = Math.round(v), d = v - i;
  if (Math.abs(d) < 0.05) return `${VOWEL_NAMES[i][0]} /${VOWEL_NAMES[i][1]}/`;
  const a = Math.floor(v), t = v - a;
  return `${VOWEL_NAMES[a][0]} → ${VOWEL_NAMES[a + 1][0]} ${(t * 100).toFixed(0)} %`;
}

// The four singers of Singer: by key (voice-model.h), from the lowest keys: the last key each sings, its tract in cm.
// Each break is the middle of the keys its two voices share (bass E2–E4, tenor C3–C5, alto F3–F5, soprano C4–C6).
export const SINGERS = [['bass', 56, 18.5], ['tenor', 62, 17], ['alto', 68, 15.5], ['soprano', 127, 14.5]];
export const singerOf = (key) => SINGERS.find(([, last]) => key <= last);
export const tractLength = (P, key) => (P.singer === 'choir' ? singerOf(key)[2] : P.length);

export const GROUPS = [
  {
    title: 'Singing',
    params: [
      { id: 'vowel', label: 'Vowel (oo, aw, ah, eh, ee)', perform: true, min: 0, max: 4, def: 2, step: 0.01, fmt: vowelLabel,
        hint: 'The shape of the tube from the folds to the lips, which sets its resonances (the formants), and so the vowel: from oo (lips rounded, tongue back) through aw and ah (jaw open, the throat narrowed) to eh and ee (tongue forward, the throat wide). Between two vowels the shape is halfway between theirs. The mod wheel moves it from here.' },
      { id: 'vibrato', label: 'Vibrato depth', perform: true, min: 0, max: 100, def: 30, step: 1, fmt: (v) => (v === 0 ? 'straight tone' : `±${v.toFixed(0)} ¢`),
        hint: 'A trained singer’s voice wavers in pitch, about five or six times a second: the muscle that stretches the folds (the cricothyroid) pulses. It sets in a moment after the note starts. 0 is a straight tone, as a boy treble or an early-music singer, or the computer that sang in 1961.' },
      { id: 'vibRate', label: 'Vibrato rate', min: 3, max: 8, def: 5.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} Hz`,
        hint: 'How many times a second the pitch wavers. Singers keep between about 5 and 7.' },
      { id: 'jitter', label: 'Unsteadiness (flutter)', min: 0, max: 30, def: 4, step: 0.5, fmt: (v) => (v === 0 ? 'none' : `${v.toFixed(1)} ¢ rms`),
        hint: 'No singer holds a pitch perfectly still: the tension of the folds wanders a little, slowly and at random, differently for each voice of a chord, which is part of what makes a choir sound like many people. 0 holds every note dead still.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys sing. A key’s velocity sets how hard the lungs push; pressure (aftertouch) pushes harder still.' },
      { id: 'singer', label: 'Singer', type: 'select', def: 'one',
        options: [['one', 'One singer, every key'], ['choir', 'By key: bass, tenor, alto, soprano']], shortLabels: ['One singer', 'By key'],
        hint: 'Who sings. One singer: one throat for the whole keyboard, as long as Tract length says, so every note has the same formants. By key: a bass sings up to A♭3, a tenor up to D4, an alto up to A♭4 and a soprano above, each with a throat of their own (18.5, 17, 15.5 and 14.5 cm). The higher the voice, the shorter the throat and the higher its formants, so a chord sounds like four people, and a scale changes colour where one hands over to the next.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond C2–C6, the span from a low bass to a soprano’s top C. Below, the folds flap so slowly that each pulse is heard alone (vocal fry); above, they are stretched far past any singer’s, toward the whistle register.' },
    ],
  },
  {
    title: 'Lungs and folds',
    params: [
      { id: 'pressure', label: 'Lung pressure', perform: true, min: 2, max: 30, def: 8, step: 0.1, log: true, fmt: (v) => `${v.toFixed(1)} cm H₂O`,
        hint: 'How hard the lungs push air up through the folds, in centimetres of water (Ishizaka and Flanagan’s folds run at 8; a singer uses 5 to 40). Harder swings the folds wider and keeps them shut for longer in each cycle: louder, and a little brighter. Too little and they stop moving. High notes need more: a C6 takes about four times this figure, a C2 about two thirds. The key’s velocity and pressure push harder or softer than this.' },
      { id: 'gap', label: 'Folds apart at rest (breathiness)', perform: true, min: -3, max: 30, def: 0.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} mm²`,
        hint: 'How far apart the folds are held when they are still. Near zero they close fully each cycle: a clear voice. Wider, they never quite meet: breathy, with the hiss of air rushing through the gap. Wider still they cannot set each other going at all, and only the hiss is left, a whisper: the top notes give out first, then the low ones, those around middle C last. Below zero they are pressed together: a tight, pressed voice that needs more pressure to start.' },
      { id: 'thick', label: 'Folds’ thickness (chest or head)', min: 0.4, max: 1.4, def: 1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'How thick the vibrating part of the folds is, against Ishizaka and Flanagan’s 3 mm. Thinner folds (head voice, falsetto) let less air through: they sing more quietly, with slightly weaker upper harmonics. Thick ones (chest voice) are louder and fuller.' },
      { id: 'onset', label: 'Breath in (attack)', min: 0.005, max: 0.5, def: 0.04, log: true, fmt: time,
        hint: 'How long the lungs take to bring the pressure up when a key goes down. The folds start to move once it passes their threshold, so a slow breath makes a soft, swelling start.' },
      { id: 'release', label: 'Breath off (release)', min: 0.01, max: 1, def: 0.08, log: true, fmt: time,
        hint: 'How long the pressure takes to fall when the key comes up: the folds fall still and the tract rings out.' },
    ],
  },
  {
    title: 'Vocal tract',
    params: [
      { id: 'length', label: 'Tract length (glottis to lips)', min: 10, max: 24, def: 17.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} cm`, showIf: (P) => P.singer !== 'choir',
        hint: 'How long the tube from the folds to the lips is: about 17.5 cm in men, 14.5 in women and 11 in children. Every formant scales with its inverse, so a shorter tract sounds younger and smaller, the same vowel higher; a longer one darker, like a bass.' },
      { id: 'larynx', label: 'Larynx tube (singer’s formant)', min: 0.3, max: 3, def: 0.6, step: 0.01, log: true, fmt: (v) => `${v.toFixed(2)} cm²`,
        hint: 'The width of the short tube just above the folds, about 0.6 cm² in a man (Story 2008). When the throat it opens into is several times wider, it rings on its own near 3 kHz. Narrower, as trained singers make it by lowering the larynx, its ring is stronger and comes down toward the third formant, and the two make one peak: the singer’s formant, which carries a voice over an orchestra (Sundberg 1974). Wide, the ring is gone.' },
      { id: 'tuning', label: 'Tuned jaw (opens for high notes: formant tuning)', type: 'checkbox', def: true,
        hint: 'Once a note climbs toward the vowel’s first formant, the tract above the folds stops helping them and starts to fight them: the voice cracks or stops. Sopranos open the jaw and spread the mouth to keep F1 just above the note (Joliveau, Smith and Wolfe 2004), at the cost of the vowel, which drifts toward ah; a little higher they draw the tract shorter too, and above that let F1 drop well below the note. On, each singer does this; off, oo and ee crack around F4 and are faint above it, and ah cracks from F♯5 to G♯5.' },
      { id: 'losses', label: 'Wall losses', min: 0.2, max: 3, def: 1, step: 0.01, log: true, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'How much sound the soft walls of the tract soak up as it travels: more widens every formant and dulls the vowel; less sharpens the resonances to a ringing, synthetic edge. At 100 % the first formants are about as wide as those measured in men with the folds shut, 45 Hz (Hanna, Smith and Wolfe 2016).' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Singers', [
    { name: 'Baritone singing ah', p: {} },
    { name: 'Basso profondo', p: { length: 21, thick: 1.35, vowel: 1.1, vibrato: 12, pressure: 11, gap: 0, onset: 0.1, fullRange: true } },
    { name: 'Bass: a long tract, a dark oh', p: { length: 19.5, vowel: 0.7, vibrato: 25, pressure: 10 } },
    { name: 'Tenor, singer’s formant: a ring near 3 kHz', p: { length: 17, larynx: 0.4, pressure: 11, vibrato: 40 } },
    { name: 'Countertenor: thin folds, a man’s tract', p: { thick: 0.6, length: 17, gap: 1, vowel: 2.2, vibrato: 20, larynx: 0.5, pressure: 9 } },
    { name: 'Alto', p: { length: 15.5, thick: 0.8, vibrato: 35 } },
    { name: 'Soprano, head voice', p: { length: 14.5, thick: 0.6, vowel: 2.4, larynx: 0.5, pressure: 11, vibrato: 45, vibRate: 6 } },
    { name: 'Treble in a stone chapel', p: { length: 13, thick: 0.7, vowel: 0.6, vibrato: 0, jitter: 3, gap: 2, pressure: 9, onset: 0.07, venue: 'cathedral', room: 0.45 } },
    { name: 'Child: a short tract, no vibrato', p: { length: 11.5, thick: 0.7, vibrato: 0, jitter: 6, vowel: 3 } },
    { name: 'Castrato, as it may have been', p: { length: 17, thick: 0.55, larynx: 0.4, pressure: 13, vibrato: 25, vibRate: 6, onset: 0.15, gap: 0 } },
    { name: 'Nesyamun, an Egyptian priest: “eh”', p: { length: 15, vowel: 2.8, vibrato: 0, jitter: 0, losses: 0.5, thick: 1.2, onset: 0.01, release: 0.02 } },
  ]),
  ...under('Voices to play', [
    { name: 'Choir pad: soft, slow to open', p: { vowel: 0.7, thick: 0.95, gap: 2.5, vibrato: 15, jitter: 14, onset: 0.22, release: 0.6, pressure: 9.5, length: 16 } },
    { name: 'Four-part choir: bass, tenor, alto, soprano', p: { singer: 'choir', vowel: 1.6, vibrato: 25, jitter: 8, onset: 0.08, release: 0.2, venue: 'cathedral', room: 0.4 } },
    { name: 'Crooner: close and breathy', p: { pressure: 6.5, gap: 4.5, thick: 1.2, length: 18.5, vowel: 1.4, vibrato: 28, vibRate: 5, onset: 0.07, release: 0.15 } },
    { name: 'Soul lead: raw, with a quick vibrato', p: { thick: 1.3, vowel: 2.6, pressure: 11, length: 15.5, vibrato: 50, vibRate: 6.5, gap: 5, larynx: 1, onset: 0.02, jitter: 10 } },
    { name: 'Voice bass: tight and dry, wah on the wheel', p: { thick: 1.4, vowel: 0.6, pressure: 13, length: 19, onset: 0.005, release: 0.04, vibrato: 0, jitter: 1, larynx: 0.45 } },
    { name: 'Plainchant in a cathedral', p: { vibrato: 0, vowel: 1.2, jitter: 7, pressure: 6, onset: 0.12, release: 0.25, venue: 'cathedral', room: 0.55 } },
    { name: 'Ghost choir: slow breath, wavering', p: { gap: 5, vibrato: 60, vibRate: 3.6, vowel: 0.2, thick: 0.95, onset: 0.35, release: 0.9, jitter: 18, pressure: 11, length: 19 } },
    { name: 'A crowd: no two hold the note', p: { jitter: 30, vibrato: 45, vowel: 2.3, pressure: 9, length: 16, onset: 0.12, release: 0.3 } },
    { name: 'Whispered puffs: a hi-hat made of breath', p: { gap: 30, pressure: 10, onset: 0.005, release: 0.015, vibrato: 0, vowel: 3.6, length: 12 } },
  ]),
  ...under('Ways of singing', [
    { name: 'Straight and plain, as the computer sang in 1961', p: { vibrato: 0, jitter: 0, vowel: 2, losses: 0.6 } },
    { name: 'Breathy voice (folds apart)', p: { gap: 11, vibrato: 15, pressure: 11 } },
    { name: 'Whisper: folds too far apart to move', p: { gap: 28, pressure: 7, vibrato: 0, vowel: 3 } },
    { name: 'Pressed voice: folds squeezed', p: { gap: -2, pressure: 9, thick: 1.3 } },
    { name: 'Falsetto: thin folds', p: { thick: 0.45, gap: 4, vowel: 1, vibrato: 20 } },
    { name: 'Belting: high pressure', p: { pressure: 14, thick: 1.2, vowel: 3, larynx: 0.45 } },
    { name: 'Bulgarian open throat: bright and straight', p: { length: 14.5, vibrato: 0, thick: 1.2, gap: -1.5, pressure: 11, onset: 0.012, jitter: 8 } },
    { name: 'Kulning: calling the cattle home', p: { length: 14.5, thick: 0.8, vowel: 3.7, larynx: 0.35, pressure: 15, vibrato: 0, gap: -1.5, jitter: 3, onset: 0.012 } },
    { name: 'Overtone singing: a whistle above the drone', p: { losses: 0.2, larynx: 0.3, vowel: 1, vibrato: 0, jitter: 0, gap: -1.5, thick: 1.3 } },
    { name: 'Operatic wobble: wide, slow vibrato', p: { length: 15.5, larynx: 0.4, vowel: 1.2, vibrato: 100, vibRate: 3.9, pressure: 13, thick: 0.75, onset: 0.1 } },
    { name: 'A tired voice: the wobble', p: { vibrato: 100, vibRate: 4, jitter: 20, gap: 3, larynx: 0.45, pressure: 12, length: 15, thick: 0.9 } },
    { name: 'Vocal fry: every pulse heard', p: { fullRange: true, thick: 1.4, pressure: 4, gap: -1, vibrato: 0, jitter: 20, vowel: 2.3 } },
  ]),
  ...under('Physics to hear', [
    { name: 'The same tenor, larynx wide: the ring is gone', p: { length: 17, larynx: 3, pressure: 11, vibrato: 40 } },
    { name: 'High ee with the jaw kept shut: it chokes', p: { tuning: false, vowel: 4, length: 14.5, thick: 0.6, vibrato: 40, pressure: 10 } },
    { name: 'High ee, jaw opening with the note: it sings out', p: { vowel: 4, length: 14.5, thick: 0.6, vibrato: 40, pressure: 10 } },
    { name: 'Wide vibrato, hard walls: harmonics flash by', p: { vibrato: 100, vibRate: 5, losses: 0.3, jitter: 0, pressure: 7 } },
    { name: 'As if on helium: formants up, the note the same', p: { length: 10 } },
    { name: 'As if on SF₆: formants down, the note the same', p: { length: 24 } },
    { name: 'Folds almost too far apart: low keys whisper', p: { gap: 18, vibrato: 0, pressure: 9 } },
  ]),
  ...under('Beyond a human throat', [
    { name: 'Giant: a throat 24 cm long', p: { length: 24, thick: 1.4, vowel: 1.6, pressure: 10, vibrato: 12, vibRate: 3.5, onset: 0.1, release: 0.3 } },
    { name: 'Toy voice: a throat 10 cm long', p: { length: 10, thick: 0.7, vowel: 3.5, vibrato: 45, vibRate: 7.5, pressure: 10, jitter: 12 } },
    { name: 'Hard-walled giant: a tract of glass, 24 cm long', p: { length: 24, losses: 0.2, thick: 1.4, larynx: 0.5, vowel: 2.6, vibrato: 8, vibRate: 3.5, jitter: 2, pressure: 6, release: 0.3 } },
  ]),
];
