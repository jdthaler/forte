# Clavecin électrique

Jean-Baptiste Delaborde's electric harpsichord of 1759, sounding from its
physics: pairs of bronze bells hung from a rod charged by a turning glass
globe, a brass clapper on silk between each pair, and a keyboard whose keys
put one bell of a pair to earth. Held, a key sets its clapper shuttling
charge from one bell to the other, striking each in turn, a tremolo for as
long as the key is down, with a spark at every stroke. Nothing is sampled.
You hear the tremolo quicken and harden with the charge and stop below it;
the charge run down under a chord when the globe stops; the sparks jump the
whole gap and silence the bells when the charge is too high; a pair's two
bells beat a few cents apart; and a key held part way let its bell fill with
charge until the tremolo tires.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/clavecin/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (25 pairs of bells, c²–c⁴; A0–C8 with **Full range**) |
| `←` `→` | octave |
| `↑` `↓` | velocity: how fast the key brings its lever over |
| `Space` | hold: keys stay down while it is held (the levers stay on earth) |
| MIDI | notes, velocity (the lever's speed), release velocity (its return), hold pedal (CC64); **mod wheel = the globe**; key pressure turns the globe harder (Press, off by default); MPE pitch per key (a pair swinging toward you or away) and slide (its lever held short of earth) |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Delaborde's clavecin, the globe kept turning | little bells rung by static electricity, from 1759; hold a key, and its clapper flies between two bells |
| Shimmer: strokes that melt into one chord | a tiny clapper on bells that ring on: the strokes melt together |
| Electric carillon: big clappers, bells below c² | play low: big clappers on bigger bells |
| Franklin's house bells (1752): a thundercloud | the bells Franklin hung in his house to tell him when a thundercloud passed over |
| The Oxford Electric Bell (1840): slow taps | an experiment that has been ringing in Oxford since 1840: slow, single taps |
| Charged once, then played: it runs down | charged once and never again: every stroke and every key let go uses some up, until the bells stop |
| Three strokes a second: count them | the clapper swings slowly enough to count |
| Past 18.5 kV: sparks jump, the bells fall silent | too much charge: it leaks away as sparks, and the bells fall silent |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The instrument

Delaborde described it in *Le clavessin électrique* (Paris, 1761), pp. 3–5:
an iron rod hung on silk cords and charged from the globe's conductor
carries two bells (*timbres*) in unison for each note. One hangs from it by a
brass wire, so it is always charged. The other hangs by a silk cord, its own
brass wire running down to a small iron lever that rests on a second charged
rod. Between the two hangs a clapper on a silk thread. A key lifts the lever
onto a rod that is not insulated, so the second bell goes to earth: the
clapper, charged by the first bell, is drawn to the second, gives up its
charge there, is driven back, and strikes the two "with such speed that only
an undulating sound results", like the organ's *tremblant fort*, for as long
as the finger stays on the key. Let it up and the lever falls back on the
charged rod, both bells are at one potential, and the clapper stops. "In the
dark, brilliant sparks burst at each sound, like little wandering stars."

Another pair, one bell on brass and one on silk with no lever, serves as an
indicator: its clapper runs while the globe is charging the conductor, stops
once the charge is enough to play, and starts again once the charge has
fallen well below. Here it rings while the conductor and its isolated bell
differ by more than 6 kV (the page says when).

The compass here is c² to c⁴ (Delaborde gives none), bells from 10.7 cm
across at c² to 2.7 cm at c⁴.

### 2. The bells

His plates draw the bells as hemispherical bowls. Their modes come from the
Carillon's axisymmetric finite-element shell (`carillon/src/bell-fem.js`),
solved once by `tools/clavecin-timbre.mjs` for a bronze hemisphere (E =
105 GPa, ρ = 8700 kg/m³, ν = 0.33) with a wall a fiftieth of its diameter
and a small hole at the crown: 21 modes up to 24 times the lowest, written
to `timbre-table.h` with each mode's motion at the lip at nine heights.
The note is the lowest mode, (2,0), at f = 56.26 Hz·m/D, so each bell is
the same bowl scaled to its note: 10.75 cm and 326 g at c², 5.38 cm and
41 g at c³, 2.69 cm and 5 g at c⁴. The partials above it are at

(3,0) 2.662 · (4,0) 4.878 · (5,0) 7.550 · (6,0) 10.62 · (7,0) 14.07,

below Rayleigh's for an infinitely thin hemisphere, 1 : 2.810 : 5.432
(*The Theory of Sound*, §235 h), towards which they tend as the wall thins
(the FEM's (2,0) is 0.892, 0.932, 0.956 and 0.972 of Rayleigh's at t/D =
0.04, 0.02, 0.01 and 0.005; the test checks it). Each mode decays by the
bronze's internal loss η (2.5 × 10⁻⁴, as the Carillon's) and by radiation,
taken as the Carillon's: a sphere's order-ℓ harmonic of the bell's size
(ℓ = m). At c³ the (2,0) mode rings for 1.2 s (its 1/e time), (4,0) for
0.23 s.

