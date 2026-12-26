# ABRACADABRA

A dark-matter search as a keyboard. If the dark matter of our Galaxy is an
**axion**, a very light particle first proposed to explain why the strong force
keeps time reversal, then it fills the room you are in as a classical field
oscillating at its mass, m c²/h: a few hundred kilohertz for an axion of a
nano-electronvolt. Through its tiny coupling to photons it turns a magnet's
field into an oscillating **effective current**. ABRACADABRA (A Broadband/
Resonant Approach to Cosmic Axion Detection with an Amplifying B-field Ring
Apparatus; Kahn, Safdi and Thaler, 2016) puts that current where it can be
seen: in a **toroidal magnet** it circles the hole in the middle, as the field
does, and so threads an oscillating magnetic flux through a **pickup loop** in
the hole, where the magnet itself has no field at all. A **SQUID** reads that
flux. ABRACADABRA-10 cm, the prototype at MIT, ran in 2018 and 2020 and found
no axion between 0.31 and 8.3 neV.

Here every key is that experiment in a universe whose axion has the **key's
mass**: its frequency in kilohertz is the note's in hertz (A4 is an axion of
1.82 neV, at 440 kHz). Only the frequency is moved. The axion is not one wave
but a sum of many, one for every speed of the dark matter in the Galaxy's halo,
each a little sharp by v²/2c², so its line is about a millionth of its
frequency wide: in real hertz, the same in the note. So the tone is not steady:
its **amplitude wanders**, Rayleigh-distributed, swelling and fading over the
axion's coherence time, 1.3 s at A4, 20 s at A0, 0.13 s
at C8. A key charges its toroid (the velocity is how far); the
SQUID's **noise** hisses around each note, per hertz as in the experiment; and
the axion's **coupling** decides whether you hear it or only the hiss. Nothing
is sampled: the flux is ABRACADABRA-10 cm's own formula and numbers, the halo
is the Standard Halo Model, and the tests check them against Ampère's law,
the experiment's own reach and the halo's statistics.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/abracadabra/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (A0–C8): charge that key's toroid and listen to its axion |
| `←` `→` | octave |
| `↑` `↓` | velocity: how far the computer keys charge the magnet |
| `Space` | keep the magnets charged after the keys come up |
| MIDI | notes, velocity (the magnet's charge), sustain pedal (CC64), **mod wheel = the halo's speed**, MPE (each key's own halo, by CC74) |
| Touch | as the keys |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| ABRACADABRA-10 cm and a strongly coupled axion | if dark matter is a field, it hums: hold a chord and hear each note swell and fade by chance |
| A slow magnet: notes that charge up | a magnet that takes a second or two to charge: the notes charge up with it |
| At the CAST limit: lost in the SQUID's noise | the strength real experiments still allow: there is a note in there, lost in the hiss |
| A meter-scale toroid at 5 T hears it | the same weak signal in a much bigger magnet: it comes back |
| The S1 stream: a second line over the swells | a stream of dark matter crossing ours: a second tone, and a beat |
| The Coma cluster's halo: a band of noise | dark matter moving much faster, as in a cluster of galaxies: the note blurs into noise |
| Glass harmonica: a cold halo, a slow magnet | slow-moving dark matter: steady tones, like glass |
| Wind that knows the key | moving so fast that only wind is left, and it still follows the keys |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The axion and the effective current

An axion field a couples to photons through the term g a E·B, with g, the
coupling, in GeV⁻¹. As dark matter of density ρ it is a field oscillating at its
mass, a(t) = (√2ρ / m) cos(m t) (natural units, ħ = c = 1), and in a static
magnetic field B the coupling acts as a current,

  J_eff = g √2ρ cos(m t) B

which Maxwell's equations treat like any other (Sikivie 1983; Kahn, Safdi and
Thaler 2016). With the Standard Halo Model's ρ = 0.4 GeV/cm³, g √ρ is
8.9×10⁻¹⁶ m⁻¹ for g = 10⁻¹⁰ GeV⁻¹ (in SI, √ρ g ÷ ħc): the induced field is
that times the magnet's, times a length of the size of the magnet. It does not
depend on the axion's mass, which is what makes a broadband search possible.

An axion of mass m oscillates at

  f = m c² / h = 241.8 kHz × (m / 1 neV)

and the keyboard puts each key's axion at 1000 times the key's frequency: A0
is 27.5 kHz (0.114 neV), A4 440 kHz (1.82 neV), C8 4.19 MHz (17.3 neV).
ABRACADABRA-10 cm searched 75 kHz to 2 MHz (0.31 to 8.3 neV), D♯2 to B6.

### 2. The toroid and the pickup

The toroid's field circles inside it, B = B_max R / r between its inner radius
R and outer radius R_o, and nowhere else. The effective current circles with
it: an azimuthal current filling the toroid, like a thick, short solenoid, whose
own field threads the hole. The flux through a loop of radius a in the hole is
the effective current times the mutual inductance M(a; r, z) of the loop and
each circle of it (Maxwell's, by elliptic integrals),

  Φ = g √2ρ cos(m t) B_max ∫∫ M(a; r, z) (R / r) dr dz ≡ g √2ρ cos(m t) B_max 𝒢 V

and ABRACADABRA-10 cm (Ouellet et al. 2019) gives it as Φ_rms = g √ρ 𝒢 V B_max:
its toroid runs from R = 3 cm to 6 cm and is 12 cm tall, with a field volume
V = 890 cm³ and B_max = 1 T at its inner radius; its pickup is a loop 2.01 cm in
radius in the middle of the hole, and COMSOL gives 𝒢 = 0.027. For
g = 1.4×10⁻¹⁰ GeV⁻¹, its best limit in 2019, that is 1.4×10⁻⁵ Φ₀ through the
pickup. The model computes the same integral for a toroid of rectangular cross
section (Gauss–Legendre over r and z, K and E by the arithmetic–geometric mean):
for ABRACADABRA-10 cm's dimensions it gives 𝒢 V = 21.6 cm³, a tenth below
COMSOL's 0.027 × 890 = 24.0 cm³ (the real windings are rounded, so they hold 890
cm³ where the rectangle holds 1018, and the shield changes the field a little;
COMSOL has both), and for a tall toroid exactly what Ampère's law gives,
π a² R ln(R_o / R).
The engine uses the experiment's 𝒢 V, and scales it as the volume for a toroid
of another size (pickup and all scaled alike).

The pickup feeds the SQUID through a transformer: the flux at the SQUID is
M_in / L_T of the pickup's, with M_in = 2.52 nH the SQUID's input coupling and
L_T = 3.3 μH the pickup circuit's measured inductance, so 1/1300 of it: 0.011
μΦ₀ for that limit coupling.

### 3. The halo, the line and the coherence time

The dark matter is not still: in the Standard Halo Model (Drukier, Freese and
Spergel 1986) its velocities are a Maxwellian with speed parameter v₀ =
220 km/s, through which the lab moves at v_lab = 232 km/s, so the speeds seen in
the lab follow

  f(v) = v [exp(−(v − v_lab)²/v₀²) − exp(−(v + v_lab)²/v₀²)] / (√π v₀ v_lab)

Each speed is an axion of energy m c² (1 + v²/2c²), so the field is a sum of
waves, each sharp of m c²/h by f v²/2c²: a one-sided line whose mean is
f (v_lab² + 3/2 v₀²)/2c², 7×10⁻⁷ of the frequency (0.31 Hz at A4), and whose
spread is f √(2 v_lab² v₀² + 3/2 v₀⁴)/2c².

The waves' phases are random, so the field is Gaussian (Foster, Rodd and Safdi
2018): its amplitude is Rayleigh-distributed and its power exponential. Its
autocorrelation is the line's characteristic function, whose size a time t apart
is that of a noncentral χ² with three degrees of freedom,

  |Γ(t)| = (1 + x²)^(−3/4) exp[−(v_lab²/v₀²) x² / (1 + x²)],  x = π f (v₀/c)² t

