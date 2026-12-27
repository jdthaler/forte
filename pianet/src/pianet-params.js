// pianet-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const mm = (v) => `${v.toFixed(2)} mm`;

export const GROUPS = [
  {
    title: 'Pad and bond',
    params: [
      { id: 'tack', label: 'Tack F₀ (static pull-off)', min: 0.005, max: 0.5, def: 0.25, log: true, fmt: (v) => `${(v * 1000).toFixed(v < 0.1 ? 1 : 0)} mN`, hint: 'How hard a slowly lifted pad holds the reed. Fresh pads ≈ 0.2–0.4 N; aged pads lose it, and below ≈ 30 mN notes go quiet or fail to speak.' },
      { id: 'rate', label: 'Rate exponent n', min: 0.1, max: 1, def: 0.6, step: 0.01, fmt: (v) => `G ∝ 1 + (v/v₀)^${v.toFixed(2)}`, hint: 'Viscoelastic tack: how much stronger the bond gets the faster it is peeled (n ≈ 0.6 for polyurethane rubber). Across the range, higher n gives more touch response (C4, pp to ff: 1 dB at 0.1, 7 dB at 1), though not at every step. Near 0.1 the bass inverts: ff comes out quieter than pp.' },
      { id: 'padK', label: 'Pad stiffness k_p', min: 0.1, max: 5, def: 0.6, log: true, fmt: (v) => `${v.toFixed(2)} N/mm`, hint: 'The foam behind the face. Stiffer foam loads the bond faster, so the middle and treble get louder; the heavy bass reeds cannot follow a stiff pad, so the bass is loudest near the default. Stiffer foam also grips the reed harder when it lands.' },
      { id: 'padC', label: 'Pad damping c_p', min: 0.01, max: 2, def: 0.25, log: true, fmt: (v) => `${v.toFixed(2)} N·s/m`, hint: 'Foam loss: how fast the landing pad chokes the reed. Too little and released notes ring on; this is the staccato "plink".' },
      { id: 'grab', label: 'Grab point (of the pad on the reed)', min: 0.5, max: 0.95, def: 0.8, step: 0.01, fmt: (v) => `${Math.round(v * 100)} % of the way to the tip`, hint: 'The pads start 80 % of the way along. Toward the clamp the reed is stiffer under the pad, so it lets go of a smaller swing, and the pad pulls harder on the overtones, which are strongest in the reed’s middle: a quieter, thinner note (C3 at 50 %: 7 dB down, its brightness up nearly half), and the landing pad chokes it less (with limp foam, released notes ring on). Toward the tip the swing is larger: louder, the tone much the same. Applies to new notes.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => `${v.toFixed(2)} · key ${(3 * (40 / 3) ** v).toFixed(0)} cm/s`, hint: 'Key speed at the pad, 3 cm/s (pp) to 40 cm/s (ff). Slow keys also speak later: the pad has further to go.' },
    ],
  },
  {
    title: 'Reed',
    params: [
      { id: 'tipMass', label: 'Solder tip mass', min: 0.1, max: 4, def: 1, log: true, fmt: (v) => `× ${v.toFixed(2)}`, hint: 'At × 1 the solder is a recorded Pianet T’s: a heavy lump in the bass, next to none from C4 up. Less lightens the bass reeds; more loads every reed, the treble’s too. Each reed is re-cut to stay in tune: with more solder it is shorter and stiffer, its overtones higher and its swing smaller. Applies to new notes.' },
      { id: 'loss', label: 'Reed loss η', min: 2e-4, max: 2e-2, def: 4e-4, log: true, fmt: (v) => `${(v * 1e3).toFixed(2)} × 10⁻³`, hint: 'Clamp and internal friction (thermoelastic loss and air are added). Sets the sustain while the key is held: at the default C4 rings for 9 s, where a recorded Pianet T’s A3 rings for 11 and its A4 for 5. Applies to new notes.' },
      { id: 'fullRange', label: 'Full range (A0–C8)', type: 'checkbox', def: false,
        hint: 'Opens the keys beyond C2–C7: the same reeds, each cut to length for its pitch, with the solder and thickness of C2 below and of C7 above. A real Pianet’s five octaves ran from F1 to F6.' },
    ],
  },
  {
    title: 'Pickup',
    params: [
      { id: 'pickup', label: 'Pickup', type: 'select', def: 'em', options: [['em', 'Electromagnetic (Pianet T)'], ['es', 'Electrostatic (Pianet N)']],
        shortLabels: ['Magnetic', 'Electrostatic'],
        hint: 'T: a magnet pole under each reed’s tip hears how fast it moves: a clear tone with a glassy attack. N: a charged plate at the tip hears where it is: more body in the bass and more twang.' },
      { id: 'gap', label: 'Pole gap at C4', min: 1.3, max: 6, def: 3, log: true, fmt: mm, showIf: (P) => P.pickup === 'em', hint: 'Reed tip to magnet pole, voiced along the keyboard so that every key is about as loud and no reed reaches its pole. Every pole has the same magnet, so closer means more flux: louder (∝ 1/(ℓ + g)² for small swings), with more 2nd harmonic (bark) on the downswing. Closer than the default, hard bass notes strike their poles.' },
      { id: 'plateGap', label: 'Plate gap at C4', min: 0.35, max: 4, def: 0.7, log: true, fmt: mm, showIf: (P) => P.pickup === 'es', hint: 'Tip end to plate, voiced along the keyboard ∝ √swing. The plate edge is blurred over about one gap: closer = louder and harsher.' },
      { id: 'offset', label: 'Plate height (its edge, at C4)', min: 0, max: 2, def: 0.58, step: 0.01, fmt: mm, showIf: (P) => P.pickup === 'es', hint: 'At 0 the edge is level with the reed: odd harmonics only. Raise it and only the upswing sees the plate: the N’s fuzzy 2nd harmonic.' },
    ],
  },
  {
    title: 'Amp',
    params: [
      { id: 'tone', label: 'Tone (output RC)', perform: true, min: 500, max: 20000, def: 7000, log: true, fmt: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${v.toFixed(0)} Hz`), hint: 'Corner of the RC low-pass after the pickup (tone pot and cable). Below about 2 kHz the note turns duller; higher up it changes little.' },
      { id: 'amp', label: 'Amplifier', type: 'select', def: 'off', options: [['off', 'Direct (DI)'], ['combo', 'Valve combo, 10″ speaker']],
        shortLabels: ['Direct', 'Valve combo'],
        hint: 'Most Pianets had no speaker and went into whatever amp was at hand. The combo clips softly and rolls off the top.' },
      { id: 'drive', label: 'Amp drive', perform: true, min: 0, max: 1, def: 0.35, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`, showIf: (P) => P.amp === 'combo', hint: 'Asymmetric valve clipping, then the speaker’s band-pass.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Voices to play', [
    { name: 'Pianet T: silicone pads, magnetic pickups', p: {} },
    { name: 'Pianet N: leather pads, electrostatic pickup', p: { pickup: 'es', tack: 0.3, rate: 0.5, padC: 0.35, tone: 9000 } },
    { name: 'Beat group: an N into a hot valve combo', p: { pickup: 'es', tack: 0.4, rate: 0.5, padC: 0.35, amp: 'combo', drive: 0.85, offset: 1.2, plateGap: 0.42, tone: 9000 } },
    { name: 'Through a valve combo', p: { amp: 'combo', drive: 0.55 } },
    { name: 'Reed vibes: limp pads, reeds that ring', p: { loss: 0.0002, padC: 0.02, padK: 0.15, gap: 1.8, tone: 5000, tipMass: 2, tack: 0.45 } },
    { name: 'Plink: short reeds, wet foam, dry stops', p: { padC: 2, padK: 1.5, loss: 0.006, tack: 0.4 } },
    { name: 'Reed clarinet: hollow, long, through the combo', p: { pickup: 'es', offset: 0, plateGap: 1.05, amp: 'combo', drive: 0.45, loss: 0.0002 } },
    { name: 'Glass reeds: hardly any solder, long ring', p: { tipMass: 0.1, grab: 0.6, tone: 20000, loss: 0.0003, padK: 3, gap: 3.8 } },
    { name: 'Fuzz lead: big swings past a close plate', p: { pickup: 'es', offset: 1.4, plateGap: 0.35, amp: 'combo', drive: 1, fullRange: true, tone: 6000, tack: 0.5, tipMass: 0.3 } },
    { name: 'Thumb piano: pads near the clamp, dead reeds', p: { grab: 0.5, loss: 0.02, tipMass: 1.2, tack: 0.5, gap: 1.6 } },
  ]),
  ...under('Models and years', [
    { name: 'Pianet N pushed into its 12 W valve amplifier', p: { pickup: 'es', tack: 0.35, rate: 0.5, padC: 0.35, tone: 9000, amp: 'combo', drive: 0.9, plateGap: 0.5, fullRange: true } },
    { name: '1960s Pianet: the foam has perished', p: { pickup: 'es', tack: 0.09, rate: 0.4, padK: 0.1, padC: 0.01, tone: 9000 } },
    { name: 'Soft N: plate edges raised, dark tone', p: { pickup: 'es', tack: 0.2, rate: 0.5, padC: 0.35, tone: 3000, offset: 1.2 } },
    { name: 'Pianet T overdriven: poles close, amp hot', p: { amp: 'combo', drive: 1, gap: 2.1, tone: 12000 } },
    { name: 'Last legs: worn pads, close plate, hot amp', p: { pickup: 'es', tack: 0.05, plateGap: 0.35, amp: 'combo', drive: 0.9, offset: 0.23, loss: 0.004 } },
  ]),
  ...under('Pads and reeds', [
    { name: 'Very tacky, rate-sensitive pads (poles set back)', p: { tack: 0.4, rate: 1, gap: 4.5 } },
    { name: 'Rate-blind pads: loud and soft much the same', p: { rate: 0.1 } },
    { name: 'Aged pads: the tack has gone', p: { tack: 0.03 } },
    { name: 'Limp foam: notes ring after release', p: { padC: 0.01, padK: 0.1, loss: 0.0002 } },
    { name: 'Long-ringing reeds, limp pads: a small harp', p: { loss: 0.0002, tipMass: 0.5, padC: 0.01, padK: 0.1, tone: 12000 } },
    { name: 'Lossy reeds: a small marimba', p: { loss: 0.012, tack: 0.45, tone: 4000 } },
    { name: 'Heavy solder tips', p: { tipMass: 3, gap: 2 } },
    { name: 'Light solder tips: longer bass reeds, more overtones', p: { tipMass: 0.45 } },
    { name: 'Almost no solder: a bell on every reed', p: { tipMass: 0.1, loss: 0.0002, grab: 0.5, tack: 0.2, gap: 3.6 } },
    { name: 'Plink: stiffly damped, short and dry', p: { grab: 0.55, padC: 1, loss: 0.004, tack: 0.4 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Plate edge level with the reed (odd harmonics)', p: { pickup: 'es', offset: 0, plateGap: 0.84 } },
    { name: 'Poles set close: the reeds hit the magnets', p: { gap: 1.3, tipMass: 2, tack: 0.35 } },
    { name: 'Bare reeds: the ping 6.3 times up', p: { grab: 0.5, tipMass: 0.1, padK: 5, tone: 20000, tack: 0.2 } },
    { name: 'Loaded tips: the ping 16 times up', p: { grab: 0.5, tipMass: 4, padK: 5, tone: 20000, gap: 1.4 } },
    { name: 'Strong tack, soft foam: gentle notes come late', p: { tack: 0.5, padK: 0.2 } },
    { name: 'Only heat and air: how long steel can ring', p: { loss: 0.0002 } },
  ]),
];
