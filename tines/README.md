# Tine Piano

A physically modelled Rhodes-style electric piano: steel tines, steel tone
bars, neoprene hammers, and electromagnetic pickups whose nonlinearity *is*
the sound. Play it at <https://forte.jthaler.net/tines/> (or locally — see the
[main README](../README.md)).

Keys: same rows as the piano (`Z…/`, `Q…]`); `←→` octave; `↑↓` velocity; hold
`Space` for sustain; MIDI notes, velocity and CC64 work after **Enable MIDI**. With **Press** on
(under Expression, off at first), a firm press (aftertouch, past half way) drives a sustainer on a held note's tine, a coil by its pickup: it
holds the note as loud as the press, however hard it was struck.
88 keys, A0–C8, as on the 88-key Mark I and Mark II (the Stage 73 has
E1–E7). The keys past E1–E7 carry on the same design: each tine's length
solved for its pitch and the striking line carried on, with the pickup gap
graded as at E1 or E7. As on the real instrument the top is quiet and short: C8
starts about 8 dB below E7 and is gone in half a second.

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Stage piano (default voicing) | a hammer, a thin steel tine and a pickup: nearly a pure tone when soft, a bark when hard |
| Bark: pickups close, voiced off-centre | the pickups moved close: it barks at a lighter touch |
| Eighties glass: hard tips, bright bells | hard hammer tips and a bright bell on every note: the sound of the 1980s |
| Suitcase stereo vibrato | on headphones: the sound swings from ear to ear |
| Centred tine: the octave trick | the tine lined up with its pickup: the note cancels and you hear its octave |
| No tone bar: a bare tine soon dies | the tine without the heavy bar tuned to match it: a note that dies within a second |
| Bell in tune: 4 and 16 times the note | the bell overtone tuned to exactly two octaves above the note |
| Frictionless steel: a chord for a minute | steel with a tenth of its losses: play a chord and wait |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The model

