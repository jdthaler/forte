# Celesta

A keyboard that plays steel bars: each key throws a small felt hammer at a thin
rectangular steel bar, which rests on two blocks over a wooden box tuned to it.
Auguste Mustel built the first in Paris in 1886, and Tchaikovsky made it famous
in *The Nutcracker* (1892). Here every bar is solved as a Timoshenko beam and cut
to length, every box is a stopped pipe that shares the air in the gap with its
bar, and the hammers are felt springs that leave when the bar throws them off.
The bar's overtones glint and vanish; the box takes the fundamental and gives it
to the room, and the note rings for some seconds. Bring a bar closer to its box and
the note is louder and sooner gone; take the boxes away and the bars are almost
silent; harden the hammers and it turns into a keyboard glockenspiel.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/celesta/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (Z is C4, the bottom of the compass) |
| `←` `→` | octave |
| `↑` `↓` | velocity |
| `Space` | damper pedal: lifts every damper felt |
| MIDI | notes, velocity, damper pedal (CC64), sostenuto (CC66), soft pedal (CC67), mod wheel: the hammer felt; a firm press (aftertouch, past half way) drives a sustainer on the held note's bar: it holds the note as loud as the press, however hard it was struck |

The real celesta's compass is the four octaves C4–C8 (written an octave lower);
**Full range** opens A0–C8.

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Celesta: felt hammers, steel bars, wooden boxes | felt hammers on small steel bars, each over a wooden box that gives it body |
| Lullaby: slow soft hammers, notes that linger | slow, soft hammers: close to a pure tone that hangs in the air |
| Magic Flute glockenspiel: hard hammers, A = 430 | hard hammers and no boxes: the glockenspiel of Mozart's day |
| Toy piano: little metal bars, wooden hammers | thin bars and wooden hammers: a child's toy piano |
| No resonators: the bars alone | the bars on their own: without their boxes they can hardly move the air |
| Boxes pressed close: louder, and sooner gone | the bar almost on its box, which takes its energy about five times as fast |
| Struck on the node: the fundamental drops out | struck on a still point of the bar: the note itself drops out and leaves its overtones |
| The twist alone: play an octave, hear a minor sixth | struck at a corner, so that the bars twist: play an octave and it sounds like a minor sixth |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The bars: plain steel, solved as Timoshenko beams

A celesta bar is a flat rectangle of steel, not undercut like a vibraphone's.
Here it is 2 mm thick and 30 mm wide at C4, and 2.5 mm thick and 20 mm wide at C8
(Yamaha's guide: bars 20–30 mm wide, the low ones around 2 mm thick and the high
ones around 2.5 mm), in steel with E = 205 GPa, ρ = 7850 kg/m³, ν = 0.29. Each bar is
cut to the length that puts its first bending mode on its note: 200 mm at C4 and
56 mm at C8, close to the 8 to 2 inches of the Mustel celesta at Grinnell College (whose bars
are thicker, 0.13 inch).

A bar this short and stiff is a Timoshenko beam: as well as bending, its
sections shear and rotate, and both lower every mode, the higher ones most. With
w the deflection and ψ the rotation of a section,

  κGA (w″ − ψ′) + ρAω² w = 0,    EI ψ″ + κGA (w′ − ψ) + ρIω² ψ = 0

where κ = 10(1 + ν)/(12 + 11ν) is Cowper's shear coefficient for a rectangle.
Solutions go as e^{λx}, with λ² the roots of

  λ⁴ + ρω²(1/κG + 1/E) λ² + ρ²ω⁴/(EκG) − ρAω²/(EI) = 0,

a pair ±α (hyperbolic) and a pair ±iβ (trigonometric). Free at both ends means no
bending moment (ψ′ = 0) and no shear force (w′ = ψ) at x = 0 and x = L. The first
end fixes two of the four constants; the second leaves a 2 × 2 determinant in ω
whose zeros are the bending frequencies. The model scans it for sign changes and
bisects each one, then reads each mode's shape from the constants and scales it
to unit modal mass, ∫(ρA w² + ρI ψ²) dx = 1. As the bar gets thin the frequencies
become Euler–Bernoulli's, (βₙL)² √(EI/ρA) / (2πL²) with cos βL cosh βL = 1, whose
ratios are 1 : 2.756 : 5.404 : 8.933 : 13.34.

