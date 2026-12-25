// under.js — a heading over some of an instrument's presets, for its PRESETS:
//   export const PRESETS = [
//     ...under('Voices to play', [{ name: 'Celesta', p: {} }, …]),
//     ...under('Physics to hear', [ … ]),
//   ];
// The headings show in every menu of presets: the page's, the Morph's, the Combinations' and the
// plugin's window. The first preset of the first heading is the instrument's defaults.
export const under = (group, list) => list.map((pr) => ({ ...pr, group }));
