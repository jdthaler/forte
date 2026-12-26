# 2d CFTs

Every key is a small ring made of a **two-dimensional conformal field theory**, and its sound is
the ring's energy spectrum. A conformal field theory has no scale of its own: put on a ring, its
states have energies set by the ring's size alone, each a pure number **Δ** (its scaling
dimension) times one quantum, 2πħv/L. The ring under each key is sized so that its lightest state
is the key's note, and every other state sounds at Δ/Δ_gap times it. A strike heats the ring: the
energy it leaves is shared out among the states at the temperature whose mean energy that is, and
each line is as loud as the energy its states hold. A soft strike fills only the lightest states,
and the note is plain; a hard one brings in heavier and heavier states, and the note brightens and
melts into a crowd of lines. Held, the ring cools, the heavy states first, and the note ends on its
lightest line alone.

The theories are every unitary one with central charge **c = 1**, the catalog that Ginsparg drew
in 1988 and Eberhardt and Levine proved complete in 2026: the free boson on a circle of radius R, a
whole line of theories; the same boson on the circle folded in half (the orbifold), another line;
and three isolated theories, SU(2) at level 1 divided by the rotations of the tetrahedron, the
octahedron and the icosahedron. Below c = 1 come the **minimal models**, every unitary theory
there is, from the Ising model (c = ½) up: sixty of them, each a chord. Above it, up to c = 3/2,
come the ninety-six theories known there: the ℤ_k parafermions, the N = 1 superconformal minimal
models, two W₃ minimal models, two cosets of SU(2)s, and pairs of minimal models. The radius is a slider and the mod wheel: the
lines move against each other as it turns, harmonic at the self-dual point and at every rational
R², a bell elsewhere; R and 1/R are one theory (T-duality), so the slider goes from R = 1 out. Two pickups round the ring hear each
state's **spin** (its momentum round the ring), and the ring can **turn**, heating the states that
spin with it, or have a **flux** threaded through it, sliding its momenta apart. The Ising model and the Dirac point can leave criticality with a **mass**, their lines turning into a gas of particles. Or the strike can be a **local operator** instead of heat: the energy density, the
marginal operator or the theory's lightest operator, struck into the ring cold or already warm, and
heard through the states it makes; or the ring can be held in a **boundary state** and let go (a
quench), heard through the spinless states that boundary state holds. Or the ring can be cut open
into an **open strip** with a boundary state at each end, its states the open strings stretched
between them, its chord the fusion of its two ends. And any of them can be heard in its **S-dual
channel**, the same partition function with space and time swapped: a hot ring as the cold one
with its Z, a quench as the strip between two copies of its boundary state. And the circle can be
**gauged** part of the way to its orbifold, its reflection X → −X made a gauge symmetry by degrees:
the states it turns over fade as the twisted strings come in. A quench spreads, too: let go, the
ring is correlated only inside a **light cone** that grows from every point at the speed of light,
and with the pickups apart its sound starts wide and draws into the middle as the front reaches
them. And past every named theory there is the **generic** one, any c from 1 to 1000: only the
stress tensor's family and its modular image, what every theory of that c has, struck by T + T̄ or
by Λ, the one probe whose sound c shapes;
at large c it is three-dimensional gravity's, and warming it past kT = 1/2π forms a black hole,
whose arrival brings the note itself in. Or the keyboard can be the theory itself (**Mode:
Primaries**): one ring, and each key one of its primaries, so that a rational theory is a finite
keyboard, the Ising model's three keys 𝟙, σ and ε. Or held keys can climb the theory's spectrum
step by step, one primary after another (**Mode: Arpeggio**). Or the ring can answer you: it holds a
primary, each key you strike fuses with it, and what they make is its reply (**Mode: Fusion**); or it hears
your phrase out and gives it back moved by a conformal map (**Mode: Canon**); or it answers each note with the
same torus turned on its side, or with its T-dual (**Mode: Mirror**). Nothing is sampled: every line is a state of the
theory, counted exactly.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/2dcft/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (88 rings, A0–C8): strike that key's ring |
| `←` `→` | octave |
| `↑` `↓` | velocity: the energy a strike leaves goes as its square |
| `Space` | the pedal: the dampers stay off, and the rings cool only at their own rate |
| MIDI | notes, velocity, sustain pedal (CC64); the mod wheel (CC1) is the radius, from the preset's out to R = 8; pitch bend sizes every ring (2 semitones); aftertouch is a heater under a held key's ring; release velocity sets how fast the damper comes down; MPE: each note's own bend (24 semitones), its own ring turned by slide (CC74, signed from where the finger lands: up to 0.6 v added to Rotation's at the key's top end and taken away at its bottom, so it turns one way or the other) or, with Slide on Flux in MPE and faders, up to half a flux quantum more or less threaded through it, or, set to Mass, up to 2 added to its μ = mL/2π or taken away, and its own heater |

## Where to start

Eleven presets, each a different idea, in the order to try them. Hold A3 (`N` on the computer keys),
softly and then hard, before moving on.

| Preset | What to hear | More |
|---|---|---|
| Golden radius: a bell | the instrument as it opens: a plain note when soft, a crowd of inharmonic lines when hard, the heavy ones dying first | §3, §5 |
| Self-dual point: SU(2) × SU(2) | the same boson at R = 1, every line a harmonic of the note; now turn the Radius (or the mod wheel) and hear it come apart | §6 |
| Ising model: c = ½ | the simplest theory there is, three primaries: the note, and lines at 8, 9, 16, 17 … × it | §1 |
| Energy density on the vacuum: a missing fundamental | an operator instead of heat: lines at 2, 3, 4 … × a note that isn't there | §8 |
| Quench: a brane on the circle | a boundary state let go: lines at 1, 4, 9 … × the note | §8 |
| Generic c = 1000 just under Hawking–Page, then just over | a black hole forming: the note is missing below the transition and comes in above it | §17 |
| Primaries: the Ising model's three keys | the theory as a keyboard: middle C and the two keys after it are 𝟙, σ and ε | §19 |
| Arpeggio: up the golden circle's spectrum | hold one key, then a chord: the primaries strike the held rings one after another | §20 |
| Fusion: the Ising model, σ × σ = 𝟙 + ε | strike C♯4 (σ) again and again, leaving room: the ring answers 𝟙 or ε when it held σ, and σ when it held either | §21 |
| Canon: your phrase, an octave up and twice as fast | play a short phrase and stop: half a second later the ring plays it back as a tape at double speed would | §22 |
| Mirror: S, how hard you play is how high it answers | strike one key softly, then harder and harder: the answer starts under the note and climbs two octaves over it | §23 |

The Tour, in the header, plays through the first eight sections' ideas in eight steps. The rest of
these notes is the physics, section by section, to look things up in.

## The controls

The controls come in five groups. The first is how the keyboard plays; each of the others is one part
of the physics, and drawn by a view:

* **The mode**: what a key is, and what plays. **Ring sizes**: each key a ring of its own, struck as
  the Probe says. **Primaries**: one ring, which the Ring note sizes, and each key one of its
  primaries (§19). **Arpeggio**: each held key a ring of its own, struck by the primaries one after
  another, with the steps' rate, order, reach and length under it (§20). **Fusion**: Primaries'
  keyboard, and the ring answers each strike with a primary it makes with the one it holds, Answer
  after and Answer length under it (§21). **Canon**: Ring sizes' keyboard, and the ring gives your
  phrase back through the conformal map Answer picks, with that map's own setting under it, and When
  and Answer after for the time it comes (§22). **Mirror**: Ring sizes' keyboard, each ring closed and
  heated, and each strike answered by the same torus turned the way Duality says, or by its T-dual (§23).
  In these last three Answer after sits above the keys too, to change as you play.
* **The theory** (drawn by Theory space): which conformal field theory the ring is made of.
  Family picks a family of theories, Named theory any theory in it with a name of its own, and the
  family's sliders the rest: m and the Series for the minimal models, k, p or the coset levels past
  c = 1, the Radius and its Rational lock on the two lines, the Central charge c on the generic
  theory (§17). Two families go off the catalog's points: **Free fermions**, the Ising model and the
  Dirac fermion, which **Criticality** can give a **Mass** (off criticality is another theory, the
  massive one its mass flows to, §11), and **Circle, gauged toward its orbifold**, whose **Gauge**
  gauges the circle's reflection part of the way to the orbifold at the same radius (§15).
* **The ring** (drawn by Ring): where the ring sits and how it moves, whatever theory it is made of.
  Its Shape (a ring, or an open strip with a boundary at each end, §13), and on a strip the
  boundary condition at each of its ends (End a and End b: they decide which states the strip has
  at all, so they are part of it, as its shape is), the Channel it is heard
  in (as struck, or S-dual, §14), a flux threaded through it, its rotation, the temperature it is held at before a probe strikes it, and how fast it cools.
* **The key** (drawn by Lines and States): what a key does. Probe chooses how it strikes the ring
  (Heat, or the local operators the theory has, or a quench), and the controls under it which
  operator, or which boundary state a quench lets the ring go from (the state the strike
  prepares, not a boundary the ring has); then how long it acts, how hard the hardest strike is, the heater a
  press holds it at and the damper at key-up.
* **The pickups** (drawn by Ring): where the two ears listen, each its own way round from the strike
  point, and, when an operator strikes, what each reads: the operator or a descendant of it, and
  under T + T̄ an operator of its own (§8, the end). **Pickups** sets them independently, or makes the
  right a duplicate of the left or its mirror image. Under a quench, **Light cone** slows the front
  that spreads from the boundary state, so that the two ears are heard coming into step as it
  reaches them (§16).
* **MPE**: what a note's own slide (CC74) moves on its ring alone, up the key one way and down it
  the other: its rotation (§7), and where the theory has them a flux through it (§6) or its mass (§11).

**Menus choose, sliders move.** A setting means something only on some theories and some rings: a mass
only on a free fermion, a brane only where a ring is cut open or let go from one. So the settings are a
tree. The menus are its branches, each choosing among what the ones before it leave, and the sliders
are its leaves: they move within what the menus chose, and none of them, wherever it stands, shows or
hides another setting, or changes what a menu offers. What a menu's choice hides does nothing until it
shows again. So a slider can always be moved freely, by hand, by the mod wheel or by a host, and the
sound goes where it goes without a jump: the steps are at the menus, and at the sliders that pick a
whole number (m, a Cardy state, the Momentum m), one step at each.

| Menu | Offered | What it brings, and takes away |
|---|---|---|
| Mode: Primaries, Arpeggio, Fusion | always | the ring's or the steps' own controls; no strip, mass, gauge, flux or Probe |
| Mode: Canon | always | the answer's map, and the sliders of that map; the rest as in Ring sizes |
| Family: Circle, Orbifold | always | Radius, Rational lock; on the circle a flux |
| Family: Free fermions | always | Which fermion, Criticality |
| Criticality: With a mass | on a free fermion | Mass; a closed ring, heated |
| Criticality: With a mass, and a flux | on the Dirac fermion | Mass and Flux |
| Family: Circle, gauged toward its orbifold | always | Radius, Gauge; a closed ring, heated |
| Shape: Open strip | the two lines, the minimal models, the critical free fermions | a boundary condition at each end; no Probe, rotation or flux |
| Channel: S-dual | under Heat, on a strip, under a quench where there are strips | no flux; one boundary for both ends of a strip |
| Probe | each where the theory has it | its operator, or its boundary state |
| Place (End a, End b, a quench's) | on the orbifold | a brane stuck at an end of the segment, or free, and then its position |

The same theory can be met in two families, and has more in the one that is its own. The Ising model is
the minimal model m = 3, the ℤ₂ parafermions, the coset at k = l = 1; among the Free fermions it has its
mass, σ and ε struck into a warm ring and ε at a pickup, which its neighbours along those sliders do not
have, and which would come and go as m, k or l passed it. For the same reason a family that meets c = 1 at a
point of the orbifold line has there what its other members have, and none of the orbifold's own. The tests hold every
slider to this, in every configuration the menus make: no slider's move shows or hides anything, the
engine reads the settings as the page shows them, a hidden setting changes no sample, and no slider
makes the sound jump (halving its travel wherever the sound changes, down to a millionth of it).

**Probe** offers only what the theory has. The modulus is offered on the circle and the orbifold
(∂X∂̄X, which moves R) and on T, O and I (their only (1, 1) operator, Σ JᵃJ̄ᵃ); the minimal models
and the theories past c = 1 have nothing of the kind. A quench is offered wherever its boundary
states are built (everywhere but T, O and I), and a ring with a mass or a gauge is always heated.
Λ, the vacuum's next operator after T, is offered on every theory: the one probe whose sound c
shapes (§18).
"A primary" strikes with one of the theory's primaries: the primaries of its chiral algebra
(Virasoro's on a minimal model, the extended algebra's past c = 1, the vertex operators and twist
fields on the two lines), each of weights (h, h̄). **Named primary** chooses one by name where it has
one (σ and ε on the Ising model; σ, ε, X, Y, Z and the W currents on the three-state Potts model;
σ and τ on the orbifold; J⁺ on the circle at R = 1), with its weights, and starts with "The lightest",
cos(X/R) on the circle. On the orbifold it is the twist field σ by name, at every radius: past R = 2
cos(X/R) is lighter, and the strike would change from one to the other there. A slider that picks one of a few values (m, k, p, the coset levels, a Cardy
state's r and s, Momentum m and Winding n, Primary) clicks into each, marked on
its scale, and goes only as far as the theory lets it: Primary to the theory's own count (48 at
most), m on the E series only to 11, 12, 17, 18, 29 and 30, a Cardy state to its Kac table or graph.

The views choose too. Tap a theory in **Theory space** to play it (a point on the circle or the
orbifold line plays that line at the radius there, a named point exactly there), a cell of the Kac
table to strike with its primary, or a state in **States** to strike with the primary whose family
holds it. In **Ring**, drag either pickup round the ring, or tap the ring where one should go (the right half
for the right pickup, the left half for the left; duplicated or mirrored, either moves both). Ring shows the boundary conditions too, where they act, and
changes them there: an open strip's ends a and b at its cut, and the boundary state |B⟩ a quench lets the ring go
from in its middle. Tap a minimal model's tag for its next boundary state (‹ and › step back and on); tap a brane's
tag for the other kind, Dirichlet or Neumann, and drag its dial, a small drawing of the target, to move it round
(on the orbifold that frees a stuck brane, but heard S-dual, where it goes to the nearer end).
Places round a circle are angles in degrees, whichever circle it is: a pickup's round the ring from the strike point,
a brane's φ = X/R round the target from X = 0 (a brane position, a strip's or a quench's; a Neumann brane's Wilson line θ round the dual circle),
0° to 180°. When a primary strikes the ring, **States** circles its state, and the Kac table its cells.

**Ring temperature** shows where the warm sound is computed: under T + T̄ in every theory (§8:
the Virasoro algebra gives its lines warm); every probe on the circle (a free boson); on the
orbifold the modulus, the twist fields σ and τ (τ's ring held at 1.5 quanta
of its own note at most) and the cosines up to h, h̄ = 3/2 at the ring's radius; and σ and ε on the Ising
model, among the Free fermions. Elsewhere an operator probe strikes
a cold ring, since a warm one needs the operator's matrix elements between every pair of states the
heat fills: the theory's structure constants and its torus conformal blocks, which the model does
not have yet for the others (the heavier cosines, the other minimal models, T, O, I and the theories
past c = 1). A Radius that takes a cosine toward 3/2 cools its ring on the way, from 1.1 on, until at
3/2 it is cold, as the heavier ones are. Heat
and a quench set their own temperature.

## The physics

### 1. The catalog

A two-dimensional conformal field theory is fixed by its central charge c and its spectrum: the
scaling dimensions Δ = h + h̄ of its states, with their spins s = h − h̄ and how many there are of
each. The ones with c = 1, unitary and with a discrete spectrum, are all known.

**The circle.** A free boson X living on a circle of radius R. Its states are a lattice of
momenta m and windings n (how many times the field wraps the circle round the ring), each with a
tower of oscillations:

  h = (m/R + nR)²/4 + a,   h̄ = (m/R − nR)²/4 + b,   p(a)·p(b) states,

where a and b are the oscillator levels of the left and right movers and p is the partition
number (p(4) = 5: there are five ways to make four quanta of oscillation). So Δ = m²/2R² + n²R²/2
+ a + b, and the spin is s = mn + a − b. Radii here put the self-dual point at **R = 1**: there
the boson has an SU(2) × SU(2) symmetry, and **R and 1/R are the same theory** (T-duality:
momentum and winding change places). This is Ginsparg's r times √2, the convention of Eberhardt
and Levine.

**The orbifold.** The same boson with X and −X made one point, so the circle folds into a
segment. Half of the circle's states survive (the ones even under X → −X), and new twisted states,
pinned at the segment's two ends, join them; the lightest twisted state has Δ = ⅛ whatever R is.
Its partition function is a sum of circles' (Ginsparg's lectures, §8, in these radii):

  Z_orb(R) = ½ (Z_R + 2 Z_2 − Z_1).

The orbifold line meets the circle line at the **Kosterlitz–Thouless point**: the orbifold at R = 1
is the circle at R = 2. Further up it passes two Ising models side by side (R = √2), the ℤ₄
parafermions (√3) and the four-state Potts model (R = 2).

**The isolated theories.** SU(2)₁ (the circle at R = 1) has an SU(2) symmetry on each side, and
dividing it by a finite group of rotations gives a new theory. Dividing by a cyclic group gives the
circle at another radius, and by a dihedral group the orbifold; the three that are new are the
rotation groups of the **tetrahedron, the octahedron and the icosahedron**. They have no radius
and nothing to deform them: no currents, and a single marginal state. Their partition functions
are sums of circles' too (Eberhardt and Levine, eq. 3.65):

  Z_T = ½ (−Z_1 + Z_2 + 2 Z_3),   Z_O = ½ (−Z_1 + Z_2 + Z_3 + Z_4),   Z_I = ½ (−Z_1 + Z_2 + Z_3 + Z_5).

Their lightest states are a quantum rotor's ladders, Δ = m²/2n², one for each n-fold rotation axis
of the solid: the tetrahedron's lightest is Δ = 1/18 (its 3-fold axes), the octahedron's 1/32 (its
4-fold) and the icosahedron's 1/50 (its 5-fold).

Every count in these sums comes out a whole, non-negative number, the vacuum is unique, and the
partition function is the same at τ, τ + 1 and −1/τ (modular invariance); the tests check all
three, and the Ising, Dirac and SU(2)₁ points against their partition functions in Jacobi theta
functions.

**Below c = 1: the minimal models.** Every unitary theory with c < 1 is a minimal model
M(m + 1, m), c = 1 − 6/m(m + 1), m = 3, 4, 5 … (Friedan, Qiu and Shenker): ½ (the Ising model),
7/10 (tricritical Ising), 4/5, 6/7 … crowding in under 1. Each is built from finitely many
representations of the Virasoro algebra, the Kac table's, labelled (r, s) with 1 ≤ r ≤ m − 1 and
1 ≤ s ≤ m, (r, s) and (m − r, m + 1 − s) the same one:

  h_{r,s} = (((m + 1)r − ms)² − 1) / 4m(m + 1).

Each representation's states N levels above its primary are Rocha-Caridi's,

  d_{r,s}(N) = Σ_n [p(N − m(m + 1)n² − n((m + 1)r − ms)) − p(N − m(m + 1)n² − n((m + 1)r + ms) − rs)],

the null states taken out. A theory pairs left and right representations into a modular-invariant
partition function, Z = ½ Σ N_{rr′} N′_{ss′} χ_{r,s} χ̄_{r′,s′}, with N and N′ two of SU(2)'s
modular invariants, whose list Cappelli, Itzykson and Zuber found complete: the diagonal A series at
every m, the D series at every m ≥ 5, and the exceptional E₆, E₇ and E₈ at m = 11 and 12, 17 and 18,
29 and 30. The instrument has all sixty up to m = 30 (past that they crowd ever closer under c = 1).
Their h are whole numbers over 4m(m + 1), so every line is a whole multiple of one pitch: they are
chords. In the A series the lightest state is (2, 2), Δ = 3/2m(m + 1), and the states (r, r) stand
at (r² − 1)/3 times it whatever m is: 1, 8/3, 5, 8, 35/3 …; the other representations stand far
above, the further the larger m. The three-state Potts model is the D series at m = 5, and the
tests check its states against Cardy's list of its operators.

A heated minimal ring's Z(β) = Σ N N′ χ χ̄ is summed from the characters, level by level when the
ring is cool (β ≥ 2, in units of the energy per unit Δ) and through the modular S-matrix,
χ_a(β) = Σ_b S_ab χ_b(4π²/β), when it is hot, where the direct sum would need thousands of levels.
A heavy representation's S-transformed terms cancel to rounding (it lies far under the vacuum's), so
it is taken from the vacuum's character by Rocha-Caridi's form, χ_a = q^(h_a) Θ_a(q)/Π_k(1 − q^k), whose
product is every label's: χ_a = χ₀ e^(−βh_a) Θ_a/Θ₀, with

  Θ_{r,s}(q) = Σ_n [q^(Pn² + n((m + 1)r − ms)) − q^(Pn² + n((m + 1)r + ms) + rs)],   P = m(m + 1),

a sum of a few terms at any temperature. The tests check each label's character, the heavy ones
too, against its states summed level by level, Z against Z(τ) summed so, modular invariance of all
sixty to 1e-12, whole degeneracies, one vacuum, whole spins, a scalar lightest state, the Ising
model against the free Majorana fermion's (|θ₂| + |θ₃| + |θ₄|)/2|η|, and at high temperature
Cardy's ⟨Δ⟩ = c(π²/6β²)(…) + c/12. A minimal model has no radius: Radius, Rational lock and the mod wheel do nothing there. With
the Family at Minimal models or All 0 < c < 1 the Theory space view draws the sixty, m across and A, D and E down, and
beside them the Kac table of the one chosen, each (r, s) with its h: a cell is mint where the theory
pairs that representation with itself (a scalar field), orange where it pairs it with another (a
spinning field), half and half where it does both, and dim where the series leaves it out; the
lightest field is outlined. The pairs are the engine's own, the terms of its Z.

**Past c = 1: the theories known up to c = 3/2.** Above c = 1 there is no classification, and
none of a gap: the numerical bootstrap finds no theory just above 1 (Kousvos, Piazza and Vichi),
and the lowest known is the ℤ₅ parafermions at c = 8/7. The instrument has the ninety-six known
theories with c < 3/2 that are built from finitely many representations of a chiral algebra, each
paired with itself (the diagonal modular invariant):

* the **ℤ_k parafermions**, SU(2)_k/U(1) (Fateev and Zamolodchikov), c = 2(k − 1)/(k + 2), for
  k = 5 to 9: 8/7, 5/4, 4/3, 7/5, 16/11. Their fields (l, m) have
  h = l(l + 2)/4(k + 2) − m²/4k (plus a whole number), and the lightest, the spin field σ₁, has
  Δ = (k − 1)/k(k + 2). Each field's character is a string function of SU(2)_k (Kac and Peterson),
  read off SU(2)'s characters, graded by J³, from the Weyl–Kac formula;
