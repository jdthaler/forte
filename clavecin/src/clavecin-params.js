// clavecin-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const LIGNE = 0.0022558; // m: the French line, a twelfth of the pouce
const kv = (v) => `${(v / 1000).toFixed(1)} kV`;
const mm = (v) => `${(v * 1000).toFixed(1)} mm`;
const brass = 8500; // kg/m³
export const ballMass = (r) => (4 / 3) * Math.PI * r ** 3 * brass;

export const GROUPS = [
  {
    title: 'Electricity',
    params: [
      { id: 'globe', label: 'The globe', perform: true, strip: true, min: 0, max: 2e-6, def: 1.5e-6, step: 1e-8, fmt: (v) => (v > 0 ? `${(v * 1e6).toFixed(2)} µA` : 'not turning'),
        hint: 'How fast the glass globe is turned, as the current its rubbing gives the conductor (1.5 µA is a guess at a globe turned by hand). It keeps the charge up as you play. Holding a key costs little; letting one go costs about a tenth of the whole charge at once, more than seconds of holding it, because its bell has to be filled again: quick chords need a faster globe. Stop it and the charge runs down: the strokes slow, soften and stop. The mod wheel turns it.' },
      { id: 'limit', label: 'Conductor’s limit', perform: true, min: 3000, max: 20000, def: 14000, step: 100, fmt: kv,
        hint: 'How high the conductor’s charge rises before it brushes off into the air as corona (in the dark, a violet glow at its ends); the globe turned hard pushes it a little past. Below about 4 kV (5 for the bigger clappers at c²) they will not start; more, and they strike quicker and harder and each spark cracks louder. Past about 19 kV the sparks jump the whole gap before the clappers can touch, and the bells fall silent under a crackle, the smallest last.' },
      { id: 'jar', label: 'Leyden jar', type: 'checkbox', def: false,
        hint: 'A phial half full of water, standing in water, joined to the conductor, as in Delaborde’s third experiment: it stores about 18 times the charge, so with the globe still six notes held take a minute to run the charge down by a third, where the bare conductor lasts four seconds.' },
      { id: 'leak', label: 'Charge holds for', min: 2, max: 3600, def: 600, log: true, fmt: (v) => (v < 120 ? `${v.toFixed(0)} s` : `${(v / 60).toFixed(0)} min`),
        hint: 'How long the charge takes to leak away into the air and along the silk with the globe still: long on a dry day, seconds on a damp one. Short, and the globe can hold only a low charge, however it is turned: soft, slow strokes.' },
    ],
  },
  {
    title: 'Bells',
    params: [
      { id: 'unison', label: 'Unison', min: 0, max: 20, def: 3, step: 0.5, fmt: (v) => `${v.toFixed(1)} ¢ apart`,
        hint: 'How far apart each note’s two bells are tuned. Delaborde hung two in unison for every note; no two bells are cast exactly alike, so they beat: at 3 ¢ about once a second at c². 0, and the clapper strikes one pitch.' },
      { id: 'eta', label: 'Bronze loss factor η', min: 5e-5, max: 2e-3, def: 2.5e-4, log: true, fmt: (v) => v.toExponential(1),
        hint: 'The bell metal’s internal loss, as the Carillon’s. Less, and each stroke rings longer, so the strokes run into one sustained, wavering tone; more, and each is a separate ting.' },
      { id: 'strike', label: 'Where the clapper strikes', min: 0, max: 0.5, def: 0.06, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the height above the lip`,
        hint: 'How high on the bowl the clapper strikes. The lip gives way most and swallows most of the clapper’s speed; higher up the wall is stiffer and sends it back sooner: at c³ about twelve strokes a second near the lip, seventeen a third of the way up, each a little softer. Higher still, other modes take over, and the bells up to c³ sound glassier.' },
    ],
  },
  {
    title: 'Clappers',
    params: [
      { id: 'gap', label: 'Gap to each bell', min: LIGNE, max: 5 * LIGNE, def: 2.5 * LIGNE, step: 0.0001, fmt: (v) => `${mm(v)} (${(v / LIGNE).toFixed(1)} lignes)`,
        hint: 'How far the clapper hangs from each bell, as Delaborde set his carillon’s at two or three lignes. Closer, and it starts on less charge and shuttles quicker for it, but the sparks jump the whole gap sooner: at 1.5 lignes they silence the bells from about 12 kV. Further, a slower tremolo that needs more charge to start.' },
      { id: 'ball', label: 'Clapper’s radius', min: 0.0015, max: 0.006, def: 0.003, step: 0.0001, fmt: (v) => `${mm(2 * v)} across at c², ${(ballMass(v) * 1000).toFixed(2)} g of brass`,
        hint: 'The clapper’s radius at c². The pairs above it hang smaller ones, to suit their smaller bells: half of it three octaves up (a guess at a maker’s choice; Delaborde gives no sizes). A clapper’s charge goes as its area and its mass as its volume, so a bigger one is pushed less for its weight: it needs more charge to start, its strokes come slower and heavier, and it stays on the bell longer, which dulls it; a small one flutters fast and taps lightly.' },
      { id: 'thread', label: 'Silk thread', min: 0.03, max: 0.4, def: 0.1, step: 0.005, fmt: (v) => `${(v * 100).toFixed(1)} cm`,
        hint: 'The length of silk the clapper hangs by. Gravity pulls it back to the middle, the more the shorter its thread: at 3 cm it needs 6 to 9 kV to start, at 40 cm 2 to 3 kV. Well above the start it makes little difference.' },
      { id: 'bounce', label: 'Bounce', min: 0.1, max: 0.9, def: 0.9, step: 0.01, fmt: (v) => `${v.toFixed(2)} of its speed, off a solid block`,
        hint: 'How much of its speed the clapper would keep off a solid block: the rest is what the two metals lose. A bell gives way and rings, and so takes more, the lighter it is the more: at c² this clapper comes back with under half its speed, at c⁴ with about a seventh. Less bounce, and the tremolo is softer and slower, most of all in the low bells.' },
    ],
  },
  {
    title: 'Keys',
    params: [
      { id: 'travel', label: 'Key: the lever’s travel', min: 2, max: 200, def: 12, log: true, fmt: (v) => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} ms at velocity 0.7`,
        hint: 'How long a key takes to lift its lever from the charged rod onto the earthed one, half a pouce away. The bell goes to earth in a spark as the lever nears the rod, and only then does its clapper start, so a slow key starts the note late. A softer touch takes longer: twice as long for every 0.15 of velocity; the lever falls back as the key comes up, twice as slowly for every 0.1 slower a lift.' },
      { id: 'leverGap', label: 'Lever: stops short of earth', min: 0, max: 0.006, def: 0, step: 0.0001, fmt: (v) => (v > 0 ? `${mm(v)} short of the earthed rod` : 'on the earthed rod'),
        hint: 'A key held part way: the lever stops short of the earthed rod. The bell sparks its charge away as the lever passes, then fills again from its clapper, stroke by stroke, until it can spark across the gap left: over a few seconds the tremolo slows and softens, and quickens again at each spark. Too wide a gap for the charge to jump, and the clapper never starts.' },
      { id: 'velocity', label: 'Velocity (computer keys)', min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · the lever over in ${(2 ** ((0.7 - v) / 0.15)).toFixed(2)} × its time`,
        hint: 'How hard the computer keys play. A softer key brings the lever over more slowly, so the tremolo starts a little later.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Open the whole keyboard. Below c² the bells grow past a tenth of a metre and a third of a kilogram (c, two octaves lower, would be 43 cm across and 21 kg); above c⁴ they shrink to a couple of centimetres, ringing high and short.' },
    ],
  },
  {
    title: 'Listening',
    params: [
      { id: 'crack', label: 'Spark crack', min: 0, max: 0.01, def: 0.0005, step: 0.0001, fmt: (v) => (v > 0 ? `${(v * 100).toFixed(2)} % of each spark’s energy` : 'silent'),
        hint: 'How much of each spark’s energy reaches you as its crack: the sparks between clapper and bell at every stroke, and the bigger one at the lever as a key goes down. Delaborde saw them in the dark; how much a spark this small gives the air is a choice for the ear here, not a measured figure. 0 leaves the bells alone.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room (salon)', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Delaborde’s clavecin, the globe kept turning', p: {} },
    { name: 'Shimmer: strokes that melt into one chord', p: { eta: 5e-5, ball: 0.0015, crack: 0, strike: 0.2, unison: 8, room: 0.5, venue: 'cathedral' } },
    { name: 'Lullaby box: light clappers, no sparks', p: { crack: 0, strike: 0.3, eta: 0.00012, limit: 10500, unison: 1.5, ball: 0.0024 } },
    { name: 'The whole keyboard: great bells to tiny ones', p: { fullRange: true, ball: 0.0035, limit: 15500, eta: 0.00015, crack: 0.0002 } },
    { name: 'Electric carillon: big clappers, bells below c²', p: { fullRange: true, ball: 0.005, limit: 16000, unison: 6 } },
    { name: 'Fairground: bells a fifth of a semitone apart', p: { unison: 20, eta: 0.0001, limit: 16500 } },
    { name: 'Alarm bell: dry, quick and urgent', p: { eta: 0.002, limit: 17000, strike: 0, ball: 0.0025 } },
  ]),
  ...under('Electric bells of the past', [
    { name: 'Franklin’s house bells (1752): a thundercloud', p: { globe: 2e-6, limit: 16800, crack: 0.003, unison: 20 } },
    { name: 'Franklin’s bells under a passing dark cloud', p: { globe: 5e-8, leak: 60, limit: 9000, unison: 20, crack: 0.0015 } },
    { name: 'The Oxford Electric Bell (1840): slow taps', p: { globe: 1e-8, limit: 5000, ball: 0.002, thread: 0.4, gap: 0.0112558, eta: 6e-5, strike: 0, unison: 0, crack: 0 } },
  ]),
  ...under('The charge', [
    { name: 'Charged once, then played: it runs down', p: { globe: 0 } },
    { name: 'Leyden jar, charged once: it lasts for minutes', p: { globe: 0, jar: true } },
    { name: 'Leyden jar and heavy clappers: loud and lasting', p: { jar: true, limit: 17000, ball: 0.004, gap: 0.0078558 } },
    { name: 'A damp day: the charge leaks away', p: { leak: 4, globe: 1e-7 } },
    { name: 'Low charge: slow, soft strokes', p: { limit: 7500 } },
    { name: 'Charged high: brisk strokes, louder sparks', p: { limit: 17500 } },
  ]),
  ...under('Clappers and bells', [
    { name: 'Close-hung clappers: quick on a low charge', p: { gap: 1.5 * LIGNE, limit: 9000 } },
    { name: 'Wide gaps: a slow tremolo', p: { gap: 5 * LIGNE } },
    { name: 'Heavy clappers: slower, harder strokes', p: { ball: 0.005 } },
    { name: 'Long silk threads: stirring on the faintest charge', p: { thread: 0.4, limit: 3000 } },
    { name: 'Cicadas: tiny clappers on a short leash', p: { ball: 0.0015, gap: 0.003, limit: 10000, eta: 0.0012 } },
    { name: 'Bells in perfect unison', p: { unison: 0 } },
    { name: 'Bells a little apart: a wavering unison', p: { unison: 12 } },
    { name: 'Struck high on the bowl: quicker, glassier strokes', p: { strike: 0.45, crack: 0 } },
    { name: 'Dull metal: each stroke a separate tick', p: { eta: 0.002, strike: 0, crack: 0.0002 } },
    { name: 'Levers short of earth: a tremolo that tires and revives', p: { leverGap: 0.003 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Three strokes a second: count them', p: { gap: 0.011279, ball: 0.0045, thread: 0.4, bounce: 0.2, limit: 12000 } },
    { name: 'Big clappers, full charge: nine blows a second', p: { ball: 0.0045, limit: 17500 } },
    { name: 'Nearly sixty strokes a second: the tremolo growls', p: { gap: 0.0022558, ball: 0.0015, limit: 8000, strike: 0.3 } },
    { name: 'Just past 4 kV: the clappers barely stir', p: { limit: 4600 } },
    { name: 'Clappers that hardly bounce: soft, even taps', p: { bounce: 0.1, crack: 0, strike: 0.2 } },
    { name: 'Dull bells, loud sparks: ticks in the dark', p: { eta: 0.002, crack: 0.003, strike: 0.35 } },
    { name: 'Spark first, bell second', p: { crack: 0.005, limit: 17500, strike: 0.4, eta: 0.0006 } },
    { name: 'One great charge: sparks, then the bells wake', p: { globe: 0, limit: 20000, gap: 0.0052, crack: 0.0015 } },
    { name: 'Past 18.5 kV: sparks jump, the bells fall silent', p: { limit: 20000, gap: 0.0052, crack: 0.005, globe: 2e-6 } },
  ]),
];
