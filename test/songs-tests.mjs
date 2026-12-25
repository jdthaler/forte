// Songs checks (shared/midifile.js, shared/songs.js, songs/): MIDI files read and written, what a
// page plays of one, the octave fit, a song's input cleaned as a keyboard's is, Forte's own songs
// as tools/make-songs.mjs writes them, and every page handing its MIDI handler to the songs.
// Run: node test/songs-tests.mjs

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parseMIDI, writeMIDI, playable, fit, transpose } from '../shared/midifile.js';
import { createInput, setShift } from '../shared/midi.js';
import { partOf, Along, catchUp } from '../shared/play-along.js';
import { INSTRUMENTS } from '../shared/registry.js';
import { SONGS, songFile } from '../tools/make-songs.mjs';
import { kept } from '../tools/offline.mjs';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message.replace(/\n/g, '\n        ')); }
}
const R = new URL('../', import.meta.url);
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

// a file by hand: header, then tracks of raw bytes
const smf = (format, division, ...tracks) => Uint8Array.from([
  ...[0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, format, 0, tracks.length, (division >> 8) & 0xff, division & 0xff],
  ...tracks.flatMap((t) => [0x4d, 0x54, 0x72, 0x6b, (t.length >>> 24) & 0xff, (t.length >>> 16) & 0xff, (t.length >>> 8) & 0xff, t.length & 0xff, ...t]),
]);
const END = [0, 0xff, 0x2f, 0];

await test('reads a format 0 file: running status, a note-on at 0 as a note-off, 120 bpm by default', () => {
  // 96 ticks a quarter: C4 on at 0, E4 on with running status, both off a quarter later (velocity 0)
  const s = parseMIDI(smf(0, 96, [0, 0x90, 60, 100, 0, 64, 90, 96, 60, 0, 0, 64, 0, ...END]));
  assert.equal(s.format, 0);
  assert.deepEqual(s.events.map((e) => e.data), [[0x90, 60, 100], [0x90, 64, 90], [0x90, 60, 0], [0x90, 64, 0]]);
  assert.ok(near(s.events[2].t, 0.5)); // a quarter at 120 bpm
  assert.ok(near(s.duration, 0.5));
});

await test('reads a format 1 file: tempo changes in the first track time every track; meta and SysEx left out', () => {
  const tempo = (us) => [0xff, 0x51, 3, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff];
  const conductor = [0, 0xff, 0x03, 4, 0x54, 0x65, 0x73, 0x74, 0, ...tempo(1000000), 0x83, 0x60, ...tempo(250000), ...END]; // 60 bpm, then 240 at tick 480
  const notes = [0, 0xf0, 2, 0x7e, 0xf7, 0, 0xc0, 5, 0, 0x91, 67, 80, 0x87, 0x40, 0x81, 67, 64, 0x83, 0x60, 0xb1, 64, 127, ...END]; // off at 960, pedal at 1440
  const s = parseMIDI(smf(1, 480, conductor, notes));
  assert.equal(s.name, 'Test');
  assert.deepEqual(s.events.map((e) => e.data), [[0xc0, 5], [0x91, 67, 80], [0x81, 67, 64], [0xb1, 64, 127]]);
  assert.deepEqual(s.events.map((e) => e.t), [0, 0, 1.25, 1.5]); // 1 s for the first quarter, then 0.25 s each
});

await test('reads SMPTE time and a RIFF .rmi; says what is wrong with a file that isn\'t one', () => {
  const s = parseMIDI(smf(0, 0xe728, [0, 0x90, 60, 100, 0x81, 0x48, 0x80, 60, 0, ...END])); // 25 fps × 40 ticks: 200 ticks = 0.2 s
  assert.ok(near(s.events[1].t, 0.2));
  const inner = smf(0, 96, [0, 0x90, 60, 100, 96, 0x80, 60, 0, ...END]);
  const riff = Uint8Array.from([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('RMIDdata'), inner.length, 0, 0, 0, ...inner]);
  assert.equal(parseMIDI(riff).events.length, 2);
  assert.throws(() => parseMIDI(new TextEncoder().encode('not a midi file at all')), /not a MIDI file/);
  assert.throws(() => parseMIDI(smf(0, 96, [0, 0x90, 60])), /cut short|corrupt/);
});

