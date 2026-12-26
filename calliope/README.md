# Steam Calliope

A riverboat's steam calliope, sounding from its physics: a row of steam
whistles on a manifold, each opened by a valve under a key, blown by steam
from a boiler through a reducing valve. Joshua Stoddard patented it in 1855;
the Delta Queen's, built by Thomas J. Nichol in 1923, has 32 whistles of
rolled copper. Each whistle is a thin sheet of steam from a slit round a
cup, striking the lip of a bell stopped at its top: a flue pipe, as an
organ's, but blown with steam. Nothing is sampled. You hear cold bells sound
flat and climb to pitch as the steam warms their copper; a chord draw the
pressure down through the reducing valve, and a small boiler sag under it;
the pressure pedal open the valve towards the boiler's pressure; slow valves
swell a note in from flat; and the air take the top off the sound across the
river.

Part of [Forte](../README.md). Play it at <https://forte.jthaler.net/calliope/>
(or locally, see the [main README](../README.md)).

| Input | |
|---|---|
| `Z…/` and `Q…]` rows | play (32 whistles, c¹–g³; A0–C8 with **Full range**) |
| `←` `→` | octave |
| `↑` `↓` | velocity: how fast the key lifts its valve |
| `Space` | hold: keys stay down while it is held (the valves stay open) |
| MIDI | notes, velocity (valve speed), hold pedal (CC64); **mod wheel and key pressure = the pressure pedal**; MPE pitch per key (the whistle slides shorter or longer) and slide (the valve part open) |

## Where to start

Eight presets, each a different idea, in the order to try them. The Presets menu opens on them too.

| Preset | What to hear |
|---|---|
| Riverboat calliope: 40 psi, warm whistles | a riverboat's steam whistles, loud and a little wild |
| Across the river, a mile off | the same boat from a mile away, across the water |
| A flute choir of steam: 17 psi, centred lips | gentle steam and soft valves: a choir of flutes |
| Locomotive whistles, quilled | slow, half-open valves: a train at night |
| Straight from a small boiler: chords sag | hold a big chord: a small boiler can't keep it up, and it sags |
| Quilled: valves part open | the valves only part open: softer, with more breath in it |
| Just steamed up: cold whistles | hold a key: a cold whistle starts flat and climbs as the steam warms it |
| Bells too high for the jet: steam and no note | the whistle's lip out of the jet's reach: steam and no note |

The Tour, in the header, plays through the physics step by step, and the rest of these notes explains it.

## The physics

### 1. The instrument

Stoddard's patent (US 13,668, 1855) puts the whistles on a steam chest fed
from a boiler, each over a valve of two poppets of slightly different sizes
on one stem: once off its seat the steam pushes on both alike, so a finger
(or a stud on a barrel) holds it open against little more than the stem's
area, and the steam shuts it when the key comes up. Riverboat calliopes have
anywhere from 25 to 67 whistles, but 32 is traditional (Wikipedia); the
Delta Queen's bottom C is about six inches across. Here the 32 whistles run
from c¹ to g³, the bells 152 mm across at c¹ narrowing as f^−0.85 to 33 mm
at g³, each over an annular slit 1.6 mm wide at c¹ (as √D).

### 2. The steam in the bell

A bell's pitch is set by the speed of sound in what it holds,
c = √(γ_mix R T / M_mix), for a mixture of steam (M = 18.0 g/mol, c_p =
33.9 J/(mol K)) and the air its jet draws in (28.97 g/mol, 29.2): dry air
gives 343 m/s at 20 °C. Barry and Ommundsen's field tests found steam-blown
whistles sounding 5 to 43 % higher than on compressed air, elongate ones 18
to 22 %, about three semitones; here a hot bell (100 °C) holds the share of
steam, x_hot = 0.375, that sounds **1.20 ×** the same bell full of air at
20 °C: 413 m/s, between Ommundsen's two field estimates for steam (404 and
412 m/s).

A cold bell condenses steam on its wall, so it holds no more than saturates
at the wall's temperature, x = min(x_hot, p_s(T_w)/p_a), with p_s from
IAPWS-IF97's saturation line (region 4). Cold, it is full of air and sounds
**316 ¢ flat**; as the wall warms the steam stays and the note climbs.
Wikipedia: "since the pitch of each note is largely affected by the
temperature of the steam, accurate tuning is nearly impossible."

### 3. The walls

