# Steel Pan

The steelpan of Trinidad: the end of a 55-gallon oil drum hammered into a
bowl, with note areas raised in it as shallow domes, each tuned by hammering
until its three lowest modes ring at the fundamental, the octave and the
twelfth. Nothing here is sampled. Every key is a note area whose modes are
integrated live, and three pieces of physics make it a pan rather than a
bell. The dome's curvature couples the note's own modes, so a hard stroke
pumps the octave out of the fundamental, the octave the double octave, and
on up the note's harmonics: the tone blooms, brightens and wobbles. The steel
between notes couples each note to its neighbours, which the fourths-and-fifths
layout makes ring along in tune. The skirt decides which partials radiate,
and rings itself, taking the partials that fall on its own modes. You
can flatten the domes, leave the notes untuned, lay the pan out chromatically,
cut the skirt, or roll a held note with the mod wheel.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/steelpan/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (the steel band's A1–F♯6, six bass to high tenor; all 88, A0–C8, with **Full range**) |
| `←` `→` | octave |
| `↑` `↓` | velocity |
| `Space` | sustain: keeps your hands off the notes after key-up |
| MIDI | notes, velocity, sustain pedal (CC64); **mod wheel = roll**; MPE slide moves one note's sticks from the centre towards its edge, at the stroke; a firm press (aftertouch, past half way) holds a held note with a sustainer under it, as loud as the press (a full press as loud as the hardest stroke), and strikes it no more |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Tenor pan | dents hammered into an oil drum, each tuned to a note, its octave and its twelfth; hit hard, they bloom |
| Rolled | hold a chord: the sticks roll on it, and the mod wheel swells the roll |
| Double seconds, strumming the chords | the band's strumming drums, one part below the tenor |
| Bass pans: a walking line, quick hands | play low: long drums and soft sticks |
| Untuned: the notes as sunk, before tuning | the notes as first sunk, before anyone tuned them: they clang |
| Flat note, struck dead centre: nearly pure | a flat note struck dead centre: nearly pure, and it stays that way |
| High dome, the same stroke: harmonics climb | the same stroke on a high dome: the energy climbs, and the note brightens after it is struck |
| The neighbours answer: tightly coupled notes | strike one note and let it ring: its neighbours take it up |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. A note area and its modes

A note is a patch of thin steel (about a millimetre, thinned by the
sinking) set into the bowl and bounded by grooves or by a sharp change of
curvature, which reflect its bending waves. Holographic interferometry
shows its modes are confined to it, with nodal lines along and across it
(Rossing, Hansen & Hampton 2000). Here the note is a rectangle of
length/width r, simply supported, whose bending modes are

  w_ij(x, y) = sin(iπ(x+1)/2) · sin(jπ(y+1)/2),   x, y ∈ [−1, 1]

with i half-waves along the note and j across it, at

  f_ij / f_11 = (i² + r² j²) / (1 + r²)

(Leissa 1969). The three that matter are the fundamental (1,1), the
octave (2,1), which has a nodal line across the middle of the note, and
the third partial (1,2), which has one along it. (Hansen and Rossing
measured a tuned G3 note's first three at 198.9, 391.9 and 583.8 Hz,
1 : 1.97 : 2.94.) Above
them come nine more, (3,1), (2,2), (3,2) and so on up to 18 kHz. **Note
shape** sets r (1.3 by default). At r = √2 the first three fall on
1 : 2 : 3 by themselves, and (2,2) always sits on 4 × f₁. At r = 1.3 the
upper modes come in near pairs: (3,1) and (2,2) at 3.97 and 4.00 × f₁,
(3,2) and (1,3) at 5.86 and 6.03, then (3,3) on 9 and (5,1) at 9.92. A
G3 note measured by Monteil, Thomas & Touzé (2015) has the same: a pair
at the double octave (788.8 and 799.1 Hz) and a mode at 1155 Hz, 5.85 × f₁.

### 2. The tuner

A tuner shapes each note until its lowest three partials are harmonic. A
stroke along a mode's nodal line hardly moves that mode, but changes the
stiffness that the others feel, so the partials can be pushed apart one
at a time (Hansen & Rossing 2005; Kronman 1991). **Tuning** chooses the
targets:

| Tuning | (1,1) | (2,1) | (1,2) |
|---|---|---|---|
| Octave and twelfth | f₁ | 2f₁ | 3f₁ |
| Octave and double octave | f₁ | 2f₁ | 4f₁ |
| Untuned (as sunk) | f₁ | the plate's | the plate's |

Pans are tuned one way or the other (Hansen & Rossing 2005). The rest of the modes stay where the plate puts them. No
tuner is exact: **Tuner's accuracy** misses the octave and third partial
by a fixed amount per note, within ± that many cents (10 by default). The
measured notes named here miss by more: the G3s' octaves by −26, −23 and
+11 cents (one of them twice, its octave being a pair) and a twelfth by −38,
and a B♭3 and a B♭4 on another pan (Rossing, Hampton & Hansen 1996) have
octaves 7 cents wide and 7 narrow, and a twelfth 17 wide.
The fundamental is on equal-tempered pitch on every key.

### 3. The stick

A rubber-tipped stick stays on the note of a tenor pan for 1 to 2 ms
(Rossing, Hampton & Hansen 1996). The
force is a half-sine pulse of length τ, whose spectrum

  |F(f)| ∝ |cos(πfτ) / (1 − (2fτ)²)|

is flat below 1/τ and has its first zero at 1.5/τ, so a long contact
reaches only the low modes (what is above, the dome has to make). τ follows a Hertz contact: it goes as v^(−1/5)
with the stick's speed (Hertz 1882), so a harder stroke is also a shorter,
brighter one, and as f₁^(−1/2) across the pan, since higher notes are
smaller and stiffer. **Stick contact** is τ at C4 for a full-velocity stroke
(1.2 ms; so 1.4 at C4 and 1.0 at C5 for a medium one, the short end of what
was measured: with a longer one, the first zero of this tidy pulse would
silence soft strokes on the top notes). The stroke is an impulse on every mode, shaped by the pulse and
by the mode's shape where the stick lands (**Strike point** along the note
and **Off the long axis** across it). At the centre the octave and third
partial have nodes, so the stick alone cannot excite them. The fundamental
of a full-velocity stroke at the centre of a G3 moves 1.2 thicknesses: for a
struck G3 note about half a millimetre thick, Monteil et al. take 0.65 mm for
forte and 0.15 mm for mezzo-piano, 1.3 and 0.3 thicknesses. Above C4 the
strokes are a little harder, as (f₁/C4)^0.15, which makes up for what the
contact takes from notes whose period is hardly longer.

