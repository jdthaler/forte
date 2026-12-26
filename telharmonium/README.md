# Telharmonium

Thaddeus Cahill's Telharmonium, the electric music plant that played from
Telharmonic Hall on Broadway in 1906–1908. Every note was made by an
alternator: a toothed steel rotor turning past a coil on one of the
pitch-shafts, twelve in Cahill's design (eight were built), each geared to
one motor and carrying a pitch class's alternators. A key's relay switched
its own alternator and the ones with two, three … eight times its teeth
onto its manual's harmonic buses, where stops of induction coils mixed
them, and the music went out down telephone lines to receivers with paper
horns in hotels, restaurants and homes. Here every alternator is a sine
locked to its shaft's angle, every winding a circuit of its own time
constant, every bus a load the notes on it share, the line the exact
telegrapher's line and the receiver a magnet pulling an iron diaphragm. You
can hear what a sample cannot give you: notes that share alternators adding
in phase; a chord that robs its own notes; the thump of each relay's closing;
a struggling motor sagging flat under a big chord, the whole machine with it,
and coming back; the tone of the line changing with the distance; the
receiver's magnet growling on loud bass.

Part of [Forte](../README.md). Play it at
<https://forte.jthaler.net/telharmonium/> (or locally — see the [main
README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (88 keys, A0–C8); a note sounds while its key is held |
| `←` `→` | octave |
| `↑` `↓` | velocity |
| `Space` | hold the keys that are down (the relays stay closed) |
| MIDI | notes and velocity (as far as the key touch lets it); aftertouch presses a key further in; **pitch bend turns the motor's field rheostat** (±2 semitones, through the flywheel); **mod wheel opens the swell** from where it rests; **CC11 = the swell pedal**; sustain pedal = hold |
| MPE | every alternator turns with the motor, so no note bends alone; a note's pressure presses its own key |

**Playing.** Keys from the *Melody manual from* key up play Manual II, the
melody, with its own stops, line and receivers (to the right); the keys
below play Manual I, the accompaniment (to the left). In New York the two
went out on separate lines, which let each be balanced on its own.

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets
menu opens on them too.

| Preset | What to hear |
|---|---|
| Telharmonic Hall, 1906: flute and oboe | the machine that sent concerts down telephone lines in 1906: flute on one manual, oboe on the other |
| Clarinet: the odd harmonics | only the odd harmonics drawn: a clarinet built from pure tones |
| The first machine, 1901: play in F or B♭ | the first, smaller machine, played here on eight shafts, as the next one had: C♯, F♯, G♯ and B are borrowed and sound 14 ¢ flat, and the scales of F and B♭ major use none of them |
| Tempered thirds on the same stops: they beat | hold a major third in the piano's tuning: it beats |
| Pierce's just thirds and sevenths: no beats | the same stops with a pure third taken from another shaft: it stands still |
| At the Café Martin: 2 km of cable down Broadway | the same music after two kilometres of cable under Broadway |
| Robbing: soft stops, many notes | hold one note and add more: each one takes power from the rest |
| No ground tone: the ear supplies it (Hope-Jones) | the lowest tone left out, and you hear it all the same: your ear supplies it |

The Tour, in the header, plays through the physics step by step, and the rest
of these notes explains it.

## The pitch-shafts and the alternators

An inductor alternator with T teeth on a shaft turning at Ω revolutions a
second makes T·Ω hertz. Cahill put each pitch class on its own shaft and geared
the shafts to one another in equal temperament. His patent gives the gears (US
1,213,803, its Case A): 89 teeth drive 84 for a semitone, the wheels that meet
one driving gear have 88 and 74 for a minor third, and the two driving gears
128 and 181 for a tritone. Those put all twelve notes within 0.21 ¢ of equal
temperament; the shafts here have the keyboard's tuning exactly. Along a shaft
the teeth go up as the harmonics do. The 1906 C-shaft's C3 alternator had 4
teeth (129.33 Hz at A = 435), its octave 8, its twelfth 12, and so on
(Weidenaar 1995, Table 4): key k's own alternator has 4·2^octave teeth, and its
n-th harmonic is the alternator with n times those teeth **on the same shaft**.
Two keys that use the same alternator (C4's octave and C5's ground tone) get
the same wave, in phase, because it is one machine. Each alternator here is a
phasor locked to its shaft's angle, with a fixed offset of its own (where its
rotor was keyed to the shaft).

The rotor's teeth were milled to make the flux nearly a sine; *Rotor-tooth
error* leaves a little of its third harmonic, a twelfth over every alternator:
at 2 %, 29 dB under a C5 but only 13 dB under a C2, whose twelfth the receiver
answers far better than the note itself. *Highest harmonic alternator* is the
fastest one a shaft carries: the 1906 machine reached about 4 kHz (McAllister,
in Weidenaar), so high notes have fewer harmonics and the top octave is bare
(every key keeps its own alternator).