A blowing bell's rolled copper, thickness t (1 mm), warms towards 100 °C
with the time ρct/H_in (H_in = 1500 W/(m² K): steam condensing on it, slowed
by the air), **2.3 s** at 1 mm; idle, it cools through the air on both faces
(H_out = 15) over 230 s, towards what the manifold under it keeps it at,
`held` of the way from the air's temperature to 100 °C. So the notes played
often stay in tune and the rest start flat.

### 4. The jet and the voicing

Steam from the slit at p₀ (absolute, saturated) expands to the air
isentropically (frozen, γ = 1.135, Zeuner's for dry saturated steam):

U_x = √( 2γ/(γ−1) · R_s T₀ · (1 − (p_a/p₀)^((γ−1)/γ)) ),

which tends to Bernoulli's √(2Δp/ρ) at small pressure; at 40 psi it is
682 m/s. Its mass flux chokes below the critical ratio (2/(γ+1))^(γ/(γ−1))
= 0.577 and then grows as p₀/√T₀; a whistle draws C_d · slit · flux, with
Gilbert's discharge coefficient (1897), 0.72. The sheet spreads as a plane
turbulent jet, U_e = 2.47 U_x √(h/W) at the lip (Rajaratnam), and each
whistle's cut-up W is cut so that the jet's delay θ = U_e/(f W) is 13 at
40 psi. c¹ draws 0.27 kg/s of steam, c² 0.11 and g³ 0.03.

### 5. The bell

The bell is the Pipe Organ's stopped flue pipe in a plainer form (jet drive
by a jet of constant width, its modes 1 : 3 : 5 exactly, wall and radiation
losses, vortex shedding at the mouth; see `pipes/README.md`) with its mouth all round (90 % of the circumference, the
rest its webs), voiced as an air-equivalent pipe at f c_air/c_hot and played
retimed by r = c_gas/c_air: a bell's pitch follows its gas as the wall warms,
while its jet is in the bell's own time, U_e/r. Each whistle is then tuned in
the engine (`tools/calliope-tuning.mjs`), as a builder sets each bell's
stopper, to 0.001 ¢ on a still supply at 40 psi.

### 6. The valve

A key lifts its valve over its opening time (6 ms at velocity 0.7, twice as
long per 0.3 less: velocity shapes the attack, not the level), a half cosine;
the valve's port and the slit in series leave the slit a²/(a² + 1) of the
manifold's pressure, a = 3 × the lift (90 % wide open). A slow lift (over
100 ms or so) lets the jet start slow: the whistle speaks low and soft and
slides up; part way open (quilled) the note is softer and flatter (at a
fifth of the lift, 7 dB down and a third of a semitone flat); slow to shut,
it droops as it dies.

### 7. The boiler, the reducing valve, the line and the manifold

The boiler's water stores steam: as its pressure falls it flashes,
C_b = m_w c_w (dT_s/dp)/h_fg kg per pascal (0.1–0.2 g per kilogram of water
per kilopascal from 40 to 120 psi; h_fg by Watson's correlation through
2256.4 kJ/kg at 100 °C, within 2 % of the steam tables to 180 °C), so

dp_b/dt = (ṁ_fire − ṁ_in)/C_b,

with the fire making all it can below its setting and less within 10 % of
it. The reducing valve opens to hold the manifold at its setting, ṁ_in =
(p_r − p_m) V_M/(R_s T_m τ_r) (τ_r = 10 ms), no more than the line carries,
A√(2ρ Δp/K) with K = 8 velocity heads (about 2 psi at 0.3 kg/s through
65 mm, 14 psi through 40 mm); the manifold, V_M = 0.02 m³, follows
dp_m/dt = (R_s T_m/V_M)(ṁ_in − ṁ_draw). So the valve droops as the whistles
draw (a bass chord pulls the manifold from 40 to about 32 psi); a chord that
draws more than the fire makes runs the boiler down; and once the boiler or
the line has no pressure to spare, the manifold sags with it. The pressure
pedal moves the valve's setting towards the boiler's pressure, as a pedal
once did on the Delta Queen's calliope ("removed in the late 1960's, as it
never seemed to work as planned", Vasconcelos); Wikipedia credits Denny's
improved calliope with letting the player control the pressure, and so the
volume. Calliopes play on tens of psi: the Mississippi Queen's is tuned at
no more than 15 psi, from steam reduced to 50 (Elbers 1998); a 1977 *Live
Steam* article gave about 50 psi as ideal. These whistles are voiced for 40,
from a boiler at 100.

How the whistles answer the pressure, measured in the engine: 40 → 100 psi
is about 1.5 dB louder and a few cents sharp; 10 psi about 9 dB softer and
half a semitone flat. The bells' pitch is stiff against the pressure (a 20 %
sag flattens them by about 3 ¢), so a sag is heard mostly as the whistles
softening; see Simplifications.