### 4. The dome: a ladder of internal resonances

A curved shell cannot bend without stretching, and stretching a dome
couples its modes quadratically. With the modes xₚ measured in
thicknesses, their equations are

  ẍₚ + 2σₚẋₚ + ωₚ²xₚ = −∂V/∂xₚ + strike,
  V = g Σ cᵢⱼₖ xᵢxⱼxₖ + (γω₁²/4) (Σ rₚ² xₚ²)²,

with rₚ = ωₚ/ω₁. A cubic term only matters when it is resonant, when the
sum tone of two modes falls on a third: fᵢ + fⱼ ≈ fₖ, within 3 %. The sum
runs over every such triple among the note's twelve modes, and on a tuned
note they make a ladder. x₁² drives the octave at 2ω₁ = ω₂, x₁x₂ drives the
twelfth at ω₁ + ω₂ = ω₃, x₂² and x₁x₃ drive the pair at the double octave,
x₂x₄ and x₃² the pair at 6f₁, and so on, so a hard stroke's energy climbs
from the fundamental through the harmonics, and comes back down. (When the
third partial is tuned to the double octave, x₂² drives it directly.)
Measured on a real pan, such couplings switch on at amplitudes of about 1/25
of the thickness, and in playing the energy is usually seen to pass among
up to a dozen modes (Thomas, Monteil & Touzé 2014). Achong (1996) first
modelled pan notes as nonlinear oscillators, and Monteil, Touzé, Thomas &
Benacchio (2014) analysed these internal resonances.

