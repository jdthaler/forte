// tuning.js — the keyboard's tuning, the same for every instrument and, operation for operation,
// in the plugins (native/core tuning.h): a pitch standard (A4 in Hz) and a temperament built on a
// root key. A preset may bring a scale of its own (a gamelan's pélog, Archytas's tetrachords): the
// temperament 'custom', with each note's cents. No DOM: the tests use it in Node.
//
// Setting those cents by hand, and from a Scala file, is stashed (docs/ROADMAP.md): the pages have no
// control for them, and the Temperament menu lists the preset's scale only while it plays.
//
// A temperament gives each note of the octave its place above the root, in cents. The historical
// ones are built from their circle of fifths: the eleven fifths from E♭ to G♯, each made narrower
// than a pure 3 : 2 by a share of a comma (the twelfth, G♯–E♭, closes the circle and takes what
// is left: meantone's wolf). Just intonation is a table of 5-limit ratios. Then the tuning is moved
// so that A4 sounds at the pitch standard, whatever the temperament makes of A.
//
// Every instrument has the parameters TUNING_GROUP (or, as the harpsichord, in a group of its
// own), and keeps them across presets (TUNING_KEEP). Its engine asks the C++ for each key's
// frequency ratio to equal temperament at A = 440 Hz, which is exactly 1 at the defaults, so an
// instrument sounds as it did until its tuning changes.

import { NOTE_NAMES } from './dsp.js';
/** @import { Group, Param } from './types.js' */

const LOG2 = (x) => Math.log(x) / Math.LN2;
export const PURE_FIFTH = 1200 * LOG2(3 / 2);
export const PYTHAGOREAN_COMMA = 1200 * LOG2(531441 / 524288); // twelve pure fifths over seven octaves
export const SYNTONIC_COMMA = 1200 * LOG2(81 / 80);             // four pure fifths over a pure major third and two octaves
export const SCHISMA = PYTHAGOREAN_COMMA - SYNTONIC_COMMA;

// The pitch standards, by A4 (Hz). 440 and 415 come first: the harpsichord had them, in that order.
/** @type {[number, string][]} */
export const PITCHES = [
  [440, 'A = 440 Hz (modern)'],
  [415, 'A = 415 Hz (baroque pitch)'],
  [392, 'A = 392 Hz (French baroque, ton de chambre)'],
  [422.5, 'A = 422.5 Hz (Handel’s tuning fork, 1751)'],
  [430, 'A = 430 Hz (classical)'],
  [435, 'A = 435 Hz (diapason normal, 1859)'],
  [442, 'A = 442 Hz (many orchestras today)'],
  [443, 'A = 443 Hz (Berlin, Vienna)'],
  [466, 'A = 466 Hz (Chorton, German organs)'],
];

// The fifths along the circle from E♭ to G♯: the pitch classes in that order, and the eleven fifths
// between them (fifth j joins CHAIN[j] to CHAIN[j + 1]).
const CHAIN = [3, 10, 5, 0, 7, 2, 9, 4, 11, 6, 1, 8];
const FIFTH = { 'E♭–B♭': 0, 'B♭–F': 1, 'F–C': 2, 'C–G': 3, 'G–D': 4, 'D–A': 5, 'A–E': 6, 'E–B': 7, 'B–F♯': 8, 'F♯–C♯': 9, 'C♯–G♯': 10 };
// eleven fifths, each `by` cents narrower than pure, except those named in `tempered` (the rest pure)
const fifths = (by, tempered = Object.keys(FIFTH)) => Array.from({ length: 11 }, (_, j) => (tempered.some((f) => FIFTH[f] === j) ? by : 0));

// The temperaments, in the order of the choice. The first three are the harpsichord's own, kept in
// its order; the others follow. `narrow`: how much narrower than pure each fifth E♭–B♭ … C♯–G♯ is.
export const TEMPERAMENTS = [
  { id: 'equal', name: 'Equal temperament' },
  { id: 'meantone', name: '¼-comma meantone', narrow: fifths(SYNTONIC_COMMA / 4) },
  { id: 'werckmeister', name: 'Werckmeister III (1691)', narrow: fifths(PYTHAGOREAN_COMMA / 4, ['C–G', 'G–D', 'D–A', 'B–F♯']) },
  { id: 'sixth', name: '⅙-comma meantone (Silbermann)', narrow: fifths(SYNTONIC_COMMA / 6) },
  { id: 'kirnberger', name: 'Kirnberger III (1779)', narrow: fifths(SYNTONIC_COMMA / 4, ['C–G', 'G–D', 'D–A', 'A–E']).map((t, j) => (j === FIFTH['F♯–C♯'] ? SCHISMA : t)) },
  { id: 'vallotti', name: 'Vallotti', narrow: fifths(PYTHAGOREAN_COMMA / 6, ['F–C', 'C–G', 'G–D', 'D–A', 'A–E', 'E–B']) },
  { id: 'young', name: 'Young (1799)', narrow: fifths(PYTHAGOREAN_COMMA / 6, ['C–G', 'G–D', 'D–A', 'A–E', 'E–B', 'B–F♯']) },
  { id: 'pythagorean', name: 'Pythagorean', narrow: fifths(0) },
  { id: 'just', name: 'Just intonation (5-limit)', ratios: [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 16 / 9, 15 / 8] },
  { id: 'custom', name: 'Custom (or a Scala file)' }, // (its name in the plugins; on a page, TEMPERAMENT's optionName)
];

