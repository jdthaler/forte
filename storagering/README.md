# Storage Ring

A particle accelerator as a keyboard. Every key is a storage ring holding one
bunch of particles, and what you hear is a beam pickup: two small electrodes
in the vacuum pipe that feel the bunch's charge go past once a turn. The
revolution frequency is the note. Injection never puts the bunch exactly on
its orbit, so it arrives oscillating from side to side (betatron motion), and
the pickup hears that oscillation as extra lines between the harmonics. The
particles in the bunch do not all oscillate at the same rate, so the
oscillation fades as they drift out of step, and then, because the particles'
energies swing round and back in the RF bucket, they fall back into step and
the oscillation returns: **decoherence and recoherence**, a pulse at the
synchrotron frequency that you can hear in every note, weaker each time. Nothing is sampled: the
signal is the bunch's Gaussian pulse train, turn by turn, with the centroid
that the theory of Meller, Chao, Peterson, Peggs and Furman (1987) gives, carried
on to a beam that radiates. The tests check it against thousands of particles
tracked turn by turn.

The rings are scaled to sound. A real ring goes round about a million times a
second (the LHC 11 245 times); here middle C goes round 262 times a second. The
tunes and the momentum spread are a real ring's. The bunch is far longer than most, a few
per cent of the ring, or every note would be a thin buzz.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/storagering/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (A0–C8): inject a bunch into that key's ring |
| `←` `→` | octave |
| `↑` `↓` | velocity: the bunch's charge |
| `Space` | keep the beams stored after the keys come up (the scrapers stay open) |
| MIDI | notes, velocity (charge), sustain pedal (CC64), **mod wheel = chromaticity**, **aftertouch = RF voltage** (channel for every ring, polyphonic for its own) |
| Touch | lean on a held key (slide along it, or press harder with an Apple Pencil) = aftertouch: more RF voltage on that ring |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Kicked beam, recohering | a bunch of electrons circling a ring, knocked as it comes in: the note shimmers, fades and returns |
| Clean injection: the bare bunch train | the bunch goes in cleanly: a plain, reedy buzz |
| Octupoles on: filaments for good | magnets that spread the bunch for good: the shimmer dies and never comes back |
| Difference signal: only the oscillation | only the wobble: each note a row of pulses |
| The LHC: the kick comes back every 2 s | the numbers of CERN's big ring: hold a key, and the kick comes back every two seconds |
| Near the half-integer: a throbbing octave down | the bunch swings to the other side nearly every turn: a throb an octave down |
| Tune ⅖: every key plays a fifth | five turns to two swings: every key plays a fifth |
| Eighth notes at 120: recoherence as a gate | the shimmer timed to eighth notes at 120: hold a chord |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The bunch and the pickup