The coupling grows with the dome: g = 0.05 · **Dome rise** · ω₁², with the
rise in thicknesses (3 by default). Each term's cᵢⱼₖ is the stretching the
pair of modes does, which goes as their slopes, which on a plate go as √f:
c = (√(rᵢrⱼ) + √(rⱼrₖ) + √(rᵢrₖ)) / (1 + 2√2), 1 for 1 + 1 → 2 and 2 for
2 + 2 → 4. The factor 0.05 stands for the integrals of the mode shapes
against the dome, which depend on how the real note is lopsided: a
perfectly symmetric note would not couple its octave to its fundamental at
all. It is set against the measurements. Monteil et al. (2015) fitted
these terms to a G3 and an F3 note, and their coefficients (0.24 to 0.88
in their units of millimetres and 1/ω₁², on notes half a millimetre thick)
are 0.12 to 0.44 ω₁² per thickness, the larger ones higher up the ladder.
Here, at the default rise, 1 + 1 → 2 is 0.15 ω₁² (0.3 on the fundamental)
and 2 + 2 → 4 twice that.

They also struck the G3 note at its centre and followed its harmonics with
an accelerometer. At mezzo-piano nearly all of the acceleration was in the
fundamental and the octave, which peaked a little after the stroke; at forte
the octave reached four times the fundamental, and the double octave came
level with it. The model struck there does much the same
(`test/steelpan-tests.mjs`): at mezzo-piano the octave peaks at three
quarters of the fundamental after 60 ms, with the double octave 8 dB under
it, and at forte it reaches nearly four times the fundamental. Its double
octave is stronger than theirs in a forte stroke, up to eight or nine times
the fundamental for a moment. So is that of the three oscillators they
fitted, integrated the same way.

Struck at the centre, the octave starts from nothing and grows as the
secular term of a forced oscillator,

  |x₂(t)| ≈ g a² t / 4ω₂,

for a fundamental of amplitude a, so four times faster for a stroke twice
as hard. That is the pan's bloom: a soft note is nearly a pure decay of
what the stick put in, and a hard one brightens after the stroke. Very
hard, the energy goes up the ladder and comes back, a wobble in the tone.
With no dome the note is linear, and every stroke has the same colour at
any loudness.

The quartic term is the stretching that every plate has. It keeps the
potential bounded, and on a flat note it makes a full stroke start about ten
cents sharp and settle within a fifth of a second. On a dome the octave
wins: it pulls the fundamental down, so a loud C4 dips by 25 to 40 cents
within a few hundredths of a second and comes back. Real notes soften too:
Monteil, Touzé & Thomas (2012) saw it in a pan's resonances, and Achong
found the first mode of a hard-struck note starting below its pitch and
rising to it (reported by Alon 2015). Struck without end at full strength,
the steel yields: the stretching Σ rₚ² xₚ² stops at 8, where a full stroke
makes 1 to 2.

### 5. Neighbours and the layout

All the notes share one sheet of steel, so a note's motion pushes on its
neighbours. Between each pair of modes of two neighbouring notes that are
within 3 % of each other, the engine puts a spring,

  V = ½ K (xₐ − x_b)²,   K = κ w ωₐω_b √(mₐm_b),

