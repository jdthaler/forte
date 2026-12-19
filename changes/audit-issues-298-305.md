# the November audit's open issues

### Forte (patch)
- **Every control has an ⓘ:** the 82 that had none now say what they do to the sound, each checked against its engine, and a test fails on a control added without one (#299). The template's Velocity has one too.
- **Back closes the front page's overlays:** About Forte, All Plugins and Credits each get a history entry of their own when opened from the page, so Back (a phone's above all) closes the overlay instead of leaving the site; closing one by its ×, its backdrop or Escape steps back over that entry, so none is left behind (#302).
- **The header's waves stop drawing once scrolled out of sight**, and start again when they come back (#303).
- **Combinations and the Credits have a sharing preview:** a picture and its tags, as every instrument has, made by `tools/make-previews.mjs` and checked by the site tests (#301).
- **A spectrogram's mode ticks sit just inside the picture**, clear of the frequency labels beside it, which they covered on the Gong Keyboard (#304).
- **The handle that shares the height between the views and the controls is 36 px tall for a finger**, reaching up over the views' edge (not down over the bar's buttons), and so is each part's link on Combinations; neither looks any different (#305).

### Singing Voice (minor)
- **The upper fold's damping ratio while the folds touch is 1.6:** the model's own rule (Ishizaka and Flanagan's), and its write-up, raise each ratio by 1 when the folds meet, from 0.6, but the code had 1.9. The voice is a touch brighter, by up to 5 % in spectral centroid, with its level within half a decibel (#298).

### Trautonium (minor)
- **No more DC in the output:** the mixture leaves through an output transformer, a first-order high-pass at 10 Hz. The formant circuits, which every discharge rings on the same side, left a held note off centre by up to 5 % of its peak at C4 and 29 % at C6; now by under 0.2 %, with the lowest A down half a decibel. A test checks it on every preset (#300).

### Ribbon Piano (patch)
- ⓘ hints for the 16 controls that had none.

### Tonewheel Organ (patch)
- ⓘ hints for the 17 controls that had none.

### Tine Piano (patch)
- ⓘ hints for the 10 controls that had none.

### Huygens Keyboard (patch)
- ⓘ hints for the 10 controls that had none.

### Black-Hole Keyboard (patch)
- ⓘ hints for the 4 controls that had none.

### Harpsichord (patch)
- ⓘ hints for the 3 controls that had none.

### Electric Grand (patch)
- ⓘ hints for the 2 controls that had none.

### Reed Piano (patch)
- ⓘ hints for the 2 controls that had none.

### Quantum Keyboard (patch)
- ⓘ hints for the 2 controls that had none.

### Tangent Clavier (patch)
- An ⓘ hint for Mute engaged.

### Viola Organista (patch)
- An ⓘ hint for Treadle rate.

### Vibraphone (patch)
- An ⓘ hint for the computer keys' Velocity.

### Carillon (patch)
- An ⓘ hint for the computer keys' Velocity.

### Celesta (patch)
- An ⓘ hint for the computer keys' Velocity.

### Kalimba (patch)
- An ⓘ hint for the computer keys' Velocity.

### Steel Pan (patch)
- An ⓘ hint for the computer keys' Velocity.

### Marimba and Xylophone (patch)
- An ⓘ hint for the computer keys' Velocity.

### Gamelan (patch)
- An ⓘ hint for the computer keys' Velocity.

### Cimbalom (patch)
- An ⓘ hint for the computer keys' Velocity.

### Tubular Bells (patch)
- An ⓘ hint for the computer keys' Velocity.

### Magnetic Resonator Piano (patch)
- An ⓘ hint for the computer keys' Velocity.

### Gong Keyboard (patch)
- An ⓘ hint for the computer keys' Velocity.

### Spring Keyboard (patch)
- An ⓘ hint for the computer keys' Velocity.

### Star Keyboard (patch)
- An ⓘ hint for the computer keys' Velocity.

### Ringing Planets (patch)
- An ⓘ hint for the computer keys' Velocity.
