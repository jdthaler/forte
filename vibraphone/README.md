# Vibraphone

A vibraphone after the Deagan vibraharp of 1927: 37 aluminium bars, F3–F6,
each over a stopped tube, with a motor turning a disc in every tube's mouth.
Nothing here is sampled. Each bar's undercut is shaped by a finite-element
model until its first three modes sit at exactly 1 : 4 : 10. The tube under
it is a second oscillator that shares the bar's air, drawing the
fundamental out as sound. The motor's discs open and close the tubes, so
the pulsing tremolo, its slight pitch wobble, and the way it smears in the
bass all come out of the coupling. You can move the tube closer until bar
and tube trade energy, take the tubes away, plane the
undercut off, twist the discs along the shaft, or cool the hall until the
tubes fall out of tune with their bars.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/vibraphone/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (37 bars, F3–F6; all 88, A0–C8, with **Full range**) |
| `←` `→` | octave |
| `↑` `↓` | velocity (the mallet's speed, up to 3 m/s by default) |
| `Space` | damper pedal: lifts the felt off every bar |
| MIDI | notes, velocity, sustain pedal (CC64); **mod wheel = shaft speed**; a firm press (aftertouch, past half way) bows the held note's bar at its end: it holds the note as loud as the press, however hard it was struck |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Vibraphone: motor on, medium yarn mallets | soft mallets on metal bars, and a motor turning discs in the tubes: the slow throb it is named for |
| Motor off, discs open: no tremolo | the same bars with the discs open and still: a plain, steady ring |
| Tidal pad: every bar swells in its own time | slow discs, each a little behind the last: a held chord ripples from note to note |
| American gamelan, 1971: plain slabs in just D | flat bars that nobody has tuned inside, at just intervals from D: they clang |
| No resonators: the bars alone | the tubes taken away: thin, glassy and much quieter |
| Tubes pressed close: bar and tube trade energy | bars almost touching their tubes: a low note dies away and comes back, fainter, as bar and tube hand the energy over and back |
| Plain bars, 1 : 2.76 : 5.40 | bars with no hollow cut under them, struck near the end: a sour halo over each note |
| Three-phase tremolo: C, E and G take turns | hold C, E and G: they take turns to swell |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The bar: a Timoshenko beam with an arch cut under it

Every bar starts as aluminium (E = 69 GPa, ρ = 2700 kg/m³, ν = 0.33),
12.7 mm (½") thick, its width graded from 57 mm at F3 to 38 mm at F6. It
rests on two cords and is free at both ends. A plain bar of length L
bends in the free–free modes of an Euler–Bernoulli beam,

  cos βL · cosh βL = 1,   f_n = (β_nL)² h √(E/12ρ) / 2πL²,

at 1 : 2.756 : 5.404 : 8.933 : 13.34. Those are not harmonics, which is why
the bars of a vibraphone are undercut: an arch is milled out of the
underside, and the thinner middle lowers the modes that bend there most.

The bar is solved as a **Timoshenko beam** (shear and rotary inertia
matter: a 13 mm bar 14–37 cm long is not slender) whose thickness h(x)
follows the cut. The cut has a thin flat centre of half-width c, then a
cosine rise to the full thickness at ±a:

  h(x) = h₀ − d                                   |x| ≤ c
  h(x) = h₀ − d·½[1 + cos(π(|x| − c)/(a − c))]    c < |x| < a

so it is smooth (no slope step) everywhere. The finite elements
(`native/instruments/vibraphone/bar.cpp`, and the bending part in
`src/bar.js`, which tunes the bars) mesh half the bar
(the cut is symmetric, so modes 1, 3, 5 have zero slope at the centre and
2, 4 zero displacement) with two-node elements whose deflection is cubic and
rotation quadratic, interdependently (exact for a uniform element in
statics; Reddy 1997), with φ = 12EI/k_sGAl² and Cowper's shear coefficient
k_s = 10(1 + ν)/(12 + 11ν) = 0.851 for a rectangle. Stiffness and mass are
integrated with 5-point Gauss rules on the varying section, 108 elements
per half. The matrices are banded, so each eigenvalue comes from a
Sturm-sequence bisection (the number of negative pivots of K − λM counts
the eigenvalues below λ) and each mode shape from inverse iteration. The
tests check the solver against the dense eigensolver in `shared/linalg.js`
(to 10⁻⁹), a thin plain bar against the beam ratios above (to 2×10⁻⁴), and
that a mesh twice as fine moves the tuning by less than 0.25 ¢.

The same mesh carries **torsion**: Saint-Venant twisting, GJ θ″ against
the polar inertia ρ(bh³ + hb³)/12, with Roark's torsion constant for a
rectangle, J = bh³[⅓ − 0.21 (h/b)(1 − h⁴/12b⁴)]. A uniform bar twists at
f_n = n c_T/2L, c_T = √(GJ/ρI_p) (tested to 10⁻³). The engine keeps bending
modes 1–5 and torsion modes 1–2.

### 2. Tuning 1 : 4 : 10

Vibraphone bars, like marimba bars, are tuned so that the second bending
mode sits two octaves above the first and the third three octaves and a
major third above it, 1 : 4 : 10 (Fletcher & Rossing; Rossing). For each key
the flat share c/a of the cut is fixed, rising from 0.22 at F3 (a wide
arch) to 0.85 at F6 (a narrow, flat-bottomed slot), and three unknowns are
solved together: the cut's half-width a, its depth d and the bar's length
L, so that

  f₂/f₁ = 4,   f₃/f₁ = 10,   f₁ = 440 · 2^((key − 69)/12) Hz.

`tuneUndercut` does this by Newton's method with a finite-difference
Jacobian, in 3–5 steps from the neighbouring key's answer.
`tools/vibraphone-bars.mjs` tunes all 88 bars (A0–C8) in under two seconds and writes
`src/bar-table.js`. Every bar meets 1 : 4 : 10 to 0.01 ¢ in the model, and
the test re-solves every key from the table and checks 1 ¢, then re-runs
the optimiser cold on three keys and recovers the table.

| key | f₁ (Hz) | L | width | mass | cut (flat part) | thinnest | cords at | modes 4, 5 (× f₁) | torsion 1, 2 (× f₁) |
|---|---|---|---|---|---|---|---|---|---|
| F3 | 174.6 | 37.1 cm | 57 mm | 538 g | 25.9 (5.7) cm | 5.0 mm | 19.6 % | 16.8, 24.4 | 3.45, 13.0 |
| C4 | 261.6 | 32.7 cm | 53 mm | 478 g | 17.4 (6.0) cm | 5.6 mm | 20.5 % | 15.9, 22.2 | 3.23, 12.1 |
| A4 | 440.0 | 25.8 cm | 49 mm | 355 g | 11.1 (5.5) cm | 5.8 mm | 20.9 % | 15.1, 21.0 | 2.78, 10.5 |
| C5 | 523.3 | 23.7 cm | 47 mm | 317 g | 9.6 (5.3) cm | 5.9 mm | 20.9 % | 15.0, 20.7 | 2.63, 10.0 |
| F5 | 698.5 | 20.5 cm | 44 mm | 261 g | 7.5 (4.8) cm | 5.9 mm | 21.0 % | 14.7, 20.3 | 2.40, 9.24 |
| C6 | 1046.5 | 16.6 cm | 41 mm | 195 g | 5.4 (4.1) cm | 5.8 mm | 21.1 % | 14.4, 19.7 | 2.11, 8.28 |
| F6 | 1396.9 | 14.2 cm | 38 mm | 157 g | 4.3 (3.6) cm | 5.7 mm | 21.2 % | 14.1, 19.3 | 1.92, 7.69 |

What the cut buys: the undercut lowers f₁ by a factor of 2.2–2.7, so a
tuned bar is shorter than a plain one for the same note. Played plain
(**Undercut depth** 0), each bar is cut to the length that keeps it on
pitch: 61.4 cm at F3, 21.6 cm at F6, ringing at 1 : 2.75 : 5.37 and
1 : 2.70 : 5.13 (shear and rotary inertia pull a short thick bar below the
slender-beam ratios). That lowering also has a floor: with a cut in the
middle only, this family of cuts cannot reach 1 : 4 : 10 while lowering f₁
by less than about 2.1. So the top bar comes out at 14 cm, a little
shorter than on most instruments, whose top octave is rarely tuned
to the 10th partial (14 kHz at F6).

**Full range** (under Bars) opens the keys past the three-octave compass,
A0–E3 and F♯6–C8, for an 88-key keyboard. Their bars are cut the same
way from the blanks of the end bars (57 mm wide below F3, 38 mm above F6,
c/a held at its end value) and tuned to 1 : 4 : 10 like the rest: 94.5 cm
and 1.4 kg at A0, 7.5 cm and 82 g at C8, each over its own tube and
panned where its end of the frame is. The table runs over all 88 keys;
the 37 bars of the compass are the same to the last digit. Modes above
0.45 × the sample rate are left out rather than allowed to fold back: from
C♯6 up, the fifth bending mode (above 21.6 kHz at 48 kHz); at C8, modes
3–5. A bar radiates its fundamental feebly once it is far smaller
than its wavelength (12 m at A0), so the lowest keys are quieter, with
more of their sound in modes 2 and 3. At the top, the mallet matters: the
default yarn head stays on a bar for about 0.7 ms, three periods of C8, and
hardly rings its fundamental (C8's ring is about 40 dB below F6's, a click
and little tone). Hard mallets, as a player would use up there, ring it
within 3 dB of F6.

### 3. How long a bar rings on its own

Each mode loses energy at σ (s⁻¹, amplitude ∝ e^(−σt), T₆₀ = 6.91/σ), the
sum of four parts:

* **internal friction**, σ = πfη, with η the **Internal friction** knob
  (10⁻⁴ by default);
* **heat flow** (Zener): bending squeezes one face and stretches the other,
  and heat crossing the thickness takes energy with it,
  η = Δ ωτ/(1 + ω²τ²), Δ = Eα²T/ρc_p = 4.4×10⁻³, τ = h²/π²D_th. It is
  weighted, element by element, by each mode's share of bending energy
  there. At these thicknesses ωτ ≫ 1, so it is small: T₆₀ above 120 s;
* **the cords**, which run through holes drilled across the bar at mode 1's
  nodes (19.6–21.2 % of the length, from the FEM): a dashpot of 0.25 N·s/m at
  each, acting on the displacement there and, over the cord's 2 mm radius, on
  the slope. Mode 1 barely notices them; modes 2 and 3 do. A **twisting** bar
  rubs them too: y off its centre line it moves by yψ, ψ the twist, and
  with the contact spread evenly over the width b the mean of y² is b²/12, so
  σ = Σ ½r ψ²b²/12 over the two cords. A bar that rests on its cords mostly at the
  holes' mouths would lose up to three times that;
* **radiation from the bar itself**. A body small against the wavelength that
  moves through air at speed U is a dipole of strength (V + m_a/ρ₀)U, its own
  volume and its added mass (Landau & Lifshitz). For a bar b wide and h
  thick, per metre of its length, that is

  D(x) = (πb²/4)(1 + 0.57 (h/b)^0.61) + b h(x),

  a flat strip's added mass, raised for the bar's thickness, and the bar's own
  section (tested against the exact flow round a rectangle). With
  I(μ) = ∫ D(x) w(x) e^(ikxμ) dx over the bar (μ the cosine of the angle to it),

  σ_rad = ρ₀ c k⁴ J / 32π,   J = ∫(1 − μ²) |I(μ)|² dμ.

  A bar as wide as the wavelength stops being a dipole: its two faces send
  plane waves up and down, 2ρ₀cb per metre, and nothing sends more. So the power each
  way out is taken down by 1/√(1 + s²), s = k_⊥³D²/16b the dipole's power over the plane
  waves', k_⊥ = k√(1 − μ²). Both ends of this are tested; between them, a
  boundary-element solution of the rectangle in two dimensions puts the power
  within 2.3 dB.

Mode 1 radiates almost nothing (the bar's net volume
displacement is nearly zero, and what is left is a weak quadrupole along
its length); the upper modes, above about 2 kHz, radiate well and die
fastest. Torsion, whose two edges move in opposite directions, is a
lateral quadrupole (strength πb⁴k_⊥/128 per metre: an estimate, up to the same
two faces' plane waves).

| key | T₆₀ alone: mode 1 | mode 2 | mode 3 | torsion 1 |
|---|---|---|---|---|
| F3 | 63 s | 15.2 s | 3.2 s | 9.9 s |
| C4 | 55 s | 11.1 s | 0.78 s | 8.3 s |
| A4 | 38 s | 5.1 s | 0.33 s | 6.1 s |
| F5 | 26 s | 1.5 s | 0.32 s | 4.5 s |
| F6 | 13 s | 0.39 s | 0.29 s | 2.8 s |

### 4. The resonator: a stopped tube

Under each bar hangs a tube closed at the bottom, its bore 5 % wider than
the bar: 60 mm at F3 to 40 mm at F6 (real tubes are slightly wider than their
bars; the Vienna Symphonic Library gives them as 5–6 cm across). Its first mode is a quarter wave: a pressure node
at the open mouth, an antinode at the closed end. Lumped at the mouth, in
terms of the volume X pushed out of it,

  m_a = ρ₀ℓ_e/2S,   K_a = m_a (πc/2ℓ_e)²,   ℓ_e = L_t + 0.61 a_t

with 0.61 a_t the end correction of an unflanged pipe (Levine & Schwinger).
c = 343.2 m/s at 20 °C. The losses: radiation from the mouth, the
resistance R = ρ₀ck²/4π of a small monopole; the viscous and thermal
boundary layers on the walls, σ_w = αc with α = 2.95×10⁻⁵ √f / a_t per
metre (Fletcher & Rossing); and the same boundary layers on the tube's
fittings. Per unit area a surface loses in proportion to the slip
velocity² beside it (the viscous part, 0.68 of α) and to the pressure²
on it (the thermal part, 0.32), so each fitting is scaled from the walls,
which see half of each on average over 2πa_t·ℓ_e:

* the motor's shaft (⌀6 mm, an estimate) crosses the mouth, a velocity
  antinode, in cross-flow: slip 2v sin φ round it, a mean 2v² over
  πd·2a_t;
* the disc's two faces, 2c_d·πa_t², take the flow edge-on when open. As
  the disc turns, the same volume squeezes through the open share s of
  the mouth, so its loss grows as 1/s² (with c_d = 0.4, nearly three times
  more when face-on; with 0.7, eleven);
* the bottom plug, πa_t², sits at the pressure antinode: thermal only.

Open, the fittings add 9 % to the walls' loss at F3 and 15 % with the disc
face-on; with discs of 0.7, 11 and 71 % (tested). The bass tubes are sharp resonators and the treble ones
broad: σ = 6.2 s⁻¹ at F3 (Q ≈ 88), 27 s⁻¹ at A4 (Q ≈ 51), 370 s⁻¹ at F6
(Q ≈ 12), where (ka)² = 0.26 and the mouth radiates almost as well as it
can.

The tube is cut so that, with the bar in place and the disc open, it is
tuned to the bar at 20 °C (**Tube tuning** offsets it). At the default
36 mm gap that makes it 46.2 cm long at F3, 30.1 cm at C4, 17.2 cm at A4
and 4.6 cm at F6.

### 5. Bar and tube: two oscillators sharing the air in the gap

The bar's mode 1 (unit modal mass, coordinate q, shape w₁) pushes the air
under its middle towards the mouth: S_b = ∫ w₁ dA over the part of the bar
above it is the volume per unit q. That air either goes into the tube or
escapes sideways through the gap g, so the escaping volume is X − S_b q. The
escaping air has an inertance of its own, for a bar b wide and L long

  m_g = 2ρ₀ ln(1 + 0.6 b/g) / π²a_t (1 + 11 g²/L²).

Close to the bar the air leaves through a slot along the tube's thin lip,
2πa_t long, and a slot's inertance grows only as the logarithm of its
narrowness: conformal mapping of a wall that ends just under a plate gives
(4/π) ln(1/g) for a metre of it, which is the 2/π²a_t above. (Only a tube with
a broad flange would trap the air so that m_g grew as 1/g.) Further away the
tube's breath has spread out by the time it reaches the bar, over a length
along which mode 1 changes sign, so its push falls off faster than the flow
does. The 0.6 and the 11 are fitted to the flow itself, Laplace's equation solved round
the whole bar and tube with vortex rings on every wall (`test/tube-gap.mjs`). The law
follows the solution within 14 % from F3 to F6 over the whole of the knob
(tested on three bars, at 6, 20 and 70 mm).

The system's energies are

  T = ½ q̇² + ½ (m_a + m_c) Ẋ² + ½ m_g (Ẋ − S_b q̇)²,   V = ½ ω_b² q² + ½ K_a X²

(m_c is the disc, below). The cross term couples the two through their
masses: M = [[1 + m_g S_b², −m_g S_b], [−m_g S_b, m_a + m_c + m_g]], with
the coupling coefficient κ = m_g S_b/√(M₁₁M₂₂). A bar pressed close to
the mouth has nowhere to push its air but into the tube, so κ grows as
the gap closes. Two such oscillators have normal modes

  (1 − κ²)ω⁴ − (ω_b² + ω_t²)ω² + ω_b²ω_t² = 0,   so when tuned  ω± = ω₀/√(1 ∓ κ),

a pair split by about κf₀, between which the energy beats. With the losses
the modes are the roots of det(s²M + sC + K) = 0, a quartic solved in
`coupledModes`. The **Bar–tube gap** knob moves the pair through two
regimes (C4, tube tuned):

| gap | κ | the coupled pair | T₆₀ |
|---|---|---|---|
| 5 mm | 0.0108 | 260.4 and 262.8 Hz: split, energy swings at 2.4 Hz | 1.5, 1.3 s |
| 10 mm | 0.0078 | 261.0 and 262.2 Hz | 1.4, 1.3 s |
| 20 mm | 0.0051 | both at 261.6 Hz: one bar-like, one tube-like | 3.1, 0.8 s |
| 36 mm | 0.0032 | both at 261.6 Hz | 8.8, 0.7 s |
| 80 mm | 0.0012 | both at 261.6 Hz | 33, 0.6 s |

Near 13 mm the pair passes an exceptional point, where κω₀
equals the difference of the two damping rates (near 16 mm at F3 and 8 mm at
A4; from F5 up the tubes lose too much for any gap here
to reach it). Closer, bar and tube
share their energy and both die in a second and a half: at 5 mm C4's bar gives up half its
energy and has back what the tube hasn't spent 0.4 s after the stroke, and the note, all but gone,
returns 18 dB down. Bringing the tube nearer still would change little, since κ grows
so slowly. Further, the tube can
take energy only as fast as it radiates it, a slow leak of
(κω₀)²/4σ_t: the bar rings for seconds and the tube sings along at its
pitch. The default, 36 mm, sits on the leaky side: κ = 0.0030–0.0034 from F3
to F6, and the bar's ring falls from 63 s to 11 s at
F3, from 38 s to 7.1 s at A4 and from 13 s to 6.8 s at F6. (On this side a
lossier tube drains the bar more slowly: the fittings' losses lengthen
F3's ring from 10.2 s.)

Rossing measured a real vibraphone's decay times, and the bore and the gap here
are chosen to come near them (tested to 20 %):

| T₆₀ | Rossing | here |
|---|---|---|
| A3, tube open | 9 s | 9.8 s |
| A5, tube open | 8 s | 6.9 s |
| A3, no tube | 40 s | 60 s |
| A5, disc closed | 24 s | 19 s |

The bar alone rings half as long again at A3 as his did, and a little
shorter at A5, as if his bars lost less to their metal and more to what held them.

The tube is what you hear of the fundamental. In the far field the bar,
the escaping air and the tube's mouth add up to a monopole of volume
velocity Ẋ alone (the bar's two faces cancel, as above). So the tube makes
the fundamental 25 dB louder from F3 to F4 (9 dB at F6), and **rounder**: the
radiated fundamental swells for 0.45 s at F3 (70 ms at F5) while the tube
fills, where the bar alone peaks at once. The tests check all three: the
engine's pair against the damped quartic (each mode's pitch to 0.05 Hz and its
decay to 3 %, at F3, C4 and F4 with the
tube 5 mm away), the energy back in the bar every 1/Δf (to 3 %), and the tube making
the fundamental louder, swelling and the bar's ring shorter.

### 6. The motor and the discs

A shaft runs along each row of tubes, through their mouths, with a
butterfly disc in each. The disc covers c_d of the mouth when face-on
(**Disc size**, 0.4 by default: a disc 63 % of the bore's diameter), so at
angle θ (0 = edge-on) the mouth is open by

  s(θ) = 1 − c_d |sin θ|,

twice open per turn. The flow squeezing past a disc adds end correction:
an inertance m_c = ρ₀ℓ_v(1/s − 1)/S with ℓ_v = a_t/4 (an estimate: the
disc's thickness plus the end corrections of the gaps around it). That
does two things: it weakens the coupling (κ falls by 1–5 %, or 3–14 % with
discs of 0.7), and, more, it flattens the tube (by 17 ¢ at F3, 35 ¢ at A4 and
84 ¢ at F6 with the disc closed; 58, 118 and 264 ¢ with discs of 0.7), out of the band in which it can follow its bar. The
fundamental's loudness then pulses at

  f_trem = (shaft revolutions per second) × 2 openings per turn,

which the tests measure from the output's envelope, at three speeds, to 1 %.
The partials above the fundamental, which the tube doesn't take up, hold steady
(tested).
The **Shaft speed** runs from 0.5 to 6 rev/s, a 1–12 Hz tremolo, and the
shaft spins up and down with a 0.35 s time constant. Stopped, it parks
(a critically damped 1.2 Hz servo) with the naturals' discs open or
closed. The two shafts are joined by a belt, and the accidentals' can run
up to 180° behind; **Disc phase step** sets each disc further round its
shaft than its neighbour's. Two neighbouring naturals with the discs
45° apart pulse a quarter of a cycle apart, 1/16 s at 2 rev/s (tested).

At the default 4.5 Hz the fundamental pulses by about 7 dB at A4 and C5, close
to the one recording we know the figures of: at 440 Hz and about 4 pulses a
second, Rossing's level swings by about 6 dB. It pulses less at either end, by
3 dB at C4 and 1 to 2 at A3 and F6, and at F3 hardly at all: a disc this size
does not flatten the bass tubes out of their bars' reach. **Disc size** is the
depth: at 0.7 the same notes pulse by 19 dB at A4, 14 at C5, 24 at C4, 27 at
A3, 8 at F3 and 6 at F6 (averaged over many cycles), and slowed to 1.6 Hz F3
pulses by more than 30, since its tube is too sharp to follow the disc any
faster. Because the tube is a resonator being detuned and retuned, the phase
of its sound swings as well as its level: a frequency modulation. In the loud
half of each pulse it is about 6 to 7 ¢ rms at A4 and C5, and less either side
(with discs of 0.7, 12 to 17 ¢ from A3 to C5). The tremolo is mostly
amplitude; with big discs it is, at the bottom, partly a vibrato.

The motor also lengthens the notes. A tube drains its bar only while its
disc is near open, so with the motor at 2.5 rev/s a C4 loses energy at
3.2 dB/s, against 7.0 dB/s with the discs open, 2.1 dB/s with them closed
and 1.1 dB/s with no tubes at all.

### 7. The mallet

A yarn-wound head on a rubber core, as a power-law contact,

  F = K δ^p + K α d(δ^p)/dt,   p = 2.3,  α = 3×10⁻⁵ s,

stiffening as the yarn packs onto the core, with a little loss in the yarn.
**Mallet hardness** is the force at 1 mm of squash (800 N by default), the
head weighs 12 g, and velocity sets its speed, v = 3 m/s × velocity. The
contact is solved implicitly every sample against every mode at the strike
point and the coupled bar–tube pair, with the elastic force the discrete
gradient of K δ^(p+1)/(p+1) between the steps either side
(Chatziioannou & van Walstijn), so the strike neither creates nor loses
energy numerically. On C4 the default head stays on for 0.94 ms at velocity
0.3, 0.71 ms at 0.6 and 0.58 ms at 1, peaking at 43, 108 and 212 N: a
harder strike squashes the yarn further, stiffens the contact and reaches
higher modes, so velocity changes the colour, not only the level. A soft
head (80 N) stays 1.2–1.9 ms; a cord head (6000 N, 9 g), 0.3–0.5 ms.

Where it lands matters. At the centre, mode 2 has a node and stays silent;
at the end every mode speaks; on mode 1's node (about 20 % of the length)
the fundamental drops out. Struck **off the centre line**, the bar twists:
its torsional modes join in.

### 8. Damper, pedal and air

A felt-covered bar presses on every bar, 5 % of its length from its inner
end, unless the pedal is down. It adds σ_d (w_n(x_d)/w₁(x_d))² to mode n,
with σ_d = 6.91/T₆₀ from the **Damper felt** knob (0.3 s). A held key keeps
the felt off its own bar, as if the player held it there, so key-up damps
a bar only while the pedal is up; Space or CC64 lifts the felt off all of
them. It lands over 8 ms.

**Half-pedalling.** With a MIDI pedal that sends where it stands (CC64, 0 to
127), the felts can rest part way, and a note dies away slowly under them
instead of stopping. The first three tenths of the pedal's travel are free;
from there to seven tenths it takes up the weight that presses the felts 0.5
mm into the bars, and then it lifts them clear. The felt is a hammer's, F =
K [δ³ + α d(δ³)/dt], so what it takes from a small swing falls as the square
of what is left of its compression, and once clear it takes only from a
swing wide enough to reach it: the damper's rate is multiplied by (1/π) ∫
cos²θ (a sin θ − h)² dθ over the contact, h the felt's face over the bar at
rest and a the swing there, in units of those 0.5 mm. The 0.5 mm and the
shares of the travel are choices, and the felt's stiffness, which would
sharpen the bar a little while it touches, is left out. Space, and a pedal
that is only a switch, send the ends alone.

**Air temperature** retunes the tubes: c ∝ √T, +2.95 ¢ per kelvin. The bars
barely move, about −0.4 ¢ per kelvin (aluminium expands, α = 23×10⁻⁶ /K,
and softens, dE/E ≈ −4.8×10⁻⁴ /K). Tuned at 20 °C, a hall at 5 °C leaves
every tube about 50 ¢ flat of its bar: quieter, longer notes.

### 9. What you hear

Pressure at the listener ∝ the tube's volume acceleration Ẍ plus, for each
bar mode, q̈_n k_n√J_n/2: the monopole that radiates the same power as the
bar's own motion (section 3). It is
panned by the bar's place along the frame (low notes left). A single forte
note peaks at 0.19–0.36, highest in the bass, where the bar's own upper
partials ring loudest at the start.

### 10. The engine

* **Bar modes 2–5 and torsion** run as exact two-pole recursions (the
  impulse-invariant discretisation of shared/dsp.js's `modeCoeffs`), exact
  in frequency and decay at any step.
* **Bar mode 1 and the tube** run together by the implicit midpoint rule,
  (2M + hC + ½h²K) v_m = 2Mv − hKx + hf, which is unconditionally stable
  and conserves energy without losses. Each stiffness is pre-warped by
  (tan x/x)², x = ½h√(K/M), so each oscillator keeps its own frequency
  exactly. The disc's angle enters M₂₂ every sample.
* **Voices**: one per bar, so re-striking a ringing bar strikes the same
  bar where it is. At most 16 sound at once; beyond that the one with the
  least energy fades out over 30 ms, never one younger than 50 ms or with
  a mallet on it. A bar frees its voice 90 dB below its peak energy (70 dB
  once damped). Changing the undercut gives the key a new bar, and the old
  one fades.
* **Knobs glide** (30 ms; the disc phases 0.3 s, as if turned by hand), so
  nothing clicks. The bars' modes (2 ms of FEM each, 12 ms when the
  undercut knob has moved and the bar must be re-cut) are built on the page
  and sent with each note, a key at a time ahead of use, so the audio
  thread never solves a bar.
* **In C++**: the engine and model are C++ (`native/instruments/vibraphone`),
  run as WebAssembly on this page. The page builds each bar with the
  WebAssembly model and sends it with the note. It was ported from the first,
  JavaScript version, and played what that played to within 10⁻⁷ of the peak
  (float32 output rounding). Ten bars take about 2 % of a core; a bar's modes
  take 2–7 ms to build.

## What to listen for

`examples/vibraphone/` (regenerate with `node tools/render-vibraphone.mjs`):

1. **01-ballad-slow-motor-pedal-down**: four chords and a melody, the pedal
   held through each chord, a slow motor (3.2 Hz): the instrument as it
   is usually heard.
2. **02-motor-off-then-on-held-chord**: A3–C4–E4–G4 held with the discs
   open, then the motor starts (2.5 rev/s): the shaft spins up and a 5 Hz
   pulse appears.
3. **03-with-resonators-then-without**: the same phrase, then with the
   tubes taken away: thin, glassy and quiet, the fundamental 20–25 dB down
   and the upper partials left on their own.
4. **04-tuned-bars-then-plain-bars**: F4–A4–C5–F5 struck near the end, so
   the upper modes speak, on tuned bars (partials at two octaves and three
   octaves and a third) and then on plain bars (2.76 and 5.40 × f₁): a
   clangy, out-of-tune halo.
5. **05-tube-far-then-pressed-close**: F3 with its tube at 36 mm, then
   pressed to 5 mm: louder at once, the pair 1.6 Hz apart, so that the note dies away
   and comes back, fainter, as bar and tube hand the energy over and back.
6. **06-discs-aligned-then-twisted**: a G chord with every disc aligned,
   pulsing as one; then with the discs 40° apart along the shaft and the
   accidentals' shaft 90° behind: the pulse ripples through the chord.
7. **07-soft-yarn-then-hard-cord-mallets**: an arpeggio with a soft head
   (80 N at 1 mm), then a hard cord one (6000 N, 9 g): from a round tone to
   a bright ping, the 4th and 10th partials ringing over it.
8. **08-centre-end-and-node-strikes**: D4 and A4 struck at the centre (pure:
   mode 2 is silent), at the end (every mode), and on mode 1's node (the
   fundamental gone, the upper partials left).

On the page, the **bar** view draws the struck bar to scale with its
undercut, the cords, the mallet and the damper, and its first three modes
moving with their live amplitudes. The **resonator** view shows the tube's
standing wave and its disc turning, how κ and the tube's pitch change over
one turn, and the energy in bar and tube: watch it go over and come back
with the *Tubes pressed close* preset, and pulse with the motor on. The
**spectrum** marks the model's lines, and the **mode table** lists each
mode's frequency, its ratio, a plain bar's ratio, its T₆₀ alone and how
strongly the strike point excites it.

## Files

```
vibraphone/index.html, style.css          page
vibraphone/src/bar.js                     the blanks, Timoshenko bending FEM, banded eigensolver, undercut optimiser (for the tuning tool)
vibraphone/src/bar-table.js               the tuned bars (generated by tools/vibraphone-bars.mjs)
vibraphone/src/vibraphone-instrument.js   the descriptor: parameters, keys, pedal, wheel, engine
vibraphone/src/vibraphone-params.js       parameters and presets
vibraphone/src/vibraphone-main.js         page wiring and views
vibraphone/src/vibraphone-wasm.js         the C++ engine and model as WebAssembly (vibraphone/wasm/vibraphone.wasm)
native/instruments/vibraphone/            the physics in C++: FEM (bar), bars, losses, radiation, tubes, coupling, discs,
                                          mallet (vibraphone-model), the engine, generated tables, reference
test/vibraphone-tests.mjs                 node test/vibraphone-tests.mjs (35 tests, ~40 s, on the WebAssembly; the flow in the gap solved in test/tube-gap.mjs)
tools/vibraphone-bars.mjs                 node tools/vibraphone-bars.mjs → vibraphone/src/bar-table.js and its C++ copy
tools/render-vibraphone.mjs               node tools/render-vibraphone.mjs → examples/vibraphone/
```

## Simplifications

* **Dimensions are plausible, not measured.** The thickness, the widths, the
  tubes' bores and their gap (both chosen by Rossing's decay times, the bores
  within what real ones are) and the family of cut shapes (a flat centre with cosine sides,
  its flat share set by a rule) are reasonable choices, not a Deagan's
  drawings. Real cuts are shaped by hand, and real top bars are often only
  tuned 1 : 4, which lets them be longer than the 14 cm here.
* **A beam, not a solid.** Bending along the length and Saint-Venant
  torsion, without warping or the bar's sideways bending and width modes;
  Roark's torsion constant is an approximation, best for thin sections.
* **Losses are estimates.** η is a knob; the cords are linear dashpots of a
  chosen strength, spread evenly over the bar's width; the bar's radiation goes
  from a line of dipoles to plane waves by a formula that is right at both ends
  (section 3), and its torsional radiation is a cruder estimate.
* **The tube is one lumped mode**, and only bar mode 1 couples to it. Its
  next modes (3 and 5 × f₁) are far from the bar's 4 and 10. The gap's
  inertance is a fit to flat bars over a tube with no wall thickness. The real arch, its
  middle g above the mouth, moves it by 7 % or less at the default gap and by
  up to 37 % at F6 with the tube 5 mm away, where the ends of the cut hang over the lip; a
  lip 2 mm thick adds 4 % at the default and a tenth at 5 mm. The solved flow loads the
  tube itself by less than m_g (by a tenth of it at the default gap, by
  half very close), so the model's tubes are cut about 1 cm too short at that gap. The fittings' losses (section 4) are linear
  boundary layers scaled from the walls, with an estimated shaft; a plug
  that leaks, a seam, or the tube's own wall vibrating would add more, so
  the bass tubes may still be sharper resonators than real ones.
* **The disc** only adds end correction; its flow losses, and any jet
  formed past its edges, are left out, and the value of ℓ_v is an estimate.
* **The mallet** is a point contact with a power-law, slightly lossy
  head. It lifts away after one contact; its stick does not flex and it
  never double-strikes.
* **No sympathetic resonance**: neighbouring bars and tubes do not drive
  each other, and the frame does not ring.
* **One listener**: a power-equivalent mix, not a directivity pattern (the
  bar's dipole radiates mostly up and down, the tubes all round).
* **Temperature**: aluminium's dE/dT is a typical value; the bars' and the
  air's temperatures are taken to be equal.

## Quality

The Quality setting (for phones and older computers) keeps
High as described here. The vibraphone is light already, so Medium and Low
trim little: Medium lets 12 bars ring at once instead of 16, Low 8, and both
leave out a bar's modes above 16 and 12 kHz and let a bar go once it has
fallen 70 and 60 dB (90 dB at High). Each bar and its tube are played in
full, so a note sounds the same; with the pedal down in a fast passage the
quietest older bars fade sooner.

## Prior art and references

**The original instrument.**
- J. C. Deagan (1919). "Xylophone." US Patent 1,293,723 (filed 1917).
  [Google Patents](https://patents.google.com/patent/US1293723A).
  Shutters over the resonator mouths, closed further as the temperature
  rises, to keep the tubes in tune.
- H. E. Winterhoff (1927). "Musical bar." US Patent 1,632,751 (filed
  1923, assigned to Leedy Manufacturing Co.).
  [Google Patents](https://patents.google.com/patent/US1632751A). Undercut
  bars with the first overtone tuned to an octave relation.
- M. L. Jones (1930). "Musical instrument." US Patent 1,760,141 (filed
  1928, assigned to J. C. Deagan Inc.).
  [Google Patents](https://patents.google.com/patent/US1760141A).
  Pedal-released damper for metal-bar instruments with fan blades turning
  in the resonators.
- H. J. Schluter (1931). "Vibrant bar for musical instruments." US Patent
  1,838,502 (filed 1930, assigned to J. C. Deagan Inc.).
  [Google Patents](https://patents.google.com/patent/US1838502A). Bars
  thinned so the overtones fall in harmonic relation.
- W. D. Gladstone (1932). "Percussion musical instrument." US Patent
  1,843,553 (filed 1930).
  [Google Patents](https://patents.google.com/patent/US1843553A). A
  revolving fan ("pulsator") in each resonator.
- H. A. Bower (1933). "Control mechanism for vibra harps." US Patent
  1,902,614 (filed 1931).
  [Google Patents](https://patents.google.com/patent/US1902614A).
  Player-controlled motor speed for the tremolo.
- J. Blades & T. Brett (2014). "Vibraphone [vibraharp] (USA)." *Grove
  Music Online*.
  [doi:10.1093/gmo/9781561592630.article.A2258609](https://doi.org/10.1093/gmo/9781561592630.article.A2258609).
- J. Holland, J. Blades & A. B. Acker (2018). "Celesta." *Grove Music
  Online*.
  [doi:10.1093/omo/9781561592630.013.3000000242](https://doi.org/10.1093/omo/9781561592630.013.3000000242).

**The physics.**
- F. Orduña-Bustamante (1991). "Nonuniform beams with harmonically
  related overtones for use in percussion instruments." *J. Acoust. Soc.
  Am.* 90(6), 2935–2941.
  [doi:10.1121/1.401768](https://doi.org/10.1121/1.401768). Erratum:
  91(6), 3582–3583 (1992),
  [doi:10.1121/1.403816](https://doi.org/10.1121/1.403816).
- I. Bork (1995). "Practical tuning of xylophone bars and resonators."
  *Applied Acoustics* 46(1), 103–127.
  [doi:10.1016/0003-682X(95)93953-F](https://doi.org/10.1016/0003-682X%2895%2993953-F).
- J. Petrolito & K. A. Legge (1997). "Optimal undercuts for the tuning of
  percussive beams." *J. Acoust. Soc. Am.* 102(4), 2432–2437.
  [doi:10.1121/1.419625](https://doi.org/10.1121/1.419625).
- T. D. Rossing (1982). "Acoustics of bar percussion instruments."
  *Percussive Notes, Research Edition* 19(3); the vibraphone, 14–15. Decay
  times of its bars with their tubes open, shut and away, and the level of a
  note with the motor on.
- N. H. Fletcher & T. D. Rossing (1998). "Mallet percussion
  instruments." In *The Physics of Musical Instruments*, 2nd edn,
  623–648. Springer, New York.
  [doi:10.1007/978-0-387-21603-4_19](https://doi.org/10.1007/978-0-387-21603-4_19).
- I. Bork, A. Chaigne, L.-C. Trebuchet, M. Kosfelder & D. Pillot (1999).
  "Comparison between modal analysis and finite element modelling of a
  marimba bar." *Acta Acust. united Acust.* 85, 258–266 (no DOI).
- T. D. Rossing (2000). *Science of Percussion Instruments*. World
  Scientific, Singapore. [doi:10.1142/4294](https://doi.org/10.1142/4294).
  Chapter 7, "Metallophones", 64–78:
  [doi:10.1142/9789812709288_0007](https://doi.org/10.1142/9789812709288_0007).
- T. D. Rossing (2001). "Acoustics of percussion instruments: recent
  progress." *Acoust. Sci. Technol.* 22(3), 177–188.
  [doi:10.1250/ast.22.177](https://doi.org/10.1250/ast.22.177).
- F. Soares, J. Antunes & V. Debut (2021). "Multi-modal tuning of
  vibrating bars with simplified undercuts using an evolutionary
  optimization algorithm." *Applied Acoustics* 173, 107704.
  [doi:10.1016/j.apacoust.2020.107704](https://doi.org/10.1016/j.apacoust.2020.107704).
- F. Soares, J. Antunes & V. Debut (2021). "Tuning of bending and
  torsional modes of bars used in mallet percussion instruments."
  *J. Acoust. Soc. Am.* 150(4), 2757–2769.
  [doi:10.1121/10.0006573](https://doi.org/10.1121/10.0006573).
- D. Beaton & G. Scavone (2021). "Three-dimensional tuning of idiophone
  bar modes via finite element analysis." *J. Acoust. Soc. Am.* 149(6),
  3758–3768. [doi:10.1121/10.0005062](https://doi.org/10.1121/10.0005062).
- D. Beaton & G. Scavone (2022). "Experimental measurements of a
  prototype vibraphone bar with three-dimensional cutaway geometry."
  *JASA Express Lett.* 2(8), 083201.
  [doi:10.1121/10.0013470](https://doi.org/10.1121/10.0013470).

**Earlier models and synthesis projects.**
- V. Doutaut & A. Chaigne (1994). "Numerical simulations of bar
  percussion instruments." *J. Phys. IV* 4(C5), C5-613–C5-616.
  [doi:10.1051/jp4:19945131](https://doi.org/10.1051/jp4:19945131).
- A. Chaigne & V. Doutaut (1997). "Numerical simulations of xylophones.
  I. Time-domain modeling of the vibrating bars." *J. Acoust. Soc. Am.*
  101(1), 539–557. [doi:10.1121/1.418117](https://doi.org/10.1121/1.418117).
  Finite-difference model of a non-uniform damped bar struck by a mallet
  with Hertzian contact.
- V. Doutaut, D. Matignon & A. Chaigne (1998). "Numerical simulations of
  xylophones. II. Time-domain modeling of the resonator and of the
  radiated sound pressure." *J. Acoust. Soc. Am.* 104(3), 1633–1647.
  [doi:10.1121/1.424376](https://doi.org/10.1121/1.424376). Adds the
  coupled tubular resonator and radiation; applied to xylophone, marimba
  and vibraphone.
- G. Essl & P. R. Cook (1999). "Banded waveguides: towards physical
  modeling of bowed bar percussion instruments." *Proc. ICMC 1999*.
  [hdl:2027/spo.bbp2372.1999.408](https://hdl.handle.net/2027/spo.bbp2372.1999.408).
- G. Essl & P. R. Cook (2000). "Measurements and efficient simulations of
  bowed bars." *J. Acoust. Soc. Am.* 108(1), 379–388.
  [doi:10.1121/1.429471](https://doi.org/10.1121/1.429471).
- L. Henrique & J. Antunes (2003). "Optimal design and physical modelling
  of mallet percussion instruments." *Acta Acust. united Acust.* 89,
  948–963 (no DOI). [Author preprint](http://projects.itn.pt/Mafra/File4.pdf).
  Finite-element optimisation of vibraphone and marimba bar profiles
  (e.g. 1:4:10), then modal synthesis of mallet impacts.
- G. Essl, S. Serafin, P. R. Cook & J. O. Smith (2004). "Theory of banded
  waveguides." *Computer Music J.* 28(1), 37–50.
  [doi:10.1162/014892604322970634](https://doi.org/10.1162/014892604322970634).
- P. Rucz, M. Á. Ulveczki, J. Angster & A. Miklós (2021). "Simulation of
  mallet percussion instruments by a coupled modal vibroacoustic finite
  element model." *J. Acoust. Soc. Am.* 149(5), 3200–3212.
  [doi:10.1121/10.0004216](https://doi.org/10.1121/10.0004216). Coupled
  3D bar, resonator and radiation model with nonlinear mallet contact.
- F. Soares, J. Antunes & V. Debut (2022). "A minimal model of the
  bar-resonator vibroacoustic interaction in mallet percussion
  instruments." *Applied Acoustics* 199, 109049.
  [doi:10.1016/j.apacoust.2022.109049](https://doi.org/10.1016/j.apacoust.2022.109049).
  The bar's fundamental as an oscillator coupled to the tube: the
  two-oscillator model of this brief.
- F. Soares, V. Debut & J. Antunes (2023). "The bar-resonator interaction
  in mallet percussion instruments: a multi-modal model and experimental
  validation." *J. Sound Vib.* 548, 117528.
  [doi:10.1016/j.jsv.2022.117528](https://doi.org/10.1016/j.jsv.2022.117528).
- [STK ModalBar](https://ccrma.stanford.edu/software/stk/classstk_1_1ModalBar.html)
  (P. R. Cook & G. P. Scavone, Synthesis ToolKit): modal struck bar with
  marimba and vibraphone presets and vibrato controls.
- [Csound `vibes` opcode](https://csound.com/docs/manual/vibes.html)
  (J. ffitch after P. R. Cook): struck metal bar as in a vibraphone, with
  tremolo frequency and amplitude inputs.
- [Faust physmodels.lib `marimbaModel`](https://faustlibraries.grame.fr/libs/physmodels/)
  (GRAME Faust libraries): modal bar generated with Mesh2Faust from a 3D
  model, coupled to a resonance tube.
- [Pianoteq Vibes](https://www.modartt.com/vibes) (Modartt, 2009):
  physically modelled vibraphones with adjustable tremolo and mallet
  hardness.
- [Pianoteq Celeste](https://www.modartt.com/celeste) (Modartt, 2010):
  physically modelled celesta and glockenspiel.
- [Pianoteq Xylo](https://www.modartt.com/xylo) (Modartt, 2010):
  physically modelled xylophone and bass marimba.
- [Chromaphone 3](https://www.applied-acoustics.com/chromaphone-3/)
  (Applied Acoustics Systems, 2020; first version 2011): pairs of coupled
  modelled resonators, including beam, marimba and tube types, excited by
  a mallet.
- [Collision](https://www.ableton.com/en/packs/collision/) (Ableton with
  Applied Acoustics Systems, 2009): physically modelled mallet and
  resonators for Ableton Live.

**Further sources used in this model.**

* G. R. Cowper, "The shear coefficient in Timoshenko's beam theory",
  *J. Appl. Mech.* 33 (1966).
* J. N. Reddy, "On locking-free shear deformable beam finite elements",
  *Comput. Methods Appl. Mech. Eng.* 149 (1997): interdependent
  interpolation.
* W. C. Young and R. G. Budynas, *Roark's Formulas for Stress and Strain*,
  7th ed., McGraw-Hill (2002): the torsion constant of a rectangle.
* L. D. Landau and E. M. Lifshitz, *Fluid Mechanics*, 2nd ed., Pergamon (1987),
  §11: the dipole of a body moving through a fluid, its own volume and its added
  mass.
* [Vibraphone](https://www.vsl.co.at/academy/percussion/vibraphone), Vienna
  Symphonic Library Academy (tubes 5–6 cm across over bars 3.9–5.7 cm wide), and
  [Vibraphone](https://en.wikipedia.org/wiki/Vibraphone), Wikipedia (holes
  drilled through the bars' width for the cord; tubes slightly wider than their
  bars).
* C. Zener, "Internal friction in solids II: general theory of
  thermoelastic internal friction", *Phys. Rev.* 53, 90 (1938).
* H. Levine and J. Schwinger, "On the radiation of sound from an
  unflanged circular pipe", *Phys. Rev.* 73, 383 (1948): the 0.61a end
  correction.
* V. Chatziioannou and M. van Walstijn, "Energy conserving schemes for the
  simulation of musical instrument contact dynamics", *J. Sound Vib.* 339
  (2015).
