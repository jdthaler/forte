// The sustain pedal where it stands (CC64 / 127), on every instrument that takes it (space:
// 'sustain'): as a switch, on from half way, or, on those whose dampers a pedal lifts (the
// descriptor's partPedal), with the felts part way on what they damp (native/core/include/forte/
// damper.h; its loss against a felt integrated in time is in native/tests/shared-tests.cpp).
// Run: node test/pedal-tests.mjs

import assert from 'node:assert/strict';
import { INSTRUMENTS } from '../shared/registry.js';
import { player, loadInstrument } from '../tools/headless.mjs';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}

const fs = 24000;
const pedalled = [];
for (const { id } of INSTRUMENTS) { const I = await loadInstrument(id); if (I.space === 'sustain') pedalled.push(I); }
const part = pedalled.filter((I) => I.partPedal);
const keyOf = (I) => { const [lo, hi] = I.compass?.keys ?? I.range ?? [36, 96]; return Math.round(lo + 0.35 * (hi - lo)); };

// One note let go under the pedal at `at`, and struck again
const T = 0.4;
async function letGo(I, at, sec = 1.2, vel = 0.7) {
  const p = await player(I.id, fs), key = keyOf(I);
  return p.render(sec, [[0, 'pedal', at], [0.01, 'on', key, vel], [T, 'off', key], ...(sec > 1 ? [[1, 'on', key, vel / 2]] : [])]);
}
const same = (a, b) => a[0].every((x, i) => Object.is(x, b[0][i])) && a[1].every((x, i) => Object.is(x, b[1][i]));
const dB = (e) => 10 * Math.log10(e + 1e-30);
const energy = ([L, R], a, b) => { let s = 0; for (let i = Math.round(a * fs); i < Math.round(b * fs); i++) s += L[i] * L[i] + R[i] * R[i]; return s; };

console.log('pedal');

await test('the ten instruments whose pedal lifts felts off what they damp take its position', () => {
  assert.deepEqual(part.map((I) => I.id).sort(), ['celesta', 'cimbalom', 'fortepiano', 'grand', 'piano', 'reeds', 'resonator', 'tines', 'tubular', 'vibraphone']);
});

await test('every other: up just below half way (CC64 63) and down just above it (64), sample for sample', async () => {
  const wrong = [];
  for (const I of pedalled.filter((J) => !J.partPedal)) {
    if (!same(await letGo(I, 63 / 127), await letGo(I, 0))) wrong.push(`${I.id}: 63 is not up`);
    if (!same(await letGo(I, 64 / 127), await letGo(I, 1))) wrong.push(`${I.id}: 64 is not down`);
  }
  assert.deepEqual(wrong, []);
});

await test('the ten: the first of its travel is free and the last holds the felts clear, sample for sample; between them, the further down, the more of a note let go rings on', async () => {
  const wrong = [];
  for (const I of part) {
    if (!same(await letGo(I, 0.29), await letGo(I, 0))) wrong.push(`${I.id}: 0.29 is not up`);
    if (!same(await letGo(I, 122 / 127), await letGo(I, 1))) wrong.push(`${I.id}: 122 is not down`);
    // 0.5 to 0.6 s after the key: the dampers have landed, and the rest of the note is above their floor
    const left = [];
    for (const at of [0, 0.45, 0.55, 0.65, 1]) left.push(dB(energy(await letGo(I, at, 0.75), 0.65, 0.75)));
    for (let i = 1; i < left.length; i++) if (!(left[i] > left[i - 1] + 0.3)) wrong.push(`${I.id}: ${left.map((x) => x.toFixed(1)).join(', ')} dB`);
  }
  assert.deepEqual([...new Set(wrong)], []);
});

await test('the ten: the felts come down on a note ringing under the pedal as the pedal rises, and leave the rest of it ringing as it goes down again', async () => {
  const wrong = [];
  for (const I of part) {
    const key = keyOf(I), notes = [[0, 'pedal', 1], [0.01, 'on', key, 0.8], [0.2, 'off', key]];
    const go = async (moves) => (await player(I.id, fs)).render(1.6, [...notes, ...moves]);
    const free = await go([]), dip = await go([[0.5, 'pedal', 0.5], [0.7, 'pedal', 1]]), stay = await go([[0.5, 'pedal', 0.5]]);
    const at = (x) => dB(energy(x, 1.4, 1.6)) - dB(energy(free, 1.4, 1.6));
    if (!(at(dip) < -1.5)) wrong.push(`${I.id}: a dip leaves ${at(dip).toFixed(1)} dB`);
    if (!(at(stay) < at(dip) - 1.5)) wrong.push(`${I.id}: staying leaves ${at(stay).toFixed(1)} dB, a dip ${at(dip).toFixed(1)}`);
  }
  assert.deepEqual(wrong, []);
});

// Lehtonen, Askenfelt & Välimäki (2009, doi:10.1121/1.3162438) measured a grand's string under a part
// pedal: it decays freely, is braked while the damper touches it, and then decays freely again,
// what is left swinging short of the felt.
await test('a loud bass string under a pedal a little past where the felts touch: braked at first, then as free as with the pedal down; a soft one is not touched', async () => {
  // free from `past` s on: what still reaches the felt loses less and less to it, and the string's own
  // decay takes it clear, the grand's (T60 about a minute, on its frame) far later than the cimbalom's
  for (const [id, key, at, past] of [['grand', 33, 0.76, 8], ['cimbalom', 40, 0.75, 2]]) { // (the cimbalom's bass swings less wide)
    const lost = async (vel) => { // dB below the pedal down, over 0.2 s from t
      const go = async (x) => (await player(id, fs)).render(past + 2.4, [[0, 'pedal', x], [0.01, 'on', key, vel], [0.3, 'off', key]]);
      const half = await go(at), free = await go(1);
      return (t) => dB(energy(half, t, t + 0.2)) - dB(energy(free, t, t + 0.2));
    };
    const loud = await lost(1), soft = await lost(0.15), read = `${id}: ${[0.4, 1, past, past + 2].map((t) => loud(t).toFixed(2))} dB`;
    assert.ok(loud(0.4) < -2 && loud(1) < loud(0.4) - 0.5, `braked while it swings into the felts: ${read}`);
    assert.ok(Math.abs(loud(past + 2) - loud(past)) < 0.3, `then free: ${read}`);
    assert.ok([0.4, 1, past, past + 2].every((t) => Math.abs(soft(t)) < 0.05), `${id}: a soft one is braked by ${soft(past + 2).toFixed(2)} dB`);
  }
});

await test('the pianos: the further down the pedal, the more the other strings ring along with a held note', async () => {
  for (const id of ['piano', 'grand', 'fortepiano']) {
    const go = async (at) => (await player(id, fs)).render(1.5, [[0, 'pedal', at], [0.05, 'on', 48, 0.8]]);
    const up = await go(0), along = [];
    for (const at of [0.45, 0.55, 0.65, 1]) {
      const x = await go(at);
      along.push(dB(energy([0, 1].map((c) => x[c].map((v, i) => v - up[c][i])), 0.5, 1.5)));
    }
    for (let i = 1; i < along.length; i++) assert.ok(along[i] > along[i - 1] + 0.2 && along.at(-1) > along[0] + 3, `${id}: ${along.map((x) => x.toFixed(1))} dB`);
  }
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall passed');
