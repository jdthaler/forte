// pipes-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says what
// it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pa = (v) => `${v.toFixed(0)} Pa (${(v / 9.81).toFixed(0)} mm of water)`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;

export const GROUPS = [
  {
    title: 'Stops',
    params: [
      { id: 'principal', face: 'drawknob', label: 'Principal 8′', perform: true, type: 'checkbox', def: true,
        hint: 'Open metal pipes at the written pitch, on Töpfer’s normal scale: the organ’s own sound.' },
      { id: 'octave', face: 'drawknob', label: 'Octave 4′', perform: true, type: 'checkbox', def: false,
        hint: 'Open pipes an octave higher: half the length, brighter.' },
      { id: 'gedackt', face: 'drawknob', label: 'Gedackt 8′', perform: true, type: 'checkbox', def: false,
        hint: 'Stopped pipes at the written pitch: capped at the top, so half as long and sounding only the odd harmonics (1, 3, 5…): a soft, hollow flute.' },
      { id: 'mixture', face: 'drawknob', label: 'Mixture III', perform: true, type: 'checkbox', def: false,
        hint: 'Three small open pipes a key, sounding octaves and fifths far above the note (1⅓′ 1′ ⅔′ in the bass), breaking back an octave at each c so they never get too small: the organ’s brilliance.' },
      { id: 'tremulant', face: 'drawknob', label: 'Tremulant', perform: true, type: 'checkbox', def: false,
        hint: 'A valve that opens and shuts a leak from the wind chest several times a second: the wind, and with it every pipe, pulses.' },
      { id: 'tremRate', label: 'Tremulant rate', min: 2, max: 10, def: 5.5, step: 0.1, fmt: (v) => `${v.toFixed(1)} beats/s`, showIf: (P) => P.tremulant,
        hint: 'How fast the tremulant’s valve beats.' },
      { id: 'tremDepth', label: 'Tremulant depth', min: 0.05, max: 1, def: 0.5, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of its valve`, showIf: (P) => P.tremulant,
        hint: 'How far the valve opens: how much wind it lets out, and how deep the wind pulses.' },
    ],
  },
  {
    title: 'Wind',
    params: [
      { id: 'pressure', label: 'Wind pressure', min: 150, max: 6000, def: 700, log: true, fmt: pa,
        hint: 'The pressure the bellows’ weights set. The jets go faster (U = √(2p/ρ)), the pipes louder and brighter, the pitch a little higher; far above the voiced 700 Pa the pipes overblow to their next mode (an open pipe’s octave near 2 kPa, a stopped one’s twelfth near 5), and come back only well below where they jumped (a lower cut-up brings both down). A key pressed on such a wind starts there. Too little and the pipes speak late and weak, the deepest on their twelfth, then barely at all. Mod wheel: up to 3000 Pa. Aftertouch (a Seaboard’s Press) leans on the bellows: up to double, as far as 6000 Pa.' },
      { id: 'wind', label: 'Flexible wind (from steady)', min: 0, max: 1, def: 0.35, step: 0.01, fmt: (v) => (v < 0.15 ? `steady (Schwimmer) ${(v * 100).toFixed(0)} %` : v > 0.85 ? `flexible (long trunk) ${(v * 100).toFixed(0)} %` : `${(v * 100).toFixed(0)} % flexible`),
        hint: 'Steady: a regulator in the chest holds the pressure. Flexible, the Baroque way: the chest is fed only through the trunk from the bellows, so big chords drain it, the pressure dips and the wind “breathes”, ringing at a few hertz.' },
      { id: 'rise', label: 'Pallet rise time (of the pressure)', min: 1, max: 80, def: 12, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms at velocity 0.7`,
        hint: 'How long the key’s pallet takes to open, so how fast the pressure rises at the pipe’s foot (Nolle & Finch 1992). Fast: the jet hits the labium at once and the upper modes speak first: more chiff. Slow: the pipe swells in more smoothly. Velocity scales it (twice as fast per +0.3).' },
      { id: 'pallet', label: 'Pallet opening (how far)', min: 0.05, max: 1, def: 1, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'How far a key opens its pallet, the valve under its pipes, as the share of the chest’s wind it lets through to their feet. Fully open, all of it; part open, the pallet throttles the wind: a softer, flatter note, and at a little the pipes barely speak. A player holds a key part way down to do this (a note’s own slide). Applies to the keys as they open.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · pallet in ${(2 ** ((0.7 - v) / 0.3)).toFixed(2)} × its time`, // ×2 per −0.3, as the engine's palletTime
        hint: 'An organ has no loudness touch: velocity only sets how fast the pallet opens, which shapes the attack (the chiff), not the level.' },
    ],
  },
  {
    title: 'Voicing',
    params: [
      { id: 'cutup', label: 'Mouth cut-up', min: 0.5, max: 2, def: 1, log: true, fmt: times,
        hint: 'The height of the mouth, the distance W the jet crosses. A low cut-up puts more jet-speed per wave across the mouth, U/(fW): the octave partial grows and the pipe is quicker to overblow. A high one: rounder and slower, and too high it will not speak (a deep Gedackt first jumps to its twelfth). The pipes keep their length, so their pitch moves by some cents; the jet is re-voiced to keep its gain. Applies to new notes.' },
      { id: 'gain', label: 'Jet gain (flue and languid)', min: 0.4, max: 2.5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)} (loop gain ${(6 * v).toFixed(1)})`,
        hint: 'How strongly the jet amplifies the disturbance it picks up at the flue on its way to the labium, as the voicer sets it with the flue and languid. Less: slow, gentle speech. More: prompt, chiffy, loud speech and wilder transients. Applies to new notes.' },
      { id: 'offset', label: 'Labium offset', min: 0, max: 1.5, def: 0.8, step: 0.01, fmt: (v) => `${v.toFixed(2)} jet widths`,
        hint: 'How far the labium’s edge sits off the jet’s centre line. Centred, the jet splits symmetrically and the even harmonics vanish; set off, it splits unevenly and they grow; far off, the high partials grow too, and the tone turns stringy. The Gedackt’s labium is set half as far off as the open pipes’. Applies to new notes.' },
      { id: 'noise', label: 'Jet turbulence', min: 0, max: 4, def: 1, step: 0.05, fmt: times,
        hint: 'The random flutter of the jet: wind noise in the tone, and the seed the oscillation grows from.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys past the C–f³ manual, A₂–c⁵: the same scales and voicing carried on, down to a Principal pipe 5.7 m long (27.5 Hz), slow to speak as big pipes are, and up to c⁵ (4.2 kHz), the Mixture breaking back twice more.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room (church)', min: 0, max: 1, def: 0.55, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Registrations', [
    { name: 'Principal 8′: the organ’s own voice', p: {} },
    { name: 'Plenum: Principal 8′, Octave 4′ and Mixture', p: { octave: true, mixture: true } },
    { name: 'Principal 8′ and Octave 4′', p: { octave: true } },
    { name: 'Gedackt 8′: stopped pipes, odd harmonics', p: { principal: false, gedackt: true } },
    { name: 'Gedackt 8′ with the tremulant', p: { principal: false, gedackt: true, tremulant: true } },
    { name: 'Ballad flutes: 8′ and 4′, a slow tremulant', p: { principal: false, gedackt: true, octave: true, tremulant: true, tremRate: 4.2, tremDepth: 0.3, rise: 25 } },
    { name: 'Gedackt 8′ and Octave 4′: for a small room', p: { principal: false, gedackt: true, octave: true, cutup: 1.1, rise: 20, venue: 'recital', room: 0.3 } },
    { name: 'Full organ: every stop', p: { octave: true, gedackt: true, mixture: true } },
    { name: 'Gap registration: Gedackt 8′ under the Mixture', p: { principal: false, gedackt: true, mixture: true } },
    { name: 'Full organ in a cathedral, the wind breathing', p: { octave: true, gedackt: true, mixture: true, pressure: 850, wind: 0.8, venue: 'cathedral', room: 0.6 } },
    { name: 'Fairground: every stop on a quick tremulant', p: { octave: true, gedackt: true, mixture: true, tremulant: true, tremRate: 7, tremDepth: 0.9, pressure: 950, rise: 2, wind: 0 } },
  ]),
  ...under('Organs of other times and places', [
    { name: 'Medieval Blockwerk: every rank at once', p: { octave: true, mixture: true, gain: 1.5, noise: 2.5, rise: 30, wind: 1, temperament: 'pythagorean', venue: 'cathedral' } },
    { name: 'Italian principale on 44 mm of wind, meantone', p: { octave: true, pressure: 430, cutup: 0.9, rise: 20, wind: 0.7, pitch: 466, temperament: 'meantone', venue: 'cathedral' } },
    { name: 'Portative: a small organ on the lap', p: { principal: false, octave: true, pressure: 350, cutup: 0.75, gain: 0.8, wind: 1, rise: 15, temperament: 'pythagorean' } },
    { name: 'Arnstadt, 1703: the young Bach’s plenum', p: { octave: true, mixture: true, pressure: 706, wind: 0.8, rise: 8, pitch: 466, temperament: 'kirnberger', venue: 'recital' } },
    { name: 'Chest organ: Gedackt 8′ and 4′ at A = 415', p: { principal: false, gedackt: true, octave: true, pressure: 600, rise: 8, pitch: 415, temperament: 'vallotti', venue: 'recital' } },
    // (strong wind and high mouths sharpen the pipes by some 50 ¢, so they are cut for A = 430)
    { name: 'Theatre organ: 10 inches of wind and a deep sob', p: { principal: false, gedackt: true, pressure: 2490, cutup: 1.5, gain: 0.7, noise: 0.3, wind: 0.5, tremulant: true, tremRate: 6.5, tremDepth: 1, pitch: 430 } },
    { name: 'Organ reform movement: a chiff on every note', p: { principal: false, gedackt: true, octave: true, pressure: 550, cutup: 0.9, gain: 1.6, noise: 1.5, rise: 2.5, wind: 0 } },
    { name: 'Ligeti’s Harmonies: an organ starved of wind', p: { octave: true, gedackt: true, mixture: true, pressure: 240, pallet: 0.8, wind: 1, noise: 3 } },
  ]),
  ...under('The wind and the key', [
    { name: 'Flexible wind: big chords make it breathe', p: { octave: true, mixture: true, wind: 1 } },
    { name: 'Steady wind: hold a note and add a chord', p: { octave: true, mixture: true, wind: 0 } },
    { name: 'Sobbing organ: two slow, deep gulps a second', p: { principal: false, gedackt: true, octave: true, tremulant: true, tremRate: 2, tremDepth: 0.4, wind: 1, rise: 40 } },
    { name: 'Tremulant in step with the wind: 5.5 beats/s', p: { gedackt: true, tremulant: true, tremDepth: 0.1, wind: 1 } },
    { name: 'Tremulant out of step with the wind: 10 beats/s', p: { gedackt: true, tremulant: true, tremRate: 10, tremDepth: 0.1, wind: 1 } },
    { name: 'Gentle wind: 300 Pa', p: { pressure: 300 } },
    { name: 'Groove flutes: chiff on every note', p: { principal: false, gedackt: true, octave: true, rise: 1, gain: 1.4, cutup: 0.95, wind: 0, velocity: 1, fullRange: true } },
    { name: 'Slow pallet: the pipes swell in', p: { rise: 60 } },
    { name: 'Slow cloud: pipes that take half a second', p: { octave: true, rise: 80, gain: 0.45, velocity: 0.3, wind: 1, noise: 2 } },
    { name: 'Pallets barely open: a ghost an octave up', p: { pallet: 0.15, gain: 1.6, noise: 3 } },
  ]),
  ...under('The voicer’s bench', [
    { name: 'Low cut-up: push the wind and the octave stays', p: { cutup: 0.83 } },
    { name: 'High cut-up: round and slow to speak', p: { cutup: 1.5 } },
    { name: 'Labium on centre: no even harmonics', p: { offset: 0 } },
    { name: 'Labium far off centre: every harmonic, stringy', p: { offset: 1.5 } },
    { name: 'Turbulent jet: breathy', p: { noise: 4 } },
    { name: 'Low jet gain: slow, gentle speech', p: { gain: 0.5 } },
    { name: 'Gedackt voiced hard: towards a Quintadena', p: { principal: false, gedackt: true, gain: 2.5, offset: 0, cutup: 0.92 } },
    { name: 'Pan pipes: stopped, breathy, quick to speak', p: { principal: false, gedackt: true, noise: 4, gain: 1.3, cutup: 0.95, rise: 2, wind: 0 } },
    { name: 'Gentle wind, low mouths: the jet keeps time', p: { cutup: 0.6, pressure: 252 } },
    { name: 'Strong wind, high mouths: the jet keeps time', p: { cutup: 2, pressure: 2800 } },
  ]),
  ...under('Overblowing, and what the ear adds', [
    { name: 'Overblown: low mouths, strong wind, the octave', p: { cutup: 0.7, pressure: 2500 } },
    { name: 'Two notes in a pipe: soft keys low, hard high', p: { pressure: 1600, gain: 1.4, rise: 6 } },
    { name: '180 Pa: the deep pipes sound their twelfth', p: { pressure: 180, gain: 1.5 } },
    { name: 'Mod wheel up: note, octave, then the twelfth', p: { cutup: 0.5, pressure: 240, rise: 25 } },
    { name: 'Deep pipes: the lowest take their time to speak', p: { fullRange: true, gain: 1.3, gedackt: true, venue: 'cathedral', room: 0.4 } },
    { name: 'Mixture alone, high up: the ear adds the ground', p: { principal: false, mixture: true } },
    { name: 'Just intonation: a plenum chord without beats', p: { octave: true, mixture: true, temperament: 'just', wind: 0 } },
  ]),
];
