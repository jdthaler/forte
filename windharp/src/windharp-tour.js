// windharp-tour.js — the guided tour of the wind harp's physics (shared/tour.js)
import { tour, note, chord } from '../../shared/tour.js';

export const TOUR = tour('windharp', [
  {
    title: 'Strings played by the wind',
    views: ['Vortex street', 'Lock-in map'],
    play: [chord('G3 D4 G4', { dur: 6 })],
    text: `An aeolian harp has no player: wind blowing across a string sheds **vortices** from alternate sides, a von Kármán street, at a frequency the wind and the string set together: a faster wind or a thinner string sheds them faster.

Each key opens a shutter onto its strings. Watch the vortices peel off alternately behind the one that sings as it swings across the wind.`,
  },
  {
    title: 'Lock-in: wake and string agree',
    views: ['Lock-in map', 'Spectrum'],
    play: [note('G5', { dur: 6 })],
    text: `The wake behaves like a self-excited oscillator (a van der Pol oscillator). When its own frequency, Strouhal’s \`f = St U/D\` (the wind’s speed over the string’s diameter, times St ≈ 0.2), comes near one of the string’s harmonics, the string’s motion pulls the shedding into step with it: **lock-in**, the dark bands in the map.

So a wind harp sings a string’s harmonics, not its fundamental: here every key has a string cut so that the steady wind locks it on its **third** harmonic. Its other four are a little thicker and thinner, cut for other winds, and wait. The dots are the wind now, one for each string.`,
  },
  {
    title: 'A rising wind climbs the harmonics',
    views: ['Lock-in map', 'Spectrogram'],
    set: { wind: 3.6 },
    play: [note('G5', { dur: 16 }), { at: 2, set: { wind: 4.8 } }, { at: 4, set: { wind: 6 } }, { at: 6, set: { wind: 6.9 } }, { at: 9, set: { wind: 6 } }, { at: 11.5, set: { wind: 4.8 } }, { at: 14, set: { wind: 3.6 } }],
    text: `One key as the wind rises and falls. A string holds its harmonic for only a few per cent of wind, but where one lets go the next, a little thicker, locks on in its place, and the note goes on. Then it **hops**, from the 3rd harmonic to the 4th and the 5th, and comes down again as the wind falls.

A string already locked drags its wake along and holds on past where it would have locked: that is **hysteresis**, the pale extensions of the bands.`,
  },
  {
    title: 'A gusty evening',
    views: ['Spectrogram', 'Lock-in map'],
    preset: 'A gusty evening: the notes swell and fade',
    play: [chord('C4 G4 E5', { dur: 10 })],
    text: `Real wind gusts. A gust carries the wind past one string’s lock-in band and into the next one’s, so each note **swells and fades** as its strings take over from one another, and in a chord every note does so in its own time.

That unpredictability is the wind harp’s ghostly charm, much loved by the Romantic poets.`,
  },
  {
    title: 'Kircher’s harp',
    views: ['Spectrum', 'Lock-in map'],
    preset: 'Kircher’s harp: one note’s harmonics',
    play: [chord('C4 G4 C5 E5 G5', { dur: 8 })],
    text: `Athanasius Kircher described the aeolian harp in 1650: strings all **tuned to one note**, but of different gauges. In one wind, the thinner strings shed faster and lock onto higher harmonics of the same fundamental.

So the instrument sounds a chord of **harmonics** of one note, which changes as the wind changes. These five keys sound the 2nd to the 6th harmonic of C3.`,
  },
]);
