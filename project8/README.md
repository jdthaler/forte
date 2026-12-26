# Project 8

A neutrino-mass experiment as a keyboard. Project 8 weighs the neutrino by
listening to single electrons: an electron from a tritium decay, caught in a
magnetic bottle in a field of about 1 tesla, circles the field lines 26 billion
times a second and broadcasts that frequency as a faint microwave whistle,
**cyclotron radiation**. Because the electron is relativistic, its frequency,
eB / 2πγm, tells its energy to a few parts in a million, and the experiment
reads the energy off the frequency: Cyclotron Radiation Emission Spectroscopy
(CRES), proposed by Monreal and Formaggio in 2009 and first heard by Project 8
in 2015. Here every key is a CRES cell holding one electron. The 26 GHz is
moved down to the key's note, and every other frequency by the same factor, but
the electron's **cooling, collisions and escape keep their real time**. As it
radiates it loses energy, its relativistic mass falls and its note
**chirps upward**, about 18 cents in the first second, while it fades. It
**bounces** along the field in the bottle, and the bounce's Doppler shift is a
slow vibrato. A collision with the **gas** left in the trap nudges it, or knocks
it out, and the note stops. And if nothing knocks it out, its own radiation
narrows its pitch angle until the bottle can no longer hold it, some ten
seconds in. Nothing is sampled: the radiation reaction is Landau and Lifshitz's
in closed form, the radiation is Larmor's and Schott's, and the tests check them,
with the electron's frequency matching Project 8's measured krypton line to a
part in ten million.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/project8/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (A0–C8): an electron in that key's trap |
| `←` `→` | octave |
| `↑` `↓` | velocity: how loud the electron plays |
| `Space` | keep the traps closed after the keys come up |
| MIDI | notes, velocity, sustain pedal (CC64), **mod wheel = gas pressure**, **pitch bend = the magnetic field** (±2 semitones), MPE (each key's own field and gas) |
| Touch | as the keys |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Krypton-83m in a Phase II trap | one electron circling in a magnet: as it radiates, its note climbs. Hold a key |
| Tritium: each electron sharp by its neutrino's energy | electrons from tritium: each comes out at a pitch of its own |
| Tritium events: blips, each at its own pitch | the same with more gas in the trap: short blips, each cut off by a collision |
| Antenna ring: the harmonics | a ring of antennas instead of a pipe: now the harmonics are heard too |
| Breathy flute: a slow electron in the hiss | a slow electron half lost in the hiss: a breathy flute |
| A deep trap: wide bounces, deep vibrato | a deep trap: the electron swings widely, and the note has vibrato |
| Riser: a chord that climbs for six seconds | hold a chord: it climbs for six seconds and stays in tune with itself |
| Relativistic: 300 keV electrons | electrons at more than three quarters of the speed of light: a buzz that climbs most of an octave |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The cyclotron frequency

An electron of kinetic energy K in a field B circles it at

  f = eB / 2π(m + K/c²) = 27.992 GHz/T × B / γ

with γ = 1 + K / mc² (mc² = 511.0 keV). Project 8's calibration electrons, the
K-shell conversion line of krypton-83m at 17 824.23 eV, circle at
25.940 625 GHz in Phase II's 0.959 T: the model gives that to a part in ten
million. A slower electron is lighter, so it circles faster: a keV less energy
is 3.3 cents higher. That is the whole method: the frequency is the energy.

**The keyboard's scale.** Each key's trap is the same; its note is the
reference electron's starting frequency (the krypton line, or for tritium the
endpoint, or the energy you choose), divided down onto the key. Every other
frequency in the sound, the harmonics and the bounce with its sidebands, is
divided by the same factor, so the sound is the real spectrum, moved: a bounce
of 61 MHz is heard once a second at A4. The slow events keep their real time:
the cooling, and with it the chirp and the fading, the collisions and the
escape.

### 2. Radiation, and the chirp

A circling electron radiates (Larmor):

  P = e⁴ B² γ² β⊥² / 6π ε₀ m² c = (mc² / 2τ) (γβ⊥)²

  τ = 3π ε₀ m³ c³ / e⁴ B² = 2.58 s × (1 T / B)²

