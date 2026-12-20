// mpe.js — MPE (MIDI Polyphonic Expression, MMA/AMEI 2018) for every page, as the plugins have it
// (native/core forte/mpe.h, message for message): a controller that gives each note a channel of
// its own, so that channel's pitch bend, pressure and CC74 (slide) are that note's alone.
//
// Zones: the lower zone's master is channel 1 and its members 2, 3, …; the upper zone's master is
// channel 16 and its members 15, 14, …. The MPE Configuration Message (RPN 6 on a master: how many
// member channels, 0 for none) sets a zone up and resets its members' bend to ±48 semitones; RPN 0
// on a member changes that for the zone. What a master sends (its bend, pressure, controllers) is
// every note's, as plain MIDI is: the instrument's wheel bends by ±2 semitones.
//
// A note's slide (CC74) is how far its finger has moved from where it landed, and which way: 0 where
// it landed (none: the instrument's own setting), 1 at the key's top end (CC74 127, away from the
// player), −1 at its bottom end (0). So a finger resting mid-key on a Seaboard leaves the note as the
// computer keys play it, and one sliding up and one sliding down move it opposite ways (slideFrom).
//
// A channel's bend, pressure and CC74 are its note's from its note-on to its note-off, as the
// specification has it (§3.3: a note ceases to be affected by its channel after its Note Off),
// and what came on the channel before the note-on is where the note starts. The instruments keep
// a note's own expression by key, so a key's is its newest note's: a note struck on a key another
// channel still holds (a repeat whose last note-off comes late, a second finger on the key) takes
// the key from it, and the other channel moves it no more. A note let go with its pressure still
// up leaves its key unpressed (a finger gone presses nothing), and the next note on that key starts
// as hard as its own channel says (none, unless it sent some before its note-on).
//
// The mode: auto (the default) plays plain MIDI until a controller sends the configuration
// message, so an ordinary keyboard plays as ever; on plays as if the lower zone had 15 members
// until one says otherwise; off plays a controller that sent the message as a keyboard: its notes
// play, and what its member channels send of their own (bend, pressure, CC74) is no one's, so no
// note moves on its own and none moves them all. The zones it announces are kept, for on again.
//
//   const mpe = createMpe({ noteBend(key, semitones), noteSlide(key, value), notePressure(key, value) });
//   mpe.midi(data)   true when the message was MPE's own (the page does nothing more with it); a
//                    member's note-on first hands over the key's bend and slide (and its pressure,
//                    where that differs from what the key had), then returns false
//                    (Off: a member's bend, pressure and CC74 are its own and go nowhere)
//   mpe.mode = 'auto' | 'on' | 'off';   mpe.active();   mpe.members(0 | 1);   mpe.reset()
//   bendRatio(P, key, semitones)  a note's bend as a frequency ratio along the keyboard's tuning
//   slideFrom(land, u)  a slide u (0..1) from where the finger landed, −1..1: NaN (none) at the landing

import { tuningCents } from './tuning.js';

