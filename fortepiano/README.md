# Fortepiano

A physically modelled Viennese fortepiano, after the pianos Anton Walter built
in Vienna for Mozart's generation: hammers of about a gram, wood covered in
leather, flicked up from below by a light action, two thin strings of brass or
iron to a note, and a soundboard of thin spruce. Every partial of every string
is integrated live, struck by a nonlinear, lossy leather hammer that is thrown
off the strings by their own reflections. The left knee lever slides a strip of
cloth between the hammers and the strings (the moderator), and the model
solves the blow through leather and cloth in series; the right knee lever
lifts the dampers.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/fortepiano/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (FF–g³, 63 keys; *Full range* opens A0–C8) |
| `←` `→` | octave |
| `↑` `↓` | velocity (hammer speed 0.2–4 m/s) |
| `Space` | the right knee lever (lifts the dampers) |
| MIDI | notes, velocity, sustain pedal (CC64) for the right knee lever, soft pedal (CC67) for the left, the moderator |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Viennese fortepiano, after Walter | the piano Mozart knew: light leather hammers, thin strings, a quick, clear speech |
| Moderator: through the cloth | a strip of cloth slides in front of the hammers: the same piano from the next room |
| After Cristofori, 1726: brass, tiny hammers | the first pianos: brass strings and tiny hammers, nearly a harpsichord |
| After Graf, 1830s: three strings, big hammers | a generation later: bigger hammers, more strings and a longer tone |
| Tangent piano: bare wood on the strings | bare wooden slips instead of leather hammers: bright and wiry |
| Pantalon: bare hammers, no dampers | hard bare hammers and no dampers at all: every note joins a cloud |
| Halo: hold the knee lever and strings answer | hold the pedal and strike one note hard: the other strings answer it |
| Struck at the middle (odd partials) | struck half way along: hollow, with only the odd partials |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