**Tine.** A steel cantilever (Euler–Bernoulli, 24 Hermite finite elements)
clamped in a block, with the tuning spring as a point mass. Its overtones
are not harmonic. A bare cantilever's are at 6.27, 17.5, 34.4 × f₁; the
spring lowers f₁ more than the overtones, so with the default spring (16 % of
the tine's mass, at 83 % of its length) the "bell" partial sits at 7.3 × f₁ and
the next at 20.3. Recordings of a 1977 Mark I ([jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d),
five loudnesses, measured for this page) have them at 7.15–7.41 (D3 to E5) and
20.4–20.7. The geometry is self-similar, so
f₁ ∝ 1/L². Each key's tine length is *solved* to hit its pitch: 17 cm for
E1, 2 cm for E7 (20 cm for A0, 1.65 cm for C8). The FEM matches the analytic cantilever to 1e-5.

The tine loses 0.25 + 2.8·10⁻⁸ ω² nepers a second. By that alone the bass's
bells would ring for 7 s, and the recorded ones die in about half a second, so the
bell has a further loss of 13/(1 + (f/1 kHz)⁴), fitted to them: its T60 is 0.55 s
at E2 (recorded 0.51), 1.2 s at C4 and 0.5 s at A4. What takes the bell's energy
in the bass is not known. The air drags on a wide swing, ½ρC_d·d·|v|v on each
metre of tine with C_d = 1.2: a loud low note falls 0.5 dB a second faster at first.

**Tone bar: an asymmetric tuning fork.** Tine, tone bar and mounting block
are coupled through the block's inertia, with participation factors
Γ = ∫ m φ dx. The bar weighs 25 times the tine (the patent asks for at least
10, and preferably 25), and turns stiffly on the thin neck beside its clamp, so
its Γ² is ¾ of its mass. The block weighs half as much as the bar and sits on
lossy rubber grommets. The coupled eigenproblem gives:

* an **antisymmetric fork mode** exactly on pitch, in which the shear forces of
  tine and bar cancel at the block. The block stays still, no energy leaks
  into the mount, and the note sustains: A4 T60 ≈ 15 s.
* a **symmetric mode** at 1.53 × f₁, in which bar and block swing against each
  other: a short clank in the attack (T60 0.5 s at E2, 0.1 s at A4). Recorded, it
  is at 1.4–1.6 × f₁ and lasts 0.1–0.4 s from G3 to E5. The block's mass sets it: with the bar
  M and everything M_all, f/f₁ = 1/√(1 − ¾M/M_all);
* a **mount mode** at 0.47 × f₁, the fork swaying on its grommets: a soft thump.

Remove the tone bar and the tine shakes its own mount: A4 is gone in 0.13 s, a
semitone sharp. In the preset "No tone bar" the block is a heavy one, ×100, which
keeps the pitch, and A4 lasts 0.65 s. This is the job the tone bar does. On the light
block its tuning is not critical: 40 ¢ off, A4 still lasts 15 s. On the heavy
block (the preset "Detuned tone bar") the same 40 ¢ halve it.

**Hammer.** A mass on a nonlinear, hysteretic tip, F = K[δ^p + α d(δ^p)/dt]₊,
p = 2, of 4.5 g in the bass to 4 g in the treble. Its stiffness K follows the
service manual's tips, neoprene of 30, 50, 70 and 90 durometer up the keyboard and
harder wrapped ones above, by Gent's formula for rubber. It is solved implicitly
against all modes. It strikes along the factory's *striking line*: the manual gives
2 1/4 inches (57 mm) from the clamp at the lowest tine and 1/8 inch (3 mm) at the
highest, and an exponential joins them here (16 mm at C4). Nearer the clamp every
mode shape goes like x², so the higher (bell) modes get relatively more energy:
strike there and the note is quieter, with more bell.

**Pickup.** The flux through the coil is modelled as the axial field of a pole
at distance w: Φ(Y) = (1 + (Y/w)²)^(−3/2), where Y is the tip's height relative
to the pole axis and w² = gap² + pole radius². The output is −dΦ/dt,
computed at 2× oversampling and then decimated.

The gap is 1.7 mm at C4, 3.2 mm at E1 (the widest the manual gives) and 0.8 mm at
E7, since the bass tines swing further: a hard E2 swings its tip 6 mm either way.

* Soft notes barely move along the curve: nearly a sine.
* Hard notes swing across the steep flank: the "bark". On A3 the 2nd
  harmonic goes from −31 dB to +7 dB re the fundamental between soft and hard.
* A hard bass note swings right through the bump, so its harmonics stand above
  its fundamental, which then *grows* as the swing dies. On a hard E2 harmonics 2–5 are
  14, 11, 9 and 10 dB above it, and on the recorded Mark I's loudest 15, 11, 14 and 14.
* A tine **centred** on the pole swings symmetrically over the top of the
  bump, so the fundamental cancels and you hear the octave. Technicians voice a
  Rhodes by moving the pickups (the *Vertical voicing* and *Gap* sliders).

The pickup sliders (gap, vertical voicing, pole radius, register voicing)
act live, even on a ringing note. The pickup moves to its new place over
about 40 ms, starting and stopping smoothly, and the change of flux through
the coil is heard as a soft thump rather than a click. The tine, tone-bar,
hammer and damping sliders rebuild the key's modes, so you hear them from
the next note.

**Half-pedalling.** With a MIDI pedal that sends where it stands (CC64, 0 to
127), the felts can rest part way, and a note dies away slowly under them
instead of stopping. One whose tine swings wide enough to reach the felt is
braked until it falls short of it, and then rings on, as Lehtonen, Askenfelt
and Välimäki measured on a grand piano's strings
([2009](https://doi.org/10.1121/1.3162438)). The first three tenths of the
pedal's travel are free; from there to seven tenths it takes up the weight
that presses the felts 0.5 mm into the tines, and then it lifts them clear.
The felt is a hammer's, F = K [δ³ + α d(δ³)/dt], so what it takes from a small
swing falls as the square of what is left of its compression, and once clear
it takes only from a swing wide enough to reach it: the damper's rate is
multiplied by (1/π) ∫ cos²θ (a sin θ − h)² dθ over the contact, h the felt's
face over the tine at rest and a the swing there, in units of those 0.5 mm.
The 0.5 mm and the shares of the travel are choices, and the felt's stiffness,
which would sharpen the tine a little while it touches, is left out. Space,
and a pedal that is only a switch, send the ends alone.

**Electrical and amp.** About 1 H of pickup coils against the cable
capacitance makes a resonant low-pass (≈5 kHz with 1 nF). After that come the
Suitcase-style stereo vibrato (an auto-pan), a soft-clipping power amp, a
speaker roll-off and a room. Their controls glide to a new setting over about
10 ms instead of jumping once per audio block, which would click.

The model and the engine are C++, run on this page as WebAssembly: the page
builds each key's modes with the WebAssembly model and sends them with the
note, and the views (slow motion, pickup transfer, the numbers and the mode
table behind the slow motion's ⓘ) call that model too. MIDI velocity is the
hammer's speed (0.25–5 m/s). The two eigen-solves per key are badly conditioned (the tine's finite-element
stiffnesses span about ten decades); they run on Eigen. Ten notes take
about 13 % of a core.

## What to listen for

`examples/tines/`, each isolating one effect:

1. **Stage piano**: seventh chords over a bass line, and a line climbing to
   B5, on the default voicing.
2. **One note from pp to ff**: A3 six times, the hammer from 0.3 to 5 m/s.
   Soft, it is nearly a sine. Hard, the tine swings across the pickup's steep
   flank and barks: the 2nd harmonic rises from −31 dB to +7 dB re the
   fundamental.
3. **Pickup voicing**: A3 with the pickup centred on the tine, then at the
   default +0.4 w and at +0.9 w. Centred, the fundamental cancels and you hear
   the octave; off centre the fundamental comes back.
4. **Tone bar matched, then removed**: A4 on the default voicing, then with no
   tone bar. With the bar, A4 sustains (T60 ≈ 15 s). Without it, the tine
   shakes its own mount and the sustain collapses to 0.65 s.
5. **Tone bar detuned by 40 ¢** on a heavy block: the same A4, which now sustains 7 s.
6. **Strike point**: E4, A4 and E5 struck on the factory's line (the default),
   then at 0.38 of its distance from the clamp. Nearer the clamp, the bell partial
   (7.3 × f₁) gets louder against the note.
7. **Suitcase stereo vibrato**: two seventh chords over a held F2, panned
   between the ears at 4.5 Hz. Listen in stereo.

Regenerate the demos with `node tools/render-tines.mjs`. Run the tests with
`node test/tines-tests.mjs`.

## Files

* `src/tines-instrument.js`: the descriptor (parameters, presets, range,
  output chain); `src/rhodes-params.js`: the parameters and presets.
* `src/tines-wasm.js`: the engine and the model, the C++ built as
  WebAssembly (`wasm/tines.wasm`, from `native/instruments/tines/`).
* `src/rhodes-main.js`: the page (audio, keys, MIDI, controls);
  `src/rhodes-viz.js`: the views; `src/tine.js`: the key range, note names
  and the tone bar's drawn shape.

## Simplifications

The tine moves in one plane. Real tines also whirl a little, and the tip
moves on an arc, slightly changing the gap. The pickup field is an analytic
stand-in, not a magnetostatic solution for the real pole piece. The tone
bar is a single mode, and nobody has measured its block and grommets: their mass,
stiffness and damping are set to put the fork's two lower notes where the recordings have
them. Those are of one instrument, with a treble boost and a low-mid scoop, which move
no frequency or decay but do change the harmonics' levels. The grommet's resonance is set per register as a
fraction of each note's frequency. The damper is a viscous felt at 60% of
the tine length, and the hammer has no escapement mechanics.

## Quality

High plays every mode of every voice, twice oversampled, as above. Medium
stops working out a mode once it has decayed 60 dB below the strongest one
in its voice (a fresh strike brings it back), ends a ringing note 60 dB below
its loudest, and lets 16 notes sound at once (40 at High): it sounds the
same. Low does the same with 10 notes, and plays the keys below the top two
octaves at the output rate instead of twice it, which changes a note's level
by a few tenths of a dB at most; in a long pedalled run the quietest notes
give way sooner.

## Prior art and references

### The original instrument and its inventor

Harold Rhodes patented the struck tine with its resonant inertia bar and
electromagnetic pickup, and then a series of refinements of this
"asymmetrical tuning fork", one of them with Clarence L. Fender.

* Rhodes, H. B. (1961). "Electrical musical instrument in the nature of a
  piano." US 2,972,922.
  [Google Patents](https://patents.google.com/patent/US2972922A/en): a
  small-diameter tine with a resonated inertia bar and an electromagnetic
  pickup.
* Rhodes, H. B. (1968). "Electric piano incorporating multicomponent tuning
  forks." US 3,418,417.
  [Google Patents](https://patents.google.com/patent/US3418417A/en)
* Fender, C. L. & Rhodes, H. B. (1972). "Tone generator with vibratory
  bars." US 3,644,656.
  [Google Patents](https://patents.google.com/patent/US3644656A/en): a
  light round tine and a heavy twisted inertia bar cantilevered from a
  common base.
* Rhodes, H. B. & Woodyard, S. J. (1983). "Tuning fork mounting assembly in
  electromechanical pianos." US 4,373,418.
  [Google Patents](https://patents.google.com/patent/US4373418A/en):
  a single-screw, elastomer-isolated fork mount to lengthen the sustain of
  the treble forks.

* *Rhodes Keyboard Instruments Service Manual* (1979). CBS Musical Instruments.
  [Fender Rhodes site](https://www.fenderrhodes.com/service/manual.html):
  the tine lengths, the striking line, the pickup's gap and the hammer tips' hardness.

### Physics and engineering literature

* Han, S. M., Benaroya, H. & Wei, T. (1999). "Dynamics of transversely
  vibrating beams using four engineering theories." *J. Sound Vib.*
  225(5), 935–988.
  [doi:10.1006/jsvi.1999.2257](https://doi.org/10.1006/jsvi.1999.2257)
  (the Euler–Bernoulli cantilever and its overtones).
* Hunt, K. H. & Crossley, F. R. E. (1975). "Coefficient of restitution
  interpreted as damping in vibroimpact." *J. Appl. Mech.* 42(2), 440–445.
  [doi:10.1115/1.3423596](https://doi.org/10.1115/1.3423596)
* Gent, A. N. (1958). "On the relation between indentation hardness and Young's
  modulus." *Rubber Chem. Technol.* 31(4), 896–906.
  [doi:10.5254/1.3542351](https://doi.org/10.5254/1.3542351)
* Stulov, A. (1995). "Hysteretic model of the grand piano hammer felt."
  *J. Acoust. Soc. Am.* 97(4), 2577–2585.
  [doi:10.1121/1.411912](https://doi.org/10.1121/1.411912)
* Horton, N. G. & Moore, T. R. (2009). "Modeling the magnetic pickup of an
  electric guitar." *Am. J. Phys.* 77(2), 144–150.
  [doi:10.1119/1.2990663](https://doi.org/10.1119/1.2990663)
* Shear, G. & Wright, M. (2011). "The electromagnetically sustained Rhodes
  piano." *Proc. NIME 2011*, Oslo, 14–17.
  [doi:10.5281/zenodo.1178161](https://doi.org/10.5281/zenodo.1178161)
* Muenster, M., Pfeifle, F., Weinrich, T. & Keil, M. (2014).
  "Nonlinearities and self-organization in the sound production of the
  Rhodes piano." *J. Acoust. Soc. Am.* 136(4), 2164 (abstract).
  [doi:10.1121/1.4899833](https://doi.org/10.1121/1.4899833)
* Pfeifle, F. & Münster, M. (2017). "Tone production of the Wurlitzer and
  Rhodes e-pianos." In A. Schneider (ed.), *Studies in Musical Acoustics
  and Psychoacoustics*, Springer, 75–107.
  [doi:10.1007/978-3-319-47292-8_3](https://doi.org/10.1007/978-3-319-47292-8_3):
  high-speed camera measurements and finite-difference models of both
  instruments.

### Earlier models and syntheses

Academic:

* Falaize, A. & Hélie, T. (2017). "Passive simulation of the nonlinear
  port-Hamiltonian modeling of a Rhodes Piano." *J. Sound Vib.* 390,
  289–309. [doi:10.1016/j.jsv.2016.11.008](https://doi.org/10.1016/j.jsv.2016.11.008):
  a nonlinear hammer, a modal Euler–Bernoulli tine and a nonlinear
  magnetic pickup, joined as one power-balanced port-Hamiltonian system
  with a passivity-preserving scheme (modelled).
* Pfeifle, F. (2017). "Real-time physical model of a Wurlitzer and Rhodes
  electric piano." *Proc. 20th Int. Conf. Digital Audio Effects (DAFx-17)*,
  Edinburgh, 17–24.
  [DAFx archive](https://dafx.de/paper-archive/details/W0D0fMDJBUxiacAi_398wg):
  finite-difference models of the vibrating parts and of the pickup, run
  on FPGA hardware and compared with measurements (modelled).
* Sønderbo, T. L. (2024). *Real-time physical model of the Rhodes Electric
  Piano.* Master's thesis, Aalborg University.
  [AAU](https://projekter.aau.dk/real-time-physical-model-of-the-rhodes-electric-piano-3db454c0.html):
  FDTD tine, hammer and damper with MPE control, and a non-physical pickup
  (modelled).

Software and instruments:

* [EVP88](https://help.apple.com/logicpro/mac/9.1.6/en/logicpro/instruments/chapter_9_section_1.html)
  (Apple, Logic Pro): component modelling of Rhodes, Wurlitzer and Hohner
  Electra pianos, including the tines, tone bars and reeds in their
  pickups' fields.
* [Lounge Lizard EP-5](https://www.applied-acoustics.com/lounge-lizard-ep-5/)
  (Applied Acoustics Systems): a physical-modelling engine with dedicated
  tine and reed models.
* [Pianoteq Electric Pianos](https://www.modartt.com/electric) (Modartt):
  physically modelled Vintage Tines MKI and MKII.
* [Stage-73 V](https://www.arturia.com/products/software-instruments/stage-73-v/overview)
  (Arturia): a physically modelled tine piano with pedal and amp models.
* [Magic Tines](https://www.genuinesoundware.com/?a=showproduct&b=64)
  (GSi): a tine piano combining sampling and modelling (hybrid).
