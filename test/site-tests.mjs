// Site checks: the registry, versions, changelog and every instrument's files agree.
// Run: node test/site-tests.mjs

import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INSTRUMENTS, SECTIONS, START, isNew, FORTE_VERSION, TEMPLATE, WORLDS } from '../shared/registry.js';
import { KINDS, LOOKS, planetOf } from '../shared/planets.js';
import { ALSO, words, hits, matches, correct } from '../shared/search.js';
import { ASSETS, notes } from '../tools/plugin-release.mjs';
import { withTags, pictureOf, SITE_PAGES } from '../tools/make-previews.mjs';
import { readNotes, parseNote, plan, bump, frontPage, dated } from '../tools/release.mjs';
import { compare, stateOf, contractPath, STATES } from '../tools/contract.mjs';
import { TOUCH, SOFT_PEDAL, touch, touched, createSostenuto, wheelValue, wheelMove, slideValue, FADERS, controllersOf, controlled, ccValue, SWITCHES, levelGain, pedalGain, onPedalGain, startMIDI, midiDeviceIs, keyShift, setShift, shiftOf, signed, OCTAVES, SEMITONES, rangeWarning } from '../shared/midi.js';
import { buttonNames } from '../shared/faces.js';
import { forms, oneValue } from '../shared/readout.js';
import { sliderValue } from '../shared/moves.js';
import { LATEST, SYSTEMS, archive, downloads, downloadLinks, withPlugins, parseRelease, releaseLine, fileName } from '../shared/plugins.js';
import { script as installerScript, SETUP, APP_ID } from '../tools/windows-installer.mjs';
import { TUNING_GROUP } from '../shared/tuning.js';
import { EXPRESSION, slideOf } from '../shared/expression.js';
import { latencyOf, latencyHint, LATE_MS } from '../shared/latency.js';
import { strays, fix as typesetFile } from '../tools/apostrophes.mjs';

let failures = 0;
function test(name, fn) { // returns a promise for an async test
  // CPU budgets are set on a desktop machine; shared CI runners are slower and noisy
  if (process.env.CI && /^CPU|real time|costlier/.test(name)) { console.log('  skip', name, '(timing; skipped on CI)'); return; }
  const fail = (e) => { failures++; console.log('  FAIL', name, '\n       ', e.message); };
  try {
    const r = fn();
    if (r?.then) return r.then(() => console.log('  ok  ', name), fail);
    console.log('  ok  ', name);
  } catch (e) { fail(e); } }
const R = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, R), 'utf8');
const has = (p) => existsSync(new URL(p, R));
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$/;
const ready = INSTRUMENTS.filter((i) => i.ready);
const changelog = read('CHANGELOG.md');

console.log('versions');
test('Forte version is semver and matches package.json', () => {
  assert.match(FORTE_VERSION, SEMVER);
  assert.equal(JSON.parse(read('package.json')).version, FORTE_VERSION);
});
test('every ready instrument has a semver version; unbuilt ones have none', () => {
  for (const i of INSTRUMENTS) {
    if (i.ready) assert.match(i.version ?? '', SEMVER, i.id);
    else assert.equal(i.version, undefined, `${i.id} is not ready but has a version`);
  }
});
test('CHANGELOG.md has an entry for Forte and every instrument at its current version', () => {
  assert.ok(changelog.includes(`### Forte ${FORTE_VERSION}\n`), `### Forte ${FORTE_VERSION}`);
  // an instrument not released yet has its entry waiting in a note in changes/, marked (new)
  const first = new Set(readNotes().flatMap((n) => n.sections.filter((s) => s.kind === 'new').map((s) => s.name)));
  for (const i of ready) assert.ok(first.has(i.name) || changelog.includes(`### ${i.name} ${i.version}\n`), `### ${i.name} ${i.version}`);
});
test('the notes in changes/ are well formed (tools/release.mjs)', () => {
  const notes = readNotes();
  if (notes.length) plan(notes); // and would make a release
});
test('a note names Forte or an instrument, and patch, minor, major or new; a release bumps by the largest', () => {
  const n = parseNote('x.md', '# a topic\n\n### Forte (minor)\n- one\n\n### Gong Keyboard (patch)\n- two\n');
  assert.deepEqual(n.sections.map((s) => [s.name, s.kind, s.body]), [['Forte', 'minor', '- one'], ['Gong Keyboard', 'patch', '- two']]);
  assert.throws(() => parseNote('x.md', '### Forte (minor)\n- no topic\n'), /first line/);
  assert.throws(() => parseNote('x.md', '# t\n### Fortissimo (minor)\n- who\n'), /neither Forte/);
  assert.throws(() => parseNote('x.md', '# t\n### Forte (huge)\n- what\n'), /patch, minor, major or new/);
  assert.throws(() => parseNote('x.md', '# t\n### Forte (patch)\n'), /says nothing/);
  assert.equal(bump('0.30.9', 'minor'), '0.31.0');
  assert.equal(bump('0.30.9', 'patch'), '0.30.10');
  assert.equal(bump('0.30.9', 'major'), '1.0.0');
  assert.equal(bump('1.4.2', 'major'), '2.0.0');
  const m = plan([n, parseNote('z.md', '# v1\n### Gong Keyboard (major)\n- stable\n')], '2026-01-02');
  assert.equal(m.changes.find((c) => c.name === 'Gong Keyboard').kind, 'major');
  const p = plan([n, parseNote('y.md', '# another\n### Forte (patch)\n- three\n')], '2026-01-02');
  assert.equal(p.changes[0].to, bump(FORTE_VERSION, 'minor'));
  assert.ok(p.entry.startsWith(`## 2026-01-02 — a topic; another\n\n### Forte ${bump(FORTE_VERSION, 'minor')}\n- one\n- three\n`), p.entry);
  // a new instrument moves Forte too, by a minor, and says so under Forte
  const first = (name) => parseNote('w.md', `# first\n### ${name} (new)\n- first\n`);
  assert.equal(frontPage([n]), null);
  assert.deepEqual(frontPage([first('Gong Keyboard')]), { kind: 'minor', body: '- New on the front page: Gong Keyboard.' });
  const three = INSTRUMENTS.filter((i) => i.ready).slice(0, 3).map((i) => i.name);
  assert.equal(frontPage([n, ...three.slice().reverse().map(first)]).body, `- New on the front page: ${three[0]}, ${three[1]} and ${three[2]}.`);
});

console.log('saved songs (tools/contract.mjs)');
test('a contract breaks when a parameter, an option or a preset is removed, moved or changed, not when one is added', () => {
  const c = { slug: 'x', params: [{ id: 'a', kind: 'continuous', min: 0, max: 1, def: 0.5, step: 0, log: false }, { id: 'b', kind: 'choice', def: 'p', options: ['p', 'q'] }],
    presets: [{ name: 'One', values: { a: 0.2 } }] };
  const with_ = (f) => { const d = structuredClone(c); f(d); return compare(c, d); };
  assert.deepEqual(compare(c, c), { breaks: [], added: [] });
  assert.equal(with_((d) => { d.params.push({ id: 'z', kind: 'toggle', def: false }); d.params[1].options.push('r'); d.presets.push({ name: 'Two', values: {} }); }).breaks.length, 0);
  assert.equal(with_((d) => { d.params.push({ id: 'z', kind: 'toggle', def: false }); d.params[1].options.push('r'); d.presets.push({ name: 'Two', values: {} }); }).added.length, 3);
  for (const [why, f] of [['removed', (d) => d.params.shift()], ['range', (d) => { d.params[0].max = 2; }], ['default', (d) => { d.params[0].def = 0.4; }],
    ['scaling', (d) => { d.params[0].log = true; }], ['kind', (d) => { d.params[0] = { id: 'a', kind: 'toggle', def: false }; }],
    ['options moved', (d) => d.params[1].options.reverse()], ['preset renamed', (d) => { d.presets[0].name = 'Uno'; }],
    ['preset values', (d) => { d.presets[0].values.a = 0.3; }], ['preset removed', (d) => d.presets.pop()]]) {
    assert.ok(with_(f).breaks.length, why);
  }
  assert.equal(stateOf(c, '0.1.0'), 'forte x 0.1.0\na 0.20000000000000001\nb 0\npreset 1\n');
  // as the plugin saves them: a tiny value keeps its exponent, and one off its step lands on it
  const tiny = { slug: 'y', params: [{ id: 'g', kind: 'continuous', min: 1e-11, max: 1e-5, def: 1e-10, log: true },
    { id: 's', kind: 'continuous', min: 0, max: 90, def: 20, step: 0.5, log: false }], presets: [{ name: 'One', values: { s: 11.25 } }] };
  assert.equal(stateOf(tiny, '0.1.0'), 'forte y 0.1.0\ng 1e-10\ns 11.5\npreset 1\n');
});
test('every ported instrument has a contract, and a saved state at its version for the plugin tests to load', () => {
  for (const i of ready.filter((x) => existsSync(new URL(`native/instruments/${x.id}/`, R)))) {
    const c = JSON.parse(read(contractPath(i.id)));
    assert.equal(c.slug, i.id);
    const file = `${STATES}${i.id}-${i.version}.state`;
    assert.ok(existsSync(new URL(file, R)), `${file} (node tools/contract.mjs --save-states)`);
  }
});