**Eight shafts.** Only C, D, E♭, E, F, G, A and B♭ were built. The keys of the
missing four played the alternators on A, D, E and G's shafts that make
their just major thirds (their fifth harmonics), so C♯, F♯, G♯ and B sound
13.7 ¢ flat of equal temperament (`shafts` = eight). The scales of F and
B♭ major use none of those four.

**Pierce's intonation.** Each shaft also carries its notes' 5th and 7th
harmonics: a just major third and a just minor seventh above. Edwin Hall
Pierce, who played the instrument, described keybanks wired to these so a
player could take thirds and sevenths just (Pierce 1924). Here, with
*Pierce*, a key a major third or a minor seventh above a key already held
sounds from that key's shaft, 5 : 4 or 7 : 4 (13.7 ¢ and 31.2 ¢ flatter than
tempered), in any octave above it; a key struck up to 40 ms before its root
(a chord's keys arrive one after another) moves to it. Fifths stay tempered.

**The motor.** All the shafts were geared to one large motor, which slowed
under the alternators' load: Weidenaar describes the instrument "suddenly
drifting down in pitch" and the player reaching for the master tuning
rheostat. Here the shafts' speed, in cents, glides towards −droop × load with
the flywheel's time constant, where the load counts each winding's current
on its bus in units of a full note's (1 = ten notes with every stop full
out, if they did not rob one another; robbed, they come to 0.43). At the
defaults ten notes sag by 0.4 ¢, which nobody hears; in the preset *A
struggling motor*, by 25 ¢. Pitch bend turns the field rheostat: the whole
machine follows it, as slowly.

## The windings, the relays and the buses

An inductor alternator's EMF is iω times its flux; through its winding's
resistance R and inductance L the current is

    y = Φ · iωτ / (1 + iωτ) / τ,   τ = L/R

flat above 1/(2πτ), so every alternator gives the same current for the same
flux. Cahill voiced the machine with rheostats on the alternators' field
coils, setting each alternator's output "to compensate for the tendency of
receiver diaphragms to produce some tones at different volumes" (Weidenaar).
*Field voicing* does that against the 1906 receiver's response and a
1.8 m horn's mouth: (Q·√(1 + 1/(ka)²) / |H_receiver(f)|)^v, at most 60 (35 dB).

**The switch.** A sine switched into such a circuit at any instant leaves an
offset that decays as e^{−t/τ}, as large as the steady current would be at
that instant: the "little explosive puffs" that began every note. A relay's
knife blades take a few milliseconds (*Relay contacts*) to slide home, and
while they do the winding's circuit follows them: their conductance κ
(0 apart, 1 home) puts R/κ in the circuit. The winding shares its bus with
the others (below), so its current i, with I the bus's and ρ_ℓ the bus's load
ratio, follows

    τ i' + i/κ + ρ_ℓ (I + τ I') = e/R,   or, with y = i + ρ_ℓ I,
    τκ y' + y = κ e/R + (1 − κ) ρ_ℓ I,

solved exactly at each sample with κ held across it, for all the windings
moving on the bus at once. Parting is the same in reverse. So a note joins and
leaves its bus without a step in the current the others carry. With *instant*
contacts the switch is ideal and the edge rings the diaphragms, "the rap of a
metal mallet"; the note's current then stops dead when it lets go.

**Robbing.** Every key's n-th harmonic flows through bus n of its manual: a
transformer coil, with the stop (a rheostat of induction coils, 3 dB a step,
0 the bus open) in series. N windings of impedance Z_s in parallel on one
load Z_L each carry

    I = e / (Z_s + N Z_L),

so each note added takes current from the others; a soft stop adds to the
load, so it robs more. With ρ the coil's own ratio Z_L/Z_s (*Bus load*) and a
stop set so a note alone gets its level ℓ of a full stop's current, the bus's
ratio is ρ_ℓ = (1 + ρ)/ℓ − 1 and each of N notes gets (1 + ρ)/(1 + Nρ_ℓ). A
winding switched in starts at y = ρ_ℓ I, where the bus's flux puts it before
it carries any current, so the bus's current stays continuous.

**Touch.** The 1906 relays switched at full strength (touch 0). The third
Telharmonium (1911) added an induction coil to each key's circuit for touch;
*Key touch* lets the velocity set the level that far, and aftertouch presses
the key in to full.

## The swell, the line and the receiver

Each manual's buses are mixed through the output transformers (a 16 Hz
high-pass) and the swell, a brush on a foot pedal cutting 48 induction coils
in or out. Then each goes out on its own line.