* the **N = 1 superconformal minimal models**, c = (3/2)(1 − 8/m(m + 2)), for m = 5 to 30
  (81/70 … 119/80), built as the coset SU(2)_{m−2} × SU(2)₂ / SU(2)_m (Goddard, Kent and Olive),
  whose branching functions are the characters; the lightest Δ = 3/m(m + 2). The Ramond ground
  state that is its own partner under the coset's identification is split in two by its fermion
  parity, which makes the counts whole;
* the two **W₃ minimal models** below 3/2, W₃(5, 6) at c = 6/5 and W₃(6, 7) at c = 10/7
  (Zamolodchikov's W₃ algebra; Fateev and Lukyanov's characters, a sum over the Weyl group of
  SU(3)), lightest Δ = 8/3p(p + 1);
* the two **cosets** SU(2)_k × SU(2)_l / SU(2)_{k+l} with k, l ≥ 3 below 3/2: (3, 3) at c = 27/20
  and (4, 3) at c = 22/15 (l = 1 gives the minimal models and l = 2 the N = 1 models);
* the **products of two minimal models**: the Ising model times each of the sixty (c = ½ + its c),
  and the tricritical Ising model squared, c = 7/5. Every other pair is at 3/2 or above.

Each family's modular S-matrix is built from SU(2)'s or SU(3)'s (Gepner and Qiu for the
parafermions; for a coset, the product of its factors'), so a hot ring is summed through it as the
minimal models' is. The tests check each family's c and lightest Δ against their closed forms, whole
degeneracies and one vacuum, Z(τ) the same at τ and −1/τ, the S-transformed characters against the
ones summed level by level (to 10⁻¹³ of the largest), Cardy's ⟨Δ⟩ when hot, and the families
against the theories they meet: ℤ₂ and ℤ₃ parafermions are the Ising and three-state Potts models,
ℤ₄ is the orbifold at √3, W₃(4, 5) is the Potts model again, the coset with l = 1 is the minimal
model m = k + 2, and with k = l = 2 it is the orbifold at √6. A Quench lets go of the identity's
Cardy state, Σ_j √S₀ⱼ |j⟩⟩, on every one of them (Ising times a D or E series: the two identities'). None has
a radius. With the Family at one of them the Theory space view draws them along an axis of c from
½ to 3/2, a row for each family (ℤ_k, N = 1, W₃, the cosets, Ising ×, tricritical Ising²), the
chosen family's row lit and its members marked by their k, m or p, a line at c = 1, where a member
is a point of the orbifold line, and the stretch from 1 to 8/7, where none is known, shaded; a
dashed line through the chosen theory's c meets the other rows there (three at 7/5: the ℤ₈
parafermions, the N = 1 model at m = 10 and tricritical Ising²). With the Family at All 1 < c < 3/2
it draws the same rows from c = 1 to 3/2, every one lit, and each theory past c = 1 in every family
that has it (an N = 1 model is also a coset with a level 2).

**Choosing a theory.** A Family list picks a family, and sliders (or a short list) under it one
theory in it. Its first three entries take a whole range of c at once: All 0 < c < 1, a slider
through the sixty minimal models in order of c, from the Ising model up; All c = 1, a list of the
circle, the orbifold (each with the Radius and Rational lock sliders) and T, O, I; All 1 < c < 3/2,
a slider through the 95 theories known there in order of c, from the ℤ₅ parafermions at 8/7 to the
Ising model times the m = 30 minimal models just under 3/2, those of one c in the order ℤ_k, N = 1,
Ising ×, W₃, the cosets, tricritical Ising² (the readout names each). Then the families. Minimal models: a Series list (A, D or E) and an m slider from 3 to 30; where a series
has no model at the m set (D below 5, E but at 11, 12, 17, 18, 29 and 30), the nearest m it has
plays, and the m readout names it. Circle and Orbifold: the Radius and Rational lock sliders. T, O, I:
a list of the three. Circle, gauged toward its orbifold: the Radius, the Rational lock and Gauge (§15).
Free fermions: a list of two, the Ising model and the Dirac fermion (the circle held at R = √2), and
Criticality, which can give either a mass (§11). The families that run across c = 1 keep their members on both sides of it, so a
theory met elsewhere is one of them too, and plays as itself: ℤ_k parafermions, a k slider from 2
(the Ising model; 3 the three-state Potts model, 4 the orbifold at R = √3) to 9; N = 1 minimal
models, an m slider from 3 (the tricritical Ising model; 4 the orbifold at R = √6) to 30; W₃ minimal
models, a p slider from 4 (the Potts model) to 6; the cosets SU(2)_k × SU(2)_l / SU(2)_(k+l), a k
slider from 1 to 4 and an l slider from 1 to 28 (a level 1 makes the minimal model m = the other
level + 2, a level 2 the N = 1 one, and l stops where c would reach 3/2); Ising × a minimal model,
Series and m, from Ising² (the orbifold at R = √2) at m = 3; and tricritical Ising². A member at
c = 1 plays the orbifold at its radius, whatever the Radius slider says, struck by its primaries, which
Primary counts from the lightest as on the family's other members. A Named theory list sets
the controls for a theory with a name of its own (the Ising model, the Dirac fermion, the
Kosterlitz–Thouless point, Ising², T, O, I, the ℤ₅ parafermions …), and nothing else. It lists the
named theories in the family on show (an All entry's: those with c in its range), each with where it
is there ("Ising model (k = 2)" among the ℤ_k parafermions, "(m = 3, A)" among the minimal models),
and shows the name of the theory the controls name, if it has one. The Theory space view draws the family chosen.

### 2. A ring of it

On a ring of circumference L, a state of dimension Δ has energy 2πħvΔ/L above the vacuum's (Cardy,
1986): the theory has no scale, so the ring sets it. Each key's ring is sized so that its lightest
state, Δ_gap, is the key's note, and state i sounds at

  f_i = f_key · Δ_i / Δ_gap.

Δ_gap is the lightest of a unit of momentum (1/2R²), of winding (R²/2) and, on the orbifold, the
twisted state (⅛), or the solid's rotor (1/18, 1/32, 1/50). On the circle above R = 1 the lightest
state is a unit of momentum, so the **momentum states stay at 1, 4, 9, 16 … × the note** whatever
R is, a quantum rotor's ladder, while the oscillations (Δ = 1, 2, …) sit at 2R², 4R², … × the note
and the windings at R⁴, 4R⁴, …. A rational R² puts every line on a whole multiple of one pitch
(at R = 1 the lines are 1, 2, 3, 4 … × the note, a harmonic series), and an irrational one makes a
bell: the default is the golden radius, R² = φ + 1.

### 3. A strike heats it

A strike leaves energy ε in the ring, in quanta of its lightest state: the hardest strike's
(Strike energy, 6 by default) times the velocity squared, as a mallet's kinetic energy goes. A
ring still ringing adds the new energy to what it has. The ring shares it out as heat: it settles
in equilibrium at the inverse temperature β (in units of the quantum) whose mean energy is ε,

  ⟨Δ⟩(β) = −∂ ln Z(β) / ∂β = ε · Δ_gap,   Z(β) = Σ_states e^(−βΔ),

found by Newton's method on ln β, from Z in closed form (lattice theta sums over the circles in the
theory's sum, and Euler's product for the oscillations). A cold ring fills its lightest states
only; a hot one obeys **Cardy's formula**, the same for every c = 1 theory: ⟨Δ⟩ → π²/3β² + 1/12,
so its temperature grows as the square root of its energy.

### 4. What is heard

The sound is a line at each state's energy, as loud as the energy those states hold in
equilibrium: the n_i states of dimension Δ_i hold

  P_i = n_i (Δ_i/Δ_gap) e^(−βΔ_i) / Z   quanta,   Σ_i P_i = ε,

and line i is a sine at f_i with power P_i (amplitude 0.04 · √(2P_i) at the output). So the sound's
power is the ring's energy, and its loudness follows the strike. Its autocorrelation is the
ring's analytically continued partition function,

  ⟨x(t) x(0)⟩ ∝ −Re ∂_β Z(β + iτ) / Z(β),   τ = 2π f_key t / Δ_gap,

the quantity whose late times Dyer and Gur-Ari studied: the return amplitude of the thermal state
(its thermofield double), weighted by energy. The ring is probed by its own thermal state, and the
lines are the states themselves (§8 strikes it with an operator instead). Weighting by energy is what makes
the sound's power the strike's: weighted by probability alone, it would be the chance that the ring
is out of its vacuum, which saturates however hard the strike.

With 6 quanta from the hardest strike, the computer keys' default (velocity 0.7) leaves 2.9 quanta,
and at the golden radius the key's own line is 12 % of the sound, as loud as the second momentum
state (4 × the note) and the lightest state's first oscillation (6.24 ×): a bell. A quarter of a
quantum leaves the key's line more than 60 % of the sound in every theory, and past 8 quanta under
5 %, the note melting into the crowd. The Lines view draws each ringing key's
lines; States draws the theory's states by energy and spin, lit as they fill.

### 5. Cooling, the damper and the heater

Held, a ring gives its heat away at the Cooling time τ, its energy falling as e^(−t/τ), and stays in
equilibrium as it cools (each line's amplitude follows the ring's β, every 128 samples). A heavy
state's share falls faster than a light one's: when the ring is cold, P_i ∝ e^(−βΔ_i) and
ε ∝ e^(−βΔ_gap), so **a line's power goes as ε^(Δ_i/Δ_gap)**. The overtones die first, a line at
4 × the note four times as fast as the note, and the ring ends on its lightest line alone.

Key up, the damper comes down: the energy falls at 1/τ + 1/τ_damper (a slow lift lets it down
twice as slowly, a fast one twice as fast). The pedal keeps the dampers off.

Pressing into a held key turns on a heater: it holds the ring's energy at the Heater's quanta
times p², p how far past half the press is, reached in 0.1 s and never by a new strike. It never
cools a ring that is hotter; that one cools as it would, down to the heater's level.

### 6. The radius

The radius moves every line on the two lines of theories, the ring staying sized to its lightest
state. The Radius slider, labelled Radius = 1/Radius, goes from 1 to 8: R and 1/R are one theory
(T-duality), so a radius below 1 is its inverse's. Spectral flow draws every line against R from 1
to 8, as Δ/Δ_gap: the momentum ladder flat, the oscillations and windings rising away from the
self-dual point. On the orbifold the twisted states are the lightest up to R = 2, and every momentum,
winding and oscillation line moves against them. With the Family at the circle, the orbifold, T,
O, I or All c = 1 the Theory space view draws the catalog, its moduli space: the circle line, the orbifold line rising from it at the
Kosterlitz–Thouless point, the three isolated theories, the special points named, and each ringing
key as a glow.

| Preset | Theory | R | What it is |
|---|---|---|---|
| Golden radius | circle | 1.618 | R² = φ + 1: no two lines commensurate but by symmetry, a bell |
| Self-dual point | circle | 1 | SU(2) × SU(2): the lines a harmonic series |
| N = 2 superconformal point | circle | √(3/2) | supersymmetric |
| Dirac fermion | circle | √2 | a free fermion, bosonised |
| Kosterlitz–Thouless point | circle | 2 | where the orbifold line meets it |
| Large radius | circle | 6 | the momentum ladder of a quantum rotor, the rest far above |
| Rational radii | circle | 1.618, lock 24 | the mod wheel steps up through the rational theories, from R² = 3 at rest to 12 |
| Ising² | orbifold | √2 | two Ising models side by side |
| ℤ₄ parafermions | orbifold | √3 | |
| Four-state Potts model | orbifold | 2 | |
| Tetrahedral, Octahedral, Icosahedral | SU(2)₁/Γ | — | the three isolated theories |

**The Rational lock.** On both lines the theory is rational exactly when R² is a fraction. At
R² = p/q in lowest terms, h = (m/R + nR)²/4 = (mq + np)²/4pq + a, so every h and h̄ is a whole
number over 4pq, and the states with m = ±p, n = ±q have h̄ = 0 and h = pq: currents that extend
the chiral algebra, U(1) to the algebra with 2pq primaries (h = k²/4pq, k = 0 … 2pq − 1). At an
irrational R² there are no chiral states but the vacuum's own descendants. The tests count them in
the spectrum: p(h) chiral states below h = pq, two more at pq on the circle and their even sum on
the orbifold, none at a radius 0.07 % away. The lock holds the ring on these points. With it at
N, the ring is always at one R² = p/q with 2pq ≤ N, and the Radius readout shows which. Each holds
a stretch of the slider's travel around its own radius, out to where it meets the next. The gap
between two neighbours, measured in ln R², is shared in proportion to 1/pq, so the fewer
primaries, the more of the travel a point holds: at N = 24, R = 1 holds the slider from 1 to
1.142, where it meets 4/3. The last holds out to the travel's end, R = 8. So the slider,
the mod wheel and the XY pad step from one rational theory to the next and never stop between
(a ringing note glides to the new radius in about 50 ms, as it does for any move of the slider). The
model's lock is the same for R and 1/R (T-duality), and with the lock off it is the slider itself. The Theory
space view ticks the rationals held, longer the fewer primaries, and names the one the ring sits
on.

| Lock | Rationals held (R² ≥ 1, as far as the slider goes) |
|---|---|
| 4 | 1, 2 (Dirac) |
| 8 | 1, 2, 3, 4 (Kosterlitz–Thouless) |
| 12 | 1, 3/2 (N = 2), 2, 3, 4, 5, 6 (N = 2) |
| 24 | adds 4/3, 5/2, 7 … 12 |
| 128 | every p/q with pq ≤ 64 |

**A flux through the ring.** The circle's boson has a U(1) symmetry for its windings, the shifts
of the dual field X̃, and the ring can be threaded with a background field for it, a flux Φ whose
holonomy round the ring is e^(2πiΦ/Φ₀): a field of winding n picks up e^(2πinΦ/Φ₀) going once round.
The ring's states are then the twisted sector's, and every momentum is shifted by a = Φ/Φ₀,

  h = ((m + a)/R + nR)²/4,  h̄ = ((m + a)/R − nR)²/4,  spin (m + a)n,

as the angular momentum of an electron on a ring threaded by a flux it never touches is
(Aharonov and Bohm; Byers and Yang): here the rotor is the boson's zero mode, its momentum states
the ladder 1, 4, 9 … × the note. Its new ground state, m = 0 at a²/2R², is where the ring's
energies are measured from, so the oscillation and winding lines stay put and the momentum lines
move, (m² + 2ma)/2R²: each of 1, 4, 9, 16 … × the note splits in two, the states turning one way
and the other, and at half a quantum the ladder is m(m + 1) × the note, 2, 6, 12, 20 …, each twice
(the key's own note gone into a second ground state, m = −1): the fields of odd winding are now
antiperiodic round the ring. A whole quantum is no flux again, every state moved up one; the
spectrum at a, −a and a + 1 is one. The note stays the untwisted ring's, so the lines slide against
the key's pitch rather than taking it with them. Spins are no longer whole, so with the pickups
apart a flux also turns each spinning line between the ears. In time instead of space the same twist
is the symmetry inserted in the trace: the tests check Z_Φ(τ), the momenta shifted, against Z with
e^(2πian) inserted at −1/τ, to 10⁻¹², and every probe on the twisted ring (the vertex operators
and cos(X/R), whose two halves e^(±iX/R) now take the momentum up and down by different amounts)
against its torus two-point function. Only the circle has the flux (and the Dirac fermion, which is the circle at √2): the orbifold's reflection
flips the U(1), and T, O, I and every theory with c ≠ 1 here have no continuous symmetry to thread.
Under a quench a Dirichlet brane holds the shifted momenta; a Neumann brane has no boundary state
in the twisted sector, so it keeps its own lines. A Flux slider sets it for every ring; with
Slide on Flux, an MPE note's own slide threads up to half a quantum more through its own
ring at the key's top end and half a quantum less at its bottom (§7), the note gliding into the
antiperiodic ladder and back, its lines landing and merging where they meet. A flux and its opposite
give one spectrum (Φ → −Φ, the charge conjugate), so from no flux the two ways sound alike; from a
Flux set part way, one way threads toward half a quantum and the other back toward none.

| Preset | Flux | R | What it is |
|---|---|---|---|
| Half a flux quantum | ½ | 3 | the antiperiodic ring: 2, 6, 12 … × the note |
| A quarter flux quantum | ¼ | 3 | each momentum split: ½, 1½, 3, 5 … × the note |
| Slide threads a flux | slide | 3 | each key's slide threads its own ring |

### 7. Spin: two pickups and a turning ring

A state of spin s carries momentum s round the ring. Two **pickups** θ apart round it hear it
turned by sθ from one to the other: the second pickup's view of a state is the first's with the
ring twisted by θ, a torus with real τ₁ = θ/2π. (**Right pickup** sits θ_R from the strike point
one way round and **Left pickup** θ_L the other, so θ = θ_L + θ_R: a heated ring is the same all
round, and only how far apart they are matters. A struck one is not: §8, the end.) A line's
cross-spectrum between the pickups is

  X_i = Σ_states n e^(−β(Δ − Ωs)) e^(isθ),

and the second pickup hears each line turned by ψ_i, with cos ψ_i = Re X_i / Σ n e^(−β(Δ − Ωs))
(so the two pickups correlate on that line exactly as the ring says) and the sign of Im X_i. A
spinless line reaches both at once and sounds in the middle; a line of spin ±s reaches them s·θ
apart and spreads between the ears. At 0° the two are one pickup, and the sound is mono.

The ring can also **turn**, its rim at a fraction Ω of the speed v of the waves on it (the theory's
speed of light). In equilibrium on a turning ring, ρ ∝ e^(−β(H − ΩJ)): the left movers are at the
inverse temperature β(1 − Ω) and the right movers at β(1 + Ω), an imaginary τ₁ = −iβΩ/2π. At the
same energy a turning ring is colder, and lines whose states spin fast grow against the spinless
ones near them (the (m, n) = (2, 1) line, spin ±2, against a unit of winding, spin 0); with the
pickups apart, every spinning line reaches one pickup ahead of the other, which one set by the way
it turns. In the hot limit Cardy's formula becomes ⟨Δ⟩ → (π²/6β²)(1/(1 − Ω)² + 1/(1 + Ω)²) + 1/12.

As the rim nears v at a fixed energy, β(1 − Ω) stays finite while β, and β(1 + Ω) with it, grows
without bound: the movers turning against the ring **freeze**. Only the states with nothing moving
their way, h̄ = 0 (or h = 0, turned the other way), keep any heat: chiral states, of whole-number Δ
(the vacuum's descendants, and the currents a rational radius adds). The key's own line fades unless
its state is one of them, and the ring sounds a ladder of whole-number Δ: 1, 2, 3 … on the circle
(its current ∂X and what it makes), 2, 3, 4 … where the vacuum's own descendants are the only chiral
states, Δ/Δ_gap times the note, so far above it when the gap is small. On every theory the solver finds β to 1e-9 up to Ω = 0.9999, where the frozen movers hold under
a millionth of ⟨Δ⟩. Each state is weighed as e^(−β_L h − β_R h̄), counted from the state of each line
that spins most along Ω, since e^(βΩs) alone would overflow long before; a minimal model's characters
are scaled by their own size, e^((4π²/β − β)c/24), for the same reason.

**Rotation** turns every ring, up to 100 % of v either way (the ring stops at 0.9999 v, a hair
short of v, where β would be infinite). With a flux through it, it stops a little sooner. A state of
momentum x = m ± a and winding n has Δ = (x² − a²)/2r² + n²r²/2 over the threaded ring's ground state and
spin xn, so past Ω_c = 1 + min [(d² − a²)/2r²xn], d = x − nr², it has less energy in the turning frame
than the ground state has (Landau's critical speed), and a cold ring would drop into it, and into the
next as it turned faster, its one line jumping from each to each. The ring is held twice as far from v
as Ω_c, which is 0.96 at the least and goes to 1 with the flux. A massive ring (§11) is held at 0.999 v. An MPE note's own slide turns its ring alone, adding up to 0.6 v to
that speed as the finger slides up the key and taking as much away as it slides down, to 100 % either way
in all (and nothing again as the finger returns to where it landed): from rest, up and down turn the ring
opposite ways, and its spinning lines go across the stereo field to opposite sides. Unlike the
radius, which moves every line's pitch, the rim speed only reweighs the lines and moves the spinning
ones across the stereo field, so a finger sliding on a key changes the note gently. The radius stays
on the slider, the mod wheel and a Seaboard RISE's XY pad, every ring together. With Slide
on Flux, the slide threads a flux through its ring instead (§6) and Rotation stays the slider's.

So the four real directions of the torus's two complex numbers are all on the instrument:

| | |
|---|---|
| Re τ₂ = β/2π | the temperature: the strike, cooling, the damper and the heater |
| Im τ₂ = t/2π | time: the sound itself |
| Re τ₁ = θ/2π | Left pickup + Right pickup |
| Im τ₁ = −βΩ/2π | Rotation, and a note's own slide |

and a fifth, on the circle: the flux, a twist of the torus's spatial cycle by the windings' U(1).

### 8. Probes: striking with an operator

Heat is one way to strike the ring. **Probe** offers up to six more, as the theory has them: three
local operators O that every c = 1 theory has, Λ, which every theory has (§18), and any primary you choose (in the list as one entry,
"A primary", whose Named primary starts with the lightest), each struck into the ring at one point for a moment,
and a quench (both at the end of this section). What is heard is then the ring's spectral function for O, the
Fourier transform of

  G(t, x) = Tr ρ O(t, x) O(0, 0) = Σ_m,n ρ_m |⟨n|O|m⟩|² e^(−i(E_n − E_m)t + i(s_n − s_m)x),

a line at each energy E_n − E_m the ring takes from the operator (or, negative, gives back to it),
as strong as the matrix elements that carry it, its spin s_n − s_m heard by the pickups as in §7.
Heat is the same formula with the ring's own thermal state as the probe (its thermofield double,
whose return amplitude is Z(β + it)/Z(β)); the operators keep the ring in a state ρ of their own,
its vacuum or, with **Ring temperature** above 0, e^(−β(H − ΩJ))/Z, and put O in the trace. On a
turning ring Ring temperature is the kT of its hotter movers, those turning with it, 1/β(1 − |Ω|):
held at the same β, a ring turning toward v would hold unbounded energy. It counts quanta of the
note, but under a Primary strike quanta of the theory's lightest state (its gap, the default
primary's note), whichever primary strikes: a ring's heat is its own, not the operator's. Counted
in each primary's own quanta, a heavier one would strike a hotter ring (e^(2iX/R) on the circle one
four times as hot as e^(iX/R)'s), and away from the strike be screened far more (below, On a warm
ring). Three
operators exist in every c = 1 theory:

* **T + T̄, the energy density.** Its matrix elements are the Virasoro algebra's.
* **The modulus**, an operator of h = h̄ = 1: on the two lines ∂X∂̄X, the one that moves R; on T,
  O and I (whose only (1, 1) operator it is) Σ JᵃJ̄ᵃ, marginal there but not exactly, since those
  theories cannot move.
* **The lightest operator**, the theory's gap: a unit of momentum (or winding) on the circle, the
  twist field (Δ = ⅛) on the orbifold below R = 2, and on T, O and I a field of Δ = 1/18, 1/32,
  1/50.

The minimal models have T + T̄ and a lightest operator (a scalar in all sixty, the tests check),
but no modulus: nothing moves them, and a Modulus strike heats the ring there.

T + T̄ and the modulus put Δ = 1 on the key's note, the lightest operator its own Δ.

**A cold ring** is exact in every theory, since conformal symmetry alone fixes the vacuum's matrix
elements. A scalar of dimension Δ makes its own family, the descendants L₋₁ᵃ L̄₋₁ᵇ O, from the
two-point function on the ring, [4 sin((t − x)/2) sin((t + x)/2)]^(−Δ): lines at Δ + N with

  Σ_(a+b=N) (Δ)_a (Δ)_b / (a! b!) = (2Δ)_N / N!,   spin a − b.

So the lightest operator at R = 1 (Δ = ½, weights all 1) sounds the odd harmonics, and the twist
field of two Ising models (Δ = ⅛) its note with 9 and 17 × above. T + T̄ makes the Virasoro modes,
⟨0|L_k L₋ₖ|0⟩ = c(k³ − k)/12, lines at k = 2, 3, 4 … with spin ±k: the note is a missing
fundamental, since a cold ring takes at least two quanta from T. Their weights are the modulus's,
(4)_N/N! = 1, 4, 10, 20 …, line by line: cold, the energy density and the modulus sound alike, and
only the pickups tell them apart.

**A warm ring** is exact for T + T̄ in every theory: the Virasoro algebra and the KMS condition
(⟨AB⟩ = ⟨B A(t − iβ)⟩, Kubo; Martin and Schwinger) give

  ⟨L_k L₋ₖ⟩_β = (2k⟨h⟩ + c(k³ − k)/12) / (1 − e^(−β_L k)),   β_L = β(1 − Ω),

for every k ≠ 0, with ⟨h⟩ the ring's mean dimension of its left movers, from its partition function
(and the same on the right with β_R = β(1 + Ω)). So a warm ring adds the note itself (k = 1), every
line gains what the ring gives back, e^(−β_L k) of what it takes, and the theory's own heat is heard
in ⟨h⟩. That is why T + T̄ sounds alike in every theory, warm or cold: L_k moves every state by
exactly k, so its lines are the harmonic series in every theory, and their weights differ only by
⟨h⟩/c, which above the gap Cardy's formula makes the same in every theory too (across the theories
here at kT from 0 to 4 quanta of the note, no harmonic's share of the power differs by more than
about one point in a hundred). An operator of the theory's own tells theories apart, and Λ, the
vacuum's next operator after T, tells one c from another (§18).
The modulus and the lightest operator need the matrix elements between excited states, which
are known in closed form on the circle, by Wick's theorem for the free boson. For the modulus, with
the momenta p_L² = 2h, p_R² = 2h̄ of the lattice,

  G = 4⟨h h̄⟩ + 2⟨h̄⟩ O_L(t) + 2⟨h⟩ O_R(t) + O_L(t) O_R(t),   O(t) = Σ_k k[(1 + n_k) e^(−ikt) + n_k e^(ikt)],