with κ the **Note coupling** (0.5 %) and w = 1 for side-by-side and radial
neighbours, ½ for diagonal ones. Two modes in tune then make a pair. Moving
together, they don't stretch the spring, and keep their pitch; moving apart,
they are higher by about κ. (Of two modes a fraction δ apart, the other
hardly follows, and the spring would only stiffen each against it. The
tuner, who tunes each note in place, takes that out, so only 1 / (1 +
(δ/κ)²) of the terms in xₐ² and x_b² stays.) So the sound passes from the
struck note to its neighbour and back, and the partial beats. The masses go
as the notes' areas, and a note's length as f^(−2/3) (measured across the
band's pans by Rossing, Hampton & Hansen 1996), so a note an octave up is
2.5 times lighter and swings farther. On a double-second pan Monteil, Touzé
& Thomas (2012) found just such a pair: a G3's octave and the G4 beside it
move in step at 390 Hz and in antiphase at 397.8, 2 % apart. Part of that is
mistuning, so κ there is somewhat under 1.8 %. The default is lower, since
only octaves have been measured, and it ties fifths as firmly. Modes further
apart hardly exchange energy, and they are left uncoupled. A struck note
couples all its modes, so the ladder reaches the neighbours too: C4's double
octave is C5's octave, and sets it ringing. A neighbour only ringing along
runs its tuned three.

Each ring holds an octave, and the next ring in holds the octave above.
Anthony Williams laid the ring out in fourths and fifths (his 1953
"spider web" pan, now the standard layout), so each note's neighbours are
its fifth above and below. That makes their partials coincide. C4's
twelfth (3f₁) is G4's octave and G5's fundamental, the C5 inside it is
its octave, and F3's twelfth falls on its octave. Struck, a note sets
these neighbours ringing in tune. The equal-tempered fifth is 2 cents
narrow, so the coincidence is close but not exact. In a **chromatic**
layout, as on early pans, the side-by-side neighbours share nothing, and
only the radial octaves ring along.

### 6. The skirt and what you hear

The skirt is the drum's side wall, left whole on a bass (86 cm) and cut to
14 cm on a tenor. The back of a note radiates in antiphase with its front
and reaches a listener by a path d = L + 28 cm longer (down the skirt and
round the rim of a drum 57 cm across). Where d is short against the
wavelength, the two cancel:

  |1 − e^(−ikd)| / 2 ≈ kd/2,   smoothed here to kd / √(4 + (kd)²),

so a short skirt loses the low partials. The band's skirt for each key is
a smooth fit through the family, L = 0.86 m · (f₁/98 Hz)^(−1.4), between 14
and 86 cm, and **Skirt length** scales it. Each mode's surface velocity is
heard through that factor, as by a close microphone. The notes are spread
across the stereo field by pitch.

The skirt also rings. It is a cylinder of 18-gauge steel (1.2 mm, the pan
makers' choice) 57 cm across, open at the bottom, and its lowest modes are a
ring's inextensional bending, n waves round the drum (Rayleigh; Soedel
2004):

  f_n = (h / 2πR²) √(E / 12ρ(1 − ν²)) · n(n² − 1) / √(n² + 1),

10 Hz for n = 2, 233 and 296 Hz for 8 and 9, and 832 Hz for n = 15: Hansen
and Rossing (2005) found a skirt mode at 830 Hz, beside a G5 note. Forty of them, up
to 6 kHz, each a pair (cos nθ and sin nθ round the drum), ring with a
damping ratio of 0.002. Every note pushes on the rim where it sits (by
fifths round the drum, 30° apart, or by semitones), and a note mode within
3 % of a ring mode is tied to it by a spring k xₚ (cos nθ y_c + sin nθ
y_s), k = **Skirt coupling** (0.3 %) · ωₚω_n. A partial in tune with the
skirt beats with it and drains into it (G♯4's octave, at 831 Hz, dies
sooner than it would alone), and the skirt hands it on to the other
ringing notes that share the mode. The skirt itself is silent: its bending
waves are far shorter than the sound's (n = 15 has 12 cm waves against
41 cm of air), so below about 10 kHz (the coincidence frequency of 1.2 mm
steel) its lobes cancel each other and it radiates almost nothing.

### 7. Hands and rolls

Pannists let notes ring. Here letting go of a key lays a hand on the note
(T₆₀ **Hand mute**, 0.3 s), which also stills the neighbours that were only
ringing along with it. **Let notes ring** or Space (the sustain pedal) keeps
the hands off. A long note on a pan is a roll: both sticks strike again and
again. While a key is held, **Roll** (the mod wheel) restrikes it at that
fraction of its first stroke, **Roll speed** times a second, alternating
hands a little unevenly. A note's own MPE slide is where its sticks land,
from the knob's point towards the note's edge, taken as it strikes.