### 8. Where it is heard

Calliopes are heard for miles. On the deck (10 m) the sound is as it leaves
the whistles; on the levee (200 m), across the river (a mile) or five miles
off, the air absorbs it as ISO 9613-1 gives at the air's temperature and
humidity (the relaxation of oxygen and nitrogen: the high harmonics first),
and the river's surface reflects a second copy from the whistles 10 m up to
an ear 1.7 m up, √(d² + (h₁+h₂)²) − √(d² + (h₁−h₂)²) further, which cancels
it where that is half a wavelength: on the levee near 1 kHz. Both are one
linear-phase impulse response (1023 taps, convolved by FFT); the loss to
spreading is made up, so the lowest notes arrive as loud as they left, and
the time the sound takes to arrive is left out.

## What to listen for

`examples/calliope/` (regenerate with `node tools/render-calliope.mjs`):

1. **01-a-riverboat-waltz-on-warm-whistles**: a waltz of our own in C, a
   tune over oom-pah-pah chords.
2. **02-cold-whistles-climb-to-pitch-as-they-warm**: just steamed up: each
   long note starts three semitones flat and climbs; played again, the same
   whistles start nearer pitch.
3. **03-a-small-boiler-sags-under-a-held-chord**: a boiler at 40 psi taken
   straight, under a held chord that draws more than its fire makes.
4. **04-the-pressure-pedal-down-and-up**: a held chord, the pedal pushed down
   and let up.
5. **05-slow-valves-quick-ones-then-quilled**: one phrase with slow valves,
   quick ones, then quick ones a fifth open.
6. **06-on-the-deck-then-a-mile-off-across-the-river**: the waltz on the
   deck, then across the river.

On the page, **The boiler and the whistles** draws the boiler and its fire,
the reducing valve and the manifold's gauge, and the whistles to scale, blue
while cold and copper once hot, each steaming while its valve is open (tap
one); **The pressures** the last ten seconds of the boiler's and the
manifold's pressure, the steam drawn and the fire's; **A whistle, cut
through** the cup, the jet, the cut-up and the bell to scale, with the
slit's pressure, the jet's speeds and θ; the **Spectrum** marks the bell's
odd modes.

## Files

```
calliope/index.html, style.css                 page
calliope/src/calliope-params.js                parameters and presets
calliope/src/calliope-instrument.js            the descriptor: everything but the page
calliope/src/calliope-main.js                  page wiring and views
calliope/src/calliope-tour.js                  the guided tour
calliope/src/calliope-wasm.js, calliope/wasm/calliope.wasm   the engine and model, built from the C++
native/instruments/calliope/                   the physics in C++: model, engine, measured tuning
native/instruments/pipes/pipes-flue.h, .cpp    the flue pipe, shared with the Pipe Organ
test/calliope-tests.mjs                        node test/calliope-tests.mjs
tools/calliope-tuning.mjs                      measures every whistle and writes calliope-tuning.h
tools/render-calliope.mjs                      node tools/render-calliope.mjs → examples/calliope/
```

## Simplifications

- **Pitch against pressure.** Real whistles rise with their pressure far
  more than these: Ommundsen (2004, via Wikipedia) found a plain whistle's
  frequency scaling about as the square root of the absolute pressure, and
  an 1883 experiment drove one from E up to D♭. These bells, voiced as the
  Pipe Organ's stopped pipes (Q from 31 at c¹ to 18 at g³), hold their pitch within a few
  cents over a 20 % sag. Why plain whistles pull so far, and how far a
  calliope's longer bells do, is not settled here.
- **The gas in a bell** is taken at its wall's temperature, its steam no
  more than saturates there; the steam's own superheat after the slit, its
  wetness (which slows sound) and the air entrained in proportion to the jet
  are left out. x_hot is fitted to Barry and Ommundsen's 1.20, not computed.
- **The walls.** The heat transfer coefficients are guesses that give a
  warm-up of seconds and a cooling of minutes; the condensate does not
  collect or spit.
- **The valves** are a port in series with the slit, opened on a half
  cosine; the steam's push on the stem and the spring's are not modelled.
- **The supply.** The fire is a steady rate regulated over 10 % of its
  setting; the boiler's steam space, the reducing valve's dynamics (a
  proportional valve with a 10 ms time), the line's loss coefficient and the
  manifold's volume are guesses.
