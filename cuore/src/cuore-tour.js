// cuore-tour.js — the guided tour of the CUORE keyboard's physics (shared/tour.js)
import { tour, note, run } from '../../shared/tour.js';

export const TOUR = tour('cuore', [
  {
    title: 'A thermometer for single decays',
    views: ['The bolometer', 'The pulses'],
    play: [note('A3', { dur: 5 })],
    text: `CUORE, under the Gran Sasso mountain, looks for **neutrinoless double-beta decay** of tellurium-130 in 988 crystals of tellurium dioxide, cooled to 10 mK. At that temperature a crystal’s heat capacity is so small that a single decay’s few MeV **warm it measurably**: each crystal is a bolometer.

A germanium thermistor glued to it reads the temperature. A heater beside it fires known pulses to calibrate it: here the heater fires at the note’s rate, and the sound is the thermistor’s voltage, sped up.`,
  },
  {
    title: 'A formant from heat flow',
    views: ['The pulses', 'Spectrogram'],
    preset: 'A choir’s “ah”: cold, on long wires',
    play: [run('C3 G3 C4 G4 C5', { step: 1.2, dur: 1.1 })],
    text: `Each pulse **rises** as the heat reaches the thermistor and **fades** as it leaks out through the Teflon holders to the copper frame. Every key’s pulse train passes through the same filter.

Here the crystal is at 7 mK and its wires are long. The bias heats the thermistor, the heating lowers its resistance, and the wires’ capacitance answers late, so each pulse **rings**. As the note moves up the scale, its harmonics stay loud in **one band**, near 850 Hz, like the formant of a voice singing “ah”.`,
  },
  {
    title: 'Warmer and darker',
    views: ['The pulses', 'The bolometer'],
    preset: 'CUORE’s first data, at 15 mK: dark and round',
    play: [note('A3', { dur: 3 }), { at: 3, set: { tbase: 10 } }, note('A3', { at: 3.1, dur: 3 })],
    text: `A crystal’s heat capacity grows as **T³** (Debye). At 15 mK, where CUORE took its first data, it holds over three times the heat it does at 10 mK, and lets it go four times more slowly: the pulses linger, and the first note is darker than the second.

It is about as loud. The same pulse warms the crystal less, but at 10 mK the bias current holds the thermistor’s electrons 1.6 mK above the crystal, where they feel less of each pulse.

Every millikelvin matters: that is why the cryostat is the coldest cubic metre in the known universe.`,
  },
  {
    title: 'Saturation',
    views: ['The pulses', 'Spectrum'],
    preset: '50 MeV in a small, warm crystal: hard keys saturate',
    play: [note('A3', { dur: 2.5, vel: 1 }), note('A3', { at: 2.5, dur: 2.5, vel: 0.15 })],
    text: `Here 50 MeV lands in a crystal of 1.5 cm at 20 mK, and warms it so far that the thermistor no longer answers in proportion (the solid pulse falls short of the dashed one): it **saturates**, and its peak is blunted.

Hard, then soft: the hard note is mellower as well as louder. In CUORE’s 5 cm crystals the departure is small at the energies it looks at, and it corrects its energy scale for it.`,
  },
  {
    title: 'A smaller crystal',
    views: ['The bolometer', 'The pulses'],
    preset: 'Cuoricino’s small crystal, 3 × 3 × 6 cm',
    play: [note('A3', { dur: 3 }), { at: 3, set: { side: 5 } }, note('A3', { at: 3.1, dur: 3 })],
    text: `Cuoricino, CUORE’s forerunner, also ran smaller crystals, 3 × 3 × 6 cm. They have under half the heat capacity of CUORE’s 5 cm cubes, so about twice the signal for the same energy, and pulses that fall faster: a brighter note.

Bigger crystals hold more tellurium per channel, which is what a rare-decay search needs: a trade between mass and sensitivity.`,
  },
]);
