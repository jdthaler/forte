# Singing Voice

A voice built from the body that makes it: the lungs push air up through
two **vocal folds**, which the flow sets flapping, and the buzz they make
travels up a **tube from the throat to the lips**, whose shape makes it a
vowel. Each key is sung by its own singer, whose folds are stretched until
they sound the key's note, and the mod wheel moves every singer's tongue,
jaw and lips from oo through aw, ah and eh to ee. Nothing here is a
recording or a filter bank: the folds are masses on springs pushed by the
air, the tract is 44 short sections of tube in which the sound scatters at
every change of width, and what you hear is the flow leaving the lips. So
you can hear what a sample could not give you: breath that swings the
folds from a murmur to full voice, folds held apart into a breathy voice or a
whisper, a narrowed larynx tube gathering the formants into the ring of an
opera voice, and a soprano's high notes that falter until she opens her
jaw.

The history hook is Bell Labs' **Voder** (Homer Dudley, 1939), a keyboard
that spoke at the New York World's Fair: its operators played ten
resonances with their fingers, a wrist bar chose buzz or hiss, and a pedal
set the pitch. The tube here is the one John Kelly and Carol Lochbaum
wrote in 1962, which sang *Daisy Bell* at Bell Labs in 1961.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/voice/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (C2–C6, a bass's low C to a soprano's top C; *Full range* opens A0–C8); a note sings while its key is held |
| `←` `→` | octave |
| `↑` `↓` | the vowel |
| `Space` | hold the keys that are down: the singers sing on |
| MIDI | notes and velocity (how hard the lungs push); aftertouch pushes harder; **mod wheel moves the vowel** (from where the slider is); pitch bend bends every singer's note; sustain pedal = hold |
| MPE | each note bends alone (±48 semitones), **slide moves that singer's own vowel**, and its pressure pushes that singer's lungs |
| Seaboard faders | lung pressure, breathiness, vibrato; the XY pad: larynx tube and vowel |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Baritone singing ah | two folds, a stream of air and a throat, singing "ah"; the mod wheel moves the mouth to other vowels |
| Soprano, head voice | a shorter throat and thinner folds: a soprano |
| Choir pad: soft, slow to open | soft and slow to open: hold chords |
| Child: a short tract, no vibrato | a child's throat, with no vibrato |
| Overtone singing: a whistle above the drone | move the mod wheel slowly on a low note: a whistle picks out the harmonics above it |
| Straight and plain, as the computer sang in 1961 | no vibrato and no wavering, as when a computer first sang, in 1961 |
| Whisper: folds too far apart to move | the folds too far apart to move: only breath |
| As if on helium: formants up, the note the same | as after a breath of helium: the same notes from a mouth that sounds smaller |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The folds

Each fold is Ishizaka and Flanagan's (1972) **two masses on springs**: a
lower mass m₁ = 0.125 g on a spring k₁ = 80 N/m and an upper one
m₂ = 0.025 g on k₂ = 8 N/m, coupled by k_c = 25 N/m, 2.5 and 0.5 mm thick
along the flow and 1.4 cm long. The springs stiffen as they stretch
(k(1 + 100 cm⁻² x²)). Their displacements x₁, x₂ open the glottis
a_i = a₀ + 2 l_g x_i, where a₀ is *Folds apart at rest*. When a mass
crosses the midline it meets a contact spring three times as stiff, and
its damping ratio rises by 1, from ζ = 0.1 (lower) and 0.6 (upper) to 1.1
and 1.6: the tissue squeezed.

The air through the narrowest point a_min = min(a₁, a₂) obeys Bernoulli up
to it and leaves as a jet:

  ρU²/(2a_min²) + Z₁U = P_s − 2p⁻

where P_s is the lung pressure, p⁻ the wave coming back down the tract and
Z₁ = ρc/A₁ the tract's first section. The lower mass feels the pressure
P_s − (P_s − p₁)(a_min/a₁)², the upper one the pressure above the folds
p₁ (Steinecke and Herzel's simplification of Ishizaka and Flanagan's
pressures, 1995). The lower mass is pushed open from below, the upper one
follows a little later, the gap shuts from the bottom: the out-of-step
motion, a wave travelling up the folds, is what feeds them energy each
cycle. The folds and the flow run on a symplectic Euler step at the
tract's rate (twice the sample rate below 80 kHz, then a 47-tap half-band
filter down).

