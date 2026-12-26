// nmr-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a tube of a liquid in an NMR magnet: a pulse tips its
// protons' spins over, and the receiver hears them precess, mixed down against the 0 ppm
// reference (TMS) as every spectrometer does, so each chemical group's line sounds at its shift
// times the magnet's Larmor frequency. The key sets the magnet: its field puts the sample's lowest
// line on the note. Nothing is slowed down: the notes fade, echo and beat when the spins would.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const sec = (v) => (v < 0.1 ? `${(v * 1000).toFixed(0)} ms` : v < 10 ? `${v.toFixed(2)} s` : `${v.toFixed(1)} s`);

export const GROUPS = [
  {
    title: 'The sample',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play: the tip angle of the pulse that starts each note (a MIDI keyboard’s velocity does the same).' },
      { id: 'sample', label: 'Sample', perform: true, face: 'selector', shortLabels: ['EtOH', 'EtOH fast', 'Water', 'EtOAc', 'iPrOH'], type: 'select', def: 'ethanol',
        options: [
          ['ethanol', 'Ethanol in DMSO (its OH coupled)'],
          ['ethanolFast', 'Ethanol in chloroform (its OH exchanging)'],
          ['water', 'Water (HDO in D₂O)'],
          ['ethylAcetate', 'Ethyl acetate in chloroform'],
          ['propanol', '2-Propanol in chloroform'],
        ],
        hint: 'The liquid in every tube: its protons, their chemical shifts and the J couplings between them (Gottlieb, Kotlyar and Nudelman 1997). Each chemical group sounds at its own shift, so a molecule is a chord: ethanol’s CH₃, CH₂ and OH lines stand 1 : 3.25 : 4.37 apart in DMSO. Couplings split each line into a multiplet a few hertz wide, which beats: a CH₃ triplet throbs at 7 Hz. In DMSO ethanol’s OH keeps its proton long enough to couple to the CH₂ (5 Hz); in chloroform it trades it with its neighbours so fast that the coupling averages away.' },
    ],
  },
  {
    title: 'The magnet',
    params: [
      { id: 'tunes', label: 'The key sets', face: 'selector', shortLabels: ['Magnet', 'Receiver'], type: 'select', def: 'magnet',
        options: [['magnet', 'The magnet (each key its own)'], ['receiver', 'The receiver (one magnet for all)']],
        hint: 'How a key puts the sample’s lowest line on its note. The magnet: each key has a field of its own, so every line keeps its ratio to the note and the molecule is the same chord on every key. The receiver: every key shares one magnet, as in a real laboratory, and the key tunes the reference its signal is mixed down against. The lines then stand the same number of hertz above every note: a wide chord in the bass, a tight cluster in the treble.' },
      { id: 'magnet', label: 'Magnet', min: 20, max: 1000, def: 60, log: true, showIf: (P) => P.tunes === 'receiver',
        fmt: (v) => `${v < 100 ? v.toFixed(1) : v.toFixed(0)} MHz`,
        hint: 'The one magnet’s strength, named as chemists name it, by the frequency its protons precess at: 60 MHz is 1.4 T, a bench-top spectrometer; 400 MHz, 9.4 T, a laboratory’s; 1000 MHz, 23.5 T, among the strongest built. The lines’ spacing in hertz grows with it, so a weak magnet closes a molecule’s chord up around the note and a strong one spreads it out. The couplings stay a few hertz wide whatever the field.' },
      { id: 'shim', label: 'Field inhomogeneity (shim)', perform: true, min: 0.2, max: 2000, def: 5, log: true,
        fmt: (v) => (v < 10 ? `${v.toFixed(1)} ppb` : v < 1000 ? `${v.toFixed(0)} ppb` : `${(v / 1000).toFixed(2)} ppm`),
        hint: 'How far the field varies across the sample, in parts per billion of it: the width of every line. Spins in a slightly stronger field precess slightly faster, so they drift out of step and the note fades, in about 1/(π × width): a well-shimmed magnet (1 ppb) rings for a second, a bad one (500 ppb) for milliseconds. The width is a share of the field, so higher keys, in stronger magnets, fade faster. A π pulse (the pedal) brings this dephasing back as an echo. The mod wheel spoils the shim.' },
      { id: 'profile', label: 'Field profile', face: 'selector', shortLabels: ['Lorentz', 'Gauss', 'Gradient'], type: 'select', def: 'lorentz',
        options: [['lorentz', 'Lorentzian (a shimmed magnet)'], ['gauss', 'Gaussian'], ['gradient', 'A linear gradient along the tube']],
        hint: 'How the field is spread over the sample, which shapes how a note fades and its echo swells. Lorentzian: an exponential fade, the classic line shape. Gaussian: a fade that starts slowly and then falls fast. A linear gradient, as an imaging magnet applies, spreads the spins evenly over a band of frequencies, so the fade is a sinc: it dies, comes back weaker, dies again.' },
    ],
  },
  {
    title: 'Relaxation',
    params: [
      { id: 't2', label: 'T₂ (spin–spin)', min: 0.05, max: 20, def: 1, log: true, fmt: sec,
        hint: 'The time over which the spins truly lose their phase, by tumbling molecules’ fields: what no echo can bring back. Every echo is at most e^(−t/T₂) of the first note. Small molecules in a thin liquid have T₂ of a second or more; a viscous or paramagnetic one, milliseconds. It cannot exceed 2 T₁.' },
      { id: 't1', label: 'T₁ (spin–lattice)', min: 0.05, max: 30, def: 1.5, log: true, fmt: sec,
        hint: 'How long the spins take to line up with the field again after a pulse has tipped them over. Strike a key again too soon and there is little left to tip: the note comes back quieter (it saturates), until T₁ has passed. Softer notes tip the spins less and leave more for the next. A π pulse turns the spins upside down, and a key struck then sounds inverted until they recover.' },
    ],
  },
  {
    title: 'Pulses',
    params: [
      { id: 'flip', label: 'Pulse angle at full velocity', min: 10, max: 180, def: 90, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'How far a key’s pulse tips the spins when struck hardest (the computer keys, with Velocity at 1); softer keys tip them less. The note’s loudness goes as the sine of the angle, so 90° is loudest, and 180° turns the spins upside down and gives no signal at all; what the pulse leaves along the field (its cosine) is what the next strike of the key can use.' },
      { id: 'train', label: 'Echo train (CPMG)', perform: true, strip: true, type: 'checkbox', def: false,
        hint: 'Off: the pedal fires one π pulse when it goes down, and every sounding note comes back as an echo, as Hahn found in 1950. On: while the pedal is held a π pulse fires every echo time (Carr and Purcell 1954, with Meiboom and Gill’s phase): the notes pulse back again and again. Water’s echoes weaken only by T₂ and, in a poor magnet, diffusion. In a molecule with couplings each echo also has its own colour, since a π pulse does not undo the couplings’ beat: ethanol’s three notes come back each at its own strength, and now and then hardly at all.' },
      { id: 'spacing', label: 'Echo time (pulse spacing)', perform: true, min: 0.02, max: 2, def: 0.3, log: true, fmt: sec, showIf: (P) => P.train,
        hint: 'The time between the π pulses while the pedal is held, and so how often the notes swell back: 0.3 s is about three times a second, 0.08 s a tremolo, and 0.02 s a buzz at 50 Hz, since the receiver shuts for every pulse. Shorter spacing refocuses the spins before diffusion carries them to a different field, so the train lasts longer in a bad magnet; each note’s echoes fall halfway between its pulses when they are spaced twice as far as the first pulse came after the note.' },
    ],
  },
  {
    title: 'The receiver',
    params: [
      { id: 'acquire', label: 'Receiver open', face: 'selector', shortLabels: ['Key held', 'Until gone'], type: 'select', def: 'held',
        options: [['held', 'While the key is held'], ['ring', 'Until the signal has gone']],
        hint: 'While the key is held: each key’s receiver listens to its sample until the key comes up, like a key on an organ; hold it and press the pedal for an echo. Until the signal has gone: the receiver stays open after the key comes up, so every note rings out and still answers the pedal.' },
      { id: 'channels', label: 'Receiver channels', face: 'selector', shortLabels: ['Quadrature', 'Real'], type: 'select', def: 'quadrature',
        options: [['quadrature', 'Quadrature: real left, imaginary right'], ['real', 'The real channel alone, in both ears']],
        hint: 'A spectrometer mixes the signal down twice, with references 90° apart, to tell lines above the reference from lines below it. Quadrature puts those two channels in the two ears: each line arrives a quarter of its period later on the right. The real channel alone is mono.' },
      { id: 'noise', label: 'Receiver noise', min: -100, max: -20, def: -70, step: 1, fmt: (v) => (v <= -100 ? 'off' : `${v.toFixed(0)} dB`),
        hint: 'The thermal noise of the probe’s coil and preamplifier, while a key’s receiver is open, relative to a full note: its hiss is what a weak sample’s echoes sink into.' },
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
  ...under('Molecules as chords', [
    { name: 'Ethanol: a chord of three groups', p: {} },
    { name: 'Water: one line', p: { sample: 'water' } },
    { name: 'Ethanol with its OH exchanging', p: { sample: 'ethanolFast' } },
    { name: 'Ethyl acetate: a triplet, a singlet and a quartet', p: { sample: 'ethylAcetate' } },
    { name: '2-Propanol: a doublet and a septet', p: { sample: 'propanol' } },
  ]),
  ...under('Voices to play', [
    { name: 'Sine keys: water in a fair magnet', p: { sample: 'water', shim: 4, t2: 1.5, noise: -90, profile: 'gauss', flip: 40 } },
    { name: 'Mallet chords: ethyl acetate, struck', p: { sample: 'ethylAcetate', shim: 40, profile: 'gauss', t2: 3, t1: 1, acquire: 'ring', noise: -90 } },
    { name: 'Plucked ethanol: rings on by itself', p: { sample: 'ethanolFast', shim: 12, t2: 1.2, t1: 1.2, acquire: 'ring', noise: -90 } },
    { name: 'Throbbing bass: propanol’s doublet', p: { sample: 'propanol', shim: 0.5, t2: 6, t1: 6, noise: -90, flip: 45 } },
    { name: 'Endless drone: a perfect magnet', p: { sample: 'ethylAcetate', shim: 0.2, t2: 20, t1: 20, acquire: 'ring', noise: -90, flip: 45 } },
    { name: 'Ethyl acetate chimes', p: { sample: 'ethylAcetate', shim: 0.5, t2: 1.5, acquire: 'ring' } },
    { name: 'Ethanol on a marimba', p: { sample: 'ethanolFast', shim: 0.5, t2: 0.2, t1: 0.4, acquire: 'ring' } },
    { name: 'Flutter: a chord chopped by the pedal', p: { sample: 'ethylAcetate', train: true, spacing: 0.125, shim: 50, t2: 6, t1: 6, acquire: 'ring', noise: -90 } },
  ]),
  ...under('Echoes: use the pedal', [
    { name: 'Hahn’s echo: hold a key, press the pedal', p: { sample: 'water', shim: 20, t2: 3, t1: 3 } },
    { name: 'Echo train: hold the pedal', p: { train: true, shim: 20, t2: 3, t1: 3 } },
    { name: 'Tape echo: play, then hold the pedal', p: { sample: 'water', train: true, spacing: 0.25, shim: 150, profile: 'gauss', t2: 4, t1: 4, acquire: 'ring', noise: -90, flip: 45 } },
    { name: 'Spin memory: play a run, press the pedal', p: { sample: 'water', shim: 200, profile: 'gauss', t2: 8, t1: 8, acquire: 'ring' } },
    { name: 'Twelve pulses a second: the pedal is a tremolo', p: { sample: 'ethylAcetate', shim: 60, t2: 3, t1: 3, train: true, spacing: 0.08 } },
    { name: 'Diffusion steals late echoes', p: { sample: 'water', profile: 'gradient', shim: 1500, t2: 3, t1: 3, acquire: 'ring' } },
  ]),
  ...under('Famous experiments and living tissue', [
    { name: 'Ethanol as first seen, 1951: three blurred lines', p: { shim: 60, profile: 'gauss' } },
    { name: 'Carr and Purcell’s water, 1954: hold the pedal', p: { sample: 'water', train: true, shim: 100, profile: 'gradient', t2: 2, t1: 2.3 } },
    { name: 'Blood at 3 tesla: one line, a slow fade', p: { sample: 'water', t2: 0.275, t1: 1.932 } },
    { name: 'White matter at 3 tesla: a short, dry note', p: { sample: 'water', t2: 0.069, t1: 1.084 } },
  ]),
  ...under('Magnets, good and bad', [
    { name: 'One 60 MHz magnet: the keys tune the receiver', p: { tunes: 'receiver', magnet: 60 } },
    { name: 'One 400 MHz magnet: ethanol spread wide', p: { tunes: 'receiver', magnet: 400, shim: 2 } },
    { name: 'Perfect shim: the couplings beat', p: { shim: 0.3, t2: 4, t1: 5, acquire: 'ring' } },
    { name: '2-Propanol in a perfect magnet: it beats', p: { sample: 'propanol', shim: 0.2, t2: 12, t1: 12, flip: 60 } },
    { name: 'A gradient: the note dies and comes back', p: { sample: 'water', profile: 'gradient', shim: 40, t2: 8, t1: 8, flip: 45 } },
    { name: 'Viscous: short T₂', p: { t2: 0.08, t1: 0.3 } },
    { name: 'Noisy probe: dilute sample', p: { noise: -32, shim: 20, t2: 3 } },
  ]),
  ...under('Pulses and memory', [
    { name: 'Upside down: play hard and it vanishes', p: { sample: 'ethanolFast', flip: 180, shim: 3, t2: 3, t1: 0.4 } },
    { name: 'Small tip angles: repeat notes freely', p: { flip: 30, t1: 3, t2: 0.5, shim: 2, sample: 'ethanolFast', acquire: 'ring', noise: -90 } },
    { name: 'Saturated: repeated notes fade away', p: { flip: 90, t1: 10, t2: 2 } },
  ]),
];
