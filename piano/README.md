# Ribbon Piano

A playable piano whose strings are physical models — and whose strings you can
swap for square bars, triangular bars, flat ribbons or tapered ("triangular")
ribbons, then hit wherever you like.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/piano/>.

## Play it

| Input | |
|---|---|
| `Z S X D C V G B H N J M , L . ; /` | lower octave (starts on C) |
| `Q 2 W 3 E R 5 T 6 Y 7 U I 9 O 0 P [ = ]` | upper octave and a half |
| `←` `→` | shift octave |
| `↑` `↓` | hammer velocity (m/s) |
| hold `Space` | sustain pedal |
| mouse on the on-screen keys | play; click lower on a key = harder |
| **Enable MIDI** button | any connected MIDI keyboard: velocity → hammer speed, CC64 = sustain, CC67 = una corda (soft pedal); a firm press (aftertouch, past half way) drives a sustainer over the held note's strings where the hammer struck, as an EBow would: it holds the note as loud as the press, however hard it was struck |

Settings persist in the browser (localStorage). Double-click a slider to reset it.
The string, hammer and damping sliders rebuild a key's modes, so you hear
them from the next note. The output gains and the stereo spread act at once,
gliding over about 10 ms so they don't click.

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Concert grand (steel wire) | an ordinary piano: a felt hammer on round steel wire, to compare the others with |
| Felt piano: soft hammers, close and quiet | the same strings under soft, wide felt and the soft pedal: close and quiet |
| Hammered dulcimer: light, hard hammers, no damping | small hard hammers near the end of the string, and hardly any damping: bright, with every note left hanging |
| Ribbon struck face-on: nearly harmonic | round wire swapped for a flat ribbon, struck on its face: purer than wire, close to a harp |
| Ribbon, twisted by an off-centre strike | the same ribbon struck off its centre line, so it twists as well: a second, clanging series of tones |
| Ribbon, edge-on (hard axis) | the ribbon turned on its edge, where it is stiffest: all bell |
| Hammer at the middle: odd partials only | steel wire again, struck exactly half way along: every even partial vanishes and the note turns hollow |
| Ribbons heard only by their twist | a sound no real piano makes: only the ribbons' twisting, with the bending left out |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## What is being simulated

Each key is a member of length *L* under tension *T*, pinned at the agraffe and
the bridge. For a cross-section whose centroid and shear centre coincide, small
motions split into three independent families:

```
bending, principal axis i   (ρA + μ_w) u_tt = T u_xx − (E I_i u_xx)_xx        i = 1, 2
torsion                     (ρI_p + Θ_w) θ_tt = ((G J + T I_p/A) θ_x)_x
```

* `I_1, I_2` are the principal second moments of area, `J` the Saint-Venant
  torsion constant, `I_p` the polar moment, `μ_w, Θ_w` the mass and rotational
  inertia of the bass winding.
* `T I_p / A` is tension stiffening of torsion: a twisted member's fibres tilt,
  so tension makes a restoring torque. It gives the neat result
  **c_θ² = G J /(ρ I_p) + c_T²** — a torsional wave is never slower than a
  transverse one (without winding).

These are solved **modally**: closed form for uniform members, and by
**Rayleigh–Ritz in a sine basis** (generalized symmetric eigenproblem) for
tapered ones. Every mode becomes an exactly discretized damped oscillator in an
AudioWorklet, so the result is tuned correctly at every frequency, with no
numerical dispersion.

The pieces that couple to the modes:

* **Hammer**: a mass on a nonlinear, hysteretic felt spring,
  `F = K [δ^p + α d(δ^p)/dt]₊` (Chaigne–Askenfelt / Stulov-style), with
  per-key mass, stiffness, exponent and contact width. The contact is solved
  *implicitly* each sample (scalar Newton), so even very hard felt stays
  stable. The force is spread over the contact width, which naturally filters
  out high partials. Re-striking a ringing string hits it where it currently is.
  The felt values are per string, after Chaigne & Askenfelt (1994) at C2 and
  C4. Their single C7 set, extrapolated upwards, kept the hammer on the string
  for about 1.1 ms all the way to C8, several periods of a top-octave note, so
  C7–C8 came out 16–34 dB below C4. Real treble hammers are voiced much
  harder and touch the string for well under 1 ms (Askenfelt & Jansson 1990),
  so the treble felt is refitted: at a medium blow (1.2 m/s) the contact
  lasts about 1.2 ms at C6, 0.7 ms at C7 and 0.4 ms at C8. Mass and exponent
  level off above C7 instead of being extrapolated. Every key from C6 to C8 is
  now within 7 dB of C4 at MIDI velocity 64 (both channels summed). Soft notes
  are still weaker in the treble (down to −11 dB at velocity 40), because the
  felt there is more nonlinear (p = 3 against 2.5 at C4). The top notes start
  loud and decay fast, so a fortissimo there peaks near 1.8, against 0.5 at C4.