n_k = 1/(e^(βk) − 1) on each side at its own β: on a ring at rest, with the pickups together, the
same at every temperature as T + T̄'s (a free-field identity the tests check), and apart from it in
the pickups. The lightest operator, cos(X/R) (a unit of momentum; of winding below R = 1), moves the lattice's
momentum from m to m + 1, a line
at (2m + 1) × the note (a quantum rotor's ladder, filled as the ring's heat fills its states, its
spin the winding), dressed by each side's oscillators,

  (1 − e^(−it))^(−2H) Π_k exp[(2H n_k/k)(e^(−ikt) + e^(ikt) − 2)],   H = 1/(4R²),

summed by FFT.

**The orbifold, warm.** Its states are the circle's even under X → −X and the twisted sectors',
and its partition function splits four ways, Z_orb = ½(Z_U + Z_Ug + Z_T + Z_Tg): the circle's
states, their trace with the reflection g (which leaves only zero momentum and winding, each
oscillator counted with −1), the twisted states (both fixed points, their oscillators half-integer
moded, the ground state at Δ = ⅛), and the twisted states' trace with g. A probe even under g
hears each sector at its share of Z_orb. The modulus and a cosine cos(mX/R + nRX̃) act on the
circle's states as the circle's operators do (the cosine as its vertex operator, (m, n) and
(−m, −n) one operator), take the zero modes to zero under g's trace, where the line sits at
h + h̄ + N, and in the twisted sectors meet the fixed points and the half-integer modes alone, at
whole Δ. The twisted sectors' correlators are the same Wick contractions with the modes moved by ½,
the cosine's with a factor 4^(−2h) a side in its twisted vacuum. The twist
field σ (h = h̄ = 1/16) takes each state of the circle's lattice into the twisted sector and back:
its torus correlator is a chiral block for each state (m, n), from the double cover the twist
fields cut the torus into (Dixon, Friedan, Martinec and Shenker), whose period ratio Π and
differential Fay's identities write as theta functions at 2τ, λ(2Π) = (θ₂/θ₃)⁴ there, which the
arithmetic–geometric mean turns into Π. Its lines fall at |⅛ + K − m²/2R² − n²R²/2|, the twisted state reached less the
state left, a jump of whole K, so warm σ sounds its note and the lattice's momenta and windings
around it, each turned by its spin; the lightest operator is σ up to R = 2 and cos(X/R) past it.
At R = 1 the orbifold is the circle at R = 2, and σ is that circle's lightest operator, cos(X/2),
both h = h̄ = 1/16: the tests check the two warm, line by line. τ = 2α₋½ᾱ₋½σ (h = h̄ = 9/16),
σ excited by half a quantum of the twisted boson each way, has σ's blocks, each dressed by the
twisted current's propagator taken to the two twist fields: the double cover's odd Bergman kernel,
normalised by T's Ward identity at a twist field, less the classical part the block's momentum
carries. That makes it a first-order operator on σ's block, B^τ = B·2∂ᵤ ln[θ₁(z/2) θ₁(z)^(−½)
W^(−1) e^(4πiΠh)], h the block's (m/R ± nR)²/4: the same lines as σ's, with other shares. At R = 1
τ is the circle's e^(3iX/2) at R = 2, both 9/16, and at R = √2, where the orbifold is two Ising
models, it is ε ⊗ σ: the tests check both warm, line by line. Past h or h̄ = 3/2 a cosine's
twisted sectors need its vacuum series further than the transforms hold at the hot end of the
range, so those strike a cold ring. The Radius moves a cosine's h and h̄ across that, so its ring is cooled
on the way there: the share of the Ring temperature it is held at falls from 1 at h, h̄ = 1.1 to 0 at 3/2.

**The Ising model, warm.** σ and ε are the Majorana fermion's: ε = iψψ̄ a bilinear, its torus
correlator a sum over the three even spin structures of each side's fermion propagator, and σ's
Di Francesco, Saleur and Zuber's, ⟨σσ⟩ = |θ₁′(0)/θ₁(z)|^(1/4) Σ_ν |θ_ν(z/2)| / Σ_ν |θ_ν(0)|, a
chiral block for each of the four spin structures ν and its conjugate. σ's lines fall at ⅛, ⅞,
1⅛, 1⅞ … (each a jump between the identity's or ε's states and σ's), ε's at whole Δ.

The rest (T, O and I's modulus and lightest operator, the other minimal models' primaries, the
theories past c = 1) need their structure constants and torus conformal blocks; they are computed
on a cold ring, and Ring temperature is hidden for them.

Each line is then weighed as the heat's are, by the energy it carries: power ∝ |ω|(S(ω) + S(−ω)),
the ring's taking and giving folded onto one frequency, times e^(−(2πfτ)²) for an operator acting
in a Gaussian pulse τ wide (**Probe time**, in periods of the note, so every key hears the same
pulse), the lines' total the strike's energy. Held, each line's power falls as
e^(−max(f/f_note, ½) t/τ): a constant Q, so again the overtones go first, and the ring holds less
than its note alone would say. Struck again as it rings, the new strike's energy adds to what its
lines still hold, so a soft strike on a ring whose overtones have gone sounds as fresh as it would
alone. A press keeps striking: the lines hold at the heater's energy, partly fresh, coming up to it
as soon as they hold less. Probe time is followed as a key rings, gliding as the radius does (in ln τ,
about 50 ms): the lines become those the new pulse would have left, as far cooled, holding the energy
they hold.

**A ringing key follows the controls.** Held (or let go and still ringing), a key's sound changes as
the settings do, not only at the next strike. The radius, rotation, flux, mass, Gauge, c, Ring
temperature, cooling, pickups and Channel always did; now every other setting of the ring does too. A brane's
place (a strip's end, or the quench's brane along the orbifold) glides there as the radius does, and
the lines move with it. Anything else (the Family and its theory, the Shape, an end's kind or Cardy
state, the Probe, its operator, the quench's boundary state) makes the ring over into the one a strike
would make now, holding the energy its lines hold: heated or quenched, that energy shared out again
among the new ring's states (a heated ring's lines are its energy's alone, so it is then line for line
the ring a strike of the new kind would have left); an operator's lines as the new operator would have
left them, as far cooled as the last operator's were (or, from heat, as just struck), holding it. Its
old lines hold for 6 ms while the new ones swell in, then fade out over 10 ms, as any line that leaves:
no strike, no hit, and the power never dips (the tests check it within 2 dB, 10 ms at a time). Struck
again, a strike adds to what it holds, as it always has. The Strike energy and the velocity are the
strike's own, and apply to the next one.

**A quench** is the fifth Probe: the ring held in a conformal boundary state |B⟩, the same boundary
condition at every point round it, and let go, Calabrese and Cardy's global quench. A real initial
state has a finite energy, so it is the boundary state smoothed over an imaginary time τ₀,
e^(−τ₀H)|B⟩, and what is heard is its return amplitude,

  ⟨B|e^(−τ₀H) e^(−iHt) e^(−τ₀H)|B⟩ = Σ_n |⟨n|B⟩|² e^(−βΔ_n) e^(−iE_n t),   β = 2τ₀,

a line at each state the boundary state holds. A boundary state is a sum of Ishibashi states, one for
each spinless primary it holds, its descendants paired left with right, so every line has spin 0:
the pickups hear a quench in the middle, and Rotation does nothing to it. Each line is weighed by the
energy it holds, w Δ e^(−βΔ), as heat's are, and β is solved from the strike's energy as heat's
temperature is (more energy: a less smoothed state, reaching higher); the ring cools, and a press
holds it, the same way, staying the boundary state's at each energy.

* **The circle:** Boundary condition picks the brane. Dirichlet, a brane at a point, in the frame
  r = max(R, 1/R) (which at R < 1 is the Neumann brane: the one that holds the lightest state). Its
  amplitude is (1/(√2 r)) Σ_m e^(−βm²/(2r²)) / Π_k (1 − e^(−2βk)): the momentum ladder, 1, 4, 9,
  16 … × the note, each with p(N) states of paired oscillations at 2N, 4r² × the note apart. Where
  on the circle it stands changes only its states' phases, not what is heard. Neumann, the brane
  wrapped round the circle, is the same in the frame 1/r: it holds the windings, Δ = n²r²/2, and
  none of the momenta, so its lowest line is r⁴ × the note up to r = 2 (past it, the first
  oscillation's, 4r²) and the note itself is gone. At R = 1 the two are one.
* **The orbifold:** at either end of the segment a fractional brane (Oshikawa and Affleck): half the
  circle's, and 1/√2 of the twisted sector's Ishibashi state, e^(−β/8) / Π_k (1 − e^(−β(2k − 1))),
  the twisted states at Δ = ⅛ + K, as many as K has partitions into odd parts. **Place** says which end
  it is stuck at, X = 0 or X = πR, or sets it free, and then Brane position moves it along the segment,
  to the angle φ = X/R round the target, from 0° at one end to 180° at the other: a bulk brane, a brane
  and its mirror image, (|D(Rφ)⟩ + |D(−Rφ)⟩)/√2. Its
  momentum m gets the phases e^(±imφ), so it is held by 2cos²(mφ) = 1 + cos(2mφ) of the circle's,
  and it holds no twisted state:
  (1/(√2 r)) [Σ_m e^(−βm²/(2r²)) + Σ_m cos(2mφ) e^(−βm²/(2r²))] / Π_k (1 − e^(−2βk)). Halfway
  (φ = 90°) only even momenta are left, the ladder 4, 16, 36 … × the note; at 60° every third at
  full strength and the rest at a quarter. The two kinds do not turn into each other: a bulk brane
  brought to a fixed point is the sum of the two fractional branes there, whose twisted parts cancel, and
  has no twisted lines there either. So the kind is Place's, a menu, and the position moves only a free
  brane, without a jump all the way to both ends (it is held 10⁻⁶ of the segment short of them). With
  Neumann the same holds in the frame 1/r, φ then the Wilson line θ round the circle.

Cardy's condition fixes the weights: the same amplitude, times the vacuum's e^(β/12), read in the
other channel (q̃ = e^(−2π²/β)) must be the partition function of open strings on a strip, whole
counts with one vacuum. The circle's is Σ_w q̃^(r²w²)/η(q̃), the orbifold's half that plus
η(q̃)/η(q̃²), and a bulk brane's [Σ_w q̃^(r²w²) + Σ_w q̃^(r²(w + x)²)]/η(q̃), the open strings on the
brane and those stretched to its image (a fraction x + w of the way round); all checked by the tests
to 1e-10, Neumann's in the frame 1/r too. When hot, the ring's mean energy goes to
π²/(12β²) + 1/12, the torus's at β_eff = 2β = 4τ₀: Calabrese and Cardy's effective temperature, also
checked.

* **The minimal models of the A series:** Cardy's state of a Kac label a = (r, s), set by Cardy
  state r and s, Σ_j S_aj/√S₀ⱼ |j⟩⟩ (Cardy): every representation j's Ishibashi state weighed by
  the S-matrix, Z = Σ_j (S_aj²/S₀ⱼ) χ_j(2β), its states at Δ = 2(h_j + N), (S_aj²/S₀ⱼ) d_j(N) of them.
  Read in the open channel it is Σ_i N_aa^i χ_i(2π²/β) (times e^(π²c/12β), against e^(βc/12) Z),
  N_aa^i Verlinde's fusion numbers: the strip between two copies of the brane holds the
  representations that a fuses with itself into. The identity's, (1, 1), holds every
  representation, and its strip only the identity's states. The Ising model's three are the spins
  held up, (1, 1), or down, (1, 3) (which sound alike), and left free, (1, 2), which holds no σ, since
  S_σσ = 0: its lowest line is ε's, 8 × the note, three octaves up, and its strip is a free
  fermion's, Π(1 + q̃^(n − ½)). (r, s) and (m − r, m + 1 − s) are one label and one brane. The tests
  check every label of five models, and a sample of larger ones: the fusion numbers whole and never
  negative, with one vacuum, and the two channels equal to 1e-10, against characters counted apart
  from Rocha-Caridi's formula.
* **The D and E series:** Behrend, Pearce, Petkova and Zuber's boundary states. One side of the Kac
  table carries the series' graph, a Dynkin diagram of Coxeter number h_G (m + 1 for D at odd m
  and E at m = 11, 17, 29; m for D at even m and E at m = 12, 18, 30), and the other the plain
  A side, of Coxeter number h_A; a boundary state is a pair (x, a), x a Kac index on the A side and
  a a node of the graph, which the Cardy state r and s name (the readouts say which is the node).
  Its Ishibashi states are the spinless primaries, j = (r′, λ) with λ an exponent of the graph, and
  its weight on j is √2 (S^(h_A)_xr′)²/S^(h_A)_1r′ · Σ|ψ_a^λ|²/S^(h_G)_1λ, the S's of SU(2) at
  levels h − 2 and ψ^λ the graph's eigenvectors of eigenvalue 2cos(πλ/h_G) (both copies, where an
  exponent is doubled). The engine finds the eigenvectors by Jacobi's rotations, once per model.
  Read in the open channel it is Σ_i n_i χ_i, the n_i whole and never negative, with one vacuum:
  the tests check it for every state of ten models, against characters counted apart, and that the
  nodes together hold each spinless primary as often as the theory does. Node 1, at the end of the
  graph's longest leg, with x = 1, is the identity's: its strip holds the vacuum's states and the
  extended chiral algebra's (on the Potts model the W current's, h = 3). The three-state Potts model
  (D at m = 5, D₄ on the s side) has eight: with x = 1, nodes 1, 3 and 4 are the spins held in one
  of the three states (χ₀ + χ₃ in the strip), and node 2, the middle, is the free boundary
  (χ₀ + 2χ_⅔ + χ₃), which holds neither σ nor the Z₃-charged ψ: its lowest line is ε's, 6 × the
  note; with x = 2 the outer nodes are the mixed boundaries, the spins kept out of one state
  (χ₀ + χ₃ + χ_⅖ + χ_⁷⁄₅), and the middle the new boundary condition Affleck, Oshikawa and Saleur
  found (χ₀ + 2χ_⅔ + χ₃ + χ_⅖ + 2χ_¹⁄₁₅ + χ_⁷⁄₅). x and h_A − x sound alike, as do nodes the graph's
  symmetry exchanges.
* **The theories past c = 1** keep the identity's state, and the Ising model times a minimal model
  the two identities' together, Z the product of theirs.

T, O and I have no boundary state built here, and no Quench.

**Any primary** is the sixth Probe, the operator you choose:

* **On the circle** a vertex operator e^(i(mX/R + nRX̃)), with **Momentum m** and **Winding n** up
  to ±6: weights h = (m/R + nR)²/4 and h̄ = (m/R − nR)²/4, spin mn. (1, 0) is the lightest operator
  above R = 1, (0, 1) below it, (1, 1) at R = 1 the SU(2) current J⁺ (h = 1, h̄ = 0). m = n = 0 is
  the identity, which makes nothing: there the strike is the first of its family that sounds, T + T̄.
* **On the orbifold** the cosine of a vertex operator (the orbifold keeps cos, not e^(i…): (m, n)
  and (−m, −n) are one operator), or a twist field: σ (h = h̄ = 1/16) or τ, σ excited by half a
  quantum each way (h = h̄ = 9/16).
* **Elsewhere** one of the theory's primaries, counted from the lightest (**Primary**, up to 48), each
  (h, h̄) once: a minimal model's Virasoro primaries, the pairs its modular invariant holds (the D
  and E series have some with spin: the three-state Potts model's are (1/15, 1/15), (2/5, 2/5),
  (2/3, 2/3), (7/5, 2/5) and (2/5, 7/5), (7/5, 7/5), its W current (3, 0) and (0, 3), and (3, 3),
  from its partition function, Cardy's); T, O and I's Virasoro primaries, found from their states by
  taking away each primary's descendants (at c = 1 a primary of weight h has p(N) states N levels up,
  less p(N − k − 1) when h = k²/4 is degenerate); past c = 1 the primaries of each theory's chiral
  algebra (its Virasoro primaries are more: §19).

Its Δ goes on the key's note. **Cold** it is its own family, exact in every theory, the scalar's
formula with each side at its own weight: lines at h + h̄ + N with

  Σ_(a+b=N) (2h)_a (2h̄)_b / (a! b!),   spin h − h̄ + a − b,

so an operator with spin turns the pickups' image to one side, and a chiral one (h̄ = 0) is heard
by them turned by the same h + N as its energy. **Warm**, on the circle, the vertex operator is
exact by Wick's theorem, as the lightest operator is: the lattice's (m, n) jumps to (m + m′, n + n′),
taking A m′(2m + m′) + B n′(2n + n′) (A = 1/2R², B = R²/2) and turning the ring's spin by
m′n + n′m + m′n′, weighed by the lattice's ensemble, and each side's oscillators dress it at its own
weight, h on the left and h̄ on the right. The tests check its lines against its torus two-point
function at imaginary time, by the method of images, to 1e-8, and T-duality: (m′, n′) at R sounds
as (n′, m′) at 1/R. Elsewhere a Primary strike hears a cold ring, as the other operators do.

A heavy operator on a hot ring has tens of thousands of lines, at weights that grow as N^(4h − 1)
on the side the ring takes and fall as e^(−βN) on the side it gives, more than the FFT's rounding can
hold at once; so each side's oscillators are tilted by e^(−gN) before their FFTs (g half the smaller
of β_L and β_R, up to 0.35), which makes the two sides alike, and multiplied back after. Lines that meet (at
every rational R²) are merged, and the 512 kept are the strongest as the pulse reaches them,
w(S(w) + S(−w)) e^(−(2πτw/Δ)²): what a short pulse can make of such a ring is a dense band of lines,
not one near the note.

**The pickups on a struck ring.** An operator strikes the ring at one point, so a struck ring is
not the same all round, and each pickup hears it where it sits. A line's states of spin s reach a
pickup φ round as e^(isφ) (the right pickup's φ = θ_R, the left's −θ_L), and the line's weight
there is its cross-spectrum X(φ) = Σ (pa + pe) e^(isφ) over its weight at the strike, X(0): the
ring's mean answer, coherent as a drum's. So a line whose states come in pairs of spin ±s stands
round the ring as cos sφ. Struck cold by T + T̄, each line at k × the note is T's half and T̄'s
alike, turned opposite ways, and a Right pickup at 90° hears the even lines whole and none of the
odd, on their nodes. The left pickup at θ_L hears the conjugate of what a right one at θ_L hears
(the weights are real), so at one angle each way the two are mirror images.

**On a warm ring** a pickup away from the strike hears less, and the heavier the operator the less.
Heat screens an operator's correlations round the ring. On a ring long against ħ/kT its two-point
function is the line's at temperature T (in units of the energy per unit Δ, the ring 2π round),
(πT)^(2Δ)/(sinh^(2h) πT(x − t) sinh^(2h̄) πT(x + t)), so each light-cone front carries one mover's
singularity and the other's factor (πT/sinh 2πTx)^(2h̄) (or 2h), about e^(−4πh̄Tx) at a distance x
round the ring; the torus's own, which the tests check the lines against, is the sum over its
images (and the tests check the tail, e^(2iX/R) at R = 1 four quanta warm losing 4πh̄T·π/6, 114 dB,
every 30° to within 3 dB). That holds up to a quarter of the way round: past it the front that
left the other way comes in too, and for some operators, e^(2iX/R) among them, the far side of the
ring, where the two fronts meet, hears as much as the strike point. So T + T̄ (T's lines and T̄'s, each chiral) and a chiral current such as J⁺ at R = 1
(h̄ = 0) carry round the ring, and a heavy operator fades: e^(2iX/R) at R = 1 (h = h̄ = 1), on a ring
one quantum of its gap warm, reaches a pickup 60° from the strike about 47 dB under its strike
point, where e^(iX/R) is 8 dB under; four quanta warm it is 200 dB under, silent.