Each note's second bell is tuned `unison` cents above its first (3 ¢; no
two bells are cast alike), so they beat slowly.

### 3. The clapper

A brass ball of radius r touching a flat electrode in a field E takes the
charge

q = (π²/6) · 4πε₀ r² E

(Mednis 2009, the classic result for a sphere on a plane), 1.3 nC for a
3 mm ball at the default 14 kV across the pair's 17.3 mm. It is driven by qE,
held back by gravity on its silk, mg x/L (10 cm: a pendulum of 0.63 s), and
lightly by the silk's own losses (Q = 100). Its potential in the field
between the bells is the field's at its centre plus q over its capacitance
near the plane, (π²/6) · 4πε₀ r, so that touching either bell it takes that
bell's potential.

The knob gives the ball's radius at c² (3 mm: 0.96 g). The pairs above it
have smaller ones, half the radius three octaves up: 2.4 mm at c³, 1.9 mm at
c⁴. That is an estimate of what a maker would hang; Delaborde gives no
sizes. With one size for every pair the top bells would be fainter still
(§7) and their tremolo slower.

**The blow.** Where the ball lands it bounces, and the bell rings with what
it takes. A light bell gives way under the clapper: the lip of the c⁴ bell
(5 g) moves in its lowest mode alone like a mass of about 1.2 g. So the blow is
worked out once for each pair, by integrating the Hertz contact (F = K δ^1.5,
brass on bronze) through what the bell does under it: its modes up to 40
times the lowest, 50 of them, those above the 21 sounded being too high to
hear but still giving way, and the whole bell moving off on its wire. The
`bounce` knob is only what the metals themselves lose, a drag on the contact
(Hunt & Crossley 1975) set so that the ball would keep that share of its
speed off a solid block (0.9, a guess for these slow blows). The rest is the
bell's doing:

| | clapper | bell | keeps of its speed | on the bell for | of its energy, rings |
|---|---|---|---|---|---|
| c² | 0.96 g | 326 g | 0.44 | 41 µs | 49 % |
| c³ | 0.48 g | 41 g | 0.23 | 47 µs | 78 % |
| c⁴ | 0.24 g | 5 g | 0.15 | 83 µs | 84 % |

What rings, what moves the bell off and what goes back with the ball never
come to more than the ball brought: the test checks it at every key, and
checks the blow against a second integration of its own. At the top the bell
swings back and taps the ball again, twenty times and more, before they part.
The blow is worked out at 15 cm/s and scaled by each stroke's speed. A
real contact is shorter the faster it is, but only as v^(−1/5): from
5 to 50 cm/s no loud mode changes by more than 1 dB, and the bounce at c²
goes from 0.51 to 0.39, which is left out.

**The start.** A clapper that has come to rest between two bells at one
potential has almost no charge: in the middle of the pair, between two
spheres of the bells' size, 0.3 % (c²) to 10 % (c⁴) of what the same ball
would hold alone in the room. That is too little to move it when a key brings
the field on, and yet Delaborde's clappers started by themselves, striking
first "now the one bell, now the other" (p. 72). What charges them these
equations do not say. Here it is ions from the nearer bell, brushed off its
lip as the field comes on: a ball in a field E fills with them until its own
field turns them away, at q = 12πε₀ r² E (Pauthenier & Moreau-Hanot 1932),
1.8 times a touch's. So the first press of a key and the hundredth start
alike: the first stroke comes 93 ms after the key at c², 72 at c³ and 61 at c⁴, and
a key pressed again while its clapper still swings speaks in about the same
time.

The engine integrates the clapper every sample. At the default gaps
(2.5 *lignes*, 5.6 mm, as Delaborde hung his carillon's clappers two or
three *lignes* from their bells), it will not start below about 5 kV at c²,
4.2 at c³ and 3.6 at c⁴; at c³ it then strikes 5 times a second near 4 kV, 9 at
10 kV and 11 at 14 kV, at about 17 cm/s (15 at c²). A smaller ball starts sooner
and shuttles faster, a bigger one is slower and heavier; a shorter thread
needs more charge to start (at 3 cm 8.6 kV at c² and 6.3 at c⁴, at 40 cm
under 3) and changes little above it. Each round trip carries about 2q from the
conductor to earth: 16 nA for one note at c², 11 at c³.

