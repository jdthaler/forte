# CUORE

Every key is one of the crystals of CUORE, the Cryogenic Underground
Observatory for Rare Events: a 5 cm cube of tellurium dioxide, 750 g of it,
held about ten thousandths of a degree above absolute zero in a copper frame
under the Gran Sasso mountain. CUORE has 988 of them, and each is a
calorimeter so cold that one particle stopping in it warms it measurably. It
is waiting for two electrons from a neutrinoless double beta decay of ¹³⁰Te,
which would leave exactly 2,528 keV in one crystal and show that the
neutrino is its own antiparticle.

A thermistor of germanium glued to each crystal turns the warming into a
voltage, and a heater glued beside it fires a known pulse of heat every few
minutes so the experiment can follow each crystal's gain. Here the heater is
the note. Each key's heater fires at the key's rate, and the crystal is
played sped up (1,320 times at the defaults), so each pulse of heat is one
cycle of the waveform: a sharp rise as the heat reaches the thermistor's
electrons, and a fall as it leaves through the Teflon clips. Every key's
pulses pass through the same bolometer, so its rise and fall are one filter
over the whole keyboard: the low keys' pulses stand apart and buzz, and the
high keys' pile up and round off. Cold, on long wires, the bolometer rings,
in the same band on every key, like a voice's formant. The mod wheel warms
the copper; velocity is the pulse's energy.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/cuore/>
(or locally, see the [main README](../README.md)).

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| A CUORE crystal at 10 mK | a crystal at a hundredth of a degree above absolute zero, warmed by a pulse of heat in every cycle |
| As cold as it goes, 7 mK: thin and sharp | colder still: thin and sharp |
| CUORE's first data, at 15 mK: dark and round | a little warmer: dark and round |
| 50 MeV in a small, warm crystal: hard keys saturate | play softly, then hard: a hard key overloads the thermometer, and the tone mellows |
| A choir's "ah": cold, on long wires | the resonance of long wires: a choir's "ah" |
| Overtone singing: a whistle over any drone | change notes and listen above them: a whistle stays where it is |
| Vowel bass: big pulses close together | play low: big pulses close together |
| The real heater: a pulse every 570 s on A4 | the real pace, a pulse every nine and a half minutes: sped up to a note, each is over in an instant, a thin buzz |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. A crystal at ten millikelvin

The crystal's heat capacity is Debye's law, the lattice's vibrations frozen
out:

  C_c = (12π⁴/5) N k_B (T/Θ_D)³

with N its atoms (three a molecule of TeO₂, 159.6 g/mol, 6.02 g/cm³) and
Θ_D = 232 K. For a 5 cm cube, 752 g, that is 2.2 nJ/K at 10 mK, the value
the CUORE collaboration quotes. So 2,528 keV (4 × 10⁻¹³ J) warms it by
0.18 mK. Energy goes in exactly: the crystal's heat content is ∫C dT =
cc T⁴/4, so a pulse E takes it from T to (T⁴ + 4E/cc)^¼.

### 2. The thermistor

The neutron-transmutation-doped (NTD) germanium chip conducts by electrons
hopping between impurities, Efros and Shklovskii's variable-range hopping,
and the voltage V across it helps them hop (Hill's law):

  R(V, T) = R₀ exp(√(T₀/T) − bV/T^1.5),  b = eλ₀/(k_B W)

with R₀ = 0.474 Ω, T₀ = 7.04 K and λ₀ = 12.4 nm·K^½, the CUORE
collaboration's fits to its commonest batch of chips (2022, Tables II and V,
batch 39C). The paper leaves out W, the width the voltage falls across. Here
it is 1 mm, about the chip's 0.9 mm, which gives the resistances the paper
measured at its two working points within 15 % (its Table VI): 213 MΩ against
250 at 15.3 mK and 4.71 V, and 836 MΩ against 906 at 11.9 mK and 1.79 V. At
the default's working point R is 398 MΩ, and falls by 6.5 % for every 1 % its
electrons warm and by 3.5 % for every 1 % more voltage. The chip's electrons
are a node of their own, with a heat capacity γT (8.6 × 10⁻¹¹ J/K at
10 mK), joined to the crystal by the electron–phonon coupling
g(T_e⁵ − T_c⁵).

### 3. The network

The CUORE collaboration's model of its calorimeters (2022) has four nodes,
the bias circuit and three thermal links:

  C_p dV/dt = (V_b − V)/R_L − V/R(V, T_e)

  C_e dT_e/dt = V²/R(V, T_e) − g (T_e⁵ − T_c⁵)

  C_c dT_c/dt = g (T_e⁵ − T_c⁵) − G (T_c − T_t)

  C_t dT_t/dt = G (T_c − T_t) − G (T_t − T_s)