**Tension** stretches the folds: thinner (m/Q) and stiffer (kQ), so every
frequency of theirs goes up by Q. *Folds' thickness* scales the masses and
their depth together: from 140 % (chest voice) to 40 % (head voice,
falsetto) the voice falls by some 13 dB, and its harmonics from 1 to 3 kHz by
2 or 3 dB more. The folds stay shut for about the same share of each cycle, a
third or a little over.

**Breath noise.** Above a Reynolds number Re = U/(ν l_g) of 1800 the jet
turns turbulent: noise of pressure ∝ Re² − 1800², low-passed at 6 kHz, is
added where the jet enters the tract. Breathy folds that never shut, and a
whisper's folds held too far apart to move at all, are heard through it.

## The singer's ear

Nothing in the folds says which note they will sing: their frequency
depends on the tension, the pressure and the tract above them. So each
singer listens, as people do. A Schmitt trigger on the lower mass's motion
times every cycle, and after each the tension moves toward the note:
Q ← Q · exp(clamp(g ln(f_target/f_measured), ±0.1)), with g one half, or
1 − e^(−T/5 ms) for a cycle T shorter than 3.5 ms (above D4), since the tract
rings on from one such cycle to the next. A note starts from the tension a
singer would guess: the folds settle at 0.6 to 0.9 of the nominal Q, less for a
harder breath. What a key needed beyond that guess is remembered, so a key sung
again starts nearer its note. If a slow breath only parts the folds, the singer
brings them together again, and then tries the jaw.