Delaborde, trying a single bell, found that "after taking my finger away,
the clapper still struck the bell two or three times" (first experiment, pp.
25–26). The model does the same: once a key is up and both bells are at one
potential, the clapper swings on by its own momentum, striking two to four
times more, softer each time, over less than 0.8 s.

### 4. Sparks

A gap d of air breaks down at

V_b = 6.72 √(pd) + 24.36 pd  kV  (p in bar, d in cm)

(Kuffel, Zaengl & Kuffel 2000, eq. 5.103, from Sohst's and Schröder's
constants for uniform fields at 20 °C): 4.6 kV across 1 mm, 14.2 kV across
4 mm, 19.0 kV across 5.64 mm. Whenever the potential between the clapper and
a bell reaches the breakdown of the gap between them, a spark hands the
clapper that bell's potential before it lands (it then rests 50 µs, the
gap deionising), and the energy given up, ½ C (ΔV)², is the spark's. At
14 kV the clapper's sparks jump the last millimetre or so of each gap: one of
a few microjoules at every stroke, then one or two much fainter.

Past about 19 kV, near the breakdown of a whole 5.64 mm gap (19.3 kV at c², 20 at
c³, 21 at c⁴, whose clapper is smaller), the clapper's spark reaches the far
bell before it can touch: it hovers in a crackle of sparks and the bells fall
silent. Closer gaps reach it sooner: at 1.5 *lignes*, from about 12 kV.

### 5. The lever

The lever's throw from the charged rod to the earthed one is half a *pouce*
(13.5 mm; Delaborde gives none), so that neither the two rods nor the
lever's two gaps in turn can spark at the highest charge (breakdown of half
the throw: 22.3 kV). As a key lifts it the second bell is left isolated at
the rod's potential, and when the gap to earth closes to the breakdown
distance (3.95 mm at 14 kV) it sparks its whole charge away, ½ C_B V²,
about 0.6 mJ at c³, where C_B is the bell's 4πε₀ D/2 and its wire's 3 pF:
the loudest spark of the instrument. Only then does its clapper feel a
field. A spark does not jump the moment the field is enough: it waits for
a free electron to start its avalanche, a random wait (the statistical
time lag). The lever's sparks wait a time drawn from an exponential with a
mean of 0.2 ms, a choice rather than a measurement, so that a chord's
levers, put down together by a sequencer, spark a little apart and their
cracks do not land on one sample; a spark still waiting when the lever
lands goes at the touch. The key's speed sets when: the lever comes over in the knob's
12 ms at velocity 0.7, twice as long for every 0.15 softer, so the softest
key starts the tremolo about a sixth of a second later than the hardest.
It falls back as the key comes up, at the same rate for the release
velocity, and a slow lift lets the tremolo run on a stroke more.

