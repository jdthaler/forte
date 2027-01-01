# Vortex Cyclotron

A cyclotron as a keyboard. A magnet bends a bunch of hydrogen ions round and
round; a voltage speeds it up at every turn, and its orbit grows. In a
cyclotron every orbit takes the same time, however fast the bunch is going, so
the pitch holds while the beam climbs. Two metal cups catch the bunch as it
goes by, once a turn, and that is what you hear.

With a beam as strong as this one, the bunch does something remarkable. Its ions
repel each other, and in a magnet a push does not move an ion forward, it makes it drift
sideways. So the bunch turns about its own middle like a whirlpool, winds its
long tails round itself and curls up into a ball: **vortex motion**. You
hear it as the note opening up. As it comes in, the bunch is long and the note is mellow; as it
curls up and its orbit grows, it passes the cups ever more briefly, and the note brightens.
With no charge, nothing curls and the note stays as it began.

The cyclotron that Daniel Winklehner and the IsoDAR collaboration are designing at MIT to make
neutrinos counts on vortex motion to hold together a beam about ten times stronger than the compact cyclotrons on sale
carry. This keyboard began with their work. Nothing is sampled: every
note follows up to 2048 particles and the field they make, live.

The machine is scaled to sound. IsoDAR's bunch goes round 8.2 million times a
second and is out of the machine after 103 turns, which at middle C would last 0.4 s. Here
the climb takes as long as you like, the bunch is longer, and a held note keeps circling on the
last orbit until you let go.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/cyclotron/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (A0–C8): inject a bunch into that key's cyclotron |
| `←` `→` | octave |
| `↑` `↓` | velocity: the bunch's charge, so how loud it is and how soon it winds up |
| `Space` | keep the beams circling after the keys come up (the septum stays out) |
| MIDI | notes, velocity (charge), release velocity (how fast the septum moves in), sustain pedal (CC64), **mod wheel = probe position**, **aftertouch = more beam** (channel for every beam, polyphonic for its own) |
| MPE | bend = that note's magnet, slide = its own probe, press = its own charge |
| Touch | lean on a held key (slide along it, or press harder with an Apple Pencil) = aftertouch: more beam on that key |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| A bunch winds up | hold a key: the note starts mellow and opens as the bunch curls into a ball |
| No charge: it never turns | the same bunch with no charge: it never curls up, and the note stays mellow |
| A sharp oval that keeps turning | a bunch with a clean edge: a slow wobble that goes on as long as you hold the key |
| Beads that swirl and merge | a long thin bunch breaks into beads, which swirl round each other and join: a restless start |
| IsoDAR: a tiny, tight bunch | a bunch about as short as the real machine's: a bright, bare buzz |
| Out in the spiral arms | the cups stand away from the middle: thin and hollow, as the arms sweep by |
| Slow strings | a slow climb and a long way out: hold a chord |
| Opening brass | a quick climb: every note opens like a horn |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. Every orbit takes the same time

An ion of charge e and mass m in a magnetic field B goes round at

  f = eB / (2πm)

whatever its speed: a faster ion goes round a bigger circle. (At the speeds of a real machine m grows with the energy,
and the magnet is made stronger outward to keep the time the same: an isochronous
cyclotron.) That f is the key's note, and bending a note bends its magnet's field.

The accelerating voltage crosses the beam's path at a few gaps in the turn. It adds the same energy
on every turn, and the energy goes as the square of the radius, so R² grows at
a steady rate from the first orbit to the last (**Climb time**, **Last orbit**). A particle that
meets the voltage off its crest gains less:

  dR²/dt ∝ cos(hθ + φ) / cos φ

θ its angle ahead of the bunch's middle, h the **RF harmonic** and φ the **RF phase**. On the 4th harmonic,
IsoDAR's, the head and the tail of a long bunch fall behind on smaller orbits, and the bunch bends
into an arc.

Without charge, each particle keeps its angle for good. The bunch spreads out in millimetres as its
orbit grows, and stays the same share of a turn.

### 2. In a magnet, a push makes a drift

The ions repel each other with an electric field E. In a magnetic field that does not
drive them apart. Each ion's circle drifts at right angles to the push, at E/B: a particle
at the head of the bunch is pushed forward and moves outward, one on the outside is pushed outward and falls
back. All round the bunch the drift goes the same way, so the bunch turns about its
own middle.

For a round bunch of even density the turning can be worked out exactly. Its ions feel a push that grows
in proportion to their distance from its middle, and with that the equation of motion has two rates of turning,
½ω(1 ± √(1 − q)): the faster is the ion's own small circle, and the slower

  Ω = ½ω (1 − √(1 − q))

