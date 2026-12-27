// hydrogen-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a tube of hydrogen glowing while the key is down: its
// spectrum, every line at its exact ratio to Hα, moved down so that Hα is the key's note.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// (written so that the plugins can write the same: tools/gen-native-params.mjs)
const sig = (v, d = 2) => Number(v.toPrecision(d)).toString();
const pow10 = (v, unit = '') => {
  const [m, e] = v.toExponential(1).split('e');
  return `${m}×10${String(Number(e)).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}${unit}`;
};
const ns = (v) => (v < 9.95 ? `${v.toFixed(1)} ns` : v < 999.5 ? `${v.toFixed(0)} ns` : `${(v / 1000).toFixed(2)} µs`);
const ALPHA_INV = 137.035999084;

export const GROUPS = [
  {
    title: 'The lamp',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same): how many atoms the key lights, so how loud its lamp glows. The spectrum is the same at every velocity.' },
      { id: 'gas', label: 'Gas', type: 'select', perform: true, def: 'hydrogen',
        options: [['hydrogen', 'Hydrogen atoms (H)'], ['helium', 'Helium (He)'], ['molecular', 'Molecular hydrogen (H₂)']], shortLabels: ['H', 'He', 'H₂'],
        hint: 'What the tube holds. Hydrogen atoms: the one atom whose levels have an exact formula, every line at a ratio of whole-number squares, with the red Hα on the note. Helium: two electrons, whose levels no formula gives (they come from NIST’s tables), in two families that hardly meet: the singlets, whose spins point opposite ways, and the triplets, whose spins line up. Its yellow D₃ line at 587.6 nm, the one that found helium in the Sun before anyone found it on Earth, is on the note. Molecular hydrogen: two atoms bound, which vibrate and rotate, so each electronic level is a ladder of thousands, and the lines come in bands: the far-ultraviolet Lyman and Werner bands, the red and orange Fulcher band of a hydrogen tube, and in the infrared the slow lines of the vibrating molecule itself, which take days to weeks. Its 1–0 S(1) line at 2.12 µm, the brightest H₂ line in space, is on the note.' },
      { id: 'atoms', label: 'Atoms in the gas (among the molecules)', min: 0, max: 100, def: 20, step: 1, fmt: (v) => `${v.toFixed(0)} %`, showIf: (P) => P.gas === 'molecular',
        hint: 'A molecular-hydrogen tube always holds some atoms, split off by the discharge (a starlit cloud has its ionised edge): their share of the light. At 0 only the molecule sounds; at 100 only the atoms, as the hydrogen lamp’s (up to n = 20).' },
      { id: 'excitation', label: 'Excitation', type: 'select', perform: true, def: 'discharge',
        options: [['discharge', 'Discharge (electrons strike the atoms)'], ['recombination', 'Recombination (a nebula)'], ['laser', 'Laser (one level)'], ['thermal', 'Heat (collisions in a hot gas)']],
        shortLabels: ['Discharge', 'Nebula', 'Laser', 'Heat'],
        hint: 'How the key puts the atoms into their excited levels. Discharge: a current through the tube, whose electrons knock atoms from the ground state into the levels above, mostly the low ones, as often into the s and d levels together as into the p. In helium the electrons reach the triplets only by swapping places with one of the atom’s, which works best just above threshold, so a cooler discharge lights the triplets (D₃) more against the singlets (the red 667.8 nm). Recombination: an ionised gas, as in a nebula lit by a hot star, where electrons are captured into every level, high ones too, and cascade down: the classic recombination spectrum (helium’s, three quarters into the triplets, is how astronomers weigh the helium made in the Big Bang). Laser: a laser tuned to one line of the Lyman series (helium’s resonance series) lifts every atom into the same np level, and you hear only the cascades that start there. Heat: a gas so hot and dense that collisions hold every level at its Boltzmann share: the low levels far ahead of the high ones. In molecular hydrogen, Recombination is the glow of a cloud lit by starlight: the far ultraviolet lifts the molecules into B and C, and they fall back into high vibrational levels of the ground state, which cascade down through the infrared (fluorescence, in the second overtone band too); Heat is a shocked gas at a few thousand kelvin, whose infrared lines fall off steeply with v; a Discharge lights the Fulcher band and its atoms’ Balmer lines.' },
      { id: 'temperature', label: 'Temperature', min: 1000, max: 100000, def: 20000, log: true, fmt: (v) => `${v.toFixed(0)} K`,
        hint: 'The electrons’ temperature. In a discharge a hotter gas reaches higher levels, so more of the series sounds and the high lines are louder against Hα: at 3000 K Hα is almost alone, and past 20,000 K little more changes. In a nebula a cooler gas captures more electrons into high levels, which changes the balance of the lines a little (the Balmer decrement). It also sets the atoms’ thermal speeds, which widen every line by its Doppler shift.' },
      { id: 'laserLevel', label: 'Laser level n', min: 2, max: 30, def: 5, step: 1, fmt: (v) => `${v.toFixed(0)}p`, showIf: (P) => P.excitation === 'laser',
        hint: 'The level the laser pumps, np, reached from the ground state by Lyman line n (in helium n¹P, at most 25¹P; in molecular hydrogen B¹Σu⁺ v′ = n − 2, J′ = 1, from X v = 0, J = 0). A low level gives a few bright lines; a high one cascades down through many levels and lights many lines, all of them below the laser’s.' },
    ],
  },
  {
    title: 'Inside the gas',
    params: [
      { id: 'caseB', label: 'Case B (the Lyman lines trapped)', type: 'checkbox', def: false,
        hint: 'A thick gas absorbs its own Lyman lines: every photon from np down to 1s is caught by another atom and re-emitted, until the atom takes another way down, through the Balmer lines and the 2s level. On (Case B, as in most nebulae): the Lyman lines are silent, and Hα stands a little further out of the Balmer lines, which light more slowly. Off (Case A): a thin gas, where every line escapes. In helium the same holds for every line down to the ground state 1¹S.' },
      { id: 'density', label: 'Density', perform: true, min: 100, max: 1e18, def: 1e8, log: true, fmt: (v) => pow10(v, ' cm⁻³'),
        hint: 'How many ions per cubic centimetre surround each atom. Their electric fields split its levels (the Stark effect) by an amount that varies from atom to atom, which broadens every line, most of all the high ones, whose levels are biggest. Past about 10¹⁴ cm⁻³ the top of each series smears into a hiss and its last resolved line moves down (the Inglis–Teller limit); at 10¹⁸ all the others are bands of noise, and only Hα, much of whose light the fields don’t shift, still holds a pitch. The mod wheel moves it.' },
      { id: 'glow', label: 'Time in the glow', min: 5, max: 2000, def: 60, log: true, fmt: ns,
        hint: 'How long an excited atom stays in the glow before it is carried out of it or loses its energy in a collision, on average (in the atom’s own time, before the slow motion). Every level drains at least this fast, so it caps how long the slow levels take to fill and how long the light lasts after the key comes up. A short stay widens every line a little, since its wave is cut short.' },
    ],
  },
  {
    title: 'The spectrometer',
    params: [
      { id: 'window', label: 'Window', type: 'select', perform: true, def: 'visible',
        options: [['visible', 'Visible (380–750 nm, what the eye sees)'], ['ultraviolet', 'Ultraviolet (below 380 nm)'], ['infrared', 'Infrared (above 750 nm)'], ['all', 'Every line']],
        shortLabels: ['Visible', 'UV', 'IR', 'All'],
        hint: 'Which lines reach the ear, by their real wavelength. Visible: the Balmer series the eye sees, Hα’s red to the violet, a chord that rises to about a major sixth. Ultraviolet: the Lyman series, two octaves and a fourth up, and the top of the Balmer series. Infrared: the Paschen, Brackett and Pfund series, from a major third below the note to three and a half octaves below. Every line: all of them, as far as hearing goes. Helium’s lines fall differently: in the visible, D₃’s yellow with violets and reds round it; in the ultraviolet, the singlet series down to the 58.4 nm resonance line; in the infrared, 1083 nm and 2058 nm, the strongest of all.' },
      { id: 'slowmo', label: 'Slow motion', min: 1e6, max: 1e9, def: 5e7, log: true, fmt: (v) => `${pow10(v)} (2p lives ${sig(1.596e-9 * v * 1000)} ms)`,
        hint: 'How much the atoms’ time is stretched. The frequencies are moved down by about 10¹² so that Hα is the key’s note, but time by less: at 5 × 10⁷ the 2p level, which lives 1.6 ns, lives 80 ms. More slow motion: each line is purer and steadier (a line is as wide as its levels decay fast), but the lamp takes longer to light and to fade. Less: a quicker attack, rougher lines. The uncertainty principle, by ear.' },
      { id: 'shutter', label: 'Shutter on release', perform: true, min: 0.05, max: 30, def: 1, log: true, fmt: (v) => (v >= 29.95 ? 'Open' : `T₆₀ ${v < 1 ? v.toFixed(2) : v.toFixed(1)} s`),
        hint: 'Not the atoms’ doing: when the key comes up (or the pedal, for a lamp it held), the spectrometer’s shutter closes over the light, which falls 60 dB in this time on top of the atoms’ own fade. Without it the lamp fades only as its levels empty, the slowest of them as fast as the time in the glow drains them: it is gone in about half a minute at the default slow motion, later with more. All the way up the shutter stays open and you hear that fade.' },
      { id: 'alphaScale', label: 'Fine structure α (the constant)', min: 1, max: 40, def: 1, log: true,
        fmt: (v) => `${v < 9.995 ? v.toFixed(2) : v.toFixed(1)} × real (α = 1/${(ALPHA_INV / v).toFixed(v < 1.0005 ? 3 : 1)})`,
        hint: 'A what-if: a bigger α. Relativity splits each level by its angular momentum j, by α² of its energy: Hα is really seven lines 0.3 cm⁻¹ apart, which on A3 beat about once every three minutes. Turn α up and the splitting grows as its square: at 10 × real Hα’s components on A3 beat about every two seconds, at 40 × they spread over half a semitone. In helium it is the triplets’ J levels that split, by the electrons’ spins and orbits acting on one another (also α²): D₃ is six lines, one of them 1 cm⁻¹ from the rest. Hear it with plenty of slow motion, which keeps each component narrower than the gaps between them. The real α is the one that makes the atom work as it does.' },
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

// Each preset shows one idea.
export const PRESETS = [
  ...under('Hydrogen', [
    { name: 'A hydrogen lamp: the Balmer series', p: {} },
    { name: 'A cool lamp (5,000 K): only the first lines', p: { temperature: 5000 } },
    { name: 'A hot lamp (80,000 K): far up the series', p: { temperature: 80000 } },
    { name: 'The Lyman series: two octaves and a fourth up', p: { window: 'ultraviolet' } },
    { name: 'The infrared: Paschen, Brackett and Pfund', p: { window: 'infrared', excitation: 'recombination', temperature: 10000 } },
    { name: 'Thin gas (Case A): every line, Lyman on top', p: { window: 'all', excitation: 'recombination', temperature: 10000 } },
    { name: 'Thick gas (Case B): the Lyman lines trapped', p: { excitation: 'recombination', temperature: 10000, window: 'all', caseB: true } },
    { name: 'A dense plasma (3 × 10¹⁶ cm⁻³): high lines smear', p: { density: 3e16, temperature: 30000 } },
    { name: 'As dense as a white dwarf’s surface (10¹⁷ cm⁻³)', p: { excitation: 'thermal', temperature: 15000, density: 1e17 } },
  ]),
  ...under('In the sky and the laboratory', [
    { name: 'A nebula: Case B recombination', p: { excitation: 'recombination', temperature: 10000, caseB: true, density: 1000 } },
    { name: 'The Orion Nebula: every line', p: { excitation: 'recombination', temperature: 9000, caseB: true, density: 9000, window: 'all' } },
    { name: 'Lightning: red Hα over a smear of high lines', p: { excitation: 'thermal', temperature: 28000, density: 8e17, slowmo: 1.5e7, shutter: 0.3 } },
    { name: 'Jupiter’s aurora: hydrogen’s ultraviolet', p: { gas: 'molecular', window: 'ultraviolet', atoms: 40, temperature: 100000 } },
    { name: 'A starlit cloud: every line of H₂', p: { gas: 'molecular', excitation: 'recombination', window: 'all', atoms: 0, caseB: true } },
    { name: 'Antihydrogen’s one line (CERN, 2018)', p: { excitation: 'laser', laserLevel: 2, window: 'ultraviolet' } },
  ]),
  ...under('Lifted by a laser', [
    { name: 'Hα alone: one red line', p: { excitation: 'laser', laserLevel: 3 } },
    { name: 'Hα and Hβ alone: a wide fourth, 27 : 20', p: { excitation: 'laser', laserLevel: 4 } },
    { name: 'Laser to 3p: Lyman β and Hα', p: { excitation: 'laser', laserLevel: 3, window: 'all' } },
    { name: 'Laser to 12p: a long cascade', p: { excitation: 'laser', laserLevel: 12, window: 'all' } },
    { name: 'Laser to 30p, infrared: down thirty floors', p: { excitation: 'laser', laserLevel: 30, window: 'infrared' } },
  ]),
  ...under('Voices to play', [
    { name: 'Breath: one red line blurred into wind', p: { excitation: 'laser', laserLevel: 3, density: 1e18, slowmo: 6e6, shutter: 0.3 } },
    { name: 'Shutter open: the lamps fade in their own time', p: { shutter: 30 } },
    { name: 'A soft choir: a cool nebula, its lines blurred', p: { excitation: 'recombination', temperature: 1500, caseB: true, density: 6e15, slowmo: 4e7, shutter: 2.5 } },
    { name: 'A slow pad: helium in heavy slow motion', p: { gas: 'helium', slowmo: 2e8, glow: 100, shutter: 6, temperature: 12000 } },
    { name: 'Gravel: no time to settle on a pitch', p: { slowmo: 1000000, glow: 2000, shutter: 0.1 } },
    { name: 'A glass whistle: one ultraviolet line, play it low', p: { excitation: 'laser', laserLevel: 2, window: 'ultraviolet', slowmo: 8e7, shutter: 0.6 } },
    { name: 'An eerie chord: helium, a laser to 6¹P', p: { gas: 'helium', excitation: 'laser', laserLevel: 6, slowmo: 8e7, shutter: 4 } },
    { name: 'A drifting cluster: H₂ in starlight, slowed down', p: { gas: 'molecular', excitation: 'recombination', caseB: true, window: 'infrared', atoms: 0, slowmo: 5e8, glow: 300, shutter: 5 } },
    { name: 'A slow nebula: a pad that lights line by line', p: { excitation: 'recombination', temperature: 10000, caseB: true, slowmo: 1e8, glow: 200, shutter: 6 } },
  ]),
  ...under('Helium', [
    { name: 'Helium: the yellow D₃ line on the note', p: { gas: 'helium' } },
    { name: 'Helium in a nebula: it weighs the Big Bang’s helium', p: { gas: 'helium', excitation: 'recombination', temperature: 10000, caseB: true, density: 1000 } },
    { name: 'A solar prominence’s helium, 1868', p: { gas: 'helium', excitation: 'recombination', temperature: 8000, caseB: true, density: 1e10, window: 'all' } },
    { name: 'Helium, a hot discharge: the singlets catch up', p: { gas: 'helium', temperature: 80000 } },
    { name: 'Helium’s infrared: 1083 nm and 2058 nm', p: { gas: 'helium', window: 'infrared' } },
    { name: 'Helium’s ultraviolet: 58.4 nm and up', p: { gas: 'helium', window: 'ultraviolet', temperature: 60000 } },
    { name: 'Helium’s fine structure, 12 × the real α', p: { gas: 'helium', alphaScale: 12, slowmo: 3e8 } },
    { name: 'Helium, laser to 3¹P', p: { gas: 'helium', excitation: 'laser', laserLevel: 3, window: 'all' } },
    { name: 'Parhelium: the singlets alone, no yellow line', p: { gas: 'helium', excitation: 'laser', laserLevel: 8, slowmo: 6e7 } },
    { name: 'Orthohelium: the triplets, from a cool discharge', p: { gas: 'helium', temperature: 8000, slowmo: 6e7 } },
  ]),
  ...under('Molecular hydrogen', [
    { name: 'Molecular hydrogen: a starlit cloud’s infrared glow', p: { gas: 'molecular', excitation: 'recombination', caseB: true, window: 'infrared', atoms: 0 } },
    { name: 'Molecular hydrogen: a shock at 2000 K', p: { gas: 'molecular', excitation: 'thermal', temperature: 2000, window: 'infrared', atoms: 0 } },
    { name: 'Molecular hydrogen: the Fulcher band of a hydrogen tube', p: { gas: 'molecular', window: 'visible' } },
    { name: 'Molecular hydrogen: the Lyman and Werner bands', p: { gas: 'molecular', window: 'ultraviolet', atoms: 0 } },
    { name: 'Molecular hydrogen, laser to B v′ = 3', p: { gas: 'molecular', excitation: 'laser', laserLevel: 5, window: 'all' } },
    { name: 'H₂ at 1000 K: the molecule only turns', p: { gas: 'molecular', excitation: 'thermal', temperature: 1000, window: 'infrared', atoms: 0 } },
    { name: 'H₂ at 5000 K: every vibration awake', p: { gas: 'molecular', excitation: 'thermal', temperature: 5000, window: 'infrared', atoms: 0 } },
  ]),
  ...under('Slow motion and α', [
    { name: 'Quick and rough: less slow motion', p: { slowmo: 5e6 } },
    { name: 'Pure and slow: more slow motion', p: { slowmo: 3e8, glow: 30 } },
    { name: 'Fine structure, 12 × the real α', p: { alphaScale: 12, slowmo: 3e8 } },
    { name: 'α at 40 times its value: each line a cluster', p: { alphaScale: 40, slowmo: 3e8 } },
  ]),
];
