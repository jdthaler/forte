// fortepiano-tour.js — the guided tour of the Viennese fortepiano's physics (shared/tour.js)
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('fortepiano', [
  {
    title: 'A light hammer on thin strings',
    views: ['Slow motion: hammer, string, bridge force', 'Spectrum'],
    play: [chord('C3 G3 E4', { dur: 2.5, vel: 0.6 }), run('C5 D5 E5 F5 G5 A5 B5 C6', { at: 2.6, step: 0.16, dur: 0.3, vel: 0.65 })],
    text: `Mozart’s piano, as Anton Walter built it in Vienna around 1790: hammers of about **a gram**, wood covered in a few layers of leather, flicked up from below, and strings of thin wire, two to a note. Middle C’s are iron 0.52 mm thick at 140 N each, a fifth of the tension on the Electric Grand’s concert scale.

A hammer lighter than the strings it hits is soon thrown off them by the kinks coming back from the nut (the slow motion): the blow is short, and the note speaks at once.`,
  },
  {
    title: 'Brass below, iron above',
    views: ['Slow motion: hammer, string, bridge force', 'Spectrum'],
    play: [note('F1', { dur: 3, vel: 0.65 }), note('C3', { at: 3, dur: 2.5, vel: 0.65 }), note('C5', { at: 5.5, dur: 2.5, vel: 0.65 })],
    text: `Walter’s lowest octave and a half is **brass**; iron takes over at the c below middle C. From middle C up, each octave’s string is half as long, about four fifths of the way to breaking (the ⓘ beside the slow motion’s title gives its tension).

Carried on to the bottom, that scale would make FF more than 3 m long. The case allows 1.6 m, so the bass is shortened, made of the heavier, softer brass, and left at little more than a quarter of its breaking stress: a darker, gentler bass than iron would give.`,
  },
  {
    title: 'The moderator',
    views: ['Moderator', 'Spectrogram'],
    play: [chord('E4 G4 C5', { dur: 1.6, vel: 0.6 }), chord('F4 A4 D5', { at: 1.6, dur: 1.6, vel: 0.6 }), { at: 3.4, set: { moderator: true } }, chord('E4 G4 C5', { at: 3.5, dur: 1.6, vel: 0.6 }), chord('F4 A4 D5', { at: 5.1, dur: 1.6, vel: 0.6 })],
    text: `Pressing the **left knee lever** slides a strip of cloth between the hammers and the strings: the moderator, for a veiled, distant tone (the soft pedal, MIDI 67, does it here).

Cloth and leather in series are a softer spring than leather alone, and the cloth loses some of the blow as heat. The contact lasts longer and pushes more gently, so the high partials are hardly excited (the moderator view: the same blow bare and through the cloth). The note is quieter and darker at once.`,
  },
  {
    title: 'A thin soundboard',
    views: ['Spectrogram', 'Spectrum'],
    play: [note('D3', { dur: 3.5, vel: 0.65 }), { at: 3.5, set: { boardH: 7 } }, note('D3', { at: 3.6, dur: 3.5, vel: 0.65 })],
    text: `The strings drive a soundboard of thin spruce, here 4 mm. A thin board is light and gives easily, so the bridge moves a lot: the strings hand their energy to it quickly, a bright, quick tone that fades fast. This D falls about 17 dB in its first second.

The second note is on a 7 mm board, stiffer and heavier. It moves less at the bridge, so it takes the energy more slowly: the same D falls only about 9 dB in that second, and sings on. Some notes gain less, as each one meets the board’s own resonances.`,
  },
  {
    title: 'Two strings, two decays',
    views: ['Slow motion: hammer, string, bridge force', 'Spectrogram'],
    play: [note('G4', { dur: 4, vel: 0.65 }), { at: 4, set: { stringing: 'one' } }, note('G4', { at: 4.1, dur: 4, vel: 0.65 })],
    text: `Each note has two strings a hair apart in pitch. Struck together they swing together and push the bridge hard: a fast first decay, the **prompt sound**. As they drift out of step, the part where they oppose each other hardly moves the bridge, and rings on as the **aftersound** (Weinreich, 1977).

The second note is a single string. It falls half as fast at first, so for about a second it is the louder of the two, but no aftersound follows: after two seconds it is 6 dB behind.`,
  },
  {
    title: 'The right knee lever',
    views: ['Spectrogram'],
    play: [chord('C3 C4 E4 G4', { dur: 0.4, vel: 0.65 }), { at: 2, pedal: true }, chord('C3 C4 E4 G4', { at: 2.1, dur: 0.4, vel: 0.65 }), { at: 5.5, pedal: false }],
    text: `Walter’s pianos have no pedals: the player lifts the dampers with the **right knee**, pushing a lever under the keyboard (Space or the sustain pedal here).

The first chord stops when the keys come up. The second is played with the dampers off: the chord rings on, and every other string is free to answer its partials, a faint halo of sympathetic resonance.`,
  },
]);