**What each pickup reads** (**Left reads**, **Right reads**): the operator O, or one of its first
descendants, the same correlator differentiated where it is read, ⟨∂O(t, φ) O(0, 0)⟩ =
∂⟨O(t, φ) O(0, 0)⟩. A line of frequency w (in units of the note's Δ) between states that differ by s
in spin comes in by iw for ∂ₜO, by is for ∂_θO (X's slope round the ring), and by the chiral halves
i(w + s)/2 for ∂O and i(w − s)/2 for ∂̄O: the change in h, the left movers', and in h̄, the right
movers'. The vertex operator with m = n = 1 at R = 1.618 has h = 1.25 and h̄ = 0.25 on its note's
line, so ∂O hears that line 5 times louder than ∂̄O; a spinless operator read by ∂_θO at the strike
point is silent, each state of spin s having its mirror at −s. What a pickup reads never changes the
strike.

**An operator at each pickup** (**Left operator**, **Right operator**), with T + T̄ at the strike.
The pickup then hears what the two operators share,

  S_O′(w) = Σ_ab (p_a + p_b) ⟨a|O′|b⟩⟨b|T + T̄|a⟩,

a correlator of two different operators, which most pairs make vanish. T moves the left movers alone
and T̄ the right, so each line of T + T̄ at level k is T's (spin +k) and T̄'s (−k), X(φ) =
c_T e^(ikφ) + c_T̄ e^(−ikφ), and the angle takes the two apart (∂_θ c = ±ik c). A line of T carries
⟨[L_k, L₋ₖ]⟩ = 2k⟨h⟩ + c(k³ − k)/12 = W, and of T̄ the same with ⟨h̄⟩, W̄; in the ring's symmetric
correlator each comes with its own movers' detailed balance, c_T ∝ W coth(β_L k/2) = A and
c_T̄ ∝ W̄ coth(β_R k/2) = B (β_L = β(1 − Ω), β_R = β(1 + Ω)), the same factor for every operator that
shares its half. A pickup that reads

* **T** hears √2 A/(A + B) of each line, the left movers' share, and **T̄** √2 B/(A + B) (each
  normalised by its own two-point function, c/2 a side);
* **T − T̄**, the momentum density, hears (A − B)/(A + B). At rest the two halves are alike, so it
  is silent at the strike point; turning, the left movers run hotter, and it comes in.
* On the circle, where L₋ₖ = ½ Σ_j a₋ₖ₊ⱼ aⱼ with a₀ = p_L (ā₀ = p_R for the right movers),
  **∂X∂̄X**, the modulus, hears a line of T by ⟨[a_k p_R, L₋ₖ]⟩ = k⟨p_L p_R⟩, and one of T̄ by the
  same. ⟨p_L p_R⟩ = ⟨m²/R² − n²R²⟩/2 = (1/2β) ∂ ln Z/∂ ln R is how much more the ring's momentum weighs
  than its winding: zero at R = 1, and on a cold ring without a Flux, and fading again hot, the
  lattice's two sums alike. With a Flux the cold ring's ground state has momentum, and the modulus
  hears all of T's line at k = 1 (p_L p_R = 2h = W there). **∂X** and **∂̄X**, the currents, hear
  k⟨p_L⟩ and k⟨p_R⟩: silent without a Flux, and with one rising as k.
* On the Ising model, **ε** (h = h̄ = ½): [L_k, ε(1)] = (k + 1)h ε + ∂ε, and on the ring
  ⟨∂ε⟩ = −h⟨ε⟩, so ε hears a line of T at level k by ⟨[L_k, ε]⟩ = k h_ε ⟨ε⟩, the ring's one-point
  function of ε. In the vacuum it is 0, and of the Ising model's three families only σ's holds ε, by
  C_σεσ = ½, so it comes from the σ states alone: for the free fermion ⟨ε⟩ = η(q)η(q̄)/2Z
  (q = e^(−β_L), q̄ = e^(−β_R)), silent on a cold ring, 0.12 at β = 2, and fading again hot.

Each is normalised as T + T̄ is, by its two-point function (T or T̄ alone √2 times its share,
∂X∂̄X, ∂X and ε against T + T̄'s √c). T + T̄ by itself sounds alike in every theory (above); an
operator of the theory's own at a pickup tells them apart.

Most of them are silent somewhere, by these rules: ε on a cold ring (and, by 2 quanta, a hot one),
the modulus on a cold ring without a Flux and at R = 1, the currents without a Flux and at half a
quantum, T − T̄ on a ring at rest at the strike point and opposite it. Where one is, the list names
it by its symbol and says why ("ε: silent on a cold ring"): the page reads how loud each is from the
engine's own lines, and calls it silent under a ten-thousandth of the sound T + T̄ makes at the
strike point (80 dB under). ε is at its loudest near a Ring temperature of 0.2 quanta, about 14 dB
under T + T̄, its strongest line the note itself, which T + T̄ all but leaves out.

**Levelled together.** A pickup round the ring, or reading a descendant, hears the ring more or less
loudly than one at the strike reading O. So the two are levelled by one gain: the louder of them,
reading the struck operator's own descendant where it sits, is as loud as a pickup at the strike
reading O (by at most 40 dB). The other keeps its share, so a pickup on a node is quieter than one
off it, and ∂O and ∂̄O of a spinning operator differ between the ears by h/h̄. An operator of a
pickup's own is levelled with T + T̄ there: a silent one stays silent.

The tests check each against the algebra: T − T̄ and T at the strike against (A − B)/(A + B) and
√2 A/(A + B) from the model's ⟨h⟩ and ⟨h̄⟩ (its partition function), on the circle turning either way
and on the Ising and tricritical Ising models (to 1e-5); a pickup 20° round against
A e^(ikθ) + B e^(−ikθ), in the sound (1 %, 0.5°); the modulus against (1/2β) ∂ ln Z/∂ ln R (1e-4);
ε against the Virasoro algebra by hand to level 1, ⟨ε⟩Z = ½(qq̄)^(1/24)(1 − q − q̄ + …) (1e-5), and
warm to hot against the free fermion's η(q)η(q̄)/2Z to all orders (1e-6); each name of a silent one
against the sound (that pickup under 1e-4 of T + T̄ at the strike, and above it where none is named);
and the reads against iw and h/h̄. These pickups come from PhuzzBox's Conformal Ring, whose pickups hear
the ring's linear response, Σ (p_a − p_b): here a strike's lines carry their energy, Σ (p_a + p_b),
and the halves' coth(βk/2) comes with it.

**Duplicated and mirrored pickups** (**Pickups**). Independent, each pickup has its own controls.
Duplicate gives the right pickup the left's: its angle (the other way round from the strike), its read
and its operator. Mirrored makes the right pickup the left's mirror image across the strike point: the
same angle the other way round, reading the mirror of what the left reads. A mirror, parity θ → −θ,
exchanges the left movers and the right movers, so it takes ∂ = (∂ₜ + ∂_θ)/2 to ∂̄, T to T̄ and ∂X to
∂̄X (on the circle it keeps a state's momentum m and turns its winding n round, so p_L and p_R change
places), and changes the sign of ∂_θ and of T − T̄; O, ∂ₜO, T + T̄, the modulus and ε are their own
mirror images. So where the strike and the ring are mirror-symmetric too (T + T̄ at the strike, on a
ring that does not turn, under a flux or not) mirrored pickups hear exactly the same: the two halves
of a line of T + T̄, c_T e^(ikφ) and c_T̄ e^(−ikφ), are equal there, and ∂O at −θ, ik c_T e^(−ikθ), is
∂̄O at θ. Then what tells them apart is what breaks the mirror: Rotation, which parity turns the other
way (the right at Ω hears what the left hears at −Ω), or a spinning operator at the strike. Duplicated
pickups on that same ring hear the same only reading what is its own mirror image; reading ∂O, T or ∂X
they hear each line turned by 2kθ from one to the other, and reading ∂_θO or T − T̄ with opposite
signs. The tests check all of these from the engine's lines (to 1e-9) and, for a still ring, in the
sound sample for sample. A heated or quenched ring hears only how far apart the pickups are, so
Duplicate and Mirrored are alike there, the two pickups 2θ_L apart.

### 9. Synthesis

Each ring sounds as up to 96 complex oscillators, one per line, each turning at its line's
frequency and growing or shrinking to its line's amplitude over each 128-sample chunk (exactly, by
a complex multiply a sample). Every chunk the ring's β is solved again, by Newton's method from the
last chunk's β and ensemble (its ⟨Δ⟩ moved to first order when the rim speed has moved,
∂⟨Δ⟩/∂Ω = β Cov(Δ, s)) until ⟨Δ⟩ is within 10⁻⁶ of the energy, and its lines are listed: every
state family below twice the mean dimension and 24 temperatures above it and under 20 kHz, the
loudest 96 kept. A line starts at a phase drawn from the key, the strike and the
line, so two strikes are never alike in their phases, and the lines are heard as heat, not as a
click train. Families with the same Δ (at R = 1 the currents and the (±1, ±1) states, and wherever
R² is rational) are one line, their powers and cross-spectra added, as their states' are. A line
that joins or leaves a ringing key (as the radius moves through a point where lines meet) fades in
or out over 10 ms, and each pickup's weight on a line glides over 20 ms (in a straight line, so a
pickup moved across a line's node passes through it), so neither clicks.

Under a probe, a spectrum (up to 512 lines, the strongest) is computed once for each probe, theory,
radius, temperature, rotation and pickups (where each sits, what it reads), and kept (the latest
32): a held key costs no more than a heated one. Each pickup's weights on it are made from the
spectrum again at the pickup's angle (free at the strike point, and at the right pickup's, where
the spectrum is made), and at that angle ± 10⁻⁴ rad for a descendant read round the ring or an
operator of its own. A ring whose radius, rim speed, flux, pickups or Ring temperature is moving
computes its weights again every fourth chunk (a vertex operator's every sixteenth), the rings
taking turns, and its lines' frequencies every chunk.

### 10. The String: the ring on its target

The String view draws the last key's ring as the closed string it is, lying on its target: its
field X puts each point σ of the ring somewhere on the target circle of radius R, or on the
orbifold's segment from X = 0 to πR (drawn as the circle folded onto its upper half, the fixed
points its ends). It moves now, slowed so that a wave goes round once a second (a trip takes
Δ_note/f, under a millisecond at middle C). Each point is drawn a little way off its place, round a
small circle once as σ goes round, so the string shows as the loop it is: one sitting at a point is
a small ring there, and a winding n wraps n times round, its strands apart. A theory without a
boson (all but the two lines) has no target here, and the ring itself is drawn, a circle, with its
energy. Two things are drawn, each exact.

**A probe's energy.** An operator O of weights (h, h̄) struck at σ = 0 leaves the ring in its
conformal family, Σ A(E) L₋₁^N L̄₋₁^N̄ |h, h̄⟩/(N! N̄!), E = Δ + N + N̄, each level as loud as the
engine has it: A(E) = e^(−(2πτE/Δ_note)²/2 − uE/2Δ_note), the probe's pulse of τ periods and the u
e-folds the note has cooled since. So cooling is as if the state's regulator grew: e^(−δH) with δ =
u/2Δ_note. Its energy density is T(σ + t) + T̄(σ − t), two halves that run round the ring at v in
opposite directions without changing shape (T is holomorphic). The Fourier modes of each are matrix
elements of L_k within the family, which the global Ward identity gives in closed form: the
three-point function ⟨O(z₂) T(z) O(z₁)⟩ = h z₁₂²/((z − z₁)²(z − z₂)²) ⟨O O⟩, expanded about
z₁ = 0, 1/z₂ = 0, is

  ⟨h| L₁^N L_(M−N) L₋₁^M |h⟩ / (N! M!) = h Σ_l (N − l + 1)(M − l + 1) (2h − 2)_l / l!,

for any quasi-primary O, T itself (h = 2) included. With A = e^(−εE) the sum is the density of
e^(−εH) O|0⟩, h sinh²ε / 2π(cosh ε − cos x)² each way, whose integral is Δ coth ε. T + T̄ is T's
family and T̄'s, half each. The pulses cross on the far side and meet again where they started every
trip, so the energy comes back once a trip: why a probe's lines are evenly spaced. A pulse longer
than a trip (the lightest operator of a light theory, whose note is many trips long) spreads its
energy evenly instead.

**The field, on the circle and the orbifold.** The boson as an angle φ = X/r round its target
circle, with the action (R²/4π)∫dt dσ (φ̇² − φ′²): a winding n stores R²n²/2 and a momentum m,
φ̇ = m/R², stores m²/2R², which with each wave's k per quantum is the spectrum above. A ring in
equilibrium is a mixture of coherent states (its P function: Glauber, Sudarshan), each wave's
amplitude α a complex Gaussian with ⟨|α|²⟩ = n̄ = 1/(e^(βk) − 1), at β_L = β(1 − Ω) for the left
movers and β_R = β(1 + Ω) for the right, and a coherent state's ⟨φ(σ, t)⟩ is a classical wave that
moves as the free field does. The String draws one such state, drawn from the ring's ensemble: its
zero modes (m, n) from the lattice's Boltzmann weights, its 48 waves each way from their n̄, its φ₀
anywhere. The vacuum's own fluctuations, in every coherent state alike, are not drawn. On the
orbifold the ring is in one of three sectors: untwisted, a circle state and its mirror; or twisted
round one of the fixed points φ = 0, π, where φ comes back to −φ round the ring and its waves are
half-integer. The parity projection keeps even states, (1 + g)/2, which weighs a coherent state by
(1 + ⟨α|−α⟩)/2 = (1 + e^(−2Σ|α|²))/2: each sector is then a mixture of two Gaussians, n̄ and
n̄/(1 + 2n̄), the second weighing Π 1/(1 + 2n̄). The string is drawn where φ puts it (on the
orbifold, φ and −φ one point, at the one in [0, π]); a twisted string is pinned at its fixed point.
A quenched ring is drawn at rest at one point: the Dirichlet state holds X at the brane everywhere,
and on average it stays there (on the orbifold at Brane position's place; a Neumann brane leaves X
anywhere, and the strike draws one). A probe's energy runs along the string in white, thickening it; the
dot is σ = 0, where the probe struck.

One uniform number picks the discrete parts (sector, zero modes, which Gaussian), by their
cumulative probabilities in order of energy, and fixed normal deviates the waves; as the ring cools
the same numbers give its state at each moment, each a fair draw from the ensemble then, so the
picture changes smoothly but for a quantum's jump now and then (m stepping down, a twisted ring
untwisting).

The tests check the Ward table against the Virasoro algebra's commutators alone, the pulse against
e^(−εH)'s closed form, the pulse's energy against the engine's lines, the sampled ensemble's ⟨Δ⟩,
⟨h⟩ and ⟨h̄⟩ against the partition function (the orbifold's from its circles, so the sectors and the
projection are checked against an independent formula) to 1e-9, and the drawn field's classical
energy, (R²/4π)∫(φ̇² + φ′²)dσ from finite differences, against its state's.

### 11. Off criticality: a mass

Two theories of the catalog stay free when they leave their critical point: the Ising model, a
free Majorana fermion, and the circle at R = √2, a free Dirac fermion (two Majoranas). Each has
a relevant operator that keeps it free when added to its action, its mass term: the Ising model's
energy operator ε (h = h̄ = ½, the temperature's distance from T_c), and on the Dirac point two, one
for each side of the slider, the circle's two scalars of Δ = 1 that open a gap and keep it free: its
winding operator cos(R X̃) above 0 and its momentum operator cos(2X/R) below. With it nothing is scale invariant any more:
what the ring sounds depends on how many correlation lengths ξ = 1/m go round it, mL. The two are a
family of their own, **Free fermions**, and its **Criticality** menu gives them a mass: the **Mass**
slider is then μ = mL/2π, from −4 to 4 (mL up to 8π), and at 0 the ring is the critical one, heated. (The
Ising model is a minimal model too, and the Dirac fermion a circle, but there m or the Radius would take
the mass away as it moved off them.)

In units of 2π/L a fermion of momentum k round the ring has energy ε_k = √(μ² + k²), and the ring's
states are the modes' Fock states, in two sectors: Neveu–Schwarz (NS, the fermion antiperiodic
round the ring), k ∈ ℤ + ½, and Ramond (R, periodic), k ∈ ℤ, its zero mode of energy |μ|. Each sector
is projected on a fermion parity, the zero mode counted (Fonseca and Zamolodchikov, §2):

| Theory | NS | R | Ground state, lightest state | Gap |
|---|---|---|---|---|
| Ising, T > T_c (μ > 0) | even | odd | one vacuum; one fermion at rest | E_R − E_NS + μ |
| Ising, T < T_c (μ < 0) | even | even | two vacua, tunnelling | E_R − E_NS |
| Dirac, cos(R X̃) (μ > 0) | even | odd, both counted | one vacuum; a fermion at rest | 2(E_R − E_NS) + \|μ\| |
| Dirac, cos(2X/R) (μ < 0) | even | even, both counted | two vacua, tunnelling | 2(E_R − E_NS) |

At μ = 0 both Ising rules give the Ising model's four towers (NS even: 1 and ε; R: σ), and both Dirac
rules the circle at √2, which the tests check to 10⁻¹². The two Dirac masses are as unlike as
Ising's two sides: cos(2X/R) has two minima round the boson's circle and cos(R X̃) one, and within
each the slider's sign is no physics (a shift of the boson turns it over), so each takes |μ|.
Each sector's ground state has its own
Casimir energy, per Majorana (the bulk's energy, the same in both, left out):

  E_R(μ) = 2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) − 1) = (μ/π) Σ_n K₁(2πμn)/n,
  E_NS(μ) = −2∫_|μ|^∞ √(q² − μ²) dq/(e^(2πq) + 1) = (μ/π) Σ_n (−1)ⁿ K₁(2πμn)/n,

1/12 and −1/24 at μ = 0, both going to 0 as e^(−2π|μ|) (the engine takes the integrals, the tests
the Bessel sums). Their difference sets the gaps (with no flux; below):

| mL | 0 | π/5 | π/2 | π | 2π | 4π |
|---|---|---|---|---|---|---|
| E_R − E_NS | 1/8 | 0.0818 | 0.0402 | 0.0108 | 6.3 × 10⁻⁴ | 1.6 × 10⁻⁶ |
| Ising gap above T_c | 1/8 | 0.182 | 0.290 | 0.511 | 1.0006 | 2.0000 |
| c_eff, Ising | ½ | 0.407 | 0.225 | 0.064 | 0.0038 | 1 × 10⁻⁵ |
| c_eff, Dirac | 1 | 0.814 | 0.450 | 0.128 | 0.0075 | 2 × 10⁻⁵ |

The effective central charge the ground state gives, c_eff = −12 E_NS per Majorana (E₀ = −c/12
at a critical point), falls from c to 0, a gapped theory's, as the ring grows past ξ: the flow the
mass starts, which the Theory space view draws as a bar.

The note stays on the lightest state, as everywhere. **Above T_c** it is one fermion at rest, and
over it the fermion moving round the ring, (E_R − E_NS + √(μ² + k²))/gap × the note (1.414 × for
k = 1 at mL = 2π), crowding down toward the note as mL grows; pairs from the NS sector,
2√(μ² + ¼)/gap (2.23 × at mL = 2π), and so on: on a large ring the lines gather near 1, 2, 3 × the
note, the numbers of particles. **Below T_c** the note is the two ordered vacua's splitting by
tunnelling, E_R − E_NS, about e^(−mL): at mL = π/2 the first pair sits 27.8 × above it, at 2π
3560 ×, out of hearing, and the ring plays one plain sine. The Dirac point's right side sounds as
Ising above T_c (its fermion and antiparticle at rest, the note), its left as Ising below (the
tunnelling of its two vacua).

**A flux on the Dirac point's left.** The flux (§6) threads the windings' U(1), whose charge is the
Dirac fermion's own: a fermion is half a winding (F = 2n), so it takes a_f = a/2 of its quanta, a =
the Flux's. The mass cos(2X/R) is that charge kept, ψ̄ψ; cos(R X̃) carries winding ±1, a pair of
fermions made or taken away, and breaks it, so on the right the flux would twist nothing. So the flux is a
choice of its own, **Criticality: With a mass, and a flux**, whose mass is cos(2X/R)'s on both sides of 0 (its
sign is a shift of the boson, and no physics). With it a particle's momenta are shifted to ℤ + b + a_f and an antiparticle's to
ℤ + b − a_f (b = ½ NS, 0 R): each |j| parts into an outer and an inner branch, |j| ± a_f, and
each sector's ground state is the Casimir energy of modes at ℤ + x, per Majorana

  E(x) = 2∫_|μ|^∞ √(q² − μ²) Re 1/(e^(2πq − 2πix) − 1) dq = (μ/π) Σ_n cos(2πnx) K₁(2πμn)/n,

x = ½ + a_f (NS) and a_f (R): the two above at a_f = 0, (x² − x + 1/6)/2 at μ = 0, where the ring is
the circle at √2 under the flux, which the tests check to 10⁻⁹, state by state m²/4 + m·a_f + n² + N
(m = the fermions' axial charge, the circle's momentum). On a large ring the tunnelling goes as
cos(2πa_f) = cos(πΦ/Φ₀): the flux bends the note down, 0.951 × at a tenth of a quantum, 0.707 × at a
quarter, and at half a quantum the two vacua are one energy and the note is gone, the strike's energy
left to the pairs far above. The note itself stays the gap with no flux, as the circle's does.

The ensemble is exact: Z = ½[Π(1 + x_k)ⁿ ± Π(1 − x_k)ⁿ] per sector, x_k = e^(−β(ε_k − Ωk)), n
Majoranas, by a recursion on the modes split by parity; a strike's β is solved from it as for any
ring, the energy in quanta of the gap. The lines are a catalog's, built once for each theory: every
**pattern** of filled modes (how many fermions at each |k|) up to the level Σ n|k| = 24 for the
Ising model (4313 patterns in 49 groups, NS and R) and 20 for the Dirac fermion's right side (4824
in 41). Its left side's patterns are by branch, the flux parting the outer and inner ones, up to
level 12 (4464 in 126 groups, each a sector, a level and an axial charge m, one line of the circle
under the flux); its states sit mostly in its two vacua, so a lower level holds a strike. A
pattern's states differ only in their momenta's signs: one energy, one line, the signs giving its
spins for the two pickups. Each group, a sector at a level, is one line of the critical theory at
μ = 0 and keeps that line's key, so a mass gliding out from 0 bends the critical theory's lines
without a break, the group's patterns splitting into lines of their own as it grows (once they spread
over 10⁻⁵ of their energy). A mass glides like the radius (50 ms) and lands on 0 within 10⁻⁶. With A
slide moves set to Mass, a note's own slide adds up to 2 to the slider's μ at the key's top end
and takes as much away at its bottom, so a ring below T_c slides up through it and one above it
slides down through it.

