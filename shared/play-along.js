// play-along.js — a song that waits for you: which of its notes are yours, and what it does while
// it waits (shared/songs.js plays it). No browser needed: test/songs-tests.mjs runs it in Node.
//
//   const { steps, rest } = partOf(events, 'tune' | 'all', { plays })
//     events  a song's (shared/midifile.js: playable, moved to fit the keys)
//     plays   key → whether the instrument sounds it; the notes it doesn't aren't asked for
//     steps   what you play: [{ t, keys }], t in the song's seconds, a chord's keys together
//     rest    the other events, which the song plays itself
//   const along = new Along(steps, t)   from t seconds into the song
//     along.t, along.keys, along.then   where the song waits, the keys it still waits for, the step after's
//     along.press(key)                  true when that was the last of them: the song may go on from .was
//   catchUp(events, t)                  the events to send when you play ahead of the song: of its
//                                       events before t, not the notes that would also have ended by t

/** Notes that start within this of each other, in seconds, are one chord. */
export const GATHER = 0.045;

const isOn = (d) => (d[0] & 0xf0) === 0x90 && d[2] > 0;
const isOff = (d) => (d[0] & 0xf0) === 0x80 || ((d[0] & 0xf0) === 0x90 && d[2] === 0);
const voiceOf = (e) => `${e.track ?? 0}:${e.data[0] & 0x0f}`;

// a song's notes, in time order: { t, end, key, voice, on, off } (on and off its events; one never let go ends with the song)
function notesOf(events) {
  const open = new Map(), notes = [], last = events.at(-1)?.t ?? 0;
  for (const e of events) {
    const id = `${voiceOf(e)}:${e.data[1]}`;
    if (isOn(e.data)) {
      const n = { t: e.t, end: last, key: e.data[1], voice: voiceOf(e), on: e, off: null };
      notes.push(n);
      if (!open.has(id)) open.set(id, []);
      open.get(id).push(n);
    } else if (isOff(e.data)) {
      const n = open.get(id)?.shift();
      if (n) { n.end = e.t; n.off = e; }
    }
  }
  return notes;
}
// the notes with nothing higher sounding as they start (or starting with them): the top line
function topLine(notes) {
  const top = [];
  let sounding = [], ahead = 0;
  for (const n of notes) {
    while (ahead < notes.length && notes[ahead].t <= n.t + GATHER) sounding.push(notes[ahead++]);
    sounding = sounding.filter((m) => m.end > n.t + GATHER || m === n);
    if (!sounding.some((m) => m.key > n.key && m.end > n.t + GATHER)) top.push(n);
  }
  return top;
}

/** Your part of a song: every note, or its tune, the top line of the voice (a track's channel) that is on top the most. */
export function partOf(events, part, { plays = () => true } = {}) {
  const notes = notesOf(events).filter((n) => plays(n.key));
  let mine = notes;
  if (part === 'tune') {
    const count = new Map();
    for (const n of topLine(notes)) count.set(n.voice, (count.get(n.voice) ?? 0) + 1);
    const voice = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
    mine = topLine(notes.filter((n) => n.voice === voice));
  }
  const steps = [];
  for (const n of mine) {
    const s = steps.at(-1);
    if (s && n.t <= s.t + GATHER) { if (!s.keys.includes(n.key)) s.keys.push(n.key); } else steps.push({ t: n.t, keys: [n.key] });
  }
  // the song leaves out your notes, and any other voice's note on a key you play with it
  const out = new Set();
  const drop = (n) => { out.add(n.on); if (n.off) out.add(n.off); };
  mine.forEach(drop);
  let i = 0;
  for (const n of notes) {
    while (i < steps.length - 1 && steps[i + 1].t <= n.t + GATHER) i++;
    if (steps[i] && Math.abs(steps[i].t - n.t) <= GATHER && steps[i].keys.includes(n.key)) drop(n);
  }
  return { steps, rest: events.filter((e) => !out.has(e)) };
}

/** Where the player is in their steps: the keys still wanted before the song goes on. */
export class Along {
  constructor(steps, t = 0) {
    this.steps = steps;
    this.at = steps.findIndex((s) => s.t >= t - GATHER);
    if (this.at < 0) this.at = steps.length;
    this.was = t;
    this.want();
  }
  want() { this.left = new Set(this.steps[this.at]?.keys); }
  get t() { return this.steps[this.at]?.t ?? Infinity; }
  get keys() { return [...this.left]; }
  get then() { return this.steps[this.at + 1]?.keys ?? []; }
  press(key) {
    if (!this.left.delete(key) || this.left.size) return false;
    this.was = this.t; this.at++;
    this.want();
    return true;
  }
}

/** The events to send at once, played ahead to t: all but the notes that have ended by then. */
export function catchUp(events, t) {
  const ended = new Set();
  for (const n of notesOf(events)) if (n.off && n.off.t < t) { ended.add(n.on); ended.add(n.off); }
  return events.filter((e) => !ended.has(e));
}
