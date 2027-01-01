# Tonewheel Organ

A Hammond B-3 and Leslie 122, modelled from the motor up: gears, spinning
wheels, key contacts, busbars, percussion, the scanner vibrato's LC delay
line, a tube drive, and a rotating horn and drum heard by two microphones.
There are no samples and no envelopes. The attack is the key contacts
closing.

Play it at <https://forte.jthaler.net/tonewheel/> (or locally — see the
[main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (A0–C8: the 61-key manual C2–C7, and the keys either side of it) |
| `←` `→` | octave |
| `↑` `↓`, or the **Swell** pedal beside the drawbars | expression pedal (drag or scroll the pedal; it is there for tablets) |
| `Space` | Leslie slow ↔ fast |
| `` ` `` | generator motor on / off |
| drawbars | drag, scroll, or type a registration like `88 8000 000` |
| MIDI | notes; CC1 or a sustain pedal (CC64) toggles the Leslie; CC11 = expression |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Jazz trio: 88 8000 000, third percussion, fast | three drawbars and a ping on each first note: a jazz trio's organ. Move the mod wheel for the Leslie |
| Gospel shout: 88 8800 000, Leslie fast | the fourth drawbar out and the Leslie fast: a gospel shout |
| Rock grind: 88 8800 000, overdriven | the amplifier pushed until it breaks up: play power chords |
| Theatre organ: tibia with a sob, 00 8240 000 | flute tones and a sob: an organ for silent films |
| In church: full great with mixture, 23 5767 264 | a church organ's stops copied with drawbars, in a church |
| Percussion alone: an electric mallet | only the ping, with no drawbars under it: an electric mallet instrument |
| Half-pressed keys: a few drawbars on each | keys that stop part way down, so only the wires of the highest drawbars touch |
| 5⅓′ and 8′: the ear adds the 16′ | two drawbars whose tones make your ear add a lower one that isn't there |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The signal chain, and what is physical about each step

**Motor and gears.** A synchronous motor locks to the mains: 1200 rpm, so
20 rev/s on the main shaft. Twelve gear pairs (85/104 for C … 108/70 for B)
step that up or down by small-integer approximations of 2^(k/12), and each
wheel's frequency is 20 rev/s × ratio × teeth. A4 is exactly 440 Hz. Every
other wheel is within 0.71 ¢ of equal temperament (worst: G♯, 96/74). The top
seven wheels have 192 teeth and ride on the shaft a fifth below, so they are
pure 3:2 fifths of it and run 1.3–2 ¢ sharp. The generator map shows all of
this; hover a wheel for its gear and tooth count.

The pickup voltage is the rate of change of flux, so it is proportional to
shaft speed. Switch the motor off and the generator coasts down
(viscous + Coulomb drag), with pitch and level falling together. Set the
mains to 50 Hz and the whole organ drops 316 ¢.

**Shared wheels: the defining trait.** Each key draws nine tones from the
same 91 wheels, so the drawbar "harmonics" are tempered intervals:

| drawbar | is supposed to be | actually plays | error |
|---|---|---|---|
| 5⅓′, 2⅔′, 1⅓′ | harmonics 1.5, 3, 6 | tempered fifths | −2 ¢ (−1.4 ¢ with the real gears at C) |
| 1⅗′ | harmonic 5 | tempered major third | **+14 ¢** |
| 16′, 8′, 4′, 2′, 1′ | octaves | octaves (same gear, phase-locked) | 0 |

Two consequences you can hear in `examples/tonewheel/04-tuning-real-gears-then-ideal-harmonics.m4a`:

* Inside one note, the non-octave drawbars slowly slide in phase against the
  octaves (2⅔′ at about 0.6 Hz for C4, 1⅗′ at about 11 Hz). The waveform is
  never quite static. Watch the scope.
* Across a chord, coinciding tones come from the same wheel. C4's 1⅗′ *is*
  E4's 2′, so tempered chords cannot beat on a Hammond. Switch **Tuning** to
  *Ideal harmonics*: now C's true 5th harmonic (1307.7 Hz) beats against E's
  4th (1318.4 Hz) at 10.7 Hz, the way an acoustic instrument's would.

The top drawbars fold back an octave once they run out of wheels (above F♯5
for the 1′), shown in red in the table behind the *Tone generator* view's ⓘ.
So does the 16′ in the bottom octave: wheels 1–12 belong to the pedals, so C2–B2 take their 16′ from the 8′'s
wheels, through a high-resistance wire that keeps it soft.

**The wheels' levels, filters and waveform** (*Levels* B-3; *Flat* turns all
of it off). The levels are measured ones, from a B-3 and a C-3, taken at the
preamp's output, so they hold both the pickups and the preamp's own tone:
18 dB down from wheel 13 to wheel 91. The pickups alone go the other way,
about 3 dB up from wheel 25 to wheel 91 (3.9 to 5.3 mV); the fall is the
preamp's, and it is a filter here: a high-pass at 108 Hz, a pole at 133 Hz, a
zero at 542 and a pole at 1487, fitted to 0.3 dB to six organs' levels with
their wires taken out. It is flat to 230 Hz, 8 dB down by 930 and 18 dB by
5.3 kHz. The table's levels are divided by its response at each wheel, so a held
note is as measured, and the key click, the leakage and the percussion go
through it too: C4's click loses 8 to 18 dB above 1 kHz. Above wheel 43 each pickup feeds a filter as well: wheels 44–48
a reactor (a gentle first-order low-pass at 1.5× the wheel's frequency) and
wheels 49–91 a capacitor that tunes the coil to the wheel's own frequency
(Q ≈ 3). The filter strips the wheel's harmonics and most of the crosstalk
from its compartment partner four octaves up. *Capacitor drift*
detunes these filters as the old wax capacitors' values creep up, so the
treble wheels go quieter and duller.

The waveform is computed from the tooth and the pickup. The flux through the
pole piece goes as 1/(1 − ε cos φ), with ε set by how deep the teeth are cut
(*Tooth relief*, as a share of the 0.25 mm air gap) and fading as
e^(−2π·gap/λ) with the tooth pitch λ. So the voltage carries a 2nd harmonic
of 2β and a 3rd of 3β², β = (1 − √(1 − ε²))/ε: about −25 dB on the coarse
bass wheels and almost a pure sine on the fine treble ones, before the
filters take what is left.

**Key scaling.** Every contact feeds its busbar through a resistance wire
of one of six gauges (10.5 Ω to 103.5 Ω), chosen per key and drawbar at the
factory, from the measured wiring of a B-3. A wheel's share of the busbar goes
as 1/R, so the upper drawbars are wired loud in the bass and taper off by
10–20 dB in the treble, while the 8′ stays within a few dB across the
keyboard. That table's *level* column shows each tone's level through its
wire, relative to C4's 8′.

The engine plays every key of an 88-key keyboard, A0–C8, not just the
B-3's manual: the same 91 wheels serve them all. Below C2 the 16′ folds up
an octave, as it does on the manual's bottom octave (wheels 1–12 belong to
the pedals), and below C1 so does the 8′ (A0–B0 sound A1–B1 at 8′, with only
the upper drawbars above them); above C7 the foldback at the top simply goes
further. Keys past the manual are wired as its end keys.

**Contacts and busbars.** Each key closes nine spring contacts onto nine
busbars, one after another as it goes down, with a little bounce. The 1′
touches first and the 16′ last, about 1.5 mm later, as Moro, McPherson and
Sandler measured on the upper manual of a 1967 C-3; those between keep to
their order but for a small scatter, each key's own. Each contact connects a
wheel that is already spinning, so the waveform steps from zero to its
instantaneous value. That step is the key click. MIDI velocity is the key's
speed, 0.2 to 1.4 m/s, the presses they recorded, so the nine contacts take
7.5 ms to close at the softest and 1 ms at the hardest (*Contact spread* is the
time at 0.5 m/s), and they open in the opposite order as the key
comes up. A key held part way down (*Key travel*, or a key's own slide)
sounds only the highest drawbars. "Contact softness" ramps the connection,
which acts like a click filter. The busbars are loaded. By Millman's theorem,
wheels feeding one busbar through wires of resistance R_s/t (t = 1 for the reference wire, 23.8 Ω),
loaded by R_L, give Σt·v·(1 + λ)/(1 + λΣt) with λ = R_L/R_s (the *Busbar
loading* slider). The larger λ, the more the keys
average instead of adding, so each extra key on a busbar adds less than the
last and full chords compress.

**Percussion.** This is a decaying gate on the 2nd or 3rd harmonic wheel. As
on the B-3, it borrows the 1′ contacts (so the 1′ drawbar goes silent), drops
the drawbars 3 dB at normal volume, and is single-trigger: it re-arms only
when every key is up, so legato playing does not re-strike it. *Fast* starts
half as loud again as slow, which the service manual gives as the way the
shorter ping is made to sound as strong. The percussion joins the drawbars
after the vibrato, so the scanner never moves it, and before the swell pedal,
which turns down the two together.

**Scanner vibrato.** The signal runs down an LC ladder delay line, simulated
as the circuit in the B-3's service manual (18 sections of a coil and 4 nF,
into 15 kΩ, 2× oversampled). A rotating capacitive scanner picks it up at
nine taps, out along the line and back at 412 rpm, blending two taps as its
plate passes from one to the next. The changing delay is the vibrato. The
taps are not evenly spaced, and which nine they are is what V1, V2 and V3
choose:

| setting | sections the scanner is wired to |
|---|---|
| V1, C1 | 0 1 2 3 4 5 6 7 8 |
| V2, C2 | 0 1 2 4 6 8 10 11 12 |
| V3, C3 | 0 1 3 6 9 12 15 17 18 |

So on V3 the pitch swings furthest through the middle of each sweep and
eases off at its ends. The manual gives the swing there as "about 1½ %",
which makes √LC 45 µs a section: 3 sections × 45 µs × 16 plates × 6.87 turns
a second is 1.5 %, or ±26 ¢. The line is not quite matched at its end, so a
note's own swing is a little more or less than that (±27 ¢ at C4, ±32 ¢ at C5
and C6). Resistor dividers on the first six taps hold the near end of the line
down to the level of the far end. The manual gives no resistance for the
coils; 400 Ω each is what makes those dividers level the taps, and is
inferred from them. The ladder's cutoff, 1/(π√LC) ≈ 7 kHz, is why vibrato
darkens the tone.

Chorus (C1–C3) puts 22 kΩ between the line's foot and earth. The line itself
is about 9 kΩ, so some 70 % of the signal stands across the resistor, undelayed,
and the scanner adds 20–25 % from the line to it. One wheel on C3 swells and
fades by 4½ to 6 dB from C5 up, as the circuit's impedances give. The scanner
is gear-driven, so it slows down with the motor too.

**Tube drive.** A triode biased off-centre: y ∝ tanh(k·x + b₀) − tanh b₀,
with gain k = 15 × drive² and a fixed bias b₀ = 0.25 outside the gain, then
the coupling capacitor (a DC blocker). The bias makes the curve asymmetric,
which adds even harmonics (the 2nd rises from −53 dB at drive 0.15 to
−22 dB at full drive on one note). The output is scaled so a full chord
keeps its level, so more drive compresses the dynamics rather than making
everything louder, and the output is bounded: ten keys with every drawbar
out, at full drive, peak at 0.37. The expression pedal sits before it, so
it changes the grit as well as the volume.

**The swell pedal.** The AO-28 preamp's expression control is a vane
between two capacitor plates: open, the signal passes whole; shut, only a
low-passed share (about −25 dB, one pole at 250 Hz) gets through. So the
pedal turns the treble down by up to 40 dB but the bass by only about 25,
and a shut pedal sounds dark and bass-heavy, as on the real organ. The pedal
moves in two smoothing stages, so it never clicks.

Live controls (expression, drive, crossover, balance, reflections, busbar
loading) glide to a new setting over about 15 ms, as a pot or pedal would,
instead of jumping once per audio block, which clicks.

**Leslie.** An 800 Hz crossover splits the signal between a horn (radius
18 cm) and a drum, each a moving source with its own directivity. Each mic
hears every source through a time-varying fractional delay, so the Doppler
shift is exact. The horn's deflector spreads its sound nearly all round: it is
3 dB quieter 30° off its mouth and 5 dB from 60° to the back, which follows the
pattern Smith, Serafin, Abel and Berners measured round one to 1.2 dB. The
drum is 7 dB quieter at its back than its front, but only where it can be. Below
about 200 Hz the cabinet it turns in is small beside the wavelength and the
sound leaves through louvres that don't turn, so deep bass stays steady (the
turning share grows as frequency squared up to there; Henricksen hears the
drum work from about 200 to 800 Hz). The horn tip moves at 7.6 m/s on fast,
giving ±38 ¢, which is v/c as the tests confirm. An image source in the cabinet's rear wall
adds the second, opposite Doppler path. The rear wall is 32 cm behind the
rotor axis, or 4 cm behind the horn mouth if you make the horn longer than
28 cm, and the mics are kept at least 8 cm outside the cabinet, so the horn
can never sweep through them. The rotors approach their target
speeds exponentially, each with its own time constant up and down, and are
there (95 %) after about three of them: the light horn in 0.9 s up and 1.0 s
down, the heavy drum in 5.5 s up and 4.8 s down, the times Adam Sampson took
on his 122XB. That lag is why the speed change sounds like two things
happening.

**In C++.** The engine and tone generator (`native/instruments/tonewheel`) run
as WebAssembly on this page, in the tests and in the render tool. (They
began as JavaScript, which the C++ matched bit for bit, the contacts' seeded
timing and bounce included, before it was retired.) Ten keys with every
drawbar out, chorus, drive and the Leslie take about 3 % of a core in C++.

## What to listen for

`examples/tonewheel/`, each isolating one effect:

1. **Jazz comping**: the Jazz trio registration (88 8000 000) with fast
   3rd-harmonic percussion, chorus C3 and the Leslie slow, playing minor
   sevenths, a G7 with a legato line on top, a C major ninth and a run to G5.
   The percussion is single-trigger: the legato line, played without lifting
   every key, does not re-strike it.
2. **Full organ, Leslie slow, fast, slow**: a C major chord on every drawbar,
   with the Leslie switched to fast at 2.5 s and back at 6 s. The light horn
   reaches its new speed in about a second and the heavy drum in about five, so
   the change sounds like two things happening.
3. **Motor switched off mid-chord**: a C chord on the jazz registration
   without percussion. At 2 s the motor stops and the generator coasts down,
   pitch and level falling together.
4. **Tuning: real gears, then ideal harmonics**: C3, E3, G3 and C4 on every
   drawbar, dry. With the real gears, coinciding tones come from the same
   wheel, so the tempered chord cannot beat. With ideal harmonics, C's 5th
   harmonic beats against E's 4th, as an acoustic instrument's would.
5. **Key click: hard contacts, then a click filter**: C–E–G–C up and down on
   the 8′ and 4′ alone, with the contacts bouncing; then the same with
   contacts that close over 1.5 ms and don't bounce. The click becomes a soft
   onset.
6. **Scanner vibrato V3, then chorus C3**: a C major triad on 00 8600 000,
   without the Leslie. The vibrato darkens the tone (the delay line cuts off
   near 7 kHz); the chorus mixes it with three times as much of the dry signal.
7. **Rock grind**: the overdriven Rock grind registration (88 8800 000) on
   power chords, through the tube drive and the fast Leslie.
8. **50 Hz mains on a 60 Hz organ**: a C chord on the Ballad registration
   (80 8000 000), then the same with the motor on 50 Hz mains: the whole organ
   drops 316 ¢, a minor third flat.

Regenerate the demos with `node tools/render-tonewheel.mjs`. Run the tests with
`node test/tonewheel-tests.mjs`.

## Files

```
tonewheel/index.html, style.css      UI
tonewheel/src/tonewheels.js          the manual's keys, the wheels and the drawbars, for the page
tonewheel/src/tonewheel-instrument.js    the instrument without its page: parameters, presets, engine, output chain
tonewheel/src/tonewheel-main.js          console, drawbars, keyboard / MIDI, views
tonewheel/src/tonewheel-viz.js           generator map, Leslie top view, vibrato scanner, spectrum + scope
tonewheel/src/tonewheel-params.js        parameters, registrations, and the console as plugin parameters
tonewheel/src/tonewheel-wasm.js          the engine and model as WebAssembly (tonewheel/wasm/tonewheel.wasm), for the page and the tests
native/instruments/tonewheel/        the C++: tone generator (gears, wheels, drawbar → wheel map, foldback, analysis), the engine (generator, contacts, busbars, percussion, LC scanner, drive, Leslie), reference (plugins and WebAssembly)
test/tonewheel-tests.mjs             node test/tonewheel-tests.mjs
tools/render-tonewheel.mjs           node tools/render-tonewheel.mjs → examples/tonewheel/
```

## Simplifications

The lower manual and pedals; motor "hunting"; the preamp's response above
5.3 kHz, where our fit has no data; the
bottom octave's complex-tone wheels, which only the pedals use; and cabinet
resonances beyond one reflection. The wheel levels and wire gauges are one
organ's measurements, not an average of many. The vibrato line's coils are
ideal but for their resistance, and the scanner loads it with nothing. The
rotors' speeds follow one time constant each, where a motor and its belt slip
a little differently at every start.

## Quality

The organ is cheap at any Quality, and almost all of its cost is the 91
tonewheels, the scanner and the Leslie, which turn whatever is played: there
is no voice to drop and no detail nobody hears. So Medium and Low play it
exactly as High does.

## Prior art and references

### The original instruments and their inventors

Laurens Hammond patented the tonewheel organ in 1934. John M. Hanert, at
Hammond, patented the scanner vibrato (an artificial transmission line read
by a rotating capacitive scanner) and the harmonic percussion. Don Leslie
patented the rotating-speaker cabinet.

* Hammond, L. (1934). "Electrical musical instrument." US 1,956,350.
  [Google Patents](https://patents.google.com/patent/US1956350A/en)
* Hanert, J. M. (1945). "Electrical musical apparatus." US 2,382,413.
  [Google Patents](https://patents.google.com/patent/US2382413A/en):
  vibrato from an artificial line of many sections, its phase scanned at
  about 6 Hz.
* Hanert, J. M. (1950). "Electrical musical apparatus." US 2,509,923.
  [Google Patents](https://patents.google.com/patent/US2509923A/en):
  a rotating capacitor plate scanning the taps of the line; vibrato and
  chorus.
* Hammond, L. & Hanert, J. M. (1951). "Vibrato apparatus." US 2,560,568.
  [Google Patents](https://patents.google.com/patent/US2560568A/en):
  the scanning rotor and line assembly.
* Hanert, J. M. (1960). "Electrical musical instrument with percussion
  apparatus." US 2,951,412 (filed 1954).
  [Google Patents](https://patents.google.com/patent/US2951412A/en):
  a percussion envelope applied to the second- or third-harmonic busbar.
* Leslie, D. J. (1949). "Rotatable tremulant sound producer." US 2,489,653.
  [Google Patents](https://patents.google.com/patent/US2489653A/en)
* Leslie, D. J. (1963). "Speaker system for adding tremolo." US 3,080,786.
  [Google Patents](https://patents.google.com/patent/US3080786A/en)

### Physics and engineering literature

* Millman, J. (1940). "A useful network theorem." *Proceedings of the IRE*
  28(9), 413–417.
  [doi:10.1109/JRPROC.1940.225885](https://doi.org/10.1109/JRPROC.1940.225885)
  (the busbar loading above).
* Henricksen, C. A. (1981). "Unearthing the mysteries of the Leslie
  cabinet." *Recording Engineer/Producer*, April 1981.
  [Online copy](http://www.theatreorgans.com/hammond/faq/mystery/mystery.html)
* Allen, J. B. & Berkley, D. A. (1979). "Image method for efficiently
  simulating small-room acoustics." *J. Acoust. Soc. Am.* 65(4), 943–950.
  [doi:10.1121/1.382599](https://doi.org/10.1121/1.382599) (image sources,
  as used for the cabinet's rear wall).
* Laakso, T. I., Välimäki, V., Karjalainen, M. & Laine, U. K. (1996).
  "Splitting the unit delay." *IEEE Signal Processing Magazine* 13(1),
  30–60. [doi:10.1109/79.482137](https://doi.org/10.1109/79.482137)
  (fractional delay lines, as used for the Doppler paths).
* Zissis, K. Tonewheel generator output and key tapering measurements of
  a B-3 and a C-3.
  [hammond-leslie.info](https://hammond-leslie.info/KonsTGandTaperingData/)
  (the wheel levels and resistance-wire gauges above).
* Hammond Organ Company. *Service Manual, Models B-3, C-3, A-100*: the
  generator's filter networks and the key contacts' tapering; the vibrato's
  line, dividers and scanner wiring, and the size of its swing (section 7,
  figure 9); the percussion's place after the vibrato and its fast setting's
  level.
  [B3World technical information](https://b3world.com/hammond-technical-information.html)
* Moro, G., McPherson, A. P. & Sandler, M. B. (2017). "Dynamic temporal
  behaviour of the keyboard action on the Hammond organ and its perceptual
  significance." *J. Acoust. Soc. Am.* 142(5), 2808–2822.
  [doi:10.1121/1.5003796](https://doi.org/10.1121/1.5003796) (the order and
  the travel of a C-3's nine contacts, and the speeds of its keys).
* Sampson, A. (2021). Rotor speeds and run-up times of a Leslie 122XB, posted
  to alt.music.hammond-organ, 3 February 2021 (the horn's and the drum's time
  constants above).
* [AO-28 preamplifier](https://www.dairiki.org/HammondWiki/AO28) (HammondWiki):
  the expression control's capacitive vane and its bass-heavy shut position.
* Werner, K. J. & Abel, J. S. (2016). "Modal processor effects inspired by
  Hammond tonewheel organs." *Applied Sciences* 6(7), 185.
  [doi:10.3390/app6070185](https://doi.org/10.3390/app6070185)

### Earlier models and syntheses

Academic:

* Smith, J., Serafin, S., Abel, J. & Berners, D. (2002). "Doppler
  simulation and the Leslie." *Proc. 5th Int. Conf. Digital Audio Effects
  (DAFx-02)*, Hamburg, 13–20.
  [DAFx archive](https://dafx.de/paper-archive/details/WPBALpaJ-PqTYEeC5oevig):
  the horn as a moving source through interpolating delay lines, with
  angle-dependent filters calibrated on a measured Leslie horn (modelled).
  Its figure 13 is the horn's pattern here.
* Kronland-Martinet, R. & Voinier, T. (2008). "Real-time perceptual
  simulation of moving sources: application to the Leslie cabinet and 3D
  sound immersion." *EURASIP J. Audio, Speech, and Music Processing* 2008,
  849696. [doi:10.1155/2008/849696](https://doi.org/10.1155/2008/849696):
  a perceptual moving-source model applied to the Leslie.
* Herrera, J., Hanson, C. & Abel, J. S. (2009). "Discrete time emulation of
  the Leslie speaker." *127th AES Convention*, New York, paper 7925.
  [CCRMA](https://ccrma.stanford.edu/papers/discrete-time-emulation-of-leslie-speaker):
  horn and drum as time-varying FIR filters interpolated from impulse
  responses measured over rotor angle, with first-order speed changes
  that have different time constants up and down (hybrid: measured
  responses).
* Pekonen, J., Pihlajamäki, T. & Välimäki, V. (2011). "Computationally
  efficient Hammond organ synthesis." *Proc. 14th Int. Conf. Digital Audio
  Effects (DAFx-11)*, Paris, 19–22.
  [DAFx archive](https://dafx.de/paper-archive/details/Va-Hsjj4g396c-1d8ofv2w):
  additive tonewheel synthesis with a key-click model, and a Leslie built
  from time-varying spectral delay filters (signal model).
* Werner, K. J., Dunkel, W. R. & Germain, F. G. (2016). "A computational
  model of the Hammond organ vibrato/chorus using wave digital filters."
  *Proc. 19th Int. Conf. Digital Audio Effects (DAFx-16)*, Brno, 271–278.
  [DAFx archive](https://dafx.de/paper-archive/details/nd_rFZKONvryB6uA-7xKrg):
  the scanner's LC ladder as a wave digital filter, with a simplified,
  physically informed scanner (circuit-modelled).

Software and instruments:

* [setBfree](https://setbfree.org/) (open source; Fredrik Kilander's
  Beatrix engine, packaged and extended by Robin Gareus and others): a DSP
  tonewheel organ emulator with a Leslie simulation, and a B-3 key-taper
  model of its own (none of its code or tables are used here).
* [VB3-II](https://www.genuinesoundware.com/?a=showproduct&b=44) (GSi,
  2023; first released as VB3 in 2006): a modelled 91-wheel tonewheel
  generator with virtual nine-contact keying and a rotary-speaker simulator.
* [EVB3](https://help.apple.com/logicpro/mac/9.1.6/en/logicpro/instruments/chapter_7_section_1.html)
  (Apple, Logic Pro): component-modelling synthesis of the tonewheel
  generator, with scanner vibrato, percussion and a rotor-cabinet emulation.
* [B-3 V](https://www.arturia.com/products/software-instruments/b-3-v/overview)
  (Arturia): a component model of the tonewheel organ with a rotary-speaker
  emulation.
* [Hammond B-3X](https://www.ikmultimedia.com/products/hammondb3x/)
  (IK Multimedia): a physically modelled B-3 and Leslie, licensed by Hammond.
* [Nord Organ 3](https://www.nordkeyboards.com/products/nord-organ-3/)
  (Nord Keyboards): a hardware B3 organ model with chorus/vibrato and a
  rotary-speaker emulation.
* [XK-5](https://hammondorganco.com/products/portables/xk-5) (Hammond):
  Hammond's own digital re-creation of the tonewheel generator, with a
  hybrid multi-contact keying system (three mechanical contacts per key,
  each triggering three virtual ones) and a digital Leslie.
* [Vintage Organs](https://www.native-instruments.com/en/products/komplete/keys/vintage-organs/)
  (Native Instruments): sampled organs with a real-time rotary-speaker and
  cabinet emulation (hybrid).
