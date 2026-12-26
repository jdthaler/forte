# Black-Hole Keyboard

Every key is a Kerr black hole. Pressing it perturbs the hole, and you hear
it settle back down by radiating gravitational waves in its **quasinormal
modes**, the "ringdown" LIGO observes after a merger. Mass sets the pitch (f ∝ 1/M);
spin sets the timbre. Everything else is general relativity.

Play it at <https://forte.jthaler.net/blackhole/> (or locally — see the
[main README](../README.md)).

| Input | |
|---|---|
| `Z…/`, `Q…]` rows | play (88 keys, A0–C8) |
| `↑` `↓` | spin |
| `←` `→` | octave |
| MIDI | notes and velocity; **mod wheel = spin** |
| Press | aftertouch or MPE pressure past half way: matter streams in, holding the hole ringing as loud as the press |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| GW150914-like remnant (a = 0.69, q = 1.2) | the black hole left by the first merger ever heard, ringing: a knock, gone in a few cycles |
| GW150914 whole: inspiral, merger, ringdown | the whole event: two black holes spiral together, merge and ring. Play it low |
| GW190412: 30 + 8 Suns, two octaves of chirp | a lopsided pair with a longer approach: two octaves of chirp |
| Schwarzschild (a = 0): two cycles and gone | a black hole that doesn't spin is a very poor bell: two cycles, and silence |
| A hammered bell: every mode at the peak | one spinning almost as fast as it can, struck so that every tone sounds: a hammered bell |
| Near-extremal (a = 1 − 10⁻⁴): a harmonic bell | spin it closer still to the limit: the tones line up into harmonics and ring on |
| Seen edge-on (ι = 90°): the right channel falls silent | seen from the side, on headphones: the right ear loses the note |
| Horizon chord: the note, its fifth, its octave | each key a chord: the note, about a fifth over it, and its octave |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

**Quasinormal modes, computed exactly.** Perturbations of a Kerr hole obey the
Teukolsky equation (spin weight s = −2 for gravitational waves), which
separates into angular and radial ODEs coupled through ω and the spheroidal
constant A. `src/qnm.js` solves them by **Leaver's continued-fraction
method**:
- both boundary-value problems become three-term recurrences;
- a mode exists where the two continued fractions vanish;
- overtone n uses Leaver's n-th inversion;
- modes are tracked from their Schwarzschild values up in spin, adaptively
  halving the step if a solution jumps branches.

`node tools/qnm-table.mjs` precomputes all 63 modes with l = 2–4, every m and
n = 0–2, from a = 0 to a = 1 − 10⁻⁶, in about three minutes. The radial
fraction converges more slowly as a → 1, slowest for the counter-rotating
overtones: (2,−2,2) at a = 1 − 10⁻⁶ needs about 10⁵ terms. The C++
interpolates the table with cubic Hermite polynomials in u = −log₁₀(1 − a), on
Re Mω and log(−Im Mω), with slopes from the parabola through neighbouring
nodes. Against fresh solves at a quarter, half and three quarters of every
grid interval, the error is under 0.021 ¢ in pitch and 0.002 % in damping
for every mode, the end intervals included, with one exception: near
a = 0.995 the overtones (2,1,1) and (2,1,2) pass close to each other and turn
sharply, and there the error reaches 0.11 ¢ and 0.03 %. The tests check the
solver against:

* Schwarzschild modes (Leaver; Berti, Cardoso & Starinets) to 10⁻⁶;
* Kerr (2,2,0) at a = 0.9: 0.671613 − 0.064869i;
* Berti, Cardoso & Will (2006), Tables II and V, to their four digits:
  counter-rotating modes, such as (2,−2,0) at a = 0.9, 0.2972 − 0.0883i;
  overtones up to (2,−2,2) at a = 0.98; and the separation constants A of
  (2,±2,0) at a = 0.9;
* the small-spin slope of the spheroidal eigenvalue, −2s²m/(l(l+1));
* the near-extremal limit, ω → mΩ_H − 2πiT_H(n + ½) (Hod 2008), for
  (2,2,0), (3,3,0) and the (2,2,1) overtone;
* convergence: doubling the continued-fraction depth changes nothing, for
  (2,2,2) at a = 1 − 10⁻⁵ and for (2,−2,2) and (2,−1,2) at a = 1 − 10⁻⁶.

