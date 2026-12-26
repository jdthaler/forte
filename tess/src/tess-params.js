// tess-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a planet crossing its star, as NASA's Transiting
// Exoplanet Survey Satellite (TESS) sees it: the star's light, dimmed once an orbit, is played
// as sound, sped up so that the planet's year is the key's note.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const ppm = (v) => (v >= 0.01 ? `${(v * 100).toFixed(1)} %` : `${(v * 1e6).toFixed(0)} ppm`);
const days = (v) => (v < 1 ? `${(v * 24).toFixed(1)} hours` : `${v.toFixed(2)} days`);

export const GROUPS = [
  {
    title: 'The star',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same). A harder key is a brighter star: its light, and so its transits, are louder in proportion, and they stand further out of the photon noise, which only grows as the square root of the light. (On the brightest stars, T = 5 or so, the hiss left is mostly the cameras’ own, which grows with the light: there a harder key is little more than louder.)' },
      { id: 'tmag', label: 'TESS magnitude', min: 4, max: 17, def: 9, step: 0.1, fmt: (v) => `T = ${v.toFixed(1)}`,
        hint: 'How bright the star is in TESS’s red band, at full velocity (softer keys are fainter). Each magnitude is 2.5 times less light: TESS collects about 10,000 photons a second from a T = 10 star. Fewer photons, more hiss: the shot noise, the cameras’ read noise and the zodiacal light, over the cameras’ own floor, about 23 ppm in an hour, which only the brightest stars come near.' },
      { id: 'teff', label: 'Temperature', face: 'dial', min: 3000, max: 7000, def: 5772, step: 1, fmt: (v) => `${v.toFixed(0)} K`,
        hint: 'The star’s surface temperature, which sets how its disc darkens toward the rim in TESS’s band (limb darkening): most on an orange star near 4900 K, less on a hotter one, and on a cool red dwarf hardly at all until close to the edge, and then steeply. It rounds the bottom of each dip a little more or less, and is hardly heard.' },
      { id: 'starMass', label: 'Star’s mass', min: 0.08, max: 3, def: 1, log: true, fmt: (v) => `${v < 1 ? v.toFixed(3) : v.toFixed(2)} M☉`,
        hint: 'With the planet’s year (its key), the star’s mass sets the size of the orbit (Kepler’s third law): a heavier star holds the planet further out, where it crosses the disc in a smaller share of its year, so the dips are narrower and the note brighter, with more harmonics.' },
      { id: 'starRadius', label: 'Star’s radius', min: 0.01, max: 3, def: 1, log: true, fmt: (v) => `${v < 0.1 ? v.toFixed(4) : v < 1 ? v.toFixed(3) : v.toFixed(2)} R☉`,
        hint: 'A bigger star is crossed for longer (a wider dip, a mellower note) and dimmed less by the same planet (a quieter note). White dwarfs are about the size of the Earth.' },
    ],
  },
  {
    title: 'The planet',
    params: [
      { id: 'planetRadius', label: 'Planet’s radius', min: 0.3, max: 25, def: 11.21, log: true, fmt: (v) => `${v < 10 ? v.toFixed(2) : v.toFixed(1)} R⊕`,
        hint: 'The planet’s radius, in Earths (Jupiter is 11.2). It blocks a share of the light about its area over the star’s, (Rp/R★)²: a hot Jupiter dims a Sun-like star by 1 %, the Earth by 84 parts in a million. While the planet is much smaller than its star its size hardly changes the tone, only how far the note stands out of the hiss.' },
      { id: 'impact', label: 'Impact parameter', perform: true, min: 0, max: 1.1, def: 0.3, step: 0.001,
        fmt: (v) => (v > 1 ? 'misses the star' : `${(v * 100).toFixed(0)} % of grazing`),
        hint: 'How far from the star’s centre the planet’s path crosses it, as a share of the furthest that still touches (b = 1 + Rp/R★, in stellar radii). Through the middle each dip is deep and flat-bottomed, rounded by the darker rim. Toward the edge it is shallower and shorter, so the note fades and thins to a buzz (a shorter pulse has more harmonics), and grazing it turns into a V, until the planet misses and only the hiss is left. The mod wheel moves it.' },
    ],
  },
  {
    title: 'The light curve',
    params: [
      { id: 'periodA4', label: 'Orbit at A4 (speed-up)', min: 0.05, max: 400, def: 1, log: true, fmt: days,
        hint: 'The year of the planet on A4: every key’s planet goes round in that time × 440 Hz / its note, and the light is played that much faster. Longer years put the planets further out, where they cross in a smaller share of the year: the note is quieter, thinner and brighter. Shorter ones make it round. At one day, a planet with a one-day year plays A4, the speed-up is 38 million, and A0 is a 16-day orbit. A star’s planets in resonance play in tune: periods in the ratio 3 : 2 are a fifth apart.' },
      { id: 'scale', label: 'Full scale', min: 1e-5, max: 1, def: 0.01, log: true, fmt: ppm,
        hint: 'How deep a dip plays at full level, the light curve’s vertical zoom. Zooming in on a small planet brings up its transits and the photon noise together: the zoom cannot change how clearly a planet stands out of the noise.' },
      { id: 'noise', label: 'Photon noise', type: 'checkbox', def: true,
        hint: 'The hiss of counting photons (and the cameras’ read noise and the zodiacal light), at the star’s brightness, while a key is held. Off: the light curve as a noiseless model.' },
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

// Real systems TESS found, with the numbers of their discovery papers (the NASA Exoplanet
// Archive's solutions; see the README): each preset puts the planet's own year on A4.
export const PRESETS = [
  ...under('Planets round other stars', [
    { name: 'A hot Jupiter round a Sun-like star', p: {} },
    { name: 'π Mensae c: TESS’s first planet (on A4)', p: { tmag: 5.1, teff: 6037, starMass: 1.094, starRadius: 1.1, planetRadius: 2.042, impact: 0.58, periodA4: 6.2679, scale: 2.8e-4 } },
    { name: 'LHS 3844 b: a hot rock round an M dwarf (on A4)', p: { tmag: 11.9, teff: 3036, starMass: 0.151, starRadius: 0.189, planetRadius: 1.323, impact: 0.175, periodA4: 0.46293, scale: 6e-3 } },
    { name: 'TOI-700 d: an Earth in the habitable zone (on A4)', p: { tmag: 10.9, teff: 3480, starMass: 0.416, starRadius: 0.42, planetRadius: 1.19, impact: 0.39, periodA4: 37.426, scale: 1e-3 } },
    { name: 'WD 1856+534 b: a giant half hides a white dwarf', p: { tmag: 16.3, teff: 4710, starMass: 0.518, starRadius: 0.0131, planetRadius: 10.4, impact: 0.865, periodA4: 1.40794, scale: 0.1, noise: false } },
    { name: 'TOI-2109 b: a 16-hour year round a hot star', p: { tmag: 9.79, teff: 6540, starMass: 1.453, starRadius: 1.698, planetRadius: 15.1, impact: 0.69, periodA4: 0.672474, scale: 0.005 } },
    { name: 'HD 110067: play A4 D4 G3 C3 G2 D2, its six planets', p: { tmag: 7.66, teff: 5266, starMass: 0.798, starRadius: 0.788, planetRadius: 2.4, impact: 0.29, periodA4: 9.11368, scale: 0.0012, temperament: 'pythagorean' } },
    { name: 'HD 209458 b: the first seen crossing another star', p: { tmag: 7.13, teff: 6065, starMass: 1.119, starRadius: 1.155, planetRadius: 15.23, impact: 0.452, periodA4: 3.52475, scale: 0.009 } },
    { name: 'HIP 65A b: a giant that only grazes its star', p: { tmag: 9.9, teff: 4590, starMass: 0.781, starRadius: 0.7242, planetRadius: 22.75, impact: 0.908, periodA4: 0.98097, scale: 0.007 } },
    { name: 'TOI-6894 b: a giant hides a sixth of its star', p: { tmag: 14.9, teff: 3007, starMass: 0.207, starRadius: 0.2276, planetRadius: 9.58, impact: 0.128, periodA4: 3.37077, scale: 0.12 } },
    { name: 'TOI-5205 b: hides 7 % of a red dwarf (on A4)', p: { tmag: 13.61, teff: 3430, starMass: 0.392, starRadius: 0.394, planetRadius: 11.6, impact: 0.317, periodA4: 1.63076, scale: 0.06 } },
    { name: 'TOI-2180 b: a year of 261 days, a thin buzz', p: { tmag: 8.57, teff: 5695, starMass: 1.111, starRadius: 1.636, planetRadius: 11.32, impact: 0.1, periodA4: 260.79, scale: 0.001 } },
    { name: 'KOI-1843.03: a year of 4.2 hours, a soft tone', p: { teff: 3584, starMass: 0.46, starRadius: 0.45, planetRadius: 0.61, impact: 0.1, periodA4: 0.17689, scale: 0.0002, noise: false } },
  ]),
  ...under('Voices to play', [
    { name: 'Flute: a giant skims a red dwarf', p: { starMass: 0.08, starRadius: 0.3, planetRadius: 14, teff: 3000, impact: 0.4, periodA4: 0.05, scale: 0.25, noise: false } },
    { name: 'Round bass: a bloated star, a close giant', p: { starMass: 0.1, starRadius: 0.6, planetRadius: 25, teff: 3000, impact: 0.1, periodA4: 0.12, scale: 0.2, noise: false } },
    { name: 'Breathy recorder: a fainter star', p: { tmag: 11.5, starMass: 0.08, starRadius: 0.4, planetRadius: 12, teff: 3000, periodA4: 0.06, scale: 0.12 } },
    { name: 'Total eclipse: a synth’s pulse wave', p: { starMass: 0.08, starRadius: 0.04, planetRadius: 25, teff: 7000, impact: 0, periodA4: 0.05, scale: 1, noise: false } },
    { name: 'A swollen star, skimmed: soft, round tones', p: { starRadius: 3, planetRadius: 25, teff: 4500, tmag: 6, impact: 0, scale: 0.008 } },
    { name: 'A faint swollen star: a breathy flute', p: { starRadius: 3, planetRadius: 25, tmag: 12, impact: 0, scale: 0.008 } },
    { name: 'A planet wider than its star: a near-square wave', p: { starMass: 0.08, starRadius: 0.0131, planetRadius: 25, impact: 0, periodA4: 0.05, tmag: 6, scale: 0.9, teff: 7000 } },
  ]),
  ...under('The light curve', [
    { name: 'A noiseless light curve', p: { noise: false } },
    { name: 'A faint star (magnitude 13): dips in the hiss', p: { tmag: 13 } },
    { name: 'Grazing: short V-shaped dips', p: { impact: 0.97, scale: 0.0004, noise: false } },
    { name: 'The Earth and the Sun, noiseless (a year on A4)', p: { planetRadius: 1, impact: 0, periodA4: 365.256, scale: 3e-5, noise: false } },
  ]),
];
