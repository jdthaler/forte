# Changelog

Forte and each instrument have their own [semantic version](https://semver.org).
Forte's version covers the site and the shared code (`shared/`, the
landing page and the tools). An instrument's version covers its folder,
its tests and its demos. Everything is pre-release (0.x) for now, so any
release may change the sound or the parameters.

Versions change only when `main` is released to `live`, the branch the site
is published from: each pull request into `main` leaves a note in `changes/`
(`changes/README.md`), and `node tools/release.mjs` gathers them into one
entry here, bumping each version once. Until Forte 0.30.1 every change
bumped its versions itself.

Releases up to Forte 0.3.0 are tagged in git as `forte-vX.Y.Z` or
`<instrument>-vX.Y.Z`, for example `piano-v0.1.0`. Later releases are not
tagged; this changelog and the commit titles record them.

## 2027-01-01 — every instrument opens on two pictures of itself, without a word on them

### Forte 0.71.0
- **An instrument opens with its two most telling views on**, side by side (one above the other on a
  phone): first the instrument itself, then what its physics does. It opened with none on, on its planet,
  which is still there with every view turned off. The page remembers the views you turn on and off.
- **The views open on Minimal**, the pictures alone, as the controls do. Basic and Advanced, at the
  right of the views' bar, add words, or axes and numbers, and the browser remembers your choice.
- Every page starts from this opening once: the views you had on, and how much they said, are forgotten.
- The pictures that go with shared links show the same two views.

### 2d CFTs 0.16.2
- It opens on **Ring** and **Theory space** (*Lines* used to be among its first two).

### Huygens Keyboard 0.15.1
- **Where two oscillators lock** comes first among its views, then *Lamp firings*.

### Chladni Plate 0.6.2
- It opens on **Plate** and **Figures** (*Spectrum* used to be among its first two).

### Star Keyboard 0.11.1
- **The star** comes first among its views, then *Échelle diagram*.

### Ringing Planets 0.6.2
- It opens on **Planet** and **Inside** (*Spectrum* used to be among its first two).

### Wind Harp 0.11.1
- **Vortex street** comes first among its views, then *Lock-in map*.

### Spring Keyboard 0.12.1
- It opens on **The spring** and **Echoes** (*Spectrogram* used to be among its first two).

### Storage Ring 0.9.2
- It opens on **Bunch from the side** and **Phase space** (*Pickup, turn by turn* used to be among its first two).

### Ion Chain 0.5.1
- It opens on **Crystal** and **Modes** (*Spectrum* used to be among its first two).

### Project 8 0.8.1
- **The trap** comes first among its views, then *The receiver*.

### CUORE 0.8.1
- **The bolometer** comes first among its views, then *The pulses*.

### Viola Organista 0.15.2
- It opens on **String on the wheel** and **Schelleng diagram** (*Velocity of the string under the wheel* used to be among its first two).

### Pyrophone 0.14.1
- It opens on **Tube** and **Bifurcation diagram** (*Phase portrait of mode 1* used to be among its first two).

### Singing Arc 0.12.1
- **The arc** comes first among its views, then *V–I loop*.

### Clavicylinder 0.8.2
- It opens on **Bar** and **Under the cloth** (*Spectrum* used to be among its first two).

### Tine Piano 0.18.2
- It opens on **Slow motion: tine, tone bar, pickup** and **Pickup transfer** (*Spectrum* used to be among its first two).

### Reed Piano 0.17.2
- It opens on **Slow motion: reed, hammer and pickup slot** and **Pickup capacitance C(y)** (*Spectrum* used to be among its first two).

### Tangent Clavier 0.13.2
- It opens on **Slow motion** and **Pickup comb** (*Spectrum* used to be among its first two).

### Ondes Martenot 0.5.2
- It opens on **Beat** and **Diffuseurs** (*Spectrum* used to be among its first two).

### Trautonium 0.8.2
- It opens on **Lamps** and **Circuits** (*Spectrum* used to be among its first two).

### Electric Grand 0.17.3
- It opens on **Slow motion: hammer, string, bridge force** and **What the piezo hears** (*Spectrum* used to be among its first two).

### Sticky-Pad Piano 0.16.2
- It opens on **Pad and reed, slow motion** and **What the pickup hears** (*Spectrum* used to be among its first two).

### Pipe Organ 0.13.2
- It opens on **Jet in the mouth** and **Pressure and flow** (*Spectrum* used to be among its first two).

### Fortepiano 0.3.1
- It opens on **Slow motion: hammer, string, bridge force** and **Moderator** (*Spectrum* used to be among its first two).

### Carillon 0.12.2
- It opens on **Bell and mode** and **Strike note** (*Spectrum* used to be among its first two).

### Steel Pan 0.10.1
- It opens on **The pan** and **Note area** (*Energy flow* used to be among its first two).

### Cimbalom 0.5.2
- It opens on **From the player’s seat** and **Strings and hammer** (*Decay* used to be among its first two).

### Musical Saw 0.5.2
- It opens on **The saw** and **The trap** (*Spectrogram* used to be among its first two).

## 2027-01-01 — nine instruments' addresses say their names; the Vortex Cyclotron, an instrument from Winklehner and IsoDAR's cyclotron

### Forte 0.70.0
- **Nine instruments have new addresses, so that each says which instrument it is:** the Viola
  Organista is at `/organista/` (it was `/bowed/`), the Sticky-Pad Piano at `/stickypad/`
  (`/pianet/`), the Free-Reed Organ at `/freereed/` (`/harmonium/`), the Tangent Clavier at
  `/tangent/` (`/clavier/`), the Tonewheel Organ at `/tonewheel/` (`/organ/`), the Electric Grand at
  `/electricgrand/` (`/grand/`), the Ribbon Piano at `/ribbon/` (`/piano/`), the Storage Ring at
  `/storagering/` (`/ring/`), and Timpani and Tabla at `/timpani/` (`/drums/`).
- The old addresses are gone, without redirects: bookmarks and shared links to them need the new ones.
  The nine pages start from their default settings, and presets you saved on them, in the browser or as
  files, are not carried over. They sound and play as before.
- New on the front page: Vortex Cyclotron.

### Storage Ring 0.9.1
- Its address is `/storagering/` (it was `/ring/`).

### Vortex Cyclotron 0.1.0
- **A new instrument:** every key a cyclotron whose beam is so strong that each bunch curls up into a ball under its own
  charge, as in the machine Daniel Winklehner and the IsoDAR collaboration are designing. The pitch holds while the orbit
  grows, and the note opens up as the bunch winds itself up, sooner the harder you play. Held notes keep circling on the last orbit.
- **The physics, live:** up to 2048 particles a note, each drifting in the field of them all. Long bunches wind into spirals, sharp-edged
  ones keep turning and wobble, and long thin ones break into beads that merge. Checked against whole orbits with every particle
  pushing every other.
- **To play with:** the beam's current, its length, width, height and edge; the climb, the last orbit, the RF harmonic and phase, and the
  collimators; and two cups on a probe, which the mod wheel moves out among the spiral arms. 22 presets, a tour, and pictures of the
  bunch and the machine that you can drag.

### Viola Organista 0.15.1
- Its address is `/organista/` (it was `/bowed/`).

### Tonewheel Organ 0.17.2
- Its address is `/tonewheel/` (it was `/organ/`).

### Tangent Clavier 0.13.1
- Its address is `/tangent/` (it was `/clavier/`).

### Electric Grand 0.17.2
- Its address is `/electricgrand/` (it was `/grand/`).

### Sticky-Pad Piano 0.16.1
- Its address is `/stickypad/` (it was `/pianet/`).

### Ribbon Piano 0.20.1
- Its address is `/ribbon/` (it was `/piano/`).

### Timpani and Tabla 0.5.1
- Its address is `/timpani/` (it was `/drums/`).

### Free-Reed Organ 0.13.1
- Its address is `/freereed/` (it was `/harmonium/`).

## 2027-01-01 — a linter and an accessibility check; a page that doesn’t load whole says so; tidier code; the page check says why the keys didn't fold

### Forte 0.69.1
- `npm run lint` runs ESLint over every script (`tools/eslint.config.mjs`), and the `tests` workflow runs it on
  every pull request. The names it found that nothing used are gone from 32 instruments, the shared code, the
  tests and the tools; nothing plays, looks or behaves differently.
- `tools/check-pages.mjs` checks every page with axe-core against the accessibility standard (WCAG 2.1, levels A
  and AA), on the desktop and the phone, as it opens and with every control and view on.
- `npm run setup` installs both, from `tools/package-lock.json`. The site itself still depends on nothing.
- **A page missing a file says so.** On a poor connection, before the offline copy is made, an instrument
  whose script or WebAssembly didn’t arrive stayed an empty page with no keys and no explanation. It now
  says that part of it didn’t load, with a Reload button that fetches its files afresh.
- **A page opens whatever its stored settings hold.** Settings damaged into something that isn’t a list of
  settings stopped an instrument’s page at every load; it now starts from the defaults.
- Reload and reset stops, with nothing changed, when the server doesn’t give a file of the new release.
- The counts on the front page’s tabs have more contrast.
- The code is tidied, and nothing plays, looks or behaves differently. What six instruments repeated to work out
  their notes ahead of the keys is shared (`shared/ahead.js`), as are the Room and Volume controls and the notes'
  names, and the shell of every page is split into its parts (`shared/shell-*.js`).
- `shared/types.js` says what an instrument, a parameter and an engine are, and `npm run types` (which
  `npm run lint` ends with) holds the shared code and all 68 instruments' settings to it, on every pull request.
- `npm run lint` keeps a new line of script under 160 characters, and the test suites share one `test()`
  (`test/suite.mjs`), which fails a suite that stops before its end.
- `tools/check-pages.mjs` says what kept its click from landing when the keys don't fold away.

## 2026-12-28 — more room for Advanced, a short line for each instrument, a Panic that silences everything; a site review: pages play sooner on a first visit, views that work alone, a Huygens release without its buzz

### Forte 0.69.0
- **Advanced has most of the height when no view is on.** On a 1366×768 laptop it opens with four rows of controls, where it
  had two under an empty sky; the planet's horizon still shows above. With a view on, the views keep their larger share.
  Each has its own share, kept as you last dragged it.
- **Every instrument on the front page says what it is in one short line** ("Neon lamps that pull each other into tune."),
  where 67 of the 68 descriptions were cut off after two lines. The longer ones are still found by the search, which shows
  them where the word is in them.
- **Panic silences everything until the next key,** as its button says: what sounds with no key held too, such as the
  Hurdy-Gurdy's turning drones and the Singing Arc's hiss, and the room's tail. `tools/check-pages.mjs` presses it on every page.
- **An instrument opened for the first time plays about a third sooner:** its page asks for all its files at once,
  where the browser found them one behind another in five rounds. On a phone's 4G that is about a second. A page
  also works out what its sliders have room to say only once they show, which was a third of its set-up.
- **Going to another page as a new version of Forte takes over no longer stalls.** The browser could lose the page asked
  for, if it was asked for just as the old version stopped (about one time in twenty on a slow computer). A page now
  goes once the new version has taken over, and asks again if nothing comes.
- The ⓘ of the pedals beside the keys is round in a low window, where it was squeezed to an ellipse.
- The note that Bluetooth delays the sound stays up as long as it should, and no longer hides another note early.
- The note for a key out of range says where Octave and Transpose are (in the MIDI panel, above the keys), and the front page no
  longer speaks of knobs, which are sliders now.
- `tools/check-pages.mjs` checks that the spectrum's lines follow the note with no other view on, and
  `tools/check-offline.mjs` says where it stopped rather than waiting for an hour.

### 2d CFTs 0.16.1
- The Spectrum and the Spectrogram mark the ring's lines when no other view is on, and the page opens a quarter of a second
  sooner: it works out what its first ring plays once a view shows it.

### Quantum Keyboard 0.14.2
- The Spectrum and the Spectrogram mark the packet's lines when no other view is on.

### Huygens Keyboard 0.15.0
- **A key let go fades whole.** A thin buzz stayed behind at the held note's level while the note under it died away, for about
  nine release times: a quarter of a second at the default, and up to nine seconds on the slow pads. The band-limiting of
  each lamp's reset left half of its correction out of the keyer.

### Pipe Organ 0.13.1
- The loop of pressure against flow at the mouth draws when it is the only view on. It said "play a key" whatever was
  played, unless the jet was on too.

### Carillon 0.12.1
- The Spectrum and the Spectrogram mark the bell's partials and its strike note when no other view is on.

## 2026-12-27 — the 2d CFTs' Minimal and Basic controls; the controls in line; the small keyboard stays when the keys are hidden; one value on each slider; one number for the quantum keyboard's dephasing; Scala files and custom temperaments stashed; the MIDI settings only with a MIDI device; The views’ Minimal, Basic and Advanced always in sight; Volume first on Advanced again

### Forte 0.68.0
- An instrument can put Basic's controls in an order of its own, so that a menu stands right before the
  ones it chooses.
- **Names on one line, controls on the next:** a switch now sits level with the sliders beside it, and so do push
  buttons, menus and pedals, and their names are level too, on every instrument, at every size. On Advanced the
  rows of every column are level with their neighbours'.
- **A slider's value never pushes its name up a line.** On Minimal and Basic it is under the slider; on
  Advanced, where the whole of it doesn't fit beside the name, it says the value alone (*0.120 L* for *0.120 L (1/8.3)*),
  and the ⓘ and the tooltip say the rest.
- The page checks fail on a control out of line.
- **The small keyboard above the keys stays when you hide them**, on every instrument and at
  every key size, also where the whole keyboard fits the window. It lights the notes that play.
- **Each slider shows one value, the one it sets.** 57 sliders on 31 instruments could give a second beside it: the Glass Armonica’s treadle speed in turns a second and in rpm, a key’s velocity and its hammer’s speed, the Quantum Keyboard’s dephasing as a rate and as a time. The control’s ⓘ and the value’s tooltip have both, as they are now.
- **Scala files and custom temperaments are stashed**, until people ask for them back: Tuning, on every
  instrument, is the pitch standard, the nine temperaments and their root. *Load a Scala file* and the
  eleven sliders of the Custom temperament are gone. The presets with a scale of their own (a gamelan's
  pélog, Archytas's tetrachords on the Hydraulis, the marimba's ranat ek) play as before, and the
  Temperament menu says *The preset's own scale* while one does.
- **Velocity curve is with the other MIDI settings**, in the MIDI panel. It was among the controls on Advanced, on every computer.
- **The MIDI panel shows its settings only while a MIDI device is plugged in**: Velocity curve, One-way slide, Octave and Transpose, which only a device's keys follow.
- The views’ own Minimal, Basic and Advanced is there again when no view is
  on, as the controls’ is. On a phone it stands whole above the presets.
- **Volume is the first control on Advanced**, as it is on Minimal and Basic. The other settings that every instrument has follow the instrument's own, without a line or a heading apart: Acoustics (Room and Venue), Keyboard and Tuning.

### 2d CFTs 0.16.0
- **Minimal has the Family:** it showed Named theory, which lists only the names in the Family, without the
  Family itself. Now it is the Family and the numbers that pick a theory in it (the Radius; Series and m; k,
  p or the coset levels; the Gauge; the Central charge, with the Ring temperature), then Strike energy
  and Cooling time, so every theory can be reached from it. Rotation is on Basic.
- **Basic in the order the menus choose:** Mode, Family, Named theory and the theory's numbers, then the ring,
  the Probe with its Named primary or Boundary condition, the strike and the Pickups, never more than two
  rows. New there: the Gauge, and the generic theory's Ring temperature. On Advanced alone now: the
  Damper, the Probe time, the numbers behind Named primary, and a boundary state's place and labels.
- **Named theory hides where it said the same as the menu beside it:** the isolated theories, the free
  fermions and the tricritical Ising² have no names but their own.

### Quantum Keyboard 0.14.1
- **Dephasing shows only its rate**, Γ_φ, which is what the slider sets. The time T_φ = 1/Γ_φ is behind its ⓘ.

### Tonewheel Organ 0.17.1
- The percussion's tabs are level with the controls beside them.

### Hydraulis 0.5.2
- **Water height is in millimetres of water**, with the pressure it holds, in pascals, behind its ⓘ.

## 2026-12-27 — Every keyboard opens on its planet; Reload and reset

### Forte 0.67.0
- An instrument now opens with no views on, so you see the planet it stands
  over. Turn on the views you want above it; the page remembers them.
- The line “Every view is off: turn one on above” is gone.
- The views’ own Minimal, Basic and Advanced shows once a view is on.
- **Reload and reset**, at the bottom of the front page, loads the latest
  version of Forte at once and puts every setting kept in the browser back to
  where a first visit finds it: each instrument's sound, which views and
  controls show, the quality, the background motion and everything chosen for
  MIDI. It asks first. Presets you saved stay unless you tick that they go too,
  and without a network nothing changes. Forte pages open in other tabs reload
  with it.

## 2026-12-27 — a view's explanation opens by its ⓘ; sliders, push buttons and dropdowns in place of knobs and rotary switches; Whole letters in the names on a phone; A planet for every instrument; shorter panels, shorter names

### Forte 0.66.0
- **A view’s ⓘ opens its explanation right there**, just below or above the button, or to its side on a phone held
  sideways. It opened beside the whole view, which on a wide screen was half a page away.
- **A value is a slider, a choice of a few is a row of push buttons, and a longer choice is a dropdown, on every page.** The amp knobs, the lab dials, the rotary selectors and the banks of rocker tabs are gone, Room's knob and Venue's selector on every instrument among them, and the four switches drawn as a toggle lever are plain switches. Every setting is where it was, with the same values, and presets are untouched.
- **Push buttons have short names**, and the ⓘ beside the control’s name has them in full. Where a row of them doesn’t fit, as on some tablets, the control is a dropdown.
- **A control has its name on top:** a switch had its name beside it, and the Tonewheel Organ’s drawbars and swell pedal below. In a set of switches, such as the Harpsichord’s Registration, the names stay at the right.
- **What stays drawn as the instrument has it:** the stops of the Pipe Organ, the Free-Reed Organ and the Regal, the hand levers of the Harpsichord, the Hydraulis and the Hurdy-Gurdy, the tone tabs of the Tangent Clavier and the Ondes Martenot, and the Tonewheel Organ's drawbars, swell pedal and percussion tabs.
- On a phone, the tails of the letters in an instrument's name (the g's of Gong
  Keyboard) are no longer cut off.
- Every instrument now stands over a planet of its own: banded giants with
  storms, moons with craters, worlds with seas and clouds, basalt lit from
  inside, cracked ice, dunes, and, for Phenomena, light in the shape of the
  physics (gas falling into a black hole, the granules and spots of a star,
  the first light of the universe, an aurora).
- Every planet can be seen to turn. The ground under the Phenomena
  instruments was rings that ran along the turning, so they seemed to stand
  still.
- A page draws its planet itself, so there is less to download.
- **No long panels on Advanced.** The controls of 37 instruments are regrouped, two to eight to a panel, in the order the sound is made: what excites it, what rings, what damps it, where you listen. The Ribbon Piano's String / ribbon, which held thirteen, is now String, Cross-section, and Unison and bridge.
- **Global settings on a line of their own**, at the end of Advanced on every instrument: Output (Volume, Room, Venue), Keyboard (the computer keys' velocity, the MIDI keys' curve and Full range) and Tuning. Volume stays the first control on Minimal and Basic.
- **Every control's name fits on one line**, on every level and every size of screen. About 180 are shorter, and what a name said in brackets, or a physicist's word for it, is behind its ⓘ and in its tooltip.
- **Minimal and Basic put six controls to a row at most**, so none is squeezed on a tablet held sideways.
- **What an instrument is, in a line, opens How it works**, in place of standing under the name at the top of every page.

### Gong Keyboard 0.17.0
- The two limits on the computation (how many gongs get the full nonlinear treatment and how many pairs of modes each counts) are gone from the controls; they stay where they stood.

### Hydrogen Lamp 0.8.1
- The fine-structure constant comes with Basic.

### Tine Piano 0.18.1
- Minimal shows the tip's hardness, the pickup's gap and voicing, the amp's drive and the vibrato's depth. The vibrato's rate and the tine's loss come with Basic.

### Tonewheel Organ 0.17.0
- **Vibrato is a dropdown and the Leslie push buttons:** Off, V1 to V3 and C1 to C3 in one; Bypass, Slow, Fast and Stop in the other. The percussion’s four tabs stand beside them, each with its name. The generator's motor is a switch, with its speed beside it. The Leslie fast/slow button above the keys and Space work as before.
- **The Leslie's eight rotor controls are three:** Slow speed, Fast speed and Rotor inertia. The horn and the drum keep a real Leslie's proportions, in speed and in how long each takes to get there. Settings saved with the eight fall back to the defaults.

### Reed Piano 0.17.1
- The tremolo's rate comes with Basic; its depth stays in Minimal.

### Electric Grand 0.17.1
- Minimal shows the hammer's hardness and strike point, the bridge and the tremolo's depth. The three EQ sliders and the tremolo's rate come with Basic, and Unison mistuning with Advanced.

### Ribbon Piano 0.20.0
- Contact width (the hammer's) is gone: it moved the sound by 1 dB at the very most. The three presets that set it change by no more than that.

### Marimba and Xylophone 0.6.2
- How far a tube's mouth is off centre comes with Advanced.

## 2026-12-27 — no knobs above the keys; a new look: every instrument over a world of its own

### Forte 0.65.0
- **The bar above the keys has pedals alone:** the sliders, menus and other switches that some instruments had there
  are now with the rest of their controls, on Minimal, so the bar is alike on every page. What stays beside the
  pedal is an instrument’s own pedal or what stands in for one: Una corda, the Fortepiano’s Moderator, the Viola
  Organista’s dampers, the Tangent Clavier’s mute, and letting a pan, a drum or a kalimba ring.
- A lever’s ⓘ stays beside its name on a phone, not on a line under it.
- **A cleaner, stranger look, drawn from physics.** The views now stand on the dark of space, and under the controls turns a planet seen from orbit: a banded giant, copper land and green seas, a crust with light in its cracks, blue ice, dunes, or rings of light. Which one goes by what the instrument is made of. Turn every view off and the horizon rises to show the planet clearly. The controls and the keys are on dark glass over it.
- **Nothing on a page is there to be puzzled over.** The star field, the rivets and screws, the lamps, and the tick marks that marked no value are gone. The knobs, switches and sliders are drawn one way on every page. Nothing has moved, and everything works as it did.
- **Background motion**, in the CPU and latency menu: the planet turns slowly, fast, or not at all, on every page alike. It starts at Slow, or Off where your system asks for less motion.
- **One lettering on every device:** names in EB Garamond, and everything else in one font that has every Greek letter, arrow and sign the pages use. Its digits are all of one width, so a value never moves what is beside it, in the views too.
- **The front page, the credits and the not-found page** share the look, under a black hole drawn by following light round it.

### Singing Dunes 0.5.1
- **Push is with the other controls**, on Minimal, not above the keys; Sliding hiss is now one of Basic’s.

### Chladni Plate 0.6.1
- **Finger on a node is with the other controls**, on Minimal, not above the keys; Bow shift is now one of Basic’s.

### Pulsars 0.6.1
- **Dispersion measure is with the other controls**, on Minimal, not above the keys; Pulse-to-pulse jitter is now
  one of Basic’s.

### Ringing Planets 0.6.1
- **Planet is with the other controls**, on Minimal, not above the keys; Distance from the quake is now one of
  Basic’s, and Quake latitude is on Advanced.

### Birdsong 0.5.1
- **Syllable is with the other controls**, on Minimal, not above the keys; Mouth tuned to the note is now one of
  Basic’s.

### NMR Spin Echo 0.7.1
- **Echo train is with the other controls**, on Minimal, not above the keys; Pulse angle is now one of Basic’s.

### Singing Voice 0.6.1
- **Vowel is with the other controls**, on Minimal, not above the keys; Tract length is now one of Basic’s, and
  Breath off is on Advanced.

### Clavecin électrique 0.3.1
- **The globe is with the other controls**, on Minimal, not above the keys; Clapper’s radius is now one of Basic’s,
  and Silk thread is on Advanced.

### Steam Calliope 0.3.1
- **Pressure pedal is with the other controls**, on Minimal, not above the keys.

### Hurdy-Gurdy 0.6.1
- **Crank speed is with the other controls**, on Minimal, not above the keys; the five strings are levers that stand
  together beside it.

### Clavicylinder 0.8.1
- **Key pressure is with the other controls**, on Minimal, not above the keys; Where the glass touches the bar is
  now one of Basic’s, and Cords off the nodes is on Advanced.

### Tonewheel Organ 0.16.1
- Its console, the drawbars, the tabs and the Leslie’s switch, is drawn in the new look, where it was before.

### Ondes Martenot 0.5.1
- **Keyboard vibrato is with the other controls**, on Minimal, not above the keys; Souffle is now one of Basic’s.

### Telharmonium 0.6.1
- **Swell pedal is with the other controls**, on Minimal, not above the keys.

### Trautonium 0.8.1
- **Volume pedal is with the other controls**, on Minimal, not above the keys.

### Magnetic Resonator Piano 0.5.1
- **Drive is with the other controls**, on Minimal, not above the keys; Phase error is now one of Basic’s, and Gap
  to the string is on Advanced.

### Cellulophone 0.6.1
- **Key pushed back is with the other controls**, on Minimal, not above the keys; Damping arcs is now one of
  Basic’s.

### Clavichord 0.5.1
- **Bebung is with the other controls**, on Minimal, not above the keys.

### Marimba and Xylophone 0.6.1
- **Roll is with the other controls**, on Minimal, not above the keys; Strike point is now one of Basic’s, with Roll
  speed.

### Brass 0.5.1
- **Plunger mute is with the other controls**, on Minimal, not above the keys.

### Cimbalom 0.5.1
- **Tremolo is with the other controls**, on Minimal, not above the keys; Sympathetic strings is now one of Basic’s.

### Hydraulis 0.5.1
- **Pumping effort is with the other controls**, on Minimal, not above the keys; Water over the rim is now one of
  Basic’s.

### Musical Saw 0.5.1
- **Vibrato is with the other controls**, on Minimal, not above the keys; Where it is played is now one of Basic’s.

### Regal 0.4.1
- **Tremulant and Wind pressure are with the other controls**, on Minimal, not above the keys.

## 2026-12-26 — simpler 2d CFTs; the 2d CFTs' struck rings sound every line their presets name; Virasoro and extended primaries on the 2d CFTs; 2d CFTs: a warm strike's lines as loud as the energy it leaves; ABRACADABRA's resonant readout; ABRACADABRA's search shows what the halo predicts; the Singing Arc hisses at Ayrton's currents, and sounds by the heat its gas gets; Background vibrations in place of PI Requests; a songbird's mouth; the black holes' chirp merges as the published one does; the Viola Organista's keys press as the wheels ask; the Brass plays every note, soft or loud, on mouthpieces of their real size; A second state on the Breit-Wigner Keyboard; a press brings back a particle that has decayed; the Bubble Organ's nozzles bubble no faster than they can, and stay in tune; the steam calliope's jets keep their momentum, and its bells warm to the dew point; the carillon's bells are as large, as long-ringing and as heavily struck as real ones; the RF cavity: even cavities in mono, warm niobium, an energy-recovery linac; the Celesta's bars send off their high overtones; the Celesta rings for seconds, over boxes that swell at once; the Cellulophone's chords make sum and difference tones, and its damping arcs follow the patent's drawing; the Chladni Plate plays soft and loud, and its sand is thrown as hard as the plate shakes; The Cimbalom's strings from the player's seat; the Cimbalom's real strings, on a board that no longer thuds; the Clavecin électrique’s repeated notes speak, and its bells give way; the Clavichord's soundboard loses energy to its own sound; Brass strings on the Clavichord; the Clavichord under the finger: strokes, pressure, Bebung and release as measured on real ones; the Clavicylinder's keys play soft and loud; the Tangent Clavier's tone tabs wired as a D6's, and strings that lose what steel wire loses; Minimal, Basic and Advanced controls, and the volume among them; control themes; Cristal Baschet: stop the rod with the finger; the Cristal Baschet's whole resonator; CUORE's thermistor as measured, and its pulses without aliasing; the Timpani and Tabla's tension follows Hooke's law, and the air's share of each mode; the Singing Dunes sing on every key; eight presets to start with, and Where to start in every How it works; faults found while making the presets: notes out of tune, howls and holes; the Fortepiano’s string lengths, glued soundboard and dampers; one look for the front page; a simpler front page; Future directions; the Gamelan's tubes, bars and great gong; The Glass Armonica's bowls on their spindle; the Glass Armonica's sound costs its bowls energy, and its harmonics go out at their own strength; gongs and tam-tams that ring as long as real ones; the Electric Grand's strings ring on, and its pickups are mono; the Free-Reed Organ's sound leaves by the reed's cell; the Harpsichord plucks where, and as hard as, measured harpsichords do; settings that do nothing are hidden; the Hurdy-Gurdy's strings at their real weight, and its tirant the right way round; the Huygens Keyboard's released chords let the next one lock; Hydraulis: three more ancient tunings; the hydraulis's pumpers keep up, and its open pipes sound from both ends; the hydrogen lamp's electrons fill every level, and its lines are as wide as they should be; the most interesting first; the ion chain whole in mono; the Kalimba's tines measured against real ones; view keys in the colours of their lines; the presets at the left, and the organ's scanner; room for long names; main controls on every instrument page; marimba and xylophone bars as long and as tuned as real ones, over tubes that fill as fast; MIDI in the keys' place, presets in two menus, and tidier strips; One magnet for the whole keyboard on NMR Spin Echo; the NMR's Receiver view draws the couplings' beat, and its echo trains keep their sign; the string keyboards lose Highest partial; views that are pictures, with the numbers behind their ⓘ; the Ondes Martenot’s nasillard, palme and ribbon; global settings under All controls; sixteen more pages open on the controls that change the sound most; pages open on the controls that change the sound most; Tonewheel Organ: the key click goes through the preamp; the Tonewheel Organ's vibrato, Leslie and contacts from the service manual and measurements; a view of what the Sticky-Pad Piano's pickup hears; the Sticky-Pad Piano's reeds against a recorded Pianet T; one piano string falls in two stages; the Ribbon Piano's bass strings ring on; the Pipe Organ's pipes, jets and tremulant; the Ringing Planets' fast spins, Mars's molten layer and the Moon's level; Ringing Planets' quake moves off the equator; Project 8’s electrons cool as they do in a real trap; pulsars with beams as narrow as measured; The Pyrophone's cold and hot gas; the Pyrophone's flames keep their strength as they move; the quantum keyboard's echoes under dephasing; A detector on the wall of the quantum box; Reduce Motion; the Reed Piano’s own circuit, and a harder hammer; the regal's open ends reflect as Levine and Schwinger's pipe; the magnetic resonator's coil can't outrun its amplifier; The Storage Ring's bunch from the side; the Storage Ring's kick comes back weaker each time, as a radiating beam's does; Hand damping on the Musical Saw; the musical saw speaks sooner, bows louder and slides while it rings; the Collider Showers' crystals bend at their real pitches, and no two electrons are quite alike; the Spring Keyboard's mallet fits its springs, and its thin wires lose heat; the Spring Keyboard's oil bath is a hand on the spring; a star can be let go of; the Star Keyboard's modes ring as long as Kepler's; Combinations stashed; Morph stashed; one look for every page; the plugins and the Forte app are stashed; Songs set aside; Page checks that wait for the page; a steel pan struck as softly, ringing as briefly and tied as firmly as measured ones; Sustain in place of Pedal held down; the Telharmonium's notes begin and end without a click, and its bare receiver rings; TESS's hiss is what the satellite measured; the Tine Piano's strike, bells and fork, against a recorded Mark I; Tours that open in words; the Trautonium's finger slides evenly along its wire; what the gap between bar and tube does on the vibraphone and the marimba; tubular bells that ring and balance as recorded ones do; the Early Universe's light fades without a gap, and its wells leave a hum; the vibraphone's tubes, cords and air; A shallower tremolo on the Vibraphone; views that say as much as you want, up to what a physicist needs; Views that show what sounds; Views that stay put; Singing Voice: four singers; the Singing Voice's tract loses sound all along, and its larynx tube rings; whistlers through the ionosphere, tweeks that fade as they bounce; the Wind Harp plays on as the wind changes

### Forte 0.64.0
- **Future directions** in About Forte lists the four modes set aside from the 2d CFTs.
- With the system's Reduce Motion on, a view redraws at once when it changes size. It stood stretched for up
  to a quarter of a second, with the rings to drag in the wrong place.
- The page checks look for those rings once every view has been drawn at its new size, so a busy machine
  no longer fails a page for “the ring … is outside it”.
- **The rhythm box is set aside**: its rhythms from Rock to Samba, Synchro, Fill in, and the bass and chords that
  followed your left hand. About Forte lists it under Future directions.
- **Minimal, Basic and Advanced** choose how many controls every instrument page shows, with one switch
  at the right of the presets (on a phone held upright, over the controls). Minimal, as pages open, is about one
  row, Basic about two, and Advanced every control. The browser remembers your choice for every
  instrument, and dragging the handle above the presets up or down goes through all three.
- **Volume is with the controls**, always the first of them.
- **The arrow at the end of that strip hides the controls**, as the views' and the keys' do.
- **Each instrument's controls are made of what it is made of.** Pages come in six looks, all
  dark: walnut, brass and ivory; copper and cast iron; a black electric panel; a laboratory rack; pale
  ink on dark paper; and lines of light on a dark sky. The look comes with the instrument, so there is
  nothing to choose, and every control is where it was and works as it did.
- Menus, windows and the instrument list take the page's look too.
- While a tour plays, its button can be read with the pointer on it.
- The pictures a shared link shows are made again, in the new looks.
- **The presets open on eight picks**, under Start here: eight different ideas, in the order to
  try them. The other headings are each a press away, with every preset they had.
- **How it works opens on Where to start** on every instrument: the same eight presets, with what to
  hear in each. The physics is all there, folded under its headings.
- **The front page is a piano's name board:** black lacquer, gilt lettering and a strip of red felt, with
  the moulded switches and the lamps of the instrument pages. Every card is the same lacquer, with a lamp in
  its instrument's colour, and nothing has moved. The strings behind the name run from copper to steel.
- About Forte, the credits, the page for an address that isn't there and the picture a shared link shows
  have the same look.
- **What only Forte has comes first:** the front page and every page's menu run Phenomena, Devices,
  Experimental, Electric, Traditional.
- **Small cards**, four abreast (two on a phone): a name, a line or two and Listen. A press anywhere
  else opens the instrument, whose page has How it works, the plugin and the version.
- Credits and GitHub are buttons in the footer, off the top of the page.
- The second row of filters is gone. The search knows its words: strings, air, circuits, space and
  particles find what sounds in an instrument.
- **About Forte lists its future directions**: the features set aside for now (Combinations, the plugins
  and the app, Morph), each of which could come back, and where to say you would like one.
- A test tries every hidden setting on every instrument, and none changes a note.
- **A new order within every category**, on the front page and in every page's menu: the most striking or
  best known come first. Phenomena opens with the Black-Hole Keyboard, 2d CFTs, the Quantum Keyboard and the
  Gong Keyboard; Devices with the RF Cavity Bells, the Storage Ring, the Ion Chain and NMR Spin Echo.
- **The keys under the views show the colours of their lines** on the wooden pages. They had taken the theme’s: on the Pipe
  Organ, Marimba, Clavichord, Cimbalom, Hydraulis, Regal, Free-Reed Organ and Harpsichord a key named the wrong line or none.
- **The presets are at the left of the controls' bar**, on every instrument, always in sight.
- **A long value goes under its control's name** where the two don't fit on a line. Side by side, they squeezed
  names such as Bow shift along the edge and Heat from the manifold to a word a line. The main sliders line up.
- **Pages open on their main controls.** An instrument page shows what a player works by hand on the
  real instrument (the Tonewheel Organ's drawbars, percussion, vibrato and Leslie, the Harpsichord's
  stops) and the few settings that are its own physics. This replaces the switch each group had.
- **One of each:** the Volume and the computer keys' Velocity are each in one place.
- **One pedal button.** Hold Sustain as before, or tap it to keep it down until the next tap. Latch
  is gone.
- **No Start audio button.** The first key starts the sound, as it always could. The button shows
  only when a MIDI keyboard is plugged in and the browser still waits for a click.
- **MIDI takes the keys' place** at a switch above them, MIDI | Keys, on every instrument once MIDI is on
  (press Enable MIDI once, and from then on every page has it). The drawer at the side is gone, so
  the views keep the window's whole width, and the main controls stay in sight as a controller moves
  them. A real keyboard still shows on the small one in the middle of the strip.
- **What each finger does**, in one list there: Strike, Glide, Slide, Press and Lift, each with what it
  moves, how far it is now, and the switch that turns it off. It was in three places before. What the
  faders and the pad move is beside it, on the Seaboard RISE's drawing while one is plugged in.
  An iPhone or iPad, whose browsers have no MIDI, has none of this, and its keys play as before: lower
  on a key is louder, and a finger sliding along a held key presses it.
- **The strip above the keys is in three parts:** what you play with at the left, the small keyboard in
  the middle, the key size and the switch at the right.
- **Every hide button is at the right-hand end** of its strip, the keyboard's too.
- **CPU and latency are one button** at the top, which opens the Quality choices. It replaces the
  separate Quality menu.
- **The presets are in two menus**, side by side: the first chooses a kind (Start here, the headings the
  presets were under, your own) and opens its presets in the second, so neither is long. On a phone held
  upright they stay one menu, whose headings fold.
- **Every view is a picture.** The views that were only a table or a list of numbers (mode tables,
  a key's string or bell) have left the views' bar on 42 instruments. Each is behind the ⓘ of the picture it
  describes, under what the picture shows, and so are the numbers that stood under a picture. The
  window stays open and the numbers stay live while you play.
- **The Global settings drawer is gone.** Room and venue, Velocity and Tuning are
  the last groups under All controls, in the same order on every instrument, and the Presets menu is
  on the controls' bar, in sight as a page opens. The views and the controls have the drawer's room.
- With the system's Reduce Motion on, a change of the page's layout happens at once. Showing the
  controls again after hiding them left their panel with no height until the next frame.
- **The Combinations page is off the site for now**, off the front page and out of every page's menu,
  so that Forte is about its instruments one at a time. It is kept, and comes back if people miss it;
  combinations saved in a browser stay there.
- **Morph is stashed**, until people ask for it back: the slider from one preset to another is gone from
  All controls. A Roland FC-300's EXP 2 pedal is the mod wheel again, so it moves whatever the wheel
  moves on that instrument (the spin on the Black Hole, the radius on the 2d CFTs), and the FC-300's panel
  says which.
- **Perform is set aside**: every page has the one look, with no Discover | Perform switch. About Forte
  lists it under Future directions.
- **The website alone, for now.** The plugins and the Forte app are set aside: the front page's All
  Plugins and each instrument's Plugin button are gone, and *How it works* speaks only of the page.
  Nothing on the pages plays differently. The last ones, Forte 0.63.0's, stay on GitHub, and the
  code stays in the repository, so they can come back.
- **♪ Songs is set aside**: Forte's six songs, opening a MIDI file and playing a part of one along with it. Each
  instrument's Tour and the front page's Listen buttons still play it to you. About Forte lists Songs under
  Future directions.
- The page checks press an ⓘ only once the views have taken their sizes, so a busy machine no longer
  fails a page now and then for "the ⓘ of a view moves the page".
- **A preset can press Sustain down**: the ones meant to be played with the pedal down press it when you
  choose them, and it lets go when you tap it or choose another preset.
- **Minimal, Basic and Advanced for the views**, a switch of their own at the right of the views' bar (on a phone
  held upright, under the views). Minimal is the pictures alone. Basic, as pages open, adds a few plain words, with no
  symbols or units. Advanced names every axis with its unit and numbers, adds scale bars, a key to a map's colours
  and the values at the pointer, and puts small tools under each picture, which never change the sound. The browser
  remembers your choice for every instrument.
- **The Spectrum and the Spectrogram** follow it on every page, with a logarithmic or linear frequency, decibels or
  linear level, the span of time, the range of level, and Hold.
- **Words on the pictures stay inside them and off each other**, on a phone too, and a small screen scrolls the
  views before it squeezes them.
- Spectrum has its ⓘ on every page: thirty-two had none.
- A spectrum can draw a response behind the live sound (CUORE is the first to).
- On phones and narrow windows a view no longer stays taller after its heading wrapped for a moment.

### Black-Hole Keyboard 0.15.0
- **The chirp climbs through the merger as the discovery's did.** It used to leap from the last stable
  orbit most of the way up to the note in under a cycle, and sit there for four before the ring began.
  Now the frequency climbs faster and faster through the plunge, over some nine cycles of the note, and levels
  off only as the hole starts to ring. The wave swells to its loudest just before that and is
  falling when the ring takes over. Its frequency stays within 13 % and its strength within 1 dB of the
  relativity waveform published with GW150914, over the last sixteen cycles. Every preset with the
  inspiral on changes; their loudness stays within about 1.5 dB.
- **Mass ratio, Viewing inclination, Ringdown start and Overtone strength say what you hear.** The
  overtones soften the start of a note at most spins, and harden it only close to the limit, where
  their hint said that leaving them out was the softer.
- Two presets have truer names: *GW190814: … two seconds of chirp* (it said three octaves) and *From
  the peak (t₀ = 0): overtones up, a knock before the ring* (it said a hard knock).
- The spectrogram's caption and the tour no longer say that spinning a hole up raises its lines: each
  key's hole grows heavier to keep its note. The tour says which part of the chirp is the inspiral
  and which the merger.
- The page's notes compare the merger's mode levels with a second set of simulations, and name the
  weak tones and the late tail that are left out.
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Modes in this note* is now behind the ⓘ of *Gravitational waves of the last note*. The numbers of
  *The black hole* are behind its ⓘ.
- *Overtone strength*, which shapes only a note’s first cycle, is on Advanced.
- The Tour's first step is in words alone; its formula is in How it works.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose milliseconds or GM/c³, kilometres or M, hertz or Mω, and the strain in decibels.

### 2d CFTs 0.15.0
- **Two modes instead of six**: Ring sizes and Primaries. Arpeggio, Fusion, Canon and Mirror are set
  aside, with their settings and their presets, and may come back.
- **The two pickups are always each other's mirror image**, the same distance from the strike point on
  either side, reading mirrored operators. One slider, Pickups, sets how far apart they are, one menu
  what they read. Duplicate and Independent are gone, and the presets that used them now use a
  mirrored pair. A struck ring that isn't turning sounds the same in both ears; turn it (Rotation) and
  the ears come apart.
- The Family menu no longer starts with the three “All c” lists, which held every theory a second time.
  Theory space still shows all of them, and a tap still plays one.
- **The energy density's and Λ's presets sound their 6th harmonic**, which was silent: at the default
  ±15° the pickups sat on that line's node. They are at the strike point now, in eight presets, three of
  them among the eight to start with (Energy density on the vacuum, and Generic c = 1000 just under and
  just over Hawking–Page). They are brighter for it, and Λ at c = 1 has the loudest line its name gives.
  The two ears heard the same in all eight, so no width is lost.
- The hints say how a warm ring's lines grow (what it gives back counts with what it takes), that at ±15°
  the energy density's 6th line is on a node, and where the Radius and Rotation change nothing: on a
  cold ring struck by T + T̄, and, for Rotation, by any operator.
- The tour calls the pickups' menus by their names, and the Lines view says how loud an operator's line is.
- How it works says what a warm strike would leave in the ring, net, and how far its lines are from that.
- **Primaries is now two modes.** Virasoro primaries puts the primaries of the conformal symmetry
  alone on the keys: finitely many on a minimal model, no end of them from c = 1 up, where the 48
  lightest play. Extended primaries puts those of the theory's whole chiral algebra there, which are
  fewer, and finitely many in every rational theory. The Potts model has eight keys in one and four
  in the other; on the A series the two are the same.
- **The tetrahedral, octahedral and icosahedral theories have finite keyboards** as Extended
  primaries: 13, 25 and 36 keys.
- **New keys** as Virasoro primaries: the circle's currents ∂X+∂̄X at every radius, the primaries
  above its vertex operators and the orbifold's twist fields, and those past c = 1.
- Two more presets: the Potts model's four keys under W₃, and the tetrahedral theory's thirteen.
- An operator struck into a warm ring sounds each line as loud as the energy a weak kick leaves there, what
  the ring takes less what it gives back, in place of the two added together. Warm rings change by 2 to 4 dB:
  the energy density's note is softer, and the Ising σ's and a hot rotor's higher lines come forward. Cold rings,
  and the black hole's threshold, sound as before.
- On a turning ring the pickups hear T and T̄ by their own weights, as the ring's mean answer does.
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the axes in ratios or hertz, decibels or linear, the span of time and energy, and the momentum or winding states alone.

### Quantum Keyboard 0.14.0
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Mean level* and *Level spread* hide in the harmonic well, where neither changes the sound.
- Its page opens on its main controls.
- The page opens on *Pure dephasing*, which wears away a note’s revivals, and not on *Coherent restrike*, which works only
  within a few milliseconds of one. The restrike is on Advanced.
- **What dephasing takes first, said as it is.** The finest echoes go first and the half revival outlasts the full one, because it comes sooner; the attack stays nearly as loud but loses its top. The hint, the tour, the notes and the preset *Slow revival, dephased: the half outlasts the rest* had it otherwise.
- **The Bromine preset revives when bromine does:** its note comes back after 27 swings of the molecule, as measured (a revival time of 16 ps, a swing of 300 fs), where it took 36. It is a little brighter.
- **The Tremolo organ swells nearly seven times a second**, as an organ's tremolo does and as its name said. It beat 13 times a second, because the note is as loud at the half revival as at the full one.
- The hint for Revival time says that the note comes back whole every half of it, the one for Lift that a release only sets how fast the atom is ionised, and the captions of Return probability and Spectrum when each harmonic returns.
- **Return probability draws its peaks at their full height.** They fell between the samples: the default note’s full revival was drawn at 0.76, not 1, and its quarter at 0.38, not ½.
- **Detector** gains *One wall*: the packet's push on one wall of the square well. The other three
  hear only the box's odd harmonics and fall silent at a quarter revival; the wall is hit by the
  packet's copies in turn there, so the note comes back an octave up. A new preset plays it.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose seconds or revival times, eight bounces of the packet, its wave’s real part, and a logarithmic return.

### Gong Keyboard 0.16.0
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **A gong loses far less of its motion as sound.** Its radiation came out up to twenty times
  too strong: a constant was four times too large, one face was counted where a hanging gong has two, and
  a free rim, which gives off little, was taken for a held one. The overtones and the crash now ring
  up to twice as long: at C2 the middle ones for 14 seconds, where it was 7. The low hum hardly changes.
- **The tam-tams ring as long as a measured one:** 22, 14, 9 and 7 seconds at 250, 500, 1000 and
  2000 Hz at C2, where it was 3 to 2. A real tam-tam loses 60 dB in 14, 18, 11 and 7 seconds.
  They are louder too, by 4 to 8 dB at a medium stroke.
- **The Soft gong vibraphone has aluminium’s own losses** in place of ones turned down to make up for
  the radiation, and rings for 20 seconds at C4, where it was 8.
- The preset “A metre-wide tam-tam, struck on its centre” is “A very thin tam-tam, struck on its
  centre”: it was 34 cm wide at the lowest key.
- When more gongs ring than may crash at once, the one cut off keeps its pitch. It could jump by over
  a semitone.
- From about E♭5 up a thin gong keeps its finer time step until its crash is over. Going back to the
  coarser one in the middle could hand it energy.
- The hints for Thickness, Mallet mass and Radiation loss, the tour and the spectrogram’s caption say
  what the gong does.
- *Strike angle* hides for a blow at the very centre.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Gong surface*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the shading, how fast the swing is shown, and the spans of time and level.

### Huygens Keyboard 0.14.0
- The demos are played again with the pitch hold's fix.
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **A slow Key attack starts in tune.** With Pitch hold on, a long attack made every note begin up
  to 85 cents sharp and slide down; the default attack began about 10 cents sharp.
- **A chord let go no longer pulls the next one out of tune.** With a long Key release the old chord kept kicking the new one for seconds, up to 28 ¢ flat. A key let go now moves its lamp to a second return shared only with the others let go: the old chord fades still locked, and the new one locks as it would alone. “Slow lamps”, “String ensemble” and the dark pad gain most.
- **“Badly tuned, rescued by coupling” rescues every major and minor triad in root position.** At 25 ¢ and 6 % coupling, 19 of the 48 in the middle two octaves locked wrongly or not at all, the tour's last chord among them, its third a quarter-tone wide. It is now 15 ¢ and 8 %, and “Badly tuned, uncoupled” has the same 15 ¢.
- **“Drifting resistors, held together” holds together:** 6 ¢ of drift at 8 % coupling, locked about 97 % of the time. At 12 ¢ and 5 % it was little more than half. The uncoupled one drifts by 6 ¢ too.
- **The circuit is the right way round.** A cathode resistor shared by the lamps, as the page had it, lowers the voltage across the others when one flashes, and nothing locks. The kick needs an amplifier after it, and How it works says so. The coupling sounds as it did.
- Hints say what coupling the mistuning and the drift need, that a low supply locks chords more strongly, and what a slow lift does. Two demos are rendered again.
- Its page opens on its main controls.
- *What the chord is actually playing* is now behind the ⓘ of *Lamp firings*.
- *Supply voltage*, which hardly changes a held note, is on Advanced.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose an octave, thirds or the fifth, and how close to look.
- Lamp firings: each note's lock with the lowest one (5:4, 3:2) is written at the end of its row.

### Early Universe 0.9.0
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *The universe* is now behind the ⓘ of *The waves*.
- The page opens on *Listen to* and not on *Neutrino species*.
- **Letting go, the note fades without a gap.** It dropped out altogether once every release time, on every
  harmonic together, because the light's direction was left out: when what arrives averages to nothing, it
  still comes hotter from one side than from the other. Now it is 4 dB down after half the
  release time, 11 after one and 15 after two.
- **Inside the plasma, gravity's wells leave a hum.** Once the light goes free its waves run out, and the
  temperature stays where the wells hold it. A held note settles about 8 dB down, low and dark, where it
  fell by 30 dB, and ends when it did, three times as long after recombination as it took to reach it. A
  released one is 20 dB down after one release time.
- **What dark matter and neutrinos do is told as it sounds:** much dark matter sinks the even harmonics and the
  tone turns hollow, little makes the first four louder, and more neutrinos give a slightly
  darker note. The hints, the tour and the README said otherwise.
- **The README and tour say what the tone is:** the waves' pattern in space, read through at the
  note's speed. Planck's peaks are nearly a harmonic series, each about a quarter of a step low.
- The hint for Lift says what it does: a fast one lets the light go up to four times sooner, a slow one up to four times later.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose multipole or wavenumber, and megaparsecs or degrees.
- The waves: ticks where Planck measured the first peaks of the microwave background.

### Hydrogen Lamp 0.8.0
- Basic has its next few controls, among them Density, which Minimal leaves out.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **A discharge now fills the s and d levels too,** as electrons do, by published collision
  strengths. It filled only the p levels, whose light mostly escapes as ultraviolet. Most of Hα now
  falls to 2p, which lives 1.6 ns, so the lines are three times as wide or more and waver faster.
  Slow motion now starts at 5 × 10⁷ (it was 3 × 10⁷) to steady them: Hα wavers about twice a second,
  where it was once, and a note takes about half a second to swell, where it took a tenth. Hα stands a
  little further out of the chord. The page plays it 1.5 dB louder, to make up for the slower start.
- **Hα stays clear in a dense plasma,** where the high lines smear: its width is now the computed one,
  a fifth of what it was. Even at 10¹⁸ ions per cm³ it holds a pitch.
- **Temperature no longer turns the lamp down.** At 5000 K it was 13 dB softer than at 20,000 K, and at
  1000 K silent. A cool lamp, and every window, now sound as loud as the rest.
- The time in the glow now widens the lines a little, as the notes said it did.
- *Breath* and *Lightning* are set again for the narrower Hα. *Lightning* is now “red Hα over a smear
  of high lines”.
- Corrected in the hints, captions and notes: the high lines light last because their levels live
  longest; the visible chord ends at about a major sixth; trapping the Lyman lines doesn't make the
  visible ones louder.
- Its page opens on its main controls.
- *Slow motion*, which trades a steady tone for a quick start, is among the controls the page opens on.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose wavelength, frequency or electronvolts, and the levels to scale.

### Singing Dunes 0.5.0
- Basic has its next few controls.
- Its controls and views are pale ink on dark paper.
- **Every key sings, however softly it is struck.** The softest key now runs its avalanche at 0.3 of the Avalanche speed, just past the speed at which the default sand starts to sing, and the hardest runs it at all of it, 14 dB louder. Below a velocity of about a half a key only muttered. From about 0.7 up, keys are within 1 dB of what they were. The threshold is still there: set the Avalanche speed under 0.2 m/s, or the sorting to 0.6 φ, and soft keys only hiss.
- **Sand that doesn't sing is quiet.** Out of step, the grains' pushes mostly cancel. A damp or badly sorted avalanche is now 23 dB under a song at the same speed, as Douady's team recorded it (24 dB in their laboratory, 20 to 34 dB on the dune), where it hummed 13 dB under. What is left is mostly the hiss. Medium and Low quality are as quiet as High.
- **Water silences the other theory too:** in the layer's theory a wet dune sang on as if dry.
- **Presets that do what they say:** “Damp sand shaker: only the rustle” (it was “Wet sand shaker”, and almost all rumble) rustles; “Al-Askharah, Oman: mixed sand, a smear of pitches” no longer settles on one clean note, except on the hardest keys; “Poorly sorted: it only hisses” never sings; and “Lean on the key: a hiss that breaks into song” has a coarser mix of sand, so that a soft key still only hisses.
- The Slip face's grains slide at the avalanche's own speed, as if the face were 6 m long; the caption said a hundred times slower. The tour, the hints and the README follow, and the demos are played again.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Sorting* hides in the layer theory, where it changes nothing.
- Its page opens on its main controls.
- *Key* is now behind the ⓘ of *Slip face*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Chladni Plate 0.6.0
- **Velocity plays soft and loud.** A harder key now draws the bow faster, 12 dB from a velocity of
  0.2 to 1, where it had only changed how soon the note spoke (under half a decibel). Soft notes speak as soon as
  loud ones: C4 takes about half a second at any velocity, where a soft one took nearly two. A note
  at the computer keys' velocity is as loud as before.
- **Aftertouch swells the note**, by up to 6 dB, by drawing the bow faster (it was half a decibel).
- **Bow force** is the multiple of the speaking threshold it says it is. A faster bow needs more
  force, and gets it. The ten figures keep the bow at every velocity; hard keys had lost the ring's.
- **The sand** is thrown as hard as the plate shakes. It had been counted 1.4 times too hard, and the
  bow's steady push on the plate had counted as shaking. The figure takes a little longer to draw
  itself, and the notes say how much faster than real sand it runs.
- The plate's readout gives the clamp's size in millimetres (it was 20 times too small), and the
  bow's force and speed as the key draws it.
- **Glass plate (Chladni’s)** has a firmer bow and speaks twice as soon. "Thin aluminium, quick bow"
  is now "Thin aluminium, firm bow", and "A long slow bow" is "A long, light bow", which they are.
- The tour's note over the threshold can be heard, its glass plates have time to speak, and A2's
  plate is 21 cm across. Hints for the bow, the rosin and the thickness are corrected.
- The demos are rendered again.
- Basic has its next few controls, among them Held by, which Minimal leaves out.
- Its controls and views are pale ink on dark paper.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Figures*. *Plate and bow* is now behind the ⓘ of *Plate*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the sand on or off, and ratios or hertz.

### Star Keyboard 0.11.0
- Basic has its next few controls, among them Rotation period, which Minimal leaves out.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The page opens on *Damping* and not on *Inclination*, which a hand can set in its view.
- *Let go*, on Advanced: what a note does when the key comes up. It rings on, as a star would and as before, or dies
  away in 1.5 s, which keeps a bass line clear.
- **The upper modes die as fast as real ones.** In the Sun and stars like it, a mode's linewidth
  hardly changes below the strongest modes and then climbs steeply. The page never sent a star's
  numbers with its note, so all its modes had one width and *Linewidth slope* did nothing. It works
  now, and follows one law fitted to Lund et al.'s 66 Kepler dwarfs: the Sun's modes at 1.3 times the
  middle of its comb are 4.4 times wider than there. A released star darkens as it fades, and its top
  flickers faster than its bottom.
- **A key finds its star already ringing.** Without a flare a key began from silence, 20 dB down on C2
  and still 9 dB down half a second later. It now starts at its steady level. The bigger the flare, the
  quieter the star it strikes, silent from × 1 up, so the default touch starts much as it did.
- **A fast-spinning star, struck, turns its struck spot in and out of view.** A flare now pushes the
  waves that run with the spin and against it equally, so each split mode swells and fades fully. Before,
  how far it did depended on where the flare struck.
- **Subgiants' gravity modes are spaced as measured** (Deheuvels et al. 2014): 129 s on C4, which was
  166 s. The Sun's modes are within 1.2 μHz of the measured ones, and red giants' dipoles sit just above
  halfway between the radial modes. The speed-up that puts the Sun on G6 is now 510,700.
- **Two presets renamed.** “Red giants with fast cores” is “Cores spun 30 times too fast”, which is
  what it plays. “Pad: narrow modes that fade in” is “Pad: narrow modes that beat twice a second”,
  since it now sounds at once.
- The hints for Speed-up K, Inclination, Linewidth slope, Flare kick and the core's spin say what they
  do.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the folding of the échelle diagram, linear power, and the star’s own µHz or what you hear.

### Pulsars 0.6.0
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Phase against frequency* are behind its ⓘ.
- **Fast pulsars have narrower beams, so the notes are brighter.** From C♯1 up the beam used to widen until
  it filled every magnetic field line it could, 103° across. Real millisecond pulsars’ beams are measured
  to be much narrower, so it now stops widening at 33 turns a second, at 67° at the default height. The
  middle and high notes have clearly more overtones.
- **PSR B1937+21 and PSR J0437−4715 have pulses as wide as the real ones’:** 8° and 9° of the turn, where they were 22°
  and 31°. They are much buzzier.
- Emission height now works on every key, up to about 430 km. It did next to nothing above middle C.
- A sightline that grazes the beam gives one broad pulse and a duller tone. The hint, the tour and a preset
  said the opposite; the preset is now “Grazing the cone: one broad pulse”.
- Pulse-to-pulse jitter shows the modulation index you hear, which stops at 1.28.
- The lighthouse gives the beam’s full width. It gave half of it.
- The presets that need a wide beam keep it. Just outside the beam is now its faint edge: over most of
  the keyboard it used to be the other pole’s beam. Broken radio is a little brighter.
- The hints for Magnetic inclination, Scattering, Bandwidth and Dedispersion say what you hear.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose decibels, and the pulse close up.
- Phase against frequency: the delay that dedispersion took out stays drawn, dashed.

### Ringing Planets 0.6.0
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Spectrum*. The numbers of *Inside* are behind its ⓘ.
- **A fast spin plays the right tones in the treble.** The spin's pattern was drawn straight across
  each block of 128 samples, though from C5 up a day of 2.4 hours turns it by a radian or more in
  one: at Spin 10 on C6 the outer two of ₀S₂'s five tones sounded 6 % from the note instead of 30 %.
  It is now worked out as often as it turns.
- **Mars is one of the models that best fit InSight's marsquakes** (Samuel et al. 2023): a liquid
  core of radius 1646 km under 147 km of molten rock, in place of a core of 1830 km. Its tones move
  by up to about a semitone against the note, and the table of modes gives them their right names
  (what it called ₃S₁₉ is ₀S₁₉).
- **The Moon and Mars are as loud as the Earth.** The Moon was 13 to 19 dB louder, as its dry rock
  rings on. The Moon's presets keep about their loudness.
- **“An explosion heard 90° away (odd degrees silent)” does silence them:** its planet stands still.
  At the Earth's own spin the nodes drift off the station and the odd tones were as loud as the note.
- The hints, the tour and the notes say what a deep quake does (overtones become a quarter of the
  sound; the crack stays), how far apart the spin splits ₀S₂ (a quarter of a semitone), and what the
  quake's latitude does to the note.
- The quake starts at 61° south, not 3° north, so a key rings mostly on its note, with softer tones
  a quarter and half a semitone either side. It was mostly two tones half a semitone off the note.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how far the bulge is drawn.

### Birdsong 0.5.0
- **The mouth tunes only as far as a songbird's can.** A mouth tuned to the note followed every key,
  down to A0. A cardinal's throat, measured under X-rays, reaches from about 1 to 9 kHz. On the keys
  below C6 the mouth now rests at 1 kHz and the harmonics near it come through. The default C5 has its
  second harmonic 6 dB below the fundamental, where it was 25, so the low whistles turn reedy. The
  top two octaves hardly change, and every key keeps its pitch and its level.
- The computer keys start at C5, two octaves higher than before, where songbirds sing. ← brings the
  low keys back.
- **Fast trills and sweeps speak on the lowest keys,** where they were faint.
- **A note bent a long way keeps its level.** C5 bent up two octaves grew 14 dB louder; now 3 or 4.
- **Turbulence sounds the same at every sample rate.** At 96 kHz it jittered the note about three
  quarters as much as at 48 kHz, and at 192 kHz half as much. Nothing changes at 48 kHz.
- The Vocal tract view says when the mouth is off the note, and the Spectrum marks where it is.
- The hints, captions, tour and README are put right. A canary takes a mini-breath between
  syllables up to about 30 a second, and pulses one breath when it trills faster. A saddle-node note starts as a rough
  buzz that slides up into its pitch, not as separate clicks, and starts at zero frequency only below
  a tension of about 0.1. A Tension sweep of ±50 % spans about 8 semitones, and ±90 % about an octave.
- “A low hoot, breathed slowly in” has a wider mouth than a songbird's, held at 300 Hz, so it still
  hoots. “Slow breath, saddle-node: clicks become a note” is now “Slow breath, saddle-node: a low buzz
  climbs into the note”, and “Zebra finch, mouth tuned: the buzz whistles” is “Zebra finch, mouth
  tuned: the top two octaves whistle”.
- Basic has its next few controls.
- Its controls and views are pale ink on dark paper.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Syllable rate*, *Sound in each syllable* and *Tension sweep* show only for the syllables they shape. On Whistle, which
  the page opens on, none of them did anything.
- Its page opens on its main controls.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear frequency axis.

### Wind Harp 0.11.0
- Basic has its next few controls.
- Its controls and views are pale ink on dark paper.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Gust time scale* shows once the wind gusts.
- The second view’s title is shorter, so its ⓘ stays beside it.
- Its page opens on its main controls.
- *The string* is now behind the ⓘ of *Lock-in map*.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how fast and how large the swing is shown.
- **Wind changes the notes instead of silencing them.** Each key now has up to five strings of different thicknesses,
  as old Aeolian harps had, each cut to sound the note in a slightly different wind: where one lets go another takes
  over. A held C5 in a wind rising from 3.6 to 8 m/s climbs to its next harmonics and stays loud for 99 % of
  the way (39 % with one string). It falls quiet only near 3.3 and 4.6 m/s, where even five strings don't reach the next harmonic.
  Aftertouch, the mod wheel and gusts carry notes up and down in the same way.
- **Kircher's tuning has no silent keys.** Every key sounds the harmonic of the unison nearest its own note. More than half
  of them made hardly a sound.
- **Velocity plays loud and soft.** A soft touch opens the shutter over less of the strings and sounds about 8 dB quieter
  than a hard one. Before, it changed only how the note began.
- **The strings are thinner**, by 6 % at C5 and 21 % at A0: vortices are now shed as often as Norberg measured, where the model
  ran up to 30 % fast in the bass. Low notes speak sooner (A0 in 3.5 s, it was 5).
- The highest harmonic a string kept was pushed twice as hard as it should be, which was heard in Kircher's tuning. It no longer is.
- Ten held keys cost as much as before in the default wind, and about twice as much in a strong one. The Quality setting
  gives five, four or three strings to a key.
- Eleven presets are set again for the new strings, so that all their keys sound; “Wind up to 5.2 m/s: the middle keys
  hop a fourth” is now “Wind up to 5.1 m/s: every key hops a fourth”. The Lock-in map shows every string of the key and names the notes of its harmonics. The hints, tour,
  README and demos say and play what it does now.

### Bubble Organ 0.12.0
- **A nozzle bubbles no faster than its bubbles can get clear of it:** in water 18 a second at A3, 28 at
  C5 and 39 at C6, and in glycerol one or two at the top. Low keys went up to 40 a second, or 120 with
  aftertouch, their bubbles overlapping as they rose. In the torrent, the rain, the fizz, the air stone
  and the diver's breath the low keys are now separate bubbles, 2 to 4 dB quieter.
- **A fast key release no longer adds a wrong note.** The bubble it lets go is the nozzle's own size, so
  in tune, and the faster the lift, the louder. It was 1 to 8 semitones high.
- **Keep in tune follows the vapour switch.** Keys already played stayed 20 ¢ flat when Vapour in the
  bubbles was switched on, and 78 ¢ under a quarter of an atmosphere.
- **The tour has heat the right way round:** it is the big bubbles that ring adiabatically, and the
  small ones that leak heat to the water.
- Five presets have new names, since not every key reaches the rate they gave: Torrent, Rain on a pond,
  Fizz, Woodblock pulse, and “Dead even, as fast as each nozzle can: 18 to 40 a second”.
- Hints corrected: how much the surface's echo thins the bass, what vapour does at a quarter of an
  atmosphere, what velocity does, and SF₆. The README says how fast a nozzle can bubble, what a lift
  does, and how far real bubbles would pull each other flat, which is left out.
- Basic has its next few controls.
- Its controls and views are pale ink on dark paper.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Latest bubble* are behind its ⓘ.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the first cycles, and the tail ten times larger.

### Whistlers 0.8.0
- Basic has its next few controls.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear frequency axis.
- The field line: drag the plasmasphere's edge.
- **The whistle takes in the ionosphere at both ends of the field line**, which was left out: 98 ms at
  5 kHz, as published. It delays the low frequencies most, so the notes from C6 to F7 slide down a third
  to two fifths more slowly, and with Real travel time on they arrive about a quarter later. Low notes hardly change.
- **The crack's tweeks fade as fast as they should.** They lost too little on their way between the
  ground and the ionosphere, so the pings of far strokes rang on some 9 dB too loud. Near strokes
  sound as they did, and the presets of far tweeks are 1 to 6 dB quieter.
- **Every key is in tune in thin plasma.** With Plasma density near its lowest, the eight keys just below
  the plasmapause (A6 to E7 by default) sounded up to six semitones flat, and three of them up to two
  semitones flat at ×0.05. Zaps and the presets that count echoes by hops were out there.
- F♯7 is now just outside the plasmasphere, so it is quick like the keys below it. The top six keys, G7
  to C8, are inside it, long and slow.
- With Real travel time off, The field line no longer flashes lightning as the whistle arrives: it says
  how long ago the stroke was.
- The tour's scale now does cross the plasmapause, and hints and notes that were wrong are put right:
  the plasma inside it is about forty times thicker (not a hundred), the hints for Echoes and Real
  travel time say how long to hold a key, and the nose whistler is dated to 1956. The demos are played again.

### Breit-Wigner Keyboard 0.5.0
- **Heavier state ψ(2S)**, off at first: a strike also makes the note's heavier state, as
  charmonium's ψ(2S) is to the J/ψ (Particle Data Group's masses and widths): a second tone 301
  cents up, 5 dB softer, dying about three times as fast. A new preset plays the J/ψ with it.
- **Press works on a held key however late it comes.** A firm press keeps making the key’s state, but
  once the note had died away it did nothing: on A4 a ρ meson could not be held by a press after a
  twentieth of a second, nor the default φ after two. Now the press makes the state again from
  nothing, as a beam would, at the same level and pitch.
- **|ψ|² in Lines and Decay law is how much of the state is left,** not the chance that it is still
  there: it starts at the velocity squared, and a press can take it past 1. The captions, the tour
  and the README say so, and that the chance falls by the same law.
- The Width hint says that wide notes are much quieter too, and gives the lifetime for a width in
  hertz (1/2πΓ). The Velocity hint says what it does to the sound.
- README: a ρ lives for less than one turn but takes twelve to fall 60 dB, and the key-up channel
  opens at once, so a very wide one ends a low note as sharply as it began.
- Basic has its next few controls, among them Key-up channel and Press production, which Minimal leaves out.
- Its controls are lines of light on a dark sky.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose logarithmic heights, a wider look at the line, and how fast the phase turns.
- Lines and Decay law: the scale grows when a state holds more than one strike's worth. Two
  strikes in step reach 1.96 and a full press 9, and both were cut off at 1.

### Spring Keyboard 0.12.0
- Basic has its next few controls.
- Its controls and views are pale ink on dark paper.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- **The top octaves speak.** The mallet stayed on the bead as long on a spring of 1 mg as on one of 30 g,
  so soft presets faded away up the keyboard. The contact is now shorter on smaller springs, by half an
  octave an octave (a moderate choice: Hertz's law allows from none to a whole one). Spring harp and the
  singing bell were 36 dB quieter on C7 than on C4, and are now 4 dB quieter. At the defaults the
  treble is brighter, 3 dB louder on C6 and 7 dB on C7, and the bass a little darker.
- **Bent wire loses heat** (Zener's thermoelastic loss): flowing from the squeezed side to the stretched
  one, it takes more from the thin wires of the treble. The other losses are lower to make up for it, so
  the default rings as long as before, but the longest presets ring less: on C4 the harp dies away in
  7 s, not 11.
- **The Slinky is even** across the keyboard: its bass was 6 to 13 dB quieter than its treble.
- Hints say what the knobs do: a Slinky's first whistles last tens of ms, not hundreds; twice the wire
  sounds like a coil 0.7 times as wide; a spring driven along its axis keeps its note, and its chirps stop
  lower; the mallet's contact is the one on C4. How it works says why the coil's sway is left out.
- *Oil bath* is gone: it damped every mode alike, just as *Hand on the spring* does. The two presets that used it sound as
  before, with the hand at 32 % and 16 %. The XY pad’s X now moves the mounts’ loss.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the range of level, the first echoes, and how slowly a round trip runs.

### RF Cavity Bells 0.8.0
- **A cavity with an even number of cells keeps its note on a mono speaker.** The two probes had it
  opposite ways round, so it cancelled: “Four cells at 4.5 K” lost 40 dB in mono. “Paired bells” is
  now heard from its far cell, so it beats on any speaker.
- **Warm niobium loses more.** The model held the superconducting gap constant up to 9.25 K; it
  closes there. C4 now rings 0.4 s at 6 K (was 0.6), 0.2 s at 7 K (was 0.5) and 0.01 s at 9 K (was
  0.35), and rings as before up to 4.5 K. The two warm presets keep their sound at the temperature
  that gives it, and their names say so: “Damp drum: niobium at 5.8 K” (was 7) and “Niobium at
  6.3 K: a wooden bar” (was 9).
- **The beam stays inside the irises.** Beam offset goes to 39 % of a cell’s radius, TESLA’s 35 mm;
  it went to 60 %, through the metal. Four presets that asked for more are at 39 %.
- **The energy-recovery linac recovers its energy.** Bunch spacing now goes down to half a period and
  moves in halves: at a half, every second bunch takes back what the last one left and the note gains
  nothing. The preset does that; its train used to build the note up.
- The cavity’s picture is in step: the field makes half a turn while the bunch crosses a cell, each
  cell lights as the bunch passes, and the irises and the beam’s path are to scale.
- Corrected in the hints, tour and notes: a hard strike starts in tune and then sags; a slower
  particle rings three neighbours of the note, not all nine modes.
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Modes* is now behind the ⓘ of *The passband*.
- The page opens on *Particle speed* and not on *Beam offset*, which the mod wheel moves.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the frequency as a ratio, as heard or as real megahertz.

### Storage Ring 0.9.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Beam size* hides on the Difference pickup.
- The first view’s button says *Phase space*, not a note’s name.
- Its page opens on its main controls.
- *The ring* is now behind the ⓘ of *Phase space of C4*.
- **A new view, The bunch from the side**: the particles by when they arrive and how high they are,
  coloured by their energy. The kick lifts them all together, then the bunch bends into a snake, as
  many up as down, and the beat fades; one synchrotron period on it straightens and the beat is
  back. Nothing was lost: its head and tail were out of step. Drag its ring to kick the next bunch.
- The Phase space view draws 800 particles instead of 360, so its middle is steadier.
- **Radiation wears the returns down.** The oscillation came back at full strength every synchrotron
  period for ever. In a ring that damps, the particles forget the energies they were kicked with, and
  each return is weaker. The radiation damping time now decides how many you hear, and goes up to
  1,000 s for returns that last. Echoes, Eighth notes, the LHC and the mandolin are set to
  go on as they did.
- **The sidebands swing with the vibrato**, by about 5 Hz each way at the default, the most between the returns: a bunch that arrives late
  is also off in energy, and the chromaticity turns that into a change of tune. The octupoles' slide eases as the
  oscillation dies away.
- **Two pickups in place of two buttons.** The left and right channels are now two pickups a quarter of a
  betatron oscillation apart, so the sidebands no longer vanish when the two are added on a mono speaker.
  The pickups are tubes cut diagonally, which is what they always sounded like: a small button
  would hear the oscillation twice as strongly.
- **The sidebands are twice as strong at the default** (Beam size 16 %, it was 8 %), so Kick, Tune and
  Chromaticity are easier to hear there. Notes are as loud as before.
- The spectrum marks the lowest sideband, at the tune times the note. The phase-space view tracks its
  particles, and its caption says that it turns with the tune.
- “Turn by turn, left and right: a wide octave” is now “Tune ½, left and right: an octave apart”: the left ear has the
  octave below and the right the key's own note. “A small button” is now “A small plate”.
- The hints of the tune, the chromaticity, the beam size and the damping say what each does.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a hundred turns or two seconds.

### Ion Chain 0.5.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **The beam follows a buckled chain.** At a weak Radial pull the chain leaves its axis, and the
  laser, still aimed at the axis, missed the ions, so the keys were nearly silent. It now aims at
  the chain, and the page draws it there.
- **The breathing mode is there in mono.** The two electrodes hear √3 and every second mode above it
  in opposite phase, so on a phone or any mono speaker they cancelled: “Two ions: 1 and √3” was a
  pure tone, the major chord lost its lowest note, and moving the beam did almost nothing. What the
  electrodes hear oppositely is now a quarter of a cycle apart in the two channels instead of half.
  In mono it is 3 dB down against the note, and the Spectrum and Spectrogram, which draw the sound in
  mono, show it at that. In stereo every partial is as loud as before and the note
  stays in the middle; only in lopsided zigzags with the electrodes off the axis do the two channels
  draw a little closer.
- **No false low tone in the two gongs of twenty ions.** A round crystal turns freely, which has no
  pitch, but it sounded as a tone more than three octaves under the note. The Zigzag gong had one too.
- **The crystal view shows the note dying away.** The ions’ smear was blown up again as fast as it
  shrank, so a fading note looked as strong as a new one. Chosen while a note still rang, a preset
  could also show another arrangement of its ions than the one that sounds.
- “Two ions, ω_x = 6⁄5 ω_z” is not a minor chord: its name now says what it is, a fifth with a minor
  third on top. “A hungry amplifier: the note is eaten first” has its electrodes farther out, so that
  the note does go first.
- **The ring that turns the pulse stays in the crystal's picture** when the picture is narrow and tall, as with
  every view open on a computer. It could stand past the picture's edge, out of reach.
- The hints for the beam, the pulse and the electrodes, the tour’s zigzag step and the README say what
  the chain does. A held note fades sooner with the electrodes far away, not later.
- The demos are played again.
- Its page opens on its main controls.
- *Trap* is now behind the ⓘ of *Crystal*.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the frequency as a ratio, as heard or as in the trap.
- The crystal: the ions move as the last kick set them going, slowed down, so you see the push
  travel along the chain. They were drawn only as smears as wide as their motion.

### NMR Spin Echo 0.7.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- **The key sets**, on Basic: **the magnet**, as before, so that a molecule is the same
  chord on every key; or **the receiver**, as in a real laboratory, where every key shares one
  **Magnet** of 20 to 1000 MHz. The lines then stand the same number of hertz above every note: a
  wide chord in the bass, a tight cluster in the treble.
- Two new presets: *One 60 MHz magnet: the keys tune the receiver* and *One 400 MHz magnet: ethanol
  spread wide*.
- **The Receiver view draws what you hear.** It left out the beat of the couplings, so with *Perfect
  shim* it showed a note ringing steadily while the sound throbbed almost to nothing seven times a
  second. Now it throbs with it. The Spins view still shows the field's spread alone, and its caption
  says so.
- **The echo train has Meiboom and Gill's phase**, as it claimed: every echo keeps the note's sign,
  where they used to alternate. You hear it only when the pulses come many times a second: the partials
  of the buzz they make of a note have moved by half the pulse rate.
- Echoes weaken by T₂ alone only in water. In a molecule with couplings each echo has its own colour,
  because a π pulse does not undo them, and the Echo train hint, the Tour and How it works now say so. The
  Tour's echo train plays water.
- The Echo time hint says what each setting sounds like, and How it works lists radiation damping among
  what is left out.
- *Key* is now behind the ⓘ of *NMR spectrum*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the rotating or the laboratory frame, ppm or hertz, and the tallest line alone.

### Collider Showers 0.8.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Modes* is now behind the ⓘ of *The shower*.
- **Bending is in tune with a real crystal's.** Off the axis, the bending tones were too high: by 58,
  145 and 258 cents for the first three in CMS's crystal, and by 7½ semitones in a stubby one. They now
  shear and turn as a real bar's do, within 15 cents of a crystal solved in full three dimensions. In
  stubby crystals they are also a little softer.
- **Every electron is a little different.** The page played the average shower each time. Real ones
  vary, and now these do, by the spreads published by Grindhammer and Peters: the note and its loudness
  stay (within about half a decibel), its overtones move by a few decibels, more when you play softly.
  Photons and pile-up vary the same way.
- **TeV electrons** now sounds hollow, as its name says: its sensor sat where the third harmonic is
  nearly silent. It is about 3 dB quieter.
- Two presets were named for the wrong pitches. “Tuned bar: bends at the note, 1 : 2.76” is now “Stubby
  bar: bends a fifth below the note”, and it does; “Sub-octave bar” now bends an octave below. “Woody
  knock” follows the stubby bar.
- The hints say what Particle energy and Crystal depth do to the loudness; the notes give the crystal's
  own pitch as 7 kHz (it said 8) and how small the sound is: a twentieth of a proton's radius.
- The demos are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose radiation lengths or centimetres, GeV or shares, and the shading.
- The shower: the piezo is drawn where it sits, with each mode's strain there, and can be dragged.

### ABRACADABRA 0.10.0
- A Readout menu offers the resonant circuit of the original proposal beside the broadband one: tuned to
  each key's axion, it lifts one at the CAST limit from 65 dB under the noise to 2 dB over it. Notes speak
  slowly and ring on after the key, for 0.7 s at A4, over the circuit's own thermal hum. Circuit Q, shown
  with it, sets how long and how sharply. Broadband stays the default.
- The search view draws the circuit's hum and the line the axion makes through it.
- Two presets: "Resonant readout: the CAST limit's axion heard" and "Tuned circuits: notes that ring on".
- **The curve in “The search” is what its bars average to.** It left out how each four-second spectrum
  spreads a wave over the bins beside its own, so bars stood below the axion's frequency where the curve had
  nothing, and on low keys under a cold halo it had no line at all. After a key comes up it stays at the
  level the key was played.
- The readout no longer overstates how far the axion stands above the noise: it counted noise that
  neighboring bins share as separate, and gave 1.4 times too many σ.
- **The tour's “The halo's fingerprint” plays a high A**, where the stream does show as the second line
  it promises. On the A it played, the two lines were closer than the view can tell apart.
- **The coherence time is right:** 1.3 s at A4, where the readout said 0.98, and 20 s at A0.
- The hints say that a hotter halo is also sharper (a quarter tone at 2000 km/s, over a semitone at 3000),
  and that a stream beats faster the further its speed is from the halo's own.
- “Where it sits”, its caption and the tour give the whole range ABRACADABRA-10 cm searched, 0.31 to 8.3 neV.
- README: the pickup's coupling worked out from the toroid's size is a tenth below the experiment's own
  figure, not a fifth.
- **Background vibrations** takes the place of PI Requests: the pulse-tube cooler that keeps the magnet cold, with a
  switch of its own and its rate in Hz. The hand clap over it is gone.
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose flux noise or the signal over it, and mass or frequency.

### Project 8 0.8.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The page opens on *Trap depth*, which sets how deep a note’s vibrato is, and not on *Trap length*, which hardly changes a
  held note. The length is on Advanced.
- **Notes ring about twice as long.** In the bottle, radiation also lowers the hill of field that an
  electron climbs, so its swing widens more slowly than the engine had it. With no gas an electron now
  leaves after 11 seconds on average, where it was 5.6. A chord still climbs in tune with itself.
- **The vibrato slows as the electron cools.** The notes said that it deepens.
- **The trap is as long as Phase II’s:** 20 cm by default, where it was 10, so the bounce is 61 MHz, and
  the vibrato of the plain presets half as fast (1 Hz at A4) and as deep. Phase II’s traps bounced at 46 to
  60 MHz. The four presets that live on their bounce keep 10 cm.
- **The waveguide carries nothing below its 17.5 GHz cutoff.** A 300 keV electron at 0.959 T is silent
  there for its first 0.2 seconds, and at 0.75 T for 4, until it has cooled. The page says so. No preset
  does this. Above the cutoff the note now fades as the electron’s speed, so by less: 4 dB less over the
  whole of a 300 keV note, 0.3 dB less over a krypton one.
- “Riser: a chord that climbs for six seconds” has a stronger magnet (1 T, was 0.75), so that it still does
  most of its climb in six.
- The hints, the tour, the captions and the notes say what the instrument does: the bounce is divided
  down with the pitch while the cooling, the collisions and the escape keep their real time; a krypton
  note climbs 18 cents in its first second; a collision’s step in pitch is too small to hear; faster
  electrons are brighter in the antenna ring, and no louder; a longer trap has a slower vibrato of the
  same depth.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the endpoint close up, logarithmic counts and the span of time.

### CUORE 0.8.0
- **Background vibrations** takes the place of PI Requests: the cryostat's pulse-tube cooler and the sea its crystals
  hear, each with a switch of its own, so they can sound together. The tarantella over the sea and the hand clap over
  the cooler are gone.
- Basic has its next few controls, among them Teflon holders, which Minimal leaves out.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- **The thermistor is the one CUORE measured.** Its resistance now follows the collaboration's 2022
  fits, the voltage across it included, and comes within 15 % of the two resistances they give (it was
  40 to 80 times too low there). So warming the heat sink darkens the note and leaves it as loud up to
  about 15 mK, where CUORE took its first data; before, it was 25 dB down by 14. The mod wheel now
  warms it to 20 mK, where the note does fade.
- **Short pulses no longer alias.** The sound is the thermistor's voltage averaged about each sample,
  and the steps after a pulse are finer in a small crystal. What was off the harmonics was as loud as
  they were in *Milan's first crystal*, *Thin reed* and *The real heater*; now it is 25 dB or more under
  them, and the two crystals and the heater's buzz have a clear pitch.
- **High keys sound at any energy.** An offset follows the pulses' average, as CUORE's front end adds
  one, so pulses that pile up no longer push the top octaves off the digitiser's scale into silence.
  At ordinary energies the thump that began and ended the top octaves' notes, 10 to 17 dB over the
  note at C7 and C8, is gone.
- **The vowel presets are set again** for the new thermistor (colder, a stronger bias, wires up to
  10 nF) and sound as they did, within 2 dB in level from A2 to A5.
- *50 MeV in a small, warm crystal* takes the place of the muon: in CUORE's own crystal so big a pulse
  hardly saturates the thermistor. *Long wires* are dark, not soft in attack. The two *8 mK* presets
  are at 7.5 mK. The real heater fires every 570 s, as CUORE's does (300 s was CUORE-0's).
- The hints, tour, captions and notes are corrected: at the defaults the harmonics only fall, 6 dB by
  520 Hz, and the formant belongs to the cold crystals on long wires.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Heater period at A4*, which changes the sound more than any other, is among the controls the page opens on.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose microvolts or keV, and the first rise.
- Spectrum: the bolometer's response is drawn behind the sound, and stays put as the notes move.

### TESS 0.7.0
- Basic has its next few controls.
- Its controls are a dark enamelled laboratory panel with lit readouts.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls, and the star's mass, the star's radius and the planet's radius
  are named for what they are, now that they stand side by side.
- The page opens on *Orbit at A4*, which sets how round or thin a note is, and not on the star’s *Temperature*,
  which nobody can hear. The temperature is on Advanced.
- **Bright stars hiss less.** The noise that is left on the brightest stars is now 23 ppm in an hour, as
  measured in orbit, and not the 60 ppm TESS was designed to stay under. π Mensae c, TESS's first planet,
  comes out of the hiss: its dips were 3 dB under it on A4 and are now 3 dB over it. HD 110067's six planets
  gain 2 dB on theirs, and the default star less than 1. Faint stars sound as they did.
- The lowest notes of planets with long years (TOI-2180 b, the Earth) have 12 dB less sound between their
  harmonics.
- The notes and hints are right about what you hear: a red dwarf's planet is louder and buzzier (not rounder), a
  grazing path takes the low harmonics away more than the high ones, an orange dwarf's rim is the darkest (not a
  red one's), and on the brightest stars a harder key is little more than louder. The hint for Orbit at A4 says what
  it does to the sound.
- Two presets have truer names: “HD 209458 b: the first seen crossing another star” (Venus was seen crossing
  the Sun in 1639) and “WD 1856+534 b: a giant half hides a white dwarf”.
- The light curve's card says how often a sector would catch the transit of a planet whose year is longer than
  the 27 days TESS watches.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose hours or phase, and the points on or off.
- The light curve: one whole year of the planet is drawn to scale under its dip.

### Viola Organista 0.15.0
- **The hand follows the wheels.** A key now presses harder on a faster wheel and nearer the bridge, and lighter on a slow
  wheel or far from the bridge, as a string player does. Raise *Wheel speed* or the mod wheel and a held chord swells
  cleanly from a whisper to full treadle (12 dB from the usual speed to the fastest), and notes started at any speed speak:
  at 5 cm/s 74 of the 78 keys settle into a true note where none did, at 1 m/s 77 where 10 did. *Key pressure* is now
  relative to that touch. The default sound is unchanged.
- **Bow position** likewise: near the bridge 68 of 78 keys speak where 17 did, at sul tasto all 78 where 6 did. The presets
  *Sul tasto*, *Wheels a third along* and *Wheels creeping* now sound as their names say.
- **Bridge mobility** makes the instrument louder, as its hint said: twice the mobility is about 6 dB more. The presets
  that use it are set again to suit: *Lively soundboard* and *A booming board* are louder, *Muted* and *All strings free*
  quieter.
- **Aftertouch** adds up to 40 % to the pressure, not 150 %, so a full press no longer breaks the note into a crunch.
- **Rosin lag** ends at 50 µs, past which fewer notes speak cleanly, and it shortens on a faster wheel, which keeps the top
  octave singing there.
- The Schelleng diagram draws the hand's force at each place of the wheel, and says that its two lines are Schelleng's
  estimate. The hints and *How it works* say what the instrument does, and what it leaves out: a real bridge would rock.
- *Soundboard loss factor* no longer clicks when moved under a held note.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *This string* is now behind the ⓘ of *String on the wheel*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the string true to scale, β or centimetres, and milliseconds or periods.

### Glass Armonica 0.14.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **A new view, The bowls on their spindle**: the whole instrument as its player sees it, every bowl
  inside the next bigger one, turning, in the colours Franklin gave the brims. A bowl lights while it
  sounds, also after the finger has gone. Press a brim to play it.
  The page opens on it and the Bowl; the Spectrum is a tap away, under Views.
- **A bowl loses the energy it sends out as sound.** Its higher families radiate best, so they now
  die away much sooner: the (3,0) of C6 rings for 0.4 s where it rang for 1.8 s, and the upper bowls'
  chirp at the start of a note is shorter. High notes speak sooner (A6 in 0.36 s at mid velocity; it was 0.5 s),
  and the treble squeals less when pressed hard. Up to C5 the notes themselves ring nearly as long as before.
- **The harmonics of the finger's stick and slip are heard at the strength their own frequencies
  radiate.** They went out as weakly as the note itself. G3's second to fifth harmonics are now
  9, 3, 26 and 11 dB stronger and G5's 2, 2, 17 and 7 dB, so the bass is brighter. The loudness is as it was.
- **The mod wheel no longer silences the bass.** It stops at 0.8 rev/s, where every bowl speaks. At
  1 rev/s, where it stopped, the bowls from F3 to C4 stayed silent.
- Badly blown bowls, Slowly turning, Uneven tavern glasses and Fast bowls, uneven glass had bowls
  that stayed silent under a gentle touch; now every bowl speaks. Chalk on wet fingers no longer squeals on F3.
- “A finger circling a wine glass: it throbs” is now “Wine glasses spun quickly: a light vibrato”.
  The throb of a wine glass comes from the finger carrying the pattern round a glass that stands
  still, which isn't what this preset does.
- The hints say what a run shows: a strike sets how soon a note speaks, hardly how loud it holds; rubbed
  lower down, a note is a little darker and slower to speak, as loud. The tour's hard press now
  squeals, on F3.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Bowl*. *Bowl and finger* is now behind the ⓘ of *Under the
  finger*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose hertz or the distance from the middle, and a longer window.
- With the longer window, the view of the pair of tones hears 2.7 s of sound, enough to part them.

### Pyrophone 0.14.0
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- Each tube now holds cold air below its flames (293 K) and hot gas above them (425 K), as a
  standing tube does, where it had one temperature throughout. The twelfth, missing before,
  becomes the strongest overtone, 16 dB below the note, and the octave falls from −17 to
  −23 dB: a rounder, hollower tone.
- Tubes come out nearer the length of the one Kastner measured, and the warm-up ΔT goes to 100 K,
  since only the gas above the flames warms.
- The tuning follows a tube that settles on another cycle than the note's own, so more settings
  of flame position, lag and bore sing in tune than before.
- "Period doubling at ⅝" is now "Flame just past the middle: octave plus subharmonic", where the
  two gases keep the low octave. The other presets are set again for the new tubes.
- **One flame, wherever it sits.** The flame power is now measured against the threshold with the
  flames a third of the way up, so moving them no longer turns them up or down. Raised from there
  the note fades and stops before the middle of the tube, as Kastner found in the 1870s; before, it
  grew 13 dB louder on the way. The bifurcation diagram shows it: the keys stay where they are and
  the threshold slides past them.
- **Kastner's other finding comes out too:** flames that are joined at a third of the way up fall
  silent, and the same flames joined at a quarter go on singing. Set the key-up power to 80 % and
  let a key go with the flame at each place.
- Every preset is set again for the new unit and sounds as it did. **Rijke's glass tube** now does go on
  after you let go: it used to die away in a second or two.
- The hints of Velocity, Flame position, Flame lag and Bore say what each does to the sound, and
  How it works says which of its claims belong to a tube as hot below the flame as above it: a real
  tube is cold below, and would have the third harmonic this one lacks.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear gain.

### Singing Arc 0.12.0
- **The arc hisses where Hertha Ayrton's did:** from 14 A at 1 mm and 18 A at 3 mm, where it was 4
  and 7 A. A hissing arc burns at a lower voltage that no longer falls with the current, as she
  measured, so it cannot sing: a held note dies as the hiss begins.
- **The sound is the heat the gas gets**, not all the arc's power. Most of that goes into the ends of
  the carbons, by Ayrton's measurements. Notes are edgier: at C4 the second and third harmonics are 6
  dB stronger beside the first. The page turns the arc up to stay as loud as it was.
- **The gap now sets the loudness,** as William Duddell heard: 0.5 mm whispers, 25 dB under 8 mm.
- **The preset “Duddell’s singing arc” has the values he printed**, with the column's time constant
  and the re-strike voltage set to his measurements. It comes near his pitches, his condenser's
  current and the resistance that stopped his note.
- **Presets that sang and hissed at once can’t any more.** “Eight amperes: a louder arc, a second to
  wake” takes the starting pick’s place, and “Twenty amperes: it hisses, and no key sings” follows it.
  The buzzing organ and the street of arc lamps no longer hiss, and the talking arc hisses at 20 A.
  Several presets stand nearer or farther, to stay about as loud as they were.
- The mod wheel takes the current to 8 A, where a new note still speaks within about a second. It
  went to 20 A, where none does.
- Hints, captions, tour and README corrected to match.
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Circuit* are behind its ⓘ.
- The page opens on *Re-strike voltage*, from a clear note to a buzz, and not on *Hissing*, which does nothing at the current
  the page opens at. Hissing is on Advanced.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the whole plane or the loop.

### Singing Voice 0.6.0
- The demos are sung again with the formant tuning's fix.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **The default “ah” sings F♯5 to A5 in tune.** With Formant tuning on, a vowel whose first
  resonance ended up just under the note could pull it up to three semitones flat, or sound two
  pitches at once. The jaw now opens far enough to put the resonance clearly above the note, as
  sopranos do, or stays closed where opening would only bring it closer.
- **High notes on “ee” no longer go faint**, most of all on a short vocal tract (about 20 dB above
  A5). When opening the jaw is not enough, the singer shortens the tract a little, and the page’s
  drawing and its readout show the length being sung.
- Its page opens on its main controls.
- *Singer* is now behind the ⓘ of *Vocal folds*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose hertz or bark, and the range of level.
- Singer, on Basic: one singer on every key, as before, or by key a bass, a tenor, an alto and a
  soprano, each with a throat of their own, so a chord sounds like a choir's. A preset, Four-part choir,
  opens with them.
- **The vowels are more even.** The tract's walls soak up sound in every section, where before all
  the loss was at its two ends. The first formants had been as narrow as 15 to 19 Hz on oo and ee, and
  are now about as wide as those measured in men, 45 ± 5 Hz (Hanna, Smith and Wolfe 2016). Low notes
  on oo are about 5 dB louder, and speak when soft; ee is quieter below C5, by about 5 dB.
- **The singer's formant is a peak near 3 kHz.** The larynx tube now has a throat wide enough to ring
  against, and the ventricles' pocket at its foot. Narrowing it lifts 2.4 to 3.4 kHz and lowers what
  lies above, which it used to lift too. It starts at 0.6 cm², about as measured in a man (Story 2008), and
  the vowels' shapes are fitted again.
- **Notes start nearer their pitch.** The singer guesses the folds' tension for the key and the
  breath, where a loud low note used to start up to a third sharp and slide down for a tenth of a second.
- **Vibrato keeps its depth on low notes**: at C2, ±30 cents set was ±23 sung, and is now ±29.
- **High notes need less breath**: a C6 takes 33 cm of water, where it took 66.
- A whisper's vowel stays still, and a breathy voice sings softly down to C2.
- The folds' view draws 30 points of each cycle. The hints for the breath, the folds' thickness and
  gap, the larynx tube and the walls say what each does to this voice.
- Several presets' breath and larynx tube are set for the new voice, and the demos are sung again.

### Clavecin électrique 0.3.0
- **A repeated key sounds every time.** A key pressed again while its clapper still swung on from the
  last time was often silent for as long as it was held. Now every press speaks, and the first stroke
  comes sooner: 60 to 95 ms after the key at the defaults, where it was about 150.
- **Quick playing no longer runs the charge down.** Each key let go takes about a tenth of the
  charge, far more than the strokes do, and the globe was turned too slowly to make it up. It now
  gives 1.5 µA at the defaults (it gave 0.3); turned slower, it still tires.
- **A bell gives way under its clapper.** Each blow is now worked out for its own bell, which takes
  only the energy the clapper brings: before, the small bells rang with more than that. The top notes
  are quieter for it, by about 4 dB at c³ and 12 at c⁴, and duller; the lowest are 3 dB louder. The smaller bells hang smaller clappers
  (*Clapper’s radius* is the one at c²), and *Bounce* is only what the metals themselves lose, 0.9 at
  the defaults.
- *Where the clapper strikes* says what it does now: higher on the bowl, the strokes come quicker and
  a little softer, then glassier.
- The presets are set again to suit. Two have new names, since the old ones were no longer true:
  “Struck high on the bowl: quicker, glassier strokes” (it was “Struck near the crown”) and “Nearly
  sixty strokes a second: the tremolo growls” (it was 67).
- The demos are played again.
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- The hint of the bells’ loss no longer compares it with the Carillon’s, which has its own.
- Its page opens on its main controls.
- The numbers of *Pair* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Steam Calliope 0.3.0
- **The whistles answer the steam's pressure twice as much.** A jet carries its momentum to the
  bell's lip, and a choked slit's steam leaves denser as the pressure rises. That was left out, so
  the jet at the lip sped up 1.27 times from 40 to 100 psi, where it should be 1.60. From 15 to
  100 psi a note now grows 11 dB louder and rises 56 to 97 cents over the compass (it was 6 dB and
  31 to 55). At 40 psi pitch and level are where they were.
- **On too little steam they only hiss**, below about 12 psi (it was 8). A bell set lower over its
  cup speaks on less, and on 100 psi such a bell jumps to its twelfth from about c¹ down.
- **A cold bell climbs to pitch more slowly:** 168 cents flat after 2 seconds, where it was 110, and
  close to its note after about ten. Its wall warms to 82 °C, where steam stops condensing on it,
  and not to 100. *Heat from the manifold* now counts to 82 °C, and its default is 97 %, which keeps
  a resting bell as near its pitch as before.
- **Presets on low steam or with their valves part open are voiced again** so that each speaks. The
  1859 calliope at 10 psi now plays chords, which only hissed before. *Thick bells from cold* takes
  half a minute to come to pitch, and its name says so.
- The hints, the tour and the whistle's caption give the new numbers, and say what a bell holds: a
  mix of steam and air, about half steam once it is hot.
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Whistle* are behind its ⓘ.
- *Heat from the manifold*, which hardly changes a held note, is on Advanced.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose psi or kilopascals, and the span of time.

### Hurdy-Gurdy 0.6.0
- Basic has its next few controls, among them the crank’s and the chien’s settings, which Minimal leaves out.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **The melody carries over the drones.** The two chanterelles had half the weight of a real
  vielle's (0.70 mm gut; players use 0.90 to 1.00), so the tune sat about 4 dB under the drones. At
  0.95 mm it stands level with them. The mouche goes the other way, to plain gut of 1.25 mm. Every
  tangent and peg is tuned again.
- **The tirant is told the right way round.** Tightening it takes hold away from the chien and makes
  it buzz sooner; the page had said the reverse. The control is now *Chien’s hold*, in
  newtons as before, and the presets, tour and captions follow: sec is a slack tirant, gras a tight one.
- **A weak hold buzzes instead of falling silent.** Under about 1 N, or at five times the wheel
  pressure, the wheel's drag floated the chien off the board and the trompette vanished.
- **A hard key buzzes from rest too.** Its jerk of the wrist came before the wheel was turning and
  was lost. It now waits until the wheel is up to speed.
- **The two chanterelles beat, or fall into step.** At their real weight they pull each other into
  step when tuned within about 2 cents, so they now start 3 cents apart (it was 1.5), where they beat.
- **B4 leaps out less.** The soundboard's second mode sat on that note and made it 10 dB louder than
  the one below. It now lies between B4 and C5, which share it at about 5 dB.
- Hints that weren't true are put right: a faster crank is louder but the tune no brighter, the wheel
  nearer the bridge is louder rather than brighter, and a heavier chien buzzes duller.
- Presets: *Bagpipe manner*, the two that move the wheel, *Heavy chien* and *Rock solo* are named for
  what they do; the drum roll rolls, and *Cotton on the strings* damps them as cotton does.
- Its page opens on its main controls.
- *Strings* is now behind the ⓘ of *Wheel and strings*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Cristal Baschet 0.6.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Letting go, on Advanced: lift the finger and the rod rings on, as before, or stop it on the
  glass and the note ends in a fifth of a second or so, which keeps a tune clear. The preset Quick
  notes uses it, in place of its lossy steel.
- **The rest of the resonator:** beside each stem stands its second steel shaft, with the steel block across their tops, as in the resonators measured by Couineaux, Ablitzer and Gautier, and the glass rod is clamped by its end, not its middle. The second shaft bends just under the note's octave, so the 2nd harmonic is stronger: on the collector, by 6 dB at C2, 3 dB at E3 and 1 or 2 dB above. A real cristal's is stronger still.
- **Soft and strong strokes as measured:** a velocity of 0.3 strokes at 5 cm/s and 0.9 at 20 cm/s, 12 dB apart where they were 5 dB apart. A velocity of 0.6 is as it was.
- **Cones and a flame open behind:** below the pitch where a cone is small beside the wavelength, the air it pushes in front goes round to its back, so the lowest notes fade: C2 is 5 dB quieter, E2 2 dB, and from C3 up every note is as loud as before. With Full range the keys below C2 fade by 5 to 13 dB. The cones and the flame are larger, the big cone a metre across as in the published photograph.
- **Pressing harder flattens the note, and the page says so:** 40 cents at 30 times the threshold, nearly a semitone at 50, three semitones at the upper limit (about 120). It said the tone turned rough. The presets “Pressing too hard: the note sinks three semitones” and “Twice the limit: every note from C4 up drops a fifth” are renamed after what they do, and “Fast strokes: loud” no longer promises brightness.
- **The rod's place:** the default is 47 % of the way up, which keeps the bass even. Lower, notes are louder, and only the low ones speak more slowly. “Rods low on their stems” and “Split voices” have new settings.
- The Rod and stem view draws the second shaft and the block, and *Stick and slip* shades the stuck moments wide enough to see.
- The demos are played again.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **Every note is in tune with the rods low on their stems.** Below about 45 % of the way up, notes
  around C3 to A3 could sound up to an octave and a half from their key. Where two of a stem’s modes
  would argue over the finger, its rod now gets a heavier tuning weight or sits a little higher.
- The Rod’s place on the stem moves smoothly: it used to jump between sixteenths of the stem.
- Its page opens on its main controls.
- *Stem modes* is now behind the ⓘ of *Resonator*. *Rod and finger* is now behind the ⓘ of *Stick
  and slip*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Clavicylinder 0.8.0
- **A finger that feels the bar:** the key's velocity (or aftertouch, or Key pressure) now sets
  how loud the note is, over 20 dB from the softest key to the firmest, where it was about 2. The
  finger lets up as the bar comes to that loudness, as Chladni asked of his players (1821, §70–71). Soft
  notes are nearly pure, and firm ones have the edge of the cloth sticking and slipping.
- **A strut against the overtones:** Chladni's whalebone or thread from each bar's bent-up end to its
  cord is built in. It leaves the note alone and damps the higher tones, so the bass and tenor no longer
  start with a whistle three octaves up (a faint chirp is left on a firm key from C3 to E♭3).
- **A lighter key by default:** Key pressure is 0.8 N, was 1.2 (Chladni found that most people pressed
  too hard), the computer keys' velocity 0.7, was 0.5, and Ring after release 2.5 s, was 4.
  Presets keep their character at the lighter pressure.
- Three presets have truer names: "Chladni's clavicylinder" (the bars are those he built after the first
  instrument, of 1800, which he took apart), "Rubbed near the node: a bass slow to wake" and "Cords set
  inward: slow to wake, quick to stop" (neither whistles now).
- Hints corrected: a faster cylinder is louder but slower to speak, a thicker bar is quieter, and a bar on
  its bent end swings less than one on a post.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Bar*. *Bar, key and glass* is now behind the ⓘ of *Under the
  cloth*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how large the swing is drawn, and the span of time.

### Tine Piano 0.18.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Key details* is now behind the ⓘ of *Slow motion: tine, tone bar, pickup*.
- The page opens on *Tine loss*, how long a note rings, and not on *Speaker top end*, which hardly changes a held note.
- **The bass barks.** The hammers strike along the factory's striking line, 57 mm from the clamp at the lowest tine to 3 mm at the highest, not 8 mm from it on every key. A hard E2 now swings its tine 6 mm either way, not 1, and its harmonics stand 9 to 14 dB over its fundamental, as on a recorded 1977 Mark I. The hammers are lighter in the bass, the pickups stand further from the bass tines, and the hammer tips follow the factory's hardnesses, so high notes answer a hard blow better.
- **The bells are in the right place and die in time.** The bell sits at 7.3 times the note, not 8.25 (the recordings: 7.15–7.41), and in the bass it is gone in about half a second, not seven.
- **A short clank and thump in the attack:** the fork's second note is at 1.5 times the pitch, where the recordings have it, and no longer beats beside the note.
- A loud note falls a little faster at first: the air drags on a wide swing.
- **Hammer strike point** is now a multiple of the factory's line, and **Tine-to-pickup gap** is the gap at middle C. A tone bar slightly off tune costs little sustain, except on a heavy block (the preset Detuned tone bar).
- Every control has a hint that says what it does to the sound, and wrong ones are corrected: centring the tine leaves the *even* harmonics. The tone bars are steel, not brass, and the tour says rightly what they do: they hold the block still.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose one cycle or three.

### Tonewheel Organ 0.16.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **Vibrato scanner**, a new view: the delay line the vibrato runs down, how far along it V1, V2 and V3
  sweep, the scanner as it moves, and how many cents it bends the pitch. Tap V1, V2 or V3 to choose it.
- **The Leslie's switch is a half-moon with a lever**, and Slow, Stop and Fast are printed clear of it.
- Its page opens on its main controls.
- *What a key really plays* is now behind the ⓘ of *Tone generator — 91 wheels*.
- The preamp's own tone, 18 dB down by 5 kHz, is a filter now, as in the circuit, in place of a level for
  each wheel. Held notes sound as they did, to a wheel's faint overtones; the key click passes the filter, so it
  is softer and rounder. *Contact bounce* makes it rougher again.
- **The chorus shimmers without dropping out.** C1–C3 mixed the vibrato half and half with the dry
  sound, and high notes on C3 all but vanished seven times a second (up to 34 dB). The mix now comes
  from the B-3's own circuit, about three parts dry to one, and a note swells by 4½ to 6 dB.
- **V1, V2 and V3 sweep the taps a B-3's scanner is wired to**, close together at the ends of the line
  and farther apart in the middle, so V3's pitch leans further through the middle of each swing
  (±26 ¢) and rests at its ends. The Vibrato scanner view draws the nine taps.
- **The Leslie changes speed as fast as a real one.** The horn takes about a second to reach its new
  speed and the drum about five; they took over two and about fifteen.
- **Deep bass no longer wobbles in the Leslie.** The drum works from about 200 Hz up to the
  crossover, as in the real cabinet, and what is below stays steady. The horn's throb is smoother
  too: its deflector spreads the sound, so it is 5 dB quieter turned away, not 22.
- **Percussion stays out of the vibrato**, and its fast setting starts half as loud again as the slow
  one. Presets that turned the percussion up hold the same level as before.
- **A key's nine contacts close in a B-3's order**, the 1′ first and the 16′ last, and a soft press
  spreads them over 7 ms, a hard one over 1. A half-pressed key now sounds the highest drawbars, not a
  different few on each key.
- Every drawbar and switch says what it does to the sound when the pointer rests on it.
- The demos are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear frequency axis, and one period or three.

### Reed Piano 0.17.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Reed and modes* is now behind the ⓘ of *Slow motion: reed, hammer and pickup slot*.
- The page opens on *Reed height in the slot*, which makes most of the piano’s harmonics, and not on *Hammer felt hardness*,
  which hardly changes a note. The felt is on Advanced.
- **The bass growls and the top speaks up.** The pickup now feeds the resistance and capacitance drawn on the
  200A’s schematic, so the preamp hears how fast each reed moves through its slot, not where it is. The low notes lose
  most of their fundamental and keep their harmonics, and the keyboard is far more even: played alike through the
  speakers, C7 is 1 dB below A3, where it was 11.
- **A hard blow is twice as hard:** the hammer goes up to 4 m/s, where it stopped at 2. On recordings of a 200A nearly every
  note asked for more than the old hammer had. Loud notes bark much more, and a loud low note swells for a second or two as
  its harmonics die away, as the real one’s does. The computer keys start at half velocity.
- **The tremolo is the right way up.** Light on the photocell raises the preamp’s gain, so each throb jumps up and
  sinks back slowly, and turning the tremolo up no longer turns the piano down.
- *Preamp drive* is now **Amplifier drive**: on the schematic the power amplifier overloads long before the preamp does. It
  clips alike on both sides.
- *Feed resistor* is 0.32 MΩ by default. “Constant-charge pickup (22 MΩ feed)” takes the place of “Constant-voltage pickup
  (1 MΩ feed)”, which is now how the piano is; “Barking: tight gap, pushed amplifier” and “Octave fuzz: centred
  reeds, amplifier flat out” are renamed.
- The presets are set again to suit, about as loud beside the defaults as they were.
- The slot’s picture and the C(y) curve reach out to 4 mm, so the widest swings stay in sight.
- Hints, the captions, the tour and the README match, and the README cites the schematic and the recordings. *Hammer felt
  hardness* now says that you can hardly hear it.
- The demos are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly a cycle runs, and one period or three.

### Tangent Clavier 0.13.0
- **The four tone tabs do what a D6's do.** On its schematic their cells stand in a chain and a tab
  puts its own into it; here they were wired side by side, so that each tab added took sound away. The
  default, Medium and Treble, now has its peak at 1.6 kHz (it was near 800 Hz) and is brighter: C4's
  6th to 12th partials come up by 4 to 10 dB, and its first four drop by 4 to 9. With all four down the sound is full, with an edge, where it was
  dull, and Treble with Brilliant has a hole near 3.4 kHz.
- **Single tabs are narrower and quieter,** since what feeds them is 24 kΩ, not the 10 assumed: Soft
  alone is 13 dB under the default in the bass and 25 dB at the top. *Amplifier gain* goes up to 24 dB to
  make it up, and the presets have it set.
- **Tabs no longer click** when they move under held notes.
- **The twang lasts longer above the bass.** A string's upper partials now lose what the air and the steel take, as
  measured on an electric guitar's string: C4's partials at 4 kHz last 1.8 seconds, where they lasted 0.8. In the wound
  bass they die sooner: F1's at 1 kHz last 4.5 seconds, not 8.7. *Treble loss* is a multiple of that, × 1 for clean steel.
- The keys keep their loudness within 2.5 dB: those round middle C are a little softer, C3 and the top two octaves a
  little louder.
- *Finger bass* uses the Soft tab alone, and *Hollow: pickups out of phase, warm tabs* Soft and Medium. *All
  four tabs down: full and level* is now *All four tabs down: full, with an edge*.
- The hints for the tabs, *Frame knock*, *Treble loss* and *Amplifier gain* and the tour's first step say what is
  so now, and the demos are played again.
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Slow motion*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose partials by number or frequency, and the range of level.
- Pickup comb: what the tone tabs let through of each partial.

### Ondes Martenot 0.5.0
- Basic has its next few controls, among them the four loudspeakers’ levels, which Minimal leaves out.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Oscillators and key* is now behind the ⓘ of *Beat*.
- **On the ribbon, a key slid to is as loud as you strike it.** It kept the first key’s loudness
  whatever you played. Now the note swells or fades to the new key’s velocity while it slides, in the
  pressing time.
- **The nasillard is nasal.** Its fundamental was its strongest harmonic. A real one’s is faint: at A♯4
  it is now 4 dB under the next two, and at A2 7 dB under the third. Low notes through it are thinner
  and quieter, by 4 dB at A2, and high ones up to 3 dB louder.
- **The palme’s back strings are tuned like its front ones,** twelve pairs from A3 to G♯4, as on the
  real one. They were an octave higher. A3 to G♯4 ring 4 dB louder in it, so A4 no longer jumps out.
- *Palme strings’ ring* starts at 3 s instead of 5, nearer a sonagram of a real one.
- **The tam-tam is driven at its centre,** where the real coil is glued, not a third of the way out.
  Notes through it are more even: the largest jump between neighbours falls from 39 dB to 28, and at C5
  the tam-tam no longer drowns the rest. Its halo has fewer lines.
- *Pressing the key* goes up to 3 s, for long swells.
- The Beat view draws the onde and the nasillard as they are heard in a mix. The Diffuseurs view
  lights the palme’s strings for notes above them too, and marks every line that rings more clearly.
- The oscillators run near 80 kHz, not 100, by a published study of an ondes of 1937. The hints, the
  tour and the notes say so, and tell what the real springs, sliders and tam-tam are like. The demos
  are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how many beats show.

### Telharmonium 0.6.0
- Basic has its next few controls, among them the accompaniment’s stops, Intonation and Receiver, which Minimal leaves out.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Key and shaft* is now behind the ⓘ of *Pitch-shafts*.
- **A click is gone from the start of every note**, about 6 ms in, as its relay's contacts finished
  closing, and a smaller one as a note lets go. The clicks were plainest in the bass and with
  “Slow windings”.
- **A note joins a chord without jolting it.** The notes on a bus take their share of the current as
  the new note's contacts close, where the held ones dropped at once.
- **A receiver with no horn rings.** Its diaphragm rings on for about 50 ms near 1 kHz, as a measured
  telephone receiver's does, and stresses the notes there. “On hold” and “The bare receiver” are
  turned down to match.
- **The city cable is the telephone cable of its day**, which loses fewer of the highs: 3 kHz is 18 dB
  down after 25 km, where it was 23.
- The Line and receiver view lowers the line's curve where a long cable fades the music.
- The preset for the first machine is now “The first machine, 1901: play in F or B♭”. It said to
  stay on the white keys, but B is one of the four notes with no shaft of its own.
- The ear supplies the bass of a note with no ground tone. The hints, the tour and How it works said
  the receiver's magnet did, and it makes only a trace.
- Other hints and captions say what is true: the L/R time constant, the rotor-tooth error, the
  motor's droop and what sags under a chord. How it works and the tour give the gears of Cahill's
  patent, which come within a quarter of a cent of equal temperament.
- The demos are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose linear levels, and their range.

### Trautonium 0.8.0
- Basic has its next few controls, among them the second divider and Sync pulse, which Minimal leaves out.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- A divider’s number shows once its level is up, and *Sync pulse* and *Dividers’ slack* once any divider sounds.
- Its page opens on its main controls.
- *Wire and lamps* is now behind the ⓘ of *Lamps*.
- **A slide takes as long over every semitone.** The notes were spaced along the wire as on a string,
  so a slide hurried through the high notes and dragged through the low ones: halfway from C2 to C5 it
  had climbed ten semitones, and now it has climbed eighteen. Trautwein set his valve so that the notes
  lay evenly along the wire, and said so in his patent. A slow lift's sag and pitch bends move the same way.
- The preset “A slow slide: quick up high, slow down low” is now “A slow slide: every octave as long
  as the last”.
- **The history is put right.** Trautwein's first instrument had one resonant circuit, not two, and
  the player could turn it while playing. His lamp struck near 130 V, where the one here strikes at 90.
- The tour says what the sync does: left alone, a divider still fires, a little late, and the master's
  flash kicks it over the line in time.
- *Finger's press* and *Finger's lift* say what their times are: how long a note takes to swell to
  about two thirds of its loudness, or to fall to about a third.
- The two demos that slide are played again.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how many flashes show, and the range of level.
- Lamps: only the master and the dividers that sound are drawn, so the page opens on one lamp
  charging and firing instead of four more that make no sound.

### Magnetic Resonator Piano 0.5.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Strings, coil and loop* is now behind the ⓘ of *Strings*.
- **The coil's current changes only as fast as the amplifier's 25 volts can drive it.** A strong
  current loses its high partials: at full *Drive* middle C's 5th to 7th fall by 14 dB or more,
  while the defaults sound nearly as before. Partials driven alone now come within 5.3 dB of
  McPherson's measurements from C2 to C6 (11.7 dB before).
- **The push is in step with the string all the way up.** The loop's delay was made up three
  samples too far: 1° at C2, 47° at C7, a quarter of a cycle at C8.
- **The hammer has its full weight.** It struck with one string's share divided among the strings:
  middle C's weighed 3 g, not 8.9. A blow is now fuller, and 5 dB louder at middle C for the same
  *Hammer*, but softer above C6. Every struck preset has a lower *Hammer* to match.
- **The 3rd harmonic plays above C5 again**: the coils move back to a quarter of the string by C6.
  There the 4th harmonic falls silent instead.
- **Open loop now misses the upper partials**, as its hint says: middle C's 3rd is 21 dB weaker
  than with the loop.
- Notes hold their level at the defaults, but above F♯6 they swell 4 to 10 dB weaker, because the
  coil can't follow so fast a current. Eleven presets have a new drive, gap or both.
- The hints of *Drive*, *Harmonic*, *Drive waveform*, *Brightness*, *Feedback*, *Phase error*,
  *Coil position* and *String losses* say what each does; the Swell view shows the coil's own
  current.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how large the swing is drawn, the current or the pull, and decibels.

### Electric Grand 0.17.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **The low strings ring for a minute**, as a CP-70’s do. They died about five times too fast, and
  the middle ones about twice: E1’s fundamental now takes 67 seconds to fall 60 dB, not 12, and
  middle C’s 37, not 17. The strings lose their energy to the air, to the steel and to the copper
  winding, each by its own law. A hard bass note also stays a little sharp for longer.
- **Without the tremolo the sound is mono**, as Yamaha’s block diagram has it: every key’s pickup
  feeds one preamplifier, which feeds two outputs. Low notes no longer sit to the left and high ones
  to the right. The tremolo is still stereo, and its rate goes down to 0.8 Hz.
- **The top two octaves speak at a soft touch.** C7’s hammer was ten times softer than the
  one measured on a piano. A soft C6 is now 10 dB louder and a soft C7 15 dB; hard ones are about as
  loud as before.
- **The top octaves are less stretched**, within 3 cents of the tuning curve in the CP-80’s manual: C7
  is 12 cents above equal temperament, not 17, and C8 33, not 48. Their strings are a tenth longer.
- *Felt hardness* is now *Hammer hardness*, since a CP-80’s hammers are rubber under artificial
  leather, and two presets are renamed with it: *Ballad: soft hammers, slow stereo tremolo* and
  *Hard, worn hammers: a bright clank*. *String losses* goes up to ×12, and the presets with old
  strings use it.
- The tour no longer says that a piezo is brighter than a microphone because a soundboard hears the
  string’s motion. The board is driven by the same force; what it adds is its resonances and a
  shorter sustain. The view is now called *What the piezo hears*.
- Its page opens on its main controls.
- *Highest partial* is gone: strings always ring up to 10 kHz, as they did by default.
- *Mode table* is now behind the ⓘ of *Slow motion: hammer, string, bridge force*.
- The page opens on *Bridge mounted on*, a frame or a soundboard. The control in its place showed only with a soundboard.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose partials by number or frequency.

### Sticky-Pad Piano 0.16.0
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Reed details* is now behind the ⓘ of *Pad and reed, slow motion*.
- The page opens on *Reed loss*, how long a note rings, and not on *Tone*.
- A new view, *What the pickup hears*: the magnet’s flux, or the plate’s capacitance, against the height of the reed’s tip, the
  note’s swing on that curve, and the signal it makes beside the pure tone a straight curve would make. The bend is every
  harmonic you hear. Drag its ring to move the pickup. Two of the tour’s steps open on it.
- **Held notes ring as long as a real Pianet T's:** an A2 for 14 s and an A3 for 10, where they
  took 6.5 and 4.5. The reeds lost their energy about twice as fast as in four recordings of one.
- **The solder is where the recordings put it:** a heavy lump on the bass reeds, next to none from
  C4 up. The upper reeds are longer and softer, so they swing about twice as far, and their first
  overtone sits 6.3 times above the note, not 8 to 10.
- **More bark in the middle,** since the reeds swing further: C4's second harmonic is 5 dB
  stronger. Each pole is now set by how far its own reed swings, so no reed strikes its
  pole at the default settings, however hard you play (the lowest notes did), and hard notes are as loud from
  E2 to C7 within 2 dB.
- Pole gap at C4 is 3 mm by default (it was 1), and the plate's gap 0.7 mm and edge 0.58 mm, for reeds
  that swing further. *Solder tip mass* above 1 loads every reed, the treble's
  too. The plate's edge goes from 0 up, since below the reed it sounded the same.
- The presets have new values that keep their character and level. Two have new names: “Light solder
  tips: longer bass reeds, more overtones” and “Bare reeds: the ping 6.3 times up”.
- The hints say what each pickup sounds like, and that the real keyboard ran from F1 to F6. The
  tour, the notes and the demos match, and the slow-motion view draws each reed's own solder.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly the pluck runs.
- The page no longer creeps down by itself on a phone held sideways, which shut the presets menu. The
  slow-motion view's readout keeps its width.

### Cellulophone 0.6.0
- **Chords make sum and difference tones in the valves**, as the hint for *Valve amplifier drive* said
  and the sound did not. The valves now bend one side of the wave more than the other, as much as a
  Western Electric 300B triode does by its data sheet. C4 and E♭4 bring in their sum 42 dB under them
  by default and 23 dB at full drive.
- **The damping arcs follow the drawing in Toulon’s patent**: an accent of about 4 dB, a plateau for a
  third of the time, then a fall to nothing. It was a straight line. The presets with damping are 1 to
  2 dB quieter over a phrase.
- **Slot-cutting error is a fraction of the slot pitch in the slots’ width too**, as its hint said. The
  width’s share was 17 times too small at the usual slot. The knob now goes to 2 %, with 0.15 % by
  default, and the presets are set to sound about as rough as they did.
- *Slot width* has a logarithmic slider: its default stood at the bottom twentieth.
- The potassium cell is no longer said to be in vacuum: Toulon filled his with argon (*Le Génie civil*, 1928).
- “Eight timbres” is now “Seven timbres: a screen for each octave”, which is what the discs carry.
- Hints, tour and README corrected: quotations that are not in the patent are gone, the slit that a key
  pushed back slides in is given as ours, and the discs turn 0.3 to 77 times a second.
- Basic has its next few controls.
- Its controls are a black panel with a chrome trim.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Key* is now behind the ⓘ of *Disc*.
- The page opens on *Slot width* and not on *Loudspeaker*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly the disc turns.

### Ribbon Piano 0.19.0
- Basic has its next few controls, among them Sympathetic resonance, which Minimal leaves out.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Highest partial* is gone: strings always ring up to 12 kHz, as they did by default. *Quality* keeps fewer partials on a
  slower computer.
- The *Key details* view is now *Cross-section*, the picture, with the key’s numbers behind its ⓘ.
- Choosing a ribbon brings up *Strike offset* and *Roll angle*, which make it sound unlike a wire. *Strike offset*, which
  does nothing to round wire, is hidden while the string is round.
- **A single string now falls fast, then lingers**, as a real one does. The hammer sets a round
  string swinging a little sideways too, where the bridge hardly gives, and that swing rings on when
  the up-and-down one has gone. One E♭4 string stays within 3 dB of the one Weinreich measured, for
  ten seconds; before, it fell in one straight line, and only two or three strings against each
  other left a tail. A note held on the default grand keeps its attack, and after five seconds has 6
  to 8 dB more left.
- **Each material loses energy in its own way**: to the air, to its stretching and to its bending,
  as measured on guitar strings. Steel stays close to what it was; nylon’s high partials now die in
  well under a second, and a flat ribbon loses more to the air than a wire does.
- *Horizontal / vertical coupling* and *Polarization detune* now act on a round string too: they set
  how long its tail lasts and how smooth it is.
- The hints of the losses, the bridge, the ribbon’s shape and the highest partial say what each does
  to the sound.
- Presets renamed for what they do now: *One string alone: still a decay in two stages*, *Two in
  perfect unison: the attack falls twice as fast* and *Two strings 2 ¢ apart: falls, then hangs on*.
  *Dead strings*, *Nylon harp* and *Banjo-like* have new settings that keep their character.
- The tour gives the hammer’s contact as two or three milliseconds, not one, and the soft pedal’s
  longer aftersound as 8 dB, not 3, on the default two strings.
- **Bass strings ring on after the attack.** The winding on a bass string rubbed five times too much: C2 lost more by itself
  than a whole measured piano string does with its soundboard. Its attack stays as it was, and after
  five seconds a bass note is 4 (E2) to 8 dB (C1 to C2) louder.
- The Tour's first step is in words alone; its formula comes in a later step.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear frequency axis, and the range of level.
- Cross-section: drag the ring to roll a ribbon, or a bar, over the hammer.

### Harpsichord 0.15.0
- Basic has its next few controls, among them Voicing, which Minimal leaves out.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **Every row plucks further from the nut, where it does on real instruments.** At c² the front 8′ now
  plucks at 80 mm (it was 40), the back 8′ at 105 (62), the 4′ at 63 (45) and the lute row at 24 (12),
  after the plucking points measured on harpsichords by Ruckers, Kirkman, Goermans and Taskin; the two 8′
  rows stand parallel, as they do there. The tone is rounder and fuller, above all in the middle and the bass.
- **Plectra half as stiff, plucking with 70 to 125 g a jack.** They lifted the strings two or three
  times as far as harpsichords have been filmed doing. Strings now start less sharp (c³ by 8 ¢ rather
  than 26), and the touch is more even from bass to treble. Presets that set the voicing keep their character.
- **The keys lift the jacks at 6 to 60 cm/s** (they did at 8 to 80), closer to the 5 to 30 cm/s measured
  in playing. A harder touch makes one set of strings under 1 dB louder, as measured; with two sets it
  brings their plucks closer together, which can make a note several decibels louder or softer.
- **Jacks fall under gravity.** A key let go is damped 46 ms later (it took 68), and the fastest
  release no longer beats free fall.
- **A faint high ring after you let go:** the ends of the strings behind the bridge have no dampers. It
  goes with *Sympathetic resonance*.
- Hints, the tour and the notes put right: velocity doesn't make the tone brighter, a quill plucks a
  little harder than Delrin rather than sooner, and the lute row plucks the back 8′ strings. The
  demos are played again.
- Its page opens on its main controls.
- *Highest partial* is gone: strings always ring up to 10 kHz, as they did by default.
- The numbers of *Pluck in slow motion* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly the pluck runs, and one curve of the scaling at a time.
- The pluck, slowed down: drag the jack up yourself, slowly or fast, and see how high the string is
  when the plectrum lets go. Ten times the speed lifts it only 4 to 23 % further.

### Pipe Organ 0.13.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Jet in the mouth* are behind its ⓘ.
- **The pipes sound more like organ pipes.** A real pipe's resonances lie a little further apart than
  its harmonics; these were exactly in step, so every partial was strong. Now the partials fall in and
  out of step as they do on recorded pipes: the Principal's octave partial is stronger, its twelfth
  weaker above the bass, and the Gedackt is rounder, near a pure tone from the middle up, and 3 to
  7 dB softer than the Principal.
- **An open pipe sounds from its top as well as its mouth.**
- **Stops add up.** The Principal and the Gedackt used to lock together and cancel on some keys, by up
  to 10 dB. The Gedackt is now tuned 1 or 2 cents off, key by key, and beats slowly against it.
- **More wind is louder**: 3 dB for double the pressure, where it was 2, because the jet now widens as it
  crosses the mouth, as turbulent jets do. Open pipes jump to their octave near 2 kPa (it took 3 to
  5), stopped ones to their twelfth near 5.
- **The tremulant can be heard**: its valve is larger, and larger still on an organ of stronger wind. The
  Theatre organ sobs by 2 dB and a quarter of a semitone.
- The basses no longer whistle before they speak.
- Every stop is retuned, and the labium's offset now starts at 0.8 jet widths.
- Eleven presets are adjusted for the new pipes, and three renamed for what they do now: Gedackt voiced
  hard: towards a Quintadena; 180 Pa: the deep pipes sound their twelfth; Deep pipes: the lowest take
  their time to speak.
- The hints, the tour and How it works say what the new pipes do, with measured organ pipes beside
  them.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly a cycle runs, and the span of time.

### Fortepiano 0.3.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **Treble notes stop with the key.** Every damper used to take the same time, however short its
  string; now each takes the same share of the wave that passes under it, from middle C up, so the
  C two octaves above middle C falls 30 dB in 0.1 s, not 0.3. The bass is as it was. *Dampers* goes
  down to 0.5 s⁻¹ (was 2), and the presets that let notes ring on use it.
- **Longer strings**, the lengths of an Austrian piano of about 1790–95: 27.6 cm at the C above
  middle C (was 25) and 1.60 m at the lowest F. They are a fifth tighter in the treble, so
  their partials are nearer harmonic and a hard blow bends the pitch less.
- **The soundboard is glued down at its edges**, as real ones are. Its lowest resonance is at 37 Hz,
  not 19, and every note’s colour and level shift a little; the treble’s weak notes are stronger.
- Without *Full range* the strings beyond Walter’s FF–g³ no longer ring along: his piano has none.
- Hints, tour and README corrected: short strings glide the most, not slack ones; a single string
  is louder than a pair for its first second, not gone sooner; the hints of the hammer, the
  dampers, the wire, the strings per note and the losses say more of what you hear.
- The preset *2 mm soundboard: sooner gone* no longer claims to be louder: it isn’t.
- Its page opens on its main controls.
- *Highest partial* is gone: strings always ring up to 10 kHz, as they did by default.
- *Mode table* is now behind the ⓘ of *Slow motion: hammer, string, bridge force*.
- The page opens on *Soundboard thickness* and not on *Sympathetic resonance*, which is silent until the dampers are up.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose partials by number or frequency.

### Clavichord 0.5.0
- **A3 no longer leaps out of the keyboard.** The soundboard's lowest resonance, at 218 Hz, lost
  energy only in its wood, so it rang too sharply: A3 sounded 14 dB over its neighbours and A2, whose
  second partial falls there, 12 dB. Each resonance now also loses what it radiates, computed from
  its shape, and they stand 7 and 6 dB over, closer to the 5 dB measured on a real clavichord
  (Thwaites and Fletcher 1981). A note on a resonance no longer drops away so fast, and
  the others move by a decibel or two.
- The demos are played again on the new board.
- **Wire**: brass in the bass and iron from c up, as before, or brass throughout, as on the
  clavichords whose sound has been measured. A pressed key and the bebung then bend the notes from c
  up less than half as far, and they ring about a tenth longer.
- **Pressing a key bends the note as much as on measured clavichords.** *Finger pressure* is now the
  force on the key, 2 N by default (it was 0.8 N at the tangent), and the listing holds the strings a few
  centimetres behind the tangent, so the touch is firmer: a third newton raises c¹ by 5 cents, and 5 N by
  19. Pressing G♯4 with 4.2 N lifts its strings 2.3 mm and raises it 22 cents, where Jiolat et al. (2021)
  measured about 3 mm and 17; it was 41 cents and the key bed. A touch a quarter firmer or lighter moves
  the notes from C3 to C5 by less than 4 cents.
- **The tangent strikes three times as fast,** 0.12 to 1.2 m/s, about 0.5 m/s for an ordinary note, as
  Thwaites and Fletcher (1981) and d'Alessandro (2009, 2010) found. A note starts a little sharp and
  settles within 30 milliseconds: at c¹ by 8 cents for an ordinary stroke and 19 for a loud one (they were 4
  and 5).
- **The Bebung is deeper:** at c¹ the *Bebung* preset swings the pitch by 6 cents from lowest to highest
  and the whole wheel by 14, where they were 4 and 8.
- **The key-up lasts longer.** The listing stopped a released string several times too fast. It now damps it
  as felt woven between clavichord strings was measured to (a Q of about 30): up to c¹ a note is 30 dB down
  in nearly 0.2 seconds, not 0.1.
- **The bass keeps its brightness.** The brass wire lost energy some four times too fast.
- **A pair of strings drains into the bridge together,** so a note falls faster at first and then more
  slowly: c¹ falls 20 dB in 0.75 seconds, where it took 1.3.
- The strings have the gauges of two measured clavichords, thicker at both ends of the keyboard. The top
  two octaves are 2 to 4 dB louder beside the middle.
- The hints for *Finger pressure*, *Velocity*, *Listing cloth* and *String losses*, the tour and the
  captions say what the controls do now. The preset *Light touch: flat and thin* is *Light touch: a shade
  flat*, since the tone doesn't thin. The presets' pressures follow the new scale.
- The demos are played again.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Bebung rate* shows while there is some Bebung.
- Its page opens on its main controls.
- *Highest partial* is gone: strings always ring up to 10 kHz, as they did by default.
- *The course* is now behind the ⓘ of *Strings and tangent*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how large the swing is drawn, and the span of time.

### Carillon 0.12.0
- **Bells of real sizes.** The minor-third bells were too light and small for their notes. C3 is now 3.05 m and 19.7 t, as Riverside Church's bourdon in New York is (it was 2.30 m and 5.6 t), and the trebles are the size of measured carillon bells. The changes of rib move to F5 and E6. With Full range the lowest bell, F2, weighs 66 t, and its preset is now called "Bass bells down to a 66-tonne F2".
- **They ring longer.** Bell bronze loses less than half of what it did (as measured), and how strongly each partial sounds in the air is now solved for the open bell instead of taken from a sphere. C4's hum rings 102 s to a thousandth (it was 58), its prime 31 s (15) and its tierce 28 s (12); its nominal goes a little sooner, in 6.0 s (8.2).
- **Clappers of real sizes.** The iron ball is a fifth of the bell's width and 6 % of its weight, twice as wide and more than twice as heavy as before. It stays on the bell longer, so the bells are rounder and darker, like a real carillon's when its clappers have just been filed round. Clapper mass now goes up to 12 %.
- **An evener keyboard.** The strokes' energy now falls from the large bells to the small ones, as the batons of a real carillon grow lighter, and the small bells answer to how hard they are played, where they used to reach the clappers' top speed at a moderate touch.
- A rocking motion of the whole bell on its headstock no longer sounds as a partial, a little above the quint (in the major-third bells, near a minor third).
- Untuned bells stray by the right amounts: thinning or thickening the bell's crown moved the partials far too much.
- The strike note view and the tour say what makes the strike note in a tuned bell, whose prime the founder has put there, and in an old one, where it lies elsewhere.
- The presets with soft clappers, great bells and the cathedral are set again for the new bells.
- Basic has its next few controls, among them Historic, untuned bells, which Minimal leaves out.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- *Strike angle* hides on perfectly round bells.
- Its page opens on its main controls.
- *Partial table* is now behind the ⓘ of *Bell and mode*.
- *Clapper mass* is among the controls the page opens on.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the partials as heard or at the strike, and the spans of time and level.

### Gamelan 0.6.0
- Basic has its next few controls, among them Damping hand, which Minimal leaves out.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **Each bar of a pair has its own tube.** Both tubes were tuned between the two bars, so by default they did almost nothing. Low and middle gangsa notes are now fuller, by 6 dB in the note itself at C3 and 2 dB at C4, and die sooner: C3 in 5.5 s where it took 8.3.
- **The great gong rings as long as the Balinese one that was measured:** 32 s at 62 Hz, where it was 19. The close pairs of modes near 150 and 160 Hz, too faint to hear before, give it a quick shimmer over the slow beat. Kempul ring longer too, up to F♯3, and higher gongs shorter: a gong half the size rings half as long.
- **A gangsa's bars have measured sizes:** 6 mm thick at C3 and 17 mm at C7, where all were 7 mm. High notes have lower overtones, and their twisting ones no longer crowd the note.
- **Pairs beat at 7.5 Hz by default,** where they beat at 5. Of 49 Balinese gamelans measured, all lie between 6 and 10 Hz. The gendèr wayang preset beats at 5 Hz, as those instruments do.
- Mode shapes marks where the cords hold a bar. Hints, captions, the tour, README and the demos match, and “A flat gong: no curvature, no slow beat” has its true name.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Mode shapes*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose ratios or hertz, and the spans of time and level.

### Steel Pan 0.10.0
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Note area*.
- **The stick stays on the note longer:** 1.2 ms at C4 (was 0.7), against the 1 to 2 measured on a tenor
  pan. It rings fewer of the note's upper modes itself and leaves them to the dome. A soft note is
  nearly all fundamental and octave, and in a hard one the octave reaches nearly four times the
  fundamental, both as an accelerometer on a struck G3 showed.
- **The upper modes die sooner than the fundamental,** as σ ∝ f^0.5, the middle of what was measured on two
  notes (they all died alike). Notes ring a fifth shorter: 1.3 s at C4.
- **Notes are tied three times more firmly,** at 0.5 %, and the knob goes to 2 %, about what a measured
  pair shows. A partial now beats as it passes to the neighbour and back. The spring between two notes
  now pulls only when they move apart, so a firmer tie no longer makes the pan sharp, and the lighter,
  higher note swings farther.
- The tuner misses the octave and third partial by up to 10 cents (was 2; measured pans miss by up to 38), and the
  rough tuning preset by 30.
- Presets have new stick contacts and couplings to go with these. From A1 to F♯6 the pan is as loud as it
  was, within about a decibel at a middling stroke and two at a soft one. With Full range on, G7 to C8,
  higher than any real pan, are up to 9 dB quieter, and up to 17 at a soft stroke.
- **Rolling at full strength on the highest domes no longer breaks the sound.** It could end in silence
  after a second or so. The steel now yields instead.
- The pan's view has C nearest you and the fifths running anticlockwise, as on a tenor, and Energy flow
  also draws the double octave, often the loudest partial of a hard stroke.
- Corrected in the hints, tour and notes: a hard-struck note dips flat and comes back, and only a flat
  one starts sharp; an MPE slide moves a note's sticks and doesn't roll it.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose ratios or hertz, and the spans of time and level.

### Vibraphone 0.16.0
- The same sound: its bars and the Celesta’s now share one description of what a bar radiates.
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- The motor, its discs and the tubes’ gap and tuning hide while the resonator tubes are off.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Bar and modes*.
- **Pedal held down is gone**: Sustain did the same, since a tap keeps it down. The six presets that turned it on
  press Sustain instead, and sound as they did.
- **Bar–tube gap does what the air does.** The formula for the air that escapes between a bar and its tube was right only
  near the usual gap: 3.5 times too strong with the tube 6 mm away, and half as strong as it should be at 70. It now follows
  the flow of the air solved round the bar and its tube, within 15 %. Closing the gap still makes a note louder and
  shorter, but gently: C4 rings 33 s at 80 mm, 8.8 at 36, 3 at 20 and 1.5 from 10 down to 5. It was 2 s and a fast flutter
  close up, and nearly the bare bar's 55 s far away.
- **The gap is 36 mm by default** (it was 27), which keeps the sound and the decay times measured on a real vibraphone
  where they were: A3 9.8 s and A5 6.9 (measured: 9 and 8).
- **Tubes pressed close** is now 5 mm: a low note dies away and comes back once, about 17 dB softer. The old, strong throb
  was the formula's, and no gap gives it. “Bass vibraphone”, “Metal marimba” and “Engine-room bass” have closer tubes, to
  stay as near as they can to what they were.
- The gap's hint, the tour, the notes and the demo of a tube pressed close say what happens now.
- **Tubes the width of real ones.** Each tube's bore is now 5 % wider than its bar (60 mm at F3, 40 mm at F6; it was 76 to
  42), and it hangs 36 mm under the bar by default (it was 30). With the discs open and still a low note rings about
  twice as long and its fundamental is 2 to 4 dB quieter: A3 9.6 s and A5 6.9 s, where Rossing measured 9 and 8 s on a
  real one (they were 5.6 and 7.5). The instrument as a whole is about as loud as it was.
- **A bar's partials sound sooner and die sooner.** The bar's own radiation left out the air the bar itself takes the
  place of, and held back the sound of a bar about as wide as the wave. The 4th and 10th harmonics start up to 7 dB louder,
  so low notes have a brighter attack, and most fade in a third to a half of the time: the 4th harmonic of F5 in 1.5 s
  (3.4 s before), the 10th of C4 in 0.8 s (2.3 s before).
- **A twisting bar rubs its cords.** They run through holes across its width, which the model left out: struck near the long
  edge, a C4's first twist rings 8 s, not 26, and no longer outlasts the note.
- **The page says what the motor pulses:** each note's fundamental, the one partial its tube takes up. It said every line.
- The Motor, Air temperature and Mallet head mass hints say more of what you hear.
- The tremolo starts shallower: the discs cover 40 % of the bore, not 70, so A4 pulses by about
  7 dB, close to what was measured on a real one, not 19. Below C4 it now hardly pulses. Disc size
  brings the deep one back, and the presets about the tremolo keep it.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Marimba and Xylophone 0.6.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- **The top bars are tuned as real ones are.** Makers let the overtones fall on the short bars, and
  so do these now, by recordings: the marimba's third mode is held at 10 × the note up to C♯4 and
  falls to 6 at C6; its second is held at 4 up to C♯5 and falls to 2.5 at C7. The xylophone's twelfth
  is held up to A♯5. The bars are about as long as published ones from G2 up (C7: 20 cm, was 10).
- **A tube fills sooner and takes less of the note.** Its losses are three times what theory gives
  for a smooth pipe, fitted to recorded and measured notes. A low note now swells to its loudest in
  about two thirds of the time and rings about half as long again (E3: 1.8 s, was 1.25).
- A bar also pushes the air it displaces, so its overtones sound about 5 dB louder beside the note,
  and a twisting bar loses energy to its cords.
- The marimba's mallet is now 20 g and 400 N at 1 mm, landing nearer the centre, which keeps middle C
  as loud and as mellow. The bass is about 3 dB louder and the notes around C6 about 3 dB softer
  than before. Most presets have a new mallet speed, to keep their level.
- Corrected in the hints, tour and notes: wood loses forty times more than aluminium, not a hundred;
  a tube moved off centre leaves the twelfth standing out by losing the fundamental; the node is 20 %
  from the end; a note's own slide moves its mallets and doesn't roll it.
- *Mode table* is now behind the ⓘ of *Bar and modes*.
- **Bar–tube gap does what the air does**, as on the vibraphone: up to 6 times weaker than it was with the tube 6 mm away, twice
  as strong at 70 mm. Pressed close, a note is louder and gone sooner, without the strong throb it had.
- **The gap is 28 mm by default** (it was 25). The marimba rings about as it did, a little longer in the bass (C2 6.3 s, was
  5.0; E3 2.1, was 1.8) and slightly nearer to recorded notes overall. The xylophone’s fundamental is 2 to 3 dB louder.
- The presets that move the gap have new ones, to keep their sound where the air allows it. “Wood that hardly loses, over low
  tubes” rings 7 s on middle C, not 8, and its name says so.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Timpani and Tabla 0.5.0
- Basic has its next few controls, among them Finger resting on the head, which Minimal leaves out.
- Its controls are walnut, brass and ivory.
- **A stretched head tightens by half as much.** Its tension rose by twice what Hooke's law gives,
  for the heel pressed in and for the head's own swing. A hard stroke now starts half as sharp or
  less: at full strength the bayan at C3 starts 9 cents sharp, where it was 25.
- **The heel presses in as a pad does**, near the rim. It was taken for a cone at the centre.
- **Each mode follows the tension by its own share of it.** Every mode went as the tension's square
  root, though the air under the head holds the round modes up too. The pedal and a note's own bend
  still move the note by exactly what they ask, and the other modes now go where the drum solved
  again at that tension has them.
- **The bayan's swoop is gentler:** at C3 the heel pressed in 10 mm raises the note by 5 semitones
  and most of its overtones by 7. Both were 8.
- The tour plays a hard stroke that starts sharp on a slack bayan, where you can hear it.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Modes* is now behind the ⓘ of *Overtones*.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose one mode at a time, and ratios or hertz.

### Brass 0.5.0
- **Every key of each horn's compass now sounds at any velocity, in tune, and as one note.** The
  trumpet's top B and C were silent when played softly, and one note in ten was silent, or split
  into two pitches. A soft note after a loud one now comes out as it did before it.
- **Mouthpiece cups of measured volume**, two to four times bigger than they were. The trombone is
  mellower up to mezzo-forte and keeps its blaze for fortissimo, brightening about as much as a
  measured one does; the trumpet is a little mellower too. Notes speak about twice as fast, or
  better when soft, and a fortissimo trombone is about 3 dB louder.
- **The flugelhorn has the bore of a real one**, a Besson of about 1900.
- **High notes are blown harder**, above C4 in proportion to their pitch, as trumpeters blow them,
  and lips pressed together are damped as well as stiff.
- **The keys are even:** each is set to the same level at mezzo-forte on its own, not with its
  neighbours.
- **Lip tension's and Lip damping's hints** say what each does; Lip damping starts at 5, since below
  it most soft notes never spoke.
- **Presets:** the loudest ones are blown a little less hard, so that fewer of their notes split.
  “As brassy as it gets” has a wide bell, the brassier one. “Tight lips”, “Loose lips” and
  “Flugelhorn, air twice as nonlinear” are renamed for what they now do.
- **How it works** gives the compressor that holds back the loudest notes, how flat the trombone's
  second and third partials are, and the measurements the horns are tested against.
- The demos are played again without the hole after a loud attack.
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **A loud low attack leaves no hole after it.** The first pulse of a fortissimo low note leapt so
  high that the level control ducked the note for most of a second. It is now held on its own, and
  the note is at its full level within two tenths of a second.
- Its page opens on its main controls.
- The numbers of *Impedance* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear impedance.

### Celesta 0.11.0
- **The bars’ high overtones are louder and shorter,** as the Vibraphone’s already are. A bar about as wide as the wave it
  makes sends a plane wave from each face, which the formula put 3 to 7 dB too low: C5’s partial at 6.9 kHz is 7 dB louder
  and rings 0.7 s, not 1.3. With its box a C4 sounds as it did, and the top octave has a brighter strike.
- Without their boxes the bars are about 5 dB louder. “Glockenspiel with a pedal” and “Bell lyre” have slower hammers, to
  stay near the level they had.
- **Notes ring as long as a real celesta's.** The air under a bar gets out along a slot as long as the
  box's mouth, which the formula took for a small round hole: that made each box take its bar's
  energy several times too fast. A C5 now rings for 7 s, not half a second, and a C4 for 9 s, not
  1.2, near two recorded celestas.
- **A note is up in 14 ms at C5 and 31 at C4,** where it took twice as long, because the wood of the
  box now takes its share, fitted to the recordings.
- **The bars rest on felt that stops their overtones** in a quarter to half a second, as recorded.
- **The hammers land near the middle of the bar,** as in Mustel's patent: the shimmer at 2.76 times
  the note all but goes, and a harder felt lets the one at 5.4 speak in its place. The low hammers
  are heavier and the high ones lighter.
- **The low bars are the thinner ones,** 2 mm at C4 and 2.5 at C8, as Yamaha describes them; it was the
  other way round. Bar thickness now gives the top bar's.
- Bar–box gap is 14 mm by default. Closer, a note is louder and sooner gone; bar and box no longer
  trade energy and beat, which real wooden boxes are too lossy to do.
- Four presets have new names, for what they now do: “Boxes pressed close: louder, and sooner gone”,
  “The twist alone: play an octave, hear a minor sixth”, “Bars that ring for half a minute” and
  “Frozen lake: bare bars, slow to tire”. Most others have new values, to keep their character and level.
- Bar and box shows the last 8 s, and draws the box in the colour its legend gives. The hints, tour, notes and demos match.
- In all about as loud as before: the bottom notes 2 dB quieter, C7 2 dB louder and
  C8 4 dB.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Bar and box*.
- The page opens on *Bar–box gap* and not on *Bar thickness*.
- **Pedal held down is gone**: Sustain did the same, since a tap keeps it down. The seven presets that turned it on
  press Sustain instead, and sound as they did.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the spans of time and level.
- The bar is drawn as thick as it is.

### Tubular Bells 0.6.0
- Basic has its next few controls.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Mode table* is now behind the ⓘ of *Strike note*.
- **Pedal held down is gone**: Sustain did the same, since a tap keeps it down. The eleven presets that turned it on
  press Sustain instead, and sound as they did.
- **The long tail is the note.** The cord each tube hangs from now takes energy from the low modes, which rang on for minutes
  and left the wrong note behind: 7 s after an F4 is struck, the mode a third above it is now 7 dB under the
  strike note's lowest (it was 9 dB over; recorded, 32 dB under). The strike note itself rings for less time on the low
  tubes: C4's lowest partial for 16 s (it was 39), G4's for 14 (it was 20). An open tube, without a cap, rings for about 7 s.
- **The strike note stands out more.** The microphones miss most of what its modes send up and down; a hall's share of it
  now comes back. With the new mallet, the low modes are 7 to 12 dB quieter beside them. The top tubes of a set
  without a cap, or three inches across, no longer fall quiet.
- **The damper bar stops every tube.** Its pad is taller (8 cm, it was 3): a released note is 30 dB down within a second, where
  G4 to F5 took up to four.
- **A harder, lighter mallet by default:** 3000 N at 1 mm and 150 g (it was 1500 N and 220 g), which matches the recordings better.
- **Tubes a little out of round:** each of the lowest eight modes is a pair that beats slowly, by a few decibels, each tube at its own pace.
- "Leather-wrapped mallet: the strike note alone" is now "a dark boom under the note", which is what a soft mallet leaves.
  Twelve presets have new mallets or speeds, to keep their level or stay true to their names.
- Corrected in the hints, tour and notes: what the listening distance, the mallet's face and mass, the wall and the
  internal friction do; the shortest tube with Full range is 29 cm, not 40.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose ratios or hertz, and the range of level.

### Cimbalom 0.5.0
- **A new view, From the player's seat**: every course of strings where the player finds it, on the
  concert cimbalom (after Matěj Číp's map of his own) and on the dulcimer. C4 and G4 are the two parts of
  one string across a bridge, and the bass notes come from the left bridge and the right in turn. A
  string lights as it is struck, and faintly when it only rings along. Tap one to play it.
- **Notes sound through the hammer's knock.** The soundboard was as light as a bare sheet of 4 mm spruce, so from
  C4 up much of a note was a thump at 165 Hz. It now has a braced board's weight: the knock is 8 to 14 dB under the
  note from C4 to D5, where the two were level, and in the top octave it is near the note's level instead of 11 to 25 dB over it.
- **E♭3 and E3 ring like their neighbours.** They died in a fraction of a second, as a few other notes
  did, on one strong resonance of the board. So did D3 on the dulcimer.
- **The strings are the thickness of real ones:** 1.08 mm at C4, from a set sold for Schunda's layout, where they were
  half that. They pull four times as hard, their upper partials are stretched as on a recorded
  cimbalom (the 10th by 60 cents, not 9), and the wound ones go up to F♯3.
- **It is brighter.** The microphones hear each of the board's motions as strongly as it sends out sound,
  which had cut the top; the dulcimer's upper partials now come close to recorded ones up to 4 kHz.
- Hammer mass goes to 40 g and is 6 g by default, for the heavier strings (the dulcimer presets keep 3 g), and the
  cotton is a little softer. The hammer stays on for about 2 ms. Presets have new masses to match.
- Bridge mobility now does what it says: more is louder as well as shorter.
- The hints for Hammer head and Stick stiffness, the tour, the notes and the demos say and play what was found.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Free-Reed Organ 0.13.0
- The cassotto's demo is played again with its fix.
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **The cassotto no longer howls in the bass.** With two or more ranks sounding into the tone
  chamber, low notes grew a loud high whistle that also changed with the computer’s sample rate:
  the chamber’s pressure and the reeds’ flow are now solved together. Low notes through the
  cassotto are much quieter and cleaner than before; the rest barely change.
- **A rounder reed, nearer a real one:** the reed now blows into its small cell and the sound leaves
  by the pallet's hole, as in a harmonium or an accordion. The fundamental leads and the high
  harmonics fall away; before, the 13th was the strongest at middle C and the third nearly missing.
  Checked against the measured spectra of an accordion and of accordion reeds on their blocks.
- **The treble keeps up better:** the top octave is louder than it was (by 3 dB at C6 and 8 at C7),
  and every reed speaks at the default wind, the 4′'s top notes too. The low notes speak sooner.
- **The note ends with the pallet:** about 25 ms after the key comes up, where low reeds rang on.
- **The wind bends the pitch more:** about 16 ¢ at middle C from 250 to 2500 Pa, nearer the fall
  measured on reed organs.
- **Pallet** goes down to half open, the least at which every reed speaks; a key's own slide too.
- **A key bent an octave down lands on its note**, within about 3 ¢.
- **Stops change without a click** under held keys, even on a strong wind.
- Reed Q is set at C4 (170 by default) and grows towards the treble. *Air mass feeding the
  reed* is now *Air mass past the reed*, and the hints say what each knob does to the new sound.
- The picture of the reed in its slot shows the wind above and the cell's pressure below.
- The demos are played again.
- Presets revoiced to speak as their names say. Renamed: *Strong wind: loud, prompt and a few cents
  flat*, *Little set: prompt, soft and a little flat*, *Much set: slow to speak and loud*, *Little
  air mass: slow to speak*, *Reeds as lossy as measured ones (Q 80)*, *Tiny cells, close slots: a
  thin, piercing reed*, *Long throats: quick to speak, dark and a little flat* (in place of *Cell
  tuned to the octave*) and *Cell resonance brought down towards the reed*.
- *Musette detune* shows while the Musette is on.
- Its page opens on its main controls.
- The numbers of *Reed in its slot* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly a cycle runs, and the span of time.

### Hydraulis 0.5.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Three presets beside Archytas's enharmonic: his diatonic, Didymus's, and Ptolemy's even one, each dividing
  the fourths E–A and B–E by its own ratios. How it works lists them.
- **The pumpers keep the pace the page shows.** They fell to 93 strokes a minute where it said 150,
  so all four ranks played a chord on little more than half their wind. Now “All four ranks, as at
  Aquincum” holds a four-note chord at about nine tenths of full wind, as a rebuilt organ of
  Aquincum does. The label says “up to” so many strokes.
- **Open pipes sound from their tops as well as their mouths**, as the model already had them lose
  energy. So the stopped ranks are 3 dB softer beside the open rank, which is as loud as it was:
  soft stopped pipes and clear open ones, as players of a rebuilt organ describe them.
- **The water bounces more slowly in a wider cistern**, as the hint said and the model did not:
  4.3 times a second by default, from the bowl's height off the floor in Vitruvius.
- **Presets that do what they are called on every key.** “Stopped pipes overblown: a flat twelfth”
  overblew only below C♯5, and with “Tired pumpers: chords sag, single notes hold” the lowest notes
  sagged too. “Half the jet's gain” is now “pipes slow to wake”: the low ones take a second, the high
  ones a quarter.
- Hints, README and tour corrected: what a slide part way in does, how sharp a stronger wind plays,
  when a second pump is heard, Vitruvius's names for the keys (*pinnae*) and slides (*regulae*), and
  the Dion organ's two widths of pipe.
- The demos are played again.
- Its page opens on its main controls.
- The numbers of *Pipes* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose the span of time.

### Kalimba 0.10.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- **It sounds more like a real kalimba**, checked against recordings of two. Each note now has a short
  bright start, up to the top tines, where there was hardly any, and then only the warm fundamental:
  the overtones used to ring for up to a second and a half, and now die within a third of a second.
- The part of the tine behind the bridge is a kalimba's by default, about a third of the front instead
  of a little longer than it, so the first overtone is 6.5 times the note (it was 5.6), as recorded.
- The thumb lets go like a nail by default (0.12 ms, it was 0.6). Notes are as loud as before up to G5,
  and the top octave, which was the quietest, is 1 to 5 dB louder. Soft thumb, hole half covered is
  still there for a soft one.
- Damping vs frequency counts double across the modes of one tine; at 0 they still all ring equally long.
- Presets built on the old tine keep their character: the mbiras and bass boxes have the long back, and
  others ring as they did. Thumbnail ping is brighter than the new default. “No box: tines on a plain
  board” is now “Small sealed box: no hole, no air note”, which is what it is.
- The hints for Back length, Tine thickness, Release, Damping, Hole covered and Buzzers say what was
  measured, and the demos are played again.
- Its page opens on its main controls.
- *Modes* is now behind the ⓘ of *The tine*. The numbers of *The box* are behind its ⓘ.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose a linear frequency axis.

### Musical Saw 0.5.0
- Basic has its next few controls, among them Playing, which Minimal leaves out.
- Its controls are copper and cast iron.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- *Key* is now behind the ⓘ of *The saw*.
- **Hand damping**, 0.3 to 6 s: how firmly the hand quiets the blade once the key comes up. It was
  always a firm hand of 0.3 s, as it still starts; a light one lets a note sing on under the next.
- **A bowed note speaks sooner.** The bow now gathers speed over an eighth of a second instead of
  landing at full speed, and catches the blade on the way: A4 is near its level in 0.3 s at a
  velocity of 0.5 (was 0.8) and 0.13 s at 0.7 (was 0.34). A long **Ring time** no longer makes a
  note slow to speak: at 12 s, A4 took over four seconds and now takes a seventh of one.
- **Velocity bows louder.** A harder key draws the bow faster as well as pressing more, 5 dB from 0.3
  to 0.9, where it had changed only the attack. A note at 0.7 is as loud as before.
- **One saw slides while it rings.** With the pedal down, or just after a key is let go, the next key
  slides the ringing note there over **Re-bending** instead of jumping to it at once.
- **Thick blades play in tune.** From 1 mm up, most bowed notes had leapt a tenth; a thicker blade is
  now bent tighter in proportion, and holds them. **How tight the S** is given for a blade 0.75 mm thick.
- The trapped modes are solved for a blade whose edges are free. They agree within 1 % with six modes
  Shankar, Bryde and Mahadevan published from finite elements; three had been 6 to 10 % low.
- A blade bent into a J rings a third of a second at A4, as measured (was a twentieth): the paper
  gives its Q without the 2π. The same goes for the S's in the notes.
- Bowed off the sweet spot, a note holds 1 to 2 cm further before it falls silent; bowed hard there, it
  jumps to the second trapped mode at most pitches, not only high ones.
- Presets with a heavy bow press less, as they no longer need it. The hints, tour and notes are
  corrected: the bow's speed sets the loudness and hardly the tone, and a bowed note carries faint
  harmonics.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how far up the partials go.
- The saw's readout stays on one line on a phone.

### Regal 0.4.0
- Basic has its next few controls.
- Its controls are walnut, brass and ivory.
- Eight presets to start with, at the top of its Presets menu and in How it works.
- Its page opens on its main controls.
- The numbers of *Tongue* and *Resonator* are behind their ⓘs.
- **The resonators' open ends reflect as they should.** Each lost about three times the sound it
  should at its formant, and made its tube longer than the voicer cut it, by almost half its
  mouth's width. The mouths now follow Levine and Schwinger's exact result for an open pipe, in
  strength and in phase, so each resonator's first resonance is where it was cut (it was 2–8 % flat
  on the cylinders from C2 to C6, and up to 16 % on the funnels and 19 % on the apples). The
  formants are higher and sharper, and the regal a little brighter.
- **Every reed is recut and retuned** in its corrected resonator, by a voicer that follows it
  through the wind in finer steps, so that fewer slip to another beat. The levels are where they
  were, within about 1 dB on average over each octave.
- **In tune from the first press at any pitch and in any temperament.** A key tuned between the
  voicer's semitones could start tens of cents off and come right only when it was played again.
- **The resonator view** draws the impedance with the same open end.
- Its views have plain words on Basic and every axis named on Advanced, where you can choose how slowly a cycle runs, a linear impedance, and the span of time.

## 2026-12-25 — 2d CFTs' answer time above the keys; 2d CFTs that answer: Canon; 2d CFTs that answer: Fusion; 2d CFTs that answer: Mirror; a primary and its mirror image on one key of 2d CFTs; one ring for every primary on 2d CFTs; 2d CFTs' settings as a tree; 2d CFTs’ mode panel, and an arpeggio; choosing what faders and MPE move, and seeing it on the sliders; 2d CFTs' How it works folds after Where to start; half-pedalling: a continuous sustain pedal rests the dampers part way; idle instruments cost nothing, and the Ondes Martenot’s growing offset; ⓘ buttons open a small window, one at a time; MPE and faders in the plugins; play along with a song: it waits for you; presets revisited on every instrument; the mod wheel and Slide keep the preset, All Notes Off keeps the pedal, 2d CFTs' presets under headings, a search that knows other names; the key you press shows even when it plays nothing; where to begin, and what is new, on the front page; Forte's version in the front page's corner; views you can change on every instrument; views you can change

### Forte 0.63.0
- The row of controls above the keys makes room when one of them comes or goes with the settings.
- A key's name wider than the key (2d CFTs' 13/12±, W+W̄) goes on to another line instead of being cut
  off, stands clear of the C labels on a phone held sideways, and is dark on a lit black key.
- **Choose what each fader and each way of touching a key moves:** a new group of Controls on every instrument, *MPE and faders* (press its toggle), and the Seaboard RISE's panel have a dropdown for faders 1, 2 and 3, the pad's X and Y, and Strike, Glide, Slide, Press and Lift. A fader takes any control or none. A dimension keeps what the instrument gives it, or moves any slider for every note at once, as far as you set. Kept in the browser for each instrument, whatever the preset.
- **See what MPE is moving:** a bright line on a slider shows where a slide, a press or a glide has taken it, one for each finger that moves it alone, and its value reads what it is now; the slider's cap stays where you set it.
- A fader on a dropdown goes through the options the other settings leave it.
- The RISE's panel keeps its width as the faders' values change.
- **Long notes fold.** In a How it works with a *Where to start* section, what comes after it is a short
  list of headings, each opening its own text, with a button that opens every section at once. The
  contents, and the section numbers in *Where to start*, open what they point at.
- **A sustain pedal that sends how far down it is can be half pressed**, on the site, in Combinations
  and in the plugins. The ten instruments whose pedal lifts felts off what they damp (below) take its
  place; the others switch at half way, as before. The pedal above the keys goes down as far as yours,
  and a song from a MIDI file plays its part pedalling.
- `tools/release.mjs` refuses an option it doesn’t know, which made the release until now.
- **An ⓘ opens its explanation in a small window over the page** instead of making room for it in the
  page, so no control or view moves or changes size. It opens beside what it explains and off the
  keys, on every page, in the drawers and in the plugins' views, and only one is open at a time.
  It stays while you play and while you use the control or the view it explains, and closes with ✕,
  Escape, the same ⓘ or a press anywhere else.
- **On a phone held sideways the controls' bar no longer covers the first controls** (and their ⓘs) of
  the Controls panel. It sat a header's height too low.
- **The plugins' windows have *MPE and faders* too:** a card, last among the controls, that chooses what faders 1, 2 and 3, the pad's X and Y, and Strike, Glide, Slide, Press and Lift move, as the pages have it. The choices are saved with the song; in the Forte app each instrument keeps its own.
- **And the marks:** a bright line on each slider where a finger has taken it, its value reading what it is there.
- **Your part, on the Songs card.** Choose *The tune* or *Every note*, and the song waits for you: the keys to
  play next are ringed on the keyboard and named on the card, with the computer keys' letters, and the
  song goes on once you have played them, playing the rest itself. It works with Forte's six songs and any
  MIDI file, on every instrument and on Combinations, from the screen, the computer's keys or a MIDI
  keyboard.
- On a phone, the song list folds away while you play along, so the card never covers the keys.
- **Many more presets, under headings, on every instrument**: 2,408 on 67 instruments, where there were
  873. The instrument’s own come first (its stops, its makers, its real machines), then voices to play,
  other ways to play and to build it, physics to hear, and what could never be built. Many old ones are
  kept, some renamed or retuned, and those that said the same thing twice are gone.
- **A preset’s pitch, temperament or room no longer stays on after it**: a preset that sets one of the
  settings the others leave alone (the pitch, the temperament, the venue, the room…) only borrows it, and
  the next preset puts it back as you had it, unless you have moved it since. The same on the pages, on
  Combinations and in the plugins.
- In the plugins Morph leaves those settings alone, as it does on the pages, even where one of its two
  presets sets them.
- The halls’ reverb stays finite at sample rates under 11.3 kHz, which a plugin host may ask for.
- **The mod wheel and Slide start from where their control stands**, as a preset or a hand left it.
  They started from its default, so the first touch of the wheel, or the first movement of a finger
  along a Seaboard's key, threw away what the preset had set: *Self-dual point* on 2d CFTs jumped from
  R = 1 to 1.64. That was 207 presets on 55 instruments for the wheel, and 167 on 53 for Slide. The
  wheel fully down comes back to the preset's value, in the plugins too, and in a song saved with the
  wheel up.
- **All Notes Off lets the keys go and leaves the rest alone.** Some keyboards and sequencers send it
  (CC123) whenever the last key comes up, and it silenced everything at once: strings ringing
  under the pedal, bells still sounding. It is now the note-offs it stands for, so a pedal that is
  down goes on holding. All Sound Off (CC120) still silences at once, and Reset All Controllers
  (CC121) now also brings the pedals, the pitch bend and the pressure back to rest.
- **The front page's search knows other names**: glockenspiel finds the Celesta, theremin the Ondes
  Martenot, church the Pipe Organ, choir the Singing Voice, neutrino Project 8 and CUORE.
- **A preset can have a heading** in the Presets, Morph and Combinations menus and in the plugins'
  window, for an instrument with many; a long list keeps the heading in sight as it scrolls.
- **Settings changed just before leaving a page are kept.** A page that a phone closed within a
  second of a change, or that was opened in a second tab in that second, was taken for one that had
  frozen, and started from the defaults.
- **Hold no longer latches a key that made no sound** (one that plays nothing, or out of range).
- **Play, Stop, Play on a song while the audio starts** no longer plays the song twice over itself.
- The Venue dial's "Cathedral" no longer covers its dot, the computer keys' letters on the
  Combinations page's keys stand clear of the coloured bands, and the Songs panel's speed fits
  beside its arrow.
- **A key held that plays nothing now shows where it is:** hatched and outlined, with its note's name, where a sounding key is lit. It is so for a key outside an instrument's range or its closed compass, one past the last primary on 2d CFTs' Primaries keyboard, and one between the instruments' keys in a combination (which lit as if it played). A key that is off the screen is named at the edge of the keyboard it lies beyond, and the overview above the keys shows it in grey. From the computer keys, a finger or MIDI.
- **The plugins' window and the Forte app mark them too**, from MIDI as well, and say so when a key plays nothing with the settings as they are.
- **Start here.** The front page opens with six instruments to begin with, far apart in sound: the Ribbon
  Piano, Tine Piano, Viola Organista, Gong Keyboard, Black-Hole Keyboard and RF Cavity Bells, each with
  a line on why and a Listen button. Choosing a tab, searching or filtering puts the row away.
- **New.** An instrument is marked New on its card, and named under Start here, for the six weeks after
  its first release.
- **The version, where you can see it.** The front page shows Forte's version in its upper right corner,
  linked to the changelog. It was only in the footer and in About Forte.
- **Every instrument now has a view you can change**: rings to drag, things to tap and notes to press on the
  26 instruments that had none. A ring stays under the pointer in a view that fits its scale to what it shows, which
  fits itself again when you let go (`shared/handles.js`).
- **Change the instrument in its pictures**: where a view draws something a control sets, take hold of it
  there. Drag a white ring and its control moves, tap a figure, a level or a theory to choose it, press a
  drawn note to play it. A hand beside the view’s title says what it offers and lights it up, the control’s
  name and value show by the pointer, and a double click on a ring puts the control back to its default. On 42
  instruments (`shared/handles.js`).
- In the plugins’ windows too, through the Views pane, where the DAW can record it.
- The Views pane now follows the window’s own sliders as they are moved.

### Ribbon Piano 0.18.0
- **Half-pedalling.** Part way down, the pedal leaves some of the dampers' weight on the strings: the
  notes die away slowly instead of stopping, and the other strings ring along less.
- 44 presets, where there were 16, under six headings: *Voices to play*, *Built another way*, *Bars and
  ribbons for strings*, *Played another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the hammer along the string.

### Harpsichord 0.14.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 50 presets, where there were 22, under six headings: *Voices to play*, *Stops and registrations*,
  *Schools and makers*, *Virginals*, *Lute-harpsichords*, *Physics to hear*.
- **In the views**: drag a row’s jacks nearer the nut or farther off.

### Pipe Organ 0.12.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 46 presets, where there were 17, under five headings: *Registrations*, *Organs of other times and
  places*, *The wind and the key*, *The voicer’s bench*, *Overblowing, and what the ear adds*.
- The Mouth cut-up’s hint no longer says that a high mouth is flat: it is a little sharp.
- **In the views**: drag the labium’s edge: along the jet to cut the mouth up higher, across it to set the edge off
  the jet.

### Free-Reed Organ 0.12.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 47 presets, where there were 17, under six headings: *Voices to play*, *Harmoniums and reed organs*,
  *Accordions and concertinas*, *The bellows and the key*, *The reed voicer’s bench*, *Physics to hear*.
- **In the views**: drag the tongue’s tip to set the reed nearer its slot or farther off, and the wind’s trace to
  change the pressure.

### Vibraphone 0.15.0
- **Half-pedalling**, with a continuous pedal: a note let go dies away slowly instead of stopping. The
  bar's view draws the damper as far off it as it is.
- 35 presets, where there were 14, under six headings: *Voices to play*, *From the instrument’s history*,
  *Built another way*, *Played another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the mallet along the bar, and tap the disc to stop or start the motor.

### Carillon 0.11.0
- 30 presets, where there were 13, under six headings: *Voices to play*, *Bells of the past*, *Built
  another way*, *The clapper*, *Where you listen*, *Physics to hear*.
- **In the views**: drag the clapper up or down the bell, and the strike point and the listener round it.

### Celesta 0.10.0
- **Half-pedalling**, with a continuous pedal: a note let go dies away slowly instead of stopping. The
  bar's view draws the damper as far off it as it is.
- 32 presets, where there were 13, under six headings: *Voices to play*, *From the instrument’s history*,
  *Built another way*, *Played another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the hammer along the bar.

### Kalimba 0.9.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  10 % of a core and more, now 0.3 %.
- 29 presets, where there were 11, under six headings: *Voices to play*, *African lamellaphones*, *Bass
  boxes*, *Built another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the thumb and the bridge along the tine.

### Steel Pan 0.9.0
- 36 presets, where there were 12, under seven headings: *Voices to play*, *Pans of the band*, *The pan’s
  history*, *Played another way*, *Built another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: press a drawn note to play it, and drag where the stick lands on it.

### Hydraulis 0.4.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 37 presets, where there were 16, under four headings: *The ranks*, *Ancient organs and their tunings*,
  *Pumps, water and wind*, *Keys, slides and jets*.
- **In the views**: press a pipe to play it, and tap a rank’s name for its stopcock.

### Regal 0.3.0
- 42 presets, where there were 14, under five headings: *Voices to play*, *Regals great and small*, *What
  sits on the reed*, *Wind and pallets*, *The tongue cutter’s bench*.
- **In the views**: drag the tongue’s tip to curve it more, and the resonator’s end to lengthen it; tap the bellows to
  change how the wind is raised.

### Clavichord 0.4.0
- **Without the soundboard, a chord no longer spikes**: the two sides shared one high-pass, scaled by the
  chord’s left-right ratio, which ran away wherever the notes cancelled (up to 260 times full scale,
  held by the limiter). Each side now has its own.
- Costs nothing more once its notes have died away.
- 25 presets, where there were 10, under four headings: *Voices to play*, *Makers and regions*, *Played
  another way*, *Physics to hear*.
- The hint of Key and finger says what the mass does: a light key lets the note leak away, and sounds
  sharp in the bass.
- **In the views**: drag the force scale’s ring to press the key harder or lighter.

### Brass 0.4.0
- 37 presets, where there were 11, under six headings: *Trombone*, *Trumpet*, *Flugelhorn*, *Under a
  plunger*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the bell’s rim to widen it.

### Timpani and Tabla 0.4.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 39 presets, where there were 13, under five headings: *Timpani*, *Tabla*, *Other drums*, *Physics to
  hear*, *Beyond what could be built*.
- Two hints corrected: a bigger drum’s overtones spread wider above the note, not lower, and the dayan is
  tuned by its second harmonic.
- **In the views**: drag the strike point across the head, and the resting finger.

### Marimba and Xylophone 0.5.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 37 presets, where there were 15, under seven headings: *Marimba*, *Xylophone*, *Wooden bars around the
  world*, *Played another way*, *Built another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the mallet along the bar, and the tube under it.

### Gamelan 0.5.0
- 37 presets, where there were 15, under seven headings: *Bali*, *Java*, *Kettle gongs*, *The great
  gongs*, *In the keyboard’s twelve notes*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: press a drawn key to play it, and drag where the mallet lands.

### Cimbalom 0.4.0
- **Half-pedalling**, with a continuous pedal: the notes die away slowly instead of stopping, and a loud
  bass course is braked until its swing falls short of the damper bar, and then rings on.
- 31 presets, where there were 12, under five headings: *Voices to play*, *Dulcimer and its relatives*,
  *Played another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the hammer along the string.

### Musical Saw 0.4.0
- 32 presets, where there were 10, under four headings: *Voices to play*, *Struck, not bowed*, *Played
  another way*, *Physics to hear*.
- **In the views**: drag the bow or the mallet along the blade.

### Tubular Bells 0.5.0
- **Half-pedalling**, with a continuous pedal: a peal thins out slowly instead of stopping.
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 31 presets, where there were 12, under six headings: *Voices to play*, *Bells and chimes of the past*,
  *Mallets and touch*, *Tubes built another way*, *Where you listen*, *Beyond what could be built*.
- **In the views**: press a drawn tube to play it, and drag the mallet down it.

### Fortepiano 0.2.0
- **The damper lever part way**, with a continuous pedal: the notes die away slowly instead of stopping.
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  100 % of a core ten seconds after the last note, now 0.05 %.
- 41 presets, where there were 14, under six headings: *Voices to play*, *Makers and dates*, *Built
  another way*, *Played another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the hammer along the string.

### Electric Grand 0.16.0
- **Half-pedalling.** Part way down, the pedal leaves some of the dampers' weight on the strings. Near
  where they clear, a loud bass note is braked until its swing falls short of the felts and then rings
  on, as measured on a grand piano.
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  5 % of a core, now 0.15 %.
- 40 presets, where there were 14, under five headings: *Voices to play*, *Acoustic pianos from the same
  strings*, *Built another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the hammer along the string.

### Tonewheel Organ 0.15.0
- 46 presets, where there were 12, under six headings: *Jazz, gospel and rock*, *Orchestral and theatre
  registrations*, *Percussion alone*, *The rotating speaker and the scanner*, *Wheels, wires and keys*,
  *Physics to hear*.
- **In the views**: drag the right microphone to move the pair nearer the Leslie, farther off, wider or closer
  together, and tap the cabinet to change its speed.
- The Leslie’s view explains itself behind an ⓘ, as the others do.

### Tine Piano 0.17.0
- **Half-pedalling**, with a continuous pedal: a note let go dies away slowly instead of stopping.
- At Medium and Low quality, a key struck again with Slide moved played with the wrong mix of partials
  once the note had rung a while. It plays as at High.
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  13 % of a core, now 0.2 %.
- 40 presets, where there were 12, under five headings: *Voices to play*, *Years and models*, *Built
  another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the pickup, the tuning spring and the hammer.

### Reed Piano 0.16.0
- **Half-pedalling**, with a continuous pedal: a note let go dies away slowly instead of stopping.
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  13 % of a core, now 0.2 %.
- 37 presets, where there were 12, under five headings: *Voices to play*, *Years and models*, *Built
  another way*, *Physics to hear*, *Beyond what could be built*.
- **In the views**: drag the reed’s rest height and the hammer.

### Tangent Clavier 0.12.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  3 % of a core, now 0.03 %.
- 38 presets, where there were 12, under four headings: *Voices to play*, *Tabs and pickups*, *Mutes, tips
  and wear*, *Physics to hear*.
- **In the views**: drag either pickup, or the mute felt, along the string.

### Sticky-Pad Piano 0.15.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  8 % of a core, now 0.2 %.
- 31 presets, where there were 12, under four headings: *Voices to play*, *Models and years*, *Pads and
  reeds*, *Physics to hear*.
- **In the views**: drag the pickup nearer the reed or farther off.

### Trautonium 0.7.0
- 43 presets, where there were 14, under six headings: *Voices to play*, *Undertones*, *Vowels and
  instruments*, *The wire*, *Sounds for film*, *The lamp and its circuits*.
- The Supply voltage’s hint and How it works no longer promise a darker sound near 90 V: the ramp bends,
  but the ear hardly tells.
- **In the views**: drag a circuit’s peak to tune it and set its level.

### Telharmonium 0.5.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 39 presets, where there were 17, under six headings: *Voices to play*, *Imitating the orchestra*, *The
  machines, 1901 to 1911*, *Down the wire*, *Shafts, relays and motor*, *What the harmonics do*.
- **In the views**: tap a harmonic’s bus at a height to set its stop there, or at its foot to shut it.

### Magnetic Resonator Piano 0.4.0
- **Half-pedalling**, with a continuous pedal: a note let go dies away slowly instead of stopping.
- 35 presets, where there were 10, under five headings: *Voices to play*, *Magnets and strings before it*,
  *One harmonic at a time*, *Played another way*, *Physics to hear*.
- The Phase error’s hint says how soon a note driven backwards dies: in half the time.
- **In the views**: drag the driving coil along the string.

### Ondes Martenot 0.4.0
- **No more creeping offset** (issue 394, thank you Basic-hash): the palme’s highest strings gained a
  little at 0 Hz each time round, so after any note an inaudible offset grew without end, past full
  scale within a minute at 44.1 kHz. Every string’s loop now loses at every frequency, and the highest
  ones ring for the time set. The amplifier’s output transformer (a 10 Hz high-pass) keeps the
  detector’s own offset from the diffuseurs; the lowest A is half a decibel quieter for it.
- Costs nothing more once its notes have died away.
- 39 presets, where there were 12, under five headings: *Voices to play*, *Timbres from the drawer*,
  *Martenot’s loudspeakers*, *On the ribbon*, *Valves near 100 kHz*.
- **In the views**: tap a diffuseur to switch it on or off.

### Cellulophone 0.5.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  3 % of a core, now 0.6 %.
- 42 presets, where there were 17, under five headings: *Toulon’s screens*, *Voices to play*, *Discs and
  motor*, *Slots, light and cell*, *Amplifier and loudspeaker*.
- **In the views**: press a ring of the disc to play its note.

### Viola Organista 0.14.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 33 presets, where there were 12, under five headings: *Voices to play*, *From the instrument’s history*,
  *Played another way*, *Built another way*, *Physics to hear*.
- **In the views**: drag the wheel’s ring along the string, or drag in the bow maps to change the force
  with it.

### Glass Armonica 0.13.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 34 presets, where there were 12, under five headings: *Voices to play*, *Glasses of the past*, *Played
  another way*, *Built another way*, *Physics to hear*.
- **In the views**: drag V to turn the glass faster or slower, and one of the doublet’s lines to make the bowl more or
  less uneven.

### Clavicylinder 0.7.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  18 % of a core, now 0.3 %.
- 32 presets, where there were 12, under five headings: *Voices to play*, *As its first listeners heard
  it*, *Played another way*, *Built another way*, *Physics to hear*.
- **In the views**: drag a cord to tie the bar off its nodes, the cloth to rub it elsewhere, and V to turn the
  cylinder faster or slower.

### Hurdy-Gurdy 0.5.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 41 presets, where there were 14, under six headings: *Tunes and drones*, *Rhythms of the wrist*, *The
  chien, set another way*, *Strings, rosin and wood*, *Physics to hear*, *Beyond what could be built*.
- How it works gives the wheel’s speed right: 57 cm/s at 1.2 turns a second.
- **In the views**: drag the wheel along the strings, and tap a string to hook it on or off.

### Clavecin électrique 0.2.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 35 presets, where there were 15, under five headings: *Voices to play*, *Electric bells of the past*,
  *The charge*, *Clappers and bells*, *Physics to hear*.
- **In the views**: press a pair of bells to play it, and drag the clapper up them.

### Steam Calliope 0.2.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 38 presets, where there were 15, under five headings: *On the river*, *Voices to play*, *Steam and
  boiler*, *At the valves*, *Bells and lips*.
- **In the views**: press a whistle to sound it.

### Pyrophone 0.13.0
- 32 presets, where there were 10, under five headings: *Voices to play*, *Singing flames of the past*,
  *Where the flame sits*, *Built another way*, *Physics to hear*.
- **In the views**: drag the flame up or down the tube.

### Singing Arc 0.11.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 31 presets, where there were 14, under five headings: *Voices to play*, *Lamps of the past*, *The arc
  itself*, *The circuit*, *The talking arc*.
- **In the views**: drag the operating point to set the current and the gap together, or a carbon to open the gap.

### Singing Voice 0.5.0
- 41 presets, where there were 12, under five headings: *Singers*, *Voices to play*, *Ways of singing*,
  *Physics to hear*, *Beyond a human throat*.
- **In the views**: drag the dot across the vowel chart, or tap a vowel.

### Cristal Baschet 0.5.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 33 presets, where there were 14, under four headings: *Voices to play*, *Played another way*, *Built
  another way*, *Physics to hear*.
- **In the views**: drag the clamp up or down the stem.

### Huygens Keyboard 0.13.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 32 presets, where there were 11, under four headings: *How strongly the lamps pull*, *Voices to play*,
  *Out of tune, then pulled in*, *The circuit on the bench*.
- **In the views**: drag the coupling up and down the map of tongues.

### Gong Keyboard 0.15.0
- 42 presets, where there were 12, under eight headings: *Gongs and tam-tams*, *Opera gongs*, *Small gongs
  and plates*, *Voices to play*, *Built another way*, *Played another way*, *Physics to hear*, *Beyond
  what could be built*.
- **In the views**: drag the mallet across the gong, and the heavy axis round it.

### Black-Hole Keyboard 0.14.0
- 33 presets, where there were 13, under five headings: *Real black holes*, *Bells to play*, *Where you
  stand*, *Physics to hear*, *Beyond any merger*.
- **In the views**: drag the fundamental along its line to spin the hole up or down, and yourself round the hole to
  look at it from another angle.
- The black hole’s view explains itself behind an ⓘ, as the others do.

### Quantum Keyboard 0.13.0
- 40 presets, where there were 13, under five headings: *The wells*, *Real molecules, atoms and neutrons*,
  *Voices to play*, *Revivals, quick and slow*, *Physics to hear*.
- **In the views**: drag the packet up or down the Morse well, and the first revival to give it more or fewer beats.

### Bubble Organ 0.11.0
- 40 presets, where there were 17, under five headings: *Voices to play*, *Brooks and drips*, *Gases and
  liquids*, *Depth and pressure*, *Physics to hear*.
- **In the views**: press a nozzle to blow its bubbles, and drag the water’s surface to fill the tank or drain it.

### Spring Keyboard 0.11.0
- 39 presets, where there were 12, under seven headings: *Voices to play*, *Springs you know*, *Reverb
  tanks*, *Built another way*, *Played another way*, *Physics to hear*, *Slinkys*.
- **In the views**: drag F_C for a thicker or a thinner wire.

### Star Keyboard 0.10.0
- 31 presets, where there were 13, under four headings: *Kinds of star*, *Voices to play*, *Watching a
  star turn*, *Convection and flares*.
- **In the views**: drag the pole to tilt the star; tap a mode to look at it, as before.

### Wind Harp 0.10.0
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  5 % of a core after three minutes, now 0.1 %.
- 29 presets, where there were 8, under four headings: *Voices to play*, *Harps of the past*, *The wind*,
  *The strings*.
- **In the views**: drag the wind along the map’s axis.

### Storage Ring 0.8.0
- 37 presets, where there were 10, under five headings: *Kicked beams*, *Voices to play*, *Real machines*,
  *The tune*, *The bunch and the pickup*.
- **In the views**: drag the next bunch’s kick along the axis.

### RF Cavity Bells 0.7.0
- 36 presets, where there were 12, under five headings: *Real cavities*, *Voices to play*, *Built another
  way*, *The beam*, *The walls: heat, force and quench*.
- **In the views**: drag the beam farther off the axis.

### Collider Showers 0.7.0
- 36 presets, where there were 14, under five headings: *What strikes the crystal*, *Voices to play*,
  *Where it strikes*, *The crystal*, *The sensor*.
- **In the views**: drag where the particle enters the crystals.

### Whistlers 0.7.0
- 34 presets, where there were 12, under six headings: *Whistlers to play*, *Heard on Earth*, *Echoes and
  paths*, *The plasma*, *Tweeks and the crack*, *Chorus at dawn*.
- **In the views**: drag the plasmapause, in or out and up or down for how dense the plasma is.

### Early Universe 0.8.0
- 28 presets, where there were 14, under five headings: *Our universe and others*, *Voices to play*, *One
  ingredient at a time*, *Inside the plasma*, *Physics to hear*.
- **In the views**: drag equality earlier or later for more or less dark matter.

### Hydrogen Lamp 0.7.0
- 50 presets, where there were 24, under seven headings: *Hydrogen*, *In the sky and the laboratory*,
  *Lifted by a laser*, *Voices to play*, *Helium*, *Molecular hydrogen*, *Slow motion and α*.
- **In the views**: tap a level to pump the atoms to it with a laser.

### Project 8 0.7.0
- 25 presets, where there were 11, under four headings: *The experiment*, *Voices to play*, *The trap and
  the gas*, *Physics to hear*.
- **In the views**: drag the trap’s wall out for a longer trap and up for a deeper one; tap krypton’s line or the
  endpoint to take the electrons from there, or drag an energy of your own.

### ABRACADABRA 0.9.0
- 23 presets, where there were 9, under three headings: *The experiment*, *Voices to play*, *The dark
  matter’s wind*.
- **In the views**: drag this universe’s line to change the coupling, and the noise floor to make the SQUID quieter or
  noisier.

### TESS 0.6.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 24 presets, where there were 10, under three headings: *Planets round other stars*, *Voices to play*,
  *The light curve*.
- **In the views**: drag the planet’s path across the star, and its edge to size it.

### CUORE 0.7.0
- Costs nothing more once its notes have died away (on Intel and AMD processors).
- 22 presets, where there were 10, under three headings: *Real crystals and runs*, *Voices to play*, *Heat
  in, heat out*.
- The Crystal side’s hint gives Cuoricino’s small crystals their size, 3 × 3 × 6 cm.
- **In the views**: drag the pulse’s peak to change the energy each pulse leaves.

### Ion Chain 0.4.0
- 41 presets, where there were 12, under six headings: *Chains of ions*, *Real traps*, *Voices to play*,
  *Tuned crystals: bells and chords*, *Laser and electrodes*, *Off the line*.
- **In the views**: drag the laser along the chain, and turn its beam.

### Chladni Plate 0.5.0
- 35 presets, where there were 11, under five headings: *Figures in the sand*, *Voices to play*,
  *Chladni’s plates and others*, *Under the bow*, *Modes that fight*.
- **In the views**: drag the bow along the plate’s edge, or tap a figure to bow it.

### Birdsong 0.4.0
- 44 presets, where there were 12, under six headings: *Birds*, *Voices to play*, *Syllables*, *How a note
  is born*, *The mouth and the windpipe*, *Beyond a songbird*.
- **In the views**: drag the ring to change the tension and the breath together.

### Ringing Planets 0.5.0
- 36 presets, where there were 11, under six headings: *Earth’s great quakes*, *Mars and the Moon*,
  *Voices to play*, *Where you listen*, *Physics to hear*, *Beyond real planets*.
- **In the views**: drag the quake deeper into the planet.

### Pulsars 0.5.0
- 34 presets, where there were 12, under five headings: *Pulsars to hear*, *Voices to play*, *Where the
  beam points*, *Across the Galaxy*, *The telescope*.
- **In the views**: drag the magnetic axis’s tilt, and the Earth across the beam.

### Singing Dunes 0.4.0
- 34 presets, where there were 11, under six headings: *Voices to play*, *Dunes and beaches*, *What the
  song is likened to*, *How the sand slides*, *Sand and water*, *The other theory: the dune’s layer*.
- **In the views**: press the line to play the note it gives there.

### NMR Spin Echo 0.6.0
- 31 presets, where there were 15, under six headings: *Molecules as chords*, *Voices to play*, *Echoes:
  use the pedal*, *Famous experiments and living tissue*, *Magnets, good and bad*, *Pulses and memory*.
- **In the views**: drag the side of the strongest line to spoil the field or sharpen it, and the dashed line to tip
  the spins farther or less.

### Breit-Wigner Keyboard 0.4.0
- 34 presets, where there were 13, under five headings: *Particles*, *Nuclei and atoms*, *Voices to play*,
  *Fed while held*, *How the width runs*.
- **In the views**: drag the line under the glass wider for a shorter life, or narrower.

### 2d CFTs 0.14.0
- **Answer after**, how long the ring waits before it answers you, is a slider above the keys in Fusion, Canon
  and Mirror, in Discover and in Perform, and in the row above the plugins' keyboard. It is still in The mode too.
- **Mode: Canon**, a second dialogue: play a phrase, pause, and the ring gives it back moved by one of the
  theory's own symmetries, a conformal map. **Dilated**: an interval and a tempo at once, since a conformal
  theory has no size of its own: an octave up is twice as fast. **Reversed**: the last note first.
  **Climbing**: the special conformal map, faster and higher as it goes, within each note too. **Inverted**: high
  for low, about a mirror key.
- Dilated and inverted answers can also come while you play, a second voice that follows Answer after behind.
- The Ring view draws your phrase and its answer as a piano roll, and the views and the keyboard follow the
  answer. It works with every theory and every probe, and in the plugins.
- Six canon presets, and a section in How it works (§22).
- **Mode: Fusion**, a dialogue with the theory, after Dan Tepfer's *Natural Machines*. The keyboard is
  Primaries', and the ring remembers: it holds a primary, each key you strike fuses with it, and a moment
  later the ring answers with one of the primaries the two can make, which it holds for your next note.
  The theory's fusion rules say which can come (on the Ising model σ × σ = 𝟙 + ε, and nothing else) and its
  quantum dimensions how often. Middle C, 𝟙, asks the ring what it holds.
- Answer after sets how long the ring waits, so that a phrase comes back in its own rhythm, Answer length
  how long it rings, and Within how far above the lightest primary it may reach.
- The Ring view shows the exchange: what was struck, everything it could have made, each as wide as its
  odds, and what came. The views and the keyboard follow the answers. It plays in the plugins too.
- Every theory answers but T, O, I and the generic one, whose rules are not built here.
- Six fusion presets, and a section in How it works (§21).
- **Mode: Mirror**, the third dialogue: each strike is answered by its dual. A ring at a temperature is a torus,
  and the theory can't tell its circumference from its inverse temperature. **S** exchanges them, so how
  hard you play sets the pitch of the answer: softly it is under your note, hard as much as two octaves over it.
  **ST** and **ST⁻¹** answer from the torus's two diagonals, never above the note and always bright, their images turned opposite ways.
- **T-dual**, on the circle, the Dirac fermion and the orbifold: a strike by momentum is answered by winding, R⁴ times as high, so
  the Radius sets the interval (an octave at R = 1.19) and moves the answer while your note stays put.
- The Ring view draws the torus and the loop that answers.
- Five mirror presets, and a section in How it works (§23).
- **On the Primaries keyboard a primary with spin and its mirror image share a key**, which strikes
  their sum, as T + T̄ is one (Jesse's idea). Two keys that differed only by a sign, 13/12⁺ and
  13/12⁻, are now one, 13/12±: a wave each way round the ring. The three-state Potts model has eight
  keys (W+W̄ and 9/5± among them) where it had ten, and the circle at R² = p/q has (p + 1)(q + 1)/2:
  six at R² = 3/2, where it had seven.
- The sum is exact on warm and turning rings too. On the warm orbifold, where a primary and its
  mirror image move the ring between the same states, their amplitudes add: at R = √2 the pair's
  spectrum is two Ising models' to a part in 10⁶.
- The keyboard off the rational radii reaches heavier primaries, as each pair takes one key.
- **Ring temperature under a Primary strike counts quanta of the theory's lightest state**, whichever
  primary strikes, so every primary strikes the same ring (Jesse asked why the circle's m = 2, n = 0
  went silent). Before, it counted quanta of the primary's own note, so a heavier primary struck a
  hotter ring: e^(2iX/R) one four times as hot as e^(iX/R)'s. A warm ring screens a pickup away from
  the strike, by about e^(−4πh̄Tx) along the light cone, so at R = 1, one quantum warm, e^(2iX/R)
  60° round fell 200 dB under its strike point; it is now 47 dB under.
- The Ring temperature hint and How it works (§8) say how heat screens a pickup away from the strike,
  and what it does not screen (T + T̄ and chiral currents such as J⁺).
- The warm J⁺, orbifold cosine and τ presets are set to the new count (τ's 4 quanta of σ's are 4/9
  of a quantum of its own, cooler than before: the slider stops at 4).
- **Any slider can be moved freely.** The menus now choose what the ring is, and the sliders only move
  within that: no slider hides another setting, takes away a menu's choice, or makes the sound jump by
  crossing into a place where another setting stops making sense. Before, 19 of them could (m leaving the
  Ising model took its mass and its warm σ away, the Radius leaving √2 the Dirac fermion's mass, Gauge
  leaving 0 the Probe, a brane reaching the end of the orbifold its twisted lines). A setting that is
  hidden does nothing until it shows again.
- **Free fermions**, a new family: the Ising model and the Dirac fermion, with a **Criticality** menu that
  gives them a mass, or on the Dirac fermion a mass and a flux together. The Mass slider lives there.
- **Circle, gauged toward its orbifold**, a new family: the Radius and the Gauge slider.
- On the orbifold a brane has a **Place**: stuck at either end of the segment, a fractional brane with its
  twisted lines, or free, where its position moves it the whole way without a jump. Heard S-dual, only the
  stuck ones are offered.
- The orbifold's lightest operator is σ at every radius, and a cosine struck into a warm ring cools it as
  the Radius takes it toward h = 3/2, instead of all at once there.
- A strip's brane positions move its lines and no longer its pitch, and a fast Rotation under a flux stops
  short of where the ring would drop from line to line.
- A struck ring with more than 96 lines plays the ones the pickups hear loudest, not the ones struck
  hardest, so a line you hear no longer drops out as the Radius moves; and a heavy primary's lines fade out
  toward the top of the spectrum instead of ending there.
- Rational lock is a menu.
- S-dual, a strip with Neumann ends no longer falls silent on a soft strike.
- **The mode**, a group of its own at the top of the controls, holds how the keyboard plays the theory
  (Jesse’s ask): Ring sizes and Primaries, which were The theory’s Keys, and the new Arpeggio. The Ring
  note is there too. A song or link saved with Keys on Primaries opens in Ring sizes.
- **Arpeggio**: held keys climb the theory’s spectrum. Every held key is a ring of its own, and the
  theory’s primaries strike the held rings one after another, lightest first, each at its Δ over the
  lightest’s times the key’s note. Steps sets the rate, Order the way through (up, down, up and down,
  random, or by heat: each primary as often as a ring at the Ring temperature holds it), Primaries how
  many, Within how many octaves above the key they may reach, and Step length how long each rings. The
  pedal keeps it going. It plays in the plugins too, and the views follow each step.
- Six arpeggio presets, and a section in How it works (§20).
- **Slide's choices are in *MPE and faders*:** each ring's own Rotation, Flux or Mass (was the MPE group's A slide moves), or any slider for every ring, the Radius among them; so can Glide, Press, Strike and Lift.
- The Rotation, Flux or Mass slider marks where each finger's slide has its ring.
- Its How it works, the longest at 31,000 words, opens on *Where to start*, with the rest folded by section.
- **The 88 presets are under twelve headings** (the catalog, primaries as keys, operators,
  quenches, open strips, black holes …). The groups are together now, so many presets' numbers
  change: a song that automates the Preset parameter, or a program change, plays another one.
- **How it works opens with Where to start**: seven presets in the order to try them, with what to
  listen for in each.
- The page, the front page and the plugin describe the whole instrument, not the c = 1 theories alone.
- The plugin tells its window which keys of the Primaries keyboard play nothing, so that they are marked when held.
- The views that choose (**Theory space**, **Ring**, **States**) show what can be dragged or tapped as every
  instrument’s do, with a label by the pointer, and work in the plugin’s window too.

## 2026-12-21 — primaries as keys on 2d CFTs

### Forte 0.62.0
- **Keys that are not all notes:** an instrument can name what each key plays on the keyboard and
  dim the keys that play nothing (`shared/keyboard.js` names, `shared/shell.js` keyNames); a press
  on a dimmed key says why instead of playing.

### 2d CFTs 0.13.0
- **Keys: Primaries** (Jesse's idea), the first control of The theory: one ring, sized by the new
  **Ring note** (the pitch of Δ = 1, 440 Hz by default), and each key one of the theory's
  primaries struck into it, sounding at Δ times the Ring note. 𝟙 is on middle C and strikes T + T̄;
  the primaries follow it up the keys, lightest first, each named on its key. A rational theory is
  a finite keyboard: the Ising model 3 keys (𝟙, σ, ε), the tricritical Ising model 6, the
  three-state Potts model 10, the A series m(m − 1)/2, the circle at R² = p/q pq + 1 (its extended
  algebra's 2pq classes) and the orbifold there pq + 4 (Dijkgraaf, Vafa, Verlinde and Verlinde's
  N + 7 primaries); elsewhere the 48 lightest take the keys up to C8. In this mode the Probe time
  is in periods of the Ring note, the Ring temperature in its quanta and the Cooling time a line
  at the Ring note's, so every key is the same ring; warm, the fusion rules are heard (Ising's σ
  gains its ⅞ line). A held key on the circle or the orbifold keeps its primary as the radius
  moves. The Probe, strip, mass, gauge, flux and pickup operators are hidden there.
- Seven presets at the end: the Ising, tricritical Ising and Potts keyboards, the circle at
  R² = 3/2, Ising² on the orbifold, a warm Ising ring, and the golden radius's endless keyboard.
- How it works §19 explains the keyboards and their checks; the plugins' window does not name or
  dim the keys yet.

## 2026-12-20 — held 2d CFTs notes follow the settings; the 2d CFTs' Λ probe, which hears c

### 2d CFTs 0.12.0
- **A ringing key follows every setting of its ring, not only the next strike.** Moving a brane’s position
  (a strip’s End a or End b, or the quench’s brane along the orbifold) as a key rings glides the brane there
  as the radius glides, and the lines move with it: on the circle the winding lines split as the two ends
  move apart. Probe time glides too, its lines reshaped as the new pulse would have left them, holding their
  energy.
- **The Family and its theory, the Shape, an end’s kind or Cardy state, the Probe, its operator and the
  quench’s boundary state** now make a ringing ring over into the one a strike would make now, holding the
  energy its lines hold: the old lines hold for 6 ms while the new ones swell in, then fade out over 10 ms,
  so there is no new strike and no hit. A heated ring made over is, line for line, the ring a strike of the
  new kind would have left. Before, these applied to the next strike only, and a key struck again after one
  changed let its old ring go as at key-up.
- The Ring view’s tags no longer turn dashed for “the next strike’s” ends or boundary state: the ringing ring
  has the controls’ own.
- **Probe: Λ**, the vacuum's next operator after T, Λ = (TT) − (3/10)∂²T, offered on every theory. T + T̄
  hears c only as a factor on every line, so it sounds alike at every c; Λ's strength is c(5c + 22)/10, and
  on the ring it carries (5c + 22)/60 of T with it, so c shapes its sound. Cold, it is bright at small c
  (its 6th harmonic loudest at c = 1) and darker the larger c is, close to T + T̄'s by c = 1000.
- On the generic theory Λ strikes a warm ring too, in both saddles: thermal AdS's lines by Zhu's
  recursion over the vacuum's family, the black hole's from the vacuum's at the dual temperature. Across
  the Hawking–Page point at c = 1000 the black hole brings its note and octave in. Elsewhere it strikes a
  cold ring (under a Flux, the circle's ground state). Three presets at the end of the list.
- How it works §18 has the physics; the tests check it against the Virasoro algebra's own trace over the
  vacuum's states and against an average over the black hole's continuum of primaries.

## 2026-12-20 — the 2d CFTs' pickups duplicated or mirrored; the 2d CFTs' strip ends in The ring; a note's slide goes both ways

### Forte 0.61.0
- **A note's own slide is signed, up the key or down:** MPE's CC74 (and a plugin host's per-note brightness) still moves nothing where the finger lands, but now sliding up the key and sliding down it move the note's control opposite ways. Up goes as the mod wheel goes up, as far as a slide went before; down goes as far the other way from the control's default (by equal ratios where the control is logarithmic), or to the end of its range where that is nearer. Before, a slide folded at the landing point, so a finger moving either way did the same. Where a control has no room below its default (the organs' pallets and key travel, the clavichord's bebung, the brass plunger, the Wind Harp's gust and the like), and on the Tangent Clavier, whose slide lays its felt on from none, down moves it as up does by default; **One-way slide**, a new setting in the MIDI devices drawer's MIDI settings and a plugin parameter beside MPE (saved, and kept by the Forte app across instruments), chooses Both ways (the default) or Up only, where sliding down such a control does nothing. The mod wheel is as it was: it has no middle. On the site and in the plugins alike (shared/mpe.js and forte/mpe.h `slideFrom`, shared/midi.js `slideValue`, the plugins' `slideMin`).
- The RISE's panel shows Slide signed, from the middle either way, as it shows Glide.

### Early Universe 0.7.0
- **A note's own baryons go down too:** sliding down the key lowers its ω_b from Planck's 0.0224 to 0.005 at the key's end, as far below in log ω_b as sliding up raises it to 0.1: the odd and even harmonics come level and the upper ones die sooner. The family of universes a slide plays now has seventeen, the knob's default in the middle, each still 21 % from the next.

### 2d CFTs 0.11.0
- **Pickups: Duplicate, Mirrored or Independent.** Duplicate gives the right pickup the left's angle (the
  other way round from the strike), read and operator; Mirrored makes it the left's mirror image across
  the strike point, reading the mirror of what the left reads (∂O ↔ ∂̄O, T ↔ T̄, ∂X ↔ ∂̄X, and ∂_θO and
  T − T̄ with the sign changed). Independent, the default, is as before. Duplicated or mirrored, the
  left pickup's controls set both, the right's are hidden, and dragging either in Ring moves both.
- Mirrored pickups on a still ring T + T̄ strikes hear exactly the same, so what tells them apart is what
  breaks the mirror: Rotation, or a spinning operator at the strike. Two presets show it.
- On an open strip, Ring keeps the pickups on the strip: 180° is an end, and a pickup can no longer be
  drawn or dragged past a or b into the cut.
- An open strip's two ends are now in The ring, under Shape: End a and End b, each a boundary
  condition (a brane and its position, or a Cardy state). They decide which states the strip has
  at all, so they belong with its shape. End a has controls of its own; it used to share the
  quench's.
- A quench's boundary state stays in The key, as the state the strike lets the ring go from, and
  shows only under a quench.
- **Up and down the key turn the ring opposite ways:** a note's own slide adds up to 60 % of v to the Rotation sliding up and takes as much away sliding down, so from rest its ring turns one way or the other, as a pickup away from the strike point hears. With A slide moves on Mass, up takes the Ising model toward T > T_c and down toward T < T_c (μ up to 2 either way); on Flux, up threads up to half a quantum more and down as much less (from no flux the two sound alike: a flux and its opposite give one spectrum).
- **A slide moves has a group of its own, MPE,** after The pickups, instead of sitting in The key. Where the theory offers nothing but the rotation, the group says what a slide does there.

## 2026-12-20 — a generic CFT at any central charge; the 2d CFTs' boundary conditions in the Ring view, and the struck primary circled; a silent pickup operator says why; Press on a quickly repeated note

### Forte 0.60.1
- **A note played again quickly presses as the first did, from an MPE controller:** a channel's pressure, bend and slide now move its note only until its note-off, as the MPE specification has it, and a note struck on a key that another channel still holds (a repeat whose note-off comes late, a second finger landing on the key) takes the key's expression from it. Before, the first note's channel went on steering the key, so its pressure falling as the finger lifted pulled the new note's press back to nothing. A note let go with its pressure still up leaves its key unpressed, and a pressure sent on a channel before its note-on is where the note starts. On the site and in the plugins alike (shared/mpe.js, forte/mpe.h), and for the notes the AU and VST3 wrappers hand over as note events too.
- **A finger leaning on an on-screen key stops pressing when it lifts** or glides to the next key, on every page and in the plugin window: the next note on that key used to start already pressed, so leaning into it did nothing more.

### 2d CFTs 0.10.0
- **Family: Generic, with a Central charge c from 1 to 1000:** the part of its spectrum every
  theory of central charge c has, the stress tensor's family over the vacuum and its modular S
  image (the continuum of primaries from Δ = (c − 1)/12, Liouville's density S₀(P)), struck by
  T + T̄, whose lines are exact in any theory. At large c it is three-dimensional gravity's
  (Hartman, Keller and Stoica): thermal AdS₃ cold, the BTZ black hole hot, and Hawking and Page's
  transition at kT = 1/2π, the sharper the larger c. Cold the note itself is missing at every c;
  it comes in with the black hole. c glides on a ringing key.
- **Theory space draws it as c against the Ring temperature,** shaded by the black hole's share
  and the Hawking–Page line dashed (a click sets both); **Spectral flow** draws its states against
  c, **States** its vacuum's family and the primaries' wedge.
- Three presets: c = 1000 either side of Hawking–Page, and c = 1 on it. README §17.
- **Ring shows the boundary conditions where they act, and changes them there:** under each end of an open strip a
  tag names its boundary condition, and a quench's boundary state |B⟩ has its tag in the middle of the ring, which
  is drawn held in it (dashed) until the strike lets it go. On a minimal model a tag steps through the theory's
  boundary states (tap, or ‹ and ›: Ising up, free, down; the three-state Potts model's eight for a quench). On the
  circle and the orbifold each end is a small dial of the target, the brane on it: drag it round to move the brane,
  tap its tag for Dirichlet or Neumann. A tag is dashed while the ringing ring has other ends than the next strike's.
- **Places round a circle are angles in degrees throughout:** Brane position and End b: brane position are now the
  angle φ = X/R round the target (a Neumann brane's Wilson line θ), 0° to 180°, as the pickups are round the ring,
  where they were fractions of πR (or of π). The two presets that set one keep their sound (90°, 72°).
- **States circles the primary that struck the ring** (Probe: a primary, the lightest too), at its own state (on the
  circle under a flux, its twisted states), and Theory space's Kac table circles its cells.
- The Lines and Ring readouts name a quench's boundary state.
- **A pickup's operator that hears nothing says why in its list:** with T + T̄ striking, ε on the Ising model is silent on a cold ring (and again on a hot one), the modulus on a cold ring without a Flux and at R = 1, the currents without a Flux and at half a quantum, and T − T̄ at the strike point and opposite it on a ring at rest: exact selection rules, so the Left operator and Right operator lists now name each one where it is silent, as "ε: silent on a cold ring", from the engine's own lines. The sound is unchanged; ⟨ε⟩ is now also tested against the free fermion's η(q)η(q̄)/2Z to all orders.

## 2026-12-20 — the 2d CFTs' controls by their physics, and the Ring view; Gauge: the 2d CFTs circle gauged part of the way to its orbifold; the S-dual channel in 2d CFTs; the 2d CFTs' open strip; the 2d CFTs' pickups each read the ring their own way; Light cone: a 2d CFTs quench spreads between the pickups; a key struck again with an operator is heard; warm operator probes on the 2d CFTs orbifold and Ising model; the 2d CFTs orbifold's excited twist field τ on a warm ring

### Forte 0.60.0
- **A slider that picks one of a few values clicks into each, on a scale that marks them** (`stops: true` on a
  parameter, or `stops(P)` for the values the other settings allow, shared/shell.js): its cap snaps to a stop,
  the arrow keys move a stop at a time, and a value between stops shows at the nearest. A slider made of a
  dropdown (`slider: true`) marks its options the same way.

### 2d CFTs 0.9.0
- **The controls in four groups, one part of the physics each:** The theory (with the Mass, since off
  criticality is another theory), The ring (flux, rotation, Ring temperature, cooling), The key (the probe and
  its operator or boundary state, probe time, strike energy, heater, damper, what a slide moves) and The pickups.
- **The Ring view:** the last key's ring from above, coloured by its temperature, with the strike point, the two
  pickups (drag the right one round, or tap the ring), a probe's energy running round it, arrows when it turns,
  the flux at its centre, a tick each correlation length under a mass, and its energy over the last ten seconds.
  Ring and Lines are the views that open first, and Perform's; Theory space waits in the Views bar.
- **Probe is a dropdown that offers what the theory has:** the modulus on the circle and the orbifold (∂X∂̄X)
  and on T, O and I (Σ JᵃJ̄ᵃ), a quench everywhere but T, O and I, and Heat alone under a mass. The lightest
  operator and any primary are one entry, "A primary".
- **Named primary:** the theory's primaries by name where they have one (σ and ε on the Ising model, the
  three-state Potts model's with its W currents, σ and τ on the orbifold, J⁺ at R = 1), each with its weights,
  starting with the lightest, which follows the radius.
- **Discrete sliders stop where the theory lets them:** Primary at the theory's own count, m on its series
  (the E series only at 11, 12, 17, 18, 29 and 30), the coset's l under c = 3/2, a Cardy state on its Kac table
  or graph, each stop marked.
- **Choose in the views:** click a theory in Theory space to play it (a point on a line plays that radius), a
  cell of the Kac table to strike with its primary, or a state in States to strike with its family's primary.
- Ring temperature's hint says where it shows: T + T̄ in every theory, the circle's modulus and primaries; the
  README explains why T + T̄ sounds alike in every theory, warm or cold.
- **Gauge, live on the circle.** The orbifold is the circle with its reflection X → −X gauged, a
  sum over the four ways a ℤ₂ gauge field can wind round the torus. Gauge weighs the three twisted
  ways by g, so the ring is (1 − g) Z_circle + g Z_orbifold at one temperature, modular invariant
  all the way: the states the reflection turns over fade, and the twisted strings come in, σ at
  Δ = ⅛ and its towers at 1⅛, 2⅛ …. The note stays the circle's lightest, so at R = 1 σ comes in
  two octaves under it, at R = 2 on it; at R = 1 Gauge all the way is the circle at R = 2.
- It glides as Radius does, turns with Rotation and has its S-dual channel. A gauged ring is heated
  and holds no flux or mass: Flux and Mass are hidden while it is up, and a slide turns the ring.
- Theory space draws the ring between the circle and its orbifold, States the two theories' states
  each lit by its share, and Spectral flow the twisted lines, from two octaves under the note.
- The tests check the mixture against the two theories' states, its modular invariance at every g,
  the orbifold at R = 1 against the circle at R = 2, the gauged ring's lines against its states,
  and the engine's sound against them. Three presets at the end of the list.
- **Channel: S-dual, the torus turned on its side.** A ring's partition function is modular
  invariant, Z(τ) = Z(−1/τ), so a ring at temperature T is the same torus as one at the dual
  temperature with space and time swapped: kT × kT′ = 1/(2πΔ_gap)² in quanta of the note. S-dual
  plays that ring, its lines the ring's own and its lightest on the key's note, at the strike's
  energy: a hard strike sounds plain, a soft one bright, and a held note brightens as it cools.
  Turning, each chiral half goes to its own dual and the ring turns the other way.
- **A quench heard as its strip, a strip as its quench.** A quench of a boundary state is the
  cylinder between two copies of it, whose other channel is the open strip with it at both ends,
  at β̃ = 2π²/β (Cardy's condition): S-dual, a quench plays that strip, and a strip with one
  boundary at both ends plays the quench from it.
- Channel is offered where there is a dual to hear: not under a flux, a mass or a probe, nor on a
  strip with two different ends. The views draw what is heard, and Lines says which channel it is.
- The tests check modular invariance in every theory over the channel's whole range, the dual
  ring's lines against its states summed at β′, both cylinders against each other's spectra, and
  the engine's sound against the model's lines. Four presets at the end of the list.
- **Shape: an open strip.** A key's ring cut open, a boundary state at each end, a and b, and its states the
  open strings stretched between them (Cardy): the representations the two ends fuse to, n_ab^i copies of each,
  with no spin. Each key's strip has its gap on the key's note, as a ring does, so the ends retune the chord
  above it. End a is the quench's boundary state (Boundary condition, Brane position, Cardy state r and s), end
  b the four End b controls under them. A strip is heated (Probe is hidden), mono, and has no rotation, flux or
  mass. Built on the minimal models (Verlinde's fusion numbers on the A series; Behrend, Pearce, Petkova and
  Zuber's on D and E, through their graphs' fusion matrices) and on the two c = 1 lines (D-branes: strings
  stretched w + δ times round between two Dirichlet or two Neumann ends, the half-integer twisted strings, 1/16 +
  K/2, between one of each; on the orbifold a bulk brane's strings reach b and b's image, a fractional brane's
  half a brane's). T, O, I and the theories past c = 1 have none, and play their ring.
- **Checked against Cardy's condition from the bulk's side:** every strip's partition function is the overlap of
  its two ends' boundary states (S and Rocha-Caridi's characters on the minimal models, the branes' phases on
  their momenta on c = 1, (1/√2)Π 1/(1 + q²ⁿ) between a Dirichlet and a Neumann end), and the Ising and Potts
  models' strips are the known ones (up to down ε, fixed to free σ, Potts A to B ψ, A to the mixed BC ε, free to
  free I + ψ + ψ†, A to new χ_1/40 + χ_21/40).
- **The views draw the strip:** Ring cut open at the bottom with its ends; Lines and Spectral flow name them;
  States its open strings by representation (or stretch) and Δ over the gap; Spectral flow its levels against R;
  String a sample of its open string between its branes.
- **Six presets:** the Ising strip up to down and free to free, the Potts strip between two fixed states, a
  tricritical Ising strip, a string stretched between two branes, and one held at one end and free at the other.
- **Two pickups, each its own way round** (from PhuzzBox's Conformal Ring): Left pickup and Right
  pickup, 0–180° from the strike point each way, in place of Pickups apart. A heated or quenched ring is
  the same all round, so there only how far apart they are matters, and the defaults sound as before.
- **A struck ring rings as a drum:** an operator's line now reaches each pickup coherently, its states
  of spin ±s standing round the ring as cos sθ, so a pickup on a line's node hears none of it (the
  energy density's odd lines at 90°). Before, the second pickup heard every line whole, only turned.
  The two pickups are levelled together, so the louder is as loud as one at the strike.
- **Left reads and Right reads:** under an operator each pickup reads it or a first descendant, ∂ₜO,
  ∂_θO, ∂O (its left movers) or ∂̄O (its right movers).
- **Left operator and Right operator:** with T + T̄ at the strike, each pickup can read an operator of
  its own and hear only what it shares with T + T̄: T − T̄, T and T̄ on every theory, the modulus
  ∂X∂̄X and the currents ∂X and ∂̄X on the circle, and ε on the Ising model, silent cold, loudest near a
  Ring temperature of 0.2 quanta and fading hot, so a theory's own operator tells it apart where T + T̄ alone cannot.
- In Ring, both pickups can be dragged, and the readout says what each reads; Lines draws each
  line as loud as the louder pickup hears it. Five presets and the tour show them.
- **Light cone, under a quench.** Let go from a boundary state, the ring is correlated only inside a
  light cone: points r apart come into step once the pair of quasiparticles from halfway between
  them reaches both, at t = r/2v, through Calabrese and Cardy's cross-ratio, a front as wide as τ₀.
  At v that is under a quarter of the note's period, so Light cone slows it to the time the front
  takes to reach pickups opposite each other. With the pickups apart a quench now starts wide, each
  line at a phase of its own between the ears, and draws into the middle as the front reaches
  them: sooner the closer they are, and more softly the softer the quench. With the pickups
  together, Light cone at 0 or in the S-dual channel it plays as before.
- Ring draws the front, white inside the ring, growing from halfway between the pickups until it
  meets them, and its readout says when it will.
- The tests check when the pickups come into step and how fast, the shorter way round, the restrike,
  the power kept and the cases that play as before, bit for bit. Three presets at the end of the
  list.
- **A key struck again with an operator is never quieter than that strike alone.** A ring struck
  with T + T̄, the modulus, the lightest operator or a primary loses its overtones faster than its
  note. Struck again as it rang, it was mixed with the new strike by the energy its note had kept,
  so a soft strike after a hard one took the old ring's age and came out up to 40 dB under the same
  strike on a quiet key (at the shortest Probe time; 9 dB at the default): the key seemed to have
  stopped. The new strike's energy now adds to what the ring's lines still hold.
- **The Heater goes by the same energy.** Pressed after a hard strike's overtones had gone, a
  probe's ring did nothing until its note had cooled to the heater's level. It now comes up to the
  heater's energy in 0.1 s, as a cold ring does, and holds there.
- **Operators strike a warm ring past the circle.** With Ring temperature above 0, the orbifold's
  modulus, lightest operator, twist field σ and cosines (up to h, h̄ ≤ 3/2 at the ring's radius),
  and the Ising model's σ and ε now hear the heat the ring holds, as the circle's operators do.
  Before, they struck a cold ring whatever its temperature. Ring temperature shows for them now.
- On the orbifold each sector of the partition function is heard at its share: the circle's states,
  their trace with the reflection, and the twisted sectors. σ takes each state of the lattice into
  the twisted sector and back, at ⅛ + K less that state's momentum and winding energy, so warm σ
  sounds the lattice round its note. On the Ising model σ's lines fall at 1, 7, 9, 15, 17 … × its
  note (7 × only warm, from the σ states the heat fills) and ε's at whole multiples.
- Still cold: the cosines past 3/2 (a Radius that takes one past cools it), the other minimal
  models' primaries, T, O, I and the theories past c = 1.
- The model is the shared 2D CFT model's new pin (jdthaler/2dcft, its warm probes). A warm ring past
  the circle makes its lines only as far as its pulse reaches them, and a warm orbifold's lightest
  operator, σ or cosine is recomputed every 32 chunks as its radius moves (its lines' pitches still
  follow every chunk).
- The tests check detailed balance line by line, the warm spectra going over to the cold families
  as the ring cools, σ at R = 1 against the circle's lightest operator at R = 2, Ring temperature
  against the engine, a moving ring's lines, and the engine's sound against the model's lines.
  Three presets at the end of the list.
- **τ strikes a warm ring.** The orbifold's excited twist field τ (h = h̄ = 9/16), σ excited by half
  a quantum each way, now hears the heat the ring holds, as σ does: the same lines as σ, the lattice's
  momenta and windings round the twisted sector, with τ's own shares. Ring temperature shows for it.
  Its correlator is σ's chiral blocks, each dressed by the double cover's twisted current
  (2α₋½ᾱ₋½σ), from the shared 2D CFT model's new pin.
- τ's ring is held at 1.5 quanta at most. Its note is 9 times σ's, so at one Ring temperature its
  ring is 9 times as hot, and past 1.5 its spectrum takes longer than a chunk can spare. As its radius
  moves its weights are recomputed every 64 chunks (σ's every 32); its lines' pitches still follow
  every chunk.
- The model computes a hot twist field's spectrum on at most 512 points (it was 1024). That halves
  its cost on the hottest rings and changes no line by more than 5 × 10⁻¹² of the whole.
- σ on the hottest rings is a little more accurate: the model computed the double cover's period
  near its cusp from a series that barely converged there (σ was off by up to 7 × 10⁻⁴).
- The tests check τ's detailed balance and its cold limit, τ at R = 1 against the circle's e^(3iX/2)
  at R = 2, Ring temperature against the engine, a moving ring's lines, τ's hold at 1.5 and its CPU.
  One preset at the end of the list.

## 2026-12-19 — the Dirac point's two masses in 2d CFTs; the 2d CFTs' model, shared with PhuzzBox; what a slide offers in 2d CFTs; plugin files named without accents

### Forte 0.59.0
- A parameter's dropdown can offer only the options the other settings leave room for, and show what
  a choice they leave no room for comes to, as the shortcuts' could (`offers` and `shows`,
  `shared/shell.js`); the parameter keeps its value for when there is room again.
- **Plugin files are named in plain ASCII:** an instrument whose name has an accent gets its plugin files, installer paths and archive entries named without it ("Clavecin electrique.vst3"), since Windows tools read non-ASCII paths in the ANSI code page and could not load the plugin. The name shown in hosts and menus keeps its accent.

### Clavecin électrique 0.1.1
- **The Windows plugins build and load:** the plugin files are named "Clavecin electrique", so the VST3 validator and Windows hosts find them.

### 2d CFTs 0.8.0
- **The Dirac point has a mass on each side now.** Right of 0 it keeps the mass it had, the circle's
  winding operator cos(R X̃): one vacuum, the note a fermion at rest. Left of 0 it takes the other,
  the momentum operator cos(2X/R), the mass ψ̄ψ that keeps the fermion's charge: two vacua, NS and R
  even, the note their tunnelling, as the Ising model's below T_c. Its states are cataloged by branch
  up to level 12 (4464 patterns in 126 groups).
- **Flux through the ring threads the left side.** The fermions' momenta shift by half the flux, the
  ground states' energies are the Casimir sums of modes at ℤ + x, (μ/π) Σ cos(2πnx) K₁(2πμn)/n, and
  on a large ring the note bends down as cos(πΦ/Φ₀), gone at half a quantum. The Flux control and A
  slide moves' Flux show there, and hide on the right, whose mass breaks what the flux twists. The
  Spectral flow and States views draw the left side under the flux.
- Two presets: the Dirac fermion's other mass, and a slide that threads a flux between its two vacua.
- The circle within 10⁻⁶ of √2 is played at √2: its lines that meet there are one line, not lines a
  hair apart summed with fixed random phases, and a mass gliding back to 0 there hands its lines on
  to the critical ring's without a jump in their loudness.
- The model of the ring (the catalog, the minimal models, the theories past c = 1, the ring in
  equilibrium and its probes) now lives in its own repository, the 2D CFT model, with its own
  tests, and both the 2d CFTs and PhuzzBox's Conformal Ring build from it. It sounds the same, to the
  last bit.
- **A slide moves offers what the theory has:** Rotation everywhere, Flux on the circle, Mass on the
  Ising model and the Dirac point, and it hides where the rotation is all there is. A choice kept
  from another theory that this one lacks shows Rotation, and a slide then turns the ring, in the
  page and the plugins alike, where it used to do nothing.
- **Flux through the ring hides under a mass at the Dirac point,** where the mass (the circle's
  winding operator) breaks the symmetry the flux threads, so that it did nothing there.

## 2026-12-19 — the D and E minimal models' boundary states; a mass off criticality; a lighter 2d CFTs; the RG flows in Theory space; the November audit's open issues; the steam calliope; the clavecin électrique; the Viennese fortepiano; Slide on the Ion Chain and the Early Universe; What to listen for on the five oldest instruments; names whole on a phone held sideways; fixes from the fourth site review; typeset quotes on the 2d CFTs; typeset quotes

### Forte 0.58.0
- **Every control has an ⓘ:** the 82 that had none now say what they do to the sound, each checked against its engine, and a test fails on a control added without one (#299). The template's Velocity has one too.
- **Back closes the front page's overlays:** About Forte, All Plugins and Credits each get a history entry of their own when opened from the page, so Back (a phone's above all) closes the overlay instead of leaving the site; closing one by its ×, its backdrop or Escape steps back over that entry, so none is left behind (#302).
- **The header's waves stop drawing once scrolled out of sight**, and start again when they come back (#303).
- **Combinations and the Credits have a sharing preview:** a picture and its tags, as every instrument has, made by `tools/make-previews.mjs` and checked by the site tests (#301).
- **A spectrogram's mode ticks sit just inside the picture**, clear of the frequency labels beside it, which they covered on the Gong Keyboard (#304).
- **The handle that shares the height between the views and the controls is 36 px tall for a finger**, reaching up over the views' edge (not down over the bar's buttons), and so is each part's link on Combinations; neither looks any different (#305).
- `tools/loudness.mjs` measures an instrument whose compass leaves out C4 at the nearest key it plays.
- The plugins' background builds (`forte/background.h`) can be asked whether a key's data is ready without asking for it to be built.
- On a phone held sideways, where a control's name in the keyboard bar would still be cut once ◀ ▶ are gone, the key size's − + go too (the keys keep the size set with the phone upright), and a name a fraction of a pixel too long counts as cut, as its ellipsis shows: 14 more pages show every name whole.
- The computer keys never start with a whole row out of the instrument's range: when an instrument's compass begins above the keys' first octave, they start where it does, as the octave keys already keep them.
- The front page's About says what Forte is now: the physics runs as C++ built to WebAssembly (and in the plugins), and the presets are in Global settings.
- Project 8 is filed under Ring out on the front page: each note fades as its electron cools and stops when it escapes, even with the key held.
- The Expression switches' explanations end in a full stop, as every other one does.
- On a phone held sideways, the keyboard bar gives up its ◀ ▶ when a control's name would be cut, as it already did for a pedal's button: eight more pages (among them the Ribbon Piano, Vibraphone, Celesta and Chladni Plate) show every name whole.
- The site test that keeps quotes typeset covers the 2d CFTs too.
- Every page writes typeset quotes, ’ and ‘, where it had straight ones: the front page, Global settings and the MIDI drawer, the toasts, Combinations, the credits, the link previews and the plugin window. How it works sets them in each README as it shows it. A foot or a prime (an organ's 16' stop, κ') stays straight. A site test keeps new text in line (node tools/apostrophes.mjs --fix).
- New on the front page: Fortepiano, Clavecin électrique and Steam Calliope.

### Ribbon Piano 0.17.1
- ⓘ hints for the 16 controls that had none.
- How it works has What to listen for, a guide to the demos, as every instrument's has.
- The computer keys' velocity is called Velocity (computer keys), as on every other instrument, and How it works' Simplifications are called that.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Harpsichord 0.13.1
- ⓘ hints for the 3 controls that had none.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Pipe Organ 0.11.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Free-Reed Organ 0.11.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Vibraphone 0.14.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Carillon 0.10.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Celesta 0.9.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Kalimba 0.8.1
- An ⓘ hint for the computer keys' Velocity.
- The computer keys start at C4, where the tines do: Z to M played nothing and warned that their keys were out of range.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Steel Pan 0.8.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Hydraulis 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Regal 0.2.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Clavichord 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Brass 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Timpani and Tabla 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Marimba and Xylophone 0.4.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Gamelan 0.4.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Cimbalom 0.3.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Musical Saw 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Tubular Bells 0.4.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Fortepiano 0.1.0
- **Mozart's piano, in the traditional section:** the Viennese fortepiano of Anton Walter (about 1790), five octaves and two notes, FF–g³, or all 88 keys with Full range. Tuned to A = 430 Hz by default.
- **Leather hammers of about a gram** (Giordano), hysteretic power-law springs (p = 3) far stiffer than a modern hammer's felt. A hammer this light is thrown off its strings by their own reflections (Hall 1986), so the blow lasts under 2 ms at c¹ and the leather's hardness matters less than felt does.
- **Thin strings on a Pythagorean scale,** brass to B and iron from c, two to a note (or three from c², or one everywhere), about 1200 kgf in all. The unisons share the bridge (Weinreich's beats and two-stage decay); tension modulation and longitudinal modes from the grand's engine; sympathetic strings when the dampers are up.
- **A 4 mm soundboard** that takes the strings' energy quickly: middle C falls about 26 dB in its first second (7 mm, a modern board's thickness: about 11 dB). Its modes and the radiation are solved as a plate heard at two microphones.
- **The moderator** on the left knee lever (CC67, the soft pedal): a strip of cloth slid between hammers and strings, a second lossy spring in series with the leather, so the blow is longer and softer and the note quieter and veiled. *Moderator cloth* sets its thickness. The right knee lever lifts the dampers (Space, the sustain pedal).
- **Views:** the blow in slow motion with the leather and the cloth, a mode table (string, tension as a share of the wire's strength, inharmonicity, tuning, hammer, bridge, unisons), the moderator's contact force and partials bare and through the cloth, the spectrum and spectrogram. A guided tour in six steps, six demos, fourteen presets, and the plugins and the Forte app have it too.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Electric Grand 0.15.1
- ⓘ hints for the 2 controls that had none.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Tonewheel Organ 0.14.1
- ⓘ hints for the 17 controls that had none.
- How it works has What to listen for, a guide to the demos, as every instrument's has.
- Panic says Silence everything, as on every page, and How it works calls what it leaves out Simplifications, as every instrument's does.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Tine Piano 0.16.1
- ⓘ hints for the 10 controls that had none.
- How it works has What to listen for, a guide to the demos, as every instrument's has.
- The computer keys' velocity is called Velocity (computer keys), as on every other instrument.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Reed Piano 0.15.1
- ⓘ hints for the 2 controls that had none.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Tangent Clavier 0.11.1
- An ⓘ hint for Mute engaged.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Sticky-Pad Piano 0.14.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Trautonium 0.6.0
- **No more DC in the output:** the mixture leaves through an output transformer, a first-order high-pass at 10 Hz. The formant circuits, which every discharge rings on the same side, left a held note off centre by up to 5 % of its peak at C4 and 29 % at C6; now by under 0.2 %, with the lowest A down half a decibel. A test checks it on every preset (#300).
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Telharmonium 0.4.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Magnetic Resonator Piano 0.3.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Ondes Martenot 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Cellulophone 0.4.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Viola Organista 0.13.1
- An ⓘ hint for Treadle rate.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Glass Armonica 0.12.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Clavicylinder 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Hurdy-Gurdy 0.4.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Clavecin électrique 0.1.0
- **Bells rung by electricity, in the experimental section:** Jean-Baptiste Delaborde's electric harpsichord of 1759, from his own account (*Le clavessin électrique*, 1761). Each of 25 notes, c² to c⁴ (all 88 keys with Full range), is a pair of bronze bells on a rod charged by a turning glass globe, with a brass clapper on silk between them. A key lifts a lever that puts the second bell to earth, so the clapper shuttles charge from one bell to the other. It strikes each in turn, a tremolo for as long as the key is held, with a spark at every stroke.
- **The shuttle from electrostatics:** the clapper takes the charge a sphere takes from a plane (π²/6 · 4πε₀r²E), is driven by the field and held back by gravity on its thread, and bounces off each bell with a Hertz blow. It will not start below about 4 kV. It strikes about 5 times a second at 4 kV and 12 at the default 14 kV. Past about 18.5 kV the sparks jump the whole gap before it can touch, and the bells fall silent under a crackle.
- **Sparks by the breakdown of air** (Kuffel, Zaengl & Kuffel's law for uniform gaps): the clapper hands its charge over a fraction of a millimetre before it lands, and the lever's spark to earth, the loudest, cracks as each key goes down. *Crack* sets how loud they sound, from silent up.
- **The charge runs down as you play.** The conductor holds 60 pF and the globe's current keeps it up. Every round trip of a clapper carries charge to earth, so with the globe still a chord slows, softens and stops within seconds. With a Leyden jar, as in Delaborde's third experiment, one charge lasts a minute. A damp day leaks the charge away. The mod wheel turns the globe.
- **Hemispherical bells** by the Carillon's finite elements, which tend to Rayleigh's thin hemisphere as their wall thins (checked against his §235 h). Each pair is tuned a few cents apart, so it beats.
- **Five dimensions:** Strike is how fast the key brings its lever over: a soft key starts the tremolo up to a sixth of a second later. Lift is how fast the lever falls back. Slide holds the lever short of earth, so the bell fills with charge and the tremolo tires and revives. Press turns the globe harder (off by default). Glide is a Doppler shift, the pair swinging toward you or away.
- **Views:** the bells on their rod to scale, with each clapper where the engine has it and a flash at every spark; the charge over the last ten seconds; a pair close up with its lever, and *In the dark* to show only the sparks, as Delaborde saw them; the spectrum and spectrogram. It comes with a guided tour in seven steps, six demos and fifteen presets, and it is in the plugins and the Forte app too.

### Steam Calliope 0.1.0
- **Whistles blown by steam, in the experimental section:** Joshua Stoddard's calliope (patented 1855) as the riverboats carried it, 32 whistles from c¹ to g³ like the Delta Queen's (Thomas J. Nichol, 1923), or all 88 keys with Full range. The steam is reduced to 40 psi in the manifold from a 100 psi boiler.
- **Each whistle is a stopped pipe blown by a steam jet.** The jet leaves the slot isentropically (γ = 1.135, choked above about 11 psi), spreads as a plane jet, and drives the bell's air column through the flue model of the Pipe Organ. The bell holds steam and the air the jet drags in, and sound travels about 20% faster in the hot mixture than in cold air, so the whistles are voiced and tuned warm.
- **Cold bells sound flat.** Steam condenses on a cold copper wall until the wall reaches its saturation temperature (IAPWS-IF97), so a bell that has stood idle sounds flat and climbs to pitch over about two seconds of blowing (a time constant of 2.3 s for 1 mm of copper), then cools again over minutes while it rests. *Bell wall*, *Heat from the manifold* and *Air temperature* set how far and how fast.
- **A chord draws the boiler down.** A boiler of 80 kg of water at 100 psi stores steam as heat (Clausius–Clapeyron); a held chord draws more than the fire makes, so its pressure falls, the reducing valve droops, and the line drops pressure with the flow. A small boiler or a narrow line makes chords sag at once, and the Pressures view draws the boiler, manifold, steam drawn and the fire for the last ten seconds.
- **Heard from a distance:** air absorption (ISO 9613-1) at the day's temperature and humidity takes the top off the whistles, and the reflection from the water combs the spectrum; on the deck, on the levee, across the river or five miles off.
- **Five dimensions:** Strike is how quickly the valve opens, Press (the pressure pedal) opens the reducing valve towards the boiler's pressure (louder and a little sharper), Slide is a valve held part open (quilling: softer and flatter), and Glide slides the whistle, bell and cup together, so it stays in voice. The mod wheel is the pressure pedal too.
- **Views:** the boiler, fire, valve, manifold and whistles drawn to scale and tinted by their wall temperature; the pressures over time; a whistle's cross-section with its jet; the spectrum and spectrogram. A guided tour in six steps, six demos, fifteen presets, and the plugins and the Forte app have it too.

### Pyrophone 0.12.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Singing Arc 0.10.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Singing Voice 0.4.0
- **The upper fold's damping ratio while the folds touch is 1.6:** the model's own rule (Ishizaka and Flanagan's), and its write-up, raise each ratio by 1 when the folds meet, from 0.6, but the code had 1.9. The voice is a touch brighter, by up to 5 % in spectral centroid, with its level within half a decibel (#298).
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Cristal Baschet 0.4.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Huygens Keyboard 0.12.1
- ⓘ hints for the 10 controls that had none.
- How it works has What to listen for, a guide to the demos, and Files, as every instrument's has.
- Panic says what it does, as on every page.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Gong Keyboard 0.14.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Black-Hole Keyboard 0.13.1
- ⓘ hints for the 4 controls that had none.
- How it works has What to listen for, a guide to the demos, and Files, as every instrument's has.
- The header shows the CPU, as every other page does, instead of a count of ringdowns (the count is in the CPU's tooltip, as every page's voices are), and Panic says what it does.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Quantum Keyboard 0.12.1
- ⓘ hints for the 2 controls that had none.
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Bubble Organ 0.10.2
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Spring Keyboard 0.10.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Star Keyboard 0.9.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Wind Harp 0.9.1
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Storage Ring 0.7.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### RF Cavity Bells 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Collider Showers 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Whistlers 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Early Universe 0.6.0
- **Slide:** a note's own slide (MPE, CC74) is its own baryon density, from Planck's 0.0224 up to 0.1: its odd harmonics swell over its even ones while the chord around it keeps the knob's universe. It plays from a family of nine universes alike but for their baryons, built ahead of time (by the page, or by the plugins on a worker thread), the two about the note's baryons blended: within 0.25 % of the universe built for them. The waves and the sky follow the note struck last. Once a note's light is free its slide changes nothing more.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Hydrogen Lamp 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Project 8 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### ABRACADABRA 0.8.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### TESS 0.5.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### CUORE 0.6.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Ion Chain 0.3.0
- **Slide:** a note's own slide (MPE, CC74) is its own trap's radial pull, from 8 ω_z (the control's default) down to 0.6 ω_z: one note of a chord can buckle into a zigzag while the rest stay lines. Its crystal is solved again on the audio thread in small steps, within a budget each block, with no memory allocated; let go of the slide and the note has the wheel's crystal again. The page's crystal, modes and numbers follow the note struck last.
- The mod wheel, the pitch wheel and a note's bend now carry each sounding mode over by its action (E/ω, the adiabatic invariant), as a trap changed slowly does: a wheel swept fast and often no longer pumps the chain without limit (it could reach hundreds of times full scale), and a chain thrown through the zigzag and back keeps about a dB more of its ringing.
- A mode softer than a tenth of the note (at the transition itself) rings at a tenth of the note rather than drifting off.
- The crystal's solver stops once it has converged, so a crystal of twenty ions takes a fraction of a millisecond instead of up to 8 ms.
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Chladni Plate 0.4.1
- Bow shift's explanation ends in a full stop.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Birdsong 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Ringing Planets 0.4.1
- An ⓘ hint for the computer keys' Velocity.
- Its page's text uses typeset apostrophes (’) where it had straight ones.

### Pulsars 0.4.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Singing Dunes 0.3.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### NMR Spin Echo 0.5.1
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### Breit-Wigner Keyboard 0.3.1
- How it works shows τ = ħ / Γ without stray asterisks, and the tour gives the lifetime as τ = ħ/Γ (it said 1/Γ, which the page's readouts in hertz contradict) and says the ρ lives less than one turn, as How it works does.
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin.

### 2d CFTs 0.7.0
- **A Quench lets go of the D and E minimal models too**, and of the Ising model times them: Behrend,
  Pearce, Petkova and Zuber's boundary states, a Kac index and a node of the series' Dynkin diagram,
  their weights from the diagram's eigenvectors. Cardy state r and s name them, the readout naming
  the node. Until now a Quench heated these models.
- **The three-state Potts model's eight boundaries:** fixed, mixed, free (no spin field, its lowest
  line ε's, 6 × the note) and Affleck, Oshikawa and Saleur's new one, and a preset that lets the Potts
  model go from its free boundary.
- The tests check every state of ten D and E models against Cardy's condition, its open strings
  whole and never negative with one vacuum, and the Potts model's open strings against Cardy's and
  Affleck, Oshikawa and Saleur's.
- **Mass: off criticality**, on the Ising model and the Dirac point (the circle at R = √2), the two
  theories that stay free when they leave their critical point: each fermion of momentum k round the
  ring then has energy √(m² + k²), and the ring sounds its size in correlation lengths, mL. Above
  T_c the Ising model's note is one particle at rest and its lines the particle moving and pairs of
  them; below T_c the note is its two ordered states' splitting by tunnelling, and the rest flies out
  of hearing. The ring's ensemble is exact (the free fermions' sectors projected on fermion parity),
  its lines a catalog of the fermions' patterns that bends the critical theory's lines without a
  break as the mass leaves 0. A mass applies to ringing notes, gliding; A slide moves can move it.
- The Spectral flow view draws the lines against mL, the Theory space view the effective central
  charge falling from c to 0, the States view the particles' momenta and energies.
- Four presets: Ising above and below T_c, a massive Dirac fermion, and a slide through T_c.
- The tests check the ground states' energies against Bessel sums, the ensemble against the
  fermions' modes, the catalog against the ensemble, and the engine's pitches against the
  particles' energies.
- **The minimal models and the theories past c = 1 cost a fraction of what they did**, most of all on a turning ring: ten E₈ rings at 99 % of v went from over four times real time to under half of it in the browser, ten heated rings sliding at once from over three times real time to under once. Each chunk's temperature starts from the last chunk's (moved to first order as the rim speed moves) and stops once the ring's energy is right to a millionth; a heavy representation's character, whose modular transform cancels to rounding, comes from Rocha-Caridi's formula against the vacuum's instead of thousands of levels; the coset theories' modular transform reads its three SU(2) matrices directly. The sound is the same to −124 dB.
- Changing Pickups apart or Ring temperature with many probe rings sounding no longer stalls the audio for a moment (every ring recomputed its spectrum in the same chunk; they now take turns, as they do when the radius moves), and a hot vertex operator's strike costs a quarter of what it did.
- **Theory space draws the renormalization-group flows known between the theories:** each minimal
  model's φ₁,₃ takes it a step down the ladder (Zamolodchikov; the D series to D, but the three-state
  Potts model to the tricritical Ising model, after Klassen and Melzer; three E models to their
  neighbours, after Ravanini), drawn as arcs under the rows, the chosen model's lit and its φ₁,₃ dashed
  in the Kac table. Past c = 1 an arrow runs from the chosen theory to where it flows: a coset to the
  coset at level k − l, the N = 1 models two steps down, Ising × a minimal model as the minimal model
  does, the tricritical Ising model squared to Ising × tricritical Ising. The readout names where it
  goes. The sound doesn't change.
- The Kac table's fractions shrink to fit their cells, and are left out where they can't, instead of
  running into each other.
- A test checks that c falls along every flow drawn and that each minimal model's flow starts from a
  φ₁,₃ in its spectrum and ends on a model with φ₃,₁ in its.
- Its page's text uses typeset apostrophes (’) where it had straight ones, and so does its plugin, as every other instrument's now does.
- Its link preview describes its picture with a typeset apostrophe. The rest of its text follows in its own change.

## 2026-12-13 — settings that went unstable or froze the page no longer survive a reload

### Forte 0.57.1
- When an instrument's engine fails (a NaN or an error), the page now starts a fresh engine at the same settings, so nothing that went bad in the old one lingers, and it stops keeping those settings: a reload starts from the defaults. The warning has a Default settings button.
- If the page ever freezes right after a change, the next load starts from the defaults (and says so) instead of freezing again.

### 2d CFTs 0.6.1
- Rotation at 100 % no longer freezes the page (its views summed a ring turning at exactly v, which never ends), so a reload with it saved works again.
- A flux with the ring turning near v (Rotation, or a spin slide, near 100 %) no longer goes numerically unstable: states with spin that lie under the twisted ground state are weighed from the lowest of them, and a strike too soft for that state leaves the ring in it, one line at the strike's loudness.
- A ring the model fails on is let go alone, and the others play on.

## 2026-12-13 — boundary states for the 2d CFTs' quench; a flux through the 2d CFTs' ring; any primary as the 2d CFTs' probe; a faster 2d CFTs and a wider tour; the latency beside the CPU readout

### Forte 0.57.0
- A rotary selector of six positions or more leans its two top legends apart, so that they don't
  touch (the 2d CFTs' Probe, the first with six).
- **The latency, beside the CPU readout at the top of every page** once the audio is on: how long the sound takes to leave the speakers after the instrument makes it, the browser's audio buffer and the audio device's share together, as the browser reports them (Chrome, Edge and Firefox, and Safari from 18.4; an older Safari reports only its buffer, and the readout says ≥). It follows the output as it changes, so connecting Bluetooth headphones shows at once, and it turns the warning colour from 80 ms. Hover over it for the two shares. Where How it works is just its icon (tablets, phones and narrow windows), the CPU and the latency stack in two small lines, so the header keeps its one row.
- **The CPU readout's number keeps its width** from 0 to 100 %, as the latency's does, so the pill no longer moves as the load changes.

### 2d CFTs 0.6.0
- **A quench can start from any of a theory's boundary states built here**, set by new controls under the Probe:
  - **Boundary condition** on the circle and the orbifold: Dirichlet, a brane at a point (as before), or Neumann, a brane wrapped round the circle, which holds the windings instead of the momenta, so its lowest line is R⁴ × the note.
  - **Brane position** on the orbifold, from one end of the segment to the other. At an end it is the fractional brane, with the twisted states (as before). Anywhere between, it is a brane with its mirror image: no twisted states, and momentum m held by 2cos²(πmx). Halfway, only the even momenta are left, two octaves up.
  - **Cardy state r and s** on a minimal model of the A series: Cardy's boundary state of any Kac label (r, s), its states weighed by S_aj²/S₀ⱼ. On Ising, (1, 2) is the free boundary, which holds no σ, so its lowest line is ε's, three octaves up.
- The tests check every boundary state against its open strings: Verlinde's fusion numbers, whole and never negative, for the minimal models; the strings stretched from a brane to its image for the orbifold; Neumann in the frame 1/R; and Ising's free boundary as a free fermion.
- Three presets: Ising's free boundary, the orbifold quenched from its middle, and a wrapped brane.
- The plugins gain these four parameters in the Probe group, before Strike energy. Songs saved with the earlier plugins may need their 2d CFTs controls set again.
- **Flux through the ring:** a slider threads a flux through the circle's ring, for the boson's
  winding symmetry, and every momentum m becomes m + Φ/Φ₀, as an electron's on a ring threaded by a
  flux it never touches (Aharonov and Bohm; Byers and Yang). The momentum lines slide smoothly apart,
  each of 1, 4, 9 … × the note splitting in two, and at half a quantum the ring is antiperiodic, its
  ladder 2, 6, 12, 20 … × the note; spins are no longer whole, so with the pickups apart the flux
  also turns the spinning lines between the ears. Heat, every probe and a Dirichlet quench hear the
  twisted ring, checked against modular invariance (the flux is the symmetry inserted in the trace,
  seen the other way round) and against each operator's torus two-point function. The circle only;
  a Neumann quench keeps its own lines.
- **A slide moves:** Rotation (as before) or Flux, an MPE note's own slide then threading up to half
  a quantum through its own ring at the key's end; a gliding flux lands where it goes, its lines
  merging where they meet.
- A ring probed by a vertex operator (a hot Primary, or cos(X/R) under a flux) works out its
  spectrum's weights a third as often while the radius, the rim speed or the flux moves, and a
  probed ring's flux slide costs about what a spin slide does.
- Three presets: half a flux quantum, a quarter, and the slide threading the flux.
- **Any primary as the probe:** a sixth Probe strikes the ring with the operator you choose. On the
  circle a vertex operator, Momentum m and Winding n (up to ±6), its weights h and h̄ in the readout;
  on the orbifold its cosine, or the twist field σ or τ; on every other theory one of its primaries,
  counted from the lightest (Primary, up to 48), its h and h̄ as fractions in the readout. Cold, each
  is its own family, exact everywhere, an operator with spin turning the pickups' image to one side;
  on a warm circle the vertex operator is exact by Wick's theorem, checked against its torus
  two-point function. m = n = 0, the identity, heats the ring.
- A hot ring under a heavy operator keeps the lines its pulse reaches, the lines that meet at a
  rational radius merged first; each side's oscillators are computed tilted, so that what the ring
  gives back stays exact where it is far weaker than what it takes.
- Three presets: the SU(2) current J⁺ on a warm ring, the three-state Potts model's W current, and
  the four-state Potts model's excited twist field τ.
- **The rings cost a quarter to a third less to play**, a hot ring the most, and the first one starts a quarter sooner, the sound the same to the last bit: each ring's lines turn four at a time, a line's turn is worked out again only when its pitch moves, the partition numbers and the characters' e^(−β) are read from tables rather than worked out again, and the theories past c = 1 build their characters' tables in fewer steps.
- **The tour's catalog** now plays a theory from each part of it, the Ising and tricritical Ising models below c = 1, a Dirac fermion, two Ising models and SU(2)₁ / I at c = 1, and the ℤ₅ parafermions and tricritical Ising² above it; and its step on the radius shows the String.

## 2026-12-13 — a Family list, sliders and named theories; the String view; Named theory in the plugins

### Forte 0.56.0
- **A long dropdown can be drawn as a slider** (`slider: true`), a stop for each option and the option's name its readout.
- **Shortcuts**: a page-only dropdown with `sets` and `shows` (and `offers` and `optionName`, the options it lists and their names) sets other controls and names what they are; the page keeps it following, and the plugins' window draws it too, from the page's own code.

### 2d CFTs 0.5.0
- **A Family list picks the theory's family**, in place of the Central charge switch and the Theory and Family knobs: the minimal models, the circle, the orbifold, T, O, I, the ℤ_k parafermions, the N = 1 minimal models, the W₃ minimal models, the cosets SU(2)_k × SU(2)_l / SU(2)_(k+l), Ising × a minimal model, and tricritical Ising². The families that run across c = 1 keep their members on both sides of it, so a theory met elsewhere is one of them too: ℤ_k from k = 2 (the Ising model, the three-state Potts model, then the orbifold at R = √3), N = 1 from m = 3 (the tricritical Ising model, then the orbifold at R = √6), W₃ from the Potts model, the cosets from the Ising model (a level 1 makes the minimal models, a level 2 the N = 1 ones), Ising × from Ising². A member at c = 1 plays the orbifold at its radius.
- **All 0 < c < 1, All c = 1 and All 1 < c < 3/2** head the Family list: a slider through the sixty minimal models in order of c; a list of the circle, the orbifold and T, O, I; a slider through the 95 theories known past c = 1 in order of c.
- **Sliders** in place of knobs for m, k, p, the coset's levels, Radius and Rational lock; Series and the isolated theory are short lists.
- **Named theory**, a list on the page: choosing a theory with a name of its own (the Ising model, the Dirac fermion, the Kosterlitz–Thouless point, Ising², T, O, I, the ℤ₅ parafermions …) sets the theory's controls for it and nothing else, in the family on show where it is one of it; it shows the name of the theory the controls name.
- **Theory space draws the Family's map**: the Kac table for the minimal models, the moduli space for the circle, the orbifold and T, O, I, and an axis of c from ½ to 3/2 for the families that cross c = 1, the chosen family's row lit with its members marked; for All 1 < c < 3/2, the same rows from c = 1 up, every one lit.
- Presets and songs saved with 0.4.0 that set the Central charge, the Family or the Other list don't carry over.
- **The String view replaces the Sheet**: the last ring drawn as a closed string on its target, the circle of radius R (or, on the orbifold, the segment X ≡ −X between its two fixed points), each point σ of the ring at the place X(σ, t) its boson gives it. Winding wraps the string round the circle; momentum slides it round; heat sets it wiggling; a twisted ring is pinned to a fixed point. The probe's energy runs round the string as white pulses, both ways at the speed v, and a dot marks σ = 0. A theory with no boson to draw shows the ring itself carrying its pulses.
- **Named theory lists the family's named theories only**, each with where it is in the family ("Ising model (k = 2)" among the ℤ_k parafermions): those in the family on show (an All entry's: those with c in its range), and choosing one stays in it.
- **The plugins' window has the Named theory list too**: choosing a theory sets its controls, as on the page. It is no parameter of the plugin's, so a host saves and automates the controls it sets, not the list.

## 2026-12-13 — a Central charge switch and a Theory space view

### 2d CFTs 0.4.0
- **Central charge picks the range** of the ring's theory: 0 < c < 1, c = 1 or 1 < c < 3/2, with only that range's controls under it. Below 1, Series and m pick the minimal model; at 1, a Theory knob picks the circle, the orbifold, T, O or I; above 1, a Family knob picks the ℤ_k parafermions (by k), the N = 1 minimal models (by m), the Ising model times a minimal model (by its series and m) or the others (from a list). Ising × Ising, at c = 1, is the orbifold at R = √2 and plays there. The old Theory knob's eight families and the Isolated theory list are gone, so presets and songs saved with 0.3.0 that use them don't carry over.
- **Theory space** (was Moduli space) draws the range chosen. 0 < c < 1: the minimal models, m across and A, D, E down, and the Kac table of the one chosen, each h lit where the theory has that representation, mint paired with itself and orange paired with another. c = 1: the moduli space, as before. 1 < c < 3/2: the known theories along an axis of c, a row for each family, the chosen family's lit, nothing known from 1 to 8/7.

## 2026-12-13 — 2d CFTs past c = 1, chosen family by family; a Sheet view: the ring through time; the Radius locks onto the rational theories, from 1 up; the macOS downloads' check takes 2d CFTs

### Forte 0.55.1
- A control's readout may read the other settings (`fmt(v, P)`): the page writes it again whenever any of them changes.
- **The macOS downloads' check (make check, make verify) passes 2d CFTs.** codesign takes a name that starts with a digit for a process id, so the check failed every 2d CFTs plugin and app unpacked in the current folder, and the 0.2.0 plugins were never published. install.sh now hands it ./2d CFTs.vst3.

### 2d CFTs 0.3.0
- **The theories known with 1 < c < 3/2**, ninety-six of them: the ℤ_k parafermions (k = 5 to 9, from c = 8/7), the N = 1 superconformal minimal models (m = 5 to 30), the W₃ minimal models W₃(5, 6) and W₃(6, 7), the cosets SU(2)₃ × SU(2)₃ / SU(2)₆ and SU(2)₄ × SU(2)₃ / SU(2)₇, and the products of two minimal models: the Ising model times each of the sixty, and the tricritical Ising model squared. Each is built from its characters and modular S-matrix, so a ring is exact hot or cold; heat, T + T̄ and the lightest operator play on all of them, and a quench on all but the Ising model times a D or E series.
- **Theory is a knob of families**: the minimal models, Circle, Orbifold, the three isolated c = 1 theories (a list), the ℤ_k parafermions, the N = 1 minimal models, Ising × a minimal model, and the others past c = 1 (a list). In a family, knobs pick the theory: Series (A, D, E) and m for the minimal models and Ising times one, k for the parafermions, m for the N = 1 models; a series without a model at that m plays the nearest it has, and the m readout says which.
- The Moduli space view draws the theories past c = 1 up its right edge by c, and Spectral flow draws R from 1 to 8. Five new presets, and a demo of the new theories.
- **Its address is now /2dcft/** (was /cft/). The CLAP plugin's id becomes net.jthaler.forte.2dcft, so CLAP hosts list it as a new plugin; the AU and VST3 keep theirs. Links and your own presets saved with 0.2.0 don't carry over (its controls changed anyway).
- The README's rim-speed limit now says 0.9999 v, as Rotation goes since the last release.
- **Sheet: the ring through time**, a new view: the last key's ring as a sheet, once round the ring across and time up, slowed to a trip a second. A probe's energy leaves where it struck as two pulses, one each way at v, that cross and come back every trip (exact on a cold ring, from the Ward identity), widening as the ring cools. On the circle and the orbifold the colour is the boson X itself: one coherent state drawn from the ring's heat (its P function), with its momentum, winding and waves, and on the orbifold its sector, untwisted or twisted round a fixed point. Elsewhere heat and a quench show as an even glow.
- **Rational lock now locks.** With it on, the ring is always on a rational theory, R² = p/q with 2pq primaries up to the lock's number, and the Radius readout shows which, "R² = 3/2". The knob, the mod wheel and the XY pad step from one rational theory to the next, each holding a stretch of the travel around its own radius (the simpler ones longer), and never stop between them. The plugins' Radius still shows the knob's own value.
- **Radius goes from 1 to 8**, labelled Radius = 1/Radius: R and 1/R are one theory (T-duality), so the knob no longer goes below 1.

## 2026-12-12 — 2d CFTs: the minimal models, c < 1; 2d CFTs: the c = 1 Keyboard renamed; a quench probe, and the States view for every probe; 2d CFTs: a Rational lock for the radius; a key struck again takes the new theory and probe; the ring turns up to the speed of its waves; a note's slide spins its ring

### 2d CFTs 0.2.0
- **The minimal models**, every unitary theory with c < 1, join the catalog: Theory → "A minimal model (c < 1)", then which one, all sixty up to m = 30 (the A series at every m, D from m = 5, E₆, E₇ and E₈ at m = 11 and 12, 17 and 18, 29 and 30), from the Ising model (c = ½) up. Their spectra are built from the Kac table, Rocha-Caridi's characters and Cappelli, Itzykson and Zuber's modular invariants; a hot ring's partition function goes through the modular S-matrix.
- Heat, T + T̄ (with c(k³ − k)/12) and the lightest operator play on every one; a Quench on the A series lets go from Cardy's identity brane; they have no modulus (a Modulus strike heats) and no radius.
- The Moduli space view draws them up its left edge by c; Spectral flow and States show their lines and states. Five presets: Ising, tricritical Ising, three-state Potts, an E₈ model and a tricritical Ising quench.
- **Renamed 2d CFTs** (it was the c = 1 Keyboard), as it grows past c = 1. The plugins keep their identity, so songs that use them still open; hosts list them under the new name.
- **Quench**, a fifth Probe: the ring held in a boundary state and let go (Calabrese and Cardy's global quench). You hear the spinless states the boundary state holds, each as loud as the energy it holds, the strike's energy setting how smoothed the state is (β = 2τ₀) as it sets heat's temperature. On the circle a brane at a point (the momentum ladder, with paired oscillations); on the orbifold a fractional brane at a fixed point, which adds the twisted states. The weights pass Cardy's condition (the open strings' channel, to 1e-10) and the hot limit Calabrese and Cardy's β_eff = 4τ₀. T, O and I have no boundary state built: there a Quench strikes with heat. Two presets, a tour step and a demo.
- **States lights up under every probe**: a cold operator probe lights the states its operator reaches (its family, or T + T̄'s Virasoro modes), each as its line is heard; a quench its spinless states; a warm ring under an operator, the ring's own heat.
- **Lines and States share their colours**: each line or state is coloured by how far out of phase the two pickups hear it, mint in phase and blending to orange one way and blue the other (the Lines view used faintness for this before; States was one colour). A state of spin s is s × the pickups' angle out of phase.
- **Rational lock**, a new control beside Radius: the radius dwells on the rational theories, R² = p/q, where currents of weight pq extend the chiral algebra (2pq primaries on the circle). With the lock at N, every rational with 2pq ≤ N holds a stretch of the knob's travel, wider the fewer primaries, and the ring sits on it exactly; between them the radius moves steadily, so the knob, the mod wheel and the XY pad never make it jump. R and 1/R are held alike; Off (the default) leaves the knob as it was. The Moduli space view ticks the rationals held and names the one the ring sits on. A preset, "Rational radii", walks them with the wheel.
- **A key struck again after a preset change sounds the new preset.** A key whose ring was still ringing (held, under the pedal, or for the few seconds its damper takes) kept the theory and the probe that first struck it, so after a preset change the keys just played still had the old spectrum. Now a strike on such a key lets the old ring go as at key-up and starts a new ring of the theory and probe the controls name; a strike with both unchanged still adds to the ring, as before.
- **Rotation reaches ±100 % of v** (the ring stops at 0.9999 v, a hair short of v, where β would be infinite), and a note's own slide adds to it up to the same. Toward v the movers turning against the ring freeze: only chiral states (h̄ = 0) keep any heat, so the note fades and a ladder of whole-number Δ takes over.
- Each state is now weighed as e^(−β_L h − β_R h̄) from the state of its line that spins most, so nothing overflows near v; the minimal models' heat no longer fails past 99.9 % of v.
- On a turning ring, Ring temperature is the kT of the hotter movers, so a warm probe's ring stays finite all the way to v.
- **A note's own slide (MPE) turns its ring** instead of moving its radius: up to 0.6 v added to Rotation's rim speed at either end of the key. The lines keep their pitches; the spinning ones swell and move across the stereo field, so a finger moving on a key changes the note gently, where the radius swept every line's pitch. The radius stays on its knob, the mod wheel and a Seaboard RISE's XY pad, every ring together.
- Rotation now glides over 50 ms on a ringing note, as the radius does, and the Lines and States views draw each ring at its own rim speed.

## 2026-12-12 — the c = 1 Keyboard; the FC-300 behind a MIDI interface

### Forte 0.55.0
- **Say which device the FC-300 is on:** a Roland FC-300 comes through a MIDI interface (a UM-ONE), whose name says nothing of it, and a page only knew it once CTL 1, CTL 2 or a toe switch was pressed: until then it had no panel in the MIDI devices drawer and its EXP 2 was a mod wheel, not Morph. Each device in the drawer's *Plugged in* list now has a small menu, *MIDI device* or *Roland FC-300*: choose the FC-300 on its interface and it has its panel and EXP 2 moves Morph at once. The browser remembers it, and choosing *MIDI device* takes it away again (its switches then no longer bring it back on that interface).
- **Found by itself where SysEx is allowed:** where the browser already lets the page talk SysEx (after *Let Forte drive it*, or a Seaboard RISE's settings), the page asks every port for an FC-300 as MIDI starts and finds it without a pedal pressed, in whichever mode it was left.
- New on the front page: c = 1 Keyboard.

### 2d CFTs 0.1.0

Released as the c = 1 Keyboard; renamed 2d CFTs in 0.2.0.

- **Every unitary c = 1 conformal field theory as a keyboard.** Every key is a small ring of one two-dimensional conformal field theory, sized so that its lightest state is the note, and every other state sounds at Δ/Δ_gap times it. The theories are the whole catalog with central charge 1 (Ginsparg's, proved complete by Eberhardt and Levine in 2026): the free boson on a circle of radius R, its orbifold, and SU(2)₁ divided by the tetrahedron's, the octahedron's and the icosahedron's rotations. Every state is counted exactly, from the lattice of momenta and windings and the partition numbers of their oscillations.
- **A strike heats the ring.** It leaves energy (the hardest strike's times the velocity squared), the ring settles at the temperature whose mean energy that is, and every line is as loud as the energy its states hold, so the sound's power is the strike's energy. A soft strike is a plain note; a hard one brings in heavier states until the note melts into a crowd of lines. Held, the ring cools and the heavy states fade first (a line's power goes as the energy to the power Δ/Δ_gap), so the note ends on its lightest line. The damper, the pedal, a heater on Press and Lift work on the ring's energy.
- **The radius** (a knob, the mod wheel and an MPE note's own slide) moves the lines against each other: a harmonic series at the self-dual point, a chord at every rational R², a bell elsewhere (the golden radius is the default), and the same at R and 1/R. Presets are the catalog's special points: SU(2) × SU(2), the N = 2 point, a Dirac fermion, Kosterlitz–Thouless, a quantum rotor, two Ising models, the ℤ₄ parafermions, the four-state Potts model and the three solids.
- **Spin:** two pickups round the ring hear each state turned by its spin (stereo, the real part of the torus's τ₁), and the ring can turn, heating the states that spin with it (its imaginary part).
- **Probes:** a strike can be a local operator instead of heat, and you hear the ring's spectral function for it, each line at an energy the ring takes from the operator (or, warm, gives back), as strong as the matrix elements that carry it. Three operators that every c = 1 theory has: the energy density T + T̄ (the Virasoro modes, a missing fundamental), the marginal operator and the lightest operator (its own family, odd harmonics at R = 1, the twist field's 1, 9, 17 in two Ising models). A cold ring is exact in every theory; a warm one (Ring temperature) for T + T̄ in every theory, by the Virasoro algebra and the KMS condition, and for the other two on the circle, by Wick's theorem (the lightest operator then plays a quantum rotor's ladder of odd harmonics). Probe time sets how high the lines reach; under a probe each line cools at a rate in proportion to its frequency. Six presets.
- **Views:** the moduli space of the catalog with each ringing key on it; every ringing key's lines; the spectral flow of every line against the radius; the theory's states by energy and spin, lit as they fill; the spectrum and spectrogram. A guided tour in eight steps, nine demos, and the plugins and the Forte app have it too.

## 2026-11-16 — Press holds the black hole, the planets and the spins

### Black-Hole Keyboard 0.13.0
- **A firm press streams matter in instead of dropping clumps:** the held key's hole keeps ringing, its fundamental tones held as loud as the press (a full press about as loud as the hardest merger's ringing, whatever the strike). It swells in over a tenth of a second, a hole whose ringing has died away swells back the same way, and nothing strikes it again.

### Ringing Planets 0.4.0
- **A firm press makes the planet hum instead of setting off aftershocks:** its ringing is held at what a quake as hard as the press rings it at, so struck softly or hard it holds the same hum. It swells in, and nothing shakes the planet again.

### NMR Spin Echo 0.5.0
- **A firm press holds the spins instead of running an echo train:** it drives the shims against the key's spread, so its spins come back into step with no π pulse (a gradient echo) and stay so, the note fading by T₂ alone; a lighter press holds less of it. The chord's shifts and couplings play on as they were.

## 2026-11-16 — Global settings, the MIDI status in its drawer and an MPE switch; EXP 2's toe down is Morph's top; Press never strikes again; each instrument's own Expression defaults; the Quantum Keyboard answers to Press; the Trautonium's pitch stays put on repeated presses

### Forte 0.54.0
- **Global settings:** the drawer at the left is Global settings (it was Presets and settings), in the plugins' window and the Forte app too. A new **Velocity** section, after Output, holds the computer keys' velocity (moved out of each instrument's own group of controls; it stays above the keys too) and, where the browser has Web MIDI, the MIDI keys' velocity curve, Soft, Normal or Hard, which every instrument shares (it was Touch, in the MIDI settings).
- **The MIDI status is the MIDI devices drawer:** the header's MIDI status is gone where the drawer is. The drawer lists the devices plugged in (or says MIDI is off, with its button, or not allowed), says how far Octave and Transpose move the keys, and folded, its rail keeps one lamp that lights as any device plays. *Enable MIDI* stays in the header until MIDI is on. On a phone with Web MIDI the drawer opens from a MIDI button at the right of the header.
- **An MPE switch,** at the top of the MIDI devices drawer, one for every instrument and page (it was a menu, Auto, On or Off, in the MIDI settings). On is Auto. Off, a controller that sends MPE, a Seaboard among them, plays notes alone, each as hard as it was struck: its glide, slide and press move nothing, neither its own note nor every note, where Off used to hear each finger's bend and pressure as the whole keyboard's. A zone announced while MPE is off is kept, so switching it on works at once. The Seaboard RISE's panel greys Glide, Slide and Press while MPE is off and says why.
- The plugins' MPE parameter keeps Auto, On and Off, with Off as on the site, and Off also leaves out a host's per-note expressions (CLAP's, VST3's).
- **An FC-300's EXP 2 moves Morph's slider the way the foot leans:** toe down is the top preset and heel down the bottom one (it was the other way round). Morph switches on as the pedal leaves the toe.
- The FC-300's section of the drawer says EXP 2 moves Morph again (since the slider stood up it had said the mod wheel), and which way.
- **An instrument's Expression switches start as its presets have them:** the dimensions that make little sense on it (its own bend on a piano, a slow or fast release on a bar) are off by default too, on its page, in Combinations and in the plugins, not only in its presets (`expression(off)` in `shared/expression.js`). Anyone can still turn any of them on.
- **Press makes a note more, never strikes it again:** `forte/press.h` has no roll any more; the mallet instruments are bowed and the steel pan held by a sustainer instead.

### Ribbon Piano 0.17.0
- **Press and Slide are off by default and in every preset,** with Glide as before: a piano's keys have nothing to press into or slide along. Turn them on in Expression to hear the sustainer and the strike point.

### Harpsichord 0.13.0
- **Press and Slide are off by default and in every preset,** with Glide as before.

### Vibraphone 0.14.0
- Glide and Lift are off by default, as in its presets.

### Carillon 0.10.0
- **A firm press bows the soundbow instead of rolling it:** the bell's hum, prime, tierce, quint and nominal hold as loud as the press, and the clapper never strikes again.
- Glide and Lift are off by default, as in its presets.

### Celesta 0.9.0
- **Press and Slide are off by default and in every preset,** with Glide as before.

### Kalimba 0.8.0
- Glide and Lift are off by default, as in its presets.

### Steel Pan 0.8.0
- **A firm press holds a held note with a sustainer under it instead of rolling it:** as loud as the press, and never struck again. The roll is the mod wheel's alone.
- **A note's own slide moves its sticks from the centre towards the note's edge,** at the stroke, as its Strike point knob does, in place of rolling it.
- Glide and Lift are off by default, as in its presets.

### Marimba and Xylophone 0.4.0
- **A firm press bows the bar instead of rolling it:** a bow at the bar's end holds a held note as loud as the press (a full press about as loud as the hardest strike), swelling or fading there, and never strikes it again. The roll is the mod wheel's alone.
- **A note's own slide moves its mallets from the centre towards the bar's end,** at the stroke, as the Strike point knob does, in place of rolling it.
- Glide and Lift are off by default, as in its presets.

### Gamelan 0.4.0
- **A firm press bows the bar or gong instead of rolling it:** it holds the note as loud as the press and never strikes it again.
- Glide is off by default, as in its presets.

### Cimbalom 0.3.0
- Glide is off by default, as in its presets.

### Tubular Bells 0.4.0
- **A firm press bows the cap instead of rolling it:** the tube's strike tones swell to the press's level over a few seconds and hold, and the tube is never struck again.
- Glide is off by default, as in its presets.

### Electric Grand 0.15.0
- **Press and Slide are off by default and in every preset,** with Glide as before.

### Tonewheel Organ 0.14.0
- Glide and Press are off by default, as in its presets.

### Tine Piano 0.16.0
- **Press and Slide are off by default and in every preset.**

### Reed Piano 0.15.0
- **Press and Slide are off by default and in every preset.**

### Sticky-Pad Piano 0.14.0
- **Press and Slide are off by default and in every preset.**

### Trautonium 0.5.0
- **A key pressed again while its note dies away lands back on its pitch.** After a slow lift (a Seaboard's Lift, or a keyboard's low release velocity) the pitch kept the lift's slide, and the next slow lift added another: repeated presses climbed a semitone each.
- **A slow lift now slides the pitch down, not up,** by up to a semitone: the wire's contact resistance adds to its resistance as it leaves the rail, and the pitch goes as 1/R.

### Telharmonium 0.4.0
- Glide is off by default, as in its presets.

### Cellulophone 0.4.0
- Glide is off by default, as in its presets.

### Clavicylinder 0.6.0
- Glide is off by default, as in its presets.

### Hurdy-Gurdy 0.4.0
- Lift is off by default, as in its presets.

### Cristal Baschet 0.4.0
- Glide is off by default, as in its presets.

### Gong Keyboard 0.14.0
- **A firm press bows the gong instead of rolling it:** it holds its note as loud as the press, its nonlinearity still spreading the bow's sound through its other modes, and never strikes it again.
- Glide is off by default, as in its presets.

### Black-Hole Keyboard 0.12.0
- Lift is off by default, as in its presets.

### Quantum Keyboard 0.12.0
- **Press holds the pump on:** pressing into a held key (aftertouch, or a Seaboard's Press, past half way) keeps a weak drive on the packet's levels, in step with them, refilling it as its lifetime drains it. The note holds at the level a strike as hard as the press would launch, with all its collapses and revivals, and launches nothing new: Strike sets the attack, Press the level it holds at. Below that level it swells there within a tenth of a second; above it, it settles at the note's own rate, so a press never makes a note die sooner. The Expression group and the plugins gain the Press switch.

### Collider Showers 0.6.0
- Lift is off by default, as in its presets.

### Whistlers 0.6.0
- Lift is off by default, as in its presets.

### Project 8 0.6.0
- Lift is off by default, as in its presets.

### ABRACADABRA 0.8.0
- Glide and Lift are off by default, as in its presets.

### TESS 0.5.0
- Glide and Lift are off by default, as in its presets.

### CUORE 0.6.0
- Lift is off by default, as in its presets.

### Chladni Plate 0.4.0
- Glide is off by default, as in its presets.

### Ringing Planets 0.3.0
- Lift is off by default, as in its presets.

### Pulsars 0.4.0
- Lift is off by default, as in its presets.

### NMR Spin Echo 0.4.0
- Lift is off by default, as in its presets.

## 2026-11-15 — Custom configuration, and Morph's slider standing up with Swap; Strike sets the attack, Press the held level

### Forte 0.53.0
- **The Presets menu says “Custom configuration”** whenever the controls match no preset, on every page, in the plugins' window and in the Forte app; it names the preset the controls are set to however they got there (a link, a tour, a control moved back), and Default settings on a fresh page.
- **Morph's slider stands up between the two menus:** the Presets menu is the top and the second menu the bottom, and the slider runs down between them in place of the percentage, as an FC-300's EXP 2 goes from heel (the top) to toe (the bottom).
- **Moving a control with Morph on makes the top the sound as it is,** a Custom configuration unless it is a preset's, with the slider at the top; Morph then slides from it.
- **Swap** trades the top and the bottom, the slider turning over with them, so the sound stays as it is.
- In the plugins, Morph from and Morph to can be a custom configuration, whose values the project keeps.
- **Strike sets how loud a note starts, Press the level it holds at:** a note's own pressure from an MPE controller (the RISE), or a host's per-note pressure, now reaches the engines as the note's own (`notePressure`), and on the instruments whose notes hold it takes the note's level over from the strike within a tenth of a second. A keyboard's aftertouch and a finger leaning on a key on the screen start from nothing, so they still press on top of the strike, as before.
- The RISE panel says so on each of those instruments: Strike is how loud the note starts, and a press then sets the level it holds at.

### Ribbon Piano 0.16.0
- **A full press holds the note as loud as the hardest strike would, however hard it was struck:** the sustainer is tuned on the hardest strike's swing (a soft blow's share of the fundamental is measured from its own contact), so a soft note swells to the press's level and a hard one settles to it.

### Harpsichord 0.12.0
- **A full press holds a string at the swing of its pluck,** which a quill gives alike however fast the key goes down.

### Vibraphone 0.13.0
- **A full press bows the bar to the level of the hardest strike, however hard it was struck** (it gets there over the bar's own long ring).

### Celesta 0.8.0
- **A full press holds the bar as loud as the hardest strike would, however hard it was struck.**

### Kalimba 0.7.0
- **A full press holds the tine as loud as the hardest pluck would, however hard it was plucked.**

### Brass 0.3.0
- **A note's own press (MPE) sets how hard the player blows,** in place of the strike, once it comes.

### Musical Saw 0.3.0
- **A note's own press (MPE) sets the bow's force,** in place of the strike, once it comes.

### Electric Grand 0.14.0
- **A full press holds the note as loud as the hardest strike would, however hard it was struck** (it gets there over the note's own long ring).

### Tine Piano 0.15.0
- **A full press holds the note as loud as the hardest strike would, however hard it was struck.**

### Reed Piano 0.14.0
- **A full press holds the note as loud as the hardest strike would, however hard it was struck.**

### Sticky-Pad Piano 0.13.0
- **A full press holds the reed at the swing of its pluck,** which the pad gives nearly alike however fast the key goes down.

### Trautonium 0.4.0
- **A note's own press (MPE) sets how hard the finger presses the wire,** in place of the strike, once it comes.

### Telharmonium 0.3.0
- **A note's own press (MPE) sets how far the key goes in,** in place of the strike, once it comes.

### Magnetic Resonator Piano 0.3.0
- **A note's own press (MPE) sets the electromagnet's current,** in place of the strike, once it comes.

### Ondes Martenot 0.3.0
- **A note's own press (MPE) sets how far the intensity key goes down,** in place of the strike, once it comes.

### Cellulophone 0.3.0
- **A note's own press (MPE) sets how deep the key goes,** in place of the strike, once it comes.

### Viola Organista 0.13.0
- **A note's own press (MPE) sets how hard the string is pressed onto the wheel,** in place of the strike, once it comes.

### Glass Armonica 0.12.0
- **A note's own press (MPE) sets how hard the finger presses,** in place of the strike, once it comes.

### Clavicylinder 0.5.0
- **A note's own press (MPE) sets how hard the key presses on the cylinder,** in place of the strike, once it comes.

### Pyrophone 0.12.0
- **A note's own press (MPE) sets how far the flames part,** in place of the strike, once it comes.

### Singing Voice 0.3.0
- **A note's own press (MPE) sets how hard the lungs push,** in place of the strike, once it comes.

### Cristal Baschet 0.3.0
- **A note's own press (MPE) sets the finger's stroke,** in place of the strike, once it comes.

### Spring Keyboard 0.10.0
- **A full press holds the springs as loud as the hardest strike would, however hard they were struck.**

### Star Keyboard 0.9.0
- **A note's own press (MPE) sets how hard the convection drives the star,** in place of the strike, once it comes.

### Early Universe 0.5.0
- **A note's own press (MPE) sets the note's level,** in place of the strike, once it comes.

### Hydrogen Lamp 0.6.0
- **A note's own press (MPE) sets the lamp's level,** in place of the strike, once it comes.

### ABRACADABRA 0.7.0
- **A note's own press (MPE) sets how far its magnet charges,** in place of the strike, once it comes.

### CUORE 0.5.0
- **A note's own press (MPE) sets the heat in each pulse,** in place of the strike, once it comes.

### Chladni Plate 0.3.0
- **A note's own press (MPE) sets the bow's force,** in place of the strike, once it comes.

### Birdsong 0.3.0
- **A note's own press (MPE) sets the bird's breath,** in place of the strike, once it comes.

### Pulsars 0.3.0
- **A note's own press (MPE) sets the pulsar's level,** in place of the strike, once it comes.

### Singing Dunes 0.3.0
- **A note's own press (MPE) sets the avalanche's speed,** in place of the strike, once it comes.

### Breit-Wigner Keyboard 0.3.0
- **A press keeps making the state at Press production × a full strike's amplitude, however hard the key was struck** (it was × the velocity); Press production's default is 1 (it was 1.5).

## 2026-11-15 — the Breit-Wigner Keyboard's states formed, not struck; a drawer for the MIDI devices; Presets and Morph together; Press makes a note more, never less; a new version says so, and reloads itself when nobody is playing

### Forte 0.52.0
- **A second drawer, at the right, for the MIDI devices,** on every instrument page and the Combinations page where the browser has Web MIDI (Chrome, Edge, Firefox; not Safari, iPhone or iPad). It lists the devices plugged in, each with a lamp that lights as it plays (a Seaboard marked MPE, an FC-300's interface marked so), then a Seaboard RISE's panel and an FC-300's, then the MIDI settings (Touch, MPE, Octave, Transpose), which leave the drawer at the left. With MIDI off it says so and has its own *Enable MIDI*.
- It folds to a rail as the left one does, and the MIDI status in the header opens it. On a desktop it stays as you leave it: at first open once a device is plugged in, and folded in Perform. In a narrower window it opens over the views, and on a phone it is a sheet from the right, opened by the MIDI status; over the page, one drawer opens at a time.
- **Morph is part of the Presets section:** a Morph switch beside the Presets heading, in the drawer of every page and in the plugins' and the Forte app's window. Off, the Presets menu plays one preset, as it always has; on, the menu is the preset you morph from, and To, the slider and Keep this mix appear under it.
- **Switching Morph off goes back to the From preset.** **Keep this mix** switches it off instead leaving the sound, and every control, where the slider put it: a new mix to change or to save as a preset.
- Choosing a preset always makes it the one Morph starts from, with the slider at 0 % (choosing To's preset no longer jumps the slider to 100 %), on the pages and in the plugins. An FC-300's EXP 2 switches Morph on as it moves it, and so does a song's automation of Morph in a plugin's window.
- **A new version of Forte says it is ready, and comes in by itself:** once a new release has downloaded in the background, every page reloads into it as soon as nobody is using it: in the background (another tab or app in front, and no MIDI playing it from there), or freshly opened; and only while no key or pedal is held, no sound still rings, and no song, tour, rhythm or dialog is going. It takes over when every page open can move to it, so no page mixes two releases. Until then a note at the bottom of the page says a new version is ready, with **Reload** to take it at once (a page still in use elsewhere then says Forte was updated in another tab, and reloads as soon as it can). After a reload of its own, a page says Forte has been updated, with what's new. Not in a plugin's window.

### Ribbon Piano 0.15.0
- **Press sustains:** a firm press into a held key (aftertouch, a Seaboard's Press) drives a sustainer over its strings where the hammer struck, an EBow on a piano: the note swells and holds while it is pressed, instead of being damped. A finger resting on the key (up to half pressure) still does nothing. The presets keep Press on.

### Harpsichord 0.11.0
- **Press sustains:** a firm press drives a sustainer over the held note's strings where the quills plucked them, which swell and hold, instead of a hand damping them. The presets keep Press on.

### Vibraphone 0.12.0
- **Press bows the bar:** a firm press draws a bow across the held note's bar, which swells and holds, instead of damping it.

### Carillon 0.9.0
- **Press plays a tremolo:** a firm press sets the clapper striking the bell again and again, as hard as it is pressed, instead of damping it.

### Celesta 0.7.0
- **Press sustains:** a firm press drives a sustainer on the bar, which swells and holds, instead of damping it.

### Kalimba 0.6.0
- **Press sustains:** a firm press drives a sustainer on the tine, which swells and holds, instead of damping it.

### Steel Pan 0.7.0
- **Press rolls:** a firm press rolls the held note, as hard as it is pressed, instead of damping it.

### Marimba and Xylophone 0.3.0
- **Press rolls:** a firm press rolls the held note, the mallets in turn, as hard as it is pressed, instead of damping it.

### Gamelan 0.3.0
- **Press rolls:** a firm press rolls the held note, as hard as it is pressed, instead of the player's hand damping it.

### Tubular Bells 0.3.0
- **Press rolls:** a firm press rolls the tube with two mallets in turn, as hard as it is pressed, instead of damping it.

### Electric Grand 0.13.0
- **Press sustains:** a firm press drives a sustainer over the held note's strings, which swell and hold, instead of damping them. The presets keep Press on.

### Tine Piano 0.14.0
- **Press sustains:** a firm press drives a sustainer on the tine, which swells and holds, instead of damping it. The presets keep Press on.

### Reed Piano 0.13.0
- **Press sustains:** a firm press drives a sustainer on the reed, which swells and holds, instead of damping it. The presets keep Press on.

### Sticky-Pad Piano 0.12.0
- **Press sustains:** a firm press drives a sustainer on the reed, which swells and holds, instead of damping it. The presets keep Press on.

### Gong Keyboard 0.13.0
- **Press rolls:** a firm press rolls the gong with soft mallets, as hard as it is pressed, instead of damping it.

### Spring Keyboard 0.9.0
- **Press sustains:** a firm press drives a sustainer on each of the note's springs, on its strongest mode near the note, which swells and holds, instead of damping it.

### Breit-Wigner Keyboard 0.2.0
- **Formation time in place of Phase at birth.** Phase at birth only added a click: the phase of a lone decaying sine is heard only as the jump at its start. The new control is how long a held key's source feeds its state (0 to 1 s). At 0 a state is made at once, as before; longer, the note swells for that long, or until the key comes up, then decays as it did. A state that lives shorter than the source holds a steady tone while formation balances decay, so a ρ becomes a held tone rather than a thud. Nothing clicks at any length: above 2 kHz a Z formed over 5 ms has under 1 % of a strike's energy.
- The engine feeds each state with a second complex number turning with it, exactly over each sample, as the decay already was; the README's new section, *Formed, not struck*, has the physics (a source T long carries energies about 1/T wide, so the note's line is the Breit–Wigner line times sinc²), and the tests check every sample, held and let go, and the spectrum against a numerical integral. A press (Press production) keeps making the state once the key's source has stopped.
- The *Born at its peak* preset, tour stop and demo give way to *Formed slowly: the η′ swells for 0.3 s, then rings* and *A ρ fed while held*, a tour stop *Formed, not struck*, and a demo of the three. The Seaboard RISE's pad moves the Formation time along X. Songs saved with the 0.1.0 plugin lose their Phase at birth and their preset's place in the list (fine below 1.0); the plugin tests' saved state is rewritten to match.
- **Press keeps making the state:** a firm press drives the held note's state at its own energy, as a beam would, so it swells and holds, instead of opening a third decay channel. **Press channel Γ₃** is now **Press production**, how many times the struck amplitude a full press builds to (1.5× by default). A song saved with 0.1.0 opens with it at its most, 3×.

## 2026-11-12 — the Breit-Wigner Keyboard

### Forte 0.51.0
- New on the front page: Breit-Wigner Keyboard.

### Breit-Wigner Keyboard 0.1.0
- **The plainest resonance there is, as a keyboard.** Every key is one unstable particle with a mass, which is the note, and a width Γ, and nothing else. Struck, its amplitude turns at its mass and dies at half its width, so the note is a single decaying sine whose spectrum is the Breit–Wigner line and whose lifetime is ħ/Γ. The engine keeps one complex number for each key and turns it exactly, sample by sample.
- **Real resonances as presets**, placed by their width over their mass (Particle Data Group, 2026): a ρ meson's thud (19 %), a Δ(1232), a Z boson's knock (2.7 %), an ω, a φ's soft mallet (0.42 %, the default), an η′ that rings for seconds, a J/ψ's needle (30 ppm), the Higgs boson and the Υ(1S).
- **Width grows as Mⁿ** from key to key: the same Γ/M on every key, the same lifetime on every key, or Sargent's rule for weak decays (n = 5), a bass that rings under a treble of ticks. **Phase at birth** starts a note from nothing (a sine) or at its peak (a cosine, with a click that fills the line's far tails).
- **Partial widths add.** Letting a key go opens a second decay channel (the pedal keeps it shut), and a firm press into a held key opens a third. A key struck again adds its amplitude to what still rings, so it may reinforce or cancel it.
- **Pitch bend is a boost:** the state's energy is γ times its mass, and time dilation makes it live γ times longer (the wheel to γ = 1.12, an MPE note's own bend to γ = 4). The mod wheel and an MPE slide are the width; Lift opens the key-up channel half or twice as wide.
- **Views:** every ringing key's line at its mass, with the last key's line under a glass; the decay law on a logarithmic scale, where a channel opening bends the line; the amplitude spiralling in the complex plane in slow motion; the spectrum and spectrogram. A guided tour in seven steps, eight demos, and the plugins and the Forte app have it too.

## 2026-11-12 — the clavichord's bass in tune; the marimba's deepest cut; fixes from a site audit

### Forte 0.50.1
- **The front page keeps its tab after About, All Plugins or Credits closes.** Closing one cleared the tab from the link, so the next search showed every tab and a reload lost the tab.
- **A value's gloss makes room above the keys of a phone held sideways.** There a strip control shows "600 Pa", not "600 Pa (61 mm of water)", which ran under the Regal's Volume slider and squeezed out the controls' names; the Controls still show the whole value.
- **A computer key let go while ⌘ is down no longer leaves its note sounding** (on every page and on Combinations): macOS sends no key-up then, so pressing ⌘ lets the held keys go.
- The instruments' notes no longer say that Quality is in the controls: it is beside the CPU readout at the top of the page.

### Vibraphone 0.11.1
- The bars' solver, which the marimba shares, gives up on a shape that is no bar where it searched for ever. The vibraphone's own bars never get there, and sound as before.

### Clavichord 0.3.0
- **The bass sounds in tune.** The tangent rides the strings on the key and the finger, which raises a string's fundamental most (63 ¢ at FF) and its partial n by 1/n² of that. The strings were tuned to put the fundamental on pitch, which left every other partial flat, by up to 57 ¢ at FF, 45 ¢ at C and 18 ¢ at c, where the fundamental is 15 to 60 dB under them and the ear takes the note from the partials. Each string is now tuned as a tuner's ear would have it: the partials' shifts, each weighed by its share of the stroke and by how well the soundboard gives it to the air around its frequency, average to nothing. From FF to c the partials that sound are within a few cents of the note (FF's 3rd to 8th are 3 to 6 ¢ sharp) and the fundamental is left sharp, 62 ¢ at FF, 46 ¢ at C, 14 ¢ at c; from c¹ up nothing moves by more than 2 ¢. FF's strings carry 20 N where they carried 18.7 N.
- **A 4′ string is tuned to its pair,** its fundamental on the pair's 2nd partial, and the three strings' partials there move the tangent as one. With the two in tune the model finds what a shared bridge gives: the 4′'s fundamental reaches the bridge opposed to the pair's 2nd partial, so the 2nd grows about 10 dB weaker and the 4th and 8th about 2 dB stronger. The option's hint and the tour say "a brighter, leaner bass" where they said "fuller".
- The course card's **tuned for its give** row lists what the tangent's give does to the fundamental, the 2nd partial and the 4th.
- A note's strings are designed in about half the time (the tangent's roots are found by an accelerated iteration).
- With **Full range** on, the keys below FF now sound sharp where they sounded flat (their thick wire's stiffness, 10 to 40 ¢ at A0), since the tuning leaves the wire's stiffness to the ear.
- The examples are rendered again.

### Marimba and Xylophone 0.2.1
- **Undercut depth near its top no longer freezes the page or the plugin on the marimba's highest keys.** Above about 117 % the cut asked of B7 and C8 was deeper than the bar is thick, and the model never finished solving them. The cut now stops with a twentieth of the wood left under it, which only the bars from A7 to C8, past the marimba's real compass, reach (between 111 % and 119 %).

### TESS 0.4.1
- The notes gave the photon noise of the default star (T = 9) as about 190 ppm a sample, the figure for T = 8. The model's is about 260 ppm, as it always played.

### Birdsong 0.2.1
- The notes called the place where the two onset lines cross, at tension ¼, a Takens–Bogdanov point. The lines belong to different rest points there; that point is at zero tension.

### Pulsars 0.2.1
- The notes said scattering at 150 MHz is a hundred thousand times longer than at 1.4 GHz. By the fit the model uses it is about five thousand times.

### Singing Dunes 0.2.1
- The notes gave C2's grains as 372 µm; 0.4 √(g/d) puts them at 367 µm.

## 2026-11-08 — the FC-300's pedals, and values that keep their room; the NMR's π pulses no longer click; a warning for a note out of range; RISE panel switches, fader mode and preset arrows

### Forte 0.50.0
- **The volume pedal reaches the top:** a volume pedal's toe down puts the page's Volume control at its top (+6 dB), heel down silent, (v/127)² between; it stopped at the default before.
- **EXP 2 is Morph:** on the pages, a Roland FC-300's EXP 2 moves the Morph slider (heel down its From preset, toe down its To one) on every instrument, as it comes and while Forte drives it. A keyboard's mod wheel and a Seaboard RISE's pad (Y) still move the mod wheel's control; the plugins can't tell the FC-300 from a keyboard, so there EXP 2 is still the mod wheel.
- **Values keep their room:** every slider's value (and the Combinations page's levels, Morph's and the backing's) keeps the width its widest value takes, so neither it nor the box and slider beside it grow or shrink as the number changes.
- **A note out of range says so:** a key struck past the keys an instrument plays, from a MIDI keyboard, a computer key or a song, now shows a short message naming the note and the keys that do play, e.g. "C7 is out of range (F1–F6)". Where a historical compass stops it, the message says to tick Full range; where Octave or Transpose moved a MIDI key there, it says how far. The same message shows on every instrument page, on the Combinations page (naming the instrument), and in the plugins' window and the Forte app.
- Messages (toasts) on phones now show above the controls' bar instead of behind it.
- The Seaboard RISE's panel puts each Expression switch (Strike, Glide, Slide, Press, Lift) at the end of its dimension's line, the same switch as in Controls: turned off, the line dims and says what the instrument does instead.
- The panel's fader-mode light no longer says "No fader or pad yet" in white mode: until a fader moves it asks for one (the RISE's mode button sends nothing over MIDI), turns white when a fader sends, and turns cyan when the RISE's own Glide, Slide or Press sensitivity moves by itself in the settings it reads. The pad, which sends in either mode, no longer counts as white.
- A Seaboard RISE's preset arrows step the Presets menu forward and back from the preset playing, instead of jumping to the preset their own count names, so they stay in step with the FC-300's pedals and the menu.

### NMR Spin Echo 0.3.0
- **π pulses no longer click:** the receiver is blanked for each π pulse, as a spectrometer's is. It
  closes over 1 ms, the pulse fires once it is shut, and it opens again over 2 ms as the probe rings
  down. Heard open, each pulse of the pedal, the echo train or Press clicked, because it turns the
  real channel from M_x to −M_x at once. A pulse now comes about a millisecond after the pedal.

## 2026-11-08 — the plugins build on Windows again

### Forte 0.49.1
- The plugin tests' combination file is checked out with `\n` line endings on Windows too, as the preset files are, so the Windows build compares it byte for byte with what the window saves and passes again (0.49.0's Windows plugins were held back by it).

## 2026-11-08 — your own combinations; buttons and switches as hardware; dropdowns open on a panel; dropdowns as hardware; the views on a rack

### Forte 0.49.0
- **Save your own combinations:** the Combinations page's Presets menu keeps combinations of yours
  after the starting ones, as an instrument's keeps your presets: *Save this combination…*, *Copy
  a link to this combination*, and *Your combinations and files…* (play, link, save to a file,
  delete, open a file). Each keeps its instruments, their keys, octaves, levels and every setting.
  A MIDI program change counts yours after the starting ones.
- **The Forte app saves them too:** a combinations menu beside **+** saves the instruments together
  as a file in a `Combinations` folder beside the instruments' presets, in the site's format, so
  the page and the app open each other's, and plays one again.
- **Each instrument's Presets menu on the Combinations page names the preset it plays,** instead of
  going back to *Presets…*, until a MIDI controller moves its settings; it also lists your own
  presets for that instrument from its own page. The page's menu names the combination playing
  until something changes.
- **Buttons are moulded keys** lit from above that press in, as the dropdowns are: in the header, the bars, the drawer, above the keys, in the views and in the plugins' window. Start audio is a key in the instrument's colour, and Tour, Songs, How it works and Plugin are round keys with the colour in their legends.
- **The toggles have lamps:** each view's and group's toggle, Latch, and each instrument's On in Combinations is a latching key with a lamp that lights in the instrument's colour, and stays pressed in while it is on.
- **Discover | Perform is a slide switch:** a slot cut into the panel, its cap at the mode the page is in.
- **A dropdown opens on a panel, not the system's list:** picked with a mouse or a trackpad, every dropdown on the pages, in Combinations and in the plugins' window opens a bevelled panel like the instrument menu's, its choices in rows, the chosen one lit by a lamp in the instrument's colour, its groups headed in small engraved capitals; the arrow keys, Enter and Escape work in it. A finger keeps the phone's or tablet's own picker, and the keyboard (Tab, then Space or Alt+Down) the system's list.
- **The MIDI button is a dropdown's button,** moulded with its arrows on a cap, as every dropdown is.
- **Dropdowns look like hardware:** every menu on the pages, in Combinations and in the plugins' window is a moulded button lit from above, its arrows on a cap of their own past a groove, that presses in while it opens; the instrument menu in the title is the same button, and its list and the MIDI menu open on a bevelled panel.
- **Presets show in a lit window:** the Presets menu (in the drawer, beside the keys in Perform and in the plugins' window), the Combinations menu, each instrument's Preset in a combination, and Morph's From and To are a display set in a dark bezel, lit from behind in the instrument's colour, as a PhuzzBox pedal's presets are.
- **The views are instruments on a rack:** in Discover, each view is a panel held by four screws, and each picture a screen recessed in a dark bezel, on every page and in Combinations. Perform shows the views bare, as before.

## 2026-11-08 — the drawer alike for every instrument

### Ribbon Piano 0.14.1
- **The drawer's Output is the room, the venue and the volume, as on every instrument:** the bridge forces, the torsion pickup, the soundboard body, the stereo spread and the highest partial move to a Listening group of their own in the Controls panel, and the treble voicing (the felt's tilt across the keyboard) to the Hammer. The plugins list the parameters in that order.

### Trautonium 0.3.1
- **The volume pedal leaves the drawer's Output** for a Pedal group of its own in the Controls panel; it stays above the keys.

### Telharmonium 0.2.1
- **The swell pedal leaves the drawer's Output** for a Pedal group of its own in the Controls panel; it stays above the keys.

### Bubble Organ 0.10.1
- **The surface echo leaves the drawer's Output** for a Hydrophones group of its own in the Controls panel.

## 2026-11-07 — The Forte app combines instruments as the Combinations page does; the FC-300 in the drawer, and the volume pedal on the Volume control; a drawer on every instrument page, and keys that fold away; no more backward compatibility before 1.0

### Forte 0.48.0
- **The Forte app plays up to four instruments at once, as the Combinations page does:** **+** beside the Instrument menu adds one, on every key, and a card for each under the header gives it the keys it plays (the same keys layer instruments, keys apart split the keyboard, and *Press a key…* takes the next one you strike), its octave, its level and on or off. A card's name shows that instrument's controls, presets and views below, ⤒ puts it first (the one whose parameters the host sees and automates), and × takes it away. The keyboard shows each instrument's keys in its colour, and a held note ends where it began when its keys or octave move. Layer, Split and Swap are gone from the window; a song saved with them opens with its first instrument alone.
- **A Roland FC-300 in the drawer**: once a page hears its switches, the drawer draws it as it plays (each switch lit while down, each expression pedal as far down as it is, the number pedals' red and green lights), with what each pedal does on that instrument (an organ's Leslie, the tremolo on the mod wheel, the soft pedal where it does nothing).
- **Forte can drive the FC-300**: *Let Forte drive it* puts it in its System Exclusive mode, from Roland's MIDI implementation in its manual. Every switch is then down only while held, as a piano's pedals are (no more latching); EXP 1's toe switch flips the soft pedal; ▲ and ▼ step through the presets, and the number pedals choose among the five around the one playing; its display shows the preset's number, its lights which pedal it is on, and its LCD the instrument and the preset. Nothing is written to it: switched off and on, it is as it came. Pages only (Chrome, Edge), after the browser's SysEx permission.
- **A volume pedal (CC7) moves the Volume control on every instrument page**, as the mod wheel moves its control: toe down is the Volume's default, heel down silent. A song's CC7, and the expression pedal (CC11), still turn the output down after the limiter; the plugins keep CC7 as that gain too.
- Moving the Volume, or another setting presets keep as it is (the room, the tuning), leaves the preset chosen in the menu and the drawer.
- **A drawer at the left of every instrument page**, whether or not a Seaboard RISE is plugged in: the Presets menu (with your own presets and saving and sharing in it), then Morph, the RISE's panel while one is plugged in, and the groups every instrument has, moved out of the Controls panel: Output (the room, the venue and the volume), Tuning and Expression, and the MIDI settings (the MIDI status opens them). Each section folds away, and the page remembers which. On a desktop it is a column at the left that folds to a thin rail; in a narrower window or on an iPad held upright it opens over the views from that rail; on a phone it slides in from a button at the left of the header. Over the page it stops above the keys, so presets can be tried while playing. In Perform it starts folded, and the presets menu still sits in the keyboard bar.
- **The keys fold away**: a button at the left of the keyboard bar hides the on-screen keys (and their size and range buttons), leaving the bar with its volume and pedal, for playing from a MIDI keyboard; the views and the controls take the room. Every page remembers it.
- **The plugins' and the Forte app's window has the same drawer**: at its left, Morph, Output, Tuning, Expression, MIDI and CPU, each folding; its chevron folds it to a rail. The window's keys fold away from the button at the left of their bar too.
- **The five oldest pages keep their settings where every other page does:** the Ribbon Piano, Tonewheel Organ, Tine Piano, Black-Hole Keyboard and Huygens Keyboard now save to `forte/<id>/params/v1` instead of the names they had before the shared page code, so each starts once from its defaults (and the Combinations page reads them the same way as the rest).
- The plugin tests keep only each instrument's latest release's saved state below 1.0, and a release replaces it (`node tools/contract.mjs --save-states`); from 1.0 every release's is kept.

## 2026-11-06 — The Black-Hole Keyboard on the shared page code; Brass compressor; the RF cavity bells no longer crash when a held high key is pressed; celesta boxes; Combinations, a page for playing instruments together; credits for every instrument; CUORE keeps sounding when Doping moves under a held key; Expression switches: Strike, Glide, Slide, Press and Lift on every instrument; Glide on the bars and bells; Glide on the electric organs; Glide on the physics instruments; Glide on the strings; Huygens on the shared page code; Huygens keeps playing under heavy rail sag; Lift on every instrument; limiter ceiling; The Regal's soft pedal works its tremulant on the page too; The Tonewheel Organ on the shared page code; Phones held upright: more room for the views; The Ribbon Piano on the shared page code; a preset changes without a click; Presets turn off what makes little sense; Press on nine physics instruments, and Slide on TESS; Press on the strings, bars, bells and electric pianos; nearly silent presets; the RISE's panel follows presets and the octave buttons; search slips; Slide and Press on the Tonewheel Organ and Telharmonium; Slide on the glass armonica and clavicylinder; Slide on the organs: a key held part way; Slide on the Sticky-Pad Piano; Slide and Press on the Singing Arc and Huygens Keyboard; Slide on CUORE, the Wind Harp, Collider Showers and Whistlers; Press on the Ion Chain; Slide on the strings, bars and bells; Slide on the tine and reed pianos; Strike on the Singing Arc and the Huygens Keyboard; The Tine Piano on the shared page code; velocity readouts

### Forte 0.47.0
- The shared page code takes an instrument's own velocity mapping for MIDI and the on-screen keys, its computer keys' velocity, and an older page's name for its saved settings, so the five pages that predate it can move onto it.
- **Combinations, a page of its own for playing several instruments at once:** up to four, each on the keys you give it (the same keys layer them, keys apart split the keyboard, three or four splits and layers at once), with its own octave, preset, level and on/off, and its name linking to its own page. An instrument comes on as you left it on its page, and its Presets menu can take those settings again. Eight combinations to start from (the piano and strings, an organ's bass under an electric grand, a gong below a gamelan, timpani, marimba and glass armonica across three splits, and more), which a MIDI program change picks too. Its views: a lane for each instrument across the whole keyboard with its notes as they sound, and the spectrum and spectrogram of the sum. Songs play on it, its CPU pill adds up every instrument, and everything goes through one more limiter on the sum. On the front page and in every page's menu.
- **+ Layer is gone from the instrument pages:** the Combinations page does what it did, and more. The Forte app keeps its **+** beside the Instrument menu.
- The Credits page names the sources of the 16 instruments it had left out: the harpsichord, free-reed organ, vibraphone, carillon, celesta, steel pan, electric grand, tine piano, tangent clavier, sticky-pad piano, magnetic resonator piano, singing arc, bubble organ, spring keyboard, wind harp and quantum keyboard. A test keeps every instrument on it.
- **Expression switches:** every instrument has a switch for each of the five ways a key is played beyond which key it is, as a Seaboard names them: Strike (how hard it goes down), Glide (a note's own pitch bend, MPE), Slide (its own CC74), Press (aftertouch and MPE pressure) and Lift (how fast it comes up: release velocity). They are in a new Expression group, on the site and in the plugins, saved with presets, songs and links. Off, Strike plays every note as hard as the computer keys (in a plugin, the window's keys), Lift releases every note at the instrument's own speed, and Glide, Slide and Press are ignored; a switch turned off while a note is bent, slid or pressed lets it go. The pitch wheel and the mod wheel are their own controls and stay. A page and a plugin show the switches their instrument answers to (in a plugin, its last parameters): the others follow as instruments learn them.
- A descriptor's `lift` says what a slow or a fast release does, as `aftertouch` says what pressing does, and `strike: false` marks an instrument that velocity doesn't change (`shared/expression.js`).
- **Glide that bends one way:** an instrument whose notes bend only up (or down), and only so far, says so (`mpe.way`, `NoteExpression(down, up)`), and what its Glide does on the RISE's panel (`glide`).
- **Lift on every instrument:** how fast a key comes up (release velocity: a Seaboard's Lift, or a keyboard that sends it) now shapes every instrument's release, and every page and plugin has the Lift switch. A slow lift lets a note go gently, up to twice as long as usual; a fast one ends it as much sooner, and on some sets off what only a quick hand does (a mallet's touch, a grace stroke). A key let go with no release velocity (the computer keys, the pedal, a keyboard that sends none) or a middling one plays exactly as before.
- `native/core/include/forte/lift.h` gives the engines one scale for it (`liftScale`, `liftPast`, `LiftTouch`); `test/lift-tests.mjs` checks every instrument.
- **The limiter has a ceiling:** no sample leaves louder than −0.45 dB, on the pages and in the plugins. Without look-ahead, its 2 ms attack let the first milliseconds of a hard chord, or a train of brass shock fronts, out several dB over full scale for the sound card to clip: a five-note chord at full velocity clipped on 27 instruments (Brass, Gong Keyboard, Cimbalom, Grand Piano and Ringing Planets the most). A peak that would pass the ceiling now takes the gain down at once, and the gain comes back over the limiter's release.
- On a page, a sostenuto (CC66) or soft pedal (CC67) that the instrument gives a parameter of its own works that parameter, as it already did in the plugins.
- The shared page code keeps an instrument's console (the organ's drawbars and switches) in its settings and shows it to presets, links, the plugin's window and a controller's faders as parameters, so the last of the older pages runs on it.
- On a phone held upright, when the keyboard bar's buttons would wrap onto a second line, the ◀ ▶ buttons beside the overview step aside (the overview still pans, as it does on a phone held sideways), so the bar takes a line less and the views get about 44 px more.
- **No click on a preset's change:** choosing a preset (from the menu, a program change, Default settings, your own presets or a link) fades the sound out over 6 ms, changes it, and fades it back in over 12 ms. Before, a preset that changes the sound at once clicked: one without a soundboard or a radiator, another bell or pickup, about 30 instruments in all. Moving a control still changes the sound straight away. The same goes for the plugins and the Forte app, for the Preset parameter and your own presets.
- `offInPresets` (shared/expression.js): an instrument's presets turn off the Expression switches that make little sense on it, the approved table's "Off in presets" column. The defaults keep every switch on, and anyone can turn them back on.
- A test plays every factory preset beside its instrument's defaults and fails on one more than 25 LU quieter at its loudest key (`node tools/loudness.mjs presets` lists them all).
- **A preset moves the RISE's faders:** choosing a preset shows its values on the panel's faders and pad, and, once the panel has read the RISE's settings, sets the RISE's three fader lights to match while it's in MIDI mode (white lights). In its cyan mode the lights show its own sensitivities and are left alone.
- **The octave buttons move the keywave:** once the panel has read the RISE's settings, it reads them again every two seconds while the page shows, so the keywave's notes follow the RISE's octave buttons (and transpose) without a note being played. A change of sensitivity made on the RISE shows too.
- The front page's search forgives a slip: a word of four letters or more that finds nothing as typed finds the words one letter away (two from nine letters on), a letter wrong, missing, extra or two swapped, and marks them, so "harpsicord", "vibrophone" and "schroedinger" find their instruments.
- **A slide can move a control of its own:** a descriptor's `mpe.slide` may name the parameter a note's own slide (MPE CC74, a Seaboard's Slide) moves for that note, as `{ param, max }`, rather than the mod wheel's (`shared/expression.js` `slideOf`); the pages, the plugins (`InstrumentInfo::slide`) and the RISE's panel follow it.
- A descriptor's `strike` may say what velocity does where it isn't how loud, and the Seaboard panel shows it (`shared/rise.js`).
- Every computer keys' velocity reads the same way: the velocity (0.05–1), then what it means at the instrument after a dot, e.g. "0.70 · jack 40 cm/s". The Electric Grand showed only its hammer's speed, the others put the meaning in brackets, some without saying what moved. The Ribbon Piano and the Tine Piano, which still set the hammer's speed itself, follow when they move onto the shared controls.

### Ribbon Piano 0.14.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** a finger pressing a note's strings behind the bridge: up to a semitone sharp.
- **Lift:** How fast the damper falls: a slow lift leaves a longer tail, a fast one stops the string sooner. It can be turned off in the Expression group.
- The page runs on the shared page code, as every newer instrument does: the same keys, MIDI, controls, pedals and Panic. It still offers the engine each key's strings ahead of the notes, so the sympathetic strings ring along. Saved settings carry over.
- Velocity reads as on the other hammered instruments, the MIDI velocity first, then the hammer's speed ("0.72 · hammer 2.50 m/s"), and its slider moves through MIDI velocity evenly. The on-screen keys map their depth through the same velocity curve as MIDI, as they already did when the Ribbon Piano is the second instrument of a layer or split.
- Every preset turns off Glide and Press.
- **Press:** a firm press rests a palm on a held note's strings: it shortens and darkens.
- **Slide:** a note's own slide moves where its hammer strikes, towards the agraffe, at the strike: brighter and thinner.

### Harpsichord 0.10.0
- **Expression switches:** Strike and Lift can each be turned off, in the Expression group.
- **Glide:** a finger pressing a note's strings on their back length: up to a semitone sharp.
- Every preset turns off Glide and Press.
- **Press:** a firm press lays the buff on a held note's strings: a lute sound.
- **Slide:** a note's own slide moves its quills towards the nut, nasal as the lute row, at the pluck.

### Pipe Organ 0.11.0
- **Expression switches:** Strike, Glide, Press and Lift can each be turned off, in the Expression group.
- **Slide:** how far a key opens its pallet, its pipes' own wind: part open, a softer, flatter note. A new *Pallet: how far it opens* knob sets it for every key.

### Free-Reed Organ 0.11.0
- **Expression switches:** Strike, Glide, Press and Lift can each be turned off, in the Expression group.
- **Slide:** how far a key opens its pallet: part open, a softer, darker, slower-speaking note that sags a little flat. A new *Pallet: how far it opens* knob sets it for every key.

### Vibraphone 0.11.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** a hard mallet pressed on the bar and dragged along it: up to a semitone flat.
- **Lift:** A fast lift lets the mallet rest on the bar a moment, damping it even with the pedal down. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a firm press holds the mallet into the bar: the dead stroke.
- **Slide:** a note's own slide moves its mallet from the bar's centre towards its end, at the stroke.

### Carillon 0.8.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** the bell swinging toward you or away: a Doppler shift of up to thirty cents.
- **Lift:** A fast lift lets go of the wire so sharply that the clapper swings back for a grace stroke. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a firm press holds the clapper against the bell, muting it.
- **Slide:** a note's own slide raises where its clapper strikes, from the soundbow up the waist.

### Celesta 0.6.0
- The notes give the resonator boxes' real effect: without them a bar is about 45 dB quieter at C4 and 16 dB at C8, not 15–20 dB; a test now holds the model to those figures.
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** a finger resting on the bar: a few cents flat, and duller.
- **Lift:** How fast its felt damper falls: a slow lift leaves a longer tail, a fast one stops the bar sooner. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Press:** a firm press presses the felt damper onto a held note's bar.
- **No resonators** and **Struck on the node** use hard felt and fast hammers: with soft felt the bars alone, or a bar struck where its fundamental has a node, were 25–40 dB quieter than the celesta and could hardly be heard.

### Kalimba 0.5.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** a fingernail pressing the tine on its bridge: up to a semitone sharp.
- **Lift:** A fast lift brushes the thumb back over the tine; with the tines damped on release, a slow lift lets the fingertip settle gently. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a firm press rests a finger on the tine, damping it.
- **Slide:** a note's own slide moves the thumb from the tine's tip towards the bridge, at the pluck.

### Steel Pan 0.6.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** a hand pressing the note's rim: up to a quarter tone sharp.
- **Lift:** The hand muting on release: a slow lift lands gently (a longer tail), a fast one firmly; with the notes let ring, a fast lift rests the stick on the note a moment. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a firm press holds the stick into the note, muting it and the notes beside it that only ring along. Pressure still rolls nothing.

### Hydraulis 0.3.0
- **Expression switches:** Strike, Glide and Press can each be turned off, in the Expression group.
- **Lift:** How the finger lets the slide go back: a slow lift holds it against its spring, closing the pipe gently; a fast one flicks it home. It can be turned off in the Expression group.
- **Slide:** how far a key pushes its slide across the pipes' holes: part way, a softer, flatter note. A new *Slide: how far it goes in* knob sets it for every key.

### Regal 0.2.0
- **Expression switches:** Strike, Glide, Press and Lift can each be turned off, in the Expression group.
- The soft pedal (CC67, or an FC-300's third switch) turns the tremulant on while it is down on the page, as in the plugins, instead of softening the keys.
- **Slide:** how far a key opens its pallet: part open, a softer, duller note, and at the end of the slide the tongues barely beat. A new *Pallet: how far it opens* knob sets it for every key.

### Clavichord 0.2.0
- **Expression switches:** Strike, Slide, Press and Lift can each be turned off, in the Expression group.
- **Glide:** the finger rocking onto the key, as Press does: a semitone's glide presses as hard as full pressure, and the note goes sharp.

### Brass 0.2.0
- A gentle compressor rides fortissimo notes and chords, whose shock fronts put their peaks 10 to 17 dB over full scale. The page's limiter used to catch them by ducking the whole sound 8 to 12 dB at once and letting it back up, which pumped; now it has a dB or two left to do. Mezzo-forte and quieter are untouched.
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How the breath stops: a slow lift tapers the note, a fast one is a tongue stop. It can be turned off in the Expression group.

### Timpani and Tabla 0.3.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** The hand damping the head: a slow lift lets it ring on, a fast one stops it (with the heads let ring, only a fast lift brings the hand down). It can be turned off in the Expression group.

### Marimba and Xylophone 0.2.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** a hard mallet pressed on the bar and dragged along it: up to a semitone flat.
- **Lift:** A fast lift lets the mallet rest on the bar a moment, damping it. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a firm press holds the mallet into the bar: the dead stroke (the tube rings on a moment). Pressure still rolls nothing.

### Gamelan 0.2.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** a hand pressing the bar's end, or the gong's rim: a few cents flat.
- **Lift:** The damping hand: on release, a slow lift lets it settle gently (a longer tail) and a fast one stops the bar; damping at the next stroke, a fast lift damps at once. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Press:** a firm press damps the bar with the other hand, as gamelan players do.

### Cimbalom 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** a finger pressing a note's course behind the bridge: up to a semitone sharp.
- **Lift:** With the dampers on the keys, how fast the felt falls back on the course: a slow lift leaves a longer tail, a fast one stops it sooner. It can be turned off in the Expression group.
- Every preset turns off Glide.

### Musical Saw 0.2.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How the bow leaves the blade: a fast lift springs it clear and the trapped note rings on, a slow one drags it off, damping the blade. It can be turned off in the Expression group.

### Tubular Bells 0.2.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** the tube swinging on its cord: a Doppler shift of a few cents.
- **Lift:** How fast the damper bar falls: a slow lift leaves a longer tail, a fast one stops the tube sooner. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Press:** a firm press lays a hand on the tube, muting it.

### Electric Grand 0.12.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** a finger pressing a note's strings behind the bridge: up to a semitone sharp.
- **Lift:** How fast the damper falls: a slow lift leaves a longer tail, a fast one stops the strings sooner. It can be turned off in the Expression group.
- Every preset turns off Glide and Press.
- **Press:** a firm press mutes a held note's strings by the bridge with a palm.
- **Slide:** a note's own slide moves where its hammer strikes, towards the end of the string, at the strike.

### Tonewheel Organ 0.13.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** the newest held note's bend turns the motor, and the whole organ with it: two semitones either way.
- **Lift:** The key's speed coming up: a slow lift opens its nine contacts one by one, each with its click; a fast one nearly together. It can be turned off in the Expression group.
- The page runs on the shared page code, as every other instrument does: the same keys, MIDI, controls and Panic, with its drawbars, switches, swell pedal, Space for the Leslie and ` for the motor as before. Saved settings carry over. The on-screen keys now play as hard as you press them, as on the other pages.
- Every preset turns off Glide and Press.
- **Slide:** a key held part way closes only the first few of its nine contacts (they touch their busbars at different points of the travel), so some of the drawbars' pitches sound and the rest stay silent, a different few on each key. A new *Key travel* knob sets it for every key; a held key follows it.
- **Press:** the swell pedal, from the newest held note: its press opens the swell the rest of the way from where the pedal is.

### Tine Piano 0.13.0
- **Expression switches:** Strike and Glide can each be turned off, in the Expression group.
- **Lift:** How fast the damper falls: a slow lift leaves a longer tail, a fast one stops the tine sooner. It can be turned off in the Expression group.
- Every preset turns off Press.
- **Press:** a firm press lays a finger on the tone bar: a darker, shorter note.
- **Slide:** a note's own slide moves its hammer out along the tine, at the strike: a fuller blow.
- The page runs on the shared page code, as every newer instrument does: the same keys, MIDI, controls, pedal and Panic. Saved settings carry over.
- Velocity reads as on the other hammered instruments, the MIDI velocity first, then the hammer's speed ("0.66 · hammer 1.80 m/s"), and its slider moves through MIDI velocity evenly. The on-screen keys map their depth through the same velocity curve as MIDI, as they already did when the Tine Piano is the second instrument of a layer or split.

### Reed Piano 0.12.0
- **Expression switches:** Strike and Glide can each be turned off, in the Expression group.
- **Lift:** How fast the damper falls: a slow lift leaves a longer tail, a fast one stops the reed sooner. It can be turned off in the Expression group.
- Every preset turns off Press.
- **Press:** a firm press lays a finger on the reed's tip, muting it.
- **Slide:** a note's own slide moves its hammer towards the reed's tip, at the strike: a bigger swing, more bark.

### Tangent Clavier 0.11.0
- **Expression switches:** Strike, Glide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the tangent leaves the string: a fast lift pulls it off sharply, with its thwack; a slow one eases it off. It can be turned off in the Expression group.
- **Slide:** a note's own slide lays the mute bar's felt on its strings alone, as far as the finger slides.

### Sticky-Pad Piano 0.11.0
- **Expression switches:** Strike and Glide can each be turned off, in the Expression group.
- **Lift:** The pad's return: a slow lift lets the reed ring on, a fast one slaps the pad back onto it. It can be turned off in the Expression group.
- Every preset turns off Press.
- **Press:** a firm press mutes the reed by the pickup with a hand.
- New knob, "Where the pad grabs the reed" (Pad and bond group, 50–95 % of the way to the tip, 80 % by default as Hohner set it). Toward the clamp the reed is stiffer under the pad and lets go of a smaller swing, so the note is quieter and thinner, and the landing pad chokes it less. Toward the tip the note is louder. It applies to new notes.
- Slide: a note's own slide moves its pad toward the clamp, to 55 %. The page and the plugin gain their Slide switch.

### Trautonium 0.3.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the finger leaves the wire: a slow lift eases off as the resistance rises, so the pitch slides up; a fast one lets go at once. It can be turned off in the Expression group.

### Telharmonium 0.2.0
- **Expression switches:** Strike and Press can each be turned off, in the Expression group.
- **Glide:** the newest held note's bend sets the motor's rheostat: the shafts follow through the flywheel, two semitones either way.
- **Lift:** How fast the relay opens: a slow lift parts its contacts gently, a softer click; a fast one sharply. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Slide:** how many of its eight harmonics a key's relay draws, from the ground tone up: a slide all the way leaves the ground tone alone. A new *Relay draws* knob sets it for every key; a held key's relay opens and closes its blades as it changes, each with its click.

### Magnetic Resonator Piano 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** a note's own bend moves its loop up (or back down) the string's harmonics, to the one nearest, as the MRP's own pitch bend did.
- **Lift:** How fast the drive ramps down and the damper falls: a slow lift lets the string sing on, a fast one stops it sooner. It can be turned off in the Expression group.

### Ondes Martenot 0.2.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How the intensity key lets go: a slow lift fades the note, a fast one cuts it. It can be turned off in the Expression group.

### Cellulophone 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** the newest held note's bend sets the motor's speed: the discs follow through their inertia, two semitones either way with the wheel.
- **Lift:** How fast the key's mirror tilts back out of the beam: a slow lift fades the note, a fast one cuts it. It can be turned off in the Expression group.
- Every preset turns off Glide.

### Viola Organista 0.12.0
- **Expression switches:** Strike, Glide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the key lifts the string off the wheel: 60 ms for a slow lift, the tone thinning as it goes, 4 ms for a fast one. It can be turned off in the Expression group.
- **Slide:** a note's own slide moves where the wheel bows its string, towards the bridge (sul ponticello), as it sounds.

### Glass Armonica 0.11.0
- **Expression switches:** Strike, Glide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the finger leaves the glass: a slow lift drags off it, damping the bowl; a fast one leaves it ringing. It can be turned off in the Expression group.
- **Dry fingers** presses hard (20 × threshold): dry skin gives only a whisper, which at the usual pressure was about 30 dB below the other presets.
- **Finger below the rim:** a new Finger knob for where the finger rubs, from the rim down the bowl's wall: lower, the higher families fall away, a darker, softer note.
- **Slide:** a note's own slide moves its finger down the wall, as it sings.

### Clavicylinder 0.4.0
- **Expression switches:** Strike and Press can each be turned off, in the Expression group.
- **Glide:** the bar pressed off its centre: a few cents either way.
- **Lift:** How fast the bar's cloth leaves the glass: a slow lift drags it off, quieting the bar; a fast one leaves it ringing. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Where the glass touches the bar:** a new Bars knob that moves the rub toward the lowest mode's node: a thinner, edgier note, slower to speak, most of all in the bass.
- **Slide:** a note's own slide moves where the glass touches its bar, at the touch.

### Hurdy-Gurdy 0.3.0
- **Expression switches:** Strike and Press can each be turned off, in the Expression group.
- **Glide:** the melody's tangent pushed harder into the chanterelles: up to a semitone sharp, the players' vibrato.
- **Lift:** A slow lift lets the tangent sag off the string: the pitch slides down to the next stop or the open string. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Slide:** the melody note's own slide presses the chanterelles harder onto the wheel.

### Pyrophone 0.11.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the parted flames close up: a slow lift lets the tone fade as they rejoin, a fast one stops it. It can be turned off in the Expression group.

### Singing Arc 0.10.0
- **Expression switches:** Glide can be turned off, in the Expression group.
- **Lift:** How fast the key's contacts part: a slow lift lets the spark die away in a long hiss, a fast one snaps them open. It can be turned off in the Expression group.
- **Slide:** the electrode gap, from the newest held note (up to 6 mm at full), as the Electrode gap knob moves it.
- **Press:** the arc current, from the newest held note: up to twice the knob's, a louder arc. Channel pressure is every key's.
- Strike: velocity is how hard the key closes its contact. A soft key closes it slowly, and the note swells in later (half its level in about 180 ms at the softest). A hard one closes it with a jolt that knocks the capacitor's charge off the arc's voltage, and the note sounds at once (in 30–65 ms). The computer keys' 0.75 plays as before. The Expression group gains its Strike switch, and the plugin gains its parameter.

### Singing Voice 0.2.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the breath falls: a slow lift is a sighing release, a fast one a clean stop. It can be turned off in the Expression group.

### Cristal Baschet 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** a finger loading the rod's tip: a few cents flat.
- **Lift:** How fast the wet fingers leave the rods: a slow lift drags them off, the rods singing on a moment; a fast one leaves them ringing free. It can be turned off in the Expression group.
- Every preset turns off Glide.

### Huygens Keyboard 0.12.0
- **Expression switches:** Glide can be turned off, in the Expression group.
- The page runs on the shared page code, as every newer instrument does: the same keys, MIDI, controls, Hold and Panic. The ↑/↓ readout under the keys shows the pulse coupling as its slider does. Saved settings carry over.
- **Rail-sag coupling no longer goes silent under a big chord:** with the sag on, a chord with many high keys, or keys bent far up by MPE (a Seaboard RISE's ±48 semitones), drew more current than the rail's explicit step could follow, and the rail overshot further each sample until the output was NaN and the keyboard fell silent. The rail is now solved each sample with its load (every key's resistor), so it settles where source and keys balance however heavy the load.
- **The regulator follows the load:** it raises the source by the sag the averaged load would cause, so the rail averages the supply's setpoint at any load. Before, under a heavy load it caught up over seconds and the pitch hold swung the pitch by an octave or more meanwhile. The pitch hold is now bounded to an octave either way.
- The Rail sag only preset's release is about 1 dB different; the other presets are unchanged.
- **Lift:** How fast the key's supply falls: a slow lift lets the lamp flash on more and more slowly as it fades, a fast one cuts it. It can be turned off in the Expression group.
- **Slide:** a note's own coupling: how hard the other lamps' firings kick its lamp, from the Pulse coupling knob's up to 15 %. Slid fully, a tritone that locks to 7:5 is pulled into a fifth.
- **Press:** opens the key's keyer further, up to twice as loud: a stronger flash, its firings untouched.
- Strike: velocity is how fast the key brings its lamp's supply on and opens its keyer. The softest key takes eight times the Key attack, so the note eases in. The hardest takes an eighth of it, switching the note on at once. The computer keys' 0.75 plays as before. The Expression group gains its Strike switch, and the plugin gains its parameter.

### Gong Keyboard 0.12.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** a hand pressing the rim, stiffening the plate: a few cents sharp.
- **Lift:** The hand damping the plate on release: a slow lift lands gently (a longer tail), a fast one firmly. It can be turned off in the Expression group.
- Every preset turns off Glide.
- **Press:** a firm press holds the mallet against the plate, muting it.
- **Thick bronze** is struck with a harder mallet head (20 MPa, not 4): the soft head barely stirred so heavy a plate, and the preset was about 35 dB below the others. It still stays linear.

### Black-Hole Keyboard 0.11.0
- The page runs on the shared page code, as every newer instrument does: the same keys, MIDI, controls and Panic (which now lets go of the on-screen keys too). The on-screen keys map their depth through the same velocity curve as MIDI, as they already did when the Black-Hole Keyboard is the second instrument of a layer or split. Saved settings carry over.
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** the remnant's recoil toward us or away: the whole wave Doppler-shifted, pitch and time together, up to thirty cents.
- **Lift:** A fast lift sets off a second, smaller merger: a black hole of half the mass rings down an octave up. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Press:** matter falling in. A firm press drops a clump into the held key's black hole at once and every 0.15 s, each ringing it again, up to a third as hard as its merger; a hole whose ringing has died away rings anew.

### Quantum Keyboard 0.11.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** squeezing the well: every level, and the pitch, up to an octave higher.
- **Lift:** The measurement that ends the note: a fast lift collapses the state at once, a slow one lets it decohere slowly. It can be turned off in the Expression group.

### Bubble Organ 0.10.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the nozzle shuts: a slow lift still lets bubbles go as it closes, a fast one snaps it shut on a last small bubble. It can be turned off in the Expression group.

### Spring Keyboard 0.8.0
- **Expression switches:** Strike, Slide and Lift can each be turned off, in the Expression group.
- **Glide:** a hand stretching the coil: its waves and echoes faster or slower, up to two semitones.
- **Press:** a firm press holds the hammer into the coil, muting it.

### Star Keyboard 0.8.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** the star's orbit in a binary: a Doppler shift of up to ten cents.
- **Lift:** A slow lift lets the convection's driving die away rather than stop at once. It can be turned off in the Expression group.

### Wind Harp 0.9.0
- **Expression switches:** Strike, Glide, Press and Lift can each be turned off, in the Expression group.
- **Slide:** a key's own gustiness: the same gusts, felt at its strings as strongly as its slide says, as the Gustiness knob would there.

### Storage Ring 0.7.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** the beam's energy ramped: its betatron tune, and the sidebands with it, move; the ring's own pitch stays.
- **Lift:** How the beam is dumped: a slow lift scrapes it away gently, a fast one fires the abort kicker. It can be turned off in the Expression group.

### RF Cavity Bells 0.6.0
- **No more "memory access out of bounds":** pressing into a held key (aftertouch, a Seaboard's Press), or turning up the Beam current while one is held, started its train of bunches with the first one long overdue. On keys whose bunches come less than a block apart (G6 and up at the default spacing) the engine then wrote before its output, and the page stopped with that error. A train now starts on the next of the accelerator's buckets, every bunch spacing from the strike on, so it builds the field in step with the strike's whatever moment the pressure comes.
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the RF is ramped down: a slow lift lets the cavity ring on, a fast one stops it. It can be turned off in the Expression group.

### Collider Showers 0.5.0
- **Expression switches:** Strike and Press can each be turned off, in the Expression group.
- **Glide:** the crystal's temperature: its speed of sound, and every mode, a few per cent.
- **Lift:** A fast lift is a pile-up: a second, smaller shower lands in the crystal. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Slide:** a note's slide before its strike is where its particle lands off the crystal's axis, as the Impact point knob would set it there; its neighbours take their shares from there.

### Whistlers 0.5.0
- **Expression switches:** Strike and Press can each be turned off, in the Expression group.
- **Glide:** the field line's L-shell: the whistler's nose higher or lower, two semitones either way.
- **Lift:** A slow lift lets the whistler fade slowly; a fast one sends an echo hopping back from the other hemisphere. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Slide:** a note's slide before its stroke is its own field line's plasma density (up to ten times the default), as the Plasma density knob would set it there.

### Early Universe 0.4.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** the plasma's sound speed: every acoustic wave faster or slower, two semitones either way.
- **Lift:** When recombination comes: a fast lift freezes the sound at once, a slow one lets it stream away. It can be turned off in the Expression group.
- **Press:** a held note's primordial amplitude grows with its key's press, up to twice: every wave larger.

### Hydrogen Lamp 0.5.0
- **Expression switches:** Strike, Glide and Slide can each be turned off, in the Expression group.
- **Lift:** The afterglow when the discharge stops: a slow lift draws it out, a fast one cuts it short. It can be turned off in the Expression group.
- **Press:** a held lamp's discharge current rises with its key's press, up to four times: lines twice as strong and broader.

### Project 8 0.5.0
- **Expression switches:** Strike, Glide and Slide can each be turned off, in the Expression group.
- **Lift:** How the trap opens: a slow lift lets the electron drift out, its signal fading; a fast one loses it at once. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Press:** a firm press deepens the key's trap up to four times, so its electron stays longer before it radiates itself out.

### ABRACADABRA 0.6.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** the Earth's speed through the halo: a tiny Doppler shift, up to ten cents.
- **Lift:** How fast the magnet ramps down: a slow lift over up to four times the ramp, a fast one in a quarter of it. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Press:** a held key's magnet field strengthens with its press, up to twice: a signal twice as strong above the same noise.

### TESS 0.4.0
- **Expression switches:** Strike can be turned off, in the Expression group.
- **Glide:** a second planet's tug: the transits come early or late, up to ten cents.
- **Lift:** A slow lift fades the light curve out through its dips; a fast one cuts it at once. It can be turned off in the Expression group.
- Every preset turns off Glide and Lift.
- **Slide:** a note's own impact parameter, its planet's path across the star, from the knob's to a grazing transit at full.
- **Press:** a held key's planet grows with its press, its transit up to twice as deep.

### CUORE 0.4.0
- **A held key no longer goes silent when Doping moves a long way** (3.4 to 4.9 K, or back): the
  thermistor's resistance jumps 45 times under it, its electrons run away electrothermally, and the
  step took that growth as decay, ran the wrong way and reached NaN. The step now caps the growth
  it takes (ROS2 stays second order with any Jacobian) and follows the runaway; the note settles
  to sound as a key struck at the new Doping.
- **A step that still leaves the physical range after every halving is kept in it**, instead of
  starting the next from millikelvins and volts no thermistor reaches: big pulses in a small
  crystal at a long heater period (a sample is seconds of the crystal's time) went to NaN too.
- The defaults and every preset sound exactly as before.
- **Expression switches:** Strike, Glide and Press can each be turned off, in the Expression group.
- **Lift:** A slow lift fades the pulses out, the heater firing ever weaker; a fast one cuts the crystal's cooling tail short. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Slide:** a note's slide before its strike is its own thermistor's bias (up to 15 V), as the Bias voltage knob would set it there: a faster pulse, its gain moving. The heat sink stays shared.

### Ion Chain 0.2.0
- **Expression switches:** Strike and Glide can each be turned off, in the Expression group.
- **Lift:** The cooling laser: a fast lift cools the ions at once, a slow one gently, letting them ring on. It can be turned off in the Expression group.
- **Press:** a held key's laser pushes its ions in step with their motion, making up the share of the electrodes' loss that the key is pressed: pressed fully, they ring on undiminished while it is held.

### Chladni Plate 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** the clamp tightened, stiffening the plate: up to a semitone sharp.
- **Lift:** How the bow leaves the plate: a fast lift springs it clear and the plate rings on, a slow one drags it off, damping it. It can be turned off in the Expression group.
- Every preset turns off Glide.

### Birdsong 0.2.0
- **Expression switches:** Strike, Glide, Slide and Press can each be turned off, in the Expression group.
- **Lift:** How fast the air sacs empty: a slow lift lets the song fall away, a fast one clips it. It can be turned off in the Expression group.

### Ringing Planets 0.2.0
- **Expression switches:** Strike, Glide and Slide can each be turned off, in the Expression group.
- **Lift:** How the recording stops: a slow lift fades the ringing, a fast one cuts it. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Press:** aftershocks. A firm press rings the planet again at once and every 0.4 s while it stays pressed, the harder the larger (from 1.2 magnitudes below the main shock, Båth's law, to 0.3 below).

### Pulsars 0.2.0
- **Expression switches:** Strike and Slide can each be turned off, in the Expression group.
- **Glide:** the pulsar's binary orbit, toward us or away: a Doppler shift of up to ten cents.
- **Lift:** A slow lift fades the pulse train out before the pulsar switches off; a fast one cuts it, the dispersed tail too. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Press:** a held pulsar's beam brightens with its key's press, up to twice as bright.

### Singing Dunes 0.2.0
- **Expression switches:** Strike, Slide and Press can each be turned off, in the Expression group.
- **Glide:** the avalanche's shear rate: its boom a few per cent higher or lower.
- **Lift:** How fast the flow drains when the push stops: a slow lift lets the boom run on, a fast one stops it. It can be turned off in the Expression group.

### NMR Spin Echo 0.2.0
- **Expression switches:** Strike, Glide and Slide can each be turned off, in the Expression group.
- **Lift:** How the receiver closes: a slow lift fades the echoes out, a fast one cuts them. It can be turned off in the Expression group.
- Every preset turns off Lift.
- **Press:** a firm press runs the key's own echo train: π pulses on its sample alone every echo time, up to four times as often the harder it is pressed.

## 2026-11-06 — screen readers, keyboard focus and Reduce Motion; Cimbalom; the cristal Baschet; the Gamelan; the gong plays the same from a Seaboard as from the computer keys; a Windows installer and Linux packages; the Marimba and Xylophone; songs from MIDI files; the site works offline; a hung page view fails the page check by name; the Pipe Organ answers a Seaboard's Press; Huygens and the springs in the plugin window's views; the site's views in the plugin window; Morph between two presets; a Seaboard RISE's panel at the left of every page; a Seaboard RISE's own settings, read and set from its panel; the Musical Saw; a Seaboard's resting finger leaves the notes alone; site review fixes; split and layer two instruments in the Forte app; split and layer two instruments on the site; the page check splits its pages and reuses its base's counts; transpose and octave; Tubular Bells; the page check's Songs step waits as long as its other clicks

### Forte 0.46.0
- **A screen reader names everything:** the symbol buttons in the keyboard bar (⌨, − +, ◀ ▶) say what they do; each view's picture is named by its view and described by its caption; a slider says its value as the page shows it (10.0 ‰, not 523) on every page; a control's ⓘ explanation is read after its name; the bubble above the keys is read out as it opens; the keys are one named picture, not a list of letters; the MIDI pill announces a device; and on the front page each Listen, Plugin and How it works names its instrument.
- **Keyboard focus stays where it was:** a button or menu used from the keyboard (Tab, then Enter or Space) keeps the focus, so Tab goes on to the next control and a screen reader keeps its place, instead of starting again at the top. The pointer still hands the keys back to the instrument. A group's title in the Controls panel is no longer a Tab stop that does nothing.
- **A focus ring on every control** reached with Tab, in the instrument's colour, including the handle between the views and the controls.
- **Reduce Motion:** with the system's setting on, every view draws four times a second instead of every frame, so it steps rather than scrolls and swings, and nothing in the page slides, springs or scrolls smoothly.
- `tools/check-pages.mjs` fails on a control a screen reader can't name, a view's canvas without a name or a slider without its value as text; `test/site-tests.mjs` on a view with an animation loop of its own.
- **A Windows installer:** All Plugins' Windows box has *Installer*,
  `Forte-plugins-windows-setup.exe`, with every instrument in every format. Its Components page
  installs everything, the Forte app alone, or the formats and instruments you tick; the VST3s
  and CLAPs go where every DAW looks, the apps in `C:\Program Files\Forte` with Start menu
  shortcuts, and it uninstalls from Settings. Unsigned, so SmartScreen asks once.
- **Linux packages:** All Plugins' Linux box has *.deb* (Debian 13, Ubuntu 24.04, Mint 22 and
  later) and *.rpm* (Fedora 40 and later), with every instrument in `/usr/lib/vst3`,
  `/usr/lib/clap` and `/usr/lib/forte`, the Forte app in the app menu and as `forte`, and the
  libraries they need. A newer package upgrades the one before.
- The `native` workflow builds both on its full runs and installs, verifies and uninstalls each
  on a clean system (Windows; Debian, Ubuntu and Fedora containers) before a release keeps them.
- The download boxes wrap between their groups (All, the formats, the Forte app, the
  installers), never in the middle of one, so a phone no longer leaves a bar at a line's end.
- **♪ Songs, on every page:** a song played live on the instrument, its keys going down as it plays. Six public-domain pieces of Forte's own (Bach's Prelude in C, the opening of Für Elise, Petzold's Minuet in G, Greensleeves, the Ode to Joy and Amazing Grace, as MIDI files in `songs/`), or any MIDI file of yours: *Open a MIDI file…*, or drop a `.mid` on the page. ▶ Play / ■ Stop, where it is (drag to move) and its speed, 50 to 150 %.
- A song plays as a MIDI keyboard does, through the velocity curve, the pedals, pitch bend and the mod wheel; of a General MIDI file the page leaves out the program changes, volume and drums. A song that would mostly fall beyond the instrument's keys moves by whole octaves to fit them, and the card says so.
- The songs are kept with the site for offline use.
- **Forte works offline:** on the first visit the browser keeps a copy of the whole site in the background (about 5 MB), so every instrument then opens and plays without a network, the iPhone's home-screen app above all. A service worker (`sw.js`) serves each page and everything it loads (scripts, styles, WebAssembly, READMEs, icons) from the copy, online or not, so a page never mixes files from two releases; the front page's demos and the link pictures stay online only.
- A new release downloads in the background, only the files that changed, each checked against the release's list, and takes over on the way to the next page when no other Forte tab shows the old one (or once every Forte page is closed). A home-screen app left open looks for one when it comes back after an hour.
- Offline, an address the site doesn't have shows the site's 404 page, and a demo's ▶ Listen button goes back when it can't play.
- `tools/release.mjs` writes the service worker's list (`tools/offline.mjs`) as the release's last step, and a pull request into `live` fails when it isn't the site's; `tools/check-offline.mjs` (in the `pages` job) opens every page offline, starts its audio and tries a release.
- `tools/check-pages.mjs` gives each page view 300 s (`--timeout` changes it). A view that hangs, as a few did on GitHub's runners and held the `pages` job for hours, is listed by name (`HUNG  kalimba/ phone: timed out after 300 s while opening the instrument menu (running …)`) with the step it was at and the JavaScript the page was running, paused in the debugger. Its browser context is closed, the other views carry on, and the view is opened once more in a new context: a page that hangs twice fails.
- A click in the page check waits up to 10 s for its target, not 2 s, so a busy runner no longer fails a toggle that works. Each pass also says how long its slowest page view took.
- **The plugin window's views get what a page reads from its engine's memory:** an instrument's plugin copies that data out with the engine's message (`native/plugin/site.h`, `Views`), so its views draw it as the page does.
- **The plugin window shows the instrument's views:** its new **Views** button, beside the pedal, opens a pane above the controls with the views from the instrument's page (the modes, the waveforms, the spectrum and spectrogram), drawing what the plugin plays: the DAW's notes and automation, a MIDI keyboard, the window's own keys and controls. Drag the bar between the pane and the controls to share the window, or double-click it to go back to the usual share; the window remembers both. The window opens larger (1000 × 760).
- Each plugin carries its page and the site's shared code and serves them to its window itself, so the views need no network; the downloads grow by about 300 KB a plugin. While the views show, the plugin sends the window the engine's messages and its sound (before the room and the limiter); with them hidden it sends nothing more than before.
- A plugin release is published when Forte's version moves too, since the plugins now carry `shared/`.
- `editor.html?instrument=<slug>`, served by `npm run serve`, is the plugin window with a real instrument's engine playing silently, for working on the window in a browser.
- **Morph, on every instrument page and in every plugin:** one slider that takes the sound from one preset to another. A Morph group, last in the Controls panel, has *From* and *To* (Default settings, the instrument's presets or your own) and the *Morph* slider: at 0 % the sound is From, at 100 % it is To, and between every setting the two give moves part of the way, a number smoothly (by equal ratios where its control is logarithmic) and a choice or a switch halfway across. Volume, the room and the tuning stay as you have them, as they do when you choose a preset.
- Choosing a preset from the Presets menu makes it the one you morph from, with the slider back at 0 %; choosing the one you morph to puts the slider at 100 %. At either end the Presets menu names that preset.
- The page keeps From, To and the slider in the browser, per instrument; they are in no preset or link.
- **In the plugins and the Forte app** Morph from, Morph to and Morph are parameters of their own, saved with the song: a DAW can automate Morph to sweep between two presets. The plugin's own presets (files) are not among the choices, only the instrument's.
- **The RISE's panel:** while a Seaboard is plugged in, each instrument page draws it at the left, as PhuzzBox draws its pedal: its three faders and its XY pad, with the controls they move on that instrument and where they are; whether it's in MIDI mode (white lights) or hasn't sent a fader yet (cyan: its own sensitivity); its keywave, a dot for each finger across where it glides, up where it slides, as big as it presses; and its five dimensions, Strike, Glide, Slide, Press and Lift, each lit while it comes in, with the newest finger's value and what it does here. It says when the RISE isn't sending MPE, or MPE is off in the MIDI menu. The chevron folds it to a rail (remembered); on a phone it follows the controls.
- Each instrument's descriptor says what pressing into a held key does (`aftertouch`), and `test/mpe-tests.mjs` checks that the engine does something with pressure exactly when it says so.
- **The RISE's own settings:** the RISE's panel reads its settings over SysEx, once the browser allows it (a button the first time, then by itself): its MIDI mode and bend range, how it sends Press and Slide, its faders' and pad's CCs, its octave and transpose, its firmware and battery, and what differs from what Forte expects. **Set up for Forte** (pressed twice) writes MPE on a lower zone of 15 at ±48, Slide on CC74 (absolute), Press as channel pressure and the faders and pad on CC 107, 109, 111, 113 and 114, then reads it back; five **Sensitivity** sliders set its Strike, Glide, Slide, Press and Lift. The RISE keeps them, as it keeps what ROLI Dashboard writes. Nothing is written but by those. The protocol is GRAB's (github.com/demixme/GRAB, MIT), confirmed there on the original RISE 25 and 49 and the RISE 2.
- The RISE's panel shows Slide as the instruments now hear it: how far each finger has slid from where it landed (its dot still sits where it is on the key).
- **A note's slide is from where its finger landed:** MPE's CC74 (and a plugin host's per-note
  brightness) now moves a note's mod-wheel control by how far the finger has slid from where it
  landed, towards either end of the key, instead of by where it is on the key. A Seaboard sends
  each note's position as it lands, so a finger resting mid-key put every note's control halfway
  to its top (nearly silencing Quantum, NMR, Project 8 and the Spring Reverb, rolling the Marimba
  and the Steel Pan). Now a note plays as the computer keys play it until the finger slides.
- **A drawn switch in the bar above the keys is a plain checkbox there:** the Regal's tremulant drawknob was cut in half on a desktop and took a row of its own on a phone; its twin in the Controls panel keeps the drawknob. Its ⓘ reads "About Tremulant", without the hyphen the knob's legend needs.
- **A group whose controls are all hidden says why:** instead of a bare heading, it says how to bring them back (a descriptor's group can give the words as `empty`).
- **A phone held sideways, short of room in the keyboard bar, drops the overview's ◀ ▶** (the overview still scrolls the keys when dragged or tapped), so a pedal button is no longer cut short; a checkbox in the bar keeps its name beside its box.
- The front page's description names the science instruments too, and About says which keyboard rows are the black keys.
- **Two instruments at once in the Forte app:** **+** beside the Instrument menu layers a second instrument with the first, so both play every key, or splits the keyboard between them, the second below the split point (any key from C1 to C7, or the next one you press). A bar under the header switches between Layer and Split, swaps the two, and picks whose controls and presets the window shows; × takes one away. The keyboard marks each one's keys in its colour, and the app reopens with both, as they were. Each keeps its own settings, Volume included, so the balance is theirs; the pedals, the wheels and Panic reach both, a program change the one shown, Quality and MPE are the computer's and the controller's, and a gentle limiter keeps the two together under full scale. A host sees the first instrument's parameters.
- **Two instruments at once on every page:** **+ Layer** in the keyboard bar, beside ⌨, adds a second instrument, as in the Forte app: layered with the page's, so both play every key, or split from it, the second below the split point (any key from C1 to C7, or the next one you press). Its panel picks the second, Layer or Split, its preset and its volume, and links to its page; the second plays with the settings from its own page, and its preset and volume here are its settings there too. The keys show which one plays each key in its colour, with a line at the split. The computer keys, the keys on screen and MIDI all reach it; the pedals, the wheels, aftertouch, pitch bend, MPE and Panic reach both, and a program change only the page's. A gentle limiter keeps the two together under full scale. Each page remembers its second until you choose "No second instrument".
- `tools/check-pages.mjs --shard k/n` checks every nth page from the kth, so CI checks the pages on two machines at once.
- `--base-json a.json,b.json` with `--base <ref>` compares with the counts a run on `<ref>` wrote with `--json`, and opens only the pages of `<ref>`'s that they have no counts for (a new page, or a file not written yet). Each run on `main` and `live` keeps its counts, so a pull request's page check opens each page once, not twice.
- **Octave and Transpose for MIDI keyboards, on every page and in every plugin:** they move the MIDI keys up to four octaves and twelve semitones either way, so a 25-key controller reaches all 88 keys, or a piece fingered in one key sounds in another. A note held while they change ends where it began, as do its poly pressure and its MPE bend and slide; a note moved past MIDI's 0–127 plays nothing. The keys on the screen and the computer keys play what they show. The plugins have them as Transpose and Octave parameters (in the window's MIDI group, saved with the project, after MPE), moving CLAP's note events and note expressions too, and the Forte app keeps them when the instrument changes and gives both instruments of a layer or split the same (the split point stays on the keyboard's own key).
- **The MIDI menu:** once MIDI is on, the MIDI status opens one menu with Touch (the velocity curve), MPE, Octave and Transpose, in place of the Touch and MPE pills beside it, so the header keeps to one line in a 900-pixel window and a phone can reach them too. Every page shares the four; while the keys are moved the status says how far, in the instrument's colour, and turning MIDI on says so in a toast.
- The page check's Songs step waits up to 10 s for ♪, a song and ✕, as its other clicks do, not 2 s, so a busy runner no longer fails a page whose Songs works.
- New on the front page: Marimba and Xylophone, Gamelan, Cimbalom, Musical Saw, Tubular Bells and Cristal Baschet.

### Ribbon Piano 0.13.0
- Keyboard focus is kept after Enter or Space, its views follow Reduce Motion, and its sliders say their values as shown.
- Its page follows the plugin in the plugin window's Views.
- **Your own presets and links** in the Presets menu, as on every other page (it was the one page without them), and with them Morph and the tour's presets.

### Harpsichord 0.9.1
- Its engine's messages reach the plugin window's views.

### Pipe Organ 0.10.0
- **Aftertouch leans on the bellows:** pressing into a held key (polyphonic aftertouch, MPE pressure such as a Seaboard RISE's Press, or channel pressure) raises the wind the bellows' weights set, up to double and no further than 6000 Pa, as on the Free-Reed Organ. The wind is every key's, so the hardest-pressed key sets it, and it falls back when that key lets go: the pipes grow louder and brighter, and overblow if you lean hard on a high wind.
- The Seaboard RISE's panel says what Press (aftertouch) does here: leans on the bellows: more wind, up to double.

### Free-Reed Organ 0.10.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more wind, up to double.

### Vibraphone 0.10.1
- The bars' finite elements take the material they solve (aluminium, as before), so the Marimba and
  Xylophone's wooden bars share them. The sound is unchanged.

### Steel Pan 0.5.0
- **Pressure no longer rolls a note:** a Seaboard sends pressure from any finger at rest, which set
  every held note rolling. The mod wheel and a note's own MPE slide still roll.

### Hydraulis 0.2.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the pumpers work harder, and the wind rises.

### Regal 0.1.2
- The Seaboard RISE's panel says what Press (aftertouch) does here: more weight on the bellows.

### Clavichord 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the tangent presses harder: the note goes sharp.

### Brass 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: blows harder, up to half as hard again.

### Timpani and Tabla 0.2.0
- The Seaboard RISE's panel says what Press (aftertouch) does here: pressed firmly, the heel goes into the head: the pitch rises.
- **The heel comes only with a firm press:** pressure below half does nothing, and the heel goes in
  from there to full pressure, so a finger resting on a Seaboard no longer mutes every held drum.
  Leaning in still swoops the bayan.

### Marimba and Xylophone 0.1.0
- **Rosewood bars, cut to a chord.** Every key is a bar solved by finite elements (the vibraphone's
  Timoshenko beam, with the wood's stiffness, density and soft shear), its arch cut shaped until
  the marimba's first three modes sit at 1 : 4 : 10, or the xylophone's thicker bar's first two at
  1 : 3 (its third falls near 6). Instrument switches between them; Undercut depth takes the cut
  away down to a plain bar's clang.
- **Wood loses fast:** the rosewood's internal friction (anchored on Aramaki et al.'s measured
  rosewood bars) gives a short note whose upper partials die first; a knob from dry to ringing wood.
- **The resonators:** a stopped tube under each bar, cut to a quarter wave of its note (1.2 m at C2),
  coupled to the bar through the air in the gap; and the tube's second resonance, three times higher,
  on the xylophone's twelfth. A centred mouth sits under mode 2's node and gets nothing from it: move
  it off centre and the twelfth speaks through the tube.
- **Mallets and the roll:** a stiffening mallet head from soft yarn to hard plastic; held notes roll
  (the two mallets in turn) on the mod wheel, on aftertouch for one key and on MPE slide; Space holds
  the keys down. A marimba has no dampers, so letting go of a key only ends its roll.
- Views: the bar to scale with its modes in slow motion, the tube's two standing waves and the energy
  in bar and tube, spectrum, spectrogram and the mode table. Fifteen presets, demos, a guided tour and
  the plugin (AU code Mrmb).
- **Pressure no longer rolls a note:** a Seaboard sends pressure from any finger at rest, which set
  every held note rolling. The mod wheel and a note's own MPE slide still roll.

### Gamelan 0.1.0
- **New instrument: the Gamelan**, the bronze orchestras of Java and Bali, from their physics. A gangsa's bars hang over bamboo tubes, a saron's lie on a trough: thick bronze bars solved as Timoshenko beams (Huang's frequency equation), cut to their notes, that bend and, struck off their axis, twist; a gangsa's bar and its tube are two oscillators sharing the air, so its note is louder and shorter. A bonang's kettles and the hanging kempul and gong ageng ring the modes measured on real gongs (Perrin et al. 2014; Krueger, Gee and Grimshaw 2010), boss or face; a gong ageng's curved face makes its note's second harmonic, which beats against its second round mode a little below: the great gong's slow throb, on a knob.
- **Pélog and sléndro**: pélog's seven notes on the white keys (nine-equal steps), sléndro's five on the black (240 ¢), the two sharing pélog 6; or the keyboard's twelve. The keyboard's tuning moves either.
- **Ombak**: in Bali every metallophone has a partner tuned a few hertz away, so each note beats; the beat is the same number of hertz in every register. On the mod wheel, and each MPE note's slide is its own pair's.
- **The damping hand**: each stroke stops the player's last bar (a chord rings on), or key-up does, or nothing; Space lifts it. **The whole gamelan** gives each octave its own instrument and player: gong ageng, kempul, slenthem, demung, saron, peking.
- Eight demos, a guided tour, 15 presets, and its plugins (AU `Gmln`).

### Cimbalom 0.1.0
- New instrument, in the traditional section: Schunda's concert cimbalom (Budapest, 1874) and,
  under **Instrument**, the hammered dulcimer, all 88 keys.
- **The hammers:** thrown, not pressed: a light head on a flexible stick, free while it touches
  the strings, with a cotton, leather or bare wood face (Hunt–Crossley contact, solved each
  sample); a whippy stick lets the head strike alone and come back. The strike point is the mod
  wheel and each key's MPE slide.
- **The strings:** courses of four steel strings (three copper-wound in the bass; two on the
  dulcimer), each a stiff string's stretched partials, slightly out of tune with each other.
  They share the bridge and drive each other through it (Weinreich): in step they drain four
  times as fast, out of step the note beats and lingers.
- **The dulcimer's divided strings:** its treble bridge splits each string 2 : 3, so the side
  not struck sounds a fifth away and rings along where their partials meet.
- **Dampers:** a felt bar that held keys lift (or, as on the real cimbalom, only the pedal, or
  none at all, as on the dulcimer); with it up the other courses ring along as sympathetic
  strings.
- **Tremolo:** hold a key and the hammers keep striking it at **Tremolo** rate, aftertouch
  setting how hard.
- **The soundboard:** a plate's modes under the bridges, radiating the strings' force.
- Views: the course's string and hammer, the decay, each stroke's contact force, the spectrum
  and spectrogram.
- Twelve presets, seven demos, a guided tour, and the plugins (AU code `Cimb`).
- The Seaboard RISE's panel says what Press (aftertouch) does here: how hard the tremolo strikes (with the tremolo on).

### Musical Saw 0.1.0
- The Seaboard RISE's panel says what Press (aftertouch) does here: the bow presses harder.
- New instrument, in the traditional section: a tapered steel saw blade, its handle held between
  the knees and its tip in the fingers, bent into an S and bowed on its back edge or struck with
  a felt mallet, all 88 keys (past the blade's compass, the same saw built bigger or smaller).
- **Why it sings:** bending a curved sheet stretches it, so the curved blade on either side of
  the S's inflection is stiffer to waves that vary across it, and a mode is trapped where the
  curvature turns over, away from the hands (Shankar, Bryde and Mahadevan, 2022). The blade is a
  thin shallow shell (Donnell); its trapped modes are solved across the width (a free–free beam)
  and along it (a table of the one-dimensional problem, checked against its harmonic limit and a
  variational bound). Five modes are played.
- **The bend plays the note:** the blade narrows toward the tip, so the player slides the S
  along it for each note up; **How tight the S** squeezes the mode and raises it, **Blade
  thickness** moves every note toward the handle.
- **The leak:** a loose bend lets the mode tunnel through the curved blade to the hands
  (WKB transmission times the bounce rate, Gamow's), and the note dies in a moment. **Bent into a
  J**, with no inflection, nothing is trapped: a dull clunk (Q about 10 against 150).
- **The bow:** rosin's friction on the edge, stick and slip solved implicitly each sample, its
  threshold worked out from the trapped mode's losses; **Bow pressure** as a multiple of it,
  **Bow speed**, and **Where it is played** from the sweet spot at the inflection: 5 cm off, the
  note falls silent, or on high notes jumps to the second trapped mode. Velocity and aftertouch
  press harder; pressing too hard, it bites. **A felt mallet** rings it instead.
- **Playing:** the knee's vibrato fading in (mod wheel), pitch bend, MPE (each note's bend,
  slide and pressure), and **One saw**, the instrument as played: one note that slides to each
  key pressed while another is held. A key let go lifts the bow and lays a hand on the blade;
  the pedal holds the hand off.
- Views: the saw from the side and from above, with the trapped mode where it is; the trap (the
  band edge along the blade, the note and the hands); the key's numbers; spectrum and
  spectrogram.
- Ten presets, eight demos, a guided tour, and the plugins (AU code `Musi`).

### Tubular Bells 0.1.0
- New instrument, in the traditional section: orchestral chimes, brass tubes 1½ inches across hung
  from a frame and struck on their caps with a rawhide mallet. The orchestra's C4–F5 by default,
  or all 88 keys (Full range (A0–C8): every key a tube cut to its pitch).
- **The tubes:** free Timoshenko beams (bending, shear and rotary inertia, Cowper's shear
  coefficient for a thin-walled tube), the cap at the struck end a point mass with its rotary
  inertia. Every tube is solved as it is cut, for the metal (brass, aluminium or steel), the
  diameter, the wall and the cap, and up to 48 modes play live.
- **The strike note:** each tube is cut so that mode 4 sounds an octave above its key; modes 4, 5
  and 6 then lie near 2 : 3 : 4, and the ear hears the missing fundamental, a pitch no mode
  plays. The Strike note view puts every mode on that note's harmonics.
- **The air:** each mode radiates as a line of dipoles along the tube; below coincidence (a few
  hundred hertz) the air flows round it, above it the high modes lose their energy in a second or
  two while the strike note hums on. Two microphones in front of the frame hear each mode with
  its own gain and phase, the low tubes on the left and the high ones on the right, the farther
  one a little later; Listening distance moves them.
- **The mallet:** a Hertzian contact of about a millisecond (rawhide), from a leather-wrapped
  face that leaves the strike note alone to brass that rings every mode; the strike point moves
  down the tube, where modes with their nodes there drop out. The mod wheel and MPE slide set the
  face, per note with MPE.
- **The damper bar:** felt on every tube whose key is up, lifted by the sustain pedal (or the
  Pedal held down switch).
- Views of the frame (the struck tube bending, the mallet, the bar), the strike note, the mode
  table, the spectrum and the spectrogram; twelve presets, eight demos and a guided tour.

### Electric Grand 0.11.1
- Replay and the motion's speed keep keyboard focus after Enter or Space.

### Tonewheel Organ 0.12.1
- Keyboard focus is kept after Enter or Space, its views follow Reduce Motion, its sliders say their values as shown, and the vibrato scanner is a named picture.
- Its page follows the plugin in the plugin window's Views, the console's drawbars and switches included.

### Tine Piano 0.12.1
- Keyboard focus is kept after Enter or Space, its views follow Reduce Motion, and its sliders say their values as shown.
- Its page follows the plugin in the plugin window's Views.

### Reed Piano 0.11.1
- Replay keeps keyboard focus after Enter or Space.

### Tangent Clavier 0.10.1
- Replay and the motion's speed keep keyboard focus after Enter or Space.
- The Seaboard RISE's panel says what Press (aftertouch) does here: the tangent presses harder: the pitch rises.

### Trautonium 0.2.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: presses the wire harder onto the rail: louder.

### Telharmonium 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: presses the key further in: louder.

### Magnetic Resonator Piano 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more current in the electromagnet.

### Ondes Martenot 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: presses the intensity key harder: louder.

### Cellulophone 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the key goes deeper: more light, louder.

### Viola Organista 0.11.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: presses the string harder onto the wheel.

### Glass Armonica 0.10.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the finger presses harder on the glass.

### Clavicylinder 0.3.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the key presses harder on the cylinder.

### Hurdy-Gurdy 0.2.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the hand leans into the crank (every string).

### Pyrophone 0.10.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: parts the flames further.

### Singing Arc 0.9.1
- The Talking arc group says to choose Talking arc under Arcs, rather than showing an empty heading.

### Singing Voice 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the lungs push harder.

### Cristal Baschet 0.1.0
- **A new instrument: the Baschets' cristal (Paris, 1952).** Glass rods stroked by wet fingers, each clamped on a steel stem whose bending mode is the note: the stems are Euler–Bernoulli beam elements carrying the rod's mass and rocking, each cut so its speaking mode is the key's note and then tuned by playing it, as a maker does.
- **The finger** grips and slips on the glass by the friction Couineaux, Ablitzer and Gautier fitted to fingers on glass (2023), solved in closed form each sample: the note speaks above a threshold pressure the stability analysis gives, grows from nothing just over it, turns rough past Schelleng's limit, and goes quiet with dry fingers. Strokes go back and forth (20 cm each way), toward you (lifting and landing again) or on and on; the stroke's speed is the loudness.
- **The radiators:** the stems pull on a heavy collector whose fibreglass cones radiate as pistons, a cut-steel flame adds its bending modes, and 24 steel whiskers ring in sympathy where one meets a harmonic and sway slowly through them (Couineaux 2025).
- Views of the resonator bending and the stick and slip at the finger, a table of each stem's modes and thresholds, 14 presets, a guided tour, eight demos, and the plugins (AU code Cris).
- MIDI: velocity and the mod wheel (or a key's MPE slide) set the stroke's speed, aftertouch presses harder, Space or the sustain pedal keeps the fingers stroking; a Seaboard RISE's faders move the wetness, the rods' place on their stems and the whiskers' sway, and its XY pad the pressure and speed.
- The Seaboard RISE's panel says what Press (aftertouch) does here: the wet fingers press harder on the rods, up to twice.

### Huygens Keyboard 0.11.1
- Keyboard focus is kept after Enter or Space, its views follow Reduce Motion, and its sliders say their values as shown.
- **The lamp firings and what the chord is actually playing move in the plugin window's Views**, as on the page.
- Its page follows the plugin in the plugin window's Views.

### Gong Keyboard 0.11.0
- **Pressure no longer chokes the gong:** aftertouch put a hand on the gong, so a Seaboard, which
  sends pressure from any finger resting on a key, choked every held note within a second (and a
  channel's pressure damped gongs the sustain pedal was holding). Pressure now does nothing, as on
  Tubular Bells and the Gamelan: the gong rings while the key is held and the hand goes on when it
  is let go, from a Seaboard, a keyboard with aftertouch or the screen alike.

### Black-Hole Keyboard 0.10.1
- Keyboard focus is kept after Enter or Space, its views follow Reduce Motion, and its sliders say their values as shown.
- Its page follows the plugin in the plugin window's Views.

### Bubble Organ 0.9.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more gas through the nozzle: more bubbles.

### Spring Keyboard 0.7.1
- **The echoes of the last strike show in the plugin window's Views**, as on the page.

### Star Keyboard 0.7.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: drives the star harder, up to twice.

### Wind Harp 0.8.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the wind blows harder.

### Storage Ring 0.6.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more RF voltage.

### RF Cavity Bells 0.5.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more beam current.

### Collider Showers 0.4.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more pile-up.

### Whistlers 0.4.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more chorus.

### CUORE 0.3.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: more heat in each pulse.

### Chladni Plate 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: the bow presses harder.

### Birdsong 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: a harder breath, which sharpens the note.

### Singing Dunes 0.1.1
- The Seaboard RISE's panel says what Press (aftertouch) does here: pushes more sand down the face.

## 2026-11-04 — Brass; Forte's version moves with the front page's new instruments; the NMR Spin Echo

### Forte 0.45.0
- **Six new instruments on the front page:** Timpani and Tabla, Singing Voice, Birdsong, Ringing Planets, Pulsars and Singing Dunes, which went out on 4 November while Forte's own version stayed at 0.44.0.
- **A new instrument now moves Forte's version too** (`tools/release.mjs`): it is new on the front page, so a release with a first release in it bumps Forte by at least a minor and names the new instruments under it.
- New on the front page: Brass and NMR Spin Echo.

### Brass 0.1.0
- New instrument, in the traditional section: a tenor trombone, a B♭ trumpet and a flugelhorn,
  blown by a player's lips, all 88 keys (past each horn's compass, the same horn built bigger or
  smaller by octaves).
- **The lips:** an outward-striking valve, a mass on a spring blown open by the mouth, with
  Bernoulli flow into the mouthpiece's cup solved in closed form each sample; a tongued attack.
- **The bore:** each horn's cylinders, cones and Bessel flare as travelling waves (Kelly–Lochbaum
  junctions, fractional delays, the walls' losses), radiating from the bell; a plunger over it
  (mod wheel, and each key's MPE slide).
- **Shock waves:** in the narrow tubing a loud wave's crests travel faster than its troughs, so
  at fortissimo the wave steepens into a shock before the bell (Hirschberg et al., 1996): the
  blare of loud brass. **Air nonlinearity** turns it off (linear acoustics) or doubles it; the
  steepening matches Fubini's solution within 1.5 %.
- **The player:** picks the partial and the slide position or valves (C4 in third position, C4
  on the trumpet 1+3), sets the slide on the bore's own impedance peak, and listens: the slide
  and the lips follow the ear onto the note, and each key remembers. A measured regulation
  evens the keys out.
- Views: the waves along the unrolled horn, the lips, mouthpiece and the wave reaching the bell,
  the impedance the lips play into, the spectrum and spectrogram.
- Eleven presets, four demos, a guided tour, and the plugins (AU code `Bras`).

### NMR Spin Echo 0.1.0
- **A new instrument in Devices: an NMR spectrometer as a keyboard.** Every key is a tube of liquid in a magnet whose field puts the sample's lowest line on the note (A4 is 9.75 T, a 415 MHz magnet); its protons precess and the receiver, mixed down against the 0 ppm reference, plays their chemical shifts. Ethanol, ethanol with its OH exchanging, water, ethyl acetate and 2-propanol (Gottlieb, Kotlyar and Nudelman's shifts and couplings).
- **The spins solved exactly.** Each molecule's Hamiltonian (chemical shifts and J couplings, composite spins for equivalent protons) is diagonalised for every key's field, so the multiplets beat at their couplings, and on the low keys (weak magnets) the spectra turn second order: lines lean and new ones appear. Past E6 ethanol needs a magnet stronger than the strongest built (30.5 T).
- **Hahn's echo on the pedal.** Notes fade as the field's spread fans the spins out (Lorentzian, Gaussian or a gradient's sinc), and the pedal's π pulse brings every sounding note back as an echo, weaker by T₂; with the echo train on, holding the pedal fires a Carr–Purcell–Meiboom–Gill train. Diffusion in a gradient steals the later echoes; the J modulation a π pulse cannot refocus comes through.
- **T₁ and the pulse angle.** Each key's magnetisation recovers with T₁, so repeated 90° strikes saturate and small tip angles keep sounding; the pedal's pulse inverts it. Quadrature stereo (real and imaginary channels), a receiver held open or left ringing, probe noise, the shim on the mod wheel, MPE bends as each note's own field offset, 15 presets, a guided tour, 8 demos and the plugins (AU code Nmrs).

## 2026-11-04 — Birdsong; the Timpani and Tabla; the Singing Dunes; the Hydrogen Lamp's physics for any gas; helium in the Hydrogen Lamp; molecular hydrogen in the Hydrogen Lamp; the Ringing Planets; Pulsars; the Singing Voice

### Timpani and Tabla 0.1.0
- **Forte's first membranes.** Every key is a drum: a pedal timpani, the tabla's dayan or its bayan,
  each head solved for its key (its Bessel modes, the air riding on it and carrying its sound away,
  the air in the kettle or the shell) and tightened until its principal sounds the note.
- **The air makes the timpani musical:** its overtones land near a fifth and an octave above the
  principal (Rayleigh; Christian et al. 1984). Take the air away and they fall back to the bare
  Bessel ratios; take the kettle away and the thud drops.
- **Raman's drum:** the dayan's black syahi, a loaded patch fitted to Raman's measurements, puts nine
  modes on the first five harmonics; without it they scatter.
- **Strokes:** felt, wooden and fingertip beaters with a stiffening contact; the strike point on the
  mod wheel and MPE slide; a resting finger for the tabla's Na and Tin; closed strokes (Te, Ke).
- **Tension:** the pitch-bend wheel is the timpani pedal; aftertouch and MPE pressure are the heel
  pressing into the head (the bayan's swoop); a hard stroke starts sharp and glides down.
- Views: the drumhead from above in slow motion, the overtones against the bare head's, spectrum,
  spectrogram and the mode table. Thirteen presets, seven demos, a guided tour and the plugin (AU
  code Drum).

### Singing Voice 0.1.0
- **A voice built from the body that makes it**, after Bell Labs' Voder (1939), the keyboard
  that spoke: Ishizaka and Flanagan's two-mass vocal folds (1972), set flapping by the breath
  (Bernoulli flow, contact, turbulent breath noise), into a 44-section Kelly–Lochbaum tract
  (1962) radiating from the lips. Five vowels, oo, aw, ah, eh and ee, fitted to Peterson and
  Barney's formants (1952), on the mod wheel (and MPE slide, one singer at a time). Each key is
  its own singer, who tunes their folds' tension by ear and opens the jaw for high notes
  (formant tuning, as sopranos do). Lung pressure (louder and brighter), folds held apart
  (breathy, a whisper) or squeezed (pressed), chest or head voice, the tract's length (bass to
  child), the larynx tube's singer's formant, vibrato and flutter. Twelve presets, a guided
  tour ending with *Daisy Bell*, and the plugin (AU code Sing).

### Hydrogen Lamp 0.4.0
- **Its physics works for any gas:** the cascade, the glow's step response and the engine now take a gas's levels and lines from a table, with a second, faster clock for a ladder of slow levels, ready for helium and molecular hydrogen. Hydrogen sounds exactly as before, to the last bit.
- **Helium:** a new Gas switch fills the lamp with helium, its levels and lines from NIST up to n = 25, with the yellow D₃ line on the key. Singlets and triplets cascade as two ladders; a discharge favours the triplets, more so when it is cool; a nebula gives the helium line ratios astronomers use to weigh the Big Bang's helium; the laser pumps the singlet P levels; α turned up splits the triplets' J levels; and helium's low lines stay sharp where hydrogen's are Stark-smeared. Six helium presets and a tour stop.
- **Heat:** a fourth excitation, a hot gas whose collisions fill each level by its Boltzmann factor, for either gas.
- **The views follow the gas:** the spectroscope names helium's lines, and the energy levels show its singlet and triplet ladders side by side.
- **Molecular hydrogen:** a third gas, H₂, with the infrared 1–0 S(1) line on the key. Its ground state's 302 levels and slow quadrupole lines (ExoMol) run on a clock of their own, beside the Lyman and Werner bands (MOLAT) and the Fulcher band of a hydrogen tube. A discharge lights the Fulcher band and the atoms' Balmer lines; Recombination becomes a cloud lit by starlight, whose fluorescence lights the high vibrational levels; Heat is a shocked gas; the laser pumps one level of B. An *Atoms among the molecules* setting mixes in the atoms' lines. Five presets, a tour stop and a two-panel level diagram.
- **Big gases keep their strongest lines:** helium and H₂ keep at most 400 lines in each band, which changes helium's quietest lines a little and nothing that sounds.

### Birdsong 0.1.0
- **A songbird's syrinx as a keyboard**, after Gabriel Mindlin's group: every key a bird whose
  labia are the normal form of a flow-driven oscillator (Gardner et al. 2001, Sitt et al. 2010,
  Amador et al. 2013), integrated with Runge–Kutta steps at twice the sample rate and tuned by the
  labia's natural rate so that the limit cycle at the note's breath is the note. Above a labial
  tension of ¼ a breath starts them through a Hopf bifurcation, a pure tone that grows from nothing;
  below, through a saddle-node on the cycle, a note born at zero frequency, clicks running up into a
  buzz rich in harmonics (Sitt et al. 2008). The pitch climbs with the air sac pressure (aftertouch
  sharpens a held note); syllables repeat while a key is held: whistles, trills with a mini-breath
  each, upsweeps, downsweeps and a warble, at a syllable rate on the mod wheel (MPE CC74 per note).
  The sound goes up a trachea (a delay line with its quarter-wave resonances) and through a mouth,
  the OEC, that follows the note as songbirds tune theirs (Riede et al. 2006), or stays fixed.
  Views of the pressure–tension plane with its bifurcation lines, the labia's phase portrait and
  the vocal tract; twelve presets, a guided tour, eight demos, and the plugin (AU code Bird).

### Ringing Planets 0.1.0
- New instrument, in the phenomena section: the free oscillations of the Earth, Mars and the Moon
  after a great quake. Every key is a quake, and the planet's ringing is sped up until its
  football mode ₀S₂ (54 minutes on Earth) is the key's note: a crack (the surface waves), then the
  tones that ring on for days, a day passing in a tenth of a second at middle C.
- **The modes:** spheroidal and toroidal normal modes of a layered, self-gravitating planet, solved
  by spectral elements with the perturbed gravity eliminated exactly and liquid cores free to slip.
  The Earth is PREM, within 0.6 % of the measured frequencies (₀S₂ 0.3093 mHz against 0.3095);
  Mars and the Moon are models built from InSight's and Apollo's seismology, fitted to their masses
  and moments of inertia. Each mode's Q comes from the rock's shear and bulk losses, with its
  physical dispersion, and the spin splits each multiplet into 2l + 1 singlets that beat.
- **The quake and the station:** a megathrust, strike-slip or normal fault or an explosion, at any
  depth (deep quakes ring overtones), excites each singlet by its strain; the station's distance
  and direction put some modes on their nodes (90° from an explosion every odd degree is silent).
  Hear the ground's motion, a seismometer, a gravimeter, or the horizontal pair in stereo with the
  twisting modes. Velocity is the magnitude; the mod wheel and MPE slide spin the planet.
- **The page:** the planet ringing (its surface rising and falling, the quake and the station),
  its inside, the spectrum and spectrogram with the loudest modes, a mode table, and a guided tour.
  Seven demos, eleven presets, plugin code Plnt.

### Pulsars 0.1.0
- **Spinning neutron stars as a keyboard**: every key a pulsar turning at the note (millisecond
  pulsars reach 716 Hz, a little above F5), heard as radio astronomers hear them, the telescope's
  power pulse after pulse. The pulse is the star's beam as our sightline cuts it, from the
  rotating vector model (Radhakrishnan & Cooke 1969): a core and a hollow cone (Rankin) as wide
  as the open field lines at the emission height, capped by the light cylinder, so slow pulsars
  have narrow, buzzy pulses and the fast ones wide, mellow ones. The magnetic inclination brings
  in the other pole's interpulse (an octave up), and the sightline goes from a triple pulse to a
  single grazing one.
- **The Galaxy's plasma on the way**: dispersion delays each pulse by 4.15 ms × DM / f², and
  scattering gives it a tail from Bhat et al.'s (2004) fit. The telescope's band is split into
  its upper half (left) and lower half (right), and taken as it arrives (each pulse smeared over
  the band's delays, a new note sweeping from left to right), through a filterbank (each channel's
  delay taken out), or coherently dedispersed. The mod wheel is the dispersion measure, and MPE's
  slide each pulsar's own; pulse-to-pulse jitter roughens the tone.
- Views: the star and its beams (strobed), the pulse profile in each half of the band, phase
  against frequency across the band, the spectrum and spectrogram; twelve presets, an eight-step
  guided tour, seven demos, and the plugins.

### Singing Dunes 0.1.0
- **Avalanches down a desert dune's slip face, booming as the dunes of Morocco, Chile and Nevada
  do.** Each key is a sand whose grains shear at the note, f = 0.4·√(g/d) (Douady et al. 2006,
  after Bagnold): patches of grains are Kuramoto oscillators that the flowing layer's vibration
  pulls into step once the avalanche runs past a threshold speed (Douady's 0.23 m/s for the
  default sand), so a slow slide only rumbles and hisses, one just past it finds its step slowly,
  and a fast one booms at once; the song breaks up as the avalanche stops. Sorting (Folk and
  Ward's φ) and water raise the threshold; the collisions' length sets the harmonics; a
  scattered avalanche sounds wide and a song in step centred. How dunes sing is still argued
  over, so the other leading account plays too: a dry layer over firmer sand ringing as a
  waveguide (Vriend et al. 2007), each key a layer depth, with no threshold. Views of the slip
  face, the grains in step, the threshold and what sets the pitch (with the measured dunes);
  eleven presets, a guided tour, and the plugin (AU code Dune).

## 2026-11-02 — PI Requests: 1980s rhythm backing on ABRACADABRA and CUORE

### Forte 0.44.0
- **A rhythm box for a page** (`shared/backing.js`): a 1980s home keyboard's preset rhythms (Rock, Disco, 16 Beat, Swing, Slow Rock, Waltz, Bossa Nova, Samba), Start, Synchro start, Fill in, tempo and a volume of its own, with a bass line and chord stabs that follow the chord the left hand holds below middle C. Page only, kept in the browser; the plugins have none.

### ABRACADABRA 0.5.0
- **PI Requests**, asked for by the experiment's PI: the rhythm box, led by the dilution refrigerator's **pulse tube**, its valve's thunk and the helium's hiss in and out at 1.4 Hz (84 BPM) keeping the beat.

### CUORE 0.3.0
- **PI Requests**, asked for by the experiment's PI: the rhythm box, led by **Mediterranean weather**, a tarantella that rides the swell of the sea whose waves CUORE's crystals hear (Sea state, Calm to Storm), and the cryostat's **pulse tube** at 1.4 Hz.

## 2026-11-01 — the Cellulophone; a foot controller on every instrument; the controls above the keys also in the Controls panel

### Forte 0.43.0
- **A foot controller works on every instrument, as a Roland FC-300 comes from the factory**, on
  the pages, in the plugins and in the Forte app. A volume (CC7) or expression (CC11) pedal turns
  the instrument down after its limiter, (v/127)² each as General MIDI has it, and gliding in
  10 ms: full until it moves, silent heel down, full again when its device is unplugged or sends
  Reset All Controllers; an instrument with a swell of its own (the tonewheel organ, the
  Telharmonium, the Trautonium) keeps CC11 for it. CC80, 81 and 82 (the FC-300's CTL 1, CTL 2
  and EXP 1's toe switch) are the sustain, sostenuto and soft pedals, so each does what those do
  on the instrument (the organ's Leslie, the Ribbon Piano's una corda, the Regal's tremulant). A
  program change plays a preset: the FC-300's pedal 1 the first in the menu, then on the pages
  your own after the instrument's, with a toast naming it.
- **Every control in the bar above the keys is in the Controls panel too:** the volume, the computer keys' velocity and the pedal-like controls (the vibraphone's held pedal, the piano's una corda, the regal's tremulant and wind pressure, …) appear again in their own group, and the Sustain or Hold pedal with its Latch in the group with the dampers or the keys. The two copies move together: drag either, or change it with a preset, Reset, a MIDI fader or the arrow keys, and both follow. On a phone the computer keys' velocity, which leaves the bar there, is back in the panel.

### Electric Grand 0.11.0
- **The mod wheel is the tremolo's depth** (off at rest, full depth fully up), so a foot
  controller's second pedal or a keyboard's wheel brings the tremolo in.

### Tine Piano 0.12.0
- **The mod wheel is the stereo vibrato's depth** (off at rest, full depth fully up).

### Reed Piano 0.11.0
- **The mod wheel is the tremolo's depth** (off at rest, full depth fully up).

### Cellulophone 0.1.0
- **Pierre Toulon's photoelectric organ (Paris, 1927)**, from his patent (US 1,948,996): lamps shining
  through discs of narrow slots on one motor, one disc an octave and one ring of slots a semitone,
  rounded to whole slots, so that Toulon's 54-slot disc leaves its notes up to 12 ¢ out of tune
  ("permanently out of tune", as Tom Rhea put it), with finer discs to choose. Screens drawn with
  each wave in the windows (sine, flûte, clarinette, hautbois, trompe de chasse, violon, voix
  humaine, or one for each octave), averaged over the slot's width; keys whose mirrors sweep a
  round beam spot, pressed deeper for loudness (aftertouch) and pushed back to slide a slit into
  the window (the mod wheel, or MPE slide one key at a time); the tremolo screen and the damping
  arcs; lamps on batteries or the mains (a 100 Hz hum); a potassium cell or the slow, sublinear
  selenium one; a valve amplifier and a cone or horn loudspeaker; pitch bend turning the motor.
  Seventeen presets, a guided tour, and the plugin (AU code Cell).

## 2026-10-31 — Forte's f mark in Safari

### Forte 0.42.2
- **Forte's f mark shows in Safari:** the mark before each instrument's name, in the instrument menu, on the credits and missing pages and in the plugins' window was the character MUSICAL SYMBOL FORTE, which Safari (and the plugins' window on macOS) has no font for and drew as a stand-in of horizontal lines. It is now a bold italic serif f, which every browser has.

## 2026-10-31 — Regal: repeated notes stay in tune; saved states written as the plugins save them

### Forte 0.42.1
- `tools/contract.mjs --save-states` writes a value as the plugins save it: a value off its step
  on the step (the strike angle in the carillon’s *Major-third bells, warbling*, 11.25° on a 0.5° step, saves as
  11.5°), and a tiny one with its whole exponent (Project 8's gas, 1e-10 mbar, had been written
  as 1e-1). The two states 0.42.0 wrote are written again, so the plugins' saved-state test
  passes and the 0.42.0 plugins can be built.

### Regal 0.1.1
- **A note played again and again no longer creeps sharp.** The voicer's ear, which hears each
  reed while its key is held and retunes it on the next press, counted the silence since the last
  press when a key came down again before its reed had fallen quiet, heard the note flat, and pushed
  every following press sharper (by up to three semitones). It now listens to each press alone.

## 2026-10-31 — the Chladni Plate; Clavichord; search and filters on the front page; Ion Chain; a pinned header on phones, and no fade above it; more presets on most instruments; the Ondes Martenot; a guided tour of each instrument's physics; Regal; Magnetic Resonator Piano; the Telharmonium; virginals and the lute-harpsichord

### Forte 0.42.0
- **Search the front page:** a search box in the bar with the tabs finds instruments by their name, what they are after, their tagline, their physics or their section, a word at a time, ignoring case and accents ("karman", "rhodes", "flame organ"), and marks what it matched in the cards. Each tab says how many it holds that match; `/` jumps to the box, Escape clears it, and Enter opens the only match.
- **Filters:** chips under the bar narrow the cards by what sounds (strings, bars and bells, air, circuits, space, particles) and by whether the notes ring out or sustain while held, each saying how many it would show. The search and the filters are kept in the address, so a filtered list can be shared.
- On a phone the search takes its own row and the tabs and the filters scroll sideways, and on a phone on its side the bar keeps to one row.
- Every instrument in the registry names its filter options (`vibrates`, `notes`), and the site tests check them.
- **No fade at the top of the home-screen app on iPhone:** iOS 26 and later still faded the top
  of the page into a haze below a solid status bar, because nothing was pinned to the top of the
  page. Every page now starts with an invisible bar pinned there, in the colour of its header,
  and WebKit extends that colour under the status bar instead of drawing the haze.
- **The header stays put on phones:** the instrument's name, Start audio, Quality and Panic stick
  to the top of the screen while the views and controls scroll under them, and the Controls bar
  sticks just below it.
- **A guided tour of the physics on every instrument page:** *Tour*, in the header just
  before *How it works*, opens a card that walks through the instrument a step at a time. Each step says
  what to listen and look for, shows the views that make it visible, sets the instrument up
  (a preset, or a few parameters) with the controls it moves outlined, and plays a short
  phrase on the keys (*▶ Play* again, *◀ Back*, *Next ▶*). The card sits at the bottom right on
  a tablet or a computer and folds to its title; on a phone it opens above the views, in the
  page. Closing it (✕, *Done* or Escape) puts back the views, the preset and every setting
  you had, and your volume is never touched.
- **One file per instrument** (`<slug>/src/<slug>-tour.js`, written with `shared/tour.js`):
  `tools/new-instrument.mjs` copies the template's, `test/tour-tests.mjs` checks every step's
  views, presets, parameters and keys against the instrument, and `tools/check-pages.mjs`
  takes each tour from start to end on a computer and a phone.
- `tools/gen-native-params.mjs` refuses an instrument parameter named `preset`, `touch`, `quality` or `mpe`, the ids the plugins save their own parameters under.

### Ribbon Piano 0.12.0
- **Three new presets**, after the others: *Brass strings*, *Titanium strings*, *Three strings a note, una corda*.
- **A guided tour of its physics** in 6 steps: A hammer meets the strings; Two decays, from the unison; Where the hammer strikes; Stiff wire: stretched partials; From strings to ribbons; Una corda.

### Harpsichord 0.9.0
- **A guided tour of its physics** in 6 steps: A quill slips off a string; Where it is plucked: the comb; Registers: two 8′ choirs; Lute and buff; The 4′ and the full harpsichord; Meantone thirds.
- **Virginals and the lute-harpsichord:** a new *Instrument* choice builds the same jacks,
  plectra and strings three more ways. The **muselar** and **spinett** virginals have one choir
  across a rectangular case with both bridges on its soundboard, so each string drives the board
  at both ends (its even partials in opposite phase at the two), plucked near the middle (round,
  flute-like) or near one end (bright); *Jack line moved* slides their jacks along the strings.
  The muselar's **arpichordium** sets lead hooks against the bass strings, which rattle on them.
  The **lute-harpsichord** (Bach's *Lautenwerck*) strings the two 8′ choirs in gut on a shorter
  scale with a brass 4′: gut's bending loss (η_E ≈ 0.04) rolls off the upper partials, and it
  stretches less under a pluck. The harpsichord itself sounds as before.
- Nine presets for them, at the end of the list, and three demos (09–11).
- Its guided tour has two more stops: the virginals (with the arpichordium) and the lute-harpsichord.

### Pipe Organ 0.9.0
- **A guided tour of its physics** in 6 steps: A jet of air, steered; Chiff: the attack; Open and stopped pipes; Overblowing, with a memory; A wind that breathes; The plenum.

### Free-Reed Organ 0.10.0
- **Two new presets**, after the others: *16′ and 8′: the bourdon under the note*, *Lossy reeds (Q 80): they need more wind to start*.
- **A guided tour of its physics** in 6 steps: A reed that swings through a slot; Why it swings by itself; Musette: reeds that beat; The wind decides the pitch; The bellows; The accordion’s cassotto.

### Vibraphone 0.10.0
- **Three new presets**, after the others: *Soft yarn mallets: dark and round*, *Slow motor: a lazy 1.6 Hz tremolo*, *Struck off the edge: the bars twist*.
- **A guided tour of its physics** in 6 steps: A tuned bar; Tuned against plain bars; The resonator; Two oscillators, sharing air; The motor: vibrato that is really tremolo; Discs out of step.

### Carillon 0.7.0
- **Three new presets**, after the others: *Light clappers (1 kg): a thin, bright strike*, *Hard baton strokes: a brighter, shorter contact*, *Major-third bells, warbling*.
- **A guided tour of its physics** in 5 steps: A bell and its partials; The strike note: a pitch that isn’t there; Minor and major third bells; Warble: a bell not quite round; Under the tower, across the square.

### Celesta 0.5.0
- **Three new presets**, after the others: *Soft felt, slow hammers: a hush*, *Heavy hammers: more fundamental, less shimmer*, *Thin bars, 1.5 mm*.
- **A guided tour of its physics** in 5 steps: Steel bars over wooden boxes; Bar and box trade energy; Without its boxes; Where the hammer lands; The keyboard glockenspiel.

### Kalimba 0.4.0
- **Three new presets**, after the others: *Plucked near the bridge: bright overtones*, *Thin tines: soft and quiet in the bass*, *Two bottle caps on a box kalimba*.
- **A guided tour of its physics** in 5 steps: A plucked steel tine; Behind the bridge; Nail or flesh; The box and its sound hole; Mbira with bottle caps.

### Steel Pan 0.4.0
- **Three new presets**, after the others: *Struck at the centre: the octave from the dome alone*, *A rough tuning (15 ¢): the partials beat*, *Cello pans: long skirts, warm and long*.
- **A guided tour of its physics** in 5 steps: Notes hammered into a drum; The tuner’s harmonics; Hard strokes bloom; Flat notes, high domes; Neighbours ring along.

### Hydraulis 0.2.0
- **A guided tour of its physics** in 5 steps: Wind held up by water; The rim: a safety valve; Tired pumpers; The ranks; Slides, not keys.

### Regal 0.1.0
- New instrument, in the traditional section: the Renaissance reed organ, as Praetorius draws it
  (1619) and Monteverdi scores it for Charon in *L'Orfeo*. Four octaves, C2–C6, with Full range
  for A0–C8; Regal 8′, Regal 4′ and Sordun 16′ ranks, and a tremulant.
- **The beating reed:** a brass tongue as a curved cantilever in one mode (Rayleigh's, within
  1.5 % of the exact beam), rolling shut on its shallot from the root out (a penalty contact
  along it, hard for bare brass and padded for a leathered shallot), driven by the Bernoulli jet
  through the gap and fed from its own boot through the key's pallet.
- **The resonators:** each reed's shallot and resonator as Kelly–Lochbaum tubes radiating from
  the open end: short cylinders, funnels, capped balls with holes, or bare shallots, each cut a
  quarter of a harmonic off one of the note's so that the tongue keeps its beat.
- **The wind:** two weighted wedge bellows, one sinking (the wind rising about 3 % as it does)
  while the calcant raises the other, the board bouncing on its air when a chord draws on it,
  and the change from one to the other; a tremulant venting the trunk; or a steady blower.
- **The pitch:** a regal's tongue sets its pitch, so the wind's movements move it. Each reed is
  cut by a measured table (`tools/regal-tuning.mjs`) and retuned, by running it faster or slower,
  for its voicing and the weight on the bellows; knobs moved together are put right by ear from
  the second press of a key. Pitch bend and MPE (±7 semitones) run each key's reeds faster or
  slower. Every reed steps at 48 kHz (96 kHz from 250 Hz), whatever the host's rate.
- Views: the tongue on its shallot, one beat replayed slowly with its pressures and flow; the
  resonator to scale with its impedance; the bellows and the wind; the spectrum and spectrogram.
- Fourteen presets, six demos, a guided tour, and the plugins (AU code `Rega`).

### Clavichord 0.1.0
- **A new instrument: the Clavichord**, after the German clavichord of C. P. E. Bach's day, FF–f³ (A0–C8 with *Full range*), in Traditional. Nothing is sampled: the brass tangent strikes the strings and stays on them as the end of the speaking length, so every partial starts at once and the note lasts as long as the key is held.
- **The finger holds the note.** The tangent rests where the strings' pull balances the finger's force; pressing harder stretches the strings and the note goes sharp (aftertouch, polyphonic or channel, and MPE pressure press harder). The Bebung, the finger rocking on the key, is on the mod wheel with its rate, or a note's own on MPE's slide.
- **Key-up and the listing:** the tangent drops away, the whole string rings for a moment and the listing cloth stops it; thin the listing out and the afterlengths ring along at their own pitches.
- **Double-fretted pairs** (C–C♯, E♭–E, F–F♯, G–G♯, B♭–B; D and A free): the higher tangent takes the strings, and when it lets go the lower one speaks again. **4′ strings in the bass**, as on Hass's large instruments.
- The tuning allows for the tangent's give (the key and finger ride on the strings), solved for each string.
- Views: the strings and tangent from the side with the engine's partials in slow motion, the finger's force and the pitch over the last five seconds, the spectrum with the partials marked, a spectrogram and the course's wire and tensions. Ten presets, six demos, a guided tour in six steps, the plugin (AU code Clvd).

### Electric Grand 0.10.0
- **Three new presets**, after the others: *Hard, worn felt: a bright clank*, *Struck near the end: every partial bright*, *Strong sympathetic resonance (hold the pedal)*.
- **A guided tour of its physics** in 6 steps: Strings heard through the bridge; Why the piezo is bright; Frame or soundboard; Short bass strings; Two strings, two decays; The preamp’s tremolo.

### Tonewheel Organ 0.12.0
- **Three new presets**, after the others: *On 50 Hz mains — a minor third flat*, *Old B-3 — drifted capacitors, leaky wheels*, *Key click — 88 8000 000, worn contacts*.
- **A guided tour of its physics** in 6 steps: Ninety-one spinning wheels; Drawbars: harmonics from shared wheels; Percussion; The scanner vibrato; The Leslie: Doppler, rotating; Tube drive.

### Tine Piano 0.11.0
- **Two new presets**, after the others: *Long cable: the top end rolled off*, *Amp pushed: tines into a breaking amp*.
- **A guided tour of its physics** in 6 steps: A tuning fork with one thin prong; The bell of the attack; Harmonics made by the pickup; Voicing: where the tip sits; The tone bar; The Suitcase’s vibrato.

### Reed Piano 0.10.0
- **Three new presets**, after the others: *Fast tremolo (9 Hz)*, *Soft felt hammers: a round attack*, *Struck near the clamp: a small, clean swing*.
- **A guided tour of its physics** in 5 steps: A struck steel reed; The bark comes from the pickup; Voicing: where the reed rides; Solder tips; Tremolo through the speakers.

### Tangent Clavier 0.10.0
- **Three new presets**, after the others: *Funk · upper pickup, brilliant, muted*, *Growl · magnets close, loud notes double*, *Hard tips · little squeeze, little bend*.
- **A guided tour of its physics** in 5 steps: A string pinched by its key; Two pickups, a comb; Release: the thunk; Velocity: brighter, not louder; Stiff strings, and a glide.

### Sticky-Pad Piano 0.10.0
- **Two new presets**, after the others: *Stiff foam: a louder middle and treble*, *Light solder tips: longer reeds, more overtones*.
- **A guided tour of its physics** in 5 steps: Plucked by sticking; Touch: how fast the bond breaks; Pads that age; Inharmonic reed, harmonic pickup; Pianet N: an electrostatic pickup.

### Trautonium 0.2.0
- **Two new presets**, after the others: *Vowel “ah” (700 Hz and 1.1 kHz)*, *All four circuits*.
- **A guided tour of its physics** in 5 steps: A neon lamp that flashes; Formants: a voice that keeps its vowel; Undertones: the Mixtur; Weak sync: dividers that slip; One wire, sliding.

### Telharmonium 0.1.0
- **Thaddeus Cahill's Telharmonium (1906), the electric music plant on Broadway**, in the electric section: alternators on twelve pitch-shafts geared to one motor (or the eight built in 1906, whose missing keys played the just thirds of A, D, E and G), each key's harmonics the alternators with two to eight times its teeth on its own shaft, so keys that share an alternator share its wave, in phase.
- **The circuits:** every winding is a circuit of one time constant L/R, so each relay's closing leaves an offset that decays (the thump that began every note), and its contacts slide home over a few milliseconds while the current follows them. Each manual's eight harmonic buses carry stops of induction coils, and the notes on a bus share its load: a chord robs its own notes, more so on soft stops.
- **The motor** sags flat under the load with the flywheel's time constant and comes back as the notes let go; pitch bend turns its field rheostat.
- **Down the line:** each manual's music goes out on its own telephone line, the telegrapher's line solved exactly (city cable or open wire on poles, up to 250 km), to a receiver whose magnet pulls a clamped soft-iron diaphragm (Cahill's thin one near 1 kHz, or Arthur Cahill's near 300 Hz) with the square of the flux, so loud bass growls and harmonics without their ground tone bring it back, through a paper horn that resonates on every c/2L.
- Pierce's intonation takes thirds and sevenths just from a held key's shaft; key touch, aftertouch and the swell pedal (CC11, the mod wheel).
- The page draws the shafts and their alternators in use, every bus's current against a lone note's, the line's and the receiver's response under the focused key's harmonics, the key's alternator and harmonics, the spectrum and the spectrogram. Seventeen presets, eight demos, the plugin (AU code Telh).

### Magnetic Resonator Piano 0.1.0
- New instrument: Andrew McPherson's Magnetic Resonator Piano (2009), a grand piano with an
  electromagnet over the strings of every note, fed from one pickup on the soundboard through a
  band-pass filter and a phase-locked loop, so each coil pulls its strings in step with their own
  motion. Notes grow out of silence and sustain as long as the key is down, or sing one harmonic
  alone; the hammers can strike too. All 88 keys.
- **The strings:** a concert grand's stiff strings (the Ribbon Piano's scale), one to three a
  key, each partial integrated exactly, the unisons coupled through a shared resistive bridge
  (prompt sound and aftersound), felt hammers and dampers.
- **The coil:** where McPherson hung them (a fifth of the length in the bass to a third in the
  treble), 21 mm wide, pulling as i²/g² on a biased current that never goes negative, clipped at
  the amplifier's rails and slowed by the coil's 3 kHz corner. A partial with its node under the
  coil cannot be driven (the 5th at C2 and C3, the 4th at C4, the 3rd from C5, as McPherson
  found); a coil set too close makes the string slap it.
- **The loop:** the pickup a block late, a Q-50 band-pass on the driven partial, a phase-locked
  loop and a second oscillator at the calibrated phase; filters a semitone either side hold the
  loop when a neighbour is louder; fifteen channels, as the MRP had. Harmonic (any of the first
  eight, or two or three partials at once), drive waveform (sine, rich, odd, noise), brightness
  on the mod wheel, phase error, an open loop, bias, gap, coil position, swell time.
- The page draws the string under the coil in slow motion, the swell and the loop's lock over
  eight seconds, what the coil can reach of each partial, a spectrum and a spectrogram. Seven
  demos, ten presets, and a guided tour in seven steps.
- **Quality:** 16 and 8 partials a string instead of up to 32, and two strings a key at Low.
- The plugins (AU, VST3, CLAP) and the Forte app play it too.

### Ondes Martenot 0.1.0
- **A new electric instrument: Maurice Martenot's ondes musicales (1928).** The note is the beat of two radio-frequency oscillators, stepped exactly each sample through Adler's equation (1946), so the oscillators pull on each other as they near: within the lock range the beat stops, and above it the low notes' harmonics fall only as rⁿ, r = (Δ − √(Δ² − K²))/K. Every key is trimmed so the pulled beat lands on its note.
- **Keys or the ribbon:** an ondes for every key (chords), or the instrument as built, one tone whose ring slides evenly in semitones to each key pressed while another is held. The keyboard's side-to-side vibrato is on the mod wheel; pitch bend and MPE slide the note (±48 semitones), CC74 rocks its own key, pressure presses harder.
- **The intensity key:** velocity and aftertouch press a bag of graphite and mica powder (0.3 to 9.6 N), and the level follows Quartier et al.'s measurements (2015): 45 dB SPL at 0.39 N to 95 dB at 9.6 N. It squeezes in and lets go fast, and its contact opens at the top.
- **The drawer's timbres:** onde (the detector's envelope, with a balance from a pure sine to a full-wave rectified one), creux, petit gambe, gambe, nasillard (with its pulse width), octaviant and souffle, any of them at once, band-limited with polyBLEP and polyBLAMP where the beat's phase crosses their steps and corners.
- **The four diffuseurs:** the principal loudspeaker; the Résonance's seven brass springs (their modes from the curved-rod dispersion relation, chirping below their 368 Hz transition); the Métallique's tam-tam (the free plate's modes, solved from Kirchhoff's frequency equation, driven at the voice coil, 40–75 cm across); and the Palme's 24 strings in two chromatic octaves from A3, rung through their bridge. Each stands at its own place across the stereo field.
- **Thermal drift:** the oscillators wander by hertz as their valves warm, the same hertz on every note (off by default).
- **A guided tour** in seven steps: the beat, the intensity key, pulling, the drawer, the ribbon, the diffuseurs, and all of them together.
- Quality: Medium plays 12 voices, four springs and the tam-tam's modes to 3 kHz; Low 6 voices, two springs and modes to 1.5 kHz.

### Viola Organista 0.11.0
- **Three new presets**, after the others: *Motor drive: no treadle swing*, *Coarse rosin: a grainy tone*, *Lively soundboard: louder, shorter notes*.
- **A guided tour of its physics** in 5 steps: Strings bowed by a wheel; Schelleng’s window; Where the wheel touches; The attack; Sympathetic strings.

### Glass Armonica 0.10.0
- **Three new presets**, after the others: *Ridged fingertips: a breath of hiss*, *An uneven foot: a big treadle swing*, *Lossy glass: the bowls stop soon after the finger*.
- **A guided tour of its physics** in 6 steps: A wet finger on spinning glass; Why it warbles; The treadle’s speed; How hard to press; Water in the bowl; The free bowl turns its pattern.

### Clavicylinder 0.3.0
- **Two new presets**, after the others: *One layer of cloth: the key’s knock shows*, *Heavy flywheel: chords keep the speed*.
- **A guided tour of its physics** in 4 steps: Iron bars rubbed by glass; A threshold, then a swell; Only the lowest mode; Cloth wet, cloth soaked.

### Hurdy-Gurdy 0.2.0
- **Two new presets**, after the others: *Four coups a turn*, *Cotton on the strings: a soft, wide grip*.
- **A guided tour of its physics** in 5 steps: A wheel for a bow; The buzzing bridge; Coups: rhythm from the wrist; Sec and gras; Too slow for the top.

### Pyrophone 0.10.0
- **Two new presets**, after the others: *Heard side-on: the octave cancels, a hollow tone*, *Turbulent flames: breathy*.
- **A guided tour of its physics** in 5 steps: Flames that sing; Born of an instability; Hysteresis: tubes that remember; Where the flame sits: Rayleigh’s map; Glass that warms.

### Singing Arc 0.9.0
- **Three new presets**, after the others: *A short arc (1 mm): low voltage, a gentle curve*, *A lossy coil: the notes grow slowly and quietly*, *Low current (1.5 A): the steepest curve*.
- **A guided tour of its physics** in 6 steps: A lamp that sings; A loop, not a line; Too slow to sing high; Keys add capacitors; Singing and hissing; The talking arc.

### Huygens Keyboard 0.11.0
- **A new preset**, after the others: *High supply (380 V): straighter, brighter ramps*.
- **A guided tour of its physics** in 5 steps: Oscillators that pull each other; Locked chords stop beating; Arnold tongues; Too strong: intervals collapse; Out of tune, played in tune.

### Gong Keyboard 0.10.0
- **Three new presets**, after the others: *Aluminium gong: light, and quick to die*, *Wind gong: thin and flat, struck near the rim*, *A hand on the gong: choked on release*.
- **A guided tour of its physics** in 6 steps: A plate that rings; Harder: the crash; Opera gongs: pitch that glides; Where the mallet lands; Thick bells, thin crashes; A tam-tam roll.

### Black-Hole Keyboard 0.10.0
- **Three new presets**, after the others: *GW190814-like: a lopsided merger (q = 9, a = 0.28)*, *Seen face-on (ι = 0°): circular polarisation*, *A long inspiral: three octaves of chirp*.
- **A guided tour of its physics** in 5 steps: A black hole rings; Two cycles and gone; Spin it up; How it was struck; Chirp, merger, ringdown.

### Quantum Keyboard 0.10.0
- **Three new presets**, after the others: *Morse molecule near dissociation: bright and lopsided*, *Long revivals: eight beats*, *Velocity detector: softer overtones*.
- **A guided tour of its physics** in 5 steps: A wavepacket in a box; Revivals; The harmonic oscillator never dephases; Octave echoes: a molecule; Decoherence: no way back.

### Bubble Organ 0.9.0
- **Two new presets**, after the others: *Pressurised tank (4 atm): about an octave up*, *90 % glycerol: thick, but the treble still rings*.
- **A guided tour of its physics** in 5 steps: A bubble is a spring and a mass; One frequency, no overtones; Deeper, the spring stiffens; Other gases; Rising to the surface.

### Spring Keyboard 0.7.0
- **A new preset**, after the others: *Thick wire: the chirps go up*.
- **A guided tour of its physics** in 5 steps: A spring that echoes; Chirps: dispersion; Wider coils, lower chirps; Springs together: a wash; The Slinky.

### Star Keyboard 0.7.0
- **Two new presets**, after the others: *A lighter track (0.9 M☉)*, *Steep linewidths: the high modes blur*.
- **A guided tour of its physics** in 5 steps: Stars that ring; Driven by convection; A comb of modes; Down the track: dwarfs to red giants; Rotation splits the modes.

### Wind Harp 0.8.0
- **A new preset**, after the others: *Slow, gentle gusts: the strings sway in and out*.
- **A guided tour of its physics** in 5 steps: Strings played by the wind; Lock-in: wake and string agree; A rising wind climbs the harmonics; A gusty evening; Kircher’s harp.

### Storage Ring 0.6.0
- **Three new presets**, after the others: *One button pickup on both channels*, *A slow pickup: the low harmonics weakened*, *A long-lived beam: slow damping, long notes*.
- **A guided tour of its physics** in 5 steps: A bunch going round; Betatron oscillation: sidebands; Decoherence and recoherence; Octupoles: filamentation for good; Near the half-integer.

### RF Cavity Bells 0.5.0
- **Three new presets**, after the others: *Read at the far end: the transmitted power alone*, *Long bunches: only the lowest modes*, *Far off the axis: the dipole band rings*.
- **A guided tour of its physics** in 5 steps: A bell made of microwaves; Nine cells, nine modes: a passband; In step, out of step; Higher-order modes; Warmer than 2 K.

### Collider Showers 0.4.0
- **Three new presets**, after the others: *A long crystal (50 X₀): nothing leaks*, *A lossy crystal (Q 200): short notes*, *Piezo at the middle: the even harmonics silent*.
- **A guided tour of its physics** in 5 steps: A crystal heated by a shower; Where the heat lands sets the tone; Electrons, photons, pions; Off the axis, and on the crack; Pile-up.

### Whistlers 0.4.0
- **Two new presets**, after the others: *By day: a low ionosphere (70 km), higher tweeks*, *Dense plasma: slow, drawn-out whistlers*.
- **A guided tour of its physics** in 5 steps: Lightning heard from space; The nose; Echoes; The plasmapause; Dawn chorus.

### Early Universe 0.3.0
- **Three new presets**, after the others: *No neutrinos: an earlier equality*, *A red tilt (n_s = 0.9): the low harmonics loud*, *No helium: the plasma holds the light longer*.
- **A guided tour of its physics** in 5 steps: Sound in the early universe; Harmonics: the acoustic peaks; Baryons load the odd harmonics; Silk damping; Dark matter’s wells.

### Hydrogen Lamp 0.3.0
- **Two new presets**, after the others: *A cool lamp (5,000 K): only the first lines*, *A hot lamp (80,000 K): far up the series*.
- **A guided tour of its physics** in 5 steps: The light of hydrogen, as sound; The cascade; A lamp and a nebula; Other windows: Lyman and Paschen; Crowded by ions: Stark broadening.

### Project 8 0.4.0
- **Two new presets**, after the others: *A shallow trap: hardly any vibrato*, *Tritium in the antenna ring: shifted harmonics*.
- **A guided tour of its physics** in 5 steps: An electron’s radio song; A magnetic bottle; Gas cuts the tracks; Tritium and the neutrino’s mass; Relativistic electrons.

### ABRACADABRA 0.4.0
- **A new preset**, after the others: *A fast stream (700 km/s): a second line, sharp of the halo*.
- **A guided tour of its physics** in 5 steps: Listening for dark matter; A note that swells on its own; Buried in noise; The halo’s fingerprint; Where it sits.

### TESS 0.3.0
- **Two new presets**, after the others: *A faint star (magnitude 13): dips in the hiss*, *A hot star (6,800 K): flat-bottomed dips*.
- **A guided tour of its physics** in 5 steps: A planet crossing its star; Kepler’s third law; Limb darkening and grazing; Photon noise; Real planets.

### CUORE 0.2.0
- **Two new presets**, after the others: *Firm holders: the heat drains fast, short pulses*, *Loose holders: the heat lingers*.
- **A guided tour of its physics** in 5 steps: A thermometer for single decays; A formant from heat flow; Warmer, quieter, darker; Saturation; A smaller crystal.

### Ion Chain 0.1.0
- New instrument, in the devices section: a string of trapped ions, the crystal of a trapped-ion
  quantum computer. Every key is a Paul trap whose axial frequency is the note (slowed a thousand
  times: A4 is a trap at 440 kHz), holding 1 to 20 ions.
- **The crystal:** solved from the trap's pull against the ions' Coulomb repulsion, a line or,
  once the radial pull is weaker than the line's own push, a zigzag; its normal modes from the
  Hessian, so a note's partials are 1, √3, √(29/5) … times the note, one more for every ion. The
  tests hold it to James (1998)'s equilibria and modes and the closed forms for two and three ions.
- **The kick:** a laser pulse across the chain, its place, width, angle and length choosing which
  modes ring: an end ion rings them all, the centre ion only the odd ones, a beam along the axis
  only the centre of mass (Kohn's theorem), and a long pulse only the low ones.
- **The electrodes:** two, one a channel, hear the image current the ions drive (Shockley–Ramo):
  far away only the centre of mass, close or beside the chain the other modes. Their resistor
  cools the modes it hears while a key is held; letting go turns on the cooling laser, on every ion
  or only the end one (sympathetic cooling). Space and the pedal keep it off.
- **Playing:** the mod wheel weakens the radial pull through the linear–zigzag transition while
  notes ring (their motion carried onto the new modes); pitch bend and MPE change the trap's
  frequency.
- Views: the crystal as a camera sees it, each ion smeared over its motion, with the electrodes
  and the laser; every normal mode's shape and how loud it is; the spectrum, the spectrogram and
  the trap's numbers.
- Twelve presets, eight demos, and the plugins (AU code `Ionc`).
- **A guided tour of its physics** in 6 steps: One, two, three ions; A chain rings like a bell; Where the laser lands; A beam along the axis; What the electrodes hear; The zigzag.

### Chladni Plate 0.1.0
- New instrument, in the phenomena section: Chladni's bowed plates (1787). Every key is a square
  brass plate clamped at its centre, bowed at its edge while the key is held, with a fingertip
  resting on one of the figure's nodal lines; sand on the plate runs off the parts that swing and
  draws the figure.
- **The plate:** Kirchhoff's thin plate solved by Rayleigh–Ritz in Legendre polynomials (four
  symmetry blocks of 144), free or clamped at its centre by a stiff disc; the free square matches
  Leissa's frequencies within 0.05 %. Every key's plate is cut so the chosen figure's mode sounds
  its note (10.5 cm across at A4 for the diagonals in 1.5 mm brass), in brass, glass, steel or
  aluminium.
- **The bow:** stick and slip against up to 64 modes a plate, solved implicitly every sample. The
  force is set as a multiple of the figure's speaking threshold from linear stability; velocity,
  aftertouch and the bow's first bite press harder. Two fingers on the figure's nodal lines damp
  its rivals. Lift them, move the bow along the edge (the mod wheel, or MPE slide) or press too
  hard, and another mode takes the bow.
- **The page:** the plate with its sand, the bow and the fingers; the ten figures' nodal lines;
  the spectrum with the plate's modes; the mode table. Six demos, eleven presets.

## 2026-10-31 — Hurdy-Gurdy

### Forte 0.41.1
- `tools/loudness.mjs` measures a keyboard that stops short of C4 on the key nearest it.

### Hurdy-Gurdy 0.1.0
- New instrument, in the experimental section: the French vielle à roue of the 18th century, in
  G/C. A cranked, rosined wheel bows two chanterelles, stopped by the keys' tangents (G4 to G6),
  over the gros bourdon, the petit bourdon, the mouche and the trompette.
- **The wheel:** every string a bowed waveguide string, the rosin's friction solved implicitly
  at the wheel as on the Viola Organista. The chanterelles share the middle bridge and each drone
  has its own; Schelleng's bounds set how hard each bears on the wheel, so the open strings speak
  cleanly and a slow crank makes the top notes crunch. Each tangent is set so that its note
  sounds in tune when bowed (within 3 ¢), as a maker sets it by ear.
- **The chien:** the trompette's loose bridge, a 1.2 g mass held on the soundboard by the
  tirant's pull and lifted by the string's. Past the crank speed where the wheel's drag beats the
  tirant it lifts once a period and lands on the board (a one-sided contact with the chosen
  bounce): the buzz. The threshold is worked out from the string and shown live.
- **The hand:** the crank's speed on the mod wheel; the coup de poignet (a surge of the wheel
  that sets off the buzz) on Space, the sustain pedal, aftertouch, keys struck hard, or one to
  eight times a turn; the hand's unevenness and the wheel's inertia. The wheel stops when the
  last key lets go (or keeps turning, as a player's does, with the open G4 under the drones),
  and the cotton on the strings damps them.
- Views: the wheel and strings from above, each string's motion and the chien; the chien's lift
  and the trompette's pull against the tirant; the crank's speed over the threshold, with each
  burst of buzz; the spectrum and the spectrogram.
- A Seaboard RISE's faders move Coup strength, Wheel pressure and Bounce on the soundboard; its
  XY pad the tirant (X) and the crank's speed (Y).
- Twelve presets (sec and gras, bourrée and mazurka coups, drones in C), seven demos, and the
  plugins (AU code `Hrdy`).

## 2026-10-30 — vapour in the bubbles, and the surface's echo; the Tangent Clavier's frame knock; CUORE; the Electric Grand's longitudinal modes; the harpsichord's sideways swing; Hydraulis; the Hydrogen Lamp's notes end sooner; the controls' chevron works on phones; the Ribbon Piano's longitudinal modes; a Seaboard RISE's faders and XY pad move every instrument; the stars' linewidths grow with frequency; the steel pan's harmonics climb; the steel pan's skirt rings; Trautonium

### Forte 0.41.0
- tools/pipes-tuning.mjs exports its pitch measurement for tools/hydraulis-tuning.mjs.
- **The controls' open/close button does what it shows on a phone:** the controls sit below the
  views, out of sight under the bar above the keys, so the chevron used to fold and unfold them
  with nothing on screen changing. Now, while they are out of sight, it points up and scrolls them
  into view; opening them scrolls to them; and once they are in view it folds them away.
- **Faders and an XY pad:** a ROLI Seaboard RISE's three touch faders and its XY pad (CC 107,
  109, 111, then 113 and 114 for X and Y, in its MIDI mode) move five of each instrument's
  controls, on every page, in the plugins and in the Forte app; any controller sending those CCs
  does the same. Each moves its control across the slider's whole range (in log(value) for a log
  one, as the slider does; a stop from halfway up), and the first touch of each says on the page
  which control it moves. README.md lists them.
- **A Seaboard plays as MPE from the start:** when MIDI connects a Seaboard, the page announces
  its MPE zone for it (channels 2–16, ±48 semitones, ROLI Dashboard's defaults), so MPE on Auto
  decodes it even if it never sends the MPE Configuration Message. Off still ignores it.
- The plugins' MIDI controllers on a log parameter move it in log(value), and on a choice step
  through its options, as the pages do.
- The descriptor's other controllers (the Trautonium's CC11) now reach the pages through the shell.

### Ribbon Piano 0.11.0
- **Longitudinal modes and phantom partials:** a string stretched by its own swing now pulls on the
  bridge along its length too, and that pull rings in the string's longitudinal modes, about 15
  times its pitch (A0's first at 378 Hz, G1's at 704 Hz). Pairs of partials drive them at the sums
  of their frequencies, so a forte bass note grows extra partials between its overtones, as in
  Bank & Sujbert's measured G1, louder the harder it is struck (four times the share for twice the
  blow) and fading up the keyboard. **Longitudinal modes** (×1, off for none) sets how much the
  board takes up. A passage costs about a fifth more CPU at High; Medium keeps the first two
  modes, Low none. The demos are rendered again.
- **A Seaboard RISE's faders and XY pad:** the faders move Damper strength, Sympathetic resonance, Soundboard body; the pad Felt hardness (X) and Strike position (Y).

### Harpsichord 0.8.0
- **Sideways motion, the two-stage decay:** the plectrum drags the string sideways as it slides
  along it, so the string swings sideways too when it lets go. The bridge gives far less that way,
  so that swing starts some 20 dB down but drains more slowly, and late in a note it takes over:
  a knee in the decay, with a slow beat where the two swings cross. **Sideways motion** (20 %, 0
  for off) under *Strings and soundboard*. About 15 % more CPU at High; Medium keeps eight
  sideways partials, Low none. The demos are rendered again.
- **A Seaboard RISE's faders and XY pad:** the faders move Front 8′, Back 8′, 4′; the pad Front 8′ from the nut (X) and Back 8′ from the nut (Y).

### Pipe Organ 0.8.0
- The flue pipe moves to its own files (native/instruments/pipes/pipes-flue.h), shared with the
  Hydraulis. The sound is the same, to the bit.
- **A Seaboard RISE's faders and XY pad:** the faders move Principal 8′, Octave 4′, Mixture III; the pad Wind: steady … flexible (X) and Wind pressure (Y).

### Free-Reed Organ 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move 16′, 8′, 4′; the pad Pumping (X) and Bellows pressure (Y).

### Vibraphone 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Mallet hardness, Bar–tube gap, Damper felt; the pad Strike point (X) and Shaft speed (Y).

### Carillon 0.6.0
- **A Seaboard RISE's faders and XY pad:** the faders move Clapper face, Strike height, Clapper mass; the pad Listener round the bell (X) and Distance from the tower (Y).

### Celesta 0.4.0
- **A Seaboard RISE's faders and XY pad:** the faders move Off the centre line, Damper felt, Box tuning; the pad Strike point (X) and Hammer felt (Y).

### Kalimba 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Buzzers, Sound hole, Release; the pad Pluck point (X) and Hole covered (Y).

### Steel Pan 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Roll speed, Hand mute, Off the long axis; the pad Strike point (X) and Roll (Y).
- **A hard stroke climbs the note's harmonics:** the dome now couples every mode of a note to the
  pairs whose sum tone it is (1 + 1 → 2, 1 + 2 → 3, 2 + 2 → 4, 3 + 3 → 6, ...), not just the
  fundamental, octave and twelfth. A forte stroke pumps the octave, the octave the double octave,
  and so on, and the energy swings back and forth: the bright, wobbling bloom of a real pan. The
  coupling's strength, a stroke's size (a full stroke moves the note 1.2 thicknesses) and the
  damping are set from measurements of a struck G3 note (Monteil, Thomas & Touzé 2015), which the
  tests now follow.
- **Damping vs frequency** defaults to 0: the octave and double octave ring as long as the
  fundamental, as measured, instead of dying faster. A full stroke starts about fifteen cents
  sharp and settles.
- **The skirt rings:** the drum's side wall is now a ring of 18-gauge steel 57 cm across with
  modes of its own (its 15th at 832 Hz, where Hansen & Rossing measured one), which every note
  pushes on where it sits round the drum. A partial in tune with one beats with it and drains
  into it (G♯4's octave), and the skirt hands it on to the other ringing notes that share it. It
  radiates almost nothing itself. **Skirt coupling** (0.3 %, 0 for off) sets how strongly.
- **Neighbours sing along with the whole ladder:** a struck note's upper modes now couple to its
  neighbours' too (C4's double octave sets C5's octave ringing), not only its tuned three.
- A demo, *The skirt takes a partial*. At Medium and Low only the tuned modes meet the
  neighbours', and at Low the skirt stays still.

### Hydraulis 0.1.0
- New instrument, in the traditional section: the water organ of Ctesibius (3rd century BC), as
  Hero and Vitruvius describe it and the organs of Dion and Aquincum show it. Two octaves, G3–G5,
  with Full range for A0–C8.
- **The wind:** pumpers push air through their pistons' valves into a bronze bowl standing upside
  down in a cistern. The head of water between inside and outside is the wind, p = ρg·ΔV(1/A_in +
  1/A_out), capped where the water inside reaches the rim and the air bubbles out, each bubble
  ringing at its Minnaert frequency. The water under the rim bounces on the air shut in the bowl
  and chest (about 2.6 Hz) when a key opens or a stroke starts. A pump gives more as the wind
  sags, no faster than the pumpers' pace; tired pumpers let it sag under chords and the pipes
  droop, eager ones overfill the bowl and it gurgles.
- **The slides:** each key pushes a perforated slide whose holes open as two overlapping circles,
  as fast as the velocity says, and a preloaded spring pulls it back.
- **The pipes:** the Pipe Organ's flue pipes on an ancient, nearly constant bore, in four ranks
  as at Aquincum: open, stopped, stopped an octave below and stopped an octave above, each with
  its stopcock. Each pipe is cut to sound its note (tools/hydraulis-tuning.mjs).
- Playing: the mod wheel and key pressure make the pumpers work harder; MPE bends; pumping effort
  on the hardware strip.
- Views: the cistern and the pumps as they move, the wind over the last eight seconds, the four
  ranks lighting on their slides, the spectrum and the spectrogram.
- Sixteen presets, six demos, and the plugins (AU code `Hdls`).
- **A Seaboard RISE's faders and XY pad:** the faders move Open rank, Stopped rank, Stopped rank, octave above; the pad Gurgle (X) and Pumping effort (Y).

### Electric Grand 0.9.0
- **Longitudinal modes and phantom partials:** as on the Ribbon Piano, a string stretched by its
  own swing pulls on the bridge along its length, and that pull rings in the string's
  longitudinal modes, 14–18 times its pitch. The piezo hears it: hard bass notes grow partials
  between their overtones, set so a forte G1's are about as loud as the partials beside them, as
  in Bank & Sujbert's measured grand, fading up the keyboard. **Longitudinal modes** (×1, off for
  none) under *Strings*. A passage costs about a fifth more CPU at High; Medium keeps the first two
  modes, Low none. The demos are rendered again.
- **A Seaboard RISE's faders and XY pad:** the faders move Bass, Middle, Treble; the pad Tremolo rate (X) and Tremolo depth (Y).

### Tonewheel Organ 0.11.0
- **A Seaboard RISE's faders and XY pad:** the faders move 16' drawbar, 8' drawbar, 4' drawbar; the pad Tube drive (X) and Expression pedal (Y).

### Tine Piano 0.10.0
- **A Seaboard RISE's faders and XY pad:** the faders move Amp drive, Speaker top end, Tip hardness; the pad Stereo vibrato rate (X) and Stereo vibrato depth (Y).

### Reed Piano 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Preamp drive, Hammer felt hardness, Strike point; the pad Tremolo rate (X) and Tremolo depth (Y).

### Tangent Clavier 0.9.0
- **Frame knock:** each strike slams the string onto its steel stud, and the rail and case ring
  for a moment under the pickups, which hear that motion under all sixty strings: a short knock
  under every note, most noticeable in the quiet top octave, as on recordings. The frame is an
  estimate (three modes, 0.5–3.3 kHz). **Frame knock** (×1, 0 for off) under *Key and tangent*;
  the out-of-phase pickup setting cancels it. No more CPU to speak of. The demos are rendered
  again.
- **A Seaboard RISE's faders and XY pad:** the faders move Felt pressure, Key pressure, Treble loss; the pad Upper pickup, from tailpiece (X) and Amplifier gain (Y).

### Sticky-Pad Piano 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Tack F₀, Pole gap at C4, Pad damping c_p; the pad Tone (X) and Amp drive (Y).

### Trautonium 0.1.0
- **A Seaboard RISE's faders and XY pad:** the faders move Sync pulse, Circuit 1 resonance, Circuit 2 resonance; the pad Circuit 2 tuning (X) and Circuit 1 tuning (Y).
- New instrument, in the electric section: Friedrich Trautwein's Trautonium (1930) and Oskar
  Sala's Mixtur-Trautonium (1952). A neon lamp across a capacitor charged through a resistance
  wire: wherever the finger presses the wire sets the pitch.
- **The lamp:** the capacitor charges toward the supply and the lamp dumps it from 90 V to 60 V,
  its firing time solved within each sample from the charging curve (every key on pitch to
  0.01 ¢), the sawtooth band-limited with polyBLEP. The supply voltage bows the ramp: near the
  strike voltage a rounder tone.
- **The dividers:** four more lamps a manual, each ganged to the wire to run a little slower than
  f/n (÷1 to ÷24, as Sala's switches) and fired by the master's sync pulse, as the Huygens
  Keyboard's lamps fire each other. The capture window gives where each divides true, slips flat
  or fires a flash early (in closed form, and the tests hold the engine to it).
- **The resonant circuits:** four, tuned in hertz and left there, each rung by every flash from
  its instant (a damped sinusoid), so the harmonics under a peak stand out on every note: a vowel.
  The mod wheel sweeps the first one (MPE: CC74, a note's own).
- **Playing:** *Keys* (a manual per key) or *One wire*, a single tone that slides along the wire
  to each key pressed while another is held, 1/f moving evenly as the finger does. Velocity and
  aftertouch press the wire (the loudness, as on Sala's manuals), a volume pedal on CC11, pitch
  bend, and MPE bends of up to four octaves.
- Views: the lamps' capacitor voltages over the master's flashes, with the sync pulse's band and
  each divider's kicks; the circuits' response under the note's harmonics; the spectrum and the
  spectrogram.
- Twelve presets, eight demos, and the plugins (AU code `Trau`).

### Viola Organista 0.10.0
- **A Seaboard RISE's faders and XY pad:** the faders move Key pressure, Treadle unevenness, Rosin grain; the pad Bow position β (X) and Wheel speed (Y).

### Glass Armonica 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Skin moisture, Treadle unevenness, Water in the bowls; the pad Finger pressure (X) and Treadle speed (Y).

### Clavicylinder 0.2.0
- **A Seaboard RISE's faders and XY pad:** the faders move Foot’s push, Cloth wetness, Grip; the pad Key pressure (X) and Treadle speed (Y).

### Pyrophone 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Flame lag τ, Flame turbulence, Listening point; the pad Flame position x_f / L (X) and Flame power K (Y).

### Singing Arc 0.8.0
- **A Seaboard RISE's faders and XY pad:** the faders move Hissing, Column time constant τ, Listening distance; the pad Electrode gap (X) and Arc current (Y).

### Huygens Keyboard 0.10.0
- **A Seaboard RISE's faders and XY pad:** the faders move Rail-sag coupling, Random mistuning, Resonant body; the pad Tone (X) and Pulse coupling (Y).

### Gong Keyboard 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Mallet mass, Hand damping on release, Microphone distance; the pad Head stiffness (X) and Strike point (Y).

### Black-Hole Keyboard 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Mass ratio q, Viewing inclination ι, Overtone strength; the pad Tone (X) and Spin (Y).

### Quantum Keyboard 0.9.0
- **A Seaboard RISE's faders and XY pad:** the faders move Mean level n̄, Level spread σₙ, Lifetime T₁; the pad Pump detuning δ (X) and Pure dephasing rate Γ_φ (Y).

### Bubble Organ 0.8.0
- **Vapour in the bubbles** (under *Gas and liquid*, off by default): water vapour inside each
  bubble condenses and evaporates as the wall moves, so only the gas is a spring (Brennen's
  ω₀² = [3κ(p₀ − p_v) + 2(3κ−1)σ/R]/ρR²). Every pitch drops by about p_v/2p₀: 20 ¢ at the
  defaults, 75 ¢ under a quarter of an atmosphere; glycerol has almost none.
- **Surface echo at the hydrophones** (under *Output*, off by default): each hydrophone also hears
  every bubble's inverted image above the surface, later and fainter, from where the bubble is as
  it rises. Near the surface it cancels the bass (7 dB on A3 at 30 cm, 22 dB in a 10 cm tank) and
  combs the treble; 20 m down it is a slap 27 ms after each bubble. About twice the CPU while on.
- Three presets and two demos for them.
- **A Seaboard RISE's faders and XY pad:** the faders move Size spread, Nozzle depth, Air pressure above the water; the pad Irregularity (X) and Bubbles per second (Y).

### Spring Keyboard 0.6.0
- **A Seaboard RISE's faders and XY pad:** the faders move Damper, Length difference, Bead inertia; the pad Oil bath (X) and Hand on the spring (Y).

### Star Keyboard 0.6.0
- **A Seaboard RISE's faders and XY pad:** the faders move Flare kick, Inclination, Core spins faster by; the pad Convective driving (X) and Rotation period (Y).
- **Linewidths grow with frequency:** a star's upper modes are damped harder than its lower ones,
  Γ ∝ (ν/ν_max)^α as Kepler measured it (α from Lund et al.'s fit: about 3 for the Sun, 1.5 for
  red giants). So a released star darkens as it rings down, and while it is driven its upper
  modes breathe faster. **Linewidth slope** (×1, 0 for one width per star) under *Convection*. No
  more CPU. The demos are rendered again.

### Wind Harp 0.7.0
- **A Seaboard RISE's faders and XY pad:** the faders move Gust time scale, String Q, String mass; the pad Gustiness (X) and Wind speed (Y).

### Storage Ring 0.5.0
- **A Seaboard RISE's faders and XY pad:** the faders move Betatron tune, Amplitude detuning, Momentum spread; the pad Injection kick (X) and Chromaticity (Y).

### RF Cavity Bells 0.4.0
- **A Seaboard RISE's faders and XY pad:** the faders move Bunch length, Bunch spacing, Lorentz-force detuning; the pad Beam current (X) and Beam offset (Y).

### Collider Showers 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Pile-up, Piezo position, Crystal Q; the pad Particle energy (X) and Impact point (Y).

### Whistlers 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Ducts, Echoes, Plasma density; the pad Sferic (X) and Chorus (Y).

### Early Universe 0.2.0
- **A Seaboard RISE's faders and XY pad:** the faders move Dark matter density, Time to recombination, Neutrino species; the pad Baryon density (X) and Spectral tilt (Y).

### Hydrogen Lamp 0.2.0
- **A shutter on release:** when a key comes up (or the pedal, for a lamp it held), the
  spectrometer's shutter closes over the lamp's light, 60 dB down in *Shutter on release*
  (1 s by default, in Perform too). Not physics, an ending: the atoms' own fade took about 10 s
  at the default slow motion. All the way up the shutter stays open and the lamp fades as before.
- **A Seaboard RISE's faders and XY pad:** the faders move Shutter on release, Time in the glow, Laser level n; the pad Temperature (X) and Density (Y).

### Project 8 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Magnetic field, Energy, Receiver noise; the pad Trap depth (X) and Gas pressure (Y).

### ABRACADABRA 0.3.0
- **A Seaboard RISE's faders and XY pad:** the faders move Stream speed, Stream, SQUID noise; the pad Coupling to photons (X) and Halo speed (Y).

### TESS 0.2.0
- **A Seaboard RISE's faders and XY pad:** the faders move Temperature, Star radius, Orbit at A4; the pad Planet radius (X) and Impact parameter (Y).

### CUORE 0.1.0
- New instrument, in the devices section: the crystals of CUORE, the Cryogenic Underground
  Observatory for Rare Events, the neutrinoless double beta decay search under the Gran Sasso.
  Every key is a 5 cm cube of tellurium dioxide at 10 mK, read by a germanium thermistor; its
  heater fires a pulse of heat at the key's rate, sped up (1,320 times at the defaults), and the
  thermistor's voltage is the sound.
- **The bolometer:** the CUORE collaboration's electrothermal model, stepped every sample (ROS2,
  split where a pulse lands): the bias circuit (60 GΩ loads, the wires' 500 pF), the thermistor's
  electrons (R₀ exp(√(T₀/T)), Joule heating, electron–phonon coupling), the crystal's Debye T³
  heat capacity (2.2 nJ/K at 10 mK) and the Teflon clips to the copper. A 2,528 keV pulse is
  370 µV, rising in 76 ms and falling in 316 ms, against CUORE's measured 55 and 220 ms.
- **What you hear:** every key's pulses pass through the same bolometer, so its rise and fall are
  one formant over the keyboard: low keys buzz, high keys pile up and round off. Big pulses
  saturate the thermistor (mellower, not as much louder); the mod wheel warms the heat sink to
  14 mK (twenty times quieter, slower pulses); 8 mK's hot electrons fall fast. Velocity is the
  pulse's energy (2,528 keV at full, the decay's Q-value), aftertouch adds to it, and pitch bend
  and MPE bend the heater's rate.
- **Views:** the pulses in the crystal's own time, with the proportional answer dashed, and the
  bolometer, each part glowing as it warms.
- Presets: CUORE at 10 mK, its real heater (a pulse every 300 s on A4), warmer, colder, big
  pulses, Cuoricino's 3 cm crystal, long wires, piled up.
- Its plugins (CLAP, VST3, AU and standalone, AU code `Cuor`), with the others.

## 2026-10-30 — Hydrogen Lamp; no haze over the header in the iPhone home-screen app; Perform gives the views the presets' bar; Perform keeps the screen awake

### Forte 0.40.0
- **No haze over the header in the home-screen app on iPhone:** every page asks iOS for a solid
  black status bar instead of a see-through one. iOS 26 blurred and dimmed the page wherever it ran
  under a see-through status bar, about 40 points deep, which hid the instrument's name, Quality
  and Panic. An icon added to the home screen before this keeps the old status bar until it's
  removed and added again.
- Bars that stick to the top while the page scrolls (the front page's kinds of instrument, the
  Controls bar on a phone) and the "Forte was updated" warning stop below the status bar wherever
  the page still runs under one.
- **In Perform the presets sit beside the keys:** the presets and More controls move to the end of the bar above the keys, and the bar that held only them goes, so the views are 40–50 px taller. Where the bar above the keys stacks (a phone upright, a tablet), they share the line its volume and pedals take; where even that line is full (the Ribbon Piano's, on a phone or a tablet), they take a line of their own, about the height the old bar had. A phone held sideways keeps them where they were, a scroll down the page, since its keyboard bar is full. Discover is unchanged.
- **Perform keeps the screen on while you play:** once the audio has started, an instrument page in Perform asks the browser to keep the screen from dimming and locking (the Screen Wake Lock: Chrome, Edge, and Safari from iOS 16.4), so a phone or tablet on a stand, or a projector, stays lit through a long note or a MIDI performance. Discover, a hidden page and stopped audio let it sleep as usual.

### Hydrogen Lamp 0.1.0
- New instrument: a tube of glowing hydrogen as a keyboard. Every key plays the tube's spectrum,
  each line at its exact frequency ratio to Hα, with Hα on the key's note: Hβ 27/20 above it, the
  Balmer series crowding up to a just minor seventh, the Lyman series two octaves and a fourth up,
  the infrared series below.
- **The atom:** every level to n = 50 and every l (1275 states, 40 425 dipole transitions), with
  Einstein coefficients from the exact radial integrals (NIST's to the digits it gives), the 2s
  level's two-photon decay, and the radiative cascade from level to level down to 1s.
- **The excitation:** a discharge (van Regemorter's electron collisions from the ground state), a
  nebula's recombination (coefficients computed from Coulomb functions in
  `tools/hydrogen-native-table.mjs`, matching Storey & Hummer's; Case B's Balmer decrement 2.83
  against their 2.86), or a laser into one np level. Case A or B: the Lyman lines escaping or
  trapped.
- **The cascade in slow motion:** a key switches the excitation on and its release off; the
  atoms' time runs 3 × 10⁷ times slower (a knob), so the low lines light first and the high ones
  after, and the light fades as the levels empty. A *Time in the glow* drains every level.
- **The widths:** each line a Lorentzian as wide as its levels' lifetimes in slow motion (the
  atoms' light as a random process), plus Doppler widths from the temperature and Stark widths
  from the density (Holtsmark's field, set by Hβ's measured width and checked against Inglis and
  Teller's limit); the mod wheel is the density.
- **The spectrometer:** a window (visible, ultraviolet, infrared or every line), pitch bend as a
  redshift (MPE: each lamp's own, and with CC74 its own density), and a what-if fine-structure
  constant up to 40 times the real one, which splits each line into Dirac's components.
- Views: a spectroscope (the lines at their wavelengths, in their colours, lit as they sound) and
  the energy levels, lit by their populations, with the lines heard between them; the spectrum and
  the spectrogram.
- Eleven presets, eight demos, and the plugins (AU code `Hydr`).

## 2026-10-30 — front-page cards a row shorter; Clavicylinder

### Forte 0.39.1
- **The front page's cards keep their buttons on one row:** an instrument's plugin download is a small "↓ Plugin" link beside its version at the card's top right, so Play, Listen and How it works no longer leave Plugin wrapped onto a line of its own (each card is about 40 px shorter on a desktop).

### Clavicylinder 0.1.0
- New instrument: Ernst Chladni's clavicylinder (1800), rebuilt from his own account of it in the
  *Beyträge zur praktischen Akustik* (1821). A straight iron bar for every key, free at both ends
  and tied on cork at the nodes of its lowest mode; the key lifts it against a turning glass
  cylinder wetted with a sponge, and strips of cloth on the glass keep it singing as long as the
  key is down. Chladni's compass, C2–F6, and the rest of the 88 keys with Full range.
- **The bar:** an Euler–Bernoulli free–free beam (modes 1 : 2.76 : 5.40 …), cut to its note from
  its thickness (Chladni's bars were ⅜ inch wide and about a line thick, middle C about 21 cm),
  rubbed on a riveted iron post ⅜ of its length from the back below E4 and on its bent-up back
  end above, as he built it. The friction drives the lowest mode along its own motion, his rule.
- **The cloth on the glass:** a pad of wet broadcloth between the glass and the rubbed point,
  sticking and slipping on friction that falls with sliding speed, solved implicitly every sample.
  Each key is regulated to speak alike; a key speaks once its pressure passes the threshold that
  linear stability predicts (the page shows it), swells in when pressed gently and speaks at once
  when pressed firmly; letting off fades the note away. Once it sings, more pressure adds only a
  little loudness and some edge, as the Paris Institut's report of 1808 found ("limited from
  medium to loudest", fading away "eminent").
- Chladni's faults and remedies as presets: soaked cloth (the high bars stop speaking), soap and
  pumice, cords on the wrong nodes (an overtone takes over), posts all the way up, a light
  flywheel and a slow treadle. The cylinder is a flywheel kept turning by the foot and slowed by
  every bar that drags on it.
- The page draws the bar under the glass in slow motion with the cloth sticking and slipping,
  the slip speed under the cloth, a spectrum and spectrogram, the bar's modes, and the force each
  key needs to speak. Seven demos.
- **Quality:** 4 and 2 of the bar's modes instead of 8, and 24 and 12 released bars left ringing.
- The plugins (AU, VST3, CLAP) and the Forte app play it too.

## 2026-10-29 — controls drawn as hardware; a picture for every shared link; more room for the views on a phone held sideways; Project 8's perfect vacuum and more electrons; fixes from a review of the whole site; TESS

### Forte 0.39.0
- **Every slider is a fader:** a ribbed cap in a slot over a scale of tenths, the slot lit from its left end to the cap so the setting reads at a glance. Every checkbox in the Controls panel is a button whose lamp lights.
- **Output is a small console on every page:** Venue is a five-position selector knob (Studio, Room, Recital, Hall, Cathedral) and Room an amp knob.
- **The pedals look like pedals:** Sustain and Hold above the keys, and the pedal switches beside them, show a brass pedal that goes down when held.
- **Three new faces an instrument can give a control** (`face` in its parameters, `shared/faces.js`): a rotary selector for a short dropdown, a lab dial (a knurled knob over a printed scale, its value in a readout) for a slider, and a toggle switch with a pilot lamp for a checkbox; and a bank of rocker tabs for a dropdown.
- **A shared link shows the instrument:** a link to any instrument's page now shows, in Messages, Slack and social sites, a picture of the page playing a chord, with the instrument's name and tagline; a link to the front page shows sixteen of them under Forte's name. `tools/make-previews.mjs` makes the pictures and writes the tags, and the tests check every page has them.
- **The views get more of a phone held sideways:** the keys are a third shorter there (24 % of the screen's height, not 36 %), the header and the keyboard bar are slimmer, and in Perform Discover | Perform floats over the views as on a desktop. At 750×340 the first view shows 102 px as the page opens in Discover (40 before) and 149 px in Perform (42 before).
- **Long readouts wrap in their column:** a value such as the Celesta's "2.50 mm at C4 → 2.00 mm at C8" ran into the next column's controls; a long one now wraps within its share of the row, and a short one never does.
- **The views come first for the keyboard too:** Tab reaches the views' bar before the controls, in the order they are on screen. The pedal and Latch buttons tell a screen reader whether they are on.
- **The octaves' names on the white keys are easier to read:** darker and a little larger (contrast 2.9 : 1 before, about 5 : 1 now). The front page's tab counts are a little brighter too.
- **How it works no longer opens with the README's line for GitHub** ("Part of Forte. Play it at …").
- **About Forte describes the page as it is now:** the presets in the controls' bar, and Perform showing the views you choose.
- **The front page's words caught up with the instruments:** the Phenomena blurb names the springs and the wind harp, the Devices blurb the axion search, and the experiments from history "came and went".
- **A page for a wrong address:** a mistyped address shows Forte's own page, listing every instrument.

### Ribbon Piano 0.10.0
- **Una corda above the keys is drawn as a pedal.**
- **Volume reads in dB and Room in %, as on every other page** (0.80 is −1.9 dB); the computer keys' hammer speed is called Velocity, as on the Electric Grand. The plugins show the same text.

### Free-Reed Organ 0.8.0
- **The Expression stop is a drawknob among the stops,** as a harmonium's is.

### Vibraphone 0.8.0
- **The motor box:** the Motor is a switch knob (Run, discs open, discs closed) and the shaft speed an amp knob. The pedal above the keys is drawn as a pedal.

### Carillon 0.5.2
- **No Sustain button:** a carillon has no dampers, so the button did nothing; Space and the sustain pedal still change nothing.

### Celesta 0.3.0
- **The pedal above the keys is drawn as a pedal.**

### Tonewheel Organ 0.10.0
- **The console as the B-3 has it:** the percussion switches are four ivory tilt tabs with both legends (On/Off, Soft/Normal, Fast/Slow, Third/Second); the vibrato is the six-position V1–C3 knob with its on tab; the Leslie is the half-moon switch (slow, stop, fast) with a tab that bypasses it; the generator's motor is a Run switch.
- **Volume reads in dB and Room in %, as on every other page.** The plugins show the same text.

### Tine Piano 0.9.2
- **Its knobs, faders and the Output console come from Forte's shared faces,** as on every other page.
- **Volume reads in dB and Room in %, as on every other page;** the computer keys' hammer speed is called Velocity. The plugins show the same text.

### Tangent Clavier 0.8.0
- **The pickup selector is a bank of rocker tabs** (A, B, A+B, A−B) beside the tone tabs, one down at a time.

### Viola Organista 0.9.0
- **Dampers lifted, above the keys, is drawn as a pedal.**

### Singing Arc 0.7.0
- **The arc current is a rheostat dial;** the talking arc's microphone level a knob.

### Huygens Keyboard 0.9.0
- **The bench supply:** the supply voltage is a lab dial and the pitch-hold servo a toggle switch.
- **Volume reads in dB and Room in %, as on every other page.** The plugins show the same text.

### Black-Hole Keyboard 0.8.2
- **Its faders, lamp buttons and the Output console come from Forte's shared faces,** as on every other page.
- **Volume reads in dB and Room in %, as on every other page.** The plugins show the same text.

### Quantum Keyboard 0.8.0
- **The detector is a selector knob** (electrode, coil, antenna); the coherent restrike and the tempo lock are toggle switches.

### Star Keyboard 0.5.2
- **Its tagline says what it plays:** stars from dwarfs like the Sun to red giants, not only Sun-like ones.

### Storage Ring 0.4.0
- **The control room's knobs:** the pickup is a selector, the betatron tune and the synchrotron frequency lab dials.

### RF Cavity Bells 0.3.0
- **The RF rack:** the probes are a selector, the beam current and the input coupler lab dials.

### Collider Showers 0.2.0
- **The test beam's settings:** the particle and the sensor are selectors, the particle energy a lab dial.

### Whistlers 0.2.0
- **The VLF receiver's panel:** the receiver is a selector knob (far end, near) and the real travel time a toggle switch.

### Project 8 0.2.0
- **The rack:** the source and the receiver are selectors, the magnetic field a lab dial.
- **A perfect vacuum is one:** the gas's lowest setting is now no gas at all (the slider says
  "none"), so the "Perfect vacuum, quiet amplifier" preset no longer has collisions. At
  10⁻¹¹ mbar there was still one every 40 s or so, enough to nudge one note in a few.
- **More electrons at once:** High Quality now plays up to 48 (it was 24); Medium and Low stay
  at 16 and 10.

### ABRACADABRA 0.2.0
- **The toroid's supply:** the magnetic field is a lab dial.

### TESS 0.1.0
- New instrument: every key a planet crossing its star, heard as NASA's Transiting Exoplanet
  Survey Satellite sees it, by the star's light, A0–C8. The light is sped up until the planet's
  year is the key's note (a one-day year plays A4 at the default speed-up of 38 million), so each
  transit is one cycle of the waveform and the dip's shape is the timbre.
- **The transit:** the light a dark disc blocks from a limb-darkened star (quadratic limb
  darkening, Claret 2017's TESS-band coefficients by temperature), integrated ring by ring and
  checked against Mandel and Agol's uniform-star overlap; Kepler's third law sets each key's
  orbit from the star's mass, so low keys (far, short dips) buzz and high keys (close, long
  dips) are round. The impact parameter is on the mod wheel: toward the star's edge the dips
  get shorter and shallower, V-shaped, until the planet misses.
- **TESS's noise:** photon counting from the star's TESS magnitude (Sullivan et al. 2015's
  photon rate, collecting area, read noise and zodiacal light, and the 60 ppm-in-an-hour
  floor), heard at the speed-up. Velocity is the star's brightness: a harder key's dips stand
  clearer of the hiss.
- Presets from TESS's discoveries, each planet's own year on A4: π Mensae c, LHS 3844 b,
  TOI-700 d, WD 1856+534 b; and the Earth and the Sun. Eight demos. The page draws the star with
  its planets crossing it, the light curve with a simulated sector of TESS's two-minute data and
  whether TESS would find the planet, a spectrum and a spectrogram.
- **Quality:** fewer planets at once (24 and 12, against 48) and the light curve's harmonics cut
  at 12 or 8 kHz instead of 20 kHz.
- The plugins (AU, VST3, CLAP) and the Forte app play it too.

## 2026-10-26 — ABRACADABRA; controls drawn as the instruments have them; the controls grouped alike on every instrument; Phenomena apart from the devices built to study them; the presets menu outlined; Project 8; only volume, velocity and pedals above the keys, in the keyboard's bar; the views above the controls, sharing the height

### Forte 0.38.0
- **Controls can wear the instrument's own shape:** a drawknob, a harpsichord's hand stop, a Clavinet's rocker tab or an amp's knob, in the Controls panel. Each still works from the keyboard and a screen reader, and a knob turns with a drag up or right (Shift for fine) and goes back to its default with two taps.
- **Output is the same group on every instrument:** Room, Venue and Volume, and nothing else. What used to share it now has a group of its own (Listening, Amp, Cassotto, Sound and the like), and the plugins' windows group them the same way.
- A control surface (the organ's drawbars) sits among the groups in the Controls panel, two columns wide, rather than across the top of it.
- The ⓘ on a control in the keyboard bar is round again.
- **No Enable MIDI button in a browser without Web MIDI** (Safari on a Mac, as on iPhone and iPad); About Forte says where MIDI works.
- **The keyboard bar:** key size (− +) on the left with ⌨ and ◀ ▶, the velocity, volume and pedal on the right.
- **The CPU readout and Quality are one pill**, lined up, and the readout shows only the share of the time the audio takes; hover over it for the worst moment and the voices sounding.
- **A Devices section beside Phenomena:** the front page, its tabs and every page's instrument menu
  now keep the physical phenomena (Huygens, gongs, black holes, wavefunctions, bubbles, springs,
  stars, the wind harp, whistlers and the early universe) apart from the devices physicists build
  to study physics (the Storage Ring, RF Cavity Bells, Collider Showers and Project 8).
- The presets menu in the controls' bar is outlined in the instrument's colour, so it is easy to find.
- **The strip right above the keys keeps to what matters mid-phrase:** the volume, the computer keys' velocity and a pedal (the vibraphone's and celesta's held pedal, the piano's una corda, the clavier's mute, the viola organista's lifted dampers, the kalimba's and steel pan's let-ring). They are small tiles in the keyboard's own bar, beside ◀ ▶, the key size and the pedal button, so the keys have one bar above them, not two; where the line is too short (an upright phone, a tablet, a narrow window) the tiles take a line of their own above the rest. Every other control (stops, tremolo, strike point, motor and the like) stays in its group in the Controls panel, now always just above. In Perform, the chevron on the controls' bar is More controls. A parameter goes in the strip with `strip: true`; `perform: true` still picks the plugins' window's row; a control surface marked `data-control` heads the Controls panel with a toggle of its own.
- **The controls always sit below the views, right above the keys:** the switch that put them beside the views is gone, on every screen.
- **Share the height between the views and the controls:** drag the handle on the controls' bar (or the bar itself), all the way to either end; the chevron at the end of each bar folds its panel away and brings it back. Arrows, Home and End move the handle too, and two taps on it go back to the usual share. The share is the same on every page.
- **Each panel has a bar:** the views' bar holds the views' toggles and Discover | Perform; the controls' bar the groups' toggles and the presets (which leave the keyboard bar, and on a phone the controls above the keys). In Perform the mode floats over the views' corner and the presets stay above the keys. On an upright phone the controls' bar sticks just above the keys.
- **The views arrange themselves to their room:** as many abreast as gives each the most space, so a short panel puts them side by side.

### Harpsichord 0.7.1
- The registers, the coupler and the buff stop are hand stops, slid across to bring a row on.
- Strings and tuning becomes Strings and soundboard (the Soundboard switch joins it), and the tuning moves to a Tuning group at the end, as on every other instrument.
- Above the keys: Volume. Play on, Coupler, Front 8′, Back 8′, 4′, Lute row and Buff stop move to their groups in the Controls panel.

### Pipe Organ 0.7.1
- The stops are drawknobs that stand out when drawn.
- Above the keys: Volume. Principal 8′, Octave 4′, Gedackt 8′, Mixture III and Tremulant move to their groups in the Controls panel.

### Free-Reed Organ 0.7.1
- The stops are drawknobs that stand out when drawn.
- Cassotto and output becomes Cassotto, then Output.
- Above the keys: Volume. 8′, Musette, 16′, 4′, Percussion, Bellows pressure and Expression stop move to their groups in the Controls panel.

### Vibraphone 0.7.1
- Above the keys: Velocity, Pedal held down and Volume. Motor and Shaft speed move to their groups in the Controls panel.

### Carillon 0.5.1
- Above the keys: Velocity and Volume. Distance from the tower moves to its group in the Controls panel.

### Kalimba 0.2.1
- Above the keys: Velocity, Let the tines ring and Volume. Hole covered moves to its group in the Controls panel.

### Steel Pan 0.2.1
- Above the keys: Velocity, Let notes ring and Volume. Strike point and Roll move to their groups in the Controls panel.

### Electric Grand 0.8.1
- The EQ and the tremolo are knobs.
- Highest partial moves from Output to Strings.
- Above the keys: Velocity and Volume. Tremolo depth and Tremolo rate move to their groups in the Controls panel.

### Tonewheel Organ 0.9.1
- The console is split up: the drawbars and swell keep their panel, and each switch joins its group, so the Leslie's Bypass, Stop, Slow and Fast sit with its rotors, the percussion tabs with the percussion's decays, the vibrato and chorus with the scanner, and the motor with the tone generator. Percussion, Scanner vibrato and Leslie speaker come first. Amp & output becomes Amp, then Output.
- Above the keys: Volume. The drawbars and switches move to the top of the Controls panel, with a toggle of their own (Drawbars and switches); Tube drive moves to its group there.

### Tine Piano 0.9.1
- The suitcase's vibrato, drive and top end are knobs.
- Suitcase & amp becomes Suitcase and amp, then Output; Tone bar & mount becomes Tone bar and mount.
- Above the keys: Keyboard velocity and Volume. Stereo vibrato depth and Stereo vibrato rate move to their groups in the Controls panel.

### Reed Piano 0.8.1
- The preamp's drive and the tremolo are knobs.
- Above the keys: Velocity and Volume. Tremolo depth and Tremolo rate move to their groups in the Controls panel.

### Tangent Clavier 0.7.1
- The four tone tabs are rocker tabs, as on the Clavinet.
- Pickups and tone splits into Pickups and Tone tabs.
- Above the keys: Velocity, Mute engaged and Volume. Pickup selector, Soft, Medium, Treble and Brilliant move to their groups in the Controls panel.

### Sticky-Pad Piano 0.8.1
- The tone and the amp's drive are knobs.
- Tone, Amplifier and Amp drive move from Output to an Amp group.
- Above the keys: Velocity and Volume. Tone and Amp drive move to their groups in the Controls panel.

### Viola Organista 0.8.1
- Above the keys: Dampers lifted and Volume. Wheel speed, Bow position β and Key pressure move to their groups in the Controls panel.

### Glass Armonica 0.8.1
- Above the keys: Volume. Finger pressure and Treadle speed move to their groups in the Controls panel.

### Pyrophone 0.8.1
- Listening point moves from Output to a Listening group.
- Above the keys: Velocity and Volume. Flame power K moves to its group in the Controls panel.

### Singing Arc 0.6.1
- Listening distance moves from Output to a Listening group.
- Above the keys: Volume. Arc current and Electrode gap move to their groups in the Controls panel.

### Huygens Keyboard 0.8.1
- Sound keeps Tone, Resonant body and Stereo spread; Room, Venue and Volume move to an Output group.
- Above the keys: Volume. Pulse coupling and Tone move to their groups in the Controls panel.

### Gong Keyboard 0.8.1
- Hand damping on release joins the mallet (Mallet and hand); Microphone distance gets a Listening group, and Nonlinear voices and Coupling terms an Accuracy group.
- Above the keys: Velocity and Volume. Strike point moves to its group in the Controls panel.

### Black-Hole Keyboard 0.8.1
- Room, Venue and Volume move from Listening to an Output group.
- Above the keys: Volume. Spin, Play the inspiral first and Tone move to their groups in the Controls panel.

### Quantum Keyboard 0.7.1
- Above the keys: Velocity and Volume. Coherent restrike moves to its group in the Controls panel.

### Bubble Organ 0.7.1
- Above the keys: Velocity and Volume. Bubbles per second and Irregularity move to their groups in the Controls panel.

### Spring Keyboard 0.5.1
- Above the keys: Velocity and Volume. Hand on the spring moves to its group in the Controls panel.

### Star Keyboard 0.5.1
- Above the keys: Volume. Convective driving and Flare kick move to their groups in the Controls panel.

### Wind Harp 0.6.1
- Above the keys: Velocity and Volume. Wind speed and Gustiness move to their groups in the Controls panel.

### Storage Ring 0.3.1
- Above the keys: Velocity and Volume. Injection kick and Chromaticity move to their groups in the Controls panel.

### RF Cavity Bells 0.2.1
- Couplers and cryostat splits into Couplers (with Probes) and Cryostat.
- Above the keys: Velocity and Volume. Beam offset and Beam current move to their groups in the Controls panel.

### Collider Showers 0.1.1
- Above the keys: Velocity and Volume. Particle, Particle energy and Impact point move to their groups in the Controls panel.

### Whistlers 0.1.1
- Above the keys: Velocity and Volume. Sferic, Ducts, Echoes and Chorus move to their groups in the Controls panel.

### Early Universe 0.1.1
- Above the keys: Velocity and Volume. Baryon density, Dark matter density, Spectral tilt and Time to recombination move to their groups in the Controls panel.

### Project 8 0.1.0
- New instrument: every key a magnetic trap holding one electron, heard by its cyclotron radiation
  as the Project 8 neutrino-mass experiment hears it (cyclotron radiation emission spectroscopy),
  A0–C8. The key's note is the electron's starting frequency, about 26 GHz in Phase II's
  0.959 T, moved down to the keyboard by one factor for every frequency; time is left alone, so
  the electron cools, bounces and escapes as fast as in the real trap.
- **The chirp:** the electron radiates (Larmor's power, the radiation reaction in Landau and
  Lifshitz's closed form), loses energy, and so climbs sharp, about 18 cents in its first second
  in Phase II's field (Project 8 measured 352 ± 55 MHz/s; the model gives 317), until its pitch
  angle has opened past the trap's and it leaves.
- **The trap:** a harmonic magnetic bottle whose depth and length set which pitch angles stay and
  how fast they bounce; the waveguide hears the bounce as a Doppler vibrato (Project 8's
  modulation index), the antenna ring hears the harmonics instead (Schott's Bessel functions).
- **The gas:** hydrogen at the cell's 85 K, its pressure on the mod wheel: each collision is a
  jump in pitch, and most knock the electron out; at Phase II's pressure a track lasts a fifth
  of a millisecond.
- **The sources:** krypton-83m's 17.8 keV line, tritium's β spectrum (every key's note a
  different electron, sharp of it by what its neutrino took), or any energy from 1 to 300 keV.
- The receiver's noise in each key's channel; the pitch bend moves the field; the pedal keeps the
  traps closed.
- Nine presets and eight demos. The page draws the receiver's waterfall, the trap with its
  electrons bouncing, the energies over the β spectrum, a spectrum and a spectrogram.
- **Quality:** fewer electrons at once (16 and 10, against 24) and fewer antenna harmonics (6 and
  3, against 12).
- The plugins (AU, VST3, CLAP) and the Forte app play it too.
- Above the keys: Velocity and Volume. Trap depth, Gas pressure and Receiver move to their groups in the Controls panel.

### ABRACADABRA 0.1.0
- New instrument: every key a universe whose dark matter is an axion of that key's mass, heard
  as the ABRACADABRA experiment would hear it, A0–C8. The axion's frequency in kHz is the key's
  note in Hz (A4 is 1.82 neV, 440 kHz); its line, the SQUID's noise and every time stay in real
  hertz and seconds.
- **The flux:** the axion turns the toroid's field into an effective current, g √2ρ cos(mt) B,
  which threads a flux through the pickup loop in the hole: ABRACADABRA-10 cm's g √ρ 𝒢 V B_max
  (3–6 cm, 12 cm tall, 1 T, 𝒢 = 0.027, V = 890 cm³) and its SQUID coupling (M_in / L_T). The model
  also computes 𝒢 for a rectangular toroid by Maxwell's mutual inductance.
- **The halo:** 64 waves per key, their speeds from the Standard Halo Model (v₀ 220 km/s, the lab
  at 232 km/s), so the tone is a one-sided line a millionth of its frequency wide and its
  amplitude wanders, Rayleigh-distributed, over the coherence time (a second at A4). The field
  lives on while a key is up. A cold stream (O'Hare and Green's) adds a second line that beats.
- **The readout:** each key's channel hisses with the SQUID's 1 μΦ₀/√Hz; the louder of the axion
  and the noise sets the level, so a weak coupling sinks the tone into the hiss. Velocity charges
  the magnet over the ramp time; the pedal keeps it charged.
- Knobs for the coupling, the halo's speed (the mod wheel; CC74 per key over MPE), the stream,
  the field, the toroid's size and the ramp. Five views (the toroid, the search's averaged
  spectrum with the halo's predicted line, where it sits in coupling against mass, spectrum,
  spectrogram), eight presets, eight demos, a Quality trim, the plugin (AU Abra), icon, saved
  state and reference.

## 2026-10-20 — the controls no longer show above their toggles as they scroll; Early Universe; the Quality choice in the top bar; the site goes live before the plugins finish building; Whistlers

### Forte 0.37.0
- **Scrolled, the controls pass under their row of toggles:** they showed in a strip above it,
  in the panel's top padding, both below the views and beside them.
- `tools/check-pages.mjs` scrolls the Controls panel in both arrangements and fails if anything
  shows above its toggles.
- **Quality** moves from the controls to the top bar, beside the CPU readout: until the audio
  starts it is a pill of its own ("Quality High"), then the two read as one ("CPU 12 % · 3
  voices | High"), so what the page costs and what to do about it sit together. The suggestion
  after dropouts points there.
- The velocity curve and MPE menus are drawn as pills on the Ribbon Piano, Tonewheel Organ,
  Tine Piano and Huygens Keyboard pages too.
- **A release puts the site up in minutes:** its pull request into `live` builds the plugins on
  Linux only, like any other, and the macOS and Windows builds, auval and the release archives
  run on `live` after the merge. The plugin release follows when that run is green.
- **The downloads say which plugin release they are:** under the downloads, All Plugins and each
  instrument's Plugin dialog name the latest plugin release, and say so when this version of the
  site or the instrument is newer and its plugins are still to come. An instrument not in a plugin
  release yet shows no downloads until it is.

### Whistlers 0.1.0
- New instrument: lightning's radio crack, dispersed along the Earth's magnetic field into a
  falling tone, a whistler, for every key, A0–C8. Each key is the dipole field line (L = 4.2 at
  C8 out to 23 at A0) whose nose, the frequency that arrives first, is the note: the group delay
  is the cold-plasma whistler's exact group index integrated along the line, through Carpenter
  and Anderson's plasmasphere, plasmapause and trough. Below the nose the tone falls as
  Eckersley's 1/√f; above it a short branch rises to the duct's cutoff at half the
  gyrofrequency. The tests check the delays against Eckersley's law, a polyline integral and the
  nose's tuning (within a hundredth of a cent, in any tuning).
- **The plasma:** the plasmapause (with the Kp that puts it there) and the density; inside the
  plasmasphere, a hundred times thicker, the top keys' whistlers are slower than the ones below.
- **Ducts and echoes:** up to five ducts side by side for multi-path whistlers; the ionosphere's
  reflection sends echoes back along the line, each slower and thinner, heard at the line's far
  end (1, 3, 5 hops) or near the lightning (2, 4, 6).
- **The crack:** a click and its tweeks, the Earth–ionosphere waveguide's modes ringing down
  onto their cutoffs, set by the stroke's distance and the ionosphere's height. **Real travel
  time** plays the crack first and the whistler when it would arrive.
- **Chorus:** held keys sing rising elements, as hot electrons do at dawn; the mod wheel sets how
  many, key pressure brings more.
- Ten presets, from a quiet week to a magnetic storm, an echo train and dawn chorus; eight demos.
  The page draws the field line with the whistler's frequencies travelling along it, a
  spectrogram, the dispersion, the spectrum and the plasma's density.
- **Quality:** fewer strokes at once (16 and 10, against 24), ducts (3 and 2), echoes (cut at
  −40 and −30 dB), tweek modes and chorus elements.
- The plugins (AU, VST3, CLAP) and the Forte app play it too.

### Early Universe 0.1.0
- New instrument: a young universe for every key, A0–C8, its harmonics the sound waves of the
  photon–baryon plasma that the microwave background's acoustic peaks show. Harmonic m is the
  wave of the m-th peak, k = mπ/r_s; pressing the key starts that universe's clock at the
  beginning, each harmonic follows its wave through the radiation era, equality and
  recombination, and the note then holds what the sky shows. Each universe is scaled so its first
  peak is the note.
- **The physics, from the ingredients:** the waves are Ma and Bertschinger's equations in the
  conformal Newtonian gauge (the tightly coupled fluid, cold dark matter, free-streaming
  neutrinos, Einstein's equations), from adiabatic initial conditions; recombination is Saha's
  equation for helium and hydrogen, then Peebles's three-level atom (RECFAST's fudge); Silk
  damping is the diffusion integral with Kaiser's 16/15. From Planck 2018's ω_b and ω_c it gives
  z* = 1089.5, r_s* = 144.5 Mpc, k_D = 0.1407 Mpc⁻¹ and z_eq = 3403, within Planck's errors or
  a few tenths of a percent of them. The tests also check the exact potentials of a radiation
  universe, Kodama and Sasaki's 9/10 through equality, the waves' phase and (1 + R)^(−1/4), Saha
  and Peebles, and the damping, against calculations done independently.
- **A knob per cosmological parameter:** baryon density (more of it, the odd harmonics, the
  compressions, ring louder, and the upper ones last longer), dark matter density (less of it, a
  later equality, the waves driven harder by radiation), neutrino species, helium fraction (more
  of it, the light diffuses and the upper harmonics fade) and the spectral tilt n_s (the mod
  wheel).
- **Listening:** the sky (the temperature with its climb out of the potential well, the
  Sachs–Wolfe effect, and the Doppler shift a quarter cycle on, which can be switched off) or
  inside the plasma, where the note fades by itself once the light goes free. Time to
  recombination sets the clock; letting go of the key sets the light free, and what is left
  streams away as j₀, the upper harmonics first. The pedal keeps the notes.
- Views: each harmonic's wave through the history, with the epochs; a patch of sky made of the
  note's waves in Planck's colours; spectrum, spectrogram and a table of this universe's history
  against Planck's. Eleven presets, seven demos. Plugins and WebAssembly from the start.

## 2026-10-20 — black-hole spheroidal harmonics; Collider Showers; a toggle for every group of controls, and the controls beside or below the views; only controls for playing above the keys, and each row of toggles at the head of its side; the Electric Grand's stereo tremolo; MPE: each note bends and slides on its own; a Quality setting for phones and older computers; Ramsey fringes on the Quantum Keyboard; tunings and temperaments; view toggles that turn their views on and off

### Forte 0.36.0
- **Every group of controls has a toggle,** in a row at the top of the Controls panel: a tap shows or
  hides that group in the Controls panel, in place of folding it. Every group is on at first,
  each page remembers which are on, and a group added later gets a toggle of its own.
- **The Controls panel beside the views or below them:** a switch in the top bar (on wide
  screens) puts the groups in a column beside the views, as before, or side by side below them.
  The choice holds on every page. Tablets and phones always put them below the views, where the
  views and the controls scroll together; on a phone each row of toggles slides sideways.
- **More controls is for Perform:** Discover has the toggles, and Perform hides the toggles and
  the panel until More controls brings the panel back.
- `tools/check-pages.mjs` flips every group's toggle as it does the views', and on the desktop
  tries the switch both ways.
- **The views' toggles head the views and the controls' toggles head the Controls panel,** so the
  two sides read apart; the controls' row stays at the top of the panel as it scrolls, and with
  every group off the panel keeps its toggles.
- `docs/INSTRUMENT_GUIDE.md` says which controls belong above the keys: only what a player changes
  while playing, not the instrument's build, its voicing or the room.
- **MPE (MIDI Polyphonic Expression)** on every page and in every plugin: a controller that gives
  each note a channel of its own (a ROLI Seaboard, a LinnStrument, an Expressive E Osmose) bends,
  slides (CC74) and presses each note alone, wherever the instrument can. Lower and upper zones,
  the MPE Configuration Message, ±48 semitones per note until RPN 0 sets another range; a bend
  follows the keyboard's tuning, so a slide onto the next key lands on its tuned pitch.
- **An MPE menu** beside Enable MIDI (Auto, On, Off; not on phones) and an *MPE* plugin parameter
  (the same three, saved with the song). Auto, the default, turns MPE on only when the controller
  announces it, so an ordinary keyboard and saved songs play as before; a toast says when it
  turns on.
- **The plugins take CLAP's per-note expressions** (tuning, brightness, pressure), and the VST3
  asks for 16 MIDI channels and those note expressions.
- **Pitch bend and channel pressure reach the AU plugins:** clap-wrapper hands them on as
  expressions for every note, which the plugins used to drop, so the wheel did nothing in Logic
  or MainStage.
- **The engine contract** gains `noteBend(ratio, key)` and `slide(value, key)`
  (`forte/expression.h` keeps them per key), and each descriptor says what its notes do with
  them (`mpe: { bend, slide }`); `test/mpe-tests.mjs` checks every instrument against it.
- **Quality** (High, Medium, Low) on every instrument page and in every plugin, for phones and older
  computers: High plays all the physics, exactly as before; Medium and Low play less of what costs
  the most and is heard the least (fewer voices at once, fewer partials or modes, the sympathetic
  strings lighter or off). On the pages it is the last group of controls, CPU: one choice for every
  instrument in the browser, which presets and links leave alone. When the audio starts to drop out,
  the page suggests a lower setting.
- In the plugins Quality is a parameter of its own after the velocity curve, kept with the
  project and in no preset; the Forte app keeps it when you change instrument. A VST3 or CLAP
  host that renders offline (a bounce, a freeze) gets High whatever it is set to.
- `node tools/bench.mjs [slug…]` measures each instrument's engine at each Quality;
  `test/quality-tests.mjs` checks every instrument's High is unchanged to the bit and its Medium
  and Low still play the passage; `tools/check-pages.mjs` checks every page has the choice and
  can change it while the audio plays. The template's engine plays fewer bars at once at Low,
  as an example for new instruments.
- **Tunings and temperaments** on every instrument, the same on the pages and in the plugins: a
  pitch standard (A4 = 440 Hz, 415, 392, 422.5, 430, 435, 442, 443 or 466), a temperament (equal,
  ¼- and ⅙-comma meantone, Werckmeister III, Kirnberger III, Vallotti, Young, Pythagorean, 5-limit
  just, or custom) built on a chosen root key, and the custom temperament's cents note by note.
  The historical temperaments are built from their circles of fifths and checked against their
  published tables. The instruments are retuned, not resampled: each key's pitch target moves,
  and the strings, bars, bells, pipes and oscillators are tuned to it as they are to their note.
  Equal temperament at 440 Hz, the default, sounds exactly as before. Presets keep the tuning;
  your own presets and shared links carry it.
- **Scala files** (.scl, twelve notes to the octave): *Load a Scala file* under Temperament on the
  pages, and in the plugins a menu of the files in a Tunings folder beside the presets' (on a Mac,
  ~/Library/Audio/Presets/Forte/Tunings), which it can open. A scale Forte can't play (not twelve
  notes, not repeating at the octave) says why.
- The plugin window shows the temperament's root only for a temperament, and the custom cents only
  for Custom.
- **Every view's toggle works:** on thirteen instrument pages some toggles did nothing (the RF
  Cavity Bells' passband among them). A view named by its title was looked up under a name that
  changed once its ⓘ was added.
- `tools/check-pages.mjs` turns every view's toggle off and on at every size, and on the desktop
  checks that the views turned on are still on after a reload and all show in Perform.
- **The native tests include `<algorithm>` for `std::clamp`,** which MSVC needs spelled out (the MPE, Reed Piano and plugin tests).
- **The plugin tests use `std::numbers::pi` in place of `M_PI`,** which MSVC leaves undefined.

### Ribbon Piano 0.9.0
- **Above the keys, only controls for playing:** keyboard velocity, una corda and volume. Felt
  hardness, soundboard body and room are in the Controls panel; the plugin window's row follows.
- **Quality:** Medium builds each voice with fewer modes (none above 7 kHz but each family's
  first eight, none past the 80th partial), lowers the oscillator budget to 60 %, lets an
  undamped voice go a little sooner and keeps three partials on each sympathetic string; Low
  stops at 5 kHz, a 35 % budget, and turns the sympathetic strings off. About 60 % and 30 % of
  High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Harpsichord 0.7.0
- **Above the keys, only controls for playing:** the manuals, coupler and stops, and volume. Room
  is in the Controls panel; the plugin window's row follows.
- **Quality:** Medium plays 12 released and 16 sounding keys at most (High 16 and 24), fewer
  partials (none above 7 kHz but the first sixteen, none past the 64th) and three partials on
  each sympathetic string; Low 8 and 10 keys, 5 kHz, and no sympathetic strings. About 60 % and
  30 % of High's work.
- **Tuning:** its Pitch and Temperament become the keyboard's tuning, which every instrument now
  has: seven more pitch standards (392 to 466 Hz), ⅙-comma meantone, Kirnberger III, Vallotti,
  Young, Pythagorean and just intonation besides equal, ¼-comma meantone and Werckmeister III, a
  root for the temperament, and a custom temperament from cents or a Scala file. Saved settings
  and presets keep their pitch and temperament; choosing a preset now keeps the tuning, as it
  keeps the room.

### Pipe Organ 0.7.0
- **Above the keys, only controls for playing:** the stops, tremulant and volume. Wind pressure
  and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, an octave either way:** the air in one key's pipes warms or cools alone.
- **Quality:** each pipe keeps at most eight modes up to 10 kHz at Medium and five up to 7 kHz at
  Low (ten up to 15 kHz at High), and 12 and 8 keys sound at once (20). About 66 % and 44 % of
  High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Free-Reed Organ 0.7.0
- **Above the keys, only controls for playing:** the stops, bellows pressure, expression and
  volume. Room is in the Controls panel; the plugin window's row follows.
- **Per-note bend, an octave either way:** one key's tongues stiffen or soften alone. Further, its
  throat and cell no longer drive the reed.
- **Quality:** 8 keys at once at Medium and 5 at Low (16 at High); every reed that sounds is
  played in full.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Vibraphone 0.7.0
- **Above the keys, only controls for playing:** motor, shaft speed, velocity, pedal and volume.
  Mallet hardness and room are in the Controls panel; the plugin window's row follows.
- **Quality:** modes above 16 kHz (Medium) or 12 kHz (Low) are left out, a bar is let go at −70 or
  −60 dB, and 12 or 8 bars ring at once (16 at High).
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Carillon 0.5.0
- **Above the keys, only controls for playing:** velocity, distance from the tower and volume. The bell's
  profile, asymmetry, clapper, strike angle and the belfry are in the Controls panel; the plugin
  window's row follows.
- **Quality:** a bell leaves out its modes above 16 kHz (Medium) or 12 kHz (Low), lets a mode go
  70 or 60 dB under its loudest, and 24 or 12 bells ring at once (36 at High). About 55 % and
  34 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Celesta 0.2.0
- **Above the keys, only controls for playing:** velocity, pedal and volume. Hammer felt and room
  are in the Controls panel; the plugin window's row follows.
- **Per-note slide: each key's own hammer felt**, taken as the hammer is thrown.
- **Quality:** modes above 16 kHz (Medium) or 12 kHz (Low) are left out, a bar is let go at −70 or
  −60 dB, and 16 or 10 bars ring at once (24 at High).
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Kalimba 0.2.0
- **Above the keys, only controls for playing:** velocity, let the tines ring, hole covered and
  volume. Release, buzzers and room are in the Controls panel; the plugin window's row follows.
- **Quality:** a tine is let go at −80 dB (Medium) or −60 dB (Low), and past 32 or 16 ringing
  tines the oldest is stilled.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Steel Pan 0.2.0
- **Above the keys, only controls for playing:** strike point, roll, velocity, let notes ring and
  volume. Dome rise, stick contact and room are in the Controls panel; the plugin window's row
  follows.
- **Per-note slide: each note's own roll.**
- **Quality:** a stroke rings at most eight modes at Medium and six at Low (twelve at High), the
  three tuned ones always among them, and notes go quiet sooner.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Electric Grand 0.8.0
- **Above the keys, only controls for playing:** velocity, tremolo depth and rate, and volume.
  Felt hardness, the pickup mix, the three-band EQ and room are in the Controls panel; the plugin
  window's row follows.
- **Stereo tremolo:** the CP's preamp tremolo, after the EQ. An oscillator lights a photocell on
  each output in turn, so in stereo the sound swings from side to side, quick to duck and slow to
  come back. *Tremolo depth* (off by default, so saved songs and presets sound as before; in the
  strip above the keys) and *Tremolo rate* (1–10 Hz, in Controls) are plugin parameters too, with
  a new *Stereo tremolo* preset and a demo, slow then fast.
- **Quality:** Medium strikes fewer partials (none above 6 kHz but the first eight, none past the
  80th), lets fading ones go sooner, caps the oscillators at 2400 (the page's own adaptive budget
  still works under it) and keeps three partials on each sympathetic string; Low stops at
  4.5 kHz, caps at 1400 and turns the sympathetic strings off. About 55 % and 27 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Tonewheel Organ 0.9.0
- **Above the keys, only controls for playing:** the drawbars and switches, tube drive and volume.
  Room is in the Controls panel; the plugin window's row follows.
- **An MPE controller's member channels no longer bend the whole organ**: one generator shaft
  turns every wheel, so its notes cannot bend alone.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.
- The tuning moves each tonewheel, on top of the gear ratios (or exact equal temperament, or
  ideal harmonics) and the mains frequency.

### Tine Piano 0.9.0
- **Above the keys, only controls for playing:** keyboard velocity, stereo vibrato depth and rate,
  and volume. Amp drive, speaker top end and room are in the Controls panel; the plugin window's
  row follows.
- **Per-note bend, ±4 octaves:** a key's tuning spring slides alone, as the wheel slides them all.
- **The page passes the pitch wheel on**, which it used to drop.
- **Quality:** a mode 60 dB under its voice's strongest stops being worked out, a voice ends 60 dB
  under its loudest, and 16 voices (Medium) or 10 (Low) sound at once (40 at High); at Low the
  keys below C6 run at the output rate. About 65 % and 38 % of High's work, and far less with
  long pedalled notes.
- Its output stage works out the drive and decimation once instead of twice when the vibrato is
  off: the same samples, a little cheaper.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Reed Piano 0.8.0
- **Above the keys, only controls for playing:** velocity, tremolo depth and rate, and volume.
  Preamp drive, output and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, ±4 octaves:** one reed stiffens or softens alone, as the wheel does them all.
- **Quality:** the reeds run at the output rate instead of twice it, without modes above 16 kHz,
  pruned as they decay (80 dB down at Medium, 60 at Low); 20 and 10 voices (32 at High). About
  40 % and 28 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Tangent Clavier 0.7.0
- **Above the keys, only controls for playing:** velocity, the pickup selector and tone tabs, the
  mute and volume. Room is in the Controls panel; the plugin window's row follows.
- **Per-note bend presses that key harder**, as the wheel presses them all: up only, as far as
  the wheel at full.
- **Quality:** at most 16 voices at Medium and 10 at Low (24 at High); a single note sounds the
  same at every quality.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Sticky-Pad Piano 0.8.0
- **Above the keys, only controls for playing:** velocity, tone, amp drive and volume. The
  amplifier and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, an octave either way:** one reed alone; further down it would swing into the
  pickup's pole piece.
- **Quality:** 16 voices at Medium and 10 at Low (40 at High), a reed rested 70 or 60 dB under its
  loudest, and at Low no reed modes above 12 kHz.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Viola Organista 0.8.0
- **Above the keys, only controls for playing:** wheel speed, bow position, key pressure, dampers
  lifted and volume. Key travel time and room are in the Controls panel; the plugin window's row
  follows.
- **Per-note bend, an octave either way:** one key's bridge slides alone, its string staying in
  Helmholtz motion.
- **Quality:** with the dampers lifted the sympathetic strings ring from C2 to B3 at Medium and
  not at all at Low (C2–C6 at High); the soundboard runs at half rate and released strings stop
  sooner. A held note bows as at High, in pitch and in kind.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Glass Armonica 0.8.0
- **Above the keys, only controls for playing:** finger pressure, treadle speed and volume. Skin
  moisture and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, ±4 octaves:** one bowl's glass stiffens or softens alone.
- **Quality:** three mode families a bowl at Medium and two at Low, 24 and 16 bowls at once (only
  released ones are let go, never a touched one), quiet bowls stopped sooner, and a leaner
  friction solver.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Pyrophone 0.8.0
- **Above the keys, only controls for playing:** flame power, velocity and volume. Key-up flame
  power, turbulence and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, ±4 octaves** (one tube's gas heats or cools alone) and **per-note slide: each
  tube's own flame power.**
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Singing Arc 0.6.0
- **Above the keys, only controls for playing:** arc current, electrode gap and volume. The
  column's time constant, the arcs, the coil and room are in the Controls panel; the plugin
  window's row follows.
- **Per-note bend, an octave either way:** one coil's iron core slides alone. With one arc it
  follows its newest key, as it plays.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Huygens Keyboard 0.8.0
- **Above the keys, only controls for playing:** pulse coupling, tone and volume. The tuning, its
  tonic, key attack and release, and room are in the Controls panel; the plugin window's row
  follows.
- **Per-note bend, ±4 octaves:** one lamp's timing resistor turns alone; the pitch servo holds a
  bent lamp at its bent pitch.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.
- The tuning moves each oscillator's design pitch, on top of the keyboard's own just tuning and
  mistuning, which stay as they were.

### Gong Keyboard 0.8.0
- **Above the keys, only controls for playing:** strike point, velocity and volume. Dome rise,
  asymmetry, head stiffness, strike angle, hand damping and room are in the Controls panel; the
  plugin window's row follows.
- **Per-note slide: where each key's mallet lands**, taken as it strikes.
- **Quality:** at most two gongs on the nonlinear coupling at Medium and one at Low (never more
  than *Nonlinear voices*), 12 and 8 gongs at once (16 at High), a gong let go 60 dB under the
  loudest, and at Low one gong at a time taking extra substeps. About 57 % and 36 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Black-Hole Keyboard 0.8.0
- **Spheroidal harmonics:** each quasinormal mode is now seen through its spin-weighted
  spheroidal harmonic ₋₂S_lm(ι; aω) instead of the spherical ₋₂Y_lm, so at high spin the modes
  mix in other l, as general relativity says. The harmonics come from the spectral method and
  match Leaver's separation constants to better than 10⁻¹². Near extremality, seen at 30°, the (2,2) mode is
  about a tenth louder, (3,3) a third and (4,4) a half; at the default spin, a few per cent.
- **Above the keys, only controls for playing:** spin, the inspiral, tone and volume. Mass ratio,
  inclination and room are in the Controls panel; the plugin window's row follows.
- **Per-note slide: each key's own black hole's spin**, taken at the strike.
- **Quality:** at most 24 ringdowns at Medium and 12 at Low (48 at High); a note alone sounds
  the same at every quality.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Quantum Keyboard 0.7.0
- **Above the keys, only controls for playing:** velocity, coherent restrike and volume. The
  potential, tempo, revival time, dephasing and room are in the Controls panel; the plugin
  window's row follows.
- **Per-note slide: each key's own well's dephasing.**
- **Quality:** a pair budget of 1500 at Medium and 800 at Low (3000 at High), 14 and 9 voices
  (24), and a new note's pairs 50 or 40 dB under its strongest left out. About 61 % and 35 % of
  High's work.
- **Coherent restrike (Ramsey fringes)**, off by default: a key struck again while its packet still
  rings sends a second, phase-locked pulse into the same atom instead of a fresh one, and the two
  pulses' amplitudes add. On a full revival the note follows Ramsey's formula,
  1 + ρ² + 2ρ cos(2πδT − φ) times a fresh note: four times as strong in phase, gone out of phase.
  On the square well's half revival the second pulse leaves every other level, which the box's
  dipole cannot join, so the note goes silent (a dark state). Elsewhere the pulses write fringes
  across the levels and the restrike changes the note's colour and its later revivals with the
  delay. Dephasing between the pulses washes the fringes out.
- Two knobs go with it: the pump's detuning δ from the central level's line (−4 to +4 Hz: the
  fringes as a function of the delay, one every 1/δ seconds) and the pulse pair's phase φ.
- A new preset, *Coherent restrike: Ramsey fringes*. Existing presets and saved settings sound as
  before.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Bubble Organ 0.7.0
- **Above the keys, only controls for playing:** bubbles per second, irregularity, velocity and
  volume. Nozzle depth, gas and room are in the Controls panel; the plugin window's row follows.
- **Per-note bend, ±2 octaves, from the next bubble on**, and **per-note slide: each nozzle's own
  bubble rate.**
- **Quality:** at most 80 bubbles ringing at Medium and 50 at Low (160 at High), each freed 70 or
  60 dB under its peak (80 at High).
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Spring Keyboard 0.5.0
- **Above the keys, only controls for playing:** velocity, hand on the spring and volume. Springs per key,
  the mounts' loss, mallet contact and room are in the Controls panel; the plugin window's row
  follows.
- **Per-note slide: a hand on each key's own springs.**
- **Quality:** a mode is let go 65 dB (Medium) or 60 dB (Low) under the voice's loudest (90 at
  High), and a strike doesn't start modes it would leave below that; 10 and 6 keys at once (16 at
  High). About 55 % and 36 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Star Keyboard 0.5.0
- **Above the keys, only controls for playing:** convective driving, flare kick and volume.
  Rotation period, inclination and room are in the Controls panel; the plugin window's row
  follows.
- **Per-note slide: each key's own star's spin.**
- **Quality:** Medium plays each star's strongest 60 % of modes and Low its strongest 40 %, as
  the observer hears them, raised to keep the note's level; 11 and 8 stars at once (14 at High).
  About 48 % and 25 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.
- **No error when the spectrogram is on as the page loads:** it could draw before the page had
  set up the star it labels its axis from.

### Wind Harp 0.6.0
- **Above the keys, only controls for playing:** wind speed, gustiness, velocity and volume. Room
  is in the Controls panel; the plugin window's row follows.
- **Per-note bend, an octave either way:** one key's strings tighten or slacken alone; a string
  bent out of its band moves to the harmonic the wake picks.
- **Quality:** 8 strings at Medium and 6 at Low ring once released (held and pedalled strings
  always sound), and released strings stop sooner. A held string sounds as at High.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.
- **The top strings stay stable and in tune in strong winds.** A wake shedding close to the sample
  rate (C7 at 12 m/s and 44.1 kHz) could blow up into silence; such a string now steps its wake
  two to eight times a sample, so it sheds at its true frequency (E7 at 8 m/s sounds about twice
  as loud as before). The reference wind sounds as before.

### Storage Ring 0.3.0
- **Above the keys, only controls for playing:** injection kick, chromaticity, velocity and volume.
  Synchrotron frequency, bunch length, pickup and room are in the Controls panel; the plugin
  window's row follows.
- **Per-note slide: each key's own ring's chromaticity.**
- **Quality:** past 24 (Medium) or 12 (Low) beams stored under the pedal, the oldest is scraped
  away; a single beam sounds the same at every quality.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### RF Cavity Bells 0.2.0
- **Above the keys, only controls for playing:** velocity, beam offset, beam current and volume.
  Bunch length, cell-to-cell coupling, input coupler, helium bath and room are in the Controls
  panel; the plugin window's row follows.
- **Per-note bend, ±4 octaves** (one cavity squeezed alone, its bunch train keeping step) and
  **per-note slide: each cavity's own beam offset.** A mode bent past the Nyquist frequency takes
  no kick.
- **Quality:** a bunch rings only the modes heard within 40 dB (Medium) or 30 dB (Low) of the
  cavity's loudest, modes and keys are let go sooner, and 16 or 8 keys sound at once (24 at
  High). About 51 % and 27 % of High's work.
- **Tuning:** a Tuning group under More controls, kept across presets: the pitch standard
  (A = 440 Hz as before, or 415, 392, 422.5, 430, 435, 442, 443, 466), the temperament on a root
  key, and a custom temperament from cents or a Scala file. Equal temperament at 440 Hz, the
  default, sounds as before.

### Collider Showers 0.1.0
- New instrument: a collider calorimeter's lead tungstate crystal for every key, A0–C8, rung by
  the particle shower it catches. The shower's energy heats the crystal at once, and the heat's
  thermal expansion rings it (the thermo-acoustic effect, as in the RAP experiment's bars rung by
  an electron beam): its stretching modes, a harmonic series flattened by the crystal's lateral
  inertia (Love's rod theory), by the overlap of the heat with each mode's strain, and its
  bending modes, inharmonic (a free–free beam), when the heat lies off the axis. The crystals are
  CMS's by default, 25.8 radiation lengths deep and 1.12 Molière radii wide, scaled so the first
  mode is the note. The tests check the profiles against the incomplete gamma function and the
  textbooks' containment, and the kicks against the wave and beam equations solved numerically.
- **The shower:** electrons follow PDG's gamma profile, peaking deeper by the logarithm of the
  energy, so low energies ring bright and TeV showers, peaking near the middle, ring the odd
  harmonics and hardly the even ones. Photons convert at a random depth first (9/7 X₀ on
  average); charged pions cross as a track to a random first interaction and split into photons
  and hadrons (Groom's electromagnetic fraction, Bock et al.'s profile, invisible energy), so no
  two notes are alike. Velocity is the energy: harder is louder and darker.
- **Sideways:** the shower's radial profile (Grindhammer & Peters, 90 % within a Molière radius)
  shares it with the crystals a semitone either side; the impact point (the mod wheel) bends the
  crystal and, on the crack, splits the shower between two keys. Narrow crystals spread it more.
- **Pile-up:** held keys keep catching soft photons from other collisions, at a rate key pressure
  raises: a crackle at the crystal's harmonics.
- A piezo on the side reads the strain (both kinds of mode; its position silences the modes with
  a node there) or an accelerometer on the back face the stretching modes alone. Dampers on
  release; the pedal keeps them off.
- Views: the row of crystals with the particle, its cascade, the heat it leaves and the crystals
  stretching and bending in slow motion; the shower's deposit along the crystal against the mean
  profile with each mode's strain shape and level; spectrum, spectrogram and a table of the
  modes. Eight demos. Plugins and WebAssembly from the start.
- **Above the keys, only controls for playing:** velocity, particle, energy, impact point and
  volume. Pile-up, crystal Q and room are in the Controls panel; the plugin window's row follows.
- **Quality:** 20 crystals ring at once at Medium and 12 at Low (32 at High); a single crystal
  sounds the same at every quality.

## 2026-10-19 — a new instrument: the celesta; the site's links to the changelog and docs show what is published; Gong twins; a kalimba; RF Cavity Bells; spectrogram labels on the right, where the sound comes in; a new instrument: the Steel Pan; sympathetic strings: undamped strings ring along; tension modulation: hard notes start sharp and glide down; licence notices in the downloads; the vibraphone's resonator fittings lose energy; a toggle for every view; your own presets, and links that share settings

### Forte 0.35.0
- **Links show the published files:** the changelog, the install guide, the licence, the credits
  and the links inside each instrument's How it works now open the files on `live`, the branch
  the site is published from, instead of `main`, where unreleased work lands first.
- **The spectrogram's frequency labels and the model's ticks are on the right too**, beside "now", where the newest sound comes in, as well as on the left. A canvas narrower than 240 px keeps only the left ones.
- **The plugin downloads carry the licences:** every archive now holds Forte's `LICENSE.txt` and
  `THIRD-PARTY-NOTICES.md`, the notices of the open-source code compiled into the plugins and the
  site's WebAssembly (Eigen, fdlibm, CLAP, clap-wrapper, the VST 3 and Audio Unit SDKs, RtAudio,
  RtMidi, CHOC, Microsoft's WebView2 loader on Windows), as their licences ask. The credits and
  the README link to it.
- **Every view has a toggle:** a row above the views on every instrument page turns each one on
  or off, in place of the main views and the tabs underneath them. The views that are on share
  the space in rows (side by side on a wide screen, stacked on a tall one); the main ones are on
  at first, and each page remembers which are on.
- **Perform shows the views you chose,** any number of them, without the toggles.
- **Your own presets:** the Presets menu on every page saves the page's settings under a name in
  your browser and lists them beside the factory presets. *Your presets and files…* plays, links,
  saves to a file and deletes them, and opens a preset file.
- **Share a link:** *Copy a link to these settings* makes a link that opens the page playing them
  (the parameters that differ from the defaults, in the link's `#`).
- **Presets in the plugins:** the window's Presets menu saves your own presets as files in a
  presets folder per instrument, lists them, and opens the folder. The files are the site's, so a
  preset moves between the site, the plugins and the Forte app.
- A preset names the parameters as the instrument's contract does, with a format version, so
  what you save keeps working as Forte changes.
- The plugins' preset tests pass on Windows: they open a preset whose name is not plain ASCII
  (¼-comma meantone, an em dash) by its UTF-8 path, as the plugin saves it, and the site's
  preset files they compare against keep `\n` line endings in a Windows checkout.

### Ribbon Piano 0.8.0
- **Sympathetic resonance:** every key whose damper is up (the pedal down, the key held, the
  undamped treble) rings along through the bridge with whatever sounds, and gives back what it
  takes. Each key is its unison's lowest 16 partials below 4 kHz, driven by every other string's
  bridge velocity and never by its own voice. Hold C4 and strike C3: C4 rings along about a
  thousand times as strongly as C♯4 would, about 30 dB under the attack. With the pedal down it
  costs about one and a half times what four sustained notes cost; with it up, almost nothing.
- New slider *Sympathetic resonance* under *Damping & bridge*, 25 % by default (parameter
  `sympathy`): the share of the bridge's motion one string feels from another. 0 turns it off.
- The page hands every key's strings to the engine in the background, so they are ready before
  the pedal goes down.
- **Tension modulation (Kirchhoff–Carrier):** a hard blow stretches the string, so its tension
  and every partial's pitch rise, then glide back as the note decays. Each unison string has its
  own tension, from both bending families (torsion neither stretches nor feels it); tapered
  members use their Ritz shapes. One C3 string at 5 m/s starts 5 ¢ sharp and is within 0.5 ¢
  after 1.8 s; a soft blow does not move. A voice costs about a third more while it glides and
  nothing more once the glide is under a hundredth of a cent.
- New checkbox *Tension modulation (pitch glide)* under *String*, on by default (parameter `kc`).

### Harpsichord 0.6.0
- **Sympathetic resonance:** while a key is held, its strings whose jacks have risen ring along
  with the strings that sound, whether their row plucks or not: on the lower manual with the 4′
  off, a held key's 4′ string still sounds an octave up. A key's two 8′ strings drive each other
  too, so a held note's fundamental decays a little faster (Weinreich's coupled unison).
- New slider *Sympathetic resonance* under *Strings and tuning*, 25 % by default (parameter
  `sympathy`).
- Fixed: once a bridge segment fell silent (the 4′'s, after its strings stopped), the soundboard's
  filters there decayed into subnormal numbers and the page's CPU climbed several times over.
- **Tension modulation (Kirchhoff–Carrier):** the pluck's 2–4 mm lift stretches the wire, so each
  note starts sharp and settles: c¹ about 5 ¢, c³ about 25 ¢ (short strings plucked near the nut
  stretch most), FF about 9 ¢ held through its long decay. Touch hardly changes it, as the
  plectrum lets go where it lets go. About 30 % more CPU while a string glides.
- New checkbox *Tension modulation (pitch glide)* under *Strings and tuning*, on by default
  (parameter `kc`).

### Vibraphone 0.6.0
- **The tube's fittings drain it:** the boundary layers on the motor's shaft and disc at the mouth
  (viscous) and on the bottom plug (thermal) add to the walls' loss, scaled from it per unit area:
  14 % more at F3 with the disc open, 91 % with it face-on, since the flow squeezing past a closing
  disc loses as 1/s². F3's tube goes from Q ≈ 95 to 88, and on the default gap's leaky side its bar
  rings a little longer (4.7 s against 4.1 s). The tremolo's pulse and pitch wobble move by under
  1 dB and 2 ¢.

### Celesta 0.1.0
- **The celesta (Mustel, Paris, 1886):** felt hammers strike plain steel bars, each resting on two
  blocks at its fundamental's nodes over a wooden box tuned to it. The bars are Timoshenko beams,
  solved exactly (shear and rotary inertia put the overtones a little below a thin bar's 2.76 and
  5.40), 2.5 mm thick at C4 and 2 mm at C8, cut to pitch (224 mm at C4, 50 mm at C8). Bar mode 1
  and the box's air trade energy through the gap between them; the felt hammer is a Hertz contact
  (F = Kδ^2.5), lighter and harder up the compass; a felt damper rests on every bar whose key is
  up, and the pedal lifts them all.
- The four-octave compass C4–C8 plays by default; *Full range* opens A0–C8. Mod wheel: the hammer
  felt. Knobs for the bar thickness, the steel's internal friction, the boxes (on or off, the gap,
  their tuning), the hammers (felt, mass, strike point, off the centre line, speed) and the dampers;
  ten presets, among them a keyboard glockenspiel.
- Its plugins (CLAP, VST3, AU, standalone, and in the Forte app), AU code `Cele`.

### Kalimba 0.1.0
- **A new instrument: the kalimba.** Every key is a spring-steel tine, clamped under a bar,
  resting on a bridge and free at the tip, over a wooden box with a sound hole. The tine is a
  clamped–supported–free beam (Chapman 2012): the part behind the bridge vibrates too, so its
  overtones sit 5.6 times the fundamental, not a cantilever's 6.27. The thumb pushes the tine
  down and lets go: where it pushes and how fast it lets go choose the modes. The box is the top's
  first mode and the air in the sound hole, coupled through the cavity (Christensen and Vistisen's
  two-oscillator model), with the top's higher modes above them. A finger over the hole (the mod
  wheel) makes the kalimba player's wah. Optional bottle caps on the top leave it when it
  accelerates down faster than gravity and rattle as they land, so loud notes buzz and soft ones
  don't.
- C4–E6, a 17-tine kalimba's span, with *Full range* opening A0–C8. Tines ring until they die
  away; untick *Let the tines ring* and releasing a key lays a finger on its tine. Presets include
  an mbira with bottle caps, a marimbula (bass box), and the tine clamped right at the bridge.
- Plugins (AU code `Kali`) and a place in the Forte app.

### Steel Pan 0.1.0
- **A new instrument after the Trinidad steelpan:** every key a note area of thin steel, its
  modes those of a plate, the lowest three hammered by the tuner to the fundamental, the octave and
  the twelfth (or double octave, or left untuned as sunk). Struck by a rubber-tipped stick whose
  contact shortens as a Hertz contact on harder strokes and higher notes.
- **The dome couples the note's modes** (a 1 : 2 : 3 internal resonance, after Monteil, Touzé,
  Thomas and Benacchio): a hard stroke pumps the octave and twelfth out of the fundamental, so the
  tone blooms and brightens; *Dome rise* sets it, and flat notes stay linear.
- **Neighbours ring along:** the steel between notes couples each note's tuned modes to its
  neighbours', which the fourths-and-fifths layout (Anthony Williams, 1953) puts on shared
  partials; a chromatic layout for comparison. The skirt decides how much of each partial
  radiates, from a tenor's 14 cm to a bass's whole drum.
- The steel band's A1–F♯6 by default, all 88 keys with *Full range*. Rolls on held notes from the
  mod wheel or aftertouch; a hand mutes a note on key-up unless *Let notes ring* or the sustain
  pedal. Views of the pan with every note glowing as it rings, the struck note's three tuned modes
  trading energy, the note area's mode shapes, the spectrum and spectrogram. Plugins (CLAP, VST3,
  AU, standalone) and a place in the Forte app.

### Electric Grand 0.7.0
- **Sympathetic resonance:** every key whose damper is up (the pedal down, the key held, the keys
  above E6) rings along through the bridge, heard by the piezo and the soundboard alike. On the
  iron frame it is faint, as on a real CP-70; on the soundboard it is about 14 times stronger.
  Coincident partials ring along about 90 times as strongly as others. With the pedal down it
  costs about twice what four sustained notes cost.
- New slider *Sympathetic resonance* under *Action*, 25 % by default (parameter `sympathy`).
- **Tension modulation (Kirchhoff–Carrier):** the CP-70's short, stiff strings stretch a lot under
  a hard blow: at full velocity E1 starts 45 ¢ sharp and is 6 ¢ sharp after 1.8 s, C4 18 ¢. It
  grows with the square of the blow, so at velocity 0.6 E2 starts 3 ¢ sharp. Only the steel core
  stretches; the winding adds mass. About 40 % more CPU while a note glides.
- New checkbox *Tension modulation (pitch glide)* under *Strings*, on by default (parameter `kc`).

### Gong Keyboard 0.7.0
- Every asymmetric mode now has its twin (sin mθ beside cos mθ), so a gong has 77 modes instead of 41. A small mass asymmetry splits each pair, and a strike off its heavy axis rings both: the gong beats, its nodal lines wander, and a crash trades energy between the twins.
- New *Asymmetry ε* (0.5 % by default; 0 is a perfectly round gong) and *Strike angle* (20° from the heavy axis by default) parameters, and a preset *Perfectly round: the twins in tune, no shimmer*.
- *Coupling terms* now counts the round gong's terms, each with its twins', and defaults to 300 instead of 600, so the page uses about the CPU it did before.
- The gong view draws the twins and the heavy axis; the mode table lists each twin (primed).

### Wind Harp 0.5.1
- **The spectrogram is the shared one**: the same colours as the other instruments, with the string's modes and the shedding frequency as ticks on both sides.

### RF Cavity Bells 0.1.0
- New instrument: a superconducting accelerator cavity for every key, A0–C8, rung by the bunch
  that crosses it. Nine coupled pillbox cells (TESLA's cavity) make a passband of nine modes,
  ω = ω_c/√(1 + k cos φ) (Nagle, Knapp & Knapp 1967), whose accelerating π mode is the note; the
  higher-order modes (TM011, TM110, TM111, TM012, TM020, TM120) stand at the pillbox's
  Bessel-zero ratios, a bell's inharmonic partials. The tests check the Bessel zeros, the coupled
  cells' eigenproblem solved as a matrix, the transit-time integral and the stored energy
  integrated over the cell.
- **The bunch:** velocity is its charge; its speed against the cells' design speed keeps it in
  step with the π mode or rings the rest of the passband, which beats; its length weighs the
  modes by the Gaussian form factor; off the axis (the mod wheel) it rings the dipole modes.
- **Losses:** the input coupler on the first cell, HOM couplers at both ends notched at the
  accelerating passband (trapped modes ring on), and the niobium's BCS surface resistance at the
  helium bath's temperature, fitted to TESLA's 15 nΩ at 2 K and 800 nΩ at 4.2 K; above 9.25 K
  the cavity is a normal metal and only clicks. Letting go pushes the coupler in; the pedal keeps
  it back.
- **Beam loading:** held keys send a bunch train (key pressure adds current) that builds the field
  up to where the losses take what the beam gives; Lorentz-force detuning pulls hard strikes
  flat through the walls' mechanical mode; past the quench field the cavity goes normal, the
  field collapses, and it recovers. Pitch bend is the tuner (±2 semitones).
- Views: the cells in section with their field, the bunch, the Lorentz squeeze and a quench; the
  passband's dispersion curve with every mode's level; spectrum, spectrogram and a table of the
  strongest modes. Nine demos. Plugins and WebAssembly from the start.

## 2026-10-18 — every key of an 88-key keyboard; All Plugins says every instrument is there; the page check plays the front page's demos; the tonewheel organ's B-3 levels, filters, waveform and swell; the Storage Ring's difference pickup at a fuller level; a choice of rooms; the apps' windows stay quiet at keys that play nothing; a spectrum and a spectrogram on every instrument; the Forte app on its own, and app icons

### Forte 0.34.0
- **Every instrument plays the 88 keys of a piano keyboard, A0–C8,** unless its physics stops
  short (five do, and each one's notes say why). The keys past what an instrument used to play
  are made by carrying its own design on, and the keys it played before sound as they did.
- **Full range:** an instrument with a historical compass (the harpsichord's five octaves, the
  Clavinet's sixty keys) plays it by default, and a Full range checkbox, on the page and as a
  plugin parameter, opens the rest. The page's keys, the computer keys, MIDI, the plugins and
  the plugin window all follow it.
- New instruments start from the template with all 88 keys.
- **All Plugins says every instrument is there:** the front page's overlay no longer says more instruments will follow; it says all of them come as plugins and standalone apps, with the Forte app that plays them all, instead of listing each by name.
- `tools/check-pages.mjs` checks the front page's Listen buttons: one for each instrument with a
  demo, and two in turn switch to ■ Stop and play their own demo (each served demo plays as a
  short WAV, since Playwright's Chromium decodes no AAC).
- **Venue:** the room reverb can be one of five spaces, on the pages and in the plugins alike:
  Studio, Room (the original, still the default), Recital hall, Concert hall and Cathedral. The
  four new ones are built from their physics: a shoebox of a given size, walls that absorb each
  octave as their materials do and the air's absorption give each octave its reverberation time
  (Eyring); image sources give the early reflections and a decaying noise in octave bands the
  tail, heard by two microphones 60 cm apart. Each carries the original room's energy, so the Room
  amount means the same amount of reverb in every space. Choosing a new venue lets the old room
  ring out.
- Plugins build a venue chosen while playing on a worker thread; the cathedral's 6 s tail costs
  about 4.5 % of a core at 48 kHz.
- Picking from a dropdown or ticking a box under Controls no longer sends a stray note-off (an
  error in the console), and gives the keys their focus back.
- **No beep at an unassigned key:** in the plugins' and standalone apps' windows, a computer key
  that plays no note (A, F, Enter, a digit…) is now silent; on a Mac it used to sound the system's
  error beep. Tab, the arrows up and down, Page Up/Down, Home and End still do what they did, a
  menu still picks by letter, and ⌘ shortcuts still reach the app's menus.
- **`SpectrogramView`** (`shared/views.js`): a scrolling spectrogram of the live output, coloured from the page's accent, at a set number of seconds across whatever the frame rate. It follows a `SpectrumView` (its analyser, range and markers, drawn as ticks), or takes its own, and can be linear over a narrow band.
- The template has both views, so a new instrument starts with them.
- **The Forte app on its own:** each system's box under All Plugins has a **Forte app** link,
  `Forte-app-<system>`, with just the one app that plays every instrument, and its Makefile
  (`make install-app`). It is in the release beside the other archives.
- **Icons for the standalone apps:** on macOS and Windows the Forte app has the site's icon and
  each instrument's app the same drawing in its instrument's colour (`native/icons/`, drawn by
  `tools/make-icons.py`). Linux's apps are plain executables and have none.

### Ribbon Piano 0.7.0
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram**, its ticks the struck string's partials coloured by family.

### Harpsichord 0.5.0
- **Full range (A0–C8)** opens the keys past FF–f³: the same scale of strings carried on, iron
  at the same stress up to 4.5 cm at C8, brass a little thicker per key below FF.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram**, its ticks the comb's notches of each row that plucks: move a plucking point and the dark gaps move with it.

### Pipe Organ 0.6.0
- **Full range (A0–C8)** opens the keys past the C–f³ manual, A₂ to c⁵: the same scales and
  voicing carried on, down to a Principal pipe 5.7 m long that is slow to speak, as big pipes
  are, and up to c⁵. The Mixture breaks back twice more (at F♯6 and C7), the pipes from 6 kHz up
  run 4× oversampled, and the tuning table reaches the new pipes.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Free-Reed Organ 0.6.0
- **Full range (A0–C8)** opens the keys past C2–C7: every rank's reeds designed and voiced the
  same way, the 16′ down to 13.75 Hz and the 4′ up to 8.4 kHz (which, from A7 up, needs more
  wind than the default to speak promptly).
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A live spectrum and a spectrogram**, marked with the last key on every rank that speaks.

### Vibraphone 0.5.0
- **Full range (A0–C8)** opens the keys past F3–F6: bars cut from the end bars' blanks and
  tuned to 1 : 4 : 10 like the rest, 94 cm long at A0 and 7.5 cm at C8, each over its own tube.
- Bar modes at or above 0.45 × the sample rate are left out: the top bars' fifth bending mode
  (from C♯6 at 48 kHz) used to fold back as an alias.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Carillon 0.4.0
- **Full range (F2–C8)** opens the keys past the four-octave C3–C7: the bass rib cast larger
  down to F2 (a 19 t bell, about the largest ever hung in a carillon) and the treble rib
  smaller up to C8. Lower still, a bell would outweigh any ever cast.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Electric Grand 0.6.0
- **All 88 keys, A0–C8,** as on the CP-80 (it was E1–E7). Above E7 the strings shorten as 1/f
  at the same stress and the hammer felt hardens, so C8 sounds as loud as E7.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Tonewheel Organ 0.8.0
- **All 88 keys, A0–C8,** each on its own tonewheels (it was the 61-key manual, C2–C7, with the
  page folding other keys in by octaves and the plugins dropping them). Below C1 the 8′ folds
  up an octave, as the generator has no lower wheels.
- **Key scaling:** every key's nine contacts feed their busbars through the B-3's resistance
  wires (six gauges, 10.5–103.5 Ω, from a measured B-3), so the upper drawbars are loud in the bass
  and taper off by 10–20 dB in the treble while the 8′ stays even. The 16′ folds back in the
  bottom octave, as on a B-3.
- **Wheel levels and filters:** each wheel's output follows measured B-3 and C-3 levels (about
  18 dB from the bottom wheel to the top), and wheels 44–91 pass through their reactor or tuned
  filter, which strips their harmonics and most of the crosstalk. *Filter capacitor drift*
  detunes the filters as aged capacitors do.
- **A computed waveform:** the tooth and pickup give each wheel its 2nd and 3rd harmonics
  (*Tooth relief*), strongest on the coarse bass wheels. It replaces *Wheel harmonics*.
- **The swell pedal keeps the bass:** shut, it lets through a low-passed share of the signal, as the
  AO-28's vane does, so the treble falls by up to 40 dB and the bass by about 25.
- *Levels* (B-3 or Flat) turns the levels, filters and wiring off, for an even keyboard.
- The parameter `wheelHarm` is gone, so songs saved with earlier organ plugins lose that one
  value. The tests' saved 0.6.0 state is removed and the 0.7.0 one saved again with today's
  parameters, since neither loads in full any more.
- The views' table shows each tone's level through its wire.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram**, its ticks the last key's nine tones in drawbar colours: watch the Leslie's horn and drum change speed.

### Tine Piano 0.8.0
- **All 88 keys, A0–C8,** as on the 88-key Rhodes (it was E1–E7): tines solved to pitch, 19 cm
  at A0 and 1.6 cm at C8.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram**, its ticks the coupled modes coloured as in the spectrum.

### Reed Piano 0.7.0
- **Full range (A0–C8)** opens the keys past the 200A's A1–C7: the same reeds, the solder
  graded on past them and each cut to pitch.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Tangent Clavier 0.6.0
- **Full range (A0–C8)** opens the keys past F1–E6: the scale carried on down to A0, and above
  E6 the length halving each octave on a wire one size lighter, so the tangent still lifts the
  string off the anvil at C8.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Sticky-Pad Piano 0.7.0
- **Full range (A0–C8)** opens the keys past the Pianet's C2–C7: the same reeds, each cut to
  length for its pitch, 93 mm at A0 and 7.8 mm at C8.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Viola Organista 0.7.0
- **A0–D7** (it was C2–C6). Below C2 the strings are 2 m long, wound on C2's core; above C6
  they halve in length each octave at C6's stress and run 8× oversampled. Above D7 a string
  bowed at the voiced touch no longer settles into Helmholtz motion, so the keyboard stops there.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Glass Armonica 0.7.0
- **Full range (A0–C8)** opens the keys past F3–A6: Franklin's scale of bowls carried on, a
  15-inch bowl at A0 and a 1.7-inch one at C8.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Pyrophone 0.7.0
- **All 88 keys, A0–C8** (it was C3–C6). A tube's modes at or above 0.45 × the sample rate are
  left out, and the flame's delay line is long enough for the bass.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Singing Arc 0.5.0
- **All 88 keys, A0–C8** (it was C3–C6). Each key's capacitor is found to 0.1 ¢ and corrected
  for the integrator's frequency warping, which also tunes the old keys by under 0.3 ¢.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Huygens Keyboard 0.7.0
- **All 88 keys, A0–C8** (it was C2–C7).
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A live spectrum and a spectrogram**, marked with each held note as it plays and as it was designed: watch the lines move to just ratios as a chord locks.

### Gong Keyboard 0.6.0
- **All 88 keys, A0–C8** (it was C2–C6): a 1.16 m, 53 kg gong at A0, and at the top less
  oversampling, so a tiny gong keeps seven modes.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A live spectrum**, marked with the last gong's modes (gold: the strike tone), brighter where the mallet excites them. The spectrogram now uses Forte's shared one, with those modes as ticks.

### Black-Hole Keyboard 0.7.0
- **All 88 keys, A0–C8** (it was C2–C7): holes from 621 solar masses at A0 to 4 at C8.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** with a short window, its ticks the last note's quasinormal modes (beside the strain's spectrum, which was already there).

### Quantum Keyboard 0.6.0
- **All 88 keys, A0–C8** (it was C2–C7).
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Bubble Organ 0.6.0
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

### Spring Keyboard 0.4.0
- **A0–C7** (it was C2–C6). Above C7 the spring's dispersion corner leaves the audio band and
  only a few nearly harmonic modes are left, so there is no chirp: the keyboard stops there.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A live spectrum**, marked with the note and F_C. The spectrogram now uses Forte's shared one, with those two as ticks.

### Star Keyboard 0.4.0
- **All 88 keys, A0–C8** (it was C2–C7). The H–R view's axes follow the coolest and faintest
  stars.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the focus star's band, linear in frequency and labelled in μHz, its modes as ticks coloured by degree: the comb breathes as convection kicks each mode.

### Wind Harp 0.5.0
- **A0–E7** (it was G3–C7), ropes in the bass. Above E7 no string sheds vortices at its note in
  the reference wind, so the keyboard stops there.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A live spectrum**, marked with the string's modes and the frequency its wake sheds at in the wind now.

### Storage Ring 0.2.0
- **All 88 keys, A0–C8** (it was C2–C7).
- **The Difference pickup is as loud as the others:** it was about 19 dB quieter. It is now read in units of the injected oscillation, as a position monitor's gain is set to its beam, so every note starts at the same height whatever the kick and the beam size, and its loudest notes stay under the limiter.
- **Venue:** a choice of room under Output, kept across presets: Studio, Room (as before), Recital
  hall, Concert hall or Cathedral.
- **A spectrogram** of the live output, its ticks the spectrum's markers, with a caption on what to watch for.

## 2026-10-18 — the Mac apps pick their MIDI inputs; pitch bend on nine more instruments; releases reach main through a pull request

### Forte 0.33.0
- **The Mac standalone apps pick their MIDI inputs:** Audio/MIDI Settings lists every MIDI input
  with a tick box where it said "Coming Soon". All are ticked at first, as before; an unticked one
  is disconnected, and stays so the next time the app opens, while an input plugged in later is
  connected. It is a change to clap-wrapper kept in `native/cmake/patches/` and applied when the
  build fetches it. Windows already had a picker; Linux's apps still connect every input.
- A pull request that brings a release from `live` back into `main` passes the release-note check:
  only what it adds beyond `live` is checked (`tools/release.mjs --check-pr`).

### Pipe Organ 0.5.0
- **Pitch bend:** the organ's air warms or cools, so sound and the jets cross every pipe
  faster or slower, ±2 semitones.

### Free-Reed Organ 0.5.0
- **Pitch bend:** the wheel stiffens or softens every tongue, ±2 semitones.

### Tine Piano 0.7.0
- **Pitch bend:** the wheel slides every fork's tuning spring, so a ringing note follows it,
  ±2 semitones.

### Reed Piano 0.6.0
- **Pitch bend:** the wheel stiffens or softens every reed, so a sounding note follows it,
  ±2 semitones.

### Sticky-Pad Piano 0.6.0
- **Pitch bend:** the wheel stiffens or softens every reed, ringing or resting under its pad,
  ±2 semitones.

### Viola Organista 0.6.0
- **Pitch bend:** the wheel slides the strings' bridges, shortening or lengthening every
  sounding string. A bowed note follows ±2 semitones and stays in Helmholtz motion, and the
  twist's resonance moves with it.

### Glass Armonica 0.6.0
- **Pitch bend:** every bowl's modes move together, ±2 semitones. No real armonica can bend;
  this one behaves as if its glass grew stiffer or softer.

### Bubble Organ 0.5.0
- **Pitch bend:** the pump pushes on the air above the water until the pressure at the nozzles
  is ×r². New bubbles sound ±2 semitones off (Minnaert), and bubbles already rising are squeezed
  or swell with it.

### Wind Harp 0.4.0
- **Pitch bend:** the wheel tightens or slackens every string, ±2 semitones, while the wind
  stays the same. A string bent out of its lock-in band moves to the harmonic the wake picks,
  as a real one would. At the reference wind, C4 bent fully up falls to its 2nd harmonic.

## 2026-10-18 — every page checked in a browser on every pull request; one Forte app with every instrument; ready for 1.0: saved songs kept, and Windows downloads that install themselves; a velocity curve, sostenuto and soft pedals, and pitch bend on three more instruments

### Forte 0.32.0
- **`tools/check-pages.mjs` opens every page in headless Chromium** at the phone, tablet and desktop sizes, with the menus, Controls and views open and audio started, and fails on console errors, sideways scrolling, or perform controls, ⓘ buttons, "Default settings" or keys gone missing; `--base main` lists every count that differs from main. CI's new `pages` job runs it on every push and pull request.
- **The Forte app:** one standalone app with every instrument, picked from an Instrument menu at
  the top of its window; it reopens on the last one played. It comes in the plugin downloads with
  every instrument (`Forte-plugins-<system>` and `Forte-plugins-app-<system>`), beside the
  instruments' own apps, which are unchanged. New instruments join it as they are ported.
- **Saved songs are watched:** each instrument's parameters and presets, as songs saved with its
  plugins rely on them, are listed in `native/instruments/<slug>/<slug>-contract.json`. A pull
  request that removes, renames or rescales a parameter, or moves, renames or changes a preset, is
  warned about now and will need a major version from 1.0 on (`tools/contract.mjs`). Release notes
  take a `major` kind, which takes 0.x to 1.0.0.
- Every release keeps the state its plugins save (`native/tests/states/`), and the plugin tests
  load every one into today's plugins with its values.
- **The Windows downloads install themselves:** double-click `install.cmd` to put the VST3s and
  CLAPs where every DAW looks (Windows asks once for administrator rights) and the apps in your
  own Programs folder with Start menu shortcuts, and to clear the download mark SmartScreen warns
  about. `install.cmd verify`, `uninstall`, `check` and `unblock` work as the Makefile's do on
  macOS and Linux, one format at a time too.
- **A velocity curve for your keyboard:** next to Enable MIDI, a menu picks Soft, Normal or Hard
  touch for the velocities a MIDI keyboard sends. Soft makes a light touch louder, Hard asks for a
  firmer one. Every page remembers the choice. The plugins and the Forte app have it as a
  *Velocity curve* parameter (in its own MIDI group), saved with the song. The computer keys and
  the on-screen keys are not affected.
- **Sostenuto (CC66):** pressing the middle pedal holds the keys down at that moment until it is
  lifted, and keys played after it are not held, as on a grand piano. This works on every page
  and in every plugin.
- **Soft pedal (CC67):** keys struck while it is down play softer. On the Ribbon Piano, CC67 is
  still the una corda.
- Pitch bend's range is ±2 semitones on every instrument that bends (`kBendSemitones`).

### Ribbon Piano 0.6.0
- Velocity curve and sostenuto on the page's MIDI.

### Tonewheel Organ 0.7.0
- **Pitch bend:** the wheel moves the generator's supply frequency, as a variac on a real organ
  would. The whole organ, the vibrato scanner and the tonewheels bend together, ±2 semitones,
  while the motor runs.
- Velocity curve, sostenuto and soft pedal on the page's MIDI.

### Tine Piano 0.6.0
- Velocity curve, sostenuto and soft pedal on the page's MIDI.

### Pyrophone 0.6.0
- **Pitch bend:** the wheel turns the burner's gas up or down. The hotter gas carries sound
  faster, so every tube's note follows, ±2 semitones.

### Singing Arc 0.4.0
- **Pitch bend:** the wheel slides the tank coil's iron core, so the arc's note follows, ±2
  semitones. In the talking mode it bends the voice.

### Huygens Keyboard 0.6.0
- Sostenuto on the page's MIDI.

### Black-Hole Keyboard 0.6.0
- Velocity curve, sostenuto and soft pedal on the page's MIDI.

## 2026-10-18 — a live branch, and versions bumped only when it is released; the controls above the keys are back; the JavaScript engines are retired; storage ring

### Forte 0.31.0
- **Releases:** the site is published from a `live` branch, and `main` is where pull requests
  land. A pull request bumps no version: it adds a note to `changes/` (`changes/README.md`), and
  releasing `main` to `live` (`node tools/release.mjs`) gathers the notes into the changelog and
  bumps each version once. The `tests` workflow checks both rules on every pull request.
- **CI:** pull requests into `main` build and validate the plugins on Linux only, without packaging
  them; macOS, Windows, auval and the release archives run on a pull request into `live`, on
  `live` itself, or when started by hand. The plugin release follows a green `native` run on
  `live` instead of `main`.
- An instrument's version reaches its plugins from `<slug>-info.cmake` when they are built, not
  through `<slug>-params.h`, so the WebAssembly no longer carries it and a version bump leaves the
  committed `.wasm` files alone. Every `.wasm` is rebuilt once for this; the sound and the
  parameters are unchanged.
- **The strip of controls above the keys is back on every instrument page:** since the pages wait
  for their WebAssembly model before building their controls, the layout placed them before they
  existed, leaving every control in the sidebar and "More controls" alone above the keys (and the
  presets without "Default settings"). The layout now places controls whenever the page adds them.
- **The C++ plays everywhere:** every page runs its instrument's C++ engine, built as
  WebAssembly, and its views draw the C++ model. The header's **C++ | JS** switch is gone, and
  so are `?engine=js`, the worklet's fallback to JavaScript and the views' JavaScript models.
  A page now waits for its WebAssembly model before it draws.
- `shared/shell.js` takes the descriptor's `wasm` and no longer `engine`, `worklet` or
  `engineParams`; the worklet runs only WebAssembly, and parameters go to it whole
  (`{ type: 'params', P }`).
- The tests, `tools/headless.mjs` and the render tools play the C++ (`tools/engine.mjs` has no
  `FORTE_ENGINE` any more), and check it against independent physics written in the tests.
  `tools/render-reference.mjs` saves the C++'s sound when a change to it is meant.
- The template has no JavaScript engine or model: `tools/new-instrument.mjs` starts an
  instrument whose physics is C++ only, and says to build its WebAssembly first.

### Ribbon Piano 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and each note still brings the strings its key's WebAssembly model built on the page.

### Harpsichord 0.4.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the plectrum and string views draw the C++ model.
- The WebAssembly's slow-motion pluck takes the tests' plectrum friction and bridge scale and reports the string's modes, and it exports the board's admittance and bridge points, so the ideal-pluck, 192 kHz energy, frictionless-release and σ_b = Re Y checks run on the C++.

### Pipe Organ 0.4.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the jet, spectrum and pipe readouts use the C++ model.
- The WebAssembly exports the linear analysis (`linearRoot`, `loopGain`, `speakingWindow`), `chestPan`, the wind system and `modeFreq`, so the tests run them on the C++. `tools/pipes-tuning.mjs` measures the build and has a `--check` mode.

### Free-Reed Organ 0.4.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views use the C++ model.
- The WebAssembly exports the reed's steady state and linear root, the cassotto and the slot's gap, so the tests run them on the C++. `tools/harmonium-tuning.mjs` measures the build, writes the recut table (which takes effect once the WebAssembly is rebuilt) and has a `--check` mode.

### Vibraphone 0.4.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the page sends each note its bar from the WebAssembly model. `bar.js` keeps only what designs the bars' table.

### Carillon 0.3.0
- **The JavaScript engine is gone:** the C++ engine and model always play and draw. The bell FEM stays in JavaScript, where it designs the ribs and the table.

### Electric Grand 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views use the C++ model.
- The WebAssembly exports the board's modes, `sinFT` and a widened modal band (defaults unchanged), so the Rayleigh-integral board test and the residual-path test run on the C++.

### Tonewheel Organ 0.6.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the generator map, the key analysis and the Leslie view come from the C++ model.

### Tine Piano 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the tone-bar and pickup views draw from its model.
- The tests check the tine's participation Γ₁²/mt = 0.6131 on the C++ (`tines_gamma`).

### Reed Piano 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views draw the C++'s reeds, pickup and hammer.
- The tests check the hammer's energy conservation and the reed's independence of width on the C++ (`reeds_lossless_strike`, `reeds_fem`).

### Tangent Clavier 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views use the C++ model. A new test measures the tone tabs in the output against the analogue networks.

### Sticky-Pad Piano 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views use the C++ model.
- The tests check the unit reed (point tip mass, 30-mode static compliance), the pickups' closed forms, the plate rail's high-pass and the T's end stop on the C++, through new test-only exports; the unit reed can hold every mode of its mesh.

### Viola Organista 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views use the C++ model.
- The string-alone tests and `tools/bowed-tuning.mjs` bow the C++ string, exported alone (`bowed_string_*`), and the board's tests (Weyl count, Wallace radiation, the strings' load) run on the C++; `bowed-tuning.mjs --check` measures the build.

### Glass Armonica 0.5.0
- **The JavaScript engine is gone:** the C++ engine and model always play and draw. The tests check the C++'s bowls against Rayleigh's integrals and a closed-form radiation efficiency.

### Pyrophone 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the page hands it each tube's tuning from the C++ model.
- `pyrophone_root` can Taylor-expand the delay as Magri & Juniper do, so the tests hold their published eigenvalues to 5×10⁻⁵ on the C++.

### Singing Arc 0.3.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views and the capacitor bank come from the C++ model.
- `arc_linear` returns all four roots and `arc_steady` takes its starting kick, so the tests check every root against the state matrix and the bistable cycle from a 0.8 I kick.

### Huygens Keyboard 0.5.0
- **The JavaScript engine is gone:** the C++ engine and model play the page and its lock map.

### Gong Keyboard 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays and builds its own coupling tables; the page no longer builds or sends them.

### Black-Hole Keyboard 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, building each key's voice from the QNM table as the note starts; the views use the same C++ model. The Leaver solver stays in JavaScript, to make the table and check the C++.

### Quantum Keyboard 0.5.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the wavefunctions come from the C++ model.

### Bubble Organ 0.4.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the tank, the latest-bubble readout and the damping plot come from the C++ model.
- The glide is one C++ function (`glideRing`) that the engine and a test-only export share, and a liquid and gas of the test's own bring back the exact √p₀, Minnaert and √γ limits.

### Spring Keyboard 0.3.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the views come from the C++ model.
- The WebAssembly solves the rod at any shape and wavenumber (`springs_rod`), so the tests check the closed ring against Hoppe and Michell and the rigid-body motion at k = cos α/R.

### Star Keyboard 0.3.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the page builds each star with the C++ model.

### Wind Harp 0.3.0
- **The JavaScript engine is gone:** the C++ engine always plays, and the lock-in map and table come from the C++ model.
- The WebAssembly exports the single-mode harmonic balance and its locked state, so the test that the locked state solves its equations runs on the C++.

### Storage Ring 0.1.0
- New instrument: a particle accelerator's storage ring for every key, C2–C7, heard through a
  beam pickup. The bunch passes the pickup once a turn, so the revolution frequency is the
  note, and its Gaussian length sets the harmonics' roll-off, exp(−(2πnσ)²/2).
- **Betatron oscillation:** injection kicks the bunch off orbit, and the pickup hears its
  oscillation as sidebands at (n ± Q)·f_rev. It decoheres through the chromaticity and recoheres
  every synchrotron period, exp(−2(Q′σδ/Qs)² sin²(πQsN)), and through the octupoles' amplitude
  detuning, which never comes back (Meller, Chao, Peterson, Peggs & Furman 1987); the tests
  check both formulas against particles tracked turn by turn.
- **RF:** an injection phase error is a vibrato at the synchrotron frequency; key pressure
  raises the RF voltage (fs ∝ √V, the bunch shortens as V^(−¼)); radiation damps it all.
- Two buttons on the two channels, one button, or their difference; the mod wheel turns up the
  chromaticity; the pedal keeps released beams stored. Views: the bunch in phase space and the
  pickup's reading turn by turn. Plugins and WebAssembly from the start.

## 2026-10-18 — MIDI that turns itself on says so

### Forte 0.30.1
- **MIDI turned on again by itself shows its status.** A page turns MIDI on with no click when
  the site had it on before and the browser still grants it, and hides "Enable MIDI"; the status
  pill stayed hidden too, since it waited for a click on the button, so the button flashed and
  vanished with nothing in its place. The pill now shows as soon as MIDI reports anything
  ("MIDI: <device>", "MIDI: no devices", "MIDI: permission denied"), however it was turned on.
- **A MIDI key before the first click asks for one.** A key on a MIDI keyboard is not a user
  gesture, so until the page has had a click or a key press the browser won't let it start the
  sound. Such notes are now dropped with a toast saying to click the page once, instead of
  starting the audio in a state that only a reload could undo.

## 2026-10-18 — the black hole's spin reads as itself in the plugins

### Forte 0.30.0
- A plugin parameter's text can be scale·10^(−v) + offset, and an exponent can be written with
  superscripts, ×10⁻⁴, as the pages write it (`forte::FormatSegment`'s `pow10neg` and
  `superscript`, which default to off, so other generated tables are unchanged). Such a text reads
  back as the value it shows. `tools/gen-native-params.mjs` finds them by sampling `fmt`, reading
  a superscript exponent as an exponent only where that matches every text the old reading did,
  and more.
- Every instrument's committed WebAssembly is rebuilt, because the shared text code changed;
  the sound and the parameters are unchanged.

### Black-Hole Keyboard 0.4.1
- **The plugins show the spin as the page does:** a = 0.690, a = 0.9900, and from a = 0.99 up
  a = 1 − 1.0×10⁻⁴, instead of the slider's raw position (0.509), and a typed spin reads back.

### Vibraphone 0.3.1
- **The plugins show the internal friction as the page does** (2.2×10⁻⁵, not 2.15e-5), except
  at the very top of each decade, where the page writes 10.0×10⁻⁵ and the plugins 1.0×10⁻⁴.

## 2026-10-18 — download one plugin format at a time

### Forte 0.29.0
- **One format at a time**: in each instrument's Plugin dialog and the front page's All
  Plugins, each system's box reads `All | AU · VST3 · CLAP · app`: All downloads every format,
  and each format's link just that one (`Forte-<id>-<format>-<system>`, e.g. `Forte-gongs-au-macos.zip`,
  and `Forte-plugins-<format>-<system>` for every instrument). Each holds INSTALL.md and, on
  macOS and Linux, the Makefile, which works on whatever formats are in its folder.
- `tools/package-plugins.sh` packs them, the release checks they are all there, and the
  `native` workflow checks that a one-format archive holds only that format.

## 2026-10-17 — the tonewheel organ in C++ (step 4, last batch)

### Tonewheel Organ 0.5.0
- **Ported to C++** (`native/instruments/organ`): the tone generator and the engine (the motor,
  91 wheels, the key contacts with their seeded bounce, the busbars, percussion, the scanner's LC
  line, the tube drive and the Leslie), operation for operation, with V8's fdlibm.
  - **Plugins:** Tonewheel Organ as CLAP, VST3, AU v2 and a standalone app. The console is
    parameters of its own: nine drawbars, percussion on, soft, fast and third, vibrato and chorus,
    the Leslie bypassed, slow, fast or stopped, and the motor; the nine presets set all of it. The
    mod wheel puts the Leslie on fast, each press of a sustain pedal or the window's Space bar
    flips it, and CC11 is the expression pedal. The generator's tables are rebuilt in place
    without allocating. Ten keys with every drawbar, chorus, drive and the Leslie take 2.5 % of a
    core.
  - **WebAssembly:** 61 KB in `organ/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit.
  - **The page runs it**, falling back to the JavaScript (`?engine=js` forces it); the header has
    the C++ | JS switch, and the analysis table, generator map and Leslie view call its model.

### Forte 0.28.0
- A descriptor's `console` (state the page keeps beside its parameter groups) becomes plugin
  parameters, set by the presets and passed to a WebAssembly engine (`tools/gen-native-params.mjs`,
  `shared/wasm.js`, `tools/headless.mjs`).
- `controllers` can switch a choice between two values, by level (`values`) or flipped by each
  press (`toggle`); the plugin window's Space bar plays a CC64 toggle, and CC1 reaches
  `controllers` when an instrument has no mod-wheel parameter.
- `forte/fdlibm.h`: V8's `tanh`, `expm1` and `Math.hypot`.
- Every instrument's committed WebAssembly is rebuilt, because the shared controller table grew;
  the sound and the parameters are unchanged.

## 2026-10-17 — clear the quarantine where the plugins are

### Forte 0.27.0
- **`make unquarantine`** in the downloads' Makefile clears macOS's download quarantine on the
  plugins in the unpacked folder, where they are, so the standalone opens from there without
  being moved or installed. `make unquarantine-app` (or `-au`, `-vst3`, `-clap`) does one
  format, and naming a folder clears the copies there instead, e.g.
  `make unquarantine-app APP_DIR=/Applications`. On Linux there is nothing to clear and it says
  so. `make check` and `make verify` now point at it when they find a quarantined plugin.
- The `native` workflow quarantines the standalones, unpacked and installed, and checks that
  `make unquarantine-app` clears them; the site test covers the Linux path.

## 2026-10-17 — one plugin format at a time, and the standalone checked where it is

### Forte 0.25.0
- **One format at a time** in the downloads' Makefile: `make install-au`, `install-vst3`,
  `install-clap` and `install-app` (the standalone), and the same for `verify-` and
  `uninstall-`.
- **`make check`** checks the plugins in the unpacked folder without installing anything: the
  signature and the download quarantine on a Mac, the libraries they need on Linux, and
  clap-validator for the CLAPs when it is installed. `make check-app` checks just the
  standalone, which runs from the folder.
- The `native` workflow also runs `make check`, a format alone, and `make check-app` on a
  quarantined copy of the standalones (which it must refuse) on macOS and Linux; the site test
  covers them on a stand-in download. `install.sh` keeps to macOS's bash 3.2.

## 2026-10-17 — the table-driven instruments in C++ (step 4, fifth batch)

### Black-Hole Keyboard 0.4.0
- **Ported to C++** (`native/instruments/blackhole`): the quasinormal-mode bank with its cubic
  Hermite interpolation, the spherical harmonics, the merger's excitation, each key's voice, the
  inspiral's chirp and the strain curve, and the ringdown engine, operation for operation, with V8's
  fdlibm, `Math.log10` and `Math.hypot`. Leaver's table is converted number for number to
  `qnm-table.h` (`node tools/blackhole-native-table.mjs`, also written by `tools/qnm-table.mjs`),
  and a test keeps it fresh.
  - **Plugins:** Black-Hole Keyboard as CLAP, VST3, AU v2 and a standalone app: velocity^1.5 as on
    the page, the spin on the mod wheel, the ten presets. A key's voice is built from the table in
    microseconds as the note starts. Ten voices take about 1.5 % of a core.
  - **WebAssembly:** 159 KB in `blackhole/wasm/` (mostly the table). The test suite passes on it,
    and it plays what the JavaScript plays bit for bit, inspirals included.
  - **The page runs it**: the QNM plane, the strain plot and the mode table call the WebAssembly
    model and each note plays the voice they show, falling back to the JavaScript; the header has
    the C++ | JS switch.
- **Cheaper:** a mode that has died away goes to zero instead of decaying into denormals beside
  a long fundamental, which made the JavaScript engine four times costlier on near-extremal
  rings. The sound is unchanged.

### Quantum Keyboard 0.4.0
- **Ported to C++** (`native/instruments/quantum`): the five wells' spectra and matrix elements,
  the tempo lock, each key's wavepacket, the exact phasor sum with T₁, dephasing, the pump's ramp,
  voice stealing and the 3000-pair budget, and the views' eigenfunctions, operation for operation,
  with V8's fdlibm.
  - **Plugins:** Quantum Keyboard as CLAP, VST3, AU v2 and a standalone app: CC64 the damper, the
    mod wheel the dephasing rate, the nine presets. Each key's packet is built on a worker thread
    for the knobs as they are. Ten voices take about 4 % of a core (12 % with hydrogen at σ = 4 on
    the antenna).
  - **WebAssembly:** 76 KB in `quantum/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit.
  - **The page runs it**, and computes its packets and eigenfunctions with the WebAssembly model,
    falling back to the JavaScript.

### Star Keyboard 0.2.0
- **Ported to C++** (`native/instruments/stars`): the model (the scaling relations, the track, the
  asymptotic and mixed modes, the tuning of every key, the δ Scuti stars) and the engine (the
  stochastically driven modes, the flare, the Landau growth), operation for operation, with V8's
  fdlibm and the JavaScript's seeded generators, its warm-up included.
  - **Plugins:** Star Keyboard as CLAP, VST3, AU v2 and a standalone app: CC64 the sustain pedal,
    the mod wheel spins the stars up, aftertouch drives the convection harder, the eleven presets.
    Each key's star is built on a worker thread when the kind, mass or speed-up changes. Ten stars
    take about 12 % of a core.
  - **WebAssembly:** 86 KB in `stars/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit, its random convection and flares included.
  - **The page runs it**: it builds each key's star with the WebAssembly model and sends it with
    the note, and its views use that model, falling back to the JavaScript.

### Spring Keyboard 0.2.0
- **Ported to C++** (`native/instruments/springs`): the helical springs' rods (the same Jacobi
  rotations, and the same solver cache, so neighbouring keys share a solver as in the JavaScript),
  the tuning by ear, the dispersion and the engine, operation for operation, with V8's fdlibm.
  - **Plugins:** Spring Keyboard as CLAP, VST3, AU v2 and a standalone app: velocity, CC64 the
    damper pedal, the mod wheel the hand on the springs, the eleven presets. Each key's springs
    (about 3 ms) are built on a worker thread as soon as the geometry settles. Ten keys take about
    8–10 % of a core.
  - **WebAssembly:** 88 KB in `springs/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit.
  - **The page runs it**: it builds each key's springs with the WebAssembly model and sends them
    with the note, and the echo and dispersion views draw from the WebAssembly, falling back to the
    JavaScript.

### Forte 0.24.0
- **The plugins' tone low-pass** passes everything at or above Nyquist, as Web Audio's does,
  instead of going unstable (clap-validator's 8 kHz run gave NaN with the black hole's 14 kHz
  tone). Below Nyquist it computes what it did; no WebAssembly changed.
- **`forte/fdlibm.h`** gains V8's `tan`, `log1p`, `log2` and `log10` (the star keyboard's tuning).
- **Tools:** `tools/blackhole-native-table.mjs` (new) writes the QNM table's C++ copy.
- **`plugin.ready`** for the four, so they are on the front page's Plugins section and in the next
  release; the template's generated files and WebAssembly carry Forte 0.24.0.

## 2026-10-17 — the self-oscillators in C++ (step 4, fourth batch)

### Huygens Keyboard 0.4.0
- **Ported to C++** (`native/instruments/huygens`): the tuning and the theory of synchronisation
  (δ, the lock ratio), and the neon engine (the analytic firing times, the kick cascade, polyBLEP,
  the keyer, the coupling capacitor, rail sag, drift and the pitch-hold servo), operation for
  operation, with V8's fdlibm and its `Math.log2`.
  - **Plugins:** Huygens Keyboard as CLAP, VST3, AU v2 and a standalone app: CC64 holds the keys,
    the mod wheel the pulse coupling, the ten presets. The engine retunes held keys itself when the
    tuning changes. Ten coupled keys take about 2 % of a core.
  - **WebAssembly:** 35 KB in `huygens/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit.
  - **The page runs it**: its notes' tunings and the lock map (its worker included) come from the
    WebAssembly model, falling back to the JavaScript, and the header has the C++ | JS switch.
- **Repeatable:** each key's starting phase and the lamps' drift come from a seeded generator, not
  `Math.random()`, so renders and tests repeat exactly.

### Singing Arc 0.2.0
- **Ported to C++** (`native/instruments/arc`): Ayrton's curve and the Mayr column with its
  hot-carbon floor, the circuit's linear analysis, the steady note and each key's capacitor, the
  engine (Duddell's circuit at four times the sample rate, the contacts, the seeded flicker and
  hiss, the thermophone) and Simon's talking arc, operation for operation, with V8's fdlibm.
  - **Plugins:** Singing Arc as CLAP, VST3, AU v2 and a standalone app: CC64 latches the keys, the
    mod wheel raises the arc current, the eleven presets. Each key's capacitor is cut on a worker
    thread when a knob it depends on settles; until then a key plays its last one. Six singing
    lamps (the most there are) take about 20 % of a core.
  - **WebAssembly:** 73 KB in `arc/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit and cuts the same capacitors to the last bit.
  - **The page runs it**: it sends the capacitor bank it has cut with each note, so the audio
    thread never cuts one, and its views use the WebAssembly model, falling back to the JavaScript.

### Pyrophone 0.4.0
- **Ported to C++** (`native/instruments/pyrophone`): the Rijke tube (modes, losses, King's law,
  linear stability, Hopf points, harmonic balance, the branches and the tuning table) and the
  engine with its seeded turbulence, operation for operation, with V8's fdlibm and `Math.hypot`.
  - **Plugins:** Pyrophone as CLAP, VST3, AU v2 and a standalone app: velocity, CC64 holds the
    keys, the mod wheel the flame's power, aftertouch parts the flames, the eight presets. The
    tuning table (harmonic balance) is built on a worker thread; while a tube knob moves, the tubes
    are cut from the last one. Ten tubes take 2–3 % of a core.
  - **WebAssembly:** 78 KB in `pyrophone/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit, turbulence included.
  - **The page runs it**: it builds the tuning table with its WebAssembly model and sends it to the
    worklet, and the bifurcation diagram and orbits come from the same model, falling back to the
    JavaScript.

### Wind Harp 0.2.0
- **Ported to C++** (`native/instruments/windharp`): the model (the Strouhal–Reynolds fit and the
  onset, the strings and their courses, de Langre's linear analysis, the harmonic balance and the
  locked range) and the engine (the van der Pol wake stations, the strings' modes, the low strings
  at a half or a quarter of the rate, the seeded gusts and turbulence, the soundbox, the
  shutters), operation for operation, with V8's fdlibm.
  - **Plugins:** Wind Harp as CLAP, VST3, AU v2 and a standalone app: velocity sets the shutter's
    speed and release velocity how fast it shuts, CC64 keeps the shutters open, the mod wheel blows
    the wind up to 8 m/s, aftertouch (channel or per key) blows harder, the tuning as a dropdown,
    the seven presets. Ten keys (15 strings) take about 10 % of a core.
  - **WebAssembly:** 72 KB in `windharp/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays bit for bit, gusts included: blocks longer than 128 samples are played whole,
    as the JavaScript plays them, since the wind changes once a block.
  - **The page runs it**, and its lock-in map and string table come from the WebAssembly model,
    falling back to the JavaScript.

### Ribbon Piano 0.4.1
- Its "real-time budget" timing test is skipped on CI like every other suite's timing tests: the
  hyphen had kept it out of the skip, so it failed on loaded machines.

### Tonewheel Organ 0.4.4
- Its "real-time budget" timing test is skipped on CI, as the Ribbon Piano's is.

### Forte 0.23.0
- **No fused multiply-adds in the plugins** (`-ffp-contract=off` on `forte_core` and every
  instrument): on Apple silicon clang fused them, so the macOS plugins differed from the
  JavaScript in the last bit (the wind harp's native test caught it). The WebAssembly is unchanged.
- **Native parameters:** a default that sits off its parameter's step (the pyrophone's flame at ⅓
  on a 0.001 step) reads back as itself, so a saved state reloads exactly (clap-validator's state
  reproducibility test).
- **`plugin.ready`** for the four, so they are on the front page's Plugins section and in the next
  release, each with the plugin window (controls and keyboard) in its page's colour; the
  template's generated files and WebAssembly carry Forte 0.23.0.
## 2026-10-17 — make install and make verify in the plugin downloads

### Forte 0.22.0
- **A Makefile in each macOS and Linux download**, one instrument's or all of them:
  `make install` copies the plugins to the plugin folders (the standalones to `~/Applications`
  or `~/.local/bin`) and, on a Mac, clears the download quarantine and makes Logic, MainStage
  and GarageBand look again; `make verify` checks each one is installed, unquarantined and
  correctly signed, and loads (auval for the Audio Units, missing libraries on Linux,
  clap-validator for the CLAPs when it is installed); `make uninstall` removes them. The work
  is in `install.sh` next to it (`native/install.sh`, `native/install.mk`), so macOS's old make
  3.81 runs it, and it works without make. Nothing needs sudo.
- The `native` workflow runs `make install`, `make verify` and `make uninstall` on the
  all-instruments archive on macOS and Linux before keeping it, and a site test runs
  `install.sh` on a stand-in download. Windows has no make, so its archives keep INSTALL.md's
  steps.

## 2026-10-17 — 6 ms less between a key and its sound

### Forte 0.21.1
- **The pages' limiter no longer delays the sound:** Web Audio's DynamicsCompressorNode looks
  6 ms ahead, so every note on every page came out 6 ms late, whatever played it (computer
  keys, on-screen keys or MIDI). The pages now limit with `shared/limiter.js`, the plugins'
  limiter (`native/core/src/limiter.cpp`) in JavaScript, run as the `forte-limiter` processor
  in `shared/worklet.js`: the same curve and makeup gain, so levels below the threshold are
  unchanged, and no look-ahead, so a loud chord's first 2 ms may overshoot the threshold as in
  the plugins. A browser that can't make the processor falls back to the old node.
- **Output latency on the Audio on button:** its tooltip gives the browser's audio buffer plus
  the audio device's latency, as the browser reports them, to tell a slow setup (Bluetooth
  headphones, a large system buffer) from the page.
- **A Bluetooth warning:** when the browser reports 80 ms or more between the page and the
  speakers (Bluetooth headphones and speakers add 100–200 ms), a page says so once per visit
  and suggests wired ones. The front page's About Forte and the README's Playing section say
  the same.

### Huygens Keyboard 0.3.4
- Its worklet test picks the instrument's processor by name now that `shared/worklet.js`
  registers two.


## 2026-10-17 — a window for the plugins: controls and a keyboard

### Forte 0.21.0
- **The plugins have a window**: every format (CLAP, VST3, AU and the standalone app) shows the
  instrument's controls in their groups, the presets, the controls a player reaches for above
  the keys, and a keyboard to play with the mouse, a finger or the computer's keys (Z…/ and
  Q…], ◀ ▶ or ← → for the octave, Space for the pedal), as on the instrument's page and in its
  colour. Keys played by MIDI light up, and the host's automation moves the sliders. The
  standalone apps no longer need a MIDI keyboard. Moving a slider records automation in a DAW
  (gesture begin and end); double-clicking one sets its default.
- It is a web view (choc, ISC): WKWebView on macOS, WebView2 on Windows, WebKitGTK on Linux
  (the Linux plugins now need WebKitGTK 4.1, `native/INSTALL.md`). The page is
  `native/plugin/editor.html`, built into each plugin; `tests/plugin-tests.cpp` drives its calls.
- `<slug>-info.cmake` carries the page's colour (`FORTE_ACCENT`) for the window.
## 2026-10-17 — the front page's overlays, and each plugin in its own dialog

### Forte 0.20.0
- **Plugin and How it works are separate**: an instrument's ↓ Plugin button (and `…/#plugin`)
  opens a dialog of its own with the downloads, and How it works holds just the notes. On
  phones, where the ↓ Plugin button doesn't fit, a line at the top of How it works opens it.
- **The front page offers every instrument's plugins together only**: the per-instrument rows
  are gone (each instrument's download is on its page), and the downloads move from the bottom
  of the page into an **All Plugins** overlay (also at `#plugins`).
- **Credits is an overlay** on the front page too (also at `#credits`), rendering
  `docs/PRIOR_ART.md` as `credits/` does; `credits/` stays for links from elsewhere.
- **About Forte shows the app's icon**, and the cards' **Play** buttons light up, lift and nudge
  their arrow forward under the pointer.

## 2026-10-17 — the reeds and pickups in C++ (step 4, third batch)

### Tine Piano 0.4.0
- **Ported to C++** (`native/instruments/tines`): the finite-element tine with its tuning spring,
  the coupled tine, tone bar and block, the hammer tips and pickups, and the engine (the implicit
  hysteretic hammer, the nonlinear pickup, the harp's resonance, the stereo vibrato, the amp's
  drive, the half-band decimation, the speaker), operation for operation.
  - **Plugins:** Tine Piano as CLAP, VST3, AU v2 and a standalone app: velocity as the hammer's
    speed (0.25–5 m/s), CC64 the damper pedal, the ten presets, the room in the output chain. Each
    key's modes are built on a worker thread. Ten notes take about 13 % of a core.
  - **WebAssembly:** 118 KB in `tines/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays to within 4 × 10⁻⁶ of the peak: the tine's eigenproblem is badly
    conditioned, so Eigen and `linalg.js` round it differently.
  - **The page runs it**: it builds each key's modes with its WebAssembly model and sends them with
    the note, and the info panel, mode table, spectrum and slow motion call that model, all falling
    back to the JavaScript.

### Reed Piano 0.4.0
- **Ported to C++** (`native/instruments/reeds`): the reed's finite elements, tuning, losses and
  felt hammers, the slot's C(y) (`slot-table.h`, converted from `slot-table.js` by
  `node tools/reeds-native-table.mjs`), and the engine with its implicit felt contact, frame stop,
  gliding slot, comb node, photocell tremolo, preamp, decimator and speakers.
  - **Plugins:** Reed Piano as CLAP, VST3, AU v2 and a standalone app: velocity, CC64 the damper
    pedal, the nine presets. Every reed is built on a worker thread when Solder mass, Strike point
    or Hammer felt hardness settles. Ten voices take about 5 % of a core.
  - **WebAssembly:** 138 KB in `reeds/wasm/`. The test suite passes on it; on the same reed it
    plays what the JavaScript plays to float32 rounding (5 × 10⁻⁸ of the peak), with its own reeds
    to 5 × 10⁻⁶ (the eigensolver).
  - **The page runs it**: it builds each key's reed with the WebAssembly model and sends it with the
    note, and its views call that model, falling back to the JavaScript.

### Sticky-Pad Piano 0.4.0
- **Ported to C++** (`native/instruments/pianet`): the reeds, the pad's bond and its peel, and the
  pickups, with V8's fdlibm for their sines and exponentials.
  - **Plugins:** Sticky-Pad Piano as CLAP, VST3, AU v2 and a standalone app: velocity, CC64 the
    sustain pedal, the ten presets, the pickup and amplifier as dropdowns. Each key's reed is built
    on a worker thread for the tip mass and loss. Ten voices take about 1 % of a core.
  - **WebAssembly:** 116 KB in `pianet/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays to float32 rounding (within 6 × 10⁻⁸ of the peak).
  - **The page runs it**; its slow motion, mode table and release plot use the WebAssembly model,
    falling back to the JavaScript.
- **Fixed:** Panic, voice stealing past 40 voices and re-pressing a key after a new tip mass or
  loss made the engine throw (a retired voice's fade was read out of scope), and a retired voice
  that had gone to sleep never faded out.
- **Cheaper:** the free pad face no longer decays into denormals, which made every voice ten times
  as costly on the page.

### Free-Reed Organ 0.3.0
- **Ported to C++** (`native/instruments/harmonium`): the tip-weighted tongue, the slot's area, the
  voicer's design and the threshold analysis, the implicit reed step with 2× oversampling, the wind
  and the cassotto. `tuning-table.h` is the C++ copy of the tuning table
  (`node tools/harmonium-tuning.mjs --native`), and a test keeps it fresh.
  - **Plugins:** Free-Reed Organ as CLAP, VST3, AU v2 and a standalone app: velocity opens the
    pallet, CC64 holds the keys, the mod wheel raises the bellows' pressure (to 2500 Pa),
    aftertouch blows harder, the fifteen presets. Each key's reeds are designed on a worker thread
    when the voicing knobs change. Ten keys take about 7 % of a core, 20 % with the three-reed
    musette.
  - **WebAssembly:** 69 KB in `harmonium/wasm/`. The test suite passes on it, and it plays what
    the JavaScript plays to within 1.2 × 10⁻⁸ of the peak.
  - **The page runs it**, and its views use the WebAssembly model, falling back to the JavaScript.

### Pipe Organ 0.3.0
- **Ported to C++** (`native/instruments/pipes`): the pipes' scale, end corrections and losses, the
  voicing and the jet's linear analysis, and the engine (the jet's delay and low-pass, the
  labium, the pipes' modes, 2× oversampling, pallets, sliders, the wind and the tremulant, the
  same seeded turbulence). `tuning-table.h` is the C++ copy of the tuning table
  (`node tools/pipes-tuning.mjs --native`), and a test keeps it fresh.
  - **Plugins:** Pipe Organ as CLAP, VST3, AU v2 and a standalone app: velocity sets the pallet's
    speed (the chiff), CC64 holds the keys, the mod wheel raises the wind (to 3000 Pa), the
    seventeen presets. The worker voices every key ahead; the 40 voices and their delay lines are
    set aside in advance (about 7 MB an instance). Ten keys of three stops take about 15 % of a
    core.
  - **WebAssembly:** 71 KB in `pipes/wasm/`. The test suite passes on it, and it plays what the
    JavaScript plays to within 2 × 10⁻⁸ of the peak (most reference scripts bit for bit).
  - **The page runs it**: it voices each key's pipes with its WebAssembly model and sends them with
    the note, and its views call that model, falling back to the JavaScript.

### Viola Organista 0.4.1
- `bowed.wasm` rebuilt now that V8's fdlibm lives in `native/core`: it plays the same, sample for
  sample.

### Forte 0.19.0
- **V8's fdlibm moves to `native/core`** (`forte/fdlibm.h`), now that the Viola Organista and the
  Sticky-Pad Piano both use it.
- **Notes wait for the engine:** when a page has a C++ build, starting audio waits (up to a
  second) for the worklet to say which engine it runs, so the first note's page-built data is
  never sent to an engine that cannot read it.
- **Native tests as WebAssembly see `CI`** (`native/tests/node-env.js`), so they skip the CPU
  timing tests on GitHub as the Linux ones do.
- **Tools** write the new ports' C++ tables: `tools/reeds-native-table.mjs` (new),
  `tools/harmonium-tuning.mjs --native` and `tools/pipes-tuning.mjs --native`.
- **`plugin.ready`** for the five, so they are on the front page's Plugins section and in the
  next release; the template's generated files and WebAssembly carry Forte 0.19.0.

## 2026-10-17 — the presets above the keys

### Forte 0.18.0
- **The presets move above the keys:** into the keyboard bar, beside the range overview, on a
  tablet or a computer, and on a phone (where that bar is full) the first control in the strip
  above the keys. No more opening More controls to change preset. "Default settings" works as
  before, and no page's layout grows (phones scroll that strip as before).

## 2026-10-17 — each instrument's plugins on its page, released by themselves

### Forte 0.17.0
- **Each instrument's plugins alone**: a release now holds `Forte-<slug>-macos.zip`,
  `-windows.zip` and `-linux.tar.gz` for each instrument with plugins, next to every instrument
  together (`Forte-plugins-…`). `tools/package-plugins.sh` makes them all in the `native`
  workflow; `shared/plugins.js` names them for the pages.
- **On each instrument's page**: a ↓ Plugin button next to How it works opens the notes at the
  instrument's downloads (also at `…/#plugin`), and the front page's Plugins section lists each
  instrument with its macOS, Windows and Linux downloads under the downloads of all of them.
  The cards' *Plugin* links go to the instrument's downloads.
- **Releases publish themselves**: `release-plugins` runs after every green `native` run on
  main, and releases when an instrument's version or anything under `native/` changed since the
  latest release (its `manifest.txt`), so a newly ported instrument is downloadable once it is
  merged. The batch 1 instruments were missing from the downloads because a release had to be
  started by hand. Tags are `plugins-v<Forte version>`, then `-2`, `-3`… within one version.

## 2026-10-17 — the strings in C++ (step 4, second batch)

### Ribbon Piano 0.4.0
- **Ported to C++** (`native/instruments/piano`): the string model (closed form, and Rayleigh–Ritz
  for tapered members, on Eigen) and the modal engine with its felt hammers, shared bridge,
  dampers and una corda, operation for operation.
  - **Plugins:** Ribbon Piano as CLAP, VST3, AU v2 and a standalone app: velocity as the hammer's
    speed, CC64 the damper pedal, CC67 una corda, the thirteen presets, the soundboard and room in
    the output chain. Each key's modes are built on a worker thread. Ten notes take about 4 % of a
    core.
  - **WebAssembly:** 134 KB in `piano/wasm/`. The test suite and the reference pass on it, and it
    plays what the JavaScript plays to within 2 × 10⁻⁹ of the peak.
  - **The page runs it**: it builds each key's modes with its own WebAssembly model and sends them
    with the note, and the info panel, cross-section, partials and slow motion use that model, all
    falling back to the JavaScript (`?engine=js` forces it).

### Harpsichord 0.3.0
- **Ported to C++** (`native/instruments/harpsichord`): the strings (modal partials with implicit
  contacts for the plectra, the damper felt and the buff), the plectra (the cantilever, friction,
  the slip off the tip) and the soundboard, operation for operation.
  - **Plugins:** Harpsichord as CLAP, VST3, AU v2 and a standalone app: CC64 holds the keys down
    as Space does, a note-off's release velocity sets how fast the jacks fall, the thirteen
    presets. Each key's strings are built on a worker thread when a physics knob changes. Ten keys
    of 8′ 8′ 4′ take about 5 % of a core.
  - **WebAssembly:** 92 KB in `harpsichord/wasm/`. The 21-test suite passes on it, and it plays
    what the JavaScript plays to within 10⁻⁸ of the peak (most presets bit for bit).
  - **The page runs it**, and its views (the slow-motion pluck, the scale, the comb) call the
    WebAssembly model, falling back to the JavaScript.

### Electric Grand 0.4.0
- **Ported to C++** (`native/instruments/grand`): the stretch tuning, the soundboard's modes and
  residual path, each key's partials, the implicit bridge and the felt hammer, the piezo's RC and
  the preamp's EQ, operation for operation.
  - **Plugins:** Electric Grand as CLAP, VST3, AU v2 and a standalone app: velocity, CC64 the
    damper pedal, the ten presets, the scale, stringing and mount as dropdowns. Keys and the
    soundboard are built on a worker thread. Ten voices take about 5 % of a core.
  - **WebAssembly:** 103 KB in `grand/wasm/`. The 31-test suite passes on it, and it plays what the
    JavaScript plays to within 4 × 10⁻⁹ of the peak.
  - **The page runs it**; the slow motion and the mode table re-run the strike with the
    WebAssembly engine and model, falling back to the JavaScript.

### Tangent Clavier 0.4.0
- **Ported to C++** (`native/instruments/clavier`): the model (the scale and the wound strings'
  cores, the rubber tip and its wrap, the speaking and yarn modes, the pickups and the tone tabs,
  the released string's modes) and the engine (the tangent, the anvil and the felt solved together
  every sample, the tension following the stretch and the wrap, the amplifier).
  - **Plugins:** Tangent Clavier as CLAP, VST3, AU v2 and a standalone app: velocity as the
    tangent's speed, CC64 the mute bar, aftertouch and the pitch wheel pressing held keys harder,
    the nine presets. Ten bass voices take about 14 % of a core.
  - **WebAssembly:** 106 KB in `clavier/wasm/`. The 23-test suite passes on it, and it plays what
    the JavaScript plays to float32 rounding (10⁻⁷ of the peak).
  - **The page runs it**; its views, the slow motion included, draw from the WebAssembly model and
    engine, falling back to the JavaScript.

### Viola Organista 0.4.0
- **Ported to C++** (`native/instruments/bowed`): the strings' waveguides with their friction,
  rosin and torsion, the shared bridge, the soundboard and the treadle. `bowed-tuning.h` is the
  C++ copy of the tuning table (`node tools/bowed-tuning.mjs --native`), and a test keeps it fresh.
  - **Bit for bit:** the friction is chaotic, so the last bit matters: the port uses the same seeded
    grain noise and V8's own fdlibm (`fdlibm.cpp`, from V8's `ieee754.cc`, Sun's and V8's notices
    kept) for every sin, cos, exp, log and pow. The WebAssembly plays exactly what the JavaScript
    plays on every reference script.
  - **Plugins:** Viola Organista as CLAP, VST3, AU v2 and a standalone app: CC64 holds the keys,
    the mod wheel is the treadle (the swell), aftertouch presses harder, the nine presets. Ten voices take about
    6 % of a core, 18 % with the dampers lifted.
  - **WebAssembly** in `bowed/wasm/`; the 29-test suite passes on it. **The page runs it**, and
    the loop design, voicing and attack map use the same C++, falling back to the JavaScript.

### Forte 0.16.0
- **`forte/background.h`**: without threads (WebAssembly), per-key data an engine replaced is
  freed once no voice holds it, instead of kept until the engine goes (memory grew each time a
  physics knob moved). The vibraphone's and glass armonica's WebAssembly are rebuilt.
- **Native tests** run as WebAssembly with the 256 KB stack the instruments' modules have:
  Eigen keeps blocks of up to 128 KB on it.
- **The engine switch** (C++ | JS) on the Ribbon Piano's page too, which has its own page code:
  `shared/shell.js` exports `engineSwitch()`.
- **`plugin.ready`** for the five, so the front page's Plugins section lists them; the template's
  generated files and WebAssembly carry Forte 0.16.0.

## 2026-10-17 — an engine switch on the ported pages, the presets in Controls

### Forte 0.15.0
- **Engine switch:** every page with a C++ build (Bubble Organ, Vibraphone, Carillon, Glass
  Armonica, Gong Keyboard, and each port to come) has a **C++ | JS** switch in its header,
  beside Discover | Perform. Picking the other engine reloads the page with it, views included,
  and every page remembers the choice. If the C++ fails to load, the switch shows JS in amber.
  `?engine=js` or `?engine=wasm` in the address still overrides it. It is for the beta, and goes
  when the JavaScript engines do.
- **The presets move to the top of the Controls panel** (under More controls on a phone), with
  "Default settings" as before, to make room for it in the header.

## 2026-10-17 — modal bars, bells and plates in C++ (step 4, first batch)

### Vibraphone 0.3.0
- **Ported to C++** (`native/instruments/vibraphone`): the bar's finite elements (Timoshenko
  bending and torsion, the banded Sturm-bisection eigensolver, the undercut optimiser), the
  losses, tubes, discs and mallet, and the engine, operation for operation. `bar-table.h` is the
  C++ copy of the tuned bars (`node tools/vibraphone-bars.mjs --native`), and a test keeps it
  fresh.
  - **Plugins:** Vibraphone as CLAP, VST3, AU v2 and a standalone app: CC64 is the damper pedal,
    the mod wheel the motor's speed, the eleven presets on the Preset parameter. Each bar's modes
    are built on a worker thread for the undercut the knob is at; a note whose bar isn't ready
    waits a few milliseconds for it. Ten bars take about 2 % of a core.
  - **WebAssembly:** 85 KB in `vibraphone/wasm/`. The 24-test suite passes on it, and it plays
    what the JavaScript plays to within 10⁻⁷ of the peak.
  - **The page runs it** and its views call the WebAssembly model, both falling back to the
    JavaScript (`?engine=js` forces it). The page builds each bar with the WebAssembly model and
    sends it with the note, so the audio thread never solves a bar.

### Carillon 0.2.0
- **Ported to C++** (`native/instruments/carillon`): the model (ribs and bell sizes, bronze's and
  radiation's losses, doublets, the historic bell's seeded casting, the clapper's Hertz contact,
  air absorption, the strike-note estimator) and the engine (the clapper solved against every
  mode, doublet resonators, pruning, voice stealing, gliding knobs). The finite-element ribs and
  modes are converted number for number to `bell-table.h` (`tools/carillon-native-table.mjs`,
  which `tools/carillon-profile.mjs` now also runs); the finite elements only design the bells,
  so nothing solves an eigenproblem while they play.
  - **Plugins:** Carillon as CLAP, VST3, AU v2 and a standalone app: velocity is the baton
    stroke, CC64 the (dampless) pedal, the profile a dropdown, the ten presets on the Preset
    parameter. Ten bells ringing take about 4 % of a core.
  - **WebAssembly:** 175 KB in `carillon/wasm/` (the bell table is most of it). The 26-test
    suite passes on it, and it plays what the JavaScript plays to within 4 × 10⁻⁸ of the peak.
  - **The page runs it** and its views call the WebAssembly model, both falling back to the
    JavaScript. The ribs' outline, which only the drawing uses, stays JavaScript.

### Glass Armonica 0.4.0
- **Ported to C++** (`native/instruments/glass`): the model (Rayleigh's shell modes, Bryan's
  factor, water loading, radiation, the Stribeck friction, the speaking threshold and the
  regulation) and the engine (the turning spindle, the doublets with their implicit Coriolis
  step, the skin's stick–slip contact solved every sample, the two microphones).
  - **Plugins:** Glass Armonica as CLAP, VST3, AU v2 and a standalone app: CC64 holds the keys,
    the mod wheel the treadle's speed, aftertouch presses the finger harder, the nine presets on
    the Preset parameter. Each bowl's modes are rebuilt on a worker thread when the split, loss or
    water change. Ten bowls take about 5 % of a core.
  - **WebAssembly:** 47 KB in `glass/wasm/`. The 24-test suite passes on it, and it plays what
    the JavaScript plays to float32 rounding, the stick–slip included (the same seeded friction
    noise).
  - **The page runs it** and its views call the WebAssembly model, both falling back to the
    JavaScript.

### Gong Keyboard 0.4.0
- **Ported to C++** (`native/instruments/gongs`): the von Kármán shell model and its eigenmodes
  (Eigen), and the engine (the SAV integrator, projection, adaptive substeps, the passivity guard,
  the linear tail, the polyphase buses). `gong-modes.h` is generated from
  `gongs/data/gong-modes.js` (`tools/gongs-native-table.mjs`), and a test keeps it fresh.
  - **Plugins:** Gong Keyboard as CLAP, VST3, AU v2 and a standalone app: CC64 is the damper
    pedal, the mod wheel the strike point, the eight presets on the Preset parameter. The coupling
    tables are built on a worker thread when Dome rise, Coupling terms or Rim change; a note waits
    for its tables. Ten gongs take about 17 % of a core, 37 % when all ten crash.
  - **WebAssembly:** 304 KB in `gongs/wasm/`. The test suite passes on it. Wherever the plate
    doesn't crash it plays what the JavaScript plays to within 5 × 10⁻⁸ of the peak; hard strikes
    are chaotic (the JavaScript drifts as far from itself when the velocity changes by 10⁻¹²), so
    those reference scripts are compared within that spread.
  - **The page runs it** and its views call the WebAssembly model, both falling back to the
    JavaScript.

### Forte 0.14.0
- **Plugins' parameters read back as written:** a value already on its step stays as it is
  (`native/core/src/params.cpp`; the vibraphone's disc size of 0.7, step 0.01, read back as
  0.7000000000000001 and failed clap-validator's state reproducibility).
- **`tools/render-reference.mjs`**: an instrument's `reference` tolerance may be a function of
  the script (`toleranceFor`), for instruments that are chaotic in some scripts only (the gongs).
- **Tools** that write the C++ copies of generated data: `tools/vibraphone-bars.mjs --native`,
  `tools/carillon-native-table.mjs`, `tools/gongs-native-table.mjs`.
- **`plugin.ready`** for the vibraphone, carillon, glass armonica and gongs, so the front page's
  Plugins section lists them. The template's generated files and WebAssembly carry Forte 0.14.0.

## 2026-10-17 — the Windows plugin download, flattened

### Forte 0.13.1
- **`Forte-plugins-windows.zip` holds just the instrument's plugins**, like the other two: the
  `native` workflow's packaging now finds the bundles wherever the build put them. Visual
  Studio nests them (`CLAP/Release/`, `VST3/`, `Standalone-…/Release/`), so the first release
  (`plugins-v0.13.0`) had those folders in its Windows zip, with the template's plugins inside.

## 2026-10-17 — plugin downloads

### Forte 0.13.0
- **Plugins on the front page** (step 5 of docs/PLUGINS.md): a Plugins section, under the
  instruments whatever the tab (and at `#plugins`, from a button at the top and a *Plugin*
  link on each ported instrument's card), names the instruments that have plugins and links
  the macOS, Windows and Linux downloads of the latest GitHub Release, with how to install
  them (`native/INSTALL.md`, which also gives the `xattr` command the unnotarised Mac builds
  need).
- **`release-plugins` workflow**, started by hand from GitHub's Actions tab on main: it takes
  the archives that the `native` run of main's latest commit built and validated, and
  publishes them as a release tagged `plugins-v<Forte version>`, with notes from
  `tools/plugin-release.mjs` (the instruments and their versions, then the install steps) and
  their SHA-256 sums.
- **The `native` workflow packages each system's plugins** as `Forte-plugins-macos.zip`,
  `Forte-plugins-windows.zip` and `Forte-plugins-linux.tar.gz` (without the template, with
  `INSTALL.md`), kept 30 days as `release-<preset>` artifacts. Unlike the plain artifacts they
  keep the executable bits and the Mac bundles' ad-hoc signatures.
- **`plugin.ready`** in `shared/registry.js` marks an instrument whose port is built as plugins;
  `test/site-tests.mjs` checks it against `native/instruments/` and checks that the archive
  names agree across CI, the release and the page.

## 2026-10-17 — the Bubble Organ in C++, as plugins and on its page

### Bubble Organ 0.3.0
- **Ported to C++** (`native/instruments/bubbles`, step 3 of docs/PLUGINS.md): the model (heat
  flow, losses, the surface's image, rise and glide) and the engine (nozzles, seeded brooks, the
  bubble pool), operation for operation.
  - **Plugins:** Bubble Organ as CLAP, VST3, AU v2 and a standalone app: CC64 holds the keys,
    the mod wheel raises the rate, aftertouch releases more bubbles, the gas and the liquid are
    dropdowns, and the twelve presets are on the Preset parameter. Ten keys at 40 bubbles/s take
    about 5 % of a core.
  - **WebAssembly:** 51 KB, committed in `bubbles/wasm/`. The test suite passes on it
    (`FORTE_ENGINE=wasm`), and it plays what the JavaScript plays to within 10⁻¹⁰: the same
    seeded random numbers, so the same brooks.
  - **The page runs it**: its worklet plays the WebAssembly engine and its views call the
    WebAssembly model, both falling back to the JavaScript (`?engine=js` forces it). The tank
    and the latest bubble's waveform look the same with either (the tank now compares a
    bubble's depth with the knob's to a tolerance, since the WebAssembly's messages are float32).

### Forte 0.12.0
- **`shared/wasm.js`**: an instrument's `messages(m, engine)` may gather several of its C++
  engine's messages into one for its page (returning null until it has one).
- **`native/web/engine-api.cpp`**: `forte_engine(handle)`, so an instrument's own exports can
  reach its engine (the bubble organ's test hooks). The template's WebAssembly is rebuilt.
- **Plugins' parameter text reads back as it was written** (clap-validator's round trip failed
  on the bubble organ's rate: "10.0 /s" just below 10 read back as 10, "10 /s"):
  `tools/gen-native-params.mjs` finds where each text format ends by bisection, to the last
  double, rather than halfway between samples; `parseValue` first looks for the segment that
  writes the text exactly (suffix, decimals, a "+"), then for one whose edge it rounds to, then
  reads typed text as before. A new native test checks the round trip on either side of every
  boundary of every instrument's parameters.
- The native tests build `<slug>-tests.cpp` for each ported instrument; native/README says how
  to build where gitlab.com can't be reached.

## 2026-10-16 — the template in C++, as plugins and on its page

### Forte 0.11.0
- **The template is the first instrument with a native port** (step 3 of docs/PLUGINS.md): its
  model and engine in C++ (`native/instruments/template`), with tables generated from its
  descriptor and a reference rendered from its JavaScript.
  - **Plugins:** Template Bars as CLAP, VST3, AU v2 and a standalone app, built and validated in
    CI on macOS, Windows and Linux (the smoke-test plugin is retired). 10 voices take under
    1 % of a core at 48 kHz.
  - **WebAssembly:** 32 KB, committed in `docs/template/wasm/`. Its test suite passes on it
    (`FORTE_ENGINE=wasm`), and it plays what the JavaScript plays to float32 rounding.
  - **The page runs it**: its worklet plays the WebAssembly engine and its views call the
    WebAssembly model, both falling back to the JavaScript if they cannot load
    (`?engine=js` in the address forces the JavaScript). The CPU pill's tooltip says which.
- **`shared/wasm.js`**: an instrument's WebAssembly loaded in a page, an AudioWorklet or Node, as
  a class with the engine contract. `shared/worklet.js` runs it when a page sends one, and the
  shell sends it when the descriptor names one (`wasm`).
- **`tools/new-instrument.mjs` starts the native port too**: the C++ engine and model, the
  generated tables and reference, a VST3 class id and an AU code. docs/INSTRUMENT_GUIDE.md has a
  new section, "The native port".

## 2026-10-16 — the shared native core

### Forte 0.10.0
- **`native/core`: what the engines share, in C++** (step 2 of docs/PLUGINS.md), checked against
  the JavaScript it ports (`tools/gen-native-vectors.mjs` writes what the JavaScript computes;
  the native tests compare, natively and as WebAssembly):
  - `shared/dsp.js` operation for operation; `shared/impulses.js` from the same seeded random
    sequence, bit for bit; `shared/linalg.js` on Eigen; `shared/guard.js`.
  - The output chain of `shared/chain.js` (tone, soundboard or body, room, volume and trim)
    and a limiter with Web Audio's compressor curve and makeup gain. The convolutions have no
    latency and spread their work: about 3 % of a core for the room at 48 kHz.
  - Real-time plumbing: a lock-free queue for what an engine posts, flush-to-zero, and
    per-key data (a page's `noteData`) built on a worker thread and handed to the audio thread
    without locks, freed when no voice holds it.
- **The plugins play through the output chain**, take MIDI controllers mapped to parameters
  (the piano's soft pedal), and are tested as a host drives them: 44.1 to 192 kHz, blocks of
  1 to 4096 samples (the same sound), notes and the pedal, presets, the mod wheel, state.

## 2026-10-16 — instruments without their pages

### Forte 0.9.0
- **Every instrument has a headless descriptor** (step 1 of docs/PLUGINS.md):
  `<slug>/src/<slug>-instrument.js` holds its parameters and presets, keys, pedal, mod
  wheel and other controllers, MIDI velocity curve, engine, `engineParams`, `noteData` and
  output chain. Pages spread it into the shell; Node plays any instrument from it
  (`tools/headless.mjs`). The sound is unchanged: every demo renders byte for byte as before,
  and every instrument measures as loud as before.
- **One engine contract and one worklet for all.** The five older pages' engines (Ribbon
  Piano, Tonewheel Organ, Tine Piano, Huygens and Black-Hole Keyboards) now have the shared
  methods and run in `shared/worklet.js`; their own worklets are gone. Engines may add
  `stats()` to the CPU pill's message.
- **`shared/chain.js`**: the output chain after the engine (tone, body or soundboard, room,
  volume × trim, limiter), built from the descriptor's `chain`. The shell and the older pages
  use it, and `tools/loudness.mjs` measures every instrument through it.
- **Tools for the native ports:**
  - `tools/gen-native-params.mjs` writes an instrument's C++ parameter and preset tables from
    its descriptor. The JavaScript `fmt` of each parameter is turned into piecewise text
    formats that match the page's text over 95–100 % of nearly every parameter's travel (10
    of 440 fall back to a plain number); `native/core` formats them exactly as JavaScript does.
  - `tools/render-reference.mjs` plays fixed scripts (notes, velocities, chords, the pedal,
    the mod wheel, aftertouch, bend, each preset) and summarises them for a port to match.
  - `tools/engine.mjs`: the test suites get their engine through `loadEngine`, so
    `FORTE_ENGINE=wasm` will run them on an instrument's WebAssembly build.
  - `test/native-tests.mjs` checks every descriptor converts and the generated files are
    fresh; `test/site-tests.mjs` checks every instrument has a descriptor its page uses.

### Ribbon Piano 0.3.3
- A descriptor, `piano/src/piano-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- The engine is on the shared engine contract and runs in `shared/worklet.js`, and the page
  builds its output chain (soundboard, room, limiter) with `shared/chain.js`. The descriptor
  has the MIDI velocity curve and the soft pedal (CC67). A key still ringing and struck again
  after a change that leaves the strings alone (a preset that changes only the mix, say) is
  struck again rather than doubled.

### Harpsichord 0.2.1
- A descriptor, `harpsichord/src/harpsichord-instrument.js`, holds everything but the page
  (step 1 of docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every
  demo renders byte for byte as before.

### Pipe Organ 0.2.1
- A descriptor, `pipes/src/pipes-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Free-Reed Organ 0.2.1
- A descriptor, `harmonium/src/harmonium-instrument.js`, holds everything but the page (step 1
  of docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo
  renders byte for byte as before.

### Vibraphone 0.2.2
- A descriptor, `vibraphone/src/vibraphone-instrument.js`, holds everything but the page (step
  1 of docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo
  renders byte for byte as before.

### Carillon 0.1.1
- A descriptor, `carillon/src/carillon-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Electric Grand 0.3.1
- A descriptor, `grand/src/grand-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Tonewheel Organ 0.4.3
- A descriptor, `organ/src/organ-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- The engine is on the shared contract (`noteOn`, `noteOff`, `allNotesOff`) and runs in
  `shared/worklet.js`; it builds its tonewheel generator itself when the tuning, mains,
  harmonics, crosstalk or leakage change, rather than being sent one. The page builds its
  output chain with `shared/chain.js`. Choosing a preset no longer redraws the key contacts'
  random bounce.

### Tine Piano 0.3.3
- A descriptor, `tines/src/tines-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- The engine is on the shared contract and runs in `shared/worklet.js`; the page builds its
  output chain with `shared/chain.js`. The descriptor has the MIDI velocity curve. A key still
  ringing and struck again after a preset that leaves the tines alone is struck again rather
  than doubled.

### Reed Piano 0.3.1
- A descriptor, `reeds/src/reeds-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- Each reed's model is computed at the engine's own rate (it was fixed at 48 kHz; the same at
  every rate above 10 kHz). A key still ringing and struck again after a preset that leaves
  solder, strike and hardness alone is struck again rather than faded out and restarted.

### Tangent Clavier 0.3.1
- A descriptor, `clavier/src/clavier-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Sticky-Pad Piano 0.3.1
- A descriptor, `pianet/src/pianet-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Viola Organista 0.3.1
- A descriptor, `bowed/src/bowed-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Glass Armonica 0.3.2
- A descriptor, `glass/src/glass-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Pyrophone 0.3.2
- A descriptor, `pyrophone/src/pyrophone-instrument.js`, holds everything but the page (step 1
  of docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo
  renders byte for byte as before.

### Singing Arc 0.1.1
- A descriptor, `arc/src/arc-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- Fixed: opening the page in talk mode, or moving the current, gap, τ or re-strike there (the
  mod wheel moves the current), cut the capacitor bank with the talk circuit, and switching
  back to the arcs kept it: C4 played at 83 Hz. The bank is now always cut for the arcs.

### Huygens Keyboard 0.3.3
- A descriptor, `huygens/src/huygens-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- The engine is on the shared contract and runs in `shared/worklet.js` (retuning arrives as a
  message); the page builds its output chain (tone, body, room) with `shared/chain.js`.

### Gong Keyboard 0.3.1
- A descriptor, `gongs/src/gongs-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.
- The plate's coupling tables are part of the descriptor's engine parameters; the page still
  sends them only when they change.

### Black-Hole Keyboard 0.3.3
- A descriptor, `blackhole/src/blackhole-instrument.js`, holds everything but the page (step 1
  of docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo
  renders byte for byte as before.
- The engine is on the shared contract and runs in `shared/worklet.js`; the QNM table loads
  through the descriptor. The page builds its output chain with `shared/chain.js`; the
  descriptor has the MIDI velocity curve.

### Quantum Keyboard 0.3.1
- A descriptor, `quantum/src/quantum-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Bubble Organ 0.2.1
- A descriptor, `bubbles/src/bubbles-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Spring Keyboard 0.1.1
- A descriptor, `springs/src/springs-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Star Keyboard 0.1.1
- A descriptor, `stars/src/stars-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

### Wind Harp 0.1.2
- A descriptor, `windharp/src/windharp-instrument.js`, holds everything but the page (step 1 of
  docs/PLUGINS.md); the page and the tests use it. The sound is unchanged: every demo renders
  byte for byte as before.

## 2026-10-16 — the native setup

### Forte 0.8.0
- **`native/`: the instruments' physics will be C++, built as plugins and as WebAssembly**
  (docs/PLUGINS.md, step 0). There is no instrument in it yet: this sets up the build, the
  shared plugin and CI.
  - One CLAP plugin serves every instrument (`native/plugin`). clap-wrapper makes its VST3, AU v2
    and standalone app, on macOS, Windows and Linux. It takes notes and MIDI as the pages do
    (velocity, the pedal or Hold, the mod wheel, aftertouch, pitch bend), has the instrument's
    parameters and a Preset parameter for its presets, saves its state, and has no latency.
  - The plan's framework, iPlug2, has no Linux support; the CLAP SDK with clap-wrapper (MIT)
    replaces it, with the same formats.
  - Every dependency is pinned to a commit, Emscripten to a version (6.0.10).
  - A new workflow, `native`, builds the plugins on all three platforms, runs the unit tests,
    clap-validator, Steinberg's VST3 validator and `auval -strict`, and keeps the plugins for
    14 days. Until the template is ported, a CI-only smoke-test plugin goes through it.
- **Plugin identities.** Each instrument has a four-character Audio Unit code in the registry
  (`plugin.code`), and a VST3 class id in `native/ids.json`; `test/site-tests.mjs` checks both
  are unique. Neither may ever change.

## 2026-10-16 — controls you can read, and room on a sideways phone

### Forte 0.7.3
- **The controls above the keys say what they are.** The value took the
  line first, so most labels were cut to a few letters ("As…", "Clap…",
  "Dome ri…"): 44 of 161 on a desktop, 66 at 900 px, 70 on an iPad. Now
  the label comes first, without its explanation ("Dome rise (curvature)"
  shows as "Dome rise"; the whole name stays in the tooltip, the ⓘ and the
  control's accessible name). The value shows beside it when both fit,
  and always while the control moves (a drag, the arrows, the mod wheel, a
  preset) and for a moment after. The tooltip has both. Cut labels: 3 on
  a desktop, 4 at 900 px, 6 on an iPad, 2 on an upright phone (18 on a
  sideways one, whose tiles are narrower).
- **A sideways phone has room for the views.** The controls, the keyboard
  bar and the keys took 261 of 340 px, leaving the views a 24 px sliver,
  and on 11 pages not one control was wholly in sight. Now the controls
  share a row with the keyboard bar (whose overview shrinks to a
  thumbnail), show one row of whole tiles and scroll a row at a time, and
  the keys take at most 36 % of the height: 207 px, and the views get
  three times the room. On phones a scroll of the controls comes to rest
  on whole tiles.
- **A second finger works the controls.** While one finger held a key, a
  tap with another on a stop, Latch, ◀ ▶, − + or a tab did nothing (the
  browser sees a two-finger gesture and sends no click). Now it clicks.
- **Aftertouch by touch.** Leaning (sliding a held finger along the key)
  counted only toward you, so a loud strike near the front edge had
  nowhere to go, and on a black key the lean slid onto the next note as a
  glissando. Now a lean either way counts, a third of the key's length
  for full pressure, past a few pixels of wobble; it stays on its key, and
  only a slide across the keys is a glissando. The nine instruments with
  aftertouch say so under *Touch* in How it works.
- **No velocity slider on touch screens.** "Velocity (computer keys)" took
  the first place above the keys on 12 pages, and a touch sets velocity by
  where it strikes. It is left out on touch screens (↑ ↓ still set it).
- **Bigger keyboard-bar buttons on touch screens** (44 px: the pedal,
  Latch, ◀ ▶, − +), and the Tangent Clavier's pickup selector fits its
  tile on a phone.

### Forte 0.7.2
- **MIDI stays on from page to page.** Each instrument is its own page, so
  moving to another one meant clicking Enable MIDI again, and a keyboard
  played on the new page made no sound until then. Now, once MIDI has been
  turned on, every page turns it on by itself while the browser still
  grants it (`shared/midi.js`). Until it has been, no page asks.
- **No stuck notes from MIDI.** Each device's notes are tracked per
  channel. A note struck again before its note-off lets the old one go
  first, so one note-off always silences it (two note-ons and one note-off
  used to leave it sounding for good). A note-off for a note that isn't
  down on that channel is dropped, so two channels holding one key keep it
  sounding until both let go. A keyboard unplugged mid-phrase lets go of
  its notes and of its sustain pedal instead of leaving them on.
- **Panic lets go of the pedal and Latch too.** It silenced the notes but
  left sustain (or Latch) on, so the next notes rang on. The on-screen
  pedal and Latch now follow Space, a MIDI pedal and Panic, and Latch goes
  off whenever sustain does.
- **A mod wheel at rest leaves the instrument at its default.** The wheel
  rests at 0, which now gives the parameter's default exactly (not a value
  rounded to its step), with the maximum fully up.
- **The octave never moves a whole row of computer keys off the
  instrument.** `←` went one octave further than any key could sound,
  leaving the bottom row dead.

### Ribbon Piano 0.3.2
- MIDI through `shared/midi.js`: on again on the next page, notes tracked
  per channel and device. Panic lets go of the pedal.

### Tine Piano 0.3.2
- MIDI through `shared/midi.js`. Panic lets go of the pedal. `←` stops
  before the bottom row of computer keys falls off the instrument.

### Tonewheel Organ 0.4.2
- MIDI through `shared/midi.js`. `←` stops before the bottom row of
  computer keys falls below the manual. It used to fold up an octave there,
  so both rows played the same notes.

### Huygens Keyboard 0.3.2
- MIDI through `shared/midi.js`. Panic lets go of Hold. `←` stops before
  the bottom row of computer keys falls off the instrument.
- **The mod wheel at rest gives the default coupling (0.055).** It gave 0,
  so a nudge of the wheel and back turned the coupling off and the clocks
  stopped locking.

### Black-Hole Keyboard 0.3.2
- MIDI through `shared/midi.js`. `←` stops before the bottom row of
  computer keys falls off the instrument.
- **The mod wheel at rest gives the default spin (a = 0.69).** It gave
  a = 0, a non-spinning hole.

### Vibraphone 0.2.1
- **`Z` plays C4.** The bars start at F3, and the keys started at C3, so
  `Z` to `E` (five keys of the bottom row) made no sound.

## 2026-10-16 — keys for the keyboard, and hold to sound

### Forte 0.7.1
- **Keyboard-only players can set stops and switches.** Space was always
  the pedal, so a stop, view toggle or checkbox reached with Tab could not
  be ticked. Now a control reached with Tab keeps the keys it uses: Space
  ticks a checkbox or presses a button, and the arrows move a slider or step
  a list (`shared/focus.js`). It keeps the focus after a change, so the next
  Space or arrow works it again.
- **A control touched with the mouse or a finger hands the keys back.**
  After dragging a slider, the arrows moved that slider instead of the
  octave and velocity. After the presets menu was opened and dismissed, the
  next ↓ silently picked "Default settings" and threw away every change.
  Now the arrows go to the instrument, and Space stays the pedal.
- **`holdHint`** (shell config): for an instrument that speaks only while
  a key is held, a toast says so the first time a key is let go too soon.
  On a phone or tablet, which hide the hints behind ⌨, nothing said so before.

### Ribbon Piano 0.3.1
- The same key rules as the other pages (`shared/focus.js`).

### Tine Piano 0.3.1
- The same key rules as the other pages (`shared/focus.js`).

### Huygens Keyboard 0.3.1
- The same key rules as the other pages (`shared/focus.js`).

### Black-Hole Keyboard 0.3.1
- The same key rules as the other pages (`shared/focus.js`).

### Tonewheel Organ 0.4.1
- The same key rules. A drawbar or the swell pedal dragged with the mouse
  no longer takes the arrows; reached with Tab, it still moves with them.

### Glass Armonica 0.3.1
- A first very short press shows a hint: hold the key. A tap is 25–45 dB
  quieter than a held note, because the finger takes about half a second
  to set the glass singing.

### Wind Harp 0.1.1
- A first very short press shows a hint: hold the key. The wind takes up
  to a second, in the bass, to set a string singing, so a tap is close to
  silent.

### Pyrophone 0.3.1
- A first very short press shows a hint: hold the key. The flame takes a
  moment to set the tube singing; a tap on the lowest keys is about 20 dB
  quieter than a held note.

## 2026-10-15 — a compact page: controls, views and keys

### Forte 0.7.0
- **Controls and views apart.** The middle of every page is pictures only;
  every control sits at the edges. The main views (the ones Perform shows)
  are large, side by side or stacked; the others are tabs underneath, in
  a panel that folds away. Right above the keys are the controls you play
  with: the performance controls and any control surface a page marks
  `data-control` (the organ's drawbars and switches, which were a view),
  then **More controls**, which opens the rest (a column on wide screens,
  a panel over the views on narrow ones). A handle on the footer's edge
  folds the controls away.
- **The keys fill the width** at the key size you pick (− +), as in
  GarageBand: an octave or so on a phone, most of the range on a laptop.
  ◀ ▶ move an octave, and an overview of the whole range, with the keys on
  screen framed and the keys you hold lit, drags anywhere. This replaces
  the octave count and the separate key height. The keyboard's tools fit
  one row on a phone.
- **Fewer, merged buttons.** The instrument's name is now the menu of
  every instrument, with Forte's home page first (it was three things:
  the Forte link, Instruments ▾ and the title). Reset is "Default
  settings" in the presets menu. The Controls button became More
  controls, above the keys, and Views ▾ became the tabs. The footer's
  hints for the computer keyboard and MIDI, with their readouts, wait
  behind ⌨. The phone header is two rows.
- **Explanations behind ⓘ.** A view's caption opens from an ⓘ in its
  title; a parameter's hint in the Controls panel slides open from an ⓘ
  by its name.
- **More direct controls.** Above the keys, a dropdown with a few short
  choices is a row of buttons, one tap each (the harpsichord's manual,
  the vibraphone's motor, the bubble organ's gas, the clavier's pickups).
- Site test: a control surface is never marked as a Perform view. The
  guide and the README describe the new layout.

### Tonewheel Organ 0.4.0
- The console (drawbars, swell, percussion, vibrato and chorus, Leslie,
  generator motor) is a control surface above the keys, as on the real
  instrument, rather than a view. The tone generator and the Leslie are
  the main views; the output spectrum and "what a key really plays" are
  tabs.

## 2026-10-15 — views on tablets

### Forte 0.6.1
- Views no longer spill out of their cards on tablets and in narrow
  windows. Between 601 and 1050 px wide the views stack in one column
  inside a screen-high, scrolling panel, but the rows kept their
  wide-screen sizing and were squeezed to fit the screen: every page's
  230 px canvases overlapped the cards below them, at 900 px, at
  1024 × 768 and on an iPad in portrait. There, each row is now as tall as
  its content and the column scrolls.
- On every screen, a row of views directly in `#views` is never squeezed
  below its own content; its canvases still flex. This shows the
  Tonewheel Organ's whole console (the drawbars' footages, the swell and
  the vibrato and Leslie switches) and the Glass Armonica's mode table at
  1440 × 900, where they were cut off; their views now scroll a little.
- Phones and Perform are unchanged.

## 2026-10-15 — singing arc

### Singing Arc 0.1.0
- New instrument: William Duddell's singing arc (1900), C3–C6, played as he
  played it. Each key switches a capacitor across a fixed coil (20 mH) in
  parallel with a carbon arc that burns on 220 V DC through a rheostat and a
  0.5 H choke. Velocity does nothing: a key only closes a contact.
- **The arc:** Ayrton's falling characteristic for solid carbons,
  V = a + b·l + (c + d·l)/I (38.88 V, 2.074 V/mm, 11.66 W, 10.54 W/mm), is
  the static limit of a Mayr-type column whose heat loss is chosen to
  reproduce it, with a thermal time constant τ (5–300 µs, default 26 µs).
  Its small-signal impedance, derived analytically and checked against a
  numerical linearisation, has three regimes. It is negative at low
  frequency (−B/I², −4.8 Ω at 3 A), and inductive (0.40 mH: the hysteresis
  loop, and the note's flattening). It turns positive above
  ωτ = 2w√(K/R₀ − 1) (4.8 kHz): the arc's ceiling.
- **Linear analysis:** the whole circuit's quartic (musical mode, column,
  choke) gives each note's growth rate (110 /s at the defaults) and starting
  frequency (1.0–2.0 % below Kelvin's formula). The engine matches both
  within 0.11 % and 0.07 ¢, and matches the thresholds in coil resistance
  and in τ.
- **Large signal:** Ayrton's hyperbola alone is subcritical and puts the arc
  out. The white-hot carbons give the column a floor, set by a re-strike
  voltage (1.1–2.5 × the burning voltage), which holds the oscillation in
  the first kind. A high re-strike voltage gives the second kind, where the
  arc goes out and re-strikes every cycle. The arc is bistable between the
  threshold current (12 A) and the fold (about 17 A).
- **The keyboard:** each key's capacitor is cut so that its steady note is in
  tune (worst 0.08 ¢), by integrating the circuit to its cycle. A preset cuts
  them by Kelvin's formula instead: 1–5.7 % flat.
  - One arc: held keys put their capacitors in parallel and the pitch drops.
  - Several arcs: 2–6 lamps, a key each; a note can be stolen only after
    40 ms, and it fades first.
  - Contacts close in 0.5 ms. They open with a spark that fades the note in
    about 10 ms and goes out at a current zero.
- **Hiss** above a hissing current that grows with the gap (7 A at 3 mm),
  as conductance noise.
- **The sound:** the column is its own loudspeaker, radiating the
  thermophone's pressure (γ − 1)/(4π c² r)·dP/dt at a listening distance.
- **Simon's talking arc:** a synthesised singer at a microphone (a Rosenberg
  pulse, Peterson & Barney's formants), coupled into the arc through a
  transformer.
- Implicit integration (trapezoidal circuit, θ-method column, Newton) at 4×
  the sample rate: six singing arcs take about 19 % of one core.
- Views: the V–I plane with the operating point's loop drawn live, the arc's
  glow strobed into slow motion, Duddell's circuit, and a spectrum. Eight
  demos and 30 tests.

## 2026-10-15 — wind harp

### Wind Harp 0.1.0
- New instrument: the Aeolian harp made playable, G3–C7. Every key is a
  nylon string behind a shutter; pressing the key slides the shutter open
  (velocity sets how fast, 300 ms to 10 ms) and the wind sets it singing.
- **The wake:** van der Pol wake oscillators at stations along each string
  (Facchinetti, de Langre & Biolley 2004), driven by the string's local
  acceleration and loading it with their lift, with the published ε = 0.3,
  A = 12, C_L0 = 0.3 and γ = 0.8; shedding at St(Re)·U/D from Williamson &
  Brown's two-term fit, none below Re = 47 (a Landau-like onset), and Ω set
  so that a fixed cylinder's wake sheds exactly at f_s (κ = 0.99442).
- **The strings:** stiff, in modal form, one wake station per mode (8–16),
  cut so that at the reference wind of 4 m/s each sheds at its key's note
  and locks onto its 3rd harmonic (the sounding harmonic n₀ is a knob, 2–6):
  diameters 0.29–4.9 mm, lengths 30–100 cm, tensions 14–360 N, Re 77–1300.
  The treble keys have courses in unison, as fine top strings often are:
  one string to a key to B4, two from C5 to C7 (67 strings), tuned 1.2 ¢
  apart with gauges 0.5 % apart (seeded), each locking on its own, so a
  course shimmers. Every key sounds its note within 0.5 ¢.
- **The linear analysis:** de Langre's coupled-mode flutter gives each
  harmonic's lock-in band, |δ − 1| < √(AM) (about ±2.2 % in wind), and its
  growth rate; a harmonic balance of the distributed wake gives the locked
  swing and how far the lock holds beyond the band (the hysteresis). The
  engine matches both: growth within 2 % with the wake's own growth turned
  down, lock-in where the bands begin and end, the hysteresis folds within
  2 %, the locked swing within 1.5 %.
- **Wind:** a slider (and the mod wheel and aftertouch) from 1 to 8 m/s
  hops every sounding string up or down its own harmonic series; seeded
  gusts with a von Kármán-like spectrum make strings flicker between
  harmonics; the string's Q and a metal winding set the mass–damping, and
  with it the swing (which follows m*ζ alone) and the band (∝ 1/√m*).
- **Kircher's harp:** every string tuned to one note, only the gauge
  differing, so each key sounds the harmonic of the unison its gauge locks
  onto, and the wind makes chords of harmonics.
- **The sound:** the bridge force through a tapered, mass-like top with
  five broad box resonances and a first-order shelf for the top's radiation
  efficiency (rising 6 dB an octave from 500 Hz to 4 kHz), heard by two
  microphones, plus the wake's lift radiated as a dipole (the aeolian tone,
  34–42 dB under a locked key). With the courses and the tapered top this
  voices the compass evenly: a forte note peaks at 0.14–0.35 on every key.
- Low strings step at a half or a quarter of the sample rate (ωh ≤ 0.4),
  their force interpolated back: ten keys across the compass take about
  20 % of one core.
- Views: a lock-in map (the Strouhal frequency against the wind across the
  string's harmonics, with the linear bands, the hysteresis and the wind
  now), the string and its vortex street in slow motion, a spectrogram, and
  the last key's string. Six demos.
- Performance controls: wind speed, gustiness, velocity (shutter speed),
  room and volume. Perform shows the lock-in map and the vortex street.

## 2026-10-15 — star keyboard

### Star Keyboard 0.1.0
- New instrument: every key a star, C2–C7, sped up a fixed K = 510,800 times
  (μHz to Hz), chosen so that the Sun itself sounds on G6.
- **The keyboard is an evolutionary track** (0.9–1.8 M☉, 1 M☉ by default):
  dwarfs on the top keys, subgiants in the middle, red giants below (ν_max
  4123 μHz on C7 to 130 μHz on C2 at 1 M☉). The zero-age main sequence from
  Tout et al. (1996), a main sequence through the Sun, subgiants, and the
  red-giant branch on the Hayashi line; above the track's own start the path
  continues down the zero-age main sequence.
- **The modes:** Δν ∝ √(mean density) and ν_max ∝ g/√T_eff with Huber et
  al.'s solar values (135.1 and 3090 μHz); the asymptotic relation to second
  order with small separations and a curvature, under a Gaussian envelope of
  width 0.66 ν_max^0.88; visibilities 1 : 1.5 : 0.6 : 0.05 for l = 0–3;
  linewidths a power law in T_eff over a floor (1 μHz for the Sun, 0.13 μHz
  for red giants). Up to 340 m components per star.
- **Mixed modes** in subgiants and red giants from tan θ_p = q tan θ_g, every
  root found by bisection; each mode's core inertia ζ sets its period
  spacing, its share of the p mode's power (1 − ζ) and its linewidth.
- **Rotation** splits every multiplet by m(Ω/2π)(1 − C_nl), mixed modes by
  their core and envelope rates weighted by ζ; **inclination** shares each
  multiplet's power among its m components as E_lm(i) (Gizon & Solanki 2003).
- **The sound:** every mode an exact two-pole oscillator pushed once a block
  by Gaussian random forces while the key is down (convective driving), so
  each line is a Lorentzian of its own width with a set mean power; key-up
  stops the driving and every mode rings down at its linewidth; the pedal
  keeps the convection on; a flare at a random point on the star kicks every
  mode at key-down, coherently across orders, so its wave packet echoes
  every 1/Δν.
- **Tuning:** each key's star is the one on the track whose heard pitch, the
  power-weighted mean log frequency of its modes, lands on the note (within
  0.02 ¢ on every key; ν_max then sits 10–24 ¢ above it).
- **δ Scuti stars** as a second family: three radial modes at P₁/P₀ = 0.773
  and P₂/P₁ = 0.802 and a few nonradial ones, each growing by the Landau
  equation dA/dt = (γ − βA²)A to a steady amplitude, with compressed growth
  times.
- Views: the échelle diagram and the power spectrum of the focus star, its
  modes sized by their power now; the star, showing one mode's pattern
  turning at the set inclination; and a Hertzsprung–Russell diagram with
  the star on every key. Seven demos.
- Performance controls: rotation, inclination, convective driving, flare
  kick, room and volume. Perform shows the échelle diagram and the star.
  The mod wheel spins the stars up; aftertouch drives them harder.

## 2026-10-14 — spring keyboard

### Spring Keyboard 0.1.0
- New instrument: a keyboard of struck steel springs, C2–C6, each a helical
  spring with a magnetic bead at each end, as in a spring-reverb tank. A
  mallet taps one bead; the other bead is the pickup.
- **The waves:** Wittrick's helical rod (bending, twist, stretch and shear,
  with shear and rotary inertia) solved for every wavenumber as a 6 × 6
  symmetric eigenproblem, with exact group velocities. Checked against
  Hoppe's and Michell's ring modes, rigid-body motion and the slinky line
  (the open-coiled spring's compliance, both low-frequency speeds within
  10⁻⁵); the reduced thin-spring model agrees at small helix angle (low
  branch within 0.02 %, F_C within 0.3 %).
- **F_C and T_D:** the transition frequency where the slow branch ends
  (0.4 % above Parker & Bilbao's formula in the reduced model) and the echo time
  T_D = 2L/c₀; below F_C every echo is a rising chirp, above it a falling
  one, as the spring-reverb measurements describe.
- **Tuning:** every key is the C4 spring (5.4 mm coil, 0.45 mm wire, 3°,
  23.6 turns) scaled to its note, its lowest mode first put on the note,
  then the whole spring rescaled until a virtual-pitch estimate of what is
  heard (subharmonic summation, Hermes 1988, on the first 0.4 s after an mf
  strike) lands on it. That corrects a drift of −21 ¢ (C2) to −9 ¢ (C6): the
  lowest mode now sits 21 ¢ to 5 ¢ sharp. It is recomputed whenever the
  knobs that shape the sound change. F_C ≈ 16 f₀: 1.07 kHz on C2 to
  17.0 kHz on C6.
- **Sound:** modes at k = nπ/L on both acoustic sheets (101–243 per spring
  below 18 kHz), each weighted by how much it turns (or slides) the beads
  at both ends; damping from the mounts (a loss per reflection, so the band
  below F_C rings longest), the steel's loss factor, an oil bath, a hand on
  the coils (mod wheel) and a felt damper that falls on key-up (sustain
  holds it off; release velocity sets how fast).
- **Playable:** one to three springs a key cut a little apart, centred on
  the note (their echoes blur), coil radius, wire diameter and helix angle (F_C moves; the
  turning and stretching waves mix), beads driven in rotation or along the
  axis, bead inertia, mallet contact time, and a Slinky family whose F_C is
  below hearing, so every echo is a falling whistle.
- The page solves each key's springs and sends them with the note, so the
  audio thread never solves an eigenproblem.
- Views: the echoes of the last strike (a short-window spectrogram from the
  engine, with the model's arrival times), the dispersion and the round
  trip's group delay with T_D and F_C, the struck spring slowed down, and a
  live spectrogram. Seven demos.
- Performance controls: springs per key, mount loss, hand, mallet, room
  and volume. Perform shows the echoes and the spectrogram.

## 2026-10-14 — carillon

### Carillon 0.1.0
- New instrument, after the Low Countries carillon (Hemony): 49 bronze
  bells, C3–C7 at sounding pitch, each tuned by its nominal an octave
  above its key, in three registers with their own ribs, heavier towards
  the treble (wall thickness × 0.5, 0.72 and 1).
- **The bell:** axisymmetric solid finite elements (eight-node
  quadrilaterals on the rib's cross-section, one cos mθ / sin mθ family at a
  time, banded subspace iteration), checked against Hoppe's and Rayleigh's
  ring, Rayleigh's inextensional cylinder modes and the dense eigensolver,
  and converged under refinement. A thick ring shows how far thin-shell
  formulas go wrong.
- **The founder's tuning:** a Levenberg–Marquardt search moves each rib's
  thickness, radius and height at ten stations until hum, prime, tierce,
  quint and nominal sit at 0.5 : 1 : 1.2 : 1.5 : 2 (minor-third bells) or
  with the tierce at 1.25 (major-third bells, from a different starting rib,
  aiming more softly at the deciem, superquint and octave nominal too),
  moving the rib no further than it must.
  `tools/carillon-profile.mjs` writes the six ribs and their modes to
  `bell-table.js`.
- **Sound:** every mode below 8–12 × the prime as an exact two-pole
  recursion, a doublet for each m ≥ 1; damping from bronze's loss and
  multipole radiation (the hum rings longest); a radiation-weighted sum at
  the listener, with spreading and ISO 9613-1 air absorption over the
  distance from the tower.
- **Doublets:** an asymmetry ε cos 2mθ splits each pair by Δf/f = εκ/2
  (degenerate perturbation theory, κ from the FEM); the strike angle shares
  the strike between the pair as cos and sin mα, so bells warble unless
  struck on an axis.
- **The clapper:** Hertz contact solved implicitly every sample against
  every mode of the bell where it is; about 1 ms on C4; iron or a softer
  insert, its mass, the strike height and an even touch across the
  keyboard.
- **The strike note:** subharmonic summation finds it an octave below the
  nominal, live, on the partials as heard; given only the nominal,
  superquint and octave nominal it still finds it, where no partial lies.
  In the top bells it names the hum.
- **Historic bells:** untuned castings, each partial moved by the FEM's
  sensitivities to random wall errors, seeded per bell.
- Views: the bell's section and a partial's shape, from the side and from
  below, with its live level; the partial table; the strike note; the
  spectrum. Seven demos.
- Performance controls: bell profile, asymmetry, clapper face, strike
  angle, distance, room and volume. Perform shows the bell and its mode,
  and the spectrum.

## 2026-10-14 — front page by kind of instrument; Discover and Perform

### Forte 0.6.0
- **Front page:** choosing an instrument comes first. A short title with
  **About Forte** (a dialog with the introduction and the notes that were
  on the page), **Credits** and **GitHub**, then tabs for four kinds of
  instrument that stay at the top as the cards scroll: *Traditional*,
  *Electric*, *Experimental* (experiments from history) and *Phenomena*
  (instruments only physics can build), or *All*. Each tab has its own
  link (`#electric`). A whole card opens its instrument; the instruments
  in the workshop are listed by name under their kind.
- **Registry:** four sections (`traditional`, `electric`, `experimental`,
  `phenomena`) replace the two ("from history", "only physics can build"),
  with the ready instruments first in each. Every page's Instruments menu
  follows.
- **Performance controls:** each instrument's parameters marked
  `perform: true` sit in a strip above the keys, in both modes, so they
  never move; a checkbox there becomes a stop that lights up. In
  Discover, a control with a hint has an ⓘ button that opens the hint in
  a bubble above it (a tap, so it works on a tablet). The Controls panel
  keeps the rest.
- **Discover | Perform** on every instrument page. Discover is the page as
  it was. Perform shows only the one or two views each instrument marks
  `data-perform`, side by side (stacked on a tall screen) and filling it,
  with no text: no titles, readouts, captions, legends or tables, and no
  text drawn on their canvases (`fillText` is silenced there; a card with
  `data-keep-text` keeps its own). It hides How it works, starts with the
  Controls column closed, and offers **Full screen** for a projector. The
  mode is the same on every page; each page remembers its views and
  Controls in each mode.
- **Presets** and **Reset** move from the Controls panel to the header, so
  they are always in view.
- Header: once the audio is on, the CPU meter takes the place of "Start
  audio" (as it did on phones); the MIDI status shows once MIDI is asked
  for; the subtitle shows only on screens wider than 1700 px; the layout
  and audio buttons sit on the right on whichever row they land.
- The shell gives `perform: true` parameters `data-perform`; the template
  marks four, and two views. The guide and the README describe the modes.
- Site tests: four sections, ready instruments first; presets where the
  header can take them; the front page's tabs and About; 3–10 performance
  controls per instrument, volume among them; one or two views marked for
  Perform on every page.

### Ribbon Piano 0.3.0
- Performance controls: felt hardness, velocity, una corda, soundboard,
  room and volume.
- Perform shows the string in slow motion and its partials.

### Harpsichord 0.2.0
- Performance controls: the registration (manual, coupler, front and back
  8′, 4′, lute, buff), room and volume.
- Perform shows the pluck in slow motion and the comb and spectrum.

### Pipe Organ 0.2.0
- Performance controls: the stops (Principal 8′, Octave 4′, Gedackt 8′,
  Mixture III), tremulant, wind pressure, room and volume.
- Perform shows the jet in the mouth and the spectrum.

### Free-Reed Organ 0.2.0
- Performance controls: the stops (8′, musette, 16′, 4′, percussion),
  bellows pressure, expression stop, room and volume.
- Perform shows the reed in its slot and the flow loop.

### Vibraphone 0.2.0
- Performance controls: motor and shaft speed, mallet hardness, velocity,
  pedal lock, room and volume.
- Perform shows the bar and its modes, and the tube and disc.

### Electric Grand 0.3.0
- Performance controls: velocity, felt hardness, piezo ↔ microphone, the
  preamp's bass, middle and treble, room and volume.
- Perform shows the slow-motion hammer and string, and the spectrum.

### Tonewheel Organ 0.3.0
- Performance controls: tube drive, room and volume, under the console
  (drawbars, percussion, vibrato, Leslie and swell), which stays in view.
- Perform shows the console and the Leslie.

### Tine Piano 0.3.0
- Performance controls: velocity, the suitcase's vibrato depth and rate,
  amp drive, speaker top end, room and volume.
- Perform shows the tine in slow motion and the spectrum.

### Reed Piano 0.3.0
- Performance controls: velocity, preamp drive, tremolo depth and rate,
  output, room and volume.
- Perform shows the reed in slow motion and the spectrum.

### Tangent Clavier 0.3.0
- Performance controls: velocity, the pickup selector, the four tone tabs,
  the mute, room and volume.
- Perform shows the string in slow motion and the spectrum.

### Sticky-Pad Piano 0.3.0
- Performance controls: velocity, tone, amplifier and its drive, room and
  volume.
- Perform shows the pad and reed in slow motion, and the spectrum.

### Viola Organista 0.3.0
- Performance controls: wheel speed, bow position, key pressure and travel
  time, dampers lifted, room and volume.
- Perform shows the string on the wheel and its stick–slip velocity.

### Glass Armonica 0.3.0
- Performance controls: finger pressure, skin moisture, treadle speed,
  room and volume.
- Perform shows the bowl and the spectrum.

### Pyrophone 0.3.0
- Performance controls: flame power, velocity, key-up flame, flame
  turbulence, room and volume.
- Perform shows the tube and the phase portrait.

### Huygens Keyboard 0.3.0
- Performance controls: pulse coupling, tuning (and just tonic), key
  attack and release, tone, room and volume.
- Perform shows the lamp firings and the locking map.

### Gong Keyboard 0.3.0
- Performance controls: dome rise, mallet stiffness, strike point,
  velocity, hand damping, room and volume.
- Perform shows the gong and the spectrogram.

### Black-Hole Keyboard 0.3.0
- Performance controls: spin, mass ratio, inclination, the inspiral, tone,
  room and volume.
- Perform shows the black hole and its gravitational waves.

### Quantum Keyboard 0.3.0
- Performance controls: potential, tempo, revival time, dephasing,
  velocity, room and volume.
- Perform shows the quantum carpet and the wavepacket.

### Bubble Organ 0.2.0
- Performance controls: nozzle depth, gas, bubbles per second,
  irregularity, velocity, room and volume.
- Perform shows the tank and the latest bubble.

## 2026-10-14 — pipe organ

### Pipe Organ 0.1.0
- New instrument, after the Baroque pipe organ: one manual, C–f³ (54
  keys), with Principal 8′, Octave 4′, Gedackt 8′ (stopped) and a Mixture
  III of octaves and pure fifths that breaks back at each c. Six pipes a
  key on Töpfer's normal scale, each a tube in modal form (open 1 : 2 : 3,
  stopped 1 : 3 : 5) with Levine & Schwinger's open-end correction, a mouth
  correction from Rayleigh's conductivity of the mouth (1.58 D for a
  diapason mouth), and wall and radiation losses (Q₁ from 127 to 24).
- **The jet:** the jet-drive model of Verge et al. and Fabre & Hirschberg.
  The jet leaves the flue at √(2p/ρ), is bent by the flow through the
  mouth, carries the bend across the cut-up at 0.4 × its speed (through a
  low-pass), splits on the labium as a tanh, and drives the pipe with the
  rate of change of the flow it puts in, less the vortex shedding at the
  labium. A linear analysis gives every pipe's speaking window in
  U_j/(fW) and its growth, which the engine matches (10 %, 3 ¢).
- **Playing:** every key on every stop speaks its fundamental at the
  default 700 Pa (half level within 410 ms, the bass slowest), tuned to
  ±0.4 ¢ in the engine. Velocity sets how fast the pallet opens: a fast
  one brings the upper modes in first, the chiff. More wind (or a lower
  cut-up) overblows the pipes to the octave (open) or twelfth (stopped),
  and they come back only far lower, at a fixed U_j/(fW).
- **The wind:** a reservoir, a trunk with air mass and a chest that every
  pipe drains, from steady (a Schwimmer) to flexible: big chords sag the
  wind and a flexible one rings at 5.5 Hz. The pitch hardly follows (5 %
  less wind: 0.35–2.2 ¢, least for high-Q pipes). A tremulant valve.
  Stereo from the C and C♯ sides of the chest.
- Views: the jet in the mouth in slow motion, pressure against flow at the
  mouth, the chest's wind, and the spectrum with the pipe's modes. Seven
  demos.

## 2026-10-14 — free-reed organ

### Free-Reed Organ 0.1.0
- New instrument, after the harmonium and the accordion: 61 keys (C2–C7),
  each with a reed in five ranks: 8′, the musette's two 8′s tuned sharp and
  flat (±12 ¢ by default), 16′ and 4′, each opened by its stop.
- **The reed:** a brass cantilever with a tuning weight at its tip below
  G3, in two bending modes, swinging through a close-fitting slot. The
  open area follows the tongue's height along its edges: the clearance
  while it overlaps the slot, the perimeter times the distance clear of it
  outside.
- **The air:** a jet through the gap with its own air mass (unsteady
  Bernoulli), a small cell fed through a throat from the reservoir, and the
  volume the tongue sweeps. The reed is a blown-closed valve driven by the
  inertia of the air that feeds it. A linear analysis gives every reed's
  threshold (22 Pa at C1 to 258 Pa at C8) and its growth rate, which the
  engine matches.
- **Playing:** every key speaks at the default 800 Pa within 90–260 ms,
  sooner with more wind, with a fast key (the pallet opens in 3–30 ms) or
  with Martin's percussion. The pitch falls slightly as the wind rises
  (−6 ¢ from 800 to 2500 Pa). Reeds are tuned at the playing wind to ±3 ¢
  across the keyboard.
- **The wind:** feeders into a spring-loaded reservoir (a ten-key chord
  sags it 3 %), the expression stop that bypasses it, foot pumping, and the
  bellows pressure on the mod wheel and aftertouch. An accordion's
  cassotto can be put round the reeds: a Helmholtz chamber that softens
  the upper harmonics.
- Integrated per sample with an implicit (Newton, BDF2) step for the air,
  reeds above 440 Hz at twice the sample rate. Views: the reed in its slot
  in slow motion, flow against displacement, the musette's beats, and the
  wind. Eight demos.

## 2026-10-14 — harpsichord

### Harpsichord 0.1.0
- New instrument, after a Flemish Ruckers double as rebuilt in France with
  a five-octave compass (FF–f³, 61 keys): three choirs of strings (front
  8′, back 8′ and 4′), iron from B♭ up and brass below, on a Ruckers-like
  scale (c² = 355 mm, Pythagorean in the treble, foreshortened to 1.65 m
  in the bass). Each string is a stiff string in modal form (up to 90
  partials, B from 6×10⁻⁶ to 8×10⁻⁴), tuned exactly through its
  inharmonicity at A = 440 or 415 Hz, in equal temperament, ¼-comma
  meantone or Werckmeister III.
- **The pluck:** each plectrum (Delrin or quill) is a tapered cantilever
  under the string. It catches the string, bends, and the string slides out
  along it against friction and its own sideways stiffness until it slips
  off the tip. The contacts (plectra, damper felts, buff pads) are solved
  implicitly every sample. Voicing (tip stiffness and overlap), friction,
  the plucking point of each row and the stagger between rows all change
  the release, and the comb filter of the plucking point.
- **Registration as on a French double:** upper manual (front 8′, and a
  lute row plucking the back 8′ strings by the nut), lower manual (back 8′
  and 4′), and a shove coupler; the buff stop presses leather pads on the
  back 8′ strings by the nut.
- **Key up:** the jacks fall; the plectra brush past on their tongues and
  the damper felts land, more gently the slower the key comes up (MIDI
  release velocity, sent by the page; other keys use a free drop). Key and
  jack knocks reach the board. Velocity barely matters, as on a real
  harpsichord: about 1 dB and a slightly brighter pluck on one choir.
- **The soundboard:** an equivalent orthotropic plate (77 modes) driven along
  the 8′ and 4′ bridges, draining each partial at its conductance there,
  and heard by two microphones (bass end left, treble end right); it can be
  switched off to hear the bridge force alone.
- Views: the pluck in slow motion (jack, bending plectrum, string and the
  force); the scale across the compass with every row's plucking point and
  the inharmonicity; the pluck's comb over the live spectrum. Eight demos.

### Forte 0.5.2
- MIDI release velocity reaches the engines: the shell's note-off carries
  it and `shared/worklet.js` passes it on as `noteOff(key, velocity)`
  (undefined when the keyboard sends none); `tools/audio-util.mjs`
  renders can give one too. The Harpsichord uses it for how fast the
  jacks fall.
- The root README lists the Vibraphone, Bubble Organ and Harpsichord as
  playable, and `docs/WORKSHOP.md` points their briefs at the instruments.

## 2026-10-14 — bubble organ

### Bubble Organ 0.1.0
- New instrument: a row of 52 nozzles (A3–C8) on the floor of a tank.
  Each key releases a gas bubble that rings at its Minnaert frequency;
  holding a key keeps the nozzle bubbling (a brook), at a set rate with
  seeded random gaps and a size spread.
- **Each bubble** is a linearised Rayleigh–Plesset oscillator with
  Prosperetti's complex polytropic index for heat flow in the gas (checked
  against Devin's 1959 real form and both asymptotes), surface tension,
  and Devin's thermal, viscous and radiation damping. The free surface
  above acts as an inverted image source: it raises the pitch of the big
  bubbles and stops them radiating, so the bass rings for a second.
- **The tank retunes the keyboard:** nozzle depth (p₀ = p_air + ρgh, pitch
  ∝ √p₀), the air pressure above the water (a partial vacuum takes it
  about an octave down, and ringing bubbles follow), the gas (air, helium,
  argon, SF₆: helium falls short of √γ in small bubbles, which lose heat)
  and the liquid (water, 90 % glycerol, glycerol, whose viscosity kills
  the treble but not the bass). **Keep in tune** re-sizes the bubbles
  instead.
- **The kick at pinch-off** is a pressure step, a share of the Laplace
  pressure 2σ/R, ramped over the neck's snap time and integrated exactly:
  every bubble starts at the same pressure, and a slow snap barely rings
  the small ones.
- Bubbles rise at their terminal speed, swell and glide in pitch as they
  go: a few cents down when deep, up as they near the surface, where they
  burst. Two hydrophones place each nozzle in stereo.
- Views: the tank with the bubbles rising to scale, coloured by pitch; the
  latest bubble's waveform against the model's envelope; Devin's damping
  constants and κ across the keyboard; the live spectrum. Seven demos.

### Forte 0.5.1
- `tools/loudness.mjs` finds every ready shell-based instrument from the
  registry, so a new instrument no longer needs a line there.

## 2026-10-14 — prior art and credits

### Forte 0.5.0
- **Prior art and credits.** A new page at `/credits/` (from
  `docs/PRIOR_ART.md`) credits the field Forte builds on:
  - the history of physical-modelling synthesis, from Kelly & Lochbaum
    (1962) and Hiller & Ruiz (1971) to today;
  - where each technique Forte uses comes from;
  - the algorithms and data in its shared code (with licences);
  - about 45 physical-modelling instruments and projects, commercial and
    open source;
  - earlier sonifications.
  About 90 references and 180 links, each checked against a DOI record,
  publisher, patent or official page. The landing page links to it.
- Every instrument's README, which is also its **How it works** notes, now
  ends with **Prior art and references**: the original instrument and its
  patents, the physics credited to its originators, and earlier models and
  syntheses (academic and commercial), all verified. Along the way:
  - several citations were corrected (titles, pages, years and
    attributions);
  - the viola organista's "first built in 2013" now credits the bowed
    keyboards built since Haiden's Geigenwerk (c. 1575);
  - the "new physics" section no longer implies its phenomena were never
    used for sound before.
- `test/site-tests.mjs` checks that each ready instrument's README ends with
  its prior art, and that the credits page is linked. The instrument guide
  and template ask for it.
- The How it works renderer accepts link targets with parentheses, as many
  DOIs have.

### Glass Armonica 0.2.1
- The model's comment cites Rayleigh's spherical-shell pages (vol. 1,
  pp. 395–420), not the sections on bells.

### Black-Hole Keyboard 0.2.1
- The model's comment credits the amplitude fits in the form used here to
  Gossan, Veitch & Sathyaprakash (2012).

## 2026-10-14 — vibraphone

### Vibraphone 0.1.0
- New instrument, after the Deagan vibraharp (1927): 37 aluminium bars,
  F3–F6, over stopped resonator tubes, with a motor turning a butterfly
  disc in every tube's mouth.
- **Bars:** each bar's arch-shaped undercut is shaped by a Timoshenko
  beam finite-element model so that its first three bending modes sit at
  1 : 4 : 10 (every key within 0.01 ¢ in the model; a plain bar rings at
  1 : 2.76 : 5.40). Bending modes 4 and 5 and two torsional modes come
  along untuned. Losses from the aluminium, heat flow across the bar
  (Zener), the cords at mode 1's nodes, and the bar's own radiation.
- **Resonators:** bar mode 1 and the tube's quarter-wave mode are two
  oscillators sharing the air in the gap. Pressed close they split and
  trade energy (beats); at the default gap the tube draws the bar's energy
  out as sound: the fundamental is 12–34 dB louder, swells for up to
  0.35 s after the strike, and the bar's ring drops from a minute or less
  (13 s at F6) to a few seconds.
- **Motor:** a disc closing the mouth adds end correction, which detunes
  the tube and weakens its coupling. The tremolo runs at twice the shaft
  speed (1–12 Hz), the shaft spins up and parks open or closed, and the
  discs' phase can step along the shaft and between the naturals' and
  accidentals' shafts.
- **Mallets:** a yarn head on the bar as an implicit, energy-consistent
  Hertz-type contact (F = Kδ^2.3): hardness, mass, speed, and where it
  lands along and across the bar.
- **Damper:** a felt bar on every bar unless the pedal (Space, CC64) is
  down or the key is held; also a pedal lock. Air temperature detunes
  tubes and bars.
- Views: the bar to scale with its undercut and live mode shapes; the
  tube's standing wave, the disc and the coupling over one turn, with the
  energy in bar and tube; the live spectrum with the model's lines; and a
  mode table. Eight demos.

### Forte 0.4.1
- `tools/encode-examples.mjs` encodes demos with ffmpeg where macOS
  `afconvert` is missing (Linux, cloud sessions).
- `tools/loudness.mjs` measures the Vibraphone.
- The instrument guide no longer says to tag releases.

## 2026-10-14 — how it works

### Forte 0.4.0
- Every instrument page has **How it works** next to its name: the
  instrument's README (its physics, equations, numbers, sources and
  simplifications) in a dialog, without leaving the page. On a phone it
  fills the screen, and the button is an ⓘ.
  - Contents chips jump to each section. Equations are shown as display
    lines, tables scroll sideways when they are wide, and links to the
    source go to GitHub. The README's *Files* section, for developers, is
    left out.
  - Keys pressed while reading scroll the notes instead of playing the
    instrument; Escape, **Close** or a click outside closes them.
  - A link to `…/#about` opens an instrument with its notes showing. Each
    card on the landing page has a **How it works** link.
  - The instrument's version (and its changelog link) moved from the
    header into the notes, which makes room for the button: no header
    gains a row, and on an iPad the organ's and the Pianet's lose one.
    Below 1250px wide the button is just its ⓘ.
- `shared/markdown.js` renders the READMEs: a small Markdown renderer with
  no dependencies. Its output matches the `marked` library's text and
  inline markup for every README. `test/notes-tests.mjs` checks the
  renderer and renders every README.
- Tests: the Tine Piano's 20-voice timing test is now named like the other
  timing tests (`CPU: …`), so CI skips it too. It had failed once on a
  slow shared runner.

## 2026-10-14 — the workshop

### Forte 0.3.2
- Ten instruments added to the workshop (shown on the landing page and in
  the menus), each with a build brief in `docs/WORKSHOP.md`:
  - from history: Harpsichord, Pipe Organ, Carillon, Vibraphone,
    Free-Reed Organ and Duddell's Singing Arc;
  - new: Star Keyboard, Wind Harp, Bubble Organ and Spring Keyboard.

## 2026-10-14 — phones

### Forte 0.3.1
- Instrument pages lay out properly on an iPhone. In portrait they
  squeezed every view into a sliver between a three-row header and the
  keyboard; in landscape the views got no room at all.
  - On phones the page scrolls, so Safari can tuck its toolbars away, and
    the keyboard sticks to the bottom. Views keep their full size (two to
    a row in landscape), and wide tables scroll inside their card.
  - The header is two rows in portrait and one in landscape: the
    instrument's name shortens to fit, and the CPU meter takes the place
    of **Start audio** once the audio is on.
  - **Controls** replaces the views instead of sliding over a sliver of
    them, with **Close** kept in reach while you scroll.
  - The **Instruments** and **Views ▾** menus open inside the screen.
  - Keys are at most 38 % of the screen's height, and a phone starts with
    two octaves, not three.
- iPhone and iPad have no Web MIDI in any browser, so the MIDI button,
  status and hints are hidden there.
- iOS: no text inflation in landscape, no zoom when a dropdown is tapped,
  no pull-to-refresh mid-phrase on a phone, and the landing page and
  instrument pages keep clear of the notch in landscape.
- Toasts sit just above the keyboard and its tools, however they wrap.

## 2026-10-13 — review fixes

An adversarial review of the whole project (six reviewers, one per area)
found the bugs and inaccuracies below; each fix has a regression test.

### Forte 0.3.0
- **Level matching:** every instrument is trimmed (registry `trim`) to about
  −23 LUFS for one default note. The spread was 22 LU. The black hole stays
  a little quieter so its short chirps keep their headroom.
  `tools/loudness.mjs` measures this, and `test/level-tests.mjs` enforces it.
- **Start-up ordering:** messages queue in order until the audio context has
  resumed, so a quick first note-off can't overtake its note-on (shell and
  the five older pages).
- **Engine failures:** an exception or a non-finite sample in any engine
  zeroes the block, stops the voices and shows a message
  (`shared/guard.js`), instead of silencing the page or poisoning the reverb.
- **Touch aftertouch:** pressure from a held key (Apple Pencil, or sliding
  the finger toward you) reaches the engines as polyphonic aftertouch.
- **Stale caches:** a page that loads a mix of cached old and new files right
  after an update offers a reload that refreshes them (`shared/boot.js`).
- **Demos match the live mix:** render tools scale impulse responses as the
  browser's ConvolverNode does. Demos were about 9 dB too wet, and the piano
  soundboard 16 dB too strong.
- **Keyboard and pedal:** releasing a held Space bar when the window loses
  focus. Dropdowns no longer swallow note keys. Checkboxes no longer disable
  the arrow keys.
- **MIDI mod wheel:** rest is the parameter's default (with an optional
  range); it used to pull some instruments to the bottom of their range.
- **Saved state:** stored settings and layout preferences are validated.
- **Smaller fixes:** canvases no longer reset every frame at fractional
  pixel ratios; the CPU pill shows the worst block where the audio thread
  has a fine clock; screen-reader values on sliders; toasts stay clear of
  the keys.
- **Tests:** `npm test` runs every suite in parallel and reports all
  failures. A site test checks presets against their parameters. Timing
  tests skip on CI, where they had been failing on slower shared machines
  since 0.2.

### Pyrophone 0.2.0
- No NaN at maximum bore and damping: overdamped tube modes now take an
  exact cosh/sinh step.
- Flame power is set as a multiple of each tube's threshold, with a ceiling
  below the scream. A wide bore or heavy damping no longer silences every
  key, and low damping no longer screams. Presets keep their sound. The
  stored setting was renamed, so old saved values are discarded rather than
  misread.
- Released tubes that keep singing no longer drift flat: warm-up follows the
  singing, not the key.

### Gong Keyboard 0.2.0
- No energy runaway: the reviewer's settings peaked at 34× full scale, now
  about 1.1. Forcing is weighted so the scheme conserves the physical
  energy, substep changes are energy-neutral, and passivity is checked every
  step.
- When the nonlinear-voice cap demotes a gong it keeps its pitch, instead of
  snapping from a +180–570 ¢ glide back to 0.
- Physical energy is now conserved within a few percent (it grew 1.7–2.6×).
- Coupling tables are built on the page, not on the audio thread (a slider
  tick cost up to 4.9 ms there).
- The "Clamped" rim is relabelled: it is free to slide in its plane, which
  is why it isn't less nonlinear.

### Quantum Keyboard 0.2.0
- Always in tune: when the tempo lock would need an impossible n̄, the pitch
  stays exact and the revival is flagged as off the beat. Some keys were
  more than an octave out.
- No DC thump at the start of Electrode notes.
- A pair budget across voices: 24 hydrogen voices took 66 % of a core, now
  32 %.
- README: the fractional-revival harmonics for even q, and revival rates
  versus times, corrected.

### Electric Grand 0.2.0
- New **stretch tuning** (on by default): each octave's 2:1 partials
  coincide, as a tuner would set them (−12 ¢ at E1, +25 ¢ at E7). Unstretched,
  the C6–C7 octave beat at 15 Hz.
- High partials drain into the bridge at the right rate (an implicit
  bridge solve; it was 31 % slow at 15 kHz).
- Above 6 kHz the soundboard radiates through a residual path, instead of
  draining the strings silently.
- The microphones no longer cancel in mono: a phase-convention error put the
  mic path 12 dB down; it now matches the README's −4 dB.
- Re-striking a ringing note no longer doubles its voice.
- A 60 ms hammer repetition limit.
- CPU roughly halved: dead partials stop being computed, and the voice
  budget adapts to measured load, with a lower ceiling on tablets.

### Reed Piano 0.2.0
- The C(y) table now covers ±5.8 mm, with the frame as an end stop: a light
  reed at ff swung off the table and through the frame.
- No clicks when the gap, reed height or output is changed while notes
  sound.
- Re-striking a ringing note no longer doubles its voice.

### Sticky-Pad Piano 0.2.0
- Re-pressing a key with the sustain pedal down plays again: the pad
  drops, re-tacks and plucks. It used to be silent.
- The magnetic pickup's level no longer depends on the sample rate.
- Its pole-gap law corrected to a fixed magnet MMF (Φ₀ ∝ 1/(ℓ+g)), with the
  gaps re-voiced.
- No clicks when knobs move.
- Preset levels evened out.

### Tangent Clavier 0.2.0
- The rubber-tip and tip-width sliders no longer detune held notes (+32 ¢ at
  the "Soft tips" setting).
- Pickup flux is bounded beyond one field depth, and output scales with the
  gap, so a 2 mm gap no longer peaks at 1.4.
- No main-thread hitch after bass notes: released frequencies are cached,
  and the slow-motion simulation runs only while its view is visible.
- The release-pitch readout shows the coupled eigenvalue (−307 to −320 ¢,
  not the ideal −300).
- README glide figures corrected (touch matters about 4× at F1).
- Gain smoothed per sample; the mute felt is drawn when Space engages it.

### Viola Organista 0.2.0
- No more NaN: a string whose loop filter would have gone non-passive
  (β at its minimum, low losses) took the whole instrument down until Panic.
  Now it gets a flat gain, plus a per-string guard. Tested on all 49 keys
  at every extreme, at 44.1, 48 and 96 kHz.
- No DC offset or thump at key down and up: plate radiation now uses −a/ω,
  which is zero for static deflection.
- In tune at 44.1 kHz as well as 48 kHz (worst 0.89 ¢).
- Four wheels (per-register speed and bow position), and the strings damp
  the board: the keyboard's level span narrows from 19 dB to 12 dB.
- The mod wheel now drives treadle speed, the instrument's real swell, with
  a 0.5 s flywheel.

### Glass Armonica 0.2.0
- "Dry fingers" now gives a faint rubbing whisper instead of near silence.
- The "Pressing hard" preset is re-voiced (it was 16–19 dB louder than the
  defaults).
- Mod wheel: treadle 0.5–1 rev/s (beyond about 1.2 rev/s the big bowls stop
  speaking).
- README speaking times corrected.

### Ribbon Piano 0.2.0
- The top octave and a half is now audible: a refit treble hammer, with
  felt no longer extrapolated past C7. C6–C8 is within 7 dB of C4 at mf
  (it was 16–34 dB down).
- High partials now decay at the model's rate: they were damped too little,
  by 9 % at 5.7 kHz and 35 % at 12 kHz. The test now measures the engine's
  decay rates instead of checking the formula against itself.
- New chords no longer lose notes to voice stealing.
- Strike offset on tapered ribbons uses the width under the hammer.
- "Ribbon, edge-on" no longer computes an inaudible mode family (CPU
  20 % → 5 %).
- No zipper noise on bridge force or stereo spread.
- Next-note controls say so.
- New **una corda** (MIDI CC67 or a checkbox): the hammers strike 2 of 3
  strings, bringing out Weinreich's aftersound.

### Tonewheel Organ 0.2.0
- The tube drive no longer turns into a high-gain half-wave rectifier (a
  10-key chord at full drive peaked at 13; now 0.37).
- The Leslie horn can no longer sweep through the microphones.
- No zipper noise on expression.
- New on-screen **swell pedal** in the console, for tablets.
- No allocation on the audio thread.
- README: the vibrato's extra swing comes from per-tap phase ripple at the
  terminations, not ladder dispersion (the test now checks the median
  swing); busbar-loading label and gear-beat numbers corrected.

### Tine Piano 0.2.0
- The pickup controls (gap, vertical voicing, pole radius) act on sounding
  notes.
- The pickup-waveform view is no longer NaN for E1–C♯2.
- New chords no longer lose notes to voice stealing.
- No zipper noise on speaker, drive or vibrato.

### Huygens Keyboard 0.2.0
- Default coupling raised to 5.5 %: at 4.5 % no coupling could lock the
  minor sixth, so C–E–G–C′ and its inversions never went just. Now all
  nine tested voicings lock at C2–C5. The trade-off is documented: a bare
  semitone pair merges into a unison from 4.6 %. A "Weaker (4.5 %)" preset
  keeps the old behaviour.
- The Arnold-tongue staircase is now the exact, deterministic lock map
  (tongue edges (p−δ)/q ≤ r ≤ p/(q−δ)) instead of a random 0.5 s
  simulation that under-reported the fifth and fourth.
- README corrected: kicks below threshold leave no trace, there is no chaos
  between tongues, and supply voltages only rescale δ. Capture times are now
  bounded and documented.
- No more low thump on release (keyed output with a 15 Hz coupling
  capacitor).
- Lock detection from shared firings (no flicker in the bass).
- Stereo width updates sounding notes.
- The worklet posts state at ≤ 30 Hz (it took 25 % of DSP time), and views
  redraw only on change.

### Black-Hole Keyboard 0.2.0
- No notch at the chirp→ringdown handover (phase and amplitude matched).
- The inspiral control is now "octaves below ISCO" (part of the old range
  did nothing), and inspirals last at most 2 s.
- QNM table regenerated with deeper continued fractions: (2,−2,2) at
  a = 1 − 10⁻⁶ was 14 ¢ off. Interpolation uses one-sided end slopes, so
  errors are ≤ 0.021 ¢ almost everywhere, against up to 3.5 ¢ near a = 0.
- Voice stealing fades the quietest voice instead of cutting the oldest.
- The strain view is evaluated in closed form once per frame, with no
  2.5 s offline render on every key.
- README corrected: GW150914's remnant (62 M☉, ≈ 250–270 Hz, near middle C),
  the range of the excitation model, and the l ≠ m quality factors.
- New m < 0 reference values (Berti, Cardoso & Will 2006).

## 2026-10-13 — gong performance

### Gong Keyboard 0.1.1
- Performance pass for tablets. The worst 128-sample block in a loud
  pedalled melody fell from 77–213 % of its time budget to under 50 %.
  Average load roughly halved, and the first strike no longer stalls.
- The hot paths are warmed up and the buffers allocated before audio
  starts; voice fields keep fixed types, so the JIT doesn't de-optimise
  mid-note.
- New *Nonlinear voices* control (default 4). Gongs past the cap keep
  ringing linearly instead of being cut.
- A more robust switch to the linear fast path, and quiet tails use only
  their strongest couplings.
- Substeps capped. New `tools/bench-gongs.mjs` and a worst-block test.

## 2026-10-13 — new instruments

### Gong Keyboard 0.1.0
- Every key a free or clamped circular plate: 41 Bessel modes with sparse
  von Kármán coupling (angular selection rules).
- Optional shallow-shell dome, so flat gongs glide down and domed ones
  glide up.
- Exact modal recursion with an energy-stable scalar-auxiliary-variable
  nonlinearity.
- Hertz mallet, thermoelastic, internal and radiation losses.
- Views: gong surface, spectrogram, energy cascade.
- Known: heavy on CPU when many loud gongs ring at once.

### Viola Organista 0.1.0
- After Leonardo's design: steel strings bowed by a rosined wheel. Each
  string is a lossy waveguide with torsion, driven by the hyperbolic
  friction curve solved implicitly, with rosin lag and grain noise.
- A shared bridge and spruce soundboard (sympathetic strings, radiation).
- Schelleng bounds measured against theory.
- Strings tuned so the *bowed* pitch is in tune.
- Treadle speed, key pressure and aftertouch on bow force; dampers-lifted
  switch.
- Views: travelling Helmholtz corner, live Schelleng diagram, attack map.

### Forte 0.2.1
- ↑/↓ step a log-scale parameter by a fixed fraction of its range, instead
  of a fixed amount (finer control of key pressure at the low end).

### Glass Armonica 0.1.0
- After Franklin's armonica: hemispherical bowls with Rayleigh's
  inextensional shell modes (n = 2–6). Wall thickness solved for pitch
  comes out at Franklin's "tenth of an inch".
- Mode doublets integrated in the rotating bowl's frame, with Coriolis
  coupling (Bryan effect) and an adjustable split.
- A wet-skin finger pad with Stribeck friction, solved implicitly.
- Treadle speed, water loading (French), and sphere-harmonic radiation to
  two microphones.

### Tangent Clavier 0.1.0
- After the Hohner Clavinet D6: the rubber tangent strikes the string and
  clamps it on the anvil (coupled Hertzian contacts, Newton-solved).
- Speaking and yarn-damped segments of the string; release thunk.
- Key pressure / aftertouch raises the tension (ΔT = EA·ΔL/L).
- Kirchhoff–Carrier pitch glide in the bass.
- Upper and lower pickups (A, B, A+B, A−B), the four tone tabs, and the
  felt mute bar on Space.

### Quantum Keyboard 0.1.0
- Each key launches a Gaussian wavepacket, summed exactly over eigenstates
  with exact dipole matrix elements.
- Five wells: infinite square, Morse, hydrogen Rydberg, quantum bouncer and
  harmonic oscillator.
- What you hear is the electrode, coil or antenna signal (⟨x⟩, ⟨ẋ⟩, ⟨ẍ⟩).
- Revivals land on the beat (n̄ solved per key) and are sample-accurate.
- T₁ decay and pure dephasing.
- Quantum carpet, packet, return-probability and spectrum views.

### Pyrophone 0.1.0
- After Kastner's flame organ: each key is a Galerkin Rijke tube (10
  open–open modes) driven by a lagged King's-law heat source.
- A subcritical Hopf bifurcation, so tubes are bistable and notes
  "remember having sung"; the hysteresis thresholds match harmonic balance.
- Slow self-excited onsets and warm-up pitch drift (c ∝ √T).
- Bifurcation diagram, tube and phase-portrait views.

### Reed Piano 0.1.0
- After the Wurlitzer 200A: solder-tuned steel reeds (finite elements with
  tip mass and rotary inertia) and an energy-conserving felt hammer.
- An electrostatic pickup whose C(y) comes from solving Laplace's equation
  in the comb slot, with the RC feed network (constant charge to constant
  voltage) and the field's pull on the reed.
- Preamp clipping, LED/photocell tremolo, built-in speakers or direct out.

### Electric Grand 0.1.0
- After the Yamaha CP-70: stiff strings scaled to the CP-70 (one string per
  note in the bass, two above), each in two polarisations with Weinreich
  double decay.
- Felt hammers with nonlinear contact.
- A piezo pickup that senses the bridge force, with the preamp's
  high-pass and EQ, or, for comparison, a modal soundboard radiating to two
  microphones.

### Sticky-Pad Piano 0.1.0
- After the Hohner Pianet: reeds plucked by tacky pads, with release set
  by rate-dependent adhesion (Kendall flat-punch fracture).
- The pad chokes the reed when it lands again.
- Solder-tuned reeds solved by finite elements.
- Magnetic (Pianet T) or electrostatic (Pianet N) pickup.

## 2026-10-13 — tablets

### Forte 0.2.0
- Tablet-friendly layout on every instrument page:
  - the page fills the screen, with the keyboard pinned to the bottom;
  - a **Controls** toggle: a column on wide screens, a slide-over panel on
    narrow ones;
  - a **Views ▾** menu to show or hide each visualisation;
  - hiding everything leaves a full-screen keyboard;
  - choices are remembered per instrument.
- A shared on-screen keyboard (`shared/keyboard.js`):
  - multi-touch chords and glissando;
  - velocity from where you strike the key, or from Apple Pencil pressure;
  - a 2–5-octave window with ◀ ▶, and four key sizes.
- An on-screen pedal button for whatever Space does (sustain, hold,
  Leslie speed), with a latch.
- iOS:
  - an AudioContext created on a touch is resumed;
  - audio plays through the silent switch;
  - bigger touch targets, no long-press callouts, and safe areas for the
    notch and home bar.
- An app icon and web manifest, so Forte can be added to the home screen
  and run full-screen.
- Hidden views are no longer drawn, which saves battery.
- A drawing error can no longer stop a page's animation.

### Ribbon Piano 0.1.1
- Uses the shared multi-touch keyboard and tablet layout; skips drawing hidden views.

### Tonewheel Organ 0.1.1
- Uses the shared multi-touch keyboard and tablet layout; skips drawing hidden views.
- The Leslie view no longer throws when its canvas is very small.

### Tine Piano 0.1.1
- Uses the shared multi-touch keyboard and tablet layout; skips drawing hidden views.

### Huygens Keyboard 0.1.1
- Uses the shared multi-touch keyboard and tablet layout; skips drawing hidden views.

### Black-Hole Keyboard 0.1.1
- Uses the shared multi-touch keyboard and tablet layout; skips drawing hidden views.

## 2026-10-13 — first release

### Forte 0.1.0
- Landing page, one page per instrument, instrument menu, and a version
  on every page.
- Shared page shell (keyboard, MIDI with velocity, sustain, aftertouch and
  pitch bend, parameter sidebar, presets), a generic AudioWorklet, DSP and
  view helpers, a template instrument and `tools/new-instrument.mjs`.
- Compressed audio demos, `npm test`, CI on every push, MIT license.

### Ribbon Piano 0.1.0
- Stiff strings in modal form with a nonlinear felt hammer and a shared
  bridge.
- String cross-sections: round, square, triangular, flat ribbon and
  tapered ribbon, with torsion.

### Tonewheel Organ 0.1.0
- Hammond B-3 generator with gear ratios and shared wheels.
- Contact bounce and busbar loading; single-trigger percussion.
- LC-ladder scanner vibrato, tube drive, and a Leslie 122 with Doppler
  horn and drum.

### Tine Piano 0.1.0
- Rhodes-style tine and tone bar as a finite-element asymmetric tuning
  fork.
- Neoprene and felt hammers, nonlinear electromagnetic pickup.
- Suitcase tremolo and amp.

### Huygens Keyboard 0.1.0
- Pulse-coupled neon relaxation oscillators that lock chords into just
  intonation.
- Live Arnold-tongue and devil's-staircase views.

### Black-Hole Keyboard 0.1.0
- Kerr quasinormal modes from Leaver's continued fractions.
- Spin-weighted spherical-harmonic radiation pattern, merger chirp, and
  h₊/h× in stereo.
