# Glass Armonica

Benjamin Franklin's armonica (1761): 37 glass bowls nested on a horizontal
spindle that a treadle keeps turning, played by touching the moving rims with
wet fingers. Here every bowl is a thin hemispherical shell with its real
flexural modes. A fingertip, modelled as a skin pad with stick–slip friction,
drives the bowl while the bowl turns underneath it. You can hear things a
sample cannot give you: notes that need a moment to *speak*, a warble whose
rate follows the treadle, bowls that keep ringing and precessing after the
finger lifts, and pitch that slides down as water is poured in. Earlier
physical models of rubbed and singing glass are listed under *Prior art and
references*.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/glass/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | touch a bowl (it sounds while the key is held); 41 keys, F3–A6 (all 88, A0–C8, with **Full range**) |
| `←` `→` | octave |
| `↑` `↓` | finger pressure |
| `Space` | hold the notes that are down (latch) |
| MIDI | notes and velocity; **aftertouch presses harder**; **mod wheel = treadle speed** (rest = 0.5 rev/s, full = 0.8 rev/s); sustain pedal = hold |
| Touch | lean on a held key (slide the finger along it, either way, or press harder with an Apple Pencil) = aftertouch: the finger presses harder |

The mod wheel turns the treadle from the 0.5 rev/s it opens at up to 0.8: louder
(the rim moves faster) and a faster warble. Every bowl still speaks there, the
bass ones late (after 1.5 s, or 2.5 s for a gentle touch). The *Treadle speed*
slider goes on to 3 rev/s; at the default pressure the bowls below C4 no longer
speak at 1 rev/s, because they cannot hold their pattern (below).

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Franklin's armonica | wet fingers on spinning glass bowls: Benjamin Franklin's armonica |
| Glass choir in a cathedral | hold slow chords: a choir of glass |
| Musical glasses tuned with water, pre-Franklin | wine glasses tuned with water, before Franklin put the bowls on a spindle |
| Lazy treadle: a slow warble | the bowls turn slowly and are never quite round: each note warbles |
| Bowls half full of water | water in the bowls: every note is lower, and duller |
| Dry fingers: no grip | dry fingers can't grip: a faint rub and no note |
| Finger lifted: the note circles round you | let go of a note and listen on headphones: it circles round you |
| Pressing hard: the bass bowls squeal | play low and press hard: the bass bowls squeal |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

**The bowls.** Franklin's glasses were blown "as near as possible in the form
of hemispheres", 9 in across for the lowest G and 3 in for the highest, in
quarter-inch steps, with walls "about a tenth of an inch near the brim". He
tuned them by grinding. His letter to Beccaria (13 July 1762) was printed in
his *Experiments and Observations on Electricity* (1769) and reprinted in the
*Encyclopaedia Britannica*, 3rd ed., vol. 8 (1797), under "Harmonica". Here
each key's diameter is linear in key number from 9 in (G3) to 3 in (G6), extrapolated to
F3–A6. The wall thickness is solved so that the (2,0) mode is on pitch. It
comes out at 1.75–2.8 mm, mean 2.49 mm, which matches Franklin's tenth of an
inch (2.54 mm) without being fitted to it (tested).

The view *The bowls on their spindle* draws them as the player sees them, widths to scale, in the
colours the same letter gives: inside the brims, C red, D orange, E yellow, F green, G blue, A indigo
and B purple, and "every semitone white". They turn up and away from the fingers, as Franklin found
best, and each lights with the level its own bowl sounds at. Pressing one plays it.

**Full range** (under Glass) opens the keys past the compass for an 88-key
keyboard. Below F3 the same straight line carries on, to a 14.7-inch bowl at
A0 with a 0.83 mm wall: its (2,0) mode at 27.5 Hz radiates feebly (ε₂ ≈ 10⁻⁴),
so the bottom octaves are soft, and the finger's grip on such a big, thin
bowl pulls it a few cents sharp (6 ¢ at A0 at the default touch). Above A6
the line would reach zero at key 109, so there the bowls shrink as Franklin's
do over his three octaves as a whole, a third of the size for an eighth of
the pitch (D ∝ f^−0.528): 1.69 in across at C8, with a 1.67 mm wall. The
bowls past the compass take the pan of its end bowls.

