// abracadabra-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is ABRACADABRA in a universe whose dark matter is an axion of
// the key's mass: its frequency in kHz is the note's in Hz. Nothing else is scaled, so the field
// swells and fades, and the SQUID hisses, as they would in the real experiment.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

// 3×10⁻⁷ and the like
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sci = (v, digits = 1) => {
  const [m, e] = v.toExponential(digits).split('e');
  return `${m}×10${e.replace('+', '').replace('-', '⁻').replace(/\d/g, (d) => SUP[d])}`;
};

export const GROUPS = [
  {
    title: 'The axion',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play: how far each key charges its magnet (a MIDI keyboard’s velocity does the same). The axion’s flux follows the field, so a soft note is quieter against the same SQUID noise.' },
      { id: 'coupling', label: 'Coupling to photons (g)', perform: true, min: 1e-12, max: 1e-6, def: 5e-7, log: true, fmt: (v) => `${sci(v)} GeV⁻¹`,
        hint: 'How strongly the axion turns the magnet’s field into a current, g in g a E·B. The flux in the pickup grows as g: at the default the axion stands clear of the SQUID’s noise; turn it down and it sinks into the hiss. CAST and the stars allow at most 6.6×10⁻¹¹ GeV⁻¹; ABRACADABRA-10 cm ruled out down to 3.2×10⁻¹¹ near 3 neV.' },
      { id: 'halo', label: 'Halo speed (v₀)', perform: true, min: 20, max: 3000, def: 220, log: true, fmt: (v) => `${v.toFixed(0)} km/s`,
        hint: 'How fast the dark matter moves through the Galaxy: 220 km/s in the Standard Halo Model. Each speed adds a wave a little sharp of the axion’s mass, by v²/2c², so the line is about a millionth of its frequency wide and the tone swells and fades over about half a million cycles (a little over a second at A4, twenty seconds at A0). A colder halo holds each swell longer; a hotter one, a galaxy cluster’s, blurs the tone into a band of noise, and a sharper one: about a quarter tone sharp at 2000 km/s, over a semitone at 3000. The mod wheel heats it.' },
      { id: 'stream', label: 'Stream', min: 0, max: 0.5, def: 0, step: 0.01, fmt: (v) => (v ? `${(v * 100).toFixed(0)} %` : 'none'),
        hint: 'A share of the dark matter in a cold stream crossing the lab (a galaxy torn apart by ours), only 20 km/s across: a second, steadier line beside the halo’s, which beats against it. O’Hare and Green’s benchmark stream holds 5 %.' },
      { id: 'streamSpeed', label: 'Stream speed', min: 100, max: 800, def: 420, fmt: (v) => `${v.toFixed(0)} km/s`, showIf: (P) => P.stream > 0,
        hint: 'How fast the stream crosses the lab: the faster, the sharper its line. The further that is from the halo’s own typical speed (about 350 km/s with the halo at 220), the faster the two beat.' },
    ],
  },
  {
    title: 'The magnet',
    params: [
      { id: 'field', label: 'Magnetic field', face: 'dial', min: 0.1, max: 10, def: 1, log: true, fmt: (v) => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} T`,
        hint: 'The toroid’s field at its inner radius, 1 T in ABRACADABRA-10 cm. The axion’s flux grows with it; the SQUID’s noise does not.' },
      { id: 'size', label: 'Toroid size', min: 6, max: 300, def: 12, log: true, fmt: (v) => (v < 100 ? `${v.toFixed(v < 20 ? 1 : 0)} cm` : `${(v / 100).toFixed(2)} m`),
        hint: 'The toroid’s diameter and height, 12 cm in ABRACADABRA-10 cm, with the pickup scaled alike: the flux grows as the volume, so a meter-scale toroid hears an axion 580 times fainter.' },
      { id: 'ramp', label: 'Ramp time', min: 0.005, max: 10, def: 0.08, log: true, fmt: (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(1)} s`),
        hint: 'How long a key takes to charge its magnet to full field, and to discharge it when the key comes up: the note’s attack and release. The axion was there all along; the magnet makes it heard.' },
    ],
  },
  {
    title: 'The readout',
    params: [
      { id: 'readout', label: 'Readout', type: 'select', def: 'broadband', options: [['broadband', 'Broadband'], ['resonant', 'Resonant']],
        hint: 'Broadband: the SQUID reads the pickup as it is, at every frequency at once, as ABRACADABRA-10 cm did. Resonant: a capacitor tunes the pickup’s circuit to the key’s axion, and it rings up. An axion lost in the SQUID’s noise comes out of it; notes speak slowly and ring on after the key; and the circuit, at the magnet’s 1.2 K, hums on the same note by itself.' },
      { id: 'q', label: 'Circuit Q', min: 1e4, max: 1e6, def: 1e6, log: true, fmt: (v) => sci(v), showIf: (P) => P.readout === 'resonant',
        hint: 'How sharply the circuit is tuned, and so how slowly it rings up and down. At 10⁶, about as narrow as the axion’s own line, a note at A4 fades by 9 dB in 0.7 s, and one two octaves lower takes four times as long; at 10⁵ a tenth of that. The axion grows with Q and the circuit’s hum does not, so a sharper circuit hears a fainter axion.' },
      { id: 'noise', label: 'SQUID noise', min: 0, max: 10, def: 1, step: 0.01, fmt: (v) => (v ? `${v.toFixed(2)} μΦ₀/√Hz` : 'off'),
        hint: 'The SQUID’s flux noise, about 1 μΦ₀/√Hz in ABRACADABRA-10 cm, heard in a channel around each note while its magnet is charged. It is per Hz, as in the experiment, so a higher note’s wider channel hisses more. The resonant readout’s own hum is far louder.' },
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
    { name: 'ABRACADABRA-10 cm and a strongly coupled axion', p: {} },
    { name: 'At the CAST limit: lost in the SQUID’s noise', p: { coupling: 6.6e-11 } },
    { name: 'A meter-scale toroid at 5 T hears it', p: { coupling: 6.6e-11, size: 100, field: 5 } },
    { name: 'A slow magnet: notes that charge up', p: { ramp: 1.5 } },
    { name: 'A noiseless SQUID: the axion alone', p: { noise: 0 } },
    { name: 'The magnet snapped on: a clean organ', p: { halo: 92, noise: 0, ramp: 0.005 } },
    { name: 'A 3 m toroid finds a hidden axion', p: { coupling: 5e-12, size: 300, field: 4, ramp: 4 } },
    { name: 'Resonant readout: the CAST limit’s axion heard', p: { coupling: 6.6e-11, readout: 'resonant' } },
  ]),
  ...under('Voices to play', [
    { name: 'Glass harmonica: a cold halo, a slow magnet', p: { halo: 90, noise: 0.1, ramp: 0.5 } },
    { name: 'String section: every note swells on its own', p: { halo: 500, noise: 0, ramp: 0.3 } },
    { name: 'Tremolo: two cold lines that beat', p: { halo: 100, stream: 0.5, streamSpeed: 800, noise: 0, ramp: 0.05 } },
    { name: 'Blown bottles: a hot halo', p: { halo: 2600, noise: 0, ramp: 0.06 } },
    { name: 'Film swell: a magnet that takes four seconds', p: { halo: 300, stream: 0.3, noise: 0.2, ramp: 4 } },
    { name: 'Wind that knows the key', p: { halo: 3000, coupling: 1.5e-7, ramp: 1.5 } },
    { name: 'A voice on the short wave', p: { halo: 120, coupling: 1.2e-7, ramp: 0.15 } },
    { name: 'The coldest halo, no hiss: a steady organ stop', p: { halo: 20, noise: 0, ramp: 0.03 } },
    { name: 'A cold halo and a noisy SQUID: a breathy flute', p: { halo: 20, noise: 2.5, ramp: 0.06 } },
    { name: 'Tuned circuits: notes that ring on', p: { halo: 90, noise: 0, ramp: 0.02, readout: 'resonant', q: 6e5 } },
  ]),
  ...under('The dark matter’s wind', [
    { name: 'A cold stream beside a cool halo: slow beats', p: { halo: 60, stream: 0.4, noise: 0.5 } },
    { name: 'The S1 stream: a second line over the swells', p: { stream: 0.1, streamSpeed: 550, noise: 0, ramp: 0.4 } },
    { name: 'A cold halo: long, slow swells', p: { halo: 40 } },
    { name: 'The Large Magellanic Cloud: slow swells', p: { halo: 92, noise: 0, ramp: 0.5 } },
    { name: 'The Coma cluster’s halo: a band of noise', p: { halo: 1430, noise: 0, ramp: 0.25 } },
    { name: '3,000 km/s: the note becomes wind', p: { halo: 3000, noise: 0, ramp: 0.3 } },
    { name: 'A cold stream in a hot halo: a whistle in the wind', p: { halo: 2500, stream: 0.3, streamSpeed: 300, noise: 0 } },
  ]),
];