console.log('MIDI (shared/midi.js)');
test('the velocity curve and the soft pedal match the plugins\' (plugin.cpp kTouchGamma, kSoftPedal)', () => {
  const cpp = read('native/plugin/plugin.cpp');
  assert.ok(cpp.includes(`kTouchGamma[] = {${TOUCH.map((t) => t.gamma).join(', ')}}`), 'the same γ');
  assert.ok(cpp.includes(`kTouchChoices[] = {${TOUCH.map((t) => `"${t.name}"`).join(', ')}}`), 'the same names');
  assert.ok(cpp.includes(`kSoftPedal = ${SOFT_PEDAL};`), 'the same soft pedal');
  assert.equal(touch(), 1); // Normal, until the player picks another
  assert.equal(touched(0.5), 0.5);
});
test('the sostenuto pedal holds the keys sounding as it goes down, and only those', () => {
  const s = createSostenuto();
  assert.equal(s.holds(60), false);         // not down: a key let go ends
  assert.deepEqual(s.set(true, [60, 64]), []);
  assert.equal(s.holds(60), true);          // caught: held
  assert.equal(s.holds(72), false);         // struck after: not caught
  s.strike(64); assert.equal(s.holds(64), true);
  s.strike(64);                             // struck again while held: a hand has it
  assert.deepEqual([...s.keys()], [60]);
  assert.deepEqual(s.set(false, []), [60]); // coming up lets go of what it held
  assert.equal(s.holds(60), false);
});
test('the mod wheel at rest is where the control stands, as a preset or a hand left it, fully up its maximum', () => {
  const p = { min: 0, max: 10, def: 2 };
  assert.equal(wheelValue(p, 0), 2);
  assert.equal(wheelValue(p, 127), 10);
  let now = 5, w = null;
  const wheel = (cc) => { w = wheelMove(p, cc, p.max, now, w); return (now = w.set); };
  assert.equal(wheel(0), 5, 'a touch at rest moves nothing');
  assert.ok(wheel(1) > 5 && now < 5.1, 'it starts from there');
  assert.equal(wheel(127), 10);
  assert.equal(wheel(0), 5, 'and comes back');
  wheel(64); now = 3; // a hand or a preset moves the control with the wheel up
  assert.equal(wheel(0), 3);
  assert.equal(wheelValue({ min: 1, max: 100, def: 10, log: true }, 63.5, 100, 25), 50, 'a log control in log(value)');
});
test('a note\'s own slide starts from where the control stands too, but for one the engine adds to it (2d CFTs\' Rotation)', () => {
  const p = { min: 0, max: 10, def: 2 };
  assert.deepEqual([0, 1, -1].map((s) => slideValue(p, s, { max: 8, min: 1 }, 'both', 5)), [5, 8, 1]);
  assert.equal(slideValue(p, 0, { max: 8, min: 1 }), 2, 'its default unless given');
  assert.equal(slideValue({ min: -1, max: 1, def: 0 }, 0, { max: 0.6, min: -0.6 }, 'both', 0.3), 0);
});
test('a Seaboard RISE\'s faders and pad: CC 107, 109, 111, 113, 114, across each control\'s whole range', () => {
  assert.deepEqual(FADERS.map(([cc]) => cc), [107, 109, 111, 113, 114]);
  const I = { faders: ['a', 'b', 'c', 'x', 'y'], controllers: { 11: 'y', 1: { param: 's', values: ['slow', 'fast'] }, 64: { param: 's', toggle: ['slow', 'fast'] } } };
  const map = controllersOf(I);
  assert.deepEqual([map[107], map[109], map[111], map[113], map[114], map[11]], ['a', 'b', 'c', 'x', 'y', 'y']);
  const lin = { id: 'x', min: -1, max: 3, def: 0, step: 0.01 }, log = { id: 'y', min: 1, max: 100, def: 10, log: true };
  assert.equal(ccValue(lin, 0), -1); assert.equal(ccValue(lin, 127), 3); assert.equal(ccValue(lin, 64), 1.02);
  assert.equal(ccValue(log, 0), 1); assert.equal(ccValue(log, 127), 100); assert.ok(Math.abs(ccValue(log, 63.5) - 10) < 1e-9, 'a log control moves in log(value)');
  assert.equal(ccValue({ type: 'checkbox' }, 63), false); assert.equal(ccValue({ type: 'checkbox' }, 64), true);
  const sel = { type: 'select', options: [['a', 'A'], ['b', 'B'], ['c', 'C']] };
  assert.deepEqual([0, 31, 32, 95, 96, 127].map((v) => ccValue(sel, v)), ['a', 'a', 'b', 'b', 'c', 'c']);
  const last = {}, P = { s: 'slow' };
  assert.deepEqual(controlled(map, [lin, log], P, 113, 127, last), ['x', 3]);
  assert.equal(controlled(map, [lin, log], P, 20, 127, last), null, 'an unmapped controller sets nothing');
  assert.deepEqual(controlled(map, [], P, 1, 100, last), ['s', 'fast']);
  assert.deepEqual(controlled(map, [], P, 64, 127, last), ['s', 'fast'], 'a press flips the switch');
  assert.equal(controlled(map, [], P, 64, 127, last), null, 'holding it down does not');
  assert.equal(controlled(map, [], { s: 'bypass' }, 1, 100, last), null, 'a switch leaves another value alone');
});

await test('a foot controller (a Roland FC-300 as it comes): its switches are the pedals, its volume and expression pedals turn the output down, a program change plays a preset', async () => {
  assert.deepEqual(SWITCHES, { 80: 64, 81: 66, 82: 67 });
  assert.equal(levelGain(127, 127), 1);
  assert.equal(levelGain(0, 127), 0);
  assert.ok(Math.abs(levelGain(64, 64) - (64 / 127) ** 4) < 1e-12, '(v/127)² each, General MIDI\'s 40·log10');
  // a page: its preset menu (shared/user-presets.js and layout.js add theirs), one MIDI input
  const picked = [];
  const options = [['', 'Custom configuration'], ['__default', 'Default settings'], ['0', 'Bright'], ['1', 'Dark'], ['__user:0', 'Mine'], ['__save', 'Save these settings…']].map(([value, text]) => ({ value, text }));
  const sel = { options, value: '', dispatchEvent: (e) => picked.push([e.type, sel.value]) };
  const input = { id: 'fc', name: 'UM-ONE', state: 'connected', onmidimessage: null };
  const acc = { inputs: new Map([['fc', input]]), onstatechange: null };
  const was = { document: globalThis.document, navigator: globalThis.navigator };
  Object.defineProperty(globalThis, 'document', { value: { querySelector: (q) => (q === '#preset' ? sel : null) }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { requestMIDIAccess: async () => acc }, configurable: true, writable: true });
  const got = [], gains = [];
  const stop = onPedalGain((g) => gains.push(g));
  try {
    startMIDI({ onMIDI: (ev) => got.push([...ev.data]), controllers: controllersOf({ controllers: { 11: 'swell' } }) });
    await new Promise((r) => setTimeout(r, 0));
    const send = (...data) => input.onmidimessage({ data: Uint8Array.from(data) });
    send(0xb0, 80, 127); send(0xb0, 81, 127); send(0xb0, 82, 127); send(0xb0, 83, 127);
    assert.deepEqual(got.splice(0), [[0xb0, 64, 127], [0xb0, 66, 127], [0xb0, 67, 127], [0xb0, 83, 127]], 'CTL 1, CTL 2 and EXP 1\'s toe: the sustain, sostenuto and soft pedals');
    send(0xb0, 7, 64);
    assert.ok(Math.abs(pedalGain() - (64 / 127) ** 2) < 1e-12 && gains.at(-1) === pedalGain(), 'EXP 1, the volume pedal');
    send(0xb0, 11, 0);
    assert.ok(Math.abs(pedalGain() - (64 / 127) ** 2) < 1e-12, 'CC11 is the instrument\'s own here (an organ\'s swell)');
    assert.deepEqual(got.splice(0), [[0xb0, 7, 64], [0xb0, 11, 0]], 'and both still reach the page');
    send(0xc0, 0);
    send(0xc0, 2);
    send(0xc0, 9);
    assert.deepEqual(picked, [['change', '0'], ['change', '__user:0']], 'pedal 1 the first preset, pedal 3 your own after the instrument\'s two, pedal 10 none');
    input.state = 'disconnected';
    acc.onstatechange();
    assert.deepEqual(got.splice(0).filter(([st]) => st === 0xb0).map(([, cc, v]) => [cc, v]), [[64, 0], [66, 0], [67, 0]], 'unplugged: its pedals come up');
    assert.equal(pedalGain(), 1, 'and the volume pedal is full again');
  } finally {
    stop();
    Object.defineProperty(globalThis, 'document', { value: was.document, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: was.navigator, configurable: true, writable: true });
  }
});

await test('an FC-300 behind a MIDI interface: its EXP 2 is the mod wheel and its switches the pedals, whether or not the player has said it is there', async () => {
  const input = { id: 'um', name: 'UM-ONE', state: 'connected', onmidimessage: null };
  const piano = { id: 'kb', name: 'Roland Digital Piano', state: 'connected', onmidimessage: null };
  const acc = { inputs: new Map([['um', input], ['kb', piano]]), onstatechange: null };
  const was = { document: globalThis.document, navigator: globalThis.navigator };
  Object.defineProperty(globalThis, 'document', { value: { querySelector: () => null, querySelectorAll: () => [] }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { requestMIDIAccess: async () => acc }, configurable: true, writable: true });
  const got = [];
  try {
    startMIDI({ onMIDI: (ev) => got.push([...ev.data]) });
    await new Promise((r) => setTimeout(r, 0));
    const send = (from, ...data) => from.onmidimessage({ data: Uint8Array.from(data) });
    send(input, 0xb0, 1, 100); send(input, 0xc0, 2);
    assert.deepEqual(got.splice(0), [[0xb0, 1, 100], [0xc0, 2]], 'EXP 2 and a number pedal alone');
    midiDeviceIs('um', 'fc300');
    send(input, 0xb0, 1, 90); send(piano, 0xb0, 1, 40);
    assert.deepEqual(got.splice(0), [[0xb0, 1, 90], [0xb0, 1, 40]], 'said to be on the UM-ONE: as the piano\'s mod wheel');
    midiDeviceIs('um', '');
    send(input, 0xb0, 80, 127); send(input, 0xb0, 1, 70);
    assert.deepEqual(got.splice(0), [[0xb0, 64, 127], [0xb0, 1, 70]], 'said not to be: its switches still play');
    send(piano, 0xb0, 80, 127); send(piano, 0xb0, 1, 20);
    assert.deepEqual(got.splice(0), [[0xb0, 64, 127], [0xb0, 1, 20]], 'on a port nothing was said of');
  } finally {
    Object.defineProperty(globalThis, 'document', { value: was.document, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: was.navigator, configurable: true, writable: true });
  }
});