| Preset | Mass (μ) | What it is |
|---|---|---|
| Ising above T_c | 1 | one particle, moving round the ring: 1.414, 2.23 … × the note |
| Ising below T_c | −0.25 | the two ordered states tunnelling: the note, and 27.8 × above it |
| A massive Dirac fermion | 1.5 | particle and antiparticle |
| Slide takes the Ising model through T_c | −1, slide | each key's slide takes its ring from ordered to disordered |
| The Dirac fermion's other mass | −0.3 | its two vacua tunnelling: the note, and the pairs 18.7 × above it |
| Slide threads a flux between the Dirac fermion's two vacua | −0.5, Flux slide | each key's slide bends its note down to silence |

### 12. Flows between theories

The Theory space view draws the renormalization-group flows known between the theories here:
where a theory goes when its least relevant field is added to its action, with the sign of the
coupling that leaves it gapless (the other sign opens a gap). They are drawn, not played: a ring
always sounds a fixed point. Along every one c falls, as Zamolodchikov's c-theorem says it must.

* **The minimal models, a step down the ladder.** M(m + 1, m)'s φ₁,₃, h = (m − 1)/(m + 1), flows
  it to M(m, m − 1), arriving there along φ₃,₁, h = (m + 1)/(m − 1), irrelevant (A. B.
  Zamolodchikov, at large m, where the flow is short: c falls by 12/(m − 1)m(m + 1); for every m
  as massless scattering, found for the tricritical Ising model and proposed for the rest, by Al. B.
  Zamolodchikov). The A series flows to A; the D series to D
  (Klassen and Melzer), but for the three-state Potts model, D₅, which goes to the tricritical Ising
  model, A₄; and three E models, at m = 12, 18 and 30, to the E models at 11, 17 and 29 (Ravanini),
  which have no φ₁,₃ of their own and so flow nowhere. The Ising model's φ₁,₃ is ε, its mass (§11),
  and takes it to a gapped theory. Under each model's row a small arc runs to the model it flows to;
  the chosen model's is lit, its φ₁,₃ (and its twin, (m − 1, m − 2)) is dashed in the Kac table, and
  the readout says where it goes.
* **Past c = 1, in the families.** The coset SU(2)_k × SU(2)_l / SU(2)_(k+l), k ≥ l, flows to
  SU(2)_(k−l) × SU(2)_l / SU(2)_k (Crnković, Sotkov and Stanishkov, at large k): with l = 1 that is
  Zamolodchikov's flow, with l = 2 the N = 1 models' m → m − 2; SU(2)₃ × SU(2)₄ / SU(2)₇ goes across
  c = 1 to the tetracritical Ising model, and SU(2)₃ × SU(2)₃ / SU(2)₆ to a gapped theory. Ising × a
  minimal model flows as the minimal model does (Ising × tricritical Ising to Ising², the orbifold at
  √2), and the tricritical Ising model squared, by one copy's flow, to Ising × tricritical Ising. An
  arrow runs from the chosen theory to where it goes.
* **Not drawn:** the ℤ_k parafermions' and W₃'s flows, and any at c = 1, where moving along the two
  lines is marginal and changes no c; the Dirac point's mass (§11) is the one way off them here.

### 13. The open strip

Shape cuts the ring open: **Open strip** puts a boundary condition at each end of the key's strip,
a and b, and plays its states, the open strings stretched between them (Cardy). Its two ends are
the End a and End b controls under Shape, each a boundary condition: a brane and its place on
the two lines, a Cardy state on the minimal models, of the same kinds a quench lets a ring go
from. Only one chiral algebra acts on a strip, the two ends tying its
left and right movers into one, so its states are the representations a and b fuse to, each with
its descendants, and have no spin: a strip has no Rotation, flux or mass, both pickups hear it
alike, and a strike only heats it (Probe is not offered). A strip of width L has energies
E = πv(h − h₀)/L above its ground state h₀; each key's strip is sized so that its gap, the lightest
state above that, is the key's note, as a ring is (so its width follows the ends' kinds). Where a
brane's position slides the strings between the ends, the note is the gap with the two branes together,
as a ring's under a flux is its gap with none: the position then moves the lines and never the key's
pitch, and the lowest line comes down under the note, or goes over it, as the branes part. (A note on the
shortest string itself would have the strip's size run away as two strings drew level half way round the
circle, and jump back at the next.) A strike leaves
heat as on a ring: each line is as loud as the energy its states hold, n Δ e^(−βΔ) over the gap's
Z, β solved from the strike's energy, and the strip cools, and a press holds it, the same way.

  Z_ab(q̃) = Σ_i n_ab^i χ_i(q̃),   q̃ = e^(−β̃),

and seen the other way round, as the cylinder between a's and b's boundary states, the same function
is ⟨a| q^(H/2) |b⟩ (Cardy's condition), which the tests check from the bulk's side wherever a strip
is built:

* **The minimal models, A series:** a and b are Cardy states, Kac labels, and n_ab^i is Verlinde's
  fusion number, Σ_j S_aj S_bj S_ij/S₀ⱼ, a product of two SU(2) fusions over the Kac table. On the
  Ising model (Cardy 1989): up to up holds the identity's states alone, χ₀ (h = 2, 3, 4 … over the
  vacuum: the note at h = 2, the lines at 1, 1.5, 2, 2.5 … × it); up to down holds ε's, χ_½
  (½ + N: a harmonic series); fixed to free σ's, χ_1/16 (a harmonic series too); free to free
  χ₀ + χ_½ (½, 3/2, 2, 5/2 …: a harmonic series on ε's line, without its second).
* **D and E:** Behrend, Pearce, Petkova and Zuber's states (x, a), a Kac index and a node of the
  graph, whose strips hold n = N_xy^r (V_λ)_ab, the A side's fusion number times the graph's fusion
  matrix, built from its adjacency matrix (V₂ = G, V_(λ+1) = G V_λ − V_(λ−1)). On the three-state
  Potts model, D₅ with D₄ on s: A to A holds χ₀ + χ₃ (W at h = 3), A to B ψ's χ_⅔, A to the mixed
  BC ε's χ_⅖ + χ_7/5, A to AB σ's χ_1/15, A to free χ_⅛ + χ_13/8 (Cardy 1989), free to free
  χ₀ + χ₃ + 2χ_⅔ and A to the new boundary χ_1/40 + χ_21/40 (Affleck, Oshikawa and Saleur). Unlike
  a quench, (x, a) and (h_A − x, a) are different ends here: their strips with a third end differ.
* **The circle:** a Dirichlet end is a D-brane at a point X = Rφ, φ its brane position (0° to
  180°), a Neumann end a brane wrapped round the circle with a Wilson line θ, its brane position
  then (Polchinski). Two Dirichlet ends hold the strings stretched from one to the other, w + δ
  times round, δ = (φ_a − φ_b)/360°, h = r²(w + δ)² + N with
  p(N) oscillations, in the frame r = max(R, 1/R); two Neumann ends the T-dual, (w + δ)²/r² + N.
  Seen as the cylinder, the two branes' states hold every momentum (winding), each with a phase
  cos(2πmδ) from their distance apart, which Poisson's sum turns into the stretched strings. One end
  of each: the field is held at one end and free at the other, its waves half-integer, h = 1/16 +
  K/2 with q(K) states (partitions into odd parts), a harmonic series at every radius; on the
  cylinder it is the two branes' overlap, (1/√2)Π 1/(1 + q²ⁿ), with no zero modes in common. Moving
  end b's brane stretches the strings that wind one way round and shortens the others: each pair of
  winding lines splits, one coming down and one going up, while the oscillations stay.
* **The orbifold:** ends of one kind, each stuck or free (Place, §8). A free brane is a brane and its image,
  so its strings reach b and b's image: two lattices, at δ = (φ_a − φ_b)/360° and (φ_a + φ_b)/360°. A
  fractional brane, at either end of the segment, holds half a brane's strings: to the same end
  every w ≠ 0 once and the even oscillations (½(p(N) + c_N), c from Π 1/(1 + qᵏ)), to the other end
  the strings stretched half way round, w + ½ for w ≥ 0; a bulk brane to a fractional one, one lattice.

T, O and I, and the theories past c = 1, have no strip here (their boundary states are not built),
and play their ring.

The views show the strip. **Ring** draws it cut open at the bottom, its ends a and b there, each
with a tag that names its boundary condition and changes it (a brane's with a dial of the target).
The pickups stay on the strip: each one's 0 to 180° runs from the strip's middle to an end, and none
goes past an end, where there is no strip (on a heated strip both hear it alike, wherever they are).
**Lines** names its ends. **States** draws its open strings: across, on a minimal model the
representation each is in (at its h), on the two lines how far it is stretched (w + δ), and Δ over
the gap up. **Spectral flow** draws its levels over its gap against R on the two lines, flat on a
minimal model. **String** draws, on the two lines, a sample of its open string between its branes:
its sector drawn from the heat, each standing wave from its own; on a minimal model the strip
itself.

### 14. The S-dual channel

A ring at inverse temperature β sweeps out a torus in imaginary time, its circumference L one way
and ħβ the other, and its partition function Z(τ), τ = iβv/L, is the trace over the ring's states
of e^(−βH). The same torus read with its two directions swapped is a ring whose circumference is
the first one's ħβv and whose Euclidean time is L: the same Z, so the spectrum must satisfy

  Z(τ) = Z(−1/τ),   Z(τ) = Σ_i e^(−β(Δ_i − c/12))  (β in units of the energy per unit Δ, 2πv/L),

modular invariance, which every theory here obeys (Cardy 1986; the tests check it in all of them,
across the whole range Channel uses, to 10⁻¹² in ln Z). **Channel: S-dual** plays that other ring,
rescaled as every ring is so that its lightest state is the key's note: the ring at

  β′ = 4π²/β,   kT × kT′ = 1/(2πΔ_gap)² in quanta of the note,

its lines the ring's own, each as loud as the energy its states hold at β′, all of them holding the
strike's energy. The two channels meet at the self-dual temperature, β = 2π, kT = 1/(2πΔ_gap):
0.32 quanta on the circle at R = 1, 1.27 on the Ising model, 2.9 on T and 8 on I. A ring hotter than
that is heard as a cold one, and a colder one as a hot one: a hard strike sounds plain and a soft
one bright, and a held note brightens as it cools; on I, whose self-dual temperature is 8 quanta,
most strikes are heard hot. Mean energies follow from Z alone: ⟨Δ⟩ at β′ is
c/12 − (β/β′)(⟨Δ⟩ − c/12), which at a cold β is Cardy's ⟨Δ⟩ ≈ (c/12)(β/2π)², the hot ring's energy
fixed by the cold one's Casimir energy. Turning, its two chiral halves are at β_L = β(1 − Ω) and
β_R = β(1 + Ω), and each goes to its own dual, 4π²/β_L and 4π²/β_R: the dual ring is at
β′ = 4π²/(β(1 − Ω²)), turning the other way, Ω′ = −Ω.

A quench is a cylinder rather than a torus: the ring between two copies of the boundary state,
⟨B| e^(−βH) |B⟩ (H in units of the energy per unit Δ), whose other channel is the open strip with B at both ends, at β̃ = 2π²/β (Cardy's
condition, §13). S-dual, a quench plays that strip, sized as a strip is (its gap the note), and a
strip with one boundary at both ends plays the quench from it: the two are one cylinder, the
strip's states the open strings that run along it, the quench's the closed strings that run across.
A hard quench (β small) is heard as a cold strip, its lightest line alone, and a soft one as a hot
strip.

There is no dual to hear under a flux (its twist round the ring becomes a twist in time, a chemical
potential, whose weights take both signs), off criticality (a mass breaks the conformal symmetry
the duality is part of), under a probe (an operator's correlator in the other channel is no ring's
spectrum), or on a strip with two different ends (its closed channel's weights, ⟨a|j⟩⟨j|b⟩, can be
negative). So the flux hides while Channel is S-dual, and a strip has end a's boundary at both ends (End b
hides); under a mass or a probe Channel hides, and the ring plays as struck. On the orbifold only the stuck
branes are offered S-dual. The strings from a free one to its own image shorten to nothing as it nears an
end, so a quench's strip would run down out of hearing on the way there; and a strip's quench would leap two
octaves where the brane crosses the middle of the segment, which holds none of the odd momenta. **Lines**, **Ring** and the views
show what is heard: a quench's strip as a strip, a strip's quench as a ring, the dual ring turning
the other way.

### 15. Gauge: from the circle to its orbifold

The orbifold is the circle with its reflection X → −X gauged: a ℤ₂ gauge field lives on the torus
the ring sweeps out, and the partition function sums over the four ways it can wind, a twist (or
none) round the ring and one in time (Dixon, Harvey, Vafa and Witten 1985; Ginsparg 1988):

  Z_orb = ½ (Z₊₊ + Z₊₋ + Z₋₊ + Z₋₋),

Z₊₊ the circle's own, Z₊₋ its trace with the reflection inserted (the states it keeps count +1,
the ones it turns over −1), and Z₋₊ and Z₋₋ the twisted sectors: strings closed only up to the
reflection, pinned at its two fixed points. **Gauge** g weighs the three twisted bundles by g/2 each,
and the trivial one by what counts the vacuum once:

  Z_g = (1 − g/2) Z₊₊ + (g/2)(Z₊₋ + Z₋₊ + Z₋₋) = (1 − g) Z_circle + g Z_orb.

The torus's modular transformations permute the three twisted bundles among themselves (S swaps
Z₊₋ and Z₋₊, T swaps Z₋₊ and Z₋₋) and leave the trivial one alone, so this is the one way to weigh
them, the vacuum counted once, that is modular invariant at every g (the tests check it to 10⁻¹²),
and the S-dual channel (§14) plays it too. At g = 0 the ring is the circle, at 1 the orbifold at the
same radius, and between them a mixture of the two at one temperature: each state the reflection
keeps counts once, each it turns over 1 − g (the currents ∂X and ∂̄X at Δ = 1, one of each pair of
momentum and winding states ±(m, n), the odd oscillations), and each twisted state g: σ at Δ = ⅛,
twice (once at each fixed point), and the twisted towers at 1⅛, 2⅛ …. The temperature is the one at
which the mixture holds the strike's energy.

The note stays the circle's lightest state, so the ring keeps its pitch as Gauge moves and the
twisted lines come in where they sit against it: at R = 1, where the note is Δ = ½, σ is two
octaves under it; it meets the note at R = 2, the Kosterlitz–Thouless point, and is over it past 2.
At R = 1, Gauge all the way plays the circle at R = 2 (the orbifold at R = 1 is that circle, §1),
two octaves down. **Theory space** draws the ring g of the way along a dashed line from the circle
to its orbifold at the same radius, **States** the circle's states and the orbifold's, each lit by
its share, and **Spectral flow** the twisted lines, dashed, as bright as g.

It is a family of its own, **Circle, gauged toward its orbifold**, since a gauged ring is only heated, and
holds no flux (the reflection takes Φ to −Φ, so a ring threaded by one has no reflection to gauge), mass,
operator or boundary state: at g = 0 it is the circle's heated ring, and Gauge rises from there without
taking anything away. Rotation turns it as it turns the circle.

### 16. A quench's light cone

A quench (§8) is heard through the states its boundary state holds, and they all have spin 0, so a
quenched ring settles with both pickups hearing it alike. But it does not start that way. Let go
from e^(−τ₀H)|B⟩, the ring behaves as if every point sent out a pair of quasiparticles, one each
way at the speed of light v, entangled with each other and with nothing else (Calabrese and Cardy
2006). Two points r apart (the shorter way round) are then uncorrelated, each in step only with
its own boundary, until the pair from halfway between them reaches both, at t* = r/2v; after it
they are correlated as the settled ring is. The step from one to the other runs through the
cross-ratio of their two-point function,

  η = e^(πt/τ₀) / (e^(πr/2τ₀) + e^(πt/τ₀)) = 1 / (1 + e^(−π(t − t*)/τ₀))   (v = 1, r and t ≫ τ₀),

as wide as τ₀, so a softer quench (a longer τ₀, β = 2τ₀ in the units of §2) has a softer front.

At v the front is far too fast to hear: the farthest the pickups can be, half the ring apart, it
reaches them at L/4v, which is Δ_gap/4 of the note's period (2πv Δ_gap/L is its angular
frequency), under a quarter of a period. So **Light cone** slows it: T is the time the front takes
to reach pickups opposite each other, a quarter of the ring each way, so pickups θ apart (the
shorter way, in radians) meet it at t* = Tθ/π, and τ₀ = β/2 in units of L/2πv is a time βT/π in
it. Before the front each pickup is in step with its own part of the ring and not with the other:
each line is heard by the two at a phase of its own, φ, random from line to line, half each way,
so the quench starts as a wide stereo image. As the front reaches them φ shrinks as 1 − η, and the
lines draw into the middle, where they stay. The pickups together hear it in the middle throughout,
and Light cone at 0 plays it at v, at once. **Ring** draws the front, white inside the ring, growing
from halfway between the pickups until it meets them.

The phase is a picture of the correlation, not a computation of it. A quench is the same at every
point round the ring, so the mean of any operator is the same at both pickups at every moment;
what the light cone moves is their connected correlation, the fluctuations each one hears, its
own before the front and shared after it. The model keeps the lines' powers (the energy each holds,
which the light cone does not move) and stands for that correlation by their phases between the
ears: at random before the front, in step after it. A quench heard in its S-dual channel (§14) is a
strip, with no light cone, and plays as before.

### 17. The generic theory: any c

Every conformal field theory has its vacuum, and over it the stress tensor's family: the Virasoro
descendants of the identity, h = 0, 2, 3, 4 … on each side (L₋₁ kills the vacuum, so no level 1),
p(n) − p(n − 1) states at level n. On its own that family is not modular invariant; to be, a theory
must also hold its image under S, which is a continuum of primaries. Writing c = 1 + 6Q²,
Q = b + 1/b, and a primary's weight h = (c − 1)/24 + P², the image of the vacuum's character is

  χ₀(−1/τ) = ∫₀^∞ dP S₀(P) χ_P(τ),   S₀(P) = 4√2 sinh(2πbP) sinh(2πP/b),   χ_P = q^(P²)/η(τ)

(Collier, Maloney, Maxfield and Tsiares, (2.15); b is on the unit circle below c = 25, where
S₀ = 4√2 |sinh(2πbP)|², positive everywhere). **Family: Generic** is that and nothing else, at a
**Central charge c** from 1 to 1000:

  Z = χ₀(τ) χ̄₀(τ̄) + χ₀(−1/τ) χ̄₀(−1/τ̄),

the part of its spectrum every theory of central charge c has, its vacuum's family dense below
Δ = (c − 1)/12 and its primaries from there up. With a holographic dual its two terms are the two
saddles of three-dimensional gravity: the vacuum's thermal AdS₃, its image the BTZ black hole
(Bañados, Teitelboim and Zanelli), and at large c Hartman, Keller and Stoica showed that every
theory whose light states are no denser than this has its free energy.

A ring of it at β_L = β(1 − Ω), β_R = β(1 + Ω) (§7) is the two at once, each with its weight,
A = χ₀(β_L)χ₀(β_R) and B = χ₀(4π²/β_L)χ₀(4π²/β_R), χ₀(β) = q^(−c/24) Π_{n≥2} (1 − qⁿ)⁻¹ at
q = e^(−β). The black hole's share is B/Z, and

  ⟨h⟩_A = Σ_{n≥2} n/(e^(nβ_L) − 1),   ⟨h⟩_B = c/24 + (4π²/β_L²)(c/24 − Σ_{n≥2} n/(e^(4π²n/β_L) − 1)),

⟨h⟩ their mixture (⟨h̄⟩ the same with β_R). S swaps A and B, so the two weigh alike exactly where
β_L β_R = 4π², at every c: on a ring at rest, at the self-dual temperature kT = 1/2π, 0.159 quanta,
Hawking and Page's transition. What c changes is how sharp it is: ln A − ln B grows as c, so the
crossover narrows as 1/c. The black hole's share goes from 10 % to 90 % between kT = 0.033 and
0.76 at c = 1, 0.13 and 0.20 at c = 10, 0.156 and 0.163 at c = 100, and within 0.0004 of 1/2π
at c = 1000. Cold, ⟨h⟩ is the vacuum family's own heat, the same at every c; hot, Cardy's,
(c/24)(1 + 4π²/β²).

Two probes strike it, both from its vacuum's family (it has no other operator, and its primaries
are a continuum, not states Heat could sound one by one): Λ (§18), and T + T̄, with the Virasoro
algebra's lines of §8, exact in any theory:

  S(k) = (2k⟨h⟩ + c(k³ − k)/12)/(1 − e^(−β_L k)) + the same with h̄ and β_R,

e^(−βk) of it given back. So it hears c only through ⟨h⟩/c. Cold, every line is c(k³ − k)/12, all
in proportion to c, and a cold ring sounds alike at every c, its note missing (k = 1 has
k³ − k = 0) and its lowest line 2 × the note; hot, ⟨h⟩ is in proportion to c too, and every c
sounds alike again. Between, the note is 2⟨h⟩, which the black hole brings: at c = 1000 none at
kT = 0.15 and about 17 dB under the sum at 0.17 (at the default Probe time), while at c = 1, whose
crossover is wide, it is already 23 dB under at 0.1. Sweep **Ring temperature** across 0.16 at a
large c and the fundamental switches on as the black hole forms; at c = 1 it fades in.

