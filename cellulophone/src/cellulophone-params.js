// cellulophone-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;

export const GROUPS = [
  {
    title: 'Discs',
    params: [
      { id: 'disc', label: 'Disc', type: 'select', def: '54',
        options: [['54', '54 slots on the C ring, as built'], ['216', '216 slots on the C ring (four times as fine)'], ['864', '864 slots on the C ring (sixteen times as fine)']],
        shortLabels: ['54 slots', '216', '864'],
        hint: 'One disc an octave carries the twelve semitones as twelve rings of slots, and a ring sounds its slots times the disc’s turns a second. Slots come in whole numbers, so every ring but the one the motor is set by (A) is a little out of tune: up to 12 ¢ on Toulon’s 54-slot disc, "permanently out of tune", as Tom Rhea put it. A finer disc rounds closer.' },
      { id: 'slot', label: 'Slot width', min: 0.02, max: 0.9, def: 0.06, step: 0.005, log: true, fmt: (v) => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)} % of the pitch`,
        hint: 'How wide each slot is, as a fraction of the distance from one slot to the next. The slot is the window’s scanning aperture: it averages the screen over its width, which dulls the harmonics (each by sinc(n × width)) and lets more light through. Narrow is bright and faint; wide is dull and loud; at 100 % the disc would be all open and silent.' },
      { id: 'wear', label: 'Slot-cutting error', min: 0, max: 0.02, def: 0.0015, step: 0.0005, fmt: (v) => `${(v * 100).toFixed(2)} % of the pitch`,
        hint: 'How far each slot’s width and place stray from the pattern, as a fraction of the slot pitch. A slot is only a small part of the pitch wide, so a small error in its width changes its light a lot: 0.15 % of the pitch is 2.5 % of the light of a slot 6 % wide. The errors come round once a turn (0.3 times a second on the lowest disc, 77 on the highest), so they add sidebands around every note: a grain in the bass, a buzz in the treble.' },
      { id: 'hunt', label: 'Motor hunting', min: 0, max: 20, def: 1, step: 0.1, fmt: (v) => (v < 0.05 ? 'steady' : `±${v.toFixed(1)} ¢`),
        hint: 'How far the motor’s speed swings about its mean, about once a second. Every disc is geared to it, so the whole instrument wavers together, in tune with itself. Pitch bend turns the motor’s speed too, as fast as the discs’ inertia lets it.' },
    ],
  },
  {
    title: 'Screens',
    params: [
      { id: 'screen', label: 'Screen', type: 'select', def: 'flute', perform: true,
        options: [['sine', 'Sine: a pure tone'], ['flute', 'Flûte'], ['clarinet', 'Clarinette: odd harmonics'], ['oboe', 'Hautbois'], ['horn', 'Trompe de chasse'], ['violin', 'Violon'], ['voix', 'Voix humaine'], ['octaves', 'A screen for each octave']],
        hint: 'The screen in each window: a transparent plate whose clearness across the window is one period of the wave. The light through it, and so the photocell’s current, follows the drawing. The stops turned a disc of screens to bring another series into the windows. With a screen for each octave, every disc has its own, as Tom Rhea noted the design allowed: seven timbres on one keyboard here.' },
      { id: 'push', label: 'Key pushed back (timbre)', min: 0, max: 1, def: 0, step: 0.01, perform: true, fmt: pct,
        hint: 'How far the keys are pushed back from the player (the mod wheel; MPE slide moves one key). As Toulon’s key moves back it slides a second screen into its beam, drawn with the tones of several instruments side by side. The one here is ours: a slit that narrows over the clearest part of the first. Stacked screens multiply, so the light comes in shorter flashes: brighter and buzzier. Less light gets through on average, but each flash still swings from dark to clear, so the note keeps its loudness.' },
      { id: 'tremolo', label: 'Tremolo screen', min: 0, max: 1, def: 0, step: 0.01, perform: true, fmt: (v) => (v < 0.005 ? 'off' : pct(v)),
        hint: 'A slotted screen turning in the beam, which Toulon meant for the hunting horn’s pulsing tone: how much of the light it cuts at its darkest. 0 keeps it out of the beam.' },
      { id: 'tremRate', label: 'Tremolo rate', min: 4, max: 12, def: 9, step: 0.1, fmt: (v) => `${v.toFixed(1)} Hz`,
        showIf: (P) => P.tremolo > 0,
        hint: 'How many times a second the tremolo screen cuts the light: "8 or 10 per second" in the patent.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How hard the computer keys go down.' },
      { id: 'keyTouch', label: 'Key touch (depth screen)', min: 0, max: 1, def: 0.7, step: 0.01, fmt: pct,
        hint: 'How much the depth of a key sets its loudness. Pressing a key down moves a screen whose clearness grows evenly with depth into its beam: a light touch lets little light through. Aftertouch presses the key deeper. At 0 every key lets its full beam through.' },
      { id: 'mirror', label: 'Mirror travel', min: 1, max: 40, def: 8, log: true, fmt: (v) => `${v.toFixed(v < 10 ? 1 : 0)} ms`,
        hint: 'How long a key’s little mirror takes to tilt across its beam and send it to the photocell (a quick key, a little less). The light grows as the mirror’s edge sweeps over the round spot: quick is a click as the note’s steady light arrives, slow is a soft swell in and out.' },
      { id: 'damping', label: 'Damping arcs (piano)', min: 0, max: 10, def: 0, step: 0.05, perform: true, fmt: (v) => (v < 0.025 ? 'off' : `${v.toFixed(1)} s`),
        hint: 'Toulon’s screen for a piano’s tone: lowering a key starts a disc whose slot narrows along its one turn. This is the time of that turn. The slot’s shape is read off the patent’s drawing: the note starts with an accent, drops by about 4 dB in the first twentieth of the turn, holds, then fades to nothing. Off sustains like an organ.' },
    ],
  },
  {
    title: 'Light and cell',
    params: [
      { id: 'lamp', label: 'Lamps', type: 'select', def: 'battery',
        options: [['battery', 'On batteries: a steady light'], ['50', 'On the mains, 50 Hz (Paris)'], ['60', 'On the mains, 60 Hz']],
        shortLabels: ['Batteries', '50 Hz', '60 Hz'],
        hint: 'The four tungsten lamps that light the discs. On alternating current the filament cools a little between the peaks, so its light ripples at twice the mains frequency (about 5 % at 50 Hz): every held note brings a 100 Hz hum with it, and sidebands 100 Hz either side.' },
      { id: 'cell', label: 'Photocell', type: 'select', def: 'potassium',
        options: [['potassium', 'Potassium (Toulon’s choice)'], ['selenium', 'Selenium (the cell Toulon ruled out)']],
        hint: 'What turns each octave’s light into current. A potassium cell answers at once and in proportion: the "cell without inertia" the patent asks for. Selenium answers slowly (part of it over 30 ms) and as the 0.6 power of the light, so its notes are muffled, swell in late and growl together when they share a cell.' },
    ],
  },
  {
    title: 'Amplifier and loudspeaker',
    params: [
      { id: 'drive', label: 'Valve amplifier drive', min: 0, max: 1, def: 0.15, step: 0.01, fmt: pct,
        hint: 'How hard the photocell’s tiny current drives the valve amplifier. A valve’s curve bends, more one way than the other. So the notes of a chord make sum and difference tones, faint at first and plain at full drive, where the peaks are rounded off too. A single note gains a little second harmonic.' },
      { id: 'speaker', label: 'Loudspeaker', type: 'select', def: 'cone',
        options: [['cone', 'Moving-coil cone (Rice and Kellogg, 1925)'], ['horn', 'Horn loudspeaker'], ['none', 'None: the amplifier’s output']],
        shortLabels: ['Cone', 'Horn', 'None'],
        hint: 'A cone in a baffle answers from its resonance near 90 Hz up to where its paper stops moving as one, near 4.5 kHz. A horn starts higher (its flare’s cut-off near 180 Hz) and its driver’s diaphragm rings near 2.2 kHz. Without one, the lowest notes keep their fundamentals.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: pct },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Toulon’s screens', [
    { name: 'Flûte, as built: the 54-slot disc', p: {} },
    { name: 'A pure sine screen', p: { screen: 'sine' } },
    { name: 'Clarinette: the odd harmonics', p: { screen: 'clarinet' } },
    { name: 'Hautbois: a thin, nasal reed', p: { screen: 'oboe' } },
    { name: 'Trompe de chasse with its tremolo', p: { screen: 'horn', tremolo: 0.6, tremRate: 9 } },
    { name: 'Violon: every harmonic, bright and buzzing', p: { screen: 'violin' } },
    { name: 'Voix humaine, slow tremolo', p: { screen: 'voix', tremolo: 0.3, tremRate: 6 } },
    { name: 'Seven timbres: a screen for each octave', p: { screen: 'octaves' } },
    { name: 'Piano: the damping arcs', p: { screen: 'violin', damping: 2.5, mirror: 3 } },
  ]),
  ...under('Voices to play', [
    { name: 'Electric vibes: a sine that fades and throbs', p: { screen: 'sine', damping: 4.5, tremolo: 0.75, tremRate: 5.5, mirror: 2, disc: '864', keyTouch: 0.9 } },
    { name: 'Stage piano: a Flûte that dies away, warm valves', p: { damping: 3.5, drive: 0.6, mirror: 1.5, keyTouch: 1, tremolo: 0.4, tremRate: 4.5, push: 0.25 } },
    { name: 'Choir: Voix humaine on slow mirrors', p: { screen: 'voix', mirror: 40, hunt: 7, tremolo: 0.12, tremRate: 4.5, slot: 0.15 } },
    { name: 'String machine: a Violon that wanders', p: { screen: 'violin', mirror: 40, hunt: 6, tremolo: 0.2, tremRate: 6, slot: 0.12, drive: 0.4 } },
    { name: 'Fuzz bass: Clarinette, valves at full drive', p: { screen: 'clarinet', push: 0.8, drive: 1, speaker: 'none', mirror: 2, keyTouch: 0.3 } },
    { name: 'Plucked and nasal: a short, bright Clarinette', p: { screen: 'clarinet', damping: 1.4, mirror: 1, push: 0.9, drive: 0.5, slot: 0.03 } },
    { name: 'Musical box: short sine flashes', p: { screen: 'sine', damping: 0.9, mirror: 1, push: 0.5, disc: '864' } },
    { name: 'Marimba of light: a sine, quickly damped', p: { screen: 'sine', damping: 0.4, mirror: 1 } },
    { name: 'Harp of light: notes that close like shutters', p: { damping: 1.5, mirror: 2 } },
    { name: 'Clavecin: narrow slots, plucked by a mirror', p: { screen: 'violin', slot: 0.03, damping: 0.8, mirror: 1, push: 0.4, drive: 0.3 } },
    { name: 'Voix humaine, pushed back: a closed-mouth choir', p: { screen: 'voix', push: 0.8, tremolo: 0.25, tremRate: 5.5, mirror: 20 } },
  ]),
  ...under('Discs and motor', [
    { name: 'In tune: a disc sixteen times as fine', p: { disc: '864' } },
    { name: 'Clarinettes in meantone, on a disc cut to fit', p: { disc: '864', temperament: 'meantone', screen: 'clarinet', slot: 0.1, mirror: 15 } },
    { name: 'A badly cut disc on a steady motor', p: { wear: 0.018, hunt: 0, screen: 'sine' } },
    { name: 'A motor that hunts: 20 ¢ each way, together', p: { screen: 'sine', hunt: 20, disc: '864' } },
    { name: 'A worn disc on a hunting motor', p: { wear: 0.01, hunt: 8 } },
    { name: 'Falling to bits: worn slots, a lurching motor', p: { screen: 'octaves', wear: 0.018, hunt: 18, lamp: '50', drive: 0.6, tremolo: 0.4, tremRate: 4 } },
  ]),
  ...under('Slots, light and cell', [
    { name: 'Wide slots: dull and loud', p: { screen: 'oboe', slot: 0.3 } },
    { name: 'Key pushed right back: a flute turned to a reed', p: { push: 1 } },
    { name: 'Keys pushed back: a sine cut into flashes', p: { screen: 'sine', push: 1 } },
    { name: 'Slots half the pitch: every even harmonic gone', p: { screen: 'oboe', slot: 0.5 } },
    { name: 'Slots a third the pitch: the 3rd harmonic gone', p: { screen: 'oboe', slot: 0.333 } },
    { name: 'Slots nine-tenths open: bright as narrow ones', p: { screen: 'violin', slot: 0.9 } },
    { name: 'Slow mirrors: a choir that swells in and out', p: { screen: 'voix', mirror: 40, tremolo: 0.2, tremRate: 5 } },
    { name: 'Flutter: the tremolo at 12 a second, full depth', p: { screen: 'clarinet', tremolo: 1, tremRate: 12 } },
    { name: 'Chopped light: the beam cut eight times a second', p: { screen: 'violin', tremolo: 1, tremRate: 8, drive: 0.5, mirror: 2, push: 0.4 } },
    { name: 'Lamps on the Paris mains: a 100 Hz hum', p: { lamp: '50' } },
    { name: 'A selenium cell (the one Toulon ruled out)', p: { cell: 'selenium' } },
    { name: 'Selenium and pure tones: a growl under chords', p: { screen: 'sine', cell: 'selenium', disc: '864', hunt: 0 } },
  ]),
  ...under('Amplifier and loudspeaker', [
    { name: 'Horn loudspeaker, driven hard', p: { screen: 'horn', speaker: 'horn', drive: 0.7 } },
    { name: 'No loudspeaker: the amplifier’s output', p: { screen: 'violin', slot: 0.02, speaker: 'none' } },
    { name: 'Old film soundtrack: selenium, mains hum, a horn', p: { screen: 'voix', cell: 'selenium', lamp: '50', speaker: 'horn', hunt: 6, wear: 0.005 } },
    { name: 'All Toulon ruled out: selenium, mains, wear', p: { cell: 'selenium', lamp: '50', slot: 0.15, wear: 0.02, hunt: 5, screen: 'oboe' } },
  ]),
];
