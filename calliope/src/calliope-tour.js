// calliope-tour.js — the guided tour of the steam calliope's physics (shared/tour.js)
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('calliope', [
  {
    title: 'Whistles on steam',
    views: ['Steam', 'Whistle'],
    play: [run('C5 E5 G5 C6 G5 E5 C5', { step: 0.4, dur: 0.38 }), chord('C4 E4 G4 C5', { at: 3, dur: 2.5 })],
    text: `Joshua Stoddard patented the steam calliope in 1855: a row of steam whistles, each opened by a valve under a key. The Delta Queen’s, built by Thomas J. Nichol in 1923 for a showboat, has **32 whistles** of rolled copper, the lowest about six inches across. Here they run from c¹ to g³ and blow at **40 psi**.

Each whistle is a thin sheet of steam from a slit round a cup, striking the lip of a **bell stopped at the top**: a flue pipe, like an organ’s, but blown with steam and open all round.`,
  },
  {
    title: 'Cold bells sound flat',
    views: ['Whistle', 'Spectrogram'],
    preset: 'Just steamed up: cold whistles',
    play: [note('C5', { dur: 6 }), run('C5 D5 E5 F5 G5', { at: 6.5, step: 0.5, dur: 0.48 })],
    text: `A bell’s pitch is set by the **speed of sound in the gas inside it**. Steam is lighter than air, so a hot whistle, about half full of it, sounds **20 % higher** than the same whistle blown with air (Barry and Ommundsen’s measurements).

A cold bell condenses the steam on its wall, so it fills with air and sounds about **three semitones flat**. As the steam heats its copper the bell holds more of it, and the note climbs to pitch over about ten seconds. The notes after it start flat again: their bells are still cold.`,
  },
  {
    title: 'A chord draws the boiler down',
    views: ['Pressures', 'Steam'],
    preset: 'Straight from a small boiler: chords sag',
    play: [note('C5', { dur: 1.5 }), chord('C4 E4 G4 C5', { at: 1.6, dur: 4.5 }), note('C5', { at: 6.4, dur: 2 })],
    text: `A whistle in the bass draws more than a quarter of a kilogram of steam a second. On a small boiler whose fire makes less than a chord draws, the pressure **runs down** while the chord holds: the water stores steam, flashing as its pressure falls, but not enough.

The whistles soften and flatten with it, and the last note is still weak while the fire builds the pressure back.`,
  },
  {
    title: 'The pressure pedal',
    views: ['Pressures', 'Whistle'],
    play: [chord('C5 E5 G5', { dur: 5 }), { at: 1.5, set: { raise: 1 } }, { at: 3.5, set: { raise: 0 } }],
    text: `The reducing valve holds the whistles at 40 psi, below the boiler’s 100. A pedal (the mod wheel, or pressing into the keys) opens it towards the boiler’s pressure: the jets go faster, the whistles **louder and a little sharper**.

The Delta Queen’s calliope had such a pedal once.`,
  },
  {
    title: 'Slow valves and quilling',
    views: ['Whistle', 'Spectrogram'],
    preset: 'Slow valves: every note slides up',
    play: [run('G4 C5 E5 G5', { step: 0.7, dur: 0.6 }), { at: 3, set: { open: 6, close: 8, travel: 0.25 } }, run('G4 C5 E5 G5', { at: 3.1, step: 0.7, dur: 0.6 })],
    text: `A valve lifted slowly lets the steam **swell in**: the jet starts slow, so the whistle speaks low and soft and slides up as the pressure under its slit rises, and droops again as the valve closes.

Then quick valves opened only a quarter of the way: the valve throttles the steam before the slit, and every note is **softer and flatter**, as an engineer quills a locomotive’s whistle.`,
  },
  {
    title: 'Heard across the river',
    views: ['Spectrum', 'Spectrogram'],
    preset: 'Across the river, a mile off',
    play: [run('C5 E5 G5 C6 G5 E5 C5', { step: 0.4, dur: 0.38 }), chord('C4 E4 G4 C5', { at: 3, dur: 2.5 })],
    text: `A calliope is heard for miles. On the way the air **absorbs the high harmonics** first (ISO 9613-1: molecular relaxation of oxygen and nitrogen, set by the temperature and the humidity), and the river’s surface reflects a second copy of the sound, which cancels it at some frequencies.

The loss to spreading is made up here, so what you hear is the change of tone.`,
  },
]);
