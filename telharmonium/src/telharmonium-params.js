// telharmonium-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const pct = (v) => `${(v * 100).toFixed(0)} %`;
const time = (v) => (v < 1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} ms` : `${v.toFixed(1)} s`);
const hz = (v) => (v < 1000 ? `${v.toFixed(0)} Hz` : `${(v / 1000).toFixed(2)} kHz`);
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

// The eight harmonic buses of a manual, each with its stop: an impedance rheostat of induction coils
// that the player cuts in or out with knife switches (0: the bus open; 8: the full switch).
const HARMONICS = ['ground tone', 'octave', 'twelfth', 'fifteenth', 'seventeenth', 'nineteenth', 'flat twenty-first', 'twenty-second'];
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const stops = (prefix, defs, manual) => defs.map((def, i) => ({
  id: `${prefix}${i + 1}`, label: `${ORD[i]} (harmonic: ${HARMONICS[i]})`, min: 0, max: 8, def, step: 1,
  fmt: (v) => (v < 0.5 ? 'off' : `${v.toFixed(0)} of 8`),
  hint: i === 0
    ? `The stop on ${manual}’s bus of ground tones: every key’s own alternator flows through it. Each step cuts out induction coils, 3 dB louder a step; 8 is the full switch. With the ground tone off, the harmonics above still make the note’s pitch heard: the ear supplies the low note, the phantom the organ builder Robert Hope-Jones heard in it. (The receivers’ magnets make a little of it too, far below the harmonics.)`
    : `The stop on ${manual}’s bus of ${ORD[i]} harmonics: the alternators with ${i + 1} times the teeth of each key’s own (${i === 1 || i === 3 || i === 7 ? 'its octaves, from' : 'a just interval above it, on'} the same pitch-shaft), all through one coil. Each step is 3 dB; 0 opens the bus. The softer the stop, the more each note on the bus robs the others.`,
}));

export const GROUPS = [
  {
    title: 'Pitch-shafts',
    params: [
      { id: 'shafts', label: 'Pitch-shafts', type: 'select', def: 'twelve', options: [['twelve', 'Twelve, as Cahill designed'], ['eight', 'Eight, as built in 1906 (no C♯, F♯, G♯, B shafts)']],
        hint: 'Every key’s alternators sit on one of twelve steel shafts, one a pitch class, geared to the motor. Only eight were ever built (C, D, E♭, E, F, G, A, B♭): the missing notes were played from the alternators that make the just major thirds of A, D, E and G, so C♯, F♯, G♯ and B sound 13.7 ¢ flat of equal temperament. The scales of F and B♭ major use none of them.' },
      { id: 'intonation', label: 'Intonation', type: 'select', def: 'tempered', perform: true, options: [['tempered', 'Equal temperament: each key its own shaft'], ['pierce', 'Pierce’s just thirds: from the held key’s shaft']],
        shortLabels: ['Equal', 'Just'],
        hint: 'The twelve shafts are geared in equal temperament, but each also carries its note’s 5th and 7th harmonics, a just major third and a just minor seventh above. Edwin Hall Pierce played thirds and sevenths on the keybanks wired to those: here a key a major third (or a minor seventh) above a key already held sounds from that key’s shaft, 5 : 4 (or 7 : 4), 13.7 ¢ flatter (31 ¢) than tempered. Fifths stay tempered, as Cahill and Pierce left them.' },
      { id: 'top', label: 'Highest alternator (for the harmonics)', min: 1000, max: 16000, def: 4000, log: true, fmt: hz,
        hint: 'The fastest alternator a shaft carries for the harmonics. Harmonics above it don’t exist, so high notes have fewer of them and the top octave is a bare sine (each key keeps its own alternator): the 1906 machine reached about 4 kHz (McAllister). Carry the shafts on to hear every key with all eight.' },
      { id: 'tooth', label: 'Rotor-tooth error', min: 0, max: 0.1, def: 0.02, step: 0.001, fmt: (v) => `${(v * 100).toFixed(1)} %`,
        hint: 'How far the alternators’ rotor teeth are from the curve that makes a pure sine: the flux’s third harmonic, as a fraction of its fundamental. Cahill milled the teeth until the waves were "very nearly sinusoidal"; a little is left, and it adds a twelfth above every alternator: faint in the treble, stronger in the bass, where the receivers answer the twelfth far better than the note.' },
      { id: 'voicing', label: 'Field voicing', min: 0, max: 1, def: 0.9, step: 0.01, fmt: pct,
        hint: 'How far the rheostats on the alternators’ field coils make up for the receivers: Cahill set each alternator’s output "to compensate for the tendency of receiver diaphragms to produce some tones at different volumes". The 1906 diaphragm rings near 1 kHz and answers the bass weakly, and a horn’s mouth lets little bass out; at 100 % its response is undone, at 0 the bass is thin and the notes near 1 kHz stand out.' },
    ],
  },
  {
    title: 'Motor and buses',
    params: [
      { id: 'droop', label: 'Motor’s speed droop', min: 0, max: 60, def: 6, step: 0.1, fmt: (v) => `${v.toFixed(1)} ¢`,
        hint: 'How much the 185 hp motor slows under the alternators’ electrical load, were ten notes to draw their full current with every stop out. They rob one another, so in fact ten notes come to about 40 % of it, and with the opening stops to 6 %. All the shafts are geared to it, so the whole instrument sags flat in tune with itself under big chords and comes back when they let go: "frequently the whole machine ran too slow, drifting down in pitch."' },
      { id: 'flywheel', label: 'Flywheel (time constant)', min: 0.2, max: 30, def: 3, log: true, fmt: time,
        hint: 'How quickly the massive shafts follow a change in the motor’s torque: their inertia over the motor’s drooping torque. The pitch sags and recovers this slowly, and pitch bend, which turns the motor’s field rheostat, takes as long to arrive.' },
      { id: 'robbing', label: 'Bus load (robbing)', min: 0, max: 1, def: 0.15, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'The impedance of a bus’s transformer coil over one alternator winding’s. Every key on a bus shares that coil, so each note added takes current from the others: a many-toned chord can be softer than a single note. Cahill called it robbing. A soft stop adds to the coil, so it robs more.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.8, step: 0.01, fmt: (v) => v.toFixed(2), hint: 'How fast the computer keys go down. It counts as far as the key touch lets it.' },
      { id: 'keyTouch', label: 'Key touch', min: 0, max: 1, def: 0.5, step: 0.01, fmt: pct,
        hint: 'How much a key’s speed sets its loudness, through an induction coil in each key’s circuit (the third Telharmonium’s touch control, 1911). At 0 every key switches its alternators in at full strength, as the relays of 1906 did; aftertouch presses a key further in.' },
      { id: 'split', label: 'Melody manual from', min: 36, max: 96, def: 60, step: 1, fmt: (v) => noteName(v),
        hint: 'Keys from here up play Manual II, the melody: its own eight stops, its own line and its own receivers. The keys below play Manual I, the accompaniment. In New York the two went out on separate lines, which let each be louder and balanced on its own.' },
      { id: 'tau', label: 'Circuit lag (time constant L/R)', min: 0.5, max: 40, def: 4, log: true, fmt: (v) => `${v.toFixed(1)} ms`,
        hint: 'The inductance over the resistance of the alternators’ windings and the buses. Switching a sine into such a circuit leaves a decaying offset, as large as the wave at the instant the relay closes: the "explosive puffs" with which every note began. Longer is a heavier thump and a fuller bass; short thins the bass below 1/(2π L/R).' },
      { id: 'contact', label: 'Relay contacts (closing time)', min: 0, max: 20, def: 6, step: 0.1, fmt: (v) => (v < 0.05 ? 'instant' : `${v.toFixed(1)} ms`),
        hint: 'How long a relay’s knife blades take to slide fully into their jaws, and to part again. While they engage the winding’s circuit follows them; faster than its time constant, the switch leaves the offset at full size and its edge rings the receivers’ diaphragms like "the rap of a metal mallet". Instant is a perfect switch.' },
      { id: 'draws', label: 'Relay draws (harmonics up to)', min: 1, max: 8, def: 8, step: 1, fmt: (v) => (v < 1.5 ? 'the ground tone alone' : `the ${ORD[Math.round(v) - 1]} (${HARMONICS[Math.round(v) - 1]})`),
        hint: 'How many of its eight alternators a key’s relay switches onto the buses, from the ground tone up: fewer, a purer and duller note, whatever the stops say. A note’s own slide sets its own, and a held key’s relay opens or closes those blades as it changes, each with its click.' },
    ],
  },
  { title: 'Manual I stops (accompaniment)', bank: true, params: stops('a', [8, 5, 3, 2, 1, 0, 0, 0], 'Manual I') },
  { title: 'Manual II stops (melody)', bank: true, params: stops('m', [6, 8, 7, 6, 5, 4, 2, 3], 'Manual II') },
  {
    title: 'Swell and line',
    params: [
      { id: 'swell', label: 'Swell pedal', perform: true, min: 0, max: 1, def: 0.6, step: 0.01, fmt: pct,
        hint: 'The electrical swell: a brush on a foot pedal that cuts 48 induction coils in or out of the circuit (MIDI CC11; the mod wheel opens it from here).' },
      { id: 'cable', label: 'Line', type: 'select', def: 'cable', options: [['cable', 'Telephone cable under the streets (#19 gauge)'], ['open', 'Open wire on poles (long distance)']],
        shortLabels: ['Cable', 'Open wire'],
        hint: 'What carries the music from the switchboards to the listener. A city cable is mostly resistance and capacitance, so it loses the highs quickly with distance; open wire on poles is heavy copper far apart, and carries them almost as well as the lows.' },
      { id: 'distance', label: 'Distance', perform: true, min: 0, max: 250, def: 0, step: 0.1, fmt: (v) => (v < 0.05 ? 'in the hall' : `${v.toFixed(1)} km`),
        hint: 'How far the receivers are down the line: 0 is in Telharmonic Hall. The line is the telegrapher’s line, solved exactly: resistance and inductance along it, capacitance across it. The output transformer’s tap makes up the loss at 300 Hz (lifting nothing more than 6 dB), so a short line changes the tone, and a long city cable fades the music away, as it did. Cahill sent music over more than 160 km of open wire in 1904.' },
    ],
  },
  {
    title: 'Receivers',
    params: [
      { id: 'receiver', label: 'Receiver', type: 'select', def: 'telephone', options: [['telephone', 'Telephone receiver, Cahill’s thin diaphragm (1906)'], ['arthur', 'Arthur T. Cahill’s receiver (1911)']],
        shortLabels: ['1906', '1911'],
        hint: 'A telephone receiver: a soft-iron diaphragm pulled by a coil around a permanent magnet. Cahill thinned it to 1/100 inch: a 5 cm disc of it rings near 1 kHz, so it is soft above. Arthur Cahill’s had a diaphragm ten times the area and three times as thick, near 300 Hz.' },
      { id: 'magnet', label: 'Receiver magnet', min: 10, max: 2000, def: 200, log: true, fmt: (v) => `${v.toFixed(0)}×`,
        hint: 'The permanent magnet’s flux, as the coil current that would match it, in units of one harmonic at a full stop. The pull goes as the square of the total flux, so the signal adds its own square: sum and difference tones that grow with the music, the "growling" of loud bass chords. A strong magnet keeps it linear.' },
      { id: 'horn', label: 'Horn length', min: 0, max: 3, def: 1.8, step: 0.01, fmt: (v) => (v < 0.005 ? 'no horn' : `${v.toFixed(2)} m`),
        hint: 'The paper horn on each receiver: a cone five or six feet long, which loads the diaphragm and carries the bass. It resonates on every multiple of c/2L (a complete cone, like a pipe open at both ends), and lets the highs out of its mouth. 0 is the bare receiver: with no horn to load it, the diaphragm rings on near its own pitch after every note.' },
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

const both = (v) => Object.fromEntries(v.flatMap((x, i) => [[`a${i + 1}`, x], [`m${i + 1}`, x]]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Telharmonic Hall, 1906: flute and oboe', p: {} },
    { name: 'Soft flutes that answer the touch', p: { a2: 4, a3: 1, a4: 0, a5: 0, m1: 8, m2: 6, m3: 2, m4: 1, m5: 0, m6: 0, m7: 0, m8: 0, keyTouch: 1, contact: 12, tau: 1 } },
    { name: 'Cello left hand, flute right', p: { a1: 6, a2: 8, a3: 7, a4: 7, a5: 6, a6: 6, a7: 5, a8: 5, m1: 8, m2: 3, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0 } },
    { name: 'Sine bass, clarinet melody', p: { a2: 2, a3: 0, a4: 0, a5: 0, m1: 8, m2: 0, m4: 0, m5: 6, m6: 0, m7: 5, m8: 0 } },
    { name: 'Octaves only: a cool, clear organ', p: { a2: 7, a3: 0, a4: 6, a5: 0, a8: 5, m1: 8, m2: 7, m3: 0, m5: 0, m6: 0, m7: 0, m8: 5, top: 16000 } },
    { name: 'Power chord: harmonics 2 and 3, a weak magnet', p: { a1: 0, a2: 8, a3: 8, a4: 0, a5: 0, m1: 0, m3: 8, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0, magnet: 15 } },
    { name: 'Sub bass: Arthur Cahill’s receiver on a 3 m horn', p: { a2: 2, a3: 0, a4: 0, a5: 0, m1: 8, m2: 2, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0, receiver: 'arthur', magnet: 150, horn: 3, swell: 0.2, tau: 1 } },
    { name: 'Glass: ground tone and three octaves up', p: { a2: 0, a3: 0, a4: 0, a5: 0, a8: 6, m1: 8, m2: 0, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 6, top: 16000, tau: 0.5, contact: 12, keyTouch: 1 } },
  ]),
  ...under('Imitating the orchestra', [
    { name: 'Pure ground tone (sine alternators)', p: { ...both([8, 0, 0, 0, 0, 0, 0, 0]), tooth: 0 } },
    { name: 'Clarinet: the odd harmonics', p: both([8, 0, 7, 0, 5, 0, 4, 0]) },
    { name: 'Horn, with the seventh harmonic (1907)', p: both([7, 8, 8, 7, 6, 5, 5, 4]) },
    { name: 'Cello: every harmonic, falling', p: both([6, 8, 7, 7, 6, 6, 5, 5]) },
    { name: 'Flute over clarinets: two pure colours', p: { a2: 0, a3: 7, a4: 0, a5: 4, m1: 8, m2: 4, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0 } },
    { name: 'Bassoon: the third harmonic strongest', p: { a1: 4, m1: 4, a2: 7, m2: 7, a3: 8, m3: 8, a4: 6, a5: 3, m5: 3, a6: 1, m6: 1, m7: 0, m8: 0 } },
  ]),
  ...under('The machines, 1901 to 1911', [
    { name: 'The first machine, 1901: play in F or B♭', p: { shafts: 'eight', pitch: 435, keyTouch: 0, a4: 0, a5: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0, horn: 0.6 } },
    { name: 'As built: eight shafts at A = 435 Hz', p: { shafts: 'eight', pitch: 435, keyTouch: 0 } },
    { name: 'Unvoiced: what the bare diaphragm likes', p: { voicing: 0, keyTouch: 0, pitch: 435, contact: 2 } },
    { name: 'Pierce’s just thirds and sevenths: no beats', p: { intonation: 'pierce', a1: 4, m1: 4, m2: 5, a3: 5, m3: 5, a4: 8, m4: 8, a5: 8, m5: 8, a6: 5, m6: 5, m7: 0, m8: 0 } },
    { name: 'Tempered thirds on the same stops: they beat', p: { a1: 4, m1: 4, m2: 5, a3: 5, m3: 5, a4: 8, m4: 8, a5: 8, m5: 8, a6: 5, m6: 5, m7: 0, m8: 0 } },
    { name: 'Third machine, 1911: big receivers, touch keys', p: { receiver: 'arthur', magnet: 600, keyTouch: 1, top: 8000, swell: 0.35 } },
    { name: 'Barbershop: rich stops, just thirds and sevenths', p: { a1: 5, a2: 7, a3: 8, a4: 8, a5: 7, a6: 6, a7: 6, a8: 4, m1: 5, m2: 7, m3: 8, m4: 8, m5: 7, m6: 6, m7: 6, m8: 4, intonation: 'pierce', swell: 0.4 } },
  ]),
  ...under('Down the wire', [
    { name: 'At the Café Martin: 2 km of cable down Broadway', p: { distance: 2 } },
    { name: 'Far down a city cable (25 km)', p: { distance: 25 } },
    { name: '160 km of open wire (Cahill, 1904)', p: { cable: 'open', distance: 160 } },
    { name: 'On hold: 12 km of cable, a bare receiver', p: { a1: 6, a2: 8, a3: 8, a4: 7, a5: 6, a6: 5, a7: 5, a8: 4, m3: 8, m4: 7, m5: 6, m6: 5, m7: 5, m8: 4, distance: 12, voicing: 0, horn: 0, swell: 0.25, magnet: 17 } },
    { name: 'The bare receiver (no horn)', p: { horn: 0, swell: 0.4 } },
    { name: 'A 30 cm horn: it honks near 570 Hz', p: { horn: 0.3 } },
    { name: 'Growling bass: a weak receiver magnet', p: { magnet: 20, split: 48 } },
  ]),
  ...under('Shafts, relays and motor', [
    { name: 'Robbing: soft stops, many notes', p: { ...both([6, 6, 5, 5, 4, 0, 0, 0]), robbing: 0.5 } },
    { name: 'Slow windings: a thump under every note', p: { tau: 25, keyTouch: 0 } },
    { name: 'Instant relays: a mallet’s rap on every note', p: { contact: 0, tau: 1, keyTouch: 0 } },
    { name: 'Metal mallets: relays that snap shut', p: { contact: 0, tau: 2, keyTouch: 0, a2: 3, a3: 0, a4: 0, a5: 0, m1: 8, m2: 3, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, m8: 0 } },
    { name: 'A struggling motor: full chords sink', p: { a2: 8, a3: 8, a4: 8, a5: 8, a6: 8, a7: 8, a8: 8, m1: 8, m3: 8, m4: 8, m5: 8, m6: 8, m7: 8, m8: 8, droop: 60, flywheel: 0.5, keyTouch: 0, swell: 0.35 } },
    { name: 'Rough-cut rotors: every sine brings its twelfth', p: { m1: 8, a2: 0, m2: 0, a3: 0, m3: 0, a4: 0, m4: 0, a5: 0, m5: 0, m6: 0, m7: 0, m8: 0, tooth: 0.1 } },
  ]),
  ...under('What the harmonics do', [
    { name: 'No ground tone: the ear supplies it (Hope-Jones)', p: { ...both([0, 8, 7, 6, 5, 4, 0, 3]), magnet: 40 } },
    { name: 'One key, a just seventh chord: stops 4, 5, 6, 7', p: { a1: 0, m1: 0, a2: 0, m2: 0, a3: 0, m3: 0, a4: 6, a5: 6, m5: 6, a6: 6, m6: 6, a7: 6, m7: 6, m8: 0, top: 16000, magnet: 2000 } },
    { name: 'A sawtooth’s spectrum, up to 16 kHz', p: { m1: 8, a2: 6, m2: 6, a3: 5, m3: 5, a4: 4, m4: 4, a5: 3, m5: 3, a6: 3, m6: 3, a7: 2, a8: 2, m8: 2, top: 16000 } },
    { name: 'Ground and seventh: an interval no piano has', p: { a1: 5, m1: 5, a2: 0, m2: 0, a3: 0, m3: 0, a4: 0, m4: 0, a5: 0, m5: 0, m6: 0, a7: 8, m7: 8, m8: 0, top: 16000 } },
    { name: 'Never built: every shaft carried to 16 kHz', p: { a2: 8, a3: 8, a4: 8, a5: 8, a6: 8, a7: 8, a8: 8, m1: 8, m3: 8, m4: 8, m5: 8, m6: 8, m7: 8, m8: 8, top: 16000, magnet: 2000, horn: 1, swell: 0.35 } },
  ]),
];
