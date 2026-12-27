// hurdygurdy-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint
// says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

export const RANGE = [67, 91];  // the keys: the open chanterelles (G4) and the 24 tangents above, to G6
export const WHEEL_D = 0.15;    // m: the wheel's diameter (hurdygurdy-model.h)
// the coups a turn, as the select's keys (hurdygurdy-model.h COUPS)
export const COUPS = [['none', 'None', 0], ['one', '1', 1], ['two', '2', 2], ['three', '3', 3], ['four', '4', 4], ['six', '6', 6], ['eight', '8', 8]];

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const ms = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(2)} s`);
const speed = (v) => `${v.toFixed(2)} turns/s · ${(Math.PI * WHEEL_D * v * 100).toFixed(0)} cm/s`;

export const GROUPS = [
  {
    title: 'Crank',
    params: [
      { id: 'crank', label: 'Crank speed', perform: true, min: 0.2, max: 4, def: 1.2, log: true, fmt: speed,
        hint: 'How fast the hand turns the crank: the rosined wheel (15 cm across) bows every string at π·D times this. Faster is louder, the tune itself no brighter; past the threshold the chien’s hold sets, its buzz is. Too slow and the top notes crunch, since the force a string can take falls with the wheel’s speed. MIDI mod wheel: rest = 1.2 turns/s, up to 4.' },
      { id: 'coups', label: 'Coups per turn', perform: true, type: 'select', def: 'none', options: COUPS.map(([k, name]) => [k, name]),
        hint: 'The coup de poignet: the wrist jerks the crank this many times a turn, each a quick surge of the wheel that lifts the chien for a burst of buzz. The rhythm of the buzz is the rhythm of the hand: two a turn for a bourrée, three for a mazurka; players manage eight or twelve.' },
      { id: 'coup', label: 'Coup strength', perform: true, min: 0, max: 1.5, def: 0.6, step: 0.01, fmt: (v) => `+${(v * 100).toFixed(0)} % speed`,
        hint: 'How much a coup speeds the wheel at its peak. The same surge comes from Space or the sustain pedal (held), from key pressure (aftertouch: as hard as you press), and from a key struck hard (once, at its start).' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'A key struck harder than about 0.55 gives the crank a coup, the harder the bigger: as its tangent lands, or, from rest, as soon as the wheel is up to speed. At the default hold it takes about 0.85 to buzz in the middle of a tune, and less from rest.' },
      { id: 'uneven', label: 'Hand unevenness', min: 0, max: 0.2, def: 0.03, step: 0.005, fmt: pct,
        hint: 'A hand turns the crank a little faster on the down stroke than on the way back up: the wheel’s speed swings this much, once a turn.' },
      { id: 'start', label: 'Start-up', min: 0.02, max: 0.6, def: 0.15, log: true, fmt: ms,
        hint: 'How long the hand takes to get the wheel up to speed from rest when you start playing (and a third of it to stop the wheel when you let go). The strings speak as the wheel gathers speed.' },
      { id: 'keep', label: 'Keep turning (between notes)', perform: true, type: 'checkbox', def: false,
        hint: 'The crank keeps turning with no key down, as a player’s does: the open chanterelles sound G4 under the drones. Off, the hand stops the wheel when you let go of the last key, the last tangent held until it stops.' },
    ],
  },
  {
    title: 'Strings',
    params: [
      { id: 'chanterelles', face: 'lever', label: 'Chanterelles (G4)', type: 'checkbox', def: true,
        hint: 'The two melody strings, tuned in unison to G4 and stopped by the tangents of the keys: the highest key held sets the note (its tangent is nearest the bridge), and with none held they sound open.' },
      { id: 'trompette', face: 'lever', label: 'Trompette (on the chien)', perform: true, type: 'checkbox', def: true,
        hint: 'The drone that rides on the chien, the loose bridge that buzzes. Off, it is hooked away from the wheel and rings out.' },
      { id: 'mouche', face: 'lever', label: 'Mouche (G3)', perform: true, type: 'checkbox', def: true,
        hint: 'The drone an octave below the chanterelles.' },
      { id: 'petit', face: 'lever', label: 'Petit bourdon (C3)', type: 'checkbox', def: false,
        hint: 'The drone an octave below a trompette in C: for tunes in C.' },
      { id: 'gros', face: 'lever', label: 'Gros bourdon (G2)', perform: true, type: 'checkbox', def: true,
        hint: 'The deepest drone, an octave below the mouche: for tunes in G.' },
      { id: 'tromNote', label: 'Trompette tuning', type: 'select', def: 'd4', options: [['c4', 'C4 (to play in C)'], ['d4', 'D4 (to play in G)']],
        hint: 'Its peg: D4, the fifth of G, or a tone lower to C4 for tunes in C.' },
      { id: 'unison', label: 'Chanterelle unison', min: 0, max: 15, def: 3, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢ apart`,
        hint: 'The two chanterelles are tuned together by ear and never quite agree: the second is this much sharp, a slow beat that thickens the melody. Within about 2 ¢ they pull each other into step on the bridge they share and the beat stops. At 0 the two can cancel, and some notes go thin.' },
    ],
  },
  {
    title: 'Chien',
    params: [
      { id: 'tirant', label: 'Chien’s hold (on the board)', perform: true, min: 0.7, max: 8, def: 2.7, log: true, fmt: (v) => `${v.toFixed(2)} N`,
        hint: 'What holds the chien’s foot on the soundboard: the trompette’s own bearing, less what the tirant, a cord to a peg, takes off it by pulling the string aside. The wheel’s drag has to beat it to lift the chien. High, the tirant slack (sec): it needs a hard coup and buzzes dry. Low, the tirant tight (gras): it buzzes at the slightest surge, fat and long. At about 1.2 N it buzzes at almost any speed, and it goes no lower at × 1 pressure.' },
      { id: 'chienMass', label: 'Chien mass', min: 0.0003, max: 0.005, def: 0.0012, log: true, fmt: (v) => `${(v * 1000).toFixed(1)} g`,
        hint: 'The little hardwood bridge and the string over it. Lighter: a brighter snarl. Heavier: a duller buzz.' },
      { id: 'bounce', label: 'Chien bounce (on the soundboard)', min: 0.05, max: 0.9, def: 0.35, step: 0.01, fmt: (v) => `e = ${v.toFixed(2)}`,
        hint: 'The coefficient of restitution of the chien’s foot on the board: how much of its speed it keeps as it bounces off. Low: a dry tap each period. High: it rattles, several hits a period.' },
    ],
  },
  {
    title: 'Wheel and rosin',
    params: [
      { id: 'pressure', label: 'Wheel pressure (string height)', min: 0.1, max: 5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'How hard the strings bear on the wheel, set by the cotton wound on them and the paper shims under them: × 1 puts the chanterelles at 60 % of what their top note can take at the default speed (Schelleng’s maximum), the drones at half or less. Less: airy and whistly. More: a raucous crunch, first in the treble.' },
      { id: 'wheelPos', label: 'Wheel position (from the bridge)', min: 0.015, max: 0.05, def: 0.028, step: 0.001, fmt: (v) => `${(v * 1000).toFixed(0)} mm`,
        hint: 'Where the wheel meets the strings. The tangents stop the chanterelles from the far side, so a high note puts the wheel further along its shorter string: at 28 mm, 8 % of the open string and a third of G6’s. Nearer the bridge is louder, by 2 to 5 dB at 15 mm, and needs more pressure to speak cleanly.' },
      { id: 'mus', label: 'Static friction μs', min: 0.4, max: 1.2, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'Grip while stuck to the wheel. A bigger μs − μd narrows the pressures that bow cleanly.' },
      { id: 'mud', label: 'Sliding friction μd', min: 0.1, max: 0.7, def: 0.3, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'Friction at fast sliding (the asymptote of the curve).' },
      { id: 'v0', label: 'Friction curve v₀ (its width)', min: 0.01, max: 1, def: 0.1, log: true, fmt: (v) => `${(v * 100).toFixed(1)} cm/s`, hint: 'How fast μ falls from μs to μd as the string slides on the wheel. Cotton on the strings softens the grip: a wider curve. It hardly changes a clean note; wider lets the top notes bear more pressure before they crunch.' },
      { id: 'memory', label: 'Rosin lag τ', min: 0, max: 0.2, def: 0.02, step: 0.005, fmt: (v) => `${(v * 1000).toFixed(0)} µs`, hint: 'Rosin’s grip follows the sliding speed with this delay (set by the contact’s temperature). Zero is the classic friction curve.' },
      { id: 'grain', label: 'Rosin grain', min: 0, max: 0.05, def: 0.008, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} %`, hint: 'The rosin on the wheel and the cotton on the strings are not uniform: random fluctuation of the grip (band-limited to ≈ 2 kHz), heard as the wheel’s hiss.' },
    ],
  },
  {
    title: 'Losses and body',
    params: [
      { id: 'losses', label: 'String losses', min: 0.2, max: 5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'Air and the gut’s internal friction (the wound drones are lossier). Rounds the corner that runs round the string; raises the least pressure that bows cleanly.' },
      { id: 'mobility', label: 'Bridge mobility', min: 0.2, max: 5, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'The soundboard’s point admittance at the bridge (× 1: the 32 × 24 cm spruce plate’s). More: the strings lose more to the board and ring shorter, and the two chanterelles pull on each other more; hardly any louder.' },
      { id: 'boardEta', label: 'Soundboard loss (factor)', min: 0.005, max: 0.1, def: 0.025, log: true, fmt: (v) => `η = ${v.toFixed(3)}`, hint: 'Damping of the board’s modes (Q ≈ 1/η): low rings and booms, high is dry.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Tunes and drones', [
    { name: 'Vielle à roue: drones in G', p: {} },
    { name: 'Drones in C: trompette C4, petit bourdon', p: { tromNote: 'c4', petit: true, gros: false, tirant: 2.4 } },
    { name: 'Every drone at once, in C', p: { tromNote: 'c4', petit: true, crank: 1.3, tirant: 2.4 } },
    { name: 'All four drones: a wall of fifths and fourths', p: { tromNote: 'c4', petit: true, tirant: 8, keep: true, start: 0.4 } },
    { name: 'Lira of the blind lirnyky: a drone of a fifth', p: { trompette: false, gros: false, petit: true, unison: 1.5, crank: 0.9, uneven: 0.05 } },
    { name: 'Old French pitch, A = 392 Hz, for tunes in C', p: { pitch: 392, tromNote: 'c4', petit: true, gros: false, mouche: false, temperament: 'sixth', v0: 0.2, tirant: 2.6, coups: 'two', coup: 0.5 } },
    { name: 'Bagpipe manner: loud, steady, never stopping', p: { keep: true, crank: 1.5, wheelPos: 0.016, unison: 6, pressure: 1.2, uneven: 0, losses: 0.5, tirant: 8 } },
    { name: 'Pure against the drones: just intonation on G', p: { temperament: 'just', tuningRoot: 7, keep: true, tirant: 5 } },
    { name: 'No chien, soft wheel, Pythagorean fifths', p: { trompette: false, unison: 1.5, crank: 0.8, pressure: 0.6, v0: 0.25, grain: 0.03, wheelPos: 0.034, temperament: 'pythagorean' } },
    { name: 'Cradle song: no chien, soft cotton, slow hand', p: { trompette: false, gros: false, crank: 0.8, v0: 0.4, losses: 2, unison: 4, uneven: 0.01, pressure: 0.7, grain: 0.003, start: 0.35 } },
    { name: 'Tune and chien, no bourdons', p: { mouche: false, gros: false, coups: 'two', crank: 1.3, coup: 0.8 } },
    { name: 'Chanterelles alone', p: { trompette: false, mouche: false, gros: false } },
    { name: 'Drones alone, turning', p: { chanterelles: false, keep: true } },
    { name: 'Two chanterelles apart, alone: a slow beat', p: { unison: 14, trompette: false, mouche: false, gros: false } },
  ]),
  ...under('Rhythms of the wrist', [
    { name: 'Bourrée: two coups a turn', p: { coups: 'two', coup: 1, tirant: 2.4 } },
    { name: 'Mazurka: three coups a turn', p: { coups: 'three', crank: 1.1, coup: 0.9, tirant: 2.3 } },
    { name: 'Four coups a turn', p: { coups: 'four', coup: 0.9, tirant: 2.3 } },
    { name: 'Jig at 120: six coups a turn, a heavy chien', p: { crank: 1, coups: 'six', coup: 1, tirant: 2.3, chienMass: 0.0022 } },
    { name: 'Sixteenths at 120: eight coups a turn', p: { crank: 1, coups: 'eight', coup: 0.9, tirant: 2.3, uneven: 0.01, start: 0.04 } },
    { name: 'Une traînée: crank fast, a long buzz', p: { crank: 2.2 } },
    { name: 'Eight coups at two turns a second: a drum roll', p: { coups: 'eight', crank: 2, tirant: 3, coup: 0.9 } },
    { name: 'One great coup a turn: the drones heave', p: { start: 0.6, uneven: 0.2, crank: 1.1, coups: 'one', coup: 1.2 } },
    { name: 'A numb hand on the crank: slow and uneven', p: { trompette: false, gros: false, petit: true, crank: 0.5, uneven: 0.2, unison: 9, pressure: 0.55, start: 0.4, grain: 0.025 } },
    { name: 'The chien as a drum: trompette alone', p: { crank: 1, coups: 'eight', coup: 1, tirant: 2.2, mouche: false, gros: false, chanterelles: false, keep: true } },
  ]),
  ...under('The chien, set another way', [
    { name: 'Sec: a slack tirant, hard coups', p: { tirant: 3.2, coup: 1.5, crank: 1.5, coups: 'two' } },
    { name: 'Gras: a tight tirant buzzes at a touch', p: { tirant: 1.9, crank: 0.9, coups: 'two', coup: 0.5 } },
    { name: 'Heavy chien: a low, dull buzz', p: { chienMass: 0.004, bounce: 0.1, tirant: 1.9, crank: 1.3 } },
    { name: 'A light, springy chien: it snarls all the time', p: { chienMass: 0.0003, bounce: 0.8, crank: 1.3, tirant: 2.1 } },
    { name: 'A heavy, springy chien: the buzz turns to chaos', p: { chienMass: 0.005, bounce: 0.85, tirant: 0.75, pressure: 0.42 } },
    { name: 'Tight peg, light chien: it never stops buzzing', p: { tirant: 1.4, crank: 1.4, mouche: false, chienMass: 0.0008, bounce: 0.5 } },
  ]),
  ...under('Strings, rosin and wood', [
    { name: 'Cotton on the strings: a soft, wide grip', p: { v0: 0.4, losses: 3 } },
    { name: 'Bare gut on fresh rosin: a raw bite', p: { v0: 0.03, grain: 0.05, mus: 1.1, pressure: 1.3, crank: 1.4 } },
    { name: 'Wheel near the bridge: loud, pressed hard', p: { wheelPos: 0.016, pressure: 1.6, crank: 1.3, trompette: false } },
    { name: 'Wheel 5 cm from the bridge: quiet and hollow', p: { wheelPos: 0.05, trompette: false } },
    { name: 'An old dry wheel: little rosin, much scratch', p: { mus: 0.45, mud: 0.35, grain: 0.05, crank: 0.9, trompette: false } },
    { name: 'A body that booms and hums on', p: { mobility: 4, boardEta: 0.005 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Poised on the threshold: a buzz once a turn', p: { crank: 1.5, uneven: 0.15 } },
    { name: 'Slow crank: the top notes crunch', p: { crank: 0.35 } },
    { name: 'The wheel barely touching: airy and whistling', p: { pressure: 0.15, trompette: false } },
    { name: 'Bearing down on a slow wheel: raucous drones', p: { pressure: 2.2, crank: 0.8, tirant: 4 } },
  ]),
  ...under('Beyond what could be built', [
    { name: 'Rock solo: a fast crank, the chien sputters', p: { crank: 3, tirant: 4.2, unison: 10, wheelPos: 0.02, pressure: 1.5, mouche: false, mobility: 0.6, chienMass: 0.0006 } },
  ]),
];