**Tuning.** Each key's hole has the mass that puts its (2,2,0) mode on the key's
pitch: M = Re(Mω₂₂₀)/(2πf). At a = 0.69, middle C is a **65 M☉** hole with a
166 km horizon. That is close to the remnant of GW150914, LIGO's first
detection: 62 M☉ with a ≈ 0.67, which rang at about 271 Hz in its own frame
and 249 Hz as observed (redshifted by 1 + z ≈ 1.09), either side of middle C
(262 Hz). The keyboard spans 621 M☉ (A0) to 4 M☉ (C8).

**What spin does to the sound** (middle C):

| spin a | (2,2,0) Q | decay time τ | (3,3,0) / (2,2,0) | (4,4,0) / (2,2,0) |
|---|---|---|---|---|
| 0 (Schwarzschild) | 2.1 | 2.6 ms: a thud | 1.604 | 2.165 |
| 0.69 | 3.3 | 4 ms | 1.59 | 2.15 |
| 0.99 | 14.8 | 18 ms | 1.52 | 2.04 |
| 1 − 10⁻⁴ | 142 | 173 ms | 1.502 | 2.004 |
| 1 − 10⁻⁶ | 1415 | 1.7 s | 1.5002 | 2.0004 |

Black holes are among the most damped oscillators in nature: a
non-spinning one rings for barely two cycles. As a → 1, though, the l = m
modes slide onto multiples of the horizon's angular frequency, mΩ_H. Their
damping, which is set by the Hawking temperature, goes to zero. A
near-extremal hole becomes a **harmonic bell**: partials in the ratio
2 : 3 : 4, like the 2nd–4th harmonics of a note an octave below.

Most l ≠ m modes stay damped. At a = 1 − 10⁻⁶ the l ≠ m fundamentals with
m > 0 have Q from 6.7 for (3,1,0) to 28 for (3,2,0), and the m ≤ 0 modes
are lower still. But near extremality the spectrum branches into damped modes
and zero-damping modes (Yang et al. 2013), and some l ≠ m modes join the
second family: (4,3,0) and the overtones (2,1,2), (3,2,1), (3,2,2), (4,3,1)
and (4,3,2) also approach mΩ_H, with Q between 146 and 564. Of the modes this
keyboard plays, only (2,1,0) has l ≠ m (Q = 7.6 at a = 1 − 10⁻⁶). The
quasinormal-spectrum plot shows all of this as spin moves.

**How it's struck.** The perturbation is a binary merger, and the remnant's
mode amplitudes follow fits to the numerical-relativity amplitudes of
Kamaretsos, Hannam, Husa & Sathyaprakash (2012), in the form Gossan, Veitch
& Sathyaprakash (2012) gave them in the symmetric mass ratio ν = q/(1+q)²:

  A₂₂ = 0.864ν,  A₂₁ = 0.52(1−4ν)^0.71 A₂₂,  A₃₃ = 0.44(1−4ν)^0.45 A₂₂,
  A₄₄ = [5.4(ν−0.22)² + 0.04] A₂₂

Equal masses leave the odd-m modes silent; lopsided mergers switch them on.
These fits come from mergers of non-spinning holes, whose remnant's spin is
set by the mass ratio: a ≈ 0.69 at q = 1, about 0.3 at q = 8. Here spin and
mass ratio are separate knobs, so at any other pairing the amplitudes are
extrapolated off the curve they were fitted on. A later, independent set of
fits (Cheung et al. 2023) puts (3,3) within 1 dB of these from q = 1.2 to 20, and
(2,1) and (4,4) within 2.5 dB and 4.5 dB from q = 3 to 20.

The strain at viewing inclination ι is

  h₊ − i h× = Σ [A e^{−iωt} ₋₂Y_lm(ι) + (−1)^l A* e^{iω*t} ₋₂Y_l,−m(ι)],

including each mode's mirror partner for a non-precessing binary. **Left
channel = h₊, right = h×**. Face-on gives circular polarisation (the channels
are 90° apart), and edge-on is linear (h× from the (2,2) mode vanishes).

