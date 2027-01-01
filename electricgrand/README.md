# Electric Grand

A physically modelled electric grand after the Yamaha CP-70: a real piano
action and real, short strings on a cast frame, with **no soundboard**. A
piezo under the bridge measures the force the strings push on it. Every
partial of every string, in both directions of vibration, is integrated
live. You can move the same strings onto a spruce soundboard and hear them
through microphones instead, so you can tell what the piezo, the frame and
the short scale each do to the sound.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/electricgrand/>
(or locally — see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (88 keys, A0–C8) |
| `←` `→` | octave |
| `↑` `↓` | velocity (hammer speed 0.25–6 m/s) |
| `Space` | sustain pedal (lifts the dampers) |
| MIDI | notes, velocity, sustain pedal (CC64); a firm press (aftertouch, past half way) drives a sustainer over the held note's strings, as an EBow would: it holds the note as loud as the press, however hard it was struck |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| CP-70 | an electric grand: real strings and hammers, with a pickup under each note instead of a soundboard |
| Ballad: soft hammers, slow stereo tremolo | soft hammers and a slow swing from ear to ear: play it with the pedal down |
| Acoustic concert grand, through microphones | long strings on a spruce soundboard, heard through microphones: an ordinary grand, to compare |
| Same strings on a soundboard, through the piezo | the electric's own strings on a soundboard: the wood takes their energy, and the notes die sooner |
| Tour-worn CP-70: loose unisons, hard hammers | loose unisons and worn, hard hammers: after a year on the road |
| Struck at the middle (odd partials) | struck half way along: hollow, almost like a clarinet |
| One string, two decays: Weinreich's aftersound | one string that dies at two speeds: a quick fall, then a long quiet tail |
| Glass organ: hollow notes without an end | strings with no stiffness and hardly any loss: past anything that could be built |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

**The instrument.** The CP-70 (1976) has 73 keys and a grand action. Its
harp, the strings on a cast frame, sits in a separate case from the
keyboard. It has no soundboard. Each key's strings have their own
piezoelectric pickup on the harp casting (88 on the CP-80), and all of them
feed one preamp with a three-band EQ. The
bass strings are 67.9 cm (26¾ in), about a third of a concert grand's. The
lowest 15 keys have one string each and the rest have two, where a piano
has three. The model plays the 88 keys of the CP-80, A0–C8: its scale
carried on below E1 and above E7 (below). (Sources: Wikipedia's [*Yamaha CP-70*](https://en.wikipedia.org/wiki/Yamaha_CP-70)
page; the SMEM museum and Hollowsun descriptions. More under *Prior art
and references* below.) The model follows this. *Strings per note*
also offers a 1/2/3 acoustic-grand stringing.

**Scale and inharmonicity.** A stiff string pinned at both ends has

  ωₙ² = (T kₙ² + EI kₙ⁴)/μ,  kₙ = nπ/L,  so fₙ = n f₀ √(1 + Bn²)/√(1 + B),  B = π³Ed⁴/(64TL²)

(Fletcher 1964). The length follows a piano-like L ∝ f^−0.9 in the treble
(growing to a tenth longer from C4 to C5, below), folded into the harp's depth so that the lowest string is 0.68 m. Plain
steel wire runs from ⌀1.06 mm at C4 to ⌀0.81 mm at E7. From E1 to F3
(keys 28–53) the strings are copper-wound, to a tension of 500 N at their
12-TET pitch, because a short string needs a lot of mass to reach a low
pitch. Each key's tension is *solved* so the stiff string's fundamental
lands exactly on its tuning target f₀: T = 4L²f₀²μ − EI k₁². The target is a
stretched scale (below). Past the CP-70's keys the CP-80's go on: below E1
the strings stay 0.68 m and wound to 500 N; above E7 the length falls as
1/f, since a plain wire's stress is 4ρ(Lf)² whatever its gauge, so C8
(4.8 cm) stays at E7's 57 % of breaking. The concert scale (*Scale design*) reuses the
Ribbon Piano's smoothed concert-grand layout. Both use the same steel
(E = 200 GPa).

| key | L (cm) | wire | T (N) | B | partial 10 | concert grand: L, B, partial 10 |
|---|---|---|---|---|---|---|
| E1 | 68.0 | ⌀1.49 core, wound ⌀5.5 | 492 | 2.1e-3 | +161 ¢ | 198 cm, 5.6e-5, +5 ¢ |
| E2 | 67.9 | ⌀1.31 core, wound ⌀2.7 | 496 | 1.3e-3 | +101 ¢ | 162 cm, 8.3e-5, +7 ¢ |
| C3 | 67.1 | ⌀1.21 core, wound ⌀1.7 | 497 | 9.2e-4 | +75 ¢ | 113 cm, 1.9e-4, +16 ¢ |
| C4 | 52.8 | ⌀1.06 plain | 532 | 8.4e-4 | +69 ¢ | 62 cm, 4.4e-4, +37 ¢ |
| A4 | 36.9 | ⌀1.00 plain | 649 | 1.1e-3 | +89 ¢ | 39 cm, 8.6e-4, +71 ¢ |
| E7 | 7.6 | ⌀0.81 plain | 644 | 1.1e-2 | — | 8 cm, 8.4e-3, — |

So a short string must be thick and heavily loaded to sound low, and
B ∝ d⁴/(TL²) punishes exactly that. The CP-70's E1 is 37× more
inharmonic than a concert grand's. Its 10th partial is 1.6 semitones
sharp of 10f₁ and its 20th is 5 semitones sharp. That stretched, clangy
series is the electric grand's bass "zing". Measurements on real pianos show
the same trend: the smaller the piano, the larger B (Young 1952; Fletcher &
Rossing, ch. 12). The tensions sit at 11–58 % of breaking stress. *Bending
stiffness* scales EI, and 0 makes the strings ideal and harmonic.

**Stretch tuning.** A stiff string's partial 2 sits above twice its
fundamental, by s = 1200 log₂(√(1 + 4B)/√(1 + B)) ≈ 2600 B cents, so on this
scale 12-TET octaves beat: A5–A6 at 7 Hz, C6–C7 at 10 Hz, E6–E7 at 17 Hz. A
tuner sets each octave beatless instead, with partial 2 of the lower note on
the fundamental of the upper. *Stretch tuning* (on by default) does the same,
outward from a temperament octave around A4 (E♭4–D5, A4 at 440 Hz, the
stretch spread evenly across it), with each key's own B: a Railsback curve.
On the CP-70 scale it runs from −12 ¢ at E1 through −1.6 ¢ at C4 to +12 ¢ at
C7 and +17 ¢ at E7 (−16 ¢ at A0, +33 ¢ at C8). Yamaha's manual for the CP-80
prints the curve it was tuned to, and the treble's lengths are set by it: from
A1 to C8 the model's lies within 3 ¢ of the printed one (tested). Below, the
CP-80's goes further down, to about −23 ¢ at A0. The concert scale, far less
inharmonic in the bass, needs −1.5 to +14 ¢. The tests check that every 2:1 octave coincides
(to 10⁻³ Hz in the model, and within 0.5 Hz in the output at C6–C7 and
A5–A6), and that with it off every key is within 3 ¢ of 12-TET.

**Strings in modal form.** Each partial n of each unison string, in each
polarisation, is a damped oscillator advanced with the exact two-pole
recursion (impulse-invariant), so the tuning is exact at every frequency.
A string loses energy by itself, beside what the bridge takes, in three ways:

  σ = R(ω)/2μ + σ_w + (ω/2)(T η_T + EIk² η_B)/(T + EIk²)

R is the air's drag on a cylinder of the string's width (Stokes). The steel
loses a small share η_T = 8·10⁻⁵ of what its tension stores (measured on guitar
strings by Woodhouse et al. 2012) and a larger one, η_B = 4.5·10⁻⁴, of what
its bending does (set to a piano's; both are the Ribbon Piano's). A full
copper winding's rubbing adds σ_w = 0.05 s⁻¹, an estimate held from above by a
recording: Hollow Sun, sampling a CP-70B, kept every note to its end, "over a
minute at lower registers". So E1's fundamental takes 67 s to fall 60 dB, C2's
60 s, C4's 37 s and C7's 6 s, and their 10th partials 22, 17 and 6 s for the
first three. On the concert scale, C2 and C4 lose no more by themselves, to
20 %, than Bensa et al. (2003) measured on a Yamaha grand with its soundboard
draining them too: 0.09 s⁻¹ against 0.25 at C2's fundamental, 0.51 against
0.45 at its 20th partial (tested). *String losses* scales all of it. The unisons
are mistuned by
±d/2. *Unison mistuning* sets d, and it varies 0.6–1.4× from key to key, the
way a tuner's errors do. Partials run up to 10 kHz:
142 oscillators for E1 and 116 for the bichord C4. A voice stops
integrating its top partials once each has died below −140 dBFS (until the
key is struck again), so a held or pedalled note gets cheaper as its treble
fades (see *CPU* below).

**Hammer.** A hammer is a mass on a nonlinear, hysteretic spring,
F = K[δᵖ + α d(δᵖ)/dt]₊. The CP-80's are covered in urethane rubber under
artificial leather, not felt (its manual). We know of no measurement of them,
so they have the values Chaigne & Askenfelt found for a grand's felt (C2 / C4 /
C7: M = 4.9 / 2.97 / 2.2 g per string, K = 4·10⁸ / 4.5·10⁹ / 10¹² N/mᵖ,
p = 2.3 / 2.5 / 3.0), α = 50 µs, and a
contact patch from 18 mm in the bass to 3 mm in the treble (a Hann window
that filters the partials whose wavelength it spans). The contact is solved
implicitly every sample, with a scalar Newton iteration against all modes,
as in the [Ribbon Piano](../ribbon/README.md). Key velocity maps to 0.25–6 m/s (Askenfelt &
Jansson 1991). At C4 mf (2.3 m/s) the hammer is in contact for 2.0 ms and
peaks at 19 N. Harder hammers and faster blows shorten the contact, and it
shortens up the keyboard: 1.1 ms at C6, 0.7 ms at C7 and 0.5 ms at C8, under
the 1 ms measured in a grand's highest treble (Askenfelt & Jansson 1990). Above
C7, where the data stop, the hammer keeps C7's stiffness and goes on getting
lighter, which leaves C8 about as loud as C7.
*Strike position* (default 0.12 L, about L/8.3) weakens the partials with a
node near the hammer, the 8th most. The action needs about 60 ms to bring
the hammer back for another blow, so a key repeated faster than that (16
times a second) gets no new blow.

