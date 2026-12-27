# Gamelan

The bronze orchestras of Java and Bali: metallophones of thick bronze bars,
some hung over bamboo tubes, and gongs with a boss at their centre, from the
small kettles of a bonang to the great hanging gong ageng. Nothing here is
sampled. Every bar is a thick free–free beam (a Timoshenko beam) that bends
and twists, cut to the length that puts its note where the gamelan's tuning
wants it; a gangsa's bar drives the air in its tube and the tube drives the
bar; a gong rings in the modes measured on real gongs, and its curved face
makes its note's own second harmonic, which beats against the gong's second
round mode: the slow throb of a gong ageng. The keys play pélog on the white
keys and sléndro on the black, and in Bali every instrument has a partner
tuned a few hertz away, so each note beats as the pair drifts in and out of
step: the shimmer called *ombak*. A player's other hand stops each bar as the
next is struck.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/gamelan/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (all 88 keys, A0–C8: pélog on the white keys, sléndro on the black) |
| `←` `→` | octave |
| `↑` `↓` | velocity |
| `Space` | sustain: lifts the damping hand |
| MIDI | notes, velocity, sustain pedal (CC64); **mod wheel = the pairs' beat** (ombak); a firm press (aftertouch, past half way) bows a held note's bar or gong, each of a pair's partners, holding it as loud as the press (a full press as loud as the hardest stroke), and strikes it no more |
| MPE | a note's own slide (CC74) is its own pair's beat; its own bend (Glide, off unless turned on) is a hand on the bar's end or the gong's rim, at most ten cents flat |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets
menu opens on them too.

