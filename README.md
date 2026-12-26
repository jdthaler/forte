# Forte

**Keyboard instruments built from physics.** Play them at
**<https://forte.jthaler.net>**. Vibe coded by Jesse Thaler.

Every sound in Forte is computed live in the browser from the equations of
motion of its instrument: stiff strings and felt hammers, gear-driven
tonewheels, steel tines in a magnetic field, neon lamps that pull each
other into tune, black holes ringing down. There are no samples. You play
with the computer keyboard, a touch screen or a MIDI keyboard, and you can turn the knobs
that real instruments hide: the shape of the string, where the hammer
lands, the pickup's offset, how fast the black hole spins.

## Instruments

The front page sorts them into five kinds, as here, and finds them by a search
(name, origins, tagline, physics, or another word people know it by) and by filters: what sounds (strings, bars and
bells, air, circuits, space, particles) and whether the notes ring out or sustain. **Start here** at its top holds six to begin with, and an
instrument is marked **New** for the six weeks after its first release.

### Traditional instruments

| | Instrument | after | the physics |
|---|---|---|---|
| ✅ | [Ribbon Piano](piano/) | the concert grand | modal stiff strings, nonlinear felt hammers, a shared bridge; strings swappable for square/triangular bars and twisting ribbons |
| ✅ | [Harpsichord](harpsichord/) | Flemish double-manual (Ruckers); also their muselar and spinett virginals and a gut-strung lute-harpsichord | plectra as tapered cantilevers that catch, bend and slip off stiff strings (implicit contacts with friction); three choirs, coupler, buff and lute stops, a modal soundboard; virginals with both bridges on the board and a buzzing arpichordium; gut's bending losses |
| ✅ | [Pipe Organ](pipes/) | Baroque organ | flue pipes as tubes in modal form driven by a delayed, amplified jet that splits on the labium (jet drive with vortex shedding; speaking windows from a linear analysis): chiff with the pallet's speed, overblowing with hysteresis; Principal, Octave, stopped Gedackt and Mixture; a wind chest that sags and breathes, tremulant |
| ✅ | [Free-Reed Organ](harmonium/) | harmonium and accordion | brass reeds driven through their slots by the inertia of the air that feeds them (implicit reed–air coupling, thresholds from a linear analysis); musette, 16′ and 4′ ranks, reservoir and expression stop, cassotto |
| ✅ | [Vibraphone](vibraphone/) | Deagan vibraharp (1927) | undercut bars tuned 1 : 4 : 10 by finite elements, each coupled to a stopped tube; motor-driven discs open and close the tubes (tremolo) |
| ✅ | [Carillon](carillon/) | Flemish carillon (Hemony) | bronze bells solved by axisymmetric finite elements and tuned by their profile (minor- or major-third), struck by a Hertzian clapper; doublets that warble with asymmetry and strike angle; air absorption over distance; the strike note found by subharmonic summation |
| ✅ | [Celesta](celesta/) | Mustel celesta (1886) | plain steel bars solved as Timoshenko beams, each coupled through the air in the gap to a stopped wooden box tuned to it; felt hammers (Hertzian, implicit), felt dampers and a damper pedal |
| ✅ | [Kalimba](kalimba/) | Hugh Tracey's kalimba and the mbira | spring-steel tines as clamped–supported–free beams (the length behind the bridge sets the overtones), plucked from their static deflection by a thumb that lets go slowly or fast; a box whose top and sound-hole air are two coupled oscillators (cover the hole for a wah); bottle caps that rattle once the top outruns gravity |
| ✅ | [Steel Pan](steelpan/) | Trinidad steelpan (1940s) | note areas as plates tuned by hammering to octave and twelfth, whose domes couple their modes (a 1 : 2 : 3 internal resonance: the octave blooms on hard strokes); neighbours coupled through the steel in a fourths-and-fifths layout; the skirt's radiation; rolls |
| ✅ | [Hydraulis](hydraulis/) | Ctesibius's water organ (3rd century BC), the organs of Dion and Aquincum | hand pumps push air through their valves into a bowl standing in water: the hydrostatic head is the wind, capped at the rim where it bubbles out (Minnaert bubbles), the water bouncing on the air shut in the bowl; slides whose holes open as overlapping circles, sprung back; the Pipe Organ's flue pipes on an ancient, nearly constant bore in four ranks, one open and three stopped |
| ✅ | [Regal](regal/) | the Renaissance reed organ (Praetorius, 1619; Monteverdi's *Orfeo*) | brass tongues as curved cantilevers that roll shut on their shallots (Bernoulli jets, a penalty contact), each reed in its own boot, shallot and short resonator (Kelly–Lochbaum tubes: cylinders, funnels, capped balls); two weighted wedge bellows raised in turn, a tremulant; every reed retuned for its voicing |
| ✅ | [Clavichord](clavichord/) | the German clavichord of C. P. E. Bach's day (18th century) | a brass tangent strikes the strings and stays on them as the end of the speaking length (a moving boundary driving every partial), held up by the finger's force against the strings' pull: pressure tuning and the Bebung from the stretch, the tangent's give tuned for; the listing damps the afterlengths and stops the string at key-up; double-fretted pairs where the higher tangent wins, 4′ strings in the bass, a modal soundboard |
| ✅ | [Brass](brass/) | the tenor trombone, the B♭ trumpet and the flugelhorn | an outward-striking lip (a mass on a spring) blowing Bernoulli flow into the mouthpiece's cup; the bore as travelling waves (Kelly–Lochbaum, fractional delays, wall losses) and a radiating bell; loud waves steepening into shocks in the narrow tubing (a delay read where the pressure carries each sample); a player who picks the partial and moves the slide or valves and the lips by ear; a plunger |
| ✅ | [Timpani and Tabla](drums/) | orchestral pedal timpani and the tabla's dayan and bayan | circular membranes solved per azimuthal order (Rayleigh–Ritz on the Bessel modes) with the air on them as a mass and its radiation as their loss, the kettle's air as a spring (Christian et al.), the dayan's loaded syahi that puts nine modes on five harmonics (Raman); felt, wood and fingertip strokes, a resting finger, the heel pressing the bayan's head sharp, the pedal on the pitch-bend wheel |
| ✅ | [Marimba and Xylophone](marimba/) | the five-octave concert marimba (Yamaha, Keiko Abe, 1984) and the orchestral xylophone (Deagan) | rosewood bars solved as Timoshenko beams and undercut by finite elements to 1 : 4 : 10 (marimba) or 1 : 3 (xylophone); a stopped tube under each bar whose two resonances share the gap's air with bar modes 1 and 2 (the twelfth speaks through an off-centre tube); wood, cord and radiation losses; yarn to plastic mallets (power-law contact), rolls |
| ✅ | [Gamelan](gamelan/) | the gamelan of Java and Bali: gangsa, saron, bonang, kempul and gong ageng | thick bronze bars as Timoshenko beams that bend and twist (Huang's frequency equation), a gangsa's bar and its bamboo tube as two coupled oscillators; bossed gongs ringing the modes measured by laser vibrometry (Perrin et al.; Krueger et al.), whose curved face makes the note's second harmonic beat with the second round mode (a gong ageng's ombak); pélog and sléndro on the white and black keys; Balinese pairs tuned a few hertz apart that beat (ombak); the player's damping hand |
| ✅ | [Cimbalom](cimbalom/) | Schunda's concert cimbalom (Budapest, 1874) and the hammered dulcimer | hand-held hammers thrown at the strings, a light head on a flexible stick (Hunt–Crossley contact with cotton, leather or bare wood faces); courses of stiff strings slightly out of tune, coupled at the bridge (Weinreich's two-stage decay and beats); the dulcimer's strings divided 2 : 3 by its treble bridge, both sides ringing; a damper bar and sympathetic strings; a hand tremolo; a modal soundboard |
| ✅ | [Musical Saw](saw/) | the singing saw of vaudeville and folk players (Mussehl's, 1920s) | a tapered steel blade bent into an S, as a thin shallow shell (Donnell): bending a curved sheet stretches it, so the curvature raises the band edge on either side of the inflection and traps a mode there (Shankar, Bryde and Mahadevan, 2022), solved across the width and along it; the trap tunnels to the hands (WKB, Gamow's rate) when the bend is loose, and a J with no inflection traps nothing; the player slides the S along the taper for each note, bowed on the edge (implicit stick–slip, its threshold from the trapped mode) or struck with felt; the knee's vibrato, and one saw sliding from note to note |
| ✅ | [Tubular Bells](tubular/) | orchestral chimes | brass tubes as free Timoshenko beams with the cap at the struck end as a mass, each cut so that modes 4, 5 and 6 sound the strike note, a virtual pitch no mode plays; a Hertzian mallet, the air taking the high modes (a line of dipoles above coincidence), heard at two microphones in front of the frame; the damper bar and its pedal |
| ✅ | [Fortepiano](fortepiano/) | Anton Walter's Viennese fortepiano, Mozart's piano (about 1790) | light hammers covered in leather (hysteretic, about a gram) thrown at thin brass and iron strings two to a note, coupled at the bridge (Weinreich), on a thin soundboard heard at two microphones; the moderator's cloth in series with the leather, and the knee levers |