The bias V_b (5 V) drives a current through the 60 GΩ load resistors and the
thermistor; the wires' capacitance C_p (500 pF) has to be charged through
the thermistor's hundreds of megohms. The current warms the electrons (2.7
picowatts), and as they warm their resistance falls and the heating with it:
electrothermal feedback, which speeds the pulses and keeps a hot thermistor
stable. The Teflon clips (C_t = 2.1 × 10⁻⁶ T J/K) and their link to the copper
(G = 10 nW/K each way) carry the heat away to the sink at T_s = 10 mK.

With these numbers, a 2,528 keV pulse is 248 μV (98 μV per MeV), rising in
74 ms (10 to 90 %) and falling in 308 ms (90 to 30 %). At 12 mK it falls in
570 ms. CUORE's, at 11 to 15 mK, rise in 50 to 200 ms and fall in 500 ms to
1 s, and are about 400 μV per MeV (the CUORE collaboration 2025); a test
bolometer of 2011 rose in 55 ms and fell in 220 (Carrettoni & Vignati). So
the times are CUORE's, and the voltage is a quarter of it: this is the
published network with its published constants (and W), not fitted to the pulse.

| | at rest | 2,528 keV pulse |
|---|---|---|
| sink (copper) | 10.000 mK | |
| Teflon clips | 10.273 mK | |
| crystal | 10.546 mK | +0.15 mK at once |
| electrons | 12.117 mK | |
| thermistor | 398 MΩ, 32.95 mV | −248 μV at the peak |

### 4. The sound

The thermistor's voltage below its rest, times the amplifier's gain (5,000),
over the digitiser's ±10.5 V, is the output, clipped there as the digitiser
would. On the high keys the pulses pile up into a steady voltage many times
their own height, so, as CUORE's front end adds a programmable offset to keep
the signal on the digitiser's scale (Carrettoni & Vignati 2011), an offset
here follows each crystal's average (from a tenth of the note's frequency
down) and takes it away before the clipping. Each key's heater fires every

  period = (heater period at A4) × 440 Hz / f

of the crystal's time, and the crystal is played that much faster: a speed-up
of 3 s × 440 = 1,320 at the defaults, so its 74 ms rise takes 56 μs. The note's
harmonics are the pulse's spectrum at multiples of the heater's rate, the same
curve on every key. At the defaults it only falls: 6 dB down at 520 Hz, 13 at
1.9 kHz, 20 at 4 kHz, so the low keys, with many harmonics below that, buzz,
and the high keys are round. Cold, with a strong bias and long wires, the
electrothermal feedback comes late, by the time the wires' capacitance takes
to charge, and the pulse rings: the "ah" preset's harmonics swell by 14 dB
around 850 Hz on every key, and that is a formant. The pulses' average, the
heat the heater puts in, warms the crystal a little more on the high keys,
which fire more often: their pulses are a little smaller and quicker.

The network is stepped at the sped-up time for every sample, in steps of at
most 15 ms of the crystal's time, by ROS2, a second-order L-stable Rosenbrock
method (Verwer et al. 1999) whose Jacobian is tridiagonal (each node touches
only its neighbours), and a pulse lands between samples where it falls. After a
pulse into a crystal so small that it passes the heat on within a step, the
steps start short (at least 8 to the sample, the first 1/64 of it). Each
sample of the sound is the voltage averaged under a smooth weight two samples
wide each way (a cubic B-spline), the anti-aliasing filter: with a pulse every
30 s or more, or a small crystal, a pulse is only a sample or two long, and
read at one instant a sample it would come out as high as where it happened to
land. What is left off the harmonics is 25 to 80 dB under them on every preset
(the filter takes 0.6 dB at 5 kHz and 2.5 at 10 kHz).

Two things keep the steps honest when the network is pushed far from rest.
At a high T₀, a cold sink, long wires or a strong bias, or just after Doping
or the bias moves with a key held, the electrothermal feedback can win: the
voltage C_p holds for the moment heats warmer electrons more, faster than
they pass the heat to the crystal, and they run away until the capacitor
drains (a real bolometer's electrothermal instability). Taken as stiff decay,
that growth turns a step around, cooling the electrons while they should run
away; so where the growth over a step passes 1/(2γh), the step takes it as
1/(2γh) (ROS2 stays second order with any Jacobian), and follows the runaway,
if more slowly. And a step that leaves the physical range (the voltage
outside 0 to the bias, a node colder than the sink or the coldest node, or
2 mK warmer than the hottest) is taken again in halves, down to 1/64 of it;
the shortest that still leaves it is brought back to its edge.

### 5. Playing

- **Velocity** is the pulse's energy, the Pulse energy control (2,528 keV at
  full velocity) times the velocity; **aftertouch** adds up to as much again.