await test('writes what it reads: notes, tempos and the name, a repeated note let go before it is struck again', () => {
  const bytes = writeMIDI({ name: 'Für Elise', division: 480, tempos: [{ tick: 0, bpm: 120 }, { tick: 960, bpm: 60 }],
    tracks: [{ name: 'Für Elise', events: [
      { tick: 0, data: [0x90, 60, 80] }, { tick: 480, data: [0x80, 60, 64] },
      { tick: 960, data: [0x80, 62, 64] }, { tick: 480, data: [0x90, 62, 70] }, { tick: 960, data: [0x90, 62, 90] }, { tick: 1440, data: [0x80, 62, 0] },
    ] }] });
  const s = parseMIDI(bytes);
  assert.equal(s.format, 1);
  assert.equal(s.name, 'Für Elise');
  assert.deepEqual(s.events.map((e) => [e.t, ...e.data]), [
    [0, 0x90, 60, 80], [0.5, 0x80, 60, 64], [0.5, 0x90, 62, 70], [1, 0x80, 62, 64], [1, 0x90, 62, 90], [2, 0x80, 62, 0],
  ]);
});

await test('a page plays notes, pedals, the wheel, bend and pressure, and its own controllers; not program changes, volume or percussion', () => {
  const ev = (...data) => ({ t: 0, data });
  const events = [ev(0xc0, 1), ev(0xb0, 7, 100), ev(0xb0, 10, 64), ev(0xb0, 64, 127), ev(0xb0, 1, 30), ev(0xb0, 11, 90), ev(0xb0, 101, 0),
    ev(0xe0, 0, 64), ev(0xd0, 50), ev(0xa0, 60, 40), ev(0x90, 60, 90), ev(0x80, 60, 0), ev(0x99, 36, 100), ev(0x89, 36, 0)];
  assert.deepEqual(playable(events).map((e) => e.data), [[0xb0, 64, 127], [0xb0, 1, 30], [0xe0, 0, 64], [0xd0, 50], [0xa0, 60, 40], [0x90, 60, 90], [0x80, 60, 0]]);
  assert.ok(playable(events, { controllers: { 11: 'swell' } }).some((e) => e.data[1] === 11 && e.data[0] === 0xb0));
  // a file of percussion alone plays it
  assert.equal(playable([ev(0x99, 36, 100), ev(0x89, 36, 0)]).length, 2);
});

await test('a song moves by whole octaves to fit the keys, and no more than it must', () => {
  const on = (k) => ({ t: 0, data: [0x90, k, 90] });
  assert.equal(fit([on(60), on(64), on(67)], 36, 96), 0);
  assert.equal(fit([on(30), on(34), on(40)], 36, 96), 12);
  assert.equal(fit([on(84), on(88), on(91)], 48, 84), -12);
  assert.equal(fit([on(30), on(90)], 36, 96), 0); // no move fits more
  const moved = transpose([on(60), { t: 1, data: [0x80, 60, 0] }, { t: 1, data: [0xb0, 64, 0] }, on(125)], 12);
  assert.deepEqual(moved.map((e) => e.data), [[0x90, 72, 90], [0x80, 72, 0], [0xb0, 64, 0]]);
});

await test('a song\'s messages are cleaned as a keyboard\'s: a re-strike lets go first, a stray note-off is dropped, stopping lets go', () => {
  const sent = [];
  const input = createInput((d) => sent.push([...d]));
  input.take([0x80, 61, 0]);  // never struck: dropped
  input.take([0x90, 60, 90]);
  input.take([0x90, 60, 70]); // struck again before it was let go
  input.take([0xb0, 64, 127]);
  input.take([0x90, 64, 80]);
  input.take([0x80, 64, 0]);
  input.letGo();
  assert.deepEqual(sent, [[0x90, 60, 90], [0x80, 60, 0], [0x90, 60, 70], [0xb0, 64, 127], [0x90, 64, 80], [0x80, 64, 0], [0x80, 60, 0], [0xb0, 64, 0]]);
});

await test('All Notes Off lets the channel\'s keys up and leaves the pedal; All Sound Off goes on to the page; Reset All Controllers puts pedals, bend and pressure at rest', () => {
  const sent = [], input = createInput((d) => sent.push([...d]));
  const got = (...msgs) => { sent.length = 0; for (const m of msgs) input.take(m); return sent.map((d) => [...d]); };
  got([0xb0, 64, 127], [0x90, 60, 90], [0x90, 64, 90], [0x91, 67, 90]);
  assert.deepEqual(got([0xb0, 123, 0]), [[0x90, 60, 0], [0x90, 64, 0]]); // channel 2's note and the pedal stay
  assert.deepEqual(got([0x80, 60, 0]), []);                              // already up
  assert.deepEqual(got([0xb0, 120, 0]), [[0xb0, 120, 0]]);
  got([0xb0, 64, 127], [0xb0, 66, 127], [0xe0, 0, 96], [0xd0, 50], [0xb1, 64, 127]);
  assert.deepEqual(got([0xb0, 121, 0]), [[0xb0, 64, 0], [0xb0, 66, 0], [0xe0, 0, 64], [0xd0, 0], [0xb0, 121, 0]]); // its channel's alone
  assert.deepEqual(got([0xb0, 121, 0]), [[0xb0, 121, 0]]);               // nothing left to put at rest
  got([0xe0, 0, 96]); sent.length = 0; input.letGo();                    // unplugged with the wheel up and channel 2's pedal down
  assert.deepEqual(sent, [[0xb1, 64, 0], [0xe0, 0, 64]]);
  got([0xb0, 64, 40]); sent.length = 0; input.letGo();                   // a continuous pedal a third of the way down
  assert.deepEqual(sent, [[0xb0, 64, 0]]);
});