**Tension modulation.** A hard blow stretches the string, so its tension
rises by ΔT = (E A_core/2L)·∫y_x² dx (Kirchhoff 1883; Carrier 1945) and
every partial goes sharp, then glides back as the note decays. In modal
form ∫y_x² = Σ (kₙ²/μ) qₙ² over both polarisations, and kₙ²/μ is also how
much ωₙ² rises per newton, so each unison string's ΔT moves all of its
partials, each sample, through its recursion coefficient (to first order,
with ΔT held below T/10 so the step stays stable). Only the steel core
stretches; the copper winding adds mass, not stiffness. These short, stiff
strings stretch a lot. On one string at full velocity (6 m/s), E1 starts
48 ¢ sharp; E2 starts 36 ¢ sharp, and C4 19 ¢. The glide lasts as long as
the string keeps its energy, which here is long: E1 is still 22 ¢ sharp after
2 s and 3 ¢ after 8. It goes with the square of the blow: at velocity 0.6, E2
starts 3 ¢ sharp and C4 1 ¢, and at 0.2 E2 moves 0.2 ¢ (tested). Once ΔT has fallen below 10⁻⁵ T (a hundredth of a cent) the voice
runs linear again until the next blow; while it glides it costs about 40 %
more. *Tension modulation* under *Strings* switches it off.