**The line** is the telegrapher's line with R, L and C a kilometre (G = 0),
between the transformer's 600 Ω and the receivers' 600 Ω, solved exactly:

    H(f) = (R_s + R_r) / ((R_s + R_r) cosh γℓ + (Z₀ + R_s R_r / Z₀) sinh γℓ),
    γ = √(zy), Z₀ = √(z/y), z = R + iωL, y = iωC.

A city cable (#19 gauge, paper insulated: 54.7 Ω, 0.62 mH and 33.6 nF a
kilometre) is mostly R and C and loses the highs with distance: 3 kHz arrives
0.6 dB weaker beside 300 Hz after 2 km, 8.5 dB after 12 and 17.6 after 25. Its
R and C are the Bell System's "standard cable", 88 Ω and 0.054 µF a loop mile,
"representative of the type of telephone cable then generally used in this
country" (Martin 1924); what Cahill's own lines were is not known here. Open
wire on poles (104-mil copper a foot apart: 2.6 Ω, 2.2 mH, 5.3 nF) carries them
almost as well as the lows, at nearly the speed of light. The output
transformer's tap makes up the loss at 300 Hz but lifts no frequency more than
6 dB over what it would get with no line, so a short line sounds much as the
hall does and a long city cable fades the music away. The engine plays the line
as its impulse response, sampled from H (16384 points, the top fifth of the
band tapered off), through a convolver.

**The receiver** is a telephone receiver: a soft-iron diaphragm pulled by a
permanent magnet and the line's current through its coil. The pull goes as
the square of the total flux, so the force is u + u²/(2m) with m the magnet's
flux as the current that would match it (*Receiver magnet*): the music adds
its own square, sum and difference tones that grow with it, the "growling"
of loud bass chords Weidenaar reports. Harmonics without their ground tone
make one this way too, but a trace: 35 dB under the strongest harmonic for C2
in the preset *No ground tone*, and 55 dB or more at the default magnet. The
phantom low note Robert Hope-Jones heard is the ear's own work, which hears
the pitch the harmonics belong to. The diaphragm's first mode is a clamped
circular plate's (Leissa 1969):

    f₀₁ = λ²/(2πa²) · √(D/ρh),   D = E h³ / (12 (1 − ν²)),   λ² = 10.2158.

Cahill's was 1/100 inch thick; a 5 cm disc of soft iron (E 200 GPa, ρ 7870, ν
0.29) rings at 1005 Hz. Arthur T. Cahill's (1911) had ten times the area and
three times the thickness, so 0.3 of that: 301 Hz. The diaphragm is a resonator
of Q 4 when its horn loads it (an estimate) and of Q 23 with no horn, as
measured on a Bell receiver whose diaphragm rang at 904 Hz (0.93 g, 230
dyn·s/cm and 3·10⁷ dyn/cm: Fletcher 1926, eq. 6′), so a bare receiver takes 50
ms to die away (60 dB) after a note, not 9. It is discretised exactly
(zero-order hold, by the matrix exponential).

**The horn** is a paper cone five or six feet long (*Horn length*): a
waveguide with a delay L/c each way, the throat's reflection −0.8 and the
mouth's −1/(1 + iω/ω_m) with ω_m = c/(0.17 L), so it resonates near every
multiple of c/2L, like a pipe open at both ends, and lets the highs out of
its mouth. No horn is the bare receiver, which radiates the diaphragm's
acceleration. Manual I's receivers stand to the left, Manual II's to the
right.

## What to listen for

The demos in `examples/telharmonium/`:

1. **A tune in Telharmonic Hall**: a melody on Manual II over chords on
   Manual I, at the defaults.
2. **The stops drawn one by one**: a held C4, its harmonics added a second
   apart.
3. **Tempered, then Pierce's just**: a dominant seventh, then the same
   chord with its third and seventh from the C's shaft; the beating stops.
4. **Robbing**: a held G4 grows quieter as each note joins it on its buses.
5. **Down the line**: one phrase in the hall, 2 km down Broadway, 25 km of
   city cable, 160 km of open wire.
6. **The motor sags**: a big chord on a struggling motor; the held C5 goes
   flat with it and comes back.
7. **A bass with no ground tone**: the ear supplies it, and the receivers'
   magnets growl.
8. **The relays' thumps**: short notes with a long L/R.

On the page, *Pitch-shafts* draws the alternators in use on their shafts
and the motor's speed; *Harmonic buses* each note's share of every bus now
against what it would get alone; *Line and receiver* the line's response and
the receiver and horn's, under the focused key's harmonics; *Key and shaft*
the focused key's alternator, harmonics and manual.

## Files

