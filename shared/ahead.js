// ahead.js — what a note needs worked out before it sounds (a bar's modes, a pipe's voicing: a few
// milliseconds a key), built by the page with the WebAssembly model and sent with the note, so that the
// audio thread never works it out. Built ahead, a key at a time from the last one played outwards,
// while nothing else happens; kept until a control changes how the keys are cut.
//
//   const bars = buildAhead({
//     instrument: INSTRUMENT,
//     cut: ['depth', …],                          the parameters the data depends on, beside the tuning
//     build: (key, P) => model.voiceData(key, P),
//     now: () => ({ P: shell.P, key: focus }),    the page's parameters, and the key to begin at
//   });
//   createShell({ …, noteData: bars.noteData, onParam: (id) => { bars.changed(id); … } });
//   bars.start();                                 once the shell is there

import { TUNING_KEEP } from './tuning.js';

const KEPT = 256;  // the most keys' data kept: every key, cut two ways or more
const PAUSE = 200; // ms: after a change, before the first key (a slider on its way changes them all again)
const APART = 15;  // ms: between keys, for the page to draw and play

export function buildAhead({ instrument, cut, build, now }) {
  const data = new Map(), ids = [...cut, ...TUNING_KEEP], opens = instrument.compass?.param;
  let timer;

  /** How the keys are cut, as one string: two settings with the same one share their data. */
  const cutOf = (P) => ids.map((id) => P[id]).join('|');

  function of(key, P) {
    const id = `${key}|${cutOf(P)}`;
    let d = data.get(id);
    if (!d) { d = build(key, P); if (data.size >= KEPT) data.clear(); data.set(id, d); }
    return d;
  }

  function start() {
    clearTimeout(timer);
    const { P, key } = now(), as = cutOf(P), keys = [];
    const [lo, hi] = opens && !P[opens] ? instrument.compass.keys : instrument.range; // the keys that play
    for (let k = lo; k <= hi; k++) if (!data.has(`${k}|${as}`)) keys.push(k);
    keys.sort((a, b) => Math.abs(a - key) - Math.abs(b - key));
    const next = () => {
      const k = keys.shift(), { P: p } = now();
      if (k === undefined || as !== cutOf(p)) return;
      of(k, p);
      timer = setTimeout(next, APART);
    };
    timer = setTimeout(next, PAUSE);
  }

  return {
    cutOf,
    start,
    noteData: (key, vel, P) => of(key, P),
    /** A control moved ('*': all of them, a preset): starts again when it changes the data or the keys that play. */
    changed: (id) => { if (id === '*' || id === opens || ids.includes(id)) start(); },
  };
}