about a femtowatt at 18 keV. The tests check τ against 3 / 4(r_e/c)ω² with the
classical electron radius. The energy drains out in a few times τ (2.80 s in
0.959 T; **Magnetic field** sets it), so the frequency rises:

  (1/f) df/dt = P / γmc²

which for the krypton line at 89.5° in 0.959 T is 317 MHz a second. Project 8
measured 352 ± 55 MHz/s (mean and spread) in its Phase II waveguide, which
radiates a little more than free space does. On the keyboard that is 21 cents a
second at the start and 18 cents over the first second, slowing as the energy
falls, towards a ceiling: the note an electron at rest would sound, γ times the
start, 60 cents up from 17.8 keV. The radiated field falls with the electron's
speed, so the note fades as it climbs: at these speeds the energy e-folds in τ
and the amplitude in 2τ.

**The radiation reaction exactly.** In a uniform field, Landau and Lifshitz's
radiation reaction leaves the velocity along the field alone, so in the frame
that moves along the field with the electron it simply spirals in, with
dγ′/dt′ = −(γ′² − 1) / 2τ, which is solved by

  γ′ = coth(t′ / 2τ + const),  γ = γ∥ γ′,  t′ = t / γ∥

The engine follows that closed form, and in the bottle shares the energy left
between the circling and the bounce as section 3 says; the tests integrate the
Larmor loss directly and compare.

### 3. The trap

The bottle is a field that rises away from the centre:

  B(z) = B₀ (1 + z² / L²)

up to walls a **Trap depth** above B₀ (Phase II used 0.01 to 0.72 mT on
0.959 T; here 0.5 mT). An electron's magnetic moment p⊥² / B is kept as it
moves, so the field turns it back where B = B₀ / sin²θ, θ its pitch angle at
the centre (the angle between its velocity and the field): only electrons with
cot²θ < ΔB / B₀ are held, θ > 88.69° here, and since the decays send them in
every direction, cos θ is uniform up to that. The mirror force is linear in z,
so the bounce is exactly harmonic:

  z = L cot θ sin ψ,  f_a = v⊥ / 2πL

61 MHz for **Trap length** L = 20 cm, 1/422 of the cyclotron frequency: on the
keyboard, 1.04 Hz at A4. Phase II's four deep traps were 20 to 27 cm by this
measure, bouncing at 46 to 60 MHz: Project 8 gives the pitch angles, 89.30° to
89.47°, at which the modulation index h of section 4 is 1. The electron sees more
field away from the centre, f (1 + cot²θ sin²ψ): a mean of B₀ (1 + cot²θ / 2),
which makes an electron that bounces further a little sharp (less than half a
cent here), and a wobble at twice the bounce. The tests integrate the bounce
from the mirror force and check both.

**Radiating out.** Radiation takes the momentum p⊥ across the field and, where
the electron is, leaves its velocity along the field alone. But as p⊥ falls, so
does the hill μB that the electron climbs at each end. The bounce is a spring
that slowly weakens, z″ = −(v⊥ / L)² z, and such a swing keeps its action
ω_a z²_max. So the bounce slows as v⊥ and widens as 1/√v⊥:

  cot θ = z_max / L ∝ β⊥^(−1/2),  tan θ ∝ e^(−t/4τ) at small speeds

The pitch creeps up with the mean field, and the vibrato slows, until the
electron reaches the walls and leaves. With cos θ uniform at the start, that
takes a time that is exponentially distributed with mean 4τ, 11 s, whatever the
depth. The tests integrate the weakening spring, with the Larmor loss, and
compare; a full orbit (the Lorentz force and Landau and Lifshitz's reaction in
three dimensions), run once beside them, widened as this says to a part in a
thousand.

### 4. The receiver