| bowl | Ø | wall | glass | rim speed at 0.5 rev/s | speaks above | free T60 | ε₂ |
|---|---|---|---|---|---|---|---|
| G3 196 Hz | 9.0 in | 2.22 mm | 456 g | 36 cm/s | 0.91 N | 17 s | 0.008 |
| A4 440 Hz | 6.7 in | 2.73 mm | 308 g | 27 cm/s | 0.68 N | 9.5 s | 0.035 |
| G5 784 Hz | 5.0 in | 2.74 mm | 174 g | 20 cm/s | 0.56 N | 5.4 s | 0.081 |
| G6 1568 Hz | 3.0 in | 1.97 mm | 45 g | 12 cm/s | 0.37 N | 2.6 s | 0.14 |

**Rayleigh's shell modes.** A thin shell bends far more easily than it
stretches, so its low modes are *inextensional*. Rayleigh (1881; *The Theory
of Sound*, 2nd ed., vol. 1, pp. 395–420 on shells) found the exact
inextensional field of a spherical shell.
With θ the polar angle from the neck, φ the azimuth and t = tan(θ/2):

  u = sinθ tⁿ cos nφ,  v = sinθ tⁿ sin nφ,  w = −(n + cosθ) tⁿ cos nφ

(meridional, azimuthal, outward). All three membrane strains vanish, and on a
sphere the bending is a pure twist: κ_θ = −κ_φ = n(n²−1)tⁿ cos nφ/(a² sin²θ).
The tests check both by finite differences. The energy ratio is therefore
exact within thin-shell theory:

  ω_n² = E h² n²(n²−1)² I₁ / (3ρ(1+ν) a⁴ I₂),
  I₁ = ∫ t²ⁿ/sin³θ dθ = ¼[1/(2n−2) + 1/n + 1/(2n+2)],  I₂ = ∫ t²ⁿ[2 sin²θ + (n+cosθ)²] sinθ dθ

(integrals over the hemisphere, 0 … π/2; soda-lime glass, E = 70 GPa,
ρ = 2500 kg/m³, ν = 0.22). The families n = 2, 3, 4, 5, 6 stand in the ratios
**1 : 2.810 : 5.432 : 8.839 : 13.02**. A thin ring (Rayleigh, Hoppe),
f ∝ n(n²−1)/√(n²+1), gives 1 : 2.828 : 5.423 : 8.771 : 12.87. The two agree
to 1 % because the motion is concentrated near the rim (tⁿ), where a
hemisphere looks like a ring. Every family up to 16 kHz is kept, 5 for the
lowest bowls and 4 at the top. At the rim the tangential motion is 1/n of the
radial (v = sin nφ, w = −n cos nφ), and that factor sets the finger's coupling.

**The doublet.** Each n is a degenerate pair (cos nφ, sin nφ). In a real bowl
uneven walls split it. Jundt et al. (2006) measured 4 Hz at 895 Hz in a wine
glass (8 ¢). The *Doublet split* knob (default 12 ¢, typical of hand-blown
glass) sets it for (2,0). Higher families get 60–100 % of it, with a random
orientation ψ_n per bowl. The irregularity is taken as a mass irregularity,
so liquid, which loads all of the wall, dilutes it. Jundt et al. saw the
doublet merge as the glass was filled.

**Rotation: Bryan's effect.** In the bowl's frame the Coriolis force couples
the two members of each doublet:

  q̈_c − 2g q̇_s + ω₁² q_c = Q_c/M,  q̈_s + 2g q̇_c + ω₂² q_s = Q_s/M,  g = nBΩ,