await test('Octave and Transpose move the MIDI keys: a note-off and poly pressure go where their note-on went, past 0…127 nowhere', async () => {
  assert.equal(OCTAVES, 4); assert.equal(SEMITONES, 12);
  assert.equal(keyShift(), 0, 'nothing moves until the player says so');
  assert.deepEqual([signed(2), signed(0), signed(-3)], ['+2', '0', '−3']);
  const input = { id: 'kb', name: 'Roland', state: 'connected', onmidimessage: null };
  const acc = { inputs: new Map([['kb', input]]), onstatechange: null };
  const was = { document: globalThis.document, navigator: globalThis.navigator };
  Object.defineProperty(globalThis, 'document', { value: { querySelector: () => null, querySelectorAll: () => [] }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { requestMIDIAccess: async () => acc }, configurable: true, writable: true });
  const got = [];
  try {
    startMIDI({ onMIDI: (ev) => got.push([...ev.data]) });
    await new Promise((r) => setTimeout(r, 0));
    const send = (...data) => input.onmidimessage({ data: Uint8Array.from(data) });
    setShift({ transpose: 2 });
    assert.equal(keyShift(), 2);
    send(0x90, 60, 100); send(0xa0, 60, 50);
    setShift({ octave: -1, transpose: 2 });
    assert.deepEqual(shiftOf(), { octave: -1, transpose: 2 });
    assert.equal(keyShift(), -10);
    send(0x90, 64, 90);
    send(0x80, 60, 30); send(0x90, 64, 0);
    assert.deepEqual(got.splice(0), [[0x90, 62, 100], [0xa0, 62, 50], [0x90, 54, 90], [0x80, 62, 30], [0x90, 54, 0]], 'each note ends where it began, however the menus moved since');
    setShift({ octave: 4, transpose: 12 });
    send(0x90, 100, 80); send(0xa0, 100, 1); send(0x80, 100, 0);
    assert.deepEqual(got.splice(0), [], 'past G9: nothing, and nothing of it after');
    setShift({ octave: 9, transpose: -40 });
    assert.deepEqual(shiftOf(), { octave: 0, transpose: 0 }, 'out of range: none');
    setShift({ octave: 1 });
    send(0x91, 60, 100);
    input.state = 'disconnected';
    acc.onstatechange();
    assert.deepEqual(got.splice(0), [[0x91, 72, 100], [0x81, 72, 0]], 'unplugged: its notes let go where they play');
  } finally {
    setShift({ octave: 0, transpose: 0 });
    Object.defineProperty(globalThis, 'document', { value: was.document, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: was.navigator, configurable: true, writable: true });
  }
});

await test('a note out of range says so: the keys that play, the checkbox that opens them, what Octave and Transpose did', () => {
  assert.equal(rangeWarning(96, 29, 89), 'C7 is out of range (F1–F6).');
  assert.equal(rangeWarning(20, 21, 108, { name: 'Viola Organista' }), 'Viola Organista: A♭0 is out of range (A0–C8).');
  assert.equal(rangeWarning(96, 29, 89, { open: 'Full range (A0–C8)' }), 'C7 is out of range (F1–F6). Tick Full range (A0–C8) to play it.');
  assert.equal(rangeWarning(110, 21, 108, { ...shiftOf() }), 'D8 is out of range (A0–C8).', 'nothing moved: nothing said of it');
  assert.equal(rangeWarning(10, 21, 108, { octave: -1, transpose: 2 }), 'B♭-1 is out of range (A0–C8). MIDI keys play 1 octave down and 2 semitones up: Octave and Transpose are in the MIDI panel, above the keys.');
  assert.equal(rangeWarning(120, 21, 108, { octave: 2 }), 'C9 is out of range (A0–C8). MIDI keys play 2 octaves up: Octave and Transpose are in the MIDI panel, above the keys.');
});

await test('the latency readout adds the browser\'s buffer and the device\'s share, and says when the device isn\'t counted', () => {
  // Chrome on a Mac with wired headphones: 128 + 256 frames of buffer at 48 kHz, 15 ms in the device
  const wired = { baseLatency: 384 / 48000, outputLatency: 0.015 };
  assert.deepEqual(latencyOf(wired), { ms: 23, device: true });
  assert.match(latencyHint(wired), /about 23 ms .*buffer \(8 ms\) and the audio device \(15 ms\)/);
  // Bluetooth: past the warning
  assert.ok(latencyOf({ baseLatency: 0.01, outputLatency: 0.16 }).ms >= LATE_MS);
  // a Safari before 18.4 has no outputLatency: the buffer alone, and said so
  const old = { baseLatency: 0.0053 };
  assert.deepEqual(latencyOf(old), { ms: 5, device: false });
  assert.match(latencyHint(old), /buffer alone: this browser doesn’t report the audio device’s share/);
  // a plugin's window: the host's delay, which the page doesn't know
  assert.equal(latencyOf({ baseLatency: 0, outputLatency: 0 }).ms, 0);
});