**The instrument.** Anton Walter (1752–1826) built pianos in Vienna from
about 1780; Mozart's own Walter, of about 1782, is in his
birthplace in Salzburg, its hand stops later converted to knee levers
([Wikipedia](https://en.wikipedia.org/wiki/Anton_Walter)). In the Viennese
action the leather-covered hammer pivots in a fork (the *Kapsel*) on the back
of the key; as the key goes down, the hammer's beak catches on the *Prelle* at
the back of the action, which flips the head up at the strings and then lets it
go (the escapement), and Walter's back check catches it as it falls (CBH;
Wikipedia). The model plays the compass and the
levers of Paul McNulty's copy of a Walter of about 1796 at the Australian
National University: FF–g³, the right knee lever raising the dampers, the left
putting cloth between the hammers and the strings
([ANU](https://music.cass.anu.edu.au/instruments/fortepiano/mcnulty-walter)).
The standard compass of Mozart's day was FF–f³ (Wikipedia). *Full range*
carries the same scale on to the 88 keys of a modern piano.

**Strings.** A stiff string pinned at both ends has

  ωₙ² = (T kₙ² + EI kₙ⁴)/μ,  kₙ = nπ/L,  so fₙ = n f₀ √(1 + Bn²)/√(1 + B),  B = π³Ed⁴/(64TL²)

(Fletcher 1964). Each key's tension is solved so that the stiff string's
fundamental lands on its tuning target: T = 4L²f₀²μ − EI k₁². The lengths follow
an Austrian piano of about 1790–95, attributed to Johann Schmidt of Salzburg:
c² 27.6 cm, its longest string (FF) 160.6 cm and its shortest (f³) 10.6 cm
([Metropolitan Museum](https://www.metmuseum.org/art/collection/search/505526)).
A Viennese piano by Ferdinand Hofmann, of about 1795 and with Walter's compass,
has c² at 28.2 cm, once about 28.8
([National Music Museum](https://emuseum.nmmusd.org/objects/9819/grand-piano)).
We found no measured string list of a Walter. From c¹ up the scale is
Pythagorean: each octave's string is half as long, so that every string stands
at the same stress 4ρ(Lf)², 0.65 GPa, four fifths of the iron's breaking stress.
Below c¹ the strings are foreshortened to fit the case (L ∝ f^−0.61): the
Pythagorean FF would be 3.3 m, and here it is 1.60 m, of brass, at little more
than a quarter of its breaking stress. The bass from FF to B is
brass (E = 105 GPa, ρ = 8500 kg/m³, taken to break at 0.6 GPa), the rest iron
(190 GPa, 7800 kg/m³, 0.8 GPa). Early piano wire was weak: the steel of a 1912 piano was
more than three times as strong as the iron of the first pianos
([Giordano, ASA 2011](https://acoustics.org/pressroom/httpdocs/161st/Giordano.html)),
and Cristofori's strings stood at about 60 N, a little over half their breaking
tension ([Giordano, ASA 2015](https://acoustics.org/4pmu5-evolution-of-the-piano-nicholas-giordano/)).
Two strings to a note, as on a fortepiano double-strung throughout (CBH);
*Strings per note* gives the treble three (from c² here), as on the ANU's
Walter copy. On these lengths brass throughout (*Wire*) would break from about middle
C up.
The whole compass pulls 1450 kgf (a double-strung fortepiano after Stein:
about 1500 kg, CBH). The gauges are a smooth design, not a measured string list:

| key | L (cm) | wire (mm) | T (N) | stress | B | partial 10 | hammer | contact at mf | bridge σ_b (s⁻¹) |
|---|---|---|---|---|---|---|---|---|---|
| FF | 160.2 | brass ⌀0.94 | 115 | 28 % | 1.3e-4 | +11 ¢ | 1.30 g | 4.60 ms, 2.0 N | 0.12 |
| F | 107.6 | brass ⌀0.71 | 119 | 50 % | 9.5e-5 | +8 ¢ | 1.18 g | 2.69 ms, 1.8 N | 0.44 |
| c | 84.2 | iron ⌀0.58 | 100 | 47 % | 1.5e-4 | +13 ¢ | 1.12 g | 2.56 ms, 1.5 N | 3.36 |
| c¹ | 55.2 | iron ⌀0.52 | 140 | 81 % | 1.6e-4 | +14 ¢ | 1.00 g | 1.69 ms, 2.1 N | 1.66 |
| c² | 27.6 | iron ⌀0.47 | 114 | 81 % | 5.3e-4 | +44 ¢ | 0.85 g | 1.19 ms, 2.4 N | 1.61 |
| c³ | 13.8 | iron ⌀0.43 | 92 | 81 % | 1.7e-3 |  | 0.69 g | 0.88 ms, 2.8 N | 2.56 |
| g³ | 9.2 | iron ⌀0.40 | 82 | 81 % | 3.4e-3 |  | 0.60 g | 0.71 ms, 3.2 N | 1.68 |

The strings are integrated as their modes, up to *Highest partial* (10 kHz),
each with its own losses σ = b₁ + b₃ω² (air and internal friction, higher for
brass). They vibrate in the vertical polarisation only (below).

**The leather hammer.** Early hammers had a layer of leather glued over a
wooden core and weighed about a gram or less; a modern piano's bass hammers
are more than ten times heavier (Giordano, ASA 2015). Here the hammer is
1.3 g at FF, 1.0 g at c¹ and 0.6 g at g³, and the leather pushes back as

  F = K [φ + α dφ/dt],  φ = δᵖ,  p = 3,  α = 40 μs,

the power law of a felt hammer's models (Chaigne & Askenfelt 1994) with a
hysteresis term, K = 3.4·10¹¹ N/m³ at c¹ and stiffer up the scale. We found no
measured force–compression curve for fortepiano leather, so K, p and α are
chosen. The
contact is solved implicitly with the strings each sample (Newton on the
compression). The hammer is lighter than the two strings it strikes (c¹'s
weigh 1.9 g together), so it does not stay on them long: the kinks it starts
come back from the nut, 0.4 ms later at c¹, and throw it off after a few round
trips (Hall 1986, the case of small hammer mass). The blow is short, and
*Leather hardness* matters less than a modern hammer's felt does: from soft
to worn leather the contact at c¹ goes from 1.9 to 1.6 ms. From about b¹ up the
hammer is the heavier, as the strings shorten faster than it lightens. MIDI
velocity sets
the hammer's speed, 0.2·20^v m/s. The action needs 70 ms to bring the hammer
back for another blow.

**The moderator.** On the left knee lever (here CC67, the soft pedal) a strip
of cloth slides between hammers and strings, and every hammer strikes through
it; on later Viennese pianos, such as Nannette Streicher's op. 961 of 1813, a
pedal moves it (Hoheisel & Huber). The cloth and the leather are two springs in
series: they carry the same force F, and their compressions add,

  δ = δ_leather(F) + δ_cloth(F),  F = K_c [(δ_c/h)^p_c + α_c d/dt (δ_c/h)^p_c],

with the cloth's thickness h (*Cloth thickness*, 1 mm), K_c = 15 N, p_c = 2.5
and α_c = 1 ms: a soft, lossy cloth (chosen, not measured). The engine solves
for F at each sample. The pair is softer than the leather alone and loses some
of the blow as heat, so the contact lasts longer (c¹ at mf: 1.69 ms bare,
2.08 ms through 1 mm, 2.54 through 2) and pushes more gently: c¹'s partials
above the seventh come out 10–16 dB weaker, and notes are about 3 LU quieter (6 LU
through 2 mm). The *Moderator* view shows the same blow bare and through the
cloth.

**Bridge and soundboard.** The strings end on a bridge on a soundboard of thin
spruce, here a rectangle 1.45 × 0.82 m with bending stiffness
D = 1.4·10⁹ h³ Pa·m³ and mass 600 h kg/m² for thickness h (the ribs smeared
in; *Soundboard thickness*, 4 mm). It is glued down all round, so its edges are
clamped: each mode has the shape of a clamped beam's along either side, and the
frequency Rayleigh's quotient gives that shape (Warburton 1954). At 4 mm its
first mode is at 37 Hz; on simple supports it would be at 19. Real boards with
their strings on are stiffer still: the first mode was measured at 62.5 Hz on a harpsichord (Ducceschi 2026) and at 62 Hz
on a concert grand (Wogram 1990). Higher up there is about one mode every 11 Hz
(Weyl: (S/2)√(ρh/D), less an edge term), and the model keeps the 360
modes below 4.1 kHz, each with loss factor η = 0.05, plus a statistical residual
above. The bridge's mean conductance is the infinite plate's, 1/(8√(Dρh))
(Cremer & Heckl) = 8.5·10⁻³ s/kg, ∝ h⁻², in series with the bridge's 20 g. A
string partial drains into the bridge at σ_b = G(T + EIk²)/L, at most ηω/4,
half its board mode's own rate, where it meets one (strong coupling, Gough
1981). A thin board is light and gives easily, so it takes the strings' energy
quickly: from C to c³ (at velocity 0.65) a note is 20 dB down after 0.9 s on 4 mm
and after 1.4 s on 7 mm, on average; notes near a mode of the board fall faster.
The keys drive the board at three points along a diagonal that misses its centre,
where only the odd–odd modes would move, and the nodal lines of the other low modes.

**Radiation.** Two microphones in the far field, both on one side of the board
at 35° from its normal and 45° apart in azimuth, hear each mode by the
Rayleigh integral of a baffled plate (the closed form of ∫ sin(qx) e^{iκx} dx;
Wallace 1972), less the short circuit round the board's edge (a length of
0.4 m).
On one side, the low modes reach both in phase, so the two channels add in
mono. The board's modes colour every note: from c to c² the note levels vary
by about 3.4 dB rms, and one or two notes in the treble fall 5 to 10 dB below their
neighbours, where their fundamental meets a weakly radiating stretch of the
response.

**Two strings, two decays.** A note's two strings are a little apart in pitch
(*Unison detune*, 1.5 ¢ spread, varying key to key). Struck together, they
swing together and push the bridge twice as hard as one: the prompt sound,
draining at 2σ_b. As they drift out of step, the part in which they oppose each
other hardly moves the bridge, and rings on as the aftersound (Weinreich
1977). A single string (*Strings per note*: one) decays once.

**Dampers and knee levers.** A damper is a cloth pad at 16 % of the string, 2 cm
wide. A pad of resistance R takes the share R/Z₀ of a wave that passes under it,
Z₀ = √(Tμ) the string's wave impedance, and so adds f₀R/Z₀ to the decay rate
(times 2⟨sin² kx⟩ under the pad, for each partial). From c¹ up every pad takes the
same share, so the rate rises with the pitch: 20 s⁻¹ at c¹ (*Dampers*), 40 at c²,
120 at g³. Below c¹ it stays at 20, as if the pads grew with the strings; Hofmann's
piano has wedge-shaped dampers up to b¹ and flat ones above. We found no
measurement of a fortepiano's dampers, so the 20 is chosen. A treble note stops
at once and a middle one in a fraction of a second, but a partial with a node
under the pad rings on a moment: half a second after the key comes up, on a note
held for a second, FF is down 23 dB and F 13, where c¹ is down 47 and c² 80.
The right knee lever (Space, CC64) lifts them all; then every string is free to
ring along with the sounding ones through the bridge (*Sympathetic resonance*:
each string's 16 lowest partials below 4 kHz, in its unison's in-phase motion).
*Full range* adds the strings beyond FF–g³, and those above g³ have no dampers.

**The lever part way.** With a MIDI pedal that sends where it stands (CC64, 0 to
127), the dampers can rest part way, and the notes die away slowly under them
instead of stopping while the other strings ring along less. A string that
swings wide enough to reach them is braked until it falls short of them, and
then rings on. The first three tenths of the pedal's travel are free; from there
to seven tenths it takes up the weight that presses the pads 0.5 mm into the
strings, and then it lifts them clear. The felt is a hammer's, F = K [δ³ + α
d(δ³)/dt], so what it takes from a small swing falls as the square of what is
left of its compression, and once clear it takes only from a swing wide enough
to reach it: the damper's rate is multiplied by (1/π) ∫ cos²θ (a sin θ − h)² dθ
over the contact, h the felt's face over the string at rest and a the swing
there, in units of those 0.5 mm. Lehtonen, Askenfelt and Välimäki measured three
such stages on a grand piano, a free decay, a braked one and a free one again
([2009](https://doi.org/10.1121/1.3162438)). The 0.5 mm and the shares of the
travel are choices, and the felt's stiffness, which would sharpen the string a
little while it touches, is left out. Space, and a pedal that is only a switch,
send the ends alone.

**Tension modulation and longitudinal modes.** A hard blow stretches a string,
so its tension and pitch rise and then glide back as it decays (Kirchhoff,
Carrier): at full velocity, averaged over its first tenth of a second, F's
fundamental is 5 ¢ sharp, c²'s 6 ¢ and c³'s 9 ¢. The rise is ΔT/T = EA·W/(2T²L) for
a string with energy W, so the short strings glide most. The stretching also pulls
on the bridge along the string and rings its longitudinal modes, at
√(E/ρ)/2L, some 17 to 25 times the pitch here (√(E/σ)): phantom partials
between the overtones of the bass, growing as the square of the blow (Bank &
Sujbert 2005).

**Tuning.** *Stretch tuning* sets each octave beatless, partial 2 of the lower
note on the fundamental of the upper. The thin strings are nearly harmonic, so
the stretch is small: FF −1.1 ¢, c¹ −0.3 ¢, g³ +3.5 ¢ from 12-TET at A = 440 Hz.
The ANU's Walter copy stands at A = 430 Hz; the Tuning group sets any pitch and
temperament.

## What to listen for

* **A quick, clear speech.** The light hammer leaves the strings within a
  couple of milliseconds, and the thin board takes the sound away fast: the
  note is all attack and early decay, a clear, speaking tone that fades within
  seconds in the treble.
* **The moderator.** Play a phrase and press the soft pedal (or the switch):
  quieter, darker, as if heard from the next room. The view shows the longer,
  gentler push through the cloth.
* **Brass and iron.** The lowest octave and a half is brass, at a quarter to a
  half of its breaking stress: a soft, dark bass. *String wire* changes it
  throughout.
* **Unisons.** A held note's sound falls quickly and then hangs on: the two
  strings' prompt sound and aftersound. *Strings per note*: one makes it a
  single decay.
* **The knee lever.** With the dampers up a chord rings on, and the other
  strings answer with a faint halo.

## Files

```
fortepiano/index.html, style.css                 page
fortepiano/src/fortepiano-params.js              parameters and presets
fortepiano/src/fortepiano-instrument.js          the descriptor: everything but the page
fortepiano/src/fortepiano-main.js                page wiring and views
fortepiano/src/fortepiano-tour.js                the guided tour
fortepiano/src/fortepiano-wasm.js, fortepiano/wasm/fortepiano.wasm   the engine and model, built from the C++
native/instruments/fortepiano/                   the physics in C++: model and engine (plugins and WebAssembly)
test/fortepiano-tests.mjs                        node test/fortepiano-tests.mjs
tools/render-fortepiano.mjs                      node tools/render-fortepiano.mjs → examples/fortepiano/
```

## Simplifications

* **One polarisation.** The strings vibrate vertically only. A real bridge
  turns some of a string's sideways motion into vertical motion, and the
  sideways polarisation's own slow decay adds to the aftersound; here the
  aftersound comes from the unisons alone, and a single string decays once.
* **Leather and cloth are chosen.** We found no measured force–compression
  curve for fortepiano leather or moderator cloth: K, p and α of both, and the
  cloth's thickness, are chosen to give contact times of a few milliseconds and
  a clearly veiled moderator.
* **The scale is a design.** The lengths are a smooth curve through three
  measured strings of another maker's piano of Walter's day; the gauges, the
  change from brass to iron at c and the wires' breaking stresses are chosen.
* **The soundboard is a stand-in.** A flat, isotropic rectangle with clamped
  edges and its ribs smeared into its stiffness, driven at three points,
  where a real Viennese board is a wing-shaped, ribbed and irregular plate
  driven along the whole bridge, and its first mode lies
  higher. The board is driven one way: it does not pull
  the strings' frequencies or act back on them, and different keys couple only
  through *Sympathetic resonance*. The microphones are in the far field, with
  no room (*Room* adds one).
* **No action noise.** The knock of the key, the Kapsel and the back check is
  not modelled, nor the hammer shank's flex; the hammer strikes all its strings
  equally.
* **Stretch tuning is octaves only**, as on the other pianos.

## Quality

The Quality setting (for phones and older computers) keeps High as described
here. Medium strikes each string with fewer partials, none above 6 kHz (but
always the first eight) and none from the 80th on, stops integrating a fading
top partial once it is 100 dB down (140 dB at High) and a dying voice a little
sooner, holds the oscillators under 2400 (the page's own budget, which follows
the measured load, still rules below that), and gives each sympathetic string
only its three lowest partials, and the longitudinal modes only the first two,
from 12 partials. Low stops at 4.5 kHz and the 56th partial, holds 1400
oscillators and turns the sympathetic strings and the longitudinal modes off.
A note keeps its pitch and level and nearly all its tone; with the dampers up
there is less of the halo of strings ringing along.

## Prior art and references

### The original instrument

* [Anton Walter](https://en.wikipedia.org/wiki/Anton_Walter), Wikipedia: his
  life, Mozart's Walter piano and its knee levers, the Viennese action and the
  back check, and the compass of Mozart's day.
* [McNulty (Walter)](https://music.cass.anu.edu.au/instruments/fortepiano/mcnulty-walter),
  ANU School of Music: Paul McNulty's copy of a Walter of about 1796, FF–g³,
  triple-strung treble, knee levers for the dampers and the moderator, A = 430 Hz.
* [Early piano I: Introducing the Fortepiano](https://www.hpschd.nu/tech/epf/fp.html),
  CBH Technical Library: the Viennese action (Kapsel, Prelle, back check), a
  double-strung fortepiano after Stein and its 1500 kg of string tension, the
  knee lever and the moderator.
* Hoheisel, I. & Huber, A. [*The Restoration of the Fortepiano by Nannette
  Streicher Opus 961, Vienna 1813 (SAM 844)*](https://www.khm.at/fileadmin/pdf_KHM/online-publikationen/2025/technologische_studien-band_14/KHM_Technologische-Studien_14_Kern_EN_Hoheisel_Huber.pdf).
  Kunsthistorisches Museum Wien, *Technologische Studien* 14: a later Viennese
  piano, FF–f⁴, brass bass and iron treble strings, the moderator's fabric strip.
* [Grand piano](https://www.metmuseum.org/art/collection/search/505526) attributed to
  Johann Schmidt, about 1790–95, The Metropolitan Museum of Art: a German action with
  escapement, FF–f³, double-strung, c² 27.6 cm, longest string 160.6 cm, shortest 10.6 cm.
* [Grand piano](https://emuseum.nmmusd.org/objects/9819/grand-piano) by Ferdinand
  Hofmann, Vienna, about 1795, National Music Museum: FF–g³, two strings to a note and
  three from c² up, c² 28.2 cm (once about 28.8), wedge-shaped dampers to b¹ and flat ones
  above, a knee lever to raise them.
* Giordano, N. [*Evolution of music wire and its impact on the development
  of the piano*](https://acoustics.org/pressroom/httpdocs/161st/Giordano.html)
  (3aMU6, 161st ASA meeting, Seattle, 2011), and [*Evolution of the
  piano*](https://acoustics.org/4pmu5-evolution-of-the-piano-nicholas-giordano/)
  (4pMU5, 2015), ASA lay-language papers: the strength of early wire,
  Cristofori's tensions, and hammers of about a gram, leather over wood.
* Giordano, N. (2016). "The invention and evolution of the piano." [*Acoustics
  Today* 12(1)](https://acousticstoday.org/issues/2016AT/2016Spring/files/basic-html/page14.html),
  Spring 2016.

### The physics

The string, hammer and coupled-string literature is listed under the
[Ribbon Piano](../piano/README.md#prior-art-and-references) and the
[Electric Grand](../grand/README.md#prior-art-and-references), whose engine
this one grew from. The papers this page draws on directly:

* Fletcher, H. (1964). "Normal vibration frequencies of a stiff piano
  string." *J. Acoust. Soc. Am.* 36, 203–209.
  [doi:10.1121/1.1918933](https://doi.org/10.1121/1.1918933)
* Hall, D. E. (1986). "Piano string excitation in the case of a small hammer
  mass." *J. Acoust. Soc. Am.* 79, 141–147.
* Chaigne, A. & Askenfelt, A. (1994). "Numerical simulations of piano
  strings. I. A physical model for a struck string using finite difference
  methods." *J. Acoust. Soc. Am.* 95, 1112–1118.
  [doi:10.1121/1.408459](https://doi.org/10.1121/1.408459)
* Lehtonen, H.-M., Askenfelt, A. & Välimäki, V. (2009). "Analysis of the
  part-pedaling effect in the piano." *J. Acoust. Soc. Am.* 126(2), EL49–EL54.
  [doi:10.1121/1.3162438](https://doi.org/10.1121/1.3162438): what a string
  does under a grand piano's dampers part way.
* Weinreich, G. (1977). "Coupled piano strings." *J. Acoust. Soc. Am.* 62,
  1474–1484. [doi:10.1121/1.381677](https://doi.org/10.1121/1.381677)
* Gough, C. E. (1981). "The theory of string resonances on musical
  instruments." *Acustica* 49, 124–141.
* Wallace, C. E. (1972). "Radiation resistance of a rectangular panel."
  *J. Acoust. Soc. Am.* 51, 946–952.
  [doi:10.1121/1.1912943](https://doi.org/10.1121/1.1912943)
* Warburton, G. B. (1954). "The vibration of rectangular plates." *Proc. Inst.
  Mech. Eng.* 168, 371–384.
  [doi:10.1243/PIME_PROC_1954_168_040_02](https://doi.org/10.1243/PIME_PROC_1954_168_040_02).
  The modes of a plate from the shapes of beams.
* Ducceschi, M. (2026). [*A modal model of the 1547 Alessandro Trasuntino
  harpsichord: measurement, numerical design and validation*](https://arxiv.org/abs/2612.14918).
  arXiv:2612.14918: a strung soundboard's first mode at 62.5 Hz.
* Wogram, K. (1990). [*The strings and the soundboard*](https://www.speech.kth.se/music/5_lectures/wogram/modal.html),
  in A. Askenfelt (ed.), *Five Lectures on the Acoustics of the Piano*, KTH, Stockholm:
  a concert grand's modes with its strings and plate on, the first at 62 Hz.
* Cremer, L., Heckl, M. & Petersson, B. A. T. (2005). *Structure-Borne
  Sound*, 3rd ed. Springer.
  [doi:10.1007/b137728](https://doi.org/10.1007/b137728). The
  infinite-plate mobility.
* Kirchhoff, G. (1883). *Vorlesungen über Mechanik*. Teubner, Leipzig, and
  Carrier, G. F. (1945). "On the non-linear vibration problem of the
  elastic string." *Q. Appl. Math.* 3(2), 157–165.
  [doi:10.1090/qam/12351](https://doi.org/10.1090/qam/12351). Tension
  modulation.
* Bank, B. & Sujbert, L. (2005). "Generation of longitudinal vibrations in
  piano strings: From physics to sound synthesis." *J. Acoust. Soc. Am.*
  117, 2268–2278. [doi:10.1121/1.1868212](https://doi.org/10.1121/1.1868212)

### Earlier models of the fortepiano

* [Walter pianoforte for Pianoteq](https://www.kvraudio.com/news/modartt_releases_walter_pianoforte_add_on_for_pianoteq_10904)
  (Modartt, 2009): a physically modelled copy of a Walter of about 1790,
  Paul Badura-Skoda's.