so it holds its phase and amplitude only for a **coherence time**, which the
readout gives as the time |Γ| takes to fall to 1/e: 1.27 s at A4 (about 560 000
cycles), 20 s at A0, 0.13 s at C8. Each key's
field is 64 waves, each a speed drawn from the halo (three Gaussian velocities
about the lab's) with a complex Gaussian amplitude, so their sum is Gaussian
whatever their number; the tests check the speeds' moments, the power's
exponential law and the autocorrelation against the line's characteristic
function. The field lives on while the key is up: each key's waves keep their
phases, carried on to the moment it is struck again.

A **stream** is dark matter that has not mixed into the halo yet, the debris of
a small galaxy ours has torn apart, crossing the lab together. O'Hare and Green
(2017) take one at 400 km/s in the Galaxy, 20 km/s across and 5 % of the
density, which crosses the lab at 420 km/s: 16 more waves, from 20 km/s about
the stream's speed, give it a second line, narrower (so steadier) than the
halo's, which beats against it. The two beat at the difference of their
frequencies, f |v_str² − v_lab² − 3/2 v₀²| / 2c², least where the stream crosses
at the halo's own rms speed, 356 km/s.

### 4. The SQUID and the noise

ABRACADABRA-10 cm's noise between 100 and 850 kHz was the SQUID's own flux
noise, about 1 μΦ₀/√Hz. Here each key has a listening channel around its note, a
band-pass of Q 8 (an eighth of the note wide), fed white noise of that density:
its noise bandwidth is π f / 16, so the noise in it is noise × √(π f / 16), 9.3
μΦ₀ at A4, wider and louder for higher notes. Since the note's hertz are the
axion's hertz moved, not scaled, the signal-to-noise ratio you hear in a band
is the one the experiment would have in a band as wide around the axion's
frequency.

The readout's gain puts the louder of the axion's flux (at full charge) and
the channel's noise at the same level, so a strongly coupled axion is a tone
over a faint hiss and a weakly coupled one a faint tone in the hiss: at the
default, g = 5×10⁻⁷ GeV⁻¹, the axion's flux at the SQUID is 39 μΦ₀ against the
noise's 9.3 at A4. At the CAST limit, 6.6×10⁻¹¹, it is 0.005 μΦ₀ and lost;
ABRACADABRA-10 cm found its limits by averaging spectra for 28 days (2.45×10⁶
s), as the search view does for as long as a key is held: by the radiometer
equation, SNR = (Φ² / S) √(T / Δf), its numbers reach 3.8×10⁻¹⁰ GeV⁻¹ at 750 kHz (the tests
check this is within three times its published 1.4×10⁻¹⁰, whose analysis was a
full likelihood).

### 5. The resonant readout

The R in the name stands for *resonant*: Kahn, Safdi and Thaler (2016) proposed two readouts,
and ABRACADABRA-10 cm was built with the broadband one. Set **Readout** to *Resonant* and a capacitor
tunes the pickup's circuit, of inductance L_T, to the key's axion. The flux Φ then drives a
current not of Φ/L_T but of QΦ/L_T, at resonance; a wave δ off it gets less, by
1/√(1 + (2Qδ/f)²); and the current takes τ = Q/πf to build up or to die away.

The axion gains Q, a million at the default, but the circuit has a resistance R = ωL_T/Q, and at
the 1.2 K of the magnet it is noisy. Johnson's 4k_BTR through the same resonance leaves

  ½ L_T ⟨I²⟩ = ½ k_B T,

whatever Q and f are: 2700 μΦ₀ at the SQUID, far above the SQUID's own 9. So the race is between
Q and heat. At the CAST limit an axion at A4 is 65 dB under the noise of the broadband channel; in the
circuit it is 14 dB under at Q = 10⁵ and 2 dB over at 10⁶ (at the 0.1 K the proposal assumed, it would be
13 dB over). More Q would not help as much: 10⁶ is already as narrow as the axion's line, so part of the
line falls outside the circuit's curve, and the response, 0.99 at 10⁵, is 0.68. A hot halo's line is far wider
than the circuit, and mostly missed.

What you hear is a key that rings. Notes speak slowly and ring on after the magnet is
empty, by 1/e in 0.72 s at A4 and in four times that two octaves down. Between the
axion's swells is the circuit's hum, which wanders like the axion does, in a band as narrow and on the same note: by
ear the two can hardly be told apart. The search view shows the hum as a dashed hump under the axion's line, and
the axion a little to its right, as heavy as its motion makes it. This is why the real experiment has to
measure its noise so well.

### 6. The magnet, and playing

A key charges its toroid to its velocity's share of the field at a steady rate
(a superconducting magnet charges at a fixed dI/dt), over the ramp time, and
discharges it when the key and the pedal let go. The axion was there all
along: the magnet makes it heard, so a note starts at whatever its field is
doing then, loud or nearly silent, and a key struck again within its coherence
time finds the field where it left it.

The mod wheel heats the halo, up to 2000 km/s, and an MPE controller's slide
heats each key's own. A hotter halo is also sharper, since a speed only ever adds
to the axion's frequency: 1 cent at 220 km/s, 30 at a galaxy cluster's 1430, 57 at
2000 and 126 at 3000. The axion's mass does not bend, so the pitch wheel does
nothing; with *Glide* on (off to start), an MPE note's own bend moves it by up to
10 cents, a Doppler shift.

## What to listen for

- **Swells.** Hold a chord: each note grows and fades on its own, every two or
  three seconds in the middle of the keyboard, as its waves drift in and out of
  step. Low notes hold still for many seconds; high ones flicker.
- **Into the noise.** Turn the coupling down: the tone stays put and the hiss
  rises over it until, somewhere below 10⁻⁷ GeV⁻¹, it is gone. Then make the
  toroid a meter across and give it 5 T: an axion at the CAST limit comes
  back.
- **The search.** In the search view, hold a key with a faint axion: the
  averaged spectrum's noise calms as the square root of the time, and a line
  rises out of it just above the axion's rest frequency. Each spectrum is four
  seconds under a Hann window, so its bins are a quarter of a hertz apart and a
  wave shows in the two beside its own as well; the curve is what the halo's line
  gives through that window, and the σ in the readout allow for the noise the
  bins share.
- **Hot and cold halos.** A cold halo (40 km/s) is a steady tone; a galaxy
  cluster's (1430 km/s) blurs it into a band of noise, a sixth of a tone sharp.
- **A stream** beats against the halo's line: a steady wobble, slow on low keys, and
  a second line in the search view from about C6 up, where the two stand far enough
  apart for it.
- **The resonant readout.** Choose *Resonant readout: the CAST limit's axion heard*, and hold a key with the
  search view open: a line rises over the hump of the circuit's hum. Lower the Circuit Q and the line
  sinks into it.
- **A slow magnet** makes every note charge up, its timbre the field's of the
  moment.

## Background vibrations

The dilution refrigerator that cools the magnet is itself cooled by a pulse-tube cooler, whose
rotary valve lets helium at high pressure into the cold head and out again 1.4 times a second, and
its thump is one of the experiment's main sources of vibration (Ouellet et al. 2019). **Pulse-tube
cooler**, last among the instrument's own controls, lets you hear it beside the axions: the
valve's thunk, the gas's hiss in and its sigh out half a cycle later, and the valve's motor
ticking. *Cooler's rate* slows it down or speeds it up.

It is a sound of the page's (`shared/vibrations.js`), drawn from Web Audio nodes, not part of the
model: it does not shake the pickup you hear. It is off when the page opens, and its settings stay
in this browser, in no preset or link.

## Files

```
abracadabra/index.html, style.css            page
abracadabra/src/abracadabra-params.js        parameters and presets
abracadabra/src/abracadabra-instrument.js    the descriptor: everything but the page
abracadabra/src/abracadabra-main.js          page wiring and views
abracadabra/src/abracadabra-search.js        the search view's spectra and the curve through them
abracadabra/src/abracadabra-wasm.js          the engine and model, the C++ as WebAssembly (abracadabra/wasm/abracadabra.wasm)
native/instruments/abracadabra/              the physics in C++: model, engine, reference (plugins and WebAssembly)
test/abracadabra-tests.mjs                   node test/abracadabra-tests.mjs (31 tests, about 6 s)
tools/render-abracadabra.mjs                 node tools/render-abracadabra.mjs → examples/abracadabra/
```

## Simplifications

- The axion's frequency is moved down a thousandfold to the keyboard; its
  line, the SQUID's noise and every time are left in real hertz and seconds.
  Moving it down is a heterodyne per key (what a receiver's mixer does), not a
  recording slowed down: that would stretch the coherence time a thousandfold
  too.
- The flux and the coupling to the SQUID are ABRACADABRA-10 cm's Run 1
  (𝒢 = 0.027, L_T = 3.3 μH). A larger toroid keeps the same readout circuit;
  a real one would match its pickup's inductance to the SQUID.
- The noise is the SQUID's white floor alone: no vibration below 100 kHz, no
  narrow interference lines above 1 MHz as the experiment saw, no thermal noise
  of the magnet (the resonant circuit's is in).
- The field is 64 waves (and 16 for a stream) per key, not infinitely many:
  enough for its statistics, and redrawn for each key once, when the engine
  starts. The halo has no escape speed and no annual modulation.
- The resonant circuit is tuned to each key's axion from the start, as if the search had already found
  its mass; a real one steps slowly through the masses, a bandwidth at a time. The SQUID follows
  any current without going out of its range, and adds no back-action. When the magnet is empty the hum stops being
  renewed, so that the note can end.
- Each listening channel is a second-order band-pass: its skirts let a little
  hiss through far from the note.

## Quality

High plays 64 halo waves and 16 stream waves per key, and up to 24 keys at
once. Medium plays 32 and 8, and 16 keys; Low 16 and 4, and 10 keys (the
let-go key with the least field goes first). The field stays Gaussian at every
level (its waves' amplitudes are Gaussian), so a note's level and its line are
the same; only how finely its swells are drawn changes.

## Prior art and references

**The experiment**

* Y. Kahn, B. R. Safdi and J. Thaler, "Broadband and Resonant Approaches to
  Axion Dark Matter Detection", *Phys. Rev. Lett.* 117, 141801 (2016),
  [doi:10.1103/PhysRevLett.117.141801](https://doi.org/10.1103/PhysRevLett.117.141801):
  the toroid, the pickup in its hole, and the broadband and resonant readouts.
* J. L. Ouellet et al., "First Results from ABRACADABRA-10 cm: A Search for
  Sub-μeV Axion Dark Matter", *Phys. Rev. Lett.* 122, 121802 (2019),
  [doi:10.1103/PhysRevLett.122.121802](https://doi.org/10.1103/PhysRevLett.122.121802):
  the flux formula, the halo, the search and its limits.
* J. L. Ouellet et al., "Design and implementation of the ABRACADABRA-10 cm
  axion dark matter search", *Phys. Rev. D* 99, 052012 (2019),
  [doi:10.1103/PhysRevD.99.052012](https://doi.org/10.1103/PhysRevD.99.052012):
  the toroid, V, 𝒢, the pickup, M_in, L_T and the noise floor.
* C. P. Salemi et al., "Search for Low-Mass Axion Dark Matter with
  ABRACADABRA-10 cm", *Phys. Rev. Lett.* 127, 081801 (2021),
  [doi:10.1103/PhysRevLett.127.081801](https://doi.org/10.1103/PhysRevLett.127.081801):
  the second run's limit, 3.2×10⁻¹¹ GeV⁻¹ near 3 neV.

**The physics**

* R. D. Peccei and H. R. Quinn, "CP Conservation in the Presence of
  Pseudoparticles", *Phys. Rev. Lett.* 38, 1440 (1977),
  [doi:10.1103/PhysRevLett.38.1440](https://doi.org/10.1103/PhysRevLett.38.1440);
  S. Weinberg, "A New Light Boson?", *Phys. Rev. Lett.* 40, 223 (1978),
  [doi:10.1103/PhysRevLett.40.223](https://doi.org/10.1103/PhysRevLett.40.223);
  F. Wilczek, "Problem of Strong P and T Invariance in the Presence of
  Instantons", *Phys. Rev. Lett.* 40, 279 (1978),
  [doi:10.1103/PhysRevLett.40.279](https://doi.org/10.1103/PhysRevLett.40.279):
  the axion.
* P. Sikivie, "Experimental Tests of the 'Invisible' Axion", *Phys. Rev.
  Lett.* 51, 1415 (1983),
  [doi:10.1103/PhysRevLett.51.1415](https://doi.org/10.1103/PhysRevLett.51.1415):
  turning dark-matter axions into photons in a magnet.
* A. K. Drukier, K. Freese and D. N. Spergel, "Detecting cold dark-matter
  candidates", *Phys. Rev. D* 33, 3495 (1986),
  [doi:10.1103/PhysRevD.33.3495](https://doi.org/10.1103/PhysRevD.33.3495):
  the Standard Halo Model.
* C. A. J. O'Hare and A. M. Green, "Axion astronomy with microwave cavity
  experiments", *Phys. Rev. D* 95, 063017 (2017),
  [doi:10.1103/PhysRevD.95.063017](https://doi.org/10.1103/PhysRevD.95.063017):
  the lab-frame speed distribution and the benchmark stream.
* J. W. Foster, N. L. Rodd and B. R. Safdi, "Revealing the Dark Matter Halo
  with Axion Direct Detection", *Phys. Rev. D* 97, 123006 (2018),
  [doi:10.1103/PhysRevD.97.123006](https://doi.org/10.1103/PhysRevD.97.123006):
  the axion field as a Gaussian random field, its Rayleigh amplitudes.
* V. Anastassopoulos et al. (CAST), "New CAST limit on the axion–photon
  interaction", *Nature Physics* 13, 584 (2017),
  [doi:10.1038/nphys4109](https://doi.org/10.1038/nphys4109): g < 6.6×10⁻¹¹
  GeV⁻¹.
* G. Grilli di Cortona, E. Hardy, J. Pardo Vega and G. Villadoro, "The QCD
  axion, precisely", *JHEP* 01 (2016) 034,
  [doi:10.1007/JHEP01(2016)034](https://doi.org/10.1007/JHEP01(2016)034): the
  QCD axion's mass and coupling, for the KSVZ and DFSZ lines.
* J. C. Maxwell, *A Treatise on Electricity and Magnetism* (1873), §701: the
  mutual inductance of two coaxial circles.

**Other broadband and lumped-element searches**

* P. Sikivie, N. Sullivan and D. B. Tanner, "Proposal for Axion Dark Matter
  Detection Using an LC Circuit", *Phys. Rev. Lett.* 112, 131301 (2014),
  [doi:10.1103/PhysRevLett.112.131301](https://doi.org/10.1103/PhysRevLett.112.131301).
* N. Crisosto et al. (ADMX SLIC), "ADMX SLIC: Results from a Superconducting LC
  Circuit Investigating Cold Axions", *Phys. Rev. Lett.* 124, 241101 (2020),
  [doi:10.1103/PhysRevLett.124.241101](https://doi.org/10.1103/PhysRevLett.124.241101).
* A. V. Gramolin et al. (SHAFT), "Search for axion-like dark matter with
  ferromagnets", *Nature Physics* 17, 79 (2021),
  [arXiv:2003.03348](https://arxiv.org/abs/2003.03348): a toroid of
  ferromagnet.

**Earlier syntheses**

* We found no earlier musical instrument or sonification built on an axion
  search's signal. The search view follows how ABRACADABRA-10 cm averaged its
  spectra.
