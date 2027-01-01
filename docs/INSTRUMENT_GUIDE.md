# Building a Forte instrument

Every instrument in Forte has the same anatomy, so a new one is mostly
physics. Start from the template:

```bash
node tools/new-instrument.mjs <slug> <EngineName> "<Display Name>"
```

Build briefs for new instruments (the physics, the effects, the tests and
the prior art) go in [WORKSHOP.md](WORKSHOP.md).

This creates a working (if simple) instrument: struck free–free bars,
with a page, an engine, tests, a render tool, a README skeleton and its
native port (C++ for the plugins and the WebAssembly; see "The native port"). It
lives at `docs/template/` and is playable at `/docs/template/`. Then
replace the bar physics with yours.

**The plugins and the Forte app are stashed** ([PLUGINS.md](PLUGINS.md), *Stashed*): work on the
pages only, and leave `native/plugin/` and `shared/in-plugin.js` alone. Where this guide says what
the plugins do, it describes their code as it was left. An instrument's native port is as before,
since its page plays it.

## Principles

* **Physics, not samples.** The sound comes from integrating a model of the
  mechanism. There are no recorded waveforms and no ADSR envelopes. An
  attack is a hammer, pluck, bow or flame, and a release is a damper,
  friction or radiation. Tables computed from physics (eigenmodes, QNM
  frequencies) are fine.