* **Strike geometry**: position along the string, *roll angle ψ* (the
  section's rotation relative to the hammer, which splits the blow between the
  two bending axes), and *lateral offset* (an off-centre hit on a flat face
  exerts a torque, which drives torsion). On a tapered member the lever of
  that torque is the half-width under the hammer.
* **Una corda** (the soft pedal: MIDI CC 67, or the checkbox under *Hammer*)
  shifts the action so each hammer misses one string of its unison (2 of 3,
  or 1 of 2). The struck strings share the blow, and the felt touches one
  string fewer. The missed string is driven only through the bridge, so the
  unison starts out of phase and more of its energy sits in the slowly
  decaying antisymmetric motion: softer, with more aftersound. Three seconds
  after a C3 strike, 3 dB more of the attack remains than without the pedal
  with three strings a note, and 8 dB more with two. It applies to the next
  strikes, as on a real piano.
* **Bridge**: a resistive termination of conductance *G*, shared by every
  mode of every unison string and both polarizations. In modal form it is the
  rank-one damping matrix `c cᵀ` with `c_n = √G F_bridge,n / ω_n`. This one
  matrix gives frequency-dependent bridge losses (σ = G(T + EIk²)/L), and also
  Weinreich's **double decay** and aftersound: in-phase unison motion drains
  fast, while the detuned remainder rings on. The audio output is the bridge
  velocity. The engine applies the bridge one sample late. On its own that
  would damp the high partials too little (by a factor sinc(ωΔt): 9 % at
  5.7 kHz, 35 % at 12 kHz), so each mode's own, exactly discretized decay
  makes up the shortfall. The measured decay of the partials matches
  G(T + EIk²)/L to 0.3 % up to 12 kHz (tested).
