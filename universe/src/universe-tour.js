// universe-tour.js — the guided tour of the early universe's physics (shared/tour.js)
import { tour, note, chord } from '../../shared/tour.js';

export const TOUR = tour('universe', [
  {
    title: 'Sound in the early universe',
    views: ['The waves', 'The sky'],
    play: [note('C3', { dur: 5 })],
    text: `For its first 380,000 years the universe was a hot **plasma** of photons, electrons and nuclei, so tightly coupled that it carried **sound**. Ripples from the very beginning set it ringing.

Then the plasma cooled enough for atoms to form (**recombination**), the light went free, and it reaches us as the cosmic microwave background, with the sound frozen into its hot and cold spots. Each note here is that history, played in a few seconds.`,
  },
  {
    title: 'Harmonics: the acoustic peaks',
    views: ['The waves', 'Spectrum'],
    play: [note('C3', { dur: 5 })],
    text: `At recombination, waves that had just reached a crest or a trough are frozen at their strongest: the **sound horizon** picks out a fundamental and, very nearly, its harmonics. Those are the peaks of the microwave background’s power spectrum, measured by WMAP and Planck: evenly spaced, each about a quarter of a step low. Here they are put on the whole numbers.

The tone is the waves’ pattern in space, read through fast enough to make the note. The waves’ own swings are far slower: you hear them as each harmonic’s swell and fade.

Watch each wave swing in *The waves*, the short ones faster, until recombination stops them. The sky view settles into spots about a degree across.`,
  },
  {
    title: 'Baryons load the odd harmonics',
    views: ['The waves', 'Spectrum'],
    preset: 'Hardly any baryons: the harmonics fall away',
    play: [note('C3', { dur: 4 }), { at: 4, set: { baryons: 0.06 } }, note('C3', { at: 4.1, dur: 4 })],
    text: `Ordinary matter, the **baryons**, adds weight to the plasma without adding pressure. In a gravitational well the extra weight deepens the compressions and weakens the rarefactions, so the **odd** harmonics (compressions) come out louder than the even ones.

Hardly any baryons: the harmonics fall away one after another. Heavy with baryons: the odd ones stand out above the even. The ratio of the peaks is how we weigh the universe’s baryons.`,
  },
  {
    title: 'Silk damping',
    views: ['Spectrogram', 'The waves'],
    preset: 'A leaky plasma: the light diffuses, the top goes',
    play: [note('C3', { dur: 4 }), { at: 4, set: { helium: 0.245, neutrinos: 3.044, baryons: 0.02237 } }, note('C3', { at: 4.1, dur: 4 })],
    text: `Photons don’t stay put: they random-walk between collisions with electrons, and smooth out waves shorter than the distance they wander. So the upper harmonics **die** (Joseph Silk, 1968).

Here, with much helium and hardly any baryons, the light meets few free electrons: it diffuses further, and the top of the note goes. Our own universe (the second note) sounds brighter.`,
  },
  {
    title: 'Dark matter’s wells',
    views: ['The waves', 'Spectrum'],
    preset: 'Baryons for dark matter: the third harmonic sinks',
    play: [chord('C3 G3', { dur: 4 }), { at: 4, set: { darkMatter: 0.45, baryons: 0.02237 } }, chord('C3 G3', { at: 4.1, dur: 4 })],
    text: `**Dark matter** feels gravity but not the photons’ pressure, so it gathers into potential wells that stay while the plasma oscillates in them. With little dark matter, the universe is dominated by radiation for longer, and its decaying wells drive the lower harmonics harder.

With much dark matter the wells stay, the even harmonics sink, and the tone is hollow: the shape of the spectrum measures the dark matter.`,
  },
]);
