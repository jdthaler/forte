// quantum-params.js — the knobs. Every parameter has a physical meaning and
// a unit; the hint says what it does to the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const s = (v) => (v < 1 ? `${(v * 1000).toFixed(0)} ms` : `${v.toFixed(v < 10 ? 2 : 1)} s`);
const notHO = (P) => P.potential !== 'harmonic';

export const GROUPS = [
  {
    title: 'Well',
    params: [
      { id: 'potential', label: 'Potential', type: 'select', def: 'box',
        options: [['box', 'Infinite square well (Eₙ ∝ n²)'], ['morse', 'Morse molecule (anharmonic)'], ['hydrogen', 'Hydrogen Rydberg atom (Eₙ ∝ −1/n²)'], ['bouncer', 'Quantum bouncer (gravity + mirror)'], ['harmonic', 'Harmonic oscillator (control)']],
        hint: 'The spectrum Eₙ sets everything: pitch, when the packet collapses, and when it revives.' },
      { id: 'eta', label: 'Height in the well (Morse)', min: 0.05, max: 0.95, def: 0.5, step: 0.01, fmt: (v) => `E = ${(v * 100).toFixed(0)} % of D`,
        hint: 'Near the bottom the packet swings almost harmonically; near dissociation it slams into the inner wall and lingers outside: brighter, with strong even harmonics.', showIf: (P) => P.potential === 'morse' },
    ],
  },
  {
    title: 'Wavepacket',
    params: [
      { id: 'lock', label: 'Tempo lock (the revivals keep the beat)', type: 'checkbox', def: true,
        hint: 'Each key gets the n̄ whose revival time is the set number of beats, so every note returns on the beat.', showIf: notHO },
      { id: 'bpm', label: 'Tempo', min: 40, max: 200, def: 90, step: 1, fmt: (v) => `${v.toFixed(0)} BPM`, showIf: (P) => P.lock && notHO(P),
        hint: 'The tempo the revival time is counted in: each key’s packet re-forms every T_rev beats of it, so the notes return on the beat. A faster tempo means shorter revivals, which each key gets from a smaller n̄.' },
      { id: 'beats', label: 'Revival time T_rev', min: 0.5, max: 8, def: 2, step: 0.25, fmt: (v) => `${v} beats`,
        hint: 'The note comes back whole every half of this: the packet re-forms half a swing out of step at T_rev/2, and as it was launched at T_rev. In between, at T_rev/q, it is q (or q/2) copies, an octave or a twelfth up.', showIf: (P) => P.lock && notHO(P) },
      { id: 'nbar', label: 'Mean level n̄', min: 3, max: 1000, def: 40, log: true, fmt: (v) => v.toFixed(v < 10 ? 1 : 0),
        hint: 'How classical the packet is. T_rev = 2n̄ periods in the box, 2n̄/3 in hydrogen, so a chord revives in polyrhythm.', showIf: (P) => !P.lock && notHO(P) },
      { id: 'sigma', label: 'Level spread σₙ', min: 0.4, max: 4, def: 2, log: true, step: 0.01, fmt: (v) => `${v.toFixed(2)} levels`,
        showIf: notHO, hint: 'A short pump pulse excites many levels: a tight, bright packet that collapses fast. Below 1 it is a chord of a few Bohr lines.' },
      { id: 'detector', label: 'Detector', type: 'select', def: 'a',
        options: [['x', 'Electrode: dipole ⟨x⟩ (mellow)'], ['v', 'Coil: current ⟨ẋ⟩'], ['a', 'Antenna: radiated field ⟨ẍ⟩ (bright)'], ['w', 'One wall: the packet’s push on it']],
        shortLabels: ['Electrode', 'Coil', 'Antenna', 'Wall'],
        hint: 'What listens to the packet. From electrode to coil to antenna, each weights the k-th Bohr harmonic by k more. In the square well all three hear only odd harmonics, and nothing at a quarter revival, when two copies of the packet move against each other. One wall is pushed once a bounce, so it has the even harmonics too, and at the quarter the copies hit it in turn: the note comes back an octave up. The other wells have no second wall to leave out, so there it sounds as the antenna does.' },
    ],
  },
  {
    title: 'Decoherence',
    params: [
      { id: 'T1', label: 'Lifetime T₁', min: 0.2, max: 30, def: 4, log: true, fmt: s, hint: 'Population decays out of the packet (to the ground state): the note fades, revivals and all.' },
      { id: 'dephase', label: 'Dephasing Γ_φ (pure, the rate 1/T_φ)', min: 0, max: 10, def: 0, step: 0.01, fmt: (v) => (v > 0 ? `${v.toFixed(2)} s⁻¹ (T_φ ${s(1 / v)})` : 'off'),
        hint: 'Noise on the well: coherence between levels k apart decays at k²Γ_φ, so neighbouring levels keep step for about T_φ = 1/Γ_φ. The echoes go, the finest first, and the one at T_rev/2 outlasts the one at T_rev; the attack is nearly as loud, but duller. Mod wheel.' },
      { id: 'release', label: 'Release quench', min: 0.02, max: 2, def: 0.3, log: true, fmt: s, hint: 'Lifting the key ionises the packet: its population leaves at 1/T.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.75, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How hard the computer keys play (a MIDI keyboard’s velocity does the same): how loud the launched packet is heard. Its spread and its revivals, and so its tone, are the same at every velocity.' },
    ],
  },
  {
    title: 'Restrike',
    params: [
      { id: 'ramsey', label: 'Coherent (a restrike interferes: Ramsey fringes)', perform: true, type: 'checkbox', def: false,
        hint: 'A restruck key sends a second, phase-locked pulse into the packet still ringing there: its amplitudes add to the old ones, so the note can come back twice as strong or vanish, depending on the delay. Off: every strike is a fresh atom.' },
      { id: 'ramseyDetune', label: 'Pump detuning δ', min: -4, max: 4, def: 0, step: 0.01, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} Hz`,
        hint: 'The pump’s carrier off the line of the packet’s central level: the second pulse’s phase turns by 2πδ per second of delay, so restrikes on the revival swing between louder and silent every 1/δ seconds.', showIf: (P) => P.ramsey },
      { id: 'ramseyPhase', label: 'Pulse phase φ (of the second pulse)', min: 0, max: 360, def: 0, step: 1, fmt: (v) => `${v.toFixed(0)}°`,
        hint: 'The pulse pair’s locked phase: at 0° a restrike on a full revival doubles the packet, at 180° it takes it back.', showIf: (P) => P.ramsey },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('The wells', [
    { name: 'Square well, revivals on the beat', p: {} },
    { name: 'Morse molecule: octave echoes at T_rev/4', p: { potential: 'morse' } },
    { name: 'Rydberg atom: revivals and a super-revival (C3)', p: { potential: 'hydrogen', lock: false, nbar: 44, sigma: 1.3, detector: 'x', T1: 20 } },
    { name: 'Bouncing atom on a mirror', p: { potential: 'bouncer' } },
    { name: 'Harmonic oscillator: never dephases', p: { potential: 'harmonic' } },
    { name: 'Morse molecule near dissociation: bright and lopsided', p: { potential: 'morse', eta: 0.9 } },
  ]),
  ...under('Real molecules, atoms and neutrons', [
    { name: 'Iodine: a molecule’s swing, lost and regained', p: { potential: 'morse', lock: false, nbar: 17, eta: 0.38, sigma: 1.5, T1: 15 } },
    { name: 'Bromine: halves and quarters of a revival', p: { potential: 'morse', lock: false, nbar: 14, eta: 0.58, sigma: 2.5, T1: 15, detector: 'v' } },
    { name: 'Heavy hydrogen’s ion: gone in a few swings', p: { potential: 'morse', lock: false, nbar: 5, eta: 0.35, sigma: 2.5, T1: 10 } },
    { name: 'Neutrons bouncing on a mirror (Grenoble)', p: { potential: 'bouncer', lock: false, nbar: 3, sigma: 0.8, T1: 20, detector: 'x' } },
    { name: 'Potassium’s far electron: lost, then back', p: { potential: 'hydrogen', lock: false, nbar: 65, T1: 20 } },
    { name: 'Low in the atom (n̄ = 5): a few Bohr lines', p: { potential: 'hydrogen', lock: false, nbar: 5, sigma: 0.5, T1: 10 } },
  ]),
  ...under('Voices to play', [
    { name: 'Dotted-eighth echoes at 120 BPM', p: { potential: 'morse', eta: 0.45, bpm: 120, beats: 1.5, sigma: 1.6, T1: 3, detector: 'v' } },
    { name: 'A plucked string: the packet never comes back', p: { potential: 'morse', eta: 0.6, beats: 8, bpm: 40, sigma: 2.5, T1: 1.2, detector: 'v', release: 0.15 } },
    { name: 'A bright plectrum: a tight packet, one burst', p: { beats: 8, bpm: 40, sigma: 4, T1: 0.7, release: 0.08 } },
    { name: 'A round bass: an atom dropped on a mirror', p: { potential: 'bouncer', beats: 8, bpm: 40, sigma: 1.5, T1: 2.5, detector: 'v', release: 0.08 } },
    { name: 'Soft mallets: low in the Morse well', p: { potential: 'morse', eta: 0.15, beats: 8, bpm: 40, sigma: 1.2, T1: 0.35, release: 0.4 } },
    { name: 'Tremolo organ: nearly seven swells a second', p: { bpm: 200, beats: 1, sigma: 0.8, T1: 30, detector: 'v', release: 0.1 } },
    { name: 'A glass pad: two or three lines, half a minute', p: { potential: 'hydrogen', lock: false, nbar: 300, sigma: 0.5, T1: 30, detector: 'v', release: 1.5 } },
    { name: 'A bell from the bottom of the box (n̄ = 5)', p: { lock: false, nbar: 5, sigma: 1.2, T1: 5, detector: 'v', release: 1.2 } },
    { name: 'A gong: a Rydberg atom near n = 8', p: { potential: 'hydrogen', lock: false, nbar: 8, sigma: 1.5, T1: 8, detector: 'x', release: 1.5 } },
    { name: 'Soft echoes: a molecule on the electrode', p: { potential: 'morse', eta: 0.3, detector: 'x', T1: 6, bpm: 80 } },
  ]),
  ...under('Revivals, quick and slow', [
    { name: 'Square well, eight beats to the revival', p: { beats: 8 } },
    { name: 'Sixteenths an octave up: a molecule at 120 BPM', p: { potential: 'morse', eta: 0.8, bpm: 120, beats: 1, sigma: 3 } },
    { name: 'A bar long: each note arpeggiates its harmonics', p: { bpm: 100, beats: 4, sigma: 3, T1: 10 } },
    { name: 'Bouncing balls: quicker the higher you play', p: { potential: 'bouncer', lock: false, nbar: 14, sigma: 1.2, T1: 1.5, detector: 'v' } },
    { name: 'Slow revival, molecule: an octave at the quarter', p: { potential: 'morse', eta: 0.6, bpm: 60, beats: 4, sigma: 3, T1: 20 } },
    { name: 'Slow revival, square well: silence at the quarter', p: { bpm: 60, beats: 4, sigma: 3, T1: 20 } },
    { name: 'Fixed n̄: chords revive in polyrhythm', p: { lock: false, nbar: 60 } },
    { name: 'Strike, silence, strike: a restrike undoes it', p: { ramsey: true, ramseyPhase: 180, bpm: 120, T1: 30, sigma: 1.5, release: 2 } },
  ]),
  ...under('Physics to hear', [
    { name: 'Dephasing: no way back', p: { dephase: 3 } },
    { name: 'Slow revival, dephased: the half outlasts the rest', p: { potential: 'morse', eta: 0.6, bpm: 60, beats: 4, sigma: 3, T1: 20, dephase: 0.3 } },
    { name: 'Dry pluck: decoherence eats the echoes', p: { potential: 'morse', eta: 0.9, dephase: 6, T1: 0.8, sigma: 3, detector: 'v' } },
    { name: 'Three levels: a chord of Bohr lines', p: { sigma: 0.6, detector: 'x' } },
    { name: 'Tight packet: bright, brief, many echoes', p: { sigma: 4 } },
    { name: 'Velocity detector: softer overtones', p: { detector: 'v' } },
    { name: 'One wall: an octave up at the quarter revival', p: { detector: 'w', bpm: 60, beats: 4, sigma: 3, T1: 20 } },
    { name: 'Coherent restrike in phase: the strikes add up', p: { ramsey: true } },
    { name: 'Restrike at φ = 180°: the second strike erases', p: { ramsey: true, ramseyPhase: 180, T1: 30 } },
    { name: 'Box at n̄ = 1000: nearly classical', p: { lock: false, nbar: 1000, T1: 20 } },
    { name: 'Rydberg atom at n̄ = 12: a stretched chord', p: { potential: 'hydrogen', lock: false, nbar: 12, sigma: 1, T1: 8, detector: 'x' } },
  ]),
];
