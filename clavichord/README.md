# Clavichord

A German clavichord of C. P. E. Bach's day: five octaves from FF to f³,
two brass and iron strings to every key, and, for a change of colour, the
double-fretted layout of older instruments, where neighbouring keys share
strings. Nothing is sampled. Press a key and the brass tangent on its far
end strikes the strings and stays on them: it is the end of the speaking
length, it holds the strings up, stretched, for as long as the finger holds
the key, and the listing cloth woven in by the hitchpins damps the rest.
So the finger never lets go of the note. Press harder and it goes sharp,
lighter and it goes a little flat; rock the finger and it sings with the
clavichord's own vibrato, the *Bebung*. Let the key go and the tangent drops
away, the whole string rings for an instant and the listing stops it. On a
fretted pair the higher tangent takes the strings from the lower one, and
when it lets go, the lower one is still there and speaks again.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/clavichord/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (61 keys, FF–f³; *Full range* opens A0–C8) |
| `←` `→` | octave |
| `↑` `↓` | velocity: how fast the tangent meets the strings |
| `Space` | hold: keys stay down while it is held (a clavichord has no dampers to lift) |
| MIDI | notes, velocity, **aftertouch** (polyphonic or channel: the finger presses harder), mod wheel (the Bebung's depth), hold pedal (CC64), MPE (pressure presses the note's key, slide gives it its own Bebung) |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Unfretted: two strings to every key | brass blades that strike the string and stay on it. A real one is some 20 dB softer than a harpsichord; here it is turned up |
| Bebung: the finger rocks the key | the finger rocks the key and the pitch rocks with it: a vibrato no piano or harpsichord has |
| Singing slow movement: long notes, wide bebung | long notes and a wide, slow vibrato: play a slow tune |
| Heavy touch: pressed sharp | heavy fingers: every note is pushed sharp |
| Fretted in ¼-comma meantone, at A = 415 Hz | neighbouring keys share a string: hold one, play the next, and the first is cut off |
| After Hass, Hamburg 1743: 4′ strings in the bass | extra strings an octave up in the bass, as on the big Hamburg clavichords |
| No listing: the afterlengths ring | the cloth that quiets the spare ends of the strings is gone: a halo that belongs to no key |
| Electric clavichord: a pickup on the bridge | a pickup on the bridge instead of a soundboard: an electric clavichord |

The Tour, in the header, plays through the physics step by step, and the rest
of these notes explains it.

## The physics

### 1. The strings and the scale

Each key has a *course* of two strings tuned in unison (three, with the
4′ strings in the bass). The scale is Pythagorean in the treble, the
speaking length L ∝ 1/f from 26 cm at c², and folded in the bass so that FF
gets 1.26 m instead of 2 m:

  L(m) = max(4 cm, L_c² · fold(L_c² 2^((72 − m)/12)) / fold(L_c²)),  fold(ℓ) = ℓ / (1 + (ℓ / 1.3 m)^2.5)^(1/2.5)

Brass wire up to B, 0.64 mm at FF to 0.38 mm; iron from c, 0.36 mm down to
0.28 mm at f³ (below FF, with *Full range*, the brass carries on thicker,
up to 0.8 mm). The gauges are those of two clavichords as measured: Thwaites
and Fletcher's (0.63 mm at C to 0.28 mm from f¹ up) and a copy of a Hubert
(Fletcher and Beebe: 0.64 mm at C, 0.335 mm at c¹, 0.285 mm at c³). Each string
runs from the bridge on the soundboard, past the
tangent, to a hitchpin: the stretch beyond the tangent, the *afterlength*,
grows from 12 cm in the bass to 28 cm in the treble. Each string is tuned
for its note with the key down (below, 4), from the stiff string's

  f_n = (n / 2L) √(T/μ) · √(1 + B n²),  B = π² E I / (T L²)

which gives 33 N at FF (100 MPa in the brass), 47 N at c¹ (540 MPa in the
iron) and 36 N at f³ (590 MPa).