is how fast the bunch turns (Baartman 2013, equation 5), with ω = 2πf. Here q is the charge as a share of the most such a
bunch can hold. Beyond it the push beats the magnet, and nothing holds the bunch together. **Beam current** sets q at
middle C for the hardest strike and a standard bunch (10 × 25 × 12 mm rms). The engine keeps it below 0.4. The same
charge in a smaller bunch is denser and turns it faster. Each key holds charge in inverse proportion to its frequency,
so bunches wind up in the same time all over the keyboard: about five turns a second at the default and velocity 0.7.

### 3. The bunch is a fluid

Antoine Cerfon showed in 2016 that the bunch obeys the equations of a flat fluid that
cannot be squeezed, Euler's, with the charge density in place of the fluid's spin. So a bunch does what a
whirlpool does:

* **A round one is steady.** It turns, and looks the same. This is the state a real machine aims for.
* **A long one winds up.** Its middle turns faster than its ends, which trail behind as spiral arms. The
  arms wrap round and thin out, and what is left is a round core in a faint halo.
* **One with a sharp edge stays oval.** An oval with an even filling turns as a whole without changing shape, a
  result of Kirchhoff's from 1876: with semi-axes a and b and a fluid spinning at ζ, at ζab/(a + b)². The cups see it broadside
  and end-on by turns, twice in each turn, so the note wobbles. (A bunch that isn't much taller than it is wide turns more slowly than
  this.) At **Sharp edge** 100 % that lasts for many seconds; a smooth bunch sheds its arms and settles.
* **A long thin one breaks up.** The two sides of a thin strip slide past each other, and like the wind over
  water they make waves, which roll up into beads. The beads then circle each other and merge.

A real bunch has a height, and that changes the fluid a little. The engine treats each
particle as a small upright column with a Gaussian profile as tall as the bunch. The field of one column, averaged over the height of
another, has the potential

  φ(r) ∝ e^(r²/8σ²) K₀(r²/8σ²) / (2√π σ)

with σ the rms **Bunch height** and K₀ a modified Bessel function. Nearer than σ this is a flat fluid's, a
logarithm, and farther off it is a point charge's, 1/r. So a flat bunch's small parts turn fast and its far parts hardly feel each other.

### 4. Following the particles live