- **The scale.** The bells' diameters, slits and cut-ups follow a guessed
  scale through the Delta Queen's bottom C; no calliope's own dimensions
  were measured.
- **The listener.** Only the air's absorption and one reflection off still
  water: no wind, temperature gradients, ground effect or Doppler, and the
  loss to spreading is made up.
- **A bend** scales the whole whistle (bell and cup together), so a bent
  note stays in voice and in tune; a real telescoping bell would pull.

## Quality

Medium and Low give each bell fewer modes (at most 5 up to 10 kHz at
Medium, 4 up to 7 kHz at Low), and let fewer keys sound at once: 12 at
Medium and 8 at Low against 20, the quietest released key fading first.
Pitch and loudness stay (within a cent and 1.5 dB). The boiler, the walls
and the listener are the same at every level.

## Prior art and references

**The instrument.**
- J. C. Stoddard (1855). "Apparatus for producing music by steam or
  compressed air." US Patent 13,668, 9 October 1855.
  [Google Patents](https://patents.google.com/patent/US13668). The steam
  chest, the two-poppet valves, keys or a studded barrel.
- "Calliope (instrument)." *Wikipedia*.
  [en.wikipedia.org](https://en.wikipedia.org/wiki/Calliope_(instrument)).
  Stoddard's patent, Denny's pressure control, 32 whistles traditional, the
  pitch's dependence on the steam's temperature.
- T. C. Vasconcelos. "The History of the Delta Queen Calliope."
  [steamboats.org](https://www.steamboats.org/whistle-calliope/ecaliope.html).
  32 notes; Quinby's letter of 1958 (bottom C about six inches across);
  Nichol's rolled sheet copper; the pressure pedal, removed in the late
  1960s.
- T. C. Vasconcelos (2001). "Thomas J. Nichol Calliope Aboard Steamboat
  Delta Queen." Mechanical Music Digest.
  [mmdigest.com](https://www.mmdigest.com/Gallery/Calliope/DQ.html). Built
  in 1923 for the showboat Water Queen; bells of rolled copper.
- D. Elbers (1998). "Steam Calliope Tuning." Mechanical Music Digest
  1998.10.18.01.
  [mmdigest.com](https://www.mmdigest.com/archives/Digests/199810/1998.10.18.01.html).
  The Mississippi Queen's calliope tuned at no more than 15 psig, from steam
  reduced to 50 psig.
- T. Keenan (1999). Mechanical Music Digest 1999.07.03.09.
  [mmdigest.com](https://www.mmdigest.com/archives/Digests/199907/1999.07.03.09.html).
  A 1977 *Live Steam* article: an ideal steam pressure of about 50 psi.

**Steam whistles.**
- "Steam whistle." *Wikipedia*.
  [en.wikipedia.org](https://en.wikipedia.org/wiki/Steam_whistle). With its
  sources: R. Barry & P. Ommundsen (2012) in *Horn and Whistle*, steam 5–43 %
  above air (elongate whistles 18–22 %); P. Ommundsen (2004), frequency
  about as √(absolute pressure); P. Ommundsen (2017), "Estimating speed of
  sound in steam," *Horn and Whistle* 136, 17 (1,326 and 1,352 ft/s); T. M.
  Gilbert (1897), "A test of the steam consumption of a locomotive whistle,"
  *Sibley Journal of Engineering* 11, 108–110 (discharge coefficient 0.72).

**The physics.**
- IAPWS (2007). *Revised Release on the IAPWS Industrial Formulation 1997
  for the Thermodynamic Properties of Water and Steam* (R7-97).
  [iapws.org](https://www.iapws.org/relif/IF97-Rev.html). Region 4, the
  saturation line, and its check values.
- N. Rajaratnam (1976). *Turbulent Jets*. Elsevier, Amsterdam.
  [elsevier.com](https://shop.elsevier.com/books/turbulent-jets/rajaratnam/978-0-444-41372-7).
  The plane jet's decay.
- ISO 9613-1:1993. *Acoustics — Attenuation of sound during propagation
  outdoors — Part 1: Calculation of the absorption of sound by the
  atmosphere.* [iso.org](https://www.iso.org/standard/17426.html). The
  air's absorption, checked against ISO 9613-2's table.
- N. H. Fletcher & T. D. Rossing (1998). *The Physics of Musical
  Instruments*, 2nd edn. Springer, New York.
  [doi:10.1007/978-0-387-21603-4](https://doi.org/10.1007/978-0-387-21603-4).
  Flue pipes, ch. 16–17.
- The flue pipe's own references are in the Pipe Organ's README
  (`pipes/README.md`).