**Wire** strings the treble in brass too, at the same lengths and gauges. Brass
is 8 % heavier than iron, so it is pulled that much tighter, 585 MPa at c¹ and
637 at f³. That is as hard as the brass of the Hubert copy would be pulled at
A = 440 (594 MPa at c¹, from its length and gauge), and near where such wire
breaks. It is half as stiff, so the same press raises the pitch less than half as
far (4 N at c¹: 4.6 cents, where iron gives 11.3; tested), and it loses half as
much in itself (below), so a note from c up rings about a tenth longer.

A string loses energy to the air and in the wire, σ = R_air/2μ + πfη, with
η = 1.2·10⁻⁴ in the brass and 2.5·10⁻⁴ in the iron. Jiolat et al. measured a
brass clavichord string 0.33 mm thick: a Q of 5000 to 6000 from 2 to 8 kHz with
the air's drag included, and so is this one's.

*Fretting* chooses between the unfretted (*bundfrei*) instrument, a course
for every key, and the double-fretted (*gebunden*) one, where C–C♯, E♭–E,
F–F♯, G–G♯ and B♭–B share a course and D and A have their own. On a shared
course the upper key's tangent stands a semitone nearer the bridge, at
L·f_lower/f_upper in the keyboard's own tuning.

### 2. The tangent strikes and stays

The tangent is a moving end of the speaking length. With X measured from
the bridge, and z the tangent's height above the strings' rest line,

  speaking length (0 < X < L):  y = z X/L + Σ qₙ sin(nπX/L)
  afterlength (s = X − L, 0 < s < a):  y = z (1 − s/a) + Σ pₘ sin(mπs/a)

The straight lines carry the tangent's static push; the partials are
everything else. Putting y into the wave equation, each partial is driven
by the tangent's acceleration:

  q̈ₙ + 2σₙ q̇ₙ + ωₙ² qₙ = 2(−1)ⁿ z̈ / (nπ),  p̈ₘ + 2σₘ ṗₘ + ωₘ² pₘ = −2 z̈ / (mπ)

So a stroke starts every partial at once, each ∝ 1/n, and a faster stroke
starts them all harder alike: louder, with hardly a change of tone, as
d'Alessandro and Jiolat et al. measured. The tangent is the key's and the finger's mass M
(*Key and finger*, 12 g; Jiolat et al. measured a key alone at 11.7 g),
pushed up by the finger's force F through the key's leverage r and pulled
down by the strings' slopes either side of it:

  M z̈ = F/r − R ż + Σ_strings T (−z/L − Σ(−1)ⁿ kₙ qₙ − z/a + Σ κₘ pₘ)

