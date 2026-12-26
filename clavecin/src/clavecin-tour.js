// clavecin-tour.js — the guided tour of the Clavecin électrique's physics (shared/tour.js)
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('clavecin', [
  {
    title: 'Bells rung by electricity',
    views: ['Bells', 'Pair'],
    play: [run('C6 D6 E6 F6 G6', { step: 0.7, dur: 0.65 }), chord('C6 E6 G6', { at: 4, dur: 3 })],
    text: `In 1759 the Jesuit Jean-Baptiste Delaborde built a keyboard played by electricity, and described it two years later in *Le clavessin électrique*. An iron rod, hung on silk and charged from a turning glass globe, carries **two bells for every note**. One hangs from the rod on a brass wire and is always charged; the other hangs on silk, its own wire running down to a small iron lever that rests on a second charged rod.

A key lifts the lever onto a rod that goes to earth. Between the two bells hangs a clapper on a silk thread, and it now shuttles between them as long as the key is held: here about **eleven strokes a second**, which Delaborde heard as a *son ondulé*, like the organ’s tremulant.`,
  },
  {
    title: 'How the clapper shuttles',
    views: ['Pair', 'Charge'],
    play: [note('C6', { dur: 5 })],
    text: `Touching the charged bell, the brass ball takes a charge of its sign, **q = (π²/6)·4πε₀r²E**, the charge a sphere takes from a flat electrode in a field E. The field drives it across to the earthed bell, where it gives that charge up and takes the opposite one, and is driven back.

Gravity on its 10 cm thread pulls it back to the middle, so it needs enough field to start: this pair’s, a brass ball not quite 5 mm across weighing half a gram, will not start below about **4 kV** and strikes at about 17 cm/s at the default 14 kV. Each round trip carries a little charge from the conductor to earth.

The bell gives way as the ball lands, the more the lighter it is: this one, of 41 g, sends it back with a quarter of its speed and rings with most of the energy it brought.`,
  },
  {
    title: 'The globe keeps it charged',
    views: ['Charge', 'Bells'],
    preset: 'Charged once, then played: it runs down',
    play: [chord('C5 E5 G5 C6 E6 G6', { dur: 9 })],
    text: `The globe has to be kept turning while the keys are played. Its rubbing gives the conductor a current, **1.5 µA** at the defaults. The clappers carry a little of it to earth; every key let go takes much more, about a tenth of the whole charge at once, to fill its bell again; what is left over brushes off as corona at the limit.

Here the globe has stopped. The conductor holds less than a microcoulomb, and six clappers run it down within seconds: the strokes slow, soften, and stop. Press, if it is on, turns the globe harder and brings them back.`,
  },
  {
    title: 'Sparks like wandering stars',
    views: ['Pair', 'Spectrogram'],
    preset: 'Charged high: brisk strokes, louder sparks',
    play: [note('G6', { dur: 4 }), run('C6 E6 G6 C7', { at: 4.3, step: 0.8, dur: 0.75 })],
    text: `“In the dark,” Delaborde wrote, “brilliant sparks burst at each sound, like little wandering stars.” A spark jumps as soon as the potential across what is left of a gap reaches its breakdown voltage, **6.72√(pd) + 24.36 pd kV** in air (p in bar, d in cm), so the clapper hands its charge over a fraction of a millimetre before it lands. A bigger one cracks at the lever as each key goes down and the second bell loses its whole charge.

Charge the conductor much higher and the sparks reach across the whole gap before the clapper can touch: past about **19 kV** it hovers in a crackle of sparks and the bells fall silent. *In the dark* shows the pair as Delaborde saw it.`,
  },
  {
    title: 'Hemispherical bells',
    views: ['Spectrum', 'Spectrogram'],
    preset: 'Bells a little apart: a wavering unison',
    play: [note('C6', { dur: 6 })],
    text: `Delaborde’s bells are bowls, as his plates draw them. Their modes come from the Carillon’s finite-element model of a thin shell, here a bronze hemisphere with a wall a fiftieth of its width. Rayleigh’s *Theory of Sound* gives the modes of an infinitely thin hemisphere, at **1 : 2.81 : 5.43**; this one’s, with a real wall, are at 1 : 2.66 : 4.88, and they tend to Rayleigh’s as the wall thins.

No two bells are cast alike, so each note’s pair sounds a few cents apart and beats: twelve cents here, a slow waver under every stroke.`,
  },
  {
    title: 'A key held part way',
    views: ['Pair', 'Charge'],
    preset: 'Levers short of earth: a tremolo that tires and revives',
    play: [note('C6', { dur: 12 })],
    text: `Hold a key short of the bottom and the lever stops short of the earthed rod. The second bell sparks its charge away as the lever passes, then fills again, stroke by stroke, with the charge its clapper brings, until it can spark across the gap left: the tremolo **slows and softens over a few seconds**, then quickens at each spark. A Seaboard’s Slide holds each key’s lever there.`,
  },
  {
    title: 'A Leyden jar',
    views: ['Charge', 'Bells'],
    preset: 'Leyden jar, charged once: it lasts for minutes',
    play: [chord('C5 E5 G5 C6 E6 G6', { dur: 9 })],
    text: `Delaborde tried joining a Leyden phial, half full of water and standing in water, to the conductor: the clappers grew livelier, and he got shocks. Here it stores about **eighteen times** the conductor’s charge, so the same six notes, with the globe still, take a minute to run the charge down by a third.`,
  },
]);