const mod1200 = (c) => ((c % 1200) + 1200) % 1200;

// Each note's place above the root (cents, 0 … 1200), for a temperament with no custom cents.
export function temperamentCents(id) {
  const t = TEMPERAMENTS.find((x) => x.id === id) ?? TEMPERAMENTS[0];
  if (t.ratios) return t.ratios.map((r) => 1200 * LOG2(r));
  if (!t.narrow) return Array.from({ length: 12 }, (_, d) => 100 * d);
  const c = new Array(12);
  const C = CHAIN.indexOf(0);
  c[0] = 0;
  for (let j = C, x = 0; j < 11; j++) { x += PURE_FIFTH - t.narrow[j]; c[CHAIN[j + 1]] = mod1200(x); }
  for (let j = C - 1, x = 0; j >= 0; j--) { x -= PURE_FIFTH - t.narrow[j]; c[CHAIN[j]] = mod1200(x); }
  return c;
}

// The parameters of a preset's own scale (temperament 'custom'): how far each note above the root
// lies from its place in equal temperament.
export const INTERVALS = ['Minor 2nd', 'Major 2nd', 'Minor 3rd', 'Major 3rd', 'Perfect 4th', 'Tritone', 'Perfect 5th', 'Minor 6th', 'Major 6th', 'Minor 7th', 'Major 7th'];
export const CENTS_RANGE = 100;
const signedCents = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)} ¢`;

/** @type {Param} */
export const PITCH = {
  id: 'pitch', label: 'Pitch', type: 'select', def: 440, options: PITCHES,
  hint: 'The pitch standard: what A above middle C sounds at. Forte’s instruments are built at 440 Hz; at another pitch the same strings, bars or pipes are retuned to it (at 415 a string’s tension is 11 % lower).',
};
/** @type {Param} */
export const TEMPERAMENT = {
  id: 'temperament', label: 'Temperament', type: 'select', def: 'equal', options: TEMPERAMENTS.map((t) => [t.id, t.name]),
  offers: (id) => id !== 'custom', optionName: (id) => (id === 'custom' ? 'The preset’s own scale' : undefined), // (listed while it plays)
  hint: 'How the octave is shared out. Equal temperament makes every fifth and third a little out of tune, the same in every key. Meantone makes eight major thirds pure (C–E, F–A, …) at the cost of a wolf fifth G♯–E♭; the well temperaments (Werckmeister, Kirnberger, Vallotti, Young) can play in every key, each key with its own colour; Pythagorean tuning makes the fifths pure, just intonation the chords on the root. A few presets bring a scale of their own, listed here while it plays.',
};
/** @type {Param} */
export const TUNING_ROOT = {
  id: 'tuningRoot', label: 'Temperament root', type: 'select', def: 0, options: NOTE_NAMES.map((n, i) => [i, n]),
  showIf: (P) => P.temperament !== 'equal',
  hint: 'The key the temperament is built on, where its C would be: a meantone or just tuning on D is purest in D. A4 stays at the pitch standard.',
};
/** @type {Param[]} */
export const CENTS = INTERVALS.map((name, i) => ({
  id: `cents${i + 1}`, label: `${name} (custom)`, min: -CENTS_RANGE, max: CENTS_RANGE, def: 0, step: 0.01, fmt: signedCents,
  control: false, // a preset sets it (shared/shell.js)
}));
export const TUNING_PARAMS = [PITCH, TEMPERAMENT, TUNING_ROOT, ...CENTS];
/** @type {Group} */
export const TUNING_GROUP = { title: 'Tuning', open: false, params: TUNING_PARAMS };
export const TUNING_KEEP = TUNING_PARAMS.map((p) => p.id); // kept when a preset is chosen

const pitchOf = (v) => (PITCHES.some(([hz]) => hz === Number(v)) ? Number(v) : 440);

// Each pitch class's departure from equal temperament at A = 440 Hz (cents), C first: the
// temperament on its root, moved so that A4 is at the pitch standard.
export function tuningCents(P) {
  const id = TEMPERAMENTS.some((t) => t.id === P.temperament) ? P.temperament : 'equal';
  const root = ((Math.round(Number(P.tuningRoot) || 0) % 12) + 12) % 12;
  const dev = id === 'custom'
    ? [0, ...CENTS.map((p) => Math.min(CENTS_RANGE, Math.max(-CENTS_RANGE, Number(P[p.id]) || 0)))]
    : temperamentCents(id).map((c, d) => c - 100 * d);
  const a = dev[(9 - root + 12) % 12];
  const shift = 1200 * LOG2(pitchOf(P.pitch) / 440);
  return Array.from({ length: 12 }, (_, pc) => dev[(pc - root + 12) % 12] - a + shift);
}

// A key's frequency over equal temperament's at A = 440 Hz: exactly 1 at the defaults.
export function tuningRatio(P, m) {
  const c = tuningCents(P);
  const at = (k) => 2 ** (c[((k % 12) + 12) % 12] / 1200);
  const k = Math.floor(m), t = m - k;
  return t === 0 ? at(k) : at(k) ** (1 - t) * at(k + 1) ** t; // between keys, the cents in between
}
export const tunedFreq = (P, m) => 440 * 2 ** ((m - 69) / 12) * tuningRatio(P, m);
export const isEqual440 = (P) => tuningCents(P).every((c) => c === 0);