**Seen through spheroidal harmonics.** Written above with ₋₂Y_lm, the angular
pattern of a Kerr mode is really the spin-weighted *spheroidal* harmonic
₋₂S_lm(ι; aω), the angular half of the Teukolsky equation the solver's
separation constants come from. It mixes in the spherical harmonics of the same
m and the other l as aω grows, and since ω is complex, so is S. The model
computes it by the spectral method (Hughes 2000; Cook & Zalutskiy 2014): in the
basis ₋₂Y_jm, the angular equation is the eigenproblem
A b = (j(j + 1) − s(s + 1) − c² cos²θ + 2cs cos θ) b, with c = aω, a banded
complex-symmetric matrix of 14 harmonics. The mode's eigenvector is followed from
c = 0 by Rayleigh-quotient inverse iteration, normalised on the sphere with its
₋₂Y_lm part real and positive, so it is ₋₂Y_lm at a = 0. Its eigenvalue matches
the continued fraction's A to better than 10⁻¹² for every mode in the table. The mirror
partner's function is the mode's turned over:
₋₂S_l,−m(θ; −aω*) = (−1)^l ₋₂S_lm(π − θ; aω)*.

Mixing matters at high spin. At a = 1 − 10⁻⁶, seen at 30°, the (2,2) mode is
about a tenth stronger than its spherical harmonic says, (3,3) a third and
(4,4) a half; (2,1) gains a fifth. Each key's voice computes the angular
functions once per spin and inclination and shares them with every key.

* **Ringdown start** (t₀ after the strain peak): overtones (2,2,1) and (2,2,2)
  damp faster, so starting earlier lets them through. Their amplitudes at the
  peak are illustrative, since NR fits give large, phase-alternating values
  that depend on the fit. They start out of step with the fundamental, so at most
  spins they hollow out the first cycle: at the defaults it is 2.7 dB lower with them
  than without. From about a = 0.999 the first cycle is louder with them.
* **Inspiral** (optional): the leading-order quadrupole chirp,
  f(t) = f₀(1 − t/τ_c)^(−3/8), with the chirp mass of the progenitors. It
  starts a chosen number of octaves below the wave frequency at the innermost
  stable circular orbit (ISCO), f_ISCO = 1/(6√6 πM) for total mass M, but late
  enough to last at most 2 s. Past the ISCO the holes plunge: the chirp keeps its
  course, for a lopsided pair on a clock shorter by (4ν)^(4/5), since a plunge
  lasts as ν^(−1/5) (Ori & Thorne 2000) and an inspiral as 1/ν. Once that would be
  the faster, the merger takes over (McWilliams 2019, with the frequency it starts
  from neglected): z = f/f₂₂₀ follows

    df/dt = f(1 − z⁴)/2τ,  z = (1 + e^{−2t/τ})^(−1/4),

  with τ the (2,2,0) mode's damping time. Above a = 0.95, about the fastest spin a
  merger of equals leaves, τ stays at the 2.2 cycles it has there. The amplitude is
  f^(2/3)√(1 − z⁴): the inspiral's f^(2/3), falling as the merger's does. It is
  largest near 0.7 f₂₂₀, and at 0.9 f₂₂₀ the ringdown takes over with the chirp's phase and
  amplitude, so the strain is continuous through the merger: the LIGO "whoop".
  For the lowest keys the whole inspiral is below 20 Hz, and you hear the merger.

  Against the relativity waveform published with GW150914 (q = 1.22, a = 0.69), in
  cycles of f₂₂₀ before or after the wave passes 0.6 f₂₂₀:

  | f / f₂₂₀ | 0.25 | 0.3 | 0.4 | 0.5 | 0.7 | 0.8 | 0.9 |
  |---|---|---|---|---|---|---|---|
  | published | −5.7 | −3.6 | −1.6 | −0.6 | +0.4 | +0.9 | +1.3 |
  | here | −7.7 | −4.4 | −1.6 | −0.5 | +0.4 | +0.8 | +1.3 |

  The amplitude is within 1 dB of the published one over the last 36 cycles. The
  leading-order chirp takes about 40 % too long around the ISCO, for want of its higher
  orders.

The page plots each note's strain from the closed-form sum over modes (and
the chirp's closed-form schedule), at about two points per pixel. The tests
check it against the engine's output.

* **Press** (aftertouch or MPE pressure past half way): matter streams into
  the held key's hole. The stream feeds each fundamental tone (n = 0) in step
  with it, so each settles where its damping takes what it is fed, at an
  amplitude in proportion to its damping time; the overtones, the merger's own
  shape, die as they do. The (2,2,0) mode is held at 0.43 × p of what the
  merger rang it at, p how far past half way the key is pressed, divided by
  the strike: a full press holds the ringing's peaks about as high as the
  hardest merger's (whose own die within a cycle), whatever the strike, and
  half as firm a press half as loud (tested). It swells in over 0.1 s, and a
  hole whose ringing has already died away swells back the same way: nothing
  strikes it again. Let go, it dies as it would.