* **Knobs are physical.** Each parameter has a unit and a meaning: a
  length, a stiffness, a gap, a temperature. Its hint says what it does
  to the sound, and must be true. Every control has one, the computer
  keys' velocity included: `test/site-tests.mjs` fails on a control
  without one (but the Output group's Room and Volume, and the custom
  temperament's notes after the first). Expose the things the real instrument hides (where the
  hammer lands, the pickup's offset) and let them go beyond the real
  instrument's range.
* **Tested against something independent.** That means a textbook result
  (cantilever ratios, Bessel zeros), a published number (QNM tables,
  measured decay times), a conservation law, or a limit in which the
  model has a closed form. Then test that the engine produces what the
  model predicts (pitch, decay, spectrum).
* **Honest README.** Give the equations, the numbers and their sources,
  what you can hear, and what is simplified. The README is also the
  page's **How it works** notes, so write it for players as well as for
  developers.
* **Credit prior art.** End the README with `## Prior art and references`
  (`test/site-tests.mjs` checks for it), covering:
  - the original instrument and its inventors (with patents);
  - the physics, credited to the people who worked it out;
  - earlier models and syntheses of the instrument, academic and
    commercial, each with a link and one neutral line.
  Verify every citation against a real source (a DOI, the publisher, a
  patent record or the product's own page), and leave out what you can't
  verify. Project-wide credits are in [PRIOR_ART.md](PRIOR_ART.md), shown
  at `/credits/`.

## Anatomy

```
<slug>/index.html             page (DOM ids the shell expects; see docs/template/index.html)
<slug>/style.css              palette: --accent, --accent-2, --accent-ink (+ any extra layout)
<slug>/src/<slug>-params.js   GROUPS, DEFAULTS, PRESETS
<slug>/src/<slug>-instrument.js  the descriptor: everything but the page (below)
<slug>/src/<slug>-wasm.js     the engine and model, built from the C++ as WebAssembly (below)
<slug>/src/<slug>-main.js     createShell({ ...INSTRUMENT, … }) + views
<slug>/src/<slug>-tour.js     the guided tour of its physics (below)
<slug>/wasm/<slug>.wasm       the C++ built as WebAssembly (committed)
native/instruments/<slug>/    the physics, in C++: the model and the real-time engine
<slug>/README.md
test/<slug>-tests.mjs         run by CI (any test/*-tests.mjs)
tools/render-<slug>.mjs       demos → examples/<slug>/NN-name.wav
```

The physics is C++, in `native/instruments/<slug>/` (see The native port, below): the plugins
and the page play the same engine. JavaScript beside the page is for the page (constants, labels,
what a view draws) and for tools that make the C++'s data tables (`tools/*-native-table.mjs`).

### Shared code (`shared/`)

| file | what |
|---|---|
| `boot.js` | the first script in every page's `<head>`, a classic one: it offers a reload when one of a page's files didn't load, or when the page loaded a mix of two releases' files, and registers the service worker, `sw.js` at the root, which keeps a copy of the released site for working offline (on https only, so not on `localhost`). The copy is every page and everything a page loads: a page, its scripts, styles, WebAssembly, data and README, the icons; not the demos or the link pictures. Its list is `tools/offline.mjs`'s, by file type, so a new instrument needs nothing; a page that loads a new kind of file (a font, say) needs it added there, and `test/offline-tests.mjs` says so. `node tools/check-offline.mjs` opens every page offline, and one page with a file missing. A new release reaches a page on the way to the next page, or by a reload as soon as nobody is using it (hidden or fresh, with nothing going on), or from **Reload** on the note it shows meanwhile; a part of a page that a reload would cut short cancels the `forte-can-reload` event on `document` while it is busy (a key or the pedal held, the sound still ringing (`chain.js` `ringing`), a song, tour or rhythm playing), and `midi.js` tells it of MIDI playing the page with `forte-activity`. |
| `shell.js` | everything common to instrument pages: `createShell` puts its parts together and holds the settings they share (`shell.P`, changed only through `setParam`, `set` and `setAll`). See the header for the config. |
| `shell-settings.js`, `shell-audio.js`, `shell-notes.js`, `shell-typing.js`, `shell-midi.js`, `shell-controls.js`, `shell-plugin.js` | the shell's parts, one job each: the settings kept in the browser; the audio graph (room, volume, tone, limiter, analyser) and the messages to the engine; keys and pedals, whoever plays them, and Panic; the computer's keyboard and its octave; MIDI (notes, velocity through the touch curve, CC64, CC66 sostenuto, CC67 soft pedal, CC1, pitch bend); the sliders, menus and boxes, and what each shows; and the page in a plugin's window |
| `toast.js` | `toast(text, action?)`, the line over the keys that says what just happened |
| `in-plugin.js` | the page inside a plugin's window (its *Views* pane, `native/plugin/editor.html`): with `?plugin` in a frame of that window, the page shows only its views, and they draw what the plugin plays. `pluginAudio` stands in for the audio graph: its analyser reads the plugin's sound as Web Audio's would, and its node's port hears the engine's messages, translated by the engine class's `translate` (`wasm.js`). `shell.js` uses it by itself; the five pages with their own controls call `follow()` with how to set their parameters and play their keys. |
| `worklet.js` | the generic AudioWorklet processor. It runs your engine's WebAssembly from the bytes the page sends, through its class's `globalThis` name. It also registers `forte-limiter`, the chain's limiter, so a page adds it before building the chain. |
| `expression.js` | the Expression group every descriptor ends its `groups` with: switches for Strike (velocity), Glide (a note's own bend), Slide (its own CC74), Press (pressure) and Lift (release velocity), on by default except where they make little sense on the instrument: `expression(['glide', 'press'])` in a descriptor's groups turns those off by default (in the plugins too), and `offInPresets(PRESETS, ['glide', 'press'])` in every preset; players can turn any on or off. `expressionOf(I)` gives an instrument's group. A page shows those its instrument answers to (`responds`: `strike`, `mpe`, `modWheel`, `aftertouch` and `lift` from the descriptor; `slideOf`: the parameter a slide moves); the worklet applies them (`createGate`: off, Strike gives every note the computer keys' velocity, Lift a release with none, Glide, Slide and Press nothing, and a switch turned off lets go of the bend, slide or pressure it let through). They are not the engine's parameters (`nativeParams` leaves them out, and the WebAssembly's stop before them); the plugins have those the instrument answers to as its last parameters (`pluginParams`, `gen-native-params.mjs`), applied in `native/plugin/plugin.cpp`, and saved presets carry them. |
| `types.js` | what an instrument, a parameter, a page's config, the shell and an engine are, for the type check and an editor (JSDoc; no page loads it) |
| `wasm.js` | loads an instrument's WebAssembly in a page, the worklet or Node, and wraps it in a class with the engine contract (`wasmEngine`); fetch a binary with its `loadBytes`, whose `LoadError` `boot.js` turns into the offer to reload |
| `chain.js` | the output chain after the engine, built from the descriptor's `chain`: tone low-pass, body or soundboard, room, volume × trim, limiter. Its `silence(on)` fades everything out for Panic, what needs no key too, until the next note. Every page uses it; the plugins rebuild it in C++. |
| `limiter.js` | the limiter at the end of the chain: Web Audio's compressor curve and makeup gain without its 6 ms look-ahead, as the plugins' `limiter.cpp`, so a page adds no delay to a key |
| `ahead.js` | `buildAhead`: what a note needs worked out before it sounds (a bar's modes, a pipe's voicing), built by the page a key at a time from the last one played, and kept until a control changes how the keys are cut |
| `dsp.js` | `modeCoeffs` (exact two-pole modal resonator), `Biquad`, `OnePole`, `DCBlock`, `Delay` (fractional), `keyPan`, `keyFreq`, `noteName`, `sigmaFromT60` |
| `linalg.js` | `symEig`, `genEig` (generalised symmetric), `cholesky` |
| `views.js` | `fit`, `css`, `animate` (every view's loop: four times a second with Reduce Motion on), `SpectrumView` (live spectrum + model markers), `SpectrogramView` (scrolling spectrogram, the markers as ticks), `ScopeView` |
| `handles.js` | views you can change: `handles(shell, canvas)` gives a view its white rings to drag (`handle`), its things to tap (`choice`) and its notes to press (`note`), each listed as the view draws it, with the label by the pointer, the hand in the view's title that says what can be done, touch, and a plugin window's parameters looked after. A view that fits its scale to what it shows holds it still under a drag with `steady`; one that draws only on a change asks `awake` each frame. Every page's views do it through this one file (see *To fit in*, below). |
| `impulses.js` | the rooms: `roomIR` (the pages' original synthetic room) and the venues (`VENUES`: a studio and three halls built from their size, walls and air: image sources, then a tail decaying in each octave in Eyring's time) |
| `tuning.js` | the keyboard's tuning, the same on every instrument and in the plugins (`native/core` `tuning.h`): the pitch standard (A4), the temperament (equal, meantone, the well temperaments, Pythagorean, just) on a root key, and the cents of a preset's own scale (`temperament: 'custom'`), which have no control on the page. |
| `quality.js` | the Quality setting (High, Medium, Low): how much of its physics the engine plays, for phones and older computers. One choice per browser, for every page, chosen from the CPU and latency readouts in the header (`qualityControl()`: one button, a `<select>` laid over the two, with dashes until the audio plays, which has the Background motion too, `world.js`) and in no preset or link; `connectQuality(node)` sends it to the page's engine and suggests a lower setting when the audio drops out. `cpuReadout(el, load)` writes the CPU readout, its number at a width that holds. |
| `latency.js` | the latency readout beside the CPU's (`latencyReadout()`, a dash at first; `showLatency(ctx)`, which the shell calls with each CPU report): the browser's audio buffer (`baseLatency`) and the audio device's share (`outputLatency`; a Safari before 18.4 has only the first, and the readout says ≥), in whole ms at a width that holds, its two shares in the tooltip. On wide screens the button reads "CPU 12 % \| Latency 21 ms"; where How it works is just its icon, the two readouts stack. A plugin's window has none: the host owns the latency. |
| `registry.js`, `search.js` | the instrument list behind the landing page and the menus, with the sections, the front page's *Start here* row (`START`) and which instruments it marks New (`isNew`, six weeks from the day `tools/release.mjs` writes as `added`); `search.js` is the front page's search over it (word starts, without case or accents) and over `ALSO`, the other words people look for an instrument by that its card doesn't say, such as what sounds in it (add a new instrument's there) |
| `presets.js`, `user-presets.js` | your own presets and shared links. `presets.js` is the format, the same in the plugins (`native/plugin/presets.cpp`): every parameter of the contract by id, in a versioned file or in a link's fragment. `user-presets.js` adds them to the Presets menu (save, link, a sheet to play, link, save to a file, delete and open files); the shell attaches it, and a page with its own state calls `attachPresets` with how to get and set its parameters by contract id (the organ's console is `CONSOLE.get` and `CONSOLE.put`) and its `DEFAULTS`. |
| `midi.js` | Web MIDI for every page (through the shell): `startMIDI` listens to every input and cleans each one's notes (a re-strike lets the note go first, a stray note-off is dropped, All Notes Off, CC123, becomes the note-offs it stands for, so a pedal goes on holding, an unplugged device lets go of its notes and pedal); `resumeMIDI` turns MIDI back on, without a click, on the next page; `wheelMove` puts the mod wheel at rest where its control stands, as a preset or a hand left it (kept with the page's settings, and in a plugin's state, `wheelRest`, while the wheel is up); `touched` applies the Soft/Normal/Hard velocity curve chosen in the MIDI panel (`midiSettings`), `SOFT_PEDAL` is CC67's velocity scale and `createSostenuto` keeps the keys CC66 holds, for pages with their own MIDI handling; `createInput` is one source's cleaning (a device's, which follows Octave and Transpose), and `pageMIDI` the page's handler, for what plays it as a keyboard would (`fc300.js`); `pageMpe` decodes MPE for a page (below) and turns it into the engine's `noteBend`, `slide` and `pressure` messages; Octave and Transpose (`keyShift`, `setShift`; the settings of the MIDI panel: `midiSettings`, under `midiDevices`, the devices plugged in and the MPE switch, `mpeSwitch`, which sets `mpeMode` to Auto or Off for every page and says so with a `forte-mpe` event) move every MIDI key as `startMIDI` cleans it, a note-off and poly pressure going where their note-on went, so a page's own MIDI handling gets them for nothing. A foot controller is `startMIDI`'s too, so every page has it: `SWITCHES` turns CC80, 81 and 82 into CC64, 66 and 67, a device's volume pedal (CC7) moves the page's Volume control (`volumePedal`, which the shell gives, and `pedalVolume`: its top toe down, silent heel down), the expression pedal (CC11), and CC7 from a song or on a page without a Volume control, set `pedalGain`, which `chain.js` applies after the limiter, and a program change plays a preset from `#preset` (`choosePreset`; a Seaboard's preset arrows step from the preset playing instead, `riseProgram`, so they keep in step with a foot controller and the menu); a page passes its `controllers` (`controllersOf`) so that a CC its instrument maps (an organ's CC11) stays the instrument's. An FC-300's switches (CC80–83) open its section of the panel (`fc300.js`). The plugins do the same (`native/plugin/plugin.cpp`), but for CC7, which stays a gain there. |
| `moves.js` | what a controller's faders and pad and the five dimensions move, as the player chose (`createMoves`, one for each page, given by the shell: `pageMoves()`): `map`, the page's `controllers`; `takes(d)`, whether a control is chosen for Glide, Slide or Press in place of what the instrument gives it (`pageMpe` then sends the engine none of its own); `apply(P)`, the settings with what is moved moved, which the engine, the chain and `noteData` are given (`shell.P`, the views and `onParam` keep the sliders' own); `marks()`, where the sliders have been moved to, which the shell draws (`markSlider`: `--marks`, `--trail` and `--ring` in `layout.css`). `hands()` is how far each dimension of the newest finger is now, whatever plays it, and `watch(fn)` says when it moves; `movePicker` and `moveReach` are the MIDI panel's dropdowns and *As far as* sliders (`midi-panel.js`, `rise.js`), kept in step by a `forte-moves` event; `movesGroup` is the same as a group of controls, for a plugin's window. Kept in `forte/<id>/moves/v1`, only what differs from the descriptor's; no preset or link sets them. A plugin's window has the same group and marks (`native/plugin/editor.html`, `chose` and `follow`), the plugin moving the controls itself (`native/plugin/moves.h`). |
| `midi-panel.js` | the MIDI panel, which takes the keys' place (`layout.js`): `midiPanel()` is its element, with the devices and the MIDI settings (`midi.js`), *Faders and pad* (while no RISE is plugged in, whose drawing has them) and *What each finger does*: Strike, Glide, Slide, Press and Lift, each with what it moves (`moves.js`), how far it is now and its Expression switch (the shell's own, kept in step with the `forte-switches` and `forte-switch` events). `section(key, element)` puts another in its place among them, as a `forte-midi-section` event on `document` does (`{ section, element }`: `rise.js`, `fc300.js`). |
| `rise.js` | a Seaboard RISE's sections of the MIDI panel while one is plugged in (`midi.js` opens them and hands them that input's messages): `riseModel` reads each finger's Strike, Glide, Slide, Press and Lift, the faders and the pad; `risePanel` draws them, with a dropdown for what each fader and the pad move, and folded under it *The RISE's own settings*, read and written over SysEx. |
| `fc300.js` | a Roland FC-300's section of the MIDI panel, once one is known (it comes through a MIDI interface, whose name says nothing of it: `midi.js` opens it when an input sends CC80–83, comes by the interface the last one came by, answers the panel's `seek` over SysEx where the browser already allows it, or the player says so in the menu each plugged-in device has, `midiDeviceIs`): `footModel` reads its switches and pedals, as it comes or over SysEx; the section draws its top panel, each switch lit while down and each expression pedal as far down as it is, with what each does here; *Let Forte drive it* puts it in its System Exclusive mode, where `drive` turns each pedal into what Forte plays (every switch down only while held, ▲ ▼ and the number pedals the presets) and `face` shows the preset on its lights, display and LCD. |
| `fc300-sysex.js` | the FC-300's System Exclusive mode, from Roland's MIDI implementation in its manual: Roland's RQ1 and DT1 with their checksum on its Foot Controller model (00 00 20), the mode it is in and into that mode, each pedal's report read (`event`), its lights, its three-digit display and its LCD. Bytes only: `fc300.js` does the sending. Its stored pedal settings are in a bulk-dump format Roland doesn't document, which nothing here writes. |
| `rise-sysex.js` | the RISE's settings over SysEx, as ROLI Dashboard reads and writes them (the protocol [GRAB](https://github.com/demixme/GRAB) decoded): the identify message and its reply parsed, one setting's `3D` message, the MIDI-mode, Press, octave and transpose RPNs and NRPNs, and `forForte()`, what *Set up for Forte* sends. Bytes only: `rise.js` does the sending. |
| `mpe.js` | MPE (MIDI Polyphonic Expression), message for message as the plugins' `forte/mpe.h`: zones from the MPE Configuration Message, member channels' bend (±48 semitones unless RPN 0 says otherwise), pressure and CC74, the Auto/On/Off mode, and `bendRatio`, a note's bend along the keyboard's tuning. |
| `focus.js` | who gets a key press: a control reached with Tab keeps the keys it uses (Space ticks a stop, arrows move a slider); one last touched with the mouse or a finger hands them back to the instrument. Every page's key handler asks `controlOwns(e)` first. After a click or a change, `unfocus(el)` lets go of the focus only if the pointer gave it: a control reached with Tab keeps it, so Tab goes on to the next one and a screen reader keeps its place. |
| `info.js` | what an ⓘ opens: `explains(button, { title, text, near, by })` shows a hint or a caption in a small window over the page, off the keys, so nothing moves: a control’s beside the control (`near`), a view’s right by its ⓘ (`by`). One at a time; it stays while you play the keys or use what it explains, and goes with ✕, Escape, the ⓘ again or a press elsewhere. `text` can be elements (a view's `.caption` and `.details`): they move into the window while it is open, so the page goes on writing to them, and back when it closes. |
| `tour.js` | the guided tour of an instrument's physics: *Tour* in the header, before How it works, and the card that steps through `<slug>-tour.js` ("The guided tour", below) |
| `vibrations.js` | **Background vibrations** on ABRACADABRA and CUORE: the pulse-tube cooler's thump and hiss and (CUORE) the sea, sounds of the page's own, in a group after the instrument's (`attachVibrations(shell, { id, cooler, sea })`, each what its ⓘ says) |
| `notes.js`, `markdown.js` | **How it works**: the page's README in a dialog (button by the title, or a link to `…/#about`). Every README has a `## Where to start` section near its top, a table of the eight presets to try first (the descriptor's `picks`, in their order) and what to hear in each: the page folds every section after it under its heading, and turns that section's "§8" into a link to the heading "8. …" |
| `dropdown.js` | the panel a dropdown opens. The Presets menus' open by mouse or by finger; every other dropdown keeps the system's picker for a finger |
| `preset-menus.js` | the presets as two menus: *Start here* (the descriptor's eight `picks`), the headings and *Your presets* in the first (`#preset-kind`), and in the second, `#preset`, those of the kind chosen, which open as it is chosen. `#preset` keeps every option, the other kinds' marked `data-off`; code that sets its value says so with a `forte-named` event on it. On a phone held upright there is one, `#preset`, which opens on the picks with the other headings folded |
| `reset.js` | the front page's *Reload and reset*: the newest release (`newest`, `loadNewest`; `boot.js` has the service worker's part) and every setting in the browser cleared but the player's own presets (`clearSettings`, `savedPresets`). It clears every key that begins `forte/` or `forte.`, so keep a new setting under one (`test/reset-tests.mjs` checks) |
| `instrument.css`, `forte.css` | page layout; Forte nav and notes |
| `world.js`, `planets.js` | the planet an instrument's controls stand over, and how it turns: `raiseWorld()`, which `layout.js` calls, `motion()`, `setMotion()` and `onMotion()`; what each instrument's planet is made of, and how it is drawn ("The look, and the worlds", below). `worlds/` has the front page's black hole |
| `fonts/` | EB Garamond and Forte Sans, the site's two fonts |