with r = 1.3 (the tangent goes 1.3 times as far as the finger, with that much
less force), R = 2.5 N·s/m for the finger's flesh and the key's cloth (both
Jiolat et al.'s), and the key bed stopping the travel at 4.5 mm. Velocity sets
the tangent's speed when it meets the strings, 12 cm/s to 1.2 m/s; an ordinary
note, velocity 0.6, is 48 cm/s. Thwaites and Fletcher give about 0.5 m/s for an
ordinary c¹, and d'Alessandro's four clavichords reached 1.2 to 1.4 m/s at the
loudest. After that the finger holds the key with the force *Finger pressure on
the key* sets (2 N, the weight of 204 g, by default), and the tangent settles
where the strings' pull balances it,

  F/r = Σ T z (1/L + 1/a)

about 1.1 mm up: Thwaites and Fletcher measured 1 to 2 mm, and d'Alessandro
calls 1 mm typical. Here a is how far behind the tangent the listing holds the
string (below, 5), not the whole way to the hitchpin.

### 3. Pressure tuning and the Bebung

Holding the strings up stretches them by Δl = z²(1/L + 1/a)/2. The whole wire
takes that up, bridge to hitchpin (l_w: it slides through the cloth), and its
tension rises to

  T = T₀ + (EA/l_w) Δl

Every partial's frequency follows T, sample by sample: pressing harder is
sharper by about ½ ΔT/T. From the default 2 N, a third newton raises c¹ by
5 ¢ and 5 N by 19 ¢; F, in the bass, bends half as much, FF and f³ twice.
The figures are those of clavichords as measured:

| | measured | here |
|---|---|---|
| 4.2 N on G♯4's key (Jiolat et al.) | the strings up about 3 mm, 0.8 N tighter, 17 ¢ | 2.3 mm, 22 ¢ |
| the tangent 1 mm up at A4 (d'Alessandro) | 1.3 Hz, 5 ¢ | 4 ¢ |
| a stroke of 1.14 m/s at A4 (d'Alessandro) | about 30 ¢ sharp for a moment | 33 ¢ |

So ordinary playing stays in tune: a touch a quarter harder or lighter moves
c¹ by 2 ¢. A stroke pushes the strings past where they settle, so each note
starts a little sharp, 8 ¢ at c¹ for an ordinary one and 19 ¢ for a loud one,
and is on its pitch within 30 ms. Aftertouch (polyphonic, channel or MPE pressure)
presses the key harder, up to 2.5 × the set pressure, and the key bed.

The *Bebung* is the finger rocking its pressure on a held key, F(1 + 0.9 b
sin 2πf_B t), b from the mod wheel, f_B the *Bebung rate*; it eases in over
the first quarter second. The pitch wavers with the pressure: with the wheel
half up by some 7 ¢ from lowest to highest at c¹, and all the way up by 14.

### 4. The tangent's give, and tuning for it

The tangent is not a rigid nut: the key and finger ride on the strings'
springs. For a small vibration about its rest, the speaking partials'
reaction on it, the afterlengths' and its own mass and damping balance when

  D(ω) = −ω² M + iωR + Σ [T(1/L + 1/a) − (2T/L) Σₙ ω²/Dₙ − (2T/a) Σₘ ω²/Dₘ] = 0,  Dₙ = ωₙ² − ω² + 2iσₙω

A partial sounds at the root of D near its own pole: above the rigid nut's
frequency where the key's mass rules, and the lower the partial the more.
Well above the tangent's own bounce on the strings (about 55 Hz; Jiolat et al.
saw some 40 Hz under a finger, with 29 g at the tangent) the
key and finger are simply a mass on the strings' end, and partial n is sharp
by

  Δω/ω = G / (2 M ωₙ²),  G = Σ 2T/L over the course

which falls as 1/n². So the fundamental moves most, by 10 ¢ at c¹ and 73 ¢
at C, and the partials above it far less: at C the 2nd by 17 ¢ and the 4th by
4 ¢. At FF the note is below the bounce, where the strings' spring rules and
not the mass: the fundamental goes 82 ¢ flat, and the partials above it sharp.

The tuner tunes the strings by ear, with the key down, and an ear takes a
note's pitch from the partials that sound. The model does the same. It
weighs each partial's shift by its share of the sound: the stroke gives
partial n 1/n² of the energy, and the soundboard answers a force on the
bridge with its response at the partial's frequency (the pressure at the
microphones, the board's resonances smoothed over two octaves), which falls
away as f⁴ below the board's lowest resonance at 218 Hz. Then it sets each
string's tension so that the weighted mean of the shifts is tuned out, with
the default key and finger at the default pressure (the first six
partials' shifts solved for, the rest following them as 1/n²; three passes,
since the shifts depend on the tension).

From c¹ up the fundamental carries the note, and sounds within 2 ¢ of its
pitch. Down the bass the board answers the fundamental less and less, and the
weight moves to the partials above it. At c the fundamental is left 15 ¢ sharp
and the 2nd partial, the loudest, is 2 ¢ flat. At C the fundamental is 62 ¢
sharp and far under the 3rd to 5th partials, which are within 3 ¢. At FF it is
84 ¢ flat and 80 dB under the 4th to 7th partials, which carry the note within
4 ¢ before their own stiffness (it sharpens the 5th by 3 ¢ and the 10th by 13
¢). Between, from f to a, the fundamental is 3 to 7 ¢ sharp and the 2nd
partial 5 to 6 ¢ flat. Below FF the bounce reaches the note itself and the
tangent takes most of the fundamental: there the notes are mostly their upper
partials.

### 5. The listing, and key up

The *listing* is a cloth woven between the strings near the hitchpins, 10 cm
wide at most. It starts three tenths of the way from the tangent to the hitchpin
(on Jiolat et al.'s instrument, 6 cm of 20) and does two things.

It holds the strings. A string on a bed of springs K (N/m for each metre) dies
away in it over λ = √(T/K), as T y″ = K y says, so it is as though it ended

  a = a_free + λ tanh(w/λ),  K = 2·10⁵ N/m² · listing

behind the tangent: 5 cm at FF, 8 at c¹ and 10 at f³. The tangent works against
that short stretch, which is what makes the touch firm. No measurement of K was found;
this one gives the 3 mm and 17 ¢ above, within a third.

And it damps them. Thwaites and Fletcher found that a string "woven with felt"
rings with a Q of about 30. The cloth takes the same share of a wave each time
the wave meets it, so a partial at f on a stretch of length ℓ_s of a string l
long to the cloth loses

  σ = listing · (πf/30) · l/ℓ_s

So it kills the afterlength's own pitches (c/2a, 1.2 to 1.7 kHz all over the
compass) and does not touch the speaking length. *Listing cloth* thins it
out: the strings are then held further back, up to the hitchpin, the
afterlengths ring at 600 to 900 Hz, a faint, fixed chord beside every note, as
on an instrument whose listing has worn, and the touch is softer.

When the key rises, the tangent drops at the release velocity's speed (1.5 to
15 cm/s), the strings pulling it as fast as the finger lets the key go. While
it is still on them the speaking length is still the note; once it is clear,
the shape of the whole string, bridge to cloth, becomes the open string's
partials, and the listing, now on every one of them, stops it, its upper
partials first: by 30 dB in some 0.2 s up to c¹ and 0.1 s above. That soft,
brief ring of the whole string is the clavichord's key-up.

### 6. Fretted pairs

When the upper key of a fretted pair goes down while the lower is held, its
tangent meets the strings nearer the bridge: the strings' shape is
projected onto the new speaking length and afterlength (∫ sin·sin and
∫ line·sin in closed form), and the upper note sounds; the lower tangent is
now in the afterlength, under the listing, silent. When the upper key lets
go, its tangent drops until the strings rest on the lower tangent again,
and hands them over: the lower note speaks again, softly, plucked by the
strings springing onto it. The upper of a pair always wins: C and C♯
cannot sound together.

### 7. The 4′ strings

*4′ strings in the bass* (the preset *After Hass, Hamburg 1743*) adds a third
string to each course up to e, an octave up, on its own bridge at half the
speaking length and struck by the same tangent, as on some of Hieronymus
Albrecht Hass's large clavichords.

It is tuned to its pair, a beatless octave: its fundamental where the
pair's second partial would be on a rigid nut. The tangent they share then
moves the two as one partial of the course (4, above, counts the 4′ in with
the pair at every even partial), and with three strings on it the give
there is half as much again or more. The stroke starts all three with the same
slope at the tangent; but the 4′'s fundamental is half a wave from there to
the bridge where the pair's second partial is a whole one, so the two reach
the bridge opposed, as they do at the pair's 6th and 10th partials, while
at the 4th, 8th and 12th the 4′'s even partials arrive with the pair's.
With the 4′s on, a bass note's 2nd partial is 10 to 15 dB weaker and its
4th and 8th 2 to 3 dB stronger: a brighter, leaner bass.

### 8. Bridge and soundboard

Each string pushes on the bridge with T y′(0) = T z/L + Σ (T kₙ + EI kₙ³) qₙ.
The bridge sits on a small, thin spruce soundboard, modelled as an orthotropic
plate 50 × 26 cm (1 kg/m², 12 times stiffer along the grain), simply
supported, with 48 modes from 220 Hz; three points along the bridge drive it,
two microphones hear its acceleration, and a residual path carries the force
above the modal band. Each mode loses energy in the wood and glue (a loss
factor of 3 %, a Q of 33: Thwaites and Fletcher give about 30 for dry timber)
and more to the sound it makes: its radiation resistance as a plate in a
baffle, sounding on one side since the case closes the other, less the short
circuit round the case. That is most of the lowest mode's loss, and its Q is
12, not 33, so its note stands out without leaping out: no note is more than 5
dB over its neighbours. On the instrument Thwaites and Fletcher measured, the
notes at the board's resonances rose up to 5 dB. The damped strings hardly
load the board: they found its peaks almost unchanged once it was strung. The
board takes each partial's energy at a rate from its admittance at the key's
bridge point, σ_B = Re Y(f) b²/(2ω²).

The two strings of a pair push on the same point of the bridge, so each works
against the motion the other gives it: a cross term 2√(σ_B σ_B′) between their
speeds. The tangent starts them together, and while they swing in step each
loses twice what it would alone; once their tuning has slipped them apart, the
bridge moves less and the note dies more slowly (Weinreich; Thwaites and
Fletcher found the same of the clavichord). c¹ falls 20 dB in 0.75 s, a in 0.2
s (it lies on the board's lowest mode), C in 1.7 s. *Soundboard* off plays the
bridge force directly, as a contact pickup would.

### 9. The engine

One voice per course, from a pool of 32 (20 sound at once at High; the
quietest released one, then the oldest, fades out in 10 ms). At a course's
first stroke its strings are designed from the parameters (closed forms and
the tuning for the tangent's give, under a millisecond), and its partials are two-pole
resonators whose coefficients follow the tension every sample: up to 96
speaking partials below 10 kHz, 8 afterlength partials
and, once the tangent has gone, 32 of the open string. The tangent is
integrated alongside them (semi-implicit Euler), each partial driven by its
second difference.

## What to listen for

`examples/clavichord/` (regenerate with `node tools/render-clavichord.mjs`):

1. **01-an-air-with-bebung-on-the-long-notes**: a short air in D minor
   written for the demo, with a quiet bass, the long notes sung with the
   finger's Bebung (each its own, as MPE's slide gives it).
2. **02-pressing-harder-bends-the-note-up**: one held G4 while aftertouch
   swells and fades: the pitch rises with the pressure and comes back.
3. **03-bebung-none-then-deeper-then-faster**: a held third with no
   Bebung, a moderate one, then a deeper, faster one.
4. **04-fretted-trill-then-unfretted**: a trill C5–C♯5 on a fretted pair,
   where the upper tangent stops the lower and the lower speaks again
   between strokes, then on an unfretted instrument, where C5 rings on
   under the trill.
5. **05-listing-on-then-thinned-out**: a phrase with the listing, then
   with it thinned to almost nothing: the afterlengths' fixed pitches ring
   along, and each release rings on.
6. **06-bass-without-then-with-4-foot-strings**: a bass line, then the
   same with the 4′ strings: brighter, leaner.

On the page, the **strings** view draws one string of the course from the
side, its heights hugely exaggerated: the tangent holding it up, the
finger's force on the key, the engine's own partials vibrating in slow
motion, the listing behind the tangent. The **pitch and pressure** view traces
the last five seconds of the finger's force and the note's pitch: watch the
Bebung and aftertouch move one with the other. The spectrum marks the
speaking length's partials, the 4′'s and, dimly, the afterlengths'; the
**course** card lists the wire, the tensions, the tangent's height and how
much it bends the note.

## Files

```
clavichord/index.html, style.css          page
clavichord/src/clavichord-params.js       parameters and presets (and the constants the page needs)
clavichord/src/clavichord-instrument.js   the descriptor: everything a host needs to play it
clavichord/src/clavichord-main.js         page wiring and views
clavichord/src/clavichord-wasm.js         the engine and model as WebAssembly (clavichord/wasm/clavichord.wasm), for the page and the tests
native/instruments/clavichord/            the physics in C++: model (scale, wire, tuning for the tangent's give, listing, soundboard), engine, the page's and tests' hooks
test/clavichord-tests.mjs                 node test/clavichord-tests.mjs (41 tests, ~20 s)
tools/render-clavichord.mjs               node tools/render-clavichord.mjs → examples/clavichord/
```

## Simplifications

* **Dimensions are plausible, not measured.** The c² scale, the fold in the
  bass, the brass–iron break, the afterlengths and the board are
  reasonable choices for a German instrument of the 1760s, not one
  instrument's drawings; the gauges follow two measured ones. Both of those
  are strung in brass throughout, which *Wire* gives; the iron the page opens
  with, twice as stiff, goes about twice as sharp for the same stretch.
* **The tangent never leaves the strings while the key is down.** It is a
  bilateral constraint: Jiolat et al. (2021) let it bounce, which a very
  hard stroke would do. The finger is a force with a damper (the force
  follows the pressure within 3 ms), not a hand with its own stiffness.
* **The key makes no noise.** The knock of the key on its bed and of the tangent
  leaving the strings goes into the case and the board of a real clavichord,
  and is a part of its sound; here only the strings sound.
* **One plane of vibration.** The strings move only up and down; their
  sideways swing, the tension modulation by the vibration itself (here a few
  thousandths of the static stretch) and the longitudinal modes are left
  out. The two strings of a pair share the bridge's motion; a 4′ does not share
  theirs.
* **The listing is a bed of springs with one Q**, not a woven cloth, and it
  holds a moving string where it holds a still one.
* **No sympathetic resonance** of the other courses, and no case or
  cavity: the soundboard is an equivalent rectangular plate, its wood's loss
  factor a single number, as the harpsichord's. On a real clavichord the air
  under the board, open through the mousehole, splits its lowest mode in two
  (140 and 330 Hz on Thwaites and Fletcher's).
* **The tuner's ear is a weighted mean.** Each partial's shift counts by
  the stroke's 1/n² and the board's smoothed response, not by a model of
  hearing; and it is the tangent's give that is tuned out, not the wire's
  own stiffness, which leaves a stiff string's upper partials sharp as on
  any strung instrument.
* **The 4′ pushes the board where its pair does.** Its bridge has no place
  of its own on the board, so where the two arrive opposed they cancel as
  far as their sizes allow; a bridge elsewhere on the board would let more
  of both through above the board's lowest resonances.
* **Below FF** (with *Full range*) the instrument goes on where no
  clavichord did: the tangent's give takes most of the fundamental, and the
  thick strings' stiffness leaves the partials that sound 15 to 45 ¢ sharp
  at A0.

## Quality

The Quality setting (in the top bar, for phones and older computers) keeps High as described
here. Medium sounds 14 courses at once (20) and gives each string 48 speaking partials, none above
6 kHz, 4 afterlength partials and 16 for the open string; Low 9 courses, 28 partials below 4 kHz,
2 and 8. A fading top partial is dropped once it is 10⁻⁴ (Medium) or 3·10⁻⁴ (Low) of the
loudest. A note keeps its pitch and its level; it loses some brightness at Low.

## Prior art and references

### The instrument

* Brauchli, B. (1998). *The Clavichord*. Cambridge University Press,
  Cambridge. The history, the makers (Hass's 4′ strings among them),
  fretting and the listing.
* Bach, C. P. E. (1753). *Versuch über die wahre Art das Clavier zu
  spielen*, Berlin. The Bebung, as its players were taught it.

### Physics

* Thwaites, S. & Fletcher, N. H. (1981). "Some notes on the clavichord."
  *J. Acoust. Soc. Am.* 69(5), 1476–1483.
  [PDF](https://www.phys.unsw.edu.au/music/people/publications/Thwaitesetal1981.pdf):
  the tangent's travel (about 3 mm to the strings, 1–2 mm more to deflect
  them), its admittance (mostly a mass), the losses (bridge, tangent, the
  felt beyond it), an instrument's gauges, its soundboard's admittance before
  and after stringing, and every note's level.
* d'Alessandro, C. (2010). "On the dynamics of the clavichord: from tangent
  motion to sound." *J. Acoust. Soc. Am.* 128(4), 2173–2181.
  [doi:10.1121/1.3478783](https://doi.org/10.1121/1.3478783): the
  tangent's motion and the sound it makes: its speeds, its height on the strings
  and what both do to the pitch and the tone.
* d'Alessandro, C. (2009). "The acoustics of tangent-string interaction in the
  clavichord compared to hammer-string interaction in the fortepiano."
  International Clavichord Symposium, Magnano.
  [PDF](https://groupeaa.lisn.upsaclay.fr/_media/membres:cda:magnano09-cda.pdf):
  the loudest strokes of four clavichords, and their keys' leverage.
* Jiolat, J.-T., d'Alessandro, C., Le Carrou, J.-L. & Antunes, J. (2021).
  "Toward a physical model of the clavichord." *J. Acoust. Soc. Am.*
  150(4), 2350.
  [doi:10.1121/10.0006438](https://doi.org/10.1121/10.0006438): tangent and
  key, string (Kirchhoff–Carrier), bridge and soundboard and damper as
  modal subsystems coupled by Udwadia–Kalaba, with intermittent contact,
  after a copy of a 1784 Hubert: key force sets the intonation, key
  velocity the level. Its measured key, leverage, listing, brass string's Q and
  pitch under a pressed key are used or checked here.
* Fletcher, N. H. & Beebe, C. (2010). "Harpsichord and Clavichord." Ch. 8 of
  T. D. Rossing (ed.), *The Science of String Instruments*, Springer, New York:
  a Hubert copy's gauges and lengths, and its level beside a harpsichord's.
* Weinreich, G. (1977). "Coupled piano strings." *J. Acoust. Soc. Am.* 62,
  1474–1484. [doi:10.1121/1.381677](https://doi.org/10.1121/1.381677): two
  strings on one bridge.
* Carrier, G. F. (1945). "On the non-linear vibration problem of the
  elastic string." *Q. Appl. Math.* 3(2), 157–165.
  [doi:10.1090/qam/12351](https://doi.org/10.1090/qam/12351): the
  stretched string's tension.
* Fletcher, N. H. & Rossing, T. D. (1998). *The Physics of Musical
  Instruments*, 2nd ed. Springer, New York. Stiff strings, plates.

### Earlier models and syntheses

* Välimäki, V., Laurson, M., Erkut, C. & Tolonen, T. (2000). "Model-based
  synthesis of the clavichord." *Proc. International Computer Music
  Conference*, Berlin, 50–53: a recorded a starts some 20 ¢ sharp and settles
  within a tenth of a second.
* Välimäki, V., Laurson, M. & Erkut, C. (2003). "Commuted waveguide
  synthesis of the clavichord." *Computer Music Journal* 27(1), 71–82.
  [doi:10.1162/01489260360613353](https://doi.org/10.1162/01489260360613353):
  waveguide strings excited by a recorded body response, with the key-up
  sound and pitch glides (modelled and sampled).
* Forte's own [Clavier](../clavier/README.md), a tangent that clamps a
  string against an anvil, and [Harpsichord](../harpsichord/README.md),
  whose soundboard this one shares.

This model differs from them in solving the tangent and the strings
together in real time: the pressure, the Bebung, the fretted handover and
the key-up all come from the same equations, with the tuning set for the
tangent's give.