## What to listen for

`examples/blackhole/`, each isolating one effect:

1. **One note as the spin rises from 0 to 1 − 10⁻⁶**: A3 eight times, at
   a = 0, 0.69, 0.9, 0.99, 0.999, 0.9999, 0.99999 and 0.999999, from equal
   masses. The pitch stays put, since each hole's mass is chosen to keep the
   (2,2,0) mode on the key. The first is a thud of barely two cycles; each
   rings longer, up to a decay time of about 2 s, and the (4,4,0) partial
   settles onto the octave.
2. **A phrase on GW150914-like holes**: the defaults (a = 0.69, q = 1.2, seen
   at 30°). Each note is a damped knock a few cycles long (Q = 3.3).
3. **The same phrase near extremality**: a = 1 − 10⁻⁵. Each note rings like a
   bell, with a decay time of about half a second at middle C and longer in
   the bass.
4. **Equal masses, then lopsided (q = 8)**: C3, G3, C4 and E4 at a = 0.99,
   seen at 60°. Equal masses leave the odd-m modes silent. At q = 8 the
   (2,1) and (3,3) modes come in, the (3,3,0) at 1.52 times the pitch.
5. **Face-on, then edge-on (listen in stereo)**: E3, B3 and E4 at a = 0.999.
   The left channel is h₊ and the right h×. Face-on, the polarisation is
   circular: both channels ring equally, 90° apart. Edge-on it is linear: the
   (2,2) mode, the note's pitch, is gone from the right channel.
6. **Inspiral, merger and ringdown**: A2, E3, A3, E4 and A4 with the inspiral
   on, starting 1.3 octaves below the innermost stable orbit. Each note
   chirps up through the merger into its ring: the LIGO "whoop".

Regenerate the demos with `node tools/render-blackhole.mjs`. Run the tests
with `node test/blackhole-tests.mjs`.

## Files

```
blackhole/index.html, style.css            page
blackhole/src/blackhole-instrument.js      the instrument for every host: parameters, engine, output chain
blackhole/src/ringdown-params.js           parameters and presets
blackhole/src/ringdown-main.js             page wiring and views
blackhole/src/ringdown-viz.js              QNM plane, Kerr cross-section, strain and spectrum
blackhole/src/qnm.js                       Kerr quasinormal modes by Leaver's method, which makes the table
blackhole/data/qnm-table.json              the table: every mode from a = 0 to 1 − 10⁻⁶
blackhole/src/blackhole-wasm.js            the engine and model as WebAssembly (blackhole/wasm/blackhole.wasm)
blackhole/src/blackhole-tour.js            the tour
native/instruments/blackhole/              the physics in C++: model (masses, mode amplitudes, spheroidal harmonics) and engine (ringdowns, inspiral)
test/blackhole-tests.mjs                   node test/blackhole-tests.mjs
tools/qnm-table.mjs                        node tools/qnm-table.mjs → the table and its C++ copy
tools/blackhole-native-table.mjs           the table as a C++ header (native/instruments/blackhole/qnm-table.h)
tools/render-blackhole.mjs                 node tools/render-blackhole.mjs → examples/blackhole/
```

## Simplifications

* Mode phases are fixed rather than taken from NR. The plunge's shorter clock for
  a lopsided pair is a scaling law, not a fit, and the whole chirp is one tone, the
  (2,2) wave's: the higher modes come in only with the ringdown.
* Two weak tones of a real merger are left out: the (3,2,0) mode, 30 dB below
  (2,2,0) for equal masses and 20 dB at q = 8, and the second-order tone that
  Einstein's equations make at exactly twice (2,2,0), about 17 dB below it at the
  peak for equal masses and dying twice as fast (Cheung et al. 2023).
* The ring ends as its modes do. A real one gives way at last to a tail that
  falls as a power of time (Price 1972), seen in simulated head-on mergers from
  about 140 M after the peak (De Amicis et al. 2024), 45 ms at middle C. It doesn't
  oscillate, so there is nothing of it to hear.
* The excitation model is extrapolated wherever spin and mass ratio are off
  the non-spinning curve it was fitted on (see above). Numerical-relativity
  remnants reach spins of about 0.95 at most, so near-extremal holes are far
  outside anything a merger is known to make. The QNMs themselves are exact
  at every spin.