Every page uses the shell. The five oldest (the Ribbon Piano, Tonewheel Organ, Tine Piano, and
Black-Hole and Huygens Keyboards) predate it and moved onto it later; the organ's drawbars and
switches are its `console`, which the shell keeps in P and shows to the plugin, presets and
faders as parameters. Every page keeps its settings in the browser as `forte/<id>/params/v1`
(`registry.js` `paramsStore`). Settings an engine fails at, or the page freezes at, are not brought
back: when the worklet's guard (`guard.js`) finds a NaN or a throw, it zeroes the block, starts a fresh
engine at the same settings (at most once a second) and tells the page, which stops keeping them and
offers Default settings; and a change is kept with a mark (`…/params/v1/unsure`) that the page takes off a
second later, so a load that finds it (the page froze) starts from the defaults. New instruments use the shell.

### The descriptor

`<slug>/src/<slug>-instrument.js` exports `INSTRUMENT`: everything a host needs to play the
instrument without its page. The page spreads it into `createShell`; the Node tools and tests
play the instrument from it (`tools/headless.mjs`); `tools/gen-native-params.mjs` turns it into
the C++ tables of the native plugins (docs/PLUGINS.md). It must not touch the DOM, Web Audio or
browser globals when it is imported.

`shared/types.js` lists every field it may have, and every field of a parameter, a group and a preset, with
a line on each. The `/** @type … */` line over `INSTRUMENT`, `GROUPS` and `PRESETS` holds them to it:
`npm run types` finds a field misspelt, missing or of the wrong kind, and an editor such as VS Code shows the
list as you write. A new field goes into `types.js` first.

```js
export const INSTRUMENT = {
  id: 'gongs',
  groups: [...GROUPS, expression(OFF)], presets: offInPresets(PRESETS, OFF), // the Expression switches last, OFF's off (shared/expression.js)
  picks: ['Bronze gong: bell when soft, crash when hard', …], // the eight presets its menu opens on, by name, each a different idea in the
                                        // order to try them, with a line on each in the README's Where to start (test/site-tests.mjs checks they agree)
  keep: ['volume', 'room', 'venue', 'velocity'], // kept when a preset is chosen
  range: [21, 108],                     // the MIDI keys it plays: all 88 (A0–C8), unless the physics stops short
  compass: { keys: [36, 84], param: 'fullRange' }, // a historical compass: only these play until the checkbox opens the range
  space: 'sustain',                     // Space and CC64: 'sustain' (a damper, sent to the engine), 'hold' (keys latch) or null
  partPedal: true,                      // the engine takes the pedal part way down (setPedal, forte/damper.h), not only up or down
  modWheel: 'strike',                   // CC1 (or { param, max })
  mpe: { bend: 48, slide: true },       // MPE: how far one note bends (semitones, up to 96; 0: none), and
                                        // whether CC74 slides the mod wheel's parameter for that note alone
                                        // (or names its own: slide: 'strikePos' or { param, max, min, oneWay },
                                        // as the Ribbon Piano's hammer; shared/expression.js slideOf: max at
                                        // the key's top end, min, unless given as far the other way, at its bottom);
                                        // press: true when a bend presses the key as the wheel does (the clavier);
                                        // way: 'up' or 'down' when a note bends only that way (a finger
                                        // pressing a string behind the bridge only sharpens it)
  glide: 'a finger pressing the string behind the bridge: up to a semitone sharp', // what a note's own
                                        // bend does, when it isn't simply a bend (the RISE's panel says it)
  aftertouch: 'a firm press: a bow on the gong holds its note as loud as the press', // what pressing into a held key does (any aftertouch, MPE
                                        // pressure: a Seaboard's Press), as the RISE's panel says it; leave it out when
                                        // the engine ignores pressure (test/mpe-tests.mjs checks both ways)
  lift: 'a slow lift lets the damper settle softly', // what a slow or a fast release does (release velocity: a
                                        // Seaboard's Lift); every engine answers it (native/core/include/
                                        // forte/lift.h: liftScale stretches a release, liftPast drives
                                        // what only a fast lift does; none, −1, and 0.5 play as before)
  strike: 'how fast the key closes its contact', // only when velocity isn't how loud (the Singing Arc, the Huygens Keyboard): what it is; false when it changes nothing
  shows: { press: (x, P) => ({ pressure: P.pressure * (1 + x) }) }, // where a press (0…1) or a glide (semitones) comes to moving a
                                        // slider: the value the engine then plays with, which the page marks on it (shared/moves.js);
                                        // { of: 'hardest' | 'newest', at: (x, P) => … } when one finger's is every note's
  controllers: { 67: 'unaCorda' },      // other MIDI controllers → parameters (a toggle is on at 64);
                                        // { param, values: [a, b] } picks b from 64 up, { param, toggle: [a, b] } flips on each press
  main: ['material', 'taper', 'strike', 'hardness', 'listen'], // Minimal's controls, which the page opens on, in this order, after the volume
  basic: ['bc', 'eta', 'mass', 'release'], // the next few, which Basic adds; Advanced has every one
  faders: ['hardness', 'mass', 'listen', 'strikeAngle', 'strike'], // a Seaboard RISE's faders 1–3 (CC 107, 109, 111), then
                                        // its XY pad's X and Y (113, 114): five controls a player moves (shared/midi.js FADERS)
  console: { groups, defaults, get },   // state the page keeps beside its groups (the organ's drawbars): plugin parameters too
  wasm: { name: 'GongWasmEngine', module: new URL('./gongs-wasm.js', import.meta.url).href,
          binary: new URL('../wasm/gongs.wasm', import.meta.url).href }, // the engine (below)
  midiVelocity: (v) => …,               // MIDI velocity / 127 → the engine's (default: the same)
  keyVelocity: 1,                       // what the computer keys play when there is no `velocity` parameter
  chain: { volume: 'volume', room: 'room', venue: 'venue' }, // shared/chain.js: also roomSeconds, roomGain, tone, body, limiter
  load: async () => …,                  // data to load before the first note (default: none)
};
```

