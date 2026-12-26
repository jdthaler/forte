// cuore-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is one of CUORE's tellurium dioxide crystals, held at about
// 10 mK under the Gran Sasso and read by a germanium thermistor: its heater fires a pulse of heat
// into the crystal at the key's rate, sped up until the rate is the note, and the thermistor's
// voltage is the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const seconds = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : v < 60 ? `${v.toFixed(2)} s` : `${(v / 60).toFixed(1)} min`);

export const GROUPS = [
  {
    title: 'The heater',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same). A harder key fires a bigger pulse of heat: the pulse energy below times the velocity.' },
      { id: 'energy', label: 'Pulse energy (full velocity)', perform: true, min: 0.05, max: 50, def: 2.528, log: true, fmt: (v) => (v < 1 ? `${(v * 1000).toFixed(0)} keV` : v < 10 ? `${v.toFixed(3)} MeV` : `${v.toFixed(2)} MeV`),
        hint: 'The heat each pulse puts into the crystal at full velocity, as the energy of a particle that would stop in it. The default is 2,528 keV, what the two electrons of a neutrinoless double beta decay of ¹³⁰Te would leave, the line CUORE looks for. A few MeV warm the crystal by tenths of a millikelvin, and the thermistor answers in proportion: more energy is a louder note of the same tone. Tens of MeV on a small, warm crystal warm it so far that the thermistor saturates: the pulses flatten and stretch, and the note grows less than the energy and turns mellower. At a high gain they run off the digitiser’s scale instead, and clip. Aftertouch adds up to as much again.' },
      { id: 'periodA4', label: 'Heater period at A4 (speed-up)', min: 0.05, max: 570, def: 3, log: true, fmt: seconds,
        hint: 'How often A4’s heater fires, in the crystal’s own time: every key fires at its note’s rate in that time × 440 Hz / its note, and the sound is played that much faster. At three seconds the speed-up is 1,320: a pulse that rises in 74 ms and fades in a few tenths of a second takes a quarter of a millisecond, so every key’s note is its pulses through the same filter, the crystal’s: the low keys’ pulses stand apart and buzz, the high keys’ pile up on one another and round off. Shorter periods slow the pulses down, so the filter falls lower and the top of the keyboard fades; longer ones make the note thin and bright. CUORE fires its real heaters every 570 s: there a pulse is far shorter than a sample of the sound, and every note a thin, quiet buzz.' },
    ],
  },
  {
    title: 'The cryostat',
    params: [
      { id: 'tbase', label: 'Heat sink temperature', perform: true, face: 'dial', min: 7, max: 20, def: 10, step: 0.01, fmt: (v) => `${v.toFixed(2)} mK`,
        hint: 'The temperature of the copper the crystals hang from, held by the dilution refrigerator. Colder, the crystal’s heat capacity (∝ T³) is smaller and its heat drains sooner: short, sharp pulses, a thinner and brighter note, and a little quieter, since the bias holds the thermistor’s electrons well above the crystal. Warmer, the pulses linger and the tone darkens at much the same loudness up to about 15 mK, where CUORE took its first data; past that the note fades (to a fifth at 20 mK). The mod wheel warms it to 20 mK.' },
      { id: 'clamp', label: 'Teflon holders', min: 1, max: 100, def: 10, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} nW/K`,
        hint: 'The thermal conductance of the PTFE clips that hold each crystal in its copper frame, and of the frame’s link to the heat sink: the way the heat leaves. Firmer (more conductance) and each pulse drains faster: a shorter pulse, a brighter and quieter note with less pile-up. Looser and the heat lingers: louder and darker.' },
      { id: 'side', label: 'Crystal side', min: 1, max: 10, def: 5, step: 0.1, fmt: (v) => `${v.toFixed(1)} cm`,
        hint: 'The edge of the TeO₂ cube: CUORE’s are 5 cm and 750 g; Cuoricino’s small ones, 3 × 3 × 6 cm, hold as much as a 3.8 cm cube. Its heat capacity grows with its volume (Debye’s T³ law, Θ = 232 K), so a bigger crystal warms less for the same pulse, and is quieter, and holds the heat longer, so its pulses are slower and the note darker.' },
    ],
  },
  {
    title: 'The thermistor',
    params: [
      { id: 'bias', label: 'Bias voltage', perform: true, min: 0.2, max: 30, def: 5, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} V`,
        hint: 'The voltage across the 60 GΩ load resistors and the thermistor in series. The current it drives heats the thermistor’s electrons above the crystal (Joule heating), and as they warm their resistance falls, which pulls the heating back (electrothermal feedback). More bias: hotter electrons and pulses that rise faster, so a brighter note, loudest near 1 V and quieter from there up. On long wires in a cold crystal a strong bias makes every pulse ring.' },
      { id: 't0', label: 'Doping (T₀)', min: 5, max: 9, def: 7.04, step: 0.01, fmt: (v) => `T₀ = ${v.toFixed(2)} K`,
        hint: 'The neutron-transmutation-doped germanium’s characteristic temperature, set by how many neutrons doped it: its resistance is R₀ exp(√(T₀/T) − bV/T^1.5), electrons hopping between impurities, helped on by the voltage V across the chip. CUORE’s chips are fitted with 6.8 to 7.6 K. A higher T₀ is a less doped, more resistive chip; the field across it grows too and takes back what it gains, so the note changes little (4 dB quieter from 5 to 9 K). Cold and on long wires, a lower T₀ lets the pulses ring longer.' },
      { id: 'wire', label: 'Wire capacitance', min: 50, max: 10000, def: 500, log: true, fmt: (v) => `${v.toFixed(0)} pF`,
        hint: 'The capacitance of the long wires from the 10 mK stage out to the front-end boards, which the thermistor’s hundreds of megohms have to charge: it slows the rise of every pulse. CUORE’s have about 500 pF. Longer wires make a darker tone at nearly the same loudness; in a cold crystal under a strong bias they make every pulse ring, in one band on every key.' },
      { id: 'gain', label: 'Amplifier gain', min: 100, max: 100000, def: 5000, log: true, fmt: (v) => `× ${v.toFixed(0)}`,
        hint: 'The front-end amplifier’s gain before the 18-bit digitiser, whose ±10.5 V is the full scale of the sound. An offset keeps the pulses’ average off that scale, as CUORE’s front end adds one. Pulses that would still go past it clip, as they would in the experiment.' },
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
  ...under('Real crystals and runs', [
    { name: 'A CUORE crystal at 10 mK', p: {} },
    { name: 'The real heater: a pulse every 570 s on A4', p: { periodA4: 570, gain: 40000 } },
    { name: 'CUORE’s first data, at 15 mK: dark and round', p: { tbase: 15 } },
    { name: 'As cold as it goes, 7 mK: thin and sharp', p: { tbase: 7, gain: 5600 } },
    { name: '50 MeV in a small, warm crystal: hard keys saturate', p: { energy: 50, side: 1.5, tbase: 20, bias: 15, gain: 380 } },
    { name: 'Cuoricino’s small crystal, 3 × 3 × 6 cm', p: { side: 3.8 } },
    { name: 'Milan’s first crystal, 6 g, 1991: a glassy buzz', p: { side: 1, gain: 540 } },
  ]),
  ...under('Voices to play', [
    { name: 'A choir’s “ah”: cold, on long wires', p: { tbase: 7, wire: 10000, bias: 3.8, t0: 5.5, gain: 6800 } },
    { name: 'A darker “oh” for the left hand', p: { tbase: 7, wire: 10000, bias: 2, t0: 5.4, gain: 9700 } },
    { name: 'Overtone singing: a whistle over any drone', p: { tbase: 7.5, wire: 9300, bias: 5.8, t0: 5.3, gain: 5600 } },
    { name: 'A whistled “ee”: bright enough for a solo', p: { tbase: 7.2, wire: 5000, bias: 10, gain: 9700 } },
    { name: 'Nasal lead: an edge at 4.4 kHz', p: { tbase: 7, wire: 6300, bias: 17.7, t0: 5.3, periodA4: 4, gain: 8700 } },
    { name: 'Vowel bass: big pulses close together', p: { tbase: 7, wire: 6600, bias: 2.8, t0: 5.4, periodA4: 1.4, energy: 4, gain: 3600 } },
    { name: 'Thin reed: a small crystal held tight', p: { side: 2, clamp: 60, wire: 50, gain: 7800 } },
    { name: 'A pulse every 30 s on A4: a bright reed', p: { periodA4: 30, gain: 22000 } },
  ]),
  ...under('Heat in, heat out', [
    { name: 'Long wires: dark', p: { wire: 3000 } },
    { name: 'Firm holders: the heat drains fast, short pulses', p: { clamp: 80 } },
    { name: 'Loose holders: the heat lingers', p: { clamp: 1.5 } },
    { name: 'A pulse every 20 s on A4: a thin, bright buzz', p: { periodA4: 20, tbase: 8, gain: 7500 } },
    { name: 'Piled up: a pulse every 0.5 s on A4', p: { periodA4: 0.5, gain: 2300 } },
    { name: '7.5 mK, long wires: every pulse rings at 1.1 kHz', p: { tbase: 7.5, wire: 9200, bias: 5.5, t0: 5.9, gain: 6300 } },
    { name: '7.5 mK at half the speed-up: it rings at 550 Hz', p: { tbase: 7.5, wire: 9200, bias: 5.5, t0: 5.9, periodA4: 1.5, gain: 4500 } },
  ]),
];
