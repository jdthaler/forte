// project8-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a CRES cell, as in Project 8: a magnetic bottle in a
// strong field holding one electron, and a receiver listening to its cyclotron radiation. The
// 26 GHz is moved down to the key's note, and the bounce with it; the cooling, the collisions and the
// escape keep their real time.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// pressures in mbar, as Project 8 quotes them; the lowest setting is no gas at all
const mbar = (v) => { if (v <= 1e-11) return 'none (a perfect vacuum)'; const [m, e] = v.toExponential(1).split('e'); return `${m}×10${e.replace('+', '').replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])} mbar`; };

export const GROUPS = [
  {
    title: 'The electrons',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How loud the computer keys play an electron (a MIDI keyboard’s velocity does the same).' },
      { id: 'source', label: 'Source', face: 'selector', shortLabels: ['Kr-83m', 'Tritium', 'One E'], type: 'select', def: 'krypton',
        options: [['krypton', 'Krypton-83m: the K line, 17.8 keV'], ['tritium', 'Tritium β decay'], ['energy', 'One energy (below)']],
        hint: 'Where the electrons come from. Krypton-83m’s K line gives every electron the same 17.824 keV, the line Project 8 calibrates with: every note on its key. Tritium gives each electron a random share of 18.6 keV, the rest going to an antineutrino: the slower the electron, the higher its frequency (a lighter relativistic mass), so each note is sharp of its key by 3.3 ¢ for every keV the neutrino took. The key is the endpoint, an electron that left the neutrino nothing.' },
      { id: 'energy', label: 'Energy', min: 1, max: 300, def: 30, log: true, fmt: (v) => `${v < 10 ? v.toFixed(2) : v.toFixed(1)} keV`, showIf: (P) => P.source === 'energy',
        hint: 'The electrons’ kinetic energy. A faster electron has more to lose, so its pitch climbs further as it cools: 3.5 % (60 ¢) from 17.8 keV, 59 % (8 semitones) from 300 keV, where its mass is 1.6 times its rest mass. In the antenna ring it is also brighter (its harmonics grow as β^n). The waveguide carries nothing below 17.5 GHz: electrons so heavy that they circle slower than that (from 270 keV at 0.959 T, 100 keV at 0.75 T) are silent there until they have cooled.' },
    ],
  },
  {
    title: 'The trap',
    params: [
      { id: 'field', label: 'Magnetic field', face: 'dial', min: 0.75, max: 3, def: 0.959, step: 0.001, fmt: (v) => `${v.toFixed(3)} T`,
        hint: 'The magnet’s field, 0.959 T in Project 8’s Phase II. An electron radiates as B², so it cools in a time τ = 2.58 s / B² (2.81 s at 0.959 T, 0.29 s at 3 T): a stronger field makes the notes chirp up and fade faster. The pitch stays on the key; the pitch wheel bends the field itself.' },
      { id: 'depth', label: 'Trap depth', perform: true, min: 0.01, max: 20, def: 0.5, log: true, fmt: (v) => `${v < 0.1 ? v.toFixed(3) : v < 1 ? v.toFixed(2) : v.toFixed(1)} mT`,
        hint: 'How much stronger the field is at the bottle’s ends than at its centre (Phase II used 0.01 to 0.72 mT). Only electrons heading within cos θ < √(ΔB/B) of square to the field are held: a deeper trap holds electrons that bounce further, into stronger field, so they sound a little sharp and their Doppler vibrato is deeper; a collision knocks fewer of them out.' },
      { id: 'length', label: 'Trap length', min: 1, max: 100, def: 20, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} cm`,
        hint: 'The bottle’s length scale L, in B = B₀ (1 + z²/L²). The electron bounces along the field at v⊥ / 2πL, 46 to 60 MHz in Phase II’s traps (about 20 to 27 cm by this measure): in the note, a vibrato at about 1/400 of its frequency, 1 Hz at A4. A longer trap bounces more slowly, so its vibrato is slower; Trap depth sets how deep it is.' },
      { id: 'gas', label: 'Gas pressure', perform: true, min: 1e-11, max: 1e-5, def: 1e-10, log: true, fmt: mbar,
        hint: 'The hydrogen left in the trap. Each collision turns the electron a little, often out of the trap, which ends its note. The energy it costs is a step up in frequency that the receiver view shows and the ear can’t hear. At 10⁻¹⁰ mbar an electron meets a molecule every few seconds; at Phase II’s 2×10⁻⁶ mbar, every fifth of a millisecond, so each note is a click. All the way down, there is no gas at all. The mod wheel turns it up.' },
    ],
  },
  {
    title: 'The receiver',
    params: [
      { id: 'receiver', label: 'Receiver', face: 'selector', shortLabels: ['Guide', 'Ring'], perform: true, type: 'select', def: 'guide',
        options: [['guide', 'Waveguide'], ['antennas', 'Antenna ring']],
        hint: 'Waveguide: Phase II’s, a 10 mm copper pipe along the field that carries the cyclotron frequency alone; the electron’s bounce along it Doppler-shifts the wave, a vibrato. Antenna ring: antennas around the trap that see the electron side-on, as Project 8’s later designs do. They hear its harmonics too (a relativistic electron’s orbit is not quite a sine), and no Doppler shift.' },
      { id: 'noise', label: 'Receiver noise', min: 0, max: 1, def: 0.1, step: 0.01, fmt: (v) => (v ? `${(v * 100).toFixed(0)} %` : 'off'),
        hint: 'The amplifier’s thermal hiss in each key’s channel, around its note, while the key is held: Project 8 picks electrons out of noise like this. It stays after the electron has gone, until the key comes up.' },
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
  ...under('The experiment', [
    { name: 'Krypton-83m in a Phase II trap', p: {} },
    { name: 'Tritium: each electron sharp by its neutrino’s energy', p: { source: 'tritium' } },
    { name: 'Antenna ring: the harmonics', p: { receiver: 'antennas' } },
    { name: 'Tritium in the antenna ring: shifted harmonics', p: { source: 'tritium', receiver: 'antennas' } },
    { name: 'The first electrons heard, 2014: blips in hiss', p: { source: 'energy', energy: 30.4, field: 0.947, depth: 8.2, gas: 2e-7, noise: 0.15 } },
    { name: 'A chirp in the amplifier’s hiss', p: { noise: 1, field: 1.5 } },
    { name: 'Tritium events: blips, each at its own pitch', p: { source: 'tritium', gas: 3e-8, depth: 2, noise: 0.3 } },
    { name: 'Phase II’s gas: a click lost in tuned hiss', p: { gas: 2e-6, noise: 0.8 } },
    { name: 'Seattle’s helium-6 magnet: a 300 keV beta', p: { source: 'energy', energy: 300, field: 1.05, depth: 2, length: 10 } },
  ]),
  ...under('Voices to play', [
    { name: 'Breathy flute: a slow electron in the hiss', p: { source: 'energy', energy: 3, noise: 0.45, gas: 1e-11, field: 0.75 } },
    { name: 'Theremin: a deep trap bounced at five a second', p: { depth: 20, length: 5, noise: 0.02, gas: 1e-11, field: 0.75 } },
    { name: 'Mellow reed: 60 keV in the antenna ring', p: { source: 'energy', energy: 60, receiver: 'antennas', field: 0.75, depth: 0.1, gas: 1e-11, noise: 0.05 } },
    { name: 'Riser: a chord that climbs for six seconds', p: { source: 'energy', energy: 300, receiver: 'antennas', field: 1, depth: 20, length: 10, gas: 1e-11, noise: 0.05 } },
    { name: 'Zap: 300 keV at 3 tesla', p: { source: 'energy', energy: 300, receiver: 'antennas', field: 3, depth: 20, length: 10, gas: 1e-11, noise: 0 } },
    { name: 'Chance staccato: a collision ends each note', p: { gas: 3e-9, depth: 0.01, noise: 0.03 } },
    { name: 'Broken music box: tritium at 3 tesla', p: { source: 'tritium', field: 3, receiver: 'antennas', noise: 0, gas: 1e-11 } },
  ]),
  ...under('The trap and the gas', [
    { name: 'A deep trap: wide bounces, deep vibrato', p: { depth: 8, length: 10 } },
    { name: 'A meter-long trap: every note drifts on its own', p: { length: 100, depth: 4, gas: 1e-11, noise: 0.03 } },
    { name: 'A 1 cm trap: the bounce becomes a growl', p: { length: 1, depth: 20, gas: 1e-11, noise: 0.03 } },
    { name: 'Perfect vacuum, quiet amplifier', p: { gas: 1e-11, noise: 0 } },
  ]),
  ...under('Physics to hear', [
    { name: '1 keV in a weak field: a long, pure tone', p: { source: 'energy', energy: 1, field: 0.75, gas: 1e-11, noise: 0, depth: 0.05 } },
    { name: '3 tesla: quick chirps', p: { field: 3 } },
    { name: 'Relativistic: 300 keV electrons', p: { source: 'energy', energy: 300, receiver: 'antennas' } },
    { name: '300 keV at 0.75 T: the climb, 16 times slower', p: { source: 'energy', energy: 300, receiver: 'antennas', field: 0.75, gas: 1e-11, noise: 0 } },
    { name: '150 keV in a 1 cm trap: a snarl that climbs', p: { source: 'energy', energy: 150, field: 1.6, length: 1, depth: 20, gas: 1e-11, noise: 0 } },
  ]),
];
