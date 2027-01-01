// cyclotron-tour.js — the guided tour of the vortex cyclotron's physics (shared/tour.js)
import { tour, note, chord } from '../../shared/tour.js';

export const TOUR = tour('cyclotron', [
  {
    title: 'Round and round, and outward',
    views: ['The machine', 'What the cups hear'],
    preset: 'No charge: it never turns',
    play: [note('C4', { dur: 3 }), chord('C3 G3 E4', { at: 3.2, dur: 3 })],
text: `A cyclotron’s magnet bends a bunch of ions round in circles, and a voltage speeds it up at every turn. The faster it goes,
the bigger its circle, and the two cancel: **every turn takes the same time**. So the note holds while the beam climbs outward.

Two cups catch the bunch as it goes by, once a turn. This bunch carries no charge to speak of. Each ion keeps its place in the
turn, and the note stays as mellow as it began.`,
  },
  {
    title: 'The bunch winds itself up',
    views: ['The bunch from above', 'Spectrum'],
    play: [note('C4', { dur: 4 })],
text: `Now the same bunch with its charge. Ions repel each other, but in a magnet a push becomes a **drift to the side**: the head
moves outward, the outside falls back, and the whole bunch turns about its middle like a whirlpool.

Its long ends trail behind as arms and wrap round, until it is a **round ball** with a faint halo. A ball passes the cups faster
than a long bunch does, so the note opens up. Machines like IsoDAR’s, for making neutrinos, rely on this to keep a strong beam
together.`,
  },
  {
    title: 'Play harder: sooner, not brighter',
    views: ['The bunch from above', 'What the cups hear'],
    play: [note('C4', { dur: 2.5, vel: 0.3 }), note('C4', { at: 2.8, dur: 2.5, vel: 1 })],
text: `The strike sets the bunch’s charge, and more charge turns it faster: Ω = ½ω(1 − √(1 − q)), q being the charge as a share of
the most the magnet can hold.

The first note is soft and takes about half a second to open. The second is hard and opens in a tenth. Both end **about as
bright**, since the ball’s size comes from the bunch that went in and not from its charge.`,
  },
  {
    title: 'A sharp edge keeps turning',
    views: ['The bunch from above', 'Spectrogram'],
    preset: 'A sharp oval that keeps turning',
    play: [note('C3', { dur: 6, vel: 0.8 })],
    text: `The bunch behaves as a **flat fluid** does. An evenly filled oval with a clean edge turns as a whole and keeps its shape, as Kirchhoff found in 1876.

The cups see it broadside and end-on by turns, so the upper harmonics **swell and fade** for as long as the key is down. A bunch
without an edge sheds its arms and settles.`,
  },
  {
    title: 'A thin bunch breaks into beads',
    views: ['The bunch from above', 'What the cups hear'],
    preset: 'Beads that swirl and merge',
    play: [note('C3', { dur: 5, vel: 0.6 })],
text: `In a long thin bunch the two sides slide past each other, and as wind does on water, that makes waves. They roll up into
**beads**, which circle each other and merge.

You hear a restless second or so, each bead with its own pulse, and then a steadier note.`,
  },
  {
    title: 'Out among the arms',
    views: ['The bunch from above', 'What the cups hear'],
    preset: 'Out in the spiral arms',
    play: [note('C4', { dur: 2.5 }), { at: 2.6, set: { probe: 0 } }, note('C4', { at: 2.8, dur: 2.5 })],
text: `The cups can stand anywhere across the beam. First they are 26 mm outside the middle, where only the **spiral arms** and
the halo reach them: a thin, hollow tone that moves. Then they are back in the middle, where the core goes by.

The mod wheel moves them outward while you play, and you can drag them in the picture.`,
  },
]);
