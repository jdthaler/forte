# idle instruments cost nothing, and the Ondes Martenot’s growing offset

### Forte (patch)
- `tools/release.mjs` refuses an option it doesn’t know, which made the release until now.

### Harpsichord (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Pipe Organ (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Free-Reed Organ (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Kalimba (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  10 % of a core and more, now 0.3 %.

### Hydraulis (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Clavichord (patch)
- **Without the soundboard, a chord no longer spikes**: the two sides shared one high-pass, scaled by the
  chord’s left-right ratio, which ran away wherever the notes cancelled (up to 260 times full scale,
  held by the limiter). Each side now has its own.
- Costs nothing more once its notes have died away.

### Timpani and Tabla (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Marimba and Xylophone (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Tubular Bells (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Fortepiano (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  100 % of a core ten seconds after the last note, now 0.05 %.

### Electric Grand (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  5 % of a core, now 0.15 %.

### Tine Piano (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  13 % of a core, now 0.2 %.

### Reed Piano (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  13 % of a core, now 0.2 %.

### Tangent Clavier (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  3 % of a core, now 0.03 %.

### Sticky-Pad Piano (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  8 % of a core, now 0.2 %.

### Telharmonium (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Ondes Martenot (minor)
- **No more creeping offset** (issue 394, thank you Basic-hash): the palme’s highest strings gained a
  little at 0 Hz each time round, so after any note an inaudible offset grew without end, past full
  scale within a minute at 44.1 kHz. Every string’s loop now loses at every frequency, and the highest
  ones ring for the time set. The amplifier’s output transformer (a 10 Hz high-pass) keeps the
  detector’s own offset from the diffuseurs; the lowest A is half a decibel quieter for it.
- Costs nothing more once its notes have died away.

### Cellulophone (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  3 % of a core, now 0.6 %.

### Viola Organista (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Glass Armonica (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Clavicylinder (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  18 % of a core, now 0.3 %.

### Hurdy-Gurdy (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Clavecin électrique (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Steam Calliope (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Singing Arc (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Cristal Baschet (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Huygens Keyboard (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### Wind Harp (patch)
- **Rests once its notes have died away**: on Intel and AMD processors what rang on in silence cost
  5 % of a core after three minutes, now 0.1 %.

### TESS (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).

### CUORE (patch)
- Costs nothing more once its notes have died away (on Intel and AMD processors).