Following each ion round every turn would take far longer than the note lasts. The engine follows the
middles of their circles instead, which only drift, in steps of 3.5 to 16 ms. At each step it spreads the charge over a grid, finds the field
of all of it at once with a Fourier transform (Hockney & Eastwood's doubled grid, as good as summing over every pair at the
grid's scale), and moves every particle with the drift it feels. The steps follow the particles' turning rather than
their places (Adams–Bashforth, second and third order mixed so that swings neither grow nor die away), and so a round bunch
keeps its size to a few per cent over 20 s.

The tests compare this with whole orbits: 400 particles, each pushing every other, integrated through 120 turns of the
magnet. The two wind up and swing together, every harmonic within 0.06 all the way.

### 5. What the cups hear

The probe is two cups side by side across the beam: the inner one is the left channel, the outer one the right. A cup's
current is the charge that lands in it, and that is how the density of a real bunch is measured: Winklehner's group is building a
fast Faraday cup on a probe that moves along the radius, to see vortex motion in their machine. (A real cup stops what it
catches. These let it through.)

Each turn of the beam makes one pulse, and harmonic n of the note is the sum over the particles the cup catches,

  F(n) = |Σ g(r) e^(inθ)| / Σ g(r)

with g the cup's width across the beam. A bunch that takes up less of the turn has more high harmonics, which is why the
note opens up. Each ion's own small circle (**Own circles**) blurs the bunch by e^(−(ns/R)²/2), s its size. The cup's response
of 20 µs rolls off the top, and its amplifier is coupled through a capacitor, which weakens the harmonics below the **Cup cutoff**.
No harmonic above the limit of hearing is made, so nothing folds back.

### 6. Strike, press and letting go

Velocity is the bunch's charge, which goes as its power 1.5. A harder note is louder and winds up sooner: struck softly
(0.3), middle C takes about half a second to open; struck at full velocity, a tenth. But both end about as bright, because the core's size
is set by the bunch that was injected, not by its charge.

Pressing a held key adds beam. Letting go moves the **septum** into the beam, a thin electrode that peels it off from the outside in
and sends it out of the machine, as a real cyclotron's extraction does on the last turn. A quick release moves it faster.

## What to listen for

* **A bunch winds up** (default): hold one note. It opens in the first half second as the bunch curls, and goes
  on brightening until the climb ends at 1.5 s. Play softly and it takes longer.
* **No charge**: the same note with the physics switched off. The sound does not move at all.
* **A sharp oval**: the upper harmonics swell and fade, two to four times a second, for as long as you hold the key. Play
  harder and they do it faster.
* **Beads**: the first second is unsettled as the beads form and merge. The harder you play, the sooner it is over.
* **Out in the spiral arms**: move the mod wheel (Probe position) while a note is held, and the cups go from the
  core to its halo.
* **4th harmonic**: a long bunch bends into an arc before it winds up.

## Files

```
cyclotron/index.html, style.css            page
cyclotron/src/cyclotron-params.js          parameters and presets
cyclotron/src/cyclotron-main.js            page wiring and views
cyclotron/src/cyclotron-tour.js            the guided tour
cyclotron/src/cyclotron-wasm.js            the engine and model, the C++ as WebAssembly (cyclotron/wasm/cyclotron.wasm)
native/instruments/cyclotron/              the physics in C++: model, engine, generated tables, reference
test/cyclotron-tests.mjs                   node test/cyclotron-tests.mjs (23 tests, about 7 s)
tools/render-cyclotron.mjs                 node tools/render-cyclotron.mjs → examples/cyclotron/
```

## Simplifications

* The machine is scaled to sound: a few hundred turns a second instead of 8.2 million, over many more turns than 103, with a bunch that is
  a few per cent of the turn instead of 0.4 %. The charge is set for how fast the bunch winds up as you hear it, not to match IsoDAR's.
* The magnet is the same all over. A real one has hills and valleys, which focus the beam up and down, and the orbit is
  not quite a circle.
* The ions' speed is far below light's.
* Only the middles of the ions' circles are followed. That is good while the charge is well below its limit, and it is why the
  engine stops at 0.4 of it. Each ion's own circle keeps its size, and comes in only as a blur.
* The bunch keeps its height, and its profile up and down stays a Gaussian. In a real machine the charge couples the height to the
  other two directions a little.
* There is one bunch in the machine and no neighbouring turns. In a real cyclotron the turns overlap near the middle and the
  charge of each acts on the next.
* There are no image charges in the walls, and no extra ions from the gas.
* A real cyclotron lets its beam out on the last turn. This one lets it circle there for as long as the key is held.
* The collimators trim the beam all through the climb. A real one has a dozen or so at fixed places in the first turns.

## Quality

The Quality setting (in the controls, for phones and older computers) changes how many particles each bunch has and how
many beams circle at once: 2048 and 16 at High, 1536 and 10 at Medium, 1024 and 6 at Low. Past that the
oldest beam is taken out quickly, as if its key had been let go. Medium and Low also use the coarser of the two grids for
every bunch, so the finest filaments of a long thin one come out smoother. A note's pitch, loudness and brightness stay the same.

## Prior art and references

**Vortex motion in cyclotrons**

* D. Winklehner, J. M. Conrad, D. Schoen, M. Yampolskaya, A. Adelmann, S. Mayani and S. Muralikrishnan, "Order-of-magnitude beam
  current improvement in compact cyclotrons", *New Journal of Physics* 24, 023038 (2022),
  <https://doi.org/10.1088/1367-2630/ac5001>, [arXiv:2103.09352](https://arxiv.org/abs/2103.09352): the IsoDAR
  cyclotron, 5 mA of H₂⁺ to 60 MeV per nucleon, and its bunches curling up in simulation.
* D. Winklehner, for the IsoDAR Collaboration, "The HCHC-XX family of high-current compact cyclotrons: design, simulation, tests", IPAC'26, WEP4347 (2026):
  the family of machines that came of it, and the fast Faraday cup.
* A. J. Cerfon, "Vortex dynamics and shear-layer instability in high-intensity cyclotrons", *Physical Review
  Letters* 116, 174801 (2016), <https://doi.org/10.1103/PhysRevLett.116.174801>,
  [arXiv:1604.04323](https://arxiv.org/abs/1604.04323): the bunch as a fluid, and why long bunches break up.
* A. J. Cerfon, J. P. Freidberg, F. I. Parra and T. A. Antaya, "Analytic fluid theory of beam spiraling in high-intensity
  cyclotrons", *Physical Review Special Topics – Accelerators and Beams* 16, 024202 (2013),
  <https://doi.org/10.1103/PhysRevSTAB.16.024202>, [arXiv:1210.1175](https://arxiv.org/abs/1210.1175).
* R. Baartman, "Space charge limit in separated turn cyclotrons", *Proceedings of Cyclotrons 2013*, Vancouver, WE2PB01: the turning
  rate, and the most charge a bunch can hold.
* M. M. Gordon, "The longitudinal space charge effect and energy resolution", *Proceedings of the 5th International Cyclotron
  Conference*, Oxford, 305 (1969): the first account of it, as Baartman tells the story.

**The method**

* R. W. Hockney and J. W. Eastwood, *Computer Simulation Using Particles* (1988): particles on a grid, and the
  field of a lone bunch by a transform on a doubled one.
* C. Hastings, *Approximations for Digital Computers* (Princeton University Press, 1955): the arctangent.

**Instruments and sonifications**

* Forte's [Storage Ring](../storagering/README.md) plays another circling bunch, whose charge acts on nothing: there the movement in the sound
  comes from a kick and from particles that fall out of step.