- **The mod wheel** warms the heat sink from its setting up to 20 mK.
- **Pitch bend** and MPE bend change the heater's rate (its pulser fires at
  any rate), up to 48 semitones a note.
- **Space**, or the sustain pedal, keeps the heaters firing after the keys
  come up; a crystal whose heater has stopped sounds until its last pulse has
  drained away.

## What to listen for

- **The one filter**: play a scale. At the defaults every key's harmonics fall
  away above about 500 Hz: the low keys buzz, the high keys are round.
- **The formant**: the same scale on the "ah" preset. The bolometer rings, and
  the note moves while the band its harmonics are loud in stays put.
- **The heat sink**: the mod wheel, from 10 to 20 mK. The crystal's heat
  capacity grows as T³, so the pulses linger (308 ms at 10 mK, 954 at 14) and
  the tone darkens. Up to 15 mK the note is as loud: the same pulse warms the
  crystal less, but the bias warms the electrons less above it (1.6 mK at 10,
  0.25 at 15), so they feel more of it. Past that it fades, 13 dB down at 20.
- **Colder**: at 8 mK the thermistor's electrons sit 2.8 mK above the
  crystal, and the pulses fall in 132 ms: thinner and brighter.
- **Saturation**: in a CUORE crystal at 10 mK a pulse of 50 MeV is as many
  μV per MeV as one of 1 MeV, within 2 %. In a crystal of 1.5 cm at 20 mK
  under a 15 V bias (the 50 MeV preset) it is 40 % of it, and the hard
  notes are mellower as well as louder.
- **A smaller crystal**: a 3 cm cube, half of one of Cuoricino's small ones,
  has a fifth of the heat capacity: two and a half times the signal, and pulses that fall in 82 ms.
- **The real heater**: CUORE fires its heaters every 570 s (CUORE-0, before it,
  every 300); on A4 the speed-up is 250,800, a pulse is over in a fraction of
  a sample, and the notes are a thin buzz.

## Background vibrations

Two sounds from outside shake CUORE's crystals, and you can hear both, last among the instrument's
own controls, one at a time or together:

- **Pulse-tube cooler.** The cryostat's coolers let helium at high pressure into their cold heads
  and out again 1.4 times a second, and their shaking reaches the crystals, so CUORE times them
  against one another to cancel what it can (D'Addabbo et al., arXiv:1712.02753). You hear one: the
  valve's thunk, the gas's hiss in and its sigh out half a cycle later, and the valve's motor
  ticking. *Cooler's rate* slows it down or speeds it up.
- **The sea.** Waves in the Tyrrhenian and the Adriatic, 50 to 100 km away, shake the Gran Sasso
  with microseisms, and the detectors' noise near 0.6 Hz rises and falls with the waves' height
  (the CUORE collaboration, arXiv:2404.13602). You hear surf that rises, falls and brightens with
  the swell. *Sea state* sets the waves' height and the swell's period (Calm, 3 s, to Storm, 10 s;
  sea waves run at 0.1–0.4 Hz).

They are sounds of the page's (`shared/vibrations.js`), drawn from Web Audio nodes, not part of the
model: they do not shake the crystals you hear. Both are off when the page opens, and their settings
stay in this browser, in no preset or link.

## Files

```
cuore/index.html, style.css               page
cuore/src/cuore-params.js                 parameters and presets
cuore/src/cuore-instrument.js             the descriptor: everything but the page
cuore/src/cuore-main.js                   page wiring and views
cuore/src/cuore-wasm.js                   the engine and model, the C++ as WebAssembly (cuore/wasm/cuore.wasm)
native/instruments/cuore/                 the physics in C++: model, engine, reference (plugins and WebAssembly)
test/cuore-tests.mjs                      node test/cuore-tests.mjs
tools/render-cuore.mjs                    node tools/render-cuore.mjs → examples/cuore/
```

## Simplifications

* **One electron–phonon exponent.** The collaboration fits 5.05 ± 0.07 for
  the NTD batch used here; this model takes 5 and keeps the fit's
  conductance at 10 mK.
* **The thermistor's width** W is not in the paper: 1 mm is fitted here to the
  two resistances it gives. The 2022 fit's empirical correction for large
  pulses (its q) is left out, as is the NTD chip's own lattice (10⁻¹⁴ J/K).
* **The vowel presets** use wires of 5 to 10 nF, ten to twenty times CUORE's,
  and most a chip doped more than CUORE's,
  T₀ of 5.3 to 5.9 K against 6.8 to 7.6: that is where the bolometer rings.
* **The heater** puts its heat into the crystal at once, as a particle does.
  CUORE measures its heater pulses as slightly slower than a particle's
  (a fall of 187 ms against 158 in Carrettoni & Vignati's fit); here the two
  are one.
* **No noise.** The thermistor's and load resistors' Johnson noise, the
  thermal fluctuations of the links, and the cryostat's vibrations (the
  pulse tubes, the earth: CUORE has heard the sea's microseisms) are left
  out, as are the real particles that stop in the crystals between the
  heater's pulses.
* **The front end** is a gain and the digitiser's full scale. The
  anti-aliasing Bessel filter (120 Hz in CUORE) is far above the sound's
  band at any speed-up here, and is left out. The offset follows the signal by
  itself, where CUORE's is set by hand or program for each crystal.
* **Every crystal is the same**, and none touches another: in CUORE each
  has its own thermistor batch, gain and pulse shape.

## Quality

The Quality setting (in the top bar, beside the CPU readout) trims how many
crystals sound and how finely they are stepped: 48 crystals at High, 24 at
Medium and 12 at Low (past that, the oldest's heater stops), and at most 8
steps a sample at High, 2 at Medium and 1 at Low. At the defaults a sample
takes two steps, so Medium sounds as High does; Low takes one step of 27.5 ms
of the crystal's time and its pulses come out a few per cent off.

## Prior art and references

**The experiment.**
* CUORE Collaboration, "Search for Majorana neutrinos exploiting millikelvin
  cryogenics with CUORE", *Nature* 604, 53 (2022),
  [doi:10.1038/s41586-022-04497-4](https://doi.org/10.1038/s41586-022-04497-4):
  988 crystals of 750 g at about 10 mK, more than a tonne-year of exposure,
  T½ > 2.2 × 10²⁵ yr.
* E. Fiorini & T. O. Niinikoski, "Low-temperature calorimetry for rare
  decays", *Nucl. Instrum. Meth. A* 224, 83 (1984): the proposal to search
  for rare decays with crystals read as calorimeters at low temperature.
* C. Brofferio & S. Dell'Oro, "The saga of neutrinoless double beta decay
  search with TeO₂ thermal detectors" (2018),
  [doi:10.1063/1.5031485](https://doi.org/10.1063/1.5031485),
  [arXiv:1801.03580](https://arxiv.org/abs/1801.03580): the history from the
  first TeO₂ bolometers to CUORE, and Θ_D = 232 ± 7 K.

**The bolometer's physics.**
* CUORE Collaboration, "An Energy-dependent Electro-thermal Response Model
  of CUORE Cryogenic Calorimeter",
  [arXiv:2205.04549](https://arxiv.org/abs/2205.04549) (2022): the network
  and its constants (the heat capacities, the electron–phonon coupling, R₀,
  T₀ and hopping length of NTD batch 39C, the 60 GΩ loads and 500 pF wires),
  and the thermistor's resistance at two working points.
* M. Carrettoni & M. Vignati, "Signal and noise simulation of CUORE
  bolometric detectors", *JINST* 6, P08007 (2011),
  [doi:10.1088/1748-0221/6/08/P08007](https://doi.org/10.1088/1748-0221/6/08/P08007):
  the front end's gain, offset and digitiser, the heater's pulses, and the
  rise and fall times of a test bolometer.
* CUORE Collaboration, "End-to-End Data Analysis Methods for the CUORE
  Experiment", [arXiv:2510.25720](https://arxiv.org/abs/2510.25720) (2025):
  CUORE's own rise and fall times and its 400 μV per MeV.
* CUORE Collaboration, "New direct limit on neutrinoless double beta decay
  half-life of ¹²⁸Te with CUORE", *Phys. Rev. Lett.* 129, 222501 (2022),
  [arXiv:2205.03132](https://arxiv.org/abs/2205.03132): a heater pulse every
  570 s; and "CUORE-0 detector: design, construction and operation",
  [arXiv:1604.05465](https://arxiv.org/abs/1604.05465) (2016): every 300 s.
* M. Barucci, C. Brofferio, A. Giuliani, E. Gottardi, I. Peroni & G.
  Ventura, "Measurement of Low Temperature Specific Heat of Crystalline TeO₂
  for the Optimization of Bolometric Detectors", *J. Low Temp. Phys.* 123,
  303 (2001), [doi:10.1023/A:1017555615150](https://doi.org/10.1023/A:1017555615150):
  the crystal's heat capacity.

**The method.**
* J. G. Verwer, E. J. Spee, J. G. Blom & W. Hundsdorfer, "A Second-Order
  Rosenbrock Method Applied to Photochemical Dispersion Problems", *SIAM J.
  Sci. Comput.* 20, 1456 (1999): ROS2, the stepper.

No earlier sonification of CUORE's pulses as a keyboard instrument is known
to us.