A firm press into a held key (aftertouch past half way) does not roll it: a
sustainer holds it, a driver coil under the note's centre (steel answers a
magnet), where its fundamental swings most and its octave and third partials
not at all (`forte/press.h` Sustainer). It senses the fundamental through a
band-pass on the note and pushes in step with it, saturating at the press: a
full press holds the fundamental at the swing the hardest stroke gives it,
however hard the note was struck. Letting go of the press lets the note ring
away.

### 8. The engine

Every key is a note, alive while it sounds, with up to twelve modes as exact
two-pole resonators (the impulse-invariant discretisation of a damped
oscillator). Each sample, the dome's forces and the neighbours' springs are
computed from the current displacements and fed to the resonators as forces.
A note that comes alive wakes its neighbours. Those run only their three
tuned modes until they are struck, and every note goes to sleep once it has
rung out. The fundamental rings for **Ring time at C4** (1.3 s), longer down
the pan and shorter up it as 1/√f₁, which is 1.5 and 1.6 s for G3 and F3.
The two measured by Monteil, Thomas & Touzé (2015), with damping ratios of
0.0049 and 0.0045, ring for 1.1 and 1.4 s; in the models they fitted to
louder motion, for 1.2 and 2.1. The other modes decay as σ ∝ f^**Damping vs
frequency**, 0.5 by default. Their measured rates σ = ζω scatter: on the G3
the two modes at the octave die 0.85 and 2.2 times as fast as the
fundamental and the two at the double octave 0.7 and 1.0, on the F3 1.4,
2.7, 2.8 and 3.5. The best power law through these is f^0.42, and f^0.67
with the modes above them. A stroke is never cut off: a second stroke on a
ringing note adds to it, as on the real pan. The page draws the pan around
the last note played, every note glowing with its amplitude, and the
amplitudes of that note's three tuned modes and its double octave over time.
C is nearest the player and the fifths run anticlockwise from it, as on a
tenor pan (Copeland, below).

## What to listen for

The demos are in `examples/steelpan/`.

1. **A calypso** on the tenor over a strummed double-second part, notes
   left to ring.
2. **Soft to hard strokes** on one note. The soft ones are a plain
   decay. The hard ones bloom, as the octave rises after the stroke and
   the double octave after it.
3. **Flat notes, then high domes**, the same hard phrase twice. Flat, the
   tone is fixed. Domed, the energy climbs the harmonics: it brightens and
   wobbles.
4. **Tuned, then untuned as sunk.** The untuned notes clang: their octave
   is a semitone sharp and their twelfth two thirds of one flat.
5. **Neighbours ring along: fifths, then chromatic.** C4 struck once and
   left to ring. In fourths and fifths, G4, G5 and C5 take up its twelfth
   and octave, and those partials beat. Chromatic, only the octave is
   taken up.
6. **A rolled chord**, the roll swelling with the mod wheel.
7. **A bass line with a tenor's skirt, then the whole drum.** The short
   skirt loses the fundamentals to the back of the notes.
8. **The skirt takes a partial: G♯4 without it, then with it.** The note's
   octave, at 831 Hz, falls on the skirt's 15th mode, beats with it and dies
   sooner.

## Files

```
steelpan/index.html, style.css            page
steelpan/src/steelpan-params.js           parameters and presets
steelpan/src/steelpan-instrument.js       the descriptor: everything but the page
steelpan/src/steelpan-main.js             page wiring and views
steelpan/src/steelpan-wasm.js, steelpan/wasm/steelpan.wasm   the engine and model, built from the C++
native/instruments/steelpan/              the physics in C++: model and engine (plugins and WebAssembly)
test/steelpan-tests.mjs                   node test/steelpan-tests.mjs
tools/render-steelpan.mjs                 node tools/render-steelpan.mjs → examples/steelpan/
```

## Simplifications

- **The note is a rectangle.** Real notes are ellipses with soft
  boundaries, and their upper modes come in near-degenerate pairs (Hansen
  & Rossing 2005). The rectangle's modes have the right nodal lines for the
  three tuned modes and plausible places for the rest.
- **The tuner's work is given, not done.** The tuned modes are put on
  their targets. The model does not hammer the note, or say how its
  stiffness and curvature move them.
