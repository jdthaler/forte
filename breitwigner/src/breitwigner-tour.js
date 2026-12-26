// breitwigner-tour.js — the guided tour of the Breit-Wigner Keyboard's physics (shared/tour.js)
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('breitwigner', [
  {
    title: 'One state, one line',
    views: ['Lines', 'Decay law'],
    play: [run('A3 C4 E4 A4', { step: 1.2, dur: 1.1 }), chord('A3 E4 A4', { at: 5.2, dur: 2.5 })],
    text: `Every key makes one unstable state, the plainest resonance there is. It has a **mass**, which is the note, and a **width** Γ, and nothing else. Its amplitude turns at its mass and dies at half its width, so each note is a single decaying sine.

The spectrum of that sound is the **Breit–Wigner line**: a peak at the mass, Γ wide at half its height. In Lines each ringing key’s line stands as high as |ψ|², how much of its state is left, and sinks without changing its shape.`,
  },
  {
    title: 'Wide is short, narrow is long',
    views: ['Lines', 'Spectrogram'],
    preset: 'ρ meson: 19 % wide, a thud with hardly a pitch',
    play: [run('A3 C4 E4 A4', { step: 0.5, dur: 0.4, vel: 0.8 }), { at: 2.6, set: { width: 0.0000299 } }, run('A3 C4 E4 A4', { at: 3, step: 0.9, dur: 3 })],
    text: `Width times lifetime is ħ: **τ = ħ/Γ**. The ρ meson’s width is 19 % of its mass, so it lives less than one turn: a thud whose line spreads over several keys, with hardly a pitch.

Then the J/ψ, 30 parts per million wide. Its line is a needle and it would ring for minutes; in 1974 that narrowness was the surprise that announced a new quark. In the spectrogram the first is a short smear, the second a long thin trace.`,
  },
  {
    title: 'A straight line on a log scale',
    views: ['Decay law', 'Lines'],
    set: { width: 0.002 },
    play: [note('A2', { dur: 5 }), note('A3', { at: 0.6, dur: 5 }), note('A4', { at: 1.2, dur: 5 }), note('A5', { at: 1.8, dur: 5 })],
    text: `An unstable state has no memory: in every moment the same share of what is left decays. So the chance that it is still there falls exponentially, and |ψ|², which the Decay law plots, falls with it: a **straight line** on its logarithmic scale, down by a factor e each lifetime.

All four notes have the same Γ/M, so each lives the same number of turns: the bass, turning slower, lasts longer, and each octave doubles the slope.`,
  },
  {
    title: 'Partial widths add',
    views: ['Decay law', 'Lines'],
    set: { width: 0.0003, release: 3 },
    play: [note('C4', { dur: 2, vel: 0.8 }), note('G4', { at: 3.5, dur: 1, vel: 0.8 }), { at: 4.2, pedal: true }, { at: 6.5, pedal: false }],
    text: `A state that can decay in two ways has a width for each, and they **add**. Letting a key go opens a second channel, here 3 Hz wide: the note’s line in the Decay law bends down where the key came up, and its Breit–Wigner line widens as it falls.

The second note is let go with the pedal down, which keeps the channel shut; it bends when the pedal comes up. A firm press into a held key (aftertouch) does the opposite: it keeps making the state, so the note holds as strong as the press, however hard it was struck.`,
  },
  {
    title: 'Formed, not struck',
    views: ['Decay law', 'Amplitude'],
    preset: 'ρ meson: 19 % wide, a thud with hardly a pitch',
    play: [run('A2 E3 A3', { step: 0.6, dur: 0.5, vel: 0.85 }), { at: 2, set: { formation: 1 } }, run('A2 E3 A3', { at: 2.2, step: 1.3, dur: 1, vel: 0.85 }),
      { at: 6.2, set: { width: 0.000196, formation: 0.3 } }, run('A3 C#4 E4 A4', { at: 6.4, step: 0.8, dur: 0.6, vel: 0.8 })],
    text: `So far each state was made at once, as if struck: a sine from nothing. It can also be **formed**, fed by a source that turns with it while its key is held, for the Formation time at most. A ρ lives a few milliseconds, so formation soon balances decay, and it holds a steady tone for as long as it is fed: no longer a thud.

A narrow state, here the η′, takes the whole time to grow: a swell, which then rings on. A source T long carries energies only about 1/T wide (time and energy again), so the note’s line is the Breit–Wigner line seen through that window, and no length of source makes a click.`,
  },
  {
    title: 'A keyboard of weak decays',
    views: ['Lines', 'Decay law'],
    preset: 'Sargent’s rule, Γ ∝ M⁵: ringing bass, ticking top',
    play: [run('A1 A2 A3 A4 A5 A6', { step: 0.7, dur: 6, vel: 0.8 }), { at: 0, pedal: true }, { at: 9, pedal: false }],
    text: `How should the width change from key to key? Until now Γ/M was the same on every key. But a weak decay’s rate grows as the **fifth power** of the energy it releases (Sargent’s rule: it is why the muon lives two millionths of a second and the tau 0.3 trillionths).

With Γ ∝ M⁵ about A4, each octave up is 32 times wider: the bass would ring for hours, under a treble of ticks.`,
  },
  {
    title: 'A harp of resonances',
    views: ['Lines', 'Decay law'],
    set: { width: 0.0015 },
    play: [{ at: 0, pedal: true }, run('D3 A3 D4 F#4 A4 D5 F#5 A5 D6', { step: 0.35, dur: 0.3, vel: 0.7 }), run('G3 B3 D4 G4 B4 D5 G5', { at: 4, step: 0.35, dur: 0.3, vel: 0.6 }), { at: 9.5, pedal: false }],
    text: `With the pedal down every state lives out its own lifetime, and the keyboard is a harp of pure decays. Amplitudes add, so a key struck again while it still rings may be reinforced or cancelled, as its two states fall in or out of step.

Pitch bend is a **boost**: a moving state’s energy γM is sharper, and time dilation stretches its life by the same γ. The mod wheel widens every line.`,
  },
]);