| Preset | What to hear |
|---|---|
| Gangsa pair: the shimmer | two bronze bars for each note, tuned 7.5 Hz apart: the shimmer of Bali |
| Bali, everyone at once: fast, bright, stopped | the whole Balinese orchestra across the keyboard: fast, bright, and stopped by hand |
| Javanese saron (no pairs) | a Javanese instrument with single bars: a plain, steady ring |
| Bonang: kettle gongs on cords | a row of small bronze kettles resting on cords |
| Gong ageng: its own slow beat | play low: a great hanging gong whose sound slowly throbs by itself |
| Twelve notes (the keyboard's tuning) | the same bronze tuned to the piano's twelve notes, to play with other instruments |
| Three beats at once: 1.5, 4 and 8 Hz | overtones left to ring as long as the note, each pair beating at its own speed |
| Overtones that never fade: bronze as glass | bronze that hardly loses its overtones: it rings on like glass |

The Tour, in the header, plays through the physics step by step, and the rest
of these notes explains it.

## The physics

### 1. The instruments

The **Instrument** choice picks what the keys play:

| | what it is | here |
|---|---|---|
| Gangsa | Bali's metallophones: bars hung on cords over bamboo tubes, played with hard wooden mallets | bars 6 mm thick at C3 to 17 mm at C7, tubes, paired |
| Saron | Java's: thicker bars resting on a wooden trough, no tubes | 12 mm bars, paired only if asked |
| Bonang | a row of kettle gongs, each lying on crossed cords, struck on the boss with cord-wound sticks | the measured modes of a small gong |
| Gong ageng and kempul | the hanging gongs: the great gong that closes each cycle, and the smaller kempul | the measured modes of a gong ageng |
| The whole gamelan | each octave its own instrument, as in a Javanese gamelan: gong ageng (A0–B1), kempul (C2–B2), slenthem (bars over tubes, C3–B3), demung (C4–B4), saron (C5–B5), peking (C6 up) | each with its own player |

Every instrument plays all 88 keys: the bars are cut on down and up the
keyboard with the same bronze, and the gongs keep their shape, scaled.

### 2. The laras: pélog and sléndro

A gamelan is two sets of instruments in two scales. **Pélog** has seven
notes to the octave in small and large steps; **sléndro** has five, nearly
equal. No gamelan's tuning is quite another's (each set has its own
*embat*), so the model takes the two usual idealisations:

- pélog as a subset of nine equal steps to the octave (133.3 ¢), which
  Surjodiningrat and colleagues' measurements of Central Javanese gamelans
  lean towards (Braun): steps of 1 1 2 1 1 1 2 ninths, the large ones above
  pélog 3 and pélog 7;
- sléndro as five equal steps of 240 ¢.

The seven pélog notes are the white keys, 1 on C; the five sléndro notes are
the black keys, 2 on C♯ up to 1 on A♯. The two share a tone, sléndro 6 on G♯
and pélog 6 on A, both 800 ¢ above C, so every black key lies within 40 ¢ of
its equal-tempered pitch and the white keys within 167 ¢.

| key | C | C♯ | D | D♯ | E | F | F♯ | G | G♯ | A | A♯ | B |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| degree | pélog 1 | sléndro 2 | pélog 2 | sléndro 3 | pélog 3 | pélog 4 | sléndro 5 | pélog 5 | sléndro 6 | pélog 6 | sléndro 1 | pélog 7 |
| ¢ above C | 0 | 80 | 133 | 320 | 267 | 533 | 560 | 667 | 800 | 800 | 1040 | 933 |

**Tuning (laras)** can give the keys back their twelve notes. Either way the
keyboard's own tuning (Tuning group: the pitch standard, the temperament)
moves every key on top.

### 3. A bar: a thick beam, bending and twisting

A gamelan bar is short and thick (a gangsa's C4, here, 32.7 × 8.6 cm and
7.8 mm thick; a saron's 40.5 × 9.5 cm and 12 mm), so it is a **Timoshenko
beam**: as it bends, its slices also shear and turn, and that lowers its
overtones the more, the thicker and shorter it is. For a free–free beam
Huang (1961) gave the frequency equation in the dimensionless
b² = ρAω²L⁴/EI, with r² = I/AL² (rotary inertia) and s² = EI/κAGL² (shear):

  2 − 2 cosh(bα) cos(bβ) + b [b²r²(r² − s²)² + 3r² − s²] sinh(bα) sin(bβ) / √(1 − b²r²s²) = 0

with α, β = √(∓(r² + s²) + √((r² − s²)² + 4/b²)) / √2, and κ =
10(1 + ν)/(12 + 11ν) Cowper's shear coefficient for a rectangle. With r = s =
0 it is Euler–Bernoulli's cos βL cosh βL = 1, whose partials are 1 : 2.756 :
5.404 : 8.933. The bronze is a high-tin bronze, E = 105 GPa, ρ = 8600 kg/m³,
ν = 0.34. Each bar is cut so that its first root is its note, with its own
h/L (the length and the root are iterated together).

A gangsa's bars have the sizes Jones, Gee and Grimshaw (2010) measured on a
Balinese gamelan. Over its four octaves the bars go from 39.8 cm long and
9.3 cm wide to 17 × 6.4 cm, and from "a few mm" thick at the bottom to "around
2 cm" at the top. Lengths and notes fix the thickness, since f₁ = 1.03 √(E/ρ)
h/L²: 6.0 mm for the lowest bar (136 Hz) and 17.6 mm for the highest, four
octaves above. Here it is h = 7.8 mm × (f₁/C4)^0.386, and the width grows as
L^0.45. A saron's bars are 12 mm at every note.

On a gangsa the second partial sits at 2.75 × the note in the middle of the
keyboard, 2.69 at C6 and 2.59 at C7; a saron's bars reach 2.69 by C6. Real
bars scatter more than this: Jones and colleagues found 2.77 and 2.61 on two
bars of the same note. **Bar thickness** moves every bar's h/L at once.

Struck to one side of its centre line, the bar also **twists**. Its
Saint-Venant torsion modes, fₙ = (n/2L) √(GK/ρIₚ), with Roark's torsion
constant K = wh³[1/3 − 0.21 (h/w)(1 − h⁴/12w⁴)] and Iₚ = wh(w² + h²)/12, have
nothing to do with the note: on a gangsa the first lies at 2.5 × the note at
C3, 2.2 at C4 and 1.7 at C6: below the second bending mode from there up, as
on every bar Jones and colleagues measured (2.4 on average). They radiate
poorly (the bar's two edges move in opposite directions).

The mallet lands **along** the bar (from the centre to the end) and **across**
it: each bending mode is excited by its shape there (Euler–Bernoulli's,
±1 at the ends), each torsion mode by cos(nπu) times the offset. At the
centre the second bending mode, antisymmetric, has a node, and on the centre
line no torsion mode is touched: only the third (5.35) rings with the note, 8 dB
under it at C4. The cords pass at the note's own nodes, 22.4 % of the length
from each end, which is 55 % of the way from the centre: struck there, the
note is 45 dB weaker and only the overtones ring.

### 4. The tube under a gangsa's bar

A bamboo tube, closed at the bottom, a quarter wave long at the bar's note
(× **Tube tuning**), its radius as wide as the bar allows but narrow beside a
wavelength (ka ≤ 0.3, as the high tubes are). It loses its energy through its
open end, σ = f (ka)², and to the viscous and thermal boundary layer on its
wall, ω δᵥ (1 + (γ − 1)/√Pr) / 2a with δᵥ = √(2ν/ω): a quality factor of 69
at C4. At that Q the tube answers within about 2 Hz of its own note, so each
bar of a pair has a tube cut for it, not one at the pair's mean.

The bar's first mode q and the tube's air X are two oscillators sharing the
air between them: forces −k Ẋ on the bar and +k q̇ on the air, which exchange
energy without making or losing any, with k = 0.003 × **Tube resonators** × ω.
A bar alone is a poor radiator at its note (the air slips round its edges:
here its note radiates half as well as its overtones), the tube's open end a
good one. So with the tube the note is louder at first, then shorter, as the
air takes the bar's energy and radiates it away: in its first second about 7 dB
louder at C3 and 4 dB at C4, and its T60 falls from 8.5 to 5.5 s and from 6
to 4 s. A tube cut off the note takes up less, and the note is quieter but
rings longer.

### 5. The gongs: their measured modes

A bossed gong is too intricate a shell (a boss, a curved face, a shoulder, a
deep rim) for a formula, so the model rings the modes measured on real ones:

- the **bonang**'s are those of the 20.7 cm gamelan gong Perrin and colleagues
  (2014) mapped by electronic speckle interferometry, as ratios to its (0,1)
  at 458 Hz, the round mode in which the boss moves, by far the most
  important: (1,1) at 1.52 and 1.60, (0,2) at 2.80, (2,1) at 4.38 and 4.57,
  up to (5,1) at 8.1–8.2, and two pairs of rim modes, (2,0) and (3,0), with
  little motion on the face. Every mode with nodal diameters comes as a split
  pair, as on any real gong;
- the **gong ageng**'s are those of the Balinese gong ageng wadon Krueger, Gee
  and Grimshaw (2010) measured by scanning laser vibrometry: its first round
  mode at 61.75 Hz, then 92.0, 101.75, 121.25 (the second round mode), 150.25,
  153.25, 160.0, 162.5 and 236.0 Hz. The kempul are the same shape, smaller.

Struck on the boss, only the round modes move much; out on the face (**Gong
strike point**) the modes with m nodal diameters come in as J_m(kr) ∝ r^m does
near
the centre, and the gong clangs. A gong ageng is not quite round, and a
stroke on its boss reaches some of the others too: how much is set to the
spectrum of Krueger and colleagues' struck gong (their Fig. 2a, averaged over
10 s). At the default stroke the lines, in dB under the note, are:

| Hz | 92 | 101.75 | 121.25 | 123.5 | 150.25 | 153.25 | 160 | 162.5 |
|---|---|---|---|---|---|---|---|---|
| measured | 29 | 61 | 19 | 20 | 35 | 43 | 45 | 46 |
| here | 26 | 55 | 25 | 22 | 33 | 40 | 43 | 43 |

The two modes with one nodal diameter lie a quarter turn apart, and the stroke
goes out along the first one's, so the second hardly speaks.

### 6. A curved face: the gong's own ombak

A flat plate pushes back the same whichever way it bends; a curved face does
not, so its potential has a cubic term. Between the note (u₁) and the second
round mode (u₂), with u = ω₁ y,

  V = G u₁² u₂ + Γ u₁⁴/4,   F₁ = −ω₁(2G u₁u₂ + Γ u₁³),   F₂ = −ω₁ G u₁²

with G = 0.07 × **Face curvature** and Γ = 0.01 + G² (enough to keep V
bounded). The note drives the second mode at twice its own frequency: its
**second harmonic**, as the square of the note's amplitude. On a bonang the
second round mode is far from 2f₁ (2.80 f₁) and the harmonic is faint. On the
gong ageng the smith left it just below: 121.25 Hz against 2 × 61.75 = 123.5
Hz. The harmonic and the mode it drives then **beat** at 2f₁ − f₂, 2.25 Hz,
the dominant ombak Krueger and colleagues found (they heard about 2.5 Hz beats
near 120 and 180 Hz, and faster ones, 3–13 Hz, between the close asymmetric
modes near 150 and 160 Hz: these the model rings too, as a faint, faster
shimmer). **The gong's own ombak** sets 2f₁ − f₂ on a 61.75 Hz gong; a gong of
the same shape an octave higher beats twice as fast. Struck hard, the coupling
holds the note a few cents sharp at first, so the beat starts faster and slows
as the gong dies away, as Harwood (2025) saw on this gong. Flatten the face
and the harmonic and its beat are gone, and only the faster shimmer is left.

### 7. Paired tuning: ombak

In Balinese gamelan every metallophone and kettle-gong row has a partner: the
*pengumbang* tuned a little low and the *pengisep* a little high. Played
together, each note is two notes a few hertz apart, and the sound beats at
their difference. **Paired tuning (ombak)** is that difference, in hertz: the
low partner sounds at f − b/2 and the high at f + b/2, each with its own bar
and tube, struck together and panned a little apart (the low one left). The
beat is the same in every register, as the ensembles tune it. In the 49 gong
kebyar Andrew Toth measured in the 1970s it lies between 6 and 10 Hz,
typically about 8 (Vitale & Sethares 2021); the default is 7.5. A gendèr
wayang's is slower, about 5 Hz (Baumbusch). So the partners are far apart in
cents at the bottom and close at the top: at 6 Hz, 94 ¢ on a 110 Hz note, 6 ¢
on 1760 Hz. Each partner's overtones follow its note, so they beat faster, 2.7
times as fast for the second.

The gongs hang alone (no pairs). Off, the keys play one instrument, as in
Java. The mod wheel moves the beat while notes ring (a single instrument
splits into two in phase), and an MPE note's slide sets its own pair's.

### 8. Mallets and damping

The mallet is a half-sine force pulse whose spectrum |cos(πfτ)/(1 − (2fτ)²)|
sets which modes it reaches, its contact τ the family's at C4 (0.3 ms for a
gangsa's and a saron's wooden or horn mallets, 1 ms for a bonang's cord-wound
sticks, 2.5 ms for a gong's padded beater) × **Mallet softness**, shorter as
v^(−1/5) on harder strokes (Hertz), ∝ f^(−1/2) on a stiffer bar or kettle,
and ∝ 1/f on the hanging gongs (each size of gong with a beater to match).

Each mode decays in its own time: the note's T60 is **Ring time at C4** (× 0.8
for a saron, 0.5 for a bonang) scaled as 1/√f, and the others' σ ∝
f^**rolloff** faster. At the default of 1 a gangsa's C4 rings 6 s without its
tube, its second partial 2.2 s and its third 1.1 s. A hanging gong's is × 1.27
and scaled as 1/f: a smaller gong of the same shape and bronze loses the same
share of its energy in each cycle. That makes 32 s at 61.75 Hz, as in Krueger
and colleagues' spectrogram (their Fig. 2b), and the other modes take the
rates read from it too: T60 36 s at 92 Hz, 13 s for the second round mode and
26 s between 150 and 162 Hz (read from its colours, to about 15 %).

**Damping hand**: as a metallophone player does, each stroke stops that
player's last bar (struck more than 40 ms before: a chord rings on), with a
hand whose T60 is **Hand damping**; or letting go of a key stops it; or
nothing does. In the whole gamelan each octave is its own player. Space or the
pedal lifts the hand; when it comes down, it stops every bar but each player's
last.

### 9. The engine

Each struck key is a voice: one or two instruments (the pair), each with up
to 16 modes as exact two-pole resonators, the gangsa's tube one more, and the
gongs' note and second round mode joined by the face's force each sample.
The output is each mode's velocity times how well it radiates. A voice ends
once it has rung out; past 48 the quietest goes.

## What to listen for

1. **A gangsa pair in pélog.** A melody on the white keys, every note
   shimmering at 7.5 Hz.
2. **One bar, then the pair.** The same A4 with paired tuning off, then at
   6 Hz: the note starts to pulse.
3. **The same beat all the way up.** A2, A4, A6 at 6 Hz: the pulse keeps its
   pace while the partners' cents shrink from 94 to 6.
4. **The damping hand.** A phrase with each bar stopped as the next is
   struck, then left to ring.
5. **A saron, struck at the centre, then near the end and off its axis.**
   The second partial and the twisting modes come in.
6. **A gong ageng throbs, then a flat one doesn't.** The curved face's
   harmonic beating with the second round mode at 2.25 Hz × the note's
   ratio.
7. **The whole gamelan.** The melody in octaves on demung and saron, kempul
   and the gong ageng below.
8. **A paired bonang.** Kettle gongs on the boss, then out on the face.

## Files

```
gamelan/index.html, style.css             page
gamelan/src/gamelan-params.js             parameters and presets
gamelan/src/gamelan-instrument.js         the descriptor: everything but the page
gamelan/src/gamelan-main.js               page wiring and views
gamelan/src/gamelan-tour.js               the guided tour of its physics
gamelan/src/gamelan-wasm.js, gamelan/wasm/gamelan.wasm   the engine and model, built from the C++
native/instruments/gamelan/               the physics in C++: model and engine (plugins and WebAssembly)
test/gamelan-tests.mjs                    node test/gamelan-tests.mjs
tools/render-gamelan.mjs                  node tools/render-gamelan.mjs → examples/gamelan/
```

## Simplifications

- **Two idealised scales.** Every gamelan has its own tuning, and its
  octaves are often stretched; here pélog is nine-equal and sléndro
  five-equal, the same in every octave, and the two sets always share
  pélog 6.
- **Uniform rectangular bars.** Real bars are often arched, bevelled or
  thicker in the middle, and their smiths tune them by grinding; their
  overtones vary from bar to bar (Jones and colleagues found great
  variability). The bending shapes used for the strike are Euler–Bernoulli's,
  not Timoshenko's, and the cords and the trough take nothing from the bars.
- **The tube's coupling is one constant**, the same fraction of ω for every
  bar, rather than worked out from the gap and the mouth.
- **The gongs are two measured gongs, scaled.** A bonang's kettles, a
  kenong's, a kempul's and a gong ageng's each differ; here every kettle is
  Perrin's small gong and every hanging gong Krueger's gong ageng, their
  ratios and losses kept across the keyboard; we found no measurement of how
  long a kempul rings. Which mode of the gong ageng has which number of
  nodal diameters is taken from its partner gong, whose lowest ten Bellows and
  colleagues (2023) numbered. That gong has more modes, up to 650 Hz at least;
  here there is nothing above the 236 Hz one.
- **One quadratic term.** Only the note and the second round mode are
  coupled by the face; its other cubic and quartic terms, and the pitch
  glides of thin gongs, are left out.
- **A pair is two copies of one bar**, retuned. Real partners differ in their
  overtones as well, so those beat at rates of their own; we found no
  measurement of by how much.
- **The damping hand** is a uniform extra loss on every mode, with no knock of
  the hand arriving.

## Quality

The Quality setting (in the top bar, for phones and older computers) keeps
High as described here. Medium and Low ring at most 10 and 6 modes in each
partner (16 at High), dropping the highest, and past 24 voices ringing at
Medium and 12 at Low the oldest is damped. The pairs, the tubes and the
gong's curvature stay at every level.

## Prior art and references

**The original instruments.**
- W. Surjodiningrat, P. J. Sudarjana & A. Susanto (1993). *Tone Measurements
  of Outstanding Javanese Gamelans in Yogyakarta and Surakarta*, 2nd edn.
  Gadjah Mada University Press, Yogyakarta (first published 1972). The
  central-octave sarons of the gamelans of Central Java, measured.
- M. Hood (1966). "Slendro and pelog redefined." *Selected Reports in
  Ethnomusicology* 1(1), 28–48.
- M. Tenzer (2000). *Gamelan Gong Kebyar: The Art of Twentieth-Century
  Balinese Music.* University of Chicago Press.
- M. Braun (2002). "The gamelan pelog scale of Central Java as an example of
  a non-harmonic musical scale." NeuroScience of Music (website). Pélog as a
  subset of nine-tone equal temperament.
- W. A. Sethares & M. Vitale (2022). "Ombak and octave stretching in
  Balinese gamelan." *J. Mathematics and Music* 16(1), 1–17.
  [doi:10.1080/17459737.2020.1812128](https://doi.org/10.1080/17459737.2020.1812128).
- W. Vitale & W. A. Sethares (2021). "Balinese gamelan tuning: the Toth
  archives." *Analytical Approaches to World Music* 9(2).
  [PDF](https://www.aawmjournal.com/articles/2021b/Vitale_Sethares_AAWM_Vol_9_2.pdf).
  The ombak of 49 gamelan gong kebyar.
- B. Baumbusch. "Lightbulb Ensemble: the acoustic concept of an American
  gamelan." In *Performing Indonesia*. Freer|Sackler, Smithsonian Institution.
  [Online](https://asia-archive.si.edu/essays/article-baumbusch/). The ombak of
  gong kebyar, gendèr wayang and angklung.

**The physics.**
- R. Perrin, D. P. Elford, L. Chalmers, G. M. Swallowe, T. R. Moore,
  S. Hamdan & B. J. Halkon (2014). "Normal modes of a small gamelan gong."
  *J. Acoust. Soc. Am.* 136(4), 1942–1950.
  [doi:10.1121/1.4895683](https://doi.org/10.1121/1.4895683).
- D. W. Krueger, K. L. Gee & J. Grimshaw (2010). "Acoustical and vibrometry
  analysis of a large Balinese gamelan gong." *J. Acoust. Soc. Am.* 128(1),
  EL8–EL13. [doi:10.1121/1.3425742](https://doi.org/10.1121/1.3425742).
- S. D. Bellows, D. T. Harwood, K. L. Gee & M. R. Shepherd (2023).
  "Directional characteristics of two gamelan gongs." *J. Acoust. Soc. Am.*
  154(3), 1921–1931. [doi:10.1121/10.0021055](https://doi.org/10.1121/10.0021055).
- D. Harwood (2025). "An investigation of the contribution of structural modes,
  a Helmholtz resonance, and a nonlinear harmonic to the directional behavior
  of Balinese gamelan gongs." Capstone report, Brigham Young University.
  [PDF](https://physics.byu.edu/docs/thesis/1753).
- M. E. Jones, K. L. Gee & J. Grimshaw (2010). "Vibrational characteristics of
  Balinese gamelan metallophones." *J. Acoust. Soc. Am.* 127(5), EL197–EL202.
  [doi:10.1121/1.3397234](https://doi.org/10.1121/1.3397234).
- T. C. Huang (1961). "The effect of rotatory inertia and of shear
  deformation on the frequency and normal mode equations of uniform beams
  with simple end conditions." *J. Appl. Mech.* 28(4), 579–584.
  [doi:10.1115/1.3641787](https://doi.org/10.1115/1.3641787). The free–free
  frequency equation used here.
- S. P. Timoshenko (1921). "On the correction for shear of the differential
  equation for transverse vibrations of prismatic bars." *Phil. Mag.*
  41(245), 744–746.
  [doi:10.1080/14786442108636264](https://doi.org/10.1080/14786442108636264).
- G. R. Cowper (1966). "The shear coefficient in Timoshenko's beam theory."
  *J. Appl. Mech.* 33(2), 335–340.
  [doi:10.1115/1.3625046](https://doi.org/10.1115/1.3625046).
- W. C. Young & R. G. Budynas (2002). *Roark's Formulas for Stress and
  Strain*, 7th edn. McGraw-Hill. The torsion constant of a rectangle.
- N. H. Fletcher & T. D. Rossing (1998). *The Physics of Musical
  Instruments*, 2nd edn. Springer, New York. Mallet percussion and gongs.
- T. D. Rossing (2000). *Science of Percussion Instruments*. World
  Scientific, Singapore. [doi:10.1142/4294](https://doi.org/10.1142/4294).

**Earlier models and syntheses.**
- "Modeling the Woodstock Gamelan for Synthesis" (1999). *J. Audio Eng. Soc.*
  47(10), 813–823. [AES E-Library](https://www.aes.org/e-lib/browse.cfm?elib=12088).
  Additive synthesis, in Csound, of the Woodstock "gamelan", a three-octave set of tubular chimes in just
  intonation, from their three to five partials.
- M. Jammer (2007). "Klangmodellierung von Gamelaninstrumenten basierend auf
  exponentiell ausschwingenden Sinuskomponenten." Project report, University
  of Music and Performing Arts Graz.
  [Phaidra](https://phaidra.kug.ac.at/o:11179). Gamelan instruments as sums of
  decaying sinusoids.