**Longitudinal modes and phantom partials** (Bank & Sujbert 2005; shared with
the Ribbon Piano, `forte/longitudinal.h`). The stretch is not the same all
along the string: it travels as longitudinal waves, ringing at k·f_L with
f_L = √(E A_core/μ)/2L, 14–18 times the pitch. Mode k is driven by the k-th
cosine coefficient of y_x², which for sine modes is Σ √(gₙ gₙ₊ₖ) qₙ qₙ₊ₖ over
partials k apart, at the sums and differences of their frequencies; with
H_k its response (unit gain below k·f_L) the bridge feels
ΔF = E A_core Σ (−1)ᵏ (G_k − H_k) along the string, beyond tension
modulation's uniform pull. The piezo and the board hear it with the
vertical force, a share of it set so that a forte G1 (5 m/s) has its
strongest longitudinal component between 1 and 2 kHz about as loud as the
partials beside it, as Bank & Sujbert show for a measured grand's G1. Up to
eight modes below 8 kHz, from each polarisation's lowest 24 partials summed
over the unison, Q = 60. So hard bass notes grow partials between their
overtones, which grow faster than the blow: about +10 dB of share for twice
the speed until, at the hardest blows, tension modulation pulls the partials
off the longitudinal modes. They fade up the keyboard (A4's are 70 dB under
its strongest partial) and stop above about C7. *Longitudinal modes* under
*Strings* scales them (off for none). A passage costs about a fifth more.

**The bridge, two polarisations, Weinreich.** The string pushes on the
bridge with

  F = T ∂y/∂x + bending shear = Σ bₙqₙ,  bₙ = ±√(2/μL) (T kₙ + EI kₙ³).

A bridge of admittance G (velocity per force) moves with G·F. In modal form
that is a rank-one damping matrix c cᵀ, with cₙ = √G bₙ/ωₙ, shared by every
mode of every unison string in that direction. On its own, a mode drains
σ_b = G(T + EIkₙ²)/L into the bridge. This is the small-G root of the exact
end condition tan kL = iG√(Tμ), and the tests check the two against each
other. Shared, it is Weinreich's (1977) coupled-strings physics. In-phase
unison motion drains N σ_b, antiphase motion none. The engine solves this
damping implicitly, with the bridge velocity centred on each step (a
rank-one Sherman–Morrison solve: one scalar per polarisation per sample),
and sets each mode's recursion so that on its own it decays at exactly
σ_int + σ_b. A bridge velocity lagged by a sample would drain the top
partials too weakly (by 30 % at 15 kHz). Every partial up to 15 kHz now
drains at its model rate, at 44.1 and 48 kHz alike (tested to 3 %). The hammer starts both
strings in phase, so with a mobile bridge the note first falls fast (the
prompt sound) and then rings on in what does not reach the bridge (the
aftersound). Each string vibrates in two polarisations:

* **V**, along the piezo's axis. It couples through G_V.
* **H**, sideways. The bridge yields less sideways, so G_H = 0.2 G_V
  (*Sideways give*).

The hammer's blow is tilted by α = 6° from the bridge's stiff axis
(*Polarisation angle*), so H gets sin²α ≈ 1 % of the energy. This is
the same as Weinreich's off-diagonal bridge admittance, written in the
bridge's principal axes. A springy sideways support of stiffness K_H
lengthens the string by T/K_H. That puts H flat by T/(K_H L), about 0.2 ¢
at C4 for K_H = 10⁷ N/m, and H beats against V.

