// resonator-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Resonator',
    params: [
      { id: 'drive', label: 'Drive (coil current)', perform: true, min: 0, max: 1, def: 0.6, step: 0.01, fmt: (v) => `${(v * 1000).toFixed(0)} mA`,
        hint: 'The amplifier’s signal current through each coil, for a key played at full velocity. The string swells until the coil puts in what the string loses, so more current is louder; velocity and pressing harder on a held key add to it. The coil can’t follow a strong, fast current, so the top octave gains little.' },
      { id: 'attack', label: 'Swell time', perform: true, min: 0.01, max: 5, def: 0.3, log: true, fmt: (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(1)} s`),
        hint: 'How long the drive takes to rise to full. The string’s own build-up comes on top: a bass string barely loses energy, so it takes seconds to swell, a treble one a fraction of a second.' },
      { id: 'harmonic', label: 'Harmonic', perform: true, type: 'select', def: '1',
        options: [['1', 'Fundamental'], ['2', '2nd (octave)'], ['3', '3rd (twelfth)'], ['4', '4th (two octaves)'], ['5', '5th (major third)'], ['6', '6th'], ['7', '7th (flat seventh)'], ['8', '8th (three octaves)'], ['12', '1 and 2 (two loops)'], ['123', '1, 2 and 3 (three loops)']],
        hint: 'Which partial of the string the loop listens to and drives. The string sings its harmonic alone, with no fundamental: a harmonic the coil sits on a node of (the 5th in the bass, the 4th at middle C and from C6 up, the 3rd around C5) barely speaks. Two or three loops drive partials at once, each locked to its own.' },
      { id: 'wave', label: 'Drive waveform', type: 'select', def: 'rich',
        options: [['sine', 'Sine'], ['rich', 'Harmonically rich'], ['odd', 'Odd harmonics'], ['noise', 'Noise']],
        shortLabels: ['Sine', 'Rich', 'Odd', 'Noise'],
        hint: 'What the second oscillator sends to the coil, locked to the string: a sine drives one partial, a rich wave the partials above it too, each sent at the string’s own, slightly sharp, pitch, noise every partial at once with no loop at all, a breathy tone.' },
      { id: 'bright', label: 'Brightness', perform: true, min: 0, max: 1, def: 0.35, step: 0.01, fmt: pct,
        hint: 'How strong the drive’s upper harmonics are, from a falling 1/n² to nearly flat. The coil can’t follow fast changes of current, so its pull weakens as the harmonics rise, the more so at a strong Drive, and the string never sounds as bright as a hammer makes it. On the mod wheel.' },
    ],
  },
  {
    title: 'Coil and feedback',
    params: [
      { id: 'gap', label: 'Gap to the string', min: 0.5, max: 5, def: 1.6, log: true, fmt: (v) => `${v.toFixed(1)} mm`,
        hint: 'The pull falls with the square of the gap. Closer is louder, and as the string swings toward the coil and away it pulls harder and softer, a distortion; too close and the string slaps the coil and buzzes.' },
      { id: 'coil', label: 'Coil position (× as built)', min: 0.4, max: 2.2, def: 1, step: 0.01, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'Where along the string the coil sits, as a multiple of the MRP’s: a fifth of the length from the front in the bass, a quarter at middle C, a third at C5, a quarter again from C6 up. A partial with a node under the coil cannot be driven.' },
      { id: 'bias', label: 'Bias current', min: 0.2, max: 3, def: 1.1, step: 0.01, fmt: (v) => `${v.toFixed(2)} × signal`,
        hint: 'A coil only attracts the string, as hard either way the current flows, so the amplifier adds a steady current to the signal and never lets it go negative. Just above the signal (1.1, the MRP’s choice) the pull follows it; below, the troughs clip and the pull is rich in harmonics and the octave; far above, it is clean but the coil runs hot.' },
      { id: 'loop', label: 'Feedback', type: 'select', def: 'pll',
        options: [['pll', 'Phase-locked to the string'], ['open', 'Open loop (at the tuned pitch)']],
        shortLabels: ['Phase-locked', 'Open loop'],
        hint: 'Locked, a phase-locked loop follows the string’s own pitch from the soundboard pickup and pushes in step with it: the loudest, steadiest tone. Open, the coil is driven at the keyboard’s pitch, which the string’s stretched upper partials and its detuned unisons miss: mellower, a little weaker, and the unisons beat.' },
      { id: 'phase', label: 'Phase error', perform: true, min: -180, max: 180, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'The push’s phase against the string’s motion, away from the calibrated best (McPherson tuned it by ear, note by note, for the loudest tone). At ±90° the coil only pulls the pitch and puts little energy in; at 180° it pushes against the string, so nothing grows from silence, and a struck note loses its fundamental and leaves its octave.' },
      { id: 'guard', label: 'Interference guard', type: 'checkbox', def: true,
        hint: 'Filters a semitone either side of each note: when a neighbour’s string is louder in the pickup than the note’s own, the loop stops following and holds its pitch, so it cannot lock onto the wrong string.' },
    ],
  },
  {
    title: 'Piano',
    params: [
      { id: 'hammer', label: 'Hammer', perform: true, min: 0, max: 1, def: 0, step: 0.01, fmt: (v) => (v === 0 ? 'off (silent keys)' : pct(v)),
        hint: 'How hard the piano’s own hammers strike as the keys go down. Off, the keys only lift the dampers and start the coils, as McPherson’s second keyboard did, so every note grows out of silence; up, the hammer gives the attack and the coil the sustain.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same): the coil current, from a quarter of Drive at the softest to all of it, and the hammer’s speed when Hammer is up. The string swells the same way, only louder.' },
      { id: 'unison', label: 'Unison detune', min: 0, max: 4, def: 0.8, step: 0.05, fmt: (v) => `${v.toFixed(2)} ¢`,
        hint: 'How far a note’s two or three strings are tuned apart. They beat, and the loop locks to the note they make together.' },
      { id: 'losses', label: 'String losses', min: 0.3, max: 3, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`,
        hint: 'The strings’ damping, through the bridge, the air and the wire: lower rings longer and swells more slowly, to about the same loudness, and hammered notes are softer.' },
      { id: 'soundboard', label: 'Soundboard', min: 0, max: 1, def: 0.6, step: 0.01, fmt: pct,
        hint: 'The spruce soundboard the bridge drives, which colours every note.' },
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
  ...under('Voices to play', [
    { name: 'Grown from silence', p: {} },
    { name: 'A lead that never dies', p: { drive: 0.75, attack: 0.05, bright: 0.6, hammer: 0.18, gap: 1.3, losses: 0.8 } },
    { name: 'Tide: chords that take three seconds to rise', p: { attack: 2.5, drive: 1, bright: 0.1, losses: 0.6, unison: 2, soundboard: 1, gap: 1.2 } },
    { name: 'Struck, then sustained', p: { hammer: 0.45, attack: 0.05, drive: 0.5 } },
    { name: 'Struck, then an octave blooms above', p: { hammer: 0.45, harmonic: '2', wave: 'sine', attack: 1, drive: 0.8 } },
    { name: 'A bar piano that won’t stop', p: { loop: 'open', unison: 4, hammer: 0.38, drive: 0.5 } },
    { name: 'Bass with a fuzz: a clipped drive, up close', p: { bias: 0.2, gap: 0.75, bright: 1, drive: 0.9, attack: 0.03, hammer: 0.22 } },
    { name: 'Mixture: octave and twelfth from one string', p: { harmonic: '123', wave: 'sine', drive: 0.8, attack: 0.1 } },
    { name: 'Nearly a sine: high bias, a gentle current', p: { wave: 'sine', bias: 2.5, drive: 0.35, attack: 0.05, soundboard: 0.2 } },
    { name: 'Hollow reeds: odd harmonics, the coil far out', p: { wave: 'odd', bright: 0.9, drive: 0.85, attack: 0.08, unison: 0, coil: 0.5 } },
    { name: 'Blue seventh: struck, with its flat seventh', p: { hammer: 0.38, harmonic: '7', wave: 'sine', attack: 0.7 } },
    { name: 'Struck, then wind: noise for a tail', p: { wave: 'noise', hammer: 0.22, attack: 2.5, drive: 1, bright: 0.9, gap: 0.65 } },
  ]),
  ...under('Magnets and strings before it', [
    { name: 'Eisenmann’s electric piano (1893)', p: { bias: 0.3, bright: 0.6, attack: 0.05, drive: 0.8 } },
    { name: 'Boston, 1909: magnets fed by an interrupter', p: { loop: 'open', bright: 0.95, bias: 0.2, attack: 0.05, drive: 1, unison: 0.3, gap: 1.2 } },
    { name: 'Boston, 1909: struck, then held by magnets', p: { loop: 'open', bright: 0.7, bias: 0.2, attack: 0.05, drive: 0.9, unison: 0.4, hammer: 0.45 } },
    { name: 'Prepared with magnets: a shimmer of noise', p: { wave: 'noise', loop: 'open', bias: 3, drive: 1, bright: 0.8, attack: 1.5, gap: 0.6, losses: 0.5 } },
    { name: 'Prepared with magnets: sines that beat', p: { wave: 'sine', loop: 'open', bias: 3, drive: 0.55, attack: 1.5, unison: 1.5 } },
  ]),
  ...under('One harmonic at a time', [
    { name: 'Octave harmonic', p: { harmonic: '2', wave: 'sine' } },
    { name: 'Twelfth, no fundamental', p: { harmonic: '3', wave: 'sine', coil: 0.5 } },
    { name: '4th harmonic: C4 falls silent, on its node', p: { harmonic: '4', wave: 'sine', drive: 1 } },
    { name: '5th harmonic: a pure third, 14 ¢ low', p: { harmonic: '5', wave: 'sine', drive: 0.85, coil: 0.7 } },
    { name: '7th harmonic: flatter than any piano’s seventh', p: { harmonic: '7', wave: 'sine', drive: 0.55 } },
    { name: 'Two partials locked', p: { harmonic: '12', wave: 'sine', drive: 0.8 } },
    { name: 'Fundamental, octave and twelfth locked', p: { harmonic: '123', wave: 'sine', drive: 0.7, attack: 0.8 } },
    { name: 'Struck, then only its twelfth swells', p: { hammer: 0.38, harmonic: '3', coil: 0.5, wave: 'sine', attack: 1.2, drive: 0.85 } },
  ]),
  ...under('Played another way', [
    { name: 'Fast coil, damped strings: as quick as an organ', p: { attack: 0.01, losses: 3, drive: 0.45, gap: 1.4 } },
    { name: 'Long strings, slow dawn: chords from nothing', p: { attack: 2, losses: 0.4, drive: 0.9 } },
    { name: 'Noise drive: a breath on the strings', p: { wave: 'noise', drive: 0.9, attack: 0.6, gap: 1.1 } },
    { name: 'Noise in singing strings: a breath with a pitch', p: { wave: 'noise', losses: 0.3, drive: 1, gap: 0.7, attack: 1 } },
    { name: 'Bright drive', p: { bright: 0.9, bias: 0.7, drive: 0.7 } },
    { name: 'Odd harmonics: hollow and reedy', p: { wave: 'odd', bright: 1 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Pushed out of step: the note turns to its octave', p: { hammer: 0.5, phase: 180, drive: 1 } },
    { name: 'Coil at the string’s middle: only odd partials', p: { coil: 2, bright: 1 } },
    { name: 'Open loop, beating', p: { loop: 'open', unison: 2 } },
    { name: 'Too close: the string slaps the coil', p: { gap: 0.55, drive: 0.22, bias: 1.5 } },
  ]),
];