where B = ∫ẑ·(x_c × x_s) / (n ∫|x_c|²) = 2I₃/I₂ is Bryan's factor. For a ring
the same integral gives Bryan's (1890) **2/(n²+1)**, 0.4 for n = 2. For
Rayleigh's hemisphere it gives **0.277**, the value used for hemispherical
resonator gyroscopes, which work on exactly this effect. The vibration pattern
lags the glass: it precesses at −BΩ in the bowl and at **(1 − B)Ω in the room**.
A free bowl turning at Ω rings at ω ± n(1 − B)Ω at a fixed ear. In a test, a
released A4 bowl at 0.5 rev/s beats at 1.45 Hz: 2n(1 − B)f_rot with the
hemisphere's B, where a ring's B would give 1.20 Hz. The engine integrates the
Coriolis term implicitly (a 2×2 solve per doublet per sample), and free
ringing decays at exactly the bowl's own loss rate whether it turns or not
(tested). The spindle's speed follows the treadle through Franklin's flywheel
(an 18-inch wheel with 25 lb of lead). *Treadle unevenness* adds the foot's
push once per turn.

**The finger.** The finger is fixed in the room, and the rim slides under it
at V = Ωa (12–37 cm/s at 0.5 rev/s). The contact has three parts:

* *Friction* follows a Stribeck curve (wet skin on clean glass is a
  boundary-lubricated contact): μ(u) = μd + Δμ/(1 + (u/v₀)²) + βu, with
  μd = 0.3–0.4, v₀ = 0.5 m/s, β = 0.02 s/m. Water softens the stratum
  corneum, and on clean, hydrophilic glass the friction is high and falls
  steeply with slip speed: the "squeaky clean" grab (Adams, Briscoe & Johnson
  2007; Derler & Gerhardt 2012). *Skin moisture* moves Δμ from 0.03 (dry) to
  0.83 (wet). Franklin's advice was the same: wet fingers, no grease, a little
  chalk. Below 60 % moisture the water film no longer smooths the fingerprint
  ridges: they catch on the glass, and the friction's random fluctuation (the
  *Skin ridges* knob) grows, to 6× when quite dry. That is the rubbing whisper
  of a dry finger, about 35 dB below a singing bowl.
* *A skin pad*: mass 20 mg, shear stiffness 2 N/mm and damping 8 N·s/m, a
  Kelvin–Voigt element between the finger bone and the contact (order of
  magnitude after Wiertlewski & Hayward 2012). It is stiff at low frequency
  and damper-like across the bowls' range.
* *Radial pulp damping* of 6 N·s/m (growing with force as the contact
  spreads), which damps the rim's normal motion under the finger.

Each sample, the rim velocity at the finger and the pad velocity are both
linear in the friction force F (the modal and pad responses to a unit impulse
are known). So the contact sticks if the force needed to hold it is within
μs·N. Otherwise it slips at the speed u that solves u − |s₀| + Y N μ(u) = 0,
found by safeguarded Newton. This is the bowed-string scheme of
`huygens/experiments/bowed-string.js` with a different friction law. A
tangential force drives the pattern with a **tangential antinode, i.e. a
radial node, under the finger** (S). The other member C, with its radial
antinode there, is damped hard by the pulp. That is how the finger locks the
standing wave in place.

**Speaking.** Steady sliding is unstable when the falling friction feeds S
faster than S loses energy. The bowl turns, so the material carries S into C
at the lab-frame rate γ = n(1 − B)Ω, and the finger then kills C. From
ṡ = −σ_S s + γc, ċ = −γs − σ_C c the onset condition is

  σ_neg = σ + γ²/σ_C,  σ_neg = Re[g/(1 − gY_p(ω))]/(2M),  g = N·(−μ′(V)),

with M the modal mass at the rim (0.35 kg for G3, 0.034 kg for G6). This gives
the threshold forces in the table. The engine agrees: on A4 the measured
growth rates at 0.8, 0.95, 1.05 and 1.6 × threshold are −0.27, −0.07, +0.07
and +0.82 s⁻¹, against −0.24, −0.06, +0.06 and +0.71 from the formula. The
*Bryan drain* γ²/σ_C is comparable to the glass's own loss in the bass. Spin
the treadle faster and the big bowls stop speaking (try the *Fast treadle*
preset).

