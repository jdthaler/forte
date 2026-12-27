# Roadmap to Forte 1.0

Forte is in beta: every version is 0.x, and any release may still change an instrument's sound
or parameters. This page says what 1.0 will mean, what is done towards it, and the features
wanted before and after it. It was last revised on 2026-12-27.

## What 1.0 means

From 1.0 on, an instrument's major version changes only when saved settings (your own presets,
shared links, and songs saved with its plugins if they come back) or the sound of its presets
break (README, *Versions*). So 1.0 is mostly a promise of stability,
not a feature milestone. Forte 1.0.0 and every instrument's 1.0.0 will be released together.

Before then, Forte stays in beta, so that features can be added and the instruments retuned
while that is still free.

## Stashed

Set aside, not dropped: kept in the repository so it can come back if people want it.

- **The plugins and the Forte app** (Jesse, 2026-12-26: "I would prefer to only have to think about
  the web interface for now"). No page offers them, no release builds them, and new features go on
  the pages alone; the code, the ids and the last release (`plugins-v0.63.0`) stay.
  [PLUGINS.md](PLUGINS.md), *Stashed*, says what that means and how to bring them back. Since then a
  preset can press Sustain down (`pedal: true`), which the plugins don't do yet.
- **Combinations** (Jesse, 2026-12-26: "a bit out of scope for Forte"). A page (`combine/`) that played
  up to four instruments, each on its own keys with its own octave, preset and level. To bring it
  back, revert the commit "Stash the Combinations page", then bring the page up to date with `shared/`
  (`node test/combine-tests.mjs`, `node tools/check-pages.mjs combine`). What only it used in `shared/`
  is still there (`kb.zones`, `SUM_LIMITER`), and so are the combinations people saved in their
  browsers.
- **Morph** (Jesse, 2026-12-26). A slider from one preset to another, the last group of the controls,
  which an FC-300's EXP 2 moved: numbers glide, choices and switches change halfway, and the volume,
  the room and the tuning stay. To bring it back, revert the commit "Stash Morph". The plugins'
  code still has it.
- **Perform** (Jesse, 2026-12-26: "We aren't going to be performing anytime soon"). A second mode for
  every page: the views turned on filling the screen, with no text in them, the presets beside the
  keys, a Full screen button, and the screen kept awake while the audio ran. To bring it back, revert
  the commit "Stash Perform".
- **Songs** (Jesse, 2026-12-26: they go "beyond the scope of Forte"). ♪ Songs, in every page's header,
  played six pieces of Forte's own (`songs/`) or a `.mid` of yours live on the instrument, its keys going
  down, or left you a part and waited for you to play it. To bring it back, revert the commit "Stash
  Songs", then run `node test/songs-tests.mjs` and `node tools/check-pages.mjs`.
- **The rhythm box** (Jesse, 2026-12-26: "generic things that aren't related to the science should be
  moved elsewhere"). ABRACADABRA's and CUORE's *PI Requests*: a 1980s home keyboard's rhythms, with a
  bass line and chords that followed the left hand, Synchro and Fill in. Its two sounds with physics
  behind them, the pulse-tube cooler and the sea, stayed as those pages' *Background vibrations*
  (`shared/vibrations.js`). To bring the rest back, take `shared/backing.js`, its test and its styles
  from before the commit "Background vibrations in place of PI Requests".
- **Four modes of the 2d CFTs** (Jesse, 2026-12-26: Fusion and Mirror were "too complicated to think
  about"), each in a commit of its own. *Arpeggio*: held keys climbing the theory's primaries step by
  step. *Fusion*: play two primaries, and the theory answers with what they fuse to. *Canon*: your
  phrase answered faster, backwards or upside down, each a conformal symmetry. *Mirror*: each note
  answered from the other side of a duality. They came out in the order Mirror, Canon, Fusion,
  Arpeggio, so to bring one back, revert its commit "Stash the 2d CFTs' …" (after those stashed
  later, or by hand), then its settings, its presets and its section of the README are back.
- **Scala files and custom temperaments** (Jesse, 2026-12-27: "kind of specialized"). Under Temperament in
  every page's Tuning, *Custom* set each note's cents by hand, and *Load a Scala file* filled them from a
  `.scl` file of twelve notes to the octave. The pitch standards, the nine temperaments and their root stay,
  and so do the presets with a scale of their own (Archytas's tetrachords, a gamelan's pélog, a ranat ek's
  seven equal steps), which use the same parameters. To bring them back, revert the commit "Stash Scala
  files and custom temperaments". The plugins' code still has both.

## Done

- **The guard against breaking saved songs**. Each instrument's parameters
  and presets are listed in `native/instruments/<slug>/<slug>-contract.json`, which is
  generated from its descriptor. `tools/contract.mjs` says what a change breaks. The `tests`
  workflow warns about a break while an instrument is below 1.0, and from 1.0 on it asks for a
  `major` release note. Each release keeps the state its plugins save in
  `native/tests/states/` (below 1.0 only an instrument's latest, since nothing earlier has to keep
  working), and the plugin tests load all of these states into today's plugins.
  `reference.json` keeps each preset's sound.
- **Windows downloads that install themselves** (stashed with the plugins; `install.cmd`, `install.ps1`), matching
  `make install` on macOS and Linux.
- **A Windows installer and Linux packages** (stashed with them):
  `Forte-plugins-windows-setup.exe`, `Forte-plugins-linux.deb` and `Forte-plugins-linux.rpm`,
  each with every instrument; the `native` workflow, started by hand, installs, verifies and
  uninstalls each on a clean system.

## Decided

Both are about the plugins, if they come back:

- **No notarisation.** The macOS downloads stay unsigned, and a Mac needs the `xattr` or
  `make unquarantine` step before it opens them. Notarising would need a paid Apple Developer
  Program membership, which would also be needed for an iPad AUv3.
- **No Windows code signing**, for the same reason: it needs a paid certificate.

## Before 1.0

1. Features from the wishlist below, chosen as the beta goes on.
2. **A freeze review.** Go through each instrument's parameters and presets, and retune,
   rename or drop what should change. After 1.0, each such change costs a major version.
3. **A release candidate.** Release `main` to `live`, then test the site on real devices: iPhone
   and iPad in Safari (audio start, text size, zoom on focus, safe areas), and a computer with a
   MIDI keyboard.
4. Fix what the release candidate turns up, update the docs for a 1.0 reader (README's
   *Versions*), then release 1.0.0 with no new features in it.

If the plugins come back first, they are tested too: some AUs in Logic or MainStage on a Mac, the
organ's Leslie button in the plugin window, and saving, closing and reopening a project; the Forte
app with a MIDI keyboard; and on a Windows PC the installer and `install.cmd`, one VST3 in a DAW,
and the app.

## Wishlist

Size is a rough guess: S is one pull request, M is a few, L is a project. **Before 1.0** marks
an idea that would change an existing sound or parameter, which gets expensive after 1.0.
Every other idea only adds, and can come before or after 1.0.

### Playing

| Idea | Size | Notes |
|------|------|-------|
| Velocity curve (soft, normal, hard) | S | Done. |
| Sostenuto (CC66) and soft pedal (CC67) | S–M | Done. |
| Half-pedalling | M | Done: a MIDI pedal that sends where it stands (CC64, 0 to 127) rests the felts part way on the ten instruments whose pedal lifts them (the three pianos, the Tine and Reed Pianos, the Magnetic Resonator Piano, Celesta, Vibraphone, Tubular Bells and Cimbalom), on the site and in the plugins. A felt's loss falls with what is left of its compression and with the swing that still reaches it, so a loud note is braked and then rings on, as measured on a grand (Lehtonen 2009). The other instruments switch at half way, as before. |
| Pitch bend on more instruments | S each | Done: thirteen instruments bend by something physical (the clavier, the two organs, the free reeds, the tines, both reed pianos, the Viola Organista, the Glass Armonica, the Wind Harp, the bubbles, the arc and the pyrophone). The struck strings, bars, bells, plates and the phenomena keep their pitch, as the real ones do. Adding a bend to one of them after 1.0 would change songs that send pitch bend. |
| Choosing what faders and MPE move, and seeing it | M | Done on the pages and in the plugins (2026-12-25): the MPE and faders group (a card in a plugin's window, its choices saved with the song) and the RISE's panel give the three faders, the pad's X and Y, Strike, Glide, Slide, Press and Lift any control of the instrument, and a mark on each slider shows where MPE has moved it (`shared/moves.js`, `native/plugin/moves.h`). |
| MPE (per-note pitch bend and slide) | M | Done: an MPE switch on every page, one for them all (on: Auto; off: an MPE controller plays notes alone, its glide, slide and press moving nothing), and an MPE plugin parameter (Auto, On, Off); CLAP note expressions too. Every instrument now bends one note (Glide) and slides one note (Slide, CC74), each by something physical: the next row. Not yet tried on a real MPE controller. |
| Strike, Glide, Slide, Press and Lift on every instrument | L | Done: every page and plugin has a switch for each, and every instrument answers to Lift (a slow release lets a note go gently, a fast one sooner, with what only a quick hand does). The strings, bars and bells answer to Slide (where the hammer, quill, mallet or clapper strikes), and they and the electric pianos to Press (a firm press makes the note more: a sustainer swells and holds the strings, tines, reeds, springs, steel bars and the steel pan's notes, and a bow the mallet instruments' bars, gongs, tubes and bells: a press never strikes a note again; Jesse, 2026-11-16). The tine and reed pianos answer to Slide too (where the hammer strikes), and the glass armonica and clavicylinder (where the finger or the glass rubs). The strings answer to Glide (a finger pressing them behind the bridge, up to a semitone sharp; the hurdy-gurdy's tangent; the clavichord's finger, as Press; the resonator piano's drive up the harmonics), and so do the bars and bells (a mallet dragged, a hand or finger on them, a bell's swing, a coil stretched). The electric organs with one motor (the Tonewheel Organ, Telharmonium and Cellulophone) glide its speed from the newest note, and the physics instruments glide what moves their pitch (a Doppler shift, a sound speed, a field line, a squeezed well, a ring's tune). On the Pipe Organ, Free-Reed Organ, Regal and Hydraulis Slide holds a key part way (its pallet, or slide, part open), and on the Tonewheel Organ too (the first few of its nine contacts); the Telharmonium's Slide sets how many harmonics a key's relay draws, and the Tonewheel Organ's Press opens its swell pedal from the newest note. The Singing Arc's newest note sets its gap (Slide) and current (Press), and its Strike is how hard the key closes the contact (a soft key's note swells in later, a hard one's sounds at once); a Huygens lamp's Slide is its own coupling, its Press a stronger flash, and its Strike how fast its supply comes on. Ten physics instruments answer to Press (a brighter beam, a stronger field or current, a larger wave or planet, a deeper trap, the spins held by the shims, the planet's hum, matter streaming in, the ion chain's laser keeping its ions ringing: none strikes a note again; Jesse, 2026-11-16), and TESS, CUORE, the Wind Harp, Collider Showers and Whistlers to Slide (a planet's path, a thermistor's bias, a string's gustiness, where a particle lands, a field line's density). The Sticky-Pad Piano's Slide moves where its pad grabs the reed. The Quantum Keyboard's Press holds the pump on, a line on each level in step with the packet, refilling it as T₁ drains it, so the note holds at the press's level with its collapses and revivals (2026-11-16). The Ion Chain's Slide is its own trap's radial pull, down through the zigzag (the note's crystal solved again on the audio thread in small steps within a budget each block, its motion carried over mode by mode by the adiabatic invariant), and the Early Universe's its own baryons (from a family of nine universes alike but for their baryons, built ahead of time on a worker thread or by the page, the two about the note's blended; 2026-12-19). Each instrument turns off what makes little sense on it, by default and in its presets (the approved table's "Off in presets" column, `expression(off)` and `offInPresets`); on the piano-like instruments that is Press and Slide (Jesse, 2026-11-16). |
| Foot controller (a Roland FC-300) | S–M | Done: on every page and plugin, the volume (CC7) and expression (CC11) pedals turn the instrument down (on the pages the volume pedal moves the Volume control), CC80, 81 and 82 are the sustain, sostenuto and soft pedals, and a program change plays a preset; the FC-300's EXP 2 is the mod wheel. On the pages, the MIDI panel draws it as it plays, and Forte can drive it over SysEx (every switch down only while held, ▲ ▼ through the presets, the preset on its display and LCD); its stored settings can't be written (Roland doesn't document their format). Not yet tried on a real FC-300. A MIDI learn, for pedals set to other CCs, is not done. |
| Alternative tunings and temperaments | M | Done: a Tuning group on every page and plugin: nine pitch standards (A = 392 to 466 Hz), equal, meantone (¼ and ⅙ comma), Werckmeister III, Kirnberger III, Vallotti, Young, Pythagorean and just on any root. Equal at 440 Hz, the default, sounds as before. A custom temperament, which a Scala file could fill, is stashed (2026-12-27), above. |
| Transpose and octave controls on every page and plugin | S | Done: Octave (±4) and Transpose (±12 semitones) on every page, in the MIDI panel's settings, kept across instruments, and Transpose and Octave parameters in every plugin, kept by the Forte app. They move the MIDI keys; the keys on the screen and the computer keys play what they show. |

### Sound

| Idea | Size | Notes |
|------|------|-------|
| Save your own presets | M | Done: in the Presets menu on every page (kept in the browser, saved to and opened from a file) and in the plugins' window (files in a presets folder per instrument, the same format). |
| A choice of rooms (reverb) | M | Done: a Venue choice on every page and plugin (Studio, Room, Recital hall, Concert hall, Cathedral), Room, the original, the default. |
| Quality or CPU setting | S–M | Done: a Quality choice (High, Medium, Low) on every page and plugin. High sounds exactly as before; Medium and Low play fewer voices, partials or modes and lighten or drop the sympathetic strings, at about 60 % and a third of High's cost on the heavy instruments. A device's setting: in no preset or link, and the page suggests it when the audio drops out. |

### The site

| Idea | Size | Notes |
|------|------|-------|
| Record and download what you play (WAV) | S–M | Decided against (2026-10-19): not wanted. |
| Share a link with your settings | S | Done: *Copy a link to these settings* in the Presets menu; the link carries the parameters that differ from the defaults. |
| Works offline, installable on phones | S–M | Done: a service worker (`sw.js`) keeps a copy of the released site, about 5 MB, and serves every page and its WebAssembly from it, online or not; the demos stay online only. A release downloads only the files that changed and takes over on the way to the next page, or with a reload as soon as nobody is using the page; meanwhile a note offers Reload. |
| Demo songs played from MIDI files | M | Done, then stashed (2026-12-26): ♪ *Songs* in every page's header plays six public-domain pieces (`songs/`) or a `.mid` of your own, opened or dropped on the page, live on the instrument, its keys going down as it plays (`shared/songs.js`). The front page's Listen buttons still play the recorded demos. |
| Play along with a song | S–M | Done, then stashed (2026-12-26): *Your part* on the Songs card. The tune, or every note, is yours: the next keys are ringed, and the song plays the rest and waits at each until you have played them, on any keyboard. |
| A guided tour of each instrument's physics | M | Done: *Tour* in the header, a few steps per instrument (`shared/tour.js`, `<slug>-tour.js`). |
| Views for anyone, and for a physicist | L | Done (Jesse, 2026-12-26): *Minimal*, *Basic* and *Advanced* at the right of the views' bar: the pictures alone, a few plain words, or every axis with its unit, scale bars, the values at the pointer and tools of its own (`shared/plot.js`). |
| Accessibility pass | M | Done: every control named for screen readers (symbol buttons, the views' canvases, sliders' values as shown, hints read after a control's name), keyboard focus kept after Enter or Space, a focus ring everywhere, and with Reduce Motion the views step four times a second and nothing slides. The page checks fail on an unnamed control. |
| Search on the front page | S | Done: a search box on the front page (it forgives a slipped letter, and `/` goes to it). Its filters for what sounds and how notes last went on 2026-12-26 (Jesse, simplifying); the search knows their words. |
| Where to begin, and what is new, on the front page | S | Done: a *Start here* row of six instruments, at least one of each kind, each with why in a line and a Listen button, and a *New* mark on an instrument for the six weeks after its first release. |
| A drawer on every instrument page | S–M | Done: at the left of every page (a column on a desktop, folded to a rail; over the page on a tablet upright; a sheet from the header on a phone), the Presets menu, Output, Tuning and Expression. The keys fold away too, from the keyboard bar. |
| A right-hand drawer | S–M | Done (2026-11-15), for the MIDI devices, where the browser has Web MIDI: the devices plugged in, each with a lamp as it plays, a Seaboard RISE's panel, an FC-300's, and the MIDI settings; it folds to a rail. Since 2026-11-16 it is the MIDI status (the header's went), with the MPE switch at its top. The drawer at the left, Global settings, went on 2026-12-26: its groups are under All controls, and the presets on the controls' bar. Later that day this one went too, for a panel that takes the keys' place at a switch above them (MIDI \| Keys), with one line for what each finger does; the views keep the window's whole width. (2026-11-07 it was decided against, as a second drawer narrows the views; folding both answers that.) The idea for another, if it comes: How it works docked at the right, to read while playing. |

### The plugins and the app

Stashed (above): nothing here is worked on until they come back.

| Idea | Size | Notes |
|------|------|-------|
| Views you can change | M | Done (2026-12-25): drag a ring in a view and its control moves (where a hammer strikes, a pickup, a star's tilt), tap a figure, a level or a theory to choose it, press a drawn note to play it, on every instrument and in the plugins' Views pane, all through `shared/handles.js`. |
| The site's views in the plugin window | M | Done: the window's *Views* pane shows the page's own views (`docs/PLUGINS.md`, step 6). |
| Each page's own control layout in the plugin window | S–M | Hints, `showIf`, grouping. |
| MIDI device picker in the Mac app | S | A clap-wrapper patch. |
| Windows installer (.msi or Inno Setup) | M | Done: `Forte-plugins-windows-setup.exe` (Inno Setup), every instrument, the formats and instruments picked on its Components page, uninstalled from Settings. Unsigned. |
| Linux packages (Flatpak or .deb) | M | Done: `Forte-plugins-linux.deb` (Debian 13, Ubuntu 24.04, Mint 22 and later) and `.rpm` (Fedora 40 and later), every instrument for every user, with the libraries they need. No Flatpak: a Flatpak can't hold plugins for the DAWs outside it. |
| iPad AUv3 | L | Needs the Apple Developer Program. |

### Physics

From each instrument's *How it works* notes (their *Simplifications*). Almost any physics can be
added after 1.0 behind a switch that starts off; **Before 1.0** marks what would belong on by
default in the existing presets, or would change what an existing knob means.

| Idea | Size | Notes |
|------|------|-------|
| Tension modulation on the Ribbon Piano, Electric Grand and Harpsichord | M | Done: the pitch glide (Kirchhoff–Carrier) on all three, with a *Tension modulation* switch. Still open: the longitudinal modes and phantom partials it would drive in the piano bass. |
| Sympathetic resonance on the Ribbon Piano, Electric Grand and Harpsichord | M | Done: every string whose damper is up rings along through the bridge (*Sympathetic strings*, 25 %), as each key's lowest 16 partials below 4 kHz, driven by every other string. With the pedal down it costs about as much as four voices. |
| The Tonewheel Organ's key scaling, preamp response and computed tonewheel waveform | S–M | Done: the B-3's resistance wires, wheel levels and filters, the swell pedal's shut plate, and a waveform from the tooth and pickup (*Tooth relief* replaces *Wheel harmonics*). |
| Companion modes on the Gong Keyboard | M | Done: every asymmetric mode has its sin twin, split by a mass asymmetry (*Asymmetry ε*, 0.5 %) and struck off the heavy axis (*Strike angle*, 20°), so gongs beat and their nodal lines wander. The engine runs each pair as one complex amplitude; the coupling terms kept went from 600 to 300 so the page's CPU stays where it was. |
| Resonator tube losses on the Vibraphone | S | Done: boundary-layer losses on the shaft, the disc (growing as it closes) and the bottom plug, 11 % more than the walls alone at F3. The bass's pitch wobble moved by under 2 ¢, so a leaking plug or the tube's wall vibrating would have to be what makes real tubes broader, if they are. |
| Spheroidal harmonics on the Black-Hole Keyboard | S–M | Done: each mode is seen through its spin-weighted spheroidal harmonic (the spectral method, checked against Leaver's separation constants), so at high spin the higher l = m modes grow by up to half and the l ≠ m ones change. |
| The Harpsichord's second polarisation after release | S–M | **Before 1.0** if wanted: the two-stage decay of a plucked string. |
| An immovable clamped rim on the Gong Keyboard | L | **Before 1.0** if wanted: the clamped plate's nonlinearity is about 3× too weak. Needs a new Airy basis. |
| The Tonewheel Organ's lower manual and pedals | M | A MIDI channel or a split each. |
| A pedal division on the Pipe Organ | M | |
| The Electric Grand's tremolo | S | Done: the CP-70/CP-80 preamp's stereo tremolo, an oscillator lighting a photocell on each output in turn (*Tremolo depth*, off by default, and *Tremolo rate*), and a *Stereo tremolo* preset. |

### New instruments

| Idea | Size | Notes |
|------|------|-------|
| RF Cavity Bells, Collider Showers | M each | Both done: RF Cavity Bells in 0.35.0; Collider Showers, a calorimeter's crystals rung by the heat of particle showers, in 0.36.0. |
| Whistlers | M | Done: lightning's crack dispersed along the Earth's field lines into falling tones, each key the field line whose nose is the note, with ducts, echoes, tweeks and dawn chorus. |
| Celesta | M | Done: Timoshenko steel bars over tuned wooden boxes, felt hammers and dampers. |
| Steel pan | M | Done: the Steel Pan, note areas tuned to octave and twelfth whose domes couple their modes, ringing along with their neighbours in a fourths-and-fifths layout. |
| Early Universe | M | Done: the photon–baryon plasma's sound waves, the CMB's acoustic peaks, as each key's harmonics, with a knob per cosmological parameter. |
| Project 8 | M | Done: an electron in a magnetic trap heard by its cyclotron radiation, as the Project 8 experiment hears it, chirping sharp as it radiates until it escapes, with the bounce, the gas, krypton and tritium. |
| ABRACADABRA | M | Done: the axion dark-matter search as a keyboard, each key a universe whose axion has its mass, heard through ABRACADABRA-10 cm's toroid, pickup and SQUID, the halo's waves swelling and fading over the coherence time. |
| TESS | M | Done: exoplanet transits as NASA's TESS sees them, every key a planet whose year is its note and the star's light its waveform, with limb darkening, Kepler's law, the impact parameter and TESS's photon noise. |
| Hydrogen Lamp | M | Done: hydrogen's spectrum as a keyboard, every line at its exact ratio to Hα on the key's note, with the radiative cascade in slow motion, a discharge, a nebula or a laser, Stark and Doppler widths, a redshift on the pitch bend and a what-if fine-structure constant. |
| Clavicylinder | M | Done: Chladni's iron bars pressed against a turning wet glass cylinder (1800), from his *Beyträge* (1821), with the cloth's stick–slip, regulation to the speaking threshold, and his faults and remedies as presets. |
| Trautonium | M | Done: Trautwein's neon-lamp relaxation oscillator on a resistance wire (1930), Sala's four dividers locked by the master's sync pulse (the Mixtur-Trautonium), fixed resonant circuits rung by every flash, one wire with slides or a manual per key, pressure, pitch bend and MPE. |
| Hydraulis | M | Done: Ctesibius's water organ, its wind the head of water under a bowl standing in a cistern, capped at the rim where the air bubbles out, filled by pumpers whose effort the mod wheel sets; slides with springs; the Pipe Organ's flue pipes on an ancient bore in four ranks as at Aquincum. |
| Regal | M | Done: the Renaissance reed organ, brass tongues rolling shut on their shallots under short resonators (cylinders, funnels, capped balls or none) in 8′, 4′ and 16′ ranks, blown from two wedge bellows with a tremulant; each reed retuned for its voicing and the weight on the bellows. |
| Hurdy-Gurdy | M | Done: the vielle à roue's rosined wheel bowing two tangent-stopped chanterelles and four drones, the trompette's chien lifting off the soundboard once the wheel's drag beats its hold there (a buzz from a threshold worked out from the string), coups of the wrist on the crank from Space, the pedal, aftertouch, hard keys or a rhythm a turn. |
| CUORE | M | Done: CUORE's TeO₂ bolometers at ten millikelvin, each key a crystal whose heater fires at its note's rate, sped up, read through the NTD thermistor with the collaboration's electrothermal model: the bolometer's rise and fall as one filter over every key, which rings like a formant on long wires, saturation, the heat sink on the mod wheel. |
| Magnetic Resonator Piano | M | Done: Andrew McPherson's electromagnetically driven grand (2009), every note's strings pulled by a coil fed from a soundboard pickup through a band-pass and a phase-locked loop: notes that swell out of silence and sustain, single harmonics, partials on the coil's node that will not speak, fifteen channels, the hammers optional. |
| Ion Chain | S–M | Done: a Coulomb crystal of trapped ions in a Paul trap, kicked by a laser and heard through the image current in its electrodes; its normal modes (1, √3, √(29/5) … of the note, more with every ion), the linear–zigzag transition on the mod wheel, resistive and Doppler (or sympathetic) cooling. |
| Telharmonium | M | Done: Cahill's alternators on geared pitch-shafts (twelve, or the eight built in 1906), harmonics on each key's own shaft, the relays' switching thump, buses whose notes rob one another, the motor sagging under the load, the telegrapher's line to a magnetic receiver and a paper horn, Pierce's just thirds. |
| Chladni Plate | M | Done: Chladni's bowed plates, every key a square plate clamped at its centre (Kirchhoff modes by Rayleigh–Ritz) and bowed at its edge by stick–slip friction, with fingers on the figure's nodal lines, ten figures, and a view of the sand gathering on them. |
| NMR Spin Echo | M | Done: a liquid's protons in an NMR magnet, every key a field that puts the sample's lowest line on the note; chemical shifts and J couplings solved exactly (second order on weak magnets), dephasing by the field's spread, Hahn's echo and CPMG trains on the pedal, T₁ saturation, T₂ and diffusion. |
| Clavichord | M | Done: a brass tangent that strikes the strings and stays on them, held up by the finger: pressure tuning, the Bebung (mod wheel, aftertouch, MPE), the listing and the key-up ring of the whole string, double-fretted pairs, 4′ strings in the bass. |
| Brass | M | Done: a trombone, a trumpet and a flugelhorn blown by a player's lips, the bore as travelling waves, loud notes steepening into shock waves in the narrow tubing (Hirschberg et al., 1996), with the air's nonlinearity on a knob, a player's ear on the slide and lips, the flugelhorn's mellow cone, and a plunger. |
| Drums (timpani and tabla) | M | Done: the Timpani and Tabla, Forte's first membranes. The air on a timpani head and in its kettle pulls its Bessel modes near a fifth and an octave above the principal; the dayan's syahi puts nine modes on five harmonics (Raman); the bayan's heel bends it (aftertouch, MPE pressure), the pitch-bend wheel is the pedal. |
| Marimba and xylophone | S–M | Done: the Marimba and Xylophone, rosewood bars undercut by finite elements to 1 : 4 : 10 or 1 : 3 over stopped tubes whose second resonance meets the xylophone's twelfth once the mouth is off centre, wood losses, yarn to plastic mallets and rolls on the mod wheel, aftertouch and MPE slide. |
| Gamelan (gendèr or saron) | M | Done: the Gamelan, Javanese and Balinese bronze: Timoshenko bars that bend and twist over bamboo tubes (gangsa) or on a trough (saron), bonang kettles and hanging gongs ringing their measured modes, a gong ageng's own throb from its curved face, pélog and sléndro on the white and black keys, Balinese pairs tuned a few hertz apart (ombak, on the mod wheel and MPE), and the damping hand. |
| Musical saw | M | Done: a tapered steel blade bent into an S, its note a mode trapped where the curvature turns over (Shankar, Bryde and Mahadevan, 2022) and tunnelling to the hands when the bend is loose; a J traps nothing. Bowed by stick–slip on the edge or struck with felt, the sweet spot at the inflection, the knee's vibrato, and one saw sliding from note to note. |
| Tubular bells | M | Done: the Tubular Bells, orchestral chimes: capped brass tubes as Timoshenko beams, each cut so that modes 4–6 sit near 2 : 3 : 4 of the strike note (a virtual pitch an octave below mode 4), a rawhide mallet's Hertzian contact, radiation that takes the high modes in a second or two, a damper bar and its pedal; brass, aluminium or steel, any section and cap. |
| Hammered dulcimer or cimbalom | M | Done: the Cimbalom, Schunda's concert cimbalom and the hammered dulcimer. Hammers thrown at courses of strings (cotton, leather or bare wood, on a whippy stick), unisons coupled at the bridge (Weinreich's beats and two-stage decay), the dulcimer's strings divided 2 : 3 so both sides ring, a damper bar (lifted by the keys, the pedal, or never), sympathetic strings and a hand tremolo. |
| Ondes Martenot | M | Done: two heterodyne oscillators pulling through Adler's equation, keyboard or ribbon, the intensity key from Quartier et al.'s measurements, the drawer's timbres, and the four diffuseurs (springs, tam-tam and palme strings from their physics). |
| Cellulophone | M | Done: Toulon's photoelectric organ (1927), lamps through discs of slots rounded to whole slots (a few cents out of tune), screens drawn with each wave and averaged by the slot, key mirrors, depth and push screens, the tremolo screen and damping arcs, mains flicker, potassium or selenium cells. |
| Birdsong | M | Done: Mindlin's normal form of a songbird's syrinx, every key tuned by the labia's rate; Hopf and saddle-node onsets, pitch from the breath, trills of mini-breaths and tension sweeps, the trachea's delay line and a mouth tuned to the note (Riede et al. 2006). |
| Singing Voice | M–L | Done: Ishizaka and Flanagan's two-mass vocal folds into a 44-section Kelly–Lochbaum tract, vowels fitted to Peterson and Barney on the mod wheel, breathy, whispered and pressed voices, the singer's formant, a singer's ear for pitch and formant tuning (the jaw) for high notes; after Bell Labs' Voder (1939). |
| Ringing Planets | M | Done: the free oscillations of the Earth (PREM), Mars and the Moon after a great quake, solved by spectral elements, with Q and its dispersion, the spin's splitting, a moment-tensor source at any depth and a station that can sit on a mode's nodes; ₀S₂ on the key. |
| Pulsars | M | Done: every key a spinning neutron star whose beam (core and cone, rotating vector model, sized by the light cylinder) sweeps past us at the note, with an interpulse, dispersion and scattering by the Galaxy's plasma, and the telescope's dedispersion (none, filterbank, coherent) in stereo halves of the band. |
| Singing dunes | M | Done: avalanches down a dune's slip face, booming at the grains' shear rate (Douady 2006) once the flowing layer pulls them into step (Kuramoto), with a threshold speed, sorting and water; or a dry layer ringing as a waveguide (Vriend 2007), since how dunes sing is still argued over. |
| Breit-Wigner Keyboard | S | Done: the plainest resonance, every key an unstable particle with a mass (the note) and a width, ringing as one decaying sine whose spectrum is the Breit–Wigner line; real resonances by Γ/M (ρ, Δ, Z, ω, φ, η′, J/ψ, Higgs, Υ), Γ ∝ Mⁿ from key to key (Sargent's rule), partial widths that add (the key-up channel), production while a key is pressed, and a boost on pitch bend (time dilation). |
| 2d CFTs (was c = 1 Keyboard) | M | Done: every unitary c = 1 conformal field theory (the circle and orbifold lines and the three isolated theories, proved complete by Eberhardt and Levine in 2026) as a ring under each key, sized so its lightest state is the note; a strike heats it and every state sounds at its energy, as loud as the heat it holds; cooling, a heater, the radius (T-duality, the special points), two pickups that hear spin and a turning ring. A strike can also be a local operator (the energy density, the marginal operator, the lightest operator), on a cold ring in every theory and on a warm one (all three on the circle and the orbifold, there but the heavier cosines; the Ising model's σ and ε; T + T̄ everywhere); a quench from a boundary state; a Rational lock on the radius. Below c = 1, the sixty minimal models up to m = 30 (A, D, E); above it, the theories known with 1 < c < 3/2 (no complete list exists there: the ℤₖ parafermions, the N = 1 minimal models, W₃, the SU(2) cosets and products of two minimal models). Theories chosen by family and by name; Cardy boundary states for the quench (the D and E series' from their Dynkin diagrams); any primary as the probe; a flux through the circle's ring; a mass taking the Ising model and the Dirac point off criticality, as massive free fermions; the String and Theory space views, the latter with the RG flows known between the theories; an open strip with a boundary state at each end; the S-dual channel (the torus turned on its side); a Gauge that takes the circle part of the way to its orbifold; and two keyboards of primaries, the conformal symmetry's and the whole chiral algebra's (one ring, a primary on each key: a rational theory is a finite keyboard). Four more modes (Arpeggio, Fusion, Canon and Mirror) are stashed, above. |
| Fortepiano (Viennese) | M | Done: Anton Walter's fortepiano, Mozart's piano (about 1790): leather hammers of about a gram, hysteretic and thrown off the strings by their own reflections, brass strings in the bass and iron above on a Pythagorean scale, two to a note coupled at the bridge (three from c² as an option), a 4 mm soundboard that takes their energy quickly, the moderator's cloth in series with the leather on the left knee lever and the dampers on the right; FF–g³. |
| Steam calliope | M | Done: Stoddard's steam calliope (1855) as on a riverboat: 32 whistles, stopped flue pipes sounding at the speed of sound in the gas their bells hold, so a cold bell, full of air, is three semitones flat until the steam warms its copper; isentropic steam jets; a boiler whose water stores steam, a reducing valve, a line and a pressure pedal; heard on the deck, the levee, across the river or miles off (ISO 9613-1 and the water's reflection). |
| Clavecin électrique | M | Done: Delaborde's electric harpsichord (1759) from his own account: pairs of bells on a charged rod, a clapper on silk shuttling charge to the bell its key puts to earth, a tremolo with a spark at every stroke, starting near 4 kV and silenced past about 19 kV as the sparks bridge the gap; the globe's current, a 60 pF conductor run down by the clappers, corona, a Leyden jar; hemispherical bells by finite elements; Slide a key held part way, Press the globe turned harder. |
| Theremin | M | Continuous pitch suits MPE; the ondes' heterodyne and pulling would carry over. |
| Kalimba (mbira) | S–M | Done: the Kalimba, steel tines clamped behind a bridge and plucked by the thumbs, over a wooden box whose sound hole a finger can cover, with rattling caps. |
| Cristal Baschet | M | Done: glass rods stroked by wet fingers (Couineaux's measured friction), each bending its steel stem, the note, worked out by beam finite elements and tuned by playing; a threshold pressure, a rough limit, strokes back and forth; the collector, fibreglass cones, a cut-steel flame and whiskers ringing in sympathy (Couineaux 2025). The waterphone is still open. |

New ideas go in these tables, with a line in the pull request that adds them.