*Vibrato* swings the target by the depth set, at the rate set, after a short
delay; *Unsteadiness* adds a slow random flutter, different for each singer.
The tension follows both, and bends, directly (Q × the target's ratio), and the
ear puts right only what is left: a low C has just twelve cycles to each swing
of the vibrato, too few for an ear that corrects half the error at each.

**The lungs** push harder for higher notes, whose stretched folds take more
pressure to start. With *Lung pressure* at 8 cm of water and the computer keys'
usual velocity, a C2 takes 5.5, a C4 15 and a C6 33 (43 at full velocity). For
comparison, a simulated soprano's folds needed 4 kPa, 41 cm of water, for a G6
(Echternach and others 2024). That is ∝ √Q below the nominal tension, ∝ Q up to
A4, and ∝ Q^0.35 above. A level balance keeps low and high notes even, as a
singer would: ∝ f^−1.3, and f^−0.2 above A4.

## The tract and its vowels

The tract is 44 sections of tube from the folds to the lips, each a
**Kelly–Lochbaum** junction: a pressure wave meeting a change of area from
A_k to A_{k+1} reflects r = (A_k − A_{k+1})/(A_k + A_{k+1}) of itself and
passes the rest. Each section's walls soak up a little of the waves passing
through it: e^(−αl) along a section of length l, with α = 0.3 √(3 cm²/A) per
metre, more in narrow sections (*Wall losses*). With the folds shut, the five
vowels' first two formants are then 50 and 65 Hz wide on average; Hanna, Smith
and Wolfe (2016) measured 45 ± 5 and 60 ± 15 Hz in men. At the lips the wave meets the radiation
impedance of a piston in a baffle, Flanagan's R = 128ρc/(9π²A) in parallel
with L = 8ρ/(3π²a) (a the mouth's radius), as a one-pole reflection
filter, and the sound is the rate of change of the flow out of the mouth.

The first section is the pocket of the **ventricles** just above the folds
(0.4 cm long, 1.4 cm²), and the next five the **larynx tube** (2 cm;
*Larynx tube*, 0.6 cm² by default: Story (2008) measured 0.5 to 0.8 in a man
on ee, ah and oo). The other 38 take a vowel's
**area function**. Ours are fitted: each vowel's log-area is a cosine
series of eight terms, between 0.25 and 9 cm² (the lips at most 7), and about
2 cm² or more where the larynx tube opens into the throat, fitted by
Levenberg–Marquardt until a 17.5 cm tract's first three
resonances are Peterson and Barney's (1952) averages for 33 men:

| vowel | as in | F1, F2, F3 measured (Hz) | the fitted tract (Hz) |
|---|---|---|---|
| oo /u/ | who'd | 300, 870, 2240 | 300, 870, 2241 |
| aw /ɔ/ | hawed | 570, 840, 2410 | 570, 840, 2411 |
| ah /ɑ/ | hod | 730, 1090, 2440 | 711, 1103, 2453 |
| eh /ɛ/ | head | 530, 1840, 2480 | 530, 1840, 2480 |
| ee /i/ | heed | 270, 2290, 3010 | 270, 2283, 2977 |

(`tools/voice-native-table.mjs` makes the table, `voice-vowels.h`.)
Between two vowels the tract takes the log-areas halfway. *Tract length*
stretches every section: 17.5 cm for men, 14.5 for women, 11 for
children, and every formant scales with its inverse.

**Four singers.** With *Singer: one*, the default, one throat sings every key.
*By key* gives each part of the keyboard its own: a bass up to A♭3 (18.5 cm), a
tenor up to D4 (17 cm), an alto up to A♭4 (15.5 cm) and a soprano above (14.5
cm). Each break is the middle of the keys its two voices share, taking them as
E2–E4, C3–C5, F3–F5 and C4–C6. X-rays of 132 singers showed that the tract's
length goes with the voice's class (Roers, Mürbe and Sundberg 2009); our four
lengths spread the averages of men and women by our own estimate. From D4 to
E♭4 the throat is 1.5 cm shorter, so ah's F1 goes up by about a tenth. A chord
over the breaks has four sets of formants, as a choir's has.

**The singer's formant.** The larynx tube, shut at the folds and opening into a
throat several times wider, rings on its own near 3 kHz, with the ventricles'
pocket at its foot: that is the voice's fourth formant, on ah near 3.3 kHz with
the tube at its usual 0.6 cm². Narrow the tube, as trained singers do by
lowering the larynx, and the ring grows stronger and comes down toward the
third formant (3 kHz at 0.4 cm²), and the two make one peak (Sundberg
1974): where an orchestra is weak, so an opera voice carries over it. From
1.5 cm², where the tube is nearly as wide as the throat and does not ring, to
0.4 cm², ah gains 12 dB between 2.4 and 3.4 kHz against what lies below
1 kHz, and loses 10 dB between 3.5 and 5 kHz.

**Formant tuning.** The tract pushes back on the folds. Below its first
resonance F1 its input is inertive, like a mass, and helps them; above F1
it is compliant and fights them, so a note sung above the vowel's F1 can
falter or crack (Titze 2008). Sopranos open the jaw and spread the lips to
raise F1 just above the note (Joliveau, Smith and Wolfe 2004). With
*Formant tuning* on, each singer opens the jaw by the least amount J that
keeps F1 3 % above the note, mixing the vowel's log-area toward a horn that
widens from 1 cm² at the throat to 9 cm² at the lips (J = 1; up to 1.5,
wider still). The vowel drifts toward ah, as a soprano's does.

A jaw only raises F1 so far: to between 760 and 870 Hz, by the vowel, in a
man's 17.5 cm (F♯5 to A5). In
this model the folds sing cleanly with F1 above the note or well below it,
but with F1 from about 0.7 to 0.96 of the note they can break into two
pitches at once, up to three semitones flat. So a singer whose jaw is not
enough draws the tract shorter too, by up to a sixth (the larynx raised, the
lips spread), which carries F1 above notes up to about A5; higher, they let
F1 go: of the shapes from a mouth half closed (J = −0.5) to one wide open
that leave the tract inertive again at the note (past the
antiresonance above F1), the one that lets the note out loudest. If a note still finds no
steady cycle after a moment, the jaw tries elsewhere.

## What to listen for

The demos in `examples/voice/`:

- **Daisy Bell** (01, and 09 as straight and plain as in 1961), each
  syllable's vowel moved by the mod wheel.
- **The vowels** (02): one low A while the tract moves from ah to oo to ee;
  the pitch never moves, the bands where the harmonics are loud do.
- **A chord** (03): four singers, each with their own flutter.
- **Breath** (04): 4, 9, then 22 cm of water: louder, and a little brighter.
- **Breathy, whisper, pressed** (05).
- **The singer's formant** (06): the larynx tube held wide, then narrowed: a
  ring near 3 kHz.
- **A soprano's high ee** (07): C5 to A5 with the jaw kept shut, faint and
  unsteady; then with formant tuning, open and full.
- **Bass to child** (08): the same phrase on shorter and shorter tracts.

On the page, *Vocal folds* shows the folds slowed down (a stroboscope of
the last cycle) and the flow; *Vocal tract* the tube's profile and its
transfer function with the formants; *Vowel chart* the F1–F2 plane with
Peterson and Barney's vowels and where each singer is.

## Files

```
voice/index.html, style.css                  page
voice/src/voice-params.js                    parameters and presets
voice/src/voice-instrument.js                the descriptor: everything but the page
voice/src/voice-main.js                      page wiring and views
voice/src/voice-tour.js                      the guided tour (and Daisy Bell's notes)
voice/src/voice-wasm.js, voice/wasm/voice.wasm   the engine and model, built from the C++
native/instruments/voice/                    the physics in C++: model, vowels, engine (plugins and WebAssembly)
test/voice-tests.mjs                         node test/voice-tests.mjs
tools/voice-native-table.mjs                 fits the vowels → native/instruments/voice/voice-vowels.h
tools/render-voice.mjs                       node tools/render-voice.mjs → examples/voice/
```

## Simplifications

* **No nose and no lungs' tube.** The tract has no nasal branch (so no
  nasal vowels or hum) and the folds are fed by a steady pressure, with no
  subglottal tract below them to resonate.
* **Fitted, not measured, tracts.** The area functions are shapes that ring
  at Peterson and Barney's formants, not MRI measurements of a singer;
  many shapes give the same three formants, and ours are smooth ones. The
  women's and children's voices are the men's tracts shortened.
* **Vowels only.** No consonants: the tract never closes, and there is no
  tongue tip, teeth or lip closure to make them.
* **Symmetric folds,** one pair of two masses each (no body-cover layers,
  no left–right asymmetry), with the contact and damping of Ishizaka and
  Flanagan.
* **Breath brightens this voice less than a singer's.** Its harmonics from 2 to
  4 kHz rise about 1 dB for each dB of those near 600 Hz; a singer's rise
  more. The folds here are two plain rectangles that shut all along their length
  at once, so even a soft note cuts its flow off sharply. (In trials, folds
  that shut a slice at a time, held further apart on soft notes, came to about
  1.3 dB, but soft low notes on ah then stopped.)
* **The walls' loss is the same at every frequency.** Measured formants grow a
  little wider as the frequency rises.
* **The singer's ear and jaw are rules,** not a model of the brain: a
  pitch controller on the measured cycle, and a mouth chosen from the tract's
  resonances and input reactance. A few notes above C6 can still waver, or
  come out fainter than their neighbours.
* **The level balance** is a voicer's choice, so that a scale sounds even.
* **The four singers differ in their tracts alone.** Their folds, vowels and
  larynx tubes are alike, where a woman's folds are shorter and thinner.

## Quality

At most 16 singers sound at once at High, 8 at Medium and 6 at Low; past
that the oldest lets go, released ones first. Each singer is computed in
full at every level.

## Prior art and references

### The history

* Dudley, H., Riesz, R. R. and Watkins, S. S. A. (1939). A synthetic
  speaker. *Journal of the Franklin Institute* 227(6), 739–764,
  [doi:10.1016/S0016-0032(39)90816-1](https://doi.org/10.1016/S0016-0032(39)90816-1): the Voder.
* Kelly, J. L. and Lochbaum, C. C. (1962). Speech synthesis. *Proceedings
  of the Fourth International Congress on Acoustics*, Copenhagen, paper
  G42: the tube of sections. Their synthesis sang *Daisy Bell* at Bell
  Labs in 1961, with Max Mathews's accompaniment.

### The physics

* Roers, F., Mürbe, D. and Sundberg, J. (2009). Voice classification and vocal
  tract of singers: a study of x-ray images and morphology. *Journal of the
  Acoustical Society of America* 125(1), 503–512
  ([abstract](https://fis.tu-dresden.de/portal/en/publications/voice-classification-and-vocal-tract-of-singers(d381a0db-f999-4268-83e6-d1c5b4e0eb6f).html)):
  the tract's length goes with the voice's class.
* Ishizaka, K. and Flanagan, J. L. (1972). Synthesis of voiced sounds from
  a two-mass model of the vocal cords. *Bell System Technical Journal*
  51(6), 1233–1268, [doi:10.1002/j.1538-7305.1972.tb02651.x](https://doi.org/10.1002/j.1538-7305.1972.tb02651.x):
  the folds and their constants.
* Steinecke, I. and Herzel, H. (1995). Bifurcations in an asymmetric
  vocal-fold model. *Journal of the Acoustical Society of America* 97(3),
  1874–1884, [doi:10.1121/1.412061](https://doi.org/10.1121/1.412061): the simplified pressures on the masses.
* Flanagan, J. L. (1972). *Speech Analysis, Synthesis and Perception*, 2nd
  ed., Springer: the radiation impedance and the tract's losses.
* Peterson, G. E. and Barney, H. L. (1952). Control methods used in a
  study of the vowels. *Journal of the Acoustical Society of America*
  24(2), 175–184, [doi:10.1121/1.1906875](https://doi.org/10.1121/1.1906875): the formants the vowels are fitted to.
* Sundberg, J. (1974). Articulatory interpretation of the "singing
  formant". *Journal of the Acoustical Society of America* 55(4), 838–844,
  [doi:10.1121/1.1914609](https://doi.org/10.1121/1.1914609).
* Story, B. H. (2008). Comparison of magnetic resonance imaging-based vocal
  tract area functions obtained from the same speaker in 1994 and 2002.
  *Journal of the Acoustical Society of America* 123(1), 327–335,
  [doi:10.1121/1.2805683](https://doi.org/10.1121/1.2805683): the larynx tube's area.
* Hanna, N., Smith, J. and Wolfe, J. (2016). Frequencies, bandwidths and
  magnitudes of vocal tract and surrounding tissue resonances, measured through
  the lips during phonation. *Journal of the Acoustical Society of America*
  139(5), 2924–2936, [doi:10.1121/1.4948754](https://doi.org/10.1121/1.4948754): how wide the formants are.
* Echternach, M., Burk, F., Köberlein, M., Döllinger, M., Burdumy, M., Richter,
  B., Titze, I. R., Elemans, C. P. H. and Herbst, C. T. (2024). Biomechanics of
  sound production in high-pitched classical singing. *Scientific Reports* 14,
  13132, [doi:10.1038/s41598-024-62598-8](https://doi.org/10.1038/s41598-024-62598-8): the lungs' pressure on a high note.
* Joliveau, E., Smith, J. and Wolfe, J. (2004). Tuning of vocal tract
  resonance by sopranos. *Nature* 427, 116, [doi:10.1038/427116a](https://doi.org/10.1038/427116a).
* Titze, I. R. (2008). Nonlinear source–filter coupling in phonation:
  theory. *Journal of the Acoustical Society of America* 123(5),
  2733–2749, [doi:10.1121/1.2832337](https://doi.org/10.1121/1.2832337): why a tract above the note fights the folds.

### Earlier models and syntheses

The two-mass folds into a Kelly–Lochbaum tract are a textbook articulatory
synthesizer, and many have been built. Perry Cook's SPASM and SINGER
(Stanford, around 1990) sang through a waveguide tract; Peter Birkholz's
VocalTractLab models a full three-dimensional tract and folds; Neil
Thapen's [Pink Trombone](https://dood.al/pinktrombone/) (2017) puts a Kelly–Lochbaum tract of 44 sections, as ours, in the browser
to play with the mouse. What is ours: the vowels fitted to Peterson and
Barney, the singer's ear that tunes the folds' tension to a keyboard, the
mouth chosen from the tract's resonances and input reactance, and playing it as a
keyboard of many singers.