Every instrument plays the 88 keys of a piano keyboard, A0–C8, unless its physics stops short
(`test/site-tests.mjs` lists those, and each README says why). Keys past the real instrument's
compass are made by carrying its design on (the same scale of strings, bars or bowls); keep the
formulas that design the keys drawn on the compass, so the keys inside it sound as they did. An
instrument with a historical compass (the harpsichord's FF–f³) names it in `compass`, with a
checkbox parameter (`fullRange`, off) that opens the whole range: the page's keys, the computer
keys and MIDI follow it, and so do the plugins' note filter and window. Its label is
`Full range (<lo>–<hi>)`. The engine plays every key in `range` and never reads the checkbox. A
note struck past the keys that play (from MIDI, a computer key or a song) shows a toast saying
which keys do play, and to tick the checkbox when that would play it (`rangeWarning` in
`shared/midi.js`; the plugins' window says the same).

A `console` holds controls the page draws itself rather than as sliders: its `groups` are
parameters as `GROUPS` are, `defaults` the page's state and `get(P)` maps the plugin's
parameters back to that state (the organ's nine drawbars to one array). The plugins list them
after the groups' parameters and every preset sets all of them. A CC64 `toggle` controller on
an instrument with no Space mode is played by the plugin window's Space bar.

`main` and `basic` are what the page shows on **Minimal** and **Basic**; **Advanced** has every
control, in its groups. Minimal is what a new player sees: the volume, which is always first, and
`main`, on a desktop about one row. First what a player works by hand on the real instrument, however
many that is (the organ's drawbars, percussion, vibrato and Leslie, which its page marks itself with
`data-main`; the harpsichord's stops), then the few settings that are this instrument's own physics
and most change its sound: with the volume, six sliders or menus fill the row. `basic` is the next
few, about another row, chosen the same way, never one that is in `main` already; when one of them
brings out others (`showIf`: a Mixture's divider, a theory's own numbers), list those too, and never list a
control whose choices go by a menu that isn't on that level (the 2d CFTs' Named theory without its Family). Basic
shows `main`, then `basic`; a `basic` that names `main`'s controls too, every one, is Basic's whole order, so that a
menu can stand right before what it chooses (the 2d CFTs). Leave out what every
instrument has (Output, Tuning, Expression) and what is above the keys (`strip`); a control with a
`showIf` shows while it applies, and one with a `mainIf` is on Minimal and Basic only while that holds (the Ribbon
Piano's Roll angle, once a ribbon is chosen). Controls with a `face` stand together beside the row,
under their group's name, and so do the sliders of a group marked `bank: true` (a manual of the
Telharmonium's stops). `test/site-tests.mjs` checks the ids and how many there are.

The `faders` are five controls worth moving while playing, the first three on a controller's
faders and the last two on its XY pad (sliders, so the pad sweeps them; Y is the mod wheel's
parameter when there is one): never `volume` (a fader touched at the bottom would silence the
instrument), `room` or `velocity` (`test/site-tests.mjs` checks). Each moves its control across
the slider's whole range, in log(value) for a log one; a checkbox is on from halfway up. The
pages (`shared/shell.js`), the plugins (as more `controllers`) and `tools/headless.mjs` all
take them from `controllersOf` in `shared/midi.js`; README.md lists them, so update its table.
They are where the player starts: a page's MIDI panel, or *MPE and faders* in a plugin's window,
gives each any other control (`shared/moves.js`). There too a slide's dropdown of its own (`mpe.slide.choice`, the 2d CFTs'
`slideTo`) shows as Slide's choices rather than as a control.

`shows` must be true of the engine: `test/moves-tests.mjs` plays a held note pressed and one with
the control where `shows` puts it, and compares them. Leave it out where a press does something no
slider does.

Page-only settings (`base`, `arrows`, `holdHint`, `noteData`, `keyNames` and the `on…` hooks)
stay in the page. `keyNames(P)` is for keys that are not all notes (2d CFTs' primaries modes,
a primary on each key): it returns the keys that play with the settings P, a Map from key to the
name the key shows, and every other key is dimmed and plays nothing, a press on one toasting
`silentKey(P, key)` (`shared/shell.js`, `shared/keyboard.js` names); the engine must stay silent
on those keys too, for the plugins, whose window shows no names (`forte::Views`' `plays`,
native/README.md, tells it which keys they are).

### Engine contract

The engine is the C++ (`forte::Engine`, native/README.md), built as WebAssembly and wrapped by
`<slug>-wasm.js` in a class (`shared/wasm.js`) that runs unchanged in the AudioWorklet and in
Node:

```js
export class GongWasmEngine {
  constructor(fs) { … }
  setParams(P) { … }               // the whole parameter object
  noteOn(key, velocity, data) { … } // velocity 0..1; data: what the page offers with the note (its noteData), if anything
  noteOff(key, velocity) { … }      // velocity: MIDI release velocity 0..1, or undefined
  setSustain(at) { … }             // optional: the pedal, 0 (up) … 1 (down), as a continuous one sends it
  allNotesOff() { … }              // optional (Panic, for which the output chain also falls silent until the next note)
  handle(msg) { … }                // optional: other messages, incl. MIDI { type: 'pressure', value, key } and { type: 'bend', value },
                                   // and MPE's { type: 'noteBend', key, value } and { type: 'slide', key, value } (below)
  setQuality(level) { … }          // 'high', 'medium' or 'low' (shared/quality.js; the C++'s Engine::quality)
  voiceCount() { … }               // optional, shown in the CPU pill
  stats() { … }                    // optional: more fields for the page's stats message
  process(L, R, n) { … }           // fill n samples (n = 128 in the browser)
}
globalThis.GongWasmEngine = GongWasmEngine;
```

A preset's change reaches the worklet as `{ type: 'params', P, swap: true }` (the shell's
`setAll(P, { swap: true })`; a page with its own `setAll` passes it too): the wrapper fades the
sound out over 6 ms, calls `setParams` at the bottom and fades back in over 12 ms, so a preset
that switches the sound at once doesn't click. The plugins do the same for their Preset
parameter and your own presets (`native/plugin/plugin.cpp`, `fadeSwap`).

`this.post(msg)` (set by the worklet wrapper) sends data back to the page,
for example to drive a live view: the C++ engine posts `Message`s, which the wrapper turns
into the page's (see The native port).

**MPE.** A controller that gives every note a channel of its own (a Seaboard, a LinnStrument,
an Osmose) bends, slides and presses each note alone. `shared/mpe.js` and the plugins' decoder
(`forte/mpe.h`) turn that into three per-note messages, the C++ `Engine`'s virtuals:

* `noteBend(ratio, key)`: the note's frequency × `ratio`, already along the keyboard's tuning
  (`bendRatio`, so a slide onto the next key lands on its tuned pitch), on top of the
  instrument's wheel bend;
* `slide(value, key)`: the note's own value of the slide's parameter (the mod wheel's, or the one
  `mpe.slide` names: `slideOf`), in its units (NaN: the parameter's own again). The slide is how
  far the finger has moved from where it landed, and which way (`slideFrom`, −1 … 1; a host's
  per-note brightness likewise from its first value), so a finger resting mid-key leaves the note
  as the computer keys play it. Up the key it goes as the wheel goes up, from where the
  control stands (but for one the engine adds to its control, 2d CFTs' Rotation, from 0) to
  `max` at the key's top end; down the key the other way, to `min` at its bottom end, which
  `slideOf` sets as far the other way from the default (in log(value) for a log parameter), or
  to the end of the range where that is nearer (`slideBottom`). Where the range leaves no room
  that way (a bebung, a plunger, a pallet open fully), or the descriptor says `oneWay: true` (an
  engine that hears only one way: the clavier's own felt, from none), down goes as up does, or,
  with One-way slide on Up only (the player's choice, in the MIDI settings and the plugins:
  `oneWaySlide`), leaves the note as it is (NaN). So an
  engine is handed any value in the parameter's range, either side of its default
  (`shared/midi.js slideValue`; the plugins' `slideMin` and `slideMax`);
* `pressure(value, key)`, which per-key pressure already was. A press makes a note more, never
  less. The struck and plucked engines take it through `forte/press.h`: `Presses` keeps each
  key's and the channel's, counting only a press past half way (`PRESS_FROM`: a Seaboard sends
  some from a finger at rest) and the rest as none to full, and each held note's `Press` glides
  there over 10 ms. What it does is a player's or a device's that keeps a struck note going: a
  `Sustainer` (an EBow over a string, a driver coil by a tine's, reed's or spring's pickup or
  under a steel pan's note, a bow on a bar, a gong, a tube or a bell) senses the velocity at its
  point through a band-pass on the note and pushes in step through an amplifier that saturates at
  p·F, tuned as the strike leaves so that a full press holds the fundamental at the swing the
  hardest strike gives it (`hardest()`), however hard this one was struck (it swells or decays
  there over its own decay time): Strike shapes the attack, and Press alone the level the note
  holds at. A press never strikes a note again: the mallet instruments are bowed, not rolled (a
  roll is the mod wheel's). The Breit-Wigner and Quantum keyboards make their state as it decays,
  in step with it (a beam at its energy, the pump held on), so its amplitude goes to the press's.
  Unpressed, a note plays bit for bit as before. An engine whose press shapes a held note (a
  brighter beam, a stronger field, a deeper trap) keeps
  `Pressures` instead, the pressure as it comes, and glides toward `1 + k·p` over `PRESS_GLIDE`.
  Strike sets a note's attack and Press the level it holds at, so on an engine whose notes hold
  (a bow, a breath, a current) a note's own pressure takes that level over from the strike:
  `notePressure(value, key)`, which the hosts call for MPE's per-note pressure and a host's note
  expression (not a keyboard's polyphonic aftertouch, nor a finger leaning on a page's key, which
  rest at none), is `pressure` with `ownPressure` set while it runs, and each voice's `Held`
  marks it (`hold.pressed(key, v.key, ownPressure)`, or `Pressures::came(key)`) and gives
  `vel(strike, p)`, the velocity to make the held level from: the strike's until then, giving way
  to the press's over `ATTACK_T` (0.1 s) from its first message; one whose press starts
  something a finger at rest mustn't (a stream of matter, a planet's hum, the shims driven
  against a spread) uses `Presses`, so a finger at rest does nothing. Both `reset(key)` on a new
  note. Whatever it does, a press never strikes a note again.

Either may come before the key's `noteOn`: keep them per key (`forte/expression.h`
`NoteExpression`) and start the note there; glide a sounding note toward them as the wheel
glides (`glideTo`). Bend only what the physics can bend (a string's tension, a reed's or
pipe's pitch, a bow's speed), and only as far: a finger pressing a struck string behind its
bridge raises it a semitone at most (`mpe: { bend: 1, way: 'up' }`, `NoteExpression(down, up)`),
a hand on a bar lowers it a few cents. A plain note on a key that had its own expression starts without it. Ordinary
MIDI never sends these, so an instrument without them plays as before; `test/mpe-tests.mjs`
checks every instrument against its descriptor.

Rules of thumb:

* **Budget:** ≤ 30 % of one core with 10 voices at 48 kHz on a laptop. Watch
  the CPU pill, and `node tools/bench.mjs <slug>`.
* **Quality:** High plays everything. At Medium and Low the engine trims what
  costs the most and is heard the least (see The native port), so a phone keeps
  up.
* **No allocation in `process`.** Allocate per voice, at note-on.
* **Expensive setup** (eigen-solves, tables) belongs in the model. Cache it
  per key and parameter version. If it is slow (> 5 ms), build it on the
  page with the WebAssembly model and send it with the page's `noteData`:
  `buildAhead` (`shared/ahead.js`) keeps it and builds every key's while nothing
  else happens.
* **Numerical stability.** Prefer exact discretisations (`modeCoeffs`) or
  implicit/symplectic schemes. Solve nonlinear contacts implicitly
  (Newton), and oversample nonlinear stages when they alias.
* **Level:** a single forte note peaks around 0.1–0.5, so a chord fits under
  the shell's limiter. Test it. Loudness across instruments is matched
  afterwards with the registry's `trim` (dB): run `node tools/loudness.mjs`,
  set the trim it suggests, and `test/level-tests.mjs` keeps it there.
* **Stereo** only for a physical reason: two pickups, two mics, the pan
  of the key across the instrument, or h₊/h×.

### Parameters

```js
{ id: 'gap', label: 'Pickup gap', min: 0.1, max: 3, def: 0.8, log: true,
  fmt: (v) => `${v.toFixed(2)} mm`, hint: 'Closer = louder and more distorted.' }
```

A slider shows one value, the one it sets (Jesse, 2026-12-27). Its format may give a second after it, in brackets
or after ` · `, ` → ` or `, `: of `0.50 rev/s · 30 rpm` the slider shows *0.50 rev/s*, and the ⓘ and the tooltip
the whole, as it is now. Brackets without a number (`200 GPa (iron)`) and conditions (`12 ms at velocity 0.7`) stay.
So put first the value that says most by itself: a water height in millimetres, then in pascals.

A slider's value has the room its name leaves on the line, and never a second line, which would push the
slider out of line with the controls beside it (`shared/readout.js`; `shared/shell.js` gives it the text
`fmt` writes at every slider stop). Where the longest of them doesn't fit, the value says less, at every stop
alike: its explanations go (words in brackets, after a colon, a comma, an arrow or a `·`), then the words after the
number and its unit, then what leads up to the number. `10 % of the
radius` is *10 %*, `off: only the flare` is *off*. The whole is in its ⓘ and its tooltip, and is what a
screen reader says. So begin a text with the value, and let the explanation follow.
A format may take the other settings as a second argument, `fmt: (v, P) => …`: the page then writes
its readout again whenever any setting changes (the 2d CFTs' Radius shows the R² the Rational lock
holds). The texts it makes room for, the plugins' text for the value and the Seaboard's are still `fmt(v)`, so
it must give the plain text without `P`.
`type: 'select'` with `options: [[value, label], …]`, or `type: 'checkbox'`.
Name it in 22 characters at most, what fits on a line beside its value, and put the rest in brackets at
the end: `'Strike point (from the centre)'` is *Strike point* beside its slider at every level, and the whole
name in its ⓘ, its tooltip and to a screen reader. What a physicist might like to know goes in the hint.
Group what belongs together, in the order the energy goes (the exciter, what sounds, its losses, where you
listen), two to eight to a group: a longer one splits, and one left alone joins its neighbour
(`test/site-tests.mjs` checks both).
`showIf: (P) => …` hides a control while no value of it changes the sound (Jesse, 2026-12-26;
`test/idle-tests.mjs` tries every hidden one); a group whose controls can all be
hidden says so, and its `empty: '…'` says how to bring them back (the gamelan's Gongs). `control: false`
leaves a parameter without a control on the page, for a preset to set. End `GROUPS` with `TUNING_GROUP`
(`shared/tuning.js`: pitch, temperament, its root and the notes of a preset's own scale) and keep its ids
(`...TUNING_KEEP` in `keep`), and make the model's pitch target each key's equal-tempered
frequency times `tuningOf(P).ratio(key)` (the generated `<slug>-params.h`; see The native port).
Keep `roomParam(0.3)`,
`VENUE` (the room's space) and `volumeParam(0.8)`, all from `shared/chain.js`
(the number is where each starts), in an *Output* group, in that order, and all three
in `keep` and in the `chain`. The Output group is those three and nothing else,
since it is alike for every
instrument: an instrument's own pickups, swell pedal or stereo spread go
in a group of their own (the Ribbon Piano's Listening). Keep `velocity`
(the computer keyboard's strike velocity) if the instrument is
velocity-sensitive. Presets override defaults. Make each preset show one
physical idea, or be a voice worth playing, and give it a name that says what it is
(up to about 50 characters, so that it fits the menu). Put them under headings with
`...under('Voices to play', [ … ])` (`shared/under.js`, which sets `group` on each); the menus on
the page and in the plugin's window show them. Headings most instruments share, in this order:
the instrument's own first (its stops, its makers, its real machines), *Voices to play*, *Played
another way*, *Built another way*, *Physics to hear* and *Beyond what could be built*. The first
preset is the defaults. A preset may set a kept parameter (a pitch, a temperament, a venue) when the
idea needs it: leaving the preset puts it back, unless the player has moved it since. One that needs a scale
the Temperament menu doesn't have sets `temperament: 'custom'` and its notes' `cents1` … `cents11`.

Mark only the controls a player changes *while playing* with
`perform: true`: stops and registrations, pedals and mutes, tremolo and
vibrato, where the mallet strikes or the bow sits, the main physical control
(the black hole's spin), and `volume`. The instrument's build (sizes,
materials, losses), its voicing (felt hardness) and `room` are set once,
so they stay in the Controls panel. The same flag fills the row above the
plugin window's keyboard.

The page's strip, in the keyboard bar right above the keys, has only pedals and
what stands in for one, marked `strip: true` as well: the piano's una
corda, the clavier's mute, the viola organista's lifted dampers, the kalimba's
and steel pan's let-ring. They are all switches. A slider or a menu never goes there, so that
the bar is alike on every page (Jesse, 2026-12-26), and neither does a switch that is no pedal (the
regal's Tremulant, NMR's Echo train): what a player moves mid-phrase (a swell
pedal, a crank's speed, a vowel) goes in `main`, among the first of Minimal's controls.
`test/site-tests.mjs` checks, and allows two at most. A strip switch stays in its group in the
Controls panel too: `shared/layout.js` leaves a twin of
it there (ids ending `-panel`), and the two move together, whichever is
moved, and whatever the page sets (presets, Reset, MIDI). The page never sees
the twin. `velocity` (the computer keys') is only in the
panel's Keyboard group. The pedal
button has a twin as well, in the group with the dampers or pedals, else the
keys. Held, the pedal is down while a finger is on it; tapped, it stays down
until the next tap. The
strip's switches light up when on, and one with a `hint` gets an ⓘ button that opens it
(a tap, not a tooltip, so it works on a tablet). The
strip drops a trailing "= …" too. On a touch
screen the `velocity` parameter, which only the computer keys use, is
hidden. Mark 3–10 of them,
`volume` among them (`test/site-tests.mjs` checks). Leave the physics you
set once (materials, dimensions, voicing) to the Controls panel and the
presets.

A value is a slider, a choice of up to four a row of push buttons and a longer
one a dropdown, and on or off a switch, each with its name on top (in a set
of switches, such as the Harpsichord's Registration, at the right), on every
page (Jesse, 2026-12-27: knobs and rotary switches were fun, but no easier to
use; "I just want things clean, not necessarily overly uniform"). The push
buttons come by themselves (`pushButtons` in `shared/faces.js`), named by the
options' names up to a "(", a ":" or a comma; where that is too long, or two
come out alike, give `shortLabels`, one to an option, about 30 letters in all.
The full names then stand behind the ⓘ. Where a row doesn't fit on one line
(six controls side by side on a tablet) it is a dropdown there, so the options'
own names still matter: a dropdown shows only the start of a long name when it
is shut, so a name begins with what tells it from the others. A site test
checks the short names, and lists the few choices that stay dropdowns.

Every control is a cell of one height (`--cell-h` in `shared/layout.css`): its name on one line
(`--name-h`) and what you move on the next (`--ctl-h`), centred in it. So side by side the names are level, and the
sliders, switches, buttons and menus; and in Advanced every row of a column is level with its neighbours'
(Jesse, 2026-12-27: "if you have a name and a slider, or a name and a toggle, the slide/toggle should
probably be vertically aligned"). A slider's value ends its name's line in Advanced and on a phone held upright; among Minimal's
and Basic's controls, six to a row, it is under the slider. What a page adds among the controls
keeps to the cells: two levers are one, a row of tabs is one, a row of drawknobs one and a half, the Tonewheel
Organ's percussion two. `tools/check-pages.mjs` fails on a control out of line, at every size and level.

The exceptions are few: what a player of the real instrument pulls or
presses, one for each sound it adds, and reads at a glance as a set. Such a
checkbox takes `face` (`shared/faces.js`, styled in `shared/layout.css`), and
the Controls panel draws it so: a `'drawknob'` (an organ's or harmonium's
stop, solid when drawn), a `'lever'` (a harpsichord's hand stop, slid across)
or a `'tab'` (a Clavinet's rocker). The Tonewheel Organ's drawbars and its
percussion's tabs, on its own page, are the others. A site test holds `face` to
these three, on a checkbox; an amp's knob, a supply's dial or a
rotary selector is a slider or a choice like any other.
The faces of a group come first, side by side; the input stays, out of sight,
for the keyboard and screen readers. A face drops a label's trailing "(…)" as
the strip does, or shows `faceLabel` instead (the harmonium's "8′" is
"Principal 8′" on its stop). A checkbox in the strip that
is a pedal (the vibraphone's, Una corda) takes `pedal: true` and is drawn as
one. A long dropdown in an order of its own can take `slider: true`: it is
drawn as a slider with a stop for each option, the option's name its readout
(2d CFTs' theories in order of c).
A dropdown that only sets other controls, a shortcut (2d CFTs' Named
theory), is page-only (`pageOnly`, so no plugin parameter) with
`sets(value, P)`, the changes choosing an option makes, `shows(P)`, the
option the settings are now, and optionally `offers(value, P)`, whether it
lists an option with the settings as they are, and `optionName(value, P)`,
its name with them: `shared/shell.js` applies it and keeps it
following, and the plugins' window draws it too, from the page's own code,
setting the plugin's parameters as a hand would. A page that builds its own controls calls `dress()` on each and its
`show()` when the value changes. Faces change the page only: the plugins'
windows and the native tables ignore them.

### Page and views

Copy the template's DOM. The sidebar, header, keyboard and footer are
standard. The views are yours: show the physics *while it plays* (mode
shapes, a slow-motion mechanism, phase portraits, the field, the
spectrum with the model's predicted lines). Every instrument has a
spectrum and a spectrogram of its live output: `SpectrumView` and
`SpectrogramView`, which follows a spectrum (`{ spectrum }`) for its
analyser, range and markers, or takes its own (a narrow band can be
linear, as the Star Keyboard's is). Mark them with what the model
predicts, and say in their captions what to watch for in this
instrument. Every view gets a one-line caption that says what to look
at.

Space is `sustain` (a damper pedal sent to the engine) or `hold` (the shell
latches keys while Space is down). A continuous MIDI pedal's place goes to the
engine too (`{ type: 'sustain', value }`, 0 to 1; in C++ `Engine::setPedal`):
most take it as a switch at half way (`setSustain`), and one whose felts a
pedal lifts takes it as it is, through `forte/damper.h`'s `DamperPedal`, whose
`grip(swing)` is the share of the damper left on what swings that far under it
(half-pedalling; the descriptor says `partPedal: true`, and `test/pedal-tests.mjs`
holds both kinds to it). Pick whichever makes physical sense,
and say which in the footer help.

### The look, and the worlds

Every page has one look (Jesse, 2026-12-27: clean, contemporary and other-worldly, drawn from physics,
with nothing that could be taken for data, a control or a state). The views stand on the dark of space.
Under the controls turns a planet seen from orbit, and the controls and the keys are on dark glass over
it. What differs from one instrument to the next is its world, which goes by what it is made of: the
`world` in `shared/registry.js`, and `data-world` on the page's `<body>`, which `test/site-tests.mjs`
checks against it. Within its world every instrument has a planet of its own (Jesse, 2026-12-27), from a few
numbers in `shared/planets.js`. A planet comes with its instrument and is never a setting.

| world | seen from orbit | for |
|---|---|---|
| `giant` | a banded giant, its clouds like the grain of wood | strings, pipes, reeds, bars, bowed glass, the voice |
| `copper` | rock and ore, with seas, craters, mountains or clouds | bells, metal bars, brass, steam and flame |
| `molten` | a dark crust, light in its cracks in the instrument's colour | pickups, valves, neon lamps, loudspeakers |
| `ice` | cracked ice, some with craters; an Earth for Collider Showers, a hot giant for TESS | the devices built to study physics |
| `dunes` | sand in long dunes; a sea, a green land, a green giant, a grey moon | sand, soap, birds, wind, springs |
| `rings` | no ground, only light in the instrument's colour, in the shape of its physics (`LOOKS`) | black holes, stars, atoms, fields |

What to know before changing any of it:

- **The horizon** (`shared/world.js`) is at the middle of the controls while any view is on, so the views
  have only darkness behind them, and rises to the middle of the views' place when every one is off.
- **Its turning** is the *Background motion* in the CPU and latency menu (`shared/quality.js`): Slow, Fast
  or Off, one choice for every page; Off where the system asks for less motion. Nothing else on a page
  moves for decoration.
- **It costs the sound nothing.** One canvas (WebGL 2) at 30 frames a second at most, started once the page
  has loaded; without a graphics processor it stands still. The glass is a dark tint over the page and the
  ground drawn out of focus under it: no `backdrop-filter` over a moving picture.
- **The planets** (`shared/planets.js`) are drawn by the graphics processor when a page opens, from random
  smooth hills and the planet's numbers: which kind of ground (`giant`, `rock`, `molten`, `ice`, `dunes`,
  `light`), its `seed`, and how large, bent, cratered or cloudy it is and in which colours. So nothing is
  downloaded, and a new instrument has a planet as soon as it has a `world`: its seed comes from its name
  until `EACH` gives it numbers of its own. Do give it some, near what it is made of.
- **A ground must have shape along the way it turns.** Streaks that run along the horizon look still
  however fast they slide (Phenomena's first rings did): bend them, break them up, or put storms, craters
  or spokes across them.
- **The front page's black hole** (`shared/worlds/hole.webp`), which stands still, is computed by
  `tools/make-hole.py`. Nothing here is a photograph.
- **The lettering** is EB Garamond for names and headings (`--serif`) and Forte Sans for everything else
  (`--sans`; on a canvas `"Forte Sans", system-ui, sans-serif`, as `shared/plot.js` has it). Forte Sans is Jost
  with every Greek letter, arrow and sign of physics the pages use, made by `tools/make-fonts.py`: a sign it
  has not falls back to the device's own font, so add it there. Its digits are all of one width, so a value
  never moves what is beside it. All are under the SIL Open Font License (`shared/fonts/OFL.txt`).
- **The controls** are drawn once, in `shared/layout.css`, flat and white at a few strengths, with the
  instrument's `--accent` for what is on or set. A slider's slot is `--slot` (its fill must reach `--fill`)
  and its cap `--cap-w` wide, on the body, by which `shared/moves.js` places its marks: so a slider is
  written once for Chrome, Safari and Firefox. A tick or a mark on a control stands for a value, or isn't there.
- **Colours the views read** (`css()` in `shared/views.js`) are on the root element; `--accent` on the body can be
  another (the `giant` pages'), and the views keep the page's own (`--drawn`).
- **No capitals:** `text-transform` turns σ into Σ and ms into MS.
- On a phone the header, the controls' bar and the keys stick, so they need a solid ground, and the world
  scrolls with the page.
- The front page and the credits (`landing.css`) have the same dark, lettering and buttons under a black
  hole, which stands still, and every card there is alike.

**Tablets, phones and layout.** `shared/layout.js` and `shared/layout.css`
(loaded last in `<head>`) give every page the same layout, top to bottom:
- **The header.** The instrument's name is also the menu (Forte's home
  page and every instrument, from `shared/nav.js`; the page's `<h1>`
  moves into it). Then How it works, MIDI and Panic. The first key starts the
  audio, so *Start audio* (`#start`) is hidden but while a MIDI keyboard is plugged in
  and nothing on the page has been clicked yet, which a browser waits for.
- **The views and the Controls panel**, one above the other, each headed
  by a bar. The views' bar ends in a chevron that folds them away, and has a toggle for
  each view, named by its `data-view` (or its `<h2>`); a tap on a toggle turns that view on or off, and the page
  remembers which are on. The controls' bar has the presets at its left and at its right
  **Minimal | Basic | Advanced** (`.forte-levels`; on a phone held upright, over the controls
  instead) and a chevron that hides the controls. On Minimal, as every page opens, the panel
  holds the volume and the descriptor's `main` controls, moved out of their groups into one panel
  (`.forte-main`: the sliders and menus, then what is drawn as the instrument has it; what the
  page marks `data-main` itself comes first); on Basic, its `basic` ones too; on Advanced, every
  group (each `details.group`) with everything in its place. The first two take the height they
  need. The handle between the panels goes from one to the next as it is dragged up, then shares
  the height (with no view on, the controls have most of it to begin with; the browser keeps that share and the one
  with views on apart), and all the way down it hides the controls. On a phone the chevron scrolls to the
  controls and back. The browser remembers the choice for every page (`forte/controls/v2`), and a
  tour step's controls join Minimal's and Basic's while it
  shows them. Other code can add
  its own tools to either bar: `barTools('views')` or
  `barTools('controls')` from `layout.js` is the element to append to.
- **What every instrument has alike.** The page's Presets menu (`.preset-row`),
  with the menu of its kinds before it (`preset-menus.js`), sits at the left of the controls' bar, its Reset hidden (the menu gains
  "Default settings", which presses the page's `#reset`, and its blank says
  "Custom configuration"). `placeShared` keeps what every instrument has in the
  same places in the panel (Jesse, 2026-12-27): the volume, alone in Output, is the first control of all, as
  it is on Minimal and Basic, and the rest follow the instrument's own groups: Acoustics (`room` and `venue`,
  moved from Output); Keyboard, which it builds (the `velocity` parameter, the computer keys', moved from its
  group, and `fullRange`, where the instrument has it; hidden with neither); and Tuning. The MIDI keys'
  velocity curve is in the MIDI panel.
- **No text that explains itself again and again.** What stays on the page is what is being read or set. The line in the
  header that says what the instrument is (`.sub`) is shown in How it works, under the name (`notes.js`).
- **The MIDI panel** (`.forte-midi`, `midi-panel.js`), in the footer, only
  where the browser has Web MIDI. Once MIDI is on (the body's `midi-on`; the
  header's *Enable MIDI* stays until then), **MIDI | Keys** at the right of
  the keyboard bar swaps it for the keys (`midi-shown`), remembered for every
  page in `forte/midi-panel/v1`; it opens by itself only where that says so and
  a device is plugged in, or to say why MIDI was refused. It is the page's MIDI
  status (the header's `#midi` is hidden): the devices plugged in, each with a
  lamp that lights as it sends and what it is (a Seaboard's MPE; any other a
  menu, *MIDI device* or *Roland FC-300*, which the player can set), under the
  MPE switch (`midi.js` `midiDevices`, `mpeSwitch`; with none, why; while Octave
  or Transpose moves the keys, how far), and, only while a device is plugged in,
  the settings its keys follow (`midiSettings`): Velocity curve, One-way slide, Octave and Transpose; the faders and the pad; what each finger does, with
  the Expression switches, which `dropController` takes from the panel of controls
  (without Web MIDI a page has none). It takes the height it needs, up to about
  a third of the window's, and scrolls past that; in a window under 1100px its
  parts stack beside the devices, and on a phone under them. Other code adds a
  section with a `forte-midi-section` event on `document`
  (`{ section, element }`).
- **Sharing the height.** The handle on the controls' bar's top edge (or
  the bar itself, where it has nothing to tap) drags the line between the
  views and every control, down to nothing for either: a panel dragged
  under 56px, or the views folded by their chevron, folds away and leaves its bar,
  whose button brings it back at the share it had. With the main controls
  alone, which take only the height they need, dragging up brings every control
  and dragging down hides them. Arrows, Home and End
  move the handle from the keyboard, and two taps on it go back to the
  usual share (60 % for the views). The share is the same on every page.
- **The views: pictures only.** The views that are
  on share their panel in rows, as many abreast (up to four) as gives
  each the most room, so a short panel puts them side by side and a tall
  one stacks them; a short last row stretches across. A page opens with its
  two most iconic ones on (Jesse, 2027-01-01), the cards marked `data-perform`
  (two: `test/site-tests.mjs` checks), whose toggles come first, and remembers
  which are turned on and off. A card's `.caption` waits behind an ⓘ in
  its title, and opens in a small window right by that ⓘ (`shared/info.js`),
  with the view's numbers under it: its `.details`, a mode table, a string's
  length and tension, whatever the picture is drawn from. They stay live
  there while you play. A view is always a picture: text and tables are
  never views of their own, and none sit under one (`test/site-tests.mjs`
  checks); a legend, and a readout of a few words in the title, may.
- **How much a view says: Minimal | Basic | Advanced** (`shared/plot.js`; the switch, `.forte-view-levels`,
  is at the right of the views' bar, on a phone held upright under the views, whether or not a view is on (Jesse, 2026-12-27), and the browser remembers it
  for every page in `forte/view-level/v2`). *Minimal*, as pages open, is the picture, its title and what can be dragged.
  *Basic* is for someone who has never read an axis: a few plain words, true ones, with no
  symbol, unit or number on an axis. *Advanced* must satisfy a physicist: every axis named, with its unit
  and numbers (say what a decibel is relative to, and what is drawn larger than it is), a scale bar on a
  drawing, a key to a map's colours, the values at the pointer, and tools. Write each view once:
  - `frame(ctx, w, h, { x, y, y2 })` draws a plot's axes as the level asks and gives back its scales and
    the picture's box. An axis has its ends, `scale`, `name` and `unit`, and `words`, the plain ones for its
    two ends.
  - `say(ctx, { basic, advanced }, x, y)` writes on the picture. It keeps the words inside it and off each
    other; `fixed: true` is for the ones that must stand exactly where they are.
  - `scaleBar`, `colourKey`, and last `F.read()`, for the values at the pointer.
  - `viewTools(canvas, { id: { label, options, value } }, { hold })` puts small choices under the picture on
    Advanced: units, linear or decibels, a span of time, Hold. They change what is seen, **never the sound**,
    and count only while `viewLevel() === 2`, so Basic always shows the plainest version.
  - In the page, `<span class="plain-line">` after the `<h2>` is Basic's line and `<span class="muted">`
    Advanced's readout; a `<div class="legend plain">` after a `.legend` stands in for it on Basic.
  - A view that draws only when something changes calls `onViews(redraw)`.

  `test/plot-tests.mjs` checks the module and that every instrument's Basic words are plain;
  `tools/check-pages.mjs` turns the switch on every page. On Advanced a row is as tall as its pictures (150px at
  least), tools and key need, so a small screen scrolls the views.
- **The Controls panel**, `#controls`. A card marked `data-control` is a
  control surface, not a view (the organ's drawbars and switches): it
  heads the panel, with a toggle of its own named by its `data-view`.
  Then the parameters, grouped (the groups side by side), where each hint
  waits behind an ⓘ, which opens it in the same small window, one at a
  time, without moving the page.
- **The keyboard bar and the keys** (`shared/keyboard.js`: multi-touch,
  glissando across the keys, aftertouch from leaning on a held key along
  its length or from Pencil pressure). As many keys as fit the width at the
  chosen key size (− +), like GarageBand: ◀ ▶ move an octave, and an
  overview of the whole range, with the keys on screen framed, drags
  anywhere. A key held that plays nothing (past the instrument's range or a
  closed compass, one `keyNames` leaves out) is hatched and named, not lit, and named at the
  keyboard's edge when it is off the screen (`silent`), so a player always
  sees where their hands are. The bar is in three parts: at its left ⌨ (the
  page's footer hints, `.kb-help`: computer keys, MIDI, readouts), the `strip: true` switches, each a small tile, and the pedal
  button, which presses Space; in the window's middle the overview, with
  ◀ ▶; at its right the key size, MIDI | Keys and the button that hides the
  keys, leaving the bar, which every page remembers alike. (Every bar's hide
  button is at its right end.) The overview is out of sight only while every key
  fits on screen; with the keys hidden, or MIDI in their place, it is always
  there and only shows what plays (`inert`: no window to drag, no ◀ ▶). `stack()` measures the parts: where they don't
  fit on one line (a phone held upright, a tablet, a narrow window) the strip
  takes a line of its own above the rest, and a phone short of room goes without
  ◀ ▶, then the half of MIDI | Keys that is showing, then the key size.
- On phones there is no room to share: the page scrolls between the
  header and the controls and keys, which stay put, and the Controls
  panel follows the views; the views' toggles slide sideways when they don't fit. Upright,
  the controls' bar sticks just above the controls and
  keys until it heads the Controls panel, below the header, as it
  scrolls by. Turned
  sideways, it scrolls with the panel, and the keyboard bar keeps to one
  line, its overview of the range shrunk to a thumbnail. Either way, while
  the controls are out of sight below, the bar's chevron points up and
  scrolls them into view (opening them does too); once they show, it
  folds them away.
- While one finger holds a key, a tap with another finger works any
  button, stop or tab (browsers give such a tap no click; `layout.js`
  clicks for it).

To fit in:
- Give a card whose `<h2>` changes at runtime a stable name with
  `data-view="…"`.
- Put what the numbers of a view are in a `<div class="details">`, last in
  its card, under an `<h3>`: a `<table class="modes">`, a `<dl id="info">`,
  or a `<div class="facts">` of `<span>`s, one to a line. Keep the readout in
  the title (`.muted`) short enough for one line with two views abreast.
- Mark the two views that could only be this instrument's with `data-perform`
  on their `.card`: the page opens with them on, in the order they have in the page, without a word
  on them (Minimal). Put the instrument itself first (the gong, the pipe, the star), then what its
  physics does; a plain spectrum is the last choice. Draw them to
  read as pictures, and let their canvases stretch: a link's preview
  (`tools/make-previews.mjs`) shows them with no text.
- Keep sliders, menus and buttons out of the views. A custom control
  surface (drawbars, a console) is a `.card` with `data-control`; it
  heads the Controls panel.
- Where a view draws what a control sets (where the hammer strikes, how
  far off the pickup sits, which figure rings), let it be changed there,
  through `shared/handles.js`: a white ring to drag, an outline to tap, a
  drawn note to press. Its header says how. The view only moves the
  control, so the two always agree, and a view never strikes a note of its
  own accord. Put the ring where the picture shows the thing, on a scale
  that stands still while it is dragged (one fitted to the value being
  dragged runs away from the pointer: hold it with `steady`), and say in
  the caption what can be dragged, tapped or pressed, in those words
  (`test/site-tests.mjs` looks for them). Every instrument has at least one. Draw nothing else as a white circle. `tools/check-pages.mjs`
  drags every ring on every page.
- Draw every view through `animate(draw, canvas)` (`shared/views.js`),
  never a `requestAnimationFrame` loop of the page's own
  (`test/site-tests.mjs` checks): it skips hidden canvases, and with the
  system's Reduce Motion on it draws four times a second instead of every
  frame, so the views step rather than scroll and swing. A `draw(t)` that
  integrates over the time since its last frame should cap that step (most
  cap it at 0.1 s).
- A view's canvas is named for screen readers by its view and described
  by its caption (`shared/layout.js`). A canvas elsewhere, in a control
  surface, needs `role="img"` and an `aria-label` of its own; a button
  drawn with a symbol needs an `aria-label`. `tools/check-pages.mjs` fails
  on any control a screen reader can't name, and on what axe-core finds
  against the accessibility standard (WCAG 2.1 AA), such as text with less
  than 4.5 : 1 of contrast.
- Make drawing code survive a tiny canvas.
- Write the README in the Markdown that `shared/markdown.js` renders for
  the notes: headings, paragraphs, lists, pipe tables, fenced code, inline
  code, bold, italics and links. A paragraph indented by two spaces is
  shown as a display equation, exactly as written. The `## Files` section
  is left out of the notes. `test/notes-tests.mjs` renders every README.
- Keep the header to the standard buttons and pills: on a phone it has
  to fit two rows. Wide tables scroll inside their window.
- Pages that don't use the shell set `data-space="Sustain"` on `<body>`
  (`data-space-mode="tap"` when Space toggles something, `"press"` when it does its work as
  it goes down, as the hurdy-gurdy's coup does, so that a tap doesn't keep it down) for the pedal
  button. The shell sets it from `space`.

### The guided tour

Every instrument has a tour of its physics: *Tour*, in the header just before How it works, opens a
card that goes through it in a few steps. Each step shows the views it is about, sets the
instrument up, plays a short phrase on the keys and says what to listen and look for, and why.
Ending the tour (✕, *Done*, Escape or leaving the page) puts back the views, the preset and every
setting the player had; the volume is never touched.

The tour is `<slug>/src/<slug>-tour.js`, loaded by the page after its main script
(`<script type="module" src="src/<slug>-tour.js"></script>`), and written with
`shared/tour.js`, whose header lists a step's fields:

```js
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('gongs', [
  {
    title: 'Harder: the crash',
    views: ['Spectrogram', 'Energy cascade'],
    preset: 'Tam-tam: thin, a big soft beater, off centre',
    set: { strike: 0.3 },
    play: [note('A3', { dur: 3, vel: 0.1 }), note('A3', { at: 3, dur: 5, vel: 1 }), { at: 8, set: { thick: 0.004 } }],
    text: `What to listen for, in the notes' Markdown…`,
  },
]);
```

- Write three to eight steps, from the README's "What to listen for": one idea each, the first
  the instrument at its plainest, then one effect at a time, each heard by contrast (soft then
  hard, off then on: a `{ at, set }` partway through a step). End on something worth playing.
- The first step is in words alone: what the instrument is and what to hear. A formula waits for a
  later step, or stays in the README.
- Keep the text to two short paragraphs (900 characters at most): the card is small, and on a
  phone it pushes the views down. Name what to look for in which view.
- A step starts from its `preset` (or the defaults) plus its `set`, by contract id
  (`shared/presets.js`), so a page with its own controls (the organ's console) is set up the
  same way. The controls in `set` are outlined while the step lasts.
- Play within the keys the instrument has (a historical compass unless its checkbox is in
  `set`), for 20 s at most a step; `{ at, pedal: true }` holds Space, on instruments with a pedal.

`test/tour-tests.mjs` checks every tour against its instrument and page: the views, presets,
parameters and their ranges, the keys and the lengths. `tools/new-instrument.mjs` copies the
template's, which is to be rewritten for the new instrument.

### Tests

Copy the pattern in `test/template-tests.mjs`. Each file is a plain Node
script that runs its tests with `test(name, fn)` from `test/suite.mjs` and
ends with `await done()`: it prints `ok`/`FAIL` lines and exits non-zero on
failure. Get the
engine class with `await loadEngine(INSTRUMENT)` (`tools/engine.mjs`) and the
model with the `wasmModel()` of `<slug>-wasm.js`: both are the C++, built as
WebAssembly. Check them against independent physics, written in the test
(a textbook formula, a first-principles solution), never against a JavaScript
copy of the same computation. Keep
the whole file under ~30 s. Aim for 10–25 tests that cover:

1. the model against independent physics;
2. tuning: every key within a few cents of its target (or, if the
   instrument is deliberately inharmonic, its intended frequencies);
3. the engine against the model (pitch, decay, spectral content);
4. each advertised effect (the hint text should be true);
5. sane output level, no NaNs, and silence after release. What an engine
   keeps between blocks once its notes are gone (a soundboard's modes, a
   filter) is settled to zero once a block (`forte/settle.h`): WebAssembly
   has no flush-to-zero, and on Intel and AMD processors a mode decaying
   through subnormal numbers costs up to a hundred times one that sounds.
   `native/tests/idle-tests.cpp` plays every instrument and waits a minute:
   nothing may grow, keep an offset or go on into subnormals (`all` as its
   argument does it for every preset);
6. CPU: a rough timing check that 10 voices render faster than real time
   by a healthy margin. Name it `CPU: …`: timing tests are skipped on CI
   (`process.env.CI`), whose shared machines are too slow and noisy to
   hold a desktop budget;
7. Quality: what Medium and Low trim (fewer voices, modes or partials,
   counted rather than timed), with the pitch and level kept.

`npm test` runs every suite in parallel (`tools/test-all.mjs`) and
reports all failures; `node tools/test-all.mjs <name>` runs a subset.
`npm run lint` finds names never used or never defined, other likely
mistakes (`npm run setup` installs it, once a clone), and new lines over 160
characters, where a text counts for 20 (`tools/long-lines.mjs`). Last it runs
`npm run types`: TypeScript reads `shared/` and the descriptors, with their
parameters and presets, against `shared/types.js` (`tools/tsconfig.json`). The code stays plain
JavaScript: what the check can't work out by itself, a JSDoc comment says. A page's own scripts
and the engines' `<slug>-wasm.js` aren't checked.

The page itself is checked by `node tools/check-pages.mjs <slug>`: in
headless Chromium at phone, tablet and desktop sizes, no console errors, no
sideways scrolling, and the controls by the keys, ⓘ buttons, "Default settings",
Tour and keys in place, and each tour taken from start to end on a computer and a phone (CI's
`pages` job runs it on every page).

### The picture a shared link shows

A link to the page shows a picture of it in Messages, Slack and social sites,
with the instrument's name and tagline. Once the instrument is ready (and
again when its page's look changes much):

```bash
node tools/make-previews.mjs <slug>      # → <slug>/preview.jpg + the tags in <slug>/index.html
```

It plays a chord on the page at 1200×630, the views alone above the keys, with
no text in them and the buttons hidden.
`node tools/make-previews.mjs --tags` rewrites only the tags (after a tagline
changes); `test/site-tests.mjs` checks both. Then run it for `index` too: the
front page's picture is made of sixteen instruments' pictures.

### Demos

`tools/render-<slug>.mjs` renders 4–8 short demos (3–10 s each) to
`examples/<slug>/NN-what-you-hear.wav`. Make each one isolate one effect,
A/B style. Make the first one the most musical: the landing page's
"Listen" button plays it. Then:

```bash
node tools/encode-examples.mjs <slug>     # → .m4a + examples/index.json
```

WAVs are git-ignored. Commit the `.m4a` files.

### The native port

Each instrument's physics is C++ (docs/PLUGINS.md), built as plugins (CLAP, VST3, AU,
standalone) and as WebAssembly, which the page, the tests and the tools play.
`tools/new-instrument.mjs` starts one from the template's:

```
native/instruments/<slug>/<slug>-model.*, <slug>-engine.*   the model and the engine
native/instruments/<slug>/<slug>-instrument.cpp              its InstrumentInfo: the tables with its engine
native/instruments/<slug>/<slug>-web.cpp                     the model functions the views and tests call
native/instruments/<slug>/<slug>-params.h, -info.cmake       generated from the descriptor (tools/gen-native-params.mjs)
native/instruments/<slug>/<slug>-contract.json               generated too: what saved songs rely on (tools/contract.mjs)
native/tests/states/<slug>-<version>.state                   what a release's plugin saved: the latest only, below 1.0
native/instruments/<slug>/reference.json                     its sound, summarised (tools/render-reference.mjs)
<slug>/wasm/<slug>.wasm                                      built by the wasm preset; committed
<slug>/src/<slug>-wasm.js                                    the WebAssembly as an engine class, and the model for the views
```

The contract lists each parameter's id, kind, range, step, scaling and default, the options of
a choice and the presets, in order: what a song saved in a DAW and its automation rely on.
Removing, renaming or changing any of those, or a preset's values, breaks such songs; adding
parameters, options at the end and presets at the end does not. `node tools/contract.mjs` lists
what a branch breaks and adds since `main`; the `tests` workflow warns about breaks while an
instrument is below 1.0 and, from 1.0 on, asks for a `major` release note. Your own presets and
shared links (`shared/presets.js`) name the same parameters, ranges and options, so the contract
keeps them working too; `native/tests/presets/` holds files as the site writes them, which the
plugin tests open and write byte for byte. The plugin tests load
every state in `native/tests/states/` into today's plugins; one that no longer loads is a break.
Below 1.0 an instrument keeps only its latest release's state, which the next release replaces
(nothing earlier has to keep working), and one that no longer loads is deleted, as the note says;
from 1.0 every release's is kept.

The descriptor's `wasm` field names the build; the shell fetches it and sends its bytes to the
worklet, which runs it. The engine takes all the parameters and computes its own per-note data
(`forte/background.h`). WebAssembly has no threads, so that data is built in place on a key's
first note; where that takes milliseconds, the page builds it with its own WebAssembly model and
sends it with the note (its `noteData`), as the vibraphone's bars and the piano's strings
(`vibraphone/src/vibraphone-wasm.js`; the piano also offers every key's ahead of its notes, for its
sympathetic strings). The views call the WebAssembly model, which the page awaits before drawing
(`const model = await wasmModel()`).

Every instrument follows the keyboard's tuning (`forte/tuning.h`): its `<slug>-params.h` has
`tuningOf(P)`, whose `ratio(key)` is the key's frequency over equal temperament's at A = 440 Hz,
exactly 1 at the defaults. Multiply the key's pitch target by it (a string's tension, a bar's cut,
a bell's profile then follow as they do for its note), leave what designs the instrument from the
key number alone, and rebuild the per-key data when the tuning changes. `test/tuning-tests.mjs`
plays every instrument retuned (A = 415 Hz, and a custom temperament) and checks it moves by the
cents its tuning gives, and not at all at the defaults.

Every engine follows the Quality setting (`forte::Quality` in `engine.h`): the page's choice or
the plugin's parameter, a device's and not the sound's, so it is no parameter of the instrument
and no preset carries it. High is the instrument as it always was, to the bit. Medium and Low
play less, least audible first: work nobody hears (partials past hearing or far under the
loudest, voices decayed to nothing), fewer partials or modes a voice, fewer voices at once (the
engine's own stealing, at `pick(MAX_VOICES, …, …)`), and optional physics lighter or off (the
sympathetic strings). Aim for Medium at about 60 % of High's cost in `node tools/bench.mjs <slug>`
and Low at about a third, and keep the pitch and a note's level. Read `quality` where a voice is
built, so a change applies to the notes that follow, and build per-key data in full, trimming it
for the voice. Say what each level trims in the README's `## Quality` section, and test it in
the suite (a `Quality: …` test that counts the voices or modes, not the time); `test/quality-tests.mjs`
checks every instrument's High is unchanged and its Medium and Low still play.

Strings that share a bridge can ring along with one another through `forte/sympathetic.h`: each
key's (or string's) lowest partials as a group, driven by the bridge signal of every voice and
group but its own, with its damper on or off. The piano, the electric grand and the harpsichord
use it; their engines say where their voices' bridge signals come from.

An engine that posts to its page posts `Message`s in C++ (`Engine::post`: a type, a key and up
to 30 float32 values); its `<slug>-wasm.js` turns them back into the page's messages, gathering
several into one where a message is bigger (`wasmEngine(I, { messages(m, engine) })`, which
returns null until it has one). The class keeps that function as `translate`, so the plugin's
window turns the plugin's messages into the same ones for its views (`shared/in-plugin.js`); a
translator that reads the engine's memory finds that data in the message's `data` instead (as
float64s, in the order it chooses), which the plugin copies out of the engine with the message:
the instrument's `native/instruments/<id>/<id>-views.cpp`, given to `forte_add_plugin` as
`VIEWS` (`native/plugin/site.h`; Huygens's and the springs' are the examples). A test suite that reaches into its engine (the bubble organ's
log, pool and constructor options) gets that through exports that take
`forte_engine(handle)`: see `bubbles/src/bubbles-wasm.js`. Messages carry float32, so a page
that compares a value from one with its own parameter maps it back (the carillon's wrapper
does). An instrument chaotic in some scripts only (the gongs' crashes) gives its descriptor a
`reference` that is a function of the script, with looser tolerances there.

When you change the physics:

```bash
node tools/gen-native-params.mjs <slug>        # after changing parameters or presets
cd native && cmake --build --preset wasm       # after changing the C++ (needs Emscripten, native/README.md)
node test/<slug>-tests.mjs                     # the tests, on the new build
node tools/render-reference.mjs <slug>         # when the sound is meant to change: save the new reference
```

`test/native-tests.mjs` (in `npm test`) fails if the generated files are stale; CI also fails
if the committed WebAssembly isn't what the source builds. Once the port is done, set
`plugin: { code, ready: true }` in `shared/registry.js` (`test/site-tests.mjs` checks it against
`native/instruments/`), so that its plugins are ready if they come back. A slug that is not a C++ identifier (`2dcft`) names its namespace there too
(`plugin: { code, ready: true, ns: 'cft' }`), which the generated tables then use.

### Going live

Add the instrument to `shared/registry.js` with `ready: true, version: '0.1.0'` and the
AU code from its descriptor (`plugin: { code }`, which then leaves the descriptor)
in one of the five sections (`phenomena` for physical phenomena, `devices` for the apparatus
physicists build to study them, `experimental`, `electric` or `traditional`), in the place it earns there: the most striking or best
known come first, and the README's table has the same order. Its `line` is what its card on the front page says: one sentence of 60
characters at most that anyone can follow; its `tagline` says more, for the search and shared links. Put the words people might look for it by, such as what sounds in it,
in `ALSO` (`shared/search.js`). Give it the `world` of what it is made of ("The look, and the worlds", above), and its page
the same: the template's is `molten`, in its `<body>`. Then add a note to `changes/` with a
`### <Name> (new)` section, which becomes its `CHANGELOG.md` entry when it is released. The landing page (its tabs and search) and
every menu pick it up, and `test/site-tests.mjs` checks that all of this
agrees. Then make its picture and tags for shared links (`node tools/make-previews.mjs <slug>`,
then `index`; see "The picture a shared link shows").

### Versions

Each instrument has its own semantic version, kept in the registry, and
Forte has one (`FORTE_VERSION` and `package.json`) for `shared/`, the
landing page and the tools. Versions change only when `main` is released
to `live`, the branch the site is published from (`CLAUDE.md`). A change
adds a note to `changes/` instead (`changes/README.md`): MINOR for new
features or changes to the sound or parameters, PATCH for fixes that leave
the intended sound alone. `tools/release.mjs` turns the notes into
`CHANGELOG.md` entries and bumps the versions. Run every test file, check
the page in a browser (audio, MIDI, presets, views, narrow-screen layout),
and push.