* **One string's two ways of swinging**: a round string swings sideways as
  freely as up and down, but the bridge gives far less that way (*Horizontal /
  vertical coupling*, 5 %), so what swings sideways lasts. That is why one
  string alone still dies in two stages. Weinreich
  ([1990](https://www.speech.kth.se/music/5_lectures/weinreic/motion.html))
  let one of an E♭4's three strings sound: its fundamental fell at about 8 dB a
  second, then from the fourth second at 1.9, along a line that starts 19 to
  22 dB under the attack. Two small leans let the sideways swing in: the
  hammer's blow lies 15° off the vertical, and the direction the bridge gives
  most easily 15° off it the other way. With them, and with the two swings a
  cent apart in pitch (*Polarization detune*; Baxandall, Brown and Gough found
  them apart by about the width of a partial's peak), the model's E♭4 string
  follows his curve within 3 dB for ten seconds (tested). The lowest 16
  partials swing both ways; above them the string's own loss leaves no tail to
  hear. A flat ribbon's sideways partials lie hundreds of cents from the
  others, so the two hardly feed one another, and one ribbon alone dies in a
  straight line.
* **Losses of the string's own**, beside what the bridge takes. The air drags
  on it as on a cylinder of its width (Stokes), and a ribbon struck on its face
  is four times as broad as the wire: C4's fundamental loses 0.6 dB a second
  to the air on wire and 1.8 on a 12 : 1 ribbon. The material takes
  σ = (ω/2)(T η_T + EIk² η_B)/(T + EIk²), a small loss factor on what the
  tension stores and a larger one on what the bending does (Woodhouse et al.
  2012). Nylon's are theirs (3.1e-4 and 2.1 %), and so is steel's η_T (8e-5);
  steel's η_B (4.5e-4) is set so that C4's 10th and 20th partials lose 9 and
  24 dB a second by themselves, about as before, and the other metals and
  carbon fibre borrow steel's. So a nylon note loses its upper partials at once
  (C4's 10th at 78 dB a second) and keeps its fundamental. An E♭4 string loses
  1.4 dB a second by itself; two swinging against each other, which hardly move
  the bridge, fell at 1.6 and then 1.2 in Weinreich's lecture. A wound string's
  winding adds up to 0.4 dB a second (0.05 s⁻¹, an estimate, as on the
  Electric Grand). So C2 loses 0.09 s⁻¹ by itself, where Bensa et al. (2003)
  measured 0.25 on a grand with its soundboard draining it too (tested).
* **Sympathetic strings**: every other key meets the same bridge, and while its
  damper is up (the pedal down, the key held, or the top keys, which have no
  dampers) it rings along. Each string's motion splits, by superposition, into
  what its own hammer started (its voice, as above) and what the others drive:
  a *group* per key, its unison's in-phase motion (couplings √ν c, draining
  at ν c²/2 as the voice's bridge drains it), its lowest 16 partials below
  4 kHz. A group feels the bridge velocity S = Σ c q̇ of every voice and every
  other group, times κ (*Sympathetic resonance*: the share of the bridge's
  motion one string feels from another's, 1 if they all met it at one point),
  and never its own key's voice. Its own bridge loss is in its decay rate, so
  the strings also take back what they give, and for κ ≤ 1 they only lose
  energy (a native test checks it). Hold C4 and strike C3: C4's partials sit
  on C3's even ones and it rings along about a thousand times as strongly as
  C♯4 would (in energy), about 30 dB under the attack. With the pedal down,
  848 partials run, about one and a half times what four sustained notes cost;
  with it up, only the undamped treble's. The pedal also takes a little level
  from a note (under 1 dB at 25 %): what it shares with strings in antiphase
  stays there. The page offers every key's data to the engine in the
  background, so the groups are ready before the pedal goes down.
* **Half-pedalling**: with a MIDI pedal that sends where it stands (CC64, 0 to
  127), the felts can rest part way, and the notes die away slowly under them
  instead of stopping while the other strings ring along less. A string that
  swings wide enough to reach them is braked until it falls short of them, and
  then rings on. The first three tenths of the pedal's travel are free; from
  there to seven tenths it takes up the weight that presses the felts 0.5 mm
  into the strings, and then it lifts them clear. The felt is a hammer's, F =
  K [δ³ + α d(δ³)/dt], so what it takes from a small swing falls as the square
  of what is left of its compression, and once clear it takes only from a
  swing wide enough to reach it: the damper's rate is multiplied by (1/π) ∫
  cos²θ (a sin θ − h)² dθ over the contact, h the felt's face over the string
  at rest and a the swing there, in units of those 0.5 mm. Lehtonen, Askenfelt
  and Välimäki measured three such stages on a grand piano, a free decay, a
  braked one and a free one again ([2009](https://doi.org/10.1121/1.3162438)).
  The 0.5 mm and the shares of the travel are choices, and the felt's
  stiffness, which would sharpen the string a little while it touches, is left
  out. Space, and a pedal that is only a switch, send the ends alone.
* **Torsion pickup**: torsion does not move the bridge's vertical channel. It
  is heard as the edge force of its torque at the bridge, the torque divided
  by the half-width there (*Torsion pickup* sets its level). A real bridge
  takes up only the couple, which rocks it over a few centimetres of its height
  and of the board, some 25 dB weaker; the level is raised so that you can hear
  the twist.
* **Tension modulation** (Kirchhoff–Carrier): a hard blow stretches the
  string, so its tension rises by ΔT = (EA/2L)·∫u_x² dx and every partial goes
  sharp, then glides back as the vibration decays. In modal form
  ∫u_x² = Σ g_n q_n², where g_n = ∫φ_n′² dx is mode n's stretch weight; it is
  also how much its ω² rises per newton of tension (k²/μ for a uniform
  string's sine modes; for a tapered member the Ritz shape's sum, without the
  small cross terms). Each unison string has its own ΔT, from both bending
  families; torsion does not stretch the core and does not feel it. ΔT
  enters each mode's recursion coefficient every sample, to first order, and
  is held below T/10 so the step stays stable. The core carries the stretch
  (A is the core's area; a winding adds mass, not stiffness). On one C3
  string at 5 m/s the second partial starts 5 ¢ sharp and is within about
  1 ¢ after 1.8 s; at 0.5 m/s it does not move (tested). Once ΔT has fallen below
  10⁻⁵ T (a hundredth of a cent) the voice runs linear again until the next
  blow, so a held chord costs what it did; while it glides a voice costs
  about a third more. *Tension modulation* under *String* switches it off.
* **Longitudinal modes and phantom partials** (Bank & Sujbert 2005): the
  stretch is not the same all along the string, and it travels as
  longitudinal waves, which ring at k·f_L with f_L = √(EA/μ)/2L, about 14–17
  times the pitch on the steel scale (f_L/f₁ ≈ √(EA/T); A0's first is at
  378 Hz, G1's at 704 Hz, A4's at 6.4 kHz). The longitudinal equation
  μ ξ_tt = EA ξ_xx + (EA/2)(u_x²)_x drives mode k with the k-th cosine
  coefficient of the strain, G_k = (1/L)∫u_x² cos(kπx/L) dx, which for sine
  modes is Σ √(g_n g_{n+k}) q_n q_{n+k}/L over pairs k apart: each pair drives
  it at the sum and the difference of their frequencies. Mode k responds as
  a resonator H_k with unit gain below k·f_L, and the bridge feels the tension
  there beyond the uniform ΔT above, ΔF = EA Σ (−1)^k (G_k − H_k): nothing far
  below a mode (the stretch is uniform there, which is tension modulation),
  a peak at it, the local pull of u_x(L)² above it. So between a bass note's
  partials come the sums of pairs (f_n + f_{n+1} near the odd longitudinal
  modes, f_n + f_{n+2} near the even ones), louder near each k·f_L and
  growing as the square of the blow; with stiffness they fall between the
  harmonics. The engine runs the modes below 8 kHz (up to eight), from each
  bending family's lowest 24 partials, summed over the unison (which move
  nearly together) and leaving out pairs that sum below a quarter of a
  mode's frequency (24 dB down and more), with Q = 150 (the bridge takes
  longitudinal waves far better than transverse ones). The force is heard
  through the vertical channel, not fed back to the strings. How much of it
  the board takes up is the model's choice, set so that a forte G1 (5 m/s)
  has its strongest longitudinal component between 1 and 2 kHz about as
  loud as the partials beside it, as Bank & Sujbert show for a measured G1;
  *Longitudinal modes* scales it (off for none). They fade up the keyboard:
  at A4 they are 55 dB under the strongest partial, and above about C7 no
  mode is below 8 kHz. A forte bass note costs about a third more; over a
  passage, about a fifth (`tools/bench.mjs`).
* **Soundboard and room**: synthetic impulse responses (dense plate modes and
  a diffuse tail), applied with ConvolverNodes.

The model and engine are written in C++ and run as WebAssembly on this page:
the page builds each key's modes with its own WebAssembly model and sends them
with the note, and the views (info panel, cross-section, slow motion,
partials) call that model too. Ten notes take about 5 % of a core.

The tension of each key is not set by hand. As a piano tuner would, the model
retunes it so the fundamental of whichever bending axis faces the hammer
lands on equal temperament. Lengths, gauges and bass winding follow a
smoothed concert-grand scale (A0 ≈ 2 m … C8 ≈ 5 cm, ~700–1600 N). The info
panel reports what that costs: tension, stress as a fraction of breaking
strength (it tells you if your string would snap), inharmonicity, and wave
speeds.

## What happens when the string becomes a ribbon

All comparisons keep the **same cross-sectional area** (same mass per length),
so the pitch, tension and hammer are unchanged; only the shape differs. The
numbers below are for C4 and come from the model:

| member | B (axis facing hammer) | B (other axis) | 10th partial | torsion f₁ / f₁ |
|---|---|---|---|---|
| round wire | 4.4e-4 | same | +37 ¢ | 9.8 |
| square bar | 4.6e-4 | same | +39 ¢ | 9.0 |
| triangular bar | 5.3e-4 | same | +45 ¢ | 7.6 |
| ribbon 12 : 1, face-on | 3.8e-5 | 5.5e-3 | +3 ¢ | 1.87 |
| ribbon 40 : 1 | 1.2e-5 | 1.8e-2 | +1 ¢ | 1.11 |
| ribbon 12 : 1, tapered 19 : 1 | — | — | +102 ¢ | 1.69 |

1. **Square and triangular bars sound almost exactly like wire.** Any
   cross-section with three-fold or higher rotational symmetry has an
   *isotropic* second-moment tensor (I₁ = I₂, whichever way it is rotated). So
   there is no preferred bending direction and no polarization splitting. The
   only change is the size of the stiffness at equal mass: ×4π/12 = 1.047 for
   the square and ×2π/3√3 = 1.21 for the triangle. That stretches the overtones
   by a few cents. Their torsional modes are a little slower, but sit at
   7–10× f₁, mostly out of the way.
2. **A flat ribbon is two instruments.** Bending across the thin direction is
   ~10× *less* stiff than the wire. Struck face-on, it is purer and more
   harmonic than a piano string, closer to a harp. Bending across the wide
   direction is ~12× *more* stiff: roll the ribbon (ψ ≠ 0) and the hammer also
   drives a second partial series stretched by hundreds of cents, a full
   octave sharp by about the 23rd partial. The result is metallic and
   bell-like. Edge-on (ψ = 90°), it is all bell, and the easy-axis partials,
   which the hammer cannot reach, are not computed at all.
3. **Twisting is where ribbons really differ.** For a thin ribbon,
   `c_θ² ≈ 4(t/w)² G/ρ + c_T²`, so torsional waves slow down toward the
   transverse speed as the ribbon thins. An off-centre strike adds a second,
   harmonic series at an *irrational* ratio to the first: 1.87 for 12:1, which
   sounds clangorous. At 40:1 the ratio approaches 1, so the two families nearly
   coincide and beat against each other, like a chorus. The twist can reach
   tens of degrees (watch the slow-motion view).
4. **A tapered ("triangular") ribbon is inharmonic even with no stiffness.**
   Its mass per length varies along the string, so the partials are no longer
   integer multiples: f₂ is already ~56 ¢ sharp of 2f₁.
5. **Material matters most for torsion.** Unidirectional carbon fibre is stiff
   in tension but soft in shear (G ≈ 5 GPa), so even a 12:1 carbon ribbon
   has its torsion at ~1.3 × f₁.

## What to listen for

`examples/piano/` has thirteen strings and strikes, most of them among the
presets, playing the same phrase: an arpeggio from C3 to C6, then a chord
held over C2. Every file has the same gain, so loudness compares honestly. The cents are the 10th partial's
stretch above 10 f₁ at C4, from the model.

1. **Concert grand (steel wire), Square bar, Triangular bar** (00–02): almost
   the same sound, +37, +39 and +45 ¢. The bars bend alike in every
   direction and are only a little stiffer at equal mass.
2. **Ribbon, face-on** (03): purer and more harmonic than the wire, close to
   a harp (+3 ¢).
3. **Ribbon, twisted by an off-centre strike** (04): a second, torsional
   series at 1.87 times the first, which sounds clangorous.
4. **Ribbon, rolled 30°** (05): the hammer also drives the stiff axis, a
   series stretched by hundreds of cents: metallic and bell-like.
5. **Ribbon, edge-on** (06): all bell.
6. **Thin ribbon 40 : 1** (07): torsion at 1.11 times the pitch, so the two
   families nearly coincide and beat, like a chorus.
7. **Triangular (tapered) ribbon** (08): inharmonic even without stiffness:
   f₂ is already about 56 ¢ sharp of 2 f₁.
8. **Carbon-fibre ribbon** (09): soft in shear, so its torsion sits at about
   1.3 × f₁ even at 12 : 1.
9. **Nylon strings** (10): +30 ¢.
10. **Hammer at the middle** (11): the strike is at a node of every even
    partial, so they vanish and the note turns hollow.
11. **Thick, stiff wire** (12): +166 ¢, and the 20th partial is +533 ¢, more
    than a fourth sharp: very inharmonic.

Regenerate the demos with `node tools/render-piano.mjs`. Run the tests with `node test/piano-tests.mjs`.

## Files

```
index.html, style.css     UI (this folder)
src/materials.js          materials, cross-section shapes, note names (the C++ model's inputs, for the controls and views)
src/piano-instrument.js   the instrument without its page: parameters, the WebAssembly engine, output chain
src/main.js               UI, keyboard / MIDI, focus-key analysis
src/viz.js                slow-motion 3D view, partial spectrum / inharmonicity, cross-section
src/piano-wasm.js         the engine and model as WebAssembly (wasm/piano.wasm; in the browser through ../shared/worklet.js)
../native/instruments/piano/  the C++ port: model, engine, generated tables, reference (plugins and WebAssembly)
../shared/impulses.js     synthetic soundboard and room impulse responses
src/params.js             every parameter, with ranges, hints and presets
../test/piano-tests.mjs   physics + engine checks:  node test/piano-tests.mjs
../tools/render-piano.mjs offline renders of the demos
```

## Simplifications

* **Longitudinal modes, one way.** They are driven by the transverse motion
  and heard, but do not act back on it (Bank & Sujbert drop that too), nor
  couple to torsion in a ribbon. Pairs are taken as for a uniform string's
  sine modes (a tapered member's small cross terms are left out), the
  unisons share one longitudinal force, and the board's share of it is a
  calibration rather than a measured bridge geometry.
* **Sympathetic strings are simpler than sounding ones.** A key that rings
  along is its unison's in-phase motion only, its lowest 16 partials below
  4 kHz, without torsion or tension modulation. Every key meets the bridge at
  one point, scaled by *Sympathetic resonance*, so the bass and treble ends of
  a long bridge couple as strongly as neighbours.
* **Symmetric sections only.** For non-equilateral triangles the shear centre
  moves off the centroid, which would couple bending to torsion. Euler–Bernoulli
  bending (no shear or rotary inertia) is fine for these slender members.
* **The leans are fitted to one published string**, not measured on a hammer or
  a bridge, and are the same on every key. On a ribbon, whose face the felt
  meets squarely, they are left out. The bridge's give sideways is a steady
  share of its give up and down; on a real one both rise and fall with every
  mode of the board.
* **The twist's own loss is a guess**: a constant and a term in ω², the same for
  every material, times *Torsional loss*.
* The soundboard is a stand-in impulse response, not a modelled plate.
* **The lowest notes are band-limited.** Each motion family keeps at most 140
  partials, to save CPU. With *Highest partial* at 12 kHz the cap binds from
  A0 to A1: A0's stretched partials stop at 5.6 kHz, C1's at 6.6 kHz. The
  info panel shows the partial count and the highest partial for each key.
* CPU: ~1.7 ns per mode per sample; the engine caps the oscillator count and
  steals the quietest voices. If the CPU pill turns red, lower **Highest
  partial** or **Strings per note**.

## Quality

The Quality setting (for phones and older computers) keeps High as described
here. Medium strikes each string with fewer modes, none above 7 kHz (but every family's first
eight, which carry the treble's tone) and none past the 80th partial, the faint top of the bass, and
lets only the eight lowest swing sideways; it holds a smaller share of the oscillator budget, lets a
dying voice go a little sooner, and gives each sympathetic string only its three lowest partials; its
longitudinal modes are the first two, from 12 partials. Low stops at 5 kHz and the 56th partial
(four sideways), holds a third of the budget and turns the sympathetic strings and the longitudinal
modes off (what still rings fades as if damped). A
note keeps its pitch and level; you hear a little less sparkle in the bass and treble, and with the
pedal down less of the halo of strings ringing along, so a pedalled note also loses a little less to
them and sounds up to about 1.5 dB louder at Low.

## Prior art and references

### The original instrument

Bartolomeo Cristofori built the first pianos in Florence for the Medici
court. A Medici inventory of 1700 already lists one, and Scipione Maffei
described its hammer action in the *Giornale de' letterati d'Italia* in
1711. Three of Cristofori's pianos survive, dated 1720, 1722 and 1726.

* Pollens, S. (2022). "The Invention of the Piano." In *A History of
  Stringed Keyboard Instruments*, Cambridge University Press, 313–361.
  [doi:10.1017/9781108379915.007](https://doi.org/10.1017/9781108379915.007)
* [Grand piano, Bartolomeo Cristofori, Florence, 1720](https://www.metmuseum.org/art/collection/search/501788)
  (The Metropolitan Museum of Art, New York).
* [Hammerflügel, Bartolomeo Cristofori, Florence, 1726](https://mfm.uni-leipzig.de/fr/ausgewaehlte-exponate/exponate/cristofori.php)
  (Museum für Musikinstrumente der Universität Leipzig).

### The physics

**Stiff strings and inharmonicity**

* Shankland, R. S. & Coltman, J. W. (1939). "The departure of the overtones
  of a vibrating wire from a true harmonic series." *J. Acoust. Soc. Am.*
  10, 161–166. [doi:10.1121/1.1915971](https://doi.org/10.1121/1.1915971)
* Schuck, O. H. & Young, R. W. (1943). "Observations on the vibrations of
  piano strings." *J. Acoust. Soc. Am.* 15, 1–11.
  [doi:10.1121/1.1916221](https://doi.org/10.1121/1.1916221)
* Young, R. W. (1952). "Inharmonicity of plain wire piano strings."
  *J. Acoust. Soc. Am.* 24, 267–273.
  [doi:10.1121/1.1906888](https://doi.org/10.1121/1.1906888)
* Fletcher, H. (1964). "Normal vibration frequencies of a stiff piano
  string." *J. Acoust. Soc. Am.* 36, 203–209.
  [doi:10.1121/1.1918933](https://doi.org/10.1121/1.1918933). The
  inharmonicity coefficient B.
* Conklin, H. A. (1996). "Design and tone in the mechanoacoustic piano.
  Part III. Piano strings and scale design." *J. Acoust. Soc. Am.* 100,
  1286–1298. [doi:10.1121/1.416017](https://doi.org/10.1121/1.416017)

**Hammer and felt**

* Hunt, K. H. & Crossley, F. R. E. (1975). "Coefficient of restitution
  interpreted as damping in vibroimpact." *J. Appl. Mech.* 42, 440–445.
  [doi:10.1115/1.3423596](https://doi.org/10.1115/1.3423596). A nonlinear
  contact force whose damping grows with the compression.
* Boutillon, X. (1988). "Model for piano hammers: Experimental
  determination and digital simulation." *J. Acoust. Soc. Am.* 83, 746–754.
  [doi:10.1121/1.396117](https://doi.org/10.1121/1.396117)
* Askenfelt, A. & Jansson, E. V. (1990). "From touch to string vibrations.
  I: Timing in the grand piano action." *J. Acoust. Soc. Am.* 88, 52–63.
  [doi:10.1121/1.399933](https://doi.org/10.1121/1.399933). Includes the
  hammer–string contact times quoted above. Parts II (*J. Acoust. Soc. Am.*
  90, 2383–2393, 1991,
  [doi:10.1121/1.402043](https://doi.org/10.1121/1.402043)) and III
  (93, 2181–2196, 1993,
  [doi:10.1121/1.406680](https://doi.org/10.1121/1.406680)) follow the key,
  hammer and string.
* Chaigne, A. & Askenfelt, A. (1994). "Numerical simulations of piano
  strings. I. A physical model for a struck string using finite difference
  methods." *J. Acoust. Soc. Am.* 95, 1112–1118.
  [doi:10.1121/1.408459](https://doi.org/10.1121/1.408459). And "II.
  Comparisons with measurements and systematic exploration of some
  hammer-string parameters." 95, 1631–1640.
  [doi:10.1121/1.408549](https://doi.org/10.1121/1.408549). The source of
  the C2 and C4 felt values.
* Stulov, A. (1995). "Hysteretic model of the grand piano hammer felt."
  *J. Acoust. Soc. Am.* 97, 2577–2585.
  [doi:10.1121/1.411912](https://doi.org/10.1121/1.411912)
* Conklin, H. A. (1996). "Design and tone in the mechanoacoustic piano.
  Part I. Piano hammers and tonal effects." *J. Acoust. Soc. Am.* 99,
  3286–3296. [doi:10.1121/1.414947](https://doi.org/10.1121/1.414947)

**Coupled strings and the bridge**

* Lehtonen, H.-M., Askenfelt, A. & Välimäki, V. (2009). "Analysis of the
  part-pedaling effect in the piano." *J. Acoust. Soc. Am.* 126(2), EL49–EL54.
  [doi:10.1121/1.3162438](https://doi.org/10.1121/1.3162438): what a string
  does under a grand piano's dampers part way.
* Weinreich, G. (1977). "Coupled piano strings." *J. Acoust. Soc. Am.* 62,
  1474–1484. [doi:10.1121/1.381677](https://doi.org/10.1121/1.381677). The
  double decay and the aftersound.
* Weinreich, G. (1990). "[The coupled motion of piano
  strings](https://www.speech.kth.se/music/5_lectures/weinreic/motion.html)."
  In *Five Lectures on the Acoustics of the Piano* (below): the decay of one
  string, of two, and of the same string beside one that was not struck.
* Baxandall, A. R., Brown, I. S. & Gough, C. E. "[Vibrations of piano strings
  and coupling to the
  soundboard](https://www.ioa.org.uk/system/files/publications/AR%20BAXANDALL%20IS%20BROWN%20CE%20GOUGH%20VIBRATIONS%20OF%20PIANO%20STRINGS%20AND%20COUPLING%20TO%20THE%20SOUNDBOARD.pdf)."
  *Proc. Institute of Acoustics*, 331–334. A single string's two modes: neither
  quite upright, one hardly damped by the board, their pitches a peak's width
  apart either way.
* Gough, C. E. (1981). "The theory of string resonances on musical
  instruments." *Acustica* 49, 124–141.
* Conklin, H. A. (1996). "Design and tone in the mechanoacoustic piano.
  Part II. Piano structure." *J. Acoust. Soc. Am.* 100, 695–708.
  [doi:10.1121/1.416233](https://doi.org/10.1121/1.416233)

**Losses in the string**

* Woodhouse, J., Manuel, E. K. Y., Smith, L. A., Wheble, A. J. C. & Fritz, C.
  (2012). "Perceptual thresholds for acoustical guitar models." *Acta Acustica
  united with Acustica* 98, 475–486.
  [doi:10.3813/AAA.918531](https://doi.org/10.3813/AAA.918531). Its Table I
  has the loss factors of nylon and steel strings in tension and in bending.

**Tension modulation**

* Kirchhoff, G. (1883). *Vorlesungen über Mechanik*. Teubner, Leipzig: the
  string whose tension follows its mean stretch.
* Carrier, G. F. (1945). "On the non-linear vibration problem of the
  elastic string." *Q. Appl. Math.* 3(2), 157–165.
  [doi:10.1090/qam/12351](https://doi.org/10.1090/qam/12351)

**Torsional and longitudinal waves**

* Gillan, F. S. & Elliott, S. J. (1989). "Measurement of the torsional modes
  of vibration of strings on instruments of the violin family." *J. Sound
  Vib.* 130, 347–351.
  [doi:10.1016/0022-460X(89)90562-2](https://doi.org/10.1016/0022-460X%2889%2990562-2)
* Giordano, N. & Korty, A. J. (1996). "Motion of a piano string:
  Longitudinal vibrations and the role of the bridge." *J. Acoust. Soc. Am.*
  100, 3899–3908. [doi:10.1121/1.417219](https://doi.org/10.1121/1.417219)
* Conklin, H. A. (1999). "Generation of partials due to nonlinear mixing in
  a stringed instrument." *J. Acoust. Soc. Am.* 105, 536–545.
  [doi:10.1121/1.424589](https://doi.org/10.1121/1.424589). Phantom
  partials.
* Bank, B. & Sujbert, L. (2005). "Generation of longitudinal vibrations in
  piano strings: From physics to sound synthesis." *J. Acoust. Soc. Am.*
  117, 2268–2278. [doi:10.1121/1.1868212](https://doi.org/10.1121/1.1868212)

**Methods and overviews**

* Ritz, W. (1909). "Über eine neue Methode zur Lösung gewisser
  Variationsprobleme der mathematischen Physik." *J. reine angew. Math.*
  135, 1–61. [doi:10.1515/crll.1909.135.1](https://doi.org/10.1515/crll.1909.135.1).
  The Rayleigh–Ritz method used for tapered members.
* Morrison, J. D. & Adrien, J.-M. (1993). "MOSAIC: A framework for modal
  synthesis." *Computer Music J.* 17(1), 45–56.
  [doi:10.2307/3680569](https://doi.org/10.2307/3680569)
* *[Five Lectures on the Acoustics of the Piano](https://www.speech.kth.se/music/5_lectures/)*
  (1990). Royal Swedish Academy of Music. Lectures by H. A. Conklin,
  A. Askenfelt & E. Jansson, D. E. Hall, G. Weinreich and K. Wogram.
* Fletcher, N. H. & Rossing, T. D. (1998). "The Piano." Ch. 12 of *The
  Physics of Musical Instruments*, 2nd ed., Springer, 352–398.
  [doi:10.1007/978-0-387-21603-4_12](https://doi.org/10.1007/978-0-387-21603-4_12)

### Earlier models and syntheses of the piano

**Academic**

* Fletcher, H., Blackham, E. D. & Stratton, R. (1962). "Quality of piano
  tones." *J. Acoust. Soc. Am.* 34, 749–761.
  [doi:10.1121/1.1918192](https://doi.org/10.1121/1.1918192). Piano tones
  resynthesised from up to 100 partials and compared with real ones by a
  listening jury.
* Hiller, L. & Ruiz, P. (1971). "Synthesizing musical sounds by solving the
  wave equation for vibrating objects: Part 1." *J. Audio Eng. Soc.* 19,
  462–470. Finite-difference synthesis of string tones.
* Chaigne & Askenfelt (1994), above: a finite-difference piano string
  struck by a nonlinear felt hammer.
* Smith, J. O. & Van Duyne, S. A. (1995). "Commuted piano synthesis."
  *Proc. Int. Computer Music Conf.*, Banff, 319–326.
  [Overview](https://ccrma.stanford.edu/~jos/pasp/Commuted_Piano_Synthesis.html).
  Digital-waveguide strings, with the soundboard folded into the
  excitation.
* Bank, B., Avanzini, F., Borin, G., De Poli, G., Fontana, F. & Rocchesso,
  D. (2003). "Physically informed signal processing methods for piano sound
  synthesis: a research overview." *EURASIP J. Adv. Signal Process.* 2003,
  464536. [doi:10.1155/S1110865703304093](https://doi.org/10.1155/S1110865703304093)
* Bensa, J., Bilbao, S., Kronland-Martinet, R. & Smith, J. O. (2003). "The
  simulation of piano string vibration: From physical models to finite
  difference schemes and digital waveguides." *J. Acoust. Soc. Am.* 114,
  1095–1107. [doi:10.1121/1.1587146](https://doi.org/10.1121/1.1587146)
* Giordano, N. & Jiang, M. (2004). "Physical modeling of the piano."
  *EURASIP J. Adv. Signal Process.* 2004, 981942.
  [doi:10.1155/S111086570440105X](https://doi.org/10.1155/S111086570440105X)
* Bilbao, S. (2009). *Numerical Sound Synthesis: Finite Difference Schemes
  and Simulation in Musical Acoustics*. Wiley.
  [doi:10.1002/9780470749012](https://doi.org/10.1002/9780470749012)
* Bank, B., Zambon, S. & Fontana, F. (2010). "A modal-based real-time piano
  synthesizer." *IEEE Trans. Audio Speech Lang. Process.* 18, 809–821.
  [doi:10.1109/TASL.2010.2040524](https://doi.org/10.1109/TASL.2010.2040524)
* Chabassier, J., Chaigne, A. & Joly, P. (2013). "Modeling and simulation
  of a grand piano." *J. Acoust. Soc. Am.* 134, 648–665.
  [doi:10.1121/1.4809649](https://doi.org/10.1121/1.4809649)

**Commercial and software**

* [Pianoteq](https://www.modartt.com/pianoteq) (Modartt, 2006): a piano
  computed in real time from a physical model of hammers, strings and
  soundboard.
* [V-Piano](https://www.roland.com/global/products/v-piano/) (Roland, 2009):
  a hardware piano whose sound is modelled rather than sampled.
* [Piano V](https://www.arturia.com/products/software-instruments/piano-v/overview)
  (Arturia): a software piano that simulates the physics and acoustics of
  the instrument.
* [Modalys](https://support.ircam.fr/docs/Modalys/3.3/co/Introduction.html)
  (IRCAM): a modal-synthesis program for strings, plates and tubes, first
  developed as MOSAIC by J.-M. Adrien.
