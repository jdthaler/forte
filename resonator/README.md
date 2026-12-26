# Magnetic Resonator Piano

Andrew McPherson's Magnetic Resonator Piano (first played in 2009): an
ordinary grand piano with an electromagnet hung over the strings of every
note. A single pickup on the soundboard hears all the strings at once; for
each note that is played, the computer filters out that note's partial, locks
an oscillator to it with a phase-locked loop, and sends a current in step with
the string's own motion back through the coil, which pulls on the steel. The
strings are never touched, and nothing comes out of a loudspeaker: the sound
is the piano's own strings and soundboard. A note can grow out of silence and
hold for as long as the key is down, swell and fade under the fingers, or sing
one harmonic with no fundamental.

Here the strings are a concert grand's (the Ribbon Piano's scale: lengths,
gauges and copper winding), each partial integrated exactly, the unisons of a
key coupled through a shared bridge; the coil pulls as the square of its
current over the square of the gap; and the pickup, the band-pass, the loop,
the amplifier and the coil's inductance run sample by sample, a block late, as
on the real instrument. You can hear what a sample cannot give you: a bass
note that takes seconds to swell while a treble one speaks in a fraction of
one, the loop wandering for a moment before it locks, a harmonic that will not
speak because its node sits under the coil, a phase that pushes the string
against itself, an open loop that misses the stretched partials and beats
against the unisons, and a string slapping a coil set too close.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/resonator/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play: each held key lifts its dampers and drives its strings (all 88 keys, A0–C8) |
| `←` `→` | octave |
| `↑` `↓` | drive (coil current) |
| `Space` | sustain pedal: every damper up, so released notes ring on undriven |
| MIDI | notes and velocity (current, and the hammer's speed when the hammers play); **aftertouch pushes more current**; **mod wheel = brightness**; sustain pedal; MPE: each note's own pressure and brightness (CC74), no bend |
| Touch | lean on a held key (slide along it, or press harder with an Apple Pencil) = aftertouch |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Grown from silence | hold a key and wait: a magnet starts the piano string, with no hammer |
| Struck, then sustained | a hammer starts the note and the magnet keeps it going |
| A lead that never dies | a lead that lasts as long as you hold it |
| Eisenmann's electric piano (1893) | an early electric piano, its strings kept sounding by magnets |
| Octave harmonic | the magnet drives only the second harmonic: the same string, an octave up |
| Struck, then only its twelfth swells | struck as usual, then its twelfth swells up out of the note |
| Noise drive: a breath on the strings | the magnet fed with noise: a breath across the strings |
| Too close: the string slaps the coil | the magnet too close: the string slaps against it |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### The strings

Every key has one string (A0–G1), two (G♯1–C♯3) or three, of the Ribbon
Piano's smoothed concert-grand scale: speaking length L, a steel core of
diameter d, copper winding below the tenor, and tension T set so that the
stiff string's first partial is the key's note. A pinned stiff string's
partials and mass-normalised shapes are

  f_n = n f₀ √(1 + B n²),   f₀ = √(T/μ) / 2L,   B = π³ E d⁴ / (64 T L²),   ψ_n(x) = √(2/μL) sin(nπx/L)

with B from about 10⁻⁴ in the tenor to 10⁻² high in the treble, as measured
on real grands (Fletcher 1964), so the 8th partial of middle C is several
cents sharp of the 8th harmonic. A key's unisons are detuned a little apart
(**Unison detune**).

Each partial is a two-pole resonator integrated exactly. The wire's own
losses are σ₀ = 0.1 + 2.5 × 10⁻⁹ ω² s⁻¹ (air, then internal friction rising
with frequency). The strings end on the bridge, a resistance of mobility G:
3 × 10⁻⁴ s/kg from C4 up, half that at the bass bridge. A string alone loses
its energy there at

  σ_b = G T / L

whatever the partial, and every partial pushes the bridge through
β_n = √G · T ψ′_n(L) / ω_n (β² = 2σ_b for a flexible string). The strings of
a key share the bridge: each partial feels −β_n S, with S = Σ β q̇ over all
the key's partials, and the bridge's velocity √G·S is the sound. So a key's
unisons couple (Weinreich 1977): moving together they lose to the bridge two
or three times as fast as one alone, and the slow, nearly silent motion
against each other is the aftersound.

The felt hammer, when it plays, is the Ribbon Piano's (Chaigne and Askenfelt's
masses and stiffnesses, F = K δᵖ, which they give for each string of a key: the
three of middle C share one hammer of 8.9 g), striking an eighth of the way
along, solved implicitly with the strings' compliance under it. At 3 m/s it
stays on the strings 3 ms at C2 and 2 ms at C4. The dampers sit on the strings
while the key is up (T60 0.28 s), except the top 20 keys, which have none.