The torsional modes are Saint-Venant's: fₙ = n/(2L) √(GJ/ρIₚ), with J the torsion
constant of a b × h rectangle (Roark) and Iₚ = bh(b² + h²)/12. A hammer on the centre
line cannot twist the bar; one off it can (**Off the centre line**).

| Key | Bar (mm) | Mass (g) | Modes 2 : 3 (× f₁) | Torsion 1 (× f₁) | Box depth (mm) | κ | Box Q | T₆₀ without its box (s) | T₆₀ over its box (s) | Hammer |
|---|---|---|---|---|---|---|---|---|---|---|
| C4 | 200 × 30 × 2.00 | 94 | 2.755 : 5.395 | 3.95 | 297 | 0.0047 | 15 | 15 | 9.4 | 7.0 g, 600 N |
| C5 | 146 × 27.5 × 2.13 | 67 | 2.753 : 5.385 | 3.13 | 138 | 0.0051 | 13 | 16 | 6.7 | 4.7 g, 1509 N |
| C6 | 106 × 25 × 2.25 | 47 | 2.748 : 5.364 | 2.49 | 62 | 0.0055 | 10 | 15 | 4.9 | 3.1 g, 3795 N |
| C7 | 77 × 22.5 × 2.38 | 32 | 2.739 : 5.321 | 2.00 | 25 | 0.0056 | 6 | 14 | 4.1 | 2.1 g, 9543 N |
| C8 | 56 × 20 × 2.50 | 22 | 2.721 | 1.62 | 8 | 0.0055 | 3 | 11 | 3.9 | 1.4 g, 24000 N |

(Defaults, the box 14 mm under its bar; the hammer's felt as its force at 1 mm.) Shear
and rotary inertia put mode 3 of the C7 bar 1.5 % (27 cents) below a thin bar's, and
mode 2 of the C8 bar 1.3 % below, where the modes above it are past 20 kHz. **Bar thickness** scales
the whole grading: a thicker bar must be longer to sound the same note, so it is
heavier, takes the hammer's energy more slowly and rings longer, and shear pulls
its overtones further down. Since the bars also get thicker up the compass,
the twist's pitch climbs only about a minor sixth for each octave you play.

### 2. How long a bar rings by itself

Every mode has a decay rate σ (amplitude ∝ e^{−σt}, T₆₀ = 6.91/σ), the sum of:

- **Internal friction** σ = πfη, with η the steel's loss factor (**Internal friction
  η**, 2 × 10⁻⁵).
- **Heat flow** (Zener): bending squeezes one face and stretches the other, and heat
  flows across the thickness. η_TE = Δ ωτ/(1 + ω²τ²) with Δ = Eα²T/(ρc_p) ≈ 2.2 × 10⁻³
  and τ = h²/(π²D), D the thermal diffusivity. For a 2 mm bar τ ≈ 0.03 s, so every
  audible mode is far above the relaxation peak and loses the same σ ≈ Δ/(2τ) ≈
  0.03 s⁻¹. Torsion changes no volume and loses nothing this way.
- **The blocks**: each bar rests on two felt-topped blocks at its fundamental's nodes
  (22.4 % from each end). Each pad of felt is as wide as the bar and reaches 3.5 % of
  its length to either side of the node (14 mm of felt in all at C4), and acts as a
  dashpot of 3.6 kN·s/m for each square metre: 1.5 N·s/m at C4. It damps any mode
  that moves there. Modes 2 and 3 lose 16 and 28 s⁻¹ at C4, so they die in about a
  quarter to half a second; mode 1 only rocks on the pads and loses 0.4 s⁻¹, so a bar
  without its box rings for about 15 s. The felt's figure is a fit: in the recordings
  below, the partial at 5.4 × f₁ is 60 dB down in 0.1–0.4 s, and the notes die faster
  than their boxes alone would stop them.
- **Radiation**: a narrow bar moving through the air is a line of dipoles, each its own volume
  and the air it carries round its edges, per metre D = (πb²/4)(1 + 0.57 (h/b)^0.61) + bh.
  A mode loses σ_rad = ρc k⁴ J/(32π), J = ∫(1 − μ²)|∫ D w e^(ikxμ) dx|² dμ over the angles
  the sound leaves at (μ the cosine to the bar). A bar as wide as the wavelength does no more than
  send plane waves from its two faces, so the power is taken down by 1/√(1 + s²), s = k_⊥³D²/16b,
  as on the vibraphone (its section 3). At the fundamental it is tiny; at C7 the second partial,
  5.7 kHz, loses 1.3 s⁻¹ to it, and the third, 11 kHz, 21.