### Electric instruments

| | Instrument | after | the physics |
|---|---|---|---|
| ✅ | [Electric Grand](grand/) | Yamaha CP-70 | short stiff strings in two polarisations, a piezo under the bridge (or a soundboard, for comparison) |
| ✅ | [Tonewheel Organ](organ/) | Hammond B-3 + Leslie 122 | gear ratios and shared wheels, contact bounce, LC-ladder scanner vibrato, rotating Doppler horn and drum |
| ✅ | [Tine Piano](tines/) | Fender Rhodes | finite-element tine + tone bar as an asymmetric tuning fork, nonlinear electromagnetic pickup |
| ✅ | [Reed Piano](reeds/) | Wurlitzer 200A | solder-tuned steel reeds, an electrostatic pickup whose capacitance comes from Laplace's equation, photocell tremolo |
| ✅ | [Tangent Clavier](clavier/) | Hohner Clavinet D6 | tangent strikes and clamps the string on an anvil (Hertzian contacts), pressure bends the pitch, four pickup combinations, tone tabs, mute bar |
| ✅ | [Sticky-Pad Piano](pianet/) | Hohner Pianet | reeds plucked by rate-dependent adhesion (fracture mechanics of the pad), magnetic or electrostatic pickup |
| ✅ | [Trautonium](trautonium/) | Trautwein's Trautonium (1930), Sala's Mixtur-Trautonium (1952) | a neon lamp's relaxation sawtooth, its capacitor charged through a resistance wire (exact firing times, polyBLEP); four dividers, lamps ganged to the wire and fired by the master's sync pulse on every n-th flash, whose capture window gives where they divide true, slip or fire a flash early; four fixed resonant circuits rung by every flash (formants); one wire that slides between keys or a manual per key; finger pressure, a volume pedal, pitch bend and MPE |
| ✅ | [Telharmonium](telharmonium/) | Cahill's Telharmonium (1906) | inductor alternators on twelve (or the eight built) geared pitch-shafts, each key's harmonics on its own shaft so shared alternators sound in phase; each winding's L/R and the relays' contacts (the switching thump); harmonic buses whose notes rob one another; the motor sagging under the load; the telegrapher's line solved exactly (city cable or open wire); a magnetic receiver pulled by the flux squared (growl, a phantom ground tone) and a paper horn; Pierce's just thirds and sevenths |
| ✅ | [Magnetic Resonator Piano](resonator/) | Andrew McPherson's MRP (2009) | a grand's stiff strings and coupled unisons, an electromagnet over each note pulling ∝ i²/g² on a biased current, driven from one soundboard pickup through a band-pass, a phase-locked loop and a calibrated phase: notes grow out of silence, sustain, sing one harmonic or two at once; nodes under the coil, fifteen channels, hammers if you want them |
| ✅ | [Ondes Martenot](ondes/) | Martenot's ondes musicales (1928) | two radio-frequency oscillators beating, pulling on each other through Adler's equation (stepped exactly each sample as a Möbius map, each key trimmed so the pulled beat is its note); a keyboard or a ribbon sliding evenly in semitones, the keyboard's vibrato; an intensity key following measured force and level; the drawer's timbres band-limited where the phase crosses them; the diffuseurs: springs and a tam-tam from their modes, and the palme's 24 strings; drift, pitch bend and MPE |
| ✅ | [Cellulophone](cellulophone/) | Toulon's Cellulophone (1927) | a lamp's beam through discs of slots, one ring a semitone, rounded to whole slots (Toulon's 54-slot disc is a few cents out); screens drawn with each wave, averaged by the slot's width (its sinc); key mirrors sweeping a round spot; a depth screen and a push slit for touch, the tremolo screen and the damping arcs; lamps on the mains (a 100 Hz hum); potassium or selenium cells; a valve amplifier and loudspeaker |

### Experiments from history

| | Instrument | after | the physics |
|---|---|---|---|
| ✅ | [Viola Organista](bowed/) | Leonardo da Vinci (1488) | strings bowed by a rosined wheel: implicit stick–slip friction, Helmholtz motion, live Schelleng diagram, sympathetic strings on a shared soundboard |
| ✅ | [Clavecin électrique](clavecin/) | Jean-Baptiste Delaborde (1759) | pairs of bells rung by electricity: a clapper on silk shuttling charge between a bell on the charged rod and one its key puts to earth, sparking at every stroke (the charge a sphere takes from a plane, Kuffel's breakdown law), a tremolo for as long as the key is held; a 60 pF conductor kept up by the turning globe and run down by the clappers, corona at its limit, a Leyden jar; hemispherical bells by the Carillon's finite elements, tending to Rayleigh's thin shell |
| ✅ | [Glass Armonica](glass/) | Benjamin Franklin (1761) | wet-finger stick–slip on Rayleigh shell modes; split doublets warble as the bowls turn (Bryan effect); water loading |
| ✅ | [Clavicylinder](clavicylinder/) | Ernst Chladni (1800) | iron free–free bars pressed by their keys against a turning wet glass cylinder, from Chladni's own account (1821): implicit stick–slip of a cloth pad on the glass, posts and bent ends rubbed along the lowest mode, keys regulated to the threshold linear stability gives, soaked cloth silencing the treble, cords off the nodes freeing an overtone |
| ✅ | [Hurdy-Gurdy](hurdygurdy/) | the French vielle à roue (18th century) | a cranked, rosined wheel bowing every string (implicit stick–slip, as the Viola Organista's): two chanterelles stopped by tangents tuned as the bowed notes sound, four drones on bridges of their own; the trompette's chien, a mass on a one-sided contact with the soundboard lifted by the string once the wheel's drag beats the tirant: a buzz from a threshold worked out from the string, set off by coups of the wrist on the crank |
| ✅ | [Steam Calliope](calliope/) | Joshua Stoddard (1855) and the Delta Queen's (Thomas J. Nichol, 1923) | steam whistles as stopped flue pipes in the gas their bells hold (cold, full of air, a bell sounds three semitones flat until the steam warms its copper); isentropic steam jets; a boiler whose water stores steam, a reducing valve and a line that sag under chords; ISO 9613-1 absorption and the river's reflection far off |
| ✅ | [Pyrophone](pyrophone/) | Frédéric Kastner (1873) | flame-driven Rijke tubes on a subcritical Hopf bifurcation: slow self-excited onsets, hysteresis, warm-up drift |
| ✅ | [Singing Arc](arc/) | William Duddell (1900) | Ayrton's falling arc characteristic with a Mayr-type thermal column driving Duddell's tuned circuit: each note grows at the rate a linear analysis gives and sounds about 1 % below Kelvin's formula; a floor from the hot carbons holds the first kind, a higher re-strike voltage the second; capacitors in parallel on one arc, several lamps, hiss, Simon's talking arc; the arc radiates as a thermophone, ∝ dP/dt |
| ✅ | [Singing Voice](voice/) | the human voice; Bell Labs' Voder (1939) | Ishizaka and Flanagan's two-mass vocal folds, set flapping by the breath (Bernoulli flow, contact, turbulent breath noise), into a 44-section Kelly–Lochbaum tract whose vowels are fitted to Peterson and Barney's formants, radiating from the lips; each singer tunes their folds' tension by ear and opens the jaw for high notes (formant tuning); the larynx tube's singer's formant |
| ✅ | [Cristal Baschet](cristal/) | Bernard and François Baschet (Paris, 1952) | glass rods stroked by wet fingers (Couineaux, Ablitzer and Gautier's measured finger-on-glass friction, solved in closed form each sample), each clamped on a steel stem whose bending mode is the note (Euler–Bernoulli beam elements, the rod's mass and rocking): a threshold pressure from the stability analysis, Schelleng's rough limit, strokes back and forth; the stems' pull on a heavy collector, fibreglass cones as pistons, a cut-steel flame's bending modes, and steel whiskers ringing in sympathy and swaying (Couineaux 2025) |

### Physical phenomena

| | Instrument | the physics |
|---|---|---|
| ✅ | [Huygens Keyboard](huygens/) | pulse-coupled relaxation oscillators that lock chords into just intonation (Arnold tongues) |
| ✅ | [Gong Keyboard](gongs/) | von Kármán plates and shallow shells in modal form (energy-stable SAV scheme): bell → shimmer → crash with how hard you strike, pitch glides down (flat) or up (domed) |
| ✅ | [Black-Hole Keyboard](blackhole/) | Kerr quasinormal modes from the Teukolsky equation, h₊ and h× in stereo |
| ✅ | [Quantum Keyboard](quantum/) | exact wavepackets in square, Morse, hydrogen-Rydberg, gravitational and harmonic wells: collapse, fractional and full revivals, decoherence |
| ✅ | [Bubble Organ](bubbles/) | Minnaert bubbles with heat flow, radiation and viscosity; the free surface above raises the pitch; depth, pressure, gas and liquid retune the keyboard |
| ✅ | [Spring Keyboard](springs/) | struck helical springs in modal form, from Wittrick's helical-rod dispersion: each key's spring cut so its heard pitch lands on the note, every echo a chirp rising to the transition frequency F_C; one to three springs a key, magnetic beads in rotation or along the axis, oil and mount damping, and a Slinky whose whistles fall |
| ✅ | [Star Keyboard](stars/) | asteroseismology on an evolutionary track (dwarfs to red giants, sped up 510,800 times): p modes driven at random by convection, each a Lorentzian of its own linewidth, from the asymptotic relation and the scaling relations; mixed modes in red giants, rotational splitting, inclination, a flare kick, and self-excited δ Scuti stars |
| ✅ | [Wind Harp](windharp/) | stiff nylon strings in a wind, each with van der Pol wake oscillators along it (Facchinetti, de Langre & Biolley): the wake locks onto a harmonic inside the band a linear analysis predicts (de Langre's coupled-mode flutter) and holds on past it (hysteresis, from a harmonic balance); every string cut to lock on its note at 4 m/s, so the wind hops each string up or down its own series; shutters that slide open, seeded gusts, mass–damping, Kircher's unison harp, the aeolian tone as a dipole |
| ✅ | [Whistlers](whistlers/) | lightning's VLF crack dispersed along the Earth's magnetic field into falling tones: every key the dipole field line whose whistler's nose is the note, the exact cold-plasma group delay integrated through Carpenter and Anderson's plasmasphere, plasmapause and trough; Eckersley's 1/√f below the nose and a rising branch to the duct's half-gyrofrequency cutoff above it; multi-path ducts, echo trains, one- and two-hop receivers, the crack's tweeks in the Earth–ionosphere waveguide, and dawn chorus on held keys |
| ✅ | [Early Universe](universe/) | the photon–baryon plasma's sound waves, the acoustic peaks of the microwave background, as a key's harmonics: Ma & Bertschinger's equations from adiabatic initial conditions to recombination (Saha, then Peebles's three-level atom), free-streaming neutrinos, Silk damping; checked against Planck 2018's z*, r_s*, k_D and z_eq; a knob per cosmological parameter: baryons make the odd harmonics louder, dark matter sets the radiation driving, neutrinos, helium, the spectral tilt on the mod wheel; listen from the sky (Sachs–Wolfe and Doppler) or inside the plasma, and let the light stream away |
| ✅ | [Hydrogen Lamp](hydrogen/) | a tube of glowing hydrogen as a keyboard: every key its spectrum, each line at its exact ratio with Hα on the note (Hβ 27/20 above, the Balmer series crowding up to a just minor seventh); Einstein coefficients from the exact wavefunctions for every level to n = 50, the radiative cascade solved in slow motion so the low lines light first and the high ones after, each as wide as its levels' lifetimes make it; a discharge (van Regemorter), a nebula's recombination (Storey & Hummer's Balmer decrement, Cases A and B) or a laser into one level; Stark broadening on the mod wheel to the Inglis–Teller limit, Doppler widths, pitch bend as a redshift, a spectrometer window (visible, ultraviolet, infrared), and a what-if fine-structure constant |
| ✅ | [Chladni Plate](chladni/) | Chladni's bowed plates (1787): every key a square plate clamped at its centre, its Kirchhoff modes by Rayleigh–Ritz (Ritz's own method for Chladni's square), bowed at its edge by implicit stick–slip friction while two fingers on the figure's nodal lines damp its rivals; the force set from the figure's speaking threshold; sand on the plate gathers on the nodal lines as it plays |
| ✅ | [Birdsong](birdsong/) | a songbird's syrinx after Mindlin's group: every key a bird whose labia are the normal form of a flow-driven oscillator, tuned by their natural rate; a breath past a Hopf onset (a pure tone growing from nothing) or a saddle-node on the cycle (born at zero frequency, a buzz rich in harmonics); pitch rising with the pressure; trills of mini-breaths, sweeps of tension; a trachea's quarter-wave resonances and a mouth (the OEC) tuned to the note |
| ✅ | [Ringing Planets](planets/) | the free oscillations of the Earth, Mars and the Moon after a great quake: every key the planet's spheroidal and toroidal normal modes, solved by spectral elements from PREM (within 0.6 % of the measured modes) and from InSight's and Apollo's models, sped up until the football mode ₀S₂ is the note; Q from the rock's shear and bulk losses with its physical dispersion, the spin's Coriolis splitting into beating singlets, a megathrust, strike-slip, normal fault or explosion at any depth exciting each singlet by its strain, the station's distance and direction putting some modes on nodes; heard as the ground's motion, a seismometer, a gravimeter or the horizontal pair in stereo |
| ✅ | [Pulsars](pulsars/) | spinning neutron stars, every key a pulsar turning at the note: the beam's core and cone from the rotating vector model, as wide as the open field lines at the emission height and capped by the light cylinder, an interpulse from the other pole; on the way here dispersion (4.15 ms × DM / f²) and Bhat et al.'s scattering tails, the band's upper and lower halves in stereo, undedispersed, through a filterbank or coherently dedispersed |
| ✅ | [Singing Dunes](dunes/) | avalanches down a dune's slip face, each key a sand whose grains shear at the note (f = 0.4·√(g/d), Douady 2006): patches of grains as Kuramoto oscillators pulled into step by the flowing layer above a threshold speed, so a slow slide rumbles and a fast one booms; sorting and water raise the threshold; or, the other theory, a dry layer ringing as a waveguide (Vriend 2007) |
| ✅ | [Breit-Wigner Keyboard](breitwigner/) | the plainest resonance there is: every key an unstable particle with a mass, the note, and a width Γ, and nothing else. Struck, its amplitude turns at its mass and dies at half its width (e^(−iMt)·e^(−Γt/2), exact to the sample), so the note is one decaying sine whose spectrum is the Breit–Wigner line and whose lifetime is ħ/Γ. The presets are real resonances by Γ/M, from the Particle Data Group: a ρ meson's thud (19 %), a Z boson's knock (2.7 %), a φ's soft mallet (0.42 %), a J/ψ's needle that rings for minutes (30 ppm); the width from key to key as Mⁿ (Sargent's rule, n = 5: a bass that rings under a treble of ticks); partial widths that add (letting a key go opens a second decay channel, a firm press a third); a boost on pitch bend (energy γM, and time dilation: γ times the life); and a key struck again adds its amplitude to what still rings |
| ✅ | [2d CFTs](2dcft/) | every unitary two-dimensional conformal field theory with central charge 1, the whole catalog (the free boson on a circle of radius R, its orbifold, and SU(2)₁ divided by the rotations of the tetrahedron, octahedron and icosahedron), as a ring under each key sized so that its lightest state is the note. A strike heats the ring to the temperature whose mean energy it leaves, and every state sounds at its energy, Δ/Δ_gap × the note, as loud as the heat it holds: a plain note when soft, a crowd of lines when hard, the overtones cooling away first. The radius moves the lines from a harmonic series at the self-dual point to a bell, the same at R and 1/R (T-duality); the presets are the catalog's special points (a Dirac fermion, Kosterlitz–Thouless, two Ising models, the four-state Potts model); two pickups hear each state's spin, and the ring can turn. Below c = 1, the minimal models (every unitary theory there, sixty up to m = 30, from the Ising model up), each a chord; past it, the theories known up to c = 3/2; and a generic theory of any c, up to where a black hole forms. A key can strike with a local operator or let go of a boundary state instead, or be one primary of a single ring |

### Devices built to study physics

| | Instrument | the physics |
|---|---|---|
| ✅ | [Storage Ring](ring/) | a particle accelerator's storage ring heard through a beam pickup: a Gaussian bunch's pulse train at the revolution frequency, betatron sidebands at (n ± Q)·f_rev after an injection kick, decoherence by chromaticity that recoheres every synchrotron period and by octupole amplitude detuning that never does (Meller et al.'s closed forms, checked against tracked particles); RF voltage under key pressure, adiabatic bunch shortening, radiation damping, two-button or difference pickups |
| ✅ | [RF Cavity Bells](cavity/) | superconducting accelerator cavities rung by a passing bunch: nine coupled pillbox cells whose passband beats (Nagle, Knapp & Knapp's circuit model), higher-order modes at Bessel-zero ratios for a bell's partials, kicks from the transit-time integral, offset and bunch-length form factors; input and HOM couplers, BCS surface resistance against the helium bath, beam loading from a bunch train, Lorentz-force detuning through the walls' mechanical mode, quench and recovery |
| ✅ | [Collider Showers](showers/) | a collider calorimeter's lead tungstate crystals (CMS's) rung by the heat of the particle showers they catch, the thermo-acoustic effect: PDG's electromagnetic shower profiles, photon conversion, charged pions' hadronic showers that differ every time, the Molière-radius spread into neighbouring crystals; stretching modes (Love's rod theory) rung by where along the crystal the shower peaks, so TeV showers ring the odd harmonics; bending modes from an off-axis impact; pile-up; piezo or accelerometer readout |
| ✅ | [Project 8](project8/) | an electron in a magnetic trap heard by its cyclotron radiation, as the Project 8 neutrino-mass experiment hears it (CRES): every key a trap, its note the electron's starting frequency; Larmor's power and the radiation reaction in Landau and Lifshitz's closed form make it chirp sharp as it cools until its pitch angle leaves the bottle; the bounce as a waveguide's Doppler vibrato or an antenna ring's Schott harmonics; collisions with the gas on the mod wheel, each a jump or the end; krypton-83m's line, tritium's β spectrum or any energy to 300 keV; Phase II's field, trap, waveguide and noise |
| ✅ | [ABRACADABRA](abracadabra/) | the axion dark-matter search as a keyboard: every key a universe whose axion has the key's mass (its frequency in kHz the note in Hz), heard through ABRACADABRA-10 cm's toroid, pickup loop and SQUID; the Standard Halo Model's waves make each tone a millionth-wide line whose amplitude swells and fades over its coherence time; the coupling decides whether you hear it over the SQUID's noise; a cold stream, a hot halo, a meter-scale toroid |
| ✅ | [TESS](tess/) | a planet crossing its star as NASA's Transiting Exoplanet Survey Satellite sees it: every key a planet whose year, sped up 38 million times, is its note, and the star's light the waveform; the limb-darkened disc's dip (ring by ring, Claret's TESS-band coefficients), Kepler's third law setting how much of its year it spends in front (low keys buzz, high keys are round); the impact parameter on the mod wheel; TESS's photon, read and zodiacal noise at the star's magnitude, velocity its brightness; π Mensae c, LHS 3844 b, TOI-700 d and WD 1856+534 b on A4 |
| ✅ | [CUORE](cuore/) | a tellurium dioxide crystal at ten millikelvin, as the CUORE neutrinoless double beta decay search reads it: every key a crystal whose heater fires at the note's rate, sped up 1,320 times, and the germanium thermistor's voltage the waveform; the collaboration's electrothermal model (bias circuit, the thermistor's hot electrons, the crystal's Debye T³ heat capacity, the Teflon clips), so the bolometer's rise and fall are one formant over every key; electrothermal feedback; big pulses saturate the thermistor; the heat sink's temperature on the mod wheel |
| ✅ | [Ion Chain](ionchain/) | a string of trapped ions, the crystal of a trapped-ion quantum computer: every key a Paul trap whose axial frequency is the note, slowed a thousand times; the crystal solved from the trap's pull against Coulomb's law (James 1998's equilibria), a line or past the transition a zigzag, and its normal modes (1, √3, √(29/5) … of the note); a laser pulse whose place, width, angle and length choose which modes ring (Kohn's theorem for a uniform push); two electrodes that hear the image current (Shockley–Ramo) and cool what they hear; the cooling laser on key-up, on every ion or only the end one; the radial pull on the mod wheel, through the zigzag while notes ring |
| ✅ | [NMR Spin Echo](nmr/) | a liquid's protons in an NMR magnet as a keyboard: every key a tube whose field puts the sample's lowest line on the note (A4 is 9.75 T), the receiver mixed down against the 0 ppm reference so each molecule is a chord of its chemical shifts; the spins' Hamiltonian with every J coupling solved exactly for each key's field (composite spins), so the multiplets beat and weak magnets on the low keys turn second order; notes fade as the field's spread fans the spins out (Lorentzian, Gaussian, a gradient's sinc), and the pedal's π pulse brings them back as Hahn's echo, or a Carr–Purcell–Meiboom–Gill train; T₂, diffusion in a gradient, T₁ saturation and the pulse angle; ethanol, water, ethyl acetate, 2-propanol |

✅ playable · 🛠 in the workshop ([build briefs](docs/WORKSHOP.md)). Each instrument's README has its equations,
numbers, sources, and a list of what is simplified. The same notes open on
the instrument's page under **How it works**, next to its name.

## Playing

The bottom two letter rows are the keyboard: `Z`–`/` for the white keys
from C, with the black keys on the row above. `Q`–`]` continues an octave
up. `←`/`→` shift the octave, and `↑`/`↓` adjust each instrument's main
control (usually velocity). `Space` is the sustain pedal or that
instrument's equivalent (hold, mute bar, Leslie speed), on every
instrument except the carillon, whose bells have no dampers, and the
black hole, where there is nothing to hold. The first key you press starts
the sound.
**Enable MIDI** connects a MIDI keyboard (Chrome, Edge and Firefox;
Safari, and every browser on iPhone or iPad, has no Web MIDI, so the button
is hidden there),
including velocity (with a Soft, Normal or Hard curve, in Global settings'
Velocity section), the sustain,
sostenuto and soft pedals, aftertouch and, where it means something, the
mod wheel and pitch bend. A sustain pedal that sends how far down it is can
be half pressed on the pianos, electric pianos, bars, tubes and cimbalom: the
felts then rest lightly, and notes die away slowly under them. Once MIDI is
on, every other instrument page turns it on by itself.

**The MIDI devices drawer**, at the right of every page where the browser
has Web MIDI (Chrome, Edge, Firefox; not Safari, iPhone or iPad), is the
page's MIDI status: it lists the devices plugged in, each with a lamp that
lights as it plays, under the **MPE switch** (below), then a Seaboard
RISE's panel and an FC-300's (below), then **the MIDI settings**, One-way
slide (below), Octave and Transpose. Folded to a rail, it keeps one lamp that lights as any
device plays. Before MIDI is on, *Enable MIDI* in the header and in the
drawer turns it on; after, the header has nothing of MIDI's. On a phone it
opens as a sheet from the MIDI button at the right of the header. On a
desktop it stays as you leave it, open at first once a device is plugged
in, and folds to a rail like the drawer at the left. Octave and
Transpose move the MIDI keys up to four octaves and twelve semitones either
way, so a 25-key controller reaches all 88 keys, or a piece fingered in C
sounds in D. Every page keeps what you set there, and while the keys are
moved the drawer says so, in the instrument's colour. A note held while you change them ends where it
began. The keys on the screen and the computer keys play what they show
(`←`/`→` move the computer keys). The plugins have the same two as their
Transpose and Octave parameters, which the Forte app keeps when you change
instrument.

**MPE:** a controller that gives each note a channel of its own (a ROLI
Seaboard, a LinnStrument, an Expressive E Osmose) bends, slides and presses
each note alone, wherever the instrument can: a reed, a pipe, a string or a
bow bends; a struck string, bar or bell bends only as far as a hand on it
takes it (a semitone at most, a few cents for most bars), and its slide
(CC74) moves what the mod wheel moves, for that note. A slide goes both
ways from where the finger lands: up the key as the wheel goes up, down the
key as far the other way (the 2d CFTs' ring turns one way or the other),
or, where a control has no room below its setting (a bebung, a plunger, a
pallet open fully), as up does (or not at all: One-way slide, Up only, in
the drawer's MIDI settings and the plugins). The MPE switch, at
the top of the MIDI devices drawer, is one switch for every instrument and
page. On, MPE is on when the controller announces it (its MPE
Configuration Message), and any other keyboard plays as it was. Off, a
controller that sends MPE plays notes alone, each as hard as it was
struck: its glide, slide and press move nothing, neither its own note nor
all of them. (The instrument's Expression switches, in Global settings,
turn each of those off for one instrument and its presets.) The plugins
have it as their MPE parameter, Auto, On or Off, where On reads channels
2–16 as MPE without the announcement (a host may not pass it on: in
MainStage, choose On), and Off leaves CLAP's per-note expressions out too.
A Seaboard plays as MPE from the moment MIDI connects it, since it may
not announce itself.

**Faders and an XY pad:** a ROLI Seaboard RISE's three touch faders and its
XY pad (CC 107, 109 and 111, and 113 and 114 for X and Y, as it sends them
in its MIDI mode: press its mode button until the faders' lights are white;
in cyan they set the Seaboard's own Glide, Slide and Press sensitivity)
move five of each instrument's controls, on the pages, in the plugins and
in the Forte app, and any controller sending those CCs does the same. Each
moves its control across the slider's whole range; a fader on a stop pulls
it at halfway up. The first touch of each shows which control it moves. Pad Y
is the mod wheel's control wherever the instrument has one.

**Choosing what each moves:** on the pages, the *MPE and faders* group of the
Controls (its toggle is off until you press it), and the RISE's panel beside
its drawing, have a dropdown for each of the faders (1, 2, 3), the pad's X and
Y, and Strike, Glide, Slide, Press and Lift. A fader takes any control of the
instrument, slider, dropdown or stop, or nothing. A dimension does what the
instrument gives it, for its own note (on the 2d CFTs' Slide, its ring's
Rotation, Flux or Mass), or takes any slider for every note at once: from
where the slider stands to the end you set under *As far as*, at the top of
the key, six semitones of glide, the hardest strike, a full press or the
fastest lift. Slide and Glide go as far the other way too. The newest finger
leads, or for Press the one pressing hardest, and a slide or a glide stays
where its last finger left it until the next note. Strike and Lift go on
setting how loud a note is and how it ends. The choices are kept in the
browser for each instrument, whatever preset is chosen, and hold on the
Combinations page too; *Back to the instrument's own* undoes them all. A
plugin's window has the same dropdowns in a card of its own, *MPE and faders*,
last among the controls (click its name to unfold it); there the choices are
kept with the song.

**Seeing it move:** while MPE has a slider away from where it is set, a bright
line marks where, one for each finger that moves it alone, with the slot lit
from the slider's cap to the line and the value beside it in white; the cap
stays where you set it. It marks a dimension's chosen control, a note's own
slide, and a press or a glide that comes to moving a control (more wind, a
heavier bow). The plugins' windows mark their sliders the same way.

**Expression:** every instrument's Expression group has a switch for each
of the five ways a key is played beyond which key it is, as a Seaboard names
them: Strike (how hard it goes down), Glide (a note's own pitch bend), Slide
(its own CC74), Press (aftertouch and MPE pressure) and Lift (how fast it
comes up). Each is on until you or a preset turns it off: Strike off plays
every note as hard as the computer keys, Lift off lets every note go at the
instrument's own speed, and Glide, Slide and Press off are ignored (the pitch
and mod wheels stay). A page shows the switches its instrument answers to,
and so do the plugins. Presets turn off what makes little sense on their
instrument: a struck string's or bar's Glide, a palm on a piano's strings,
the Lift of a phenomenon whose release only stops the recording. Every
instrument answers to Lift: a slow lift lets a
note go gently (a damper settling, a reed closing, a field falling away), up
to twice as long as usual, and a fast one as much sooner, with what only a
quick hand does (a mallet's touch on a bar, a grace stroke on a bell). A
key let go with no release velocity (the computer keys, a keyboard that
sends none) or a middling one plays as it always did. Slide moves where a
struck, plucked or bowed note is played: the hammer, quill, mallet, clapper
or thumb along the string, bar, bell, tine or reed as it strikes (the Ribbon
Piano, Electric Grand, Harpsichord, Vibraphone, Carillon, Kalimba, Tine and
Reed pianos), the wheel along
the Viola Organista's string, the pad along the Sticky-Pad Piano's reed
where it grabs it, the felt onto the Tangent Clavier's, the
chanterelles' pressure on the Hurdy-Gurdy's wheel, the finger down the Glass
Armonica's bowl from its rim, the glass along the Clavicylinder's bar. On
the Pipe Organ, Free-Reed Organ, Regal, Hydraulis and Steam Calliope it is a
key held part way: its pallet (the Hydraulis's slide, the calliope's valve)
part open, so less wind or steam and a softer, flatter note. A key held part way on the Tonewheel Organ closes
only the first few of its nine contacts, so some of the drawbars' pitches
are missing, a different few on each key; on the Telharmonium a note's
slide sets how many of its harmonics its relay draws, from all eight down
to the ground tone alone; on the Clavecin électrique a key held part way
leaves its lever short of the earthed rod, so the bell fills with charge
and the tremolo tires over seconds, reviving at each spark. Press there
turns the globe harder. Press on the Tonewheel Organ opens the swell
pedal the rest of the way, from the newest held note. The Singing Arc's
newest note sets its electrode gap with Slide and its current with Press
(up to twice the knob's, a louder arc), and its Strike is how hard the key
closes the contact: a soft key's note swells in later, a hard one jolts the
circuit and sounds at once. On the Huygens Keyboard a note's
Slide sets how hard the other lamps' firings kick its own (fully, a tritone
is pulled into a fifth), Press opens its keyer further, a stronger
flash, and Strike is how fast the key brings its lamp's supply on. On the physics instruments Press shapes the held note: a pulsar's
beam, ABRACADABRA's magnet, the Hydrogen Lamp's current, the Early
Universe's amplitude and TESS's planet grow with it; Project 8's trap
deepens, so its electron stays longer; on the NMR Spin Echo a firm press
drives the shims against the key's spread, so its spins come back into step
without a pulse and stay so; on Ringing Planets the planet hums, its ringing
held as loud as the press, and on the Black-Hole Keyboard matter streams in,
holding the hole ringing: a press never strikes them again. On the Ion Chain a held key's laser pushes its ions, so a firm
press keeps them ringing. On the Breit-Wigner Keyboard a firm press keeps
making the state, as a beam at its energy would, so the note swells and
holds, and on the Quantum Keyboard it holds the pump on, refilling the
packet as fast as its lifetime drains it, revivals and all. Slide, set before a strike, is TESS's planet's
path across its star, CUORE's own thermistor bias, where a Collider Showers
particle lands, and a Whistlers line's plasma density; on the Wind Harp it
is how gusty the wind is at that key's strings.
Glide on the struck and plucked strings is a finger pressing a note's
strings behind the bridge, up to a semitone sharp (the Ribbon Piano,
Electric Grand, Harpsichord and Cimbalom), the Hurdy-Gurdy's tangent pushed
harder, the Clavichord's finger rocking onto its key as Press does, and the
Magnetic Resonator Piano's drive moving up the string's harmonics. On the
bars and bells it is a hard mallet dragged along the bar (a semitone flat:
the Vibraphone, Marimba and Xylophone), a fingernail on the Kalimba's tine
or a clamp tightened on the Chladni Plate (a semitone sharp), a hand on the
Steel Pan's rim (a quarter tone), a hand or finger on the Celesta, Gamelan,
Cristal Baschet, Clavicylinder and Gong Keyboard (a few cents), the
Carillon's, Tubular Bells' and Clavecin électrique's swing (a Doppler shift), and a hand
stretching the Spring Keyboard's coil (two semitones). The Tonewheel
Organ, Telharmonium and Cellulophone have one motor that turns every note:
Glide moves its speed (two semitones either way) from the newest held
note, and the others follow it. On the physics instruments it is what
moves each one's pitch: a Doppler shift (the Pulsars' and the Star
Keyboard's binary orbits, the Black-Hole Keyboard's recoil, ABRACADABRA's
Earth through the halo), TESS's transit-timing variations, the Early
Universe's sound speed, the Singing Dunes' shear, the Collider Showers'
crystal temperature, the Whistlers' L-shell, the Quantum Keyboard's well
squeezed, the Breit-Wigner Keyboard's boost (up only: the state's energy is
γ times its mass, and it lives γ times longer), and the Storage Ring's tune
(its sidebands move; its pitch can't).

**The RISE's panel:** while a Seaboard is plugged in, each page draws it in
the MIDI devices drawer: its faders and pad with the controls they move (each a dropdown, as above) and where they are,
its keywave with a dot for each finger (across: the key and its Glide; up:
its Slide; size: its Press), and its five dimensions (Strike, Glide, Slide,
Press and Lift), each lit as it comes in, with what it does on that
instrument and, at the end of its line, its Expression switch (the same one
as in Controls: off, the line dims and says what the instrument does
instead). A light beside the faders says which mode they are in. The RISE's
mode button sends nothing, so it shows white once a fader sends and cyan once
a fader moves the RISE's own Glide, Slide or Press sensitivity (seen in the
settings it reads, below); until then it asks for a fader. Strike sets
how loud a note starts, and Press (the note's own pressure, as any
aftertouch) the level it holds at. On the instruments whose notes hold (a
bow, a breath, a flame, a current), a note's own press from the RISE takes
its level over from the strike within a tenth of a second, as hard as the
finger presses; a
keyboard's aftertouch, or a finger leaning on a key on the screen, starts
from nothing, so there it presses on top of the strike as before. On the
struck and plucked ones a firm press (past half way, so a finger resting on
a key changes nothing) makes the note more, never less: a sustainer (an
EBow over a string, a driver coil by a pickup) holds the strings, tines,
reeds, springs, the celesta's and kalimba's steel and the Steel Pan's notes
as loud as the press, however hard they were struck, and a bow holds the
mallet instruments' bars, gongs, tubes and bells (the Vibraphone, Marimba,
Gamelan, Gong Keyboard, Tubular Bells and Carillon): a press never strikes a
note again. On the Timpani and Tabla a firm press is still
the heel in the head, which raises the pitch. Its preset arrows step through the Presets menu from the
preset playing, whichever way it got there (the FC-300's pedals, the menu),
so the two stay in step; the first press after the RISE has counted
elsewhere goes the way its own number lies. The chevron folds the
panel to a rail. (Pages only: the plugins' window doesn't show it.)

**The RISE's own settings:** under *On the RISE*, the panel reads the RISE's
settings over SysEx (the browser asks once to let the page "control and
reprogram" MIDI devices): its MIDI mode, bend range, how it sends Press and
Slide, its faders' CCs, octave and firmware, and says what differs from what
Forte expects, and keeps them up to date (it reads them every two seconds, so the
keywave follows the octave buttons). A preset sets the RISE's fader lights to its values.
*Set up for Forte* (press it twice) writes MPE on 15 channels
at ±48, Slide on CC74, Press as channel pressure and the faders on their
usual CCs; the *Sensitivity* sliders set its Strike, Glide, Slide, Press and
Lift. The RISE keeps what's written, as when ROLI Dashboard writes it, and
apart from the fader lights nothing is written unless one of those is pressed or moved. The protocol is
the one [GRAB](https://github.com/demixme/GRAB) decoded, on the original RISE
and the RISE 2; Chrome and Edge only (Safari has no Web MIDI).

<details><summary>What the faders and the pad move</summary>

| Instrument | Faders 1 · 2 · 3 | Pad X | Pad Y |
|---|---|---|---|
| Ribbon Piano | Damper strength · Sympathetic resonance · Soundboard body | Felt hardness | Strike position |
| Harpsichord | Front 8′ · Back 8′ · 4′ | Front 8′ from the nut | Back 8′ from the nut |
| Pipe Organ | Principal 8′ · Octave 4′ · Mixture III | Wind: steady … flexible | Wind pressure |
| Free-Reed Organ | 16′ · 8′ · 4′ | Pumping | Bellows pressure |
| Vibraphone | Mallet hardness · Bar–tube gap · Damper felt | Strike point | Shaft speed |
| Carillon | Clapper face · Strike height · Clapper mass | Listener round the bell | Distance from the tower |
| Celesta | Off the centre line · Damper felt · Box tuning | Strike point | Hammer felt |
| Kalimba | Buzzers · Sound hole · Release | Pluck point | Hole covered |
| Steel Pan | Roll speed · Hand mute · Off the long axis | Strike point | Roll |
| Hydraulis | Open rank · Stopped rank · Stopped rank, octave above | Gurgle | Pumping effort |
| Regal | Tremulant rate · Curve: tip off the shallot · Tongue Q (mechanical) | Resonator length | Wind pressure |
| Clavichord | Bebung rate · Listing cloth · Unison spread | Finger pressure on the key | Bebung |
| Brass | Air nonlinearity (shock waves) · Lip tension · Tonguing | Breath | Plunger mute |
| Timpani and Tabla | Air on the head · Listening angle · Heel push | Resting finger | Strike point |
| Marimba and Xylophone | Mallet hardness · Bar–tube gap · Roll speed | Strike point | Roll |
| Gamelan | Mallet softness · Strike point (bars) · Strike point (gongs) | Off the long axis | Paired tuning (ombak) |
| Cimbalom | Hammer mass · Sympathetic strings · Unison spread | Tremolo | Strike point |
| Musical Saw | How tight the S · Bow pressure · Where it is played | Bow speed | Vibrato (the knee shakes) |
| Tubular Bells | Damper felt · Mallet mass · Mallet speed | Strike point | Mallet face |
| Fortepiano | Leather hardness · Moderator cloth · Sympathetic resonance | Dampers | Strike position |
| Electric Grand | Bass · Middle · Treble | Tremolo rate | Tremolo depth |
| Tonewheel Organ | 16' drawbar · 8' drawbar · 4' drawbar | Tube drive | Expression pedal |
| Tine Piano | Amp drive · Speaker top end · Tip hardness | Stereo vibrato rate | Stereo vibrato depth |
| Reed Piano | Preamp drive · Hammer felt hardness · Strike point | Tremolo rate | Tremolo depth |
| Tangent Clavier | Felt pressure · Key pressure · Treble loss | Upper pickup, from tailpiece | Amplifier gain |
| Sticky-Pad Piano | Tack F₀ · Pole gap at C4 · Pad damping c_p | Tone | Amp drive |
| Trautonium | Sync pulse · Circuit 1 resonance · Circuit 2 resonance | Circuit 2 tuning | Circuit 1 tuning |
| Telharmonium | Manual II's 1st, 3rd and 5th harmonic stops | Distance down the line | Swell pedal |
| Cellulophone | Tremolo screen · Damping arcs · Valve amplifier drive | Slot width | Key pushed back (timbre) |
| Magnetic Resonator Piano | Drive (coil current) · Swell time · Hammer | Phase error | Brightness |
| Ondes Martenot | Pulling (lock range) · 8 (octaviant) · S (souffle) | Detector balance | Keyboard vibrato (side to side) |
| Viola Organista | Key pressure · Treadle unevenness · Rosin grain | Bow position β | Wheel speed |
| Clavecin électrique | The globe · Conductor’s limit · Gap to each bell | Lever: stops short of earth | Unison |
| Glass Armonica | Skin moisture · Treadle unevenness · Water in the bowls | Finger pressure | Treadle speed |
| Clavicylinder | Foot’s push · Cloth wetness · Grip | Key pressure | Treadle speed |
| Hurdy-Gurdy | Coup strength · Wheel pressure (string height) · Bounce on the soundboard | Tirant (chien pressure) | Crank speed |
| Steam Calliope | Steam pressure · Steam line · Heat from the manifold | Valve: how far it opens | Pressure pedal |
| Pyrophone | Flame lag τ · Flame turbulence · Listening point | Flame position x_f / L | Flame power K |
| Singing Arc | Hissing · Column time constant τ · Listening distance | Electrode gap | Arc current |
| Singing Voice | Lung pressure · Folds apart at rest (breathiness) · Vibrato depth | Larynx tube (singer's formant) | Vowel |
| Cristal Baschet | Finger wetness · Rod's place on the stem · Whisker sway | Finger pressure | Stroke speed |
| Huygens Keyboard | Rail-sag coupling · Random mistuning · Resonant body | Tone | Pulse coupling |
| Gong Keyboard | Mallet mass · Hand damping on release · Microphone distance | Head stiffness | Strike point |
| Black-Hole Keyboard | Mass ratio q · Viewing inclination ι · Overtone strength | Tone | Spin |
| Quantum Keyboard | Mean level n̄ · Level spread σₙ · Lifetime T₁ | Pump detuning δ | Pure dephasing rate Γ_φ |
| Bubble Organ | Size spread · Nozzle depth · Air pressure above the water | Irregularity | Bubbles per second |
| Spring Keyboard | Damper · Length difference · Bead inertia | Oil bath | Hand on the spring |
| Star Keyboard | Flare kick · Inclination · Core spins faster by | Convective driving | Rotation period |
| Wind Harp | Gust time scale · String Q · String mass | Gustiness | Wind speed |
| Storage Ring | Betatron tune · Amplitude detuning · Momentum spread | Injection kick | Chromaticity |
| RF Cavity Bells | Bunch length · Bunch spacing · Lorentz-force detuning | Beam current | Beam offset |
| Collider Showers | Pile-up · Piezo position · Crystal Q | Particle energy | Impact point |
| Whistlers | Ducts · Echoes · Plasma density | Sferic | Chorus |
| Early Universe | Dark matter density · Time to recombination · Neutrino species | Baryon density | Spectral tilt |
| Hydrogen Lamp | Shutter on release · Time in the glow · Laser level n | Temperature | Density |
| Project 8 | Magnetic field · Energy · Receiver noise | Trap depth | Gas pressure |
| ABRACADABRA | Stream speed · Stream · SQUID noise | Coupling to photons | Halo speed |
| TESS | Temperature · Star radius · Orbit at A4 | Planet radius | Impact parameter |
| CUORE | Pulse energy · Heater period at A4 · Bias voltage | Teflon holders | Heat sink temperature |
| Ion Chain | Beam on the chain · Beam angle to the axis · Electrode distance | Pulse length | Radial pull |
| Chladni Plate | Bow speed · Rosin · Ring time | Bow force (× threshold) | Bow shift along the edge |
| Birdsong | Air sac pressure · Tension sweep · Trachea length | Labial tension | Syllable rate |
| Ringing Planets | Depth · Distance · Direction from the quake | Attenuation | Spin |
| Pulsars | Magnetic inclination · Sightline · Pulse-to-pulse jitter | Observing frequency | Dispersion measure |
| Singing Dunes | Sorting · Water in the sand · Avalanche speed | Collision length | Push |
| NMR Spin Echo | Pulse angle · T₂ · Receiver noise | Echo time | Field inhomogeneity (shim) |
| Breit-Wigner Keyboard | Width grows as Mⁿ · Key-up channel Γ₂ · Press production | Formation time | Width Γ/M |

</details>

**A foot controller:** a Roland FC-300 works as it comes from the factory
(Standard mode, channel 1), and so does any pedal board sending the same
messages, on the pages, in the plugins and in the Forte app:

| On the FC-300 | It sends | In Forte |
|---|---|---|
| EXP 1 | CC7, volume | on the pages, moves the Volume control across its whole range (toe down: its top; heel down: silent); in the plugins, turns the instrument down; full until it moves |
| EXP 2 | CC1, the mod wheel | on the pages, the Morph slider (toe down: the top preset; heel down: the bottom one), switching Morph on as it leaves the toe, whatever the instrument; in the plugins, whatever the mod wheel moves (on the Electric Grand, Tine and Reed Pianos, the tremolo). A keyboard's mod wheel, and a Seaboard RISE's pad (Y), still move the mod wheel's control |
| CTL 1 | CC80 | the sustain pedal (or what Space is: hold, the Leslie) |
| CTL 2 | CC81 | the sostenuto pedal |
| EXP 1's toe switch | CC82 | the soft pedal (the Ribbon Piano's una corda, the Regal's tremulant) |
| Number pedals 1–5 (▲, then 1–5, for 6–10) | program change | the instrument's presets in the menu's order (pedal 1 the first), then, on the pages, your own |

An expression pedal set to CC11 does what EXP 1 does, except on the
instruments with a swell of their own (the tonewheel organ, the
Telharmonium, the Trautonium), where CC11 is the swell. EXP 2's toe
switch (CC83) is left free. The FC-300's
switches come set to latch: a press puts the pedal down, the next lifts it
(set a switch's Mode to Momentary on the FC-300 to hold it down instead,
which the Leslie's switch wants). The FC-300 has only a 5-pin MIDI OUT, so
it reaches a computer through a USB MIDI interface (or a keyboard's MIDI
IN that passes it on). In a DAW, the host may take program changes for
itself (MainStage switches patches with them).

**The FC-300 in the MIDI devices drawer:** the FC-300 reaches the computer
through a MIDI interface (a Roland UM-ONE, say), whose name says nothing of
what is plugged into it, so a page has to learn which device it is. It
knows once it hears one of the FC-300's switches (press CTL 1 or CTL 2), or
when you say so: each device in the drawer's *Plugged in* list has a small
menu, *MIDI device* or *Roland FC-300*. The browser remembers the interface,
and where it already lets the page talk SysEx, the page asks every port and
finds the FC-300 by itself. Until then its pedals still play (the switches,
the volume, the presets), but EXP 2 is a mod wheel, as a keyboard's is, not
Morph. Once known, the drawer draws it: each switch lit while down, each expression pedal as far
down as it is, the number pedals' lights as its own show a patch, and what
each pedal does on that instrument. *Let Forte drive it* (the browser asks
once to let the page talk SysEx to MIDI devices) puts it in its System
Exclusive mode, from Roland's MIDI implementation in its manual: it then
sends each pedal as the foot moves it, so CTL 1 and 2 are down only while
held, as a piano's pedals are; EXP 1's toe switch puts the soft pedal down
and the next press lifts it; ▲ and ▼ step to the next preset and the one
before, and the number pedals choose among the five around the one playing;
and its display shows the preset's number, its lights which pedal it is on,
and its LCD the instrument and the preset. It sends nothing to other apps
while Forte drives it: *Hand it back*, or switch it off and on, to play
MainStage with it. Nothing is written to it (its own pedal settings are in a
bulk-dump format Roland doesn't document). Pages only, in Chrome or Edge.

**Latency:** once the audio is on, the top of the page shows it beside the
CPU readout: how long the sound takes to leave the speakers after the
instrument makes it, the browser's audio buffer and the audio device's share
together (hover over it for each; a Safari before 18.4 reports only the
buffer, and the readout says ≥). Play through wired headphones or speakers.
Bluetooth ones delay every note by 100–200 ms, enough to make any instrument
feel sluggish; the readout turns the warning colour from 80 ms, and a page
warns you once. The browser's own audio buffer adds about 10–30 ms, and a
computer keyboard a few more than a MIDI keyboard. For the least delay, play
the plugins in a DAW with a small buffer.

Each instrument page reads top to bottom. At the top, the instrument's
name opens the menu of every instrument (and Forte's home page), next to
**How it works**. At the left is the drawer of **Global settings**, with
the presets and what every instrument has alike (below), and at the right,
where the browser has Web MIDI, the MIDI devices drawer. In the middle are the views, pictures
of the physics as it plays, and below them the instrument's main controls:
what a player works by hand on the real one (an organ's drawbars, a
harpsichord's stops) and the few settings that are its own physics. **All
controls**, on their bar, brings every other one, in groups, and the browser
remembers it. The views' bar turns each view on or off and holds the mode; the
main views are on at first, and the page remembers your choice. On most instruments you can play with the pictures too: a view
with a hand beside its title can be changed where it is drawn. Drag a white
ring (where the hammer strikes, how far off the pickup sits, how the star
is tilted) and its control moves with it, tap a figure, a level or a theory
to choose it, or press a drawn note, a pan's or a pipe, to play it; a
double click on a ring puts its control back. The hand says what a view
offers. Drag the handle on the controls' bar to share the height
between the two, all the way to either end, or fold either away with the
chevron at the end of its bar. The few you reach for mid-phrase (the
volume, a pedal) sit in the keyboard's own
bar, right above the keys, each with its name and its value.
Explanations wait behind ⓘ buttons: each opens in a small window over the
page, one at a time, and stays while you play and move what it explains, until
you close it (✕, Escape or the same ⓘ) or press somewhere else. The button at the left of that bar
folds the keys away when a MIDI keyboard is doing the playing (the computer
keys still play), and brings them back.

**Global settings**, the drawer at the left, holds, from the top, the **Presets**
menu with its Morph switch, then what every instrument has: Output (the room, the
venue), **Velocity** (the computer keys' velocity, and with Web MIDI the MIDI keys' velocity curve, Soft, Normal or Hard,
which every instrument shares), Tuning and Expression. Each folds away, and the page remembers which. On a desktop it is a column at the left, which its
chevron folds to a thin rail (a tap on the rail opens it again); in a
narrower window or on an iPad held upright it opens over the views from that
rail, and on a phone from the button at the left of the header. Over the
page it leaves the keys uncovered, so you can try presets as you play.

The presets come under headings: the instrument's own first (its stops, its
makers, its real machines), then voices to play, other ways to play and to
build it, physics to hear, and what could never be built. The menu names the preset the controls are set to, however they got there;
once a control has moved away from every preset it says **Custom
configuration**.

**Your own presets** live in the drawer too. *Save these settings…* keeps
the page's settings under a name in your browser, and *Copy a link to
these settings* makes a link that opens the page playing them, to send
to someone. *Your presets and files…* lists yours, and saves them to a
file or opens one: the plugins read and write the same files.

**Morph**, the switch beside the Presets heading, slides from one preset to
another. Switched on, the Presets menu is the top of the morph, and under it
a slider runs down to a second menu, the bottom (Default settings, the
instrument's presets or your own). Every control the two set moves part of
the way as you slide down, a number smoothly and a choice or a switch
halfway; volume, the room and the tuning stay as you have them. Choosing a
preset from the Presets menu puts it at the top, with the slider there too.
Moving a control yourself makes the top the sound as it is then (*Custom
configuration*, unless it is a preset's), the slider back at the top.
**Swap** trades the top and the bottom, the slider turning over with them,
so the sound stays as it is. Switching Morph off goes back to the top;
**Keep this mix** switches it off and leaves the controls where the slider
put them, a new mix to change or save. A Roland FC-300's EXP 2 pedal moves
the slider (toe down the top, heel down the bottom), switching Morph on.

**Tuning**, in the drawer, is the same on every instrument: the
**pitch** standard (A = 440 Hz, or 415 for baroque pitch, 392, 422.5, 430,
435, 442, 443 or 466), the **temperament** (equal, ¼- and ⅙-comma
meantone, Werckmeister III, Kirnberger III, Vallotti, Young, Pythagorean
or just intonation) and the **root** it is built on (meantone on D is
purest in D). **Custom** sets each note's cents from equal temperament
by hand, or from a **Scala file** (`.scl`, twelve notes to the octave):
*Load a Scala file* opens one. The instrument is retuned, not
resampled: at 415 Hz the strings are slacker, the bars and bells cut for
their new notes. Presets keep your tuning, but for the few that need one of
their own (a baroque organ, a gamelan's scale): the next preset gives yours
back. Your own presets and links carry it.

**Quality**, beside the CPU readout at the top of the page (the share of the
time the audio takes; hover over it for the worst moment and the voices
sounding) and the latency, is for phones and older computers. **High** plays all the physics, as the instruments always have;
**Medium** and **Low** play less of what costs the most and is heard the
least (fewer voices sounding at once, fewer partials, the sympathetic
strings lighter or off), and each instrument's notes say what. It belongs
to the device, not the sound: one choice for every instrument in this
browser, which presets and links leave alone. If the sound starts to
crackle, the page suggests a lower setting.

There are two modes. **Discover** shows it all. **Perform** shows just
the views you turned on, filling the screen, with no toggles and no text
in them: for playing,
or for a projector (**Full screen** fills it). The controls in the
keyboard's bar stay where they are, the presets menu joins them, and the
chevron beside it (**More controls**) brings back the rest; the drawers
start folded to their rails.
Once the audio is on, Perform keeps the screen from dimming and locking
(where the browser can: Chrome, Edge, and Safari from iOS 16.4).

**Tour**, in the header beside How it works, is a guided tour of the
instrument's physics: a card that walks through it a step at a time,
each step showing the views that make it visible, setting the
instrument up and playing a short phrase while it says what to listen
for, and why. ▶ plays a step again; ✕ (or Esc) ends the tour and puts
back your views and settings.

**♪ Songs**, in the header after Tour, plays a song on the instrument,
live: six public-domain pieces of Forte's own (Bach's Prelude in C,
the opening of Für Elise, Petzold's Minuet in G, Greensleeves, the Ode
to Joy and Amazing Grace, in [`songs/`](songs/), which you can download
and play in a DAW too), or any MIDI file of yours: **Open a MIDI file…**,
or drop a `.mid` anywhere on the page. The keys go down as it plays, at
the speed you choose (50 to 150 %), and it plays through the same path
as a MIDI keyboard, so the velocity curve, the pedals, pitch bend and
the mod wheel work as they do from one. Of a General MIDI file, the page
plays the notes, pedals, wheel, bend and pressure, and leaves out the
program changes, volume and drums; a song whose notes would mostly fall
beyond the instrument's keys moves by whole octaves to fit them. Panic,
✕ or Esc stops it.

**Your part**, on the same card, makes a song wait for you. With *The
tune*, its top line is yours and the song plays the rest; with *Every
note*, all of it is. The keys to play next are ringed (the ones after them
faintly) and named on the card, with the letters that play them, and the
song stops at each until you have played them, on the screen, the
computer's keys or a MIDI keyboard. It goes on in time from there, at the
speed you choose, and catches up if you are ahead of it.

**The keys** fill the width at the key size you choose (− +), like
GarageBand's: a phone shows an octave or so, a laptop most of the range.
◀ ▶ move an octave, and the overview of the whole range above them drags
anywhere. On a tablet or phone, play with as many fingers as you like:
slide across the keys for a glissando, and strike lower on a key, or
press harder with an Apple Pencil, to play louder. On the nine with
aftertouch (Viola Organista, Tangent Clavier, Free-Reed Organ, Glass
Armonica, Pyrophone, Gong Keyboard, Bubble Organ, Star Keyboard and Wind
Harp), lean on a held key: slide the finger along it, either way, to
press harder. The pedal button stands in for `Space`: hold it, or tap it to
keep it down until you tap it again. ⌨ lists the
computer keys.

To play several instruments at once, open **Combinations** (on the front
page, and in every page's menu): up to four, each on the keys you give it,
so the same keys layer them and keys apart split the keyboard, with its
own octave, preset and level ([combine/](combine/README.md)). Its Presets menu saves a
combination as one of yours, as a file or as a link, as an instrument's saves your presets. On a
phone the page scrolls between the header and the keys, which stay put, with the
controls' bar just above the keys, and the drawer opens from the header; turn it sideways
for wider keys. Use
*Share → Add to Home Screen* to run Forte as a full-screen app.

Forte works offline. On the first visit the browser keeps a copy of the
whole site in the background (about 5 MB to download), so from then on
every instrument opens and plays without a network: on a plane, say, or
from the home-screen app. Only the front page's demos need a connection. A
new release downloads in the background too, just the files that changed.
It takes over the next time you move from one page to another, or by itself
with a reload as soon as nobody is using the page: when it is in the
background, or freshly opened, and no key is held, no sound still rings and
no song, tour or rhythm is playing. Meanwhile a note at the bottom says a new
version is ready, with **Reload** to take it at once; after a reload of its
own, the page says Forte was updated.

## Plugins

Every instrument (all 25) also comes as a plugin for a DAW: AU,
VST3 and CLAP, and a standalone app, for macOS, Windows and Linux. Download every instrument
together from **All Plugins** on the front page, or one instrument from **↓ Plugin** next to
**How it works** on its page, in every format or one format alone (just the AU, say); both are also in the
[latest release](https://github.com/jdthaler/forte/releases/latest). Then follow
[native/INSTALL.md](native/INSTALL.md): on Windows, All Plugins' **Installer** does it all; on
Debian, Ubuntu, Mint and Fedora, its **.deb** or **.rpm** package; otherwise, on macOS and
Linux, `make install` and `make verify` in the unpacked folder. They are unsigned, so a Mac needs one Terminal command (`xattr`,
which `make install` runs) before it loads them. The download with every instrument also has the
Forte app, one standalone that plays any of them from its Instrument menu, or up to four at
once, as the [Combinations](combine/) page does: **+** beside the menu adds one, and its card gives
it its keys (the same keys layer instruments, keys apart split the keyboard), its octave, its
level, and on or off. The menu beside **+** saves them all together as a combination of yours, a
file in the `Combinations` folder beside the instruments' (on a Mac,
`~/Library/Audio/Presets/Forte/Combinations`), which the site's Combinations page opens too, and
plays it again.

A plugin's window also shows the instrument's views from its page: press **Views**, beside
the pedal, and they draw what the plugin plays, whether the notes come from the DAW, a MIDI
keyboard or the window's keys. What can be dragged, tapped or pressed on the page can be there
too: it moves the plugin's own parameters, so the project keeps them and the DAW can record them.

In a plugin's window (and the Forte app's) Global settings, the drawer at the left, holds Presets (the Morph switch, with the top's and the bottom's menus, the slider between them, Swap and Keep this mix; the Presets menu itself stays at the top of the window, naming the preset the controls are set to, or Custom configuration), Output, Velocity (the computer keys' and the MIDI keys' velocity curve), Tuning, Expression, MIDI (MPE, One-way slide, Transpose, Octave) and CPU, as a page's two do (the host has the MIDI devices, so there is no drawer of them), and the keys fold away from the button at the left of their bar. Its Presets menu has your own presets too: *Save these settings…* writes
one as a file in a presets folder for that instrument (`~/Library/Audio/Presets/Forte/<id>` on a
Mac, `%APPDATA%\Forte\Presets\<id>` on Windows, `~/.local/share/forte/presets/<id>` on
Linux), and *Open the presets folder* shows it, so a file saved on the site can go there too.
Scala files for the custom temperament go in the `Tunings` folder beside the instruments' (on a
Mac, `~/Library/Audio/Presets/Forte/Tunings`): the menu under Temperament lists them and opens the
folder.

**Morph** is in every plugin too, as three parameters kept with the project: *Morph from* and
*Morph to* (the instrument's presets, or a custom configuration, whose values the project keeps
too) and *Morph*, the slider, which a DAW can automate to sweep from one to the other. The
window's Morph switch shows them, and turns on by itself when the song moves Morph; moving a
control in the window makes the top the sound as it is, and Swap trades the ends. A preset of
yours at an end is a custom configuration there.

**Quality** (in the CPU group) is in every plugin too, kept with the project and in no preset.
A VST3 or CLAP host that bounces or freezes a track offline gets High whatever it says; the AU
isn't told, so set it back to High before a bounce in Logic.

Releases publish themselves: the site goes live first, and after the green `native` run on
`live` (the branch the site is published from) that follows, the **release-plugins** workflow releases that run's plugins if an instrument's
version or anything under `native/` changed since the latest release (tagged `plugins-v<Forte version>`, with `-2`, `-3`… when
Forte's version didn't change). It can also be started by hand from the Actions tab. Until it
has, the downloads are the latest release's, and they say which release that is and when an
instrument's newer version is still to come.

## Running locally

There is no build step. Serve the folder over HTTP, since AudioWorklets
need it:

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/>.

## Tests

Each instrument has a physics test suite: Node ≥ 18, no dependencies.

```bash
npm test
```

It runs the suites in parallel and reports every failure. It includes a
site check (registry, versions, presets) and a level check: every
instrument is trimmed to about the same loudness at its defaults
(`tools/loudness.mjs`).

You can also run one suite, e.g. `node test/blackhole-tests.mjs`. The
suites compare the models with independent results: Euler–Bernoulli
cantilever ratios, Hammond gear tables, published Kerr quasinormal
frequencies, Adler's locking range, and more. They then check that each
engine plays what its model predicts.

## Layout

```
index.html, landing.*        the landing page
<instrument>/                one folder per instrument: page, src/, README
shared/                      shell, generic AudioWorklet, DSP and linear algebra, nav, notes, registry, styles
test/<instrument>-tests.mjs  physics and engine tests
tools/                       demo renderers, data generators, scaffolding
native/                      the instruments' physics in C++: plugins and WebAssembly (docs/PLUGINS.md)
examples/<instrument>/       rendered demos (.m4a)
docs/INSTRUMENT_GUIDE.md     how to build a new instrument
docs/WORKSHOP.md             briefs for the instruments in the workshop
docs/ROADMAP.md              the road to 1.0, and the feature wishlist
docs/template/               the starting point (struck bars)
```

To add an instrument, run
`node tools/new-instrument.mjs <slug> <EngineName> "<Name>"` and follow
[docs/INSTRUMENT_GUIDE.md](docs/INSTRUMENT_GUIDE.md).

## Versions

Forte and each instrument carry their own
[semantic version](https://semver.org), shown on each page and on the
landing page. They are listed in `shared/registry.js` (and in
`package.json` for Forte) and logged in [CHANGELOG.md](CHANGELOG.md);
releases are not tagged. Everything is pre-release (0.x) for now
([docs/ROADMAP.md](docs/ROADMAP.md) says what 1.0 will take):

* **MINOR** (0.**x**.0) for new features, or for changes to an
  instrument's sound or parameters.
* **PATCH** (0.x.**y**) for fixes that leave the intended sound alone.

From 1.0 on, an instrument's MAJOR version will change only when saved
settings or the sound of existing presets break.

## Credits

Forte builds on decades of musical acoustics and physical-modelling
synthesis: the inventors of the instruments it models, the physicists who
worked out how they vibrate, and the researchers and companies who built
physical-modelling instruments first. [docs/PRIOR_ART.md](docs/PRIOR_ART.md),
also at <https://forte.jthaler.net/credits/>, credits the field. Each
instrument's README (its **How it works** notes) ends with its own prior
art and references.

## License

[MIT](LICENSE) © 2026 Jesse Thaler. The WebAssembly and the plugins compile in open-source
libraries (Eigen, fdlibm, CLAP, clap-wrapper, the VST 3 and Audio Unit SDKs, RtAudio, RtMidi,
CHOC and others), whose licences and notices are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); the plugin downloads include it. Instrument names such as Hammond,
Leslie, Rhodes, Wurlitzer, Clavinet, Pianet and Yamaha are trademarks of
their owners. Forte's instruments are physical models inspired by them and
are not affiliated with or endorsed by those companies.
