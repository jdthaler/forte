# a site review: pages play sooner on a first visit, views that work alone, a Huygens release without its buzz

### Forte (patch)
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

### 2d CFTs (patch)
- The Spectrum and the Spectrogram mark the ring's lines when no other view is on, and the page opens a quarter of a second
  sooner: it works out what its first ring plays once a view shows it.

### Carillon (patch)
- The Spectrum and the Spectrogram mark the bell's partials and its strike note when no other view is on.

### Huygens Keyboard (minor)
- **A key let go fades whole.** A thin buzz stayed behind at the held note's level while the note under it died away, for about
  nine release times: a quarter of a second at the default, and up to nine seconds on the slow pads. The band-limiting of
  each lamp's reset left half of its correction out of the keyer.

### Pipe Organ (patch)
- The loop of pressure against flow at the mouth draws when it is the only view on. It said "play a key" whatever was
  played, unless the jet was on too.

### Quantum Keyboard (patch)
- The Spectrum and the Spectrogram mark the packet's lines when no other view is on.