Above threshold the note grows exponentially from the friction noise and the
finger's landing. It takes 0.35–0.7 s to come within 6 dB of its full level
at mid velocity (0.6), 0.2–0.4 s at full velocity, and 0.7–1.5 s for a light
touch (0.2), slowest around D5 and soonest at the top (tested on four bowls).
Velocity decides how soon a note speaks, and hardly how loud it holds: from
0.1 to 1 the held level rises by 1.3 dB, and full aftertouch adds as much. That is the
armonica's famous slow, "breathing" attack, and the demos have the fingers
go down early to allow for it. Once
speaking, the skin **sticks once per cycle** (tested). The rim's tangential
velocity swings by about the rim speed, as a bowed string's does by the bow
speed, so the full level is set more by the treadle than by force. Pressure
sets how fast a note swells and, by pressing less, how fast it fades: in
Franklin's words, tones "may be swelled and softened at pleasure". Press far
harder and N(−μ′) approaches the skin's own damping. The pad itself becomes
unstable and the skin **squeals** in the bowl's (3,0)–(6,0) modes. A squeal is
loud: those modes radiate far better than (2,0), whose quadrupole is a poor
radiator (ε₂ = 0.008 for G3 against ≈ 1 for (6,0)). The squeal starts at about
10× threshold in the bass (the pressure of the *Pressing hard* preset, peaks of 0.5–1
against 0.08–0.3 for a sung note). The treble resists longer, because its
higher families lose so much to the sound they send out (*Radiation*, below): from
C5 up a bowl squeals only at 20× and full velocity, peaking at 1.6, or 2.2 with
full aftertouch, which the page's limiter catches. A
real fingertip's surface layer may well round off such kilohertz force
swings, but its tangential compliance is not known well enough to model.

*Key regulation.* The thresholds range from 0.32 N (A6) to 0.94 N (F3). Like
a technician regulating a keyboard, each key's finger force is set as a
multiple of its own threshold for a wet finger at the reference speed (the
*Finger pressure* knob, default 6×), then scaled 0.6–1.4× by velocity and up
to 2× by aftertouch. Changing moisture, Stribeck speed or treadle speed moves
the true threshold away from this regulation, which is what makes dry fingers
fall silent (all but the whisper).

**Warble.** The S pattern is fixed in the room while the split doublet turns
with the glass. The pattern sees the stiffness of each member in turn, 2n
times per revolution. So the tone wavers by **± half the split at 2n × the
rotation rate**, together with a little amplitude modulation as energy leaks
into C. At 0.5 rev/s with a 16 ¢ split that is ±7.6 ¢ at 1.99 Hz (tested).
The faster the treadle, the faster the warble. A split of more than about 25 ¢
starts to keep the upper bowls from speaking to a gentle touch.