* **Waveguide** (Phase II): a copper pipe 10.03 mm across along the field,
  whose TE₁₁ mode (cutoff 1.8412 c / 2πa = 17.5 GHz) carries the cyclotron
  frequency alone, with an amplitude that goes as β⊥, the electron's velocity
  across the guide. Below the cutoff the wave dies away along the guide, over
  the 10 cm to the cell's end, so an electron that circles more slowly is
  silent until it has cooled: 300 keV at 0.959 T starts at 16.9 GHz and is
  heard after 0.2 s; at 0.75 T, after 4 s. As the electron bounces, the wave it
  launches up the guide is Doppler-shifted by its axial velocity: a phase modulation of index

  h = k_g z_max = (2π f / v_φ) L cot θ = βc f cos θ / v_φ f_a

  Project 8's own expression, with v_φ the guide's phase velocity. At the
  walls h = 1.83 here. Phase II's traps held electrons up to h of about 2.3, and
  saw those below about 1, whose carrier, J₀(h)² of the power, stands out of
  the noise. On the keyboard the sidebands are a vibrato at the bounce
  frequency, h f_a deep: v∥ / v_φ of the note, whatever the trap's length. That
  is up to 7 cents here, deeper for electrons that swing nearer the walls. As
  one cools its vibrato slows, and grows a little shallower, as √β⊥.