await test('a song doesn\'t follow the player\'s Octave and Transpose (it fits itself); a device does', () => {
  setShift({ octave: -2, transpose: 3 });
  try {
    const song = [], device = [];
    const a = createInput((d) => song.push([...d])), b = createInput((d) => device.push([...d]), {}, { shift: true });
    for (const i of [a, b]) { i.take([0x90, 60, 90]); i.take([0x80, 60, 0]); }
    assert.deepEqual(song, [[0x90, 60, 90], [0x80, 60, 0]]);
    assert.deepEqual(device, [[0x90, 39, 90], [0x80, 39, 0]]);
  } finally { setShift({ octave: 0, transpose: 0 }); }
});

const index = JSON.parse(readFileSync(new URL('songs/index.json', R), 'utf8'));
await test('Forte\'s songs: songs/index.json lists every .mid there, each as tools/make-songs.mjs writes it', () => {
  const files = readdirSync(new URL('songs/', R)).filter((f) => f.endsWith('.mid')).sort();
  assert.deepEqual(index.map((s) => s.file).sort(), files);
  for (const f of ['songs/index.json', ...files.map((f) => `songs/${f}`)]) assert.ok(kept(f), `${f} isn't kept for offline (tools/offline.mjs)`);
  assert.deepEqual(index, SONGS.map(({ file, title, by }) => ({ file, title, by })), 'songs/index.json is out of date: node tools/make-songs.mjs');
  for (const s of SONGS) {
    assert.deepEqual([...readFileSync(new URL(`songs/${s.file}`, R))], [...songFile(s)], `songs/${s.file} is out of date: node tools/make-songs.mjs`);
  }
});
for (const s of index) {
  await test(`${s.title}: reads, plays every note it strikes and lets each go, within a piano's keys`, () => {
    const song = parseMIDI(readFileSync(new URL(`songs/${s.file}`, R)));
    const events = playable(song.events);
    const down = new Map();
    let notes = 0;
    for (const { data: [st, k, v] } of events) {
      if ((st & 0xf0) === 0x90 && v > 0) { notes++; down.set(k, (down.get(k) ?? 0) + 1); }
      else if ((st & 0xf0) === 0x80 || (st & 0xf0) === 0x90) down.set(k, (down.get(k) ?? 0) - 1);
    }
    assert.ok(notes > 40, `${notes} notes`);
    assert.ok([...down.values()].every((n) => n === 0), 'a note is never let go');
    assert.ok(events.every((e) => (e.data[0] & 0xf0) > 0x90 || (e.data[1] >= 21 && e.data[1] <= 108)), 'a note beyond the 88 keys');
    assert.ok(song.duration > 15 && song.duration < 180, `${song.duration.toFixed(1)} s`);
  });
}