- **One coupling constant for the dome.** Every resonant triple shares one
  coefficient, scaled only by the modes' slopes. In a real note they
  differ, depend on the note's asymmetry, and Monteil et al. fit them to
  each note (and theirs are not quite those of a potential). The
  non-resonant quadratic terms (a note's 2f₁ in its own fundamental, a sum
  tone far from any mode, and the dome's slow sag) are left out.
- **Neighbours couple only near resonance**, and a neighbour that is only
  ringing along runs only its tuned modes. The steel between notes and the
  rest of the bowl are not modelled.
- **The skirt is a ring.** Its modes are a free ring's, the same for every
  key whatever the skirt's length, with no modes along it, and every note
  pushes on it equally wherever it sits in the bowl.
- **One pan for 88 keys.** The band's pans each cover part of the range
  with their own skirt, sink depth and note sizes. Here one layout and one
  set of knobs covers all of them, and the skirt follows the key.
- **Radiation** is a single factor per mode for the skirt. The real
  pattern depends on the mode's shape (an antisymmetric octave radiates as
  a dipole), the bowl and the room.
- **No stick bounce or double strokes**, and the stick does not stop the
  note while it is in contact.

## Quality

The Quality setting (in the top bar, for phones and older computers) keeps
High as described here. Medium and Low ring at most 8 and 6 of a note's
modes (12 at High), dropping the highest untuned ones and any above 16 and
12 kHz, and a note goes quiet a little sooner once it has rung out. Only the
tuned modes meet the neighbours' at Medium and Low, and at Low the skirt
stays still. The fundamental, octave and twelfth, the dome's ladder as far
as the modes that are left (up to 6 f₁ at Medium, the double octave's pair
at Low) and the neighbours singing along all stay; what goes is the top of
the ladder, the neighbours' share of it, and a little of the stick's
metallic top.

## Prior art and references