A bunch of rms length σ (here a share of the ring's circumference) passes the
pickup once every turn, T = 1/f_rev. A Gaussian bunch makes a train of
Gaussian pulses, whose harmonics n·f_rev are weighed by the bunch's form
factor:

  F(n) = exp(−(2π n σ)² / 2)

so a short bunch is bright and a long one soft. The pickup's cable and
amplifier add their own Gaussian response of 20 µs, which keeps the top keys
from aliasing: up to C7 nothing folds back, and at C8 what does (its sixth
harmonic, 25 kHz) comes back above 18 kHz, more than 40 dB down.

A pickup is a short tube round the beam, cut diagonally into a left and a right
plate. Each plate is a capacitor into a resistor: it passes the harmonics above
1/(2πRC) and weakens the ones below (**Pickup cutoff**). It also draws more
of the bunch's charge when the bunch passes closer to it. The diagonal cut makes
that a straight line however far off centre the bunch is: a plate's signal is the pulse train times
(1 ± x̄/b), x̄ the bunch's centroid on that turn and b the tube's radius
(Shafer 1990, section 7). A pair of small buttons, the usual pickup of an electron ring, would hear
x̄ twice as strongly, and not in a straight line.

**Two pickups** put one plate of each of two pickups on the two channels, a quarter
of a betatron oscillation apart round the ring, as physicists place them to read the
position and the angle of the beam at once. The harmonics are the same
in both ears and the oscillation reaches one a quarter of its cycle after the
other, so it moves between them, and the two channels added keep it. **One pickup**
is one plate on both channels. **Difference** is its
left plate minus its right, which is what an accelerator's position monitor reads: only
the oscillation. Like a position monitor, its gain is set to the beam it
watches: the difference is read in units of the injected oscillation (beam
size times kick, at least one σ), so every note starts at the same height
whatever the kick and the beam size, near the other pickups' loudness.

### 2. Betatron oscillation and its sidebands

The ring's quadrupoles focus the particles, so a particle off orbit oscillates
about it, Q times a turn (the tune; Courant & Snyder 1958). The pickup samples
that oscillation once a turn, so only the fractional part q of the tune is
heard, aliased into sidebands at (n ± q)·f_rev beside every harmonic, and one at
q·f_rev below them all. Near
q = ½ (the half-integer resonance, where a real ring loses its beam) the
sidebands close in on the half-way points; near 0 or 1, on the harmonics.

### 3. Decoherence: why the oscillation fades

Kick the whole bunch Z beam sizes off orbit and every particle starts in step.
They do not stay in step, because their tunes differ:

* **Chromaticity.** A particle with momentum error δ is focused a little less
  and oscillates at Q + Q′δ. But δ is not fixed: in the RF bucket every
  particle's energy swings at the synchrotron tune Qs. The betatron phase a
  particle gains from its momentum therefore comes back to zero every 1/Qs
  turns, and the whole bunch comes back into step. For a Gaussian beam that
  doesn't radiate (Meller et al. 1987), with D = Q′σδ/Qs:

  |x̄(N)| / x̄(0) = exp(−2D² sin²(π Qs N))

  The signal falls by exp(−2D²) half way through each
  synchrotron period, and recovers completely at its end: a slow pulse in every
  note, at the **Synchrotron rate**.

  Radiation spoils the return. The phase a particle has gained is D times the
  distance (in bunch lengths) its arrival time has moved since injection, and the beam radiates in quanta
  that kick its energy at random while the damping forgets where it began. After a time t the arrival
  times keep only ρ = e^(−t/τs) cos(2π Qs N) of what they were, τs the damping time of the
  synchrotron motion, and

  |x̄(N)| / x̄(0) = exp(−D² (1 − ρ))

  which is the formula above when τs is long. At the default, damping included, the oscillation comes back at
  −3, −7, −11 and −16 dB on its first four returns.
* **Amplitude detuning.** Octupoles make the tune depend on the amplitude:
  Q + μ(a/σ)². That dephasing never comes back. For a Gaussian beam kicked by
  Z σ (the same report), with θ = 4πμN and no damping:

  x̄(N) / x̄₀ = exp(−Z²θ² / (2(1 + θ²))) / (1 + θ²)

  and the oscillation's phase runs ahead by 2 atan θ + (Z²/2) θ/(1 + θ²): the
  sidebands fade for good and slide in pitch as they go. A bigger kick puts
  particles further out where the detuning is stronger, so a harder injection
  fades faster.

The two dephasings are independent, so the centroid is the product of the
two factors, and radiation damping (synchrotron radiation, Sands 1970) takes
the rest away in τx. As the oscillation shrinks the octupoles' detuning eases with it, so a damped beam
loses its step more slowly than the undamped formula says. The engine carries that exactly: as far as the
centroid is concerned the beam stays a Gaussian, with a complex mean m and a
complex variance v (both start real: Z and 1). A turn through the octupoles takes them, with u = 1/(1 − 4πiμv),
to m·u and v·u, and multiplies the beam's weight by u·exp(2πiμ m² u); then radiation shrinks m by e^(−1/Nx) and pulls v
towards 1, Nx being τx in turns. The centroid is the weight times m.

The **Phase space** view tracks 800 such particles, in a frame that turns with the tune, so a
beam that kept in step would stand still there: chromaticity smears them round the circle and gathers
them up again; the octupoles wind them into a spiral.

### 4. The RF bucket: vibrato and key pressure

The bunch sits in the RF cavity's voltage wave. A bunch injected early or late
(**Phase error**) swings about the synchronous phase at the
synchrotron frequency: its arrival time wobbles, and the harmonics with it, a
vibrato that radiation damps in τs = τx/2 (an isomagnetic ring's damping
partition, J_x = 1, J_s = 2). While it is off in time it is off in energy too, and the chromaticity
turns that into betatron phase: D times the distance the bunch has moved, in bunch lengths. So the
sidebands swing by a further ±5 Hz at the default, the most between the returns, where the harmonic
beside the lowest of them swings by less than 1 Hz.

Pressing harder on a key raises its ring's RF voltage V, up to four times. The
synchrotron frequency grows as √V, so the vibrato and the recoherence come
faster. When the voltage changes faster than the beam damps but slowly against the synchrotron
period, the bunch's longitudinal emittance σt·σδ is an adiabatic invariant: the bunch shortens as V^(−¼) (brighter) and
its momentum spread grows as V^(¼). The engine takes that for any press.

### 5. One lattice, many rings

The rings are one lattice cell repeated, more cells in a bigger (lower) ring.
Tune, chromaticity and amplitude detuning all add up cell by cell, so they
grow with the circumference; the parameters give them for the C4 ring. The
synchrotron frequency is the same in every ring. Then D = Q′σδ/Qs and the
detuning per second are the same on every key, and every key pulses alike.

### 6. The beam's life

Velocity is the bunch's charge, and the signal is proportional to it. While a
key is down the beam decays slowly with the **Beam lifetime** (Touschek
scattering and the residual gas). Letting go closes the scrapers, and the beam
is gone in the **Scraper time**; the pedal keeps it stored.

## What to listen for

* **Kicked beam, recohering** (default): every note shimmers with sidebands
  that fade and return four times a second, weaker each time, and are gone in a second or two.
* **Clean injection**: no kick and no phase error, the bare pulse train, an
  organ-like buzz whose brightness is the bunch length.
* **Difference signal**: only the oscillation: each note a pulse train of
  recoherences, deeper with more chromaticity (the mod wheel). A longer
  **Radiation damping** makes more of them.
* **Octupoles on**: little chromaticity, strong detuning: the sidebands glide
  and die away without coming back.
* **Near the half-integer**: the sidebands sit almost half way between the
  harmonics, a sound an octave down.
* Lean on a key: the pulse quickens and the note brightens.

## Files

```
storagering/index.html, style.css            page
storagering/src/storagering-model.js                the constants (no audio, no DOM)
storagering/src/storagering-params.js               parameters and presets
storagering/src/storagering-main.js                 page wiring and views
storagering/src/storagering-wasm.js                 the engine and model, the C++ as WebAssembly (storagering/wasm/storagering.wasm)
native/instruments/storagering/              the physics in C++: model, engine, generated tables, reference (plugins and WebAssembly)
test/storagering-tests.mjs                   node test/storagering-tests.mjs (29 tests, about 4 s)
tools/render-storagering.mjs                 node tools/render-storagering.mjs → examples/storagering/
```

## Simplifications

* One bunch per ring, and the centroid from the theory rather than by
  tracking particles. The octupoles and the damping are followed turn by turn
  whatever changes. The chromatic factor assumes that the chromaticity, the momentum
  spread and the synchrotron frequency stay put: when the mod wheel or the
  pressure changes them during a note, the engine takes the new values at once,
  which is not an exact solution.
* The bunch is injected matched to its RF bucket, and the bucket's force is a straight line: every
  particle has the same synchrotron frequency.
* Pressure moves the bunch length and the momentum spread as a slow change would. A press
  takes a few hundredths of a second, less than a synchrotron period, so a real bunch would
  also pulse in length. The damping's slow pull back to the equilibrium length is ignored.
* The bunch's charge acts on nothing: no wake fields, no instabilities. The electrodes' signal
  goes to the speakers as it is.
* The pipe never scrapes the beam, however hard the kick.
* The rings are audio-scaled: the bunch is a few per cent of the ring, where
  an electron ring's is about a hundred-thousandth.

## Quality

The storage ring costs little at any setting, so the Quality setting (in the
controls, for phones and older computers) changes only one thing: with the
pedal holding beams stored, Medium keeps at most 24 at once and Low 12 (32
at High). Past that the oldest stored beam is scraped away, as if its key
had been let go. A ring on its own sounds exactly as at High.

## Prior art and references

**The physics**

* E. D. Courant and H. S. Snyder, "Theory of the alternating-gradient
  synchrotron", *Annals of Physics* 3, 1–48 (1958),
  <https://doi.org/10.1016/0003-4916(58)90012-5>: betatron oscillations and the
  tune.
* M. Sands, *The Physics of Electron Storage Rings: An Introduction*, SLAC-121
  (1970), <https://www.slac.stanford.edu/pubs/slacreports/reports02/slac-r-121.pdf>:
  synchrotron oscillations, radiation damping and the damping partition.
* R. E. Meller, A. W. Chao, J. M. Peterson, S. G. Peggs and M. Furman,
  "Decoherence of kicked beams", SSC Central Design Group, SSC-N-360 (1987):
  the chromatic and amplitude-detuning decoherence of a kicked Gaussian beam without
  damping, which this instrument's formulas extend.
* R. E. Shafer, "Beam position monitoring", *AIP Conference Proceedings* 212,
  26 (1990), <https://doi.org/10.1063/1.39710>: pickups of every kind; section 7 is the
  diagonally cut tube.

**Sonification of accelerators and detectors**

* J. Cherston, E. Hill, S. Goldfarb and J. A. Paradiso, "Musician and
  Mega-Machine: Compositions Driven by Real-Time Particle Collision Data from
  the ATLAS Detector", NIME 2016, <https://nime.org/proc/cherston2016>
  (Quantizer): live ATLAS collision data mapped to music.