This is not the throb of a wine glass rubbed by hand. There the glass stands
still and the finger circles it, carrying the vibration pattern round with it,
so its four lobes sweep past the ear four times per turn: 4 to 8 beats a second,
says [Rossing](https://acoustics.org/pressroom/httpdocs/147th/Rossing_Harmonicas1.htm),
depending on the finger's speed, from a glass with no split at all. Under a
finger held still on a turning glass, as here, the pattern stands still too and
the tone is steady but for the split (Leatherman, Dunlap & Widenhorn 2019
compare the two).

**Water.** Franklin noted that a wet glass sounds flatter. French (1983) and
Jundt et al. (2006) treat liquid in a glass as extra kinetic energy: each
horizontal slice of liquid follows the wall's motion as 2-D potential flow,
with kinetic energy ρ_l π r² ξ²/(2n) per unit height. With Rayleigh's field
(the wall's horizontal motion is ξ = −n sinθ tⁿ) this gives

  f/f₀ = (1 + Λ_n)^(−1/2),  Λ_n = (ρ_l a/ρ_g h) · n J_n(θ_d)/I₂,  J_n = ∫₀^θd sin⁵θ t²ⁿ dθ,

the form of French's ω₀²/ω² = 1 + α(ρ_l a/ρ_g h)(d/H)ⁿ. Shallow water hardly
matters (Λ ∝ d^(n+3), because the mode lives at the rim). An A4 bowl filled a
quarter, half, three-quarters and completely drops 3, 83, 494 and 1250 ¢.
Jundt et al. measured −1340 ¢ for a full wine glass. *Water in the bowls*
lowers every bowl and nothing retunes, so this is a physics demonstration,
not a tuning control. (On Franklin's horizontal spindle water would pool; the
knob is the upright wine-glass experiment applied to every bowl.) Water loads
(2,0) more than (3,0), and nearly full bowls jump to (3,0).

**Radiation and listening.** Each family radiates like the order-n harmonic of
a sphere of the bowl's radius: p·r = ρc a v · ε_n(ka), with
ε_n = 1/(ka|h_n′(ka)|) from the spherical Hankel function. This tends to
(ka)ⁿ⁺¹/((n+1)(2n−1)!!) for a small bowl and 1 for a large one (both limits
tested). A quadrupole the size of a bass bowl is a poor radiator
(ε₂ = 0.008 for G3), so the bass is soft and the faint harmonics and upper
modes are brightened: for a small bowl ε₂ rises by 18 dB an octave.

A family radiates whatever frequency drives it, not only its own. The stick and
slip shake (2,0) at the note's harmonics too, and each harmonic must go out by
the ε₂ of its own frequency. So each family's rim velocity passes through its
wave as a filter, H_n(s) = sⁿ⁺¹/[(s + n + 1)θ_n(s) − sθ_n′(s)] with s = iωa/c and
θ_n the reverse Bessel polynomial, whose size is ε_n(ka) at every frequency: a
chain of high-pass sections at its poles. The test takes the finger's force out of
the engine, passes its harmonics through every family's compliance and the
closed-form Hankel functions, and finds harmonics 3 to 5 of three notes where the
engine has them, within 1 dB. At the default touch, harmonics 2 to 5
stand at −31, −27, −34 and −31 dB under G3, and −37, −31, −55 and −48 dB under G5.

What a bowl sends out it loses. The outside radiates ½ρ₀c ε_n² ∫w² dA out of the
family's energy, which adds to its amplitude's decay

  σ_rad = ρ₀c ε_n² / (2ρh) · ∫w² dA / ∫(u² + v² + w²) dA,

the loss of a panel radiating from one side, times the share of the motion that
is square to the wall (0.72 for n = 2, 0.95 for n = 6). For (2,0) it is small: 4 %
of A4's whole loss and a fifth of G6's. The higher families, which radiate well,
lose far more to the air than in the glass, so the shimmer of an
attack is short in the treble:

| T60 | (2,0) | (3,0) | (4,0) | (5,0) |
|---|---|---|---|---|
| G3 | 17 s | 8.0 s | 4.0 s | 1.5 s |
| G4 | 10 s | 3.3 s | 0.6 s | 0.16 s |
| C6 | 4.0 s | 0.40 s | 0.15 s | 0.14 s |

Two microphones sit 35° and 55° round the rim from the
finger. That is the only source of stereo, apart from the bowls being laid out
along the spindle (low notes on the left). A pattern turning past the two
microphones moves between the speakers. The shell's room reverb adds a little
space.

## What to listen for

`examples/glass/` (regenerate with `node tools/render-glass.mjs`):

1. **Adagio in C, held chords**: a slow phrase over sustained chords in the
   manner of Mozart's armonica pieces (K. 356, K. 617). Fingers go down
   early; released bowls keep ringing under the next harmony.
2. **Treadle slow, then fast**: one G5 at 0.3 rev/s, then at 1.2 rev/s. The
   warble goes from 1.2 Hz to 4.8 Hz. The note is louder too, because the rim
   moves faster.
3. **Perfect bowl, then a split doublet**: A4 with no irregularity (steady,
   ±0.4 ¢), then with a 25 ¢ split (±12 ¢ at 2 Hz).
4. **Finger pressure from silent to squealing**: one C5 while the force rises
   from 0.5× to 30× threshold. First only the whisper of the skin ridges, then
   the bowl grabs and swells, then the skin begins to whistle over the note at 6.8 kHz,
   in the bowl's (6,0) family, and at the end it squeals at 1.47 kHz, in (3,0),
   louder than the note.
5. **Water poured into a ringing bowl**: G4 is touched, then water is poured
   in while it rings, and the pitch glides from 392 to 334 Hz. Touched again,
   it speaks at the new pitch.
6. **Dry fingers, then wet**: a C-major triad with dry skin (a faint rubbing
   whisper), then wet.
7. **Finger lifted: the free bowl precesses**: A4 and E5 rubbed for 2 s, then
   left to ring. The pattern now turns at (1 − B)Ω and sweeps past the two
   microphones at 1.45 Hz, so the sound swings between the speakers. Listen in stereo.

On the page, the bowl view shows the rim's motion in slow motion, hugely
exaggerated. You can see the radial node held under the finger, the glass's
tick marks turning past it, and the pattern starting to drift when you let
go. The contact trace shows the stick–slip cycle. The zoomed spectrum shows
the doublet and the lines of the free, spinning bowl.

## Files

```
glass/index.html, style.css          page
glass/src/glass-instrument.js        the descriptor: parameters, keys, pedal, wheel, engine
glass/src/glass-params.js            parameters and presets
glass/src/glass-main.js              page wiring and views
glass/src/glass-wasm.js              the C++ engine and model as WebAssembly (glass/wasm/glass.wasm)
native/instruments/glass/            the physics in C++: shell modes, Bryan factor, water loading, radiation,
                                     friction, threshold (glass-model), the engine, generated tables, reference
test/glass-tests.mjs                 node test/glass-tests.mjs  (32 tests, ~20 s, on the WebAssembly)
tools/render-glass.mjs               node tools/render-glass.mjs → examples/glass/
```

**In C++**: the engine and model are C++ (`native/instruments/glass`), run as
WebAssembly on this page and as plugins (CLAP, VST3, AU and a standalone
app), where the Space pedal is Hold on CC64, the mod wheel turns the treadle
(0.5 to 0.8 rev/s) and aftertouch presses harder. It was ported from the
first, JavaScript version; stick–slip friction could in principle have made
the two drift apart, but the C++ played what the JavaScript played to float32
rounding (within 10⁻⁷ of the peak over ten seconds, squealing included). In
the plugins each bowl's modes are rebuilt off the audio thread when the
split, loss or water change. Ten bowls take about 6 % of a core in C++.

## Simplifications

* **Perfect hemispheres of one thickness.** Real armonica bowls are cup-shaped,
  which changes the overtone ratios little (the ring and hemisphere differ by
  ≤ 1 %), and thicker toward the neck, which changes them more. Franklin says
  thicker, not by how much. In the same integrals a wall twice as thick at the
  neck as at the rim, h ∝ 1 + (1 − 2θ/π)², would put (3,0) 139 ¢ and (6,0) 188 ¢
  nearer the note. Diameter is linear in key, and Franklin's repeated sizes
  of different thickness are smoothed over.
* **The friction curve and skin values are order-of-magnitude choices.** Wet
  skin on glass at 0.1–0.4 m/s is not well measured. The Stribeck shape is
  standard, and the numbers were chosen within plausible ranges so that a
  speaking window exists across three octaves. The threshold and the
  stick–slip mechanics follow from the model; the exact forces do not come
  from measurement. The pad's damping, 8 N·s/m, is above the 3 N·s/m or so that
  Wiertlewski and Hayward's measurements give (as Wiertlewski et al. 2014 quote
  them): with half of ours, the lowest bowls already squeal at the default
  pressure.
* **Key regulation** (force as a multiple of each bowl's threshold) is a
  design choice. A player's finger does it by feel.
* **Point contact.** The finger is one point on the rim. A real fingertip
  touches about a centimetre of rim, which damps the S pattern a little too.
  Normal-force fluctuations from the rim's axial motion are ignored.
* **Loudness is set by rim speed.** Above threshold, more force mostly means a
  faster swell and a brighter, then squealing, tone, not a much louder steady
  one.
* **Radiation** uses a sphere, not an open, nested bowl, which would cancel
  even more of the bass (inside and outside radiate in antiphase). The loss to
  the sound counts the outside of the bowl only; where the bowl is large beside
  the wavelength the inside could double it. No measured decay of an armonica's
  higher families was found to compare. The
  microphones see each family's rim motion, with no room modes beyond the
  shared reverb.
* **Water** uses French's 2-D slice flow with no free-surface or sloshing
  modes, and is applied to bowls that in reality hang on their side.
* **Treadle** speed variation is a once-per-turn sinusoid smoothed by a
  first-order flywheel.

## Quality

The Quality setting (for phones and older computers) keeps
High as described here. Medium plays each bowl's families up to (4,0) and Low
up to (3,0): the (2,0) note and its (3,0) shimmer, which is also where a bowl
squeals when pressed hard, stay; the higher families, 25–60 dB under the note,
go. Both solve the finger's friction with fewer divisions, to the same
answer. A bowl you are touching always sounds; of the bowls ringing on after
you let go, Medium keeps 24 and Low 16 (High 36), and they stop a little
sooner as they fade.

## Prior art and references

The instrument is Franklin's, built on the musical glasses before it; the
shell, rotation and wine-glass physics is the literature below; and rubbed
glasses have been synthesised by physical modelling before.

### The original instrument and its history

* **Musical glasses.** Richard Pockrich (or Puckeridge) gave concerts on
  tuned, water-filled glasses in Ireland and England from about 1741, first
  striking them with sticks and later rubbing their rims with wet fingers.
  Edward Hussey Delaval's set, made "with a better choice and form of
  glasses", was the first Franklin heard (Franklin's letter and its editors'
  notes, below).
* **Benjamin Franklin's armonica** (by 1761). Franklin, B. (1762). Letter to
  Giambatista Beccaria, London, 13 July 1762. In *Experiments and Observations
  on Electricity* (1769 ed.), pp. 427–433.
  [Founders Online](https://founders.archives.gov/documents/Franklin/01-10-02-0057),
  with the editors' history of the musical glasses and the armonica. Reprinted
  in the *Encyclopaedia Britannica*, 3rd ed., vol. 8 (1797), "Harmonica"
  ([transcription](https://jimclifford.ca/early_encyclopedia_britannica/articles/1797/eb_3rd_1797_010840.html)).
* **Mozart** wrote the Adagio for armonica solo, K. 356 (617a), and the Adagio
  and Rondo for armonica, flute, oboe, viola and cello, K. 617, in 1791 for
  Marianne Kirchgessner
  ([Köchel catalogue, K. 617](https://kv.mozarteum.at/en/work/7129)).
* **Gerhard Finkenbeiner** revived the armonica, building it from quartz-glass
  bowls in Waltham, Massachusetts, from 1982
  ([Christian Science Monitor, 1983](https://www.csmonitor.com/1983/1129/112916.html);
  [G. Finkenbeiner Inc.](https://www.finkenbeiner.com/gh.html)).

### The physics literature

* Hoppe, R. (1871). "Vibrationen eines Ringes in seiner Ebene." *J. reine
  angew. Math.* 73, 158–170.
  [doi:10.1515/crll.1871.73.158](https://doi.org/10.1515/crll.1871.73.158).
* Rayleigh, Lord (1881). "On the infinitesimal bending of surfaces of
  revolution." *Proc. London Math. Soc.* s1-13, 4–16.
  [doi:10.1112/plms/s1-13.1.4](https://doi.org/10.1112/plms/s1-13.1.4).
* Bryan, G. H. (1890). "On the beats in the vibrations of a revolving cylinder
  or bell." *Proc. Camb. Phil. Soc.* 7, 101–111.
* Rayleigh, Lord (1894). *The Theory of Sound*, 2nd ed., vol. 1. London:
  Macmillan. The rotating cylindrical shell with Bryan's result (p. 387), the
  beats of bells (p. 389), and shells, including the inextensional modes of a
  spherical shell (pp. 395–420).
* French, A. P. (1983). "In vino veritas: a study of wineglass acoustics."
  *Am. J. Phys.* 51, 688–694.
  [doi:10.1119/1.13147](https://doi.org/10.1119/1.13147).
* Rossing, T. D. (1990). "Wine glasses, bell modes, and Lord Rayleigh." *Phys.
  Teach.* 28, 582–585. [doi:10.1119/1.2343166](https://doi.org/10.1119/1.2343166).
* Rossing, T. D. (1994). "Acoustics of the glass harmonica." *J. Acoust. Soc.
  Am.* 95, 1106–1111. [doi:10.1121/1.408458](https://doi.org/10.1121/1.408458).
* Armstrong-Hélouvry, B., Dupont, P. & Canudas de Wit, C. (1994). "A survey of
  models, analysis tools and compensation methods for the control of machines
  with friction." *Automatica* 30, 1083–1138 (the Stribeck curve among them).
  [doi:10.1016/0005-1098(94)90209-7](https://doi.org/10.1016/0005-1098(94)90209-7).
* Jundt, G., Radu, A., Fort, E., Duda, J., Vach, H. & Fletcher, N. (2006).
  "Vibrational modes of partly filled wine glasses." *J. Acoust. Soc. Am.* 119,
  3793–3798. [doi:10.1121/1.2198183](https://doi.org/10.1121/1.2198183).
* Leatherman, R., Dunlap, J. C. & Widenhorn, R. (2019). "The Fourier spectrum of
  a singing wine glass." *Am. J. Phys.* 87, 829–835.
  [doi:10.1119/1.5124230](https://doi.org/10.1119/1.5124230).
* Adams, M. J., Briscoe, B. J. & Johnson, S. A. (2007). "Friction and
  lubrication of human skin." *Tribol. Lett.* 26, 239–253.
  [doi:10.1007/s11249-007-9206-0](https://doi.org/10.1007/s11249-007-9206-0).
* Derler, S. & Gerhardt, L.-C. (2012). "Tribology of skin: review and analysis
  of experimental results for the friction coefficient of human skin."
  *Tribol. Lett.* 45, 1–27.
  [doi:10.1007/s11249-011-9854-y](https://doi.org/10.1007/s11249-011-9854-y).
* Wiertlewski, M. & Hayward, V. (2012). "Mechanical behavior of the fingertip
  in the range of frequencies and displacements relevant to touch." *J.
  Biomech.* 45, 1869–1874.
  [doi:10.1016/j.jbiomech.2012.05.045](https://doi.org/10.1016/j.jbiomech.2012.05.045).
* Wiertlewski, M., Leonardis, D., Meyer, D. J., Peshkin, M. A. & Colgate, J. E.
  (2014). "A high-fidelity surface-haptic device for texture rendering on bare
  finger." *EuroHaptics 2014*.
  [doi:10.1007/978-3-662-44196-1_30](https://doi.org/10.1007/978-3-662-44196-1_30),
  [PDF](https://robotics.northwestern.edu/documents/publications/MW-DL-DM-MP-EC.pdf).

### Earlier models and syntheses

The finger's stick–slip contact is solved the way bowed-string models solve
the bow (McIntyre, Schumacher & Woodhouse 1983; Smith 1986; see the
[viola organista](../bowed/README.md#prior-art-and-references)). Earlier
physical models of rubbed and bowed glasses and bowls:

* [STK `BandedWG`](https://ccrma.stanford.edu/software/stk/classstk_1_1BandedWG.html)
  (G. Essl, 1999–2004, in the Synthesis ToolKit): banded-waveguide model of
  bowed bars, glasses and bowls, with a "glass harmonica" preset, after Essl &
  Cook's banded waveguides (Int. Computer Music Conf., 1999).
* Essl, G., Serafin, S., Cook, P. R. & Smith, J. O. (2004). "Theory of banded
  waveguides." *Computer Music J.* 28(1), 37–50.
  [doi:10.1162/014892604322970634](https://doi.org/10.1162/014892604322970634).
* Essl, G., Serafin, S., Cook, P. R. & Smith, J. O. (2004). "Musical
  applications of banded waveguides." *Computer Music J.* 28(1), 51–63.
  [doi:10.1162/014892604322970643](https://doi.org/10.1162/014892604322970643).
* Avanzini, F., Serafin, S. & Rocchesso, D. (2005). "Interactive simulation of
  rigid body interaction with friction-induced sound generation." *IEEE Trans.
  Speech Audio Process.* 13, 1073–1081.
  [doi:10.1109/TSA.2005.852984](https://doi.org/10.1109/TSA.2005.852984).