* **Antenna ring**: antennas around the trap that see the electron side-on, as
  Project 8's later free-space designs do. A relativistic electron's orbit
  seen edge-on is not a sine but a pulse train, with harmonics whose fields
  are (Schott)

  Eₙ ∝ n β⊥ Jₙ′(nβ⊥) × ω

  at 17.8 keV the second is 6 dB under the fundamental and the third 13 dB;
  at 300 keV they fall off slowly. They fade faster than the fundamental as the
  electron cools, so the note grows purer as it rises. (Whatever the energy, the
  engine sets the level so that a note's pulses start equally tall.) Seen
  side-on there is no first-order Doppler shift, so no vibrato, only the field's wobble. The
  tests check Schott's powers, summed over all directions and harmonics,
  against Larmor's total, and their small-β limit against Landau and Lifshitz.
* **Receiver noise**: the amplifier's thermal noise in the key's channel, a
  band a quarter of the note wide around it, at a level relative to the
  electron (the real signal-to-noise depends on a bandwidth and a time this
  scale changes, so it is a choice here). It hisses while the key is held,
  after the electron has gone too.

### 5. The gas

The trap is never empty. The electron meets the hydrogen left in it at a rate

  Γ = n σ v,  n = p / kT

with σ = 3.40 × 10⁻²² m² (inelastic, tritium, at 18.6 keV; Aseev et al. 2000),
elastic collisions a tenth as likely (as Project 8 found), scaled as 1/β² at
other energies (Bethe's leading term), and the gas at the Phase II cell's 85 K.
At 10⁻¹⁰ mbar (**Gas pressure**, the mod wheel) that is one every 3.9 s; at
Phase II's 2 × 10⁻⁶ mbar one every 0.2 ms (Project 8 measured 0.15 to 0.19 ms),
so each electron is gone in about a millisecond, and its note is a click. All
the way down, **Gas pressure** is a perfect vacuum: no gas, no collisions (at 10⁻¹¹ mbar there would still be one every 40 s or so,
enough to nudge one note in a few).

* **Inelastic** (most): the molecule is excited or ionised. The electron loses
  12.6 eV (the peak of hydrogen's energy-loss spectrum) or 15.4 eV plus what
  the freed electron takes, and is turned through a small angle, 0.5° on
  average (KATRIN's). The frequency steps up by a few hundred kHz, which the
  receiver view shows and the ear cannot hear, and the pitch angle shifts: if
  it leaves the trap's acceptance, the electron is gone.
* **Elastic**: the electron glances off the screened protons, turned by about
  ħ / p a_TF = 1.8° (Thomas–Fermi screening), usually out of the shallow trap.

### 6. The sources

* **Krypton-83m** (the default): every electron at the K line's 17.824 keV,
  each note on its key. (Krypton-83m has other lines, near 30 and 32 keV, which
  this leaves out.)
* **Tritium β decay**: each electron's energy drawn from the β spectrum

  dN/dK ∝ F(Z = 2, E) p E (E₀ − K)²

  with Fermi's function 2πη / (1 − e^(−2πη)), η = αZ / β, and E₀ = 18 573.7 eV
  (KATRIN). Its mean is 5.69 keV, as the tests check. The key is the endpoint:
  an electron that left the antineutrino nothing. Every other electron is
  lighter, so it is sharp of the key by about 3.3 cents for each keV the
  antineutrino took, 40 cents on average. A neutrino mass m would keep every
  electron at least m c² below the endpoint: with today's limits (under an eV)
  that is a few thousandths of a cent, which is why Project 8 counts electrons
  for months.
* **One energy**: from 1 to 300 keV. Faster electrons climb further as they cool
  (8 semitones from 300 keV) and, in the antenna ring, are brighter. They are no
  louder: the level is set for each energy.

### 7. Playing

Pressing a key puts an electron in its trap, at a random pitch angle the trap
holds and at a random phase of its bounce. Letting go opens the trap: the
electron leaves, and its note stops within a few milliseconds (a note that ends
on its own, an electron radiated or knocked out, also ends over 2 ms, the
receiver's response). The pedal keeps the traps closed. Pitch bend and MPE
bend move the magnet's field, ±2 semitones: the note follows the field, and
the electron cools faster in a stronger one (τ ∝ B⁻²).

## What to listen for

* **The chirp.** Hold a key: the note climbs, quickly at first, slowing, and
  fades as it goes. Hold a chord: every note climbs by the same ratio, so the
  chord stays in tune with itself.
* **The escape.** With no gas, each note stops on its own, after some seconds
  that differ from note to note: its pitch angle has closed until the bottle
  could not hold it. Watch the trap view: its bounce widens first.
* **The vibrato.** The waveguide's Doppler shift: some electrons wobble, some
  hardly (their pitch angle), and every note's wobble slows as it cools. A
  deeper trap (**Trap depth**) holds wider bounces and deeper vibrato; a longer
  one (**Trap length**) slows it.
* **The gas.** Turn the mod wheel up: notes end sooner, until at Phase II's
  pressure each is a click, and in the receiver view the tracks break
  up into the short, stepped segments of Project 8's spectrograms.
* **Tritium.** Each electron its own pitch, sharp of the key by the energy its
  antineutrino took; the energies view fills in the β spectrum.
* **Relativity.** At 300 keV with the antenna ring, a buzzy, harmonic-rich
  pulse train that climbs most of an octave and grows purer as it slows.

## Files

```
project8/index.html, style.css            page
project8/src/project8-params.js           parameters and presets
project8/src/project8-instrument.js       the descriptor: everything but the page
project8/src/project8-main.js             page wiring and views
project8/src/project8-wasm.js             the engine and model, the C++ as WebAssembly (project8/wasm/project8.wasm)
native/instruments/project8/              the physics in C++: model, engine, reference (plugins and WebAssembly)
test/project8-tests.mjs                   node test/project8-tests.mjs (28 tests, a few seconds)
tools/render-project8.mjs                 node tools/render-project8.mjs → examples/project8/
```

## Simplifications

* **The scale.** Only frequencies are scaled, so the real time-bandwidth of a
  measurement is not kept: the receiver's noise is a level you choose, not the
  real signal-to-noise, and the vibrato's rate scales with the note (f/422).
* **Free-space radiation.** The power is the free-space Larmor power; a real
  waveguide or cavity changes it by tens of percent (Project 8's measured
  chirp is 10 % above this one). The waveguide's coupling to the electron does
  not depend on where in the guide it sits, nor on the frequency above the
  cutoff (the mode's impedance rises near it), and the guide carries the wave one
  way only. A pitch bend below the cutoff does not silence a note.
* **An ideal bottle.** The field is exactly harmonic along the axis and
  uniform across it, and the bounce and the cooling use the centre's values
  (the field changes by less than a part in a thousand over the bounce), the
  cooling averaged over the hundreds of millions of bounces an electron makes. The
  electron's guiding centre sits on the axis.
* **The collisions** are simplified: half excite (12.6 eV), half ionise (15.4
  eV and the freed electron's share, drawn as 1/(w + 15.4 eV)²); inelastic
  angles are exponential with KATRIN's mean 0.5°, elastic ones screened
  Rutherford with one angle; the cross section scales as 1/β² without Bethe's
  logarithm; the gas is hydrogen alone.
* **One electron a trap**, with no other electrons, ions or space charge.
* Endings (an escape, a released key) are smoothed over 2 to 5 ms; the real
  signal stops within a bounce.

## Quality

The Quality setting (in the top bar, beside the CPU readout) trims what plays
at once: 16 electrons at Medium and 10 at Low, against 48 at High (the quietest
let-go one fading first), and the antenna ring's harmonics, 6 at Medium and 3
at Low against up to 12. A single note with the waveguide sounds the same at
every setting.

## Prior art and references

**The experiment**

* B. Monreal and J. A. Formaggio, "Relativistic cyclotron radiation detection
  of tritium decay electrons as a new technique for measuring the neutrino
  mass", *Phys. Rev. D* 80, 051301 (2009),
  [doi:10.1103/PhysRevD.80.051301](https://doi.org/10.1103/PhysRevD.80.051301):
  the idea of CRES.
* D. M. Asner et al. (Project 8), "Single-electron detection and spectroscopy
  via relativistic cyclotron radiation", *Phys. Rev. Lett.* 114, 162501
  (2015),
  [doi:10.1103/PhysRevLett.114.162501](https://doi.org/10.1103/PhysRevLett.114.162501):
  the first electrons heard, from krypton-83m.
* A. Ashtari Esfahani et al. (Project 8), "Tritium beta spectrum measurement
  and neutrino mass limit from cyclotron radiation emission spectroscopy",
  *Phys. Rev. Lett.* 131, 102502 (2023),
  [doi:10.1103/PhysRevLett.131.102502](https://doi.org/10.1103/PhysRevLett.131.102502).
* A. Ashtari Esfahani et al. (Project 8), "Cyclotron radiation emission
  spectroscopy of electrons from tritium beta decay and ⁸³ᵐKr internal
  conversion", *Phys. Rev. C* 109, 035503 (2024),
  [doi:10.1103/PhysRevC.109.035503](https://doi.org/10.1103/PhysRevC.109.035503):
  Phase II's field, traps, waveguide, krypton line, chirp, collision times
  and modulation index, the numbers this instrument is built from.
* A. Ashtari Esfahani et al. (Project 8), "Electron radiated power in cyclotron
  radiation emission spectroscopy experiments", *Phys. Rev. C* 99, 055501
  (2019),
  [doi:10.1103/PhysRevC.99.055501](https://doi.org/10.1103/PhysRevC.99.055501):
  what a waveguide's mode collects from the electron, ∝ β⊥² (its equation 42).

**The physics**

* J. Larmor, "On a dynamical theory of the electric and luminiferous medium,
  Part III", *Phil. Trans. R. Soc. A* 190, 205–300 (1897): the radiated power.
* G. A. Schott, *Electromagnetic Radiation* (Cambridge University Press, 1912):
  the harmonics of a circling charge.
* L. D. Landau and E. M. Lifshitz, *The Classical Theory of Fields*, §§74–76:
  magnetic bremsstrahlung, its harmonics at small velocities, and the radiation
  reaction.
* E. Fermi, "Versuch einer Theorie der β-Strahlen. I", *Z. Phys.* 88, 161–177
  (1934): the β spectrum and its Coulomb factor.
* M. Aker et al. (KATRIN), "Improved upper limit on the neutrino mass from a
  direct kinematic method by KATRIN", *Phys. Rev. Lett.* 123, 221802 (2019),
  [doi:10.1103/PhysRevLett.123.221802](https://doi.org/10.1103/PhysRevLett.123.221802):
  E₀ = 18 573.7 eV.
* V. N. Aseev et al., "Energy loss of 18 keV electrons in gaseous T₂ and
  quench condensed D₂ films", *Eur. Phys. J. D* 10, 39–52 (2000),
  [doi:10.1007/s100530050525](https://doi.org/10.1007/s100530050525): the
  inelastic cross section.
* V. Hannen et al., "Deconvolution of the energy loss function of the KATRIN
  experiment", *Astropart. Phys.* 89 (2017),
  [arXiv:1701.08066](https://arxiv.org/abs/1701.08066): the inelastic angles.

**Earlier syntheses**

* We know of no earlier musical instrument built on CRES. Project 8's own
  plots of frequency against time are where the receiver view comes from.