**Theory space** draws c across and the Ring temperature up (on a scale with 1/2π halfway), each
place shaded from blue (thermal AdS) to orange (the black hole) by its share at the controls'
Rotation, the line where it is half dashed (turning, it rises to √((1 + |Ω|)/(1 − |Ω|))/2π, Ring
temperature being the hotter movers'); a tap there sets c and the temperature. **Spectral
flow** draws its states against c: the vacuum's family flat across (T and T̄ at Δ = 2), the
primaries shaded from Δ = (c − 1)/12, which passes T at c = 25. **States** draws the vacuum's
family, lit by the probe (T + T̄ or Λ) cold or by its heat warm, and the primaries' wedge h, h̄ ≥ (c − 1)/24,
shaded as much as the black hole holds of the ring. A ringing key glides to a new c, in ln c as the
radius glides (its lines made again as it goes, as the Ring temperature's are).

### 18. Λ: the vacuum's next operator, and c

T + T̄ hears a theory only through c and its ring's ⟨h⟩ (§8), and c only as a factor on every line:
cold its lines are c(k³ − k)/12 at every c, and hot ⟨h⟩ is in proportion to c too. The generic
theory has no operator of its own to tell one c from another (§17). But the vacuum's family, which
every theory has, holds more than T: at level 4, beside ∂²T, one new quasi-primary (L₁ takes it to 0),

  Λ = (TT) − (3/10)∂²T,   |Λ⟩ = (L₋₂² − (3/5)L₋₄)|0⟩,   ⟨Λ|Λ⟩ = c(5c + 22)/10,

the first operator of the vacuum's family whose strength is not c times a number (it is null at
c = −22/5, the Lee–Yang model's). **Probe: Λ** strikes with it, on every theory. On the ring
(z = e^w) it is not a primary, and moves with the Schwarzian as T does, so it carries some of T:

  Λ_ring = z⁴Λ − ((5c + 22)/60) z²T + c(5c + 22)/2880,

whose zero mode is Bazhanov, Lukyanov and Zamolodchikov's I₃, the second of the quantum KdV
charges. Its Fourier modes on the ring are A_k = Λ_k − ((5c + 22)/60)L_k. Struck into the vacuum,
A₋ₖ makes Λ's own descendants (from k = 4) and T's (from k = 2), which are orthogonal, so line k is

  W_k = (c(5c + 22)/10) C(k + 3, 7) + (c(5c + 22)²/7200) C(k + 1, 3),

Λ's own lines growing as k⁷, T's as k³. Its note is missing as T + T̄'s is, and its octave and
twelfth (k = 2, 3) are T's alone. At small c Λ's own lines carry it from k = 4 up, and it sounds
bright; the larger c, the further up T's carry it (to k ≈ (6c)^(1/4), 9 at c = 1000), and it
darkens toward T + T̄. At the default Probe time its loudest line is the 6th harmonic at c = 1 (30 %
of the sound), the 5th at c = 10, and the 4th at c = 100 and at 1000, where each line's share is
within about a point of T + T̄'s.

**Warm**, a line's weight is again its commutator's, ⟨[A_k, A₋ₖ]⟩, over 1 − e^(−β_L k) (KMS, as
T + T̄'s). On the ring a field's Fourier modes commute through its square-bracket modes (Zhu's),
[A_k, A₋ₖ] = Σ_m (k^m/m!) o(Λ[m]Λ), o the zero mode, and only odd m survive:

  ⟨[A_k, A₋ₖ]⟩ = (k⁷/7!) z₇ + (k⁵/5!) z₅ + (k³/3!) z₃ + k z₁,   z_m = ⟨o(Λ[m]Λ)⟩.

Each Λ[m]Λ is in the vacuum's family, and Zhu's recursion takes its one-point function on any
module of the Virasoro algebra to the moments μ_j = ⟨(L₀ − c/24)^j⟩ and the Eisenstein series
E₂, E₄, E₆ at q = e^(−β_L):

  z₇ = c(5c + 22)/10,   z₅ = (4/5)(5c + 22) μ₁,   z₃ = (5c + 64)((2/5) μ₂ − E₂μ₁/15 + cE₄/3600),
  z₁ = 8μ₃ − 4E₂μ₂ + (E₂²/3 + (c + 7)E₄/30) μ₁ − c(c + 10)E₆/3024.

Cold, μ_j = (−c/24)^j and every E is 1, and the sum is W_k; the right movers' lines are the same at
β_R. On the generic theory, thermal AdS's moments are the vacuum character's cumulants. The black
hole's need no sum over its continuum: a one-point function of a state of weight w is a modular
form of weight w, so the black hole's z_m are the vacuum's at the dual β′ = 4π²/β_L, times
(−1)^(w/2) (2π/β_L)^w, w = 7 − m. The tests check that against an average over the black hole's
primaries, weighed by S₀(P), to a part in 10¹⁴, and the recursion against a trace over the vacuum's
states. The two saddles mix by their shares, as for T + T̄.

So c is heard twice. Cold, Λ is bright at small c and darker the larger c is. Warm, below the
Hawking–Page point a large c holds almost no heat and Λ sounds as it does cold, until the black hole
forms and brings in the note and its octave (at c = 1000 and kT 0.17 the note is 1.8 % of the sound
and the octave 11 %, against 0 and 8 % at 0.15), while at c = 1 they come in slowly. Hot, z₁, which
grows as μ₃, takes over: every line grows as k, as T + T̄'s 2k⟨h⟩ does, and the two sound alike at
every c (within a point of each other at kT = 1, alike by kT = 4).

On every other theory Λ strikes a cold ring: its vacuum, or under a Flux the circle's ground state,
a highest-weight state of weight h₀, where the same holds with μ_j = (h₀ − c/24)^j. Its warm lines
there would need the ring's moments of L₀ up to the third, which the model does not sum yet.

### 19. Primaries as keys

Everywhere above a key is a ring of its own, sized to its note, and every key plays the same
operator. Two modes turn that round (Jesse's idea): there is one ring, and each key strikes one of
the theory's primaries into it, so that the keyboard's scale is the theory's spectrum. The ring's
size is the **Ring note** f₁ = v/L, the pitch of a state of Δ = 1 (440 Hz by default); every line
sounds at its Δ times f₁, and a key at its primary's. Each key is the Primary probe of §8 with that
primary: cold, its family, lines at (Δ + N) f₁, each as loud as the family's states at level N;
warm, also what its operator does between the ring's other states.

**Two kinds of primary.** A primary is a state that every lowering operator of a symmetry algebra
annihilates, and the algebra's raising operators make the rest of the theory's states, the
descendants, from the primaries. So the word means nothing until the algebra is named, and the two
modes name two:

* **Virasoro primaries**: of the conformal symmetry alone, L_n and L̄_n, which every theory has.
  Below c = 1 a unitary theory has finitely many of them, the Kac table's. From c = 1 up it has
  infinitely many (Cardy), and the keyboard runs on.
* **Extended primaries**: of the theory's whole chiral algebra, T and every other operator of h̄ = 0
  it has, with their mirror images: the circle's currents, the Potts model's W of weight 3, the
  vertex operators of h = pq at a rational radius. A larger algebra gathers more states under each
  primary, so it has fewer. A theory that has finitely many is a **rational** one, and its keyboard
  ends.

Every extended primary is a Virasoro primary too; the other Virasoro primaries are its descendants.
The three-state Potts model shows it with the fewest keys. Virasoro's are eight. Under its W₃
algebra W+W̄ and Y belong to 𝟙, and 9/5± and X to ε, and four are left: 𝟙, σ, ε and Z.

| Theory | Its chiral algebra | Extended primaries, keys | Virasoro primaries, keys |
|---|---|---|---|
| A series, m | Virasoro | m(m − 1)/2: Ising 3 (σ ⅛, ε 1), tricritical Ising 6 (σ 3/40, ε ⅕, σ′ 7/8, ε′ 6/5, ε″ 3) | the same |
| Three-state Potts (D, m = 5) | W₃ | 4: σ 2/15, ε ⅘, Z 4/3 | 8: and 9/5± (spins ±1), X 14/5, W+W̄ 3, Y 6 |
| D series, graph of an even number of nodes; E₆, E₇, E₈ | larger than Virasoro | the blocks of its invariant, below | the invariant's pairs |
| D series, graph of an odd number (m = 7, 8, 11, 12 …) | Virasoro | the invariant's pairs | the same |
| Circle, R² = p/q | the currents, and the vertex operators of h = pq, h̄ = 0 | (p + 1)(q + 1)/2 | no end |
| Orbifold, R² = p/q | those of the circle's even under X → −X | (p + 1)(q + 1)/2 + 3 | no end |
| Circle or orbifold, any other radius | the currents; on the orbifold, their even polynomials | no end: every vertex operator or cosine | no end |
| T, O, I | the operators of SU(2)₁ that the group's turns leave alone | 13, 25, 36 | no end |
| Ising × a minimal model | the two factors' together | the products: Ising × Potts 12 | no end |
| Past c = 1, the others | each its own (§1) | the representations the model lists | no end |
| Generic | Virasoro | 𝟙 alone: the rest are a continuum | the same |

A keyboard of more than 49 keys, or of no end, has 𝟙 and its 48 lightest, up to C8.

**The keys.** The keyboard starts at middle C with the identity, 𝟙, whose key strikes T + T̄, the
first operator of its family with a sound (lines at 2, 3, 4 … × f₁, the note itself missing). The
primaries follow it up the keys, lightest first: by Δ, then by |s| = |h − h̄|, each pair of weights
(h, h̄) once. Operators of one (h, h̄) sound alike (e^(iX/R) and e^(−iX/R), the orbifold's two σs at
its two fixed points), so they share a key. So do a primary with spin, O of weights (h, h̄), and its
mirror image Ō, of (h̄, h): every theory here is its own mirror image, so the two come together, and
their key strikes the sum (O + Ō)/√2, as the identity's strikes T + T̄ (Jesse's idea too). Each key
shows its primary's symbol, or its Δ, with ± where it is such a pair (Potts's 9/5±, W+W̄), and a key
past the last is dimmed and plays nothing.

A pair's sound comes from its two primaries' own and from what they share:

  ⟨(O + Ō)(O + Ō)⟩/2 = (⟨O O⟩ + ⟨Ō Ō⟩)/2 + ⟨O Ō⟩ (the last symmetrised).

Ō on a ring turning at Ω is O on one turning at −Ω, seen in a mirror. So on a ring at rest, as every
cold one is, the pair's lines are O's, each as strong, and where O alone sends most of a line one
way round, e^(isφ) at a pickup φ from the strike, the pair sends as much each way: cos sφ, a wave
standing on the ring, with nodes, as T + T̄'s are. ⟨O Ō⟩ is 0 on a cold ring, where two different
primaries are orthogonal, and on the circle at any temperature, where their charges differ. It is
not on the warm orbifold: O = cos(mX/R + nRX̃) takes the states of momentum ±m and winding 0 to
momentum 0 and winding ±n, and so does Ō = cos(mX/R − nRX̃), so there their amplitudes add. With
a = (m/R + nR)/2 and b = (m/R − nR)/2 (h = a², h̄ = b²) and δ = |a| − |b|, it is the correlator of a
cosine of weights (|ab|, |ab|) in the orbifold's sectors (§8), without the circle's own, times on
each side, at that side's β,

  e^(−βδ²/4) exp(2δ² Σ_{r = 1, 2, …} 1/(r(e^(βr) + 1)))  in the untwisted states' trace with X → −X,
  4^(−δ²) exp(−2δ² Σ_{r = ½, 3/2, …} n_r/r)  in the twisted states', n_r = 1/(e^(βr) − 1), and
  −1/(e^(βr) + 1) in their trace with X → −X.

Two things check it. At R = √2 the orbifold is two Ising models, and the pair of weights 9/8 and ⅛
is σ̇₁σ₂ − σ₁σ̇₂, so its warm spectrum is that of two Ising σs, each pair of their lines μ and ν at
μ + ν weighed by (μ − ν)²: the two agree to a part in 10⁶ or better, at rest and turning, at the
strike and round the ring. And at every radius ⟨O Ō⟩ is unchanged when a ring at β = 2π, a square
torus, is turned by a right angle, space for time, which exchanges its sectors.

**The circle and the orbifold.** On the circle at R² = p/q (lowest terms) the states of h̄ = 0 and
h = pq (and their mirrors) extend the chiral algebra, and its primaries are the classes of the
charges

  (j, j̄) = (mq + np, mq − np) mod 2pq,   h = j²/4pq,   h̄ = j̄²/4pq,

j and j̄ taken in (−pq, pq], where each class is at its lightest: 2pq of them (Dijkgraaf, Vafa,
Verlinde and Verlinde). A class and its conjugate (−j, −j̄) are one key, with their mirror images
±(j̄, j): that is, a key is a pair |m| ≤ p, |n| ≤ q, and (p − |m|, q − |n|) names the same one. So
the keyboard has (p + 1)(q + 1)/2 keys: 2 at the self-dual point (𝟙 and the SU(2) doublet's (¼, ¼)),
3 at the Dirac point R² = 2, 6 at R² = 3/2. The orbifold there keeps the cosines of those classes
(that of (pq, pq) it splits into two primaries of one (h, h̄), a key), and adds the twist fields σ
and τ at each fixed point and ∂X∂̄X, the primary of the vacuum family's odd half: the N + 7
primaries of Dijkgraaf, Vafa, Verlinde and Verlinde at N = pq, on three keys more than the circle's.
Two of its points check it: at R = 1 it is the circle at R = 2 (Δ = ⅛, ½, 9/8, 2 both ways), and at
R = √2 two Ising models, whose primaries are the products of 𝟙, σ and ε (Δ = ⅛, ¼, 1, 9/8, 2). A
radius counts as R² = p/q within a part in a million of it, as the presets give radii to six places
(√2 as 1.414214), and 2pq is held to 128, as the Rational lock is.

Virasoro's are more, at every radius. A vertex operator's family under the currents has the
character q^(j²)/η on each side (h = j², j = (m/R ± nR)/2). Where 2j is not whole that is one
Virasoro representation. Where it is, null states part it into one at each (|j| + a)²,
a = 0, 1, 2 …:

  q^(j²)/η = Σ_a (q^((|j| + a)²) − q^((|j| + a + 1)²))/η.

So over 𝟙 there are primaries at (a², b²) at every radius: the currents' sum ∂X + ∂̄X, on a key at
Δ = 1; ∂X∂̄X at 2; polynomials in the currents at 4, 5, 8 …. A vertex operator of whole 2j has its
own above it, and at R = 1, where every one is, the weights are the squares of SU(2)'s spins. The
orbifold keeps those over 𝟙 with a + b even, and in its twisted sector, whose characters are
q^(k²/16)/η for odd k, has primaries at (k²/16, l²/16) above σ and τ.

**The minimal models.** A D series whose graph has an even number of nodes, and E₆, E₇ and E₈, have
operators of h̄ = 0 besides T: in the Potts model, W. Their representations are the blocks of Kac
labels that Cappelli, Itzykson and Zuber's invariants multiply together, λ running along the
graph's side, of Coxeter number g: on the D series {λ, g − λ} for odd λ, with g/2 alone and twice;
on E₆ {1, 7}, {4, 8} and {5, 11}; on E₈ {1, 11, 19, 29} and {7, 13, 17, 23}. E₇ has the blocks of
the D series at g = 18, with {9} and {3, 15} exchanged on one side (Böckenhauer and Evans), which gives it
primaries with spin. A block's primary is its lightest label's. A D series of an odd number of nodes
only permutes the A series' labels, and has no such operator.

**T, O and I.** Each is SU(2)₁ with only the operators that the turns of a tetrahedron, octahedron
or icosahedron leave alone, and with them the sectors twisted by each turn. Its extended primaries
all have h = h̄. Untwisted, there is one for each representation of the group's double cover, at
h = j², j the least spin whose states hold it: T's are at 0, 1, 4, 4, ¼, 9/4 and 9/4. Twisted by a
turn of 2πa/N about an axis with M-fold turns, they are at (n + a/2N)², n = 0, ½, 1 … mod M and each
at its least, with n and −n − a/N one where the group turns the axis over: T's threefold turns give 1/36, 1/9, 4/9,
25/36, 49/36 and 16/9, twice each, and its half turns 1/16 and 9/16. That is 21 primaries for T
(Dong and Jiang), 28 for O, and 37 for I (Wu and Zhang), on 13, 25 and 36 keys. The tests make each
one's character from the group and find that their |χ|² add up to the theory's partition function.

**Past c = 1** Virasoro's are read off the spectrum. No representation of h > 0 has null states
there (Kac's determinant), so each has p(N) states N levels up, and taking those away from the
lightest up leaves the primaries. The ℤ₅ parafermions' nine keys become a keyboard without end,
the first new one the pair at (9/7, 2/7).

Some of Virasoro's primaries are known here by their weights alone: those above a vertex operator or
a twist field, but for ∂X + ∂̄X, and those past c = 1 that are not the chiral algebra's own. A cold
family needs no more. On a warm ring they sound as on a cold one.

The Probe time is in periods of the Ring note here, one pulse for the one ring, and the Ring
temperature in its quanta, one temperature: in a key's own note the pulse is Δ times as long and
the ring Δ times as cold. The Cooling time is a line at f₁'s, so that a line at f loses its power as
e^(−(f/f₁)·t/τ) whichever key struck it. A warm ring makes the fusion rules audible. The Ising
model's σ, cold, sounds ⅛, 1⅛, 2⅛ … × f₁; warm (kT = 0.3 quanta of f₁) it gains a line at ⅞
within 3 dB of its note (cold, over 130 dB under it), the energy its operator moves between ε's
states and its own (Δ 1 − ⅛: σ × σ = 𝟙 + ε). A held key on the circle or the orbifold keeps its primary as the radius moves, its
pitch gliding with its Δ; struck again, it plays what the key is at the new radius. The ring is
closed and conformal: no strip, mass, gauge or flux, and the Probe and the pickups' operators are
each key's own.

### 20. An arpeggio through the spectrum

**Mode: Arpeggio** plays the primaries in time instead of across the keys. Every held key is a ring
of its own again, sized so that the theory's lightest primary sounds the key's note, and while keys
are held the primaries strike the held rings one after another, in the order the Primaries keyboard
has them, the identity left out: every held key, low to high, at the lightest primary, then every
one at the next, whose note is Δ/Δ₁ times as high (Δ₁ the lightest's), and so on for as many as
**Primaries** says. An ordinary arpeggiator climbs a chord by octaves; this one climbs it by the
theory's spectrum. With Primaries at 1 only the chord is left, and with one key only the spectrum:
on the circle at large R the rotor's ladder, 1, 4, 9 … × the key, on the A series at large m nearly
the same ladder less one, Δ in proportion to r² − 1, so 1, 8/3, 5, 8 …; the Ising model has two
steps, σ and, three octaves up, ε.

A step is the Primary probe of §8 with that primary, on that key's ring: the same lines, the
Probe time and the cooling counted in the step's own note, and the Ring temperature in quanta of the
lightest state, one temperature for every step. Each step has a ring of its own size in the sound,
so that one step rings on under the next (**Step length**, or the pedal): operators' strikes are
linear, so what a ring struck by two of them holds is what two rings alike, struck by one each, do
together, but for the cross terms, which a cold ring's different families do not have.

**Order** can also be random, or **By heat**: each step a draw from the held keys and the primaries,
each primary as often as a ring at the Ring temperature holds it against the others, its Boltzmann
factor e^(−(Δ − Δ₁)/kT). A cold ring repeats its lightest primary, and a warmer one throws heavier
ones in, as often as heat fills them: what the Heat probe sounds all at once, one at a time.
**Within** brings a primary that would sound too far above its key down by whole octaves, striking a
ring twice as large for each.

### 21. A dialogue: fusion

**Mode: Fusion** has the Primaries keyboard, and a ring that remembers. It holds one of the theory's
primaries, 𝟙 (the empty ring) to begin with. A key strikes its primary into it, the two fuse, and
**Answer after** later the ring answers with one of the primaries they can make, sounded for
**Answer length**, which it then holds for the next strike. So each note you play is answered by
what it made of the last answer, a phrase comes back in its own rhythm, and the theory decides what
can be said: the idea is from Dan Tepfer's *Natural Machines*, where a piano answers its player by a
rule. Middle C, 𝟙, changes nothing, so its answer is what the ring holds.

The operator O_b struck on the state |a⟩ of a ring leaves a superposition of states in the families c
that a × b contains, and the share of c is its term of ⟨a|O_b O_b|a⟩, |𝓕_c|² C_abc² with 𝓕_c the
conformal block. The sharper the strike the nearer its two O_b, and in that limit each block goes by
the identity's part of O_b × O_b alone, F_c1, while C_abc² = F_1c/F_c1 (Moore and Seiberg). So a sharp
strike leaves the ring in family c with probability

  P(c) = F_1c F_c1 = N_ab^c d_c/(d_a d_b),   d_a = S_a1/S_11,

the fusion numbers N weighed by the quantum dimensions d. They add up to 1, as Σ_c N_ab^c d_c = d_a d_b.
The answer is drawn with these odds, and the Ring view shows them under the ring as a bar: every
primary the strike could have made, as wide as its odds, with the one that came filled in.

| Theory | Strike | Answers |
|---|---|---|
| Ising | σ × σ | 𝟙 ½, ε ½ |
| | σ × ε | σ, always |
| Tricritical Ising | ε × ε | 𝟙 1/φ² (38 %), ε′ 1/φ (62 %), φ the golden ratio |
| | σ × σ | 𝟙 and ε″ 19 % each, ε and ε′ 31 % each |
| Three-state Potts | σ × σ | σ 31 %, Z 19 %, 9/5± 15 %, W+W̄ 10 %, ε and X 8 % each, 𝟙 and Y 5 % each |
| Circle, any R | (m, n) × (m′, n′) | the charges added, or one taken from the other |
| Orbifold at R = √2 | σ × σ | ¼ ½, 𝟙 ¼, 1 ¼: two Ising models' |

Struck by the same key for ever, the ring holds a as often as d_a²/Σd² = S_a1²: P(a → c) d_a² =
P(c → a) d_c². That is how often an infinitely hot ring is found in each family (Cardy), so a long
dialogue wanders over the theory as heat would, however it is led.

Which operator a key stands for is part of the draw. A pair O + Ō, a vertex operator and its
conjugate, or the two Potts σs, strikes as any of its operators as often, since two different ones
have no identity in their product and a sharp strike does not see them interfere. So on Potts σ × σ
holds both σ × σ → σ† + ψ† and σ × σ† → 𝟙 + ε, and on the circle a key's charges add or subtract.

Where N, S and C come from:

* **The A series, the parafermions, W₃, the cosets and N = 1**: Verlinde's formula, or SU(2)'s fusion on
  each of the labels, P = sin(πk/h) sin(π/h)/(sin(πi/h) sin(πj/h)) at Coxeter number h for k in i × j. A
  product of two theories (Ising's times a minimal model, the tricritical Ising model squared) draws each
  by itself. The N = 1 models of even m have a label that names two primaries (the
  Ramond ground state's two halves), which a neutral strike keeps or exchanges.
* **The D series** is the ℤ₂ orbifold of the A series: its fields keep A's fusion on one label, and carry a
  charge besides that adds modulo 2.
* **The E series** has fields whose structure constants are not A's but A's times the graph's, M_λμν =
  Σ_a ψ_a^λ ψ_a^μ ψ_a^ν/ψ_a^1 with ψ the eigenvectors of the Dynkin graph's adjacency matrix (Petkova and Zuber).
  The odds so made add up to 1 by themselves on E₆ and E₈, and come to Ising's and Fibonacci's between the
  blocks of their invariants.
* **The circle**: at R² = p/q the sum is taken to its class's lightest (§19).
* **The orbifold**: cos a × cos b = cos(a + b) + cos(a − b), a neutral one being 𝟙 or ∂X∂̄X; ∂X∂̄X exchanges σ and
  τ; a cosine takes σ to σ or τ; and σ × σ makes 𝟙 and every cosine. At R² = p/q those are finitely many
  classes, each as often. At any other radius they never end and a perfectly sharp strike would go up for
  ever, so the strike's width counts: the share of (m, n) is q^Δ, with q the nome of the cross ratio
  x = e^(−4πτ), τ the Probe time in periods of the Ring note (the correlator of four twist fields is the
  circle's partition function on the torus that covers the ring twice: Zamolodchikov; Dixon, Friedan,
  Martinec and Shenker). A shorter Probe time answers higher.

The checks (`test/2dcft-tests.mjs`): Verlinde's formula with the model's S, for every pair of keys, m = 3 to 8; the
long run above, in twenty other theories, against their S matrices and characters; E₆ and E₈ between their
blocks; the circle's charges at R and at 1/R; the orbifold at √2 against two Ising models and at 1 against
the circle at 2, two ways of naming one theory; near √2, ε's share of σ × σ against (1 − √(1 − x))/2, Ising's
in closed form; and the engine's own answers over 900 strikes.

**Within** brings an answer down by whole octaves to so many over the lightest primary's note (and one
over 4 kHz in any case). A new theory, or Panic, empties the ring to 𝟙.

### 22. A canon by conformal symmetry

**Mode: Canon** is the other dialogue. The keyboard is Ring sizes', with every Probe, and the ring
listens. When every key has been up for **Answer after** your phrase is over, and it comes back moved by
a symmetry of the theory. *Natural Machines* answers its pianist at the octave and in inversion; here
the rules are the ones a conformal theory has by itself, the maps that keep angles.

Such a theory has no length of its own. Rings of circumference L/s struck at times t/s are the same
history as rings of L struck at t, every line s times as high. So an interval and a tempo are one
thing, one dilation: an octave up *is* twice as fast. That is what a tape does at twice the speed, and
here it is no trick of the tape: what comes back is the instrument itself, played on smaller rings, which
cool and are damped s times as fast.

| Answer | the phrase's time | a note at f | set by |
|---|---|---|---|
| **Dilated** | t → t/s | s f | Interval and tempo, s = 2^(semitones/12) |
| **Reversed** | t → (T − t)/s | s f | the same; T is the phrase's end |
| **Climbing** | t → t/(1 + κt) | (1 + κt)² f, gliding | Climb: (1 + κT)² = 2^(semitones/12) |
| **Inverted** | t → t | f₀²/f | the Mirror, f₀ |

* **Climbing** is the special conformal map. The maps of a line of times that leave the correlators of what is
  struck on it alone, but for a scale at each strike, are t → (αt + β)/(γt + δ): a wait, a dilation, and
  this one, whose rate dt/dt′ = (1 + κt)² changes on the way. The answer starts as you played it and
  runs faster and higher, within each note too: a ring that shrinks as it sounds. Its state doesn't notice, since
  only the ratio of a wave to the ring means anything to it, so every line climbs together.
* **Inverted** is the inversion of the plane a ring lives on, x → r₀² x/|x|², which takes a ring of radius r to
  one of r₀²/r: a note as far over the mirror as it was under it. In D4's mirror the white and black
  keys are their own image.
* **Reversed** turns the order round, each note's end its beginning. Each still begins with a strike and
  cools after it: the ring's losses are what tells it which way time goes.

**When** has the first and the last of these answer while you play, as a canon's second voice, each note
Answer after behind you. A slower voice falls further and further behind. A faster one gains on you, and
once it has caught up it starts again as far behind: a canon can't answer what has not been played. The
other two need the phrase's end, and wait for it.

The Ring view draws it under the ring: the last six seconds and the next, your notes and the ring's, as
high as they sound. The views and the keyboard follow the answer.

The checks (`test/2dcft-tests.mjs`): every note's time, length and pitch under each map, worked out by hand;
the dilated answer against the phrase's own sound at s times the speed, line by line (0.01 dB while held);
a climbing note's phase against 2πf t(t′), over its whole length, to a twentieth of a period; the voice that
catches up; and that each Answer does nothing with the settings it hides.

### 23. A mirror: the same torus, turned

**Mode: Mirror** answers each strike with its dual. The keyboard is Ring sizes', every ring closed and
struck with heat, and **Answer after** later the ring is played again as one of the other rings it
is, for **Answer length**. **Duality** says which.

A ring of circumference L at inverse temperature β sweeps a torus in imaginary time: L round the ring one
way, y L the other, with y = ħβv/L. The theory's partition function knows the torus, and not which of its loops
was called space (§14). So every loop that goes once round is the circumference of a ring with the same Z:

| Duality | the loop | how many times as high | its own y | twist |
|---|---|---|---|---|
| **S** | straight up the torus, y L | 1/y | 1/y | none |
| **ST** | the diagonal, √(1 + y²) L | 1/√(1 + y²) | y/(1 + y²) | −1/(1 + y²) of a turn |
| **ST⁻¹** | the other diagonal | the same | the same | +1/(1 + y²) of a turn |

* **S.** The harder you strike the hotter the ring, the smaller y, and the higher its answer; softly, the answer is under
  the note. And the answer's temperature is ħv/L: the note's own pitch. So how hard you play sets the pitch of the
  answer, and your pitch how hot it is. On the golden circle a strike at 0.2 is answered seven semitones
  down, one at 1 nearly two octaves up. Between them is the self-dual strike, y = 1, whose answer is itself.
* **ST** is never above the note, and never cold: y/(1 + y²) is ½ at most, so a soft plain note is answered by a
  bright one. On its way up the torus the ring turns by a part of itself, which weighs a state of spin s by
  e^(2πisθ). Two pickups θ apart hear exactly that, so it is played as the right pickup moved round by θ.
* **ST⁻¹** turns the other way. In a still ring as many states spin one way as the other, so with the
  pickups together the two sound alike; apart, their images differ.
* **T-dual** is another kind: the radius R read as 1/R, the same theory with momentum and winding exchanged
  (§6). The spectrum is the same, so a heated ring would answer with itself. So here the strike is by one
  operator, the vertex operator (m, n) that Momentum and Winding name, and the same ring answers with (n, m), Δ′/Δ times
  as high. For a pure momentum that is R⁴: a unison at R = 1, an octave at R = 2^¼ = 1.19, two at the
  Dirac fermion's √2. Turn the Radius while both sound, and the answer moves while your note stays put. A twist field of
  the orbifold keeps its Δ and so its pitch, and m = n = 0, the identity, strikes T + T̄, its own partner. The other
  families have no radius to exchange, and there Duality leaves T out.

The answer is a ring of its own. It has the temperature the turn gives it and the loudness of the strike (its own
energy may be a hundredth of the strike's, or ten times it), and it cools as every ring does. One that would sound over 4 kHz or under
27.5 Hz is brought back by whole octaves. Under S, Rotation turns the answer the other way (§14); under ST the
loop of a turning ring would lie partly in real time, so there the ring is still. The Ring view draws the torus
to scale under the ring, L along the bottom and the loop that answers in mint.

The checks (`test/2dcft-tests.mjs`): from each answer's pitch and twist, the torus it sweeps, whose Z, summed
in the test from the circle's lattice and the partitions of integers, is the struck ring's to 2 parts in 10⁵;
the temperature it sounds at; the twist, read from the phase between the two pickups on the (1, ±1) line; the
self-dual strike, ⟨Δ⟩ = c/12, answered at the unison on the circle and the Ising model; and (n, m) for (m, n) on
both lines, line by line against a key struck by it.

## What to listen for

The demos in `examples/2dcft/`:

1. **The golden radius, a bell.** A phrase and a chord at the computer keys' default strike.
2. **Harder strikes heat the ring.** One key, struck at velocities 0.15, 0.3, 0.5, 0.7 and 1: a
   plain note, then heavier states coming in, then a crowd of lines.
3. **Cooling: the overtones die first.** One hard strike held as the ring cools: the spectrum
   thins from the top down to the lightest line.
4. **Moving the radius.** A held, heated note as R goes from the self-dual point out to 6 and
   back: the momentum ladder stays, the oscillation and winding lines climb away in parabolas.
5. **The catalog, chord by chord.** The same chord on the golden radius, the self-dual point, a
   Dirac fermion, two Ising models, the four-state Potts model, and the three solids.
6. **Pickups apart, the ring turning.** The pickups a quarter of the way round and the ring
   turning one way and then the other: on headphones, the spinning lines move between the ears.
7. **Striking with an operator.** The same phrase struck with T + T̄ (lines at 2, 3, 4 … × the note,
   whose missing fundamental you still hear), with the lightest operator at R = 1 (the odd
   harmonics), and with the twist field of two Ising models (its note, then 9 and 17 × above).
8. **A warm rotor, probed.** The lightest operator struck into a circle at R = 3 as its temperature
   rises from 0 to 3.5 quanta: a plain sine on the cold ring, then the rotor's ladder of odd
   harmonics, filled as its states are.
9. **Energy density in a warm ring.** T + T̄ on the icosahedral theory's ring as it warms: the note
   itself comes in (k = 1, heard only once the ring is warm), and every line gains what the ring
   gives back.
10. **A quench.** A phrase on a heated circle at R = 2, then the same quenched from a brane on it
    (the momentum ladder 1, 4, 9 … × the note, the oscillations 16 × apart), then quenched on the
    orbifold at R = 3, where the twisted states join.
11. **Past c = 1, chord by chord.** The same chord on the ℤ₅ parafermions, the N = 1 minimal model
    m = 5, W₃(5, 6), Ising × tricritical Ising, the coset SU(2)₃ × SU(2)₃ / SU(2)₆ and the
    tricritical Ising model squared: each a chord of its own, its lines whole multiples of one pitch.

## Files

```
2dcft/index.html, style.css           page
2dcft/src/2dcft-params.js             parameters and presets
2dcft/src/2dcft-instrument.js         the descriptor: everything but the page
2dcft/src/2dcft-main.js               page wiring and views
2dcft/src/2dcft-tour.js               the guided tour
2dcft/src/2dcft-sheet.js              the String view's physics: the probe's pulses and the field
2dcft/src/2dcft-wasm.js               the engine and model, built from the C++ into
2dcft/wasm/2dcft.wasm
native/instruments/2dcft/             the physics in C++: the massive free fermions
                                      (2dcft-massive), the open strip (2dcft-strip), the
                                      circle gauged part of the way (2dcft-gauge), the
                                      generic theory of any c (2dcft-generic), the probe
                                      Λ (2dcft-lambda), each theory's primaries, Virasoro's and
                                      its chiral algebra's (2dcft-fields), and their keys
                                      (2dcft-keys), what two primaries fuse into
                                      (2dcft-fusion), the canon's maps of time (2dcft-canon),
                                      the torus turned (2dcft-mirror), what the menus have
                                      chosen (2dcft-tree) and the engine (2dcft-engine), for
                                      the plugins and the WebAssembly
the 2D CFT model (jdthaler/2dcft)     the catalog's spectra and the ring (2dcft-model), the
                                      minimal models (2dcft-minimal), the theories past c = 1
                                      (2dcft-rational), with its own tests; shared with
                                      PhuzzBox's Conformal Ring, fetched at the commit
                                      native/cmake/dependencies.cmake pins
test/2dcft-tests.mjs                  node test/2dcft-tests.mjs
test/2dcft-tree-tests.mjs             node test/2dcft-tree-tests.mjs: the tree of settings
tools/render-2dcft.mjs                node tools/render-2dcft.mjs → examples/2dcft/
```

## Simplifications

* **The keyboards of primaries stop at 49 keys**, 𝟙 and the 48 lightest. A rational radius is one
  within a part in a million of p/q with 2pq ≤ 128, and a vertex operator's 2j is whole to the same
  part. The Virasoro primaries known by their weights alone (§19) sound on a warm ring as on a cold
  one.

* **Fusion draws from the primaries on the keyboard.** The model lists a theory's 48 lightest, and where a
  strike can make heavier ones the odds are shared among those listed (where none is, the ring holds the
  one struck). Its odds are a sharp strike's, but for the orbifold's twist fields off the rational radii:
  a strike of a width would favour the lighter outcomes a little. On E₇ (m = 17 and 18) they are
  approximate: some of its fields have a label that is no exponent of the graph, whose constant is taken
  as SU(2)'s, and the odds come to between 0.6 and 1.7 before they are made to add up to 1. T, O and I
  and the generic theory give no answer: their rules are not built. The ring's answer is heard cold or
  warm as its key's strike is, and the state it is left in is that primary alone, with none of its
  descendants, as if it had cooled.

* **A canon repeats strikes, not gestures.** The answer has your notes, how hard you struck them and how long
  you held them; bends, slides and presses are not repeated, and the wheel and the controls move it as they
  move your own notes. The climbing map is applied to the phrase's times and to each ring's own; the rings are
  apart, so nothing passes between them that a map of the whole plane would have to move too. An answer's image under
  the pedal is damped when the pedal is lifted, as your notes are.

* **A Mirror's answer is taken at the strike.** Your ring goes on cooling, and its torus with it, but the
  answer is the torus of the moment you struck, a ring of a size that stays. One colder than its energy
  could tell (under 10⁻⁷ quanta) is held there: its lightest line is all there is to hear. The generic
  theory is not heated here (§17), and has no answer.

* **The generic theory is its vacuum and its S image, nothing else.** Its continuum's spins
  h − h̄ = P² − P̄² are not whole numbers, so it is not invariant under T (τ → τ + 1) and is no
  theory's exact spectrum; summing every modular image of the vacuum (Maloney and Witten) would
  make it so, and at large c the two kept here are the ones that matter (Hartman, Keller and
  Stoica). Any real theory adds light primaries of its own, which this leaves out. It is offered
  from c = 1, where the continuum starts at Δ = 0, to 1000; only T + T̄ and Λ strike it (Heat would need
  states to sound one by one, and its primaries are a continuum), with no flux, mass, strip,
  Gauge or quench.
* **Λ is warm on the generic theory alone.** Zhu's recursion makes its lines exact in any theory from
  the ring's moments of L₀ − c/24 up to the third, but the model sums only the first two (T + T̄'s
  ⟨h⟩ and the heat's variance), so on every other theory Λ strikes a cold ring and Ring temperature
  is not offered with it. The Sheet and the String draw its strike as its two families' densities
  added, Λ's own and T's, without where they interfere.
* **An open strip is heated only, and mono.** A strip's states have no spin, so the pickups hear it
  alike and Rotation does nothing; it has no flux or mass (a Wilson line on a Neumann end is the
  only twist it takes). An operator struck into a strip would need the boundary operators and their
  structure constants, which the model does not have: Probe is not offered. Its lines are cut as a
  ring's (the ear, 96 strongest), the minimal models' characters to the levels their rings use.
  On the orbifold both ends are of one kind (Dirichlet or Neumann, as end a), and its fractional
  branes carry one sign of the twisted charge (the other is not offered).
* **The S-dual channel is held between 1/40 and 64 quanta.** A cold ring's dual heats without end
  as its energy falls, and on a theory of a small gap would leave a double's range: its temperature
  is held under 64 quanta (where its lines reach some 1500 notes up, past the ear on every key) and
  over 1/40 of a quantum (where its lightest lines are all of its sound, any a gap over them
  e^(−40), 174 dB, under).
  Between, it is exactly the ring at β′. A strip's quench is held so from its boundary state's own lightest
  line, which can be far over the ring's.
* **Gauge heats only.** A gauged ring takes no operator probe or quench: those would need the
  orbifold's operators and boundary states mixed with the circle's, its matrix elements between the
  two theories' states. Nor does it take a mass: the massive orbifold is not built (the Dirac
  point's masses are both even under the reflection, so it exists).
* **A quench's light cone is slowed, and heard in phase alone.** At v the front reaches the pickups
  within a quarter of the note's period, too soon to hear, so Light cone slows it to seconds (at 0
  it is at v). Before it, the two pickups' lines are put at random phases between them, which
  narrow as 1 − η: the correlation they stand for is not computed (it would need the scaling
  function F(η) of each operator's two-point function, which depends on the boundary in detail),
  the front is η for r and t long against τ₀, and only the first front, from halfway between the
  pickups the shorter way round, is heard. On a ring the pairs keep going round and meet again, so
  a full computation would bring the pickups in and out of step after it; that is left out.
* **A warm ring under an operator on the free theories only.** T + T̄ is exact on a warm ring in
  every theory; the modulus, the lightest operator and any primary are computed warm on the
  circle, on the orbifold (but the cosines past h or h̄ = 3/2, toward which a ring is cooled from 1.1 on, a
  fade that is the instrument's and not the ring's) and on the Ising model among the Free fermions, where
  free fields give their correlators on the torus, and elsewhere they hear a cold ring. τ's ring
  is held at 1.5 quanta of its own note at most (13.5 of σ's, past the 4 of the lightest state's
  that Ring temperature goes to, so only the Primaries keyboard's reaches it): its spectrum is a
  block for each state of the lattice the heat fills, which past 1.5 takes longer to compute than a
  chunk can spare. A ring
  whose radius moves has its spectrum computed again every 4 chunks (128 samples each), a vertex
  operator's every 16, a warm orbifold's lightest operator, σ or cosine every 32 and τ every 64, its
  lines' pitches following the radius in every chunk; and a warm ring past the circle's lines are made only
  as far as its pulse reaches them, e^(−60) of its note's (Probe time). Any primary offers vertex
  operators up to |m|, |n| ≤ 6, the orbifold's twist fields σ and τ
  (not their higher excitations), and up to 48 of another theory's primaries, each (h, h̄) once
  (primaries that share it have the same cold family); past c = 1 they are the chiral algebra's,
  the rest of Virasoro's being on their keyboard only (§19).
* **A probe's spectrum is cut** at its 512 strongest lines, at Δ = 64 (its lines going out over the last 8 of
  it, so that a heavy primary's, which grow all the way there under a short pulse, don't end at their
  loudest as the Radius takes them across), at 96 levels in each oscillator
  sum, and on the warm circle at momenta |m| ≤ 64 and windings within 200 of the likeliest (a vertex
  operator's at the 16384 lines of its likeliest starts: past them is under 0.5 % of its energy, every
  line weaker than the 512th kept); in the FFT a weight under 10⁻¹³ of the strongest (after the tilt,
  for a vertex operator) is taken for rounding and dropped. A line under 20 Hz is not heard.
* **The D-branes of the two lines, none on T, O and I.** A quench is a Dirichlet or Neumann brane:
  on the circle at any point (which only changes the phases of its states), on the orbifold anywhere
  along it, a fractional brane at either end (the one with the twisted charge +; the − one sounds
  alike). The boundary states at R = 1 that SU(2) adds (a continuous family between Dirichlet and
  Neumann) are not offered, and T, O and I's boundary states (SU(2)₁'s, divided by the solid's group)
  are not built: there is no Quench there. A quenched ring stays the smoothed boundary state as it cools;
  it never thermalises. A change of boundary state as it rings makes it over into a ring quenched
  from the new state, holding its energy, as if it had been quenched from it at the strike (its
  light cone too, which spreads from the strike).
* **The String draws a warm ring's pulses as a cold ring's**, over the ring's heat (its field's
  waves, or an even glow). Their exact shape on a warm ring needs the torus's three-point function
  ⟨O T O⟩, which is not computed. Its field is one coherent state's mean, without the vacuum's
  fluctuations and the coherent state's own spread, and its time is slowed to a trip a second.
* **A probe's cooling is a constant Q**, each line losing its power at a rate in proportion to its
  frequency, not the ring's equilibrium as it cools; a restrike or a press mixes the fresh lines
  with the old by the energy the old ones still hold, as if every line were as old as that mix.
* **Each line is one steady sine with its expected power.** In a real thermal ring every line
  would flicker, its amplitude random from moment to moment (a sum of many states' random phases);
  here it is the mean, so a held note is steady.
* **A heated ring's two pickups hear each line fully coherent**, turned by ψ, with their correlation
  on the line (cos ψ) exactly the ring's. Where a line's cross-spectrum is weaker than its power
  (states of several spins in one line), a real pair would be only partly coherent. A struck ring's
  pickups hear each line's mean answer, coherent as it is (§8, the end), each line at a phase of its
  own (a strike's lines all in phase would be a click).
* **The pickups are levelled together**, so the louder always sounds as loud as one at the strike
  would: moving them, or choosing what they read, changes what they hear and how it divides
  between the ears, not how loud the ring is (by at most 40 dB).
* **Cooling is Newton's law**, one time constant for the whole ring and the ring in equilibrium
  throughout; what carries the heat away is not modelled. A strike thermalises at once.
* **Lines are cut** at 96 per ring (the faintest, on a struck ring the faintest at the pickups, give their
  power to the ones kept, so the level holds), at 20 kHz (the power above is lost, as it would be unheard), and at Δ = 64 (800 gaps on
  the solids); the ring's energy above those is under 10⁻⁶ of its whole except in the hottest
  rings at the largest radii.
* **The flux on the circle only, and Neumann branes without it.** The orbifold, T, O, I and the
  theories with c ≠ 1 have none; a Neumann quench keeps its untwisted lines. A vertex operator on a
  ring with a flux has no partner of its own spectrum (V and V† are not conjugate there), so line by
  line detailed balance holds for the Hermitian probes only (T + T̄, the modulus, cos(X/R) and a
  zero-momentum vertex operator), which the tests check. A gliding flux lands once within 10⁻³ of
  where it goes, so that lines meeting there merge rather than beat too slowly to hear. Turning near v
  under a flux, a state with spin can lie a little under the twisted ground state ((m + a)/r near nr, where
  Δ − Ωs < Δ₀), so such a ring stops short of v (§7).
* **A mass on the two free theories only, heated, and its catalog cut.** Every other theory
  is interacting off its critical point; a ring with a mass is only heated, and the String view draws
  the critical ring. A flux threads the Dirac fermion with the mass cos(2X/R) alone (the other breaks
  what it twists). The lines come from the patterns up to level 24 (Ising), 20 (Dirac, right)
  and 12 (Dirac, left, by branch): a hot ring at a large mass holds part of
  its energy in states past them (with μ = mL/2π, at μ = 1 a strike of 8 quanta keeps 96 % of it in
  the catalog and 16 quanta 68 %; at μ = 4, 81 % at 4 quanta and 5 % at 16), and that power goes to
  the lines kept, so the level holds but the highest lines are missing. A group whose patterns lie within
  10⁻⁵ of each other's energy is one line.
* **The vacuum's Casimir energy** (−c/12 quanta) is not heard: the lines are at the states'
  energies above the vacuum's.
* The radius is limited to 1–8 (below 1, its inverse), and the rim speed stops at 0.9999 v, short of v, where the
  states turning with the ring would be infinitely hot (sooner under a flux or a mass, §7).
* **The minimal models stop at m = 30** (c = 154/155); there are infinitely many more, ever closer
  under c = 1. Their lines are cut at 800 gaps as the solids' are. A Quench lets go of any of their
  boundary states, but of none but the identity's past c = 1.
* **Past c = 1, only what is known, and each family's diagonal theory.** No classification exists
  between 1 and 3/2, so the list is the families known there, not every theory: the ℤ_k parafermions'
  other modular invariants and the N = 1 models' other invariants and their fermionic forms are not
  offered. Each representation's character is
  tabled to 64 levels above its primary; a hot ring goes through the modular S-matrix, so the cut
  is not heard. Quench lets go of the identity's Cardy state only.

## Quality

High plays every line the ring lists, up to 96, on up to 32 rings. Medium keeps the loudest 48
lines of each ring and, past 16 rings, damps the oldest; Low keeps 24 and damps past 8. The lines
left out are the faintest, and their power goes to the ones kept, so a note keeps its level (within
0.5 dB at the hardest strike) and its pitch; a very hot ring loses some of its faintest, highest
lines. A probe's rings are trimmed the same way.

## Prior art and references

### The catalog

* P. Ginsparg, "Curiosities at c = 1", *Nucl. Phys. B* 295, 153–170 (1988),
  [doi:10.1016/0550-3213(88)90249-0](https://doi.org/10.1016/0550-3213(88)90249-0): the moduli
  space of c = 1 theories, the orbifold line and the three isolated theories.
* R. Dijkgraaf, C. Vafa, E. Verlinde and H. Verlinde, "The operator algebra of orbifold models",
  *Commun. Math. Phys.* 123, 485–526 (1989),
  [doi:10.1007/BF01238812](https://doi.org/10.1007/BF01238812): the rational circle's 2N primaries
  of its extended algebra and the rational orbifold's N + 7, the keys of the Extended primaries
  keyboard (§19).
* C. Dong and C. Jiang, "Representations of the vertex operator algebra V_{L₂}^{A₄}",
  [arXiv:1209.1168](https://arxiv.org/abs/1209.1168): T's chiral algebra, its 21 representations and
  their weights (§19).
* L. Wu and L. Zhang, "Representations of vertex operator algebras V_{L₂}^{S₄} and V_{L₂}^{A₅}",
  [arXiv:1603.01797](https://arxiv.org/abs/1603.01797): O's, and I's 37 (§19).
* L. Dixon, J. A. Harvey, C. Vafa and E. Witten, "Strings on orbifolds", *Nucl. Phys. B* 261,
  678–686 (1985), [doi:10.1016/0550-3213(85)90593-0](https://doi.org/10.1016/0550-3213(85)90593-0):
  the orbifold's partition function as a sum over the twists round the torus, and its twisted
  sectors (§15).
* R. Dijkgraaf, E. Verlinde and H. Verlinde, "c = 1 conformal field theories on Riemann surfaces",
  *Commun. Math. Phys.* 115, 649–690 (1988),
  [doi:10.1007/BF01224132](https://doi.org/10.1007/BF01224132): the circle and orbifold theories
  on surfaces of any genus, and the moduli space they share.
* P. Ginsparg, "Applied Conformal Field Theory", Les Houches lectures (1988),
  [arXiv:hep-th/9108028](https://arxiv.org/abs/hep-th/9108028): §8 on c = 1, the moduli space
  (fig. 14) and the special points named here.
* E. B. Kiritsis, "Proof of the completeness of the classification of rational conformal theories
  with c = 1", *Phys. Lett. B* 217, 427–430 (1989),
  [doi:10.1016/0370-2693(89)90073-7](https://doi.org/10.1016/0370-2693(89)90073-7).
* L. Eberhardt and N. Levine, "Classification of c = 1 CFTs" (2026),
  [arXiv:2609.16111](https://arxiv.org/abs/2609.16111): every unitary c = 1 theory with a
  discrete spectrum is one of these, proved by solving the modular bootstrap; the isolated
  theories' spectra as sums of circles' (eq. 3.65) and the radius convention used here.
* J. M. Kosterlitz and D. J. Thouless, "Ordering, metastability and phase transitions in
  two-dimensional systems", *J. Phys. C* 6, 1181–1203 (1973),
  [doi:10.1088/0022-3719/6/7/010](https://doi.org/10.1088/0022-3719/6/7/010): the transition
  whose critical point is where the two lines meet.

### Below c = 1

* D. Friedan, Z. Qiu and S. Shenker, "Conformal invariance, unitarity, and critical exponents in
  two dimensions", *Phys. Rev. Lett.* 52, 1575 (1984),
  [doi:10.1103/PhysRevLett.52.1575](https://doi.org/10.1103/PhysRevLett.52.1575): the unitary
  theories with c < 1 are the minimal models, c = 1 − 6/m(m + 1), with the Kac table's h.
* A. Rocha-Caridi, in *Vertex Operators in Mathematics and Physics*, eds. J. Lepowsky,
  S. Mandelstam and I. M. Singer (Springer, New York, 1985), pp. 451–473: the characters of the
  minimal models' Virasoro representations, d_{r,s}(N) here.
* J. L. Cardy, "Operator content of two-dimensional conformally invariant theories", *Nucl. Phys.
  B* 270, 186–204 (1986), [doi:10.1016/0550-3213(86)90552-3](https://doi.org/10.1016/0550-3213(86)90552-3):
  modular invariance on the torus, the modular S-matrix used for a hot ring, and the operator
  content of the three-state Potts model that the tests check.
* A. Cappelli, C. Itzykson and J.-B. Zuber, "The A-D-E classification of minimal and A₁⁽¹⁾
  conformal invariant theories", *Commun. Math. Phys.* 113, 1–26 (1987),
  [doi:10.1007/BF01221394](https://doi.org/10.1007/BF01221394): every modular invariant of the
  minimal models, the A, D and E series built here.
* J. Böckenhauer and D. E. Evans, "Modular invariants from subfactors",
  [arXiv:math/0006114](https://arxiv.org/abs/math/0006114): the E₇ invariant as the D₁₀ one's
  representations with two of them exchanged on one side (§19).

### Past c = 1

* S. R. Kousvos, A. Piazza and A. Vichi, "The Virasoro Bootstrap: from the c∼1 desert to coupled
  Potts", [arXiv:2611.03565](https://arxiv.org/abs/2611.03565) (2026): the numerical bootstrap
  finds no compact theory just above c = 1.
* A. B. Zamolodchikov and V. A. Fateev, "Nonlocal (parafermion) currents in two-dimensional
  conformal quantum field theory and self-dual critical points in Z_N-symmetric statistical
  systems", *Sov. Phys. JETP* 62, 215 (1985): the ℤ_k parafermions.
* V. G. Kac and D. H. Peterson, "Infinite-dimensional Lie algebras, theta functions and modular
  forms", *Adv. Math.* 53, 125–264 (1984),
  [doi:10.1016/0001-8708(84)90032-X](https://doi.org/10.1016/0001-8708(84)90032-X): the affine
  characters, their string functions and their modular S-matrices, SU(2)'s and SU(3)'s here.
* D. Gepner and Z. Qiu, "Modular invariant partition functions for parafermionic field theories",
  *Nucl. Phys. B* 285, 423–453 (1987),
  [doi:10.1016/0550-3213(87)90348-8](https://doi.org/10.1016/0550-3213(87)90348-8): the
  parafermions' fields, field identification and modular S-matrix.
* P. Goddard, A. Kent and D. Olive, "Unitary representations of the Virasoro and super-Virasoro
  algebras", *Commun. Math. Phys.* 103, 105–119 (1986),
  [doi:10.1007/BF01464283](https://doi.org/10.1007/BF01464283): the coset construction, which
  gives the minimal models and the N = 1 minimal models from SU(2)s.
* A. B. Zamolodchikov, "Infinite additional symmetries in two-dimensional conformal quantum field
  theory", *Theor. Math. Phys.* 65, 1205–1213 (1985),
  [doi:10.1007/BF01036128](https://doi.org/10.1007/BF01036128): the W₃ algebra.
* V. A. Fateev and S. L. Lukyanov, "Conformally invariant models of two-dimensional quantum field
  theory with Z_n-symmetry", *Sov. Phys. JETP* 67, 447 (1988): the W₃ minimal models and their
  characters.

### The ring and its heat

* J. L. Cardy, "Operator content of two-dimensional conformally invariant theories",
  *Nucl. Phys. B* 270, 186–204 (1986),
  [doi:10.1016/0550-3213(86)90552-3](https://doi.org/10.1016/0550-3213(86)90552-3): the energies
  of a conformal theory on a ring, and modular invariance as the constraint on its spectrum that
  gives the hot ring's density of states: Z(τ) = Z(−1/τ), which Channel's S-dual plays.
* E. Dyer and G. Gur-Ari, "2D CFT partition functions at late times", *JHEP* 08 (2017) 075,
  [doi:10.1007/JHEP08(2017)075](https://doi.org/10.1007/JHEP08(2017)075): Z(β + it), the
  partition function continued to complex temperature, whose energy-weighted form is this sound's
  autocorrelation.
* Al. B. Zamolodchikov, "Conformal scalar field on the hyperelliptic curve and critical Ashkin–Teller
  multipoint correlation functions", *Nucl. Phys. B* 285, 481–503 (1987),
  [doi:10.1016/0550-3213(87)90350-6](https://doi.org/10.1016/0550-3213(87)90350-6): four twist fields as
  the circle's partition function on a torus, the odds of what σ × σ makes in Fusion (§21).
* L. Dixon, D. Friedan, E. Martinec and S. Shenker, "The conformal field theory of orbifolds",
  *Nucl. Phys. B* 282, 13–73 (1987),
  [doi:10.1016/0550-3213(87)90676-6](https://doi.org/10.1016/0550-3213(87)90676-6): the twist
  fields' correlators from the double cover they cut a surface into, which give the warm
  orbifold's σ.
* J. D. Fay, *Theta Functions on Riemann Surfaces*, Lecture Notes in Mathematics 352 (Springer,
  1973), [doi:10.1007/BFb0060090](https://doi.org/10.1007/BFb0060090): the identities that write
  the double cover's period and differential as theta functions of the torus.
* P. Di Francesco, H. Saleur and J.-B. Zuber, "Critical Ising correlation functions in the plane
  and on the torus", *Nucl. Phys. B* 290, 527–581 (1987),
  [doi:10.1016/0550-3213(87)90202-1](https://doi.org/10.1016/0550-3213(87)90202-1): σ's and ε's
  two-point functions on the torus, by spin structure, which the warm Ising model plays.
* P. Di Francesco, P. Mathieu and D. Sénéchal, *Conformal Field Theory* (Springer, 1997),
  [doi:10.1007/978-1-4612-2256-9](https://doi.org/10.1007/978-1-4612-2256-9): the free boson,
  its orbifold, theta functions, and the Ising and Dirac partition functions the tests check
  against; and the conformal group, whose maps the Canon plays (chapters 4 and 5; §22).

* R. Kubo, "Statistical-Mechanical Theory of Irreversible Processes. I. General Theory and Simple
  Applications to Magnetic and Conduction Problems", *J. Phys. Soc. Jpn.* 12, 570–586 (1957),
  [doi:10.1143/JPSJ.12.570](https://doi.org/10.1143/JPSJ.12.570), and P. C. Martin and J.
  Schwinger, "Theory of Many-Particle Systems. I", *Phys. Rev.* 115, 1342–1373 (1959),
  [doi:10.1103/PhysRev.115.1342](https://doi.org/10.1103/PhysRev.115.1342): the response of a
  thermal system to a probe as a correlation function, and the condition (KMS) that ties what it
  gives back to what it takes, e^(−βω).

* R. J. Glauber, "Coherent and incoherent states of the radiation field", *Phys. Rev.* 131,
  2766–2788 (1963), [doi:10.1103/PhysRev.131.2766](https://doi.org/10.1103/PhysRev.131.2766), and
  E. C. G. Sudarshan, "Equivalence of semiclassical and quantum mechanical descriptions of
  statistical light beams", *Phys. Rev. Lett.* 10, 277–279 (1963),
  [doi:10.1103/PhysRevLett.10.277](https://doi.org/10.1103/PhysRevLett.10.277): a thermal state
  of a field as a mixture of coherent states, its P function, which the String samples.

* Y. Aharonov and D. Bohm, "Significance of electromagnetic potentials in the quantum theory",
  *Phys. Rev.* 115, 485–491 (1959), [doi:10.1103/PhysRev.115.485](https://doi.org/10.1103/PhysRev.115.485),
  and N. Byers and C. N. Yang, "Theoretical considerations concerning quantized magnetic flux in
  superconducting cylinders", *Phys. Rev. Lett.* 7, 46–49 (1961),
  [doi:10.1103/PhysRevLett.7.46](https://doi.org/10.1103/PhysRevLett.7.46): a flux threaded through
  a ring shifts the angular momenta of what goes round it, and the spectrum repeats each flux
  quantum, as the Flux does to the boson's momenta.

### Off criticality

* P. Fonseca and A. Zamolodchikov, "Ising field theory in a magnetic field: analytic properties of
  the free energy", *J. Stat. Phys.* 110, 527–590 (2003),
  [doi:10.1023/A:1022147532606](https://doi.org/10.1023/A:1022147532606),
  [arXiv:hep-th/0112167](https://arxiv.org/abs/hep-th/0112167): §2, the Ising field theory at zero
  field as free fermions on a cylinder, the NS and R sectors' momenta, their ground-state energies
  and the fermion parities each phase keeps.

### Boundary states and quenches

* E. Verlinde, "Fusion rules and modular transformations in 2D conformal field theory", *Nucl. Phys. B*
  300, 360–376 (1988), [doi:10.1016/0550-3213(88)90603-7](https://doi.org/10.1016/0550-3213(88)90603-7):
  the fusion numbers from the S-matrix, N_ab^c = Σ_j S_aj S_bj S_cj/S₀ⱼ, which Cardy (below) showed
  count the open strings between two of his branes.
* G. Moore and N. Seiberg, "Polynomial equations for rational conformal field theories", *Phys. Lett. B*
  212, 451–460 (1988), [doi:10.1016/0370-2693(88)91796-0](https://doi.org/10.1016/0370-2693(88)91796-0):
  the crossing matrices F and their relations, from which a strike's odds in Fusion follow (§21).
* V. B. Petkova and J.-B. Zuber, "On structure constants of sl(2) theories", *Nucl. Phys. B* 438,
  347–372 (1995), [arXiv:hep-th/9410209](https://arxiv.org/abs/hep-th/9410209): the D and E series'
  structure constants over the A series', from the graph's eigenvectors (§21).
* J. L. Cardy, "Boundary conditions, fusion rules and the Verlinde formula", *Nucl. Phys. B* 324,
  581–596 (1989), [doi:10.1016/0550-3213(89)90521-X](https://doi.org/10.1016/0550-3213(89)90521-X):
  boundary states as sums of Ishibashi states, their weights fixed by the open strings' channel,
  and the strip between two of them, its states counted by the fusion numbers: the Ising model's
  and the three-state Potts model's fixed and mixed ends.
* M. Oshikawa and I. Affleck, "Boundary conformal field theory approach to the critical
  two-dimensional Ising model with a defect line", *Nucl. Phys. B* 495 (1997),
  [doi:10.1016/S0550-3213(97)00219-8](https://doi.org/10.1016/S0550-3213(97)00219-8),
  [arXiv:cond-mat/9612187](https://arxiv.org/abs/cond-mat/9612187): the boundary states of the
  orbifold of the free boson, among them the fractional branes at its fixed points.
* I. Affleck, M. Oshikawa and H. Saleur, "Boundary critical phenomena in the three-state Potts
  model", *J. Phys. A* 31, 5827 (1998),
  [doi:10.1088/0305-4470/31/28/003](https://doi.org/10.1088/0305-4470/31/28/003),
  [arXiv:cond-mat/9804117](https://arxiv.org/abs/cond-mat/9804117): the Potts model's boundary
  conditions, fixed, mixed and free, and a new one.
* R. E. Behrend, P. A. Pearce, V. B. Petkova and J.-B. Zuber, "Boundary conditions in rational
  conformal field theories", *Nucl. Phys. B* 579, 707–773 (2000) (first printed without the authors'
  corrections in *Nucl. Phys. B* 570, 525–589),
  [arXiv:hep-th/9908036](https://arxiv.org/abs/hep-th/9908036): every minimal model's boundary
  states, pairs of a Kac index and a node of the graph of its modular invariant, their coefficients
  from the graph's eigenvectors and their open strings counted by its fusion graph.
* J. Polchinski, "Dirichlet-branes and Ramond-Ramond charges", *Phys. Rev. Lett.* 75, 4724–4727
  (1995), [doi:10.1103/PhysRevLett.75.4724](https://doi.org/10.1103/PhysRevLett.75.4724),
  [arXiv:hep-th/9510017](https://arxiv.org/abs/hep-th/9510017): D-branes, the open strings that end
  on them, and their T-duality, the frame the open strip's ends on the circle are drawn in.
* P. Calabrese and J. Cardy, "Time dependence of correlation functions following a quantum quench",
  *Phys. Rev. Lett.* 96, 136801 (2006), [arXiv:cond-mat/0601225](https://arxiv.org/abs/cond-mat/0601225):
  the global quench as a boundary state smoothed over τ₀, e^(−τ₀H)|B⟩, which looks thermal at
  β = 4τ₀, and its light cone: two points r apart correlated only once t passes r/2v, through the
  cross-ratio η of their two-point function (§16).

### Flows between theories

* A. B. Zamolodchikov, "Irreversibility of the flux of the renormalization group in a 2D field
  theory", *JETP Lett.* 43, 730–732 (1986): the c-theorem, c falls along every flow.
* A. B. Zamolodchikov, "Renormalization group and perturbation theory near fixed points in
  two-dimensional field theory", *Sov. J. Nucl. Phys.* 46, 1090 (1987) (*Yad. Fiz.* 46, 1819–1831):
  φ₁,₃ takes M_p to M_(p−1) at large p, arriving along φ₃,₁.
* Al. B. Zamolodchikov, "From tricritical Ising to critical Ising by thermodynamic Bethe ansatz",
  *Nucl. Phys. B* 358, 524–546 (1991),
  [doi:10.1016/0550-3213(91)90423-U](https://doi.org/10.1016/0550-3213(91)90423-U): the flow as
  massless scattering, and proposed the same way for every M_p to M_(p−1).
* T. R. Klassen and E. Melzer, "RG flows in the D-series of minimal CFTs", *Nucl. Phys. B* 400,
  547–573 (1993), [doi:10.1016/0550-3213(93)90415-L](https://doi.org/10.1016/0550-3213(93)90415-L),
  [arXiv:hep-th/9110047](https://arxiv.org/abs/hep-th/9110047): the D series to the next D model,
  the three-state Potts model to the tricritical Ising model.
* F. Ravanini, "RG flows of non-diagonal minimal models perturbed by φ₁,₃", *Phys. Lett. B* 274,
  345–351 (1992), [doi:10.1016/0370-2693(92)91996-M](https://doi.org/10.1016/0370-2693(92)91996-M),
  [arXiv:hep-th/9110018](https://arxiv.org/abs/hep-th/9110018): (A, D) to (A, D), and three
  isolated flows of the E models.
* C. Crnković, G. M. Sotkov and M. Stanishkov, "Renormalization group flow for general SU(2) coset
  models", *Phys. Lett. B* 226, 297–301 (1989): the coset at level p to p − l.

### The generic theory

* S. Collier, A. Maloney, H. Maxfield and I. Tsiares, "Universal dynamics of heavy operators in
  CFT₂", *JHEP* 07 (2020) 074, [arXiv:1912.00222](https://arxiv.org/abs/1912.00222): the vacuum's
  modular S kernel, ρ₀(P) = 4√2 sinh(2πbP) sinh(2πP/b) (their (2.15)), the density of primaries in
  the vacuum's S image.
* T. Hartman, C. A. Keller and B. Stoica, "Universal spectrum of 2d conformal field theory in the
  large c limit", *JHEP* 09 (2014) 118, [arXiv:1405.5137](https://arxiv.org/abs/1405.5137): at
  large c a theory whose light spectrum is sparse has the free energy of its vacuum and its S
  image, at every temperature.
* S. W. Hawking and D. N. Page, "Thermodynamics of black holes in anti-de Sitter space",
  *Commun. Math. Phys.* 87, 577–588 (1983),
  [doi:10.1007/BF01208266](https://doi.org/10.1007/BF01208266): the transition between thermal AdS
  and the black hole.
* M. Bañados, C. Teitelboim and J. Zanelli, "Black hole in three-dimensional spacetime",
  *Phys. Rev. Lett.* 69, 1849–1851 (1992),
  [doi:10.1103/PhysRevLett.69.1849](https://doi.org/10.1103/PhysRevLett.69.1849),
  [arXiv:hep-th/9204099](https://arxiv.org/abs/hep-th/9204099): the BTZ black hole.
* A. Maloney and E. Witten, "Quantum gravity partition functions in three dimensions", *JHEP* 02
  (2010) 029, [arXiv:0712.0155](https://arxiv.org/abs/0712.0155): the sum over every modular
  image of the vacuum, which the generic theory cuts to two.
* Y. Zhu, "Modular invariance of characters of vertex operator algebras", *J. Amer. Math. Soc.* 9,
  237–302 (1996), [doi:10.1090/S0894-0347-96-00182-8](https://doi.org/10.1090/S0894-0347-96-00182-8):
  the square-bracket modes on the torus, the recursion that takes a torus two-point function to
  one-point functions and Eisenstein series, and the modular weight of a one-point function, which
  give Λ's warm lines and the black hole's share of them (§18).
* G. Mason and M. P. Tuite, "Torus chiral n-point functions for free boson and lattice vertex
  operator algebras", *Commun. Math. Phys.* 235, 47–68 (2003),
  [doi:10.1007/s00220-002-0772-6](https://doi.org/10.1007/s00220-002-0772-6),
  [arXiv:math/0204323](https://arxiv.org/abs/math/0204323): Zhu's recursion for two-point
  functions written out, with its Eisenstein series' normalisation.
* V. V. Bazhanov, S. L. Lukyanov and A. B. Zamolodchikov, "Integrable structure of conformal field
  theory, quantum KdV theory and thermodynamic Bethe ansatz", *Commun. Math. Phys.* 177, 381–398
  (1996), [arXiv:hep-th/9412229](https://arxiv.org/abs/hep-th/9412229): the quantum KdV charges on
  the cylinder, whose I₃ is the zero mode of Λ_ring, the check on its Schwarzian terms.

### Earlier models and syntheses

We know of no earlier instrument made from a conformal field theory. A line spectrum played as
sines with random phases is the oldest additive synthesis; Forte's [Hydrogen Lamp](../hydrogen/)
does it with an atom's lines.

* D. Tepfer, *Natural Machines* (2019,
  [NPR's Tiny Desk](https://www.npr.org/2019/08/29/754542733/dan-tepfer-tiny-desk-concert)):
  improvisations with a computer-driven piano that answers each note by a rule, an octave up or inverted
  about the middle of the keyboard: where the idea of a dialogue (§21 to §23) comes from.
* M. Blencowe, M. Casey and K. Tan, "Notes on Quantum Soundscapes and Music" (2025),
  [arXiv:2504.04624](https://arxiv.org/abs/2504.04624): measured power spectra of mechanical
  oscillators near their quantum ground state, played back as sound with random phases.