// every page hands its MIDI handler to the songs: shared/shell.js does for the pages it builds
await test('every page gives Songs its MIDI handler (shared/shell.js, or pageMIDI)', () => {
  const missing = [];
  for (const i of INSTRUMENTS.filter((x) => x.ready)) {
    const dir = new URL(`${i.id}/src/`, R);
    if (!existsSync(dir)) { missing.push(i.id); continue; }
    const src = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
    if (!/createShell\(|pageMIDI\(\{/.test(src)) missing.push(i.id);
  }
  assert.deepEqual(missing, []);
  assert.match(readFileSync(new URL('shared/shell.js', R), 'utf8'), /pageMIDI\(\{ onMIDI/);
});

console.log('your part (shared/play-along.js)');
// a right hand (track 1) over a left hand (track 2): [t, end, key]
const played = (right, left = []) => [[right, 1], [left, 2]].flatMap(([ns, track]) => ns.flatMap(([t, end, key]) => [{ t, data: [0x90, key, 80], track }, { t: end, data: [0x80, key, 0], track }])).sort((a, b) => a.t - b.t || (a.data[0] & 0x10) - (b.data[0] & 0x10));
const keys = (steps) => steps.map((s) => s.keys.join('+')).join(' ');
await test('the tune is the top line of the voice on top the most: the left hand under it, or alone while it rests, is the song\'s', () => {
  const events = played([[0, 1, 72], [0, 1, 67], [1, 2, 74], [3, 4, 76]], [[0, 2, 48], [0.5, 1, 55], [2, 2.5, 60], [2.5, 3, 64], [3, 4, 48]]);
  const { steps, rest } = partOf(events, 'tune');
  assert.deepEqual(steps, [{ t: 0, keys: [72] }, { t: 1, keys: [74] }, { t: 3, keys: [76] }]);
  assert.equal(rest.length, events.length - 6);
  assert.ok(rest.some((e) => e.data[1] === 67) && !rest.some((e) => [72, 74, 76].includes(e.data[1])), 'the chord\'s lower note is the song\'s');
});
await test('every note: a chord rolled within 45 ms is one step, a key both hands play is asked for once, and the song keeps only the pedal', () => {
  const events = [{ t: 0, data: [0xb0, 64, 127] }, ...played([[0, 1, 60], [0.02, 1, 64], [1, 2, 60]], [[0.04, 1, 60], [0.5, 1, 48]])];
  const { steps, rest } = partOf(events, 'all');
  assert.equal(keys(steps), '60+64 48 60');
  assert.deepEqual(rest, [events[0]]);
});
await test('another voice\'s note on the key you play with it is left out, and one alone on that key is not', () => {
  const { steps, rest } = partOf(played([[0, 1, 72], [1, 2, 74]], [[0.01, 0.9, 72], [1.5, 2, 72]]), 'tune');
  assert.equal(keys(steps), '72 74');
  assert.deepEqual(rest.map((e) => [e.t, ...e.data]), [[1.5, 0x90, 72, 80], [2, 0x80, 72, 0]]);
});
await test('a key the instrument does not sound is never asked for', () => {
  const { steps, rest } = partOf(played([[0, 1, 72], [1, 2, 110], [2, 3, 74]]), 'tune', { plays: (k) => k <= 108 });
  assert.equal(keys(steps), '72 74');
  assert.deepEqual(rest.map((e) => e.data[1]), [110, 110]);
});
await test('the song waits for all of a chord in any order, whatever else is played, and starts from where it is put', () => {
  const along = new Along([{ t: 0, keys: [60, 64] }, { t: 1, keys: [60] }, { t: 2, keys: [62] }]);
  assert.deepEqual([along.t, along.keys, along.then], [0, [60, 64], [60]]);
  assert.ok(!along.press(61) && !along.press(64) && !along.press(64));
  assert.deepEqual([along.t, along.keys], [0, [60]]);
  assert.ok(along.press(60));
  assert.deepEqual([along.was, along.t, along.keys, along.then], [0, 1, [60], [62]]); // the same key again: a new press
  assert.ok(along.press(60) && along.press(62));
  assert.deepEqual([along.t, along.keys], [Infinity, []]);
  assert.ok(!along.press(62), 'no more to play');
  assert.equal(new Along([{ t: 0, keys: [60] }, { t: 1, keys: [62] }], 0.5).t, 1);
});
await test('ahead of the song: what would have ended by then is skipped, what would still sound starts, what sounds is let go', () => {
  const between = [[0.4, 0x80, 40, 0], [0.5, 0x90, 60, 80], [0.6, 0xb0, 64, 127], [0.7, 0x90, 48, 80], [0.8, 0x80, 60, 0]].map(([t, ...data]) => ({ t, data }));
  assert.deepEqual(catchUp(between, 1).map((e) => e.data), [[0x80, 40, 0], [0xb0, 64, 127], [0x90, 48, 80]]);
});
await test('Forte\'s songs: each has a tune, one note at a time, on the keys a computer keyboard reaches (or nearly: the Prelude is all tune); every note leaves the song none', () => {
  for (const s of SONGS) {
    const events = playable(parseMIDI(songFile(s)).events), tune = partOf(events, 'tune'), all = partOf(events, 'all');
    const k = tune.steps.flatMap((x) => x.keys), ons = (l) => l.filter((e) => (e.data[0] & 0xf0) === 0x90 && e.data[2] > 0).length;
    assert.ok(tune.steps.length > 20 && tune.steps.length <= all.steps.length, s.file);
    if (s.file !== 'prelude-in-c.mid') assert.ok(Math.max(...k) - Math.min(...k) <= 31, `${s.file}: ${Math.min(...k)} to ${Math.max(...k)}`);
    assert.equal(ons(all.rest), 0, s.file);
    assert.ok(tune.steps.every((x) => x.keys.length === 1), `${s.file}: a tune is one note at a time`);
  }
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall songs tests passed');