console.log('registry');
test('ids are unique slugs; sections and accents are valid', () => {
  assert.equal(new Set(INSTRUMENTS.map((i) => i.id)).size, INSTRUMENTS.length);
  for (const i of INSTRUMENTS) {
    assert.match(i.id, /^[a-z0-9][a-z0-9-]*$/);
    // a slug that is not a C++ identifier (2dcft) names the namespace of its port
    // (tools/gen-native-params.mjs; its WebAssembly's exports take that prefix too)
    if (/^\d/.test(i.id) && i.plugin) assert.match(i.plugin.ns ?? '', /^[a-z_][a-z0-9_]*$/, `${i.id}: plugin.ns`);
    assert.ok(SECTIONS.some((s) => s.id === i.section), `${i.id}: section ${i.section}`);
    assert.match(i.accent, /^#[0-9a-f]{6}$/i, i.id);
    assert.ok(i.name && i.tagline && i.physics, i.id);
    // the front page's card says one short line, whole (tools/check-pages.mjs looks that it fits)
    if (i.ready) assert.ok(/^\S.*[.]$/.test(i.line ?? '') && i.line.length <= 60, `${i.id}: a line for its card, 60 characters at most, ending in a full stop`);
  }
});
test('every page stands over its instrument\'s world, and has the shared look as its last stylesheet', () => {
  for (const i of [...ready, TEMPLATE]) {
    assert.ok(WORLDS[i.world], `${i.id}: world ${i.world}`);
    const page = i === TEMPLATE ? 'docs/template/index.html' : `${i.id}/index.html`, html = read(page);
    assert.match(html, new RegExp(`<body data-instrument="${i.id}" data-world="${i.world}"`), `${page}: its body says data-world="${i.world}"`);
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.match(sheets.at(-1), /\/shared\/layout\.css$/, `${page}: shared/layout.css is the last stylesheet`);
  }
});
test('every instrument has a planet of its own, made of numbers its kind of ground knows', () => {
  const seen = new Map();
  for (const i of [...INSTRUMENTS, TEMPLATE]) {
    const planet = planetOf(i.world, i.id), kind = KINDS[planet?.kind];
    assert.ok(kind, `${i.id}: shared/planets.js has a ground for ${i.world}`);
    assert.ok(!seen.has(planet.seed), `${i.id}: the same seed as ${seen.get(planet.seed)}`);
    seen.set(planet.seed, i.id);
    if (planet.look) assert.ok(LOOKS.includes(planet.look), `${i.id}: look ${planet.look}`);
    for (const [name, value] of Object.entries(planet)) {
      if (['seed', 'kind', 'look'].includes(name)) continue;
      assert.ok(name in kind, `${i.id}: a ${planet.kind} planet has no ${name}`);
      assert.equal(typeof value, typeof kind[name], `${i.id}: ${name}`);
      if (typeof value === 'number') assert.ok(Number.isFinite(value), `${i.id}: ${name}`);
      else if (value !== 'accent') {
        assert.match(value, /^#[0-9a-f]{6}( #[0-9a-f]{6})*$/, `${i.id}: ${name}`);
        assert.equal(value.length, kind[name] === 'accent' ? 7 : kind[name].length, `${i.id}: as many colours in its ${name} as its ground takes`);
      }
    }
  }
});
test('the shared look: its files exist, a slider keeps its fill and marks, and no legend is capitalised', () => {
  for (const f of ['shared/forte.css', 'shared/layout.css', 'landing.css']) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, ''), dir = f.includes('/') ? 'shared/' : '';
    for (const [, u] of css.matchAll(/url\((?!["']?data:)["']?([^"')]+)/g)) assert.ok(has(dir + u), `${f}: ${u} exists`);
    assert.ok(!/text-transform: uppercase/.test(css), `${f}: no capitals (they turn σ into Σ and ms into MS)`);
    for (const [, v] of css.matchAll(/--slot: ([^;]+);/g)) assert.ok(v.includes('var(--fill)'), `${f}: the slot is lit up to the cap`);
  }
  // 404.html is shown at any address, so it names its fonts from the site's root
  for (const [, u] of read('404.html').matchAll(/url\(([^)]+)\)/g)) assert.ok(u.startsWith('/') && has(u.slice(1)), `404.html: ${u} exists`);
});
test('Forte Sans has every sign the pages\' own code writes', () => {
  // (make-fonts.py lists the signs; what is in neither it nor plain Latin and Greek is the device's own font's)
  const py = read('tools/make-fonts.py'), signs = new Set(py.match(/SIGNS = set\(map\(ord, ([\s\S]*?)\)\)/)[1]);
  const plain = (c) => { const n = c.codePointAt(0); return n < 0x180 || (n >= 0x300 && n <= 0x3c9) || n === 0x3d5 || (n >= 0x2010 && n < 0x2028) || [0x218, 0x219, 0x21a, 0x21b, 0x2030, 0x2039, 0x203a, 0x20ac, 0x2122, 0x2212].includes(n); };
  const missing = new Map();
  for (const i of ready) {
    const files = [`${i.id}/index.html`, ...readdirSync(new URL(`../${i.id}/src/`, import.meta.url)).filter((f) => /\.js$/.test(f) && !f.endsWith('wasm.js')).map((f) => `${i.id}/src/${f}`)];
    for (const f of files) {
      const text = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');
      for (const c of text) if (!plain(c) && !signs.has(c)) missing.set(c, f);
    }
  }
  assert.deepEqual([...missing].map(([c, f]) => `${c} (U+${c.codePointAt(0).toString(16)}) in ${f}`), [], 'add them to SIGNS in tools/make-fonts.py and make the font again');
});
test('five sections, each with a tab name and at least one ready instrument; ready ones listed first', () => {
  assert.equal(SECTIONS.length, 5);
  for (const sec of SECTIONS) {
    assert.ok(sec.title && sec.short && sec.blurb, sec.id);
    const list = INSTRUMENTS.filter((i) => i.section === sec.id);
    assert.ok(list.some((i) => i.ready), `${sec.id} has nothing to play`);
    assert.ok(list.findIndex((i) => !i.ready) === -1 || list.slice(list.findIndex((i) => !i.ready)).every((i) => !i.ready), `${sec.id}: a workshop instrument before a ready one`);
  }
});
test('the front page\'s search finds words by their start, without case or accents', () => {
  const find = (q) => INSTRUMENTS.filter((i) => i.ready && matches(i, words(q))).map((i) => i.id);
  assert.deepEqual(find('karman'), ['gongs'], 'Kármán');
  assert.deepEqual(find('SCHRODINGER'), ['quantum'], 'Schrödinger');
  assert.deepEqual(find('rhodes'), ['tines'], 'what it is after');
  assert.ok(find('harp').includes('harpsichord') && find('harp').includes('windharp'), 'harp');
  assert.ok(!find('chord').includes('harpsichord'), 'only at the start of a word');
  assert.deepEqual(find('flame organ'), ['pyrophone'], 'every word');
  assert.equal(find('').length, INSTRUMENTS.filter((i) => i.ready).length, 'nothing typed: everything');
  assert.ok(find('phenomena').includes('blackhole'), 'its section');
  assert.deepEqual(find('glockenspiel'), ['celesta'], 'another name for it (ALSO)');
  assert.ok(find('theremin').includes('ondes') && find('church').includes('pipes') && find('dark matter').includes('abracadabra'), 'what is close to it, where it is heard, what it is for');
  for (const id of Object.keys(ALSO)) assert.ok(INSTRUMENTS.some((i) => i.id === id), `ALSO.${id} (shared/search.js) is no instrument`);
  // what sounds in an instrument finds it, though its card may not say
  for (const [q, some, not] of [['strings', ['piano', 'clavier', 'windharp'], 'pipes'], ['air', ['pipes', 'voice', 'bubbles'], 'piano'], ['circuits', ['organ', 'arc'], 'piano'],
    ['space', ['blackhole', 'stars', 'planets'], 'piano'], ['particles', ['quantum', 'cuore', 'breitwigner'], 'piano']]) {
    const got = find(q);
    assert.ok(some.every((id) => got.includes(id)) && !got.includes(not), `${q}: ${got}`);
  }
  assert.deepEqual(hits('Von Kármán plates', words('karman pl')), [[4, 10], [11, 13]], 'where to mark');
  assert.deepEqual(hits('Bell modes', []), []);
});
test('the front page\'s search forgives a slip in a longer word, but only when the word finds nothing as it is', () => {
  const list = INSTRUMENTS.filter((i) => i.ready);
  const find = (q) => list.filter((i) => matches(i, correct(words(q), list))).map((i) => i.id);
  assert.deepEqual(find('harpsicord'), find('harpsichord'), 'a letter missing'); // the Harpsichord, and the Clavecin électrique (an electric harpsichord)
  assert.ok(find('harpsicord').includes('harpsichord'), 'a letter missing: the Harpsichord');
  assert.deepEqual(find('vibrophone'), ['vibraphone'], 'a letter wrong');
  assert.deepEqual(find('schroedinger'), ['quantum'], 'a letter extra');
  assert.deepEqual(find('karmen'), ['gongs'], 'a short word, one letter');
  assert.ok(find('tubluar').includes('tubular'), 'two letters swapped');
  assert.deepEqual(find('xyzzy'), [], 'nothing near: nothing');
  assert.deepEqual(find('saxaphon'), [], 'eight letters: one slip only');
  assert.deepEqual(find('glockenspeil'), ['celesta'], 'a slip in a word no card shows');
  assert.deepEqual(correct(words('organ glas'), list), ['organ', 'glas'], 'words that find something stay as they are');
  assert.deepEqual(correct(words('ogn'), list), ['ogn'], 'under four letters: as typed');
  assert.deepEqual(hits('Harpsichord', correct(words('harpsicord'), list)), [[0, 11]], 'the word it was taken for is marked');
});
test('every ready instrument has a page, a README and a test suite', () => {
  for (const i of ready) {
    for (const f of [`${i.id}/index.html`, `${i.id}/README.md`, `test/${i.id}-tests.mjs`]) assert.ok(has(f), f);
    const html = read(`${i.id}/index.html`);
    assert.ok(html.includes(`data-instrument="${i.id}"`), `${i.id}: data-instrument`);
    assert.ok(html.includes('../shared/nav.js'), `${i.id}: nav`);
    assert.ok(html.includes(`<title>${i.name} · Forte</title>`), `${i.id}: title`);
  }
});
test('every ready instrument, the front page and the credits have a picture and the tags a shared link shows', () => {
  for (const i of [null, ...ready, ...SITE_PAGES]) {
    const page = i ? `${i.id}/index.html` : 'index.html', html = read(page);
    assert.ok(has(pictureOf(i?.id)), `${pictureOf(i?.id)} exists (node tools/make-previews.mjs ${i?.id ?? 'index'})`);
    assert.equal(html, withTags(html, i), `${page}: its tags are up to date (node tools/make-previews.mjs --tags)`);
  }
});
test('every view that can be changed says so in its caption', () => {
  // shared/handles.js marks what can be taken hold of; the caption says what it does
  const dirs = ready.map((i) => i.id);
  let views = 0;
  for (const d of dirs) {
    const src = readdirSync(new URL(`${d}/src/`, R)).filter((n) => n.endsWith('.js')).map((n) => read(`${d}/src/${n}`)).join('\n'), html = read(`${d}/index.html`);
    const named = new Map([...src.matchAll(/(\w+) = \$\('#(\w+)'\)/g)].map((m) => [m[1], m[2]])); // const cv = $('#bar')
    for (const m of [...src.matchAll(/\bhandles\((?:this\.)?shell, (?:\$\('#(\w+)'\)|(\w+))\)/g)]) {
      const id = m[1] ?? named.get(m[2]);
      if (!id) { assert.equal(m[2], 'canvas', `${d}: which canvas is ${m[2]}?`); continue; } // (a view's class: its canvas is its maker's)
      views++;
      const card = html.slice(html.indexOf(`<canvas id="${id}"`)), cap = card.match(/class="caption"[^>]*>([\s\S]*?)<\/(?:div|p)>/)?.[1] ?? '';
      assert.match(cap, /\b([Dd]rag|[Tt]ap|[Pp]ress)/, `${d}: the caption of #${id} says what can be done in it`);
    }
  }
  assert.ok(views > 40, `${views} views found`);
});
test('every page\'s views animate through shared/views.js (so Reduce Motion slows them all)', () => {
  // animate(draw, canvas) draws a few times a second, not every frame, with Reduce Motion on; a
  // loop of the page's own would keep moving
  const dirs = [...ready.map((i) => `${i.id}/src`), 'docs/template/src'].filter((d) => has(`${d}/`));
  for (const d of dirs) for (const f of readdirSync(new URL(`${d}/`, R)).filter((n) => n.endsWith('.js'))) {
    assert.ok(!/requestAnimationFrame\(/.test(read(`${d}/${f}`)), `${d}/${f} runs its own requestAnimationFrame loop: use animate() from shared/views.js`);
  }
});
test('every demo in examples/index.json exists', () => {
  const index = JSON.parse(read('examples/index.json'));
  for (const [id, list] of Object.entries(index)) for (const d of list) assert.ok(has(`examples/${id}/${d.file}`), `${id}/${d.file}`);
});

console.log('plugins');
test('every ready instrument and the template have a unique four-character AU subtype', () => {
  const all = [...ready, TEMPLATE], codes = all.map((i) => i.plugin?.code);
  for (const [k, c] of codes.entries()) assert.match(c ?? '', /^[\x21-\x7e][\x20-\x7e]{2}[\x21-\x7e]$/, `${all[k].id}: plugin.code`);
  assert.equal(new Set(codes).size, codes.length, 'codes are unique');
  assert.ok(!codes.includes('Smok'), 'Smok is the native test instrument\'s (native/tests/smoke)');
});
test('every ready instrument and the template have a unique VST3 class id (native/ids.json)', () => {
  const ids = JSON.parse(read('native/ids.json'));
  for (const i of [...ready, TEMPLATE]) assert.match(ids[i.id]?.vst3 ?? '', /^[0-9A-F]{32}$/, `${i.id}: vst3`);
  const all = Object.values(ids).map((x) => x.vst3);
  assert.equal(new Set(all).size, all.length, 'ids are unique');
});

test('plugin.ready marks exactly the instruments with a native port', () => {
  for (const i of INSTRUMENTS) {
    const ported = has(`native/instruments/${i.id}/CMakeLists.txt`);
    assert.equal(!!i.plugin?.ready, ported && i.ready, `${i.id}: plugin.ready should be ${ported && i.ready}`);
  }
});
// The plugins and the Forte app are stashed (docs/ROADMAP.md): kept, buildable by hand, offered nowhere
// (the site may name them among its future directions).
test('no page offers the plugins, and only a run started by hand builds or releases them', () => {
  for (const f of ['index.html', 'landing.js', 'shared/notes.js', ...ready.map((i) => `${i.id}/index.html`)])
    assert.ok(!/plugins\.js|#plugin|releases\/(latest|tag|download)/.test(read(f)), `${f} offers no plugins`);
  for (const i of ready) {
    const seen = read(`${i.id}/README.md`).split(/^## Files$/m).map((s, k) => (k ? s.slice(Math.max(0, s.indexOf('\n## '))) : s)).join('');
    const own = seen.split('\n## Prior art and references')[0]; // (other people's plugins are prior art)
    assert.ok(!/\bplugins?\b|Forte app/i.test(own), `${i.id}'s How it works says nothing of plugins: ${own.match(/.*(?:\bplugins?\b|Forte app).*/i)?.[0]}`);
  }
  const on = (f) => read(`.github/workflows/${f}`).match(/^on:\n((?: .*\n)+)/m)[1];
  assert.ok(!/workflow_run|push|pull_request/.test(on('release-plugins.yml')), 'release-plugins runs by hand');
  assert.ok(read('.github/workflows/native.yml').includes("FULL: ${{ github.event_name == 'workflow_dispatch' }}"), 'native builds the plugins by hand');
});
test('the archives a plugin release holds are the ones CI packages', () => {
  const sh = read('tools/package-plugins.sh');
  for (const f of Object.values(ASSETS)) assert.ok(downloadLinks().includes(`${LATEST}${f}`), `the downloads link ${f}`);
  assert.ok(read('.github/workflows/native.yml').includes('tools/package-plugins.sh ${{ matrix.preset }}'), 'native.yml packages the plugins');
  assert.ok(read('.github/workflows/release-plugins.yml').includes('plugin-release.mjs --files'), 'release-plugins.yml checks every archive');
  // the script names its archives Forte-<id>-<system> and Forte-plugins-<system>, as shared/plugins.js does
  assert.ok(sh.includes('pack "Forte-$id"') && sh.includes('pack Forte-plugins'), 'package-plugins.sh archive names');
  for (const [, suffix] of SYSTEMS) assert.ok(sh.includes(`dist/$out-${suffix}"`), `package-plugins.sh writes *-${suffix}`);
  assert.deepEqual(downloads('gongs').map((d) => d.file), ['Forte-gongs-macos.zip', 'Forte-gongs-windows.zip', 'Forte-gongs-linux.tar.gz']);
  // and each format alone, which the script packs as Forte-<id>-<format>-<system>
  assert.deepEqual(downloads('gongs').map((d) => d.each.map((e) => e.file)), [
    ['Forte-gongs-au-macos.zip', 'Forte-gongs-vst3-macos.zip', 'Forte-gongs-clap-macos.zip', 'Forte-gongs-app-macos.zip'],
    ['Forte-gongs-vst3-windows.zip', 'Forte-gongs-clap-windows.zip', 'Forte-gongs-app-windows.zip'],
    ['Forte-gongs-vst3-linux.tar.gz', 'Forte-gongs-clap-linux.tar.gz', 'Forte-gongs-app-linux.tar.gz'],
  ]);
  assert.ok(sh.includes('pack "Forte-$id-$f"') && sh.includes('pack "Forte-plugins-$f"'), 'package-plugins.sh packs each format alone');
  for (const [, , formats] of SYSTEMS) for (const f of formats) assert.ok(new RegExp(`\\) formats=\\([^)]*\\b${f}\\b`).test(sh), `package-plugins.sh packs ${f}`);
  // and the Forte app alone, Forte-app-<system>, beside every instrument's (not with one instrument's)
  assert.deepEqual(downloads().map((d) => d.app.file), ['Forte-app-macos.zip', 'Forte-app-windows.zip', 'Forte-app-linux.tar.gz']);
  assert.ok(downloads('gongs').every((d) => d.app === null), 'an instrument\'s own downloads have no Forte app');
  assert.ok(sh.includes('pack Forte-app "Forte app" app Forte'), 'package-plugins.sh packs the Forte app alone');
  // and what installs itself, beside every instrument's: Windows' installer, Linux's .deb and .rpm
  assert.deepEqual(downloads().map((d) => d.packages.map((k) => k.file)), [[], ['Forte-plugins-windows-setup.exe'], ['Forte-plugins-linux.deb', 'Forte-plugins-linux.rpm']]);
  assert.ok(downloads('gongs').every((d) => d.packages.length === 0), 'an instrument\'s own downloads have no installer or package');
  assert.ok(downloadLinks().includes(`${LATEST}Forte-plugins-windows-setup.exe`) && downloadLinks().includes(`${LATEST}Forte-plugins-linux.deb`), 'the downloads link the installer and the packages');
  assert.ok(sh.includes('node tools/windows-installer.mjs "Forte plugins"') && sh.includes('tools/package-linux.sh "$root/Forte-plugins/Forte plugins"'), 'package-plugins.sh makes the installer and the packages');
  const linux = read('tools/package-linux.sh');
  for (const f of ['Forte-plugins-linux.deb', 'Forte-plugins-linux.rpm']) assert.ok(linux.includes(`$out/${f}`), `package-linux.sh writes ${f}`);
  const iss = installerScript('Forte plugins');
  assert.ok(iss.includes(`OutputBaseFilename=${SETUP}`) && `${SETUP}.exe` === archive(null, 'windows-setup.exe'), 'the installer is named as the downloads link it');
  assert.ok(iss.includes(`AppId=${APP_ID.replace('{', '{{')}`), 'the installer keeps its AppId, so a newer one upgrades');
  for (const i of withPlugins()) for (const line of [`Name: "instruments\\${i.id}"; Description: "${i.name}"`, `"Forte plugins\\${fileName(i.name)}.vst3\\*"`, `"Forte plugins\\${fileName(i.name)}.clap"`, `"Forte plugins\\${fileName(i.name)}.exe"`])
    assert.ok(iss.includes(line), `the installer has ${line}`);
  // a plugin's files are named in plain ASCII, which every tool on every system can open (the VST3
  // SDK's validator on Windows couldn't find "Clavecin électrique.vst3"); the build names them so
  assert.equal(fileName('Clavecin électrique'), 'Clavecin electrique');
  for (const i of withPlugins()) {
    const f = fileName(i.name);
    assert.match(f, /^[ -~]+$/, `${i.id}: its plugins' file name "${f}" is plain ASCII`);
    const info = read(`native/instruments/${i.id}/${i.id}-info.cmake`);
    assert.equal(info.includes(`set(FORTE_FILE_NAME "${f}")`), f !== i.name, `${i.id}-info.cmake gives its file name when it differs (node tools/gen-native-params.mjs)`);
  }
  assert.ok(read('native/cmake/forte.cmake').includes('OUTPUT_NAME "${file}"'), 'forte.cmake names the plugins\' files by FORTE_FILE_NAME');
  const ci = read('.github/workflows/native.yml');
  assert.ok(ci.includes('tools/test-linux-packages.sh') && ci.includes("Setup @('/COMPONENTS="), 'native.yml tries the packages and the installer');
  // every standalone app has its icon, drawn by tools/make-icons.py (forte.cmake passes them on)
  for (const id of ['forte', ...withPlugins().map((i) => i.id)]) for (const ext of ['icns', 'ico'])
    assert.ok(existsSync(new URL(`../native/icons/${id}.${ext}`, import.meta.url)), `native/icons/${id}.${ext} exists (python3 tools/make-icons.py)`);
  const md = notes();
  for (const i of withPlugins()) assert.ok(md.includes(`| ${i.version} |`) && md.includes(i.name) && md.includes(archive(i.id, 'macos.zip')), `notes list ${i.name}`);
  assert.ok(md.includes('xattr -dr com.apple.quarantine'), 'notes give the xattr command');
});
test('the downloads install and verify themselves (make install, make verify, make check-app, make unquarantine-app…; install.cmd on Windows)', () => {
  const sh = read('tools/package-plugins.sh'), mk = read('native/install.mk');
  assert.ok(sh.includes('cp native/install.mk "$dir/Makefile"') && sh.includes('cp native/install.sh "$dir/"'), 'package-plugins.sh adds the Makefile and install.sh');
  assert.ok(mk.includes('install verify uninstall check unquarantine:') && mk.includes('bash ./install.sh $@'), 'the Makefile runs install.sh install, verify, uninstall, check and unquarantine');
  for (const t of ['install', 'verify', 'uninstall', 'check', 'unquarantine']) assert.ok(mk.includes(`${t}-%:\n\t@bash ./install.sh ${t} $*`), `make ${t}-<format> runs install.sh ${t} <format>`);
  const ci = read('.github/workflows/native.yml');
  assert.ok(ci.includes('make install') && ci.includes('make verify'), 'native.yml runs the Makefile on the archive');
  assert.ok(sh.includes('cp native/install.cmd native/install.ps1 "$dir"/'), 'package-plugins.sh adds install.cmd and install.ps1 to the Windows downloads');
  const ps = read('native/install.ps1'), cmd = read('native/install.cmd');
  assert.ok(cmd.includes('install.ps1" %*') && cmd.includes('\r\n'), 'install.cmd runs install.ps1, with Windows line endings');
  for (const t of ['install', 'verify', 'uninstall', 'check', 'unblock']) assert.ok(ps.includes(`'${t}' { Do-`), `install.ps1 does ${t}`);
  assert.ok(ci.includes('Run install') && ci.includes('Run verify'), 'native.yml runs install.cmd on the Windows archive');
  if (process.platform !== 'linux') return;
  // a folder like a download, with a stand-in CLAP and standalone, installed into a scratch home
  const t = mkdtempSync(join(tmpdir(), 'forte-install-')), dl = join(t, 'Gong Keyboard');
  try {
    mkdirSync(dl);
    copyFileSync(new URL('native/install.sh', R), join(dl, 'install.sh'));
    writeFileSync(join(dl, 'Gong Keyboard.clap'), 'clap');
    writeFileSync(join(dl, 'Gong Keyboard'), 'app', { mode: 0o755 });
    const run = (...args) => execFileSync('bash', [join(dl, 'install.sh'), ...args], { env: { ...process.env, HOME: join(t, 'home'), PATH: '/usr/bin:/bin' }, encoding: 'utf8' });
    // the standalone checked where it is, then one format alone
    assert.match(run('check', 'app'), /ok {4}Gong Keyboard\n[^]*runs from this folder/);
    assert.match(run('unquarantine', 'app'), /Only macOS quarantines/);
    run('install', 'clap');
    assert.ok(has(join(t, 'home/.clap/Gong Keyboard.clap')) && !has(join(t, 'home/.local/bin/Gong Keyboard')), 'make install-clap installs the CLAP alone');
    assert.match(run('verify', 'clap'), /All installed and working/);
    assert.throws(() => run('verify', 'app'), (e) => /Gong Keyboard is not installed \(make install-app\)/.test(e.stdout));
    assert.throws(() => run('install', 'vst4'), (e) => /Unknown format 'vst4'/.test(e.stderr));
    run('uninstall', 'clap');
    assert.ok(!has(join(t, 'home/.clap/Gong Keyboard.clap')), 'make uninstall-clap');
    run('install');
    assert.ok(has(join(t, 'home/.clap/Gong Keyboard.clap')) && has(join(t, 'home/.local/bin/Gong Keyboard')), 'installed');
    assert.match(run('verify'), /All installed and working/);
    rmSync(join(t, 'home/.clap/Gong Keyboard.clap'));
    assert.throws(() => run('verify'), (e) => /Gong Keyboard\.clap is not installed/.test(e.stdout));
    run('uninstall');
    assert.ok(!has(join(t, 'home/.local/bin/Gong Keyboard')), 'uninstalled');
  } finally { rmSync(t, { recursive: true, force: true }); }
});
test('the downloads say which plugin release they are, read back from its notes (the site goes live first)', () => {
  const rel = parseRelease({ tag_name: 'plugins-v1.2.3', html_url: 'https://github.com/jdthaler/forte/releases/tag/plugins-v1.2.3', body: notes() });
  assert.equal(rel.forte, FORTE_VERSION, 'the notes name the Forte version');
  assert.deepEqual(rel.versions, Object.fromEntries(withPlugins().map((i) => [i.id, i.version])), 'the notes\' table gives each instrument\'s version');
  const [a, b] = withPlugins();
  assert.ok(releaseLine(rel, a).ok && releaseLine(rel, a).html.includes(`${a.name} ${a.version}, from <a`), 'the same version');
  assert.ok(releaseLine(rel).html.startsWith(`Forte ${FORTE_VERSION}’s plugins, from`), 'every instrument: the same Forte');
  // a release older than the site: this version, or this instrument, is still to come
  const old = { ...rel, forte: '0.0.1', versions: { ...rel.versions, [a.id]: '0.0.1' } };
  delete old.versions[b.id];
  assert.ok(releaseLine(old, a).ok && releaseLine(old, a).html.includes(`This page is ${a.version}`), 'an older version');
  assert.ok(!releaseLine(old, b).ok && releaseLine(old, b).html.includes('No plugin of'), 'not released yet: no downloads');
  assert.ok(releaseLine(old).html.includes(`The site is Forte ${FORTE_VERSION}`), 'every instrument: an older Forte');
});

console.log('credits');
test('every ready instrument\'s README ends with its prior art and references', () => {
  for (const i of ready) {
    const md = read(`${i.id}/README.md`);
    const at = md.indexOf('\n## Prior art and references');
    assert.ok(at > 0, `${i.id}: no "## Prior art and references" section`);
    assert.ok(!md.slice(at + 1).includes('\n## '), `${i.id}: prior art should be the last section`);
    assert.ok(/doi\.org|https?:\/\//.test(md.slice(at)), `${i.id}: prior art has no links`);
  }
});
test('the notices name every dependency, and the downloads carry them with the licence', () => {
  const notices = read('THIRD-PARTY-NOTICES.md'), sh = read('tools/package-plugins.sh');
  const fetched = [...read('native/cmake/dependencies.cmake').matchAll(/^\s*forte_fetch\((\w+) (\S+?)(?:\.git)? /gm)];
  assert.ok(fetched.length >= 9, `${fetched.length} dependencies in dependencies.cmake`);
  for (const [, name, url] of fetched) assert.ok(notices.includes(`(${url})`) || notices.includes(`<${url}>`), `THIRD-PARTY-NOTICES.md links ${name} (${url})`);
  assert.ok(sh.includes('cp native/INSTALL.md THIRD-PARTY-NOTICES.md "$dir"/') && sh.includes('cp LICENSE "$dir/LICENSE.txt"'), 'package-plugins.sh adds the notices and LICENSE.txt');
});
test('the project-wide prior art exists and the site links to it', () => {
  assert.ok(has('docs/PRIOR_ART.md') && has('credits/index.html'));
  assert.ok(read('index.html').includes('href="credits/"'), 'landing page links to credits/');
});
test('the prior art credits every instrument, by its name or its README', () => {
  const text = read('docs/PRIOR_ART.md').toLowerCase();
  for (const i of ready) assert.ok(text.includes(i.name.toLowerCase()) || text.includes(`${i.id}/readme.md`), `docs/PRIOR_ART.md says nothing of ${i.name}`);
});

console.log('pages');
test('instrument pages keep their presets in the controls, for the header to take', () => {
  for (const i of ready) {
    const html = read(`${i.id}/index.html`);
    assert.ok(/<aside id="controls">\s*<div class="preset-row">\s*<select id="preset"/.test(html), `${i.id}: #controls > .preset-row > #preset`);
    assert.ok(html.includes('id="reset"'), `${i.id}: #reset`);
  }
});
test('every view is a picture: tables and lists of numbers wait behind its ⓘ (.details)', () => {
  for (const i of [...ready, { id: 'docs/template' }]) {
    const html = read(`${i.id}/index.html`), views = html.slice(html.indexOf('id="views"'), html.indexOf('</main>'));
    for (const card of views.split(/(?=<div class="card")/).slice(1)) {
      if (/^<div class="card"[^>]*data-control/.test(card)) continue;
      const name = card.match(/data-view="([^"]*)"/)?.[1] ?? card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1];
      assert.match(card, /<canvas/, `${i.id}: the view "${name}" has no picture: put it in the .details of the view it describes`);
      const at = card.indexOf('<div class="details">'), shown = at < 0 ? card : card.slice(0, at);
      assert.doesNotMatch(shown, /<(table|dl)\b|class="readout"/, `${i.id}: the view "${name}" shows numbers under its picture: put them in a .details, last in the card`);
    }
  }
});

test('instrument pages mark the one or two views that come first (data-perform)', () => {
  for (const i of [...ready, { id: 'docs/template' }]) {
    const n = (read(`${i.id}/index.html`).match(/<div class="card"[^>]* data-perform[\s>]/g) || []).length;
    assert.ok(n >= 1 && n <= 2, `${i.id}: ${n} views marked data-perform`);
  }
});
test('a control surface (data-control) is a control, not a view: never marked data-perform', () => {
  for (const i of ready) {
    for (const m of read(`${i.id}/index.html`).matchAll(/<div class="card"([^>]*)>/g)) {
      assert.ok(!(m[1].includes('data-control') && m[1].includes('data-perform')), `${i.id}: a card is both`);
    }
  }
});
test('the landing page has the category tabs, the instrument list and the About, Credits and Reload and reset overlays', () => {
  const html = read('index.html');
  for (const id of ['cats', 'instruments', 'about', 'credits', 'reset']) assert.ok(html.includes(`id="${id}"`), `#${id}`);
  for (const id of ['about', 'credits', 'reset']) {
    assert.ok(new RegExp(`<dialog[^>]* id="${id}"`).test(html), `#${id} is a dialog`);
    assert.ok(html.includes(`data-sheet="${id}"`), `a button opens #${id}`);
  }
  assert.ok(html.includes('src="icons/icon-192.png"'), 'About shows the app icon');
});
test('Start here: six ready instruments from every section, each with a demo and why in a line', () => {
  const picks = START.map(({ id }) => ready.find((i) => i.id === id));
  assert.equal(new Set(picks).size, 6);
  for (const s of SECTIONS) assert.ok(picks.some((i) => i?.section === s.id), s.id);
  const demos = JSON.parse(read('examples/index.json'));
  for (const { id, why } of START) assert.ok(demos[id]?.length && why.length <= 80 && why.endsWith('.'), id);
});
test('New: an instrument for six weeks from its first release, whose day the release writes and the changelog agrees with', () => {
  const at = Date.parse('2026-12-25');
  assert.deepEqual(['2026-12-19', '2026-11-14', '2026-11-12', undefined].map((added) => isNew({ added }, at)), [true, true, false, false]);
  const reg = read('shared/registry.js'), one = [{ id: 'piano', kind: 'new' }, { id: 'organ', kind: 'minor' }];
  const after = dated(reg, one, '2027-01-02').split('\n').filter((l, i) => l !== reg.split('\n')[i]);
  assert.equal(after.length, 1);
  assert.match(after[0], /^    id: 'piano', .*version: '[^']*', added: '2027-01-02',/);
  assert.equal(dated(dated(reg, one, '2027-01-02'), one, '2027-02-02'), dated(reg, one, '2027-01-02'), 'the first release\'s day stays');
  // the releases that name what is new on the front page, from the first that wrote its day here on
  for (const m of read('CHANGELOG.md').matchAll(/^## (\S+) [^]*?(?=^## |$(?![^]))/gm)) {
    const names = m[0].match(/^- New on the front page: (.*)\.$/m)?.[1].split(/, | and (?=[^,]*$)/) ?? [];
    if (m[1] >= '2026-12-19') for (const i of ready.filter((x) => names.includes(x.name))) assert.equal(i.added, m[1], i.name);
  }
});
test('the site links to the repository\'s files on live, the branch it is published from', () => {
  const files = ['index.html', 'landing.js', 'credits/index.html', 'credits/credits.js',
    ...readdirSync(new URL('shared/', R)).filter((f) => f.endsWith('.js')).map((f) => `shared/${f}`),
    ...ready.map((i) => `${i.id}/index.html`)];
  for (const f of files) assert.ok(!/jdthaler\/forte\/(blob|tree|raw)\/(?!live\/)/.test(read(f)), `${f} links to a branch other than live`);
  assert.ok(read('index.html').includes('https://github.com/jdthaler/forte/blob/live/CHANGELOG.md'), 'the changelog link');
});

test('what a player reads has typeset quotes, ’ and ‘, never straight ones (node tools/apostrophes.mjs --fix)', () => {
  const left = strays();
  assert.deepEqual(left, [], left.map((s) => `${s.file}: ${s.count}`).join(', '));
  // the checker reads string literals, not code, comments or regular expressions, and leaves a foot alone
  const js = typesetFile('x.js', "// it's\nconst a = 'the key\\'s', b = `${name}'s ${'x'}`, c = \"16' stop\", d = /'s/;\n");
  assert.equal(js.text, "// it's\nconst a = 'the key’s', b = `${name}’s ${'x'}`, c = \"16' stop\", d = /'s/;\n");
  assert.equal(js.found, 2);
  const html = typesetFile('x.html', '<p title="the organ\'s">It\'s <b>\'sung\'</b></p><style>a::after { content: \'x\'; }</style>');
  assert.equal(html.text, '<p title="the organ’s">It’s <b>‘sung’</b></p><style>a::after { content: \'x\'; }</style>');
});

console.log('descriptors');
test('a slider\'s value where there is less room for it: its explanations go first, then the words round its number', () => {
  for (const [whole, ...less] of [
    ['-1.9 dB'], ['off'], ['1.0×10⁻⁴'], ['8.5 mm/(N·s)'], ['0.20 × 10⁻³'], ['oo → aw 10 %', '10 %'],
    ['0.120 L (1/8.3)', '0.120 L'], ['0.70 · hammer 2.50 m/s', '0.70'], ['damp · 45 %', '45 %'], ['1000 pF → 5.0 kHz', '1000 pF'],
    ['tuned: 1 : 4 : 10', 'tuned'], ['off: only the flare', 'off'], ['10 % of the radius', '10 %'], ['12 ms at velocity 0.7', '12 ms'],
    ['800 N at 1 mm (medium yarn)', '800 N at 1 mm', '800 N'], ['6.0 × speaking threshold', '6.0 ×'], ['× 1.0 real air', '× 1.0'],
    ['Q = 2.0×10⁸', '2.0×10⁸'], ['up to 47 strokes/min', '47 strokes/min'], ['a = 1 − 1.0×10⁻⁶', '1 − 1.0×10⁻⁶'], ['bottom mouth × 0.50', '× 0.50'],
  ]) assert.deepEqual(forms(whole), [whole, ...less]);
});
test('a slider shows one value: the second its format gives is its ⓘ\'s', () => {
  for (const [whole, one] of [
    ['0.50 rev/s · 30 rpm', '0.50 rev/s'], ['η = 4.0·10⁻⁴ (Q 2500)', 'η = 4.0·10⁻⁴'], ['1.0×10⁶ (2p lives 1.6 ms)', '1.0×10⁶'],
    ['470 kΩ → 34 Hz', '470 kΩ'], ['0.120 L (1/8.3)', '0.120 L'], ['6.0 mm across at c², 0.96 g of brass', '6.0 mm across at c²'],
    ['±12.0 ¢ (3.1 beats/s at A4)', '±12.0 ¢'], ['3.00 s⁻¹ (T_φ 333 ms)', '3.00 s⁻¹'],
    // one value already: what it means in words, a condition, words before the value, a ratio, a law
    ...['200 GPa (iron)', '30 N at 1 mm (soft yarn)', '12 ms at velocity 0.7', 'wet · 85 %', 'none (a perfect vacuum)', 'off',
      'tuned: 1 : 4 : 10', '3 of 9 contacts', 'G ∝ 1 + (v/v₀)^0.60', '510,700×', '1.0e7 N/m', '1 / 30'].map((t) => [t, t]),
  ]) assert.equal(oneValue(whole), one);
});
// instruments whose physics stops short of A0–C8 (each README says why)
const RANGE_LIMITS = {
  bubbles: [57, 108], // below A3 a bubble would be over 3 cm across: a spherical cap, not the breathing sphere the model rings
  carillon: [41, 108], // C3's bell is as heavy as the largest carillon bourdon ever cast (19 t); F2's is three times that
  windharp: [21, 100], // above E7 no string sheds at its note in the reference wind (Re below 47)
  springs: [21, 96], // above C7 the spring's F_C is far above hearing: a few nearly harmonic modes, no chirp
  bowed: [21, 98], // above D7 the string, at C6's stress, no longer settles into Helmholtz motion at the voiced touch
  hurdygurdy: [67, 91], // the tangents stop the open chanterelles (G4) and can only shorten them; above G6 they would reach the wheel
};
const described = [...ready.map((i) => ({ id: i.id, dir: i.id })), { id: 'template', dir: 'docs/template' }];
for (const { id, dir } of described) {
  const file = `${dir}/src/${id}-instrument.js`;
  await test(`${id}: a headless descriptor (${file}) that its page uses`, async () => {
    assert.ok(has(file), file);
    const { INSTRUMENT: I } = await import(new URL(file, R));
    assert.equal(I.id, id);
    const params = new Map(I.groups.flatMap((g) => g.params).map((p) => [p.id, p]));
    assert.ok(params.size && Array.isArray(I.presets), 'groups and presets');
    // the eight presets its menu opens on (shared/dropdown.js), and its README's Where to start, in the same order
    if (id !== 'template') {
      assert.ok(I.picks?.length === 8 && new Set(I.picks).size === 8, 'picks: eight presets, each once');
      for (const n of I.picks) assert.equal(I.presets.filter((p) => p.name === n).length, 1, `picks: "${n}" is one of its presets`);
      const straight = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
      const start = read(`${dir}/README.md`).split('\n## Where to start\n')[1]?.split('\n## ')[0] ?? '';
      assert.deepEqual([...start.matchAll(/^\| (.+?) \| .+\|$/gm)].map((m) => m[1]).slice(1), I.picks.map(straight), 'README, Where to start: its table is the picks');
    }
    const [lo, hi] = I.range;
    assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo >= 0 && hi <= 127 && lo < hi, `range ${I.range}`);
    // an 88-key keyboard plays every key, unless the physics stops short (said in RANGE_LIMITS)
    const limit = RANGE_LIMITS[id];
    if (limit) assert.deepEqual([lo, hi], limit, `range ${I.range}, RANGE_LIMITS says ${limit}`);
    else assert.ok(lo <= 21 && hi >= 108, `range ${I.range} covers A0–C8 (21–108)`);
    if (I.compass) { // a historical compass: the keys that play until a checkbox opens the range
      const [a, b] = I.compass.keys, p = params.get(I.compass.param);
      assert.ok(lo <= a && a < b && b <= hi && (a > lo || b < hi), `compass ${I.compass.keys} inside ${I.range}`);
      assert.ok(p?.type === 'checkbox' && p.def === false, `compass.param ${I.compass.param}: a checkbox, off`);
      assert.match(p.label, /^Full range \(.+–.+\)$/, 'its label names what it opens (a note past the compass says to tick it)');
    }
    assert.ok(['sustain', 'hold', null].includes(I.space), `space ${I.space}`);
    const mw = typeof I.modWheel === 'string' ? I.modWheel : I.modWheel?.param;
    if (mw) assert.ok(params.has(mw), `modWheel ${mw}`);
    // the faders and the pad (shared/midi.js FADERS): five of the controls a player moves, each
    // its own, never the volume (a touch at the bottom would silence it), the room or the computer keys' velocity
    const moved = I.console ? new Map([...params, ...I.console.groups.flatMap((g) => g.params).map((p) => [p.id, p])]) : params;
    assert.ok(Array.isArray(I.faders) && I.faders.length === FADERS.length && new Set(I.faders).size === FADERS.length, `faders: ${FADERS.length} controls, each once`);
    for (const f of I.faders) assert.ok(moved.has(f) && !['volume', 'room', 'venue', 'velocity'].includes(f), `fader ${f}`);
    for (const f of I.faders.slice(3)) assert.ok(!moved.get(f).type, `the pad moves ${f}: a slider`);
    for (const k of ['volume', 'room', 'tone']) if (I.chain[k]) assert.ok(params.has(I.chain[k]), `chain.${k} ${I.chain[k]}`);
    if (I.chain.body) assert.ok(params.has(I.chain.body.param), `chain.body ${I.chain.body.param}`);
    assert.ok(params.has(I.chain.volume), 'chain.volume');
    // the drawer (shared/layout.js) is alike for every instrument: its Output is the room, the venue
    // and the volume, its Tuning and Expression the shared groups, and an instrument's own output
    // stages (pickups, a swell pedal, stereo spread) are a group of their own in the Controls panel
    const titled = (t) => I.groups.filter((g) => g.title === t);
    assert.deepEqual(titled('Output').map((g) => g.params.map((p) => p.id)), [['room', 'venue', 'volume']], 'one Output group: room, venue, volume');
    assert.deepEqual(titled('Tuning'), [TUNING_GROUP], 'the shared Tuning group');
    assert.deepEqual(titled('Expression').map((g) => g.params.map(({ def, ...p }) => p)), [EXPRESSION.params.map(({ def, ...p }) => p)], 'the shared Expression group (its defaults its own)');
    // every control says what it does to the sound, as its ⓘ: all but the drawer's Room and Volume
    const bare = [...params.values()].filter((p) => !p.hint?.trim() && !['room', 'volume'].includes(p.id) && p.control !== false);
    assert.deepEqual(bare.map((p) => p.id), [], 'controls without an ⓘ hint');
    assert.ok(!I.engine && !I.engineParams, 'the engine is the C++ (wasm), not JavaScript');
    assert.ok(I.wasm?.binary && has(new URL(I.wasm.binary).pathname.slice(R.pathname.length)), `wasm.binary ${I.wasm?.binary}`);
    const E = (await import(I.wasm.module))[I.wasm.name];
    assert.equal(typeof E, 'function', `${I.wasm.module} exports ${I.wasm.name}`);
    for (const m of ['setParams', 'noteOn', 'noteOff', 'process']) assert.equal(typeof E.prototype[m], 'function', `${I.wasm.name}.${m}`);
    const pages = readdirSync(new URL(`${dir}/src/`, R)).filter((f) => /main\.js$/.test(f));
    assert.ok(pages.some((f) => read(`${dir}/src/${f}`).includes(`${id}-instrument.js`)), 'the page imports it');
  });
}

console.log('parameters and presets');
for (const i of ready) {
  const file = readdirSync(new URL(`${i.id}/src/`, R)).find((f) => /params\.js$/.test(f));
  const mod = await import(new URL(`${i.id}/src/${file}`, R));
  const { INSTRUMENT } = await import(new URL(`${i.id}/src/${i.id}-instrument.js`, R));
  // the organ's console (its drawbars and switches) sits above the keys too
  test(`${i.name}: a few performance controls (perform: true), volume among them`, () => {
    const perform = [...mod.GROUPS, ...(mod.CONSOLE_GROUPS ?? [])].flatMap((g) => g.params).filter((p) => p.perform);
    assert.ok(perform.length >= 3 && perform.length <= 10, `${perform.length} performance controls (3–10 fit above the keys)`);
    assert.ok(perform.some((p) => p.id === 'volume'), 'volume');
    for (const p of perform) assert.equal(p.perform, true, p.id);
  });
  // the page's strip above the keys has the pedals and what stands in for one, all switches (Jesse, 2026-12-26: no
  // knobs there); the computer keys' velocity, marked so too, goes to the Keyboard group (shared/layout.js)
  test(`${i.name}: the strip above the keys (strip: true) has switches alone, two at most, and no slider or menu`, () => {
    const strip = mod.GROUPS.flatMap((g) => g.params).filter((p) => p.strip);
    for (const p of strip) if (p.id !== 'velocity') assert.equal(p.type, 'checkbox', `${p.id} is a ${p.type === 'select' ? 'menu' : 'slider'}: it goes in main or basic, with the controls`);
    assert.ok(strip.length <= 2, `${strip.length} controls in the strip: ${strip.map((p) => p.id)}`);
    for (const p of strip) assert.equal(p.perform, true, `${p.id} is in the strip but not marked perform`);
  });
  // a value is a slider, a choice push buttons or a dropdown, on or off a switch (Jesse, 2026-12-27); the exceptions, drawn as the
  // instrument has them, are its stops, hand levers and tabs (shared/faces.js)
  test(`${i.name}: no knob or rotary switch: a control drawn as the instrument has it (face) is a checkbox, a drawknob, a lever or a tab`, () => {
    for (const p of [...mod.GROUPS, ...(mod.CONSOLE_GROUPS ?? [])].flatMap((g) => g.params)) if (p.face !== undefined) {
      assert.equal(p.type, 'checkbox', p.id);
      assert.ok(['drawknob', 'lever', 'tab'].includes(p.face), `${p.id}: ${p.face}`);
    }
  });
  // a slider's value, where there isn't the room for the whole of it (shared/readout.js)
  test(`${i.name}: a value said shorter keeps its number, and is short`, () => {
    for (const p of mod.GROUPS.flatMap((g) => g.params)) {
      if (p.type === 'select' || p.type === 'checkbox') continue;
      for (let k = 0; k <= 50; k++) {
        const v = sliderValue(p, k / 50), all = forms(p.fmt ? String(p.fmt(v)) : String(v)), [whole] = all, least = all.at(-1);
        assert.ok(all.every((t) => t && t === t.trim()), `${p.id}: ${all.join(' | ')}`);
        assert.ok(all.every((t, n) => !n || t.length < all[n - 1].length), `${p.id}: ${all.join(' | ')}`);
        // (what goes before a colon says it all: "tuned: 1 : 4 : 10")
        if (/\d/.test(whole) && !/^[^\d:]+: /.test(whole)) assert.ok(whole.includes(least.match(/[\d.,]*\d/)?.[0] ?? '?'), `${p.id}: “${whole}” is said “${least}”`);
        assert.ok(least.length <= 26, `${p.id}: “${whole}” is at the shortest “${least}”: begin it with its value`);
      }
    }
  });
  // few options are push buttons, with short names; the few whose names don't shorten are dropdowns
  test(`${i.name}: a choice of up to four is push buttons, a short name to each option and no two alike`, () => {
    const menus = ['planets.mech', 'planets.sensor', 'harpsichord.build'];
    for (const p of [...mod.GROUPS, ...(mod.CONSOLE_GROUPS ?? [])].flatMap((g) => g.params)) {
      if (p.shortLabels) assert.equal(p.shortLabels.length, p.options?.length, `${p.id}: shortLabels`);
      if (p.type !== 'select' || p.slider || p.options.length > 4) { assert.equal(p.shortLabels, undefined, `${p.id} has no push buttons`); continue; }
      const names = buttonNames(p), menu = menus.includes(`${i.id}.${p.id}`);
      // (about what fits under a slider's width, 195 px, of 12.5 px letters)
      if (menu) assert.ok(!names || names.join('').length > 32, `${p.id} is push buttons now: take it off the list`);
      else assert.ok(names && names.join('').length <= 32, `${p.id}: ${names?.join(' | ') ?? 'two names alike'}: give it shortLabels`);
    }
  });
  // how many controls the page shows (shared/layout.js): Minimal, which it opens on, about a row of them (what is on
  // the real instrument, then its own physics); Basic, the next few, about another row
  test(`${i.name}: main names Minimal's controls, a row of them, and basic those Basic adds (or all of Basic's, in order), each once, none every instrument has or already above the keys`, () => {
    const all = new Map(mod.GROUPS.flatMap((g) => g.params.map((p) => [p.id, { ...p, group: g.title }])));
    const { main = [], basic = [] } = INSTRUMENT, bank = new Set(mod.GROUPS.filter((g) => g.bank).flatMap((g) => g.params.map((p) => p.id)));
    // as the page opens, and drawn as sliders and menus do (six fit a row beside the volume at 1440 px): not
    // those drawn as the instrument has them, which stand together, nor a bank
    const row = (ids) => ids.filter((id) => { const p = all.get(id); return !p?.face && !bank.has(id) && (!p?.showIf || p.showIf(mod.DEFAULTS)); }).length;
    assert.ok(main.length >= 1 && row(main) <= 5, `${row(main)} sliders and menus in Minimal's row, with the volume`);
    const both = [...new Set([...main, ...basic])];
    assert.ok(basic.length >= 1 && row(basic) >= 1 && row(both) <= 11, `${row(both)} sliders and menus in Basic's two rows, with the volume`);
    // (a basic may name main's too, every one, and then it is Basic's whole order)
    const again = main.filter((id) => basic.includes(id));
    assert.ok(!again.length || again.length === main.length, `basic names ${again} of main's again, and not the rest`);
    assert.ok(new Set(main).size === main.length && new Set(basic).size === basic.length && both.length > main.length, 'one is there twice');
    for (const id of [...main, ...basic]) {
      const p = all.get(id);
      assert.ok(p, `${id} is not a control`);
      assert.ok(!p.strip, `${id} is above the keys already`);
      assert.ok(!['Output', 'Tuning', 'Expression'].includes(p.group), `${id} is in ${p.group}, which every instrument has`);
    }
  });
  // Jesse, 2026-12-27: no panel "anomalously long", and no name "too long to fit in its space" (what is left over is in its ⓘ)
  test(`${i.name}: two to eight controls to a group, each named in 22 characters at most before its brackets, no two alike`, () => {
    const presets = [mod.DEFAULTS, ...mod.PRESETS.map((pr) => ({ ...mod.DEFAULTS, ...pr.p }))];
    for (const g of mod.GROUPS) {
      if (['Output', 'Tuning', 'Expression'].includes(g.title)) continue;
      const names = g.params.map((p) => p.label.replace(/\s+\([^()]*\)$/, ''));
      for (const n of names) assert.ok(n.length <= 22, `“${n}” is ${n.length} characters`);
      assert.equal(new Set(names).size, names.length, `${g.title} names two controls alike: ${names.join(', ')}`);
      // (velocity and Full range are in Keyboard on the page, shared/layout.js; stops, levers and tabs stand side by side)
      const own = g.params.filter((p) => !['velocity', 'fullRange'].includes(p.id));
      assert.ok(own.length >= 2 || i.id === '2dcft', `${g.title} has ${own.length} of its own`);
      const most = Math.max(...presets.map((P) => own.filter((p) => !p.face && (!p.showIf || p.showIf(P))).length));
      assert.ok(g.bank || most <= (i.id === '2dcft' ? 9 : 8), `${g.title} shows ${most}`);
    }
  });
  test(`${i.name}: a note's own slide starts from its control's value, or is added to it by the engine (2d CFTs alone)`, () => {
    const s = slideOf(INSTRUMENT), p = s && INSTRUMENT.groups.flatMap((g) => g.params).find((q) => q.id === s.param);
    assert.equal(!!p && p.def === 0 && s.min === -s.max, i.id === '2dcft', 'a slide as far each way about a default of 0 is taken as one the engine adds to the control (shared/midi.js slideValue)');
  });
  test(`${i.name}: the presets under one heading are together`, () => {
    const runs = mod.PRESETS.map((pr) => pr.group ?? '').filter((g, k, all) => g && g !== all[k - 1]);
    assert.deepEqual(runs, [...new Set(runs)], 'a program change and the menus follow the list’s order');
  });
  test(`${i.name}: presets use real parameters, with values in range`, () => {
    const params = new Map(mod.GROUPS.flatMap((g) => g.params).map((p) => [p.id, p]));
    for (const pr of mod.PRESETS) for (const [id, v] of Object.entries(pr.p)) {
      const p = params.get(id);
      if (!p) continue; // instruments may keep non-slider state in presets (e.g. drawbars)
      if (p.type === 'select') assert.ok(p.options.some(([k]) => k === v), `${pr.name}: ${id} = ${v} is not an option`);
      else if (p.type === 'checkbox') assert.equal(typeof v, 'boolean', `${pr.name}: ${id}`);
      else if (typeof v === 'number') assert.ok(v >= p.min - 1e-9 && v <= p.max + 1e-9, `${pr.name}: ${id} = ${v} outside [${p.min}, ${p.max}]`);
    }
    for (const p of params.values()) if (p.type !== 'select' && p.type !== 'checkbox' && typeof p.def === 'number') assert.ok(p.def >= p.min && p.def <= p.max, `default of ${p.id}`);
  });
}

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
