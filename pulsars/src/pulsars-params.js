// pulsars-params.js — the knobs. Every parameter has a physical meaning and a unit; the hint says
// what it does to the sound. Every key is a pulsar, a spinning neutron star, whose spin is the
// note: its beam sweeps past the Earth once a turn, and the radio telescope's power, pulse after
// pulse, is the sound.

import { VENUE } from '../../shared/chain.js';
import { TUNING_GROUP } from '../../shared/tuning.js';
import { under } from '../../shared/under.js';

const deg = (v) => `${v.toFixed(1)}°`;
const km = (v) => `${v.toFixed(0)} km`;
// The modulation index of the pulses played (their spread over their mean): log-normal with index m,
// none brighter than five times the average (BRIGHTEST in pulsars-engine.cpp). Φ is the normal
// distribution's share below z (Abramowitz & Stegun 1964, 26.2.17).
const below = (z) => {
  if (z < 0) return 1 - below(-z);
  const t = 1 / (1 + 0.2316419 * z);
  return 1 - Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
};
export function indexPlayed(m, most = 5) {
  if (!(m > 0)) return 0;
  const s2 = Math.log(1 + m * m), s = Math.sqrt(s2), l = Math.log(most), over = 1 - below((l + s2 / 2) / s);
  const mean = below((l - s2 / 2) / s) + most * over, square = (1 + m * m) * below((l - 1.5 * s2) / s) + most * most * over;
  return Math.sqrt(square - mean * mean) / mean;
}
const mhz = (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} GHz` : `${v.toFixed(0)} MHz`);

export const GROUPS = [
  {
    title: 'The star',
    params: [
      { id: 'alpha', label: 'Magnetic inclination (α)', perform: true, min: 0, max: 90, def: 45, step: 0.5, fmt: deg,
        hint: 'How far the magnetic axis, and the beams along it, tilt from the spin axis. Near 90° the other pole’s beam sweeps past us too, half a turn later: an interpulse, which brings in the octave. Near 0° the beam hardly moves across the sky, and the pulses fade into a steady glow, which makes no sound: at 0° only their flicker is left.' },
      { id: 'sightline', label: 'Sightline (impact β / ρ)', perform: true, min: 0, max: 1.3, def: 0.3, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the beam`,
        hint: 'How close to the magnetic axis our line of sight passes, as a share of the beam’s radius. Through the middle it crosses the core and both sides of the hollow cone: a triple pulse. Near the edge it grazes the cone: one broad pulse, and a rounder, duller tone. Past the beam (over 100 %) only its faint edge reaches us, and by 130 % next to nothing.' },
      { id: 'core', label: 'Core emission', min: 0, max: 1, def: 0.4, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %`,
        hint: 'How much of the beam comes from its core, along the magnetic axis, and how much from the hollow cone around it. A sightline through the middle hears the core as the pulse’s centre.' },
      { id: 'height', label: 'Emission height', min: 20, max: 2000, def: 200, log: true, fmt: km,
        hint: 'How far above the star the radio comes from. The beam is as wide as the open field lines there, so higher up it is wider and the pulses longer and mellower; lower down they are short and sharp. Above about 430 km (520 at the lowest key) nothing changes: the beam is as wide as it gets. From C♯1 up it is equally wide on every key: fast pulsars’ beams are measured to stop widening.' },
      { id: 'jitter', label: 'Pulse-to-pulse jitter', perform: true, min: 0, max: 2, def: 0.3, step: 0.01, fmt: (v) => `${v.toFixed(2)} (index ${indexPlayed(v).toFixed(2)})`,
        hint: 'Single pulses are never alike: each is brighter or fainter than the average. Rough and crackling when high, smooth at 0. In brackets is the modulation index this plays, the pulses’ spread over their mean: no pulse is more than five times the average, so it stops at 1.28. A smeared pulse is an average of several, so it varies less.' },
    ],
  },
  {
    title: 'The way here',
    params: [
      { id: 'dm', label: 'Dispersion measure (DM)', perform: true, strip: true, min: 0.5, max: 1000, def: 20, log: true, fmt: (v) => `${v.toFixed(1)} pc/cm³`,
        hint: 'The electrons between the pulsar and us, which delay low frequencies more than high ones (by 4.15 ms × DM / f², f in GHz) and scatter the pulses. A nearby pulsar is a few, one across the Galaxy hundreds. More smears each pulse and dulls the tone; the scattering grows fastest of all. The mod wheel moves it.' },
      { id: 'scatter', label: 'Scattering (× the typical)', min: 0.01, max: 100, def: 1, log: true, fmt: (v) => `× ${v < 0.1 ? v.toFixed(3) : v.toFixed(2)}`,
        hint: 'The turbulence along the way, as a multiple of what pulsars at this DM typically have (Bhat et al. 2004; real ones scatter ten times more or less). Each pulse gets a tail, longer at low frequencies, that no dedispersion takes away: the tone loses its top, and at low frequencies and high DM the pulses melt into one another. At the default settings it is too short to hear. With a DM of 100 or more, or at 300 MHz and below, this changes the tone.' },
    ],
  },
  {
    title: 'The telescope',
    params: [
      { id: 'freq', label: 'Observing frequency', perform: true, min: 100, max: 5000, def: 1400, log: true, fmt: mhz,
        hint: 'The radio frequency the telescope listens at. Dispersion goes as 1/f² and scattering about as 1/f⁴, so low frequencies (LOFAR, 150 MHz) blur the pulses and high ones (5 GHz) keep them sharp.' },
      { id: 'bandwidth', label: 'Bandwidth', min: 0.01, max: 0.6, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} % of the frequency`,
        hint: 'How wide a band of radio the receiver takes in, as a share of the observing frequency. Its upper half is the left channel and its lower half the right. A wider band spans a wider spread of delays: a duller tone, and with no dedispersion a fainter one. With coherent dedispersion it changes nothing.' },
      { id: 'dedisp', label: 'Dedispersion', perform: true, type: 'select', face: 'selector', shortLabels: ['None', 'Filterbank', 'Coherent'], def: 'filterbank',
        options: [['none', 'None: the band’s total power'], ['filterbank', 'Filterbank: each channel’s delay taken out'], ['coherent', 'Coherent: the plasma’s effect undone']],
        hint: 'None: the whole band is summed as it arrives, so each pulse is smeared over the band’s spread of delays, the lower half (right) later than the upper (left), and a new note sweeps from left to right. Try it with a DM below 2: from about 5 the high notes all but go. Filterbank: the band is cut into channels and each one’s delay is taken out, leaving the smear inside a channel. Coherent: the plasma’s phase is undone exactly. Scattering stays.' },
      { id: 'channels', label: 'Filterbank channels', min: 4, max: 4096, def: 256, log: true, step: 1, fmt: (v) => `${v.toFixed(0)} channels`, showIf: (P) => P.dedisp === 'filterbank',
        hint: 'How many channels the filterbank cuts the band into. More, narrower channels leave less smear inside each.' },
      { id: 'velocity', label: 'Velocity (computer keys)', perform: true, strip: true, min: 0.05, max: 1, def: 0.7, step: 0.01, fmt: (v) => v.toFixed(2),
        hint: 'How bright the pulsar is for the computer keys (a MIDI keyboard’s velocity does the same): its flux at the telescope.' },
    ],
  },
  {
    title: 'Output',
    params: [
      { id: 'room', label: 'Room', min: 0, max: 1, def: 0.2, step: 0.01, fmt: (v) => `${(v * 100).toFixed(0)} %` },
      VENUE,
      { id: 'volume', label: 'Volume', perform: true, strip: true, min: 0, max: 2, def: 0.8, step: 0.01, fmt: (v) => `${(20 * Math.log10(Math.max(v, 1e-3))).toFixed(1)} dB` },
    ],
  },
  TUNING_GROUP,
];