**The original instrument.**
- The steelband grew up in Trinidad in the late 1930s and 1940s.
  Winston "Spree" Simon, Ellie Mannette, Neville Jules and Anthony Williams
  are among its pioneers. Mannette is credited with sinking the playing
  surface of a 55-gallon drum into a concave bowl around 1946
  ([Percussive Arts Society](https://pas.org/elliott-ellie-mannette/)),
  and Williams with the fourths-and-fifths "spider web" layout of 1953
  ([NIHERST](https://niherst.gov.tt/icons/icon/anthony-williams-tt1)).
- U. Kronman (1991). *Steel Pan Tuning: A Handbook for Steel Pan Making
  and Tuning.* Musikmuseet, Stockholm (Musikmuseets skrifter 20).
- B. R. Copeland (2010). "G-Pan musical instrument." US Patent 7,750,220
  (filed 2008, assigned to the Government of the Republic of Trinidad and
  Tobago). [Google Patents](https://patents.google.com/patent/US7750220).
  A family of pans with an extended range. Its European application, EP 2 015 287
  (2009), describes the tenor's layout: C nearest the player, the fifths
  anticlockwise.

**The physics.**
- T. D. Rossing, D. S. Hampton & U. J. Hansen (1996). "Music from oil
  drums: the acoustics of the steel pan." *Physics Today* 49(3), 24–29.
  [doi:10.1063/1.881489](https://doi.org/10.1063/1.881489).
- T. D. Rossing, U. J. Hansen & D. S. Hampton (2000). "Vibrational mode
  shapes in Caribbean steelpans. I. Tenor and double second." *J. Acoust.
  Soc. Am.* 108(2), 803–812.
  [doi:10.1121/1.429613](https://doi.org/10.1121/1.429613).
- U. J. Hansen, T. D. Rossing, E. Mannette & K. George (1995). "The
  Caribbean steel pan: tuning and mode studies." *MRS Bulletin* 20(3),
  44–46. [doi:10.1557/S0883769400044419](https://doi.org/10.1557/S0883769400044419).
- U. J. Hansen & T. D. Rossing (2005). "The Caribbean steelpan, and some
  offsprings." *Forum Acusticum*, Budapest. Mode frequencies of a G3 note,
  coupling between the C4, G4 and G5 notes, and the skirt.
- M. Monteil, O. Thomas & C. Touzé (2015). "Identification of mode
  couplings in nonlinear vibrations of the steelpan." *Applied Acoustics*
  89, 1–15. [doi:10.1016/j.apacoust.2014.08.008](https://doi.org/10.1016/j.apacoust.2014.08.008)
  ([HAL hal-01084240](https://hal.science/hal-01084240)).
  The modes, damping ratios and quadratic couplings of a G3 and an F3
  note, and a G3 note struck mezzo-piano and forte.
- M. Monteil, C. Touzé & O. Thomas (2012). "Complicated dynamics exhibited by
  thin shells displaying numerous internal resonances: application to the
  steelpan." *19th International Congress on Sound and Vibration*, Vilnius.
  [PDF](https://perso.ensta-paris.fr/~touze/PDF/ICSV2012Monteil.pdf). The
  pairs of modes a G3 shares with the G4 beside it.
- E. Alon (2015). *Analysis and Synthesis of the Handpan Sound.* MSc by
  Research thesis, University of York. Reports Achong's pitch glides
  (*Secrets of the Steelpan*, 2013).
- O. Thomas, M. Monteil & C. Touzé (2014). "Complicated dynamics exhibited
  by thin shells displaying numerous internal resonances: application to
  the steelpan." *European Nonlinear Dynamics Conference (ENOC 2014)*,
  Vienna. [HAL hal-01134689](https://hal.science/hal-01134689). Couplings
  from 1/25 of the thickness; 1 : 2 : 2 and 1 : 2 : 4 models fitted to a
  struck note.
- A. Achong (1996). "The steelpan as a system of non-linear mode-localized
  oscillators, I: theory, simulations, experiments and bifurcations."
  *J. Sound Vib.* 197(4), 471–487.
  [doi:10.1006/jsvi.1996.0543](https://doi.org/10.1006/jsvi.1996.0543).
- M. Monteil, C. Touzé, O. Thomas & S. Benacchio (2014). "Nonlinear forced
  vibrations of thin structures with tuned eigenfrequencies: the cases of
  1:2:4 and 1:2:2 internal resonances." *Nonlinear Dynamics* 75, 175–200.
  [doi:10.1007/s11071-013-1057-7](https://doi.org/10.1007/s11071-013-1057-7).
- P. Bryde & L. Mahadevan (2022). "Localization in musical steelpans."
  [arXiv:2212.14465](https://arxiv.org/abs/2212.14465). Why a note's
  modes stay in the note: the change of curvature at its edge.
- W. Soedel (2004). *Vibrations of Shells and Plates*, 3rd ed. Marcel
  Dekker. A ring's inextensional bending modes (after Lord Rayleigh,
  *The Theory of Sound*, 1877), the skirt's.
- A. W. Leissa (1969). *Vibration of Plates.* NASA SP-160. The simply
  supported rectangular plate.
- H. Hertz (1882). "Über die Berührung fester elastischer Körper." *J.
  reine angew. Math.* 92, 156–171. The contact law behind the stick's
  v^(−1/5).

**Earlier models and syntheses.**
- [Steelpan Synthesis and Intangible Cultural Heritage](https://doi.org/10.23919/EUSIPCO63174.2024.10715113)
  (R. Ali & H. Khan, EUSIPCO 2024): a mathematical model of the steelpan,
  discretised for synthesis, used to compare the timbres of pans.
- [Nonlinear vibrations of steelpans: analysis of mode coupling in view of
  modal sound synthesis](https://hal-ensta-paris.archives-ouvertes.fr/hal-01138173)
  (M. Monteil, C. Touzé & O. Thomas, Stockholm Music Acoustics Conference
  2013): models of the mode couplings, aimed at reduced-order modal
  synthesis.
- [Apparatus for percussive harmonic musical synthesis utilizing MIDI
  technology](https://patents.google.com/patent/US8063296B2) (B. R.
  Copeland, M. Byron, E. Philip & K. Maynard, University of the West
  Indies, US Patent 8,063,296, 2011): an electronic pan, pads laid out as a
  tenor's, played through MIDI synthesis.