**Sympathetic strings.** Every other key's strings meet the same bridge, and
while their dampers are up (the pedal down, the key held, or the keys above
E6, which have none) they ring along with whatever sounds. Each string's
motion splits, by superposition, into what its own hammer started (its
voice, unchanged) and what the others drive: a *group* per key, its unison's
in-phase motion (couplings √ν c, draining at ν c²/2 as the voice's bridge
drains it), its lowest 16 partials below 4 kHz in V (in H too when H drains
at least a quarter as fast; at the default 0.2 it does not). A group feels
the bridge velocity S = Σ c q̇ of every voice and every other group, times κ
(*Sympathetic strings*: the share of the bridge's motion one string feels
from another's, 1 if they all met it at one point), and never its own key's
voice. Its own bridge loss is in its decay rate, so the strings also take
back what they give, and for κ ≤ 1 they only lose energy. The piezo and the
soundboard hear a group's force on the bridge as they hear a voice's. Hold C4
and strike C3, and C4 rings along about 70 times as strongly as C♯4 would
(in energy). On the iron frame that is faint, more than 30 dB under the
note, as on a real CP-70; a soundboard's bridge moves about 20 times more,
and the strings ring along about 20 times as strongly. With the pedal down
841 partials run, about twice what four sustained notes cost.

**Half-pedalling.** With a MIDI pedal that sends where it stands (CC64, 0 to
127), the felts can rest part way, and the notes die away slowly under them
instead of stopping while the other strings ring along less. A string that
swings wide enough to reach them is braked until it falls short of them, and
then rings on, as a loud bass note does here. The first three tenths of the
pedal's travel are free; from there to seven tenths it takes up the weight
that presses the felts 0.5 mm into the strings, and then it lifts them clear.
The felt is a hammer's, F = K [δ³ + α d(δ³)/dt], so what it takes from a small
swing falls as the square of what is left of its compression, and once clear
it takes only from a swing wide enough to reach it: the damper's rate is
multiplied by (1/π) ∫ cos²θ (a sin θ − h)² dθ over the contact, h the felt's
face over the string at rest and a the swing there, in units of those 0.5 mm.
Lehtonen, Askenfelt and Välimäki measured three such stages on a grand piano,
a free decay, a braked one and a free one again
([2009](https://doi.org/10.1121/1.3162438)). The 0.5 mm and the shares of the
travel are choices, and the felt's stiffness, which would sharpen the string a
little while it touches, is left out. Space, and a pedal that is only a
switch, send the ends alone.

**No soundboard: the frame.** The CP-70's bridge sits on the cast harp. We
take its admittance to be G = 5·10⁻⁵ s/kg (*Frame admittance*), 30× below a
soundboard's mean. That figure is an estimate; we found no measurement. At
C4 it drains σ_b = 0.05 s⁻¹ per string, against 0.14 s⁻¹ of internal loss.
The strings keep their energy, as on a solid-body electric guitar. C4's
fundamental has T60 = 37 s and decays almost as one exponential. Weinreich's
effect is weak, and the unisons simply beat: the mistuning, 2πΔf = 0.84 s⁻¹,
is far above the coupling, 2σ_b = 0.10 s⁻¹. The info panel shows this
comparison for every key.

**Piezo and preamp.** A piezo stack under the bridge gives a charge
Q = d₃₃·F_V. Sideways force reaches it only weakly: we use g_H = 0.25 of
F_H (*Piezo sideways*). The element is a capacitor
(C = 10 nF). Loaded by the preamp's input resistance R, it is a
first-order high-pass at 1/(2πRC): 34 Hz at 470 kΩ, 723 Hz at 22 kΩ
(*Input resistance*). The force weights each partial by its slope,
not its displacement: by n(1 + Bn²)/(1 + B) relative to the displacement,
or 2√((T + EIkₙ²)/L) newtons per √J of modal energy. So the piezo hears
the strings bright. For C4 the spectral centroid of the partials goes from 296 Hz in
displacement to 429 Hz in bridge force. A short string makes more force per
joule, but the top octave still takes little energy from the hammer, because
its contact (0.5–0.7 ms at mf) outlasts the string's period (0.2–0.5 ms): C7 is
about 9 dB quieter than C4 at the same velocity.

**One preamp, two outputs.** The CP-80 manual's block diagram joins all 88
pickups on one wire into one preamp and one tone control, and only then splits
them into two outputs with the tremolo between. So the model's sound is mono
until the tremolo is on (tested: both outputs the same to the last bit). The
soundboard's two microphones and the *Room* are stereo as ever.

**EQ.** The preamp's three bands are analog stages discretised with the
bilinear transform (prewarped):

* bass and treble are first-order RC shelves, (s + gω)/(s + ω) at 120 Hz
  and (gs + ω)/(s + ω) at 3.5 kHz, each mirrored for cuts;
* the middle is a second-order active band (RBJ peaking) at 1 kHz, Q = 0.8.

Each stage is ±15 dB. The engine's response matches the analog prototypes
to 0.5 dB, measured on note partials. The EQ applies only to the piezo.

**Stereo tremolo.** After the EQ, the CP's preamp has a stereo tremolo with
two knobs, speed and depth: played in stereo the sound swings from one
output to the other, and through one output it throbs. The block diagram in the
CP-80's manual shows how: an oscillator drives two photocouplers in opposite
phase, and each one's photocell pulls its output down to ground through half of
the depth pot. The manual gives the speed as 0.8–10 Hz and the depth as under
15 % to over 40 %. The model follows it, with the values of the photocell
tremolos of the time (the [Reed Piano](../reeds/README.md)'s is one), since the
diagram gives none for the photocells. An oscillator at *Tremolo rate*
(0.8–10 Hz) lights one LED per output, in turn: the left one on its positive
half-cycles, the right one on its negative. Beside each LED a CdS photocell
shunts its output through the depth pot, a gain of

  g = 1 − d·Kℓ/(1 + Kℓ),  K = 9,

for light ℓ (0–1) and *Tremolo depth* d, so at full depth and full light an
output falls 20 dB, and the other is untouched. Photocells light up fast and
go dark slowly (a VTL5C3: 2.5 ms on, 35 ms off), modelled with 4 ms and
35 ms time constants. So each output dips quickly and spends the rest of
its cycle recovering, and at 5 Hz it never quite gets back. Like any
photocell tremolo, it takes some level: on a held chord at 60 % depth each
output swings between −6.7 and −1.7 dB, 4.3 dB down on average (tested).
All the way up it goes further than the CP-80's knob is specified to. The
depth glides to a new setting over 10 ms, so turning it never clicks, and
at 0 (the default) the output is exactly as without it. The tremolo is part
of the piezo's preamp, so it does not touch the soundboard's microphones.

**The acoustic alternative: a soundboard.** *Bridge on → A spruce
soundboard* glues the same bridge to a plate. We model it as an equivalent
isotropic, simply supported plate, 1.3 × 0.77 m, with ρh = 6.7 kg/m² and
D = 1040 N·m at 9 mm (spruce plus ribs smeared in) and loss factor 3 %. Its
first mode is at 45 Hz. It has one mode per 25 Hz (Weyl: n(f) = (S/2)√(ρh/D)),
so 225 modes below 6 kHz, and its coincidence frequency is 1.5 kHz. These
numbers are in the range reported for piano soundboards (e.g. Ege, Boutillon
& Rébillat 2013); they are not a particular piano's.

* **Bridge admittance.** The bridge drives the plate at three points (bass,
  middle, treble). The modal sum Y(ω) = Σ φₖ² iω/(ωₖ² − ω² + 2iσₖω), with a
  50 g bridge mass in series, gives each string partial its own bridge
  conductance Re Y(ωₙ). Its mean over frequency is 1/(8√(Dρh)) = 1.5·10⁻³
  s/kg, the infinite-plate value (Cremer & Heckl); the test finds it within
  5 %. Partials that land on a board resonance drain fast and the rest
  slowly. On C4, T60 is 1.2 s for partial 6 and 12.5 s for the fundamental.
  Near a resonance the drain is capped at what the board itself can
  dissipate, ηω/4: past that, string and board share the energy rather than
  pass it on (Gough 1981).
* **Radiation.** Each plate mode radiates toward two far-field microphones
  35° off the normal, one leaning toward the bass end and one toward the
  treble. This is the baffled Rayleigh integral, in closed form
  (∫₀ᵃ sin(mπx/a) e^{iκx} dx), with κ = (ω/c) sin θ. At low frequency, modes
  with an even index nearly cancel themselves, and odd–odd modes radiate as
  monopoles. The board is not baffled, so below c/(2πℓ) ≈ 110 Hz (ℓ = 0.5 m)
  its two faces short-circuit, a first-order high-pass. The microphones hear
  the plate's acceleration. Each mode's radiation phase is kept as a sign,
  relative to the board's centre (the delay common to every mode is
  dropped): monopole-like modes reach both microphones in phase and
  dipole-like ones in antiphase. On a phrase the two channels correlate at
  0.94, so the pair sums to mono without loss.
* **Above the modal band.** The plate's modes are integrated one by one up
  to 6 kHz. The modes above still radiate, and through each mode's mass line
  the integrated ones do too. A residual path carries the rest: per
  microphone, a 4th-order high-pass at the band's edge and six 4th-order
  band-passes a third of an octave wide (×1.25), up to 3.8 × 6 kHz. Each band's
  power is the diffuse-field estimate n(f) ω ⟨(Rφ)²⟩/(4η) from the same
  plate's modes in that band, and the band gains are solved together so
  their skirts are accounted for. Against the same plate integrated mode by
  mode to 25 kHz, every band from 6 to 16 kHz is within 1.5 dB for boards
  9–16 mm thick (tested at 9 and 14 mm). Without the residual the 9 mm board
  was 1–5 dB short there. The strings drain into the board at the
  infinite-plate conductance above 6 kHz, as before.

The soundboard costs the strings their sustain. Over eight keys, a note
falls 18.5 dB in 3 s on the board against 11.6 dB on the frame. It adds the
Weinreich double decay. It colours the sound: some partials and some notes
(E♭4) are loud, others weak, and the hammer's push, passed to the bridge,
knocks the board's low modes. The microphones are trimmed to sit about 6 dB
below the frame's piezo on an mf phrase, so that the board's loudest note (D4,
peaking at 0.59 at ff) stays under the limiter.

The soundboard is driven by the same force on the bridge that the piezo hears,
so an acoustic piano is not duller for want of it. In the model, of a hard
C3's or C4's sound a larger share lies between 4 and 8 kHz through the
microphones than through the piezo (−25 dB against −38 dB of the whole on C3,
−31 against −35 on C4, with the same strings on the same board), while the
piezo has more between 1 and 4 kHz on C4 and C5. What the piezo does without is
the board's resonances, and its toll on the sustain.

**CPU.** Every oscillator costs about the same, so the engine keeps a
budget (4000 by default). Past it, the quietest, oldest voices fade out.
Partials that have died away stop being integrated, so the cost follows
what is still sounding. In Node on an Apple M2 Max, ten voices take 7–9 %
of a core, a pedalled 25-note arpeggio 13–16 %, the concert-grand preset
14–17 % and acoustic stringing to 16 kHz 15–18 % (before: 13, 25, 27 and
36 %);
just after a big chord is struck it costs the full count for a moment. On
the page the budget follows the audio thread's measured load. Over 60 % on
average, or 90 % in the worst block, it shrinks by a quarter, and under
30 % it grows back by a tenth. Touch devices, usually slower, start from a
ceiling of 2400.

**In C++.** The engine and model are C++ (`native/instruments/electricgrand`). They
run as WebAssembly on this page, where the slow-motion view and the mode
table re-run the strike with them. A key's partials (and the soundboard, a
few milliseconds) are built when they are first needed. Ten bass-heavy
voices take about 6 % of a core in C++.

## What to listen for

`examples/electricgrand/`, each isolating one effect:

1. **CP-70 ballad**: pedalled chords over the short bass strings.
2. **Piezo, then soundboard (piezo), then soundboard (microphones)**: the
   same C3–G3–E4 chord three times.
   * On the frame it falls 10 dB in 2 s.
   * On the soundboard, through the same piezo, it falls 14 dB in 2 s. Only
     the bridge changed.
   * Through the microphones you hear the board's resonant colour and knock,
     and about 5 dB less level than on the frame.
3. **Bass: CP-70 strings, then concert-grand strings**: E1, then A1 + E2.
   The short strings' upper partials are stretched by over a semitone, so
   you hear a metallic, clangy zing. The long strings sound round and
   harmonic.
4. **Weinreich: one string, then two, on a soundboard**: middle C. One
   string, struck square on, falls at a steady rate (3.8 dB/s in the first
   half second, while its upper partials go, then 3.3, near the
   fundamental's own σ_int + σ_b). Two strings with 1.5 ¢ of mistuning
   and a 10° tilt give a prompt sound at 7.7 dB/s in the first half second,
   then fall at 4.1 dB/s on average over the next three, through the slow
   beat of the mistuned pair.
5. **Strike position**: C3 struck at L/8, then at L/2, then at L/25.
   * At L/2 the even partials vanish: the 250 Hz octave band (the 2nd
     partial) falls by 29 dB, and the note is hollow and clarinet-like.
   * At L/25 the note is bright and thin.
6. **Preamp**: a riff three times. First flat; then a stage EQ (bass +4,
   middle −5, treble +7 dB); then a 22 kΩ preamp input, whose 723 Hz
   high-pass takes the body out of the piezo (7 dB quieter, thin).
7. **Unisons in tune, then honky-tonk**: an A major chord with 0.3 ¢ and
   then 10 ¢ between each note's two strings. The envelope roughness (the
   spread of the 20 ms level about its trend) rises from 0.3 to 1.2 dB. This
   is the out-of-tune CP-70 sound many remember. (With the octaves stretched,
   A3 and A4 no longer beat against each other; in 12-TET the in-tune take
   measures 0.9 dB.)
8. **Stereo tremolo, slow then fast**: the same chord at 60 % depth, at
   3 Hz and then 7 Hz. In headphones it swings from ear to ear; each side
   ducks quickly and comes back slowly, the photocells' lopsided throb.

On the page, the slow-motion view replays the focused key's strike. You
see the kink leave the hammer and reflect, and the bridge force (what the
piezo hears) stepping at each arrival. The table lists each partial's
frequency, its stretch, its prompt and aftersound T60, and its level in
displacement and at the transducer. *What the piezo hears* plots those
two (and the microphone's) side by side.

Regenerate the demos with `node tools/render-electricgrand.mjs`. Run the tests with
`node test/electricgrand-tests.mjs` (42 tests, about two minutes).

## Files

```
electricgrand/index.html, style.css          page
electricgrand/src/electricgrand-params.js            parameters and presets
electricgrand/src/electricgrand-main.js              page wiring; slow-motion string, modes table, spectrum, partial weights; load-following oscillator budget
electricgrand/src/electricgrand-wasm.js              the engine and model as WebAssembly (electricgrand/wasm/electricgrand.wasm), for the page and the tests
native/instruments/electricgrand/            the physics in C++: model (scale, strings, hammer, bridge, soundboard), engine (modes, implicit hammer, bridge channels, board, piezo, EQ), generated tables, reference
test/electricgrand-tests.mjs                 node test/electricgrand-tests.mjs
tools/render-electricgrand.mjs               node tools/render-electricgrand.mjs → examples/electricgrand/
```

## Simplifications

* **Longitudinal modes, one way.** They are driven and heard but do not act
  back on the strings, the unisons share one longitudinal force, and how
  much of it the piezo takes up is a calibration on a measured grand's G1,
  not the CP-70's bridge geometry.
* **The frame's admittance is a guess** (5·10⁻⁵ s/kg, frequency-independent,
  real). We have found no measurement of the CP-70's bridge mobility. The
  piezo's capacitance (10 nF) and the preamp's EQ corners are typical
  values, not Yamaha's. The scale (lengths and gauges) is a smooth design
  through the one published length, not a measured string list.
* **Bridge coupling is resistive.** The reactive part of the admittance
  appears only as the sideways spring's frequency shift. On the soundboard,
  the strings drain into the plate (Re Y), but the plate does not pull their
  frequencies, and the board is driven one way: the plate's vibration does
  not act back on the strings. Different keys couple only through the
  bridge's signal, scaled by *Sympathetic strings* (below), not through the
  plate's modes, and a sympathetic string is its unison's in-phase motion,
  its lowest 16 partials below 4 kHz, without tension modulation.
* **The soundboard is a stand-in.** It is a flat, isotropic, simply
  supported rectangle. A real board is crowned, ribbed, orthotropic and
  irregular, and its modes above ~1 kHz localise between ribs. The
  radiation phase of each mode is kept only as a sign. The two microphones
  are in the far field, with no room. The shell's *Room* adds one. Above
  6 kHz the board radiates through the statistical residual. On thin boards
  (5–7 mm), whose radiation toward the microphones peaks just above 6 kHz
  and then falls very steeply, it runs up to 9 dB hot between 6 and 12 kHz
  (without it they were 10–22 dB short).
* **Hammer and dampers.** The hammer has no shank flex or escapement, and it
  strikes all of a key's strings equally. A real hammer's uneven contact
  also starts the antiphase unison motion directly. The damper is a felt
  pad at 16 % of the length, so partials with a node under it ring on.
  Keys above E6 have no dampers.
* **Stretch tuning is octaves only.** It sets every 2:1 octave beatless, from a
  temperament octave in which the stretch is spread evenly. A tuner would
  weigh fifths and the 4:2 and 6:3 octaves too, especially in the bass.
* **The tremolo's parts are guesses.** Yamaha's block diagram gives its
  circuit and its range of speeds, not its photocells: how dark they get the
  output and how fast they light and go dark are those of the photocell
  tremolos of the time. The oscillator is a pure sine. The panel's *Brilliance*
  switch (high, medium, low) is left out.
* **The hammers have felt's stiffness**, not the CP-80's urethane rubber's,
  which we found measured nowhere. The winding's rubbing is an estimate too.

## Quality

The Quality setting (for phones and older computers) keeps High as described
here. Medium strikes each string with fewer partials, none above 6 kHz (but always the first eight)
and none from the 80th on, stops integrating a fading top partial once it is 100 dB down (140 dB at
High) and a dying voice a little sooner, holds the oscillators under 2400 (the page's own budget,
which follows the measured load, still rules below that), and gives each sympathetic string only its
three lowest partials, and the longitudinal modes only the first two, from 12 partials. Low stops at 4.5 kHz and the 56th partial, holds 1400 oscillators and turns the
sympathetic strings and the longitudinal modes off (what still rings fades as if damped, and the page stops building every key's
strings for them). A note keeps its pitch and level and nearly all its tone; with the pedal down
there is less of the halo of strings ringing along.

## Prior art and references

### The original instrument

Yamaha's CP-70 was first made in 1976, with 73 keys. The 88-key CP-80 and
the CP-70B followed at the 1978 NAMM show, and production ran to 1985. The
strings are heard through piezoelectric pickups mounted on the harp
casting ([Wikipedia](https://en.wikipedia.org/wiki/Yamaha_CP-70)). Nippon
Gakki (Yamaha) patented the pickups:

* Katayama, S. & Murakami, K. [US 4,189,969](https://patents.google.com/patent/US4189969A/en),
  "Pickup unit and pickup assembly for musical instrument" (Nippon Gakki;
  priority 1976, granted 1980): a piezoelectric element moulded into a
  resin block whose crest carries the string.
* Murakami, K. [US 4,211,139](https://patents.google.com/patent/US4211139A/en),
  "Pickup mechanism" (Nippon Gakki; priority 1977, granted 1980): an
  electric piano's bridge on a vibration-transmitting plate that carries
  the pickup.

Yamaha's [*CP-80 Operating Manual*](https://archive.org/details/manuallib-id-2655928)
has the specifications (rubber and artificial-leather hammers, 88 pickups, the
tremolo's speeds and depths) and the tuning curve on its page 7, and the block
diagram of the electronics on page 9. How long the notes last: Hollow Sun's
[page on its CP-70B samples](https://hollowsun.com/HS2/products/CP70/index.htm),
"every note has been recorded, full length (over a minute at lower registers!)".

Earlier pianos that picked up their strings electrically:

* The [Neo-Bechstein](https://bechstein.com/die-welt-von-bechstein/tradition/1930-1945/)
  (Bechstein, Walther Nernst and Siemens & Halske, shown in 1931): a short
  grand without a soundboard, its strings in groups of five over
  microphone-like capsules.
* Benioff, H. [US 3,049,958](https://patents.google.com/patent/US3049958A/en),
  "Electro-piano" (priority 1959, granted 1962): piano strings picked up
  piezoelectrically.
* Martin, D. W. & Stein, J. L. [US 3,519,721](https://patents.google.com/patent/US3519721A/en),
  "Electropiano with plural piezoelectric pickups on unitary acoustic
  rail" (granted 1970).

The tremolo: "all CP pianos featured stereo tremolo output", with speed and
depth controls, and all the electronics sit in the harp section
([Chicago Electric Piano](https://chicagoelectricpiano.com/yamaha/death-star-yamaha-cp80/));
Spectrasonics' Keyscape manual calls the CP-70's an "opto-circuit"
([Keyscape: Tremolo](https://support.spectrasonics.net/manual/Keyscape/11/en/topic/tremolo)).

### The physics

The string, hammer and coupled-string literature is listed under the
[Ribbon Piano](../ribbon/README.md#prior-art-and-references). The papers
this page draws on directly:

* Kirchhoff, G. (1883). *Vorlesungen über Mechanik*. Teubner, Leipzig, and
  Carrier, G. F. (1945). "On the non-linear vibration problem of the
  elastic string." *Q. Appl. Math.* 3(2), 157–165.
  [doi:10.1090/qam/12351](https://doi.org/10.1090/qam/12351). Tension
  modulation.
* Bank, B. & Sujbert, L. (2005). "Generation of longitudinal vibrations in
  piano strings: From physics to sound synthesis." *J. Acoust. Soc. Am.*
  117, 2268–2278. [doi:10.1121/1.1868212](https://doi.org/10.1121/1.1868212).
  The longitudinal modes and their phantom partials, and the measured G1
  their level is set by.
* Railsback, O. L. (1938). "Scale temperament as applied to piano tuning."
  *J. Acoust. Soc. Am.* 9, 274 (abstract).
  [doi:10.1121/1.1902056](https://doi.org/10.1121/1.1902056). The
  stretched tuning curve.
* Young, R. W. (1952). "Inharmonicity of plain wire piano strings."
  *J. Acoust. Soc. Am.* 24, 267–273.
  [doi:10.1121/1.1906888](https://doi.org/10.1121/1.1906888)
* Fletcher, H. (1964). "Normal vibration frequencies of a stiff piano
  string." *J. Acoust. Soc. Am.* 36, 203–209.
  [doi:10.1121/1.1918933](https://doi.org/10.1121/1.1918933)
* Wallace, C. E. (1972). "Radiation resistance of a rectangular panel."
  *J. Acoust. Soc. Am.* 51, 946–952.
  [doi:10.1121/1.1912943](https://doi.org/10.1121/1.1912943). Radiation of
  a baffled plate's modes.
* Weinreich, G. (1977). "Coupled piano strings." *J. Acoust. Soc. Am.* 62,
  1474–1484. [doi:10.1121/1.381677](https://doi.org/10.1121/1.381677)
* Gough, C. E. (1981). "The theory of string resonances on musical
  instruments." *Acustica* 49, 124–141.
* Askenfelt, A. & Jansson, E. V. (1990). "From touch to string vibrations.
  I: Timing in the grand piano action." *J. Acoust. Soc. Am.* 88, 52–63.
  [doi:10.1121/1.399933](https://doi.org/10.1121/1.399933). How long the
  hammer touches the string: 4 ms in the bass, under 1 ms in the highest treble.
* Woodhouse, J., Manuel, E. K. Y., Smith, L. A., Wheble, A. J. C. & Fritz, C.
  (2012). "Perceptual thresholds for acoustical guitar models." *Acta Acustica
  united with Acustica* 98, 475–486.
  [doi:10.3813/AAA.918531](https://doi.org/10.3813/AAA.918531). The steel's
  loss factor in tension.
* Bensa, J., Bilbao, S., Kronland-Martinet, R. & Smith, J. O. (2003). "The
  simulation of piano string vibration: From physical models to finite
  difference schemes and digital waveguides." *J. Acoust. Soc. Am.* 114,
  1095–1107. [doi:10.1121/1.1587146](https://doi.org/10.1121/1.1587146). The
  decay of a Yamaha C6 grand's partials, C2, C4 and C7.
* Askenfelt, A. & Jansson, E. V. (1991). "From touch to string vibrations.
  II: The motion of the key and hammer." *J. Acoust. Soc. Am.* 90,
  2383–2393. [doi:10.1121/1.402043](https://doi.org/10.1121/1.402043)
* Lehtonen, H.-M., Askenfelt, A. & Välimäki, V. (2009). "Analysis of the
  part-pedaling effect in the piano." *J. Acoust. Soc. Am.* 126(2), EL49–EL54.
  [doi:10.1121/1.3162438](https://doi.org/10.1121/1.3162438): what a string
  does under a grand piano's dampers part way.
* Chaigne, A. & Askenfelt, A. (1994). "Numerical simulations of piano
  strings. I. A physical model for a struck string using finite difference
  methods." *J. Acoust. Soc. Am.* 95, 1112–1118.
  [doi:10.1121/1.408459](https://doi.org/10.1121/1.408459). And "II.
  Comparisons with measurements and systematic exploration of some
  hammer-string parameters." 95, 1631–1640.
  [doi:10.1121/1.408549](https://doi.org/10.1121/1.408549)
* Giordano, N. (1998). "Mechanical impedance of a piano soundboard."
  *J. Acoust. Soc. Am.* 103, 2128–2133.
  [doi:10.1121/1.421358](https://doi.org/10.1121/1.421358)
* Fletcher, N. H. & Rossing, T. D. (1998). "The Piano." Ch. 12 of *The
  Physics of Musical Instruments*, 2nd ed., Springer, 352–398.
  [doi:10.1007/978-0-387-21603-4_12](https://doi.org/10.1007/978-0-387-21603-4_12)
* Cremer, L., Heckl, M. & Petersson, B. A. T. (2005). *Structure-Borne
  Sound*, 3rd ed. Springer.
  [doi:10.1007/b137728](https://doi.org/10.1007/b137728). The
  infinite-plate mobility.
* Ege, K., Boutillon, X. & Rébillat, M. (2013). "Vibroacoustics of the
  piano soundboard: (Non)linearity and modal properties in the low- and
  mid-frequency ranges." *J. Sound Vib.* 332, 1288–1305.
  [doi:10.1016/j.jsv.2012.10.012](https://doi.org/10.1016/j.jsv.2012.10.012)
* Bristow-Johnson, R. [*Audio EQ Cookbook*](https://www.w3.org/TR/audio-eq-cookbook/),
  W3C Working Group Note (2021, ed. R. Toy). The peaking-filter design
  used for the middle band.

### Earlier models of the electric grand

* [CP-80](https://www.modartt.com/cp-80) for Pianoteq (Modartt, 2007): a
  CP-80 add-on for Pianoteq's physically modelled engine, now in Modartt's
  KIViR collection of historical instruments.
* [Electric Grand EG70](https://rekkerd.org/soundfontsit-releases-electric-grand-eg70/)
  (SoundFonts.it, 2008): announced as a physical-modelling simulation of
  the CP-70.
* [CP-70 V](https://www.arturia.com/products/software-instruments/cp-70-v/overview)
  (Arturia): sampling combined with modelled circuitry.
* [Electric Grand CP-70](https://www.spectrasonics.net/products/keyscape/models/electric-grand-cp70/)
  (Spectrasonics): a CP-70 in the Keyscape keyboard collection.
* [EGP](https://www.uvi.net/egp) (UVI): a sample-based electric grand
  inspired by the CP-70.
* [cp80-model](https://github.com/beneke7/cp80-model) (2026): an
  open-source real-time model of the CP-70/CP-80 with modal strings,
  nonlinear hammer contact and a piezo readout of the bridge force.
* The acoustic-piano models (Pianoteq, Roland's V-Piano and the academic
  ones) are listed under the
  [Ribbon Piano](../ribbon/README.md#prior-art-and-references).