**Half-pedalling.** With a MIDI pedal that sends where it stands (CC64, 0 to
127), the felts can rest part way, and a note let go dies away slowly under
them instead of stopping. A string that swings wide enough to reach them is
braked until it falls short of them, and then rings on. The first three tenths
of the pedal's travel are free; from there to seven tenths it takes up the
weight that presses the felts 0.5 mm into the strings, and then it lifts them
clear. The felt is a hammer's, F = K [δ³ + α d(δ³)/dt], so what it takes from
a small swing falls as the square of what is left of its compression, and once
clear it takes only from a swing wide enough to reach it: the damper's rate is
multiplied by (1/π) ∫ cos²θ (a sin θ − h)² dθ over the contact, h the felt's
face over the string at rest and a the swing there, in units of those 0.5 mm.
Lehtonen, Askenfelt and Välimäki measured three such stages on a grand piano,
a free decay, a braked one and a free one again
([2009](https://doi.org/10.1121/1.3162438)). The 0.5 mm and the shares of the
travel are choices, and the felt's stiffness, which would sharpen the string a
little while it touches, is left out. Space, and a pedal that is only a
switch, send the ends alone.

### The coil

The second MRP's coils are 21 mm across (McPherson 2012), wide enough to cover
all a note's strings, and hang over them a fifth of the length from the front
in the bass, a quarter at middle C and a third at C5 (McPherson 2010), and a
quarter again from C6 up. That last place is worked out, not given: he puts the
treble coils "less than 1/3" along, and at C6 he measured a 3rd partial only
4.5 dB under the fundamental, which a coil a third of the way along could not
drive, and no 4th. A coil pulls on the steel string, F ∝ i² / g²: attraction
only, as hard whichever way the current flows (McPherson 2012). So a sine of
current alone would pull at twice its frequency; the amplifier adds a bias
I_off to the signal and never lets the current go below zero,

  i = I (b + s(t)) clipped to [0, 2.5 A],   F = κ i² / (g − u)²

where s is the drive waveform, b the **Bias current** (the MRP's is slightly
more than the signal, b ≈ 1.1), u the string's swing toward the coil and g the
gap (**Gap to the string**: 1.6 mm, 1/16 in, in the treble, widening to 1.8
times that in the bass, where the strings swing further; McPherson's bass gaps
were three times his treble ones or more). Expanding the square, the pull has a
steady part, a part in step with the signal, 2 b s, and a part at twice its
frequency, s²: with the bias near the signal's peak the octave is strong, with
a large bias the pull is clean.

The current follows through the coil and amplifier's corner at 3 kHz, and no
faster than the amplifier's volts can drive it through the coil's inductance:

  L di/dt = V − R i,   |V| ≤ 25 V,   L = 19 mH,   R = 5.3 Ω

(McPherson 2012: ±28 V rails, the output 3 V short of them), at most 1300 A/s.
A sine of I amperes needs 2πf I, so 1 A gets through whole only up to 210 Hz;
above that the current is a triangle whose swing falls as 1/f. The high
partials are so driven less the stronger the drive, and the top of the keyboard
weakest of all. McPherson measured the partials one string could be made to
sing one at a time (2010, Fig. 7). Driven alone at full Drive, those that have
no node under the coil come within 5.3 dB rms of his at C2 to C6, each key's
level left free; without the limit it would be 7.0, the 5th and up of C3 to C5
some 16 to 21 dB too strong. They are closest at C4 (2.4 dB) and furthest at C2
(7.2 dB), where the upper ones here come out too weak.

The pull on partial n is the string's shape under the coil averaged over its
width,

  f_n = F ψ_n(x_a) · sinc(nπw/2L)

so a partial with a node under the coil cannot be driven: the 5th at C2 and C3,
the 4th at C4, the 3rd at C5 (McPherson 2010 names exactly these), and the 4th
again from C6 up. **Coil position** moves the coil along the string, as a
multiple of where the MRP's sits.

A struck string's partials carry very different energies for the same
displacement across the keyboard, so left alone the treble would swell 20 dB
louder than the bass under the same current. Each note's current is voiced
(measured at the defaults, as a technician voices a piano's hammers) so the
notes sound alike; since the pull goes as the current squared, half the level's
difference in dB. Where the coil can't follow the note's current, more is sent,
so that the bias makes up for the signal the coil loses, until the two together
reach 2.5 A. That keeps the notes even up to about F♯6 at the defaults; above
it they swell 4 to 10 dB weaker than they would.

### The loop

McPherson's MRP hears every string through one piezo pickup on the soundboard
(magnetic pickups would hear the coils). Here the pickup is the sum of every
key's bridge signal, and it reaches the loops one 128-sample block later
(2.7 ms at 48 kHz: the computer's buffering, his "several milliseconds"). For
each driven note:

1. a second-order band-pass at the partial it drives, Q = 50 (McPherson's,
   which lets the neighbouring semitone through only 15 dB down);
2. a phase-locked loop: the band-passed signal times the cosine of the
   oscillator's phase, over its amplitude, filtered of its ripple at twice the
   partial, drives a proportional-integral loop filter (natural frequency
   f/40, 0.5–6 Hz, damping 0.8; lock range ±50 ¢) that pulls the oscillator's
   frequency onto the string's (Best);
3. a second oscillator, ahead of the first by the calibrated phase, is the
   drive. McPherson calibrated it by ear, note by note, for the loudest tone;
   here it is worked out: the block's delay (less a sample and a half that the
   steps of the strings and the oscillator run ahead), the coil's own lag,
   which grows with the current towards a quarter of a cycle as the current
   turns into a triangle, and the sign of the partial's shape under the coil
   and at the bridge, made up so that the push is in step with the string's
   velocity. **Phase error** turns it away from there: at ±90° the coil mostly
   pulls the pitch, and at 180° it pushes against the string, so nothing grows,
   and a struck note loses its fundamental within a few seconds and leaves its
   octave, which the pull's s² goes on feeding;
4. two more band-passes, a semitone either side: when one of them is louder
   than the note's own, the loop's gain falls to zero and the oscillator holds
   its pitch (McPherson's dynamic loop gain, **Interference guard**), so a loud
   neighbour cannot pull the loop onto its string.

The **Drive waveform** is the second oscillator's: a sine, or a wave with
harmonics falling as 1/n^(2 − 1.6 × brightness), every one or the odd ones,
each put at the string's own partial rather than an exact multiple (the MRP's
"stretched" harmonics), with the power of a sine of the same peak; or noise
in the band of the note's first partials, with no loop at all. **Harmonic**
drives one partial alone (the band-pass and oscillator on it), or two or
three at once with a loop each (McPherson's second strategy, for
multiphonics). **Feedback: open loop** drives the coil at the keyboard's pitch
times the harmonic's number instead, with no loop, and its own harmonics are
exact multiples: at C4 the string's 3rd partial is then 21 dB weaker than with
the loop, the 5th 60 dB, and detuned unisons beat.

A note's current is **Drive** × its voicing × (0.25 + 0.75 velocity) × (1 +
aftertouch), rising over the **Swell time** and falling in 40 ms when the key
lets go. On top of that the string swells at its own pace: with the drive
steady, a partial grows as 1 − e^(−σt), σ its loss rate with its unisons, so
the bass, whose strings lose least, takes seconds (McPherson: C2 "after 5 s
does not reach its full amplitude") and the treble a fraction of one.

The MRP's audio interface gave it fifteen channels: here too at most fifteen
notes are driven at once, and the sixteenth takes the oldest one's channel,
whose string then rings on by itself while its key is held.

## What to listen for

* **Out of silence.** With the hammers off (the default), a key only lifts
  its dampers and starts its coil: the note grows from nothing. Low notes take
  seconds; hold them.
* **The lock.** The oscillator starts at the partial's pitch, and the loop
  pulls it onto the strings' as they begin to move: the Swell and lock view's
  green trace settles in a fraction of a second.
* **Harmonics.** *Octave harmonic* and *Twelfth, no fundamental* play a
  partial alone; *Two partials locked* holds two. Try the 5th harmonic below
  middle C, or *4th harmonic: C4 falls silent, on its node*: the coil sits on that
  partial's node and it barely speaks, while the keys either side of middle C
  find it.
* **Struck, then sustained.** The hammer gives the attack and the coil keeps
  the note from decaying, as the MRP's own keyboard does.
* **Brightness and bias.** The mod wheel adds the drive's upper harmonics;
  each sits on the string's own (sharp) partial. A low bias clips the
  current's troughs and the pull doubles in frequency: the octave grows.
* **Phase.** Turn **Phase error** while holding a note: ±90° weakens it and
  bends it a little, 180° lets it die.
* **Open loop, beating.** Driven at the keyboard's pitch, the detuned unisons
  beat and the stretched upper partials are missed.
* **Too close.** At 0.55 mm a loud note swings far enough to slap the coil:
  the pull grows as it nears (the gap's 1/g²) and the string buzzes on the
  coil's face.
* **Fifteen channels.** Hold sixteen keys and the first goes quiet, its
  string ringing on undriven.

## Files

```
resonator/index.html, style.css          page
resonator/src/resonator-instrument.js    the descriptor: parameters, keys, pedal, wheel, engine
resonator/src/resonator-params.js        parameters and presets
resonator/src/resonator-main.js          page wiring and views
resonator/src/resonator-wasm.js          the C++ engine and model as WebAssembly (resonator/wasm/resonator.wasm)
native/instruments/resonator/            the physics in C++: strings, coil and voicing (resonator-model),
                                         the engine (pickup, loops, amplifier, hammer, strings), generated tables, reference
test/resonator-tests.mjs                 node test/resonator-tests.mjs  (26 tests, on the WebAssembly)
tools/render-resonator.mjs               node tools/render-resonator.mjs → examples/resonator/
```

The same C++ runs as WebAssembly on the page and as plugins (CLAP, VST3, AU
and the Forte app), where CC64 is the sustain pedal, the mod wheel the
brightness and aftertouch more current. Ten notes, struck and driven, take
about a fifth of a core.

## Simplifications

* **The bridge is a resistance.** The real soundboard's mobility has
  resonances, and is lower and partly reactive in the bass; here it is one
  real number, halved at the bass bridge, and the soundboard's colour comes
  from the page's soundboard response afterwards.
* **One polarisation, no longitudinal waves.** The strings move only toward
  and away from the coil; the Ribbon Piano's second polarisation, torsion and
  longitudinal modes are left out, and the strings of different keys do not
  ring along with each other.
* **The coil's pull is a closed form.** F ∝ i²/g² ignores the core's
  saturation, its eddy currents and the field's spread past the coil's face.
  Its strength (0.05 N at 1 A across 1.6 mm, shared by the note's strings) is
  set, not measured: at the default Drive and full velocity a middle C settles
  7 dB under the peak of a forte blow, as McPherson measured at his loudest
  (2010, Fig. 6). In the bass the coil here is stronger than his: C2 comes 2 dB
  under the blow's peak, where he measured 22.
* **The voicing is ours.** McPherson set each note's level in software; the
  table of currents here is chosen so the notes sound alike at the defaults.
* **The calibration is exact.** The real MRP's phase was tuned by ear and
  held for the fundamental; here it is computed for each partial a loop
  drives, at the current of the moment, and **Phase error** adds a mistake on
  purpose.
* **The keyboard is ordinary.** The MRP's later versions read each key's
  position continuously (a modified Moog Piano Bar, later McPherson's TouchKeys
  and optical sensors), for swells on a partly pressed key, vibrato and
  pitch. Here a key's velocity and aftertouch, and MPE's pressure and CC74,
  stand in for those.

## Quality

* **High** plays every partial under 8 kHz (up to 32) of every string.
* **Medium** plays 16 partials of each string, under 5 kHz.
* **Low** plays 8 partials, under 3 kHz, of at most two strings a key (each
  keeps the pull and level its share gave), and lets go of the quietest string
  no key or coil holds past 20 at once (40 at Medium).

The loops, the pickup and the coils are the same at every level.

## Prior art and references

### The instrument

* A. McPherson, "The Magnetic Resonator Piano: Electronic Augmentation of an
  Acoustic Grand Piano", *Journal of New Music Research* **39**(3), 189–202
  (2010), [doi:10.1080/09298211003695587](https://doi.org/10.1080/09298211003695587).
  The instrument: the coils and where they sit, the gaps, the piezo pickup,
  the band-pass (Q 50), the phase-locked loop and its calibration, the dynamic
  loop gain, the nodes, the 15 channels, the rise times.
* A. McPherson and Y. Kim, "Augmenting the Acoustic Piano with Electromagnetic
  String Actuation and Continuous Key Position Sensing", *Proceedings of NIME
  2010*, Sydney, 217–222,
  [nime.org](https://www.nime.org/proceedings/2010/nime2010_217.pdf).
* A. McPherson, "Techniques and Circuits for Electromagnetic Instrument
  Actuation", *Proceedings of NIME 2012*, Ann Arbor, 131–136,
  [nime.org](https://nime.org/proceedings/2012/nime2012_117.pdf). The second
  MRP: the i² pull, the single-ended bias, the coils (0.82 in, 19 mH), the
  amplifiers' 3 kHz corner and rails, and that voltage over inductance sets how
  fast the current can change.
* A. McPherson, *Secrets of Antikythera* (Innova 842, 2013): McPherson's
  music for the instrument.

### Before it

* G. S. Heet, "String instrument vibration initiator and sustainer", US patent
  4,075,921 (1978): the EBow, an electromagnet in a feedback loop with a pickup
  that sustains a guitar string.
* E. Berdahl, S. Backer and J. O. Smith III, "If I Had a Hammer: Design and
  Theory of an Electromagnetically-Prepared Piano", *Proceedings of ICMC 2005*,
  Barcelona: electromagnets with permanent magnets over a piano's strings,
  driven by synthesised signals, for Per Bloland's music
  ([CCRMA](https://ccrma.stanford.edu/~sbacker/empp/)).

### The physics

* H. Fletcher, "Normal vibration frequencies of a stiff piano string",
  *J. Acoust. Soc. Am.* **36**(1), 203–209 (1964),
  [doi:10.1121/1.1918933](https://doi.org/10.1121/1.1918933): the stiff
  string's partials and B.
* G. Weinreich, "Coupled piano strings", *J. Acoust. Soc. Am.* **62**(6),
  1474–1484 (1977), [doi:10.1121/1.381677](https://doi.org/10.1121/1.381677):
  unisons coupled through the bridge, the prompt sound and the aftersound.
* A. Chaigne and A. Askenfelt, "Numerical simulations of piano strings. I. A
  physical model for a struck string using finite difference methods",
  *J. Acoust. Soc. Am.* **95**(2), 1112–1118 (1994),
  [doi:10.1121/1.408459](https://doi.org/10.1121/1.408459): the felt hammers.
* H.-M. Lehtonen, A. Askenfelt and V. Välimäki, "Analysis of the part-pedaling
  effect in the piano", *J. Acoust. Soc. Am.* **126**(2), EL49–EL54 (2009),
  [doi:10.1121/1.3162438](https://doi.org/10.1121/1.3162438): what a string
  does under a grand piano's dampers part way.
* R. E. Best, *Phase-Locked Loops: Design, Simulation, and Applications*
  (McGraw-Hill), the loop McPherson's follows.

### Earlier models

No physical model of the MRP itself is known to us. The Ribbon Piano and the
Electric Grand in Forte share its string scale.
