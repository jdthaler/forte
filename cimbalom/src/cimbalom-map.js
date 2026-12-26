// cimbalom-map.js — where every string lies, seen from the player's seat: the bass toward the
// player, the treble at the far side. No DOM.
//
// The concert cimbalom's order of courses, and which notes share a string, are those of Matěj
// Číp's map of his own instrument (cimbalomguy.com/cimbalom-string-layout): the wound bass strings
// sound from the left bridge and from the right in turn, two whole-tone rows that make the chromatic
// scale; above them seven courses cross the middle bridge and give two notes each, a whole string
// lying between each pair; and at the far side six courses give three. The strings here are drawn from
// that order alone. A string has one tension, so its parts are as long as their notes' periods, and that
// is where its bridges go.
//
// The dulcimer's are the model's own (cimbalom-model.cpp): from D4 up its courses cross the treble
// bridge 2 : 3, the left side a fifth above the right, and the bass strings lie between them.

import { keyFreq } from '../../shared/dsp.js';

const SLANT = 0.26;                       // each end of the case comes in this much from the near edge to the far one (× the near edge)
const left = (y) => SLANT * y, right = (y) => 1 - SLANT * y;

// A string from x0 to x1 sounding `keys` from left to right, its bridges where their notes put them.
function divide(keys, x0, x1) {
  const T = keys.map((k) => 1 / keyFreq(k)), all = T.reduce((a, b) => a + b, 0);
  let x = x0;
  return keys.map((key, i) => { const from = x; x += ((x1 - x0) * T[i]) / all; return { key, x0: from, x1: x }; });
}

// Each course: y (0 the near edge, 1 the far one), its ends on the frame, its sounding parts { key, x0, x1, at (where it is
// struck), rest (a part whose note is played on another string) }, and where it meets its bridges.
function lay(rows, build) {
  return rows.map((row, i) => {
    const y = (i + 0.5) / rows.length, l = left(y), r = right(y), course = { y, ends: [l, r], ...build(row, l, r) };
    course.parts = course.parts.map((p) => ({ ...p, at: p.from === 'left' ? p.x0 + 0.12 * (p.x1 - p.x0) : p.from === 'right' ? p.x1 - 0.12 * (p.x1 - p.x0) : (p.x0 + p.x1) / 2 }));
    return course;
  });
}

const IN = 0.05; // the outer bridges stand this far in from the frame
const CIMBALOM = [
  ...Array.from({ length: 22 }, (_, i) => ({ bass: 33 + i, from: i % 2 ? 'right' : 'left' })), // A1 to F♯3
  ...[[67, 60, 55], [69, 62, 56], [71, 64, 57], [72, 65, 58], [73, 66, 59], [74, 68, 61], [76, 70, 63]].flatMap(([a, b, whole]) => [{ keys: [a, b] }, { keys: [whole] }]),
  { keys: [77, 79, 86] }, { keys: [90, 82, 75] }, { keys: [78, 81, 87] }, { keys: [92, 84, 85] }, { keys: [80, 83, 88] }, { keys: [93, 89, 91] },
];
const cimbalom = () => lay(CIMBALOM, (row, l, r) => {
  if (row.bass) {
    const p = row.from === 'left' ? { key: row.bass, x0: l + IN, x1: r - 0.02, from: 'left' } : { key: row.bass, x0: l + 0.02, x1: r - IN, from: 'right' };
    return { parts: [p], bridges: [row.from === 'left' ? p.x0 : p.x1] };
  }
  const parts = divide(row.keys, l + 0.02, r - IN);
  if (parts.length === 1) parts[0].from = 'right';
  return { parts, bridges: parts.map((p) => p.x1) };
});

const DULCIMER = Array.from({ length: 19 }, (_, i) => [{ bass: 43 + i }, ...(i < 18 ? [{ keys: [69 + i, 62 + i] }] : [])]).flat(); // G2 to C♯4, and between them D4 to G5 with their fifths
const dulcimer = () => lay(DULCIMER, (row, l, r) => {
  if (row.bass) { const p = { key: row.bass, x0: l + 0.02, x1: r - 0.11, from: 'right' }; return { parts: [p], bridges: [p.x1] }; }
  const parts = divide(row.keys, l + 0.02, r - 0.02);
  if (row.keys[0] < 74) parts[0].rest = true; // (A4 to C♯5 are played on the right)
  if (row.keys[1] >= 74) parts[1].rest = true; // (and D5 to G5 on the left)
  return { parts, bridges: [parts[0].x1] };
});

/** The courses of a build ('cimbalom' or 'dulcimer'), from the player outward. */
export const courses = (build) => (build === 'dulcimer' ? dulcimer() : cimbalom());