Held short of earth (the Lever knob, or a note's own MPE slide), the bell
sparks to earth as the lever passes and then fills again, stroke by stroke,
with the charge its clapper brings, until it
can spark across the gap left: the tremolo slows and softens over a few
seconds (with 3 mm left, from about 10 strokes a second to 6 over ten
seconds), and quickens at each spark. With a gap wider than the breakdown distance it never sparks, and the
clapper never starts.

### 6. The conductor and the globe

The rods, the bells and the globe's prime conductor hold charge as C =
60 pF, so less than a microcoulomb at 14 kV. The globe charges them with
the current its rubbing gives (1.5 µA: a guess, for a globe rubbed by hand), the
air and the silk leak it away over the knob's time (10 min), and above the
limit it brushes off as corona, its current taken to grow as k V (V − V₀),
with k set so that 5 µA flows 1.5 kV above V₀: about what Townsend's relation
gives for ten metres of half-millimetre wire (every pair hangs by one, and
has another down to its lever) half a metre from anything earthed. So the
charge settles a few hundred volts over the limit.

Two things empty it. The strokes take little, 8 to 16 nA for a note held:
with the globe still, one note runs the charge down to about 10 kV in 20 s,
and six notes to 4.3 kV. The keys coming up take much more. Each lets its
second bell, empty, back onto the charged rod, and the bell takes C_B/(C +
C_B) of the charge at once: 13 % at c², 9 % at c³, 7 % at c⁴, as much as about
seven seconds of holding the same key. So quick playing is what tires the machine: four-note
chords twice a second would bring a globe of 0.3 µA from 14 kV to 5 kV and
the sound down by 8 dB in as many seconds, where 1.5 µA fills the bells again
between chords and keeps them as loud as they began.

Delaborde says the indicator's falling silent shows "enough electricity to
play the Clavecin. One can then play the longest piece without turning the
globe any more." With 60 pF that cannot be: a few dozen notes, each filling its
bell again as its key comes up, carry the conductor's whole charge. It would take a store about twenty
times larger, a Leyden jar's. His third experiment joined one, a phial half
full of water standing in water: "the movement of my clappers became
livelier", and touching the wires gave a shock. Here the jar adds 1 nF, and
six notes held with the globe still take a minute to lose a third of the
charge.

### 7. What is heard

Each bell's modes radiate as the Carillon's do, panned along the rod, the
bass at the left, each pair's bells a little apart. A spark's crack is a
pressure pulse two samples long carrying `crack` of its energy (0.05 %):
how much a spark this small gives the air is a choice for the ear here, not
a measured figure.

From c¹ to c³ the notes are about as loud as each other (at the defaults
−21.7 LUFS at c², −22.9 at c³): a smaller clapper brings less to each stroke,
and the lighter bell keeps more of it. Above c³ they fade, to −32 at c⁴,
because the clapper stays on so small a bell too long to stir its upper
modes, which carry most of its sound.

## What to listen for

`examples/clavecin/` (regenerate with `node tools/render-clavecin.mjs`):

1. **01-an-air-on-electric-bells**: a slow air of our own in G over held
   fifths, each note held long enough for its tremolo to speak.
2. **02-one-pair-its-tremolo-then-in-unison**: one pair held, its bells 12 ¢
   apart, then in perfect unison.
3. **03-the-globe-stopped-a-chord-runs-the-charge-down**: a six-note chord
   held with the globe still: the strokes slow and soften.
4. **04-low-charge-default-then-charged-high**: one note at 7.5, 14 and
   17.5 kV.
5. **05-close-hung-clappers-then-wide-gaps**: 1.5 *lignes* on a low charge,
   then 5 *lignes*.
6. **06-silent-sparks-then-loud-ones**: three notes with the sparks silent,
   then loud.

On the page, **The bells on their rod** draws every pair to scale, each
clapper where the engine has it and a flash at every spark (tap a pair);
**The charge** the last ten seconds of the conductor's potential, the
focused pair's second bell and its strokes a second; **A pair, close up**
the two bowls, the clapper, the lever and its two rods, with *In the dark*
showing only the sparks and the corona's glow, as Delaborde saw them.

## Files

```
clavecin/index.html, style.css                 page
clavecin/src/clavecin-params.js                parameters and presets
clavecin/src/clavecin-instrument.js            the descriptor: everything but the page
clavecin/src/clavecin-main.js                  page wiring and views
clavecin/src/clavecin-tour.js                  the guided tour
clavecin/src/timbre.js, timbre-table.js        the bowl's geometry and its modes (from the FEM)
clavecin/src/clavecin-wasm.js, clavecin/wasm/clavecin.wasm   the engine and model, built from the C++
native/instruments/clavecin/                   the physics in C++: model, engine, the modes' table
test/clavecin-tests.mjs                        node test/clavecin-tests.mjs
tools/clavecin-timbre.mjs                      solves the bowl's modes, writes timbre-table.js and .h
tools/render-clavecin.mjs                      node tools/render-clavecin.mjs → examples/clavecin/
```

## Simplifications

- **The field between the bells** is a uniform one, V/d across their lips'
  separation, and the clapper's charge and force are those of a sphere on a
  plane; the bells' curvature, the rod's and the other pairs' fields, the
  image forces near a bell and the induced dipole are left out.
- **Sparks** are instantaneous transfers when the breakdown voltage of a
  uniform gap is reached, with a fixed 50 µs rest; no streamers, no
  Paschen minimum below a few hundred volts and no polarity effect. The
  clappers' sparks jump at once; only the levers' wait a statistical lag,
  of a chosen mean. The spark's current, light and heat are not
  modelled. The crack's share of the energy is a choice, not a measurement.
- **The clapper's first charge** is an assumption (§3): ions from the nearer
  bell, all it can hold, at once.
- **The conductor's** capacitance, the globe's current, the wire's 3 pF, the
  corona's slope and the leak's time are guesses of a plausible size;
  Delaborde gives no dimensions for the conductor, the rods or the lever.
- **The bells** are perfect hemispheres of one even wall (t = D/50), cast alike
  but for the unison's few cents. Real ones are not so even: the average of
  the 105 hemispherical bells Hibberts measured has its partials at 1 : 2.42 :
  4.17 : 6.22, lower than these 1 : 2.66 : 4.88 : 7.55.
- **The blow** finds the bell at rest, whatever still rings from the last
  one, and at one speed (§3). The clapper strikes square to the wall
  wherever it strikes. A bell moves off under it, but hangs still again by
  the next stroke; a real c⁴ bell, 5 g on its wire, would swing by
  millimetres.
- **The compass** (c²–c⁴), the clappers' sizes and the silk's length (10 cm)
  are choices: Delaborde gives the gaps, but no sizes.
- **A bend** is a Doppler shift of the whole pair, as if it swung toward
  the listener; a real pair would swing at its own pendulum frequency.

## Quality

Medium and Low give each bell fewer modes (12 at Medium, 8 at Low, against
the 21 below 0.45 of the sample rate), keeping those that send out the most
sound from a blow, (amplitude × radiation)² over damping: a note keeps its
level within 1 dB. They let fewer pairs sound at once: 20 at Medium and
12 at Low against 36, the quietest released pair stopping first. The shuttle, the sparks and
the conductor are the same at every level, so the strokes keep their time.

## Prior art and references

**The instrument.**
- J.-B. Delaborde (1761). *Le clavessin électrique; avec une nouvelle
  théorie du méchanisme et des phénomenes de l'électricité*. H. L. Guérin
  & L. F. Delatour, Paris. Scan:
  [Wellcome Collection](https://wellcomecollection.org/works/q8xxtybp)
  (public domain). The instrument (pp. 3–5), the indicator bells (pp. 4–5,
  8–9), the experiments that led to it (pp. 25–31), and the plates.
- "Clavecin électrique." *Wikipedia*.
  [en.wikipedia.org](https://en.wikipedia.org/wiki/Clavecin_%C3%A9lectrique).
  Delaborde a Jesuit, 1759, the mechanism from the warning bells of the
  time, his own model kept at the Bibliothèque nationale de France.

**The physics.**
- Lord Rayleigh (1894). *The Theory of Sound*, vol. 1, 2nd edn. Macmillan,
  London. §235 h: the inextensional modes of a thin hemispherical shell
  (p₃/p₂ = 2.8102, p₄/p₂ = 5.4316).
  [archive.org](https://archive.org/details/theorysound09raylgoog).
- E. Kuffel, W. S. Zaengl & J. Kuffel (2000). *High Voltage Engineering:
  Fundamentals*, 2nd edn. Newnes, Oxford. Eq. 5.103 (p. 338), the breakdown
  of uniform gaps in air.
- P. M. Mednis (2009). "Electrostatic field of charged infinite metallic
  plane contacting with metallic sphere."
  [arXiv:0904.0760](https://arxiv.org/abs/0904.0760). The charge (π²/6 of
  4πε₀r²E) and force on a sphere touching a plane.
- M. Pauthenier & M. Moreau-Hanot (1932). "La charge des particules
  sphériques dans un champ ionisé." *J. Phys. Radium* **3**, 590.
  [doi:10.1051/jphysrad:01932003012059000](https://doi.org/10.1051/jphysrad:01932003012059000).
  The charge a sphere takes from ions in a field.
- K. H. Hunt & F. R. E. Crossley (1975). "Coefficient of restitution
  interpreted as damping in vibroimpact." *J. Appl. Mech.* **42**, 440–445.
  [doi:10.1115/1.3423596](https://doi.org/10.1115/1.3423596). The contact's
  loss.
- W. A. Hibberts. "Hemispherical bells."
  [hibberts.co.uk](https://www.hibberts.co.uk/hemispherical-bells/). The
  partials of 105 real ones (his ratios are to the strike pitch; here to the
  lowest partial).
- The bells' finite elements, their losses and radiation, and the Hertz
  contact are the Carillon's, with its references (`carillon/README.md`).
- N. H. Fletcher & T. D. Rossing (1998). *The Physics of Musical
  Instruments*, 2nd edn. Springer, New York.
  [doi:10.1007/978-0-387-21603-4](https://doi.org/10.1007/978-0-387-21603-4).
  Bells, ch. 21.