export const MODES = [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']];
export const MEMBER_BEND = 48; // semitones: a member's bend, until RPN 0 says otherwise
export const MAX_BEND = 96;    // semitones: no note bends further

// a member channel: the note it plays (−1: none), the key it moves (−1: none: let go, or taken by a
// newer note on the key), and its bend, slide and pressure as last sent
const channel = (note = -1, key = note) => ({ note, key, bend: 0, slide: NaN, land: NaN, press: 0, rpnMsb: 127, rpnLsb: 127, dataMsb: -1 });

// How far a slide u (0..1) has moved from where the finger landed, and which way: NaN (none) where
// it landed or before it landed, 1 at the key's top end, −1 at its bottom end. As forte/mpe.h slideFrom.
export function slideFrom(land, u) {
  if (Number.isNaN(land) || Number.isNaN(u) || u === land) return NaN;
  return u > land ? (u - land) / (1 - land) : -(land - u) / land;
}

export function createMpe(sink) {
  let mode = 'auto';
  let zones = [-1, -1];          // members per zone, from a configuration message (−1: none came)
  let range = [MEMBER_BEND, MEMBER_BEND];
  let ch = Array.from({ length: 16 }, () => channel());
  const given = new Array(128).fill(0); // the pressure each key was last handed
  const press = (key, v) => { given[key] = v; sink.notePressure(key, v); };

  const heard = (z) => Math.max(0, zones[z]); // members per zone, from configuration messages alone
  const members = (z) => {
    if (mode === 'off') return 0;
    if (zones[z] >= 0) return zones[z];
    return mode === 'on' && z === 0 && zones[1] < 0 ? 15 : 0; // no configuration message yet
  };
  const zoneIn = (c, n) => (c >= 1 && c <= n(0) ? 0 : c <= 14 && c >= 15 - n(1) ? 1 : -1);
  const zoneOf = (c) => zoneIn(c, members);
  // a zone of `count` members: the other gives up channels it would share; its members bend ±48 again
  const configure = (z, count) => {
    count = Math.max(0, Math.min(15, count));
    const other = mode === 'off' ? heard(1 - z) : members(1 - z);
    zones[z] = count;
    zones[1 - z] = count > 0 && other > 14 - count ? Math.max(0, 14 - count) : other;
    range[z] = MEMBER_BEND;
  };

  const mpe = {
    get mode() { return mode; },
    set mode(m) {
      m = MODES.some(([id]) => id === m) ? m : 'auto';
      if (m === mode) return;
      mode = m;
      ch = ch.map((c) => channel(c.note, c.key));
    },
    members,
    active: () => members(0) > 0 || members(1) > 0,
    isMember: (c) => zoneOf(c) >= 0,
    memberBend: (z) => range[z],
    reset() { zones = [-1, -1]; range = [MEMBER_BEND, MEMBER_BEND]; ch = ch.map(() => channel()); given.fill(0); },
    midi(data) {
      const [st, d1, d2] = data, cmd = st & 0xf0, c = st & 0x0f, C = ch[c], off = mode === 'off';
      const zone = off ? zoneIn(c, heard) : zoneOf(c); // Off: the zones announced, for their members' own
      if (cmd === 0xb0) {
        // RPNs: 101 and 100 choose one, 6 (and 38) set it; 6 on a master for RPN 6 configures its zone
        if (d1 === 101) { C.rpnMsb = d2; C.dataMsb = -1; return false; }
        if (d1 === 100) { C.rpnLsb = d2; C.dataMsb = -1; return false; }
        if ((d1 === 6 || d1 === 38) && C.rpnMsb === 0) {
          if (d1 === 6) C.dataMsb = d2;
          if (C.rpnLsb === 6 && d1 === 6 && (c === 0 || c === 15)) configure(c === 0 ? 0 : 1, d2);
          else if (C.rpnLsb === 0 && zone >= 0 && C.dataMsb >= 0) range[zone] = C.dataMsb + (d1 === 38 ? d2 / 100 : 0); // semitones, then cents
          return false;
        }
        if (d1 === 74 && zone >= 0) {
          if (off) return true; // a member's slide, no one's
          C.slide = d2 / 127;
          if (C.key >= 0) {
            if (Number.isNaN(C.land)) C.land = C.slide; // the first since the note-on: where it landed
            sink.noteSlide(C.key, slideFrom(C.land, C.slide));
          }
          return true;
        }
        return false;
      }
      if (zone < 0) return false;
      if (off) return cmd === 0xe0 || cmd === 0xd0; // a member's bend and pressure, no one's; its notes play as any key's
      if (cmd === 0x90 && d2 > 0) {
        for (const o of ch) if (o.key === d1) o.key = -1; // the key's newest note moves it (none of the others)
        C.note = C.key = d1;
        C.land = C.slide; // the CC74 sent just before it (NaN: the next one)
        sink.noteBend(C.key, C.bend * range[zone]);
        sink.noteSlide(C.key, slideFrom(C.land, C.slide));
        if (given[d1] !== C.press) press(d1, C.press); // as hard as its channel says: none, unless it sent some before
        return false;
      }
      if ((cmd === 0x80 || cmd === 0x90) && d1 === C.note) { // its note let go: the next lands afresh, from no press
        if (C.key >= 0 && given[C.key] !== 0) press(C.key, 0);
        C.note = C.key = -1; C.slide = NaN; C.land = NaN; C.press = 0;
        return false;
      }
      if (cmd === 0xe0) {
        C.bend = Math.max(-1, ((d2 << 7) + d1 - 8192) / 8191);
        if (C.key >= 0) sink.noteBend(C.key, C.bend * range[zone]);
        return true;
      }
      if (cmd === 0xd0) {
        C.press = d1 / 127;
        if (C.key >= 0) press(C.key, C.press);
        return true;
      }
      return false;
    },
  };
  return mpe;
}

// A note's pitch bend as a frequency ratio: `semitones` along the keyboard's tuning (the page's P)
// from `key` (between keys the cents in between, as a glide), so a slide to the next key lands on
// its tuned pitch; 2^(semitones/12) in equal temperament. As forte/mpe.h bendRatio.
export function bendRatio(P, key, semitones) {
  const s = Number.isFinite(semitones) ? Math.max(-MAX_BEND, Math.min(MAX_BEND, semitones)) : 0;
  const r = 2 ** (s / 12), c = tuningCents(P);
  if (c.every((x) => x === 0)) return r;
  const at = (k) => 2 ** (c[((k % 12) + 12) % 12] / 1200);
  const m = key + s, k = Math.floor(m), t = m - k;
  return (r * (t === 0 ? at(k) : at(k) ** (1 - t) * at(k + 1) ** t)) / at(key);
}