```
telharmonium/index.html, style.css                  page
telharmonium/src/telharmonium-params.js             parameters and presets
telharmonium/src/telharmonium-instrument.js         the descriptor: everything but the page
telharmonium/src/telharmonium-main.js               page wiring and views
telharmonium/src/telharmonium-wasm.js, telharmonium/wasm/telharmonium.wasm   the engine and model, built from the C++
native/instruments/telharmonium/                    the physics in C++: model and engine (plugins and WebAssembly)
test/telharmonium-tests.mjs                         node test/telharmonium-tests.mjs
tools/render-telharmonium.mjs                       node tools/render-telharmonium.mjs → examples/telharmonium/
```

## Simplifications

* **The alternators are ideal sources.** Their EMF is their flux times iω,
  with no armature reaction, no saturation of their fields and no losses in
  the iron; Cahill's largest gave 15 to 19 horsepower. Each alternator's
  phase on its shaft is fixed but arbitrary (a hash of its shaft and teeth).
* **One time constant** for every winding and bus coil. The real windings
  differed from alternator to alternator, and the transformers were not
  ideal.
* **The buses are resistive dividers.** Robbing is computed with real
  impedances in the ratio the stop sets; in the machine Z_L and Z_s were
  complex and the robbing changed the timbre a little as well as the level.
* **The motor** is one first-order lag on the speed, with a load from the
  windings' currents. The 1906 machine's motor and the gears that coupled the
  shafts had backlash and hunting, not modelled.
* **Eight harmonics a key.** Cahill's buses and stops went further on some
  manuals, and the keybanks' exact wiring (and which alternators the
  lowest keys borrowed to reach 40 Hz) is not known in full; the
  four-teeth-an-octave scheme of the C-shaft is applied to all twelve.
* **Pierce's mode is a reading**, not the keyboard: Pierce describes extra
  keybanks for just thirds; here the choice is made from the chord held.
* **The line** is uniform, with no loading coils, crosstalk or the
  exchanges' switching, and the same for both manuals. The receivers are one
  per manual, of one mode each, and the horns are lossless waveguides apart
  from the throat. Any horn, however short, loads the diaphragm alike.
* **The swell** is a smooth gain; the real one stepped through its 48
  coils.

## Quality

At Medium at most 16 keys sound at once and at Low 10 (High: 32); past that
the oldest held key's relay opens. Low also leaves out the rotor-tooth
error (the alternators are pure sines), which saves the twelfth's
oscillator on every winding.

## Prior art and references

### The instrument

* Cahill, T. [US 580,035](https://patents.google.com/patent/US580035A/en),
  "Art of and apparatus for generating and distributing music
  electrically" (filed 1896, granted 1897): the alternators, the harmonic
  buses and the telephone lines. Later patents, among them US 1,213,804 and
  US 1,295,691, describe the later machines (Weidenaar).
* Cahill, T. [US 1,213,803](https://patents.google.com/patent/US1213803A/en),
  of the same title (filed 1904, from an application of 1901; granted 1917): the
  gears between the pitch-shafts.
* Weidenaar, R. (1995). *Magic Music from the Telharmonium*. Metuchen, NJ:
  Scarecrow Press. The history and the engineering, from Cahill's patents,
  papers and the press: the C-shaft's alternators (Table 4), the voicing,
  the swell, the relays' thumps, the receivers and the motor's drift. Most
  of the numbers here are from it.
* Baker, R. S. (1906). "New music for an old world." *McClure's Magazine*
  27(3), 291–301.
* McAllister, A. S. (1906). The science writer's description of the
  machine (its 40–4000 Hz range), as quoted by Weidenaar.
* Pierce, E. H. (1924). "A colossal experiment in 'just intonation'." *The
  Musical Quarterly* 10(3).

### The physics

* Heaviside, O. (1893). *Electromagnetic Theory*, vol. 1. London: The
  Electrician. The telegrapher's equations and the distortionless line.
* Martin, W. H. (1924). "The transmission unit and telephone transmission
  reference systems." *Bell System Technical Journal* 3(3), 400–408. The
  standard cable's resistance and capacitance.
* Fletcher, H. (1926). "The theory of the operation of the howling telephone
  with experimental confirmation." *Bell System Technical Journal* 5(1), 27–49.
  A telephone receiver's diaphragm: its mass, damping and stiffness.
* Leissa, A. W. (1969). *Vibration of Plates*. NASA SP-160. The clamped
  circular plate's first mode, λ² = 10.2158.
* Fletcher, N. H., and Rossing, T. D. (1998). *The Physics of Musical
  Instruments*, 2nd ed. New York: Springer. Conical horns and their
  resonances.

### Earlier models and syntheses

We did not find a published physical model of the Telharmonium. Its descendants
are the tonewheel organs:
[Hammond's](https://patents.google.com/patent/US1956350A/en) (Hammond, 1934)
and this site's [Tonewheel Organ](../organ/), which build on the same idea of
geared wheels and harmonic drawbars.