// whistlers-tour.js — the guided tour of the whistlers' physics (shared/tour.js)
import { tour, note, run } from '../../shared/tour.js';

export const TOUR = tour('whistlers', [
  {
    title: 'Lightning heard from space',
    views: ['The field line', 'Spectrogram'],
    play: [note('C4', { dur: 5 })],
    text: `A lightning stroke is a crack of radio waves at every frequency. Some of it escapes up into the magnetosphere and is guided along a line of the **Earth’s magnetic field** to the other hemisphere, where a radio receiver hears it as a falling **whistle**.

The plasma along the way is dispersive: in the whistler mode, higher frequencies travel faster (up to about four tenths of the gyrofrequency at the equator). So the crack arrives spread out, highest first: a falling tone. Each key is a different field line.`,
  },
  {
    title: 'The nose',
    views: ['Dispersion', 'Spectrogram'],
    play: [note('G4', { dur: 6 })],
    text: `Eckersley’s law says the delay goes as \`D/√f\`: the low frequencies lag most, and the whistle falls. But near the electrons’ **gyrofrequency** the plasma slows the waves again, so above some frequency the delay rises.

The fastest frequency, the **nose**, is the note you play. Above it a short rising branch appears and stops at the duct’s cutoff, half the gyrofrequency at the equator. Owen Storey explained the falling whistle in 1953; the nose was first reported in 1956, from high latitudes.`,
  },
  {
    title: 'Echoes',
    views: ['The field line', 'Spectrogram'],
    preset: 'Echo train: hold the key',
    play: [note('C4', { dur: 8 })],
    text: `At the far end the wave partly reflects off the ionosphere and comes back along the same line, then back again: an **echo train**. Each echo has travelled further through the same dispersive plasma, so it arrives later, slower and fainter.

Watch the packets in the field-line view: the nose ahead, the low frequencies falling behind, turning back at each end.`,
  },
  {
    title: 'The plasmapause',
    views: ['The plasma', 'Spectrogram'],
    play: [run('C4 G4 C5', { step: 1.3, dur: 1.2 }), run('C6 G6 C7 E7 G7 C8', { at: 4, step: 1.3, dur: 1.2 })],
    text: `The dense plasma around the Earth, the **plasmasphere**, ends sharply at the **plasmapause**, some 4 or 5 Earth radii out. Beyond it, in the thin trough, the waves run faster. Inside it, some forty times as many electrons slow them, and the whistlers are long and drawn out.

The field is stronger close in, so higher keys are lines closer to the Earth: this scale climbs through the trough, each whistle quicker than the last, until its last two notes, G7 and C8, cross the plasmapause and take some three times as long to fall. A magnetic storm pushes the plasmapause in.`,
  },
  {
    title: 'Dawn chorus',
    views: ['Spectrogram', 'The field line'],
    preset: 'Dawn chorus',
    play: [note('C4', { dur: 8 }), note('G4', { at: 2, dur: 6 })],
    text: `Not lightning at all: **chorus** is made in space, at the equator of a field line, where energetic electrons swept in from the magnetotail amplify whistler waves into rising chirps. Heard together in the early morning, they sound like birds waking: the dawn chorus.

These waves matter: they accelerate the electrons of the radiation belts and scatter them into the atmosphere as aurora.`,
  },
]);