### 3. The box: a stopped pipe under the bar

Under each bar is a wooden box closed at the bottom, open at the top between the two
blocks: its mouth is as wide as the bar and as long as the span between the nodes
(0.55 L), so the bar's middle, the part that moves most in mode 1, pumps air into it.
Its first mode is a quarter-wave resonance, a volume X of air moving in and out of
the mouth with

  m_a = ρ ℓ_e /(2S),    K_a = m_a (πc/2ℓ_e)²

for an effective length ℓ_e (the depth plus the open end's correction, 0.61 of the
mouth's equivalent radius) and mouth area S. It loses energy by radiating from the
mouth as a monopole, R_rad = ρck²/(4π); in the boundary layers on its walls
(attenuation 2.95 × 10⁻⁵ √f · P/(2S) per metre, P the inner perimeter); and in the
wood itself, whose panels give, whose joints leak and whose grain is rough.

That last loss is the largest in the low notes, and it is a fit. A smooth, rigid box
at C4 would have a quality Q of 65, and its note would take a tenth of a second to
swell. Recorded notes from C4 to E5 are up (from a tenth to nine tenths of their
loudest) in 10–30 ms, so the wood is given a Q of 20 at every key. With the other
losses that makes 15 at C4: of what the box takes from its bar, a ninth goes to the
room there, half at C6 and nearly all at C8, where the box is tiny and Q is 3.

### 4. Bar and box share the air in the gap

The bar's mode 1 sweeps a volume S_b q over the mouth (q its modal coordinate) and
the air that the box does not take escapes sideways through the gap g under the bar.
The mouth is a long slot, and the air leaves mostly along its two long sides, the more
easily the longer they are. For a mouth of length l and width b its inertance is

  m_g = ρ ln(1 + 1.2 b²/g²) / (4(l + 0.7 b)),

a closed form fitted to Laplace's equation, solved for the air round the bar and its
box. The gap's two short ends may be shut by the blocks or open past them, which makes
a difference of 1.3 times at C4 and 1.9 at C7; from C4 to C8, and for gaps of 2–40 mm,
the form lies between the two. The air's kinetic energy couples bar and box:

  ½ (1 + m_g S_b²) q̇² − m_g S_b q̇ Ẋ + ½ (m_a + m_g) Ẋ²

so the pair moves as two oscillators coupled through their masses, with coupling
κ = m_g S_b / √(M₁₁M₂₂). Each box is cut so that, with the gap's air on it, it sounds
its bar's pitch exactly (**Box tuning** shifts it).

Two such oscillators could trade their energy back and forth, but only if they did it
faster than the box loses it. It doesn't come to that: at C4 the box alone dies at
γ = 54 s⁻¹, and the two would trade at κω/2 = 4 s⁻¹. So the box passes on what it gets
at once, and the bar pays for it steadily, at

  σ_box = (κω)²/4γ

on top of its own σ: 0.28 s⁻¹ at C4, 0.6 at C5, 1.0 at C6. That is why a note over its
box is louder and shorter than its bar alone. T₆₀ is 9.4 s at C4, 6.7 at C5, 4.9 at C6
and about 4 above. Two recorded celestas give 7.5 s at C4, 5 at C5 and C♯5, 8 at C6,
3.6 at C7 and 3 at A7, and one bar can ring 1.7 times as long as another near it.
The 14 mm gap is ours, chosen with the felt's loss to come near them.

- **Bar–box gap**: closer, the box takes energy faster: at 2.5 mm a C5 is 4 dB louder and
  gone in 1.3 s. Further away it takes less: at 40 mm, 11 dB quieter and 14 s.
- **Box tuning**: off tune, the box takes less, and the note is quieter and longer. The box is
  broadly tuned: a semitone off costs 5 dB at C4 and 1 dB at C7.
- **Resonator boxes** off: the bar alone, which barely moves the air at its own pitch: in the
  first quarter second about 30 dB quieter at C4, 26 at C5, 21 at C6 and 18 at C7, and 8 at C8,
  where the box is tiny and helps least.

### 5. The hammer

The hammer is a small wooden head covered in felt, thrown at the bar by the key
(from above in Mustel's and Schiedmayer's celestas, from below in Yamaha's). Its felt
is a nonlinear spring with a little hysteresis, as a piano hammer's (Stulov):

  F = K δ^2.5 + K α d(δ^2.5)/dt

where δ is how far the felt is squashed. Down the compass the felt is thicker and the
hammers heavier: here the mass falls to a fifth and the felt gets 40 times harder from C4 to
C8 (**Hammer felt**, the force at 1 mm at C4, and **Hammer mass**). The default felt lets
the partial at 5.4 × f₁ start about 24 dB under the note at C6 in a hard blow and 46 in a
soft one; in the recordings it is 16 and 42. The hammer and
the bar's modes are solved together every sample, the contact implicitly with an
energy-conserving discrete gradient (Chatziioannou & van Walstijn), so the hammer
stays on exactly as long as the felt pushes: 0.8 ms at C4, 0.2 ms at C8 at the
defaults. A longer contact cannot reach modes above about 1/(contact time): soft
felt gives a round, nearly pure tone; hard felt brings in the overtones' glint. Its
speed at full velocity is **Hammer speed** (2.5 m/s). Striking a ringing bar hits it
where it is, so a repeated note adds to it or partly cancels it.

**Strike point**: where along the bar the hammer lands, 46 % from the end by default:
near the middle, as Mustel's patent draws it, and as recordings from C5 to E6 have it, with next to
nothing at 2.75 × f₁. At the centre mode 2 (2.76 × f₁) has a node and stays silent; on
mode 1's node (22.4 %) the fundamental drops out.

### 6. Dampers and pedal

Each bar has a felt damper resting on it near one end (a pad 8 % of the bar long,
centred 7 % from the end) until its key goes down. It adds σ = (6.91/T) · w̄ᵢ² to
mode i, where T is **Damper felt** (the fundamental's T₆₀, 0.15 s) and w̄ᵢ² is the
mode's mean square under the pad relative to mode 1's: a pad, not a line, so no
mode can hide on a node. The damper pedal (Space, CC64) lifts them all.

**Half-pedalling.** With a MIDI pedal that sends where it stands (CC64, 0 to 127),
the felts can rest part way, and a note dies away slowly under them instead of
stopping. The first three tenths of the pedal's travel are free; from there to seven
tenths it takes up the weight that presses the felts 0.5 mm into the bars, and then
it lifts them clear. The felt is a hammer's, F = K [δ³ + α d(δ³)/dt], so what it
takes from a small swing falls as the square of what is left of its compression, and
once clear it takes only from a swing wide enough to reach it: the damper's rate is
multiplied by (1/π) ∫ cos²θ (a sin θ − h)² dθ over the contact, h the felt's face
over the bar at rest and a the swing there, in units of those 0.5 mm. The 0.5 mm and
the shares of the travel are choices, and the felt's stiffness, which would sharpen
the bar a little while it touches, is left out. Space, and a pedal that is only a
switch, send the ends alone.

### 7. What you hear

The box radiates its volume acceleration Ẍ as a monopole, and each bar mode radiates
its own little dipole share. The two add, panned by the key's place across the case
(bass left).

### 8. The engine

One voice per bar. Bar mode 1 and the box are integrated together with the implicit
midpoint rule (stiffnesses pre-warped so each keeps its own frequency); the other
bending and torsion modes are exact two-pole recursions. The hammer is a mass
launched 1.5 samples above the bar, in contact through the felt law solved by Newton's
method each sample. A key's bar (frequencies, shapes, losses, box) takes some tens of
microseconds to build; the engine builds one per audio block ahead of time and keeps
them until the bar thickness changes. Up to 24 bars sound at once; beyond that the
quietest fades out over 30 ms.

## What to listen for

The demos in `examples/celesta/`:

1. **Waltz, pedal each bar**: the celesta's own compass, bass and chords under a tune
   an octave and more above.
2. **With boxes, then without**: the same phrase; without its boxes the bar can hardly
   move the air.
3. **Box close, louder and sooner gone**: a C5 bar at the usual 14 mm, then 2.5 mm above its
   box.
4. **Soft felt, then a keyboard glockenspiel**: hard hammers, thicker bars and no boxes
   bring in the inharmonic overtones and a long ring.
5. **Dampers, then pedal**: short notes stop dead; with the pedal they run together.
6. **Centre, end and node strikes**: no mode 2 at the centre, every mode near the end,
   no fundamental on the node.

On the page, watch **The bar** (the modes' live amplitudes, and the box filling with
its share of the energy) and **Bar and box**, the energy in each over the last 8 s.

## Files

```
celesta/index.html, style.css          page
celesta/src/celesta-params.js          parameters and presets
celesta/src/celesta-instrument.js      the descriptor: everything but the page
celesta/src/celesta-main.js            page wiring and views
celesta/src/celesta-wasm.js, celesta/wasm/celesta.wasm   the engine and model, built from the C++
native/instruments/celesta/            the physics in C++: model and engine (plugins and WebAssembly)
test/celesta-tests.mjs                 node test/celesta-tests.mjs
tools/render-celesta.mjs               node tools/render-celesta.mjs → examples/celesta/
```

## Simplifications

- **The bars are beams.** A 30 mm wide, 200 mm long bar is a little plate-like: a wide
  bar bends with E/(1 − ν²) rather than E (about 9 % stiffer at the limit), and its
  sideways (in-plane) bending and higher plate modes are left out. The hammer strikes
  at a point, not across the width.
- **The bars are plain from end to end.** Mustel's patent welds a weight on each end of his, and
  Yamaha's guide has them on the bass ones: they let a bar be shorter, and push its overtones
  further up. How heavy they are, and on which keys, isn't published, so they are left out.
- **The grading is ours.** Celestas differ by maker and era; the widths and
  thicknesses follow Yamaha's figures, the lengths come out of the physics, and the
  hammers' grading is chosen so that the treble hammers leave their bars soon enough and the
  low notes are not lost beside the high ones. Real bars are tuned by grinding, not cut from a formula.
- **The box is a stopped pipe of the bar's width**, open over the span between the
  blocks. Real celesta resonators are shaped by each maker (Yamaha's are like bottles, with
  a neck: Helmholtz resonators; Mustel's patent has one box for two bars a semitone apart).
  What the wood takes is one figure for every key, and the boxes neither feel each other
  nor the case.
- **No cabinet**: the celesta's upright case, its sound board and its reflections are
  left to the room.
- **The blocks** are felt dashpots round the nodes, not the screws and felt of a real mounting,
  with one figure for the felt at every key.
- **The action** is a hammer mass and a speed: no key, escapement or repetition.
- **Radiation** is a monopole for the box and a line of dipoles for the bar, with no
  directivity and no baffle.

## Quality

The Quality setting (for phones and older computers) keeps
High as described here. The celesta is light already, so Medium and Low trim
little: Medium lets 16 bars ring at once instead of 24, Low 10, and both
leave out a bar's modes above 16 and 12 kHz and let a bar go once it has
fallen 70 and 60 dB (90 dB at High). Each bar and its box are played in
full, so a note sounds the same; with the pedal down in a fast run the
quietest older bars fade sooner.

## Prior art and references

**The original instrument.**
- J. Holland, J. Blades & A. B. Acker (2018). "Celesta." *Grove Music Online*.
  [doi:10.1093/omo/9781561592630.013.3000000242](https://doi.org/10.1093/omo/9781561592630.013.3000000242).
  Auguste Mustel's celesta (Paris, 1886), after his father Victor Mustel's
  typophone, which struck tuning forks.
- [Celesta (Mustel)](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/971),
  Grinnell College Musical Instrument Collection: 49 steel bars graduated from
  about 8 to 2 inches, 1 inch wide and 0.13 inch thick, felt hammers and dampers.
- C. V. Mustel (1886). "Celesta." French patent 176 530, 2 June 1886. The hammer near the
  middle of the bar, the bar's end weights, the wooden box.
- [The Structure of the Celesta](https://www.yamaha.com/en/musical_instrument_guide/celesta/mechanism),
  Yamaha Musical Instrument Guide: the bars, the boxes and the action;
  [the bars' thickness, weights and mounting](https://www.yamaha.com/en/musical_instrument_guide/celesta/mechanism/mechanism002.html),
  and [the boxes](https://www.yamaha.com/en/musical_instrument_guide/celesta/mechanism/mechanism005.html).
- Recorded notes, measured for how they swell and die and for their overtones:
  [Celeste Samples](https://freesound.org/people/stamperadam/packs/6166/) by stamperadam (soft and
  loud notes from C4 to A7) and [Celesta_C#5](https://freesound.org/s/410644/) by pjcohen, on
  Freesound. The makers of the instruments aren't given.
- N. Terada, M. Takahasi, H. Ohmuro & Y. Semba (1992). "Celesta promptly responsive
  to high speed keying-in." European patent application EP 0 489 430 A2 (Yamaha;
  withdrawn). [Google Patents](https://patents.google.com/patent/EP0489430A2/en).
  Hammers under the bars, returned by gravity.

**The physics.**
- S. P. Timoshenko (1921). "On the correction for shear of the differential equation
  for transverse vibrations of prismatic bars." *Phil. Mag.* 41(245), 744–746.
  [doi:10.1080/14786442108636264](https://doi.org/10.1080/14786442108636264).
- R. W. Traill-Nash & A. R. Collar (1953). "The effects of shear flexibility and
  rotatory inertia on the bending vibrations of beams." *Q. J. Mech. Appl. Math.*
  6(2), 186–222. [doi:10.1093/qjmam/6.2.186](https://doi.org/10.1093/qjmam/6.2.186).
  The free–free Timoshenko frequency equation.
- G. R. Cowper (1966). "The shear coefficient in Timoshenko's beam theory."
  *J. Appl. Mech.* 33(2), 335–340.
  [doi:10.1115/1.3625046](https://doi.org/10.1115/1.3625046).
- S. M. Han, H. Benaroya & T. Wei (1999). "Dynamics of transversely vibrating beams
  using four engineering theories." *J. Sound Vib.* 225(5), 935–988.
  [doi:10.1006/jsvi.1999.2257](https://doi.org/10.1006/jsvi.1999.2257).
- C. Zener (1938). "Internal friction in solids II: general theory of thermoelastic
  internal friction." *Phys. Rev.* 53, 90–99.
  [doi:10.1103/PhysRev.53.90](https://doi.org/10.1103/PhysRev.53.90).
- W. C. Young & R. G. Budynas (2002). *Roark's Formulas for Stress and Strain*, 7th
  edn. McGraw-Hill. The torsion constant of a rectangle.
- N. H. Fletcher & T. D. Rossing (1998). "Mallet percussion instruments." In *The
  Physics of Musical Instruments*, 2nd edn, 623–648. Springer, New York.
  [doi:10.1007/978-0-387-21603-4_19](https://doi.org/10.1007/978-0-387-21603-4_19).
- T. D. Rossing (2000). *Science of Percussion Instruments*. World Scientific,
  Singapore. [doi:10.1142/4294](https://doi.org/10.1142/4294). Chapter 7,
  "Metallophones".
- F. Soares, J. Antunes & V. Debut (2022). "A minimal model of the bar-resonator
  vibroacoustic interaction in mallet percussion instruments." *Applied Acoustics*
  199, 109049.
  [doi:10.1016/j.apacoust.2022.109049](https://doi.org/10.1016/j.apacoust.2022.109049).
  The bar's fundamental as an oscillator coupled to its resonator.
- A. Stulov (1995). "Hysteretic model of the grand piano hammer felt." *J. Acoust.
  Soc. Am.* 97(4), 2577–2585. [doi:10.1121/1.411912](https://doi.org/10.1121/1.411912).
- V. Chatziioannou & M. van Walstijn (2015). "Energy conserving schemes for the
  simulation of musical instrument contact dynamics." *J. Sound Vib.* 339, 262–279.
  [doi:10.1016/j.jsv.2014.11.017](https://doi.org/10.1016/j.jsv.2014.11.017).

**Earlier models and syntheses.**
- A. Chaigne & V. Doutaut (1997). "Numerical simulations of xylophones. I.
  Time-domain modeling of the vibrating bars." *J. Acoust. Soc. Am.* 101(1), 539–557.
  [doi:10.1121/1.418117](https://doi.org/10.1121/1.418117). Finite-difference bars
  struck by a mallet with Hertzian contact.
- V. Doutaut, D. Matignon & A. Chaigne (1998). "Numerical simulations of xylophones.
  II. Time-domain modeling of the resonator and of the radiated sound pressure."
  *J. Acoust. Soc. Am.* 104(3), 1633–1647.
  [doi:10.1121/1.424376](https://doi.org/10.1121/1.424376).
- [Pianoteq Celeste](https://www.modartt.com/celeste) (Modartt, 2010): physically
  modelled celesta, glockenspiel, toy piano and kalimba.
- [STK ModalBar](https://ccrma.stanford.edu/software/stk/classstk_1_1ModalBar.html)
  (P. R. Cook & G. P. Scavone, Synthesis ToolKit): modal struck bars with mallet and
  resonator presets.
- [Chromaphone 3](https://www.applied-acoustics.com/chromaphone-3/) (Applied
  Acoustics Systems, 2020; first version 2011): coupled modelled resonators,
  including beams and tubes, excited by a mallet.
