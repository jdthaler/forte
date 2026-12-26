// MPE checks: shared/mpe.js against the MPE specification (zones, the configuration message, the
// members' bend range, what a member's note carries), its bends along the tunings, and every
// instrument's engine with one note's own expression: a bend of none and a slide of none leave it
// bit for bit as it was, an instrument that can't bend or slide one note ignores them, one that can
// moves that note's pitch by the bend, and the wildest streams leave it finite.
// Run: node test/mpe-tests.mjs [slug…]

import assert from 'node:assert/strict';
import { createMpe, bendRatio, slideFrom, MEMBER_BEND } from '../shared/mpe.js';
import { tunedFreq } from '../shared/tuning.js';
import { INSTRUMENTS } from '../shared/registry.js';
import { slideOf } from '../shared/expression.js';
import { wheelValue, slideValue } from '../shared/midi.js';
import { loadInstrument, defaultsOf, Player } from '../tools/headless.mjs';
import { loadEngine } from '../tools/engine.mjs';
import { fft } from '../tools/audio-util.mjs';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b} (± ${tol})`);
const only = process.argv.slice(2);

// ---- the decoder ------------------------------------------------------------------------------------
// a decoder and what it handed over, as [kind, key, value]
function decoder(mode = 'auto') {
  const got = [];
  const mpe = createMpe({ noteBend: (k, v) => got.push(['bend', k, v]), noteSlide: (k, v) => got.push(['slide', k, v]), notePressure: (k, v) => got.push(['pressure', k, v]) });
  mpe.mode = mode;
  const take = () => got.splice(0);
  const cc = (ch, n, v) => mpe.midi([0xb0 | ch, n, v]);
  const mcm = (master, n) => { cc(master, 101, 0); cc(master, 100, 6); cc(master, 6, n); };
  const bend = (ch, semis, range = MEMBER_BEND) => { const b = Math.round((semis / range) * 8191) + 8192; return mpe.midi([0xe0 | ch, b & 127, b >> 7]); };
  return { mpe, take, cc, mcm, bend };
}

console.log('the decoder');
await test('Auto is plain MIDI until the configuration message (RPN 6 on channel 1: the lower zone), then channels 2 … n + 1 are notes\' own', () => {
  const { mpe, take, mcm, bend } = decoder();
  assert.equal(mpe.active(), false);
  assert.equal(mpe.midi([0x91, 60, 100]), false);
  assert.equal(bend(1, 12), false, 'plain MIDI: the page bends every note');
  assert.deepEqual(take(), []);
  mcm(0, 7);
  assert.equal(mpe.active(), true);
  assert.equal(mpe.members(0), 7);
  assert.ok(mpe.isMember(1) && mpe.isMember(7) && !mpe.isMember(8) && !mpe.isMember(0), 'members 2–8, master 1');
  bend(3, 5);
  assert.equal(mpe.midi([0x93, 62, 90]), false, 'the note plays as ever');
  const [b, s] = take();
  assert.deepEqual([b[0], b[1], s[0], s[1]], ['bend', 62, 'slide', 62], 'with its channel\'s bend and slide first');
  near(b[2], 5, 0.01, 'bend');
  assert.ok(Number.isNaN(s[2]), 'no slide yet');
  assert.equal(bend(3, -7), true, 'its channel\'s bend is the note\'s');
  assert.equal(mpe.midi([0xb3, 74, 64]), true, 'its first slide is where the finger landed');
  assert.equal(mpe.midi([0xb3, 74, 127]), true);
  assert.equal(mpe.midi([0xd3, 64, 0]), true);
  const [b2, s1, s2, p2] = take();
  near(b2[2], -7, 0.01, 'bend'); assert.ok(Number.isNaN(s1[2]), 'landed: none'); assert.deepEqual(s2, ['slide', 62, 1]); assert.deepEqual(p2, ['pressure', 62, 64 / 127]);
  assert.equal(bend(0, 1), false, 'the master\'s bend is every note\'s');
  assert.equal(mpe.midi([0xd0, 30, 0]), false, 'and its pressure');
  assert.equal(mpe.midi([0xb3, 64, 127]), false, 'a member\'s pedal is the instrument\'s');
  assert.equal(mpe.midi([0x83, 62, 0]), false);
  assert.deepEqual(take(), [['pressure', 62, 0]], 'let go with its pressure up: its key unpressed');
  assert.equal(bend(3, 2), true, 'its channel\'s bend after the note-off is the channel\'s still…');
  assert.deepEqual(take(), [], '…and moves the released note no more (the specification, §3.3)');
  mcm(0, 0);
  assert.equal(mpe.active(), false, 'RPN 6 of 0 ends the zone');
  assert.equal(bend(3, 2), false);
});
await test('a slide is from where the finger landed (a Seaboard\'s CC74 just before its note-on), signed: none there, 1 at the key\'s top end, −1 at its bottom; a new note lands afresh', () => {
  const { mpe, take, cc, mcm } = decoder();
  mcm(0, 15);
  const slides = () => take().filter(([t]) => t === 'slide').map(([, , v]) => v);
  cc(1, 74, 64); mpe.midi([0x91, 60, 100]);
  assert.ok(Number.isNaN(slides()[0]), 'struck mid-key: the instrument\'s own setting');
  for (const [v, want] of [[96, 32 / 63], [127, 1], [64, NaN], [32, -0.5], [0, -1]]) {
    cc(1, 74, v);
    const [got] = slides();
    if (Number.isNaN(want)) assert.ok(Number.isNaN(got), `back at ${v}: none`); else near(got, want, 1e-12, `slid to ${v}`);
  }
  mpe.midi([0x81, 60, 0]);
  mpe.midi([0x91, 62, 100]);
  assert.ok(Number.isNaN(slides()[0]), 'the next note on the channel, with no CC74 before it: none');
  cc(1, 74, 20);
  assert.ok(Number.isNaN(slides()[0]), 'its first CC74 is where it landed');
  cc(1, 74, 10);
  near(slides()[0], -0.5, 1e-12, 'then it slides from there, down');
  assert.ok(Number.isNaN(slideFrom(NaN, 0.3)) && Number.isNaN(slideFrom(0.3, 0.3)) && slideFrom(0, 1) === 1 && slideFrom(1, 0) === -1);
});
await test('a note repeated quickly presses as the first did: a channel moves its note only until its note-off, a newer note on the key takes it from a channel still holding it, and each note starts as hard as its own channel says', () => {
  const { mpe, take, mcm } = decoder();
  mcm(0, 15);
  const P = (ch, v) => mpe.midi([0xd0 | ch, v, 0]), on = (ch, k) => mpe.midi([0x90 | ch, k, 100]), off = (ch, k) => mpe.midi([0x80 | ch, k, 64]);
  const presses = () => take().filter(([t]) => t === 'pressure');
  // the same channel again (as the specification asks of a repeat): each note pressed by its own
  on(1, 60); P(1, 120); P(1, 0); off(1, 60); P(1, 0); on(1, 60); P(1, 90);
  assert.deepEqual(presses(), [['pressure', 60, 120 / 127], ['pressure', 60, 0], ['pressure', 60, 90 / 127]]);
  off(1, 60); take();
  // the next channel, the first's last messages coming after its note-off: they move no one
  on(1, 62); P(1, 110); off(1, 62);
  assert.deepEqual(presses(), [['pressure', 62, 110 / 127], ['pressure', 62, 0]], 'let go pressed: its key unpressed');
  on(2, 62); P(2, 100); P(1, 0); mpe.midi([0xe1, 0, 0]); P(2, 101);
  assert.deepEqual(presses(), [['pressure', 62, 100 / 127], ['pressure', 62, 101 / 127]], 'the released channel\'s pressure reaches no note');
  off(2, 62); take();
  // a second finger on the key before the first lets go: the newest note's channel moves the key
  on(3, 64); P(3, 110); take();
  on(4, 64);
  assert.deepEqual(presses(), [['pressure', 64, 0]], 'the second note starts as hard as its own channel says: none yet');
  P(3, 40); P(3, 0); off(3, 64);
  assert.deepEqual(take(), [], 'the first finger lifting moves the key no more');
  P(4, 90);
  assert.deepEqual(presses(), [['pressure', 64, 90 / 127]]);
  off(4, 64);
  assert.deepEqual(presses(), [['pressure', 64, 0]], 'its own note-off still lets go of the key');
  // pressure sent before a note-on is where its note starts (the specification: tracked on every member channel)
  P(5, 70);
  assert.deepEqual(take(), [], 'no note on the channel: no one\'s yet');
  on(5, 67);
  assert.deepEqual(presses(), [['pressure', 67, 70 / 127]], 'the note starts there');
});
await test('the upper zone (RPN 6 on channel 16) takes channels 15 down; two zones share the fourteen between their masters', () => {
  const { mpe, mcm } = decoder();
  mcm(15, 3);
  assert.equal(mpe.members(1), 3);
  assert.ok(mpe.isMember(14) && mpe.isMember(12) && !mpe.isMember(11) && !mpe.isMember(15));
  mcm(0, 15);
  assert.deepEqual([mpe.members(0), mpe.members(1)], [15, 0], 'a lower zone of 15 leaves the upper none');
  mcm(15, 4);
  assert.deepEqual([mpe.members(0), mpe.members(1)], [10, 4], 'an upper zone of 4 shrinks the lower to 10');
});
await test('RPN 0 on a member sets its zone\'s bend range (semitones, and cents by CC38); the configuration message puts it back to ±48', () => {
  const { mpe, take, cc, mcm, bend } = decoder();
  mcm(0, 15);
  assert.equal(mpe.memberBend(0), 48);
  cc(5, 101, 0); cc(5, 100, 0); cc(5, 6, 24); cc(5, 38, 50);
  assert.equal(mpe.memberBend(0), 24.5);
  mpe.midi([0x92, 60, 100]); take();
  bend(2, 24.5, 24.5);
  near(take()[0][2], 24.5, 1e-9, 'a full bend');
  cc(0, 101, 0); cc(0, 100, 0); cc(0, 6, 12);
  assert.equal(mpe.memberBend(0), 24.5, 'the master\'s range is its own (the instrument\'s wheel)');
  mcm(0, 15);
  assert.equal(mpe.memberBend(0), 48);
});
await test('On is the lower zone of 15 with no configuration message; Off plays a controller\'s notes, its own bend, pressure and slide no one\'s; Auto is the default', () => {
  assert.equal(decoder().mpe.mode, 'auto');
  const on = decoder('on');
  assert.equal(on.mpe.members(0), 15);
  assert.equal(on.bend(1, 3), true);
  const off = decoder('off');
  assert.equal(off.bend(1, 3), false, 'no zone announced: plain MIDI, as Auto');
  off.mcm(0, 15);
  assert.equal(off.mpe.active(), false);
  assert.equal(off.mpe.isMember(1), false, 'a member\'s note is a key\'s like any other');
  assert.equal(off.mpe.midi([0x91, 60, 100]), false, 'its note plays');
  assert.equal(off.bend(1, 3), true, 'its bend: no one\'s');
  assert.equal(off.mpe.midi([0xd1, 90, 0]), true, 'its pressure: no one\'s');
  assert.equal(off.mpe.midi([0xb1, 74, 100]), true, 'its slide: no one\'s');
  assert.equal(off.mpe.midi([0x81, 60, 0]), false, 'its note-off plays');
  assert.deepEqual(off.take(), [], 'nothing handed to any note');
  assert.equal(off.bend(0, 1, 2), false, 'the master\'s bend is every note\'s, as ever');
  off.mpe.mode = 'auto';
  assert.equal(off.mpe.active(), true, 'what came on Off is kept for Auto');
  assert.equal(off.mpe.members(0), 15);
});
await test('a note\'s bend follows the tuning: 2^(s/12) in equal temperament; a slide to another key lands on its tuned pitch in meantone, at 415 Hz and in a custom temperament', () => {
  for (const s of [-48, -1, 0, 0.5, 7, 48]) assert.equal(bendRatio({ pitch: 440, temperament: 'equal' }, 60, s), 2 ** (s / 12));
  for (const P of [{ temperament: 'meantone', tuningRoot: 0, pitch: 440 }, { temperament: 'werckmeister', tuningRoot: 3, pitch: 415 }, { temperament: 'custom', tuningRoot: 0, pitch: 440, cents3: 20, cents8: -30 }]) {
    for (const key of [57, 60, 61, 66]) for (const s of [-12, -5, -1, 1, 2, 7, 24]) {
      near(tunedFreq(P, key) * bendRatio(P, key, s), tunedFreq(P, key + s), 1e-9 * tunedFreq(P, key + s), `${P.temperament} ${key} + ${s}`);
    }
  }
  near(bendRatio({ pitch: 440, temperament: 'equal' }, 60, 500), 2 ** 8, 1e-9, 'no further than 96 semitones');
});

// ---- every instrument ---------------------------------------------------------------------------------
const slugs = ['template', ...INSTRUMENTS.filter((i) => i.ready).map((i) => i.id)].filter((s) => !only.length || only.includes(s));
const FS = 48000;
const differs = (a, b) => a.some((x, i) => x !== b[i]);

// A key's magnitude spectrum after the attack, the engine's own output; and how far b's lies from a's,
// in cents (as test/tuning-tests.mjs measures a tuning)
function spectrum([L, R], fs) {
  const N = 1 << 17, re = new Float64Array(N), im = new Float64Array(N), a = Math.round(0.15 * fs), n = L.length - a;
  for (let i = 0; i < n; i++) re[i] = (L[a + i] + R[a + i]) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  fft(re, im, false);
  const mag = new Float64Array(N / 2);
  for (let k = 0; k < N / 2; k++) mag[k] = Math.sqrt(Math.hypot(re[k], im[k]));
  return { mag, df: fs / N };
}
function shift(a, b, guess) {
  const lo = Math.round(40 / a.df), hi = Math.round(6000 / a.df);
  const score = (c) => {
    const s = 2 ** (c / 1200);
    let x = 0;
    for (let k = lo; k < hi; k++) {
      const j = k * s, j0 = Math.floor(j), t = j - j0;
      x += a.mag[k] * (b.mag[j0] * (1 - t) + b.mag[j0 + 1] * t);
    }
    return x;
  };
  let best = guess, bestS = -Infinity;
  for (let c = guess - 40; c <= guess + 40; c += 1) { const s = score(c); if (s > bestS) { bestS = s; best = c; } }
  let l = best - 1, r = best + 1;
  for (let it = 0; it < 30; it++) { const m1 = l + (r - l) / 3, m2 = r - (r - l) / 3; if (score(m1) < score(m2)) l = m1; else r = m2; }
  return (l + r) / 2;
}
// Instruments whose spectrum does not stretch with the pitch (test/tuning-tests.mjs OWN), or whose
// bend does not (the NMR keyboard's moves every line by the same hertz; the resonator piano's moves
// its drive to another harmonic; a whistler sweeps too broad a band to find a shift in; a drum's
// tension moves its note by the bend and its overtones a little more or less, by the air's share of
// each): their own suites measure a note's bend
const OWN = ['bubbles', 'quantum', 'blackhole', 'nmr', 'resonator', 'whistlers', 'ring', 'drums'];
// Instruments whose physics pulls a bent note off its ratio, as it pulls the wheel's (their own
// suites check a note's bend against the wheel's): cents allowed
const LOOSE = { windharp: 8, arc: 12, cellulophone: 10, telharmonium: 10 }; // the wake pulls a string toward its shedding; the arc's lag pulls its coil;
// the discs and the shafts reach a struck note's bend through their inertia (one motor: the newest key's)

// Instruments whose pressure takes a while to be heard (the hydraulis's pumps), or is heard only
// with a control on (the cimbalom's tremolo)
const PRESS_SLOW = ['hydraulis', 'project8'], PRESS_WITH = { cimbalom: { roll: 12 } };
// Instruments whose note's bend is measured with the strings that don't bend silent (the hurdy-gurdy's drones),
// or the Telharmonium's flywheel at its lightest
const BEND_WITH = { hurdygurdy: { trompette: false, mouche: false, gros: false }, vibraphone: { tubes: false }, marimba: { tubes: false }, telharmonium: { flywheel: 0.2 } }; // (and the bars' tubes, which stay on the note)
// Instruments whose note's bend is heard only past a certain reach (the resonator piano's: another harmonic)
const BEND_FAR = { resonator: 4 };
// Instruments whose one motor turns every note: it follows the newest held key's own bend
const ONE_MOTOR = ['organ', 'telharmonium', 'cellulophone'];
// Instruments whose slide is heard only with a control set (the birdsong's syllable rate: a whistle has none)
const SLIDE_WITH = { birdsong: { syllable: 'trill' } };

console.log('the instruments');
for (const slug of slugs) {
  const I = await loadInstrument(slug), Engine = await loadEngine(I), D = defaultsOf(I);
  const [lo, hi] = I.compass?.keys ?? I.range ?? [36, 96];
  const keys = [60, 64, 67].map((k) => Math.min(hi - 2, Math.max(lo + 2, k)));
  const play = (events, sec = 0.6, fs = FS) => new Player(I, Engine, fs, D).render(sec, [...keys.flatMap((k) => [[0.01, 'on', k, 0.7], [0.45, 'off', k]]), ...events]);
  const plain = play([]);
  const { bend = 0, slide = false, press = false } = I.mpe ?? {};
  const sl = slideOf(I), slP = sl && I.groups.flatMap((g) => g.params).find((q) => q.id === sl.param);
  await test(`${slug}: ${bend ? `one note bends ${I.mpe.way || press ? `${I.mpe.way ?? 'up'} by ` : '±'}${bend} semitones` : 'no note bends alone'}${slide ? `, and slides its own ${sl.param}` : ''}; a bend and a slide of none, before and while a note sounds, change nothing at all`, () => {
    if (I.mpe) assert.deepEqual(Object.keys(I.mpe).filter((k) => !['bend', 'slide', 'press', 'way'].includes(k)), [], 'mpe: { bend, slide, press, way }');
    if (I.mpe?.way !== undefined) assert.ok(['up', 'down'].includes(I.mpe.way) && bend > 0, "mpe.way: 'up' or 'down', for a note that bends");
    if (I.glide !== undefined) assert.ok(bend > 0 && typeof I.glide === 'string' && I.glide.length > 3 && I.glide.length < 90 && !/[.]$/.test(I.glide), 'glide: a short phrase, no full stop, for a note that bends');
    if (slide) assert.ok(slP, 'a slide moves a parameter of its own (the mod wheel\'s, or the one mpe.slide names)');
    const none = play(keys.flatMap((k) => [[0, 'noteBend', k, 0], [0, 'slide', k, NaN], [0.2, 'noteBend', k, 0], [0.2, 'slide', k, NaN]]));
    assert.ok(!differs(none[0], plain[0]) && !differs(none[1], plain[1]), 'a bend of 0 and no slide change the sound');
    const far = BEND_FAR[slug] ?? 1, bent = play([[0, 'noteBend', keys[0], 5 * far], [0.2, 'noteBend', keys[1], -3 * far], [0.25, 'noteBend', keys[2], 2 * far]]) /* every key: one arc follows only its newest */, slid = play([[0, 'slide', keys[0], 1], [0.2, 'slide', keys[1], 0.5]]);
    assert.equal(differs(bent[0], plain[0]), bend > 0, bend ? 'a note\'s bend changes the sound' : 'an instrument that cannot bend one note ignores its bend');
    if (!slide) assert.ok(!differs(slid[0], plain[0]), 'an instrument whose notes have no slide ignores it');
    else { // slid as far as it goes before its note, up the key and down: it sounds otherwise each way
      const P = { ...D, ...SLIDE_WITH[slug] }, playAt = (ev, oneWay) => new Player(I, Engine, FS, P, { oneWay }).render(0.6, [...keys.flatMap((k) => [[0.01, 'on', k, 0.7], [0.45, 'off', k]]), ...ev]);
      const base = playAt([]), far = playAt(keys.map((k) => [0, 'slide', k, 1])), low = playAt(keys.map((k) => [0, 'slide', k, -1])); // every key: an arc follows only its newest
      const moved = (x, y) => differs(x[0], y[0]) || differs(x[1], y[1]);
      assert.equal(slideValue(slP, 1, sl), wheelValue(slP, 127, sl.max), 'up the key as the wheel goes up');
      assert.ok(moved(far, base), `its notes slid fully up (${sl.param} ${slideValue(slP, 1, sl)}) sound otherwise`);
      assert.ok(moved(low, base), `and slid fully down (${sl.param} ${slideValue(slP, -1, sl)})`);
      // One-way slide on Up only (the player's: shared/midi.js oneWaySlide): where down goes as up, it goes nowhere
      const upOnly = playAt(keys.map((k) => [0, 'slide', k, -1]), 'up');
      if (sl.min === sl.max) {
        assert.ok(!moved(low, far), 'with no room the other way (or one way only: oneWay), down as up');
        assert.ok(Number.isNaN(slideValue(slP, -0.5, sl, 'up')) && slideValue(slP, 0.5, sl, 'up') === slideValue(slP, 0.5, sl), 'Up only: down is none, up as it was');
        assert.ok(!moved(upOnly, base), 'and with One-way slide on Up only, slid down it sounds as not slid at all');
      } else {
        assert.ok((sl.min - slP.def) * (sl.max - slP.def) < 0, `down the other way from ${slP.def} (${sl.min}) as up (${sl.max})`);
        assert.ok(moved(low, far), 'and down otherwise than up');
        assert.ok(!moved(upOnly, low), 'One-way slide leaves a control with room both ways alone');
      }
    }
  });
  if (bend && press) {
    // it bends a note as its wheel does, by pressing its key harder: up only, as far as a press goes
    // (or, with no wheel to bend it, as its key pressed fully: the clavichord's)
    await test(`${slug}: a note struck bent fully up sounds as sharp as its wheel at full, or its key pressed fully; one bent down sounds as it was`, () => {
      const key = keys[1], one = (s, ev = []) => spectrum(new Player(I, Engine, FS, D).render(1.4, [[0, 'noteBend', key, s], ...ev, [0, 'on', key, 0.7]]), FS);
      const base = one(0), up = shift(base, one(bend), 20), wheel = shift(base, one(0, [[0, 'bend', 1]]), 20);
      const full = Math.abs(wheel) > 0.5 ? wheel : shift(base, one(0, [[0, 'pressure', 1, key]]), 20);
      assert.ok(up > 5, `+${bend} semitones: ${up.toFixed(1)} ¢`);
      near(up, full, 1, Math.abs(wheel) > 0.5 ? 'as the wheel at full' : 'as the key pressed fully');
      near(shift(base, one(-bend), 0), 0, 0.5, 'bent down');
    });
  } else if (bend && !OWN.includes(slug)) {
    // as far as it reaches, and only its way (mpe.way)
    const way = I.mpe.way, up = way === 'down' ? 0 : 100 * Math.min(0.35, bend), down = way === 'up' ? 0 : -100 * Math.min(2, bend);
    await test(`${slug}: a note struck bent +35 ¢ and −2 semitones sounds ${up.toFixed(0)} ¢ and ${down.toFixed(0)} ¢ wherever its spectrum shows it`, () => {
      const key = keys[1], one = (s) => spectrum(new Player(I, Engine, FS, { ...D, ...BEND_WITH[slug] }).render(1.4, [[0, 'noteBend', key, s], [0, 'on', key, 0.7]]), FS);
      const base = one(0);
      near(shift(base, one(0.35), up), up, LOOSE[slug] ?? 3, '+35 ¢');
      near(shift(base, one(-2), down), down, LOOSE[slug] ?? 3, '−2 semitones');
    });
  }
  if (ONE_MOTOR.includes(slug)) {
    await test(`${slug}: one motor turns every note: an older held key's bend changes nothing, the newest key's moves them all`, () => {
      const older = play([[0.2, 'noteBend', keys[0], 2]]), newest = play([[0.2, 'noteBend', keys[2], 2]]);
      assert.ok(!differs(older[0], plain[0]) && !differs(older[1], plain[1]), 'an older key\'s bend');
      assert.ok(differs(newest[0], plain[0]), 'the newest key\'s bend');
    });
  }
  // Press (aftertouch, MPE pressure): the descriptor says what it does (the RISE's panel, shared/rise.js
  // shows it), and an instrument that says nothing ignores it bit for bit
  await test(`${slug}: ${I.aftertouch ? `pressing a held key ${I.aftertouch}` : 'pressing a held key does nothing'}, on one key and on the channel`, () => {
    if (I.aftertouch !== undefined) assert.ok(typeof I.aftertouch === 'string' && I.aftertouch.length > 3 && I.aftertouch.length < 80 && !/[.]$/.test(I.aftertouch), 'aftertouch: a short phrase, no full stop');
    const sec = PRESS_SLOW.includes(slug) ? 3 : 0.6, held = (events) => new Player(I, Engine, FS, { ...D, ...PRESS_WITH[slug] }).render(sec, [...keys.map((k) => [0.01, 'on', k, 0.7]), ...events]);
    const still = held([]), one = held(keys.map((k) => [0.1, 'pressure', 1, k])), all = held([[0.1, 'pressure', 1]]);
    const moved = (x) => differs(x[0], still[0]) || differs(x[1], still[1]);
    if (!I.aftertouch) assert.ok(!moved(one) && !moved(all), 'an instrument whose descriptor says nothing ignores pressure');
    else assert.ok(moved(one) && moved(all), 'pressure changes the sound');
  });
  await test(`${slug}: bends of ±96 semitones and slides from the key's bottom to its top, swept on a chord every block, stay finite and bounded at 44.1, 48 and 96 kHz`, () => {
    for (const fs of [44100, 48000, 96000]) {
      const sweep = [];
      for (let t = 0; t < 0.6; t += 128 / fs) for (const [j, k] of keys.entries()) {
        const u = (t * (3 + j) * 7) % 2, w = u < 1 ? u : 2 - u;
        sweep.push([t, 'noteBend', k, (j === 1 ? -96 : 96) * w], [t, 'slide', k, 2 * w - 1]);
      }
      const [L, R] = play(sweep, 0.8, fs);
      let peak = 0;
      for (let i = 0; i < L.length; i++) { assert.ok(Number.isFinite(L[i] + R[i]), `finite at ${fs} Hz`); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
      assert.ok(peak < 8, `peak ${peak.toFixed(2)} at ${fs} Hz`);
    }
  });
}

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall passed');
