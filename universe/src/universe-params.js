// universe-params.js — the knobs. Every key is a universe: its ingredients are Planck's, and its
// sound horizon at recombination is scaled so the acoustic peaks are the note's harmonics. The
// cosmological knobs are the ones the peaks measure; the note's are the clock that plays the first
// 380,000 years and how the light is heard.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const secs = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);

export const GROUPS = [
  {
    title: 'The universe',
    params: [
      { id: 'baryons', label: 'Baryon density (Ω_b h²)', perform: true, min: 0.001, max: 0.1, def: 0.02237, log: true, fmt: (v) => v.toFixed(4),
        hint: 'How much ordinary matter there is (Planck measures 0.0224). Baryons load the photons with mass but no pressure, so the fluid falls deeper into gravity’s wells than it climbs out of them: the compressions, the odd harmonics, ring louder than the rarefactions, the even ones. They also bring more electrons to scatter off, so the light diffuses less and the upper harmonics last longer.' },
      { id: 'darkMatter', label: 'Dark matter density (Ω_c h²)', perform: true, min: 0.02, max: 0.6, def: 0.12, log: true, fmt: (v) => v.toFixed(3),
        hint: 'How much cold dark matter there is (Planck: 0.120). It decides when matter overtook radiation. A wave that starts to oscillate while radiation rules is driven: its potential well decays just as the fluid falls in, so it rebounds harder. Less of it, later equality: the first four harmonics are louder, the second most. More: the waves fall into wells that stay, the even harmonics sink, and the tone turns hollow.' },
      { id: 'neutrinos', label: 'Neutrino species (N_eff)', min: 0, max: 8, def: 3.044, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'The radiation besides the photons, counted in neutrino species (3.044 in the Standard Model). More of it delays equality, which drives the first two harmonics a little harder. The others weaken: the neutrinos stream freely through the waves instead of riding them, and the light diffuses further beside the shorter distance sound travels. More of them: a slightly darker note.' },
      { id: 'helium', label: 'Helium fraction (Y_p)', min: 0, max: 0.5, def: 0.245, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} %`,
        hint: 'The share of the baryons’ mass in helium from the first three minutes (about 24.5 %). Helium holds on to its electrons long before hydrogen does, so more helium leaves fewer free electrons to tie the photons to the fluid: the light diffuses further and the upper harmonics fade sooner.' },
      { id: 'tilt', label: 'Spectral tilt (n_s)', perform: true, min: 0.7, max: 1.3, def: 0.9649, step: 0.0001, fmt: (v) => v.toFixed(4),
        hint: 'The spectrum of the ripples inflation left. At 1 every octave of wavelengths is as strong (Harrison and Zel’dovich’s scale invariance); Planck measures 0.965, the short waves a little weaker, so the upper harmonics are a little quieter. Above 1 they are brighter. The mod wheel tilts it.' },
    ],
  },
  {
    title: 'The note',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How strong the ripples are, for the computer keys (a MIDI keyboard’s velocity does the same). The waves are linear, so it sets only how loud the note is.' },
      { id: 'recombination', label: 'Time to recombination', perform: true, min: 0.1, max: 20, def: 1.5, log: true, fmt: secs,
        hint: 'How long the universe’s first 380,000 years take in the note. The clock runs in conformal time, the time light needs to cross a given distance: the key starts it at the beginning, and at recombination the light goes free. On the way, each harmonic’s wave swells and fades as it oscillates, the upper ones faster, and dies away as the photons diffuse.' },
      { id: 'release', label: 'Free streaming on release', min: 0.05, max: 5, def: 0.5, log: true, fmt: secs,
        hint: 'Letting go of the key sets the light free (if recombination hasn’t yet): the photons stream away, and what reaches any one place comes from further and further off, crests and troughs together, so it averages out, the upper harmonics first. After this long the note has about a third of its strength (a tenth inside the plasma); after six times as long it is gone.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'listener', label: 'Listen to', type: 'select', def: 'sky',
        options: [['sky', 'The sky (the CMB)'], ['plasma', 'Inside the plasma']], shortLabels: ['The sky', 'The plasma'],
        hint: 'The sky: the temperature of each wave’s light as it reaches us, its climb out of the gravitational well included (the Sachs–Wolfe effect), so the note holds the pattern recombination leaves, as the microwave background does. Inside the plasma: the temperature where the wave is. Once the light is free the waves run out and leave a low, dark hum, light made a little hotter by its fall into gravity’s wells; the note ends by itself about three times as long after recombination as it took to reach it.' },
      { id: 'doppler', label: 'Doppler shift', type: 'checkbox', def: true, showIf: (P) => P.listener === 'sky',
        hint: 'The light of a fluid moving toward us is bluer, away redder. The fluid moves fastest a quarter cycle after it is most compressed, so the Doppler shift fills in each harmonic as its compression passes zero.' },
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
  ...under('Our universe and others', [
    { name: 'Our universe (Planck 2018)', p: {} },
    { name: 'Our universe’s finished sky, at once', p: { recombination: 0.1 } },
    { name: 'Before dark matter: a universe of 1970', p: { baryons: 0.1, darkMatter: 0.02, tilt: 1, recombination: 4 } },
    { name: 'Hardly any matter: light rings by itself', p: { baryons: 0.001, darkMatter: 0.02, neutrinos: 8, tilt: 1 } },
    { name: 'Ordinary matter nearly alone', p: { darkMatter: 0.02, baryons: 0.1, recombination: 1 } },
  ]),
  ...under('Voices to play', [
    { name: 'Pizzicato: recombination in a fifth of a second', p: { listener: 'plasma', recombination: 0.2, release: 0.1, tilt: 1.25, helium: 0 } },
    { name: 'Soft mallets: half a second inside the plasma', p: { listener: 'plasma', recombination: 0.5, release: 0.3, tilt: 0.7, baryons: 0.05, neutrinos: 8 } },
    { name: 'A hollow reed: heavy baryons, no Doppler shift', p: { baryons: 0.1, darkMatter: 0.5, doppler: false, tilt: 1.2, recombination: 0.25, release: 0.08 } },
    { name: 'Bright brass: a blue tilt, quick to swell', p: { tilt: 1.3, helium: 0, baryons: 0.03, darkMatter: 0.03, recombination: 0.6, release: 0.15 } },
    { name: 'A soft flute: a red tilt, no Doppler shift', p: { doppler: false, tilt: 0.7, helium: 0.5, baryons: 0.06, recombination: 0.3, release: 0.2 } },
    { name: 'A pad that blooms: six seconds, a long goodbye', p: { recombination: 6, release: 2.5, tilt: 0.75, baryons: 0.05, darkMatter: 0.05 } },
    { name: 'Let go and it echoes away for half a minute', p: { recombination: 0.8, release: 5 } },
    { name: 'Pad: three seconds to form, four to leave', p: { recombination: 3, release: 4, baryons: 0.004, tilt: 0.8 } },
  ]),
  ...under('One ingredient at a time', [
    { name: 'Hardly any baryons: the harmonics fall away', p: { baryons: 0.001, recombination: 0.1 } },
    { name: 'Heavy with baryons: the odd harmonics stand out', p: { baryons: 0.1, recombination: 0.1 } },
    { name: 'Baryons for dark matter: the third harmonic sinks', p: { darkMatter: 0.02, baryons: 0.1, recombination: 0.1 } },
    { name: 'Much dark matter: wells that stay, a hollow tone', p: { darkMatter: 0.6, recombination: 0.1 } },
    { name: 'A leaky plasma: the light diffuses, the top goes', p: { helium: 0.5, neutrinos: 8, baryons: 0.001 } },
    { name: 'All that blurs: helium, neutrinos, red ripples', p: { recombination: 0.1, helium: 0.5, tilt: 0.7, neutrinos: 8 } },
    { name: 'All that sharpens: no helium, blue ripples', p: { recombination: 0.1, helium: 0, tilt: 1.3, neutrinos: 0 } },
    { name: 'Hollow sky: deep wells, no neutrinos', p: { recombination: 0.1, darkMatter: 0.6, neutrinos: 0, baryons: 0.03 } },
  ]),
  ...under('Inside the plasma', [
    { name: 'Inside the plasma: the light streams away', p: { listener: 'plasma' } },
    { name: 'Light set free in half a second: a pluck', p: { listener: 'plasma', recombination: 0.5 } },
    { name: 'Light set free at once: a short mallet', p: { listener: 'plasma', recombination: 0.12, baryons: 0.1, helium: 0, tilt: 1.2 } },
    { name: 'Twenty seconds inside the plasma', p: { recombination: 20, listener: 'plasma' } },
  ]),
  ...under('Physics to hear', [
    { name: 'Without the Doppler shift', p: { doppler: false } },
    { name: 'A slow universe: ten seconds to recombination', p: { recombination: 10 } },
    { name: 'Twenty seconds of sweeping harmonics', p: { recombination: 20, release: 5, tilt: 1.25, helium: 0 } },
  ]),
];
