// harmonium-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pa = (v) => `${v.toFixed(0)} Pa (${(v / 9.81).toFixed(0)} mm of water)`;
const times = (v) => `× ${v < 1 ? v.toFixed(2) : v.toFixed(1)}`;

export const GROUPS = [
  {
    title: 'Stops',
    params: [
      { id: 'principal', face: 'drawknob', faceLabel: 'Principal 8′', label: '8′ (one reed a key)', perform: true, type: 'checkbox', def: true,
        hint: 'The main rank: one reed a key, sounding the written pitch.' },
      { id: 'musette', label: 'Musette (voix céleste)', perform: true, type: 'select', def: 'off',
        options: [['off', 'Off'], ['two', 'Two reeds: 8′ and one tuned sharp'], ['three', 'Three reeds: one flat, one true, one sharp']],
        shortLabels: ['Off', 'Two reeds', 'Three reeds'],
        hint: 'Extra 8′ reeds a few cents off, as an accordion’s musette or a harmonium’s voix céleste: they beat against each other at their frequency difference.' },
      { id: 'detune', label: 'Musette detune', min: 0, max: 40, def: 12, step: 0.5, fmt: (v) => `±${v.toFixed(1)} ¢ (${(440 * (2 ** (v / 1200) - 1)).toFixed(1)} beats/s at A4)`,
        showIf: (P) => P.musette !== 'off', hint: 'How far the musette’s reeds are tuned off. Beats = the frequency difference: a slow shimmer at a few cents, a wet tremolo at 20–30. Applies to new notes.' },
      { id: 'bourdon', face: 'drawknob', faceLabel: 'Bourdon 16′', label: '16′ (an octave down)', perform: true, type: 'checkbox', def: false,
        hint: 'A rank of reeds an octave lower: long, weighted tongues.' },
      { id: 'piccolo', face: 'drawknob', faceLabel: 'Piccolo 4′', label: '4′ (an octave up)', perform: true, type: 'checkbox', def: false,
        hint: 'A rank of short reeds an octave higher: brightens the sound.' },
      { id: 'percussion', face: 'drawknob', label: 'Percussion (on the 8′)', perform: true, type: 'checkbox', def: false,
        hint: 'Martin’s percussion action (1841): a small hammer strikes the 8′ reed as the key goes down, so it speaks at once instead of swelling out of the wind. Velocity sets the blow.' },
    ],
  },
  {
    title: 'Wind',
    params: [
      { id: 'pressure', label: 'Bellows pressure', perform: true, min: 100, max: 2500, def: 800, log: true, fmt: pa,
        hint: 'The wind every reed blows against: louder and quicker to speak as it rises, and a little flatter (about 15 ¢ at middle C from 250 to 2500 Pa); the tone itself hardly changes. Mod wheel up and aftertouch raise it (aftertouch up to double).' },
      { id: 'expression', label: 'Expression stop', face: 'drawknob', faceLabel: 'Expres\u00adsion', perform: true, type: 'checkbox', def: false,
        hint: 'Shuts off the reservoir, so the pressure follows the bellows within milliseconds (the harmonium’s expression stop, and how an accordion always works): a big chord’s sag is immediate, and the pumping is heard.' },
      { id: 'pump', label: 'Pumping', min: 0, max: 3, def: 0, step: 0.05, fmt: (v) => (v ? `${v.toFixed(2)} strokes/s per foot` : 'steady (a blower)'),
        hint: 'Two feeders worked alternately by the feet. Each stroke delivers unevenly, so the wind swells twice per stroke: smoothed by the reservoir, heard through the expression stop.' },
      { id: 'pallet', label: 'Pallet opening (how far)', min: 0.5, max: 1, def: 1, log: true, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'How far a key opens its pallet, the valve that lets the sound out of the reeds’ cells, and the wind with it. Part open, it throttles the reeds: a softer, slower-speaking, darker note that sags flat (about 12 ¢ at half), as an accordionist bends a note. Shut much further, the reeds stop speaking, so it goes no lower. A player holds a key part way down to do this (a note’s own slide). Applies to the keys as they open.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · pallet opens in ${(3 + 27 * (1 - v) ** 2).toFixed(0)} ms`,
        hint: 'How fast the key opens the pallet. A fast pallet slams the wind into the reed’s cell, which kicks the reed and starts it sooner; the loudness is the wind’s.' },
    ],
  },
  {
    title: 'Reeds (voicing)',
    params: [
      { id: 'set', label: 'Reed set (tip above the slot)', min: 0.3, max: 2.5, def: 0.9, step: 0.05, fmt: (v) => `${v.toFixed(2)} mm at C4`,
        hint: 'How far the voicer bent the tip up out of the slot (scaled with the reed’s length). Little set: prompt, soft, darker and flat (about 18 ¢ at 0.4 mm). Much set: slow to speak and loud. Applies to new notes.' },
      { id: 'clearance', label: 'Slot clearance', min: 10, max: 200, def: 40, step: 1, fmt: (v) => `${v.toFixed(0)} µm at C4`,
        hint: 'The gap round the reed’s sides and tip inside the slot. A close fit chops the flow cleanly into pulses; a loose one leaks all the time: softer, slower to speak, duller. Applies to new notes.' },
      { id: 'q', label: 'Reed Q (mechanical)', min: 50, max: 800, def: 170, log: true, fmt: (v) => `${v.toFixed(0)} at C4`,
        hint: 'The brass tongue’s own losses: the lower, the lossier, and the more wind a reed needs to start (the treble’s Q is higher, the bass’s lower). Organ and harmonica reeds measure about 55 to 95. Applies to new notes.' },
      { id: 'throat', label: 'Throat mass (of the air past the reed)', min: 0.2, max: 3, def: 1, log: true, fmt: times,
        hint: 'The inertance of the throat between the reed’s cell and the pallet (its length over its area). This air’s inertia is what drives a free reed. More: quicker speech, and a softer, darker, flatter tone. Less: slow speech, and at the least, some of the upper reeds never start. Applies to new notes.' },
      { id: 'cell', label: 'Reed cell volume', min: 0.2, max: 4, def: 1, log: true, fmt: times,
        hint: 'The pocket of air the reed speaks into, on its way to the pallet. With the throat it resonates (near 1.8 kHz at middle C, 0.7 kHz two octaves down, 7 kHz at the top), and what the reed makes above that is softened. A bigger cell brings the resonance down: a darker tone, a shade flatter. A smaller one: brighter. Applies to new notes.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond C2–C7: every rank’s reeds designed and voiced the same way on down to A0 and up to C8 (the 16′ reaching 13.75 Hz, the 4′ 8.4 kHz).' },
    ],
  },
  {
    title: 'Cassotto',
    params: [
      { id: 'cassotto', label: 'Cassotto (tone chamber)', type: 'checkbox', def: false,
        hint: 'The accordion’s tone chamber: the reeds sound into a box with one mouth, a Helmholtz resonator that softens everything above its resonance and puts its pressure back on the reeds. Mono: the sound leaves through one mouth.' },
      { id: 'cassF', label: 'Cassotto resonance', min: 300, max: 3000, def: 1500, log: true, fmt: (v) => `${v.toFixed(0)} Hz`, showIf: (P) => P.cassotto,
        hint: 'The chamber’s Helmholtz frequency (volume and mouth): above it the sound falls 12 dB per octave.' },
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
  ...under('Voices to play', [
    { name: 'Harmonium 8′: one brass reed a key', p: {} },
    { name: 'Voix céleste: two reeds, a slow 4 ¢ shimmer', p: { musette: 'two', detune: 4 } },
    { name: 'Full organ: 16′, 8′ and 4′', p: { bourdon: true, piccolo: true } },
    { name: 'Slow turning pad: three reeds 1.5 ¢ apart', p: { musette: 'three', detune: 1.5, bourdon: true, piccolo: true, pressure: 600, pallet: 0.6, set: 1.4 } },
    { name: '16′ and 8′: the bourdon under the note', p: { bourdon: true } },
    { name: 'Drone and song: 16′ and two 8′s, pumped by hand', p: { bourdon: true, musette: 'two', detune: 2, pump: 0.8, pressure: 900, clearance: 70 } },
    { name: 'Bass line: hammered 16′ and 8′ in a dark box', p: { bourdon: true, percussion: true, pressure: 1100, cassotto: true, cassF: 700, expression: true } },
    { name: 'Octave reeds: 8′ and 4′, bellows direct', p: { piccolo: true, expression: true, pressure: 1100, set: 0.7 } },
    { name: 'Mouth-blown: one reed on the breath', p: { expression: true, pressure: 1500, set: 0.6, cell: 2.2, clearance: 60 } },
    { name: 'From the attic: sour reeds, loose slots', p: { musette: 'three', detune: 38, clearance: 110, q: 100, expression: true, pump: 2.5, pressure: 500 } },
  ]),
  ...under('Harmoniums and reed organs', [
    { name: 'Grand jeu: a French harmonium, all stops out', p: { bourdon: true, piccolo: true, musette: 'two', detune: 5, percussion: true, expression: true, pressure: 900, pitch: 435 } },
    { name: 'Grenié’s orgue expressif, 1810: a free swell', p: { expression: true, pressure: 350, velocity: 0.4, throat: 1.5, pitch: 435 } },
    { name: 'Parlour reed organ: soft reeds in big cells', p: { bourdon: true, pressure: 450, cell: 2.5, set: 0.6, q: 100 } },
    { name: 'Kolkata harmonium: three banks, hand-pumped', p: { bourdon: true, musette: 'two', detune: 3, expression: true, pump: 0.5, pressure: 650, clearance: 70 } },
    { name: 'Shruti box: hold a fifth and breathe', p: { bourdon: true, expression: true, pump: 1, pressure: 400, temperament: 'just' } },
    { name: 'Expression stop pumped under a voix céleste', p: { expression: true, pump: 1.2, musette: 'two', detune: 4, pressure: 600 } },
  ]),
  ...under('Accordions and concertinas', [
    { name: 'Musette: three reeds, ±12 ¢', p: { musette: 'three' } },
    { name: 'French musette: three reeds, ±22 ¢', p: { musette: 'three', detune: 22, expression: true, pressure: 1500, set: 0.7 } },
    { name: 'Bandoneon switch: 16′ and 8′ in the tone chamber', p: { bourdon: true, cassotto: true, cassF: 900, expression: true, pressure: 750 } },
    { name: 'Jazz accordion: 16′ and 8′ in the cassotto', p: { bourdon: true, cassotto: true, cassF: 800, expression: true, pressure: 800 } },
    { name: 'Every reed on: 16′, three 8′s and 4′', p: { bourdon: true, musette: 'three', detune: 16, piccolo: true, expression: true, pressure: 1050 } },
    { name: 'Bassoon register: the 16′ alone, in the cassotto', p: { principal: false, bourdon: true, cassotto: true, cassF: 900, expression: true } },
    { name: 'Accordion: two tremolo reeds in the cassotto', p: { musette: 'two', cassotto: true, cassF: 1000, expression: true, pressure: 700 } },
    { name: 'Octaves with a gap: 16′ and 4′', p: { principal: false, bourdon: true, piccolo: true, expression: true } },
    { name: 'Concertina: one close-fitted reed, meantone', p: { expression: true, pressure: 1100, clearance: 25, set: 0.5, temperament: 'meantone' } },
    { name: 'Toy accordion: the small 4′ reeds alone', p: { principal: false, piccolo: true, expression: true, set: 0.55, pressure: 1000 } },
  ]),
  ...under('The bellows and the key', [
    { name: 'Gentle wind: near threshold, slow to speak', p: { pressure: 250 } },
    { name: 'Strong wind: loud, prompt and a few cents flat', p: { pressure: 1800 } },
    { name: '140 Pa: reeds that grow out of nothing', p: { pressure: 140, q: 500 } },
    { name: 'Reeds on a breath: 8′, 4′ and céleste at 200 Pa', p: { pressure: 200, piccolo: true, musette: 'two', detune: 5, q: 300 } },
    { name: 'Percussion: a hammer starts each reed', p: { percussion: true, velocity: 1, pressure: 300, set: 1.4 } },
    { name: 'Reeds as lossy as measured ones (Q 80)', p: { q: 80 } },
  ]),
  ...under('The reed voicer’s bench', [
    { name: 'Little set: prompt, soft and a little flat', p: { set: 0.4 } },
    { name: 'Much set: slow to speak and loud', p: { set: 2.2 } },
    { name: 'Loose slot: a leaky, duller reed', p: { clearance: 150 } },
    { name: 'Big reed cells: darker and a little flatter', p: { cell: 4 } },
    { name: 'Little air mass: slow to speak', p: { throat: 0.3 } },
    { name: 'Tiny cells, close slots: a thin, piercing reed', p: { cell: 0.2, clearance: 12, set: 0.7 } },
    { name: 'A worn-out harmonium: loose slots, little wind', p: { clearance: 160, set: 1.4, throat: 0.6, pressure: 500 } },
    { name: 'Foghorn: the big reeds alone, bent far up', p: { principal: false, bourdon: true, fullRange: true, set: 2.4, pressure: 1000, clearance: 80 } },
    { name: 'Behind a closed door: a 300 Hz tone chamber', p: { bourdon: true, musette: 'two', detune: 9, cassotto: true, cassF: 300, expression: true, pressure: 450 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Two reeds 40 ¢ apart: beats low, rough high', p: { musette: 'two', detune: 40 } },
    { name: 'Low reeds you can count: the 16′ down to 14 Hz', p: { principal: false, bourdon: true, fullRange: true, pressure: 1200 } },
    { name: 'Long throats: quick to speak, dark and a little flat', p: { throat: 2 } },
    { name: 'Cell resonance brought down towards the reed', p: { throat: 1.6, cell: 4 } },
    { name: 'Just intonation: chords without beats', p: { temperament: 'just', piccolo: true } },
    { name: 'Pythagorean tuning: pure fifths, beating thirds', p: { temperament: 'pythagorean', piccolo: true } },
  ]),
];