* Press's stream drives each mode in step with it, a stylised accretion:
  real infall would ring the modes with a random, broadband forcing.

## In C++

The engine and model are C++, run as WebAssembly on this page, where the
views (the QNM plane, the strain plot, the black hole's numbers) call them
too. The mod wheel raises the spin from where it stands toward 1 − 10⁻⁶. The
Leaver table is the same one, converted number for number to a C++ header
(`tools/blackhole-native-table.mjs`); a key's voice is cheap to build from it
(a few microseconds, no solving), so the engine builds it as a note starts,
the same voice the views show. The Leaver solver (`src/qnm.js`, which makes
the table) stays in JavaScript; the tests check the C++ against it and
against the literature. Ten twelve-mode voices take about 1–2 % of a core in
C++. The port is in `native/instruments/blackhole/`, its WebAssembly in
`blackhole/wasm/` (wrapped by `blackhole/src/blackhole-wasm.js`).

## Quality

A ringdown costs little, so the Quality setting (for phones and older computers) only lowers how
many black holes ring at once: 24 at Medium and 12 at Low (High 48); past that the quietest fades
out in about 10 ms. Each note sounds exactly as at High. The inspiral's chirp, the costliest part
of a note, is left whole.

## Prior art and references

### The original source: black holes and their ringing

* Regge, T. & Wheeler, J. A. (1957). "Stability of a Schwarzschild
  singularity." *Phys. Rev.* 108, 1063–1069.
  [doi:10.1103/PhysRev.108.1063](https://doi.org/10.1103/PhysRev.108.1063)
* Kerr, R. P. (1963). "Gravitational field of a spinning mass as an example
  of algebraically special metrics." *Phys. Rev. Lett.* 11, 237–238.
  [doi:10.1103/PhysRevLett.11.237](https://doi.org/10.1103/PhysRevLett.11.237)
* Vishveshwara, C. V. (1970). "Scattering of gravitational radiation by a
  Schwarzschild black-hole." *Nature* 227, 936–938.
  [doi:10.1038/227936a0](https://doi.org/10.1038/227936a0). The damped
  ringing of a scattered wave packet.
* Press, W. H. (1971). "Long wave trains of gravitational waves from a
  vibrating black hole." *Astrophys. J.* 170, L105.
  [doi:10.1086/180849](https://doi.org/10.1086/180849)
* Teukolsky, S. A. (1972). "Rotating black holes: separable wave equations
  for gravitational and electromagnetic perturbations." *Phys. Rev. Lett.*
  29, 1114–1118.
  [doi:10.1103/PhysRevLett.29.1114](https://doi.org/10.1103/PhysRevLett.29.1114)
* Teukolsky, S. A. (1973). "Perturbations of a rotating black hole. I.
  Fundamental equations for gravitational, electromagnetic, and
  neutrino-field perturbations." *Astrophys. J.* 185, 635.
  [doi:10.1086/152444](https://doi.org/10.1086/152444)
* Chandrasekhar, S. & Detweiler, S. (1975). "The quasi-normal modes of the
  Schwarzschild black hole." *Proc. R. Soc. Lond. A* 344, 441–452.
  [doi:10.1098/rspa.1975.0112](https://doi.org/10.1098/rspa.1975.0112)
* Abbott, B. P. et al. (LIGO Scientific and Virgo Collaborations) (2016).
  "Observation of gravitational waves from a binary black hole merger."
  *Phys. Rev. Lett.* 116, 061102.
  [doi:10.1103/PhysRevLett.116.061102](https://doi.org/10.1103/PhysRevLett.116.061102)
* Abbott, B. P. et al. (2016). "Properties of the binary black hole merger
  GW150914." *Phys. Rev. Lett.* 116, 241102.
  [doi:10.1103/PhysRevLett.116.241102](https://doi.org/10.1103/PhysRevLett.116.241102).
  The remnant's 62 M☉ and spin 0.67 quoted above.

### The physics

**Computing the modes**

* Detweiler, S. (1980). "Black holes and gravitational waves. III. The
  resonant frequencies of rotating holes." *Astrophys. J.* 239, 292.
  [doi:10.1086/158109](https://doi.org/10.1086/158109)
* Leaver, E. W. (1985). "An analytic representation for the quasi-normal
  modes of Kerr black holes." *Proc. R. Soc. Lond. A* 402, 285–298.
  [doi:10.1098/rspa.1985.0119](https://doi.org/10.1098/rspa.1985.0119). The
  continued-fraction method `src/qnm.js` implements.
* Echeverria, F. (1989). "Gravitational-wave measurements of the mass and
  angular momentum of a black hole." *Phys. Rev. D* 40, 3194–3203.
  [doi:10.1103/PhysRevD.40.3194](https://doi.org/10.1103/PhysRevD.40.3194)
* Kokkotas, K. D. & Schmidt, B. G. (1999). "Quasi-normal modes of stars and
  black holes." *Living Rev. Relativ.* 2, 2.
  [doi:10.12942/lrr-1999-2](https://doi.org/10.12942/lrr-1999-2)
* Nollert, H.-P. (1999). "Quasinormal modes: the characteristic 'sound' of
  black holes and neutron stars." *Class. Quantum Grav.* 16, R159–R216.
  [doi:10.1088/0264-9381/16/12/201](https://doi.org/10.1088/0264-9381/16/12/201)
* Dreyer, O., Kelly, B., Krishnan, B., Finn, L. S., Garrison, D. &
  Lopez-Aleman, R. (2004). "Black-hole spectroscopy: testing general
  relativity through gravitational-wave observations." *Class. Quantum
  Grav.* 21, 787–803.
  [doi:10.1088/0264-9381/21/4/003](https://doi.org/10.1088/0264-9381/21/4/003)
* Berti, E., Cardoso, V. & Will, C. M. (2006). "Gravitational-wave
  spectroscopy of massive black holes with the space interferometer LISA."
  *Phys. Rev. D* 73, 064030.
  [doi:10.1103/PhysRevD.73.064030](https://doi.org/10.1103/PhysRevD.73.064030).
  Tables II and V are the test values above.
* Hod, S. (2008). "Slow relaxation of rapidly rotating black holes."
  *Phys. Rev. D* 78, 084035.
  [doi:10.1103/PhysRevD.78.084035](https://doi.org/10.1103/PhysRevD.78.084035)
* Berti, E., Cardoso, V. & Starinets, A. O. (2009). "Quasinormal modes of
  black holes and black branes." *Class. Quantum Grav.* 26, 163001.
  [doi:10.1088/0264-9381/26/16/163001](https://doi.org/10.1088/0264-9381/26/16/163001)
* Yang, H., Zhang, F., Zimmerman, A., Nichols, D. A., Berti, E. & Chen, Y.
  (2013). "Branching of quasinormal modes for nearly extremal Kerr black
  holes." *Phys. Rev. D* 87, 041502.
  [doi:10.1103/PhysRevD.87.041502](https://doi.org/10.1103/PhysRevD.87.041502)
* Cook, G. B. & Zalutskiy, M. (2014). "Gravitational perturbations of the
  Kerr geometry: High-accuracy study." *Phys. Rev. D* 90, 124021.
  [doi:10.1103/PhysRevD.90.124021](https://doi.org/10.1103/PhysRevD.90.124021)
* Hughes, S. A. (2000). "Evolution of circular, nonequatorial orbits of Kerr
  black holes due to gravitational-wave emission." *Phys. Rev. D* 61, 084004.
  Spheroidal harmonics as sums of spherical ones.
  [doi:10.1103/PhysRevD.61.084004](https://doi.org/10.1103/PhysRevD.61.084004)

**Exciting the modes and the inspiral**

* Peters, P. C. & Mathews, J. (1963). "Gravitational radiation from point
  masses in a Keplerian orbit." *Phys. Rev.* 131, 435–440.
  [doi:10.1103/PhysRev.131.435](https://doi.org/10.1103/PhysRev.131.435)
* Peters, P. C. (1964). "Gravitational radiation and the motion of two point
  masses." *Phys. Rev.* 136, B1224–B1232.
  [doi:10.1103/PhysRev.136.B1224](https://doi.org/10.1103/PhysRev.136.B1224).
  With Peters & Mathews, the leading-order chirp.
* Newman, E. T. & Penrose, R. (1966). "Note on the Bondi-Metzner-Sachs
  group." *J. Math. Phys.* 7, 863–870.
  [doi:10.1063/1.1931221](https://doi.org/10.1063/1.1931221); Goldberg,
  J. N., Macfarlane, A. J., Newman, E. T., Rohrlich, F. & Sudarshan,
  E. C. G. (1967). "Spin-s spherical harmonics and ð." *J. Math. Phys.* 8,
  2155–2161. [doi:10.1063/1.1705135](https://doi.org/10.1063/1.1705135).
  Spin-weighted spherical harmonics.
* Bardeen, J. M., Press, W. H. & Teukolsky, S. A. (1972). "Rotating black
  holes: locally nonrotating frames, energy extraction, and scalar
  synchrotron radiation." *Astrophys. J.* 178, 347.
  [doi:10.1086/151796](https://doi.org/10.1086/151796). Innermost stable
  circular orbits.
* Ori, A. & Thorne, K. S. (2000). "Transition from inspiral to plunge for a
  compact body in a circular equatorial orbit around a massive, spinning black
  hole." *Phys. Rev. D* 62, 124022.
  [arXiv:gr-qc/0003032](https://arxiv.org/abs/gr-qc/0003032)
* McWilliams, S. T. (2019). "Analytical black-hole binary merger waveforms."
  *Phys. Rev. Lett.* 122, 191102.
  [arXiv:1810.00040](https://arxiv.org/abs/1810.00040). The merger's frequency and
  amplitude (its Eqs. 5–9).
* LIGO Scientific Collaboration. "Data release for event GW150914."
  [GWOSC](https://gwosc.org/events/GW150914/). The relativity waveform of the
  discovery paper's Fig. 2, which the chirp is checked against.
* Buonanno, A., Cook, G. B. & Pretorius, F. (2007). "Inspiral, merger, and
  ring-down of equal-mass black-hole binaries." *Phys. Rev. D* 75, 124018.
  [doi:10.1103/PhysRevD.75.124018](https://doi.org/10.1103/PhysRevD.75.124018)
* Kamaretsos, I., Hannam, M., Husa, S. & Sathyaprakash, B. S. (2012).
  "Black-hole hair loss: Learning about binary progenitors from ringdown
  signals." *Phys. Rev. D* 85, 024018.
  [doi:10.1103/PhysRevD.85.024018](https://doi.org/10.1103/PhysRevD.85.024018)
* Gossan, S., Veitch, J. & Sathyaprakash, B. S. (2012). "Bayesian model
  selection for testing the no-hair theorem with black hole ringdowns."
  *Phys. Rev. D* 85, 124056.
  [doi:10.1103/PhysRevD.85.124056](https://doi.org/10.1103/PhysRevD.85.124056).
  The amplitude fits in ν used here (their Eqs. 5–8).
* Kamaretsos, I., Hannam, M. & Sathyaprakash, B. S. (2012). "Is black-hole
  ringdown a memory of its progenitor?" *Phys. Rev. Lett.* 109, 141102.
  [doi:10.1103/PhysRevLett.109.141102](https://doi.org/10.1103/PhysRevLett.109.141102)

* Cheung, M. H.-Y., Berti, E., Baibhav, V. & Cotesta, R. (2023). "Extracting linear and nonlinear quasinormal
  modes from black hole merger simulations."
  [arXiv:2310.04489](https://arxiv.org/abs/2310.04489). The amplitudes these are
  compared with, and the second-order tone.
* Price, R. H. (1972). "Nonspherical perturbations of relativistic gravitational
  collapse. I. Scalar and gravitational perturbations." *Phys. Rev. D* 5, 2419–2438.
  [doi:10.1103/PhysRevD.5.2419](https://doi.org/10.1103/PhysRevD.5.2419)
* De Amicis, M. et al. (2024). "Late-time tails in nonlinear evolutions of
  merging black holes." [arXiv:2412.06887](https://arxiv.org/abs/2412.06887)

**Ringdowns observed**

* Abbott, B. P. et al. (2016). "Tests of general relativity with GW150914."
  *Phys. Rev. Lett.* 116, 221101.
  [doi:10.1103/PhysRevLett.116.221101](https://doi.org/10.1103/PhysRevLett.116.221101)
* Isi, M., Giesler, M., Farr, W. M., Scheel, M. A. & Teukolsky, S. A.
  (2019). "Testing the no-hair theorem with GW150914." *Phys. Rev. Lett.*
  123, 111102.
  [doi:10.1103/PhysRevLett.123.111102](https://doi.org/10.1103/PhysRevLett.123.111102)
* Giesler, M., Isi, M., Scheel, M. A. & Teukolsky, S. A. (2019). "Black hole
  ringdown: the importance of overtones." *Phys. Rev. X* 9, 041060.
  [doi:10.1103/PhysRevX.9.041060](https://doi.org/10.1103/PhysRevX.9.041060)
* Abbott, R. et al. (2021). "Tests of general relativity with binary black
  holes from the second LIGO-Virgo gravitational-wave transient catalog."
  *Phys. Rev. D* 103, 122002.
  [doi:10.1103/PhysRevD.103.122002](https://doi.org/10.1103/PhysRevD.103.122002)
* Abbott, R. et al. (LIGO, Virgo and KAGRA Collaborations) (2025). "Tests of
  general relativity with GWTC-3." *Phys. Rev. D* 112, 084080.
  [doi:10.1103/PhysRevD.112.084080](https://doi.org/10.1103/PhysRevD.112.084080)
* Abac, A. G. et al. (LIGO, Virgo and KAGRA Collaborations) (2025).
  "GW250114: Testing Hawking's area law and the Kerr nature of black
  holes." *Phys. Rev. Lett.* 135, 111403.
  [doi:10.1103/kw5g-d732](https://doi.org/10.1103/kw5g-d732)

### Earlier software, audio and sonifications

**Software for the same computation**

* Stein, L. C. (2019). "qnm: A Python package for calculating Kerr
  quasinormal modes, separation constants, and spherical-spheroidal mixing
  coefficients." *J. Open Source Softw.* 4(42), 1683.
  [doi:10.21105/joss.01683](https://doi.org/10.21105/joss.01683).
  [Code](https://github.com/duetosymmetry/qnm): a Leaver solver with
  Cook and Zalutskiy's spectral treatment of the angular equation.
* [Ringdown data and routines](https://centra.tecnico.ulisboa.pt/network/grit/files/ringdown/)
  (E. Berti, CENTRA, Técnico Lisboa): tabulated Kerr quasinormal
  frequencies and separation constants, accompanying Berti, Cardoso & Will
  (2006) and Berti, Cardoso & Starinets (2009).
* [QNM](https://bhptoolkit.org/modules/qnm-mathematica/) (Black Hole
  Perturbation Toolkit): a Mathematica package for Teukolsky quasinormal
  modes of Schwarzschild and Kerr holes, with a Leaver option.
* [pyRing](https://lscsoft.docs.ligo.org/pyring/) (G. Carullo, W. Del
  Pozzo and J. Veitch): time-domain Bayesian inference for black-hole
  ringdowns.
* [ringdown](https://github.com/maxisi/ringdown) (M. Isi and W. M. Farr):
  Bayesian analysis of black-hole ringdowns in gravitational-wave data;
  Isi & Farr (2021), "Analyzing black-hole ringdowns",
  [arXiv:2107.05609](https://arxiv.org/abs/2107.05609).

**Gravitational waves as sound**

* [The Sound of Two Black Holes Colliding](https://www.ligo.caltech.edu/video/ligo20160211v2)
  (LIGO Lab, Caltech, 2016): GW150914 at its true frequencies and shifted
  up into the audible range.
* [GW250114 vs. GW150914 audio](https://www.ligo.caltech.edu/video/ligo20250910v1)
  (LIGO Lab, Caltech; D. Davis, 2025): both signals at their original
  pitch and raised by 30 %.
* [Audio files](https://gwosc.org/audio/) (Gravitational Wave Open Science
  Center): sound files of detected events, with the matching templates.
* [Sounds of Spacetime](https://www.soundsofspacetime.org/) (M. Favata and
  students, Montclair State University): an audio guide to the
  gravitational waves of coalescing binaries.
* Hughes, S. A. (2003). "Listening to the universe with gravitational-wave
  astronomy." *Ann. Phys.* 303, 142–178.
  [doi:10.1016/S0003-4916(02)00025-8](https://doi.org/10.1016/S0003-4916%2802%2900025-8).
  His [gravitational-wave sounds](https://web.mit.edu/sahughes/www/sounds.html)
  include inspirals into Kerr black holes.
* [Black Hole Hunter](https://www.blackholehunter.org/) (Cardiff University
  Gravitational Physics Group): a game of picking out a black-hole signal
  by ear in detector noise.
* Valle, A. & Korol, V. (2022). "For LISA. A piano-based sonification
  project of gravitational waves."
  [arXiv:2202.04621](https://arxiv.org/abs/2202.04621)
