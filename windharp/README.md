# Wind Harp

The Aeolian harp, made playable. Strings stretched in the wind sing by
themselves: air flowing across a thin cylinder sheds a von Kármán vortex
street, the alternating vortices push the string across the wind, and when
their rate nears one of the string's harmonics the wake locks onto it and the
string sounds that harmonic, often a high one. Here every key is a course of
nylon strings behind its own shutter, five to a key at the start, tuned alike and of
different thicknesses, as old Aeolian harps had. Pressing the key slides the shutter open and
lets the wind onto the strings; nothing strikes or bows them, and nothing is
sampled. The wake is a row of van der Pol oscillators along the string, the
model that Facchinetti, de Langre and Biolley built for cables, and a linear
analysis of the string and its wake (de Langre's coupled-mode flutter) says
where each harmonic locks in. A key's own string is cut so that at the reference
wind, a gentle 4 m/s breeze, it locks onto its third harmonic on the key's
note; the others sound the same note in a little more wind or a little less, and
one takes over where another lets go. More wind and every held note climbs its own harmonic series;
less and it comes down, later than it went up. Gusts carry notes
between harmonics, and Kircher's harp, all strings in unison and differing
only in thickness, turns the wind into chords of harmonics.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/windharp/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (80 keys, A0–E7, 400 strings): open a key's shutter |
| `←` `→` | octave |
| `↑` `↓` | wind speed |
| `Space` | sustain: the shutters stay open after the keys come up |
| MIDI | notes, velocity (how far and how fast the shutter opens), release velocity (how fast it shuts), sustain pedal (CC64); **mod wheel and aftertouch = more wind** (channel aftertouch for every string, polyphonic for its own key's) |
| Touch | lean on a held key (slide the finger along it, either way, or press harder with an Apple Pencil) = aftertouch: more wind on that key's strings |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Aeolian harp: a steady wind | hold a key: the wind makes the string sing, and nobody plucks it |
| Kircher's harp: one note's harmonics | every string tuned to one note, each thickness singing another harmonic of it |
| A gusty evening: the notes swell and fade | gusts: notes swell and fade |
| Wind rising: the treble leaps an octave | the wind rises: the high strings jump an octave |
| Cloister: low harmonics under stone vaults | low strings in a stone cloister |
| A storm in the strings | hold a chord through a storm: the strings keep changing harmonics |
| Heavy wound strings: slow to wake | heavy strings: they take a long time to wake |
| On the 7th harmonic: a third no piano has | strings on their seventh harmonic: play thirds, and hear one that no piano has |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. Vortex shedding and the Strouhal number

Wind of speed U across a cylinder of diameter D sheds vortices alternately
from its two sides, at the Strouhal frequency

  f_s = St · U / D,   Re = U D / ν

Strouhal (1878) found that the tone of a wire in moving air has a pitch
proportional to the speed over the diameter, and Rayleigh (1879) showed that an Aeolian string swings across the
wind, not along it: it is the alternating lift that drives it. St depends
on the Reynolds number Re. Below Re ≈ 47 the wake is steady and nothing is
shed; above, up to Re = 150, the model uses Williamson & Brown's (1998) two-term fit to
two-dimensional laminar shedding, and from 300 to 2000, where the wake is
three-dimensional, Norberg's (1987) fit to his measurements,

  St = 0.2698 − 1.0271 / √Re  (Re ≤ 150),   St = 0.215 − 3.4 / Re  (300 ≤ Re ≤ 2000)

joined, and carried on above 2000, by straight lines in log Re through what he
measured (0.184 at Re 200, 0.210 at 5000, 0.201 at 10⁴). So St is 0.120 at Re = 47, 0.167
at 100, 0.212 at 1000 and 0.201 at 10⁴; fourteen of his measurements from Re 200 to
24 000 lie within 1.5 % of it (the tests check them). Air
is taken at 20 °C: ν = 1.516×10⁻⁵ m²/s, ρ = 1.204 kg/m³, c = 343 m/s.

The shedding switches on at Re ≈ 47 as a supercritical Hopf bifurcation:
Provansal, Mathis & Boyer (1987) found that near this threshold the wake's
growth follows a Stuart–Landau equation, whose growth rate is proportional
to the distance from threshold and whose saturated amplitude grows as its
square root. The model scales the wake's own growth by
r = (Re − 47)/13, held between −1 and 1, so that shedding fades in over
47 < Re < 60 with amplitude 2√r and a wake below 47 dies away.

### 2. The wake as a van der Pol oscillator

Facchinetti, de Langre & Biolley (2004a) describe the fluctuating lift by a
wake variable q, the lift coefficient over half its fixed-cylinder value
(C_L = ½C_L0 q), which obeys van der Pol's equation and feels the
cylinder's acceleration:

  q̈ + εΩ (q² − r) q̇ + Ω² q = (A/D) Ÿ

with their constants ε = 0.3, A = 12 and C_L0 = 0.3, and γ = 0.8 below.
They compared several couplings with experiments and found that coupling to
the acceleration reproduces the observed lock-in domains;
these are their published values. (On these strings they give a smaller swing than the measured one
in the bass: see Simplifications.) Left alone (a fixed cylinder), the wake
swings with amplitude 2√r and, because ε is not small, a little below Ω:
the van der Pol limit cycle runs at κΩ, κ = 1 − ε²/16 + 17ε⁴/3072 = 0.99442
(the Lindstedt–Poincaré series). The model sets Ω = 2πf_s/κ, so that the
free wake sheds exactly at the Strouhal frequency (the tests check κ and the
limit cycle's amplitude, 2.001 in its fundamental, against a Runge–Kutta
integration).

### 3. The string

Each string is nylon (ρ = 1140 kg/m³, E = 4 GPa, typical values), pinned at
both ends, moving across the wind (Y), in modal form:

  m Ÿ + (r_s + r_f) Ẏ − T Y'' + E I Y'''' = ¼ ρ U² D C_L0 q(x, t)

  f_n = n f₀ √(1 + B n²),   f₀ = (1/2L) √(T/m),   B = π³ E D⁴ / (64 T L²)

The mass per length m includes the air the string carries with it
(ρπD²/4); r_s is the string's own loss (each mode at ζ = 1/2Q, the
**String Q**, 500 by default); and r_f = γΩρD² is the flow's damping on a
moving cylinder, which acts only where the shutter is open. The mass ratio
m* = m/ρD² is 744 for plain nylon; the **String mass (winding)** knob
multiplies it, as a metal winding would, without thickening the string.

The wake lives at J stations, the midpoints x_j = (j + ½)L/J, one for each of
the N modes kept. Each station feels the string's acceleration there and
pushes on the string with its own lift, so the wake can take the shape of
whichever mode it locks onto (a single wake oscillator for the whole string
could never drive an even mode, whose shape averages to zero). With
stations evenly spaced at the midpoints, projecting the lift onto the modes
is an exact discrete sine transform, so the modes stay independent. (The highest mode, as
many half-waves as stations, is ±1 at every one of them, so its share of the lift is halved.) A
string keeps the modes up to the Strouhal frequency in the strongest wind that can
blow (12 m/s, with gusts and aftertouch) and one more: 7 to 15 at the default tuning, up to 30 for Kircher's harp.

### 4. Cutting a string for each key

At the reference wind U₀ = 4 m/s a key's own string must shed at its key's note
and lock onto its harmonic n₀ (the **Sounding harmonic**, 3 by default). So
its diameter solves D = St(U₀D/ν) U₀/f_note, and its fundamental is chosen
so that f_n0 = f_note, stiffness included. Its length follows a harp-like
scale, L = 0.8 m × (f₀/100 Hz)^−½, and the tension tunes it,
T = m(2Lf₀)²:

| key | D (mm) | L (cm) | T (N) | stress (MPa) | f₀ (Hz) | B | Re at U₀ |
|---|---|---|---|---|---|---|---|
| A0 | 29.7 | 316.1 | 1296 | 1.9 | 6.4 | 0.12 | 7836 |
| C2 | 12.9 | 179.3 | 764 | 5.8 | 19.9 | 0.022 | 3411 |
| G3 | 4.33 | 99.5 | 278 | 19 | 64.6 | 2.5×10⁻³ | 1142 |
| C4 | 3.23 | 85.9 | 207 | 25 | 86.7 | 1.4×10⁻³ | 851 |
| C5 | 1.58 | 60.6 | 100 | 51 | 174.2 | 3.3×10⁻⁴ | 417 |
| C6 | 0.71 | 42.8 | 40 | 102 | 348.7 | 6.6×10⁻⁵ | 186 |
| C7 | 0.29 | 30.3 | 14 | 204 | 697.6 | 1.1×10⁻⁵ | 77 |
| E7 | 0.19 | 27.0 | 7 | 257 | 879.0 | 4.7×10⁻⁶ | 50 |

From G3 to C7 these are buildable: fishing line at the top, a 4.3 mm nylon
cord (about as thick as a telephone wire, which sings at the same pitch in the
same wind) at the bottom, under tensions of 14–280 N and stresses well
within nylon's. Re stays between 77 and 1150 there, above 47 everywhere: the
C7 string keeps shedding down to 61 % of U₀ (at full strength down to 78 %).
The Strouhal frequency falls as 1/D, so the bass needs thick strings, and
below G3 they become ropes, cut by the same rule: 12.9 mm and 1.8 m at C2,
29.7 mm and 3.2 m at A0 (as a solid rod, stiff enough to stretch its
harmonics: B = 0.12). They are slow to move: A0 takes 3.5 s to speak, C1
3.2 s, G2 1.7 s. At the top the rule runs out. A thinner string sheds at a
higher frequency only while its Reynolds number stays above 47, and St
falls towards 0.12 as Re does: no diameter makes St(U₀D/ν)·U₀/D more than
about 2.7 kHz. E7 (2637 Hz) sheds at Re 50, from 94 % of U₀ up; F7 would
need Re 45, so the keys stop at E7. Stiffness stretches each string's harmonics a
little, most in the bass (G3's 4th harmonic, a fourth above its note, comes
15 ¢ wide).

### 5. Courses: several thicknesses to a key

A string locks only within about ±2.6 % of the wind that sheds at one of its
harmonics (section 6), and the winds of its 3rd and 4th harmonics are 33 %
apart. Alone, it would fall silent over most of the Wind slider: a held C4 keeps within
14 dB of its level at 4 m/s for 45 % of the way from 3.6 to 8 m/s. Old Aeolian harps had an
answer. Their strings were tuned in unison and differed in thickness (the 1911
*Encyclopædia Britannica*: "a dozen or less catgut strings of different
thickness"), and a thicker string sheds at the same frequency in a stronger wind,
so in any wind some of them sing.

Each key has such a course behind its shutter. The strings share its tuning,
within a seeded 0.6 ¢ (so two that lock at once beat slowly), and each is cut, by the
rule of section 4, to sound the note in its own wind. Those winds lie 4.4 % apart, about a
band's width: 3.66, 3.83, 4, 4.18 and 4.37 m/s, which at C4 takes nylon of 2.94, 3.08,
3.23, 3.38 and 3.53 mm. A course has as many strings as reach the next harmonic, and
five at most: five up to n₀ = 4 (400 strings on the 80 keys), four for the 5th and 6th, fewer
above. Together their bands run from 3.55 to 4.46 m/s on C4's 3rd harmonic, 4.73 to
5.95 on its 4th and 5.92 to 7.48 on its 5th, so as the wind rises
the note climbs its series almost without a break: it falls quiet between the 3rd harmonic and the
4th, near 4.6 m/s, and, below them, between the 2nd and the 3rd, near 3.3. In the tests
C4, C5 and C6, held while the wind rises from 3.6 to 8 m/s, stay within 14 dB of their level at 4 m/s for
96–99 % of the way; their own strings alone do for 39–45 %.

At the reference wind only the key's own string sounds, and the others lie still.
In a stronger wind, where the harmonics lie closer, two or three may sing at once, sometimes on
neighbouring harmonics.

### 6. When does a harmonic lock? The linear analysis

Take one mode n of the string and the wake shaped like it. In units of the
wake's time 1/Ω and of D, they are Facchinetti's pair, linearised:

  ÿ + λ ẏ + δ² y = M q,   q̈ − ε q̇ + q = A ÿ

  δ = ω_n/Ω,   λ = 2ζδ + γ/m*,   M = C_L0 / (16π² St_Ω² m*)

(St_Ω = ΩD/2πU), and their characteristic equation is

  (s² + λs + δ²)(s² − εs + 1) = A M s²

The wake's own root grows at about εΩ/2 whatever the string does: the wake
starts by itself in a few cycles. De Langre (2006) showed that lock-in is a
second instability: drop the dissipative terms (the wake, once saturated,
neither gains nor loses on average), and the string's root and the wake's
merge into a growing pair, coupled-mode flutter, exactly when

  |δ − 1| < √(A M)

That is the band of wind in which harmonic n locks in. With the published
constants and nylon in air, M is tiny (m* is large: 5.7×10⁻⁵ for C4), so
√(AM) is 0.026 in the bass to 0.036 at the top: each harmonic's band is
about ±2.6 % wide in wind. For C4's own string, harmonic 3 locks between 3.88 and 4.08
m/s, harmonic 4 between 5.17 and 5.44 m/s, harmonic 5 between 6.48 and
6.83 m/s. Inside the band the coupled pair grows at Re s, 20.2/s for C4 at
the band's middle and 227/s for C7 (damping included).

The engine reproduces this exactly when its wake's own growth is turned down
(ε = 0.001): a kicked C4 string grows at 20.8/s (model 20.7/s), C6 at
95.0/s (94.9/s). With the published ε = 0.3 a kicked wake grows at its own
root's rate (C4: 253/s, model 248/s), saturates within a few cycles and
then drives the string at resonance while the string pulls the wake's phase
into step. The string then rises at a little under half the coupled-mode rate (C4
0.47, C6 0.42 of it, from 3 % to 30 % of its final swing). Every key from G3 to
C7 speaks within a second at the reference wind: its string reaches half its final
swing after about 0.7 s at G3 (it varies with the turbulence that seeds it),
0.6 s at C4, 0.28 s at C5 and 0.07 s at C7 (and 3.5 s on the A0 rope).
The bass, heavy and slow to move, swells in; the treble starts almost at once.

The tests check the band in the engine. Opening a shutter at a steady wind
inside the band locks the string; a string whose wind rises slowly locks
onto each harmonic where its band begins (C6's own string: harmonics 3, 4
and 5 at 3.93, 5.04 and 6.03 m/s, predicted 3.86, 4.98 and 5.96), and when
the wind falls it locks where each band ends (4.09, 5.20 and 6.22 m/s,
predicted 4.10, 5.21 and 6.23). The lag of a few per cent is the time the string takes to
grow.

### 7. Holding on: hysteresis and the harmonic balance

Once locked, a string holds its harmonic beyond the band. To find how far,
the model balances the locked state's first harmonics: with
y = Re(Ŷe^{iωt}) and the van der Pol term averaged, (q² − r)q̇ → (|Q̂|²/4 −
r)q̇, each station j of a string locked on mode n (shape φ_j) answers its own
forcing Aω²Ŷφ_j as a forced van der Pol oscillator,

  |Q̂_j|² [(1 − ω²)² + ε²ω² (|Q̂_j|²/4 − r)²] = (A ω² Ŷ φ_j)²

and the mode needs

  δ² − ω² + iλω + A M ω² Σ_j φ_j² / (1 − ω² + iεωP_j) / Σ_j φ_j² = 0,   P_j = |Q̂_j|²/4 − r

Newton finds ω and Ŷ; following the solution as the wind moves finds where
the locked branch ends. For C5's own string it reaches from 3.79 to 4.19
m/s, beyond the band (3.88–4.08) on both sides. Stepping the wind away from
it locked in the engine, it lets go at 4.26 m/s rising (balance 4.19) and
3.82 m/s falling (balance 3.79). So, rising, a string holds its harmonic past
where it would have picked it up, and falling, it holds the next one down
past where that began: the hysteresis that Brika & Laneville (1993) found
on a long flexible cylinder. Between bands the string drops out of lock
altogether, and another of its course takes the note (section 5).

The same balance gives the locked swing. At the band's middle the engine
swings at G3 0.0604 D (balance 0.0611), C4 0.0611 (0.0619), C6 0.0869 (0.0877)
and C7 0.1375 (0.1386). With the wake's turbulence (section 10) the bass
strings, at high Re, lose about 5 % of that (G3 0.0574, C4 0.0585).

### 8. Mass and damping

A heavy string is hard for the wake to move. The locked swing depends on
the mass–damping product m*ζ, the combination the Skop–Griffin and Scruton
numbers are built on (Sc = 2m*ζ here): at C7, m*ζ = 1.49, 0.74, 0.37 and 0.19
give Ŷ/D = 0.073, 0.137, 0.230 and 0.335, and a string wound to four times
the mass with four times the Q swings as the plain one (within 4 %). Mass
alone sets the band: √(AM) ∝ 1/√m*, so the four-times-heavier string's band
is half as wide, and a wind that the light string still locks in leaves it
silent. With plain nylon and the default Q, m*ζ = 0.74.

### 9. Shutters, release and the voices

Each key's strings sit behind a shutter that slides along them. Velocity is how far
and how fast the key opens it: over 0.4 + 0.6 × velocity of the strings' length, in 300 ms × (1/30)^velocity:
254 ms at velocity 0.05, 28 ms at the
computer keyboard's 0.7, 10 ms at full velocity. The wind reaches each wake
station as the shutter passes it; a covered station's wake decays (its r is
−1) and has no lift, no turbulence and no flow damping. So a soft touch drives the string over
less of its length and leaves it quieter: 8 dB under a hard one at C3, C5 and E6, on the same note. And a slow shutter lets
the wind onto the string a little at a time, and the note starts later and
more gently. Key-up shuts it in 40 ms (with MIDI release velocity, from
100 ms to 15 ms); the wake dies, and the string rings down at its own
damping ζω = ω/2Q (tested within 5 %): 4.2 s to −60 dB at C4. The pedal
keeps the shutters open.

One voice per key: pressing a sounding key reopens its shutter on the same
strings. Beyond 12 keys the quietest one whose key is up (or, failing
that, the quietest held one), never one under 50 ms old, fades out over 30
ms. A changed n₀, tuning or winding gives the next press new strings and
fades the old.

### 10. Turbulence and gusts

Above Re ≈ 180 a real wake turns three-dimensional and its tone broadens.
Each wake station gets a small random force, seeded, sized so that a free
wake's line is 0.2 % wide (full width at half height) at Re ≤ 180, widening
to 1.5 % at Re ≥ 1000; there is none below Re = 47, where the wake is
steady. It breaks the symmetry a perfectly still wake would keep (a wake
shaped like an odd mode could never start an even one), and it is part of
the faint wind noise in the sound.

The wind itself gusts: U(t) = U (1 + I_u g(t)), with the **Gustiness** I_u
the turbulence intensity σ_u/U and g of unit variance. Atmospheric
turbulence has a von Kármán spectrum, flat below a corner f_c = 1/2πT_u
(T_u the **Gust time scale**) and falling as f^−5/3 above. The engine makes g
as the sum of two seeded Ornstein–Uhlenbeck processes with corners f_c and
6 f_c, sharing the variance 62 : 38, whose spectrum follows von Kármán's
within 2 dB from f_c/3 to 6 f_c. A string near the edge of its lock
flickers: a C6 held where its 3rd harmonic lets go changes harmonic
or drops in and out of lock 4 times in 10 s with 5 % gusts, and not once
in a steady wind. Light gusts pass a note between the strings of its course, so it
swells and fades; stronger ones carry it to the next harmonic and back.

### 11. Kircher's harp

Kircher (1650) strung his Aeolian harp with gut strings tuned in unison and
found that the wind drew other intervals from them. With **Tuning** set to
Kircher, every string is tuned to the same fundamental (G3 by default, the
**Unison note**) at the same length (57 cm), and only the gauges differ. Each key's course is
cut to shed, at U₀, at the harmonic of G3 nearest the key's note, and sounds that harmonic:
G4, D5, G5, B5 and F6 sound harmonics 2, 3, 4, 5 and 7 (B5 12 ¢ and F6
30 ¢ under equal temperament, as harmonics are). Harmonics are
further apart than keys, so neighbouring keys share one: every key up to C♯4 sounds G3 itself,
D4 to B♭4 the 2nd harmonic, B4 to E5 the 3rd. The low ones are the loudest, since the lower a harmonic
the thicker its string: at the reference wind C4 is 15 dB over B5. Hold a handful and raise the wind,
and each climbs its own series: the chord of harmonics re-forms.

### 12. The sound

The strings run over a bridge on the box's top and are fastened at the far
end to a rigid block. The bridge feels each string's slope, F_b = T Σ (nπ/L) a_n, summed over the
key's course. Above its lowest modes the top acts on average as a mass-like
plate, and the model takes the pressure it radiates at r = 1 m as

  p = ρ F_b / (2π m'' r) · H(f),   |H| = √(1 + (f/500 Hz)²) / √(1 + (f/4 kHz)²)

with m'' the top's mass per area under the string. As on a harp's
soundboard the top tapers, 4 kg/m² under the G3 strings (with its bars) to
0.36 kg/m² under C7, which evens the registers by 21 dB; below G3 it goes on
thickening, to 22 kg/m² under the A0 rope. H is the
top's radiation efficiency: below its coincidence frequency (around 4 kHz
for a 3 mm spruce top) a finite plate radiates from its edges and corners,
and more efficiently the higher the frequency. The model takes it as one
first-order shelf rising 6 dB an octave from 500 Hz and levelling off by
4 kHz (the model's choice of curve): +0.6 dB at G3, +1.0 dB at C4, +3.1 dB
at C5, +7.0 dB at C6 and +11.6 dB at C7. The box's lowest resonances add broad
peaks: the air in the box through its rose holes at 140 Hz (Q 6), and plate
modes at 235, 370, 580 and 900 Hz (Q 8–10), each a band-pass of the summed
force with gain 1.4–1.8 at its peak. Two microphones, by the box's bass and
treble ends, hear each key's force by its place across the box and the
resonances in or out of phase.

The wake's lift also radiates directly, as a dipole (Curle 1955; Phillips
1956 computed the aeolian tone this way):

  p = cos θ / (4π c r) · dF_L/dt,   F_L = ¼ ρ U² D C_L0 Σ_j q_j Δx √(ℓ_c / Δx)

A fixed cylinder's lift is correlated only over a few diameters along the
span, ℓ_c = 5 D here (the model's choice), so each station's span radiates
as Δx/ℓ_c independent cells. That puts the aeolian tone 37–46 dB under
the box's sound of a locked key (C4–C6): when a string locks you hear the
string. Where none does, what remains, mostly the shedding itself at the
Strouhal frequency, is 31–41 dB under the locked note (C5's own string at 4.66 m/s: 609
Hz, the Strouhal frequency 613 Hz, 34 dB under), and slides with the wind.

**Voicing.** The thick bass strings carry far more force than the fine
treble ones: with a flat top a forte note would peak at 0.3 in the bass and 0.02 at C7,
22 dB apart. The tapered top evens it out: at the
reference wind a forte note peaks at 0.26–0.35 from G3 to B3, 0.18–0.29
from C4 to B4, 0.17–0.24 from C5 to B5 and 0.21–0.25 from C6 to C7 (the
tests hold every key to 0.1–0.5 at 44.1 and 48 kHz). The page then trims
the whole instrument by −4 dB.

### 13. The engine

- **Each sample**, for each sounding string: the modes' accelerations give
  each station's acceleration (a sine transform, split into odd and even
  modes, which are symmetric and antisymmetric about the middle); each
  station's wake advances by leapfrog, its velocity half a step ahead, with
  its damping εΩ(q² − r)q̇ taken at the mean of the old and new velocity
  (where that damping, c = εΩ(q² − r)h/2, would reverse the velocity within
  one step, c > 1, it stops it instead) and its frequency prewarped,
  Ω_d = (2/h) sin(Ωh/2), so that its linear part rings at Ω exactly; the new
  lift is projected back onto the modes; and each mode advances exactly
  under a force running linearly from the old lift to the new (a first-order
  hold, so the loop has no half-sample delay).
- **The wind** (slider gliding over 60 ms, gusts, aftertouch gliding too) and
  everything that follows from it, Ω, r, the lift's size and the flow's
  damping, is worked out at each end of a 128-sample block and ramped
  linearly across it, sample by sample.
- **Each string at its own rate.** A string whose top mode and fastest
  shedding (at 1.5 × the top wind) keep ωh under 0.4 at a half or a quarter
  of the sample rate steps at that rate, its force and lift brought back by
  linear interpolation: at 48 kHz the strings up to G♯3 step at 12 kHz, those from B3 to G4 at
  24 kHz and those from B♭4 at 48 kHz (between, the thicker of a course step slower). The leapfrog is prewarped and the modes exact
  at any step, and the decimated strings lock and swing as at the full rate.
  The other way, a string whose wake's Ωh would pass the same 0.4 at the
  sample rate (the top strings in a strong wind: C7 at 12 m/s sheds at
  7.9 kHz, Ωh 1.1 at 44.1 kHz) steps 2, 4 or 8 times a sample, as few as keep
  it under, and is heard at each sample's last step. The prewarping holds
  only the leapfrog's linear part: its limit cycle runs 0.021 (Ωh)² fast
  (0.34 % at 0.4), its swing strays from 2√r past Ωh ≈ 0.8, and from about
  1.2 the limit cycle itself reaches c > 1, where a step at the sample rate
  went to NaN. At the reference wind and A = 440 Hz every string keeps to
  one step a sample or fewer, at 44.1 kHz and above.
- **Only the strings that could sound.** A string whose shedding is far from all its
  harmonics (over 1.5 half-widths of a lock-in band, or 4 while it still swings) has its wake let go, over a block, and only rings; the wake
  starts again when the wind brings it near one. The key's own string is always worked out, so there is always an aeolian
  tone. At the reference wind that leaves one wake in five, and the sound within 0.1 dB of
  what all five give. A mode far from the shedding (under half of it, or over 1.6 times) just rings too.
- **Cost.** Ten keys held across the compass (50 strings) take about 7 % of one core at 48 kHz
  at 4 m/s, 16 % at 6 and 19 % at 8, in the page's WebAssembly on the shared machine this was
  measured on; ten in the top octave 8, 24 and 56 %. The Quality setting lowers it (below).
- **No allocation** in `process()`: a key's strings are built when it is
  first pressed.
- **In C++**: the engine and the model are C++, built as WebAssembly for
  this page. The page's map and table come from the same model. A string's
  design is a closed form, made as the key is pressed into a fixed pool of
  voices.

## What to listen for

`examples/windharp/` (regenerate with `node tools/render-windharp.mjs`):

1. **01-a-slow-tune-in-a-breathing-wind**: a slow tune over sustained
   chords while the wind breathes a few per cent about 4 m/s, every key
   on its third harmonic: each chord swells in, the bass last.
2. **02-one-note-as-the-wind-rises-and-falls**: a held G5 as the wind
   rises from 3.6 to 6.9 m/s and falls again. Rising, it climbs from its 3rd
   harmonic (G5) to its 4th (C6) and 5th (E6), one string of its course after another;
   falling, each harmonic comes in later and holds on lower (hysteresis).
3. **03-gusts-carry-a-chord-between-harmonics**: C5, E5 and C6 in a 4.5 m/s
   wind with 20 % gusts: they swell and fade, and climb from the 3rd harmonic to the
   4th and 5th and back.
4. **04-kircher-harp-unison-strings-in-a-rising-wind**: Kircher's harp, all
   strings tuned to G3; five keys sound its harmonics 2–6 (G4 D5 G5 B5
   D6) at 4 m/s; as the wind rises to 5.9 m/s each climbs its own series and
   the chord of harmonics changes, ending on harmonics 3, 4, 6, 7 and 9.
5. **05-light-then-heavy-string**: a third on plain nylon, then on strings
   wound to six times the mass: the heavy strings swing six times less
   (their mass–damping is six times larger) and take half as long again to speak,
   but sound about as loud, their tension being six times higher.
6. **06-slow-then-fast-shutters**: a rising arpeggio with slow shutters
   (velocity 0.1, 210 ms, 46 % open) and then fast ones (10 ms, fully open).

On the page, the **Lock-in map** draws the Strouhal frequency of each of the last key's strings
against the wind, across the harmonics they share, each band of lock-in from the linear
analysis dark and the locked branch's reach (the hysteresis) pale, with the
wind now as a dot trailing its gusts. **The string and its wake** shows the
swing of the loudest string in slow motion, the wake at each station, and a cross-section
with the vortex street peeling off downstream. The **Spectrogram** shows
the climb from harmonic to harmonic, and **The strings of** the last key lists its own string's dimensions, its Reynolds
number and mass–damping, and each harmonic's band, reach, growth rate and
locked swing, with the winds and thicknesses of the others.

## Files

```
windharp/index.html, style.css            page
windharp/src/windharp-model.js            constants, and what the tests hold the C++ to: Williamson & Brown's Strouhal fit (to Re 150),
                                          the linear analysis (de Langre's coupled-mode flutter), von Kármán's gust spectrum
windharp/src/windharp-params.js           parameters and presets
windharp/src/windharp-main.js             page wiring and views
windharp/src/windharp-wasm.js             the engine and model as WebAssembly (windharp/wasm/windharp.wasm)
native/instruments/windharp/              the physics in C++: model (the wake, the strings and their courses, the linear
                                          analysis, the harmonic balance, shutters, gusts, the box), engine, generated
                                          tables, reference (plugins and WebAssembly)
test/windharp-tests.mjs                   node test/windharp-tests.mjs (36 tests, about 30 s)
tools/render-windharp.mjs                 node tools/render-windharp.mjs → examples/windharp/
```

## Simplifications

- **A wake oscillator, not a flow.** The wake is Facchinetti's van der Pol
  model with its published constants, which they compared with forced and
  free vibration experiments on rigid cylinders, not Aeolian strings. It has no spanwise coupling between stations, no drag
  fluctuation (the in-line force at 2f_s) and no in-line motion of the
  string.
- **St(Re)** is measured on fixed, smooth cylinders in a quiet flow. Around Re 190–260, where shedding turns
  three-dimensional, real cylinders jump between two curves; the model takes one line.
  The shedding's onset ramp (full by Re = 60) and the wake's line widths are
  the model's choices.
- **The swing.** With the published constants the bass strings swing about 0.06 D, where the measurements
  gathered in the Griffin plot (reviewed by Williamson & Govardhan 2004) give about 0.16 D
  at this mass–damping. Measured swings fall at low Reynolds numbers, towards what the model gives in the
  treble, so no one change of the constants would mend both, and they are left as published. It isn't
  heard, since the output's level is set to suit.
- **The width of lock-in.** In a steady wind each string of the model holds a harmonic over a few per cent of the wind.
  Harps in real air do better: in a student's wind-tunnel test of a nylon-strung harp (Spalding 2021) each
  harmonic "would typically only appear for a range of 2–3 m/s", at winds of 5–10 m/s. The course of
  thicknesses covers about 1 m/s a harmonic.
- **The linear and balance analyses** treat one mode at a time, with a wake
  shaped like it; the engine lets all modes and stations interact. They
  agree within the tolerances above. Opened at a steady wind, a string locks
  most readily in the upper part of its band: the saturated wake runs at
  κΩ, half a per cent below the Ω the linear analysis uses.
- **The string** is uniform, pinned at rigid ends, with one Q for every mode
  and the flow's damping γΩρD² averaged over the open span. Its bending
  stiffness is a solid nylon rod's even when it is wound, and heavily wound
  treble strings would be beyond nylon's strength.
- **The box** is a mass-like plate with five broad resonances and a
  radiation-efficiency shelf, not a modal model of a real case, and it does
  not act back on the strings: no sympathetic coupling through the bridge,
  so the strings of a course, which a shared bridge would pull towards one
  another, beat freely.
- **The aeolian tone's** level rests on the chosen correlation length; a
  vibrating string correlates its wake further along the span than that.
- **Shutters** expose each station all at once as they pass; the flow round
  a shutter's edge is not modelled.

## Quality

The Quality setting (for phones and older computers) keeps
High as described here: as many as five strings to a key. Medium has four at most and Low
three, so a rising wind leaves wider gaps between harmonics. The strings that are left play exactly as at
High: their modes and wake stations are what make them lock onto
a harmonic, so none are left out. Medium and Low also trim the strings you
have shut: they ring on until about 90 dB (Medium) or 70 dB (Low) down rather
than 130, and with more than 8 (Medium) or 6 (Low) keys sounding the quietest
shut one fades out. Held and pedalled keys are let go only past 12, as at
High. Ten keys held at 6 m/s cost about 16 % of a core at High, 11 % at Medium and 8 % at Low.

## Prior art and references

**The instrument and its history.**
- A. Kircher (1650). *Musurgia universalis*, vol. 2, book IX,
  Machinamentum X, pp. 352–355. Rome.
  [archive.org scan](https://archive.org/details/chepfl-lipr-AXC19_02/page/n378/mode/1up).
  The Aeolian harp: gut strings tuned in unison or octaves, which sound
  other intervals than their open notes in the wind.
- K. S. (1911). "Aeolian Harp." *Encyclopædia Britannica*, 11th ed.
  [StudyLight's transcription](https://studylight.org/encyclopedias/eng/bri/a/aeolian-harp.html).
  Catgut strings of different thickness, tuned in exact unison: the courses of section 5.
- V. Strouhal (1878). "Ueber eine besondere Art der Tonerregung." *Ann.
  Phys.* 241(10), 216–251.
  [doi:10.1002/andp.18782411005](https://doi.org/10.1002/andp.18782411005).
- Lord Rayleigh (1879). "Acoustical observations. II." *Phil. Mag.*
  7(42), 149–162.
  [doi:10.1080/14786447908639584](https://doi.org/10.1080/14786447908639584).
  Shows that the Aeolian string vibrates across the wind, not along it.
- H. Bénard (1908). "Formation de centres de giration à l'arrière d'un
  obstacle en mouvement." *C. R. Acad. Sci.* 147, 839–842.
  [archive.org scan](https://archive.org/details/comptesrendusheb147acad/page/n846/mode/1up).
- T. von Kármán (1911, 1912). "Über den Mechanismus des Widerstandes, den
  ein bewegter Körper in einer Flüssigkeit erfährt." *Nachr. Ges. Wiss.
  Göttingen, Math.-Phys. Kl.* 1911, 509–517; 1912, 547–556.
  [EuDML (1911)](https://eudml.org/doc/58812),
  [EuDML (1912)](https://eudml.org/doc/58837).
- Lord Rayleigh (1915). "Aeolian tones." *Phil. Mag.* 29(172), 433–444.
  [doi:10.1080/14786440408635325](https://doi.org/10.1080/14786440408635325).
- S. Bonner (2001). "Aeolian harp." *Grove Music Online*.
  [doi:10.1093/gmo/9781561592630.article.46545](https://doi.org/10.1093/gmo/9781561592630.article.46545).

**The physics.**
- A. Roshko (1954). *On the Development of Turbulent Wakes from Vortex
  Streets*. NACA Report 1191.
  [NTRS](https://ntrs.nasa.gov/citations/19930092207). The stable range
  of periodic shedding, its transition and its irregular range.
- N. Curle (1955). "The influence of solid boundaries upon aerodynamic
  sound." *Proc. R. Soc. Lond. A* 231, 505–514 (DOI not confirmed;
  [abstract](https://typeset.io/authors/n-curle-3k7hiekdra)). A body's
  effect on a flow's sound is a distribution of dipoles, the force each
  surface element exerts on the fluid: the aeolian tone's dipole.
- O. M. Phillips (1956). "The intensity of Aeolian tones." *J. Fluid
  Mech.* 1(6), 607–624.
  [Cambridge Core](https://resolve-he.cambridge.org/core/journals/journal-of-fluid-mechanics/article/abs/intnesity-of-aeolian-tones/E9479B5E1A838A3DFFA2454FA10B20FE).
  The aeolian tone as dipole radiation of the fluctuating lift and drag of a
  cylinder at Re 40–160.
- R. E. D. Bishop & A. Y. Hassan (1964). "The lift and drag forces on a
  circular cylinder oscillating in a flowing fluid." *Proc. R. Soc. Lond.
  A* 277(1368), 51–75.
  [doi:10.1098/rspa.1964.0005](https://doi.org/10.1098/rspa.1964.0005).
- C. C. Feng (1968). "The measurement of vortex induced effects in flow
  past stationary and oscillating circular and D-section cylinders."
  Thesis, University of British Columbia.
  [doi:10.14288/1.0104049](https://doi.org/10.14288/1.0104049). Lock-in
  ("capture") measured at several damping levels.
- R. T. Hartlen & I. G. Currie (1970). "Lift-oscillator model of
  vortex-induced vibration." *J. Eng. Mech. Div. ASCE* 96(5), 577–591.
  [doi:10.1061/JMCEA3.0001276](https://doi.org/10.1061/JMCEA3.0001276).
  A self-excited lift oscillator coupled to the structure's velocity.
- C. Norberg (1987). *Effects of Reynolds number and a low-intensity
  freestream turbulence on the flow around a circular cylinder*. Publ. 87/2,
  Chalmers University of Technology, Göteborg.
  [PDF, Lund University](https://lup.lub.lu.se/search/files/137949583/Norberg_Publikation_87_2.pdf).
  Strouhal numbers measured on cylinders of 0.25–10 mm; the fit 0.215 − 3.4/Re and the points
  used above Re 150.
- M. Provansal, C. Mathis & L. Boyer (1987). "Bénard–von Kármán
  instability: transient and forced regimes." *J. Fluid Mech.* 182, 1–22.
  [Cambridge Core](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/benardvon-karman-instability-transient-and-forced-regimes/E952B649863C503D73E6178E2C2013AD).
  The wake near the onset of shedding follows a Stuart–Landau equation, with
  entrainment by forcing; the model's onset ramp.
- D. Brika & A. Laneville (1993). "Vortex-induced vibrations of a long
  flexible circular cylinder." *J. Fluid Mech.* 250, 481–508.
  [doi:10.1017/S0022112093001533](https://doi.org/10.1017/S0022112093001533).
  Hysteresis loops and jumps between branches as the wind rises and
  falls.
- C. H. K. Williamson & G. L. Brown (1998). "A series in 1/√Re to
  represent the Strouhal–Reynolds number relationship of the cylinder
  wake." *J. Fluids Struct.* 12(8), 1073–1085.
  [doi:10.1006/jfls.1998.0184](https://doi.org/10.1006/jfls.1998.0184).
  The two-term fit St = 0.2698 − 1.0271/√Re used here up to Re 150.
- C. H. K. Williamson & R. Govardhan (2004). "Vortex-induced vibrations."
  *Annu. Rev. Fluid Mech.* 36, 413–455.
  [doi:10.1146/annurev.fluid.36.050802.122128](https://doi.org/10.1146/annurev.fluid.36.050802.122128).
- M. L. Facchinetti, E. de Langre & F. Biolley (2004). "Coupling of
  structure and wake oscillators in vortex-induced vibrations." *J. Fluids
  Struct.* 19(2), 123–140.
  [doi:10.1016/j.jfluidstructs.2003.12.004](https://doi.org/10.1016/j.jfluidstructs.2003.12.004).
  Van der Pol wake oscillator on a one-degree-of-freedom structure;
  acceleration coupling reproduces the observed lock-in domains. The
  constants ε = 0.3, A = 12, γ = 0.8 and M = 0.05/m* (C_L0 ≈ 0.3 at St = 0.2)
  used here.
- M. L. Facchinetti, E. de Langre & F. Biolley (2004). "Vortex-induced
  travelling waves along a cable." *Eur. J. Mech. B Fluids* 23(1),
  199–208.
  [doi:10.1016/j.euromechflu.2003.04.004](https://doi.org/10.1016/j.euromechflu.2003.04.004).
  Wake oscillators distributed along a cable.
- E. de Langre (2006). "Frequency lock-in is caused by coupled-mode
  flutter." *J. Fluids Struct.* 22(6–7), 783–791.
  [doi:10.1016/j.jfluidstructs.2006.04.008](https://doi.org/10.1016/j.jfluidstructs.2006.04.008).
  The wake oscillator stripped of its nonlinear and dissipative terms has a
  range of coupled-mode flutter, which is lock-in: the analysis of section 6.
- R. Violette, E. de Langre & J. Szydlowski (2010). "A linear stability
  approach to vortex-induced vibrations and waves." *J. Fluids Struct.*
  26(3), 442–466.
  [doi:10.1016/j.jfluidstructs.2010.01.002](https://doi.org/10.1016/j.jfluidstructs.2010.01.002).
  A continuum of wake oscillators along a tensioned cable: which mode locks
  in, and mode switching as the flow speed changes.

**Earlier models and synthesis projects.**
- Y. Dobashi, T. Yamamoto & T. Nishita (2003). "Real-time rendering of
  aerodynamic sound using sound textures based on computational fluid
  dynamics." *ACM Trans. Graph.* 22(3), 732–740.
  [doi:10.1145/882262.882339](https://doi.org/10.1145/882262.882339).
  Aerodynamic sounds (swords, wind) from CFD-precomputed sound textures,
  replayed in real time.
- R. Selfridge, J. D. Reiss, E. J. Avital & X. Tang (2016). "Physically
  derived synthesis model of an Aeolian tone." *AES 141st Convention*,
  Los Angeles (no DOI).
  Real-time Aeolian-tone synthesis from fluid-dynamics formulae, compared
  with wind-tunnel and computational results.
- R. Selfridge, D. Moffat, J. D. Reiss & E. J. Avital (2017). "Real-time
  physical model of an Aeolian harp." *Proc. 24th Int. Congress on Sound
  and Vibration (ICSV24)*, London. doi:10.25144/24498 (the publisher's
  landing page was offline when checked). Aeolian-harp model from
  semi-empirical fluid-dynamics equations with a wind model, evaluated in
  a listening test.
- R. Selfridge, D. Moffat, E. J. Avital & J. D. Reiss (2018). "Creating
  real-time aeroacoustic sound effects using physically informed
  models." *J. Audio Eng. Soc.* 66(7/8), 594–607.
  [doi:10.17743/jaes.2018.0033](https://doi.org/10.17743/jaes.2018.0033).
  A compact-source Aeolian-tone model, used for swords, Aeolian harps and
  propellers.
- L. Spalding (2021). *Analysis of an Aeolian Harp*. Music minor capstone, Worcester
  Polytechnic Institute.
  [Project page](https://wp.wpi.edu/musicalmachines/2021/05/15/aeolian-harp-project).
  A nylon-strung harp in a wind tunnel, in seven tunings, at 5–13 m/s.
- [Nemisindo Aeolian Tones](https://nemisindo.com/models/aeolian-tones)
  (Nemisindo): browser procedural-audio model, hybrid: filtered noise at a
  Reynolds-dependent Strouhal frequency and its harmonics, with an
  "Aeolian Harp" preset but no string model or lock-in.