export const DEFAULTS = Object.fromEntries(GROUPS.flatMap((g) => g.params).map((p) => [p.id, p.def]));

export const PRESETS = [
  ...under('Pulsars to hear', [
    { name: 'Millisecond pulsars at 1.4 GHz', p: {} },
    // this one's pulses, and J0437−4715's, are as wide as measured (README, The beam)
    { name: 'PSR B1937+21 (DM 71): the first millisecond pulsar', p: { dm: 71, alpha: 87, sightline: 0.1, core: 1, height: 70, dedisp: 'coherent' } },
    { name: 'PSR J1748−2446ad: the fastest, F5 at 716 Hz', p: { dm: 235.6, freq: 1950, bandwidth: 0.31, channels: 768 } },
    { name: 'PSR J0437−4715: nearest, brightest, play F3', p: { dm: 2.64, freq: 438, alpha: 42, sightline: 0.15, core: 0.85, height: 40, channels: 1024 } },
    { name: 'PSR J0737−3039A: the double pulsar, F1', p: { alpha: 90, sightline: 0.05, dm: 48.9, core: 0 } },
  ]),
  ...under('Voices to play', [
    { name: 'Sawtooth bass: one pulse and its scattering tail', p: { sightline: 0.92, core: 0.2, height: 25, freq: 420, dm: 50, scatter: 25, dedisp: 'coherent', bandwidth: 0.05, jitter: 0.05 } },
    { name: 'A soft organ: wide beams, blurred on the way', p: { height: 2000, core: 1, sightline: 0.1, alpha: 60, jitter: 0, freq: 300, dm: 60, dedisp: 'coherent', bandwidth: 0.1 } },
    { name: 'A vowel: the hollow cone alone', p: { core: 0, sightline: 0.1, jitter: 0.1, dedisp: 'coherent' } },
    { name: 'Double reed: grazing the cone, close to the star', p: { height: 20, sightline: 0.85, core: 0, jitter: 0.15 } },
    { name: 'Broken radio: wild pulses from the beam’s edge', p: { jitter: 1.8, sightline: 0.95, height: 40, dm: 70, channels: 128 } },
    { name: 'A rumbling drone: a wide beam that flickers', p: { alpha: 12, sightline: 0.6, height: 2000, jitter: 0.6, dm: 60 } },
    { name: 'An octave up: two equal pulses a turn', p: { alpha: 90, sightline: 0, core: 1, height: 30, jitter: 0.1, dedisp: 'coherent' } },
    { name: 'Soft reed: a round pulse from high up', p: { core: 1, sightline: 0, height: 2000, jitter: 0.1 } },
    { name: 'Flute: nearly aligned, grazed', p: { alpha: 12, sightline: 0.9, height: 450, jitter: 0 } },
    { name: 'Buzzing lead: the same beam from 20 km up', p: { core: 1, sightline: 0, height: 20, jitter: 0, dedisp: 'coherent', dm: 1 } },
  ]),
  ...under('Where the beam points', [
    { name: 'Orthogonal rotator: main pulse and interpulse', p: { alpha: 89, sightline: 0.15 } },
    { name: 'Nearly aligned (α = 6°): the beam never leaves us', p: { alpha: 6, sightline: 0.9, height: 450, jitter: 0.1 } },
    { name: 'Grazing the cone: one broad pulse', p: { sightline: 0.92, height: 60 } },
    { name: 'Through the core: a triple pulse', p: { sightline: 0, core: 0.5, height: 60 } },
    { name: 'Hollow cone: two pulses and the gap between', p: { core: 0, sightline: 0, jitter: 0.1 } },
    { name: 'α = 56°: the other pole just reaches us', p: { alpha: 56, height: 450, jitter: 0 } },
    { name: 'Exactly orthogonal: both poles alike, an octave up', p: { alpha: 90, sightline: 0, core: 1, jitter: 0 } },
    { name: 'Low in the beam: sharp, buzzy pulses', p: { height: 30, sightline: 0.5 } },
    { name: 'Flickering single pulses', p: { jitter: 1.4 } },
    { name: 'Just outside the beam: its faint edge', p: { sightline: 1.05, jitter: 0.1 } },
  ]),
  ...under('Across the Galaxy', [
    { name: 'No dedispersion: the pulses smear and sweep', p: { dedisp: 'none', dm: 1.5 } },
    { name: 'A frozen phaser: raise the dispersion, it sweeps', p: { dedisp: 'none', dm: 0.6, bandwidth: 0.3, height: 60, jitter: 0.1 } },
    { name: 'Wide stereo: the right ear hears the pulse late', p: { dedisp: 'none', dm: 0.5, freq: 2200, height: 60, jitter: 0.05, core: 0.2 } },
    { name: 'Smeared past a turn: only the bass survives', p: { dedisp: 'none', dm: 5 } },
    { name: 'LOFAR at 150 MHz: scattering tails', p: { freq: 150, dm: 35, dedisp: 'coherent', bandwidth: 0.3 } },
    { name: 'Deep in the Galaxy (DM 400) at 3 GHz: softened', p: { dm: 400, freq: 3000 } },
  ]),
  ...under('The telescope', [
    { name: 'Coherent dedispersion: sharp from across the Galaxy', p: { dedisp: 'coherent', dm: 150, freq: 5000, height: 20, sightline: 0.5 } },
    { name: 'Eight channels at DM 10: the smear left over', p: { channels: 8, dm: 10 } },
    { name: 'The Parkes survey’s 96 channels, DM 150', p: { dm: 150, freq: 1374, bandwidth: 0.21, channels: 96 } },
  ]),
];
