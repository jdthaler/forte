// Background vibrations checks (shared/vibrations.js): the cooler's cycle is the machine's (two
// halves, evenly spaced, whatever its rate), the sea's swell and surf grow with its waves, and the
// two pages that have the group load it and silence it on Panic.
// Run: node test/vibrations-tests.mjs

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RATE, COOLER, coolerHits, SEA, swell, surfAt } from '../shared/vibrations.js';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const src = read('shared/vibrations.js');

await test('the cooler: helium in, then out half a cycle later, 1.4 times a second', () => {
  assert.equal(RATE.def, 1.4);
  assert.ok(RATE.min < RATE.def && RATE.def < RATE.max);
  const at = (name) => COOLER.filter((h) => h[0] === name).map((h) => h[1]);
  assert.deepEqual(at('thunk'), [0]); assert.deepEqual(at('inhale'), [0]); assert.deepEqual(at('exhale'), [0.5]);
  for (const [name, t, v] of COOLER) {
    assert.ok(t >= 0 && t < 1 && v > 0 && v <= 1, name);
    assert.match(src, new RegExp(`^    ${name}: \\(t, v\\) =>`, 'm'), `${name} is a sound the page makes`);
  }
});

await test('the cooler: cycles follow one another evenly at any rate', () => {
  for (const rate of [RATE.min, RATE.def, RATE.max]) {
    const thunks = [];
    for (let t = 10, i = 0; i < 8; i++, t += 1 / rate) for (const [name, when] of coolerHits(t, rate)) {
      assert.ok(when >= t && when < t + 1 / rate, 'a hit is inside its cycle');
      if (name === 'thunk') thunks.push(when);
    }
    for (let i = 1; i < thunks.length; i++) assert.ok(Math.abs(thunks[i] - thunks[i - 1] - 1 / rate) < 1e-9);
  }
});

await test('the sea: swell between trough and crest, longer as the waves grow', () => {
  for (const s of SEA) for (let t = 0; t < 60; t += 0.37) { const w = swell(t, s.period); assert.ok(w >= 0 && w <= 1); }
  for (let i = 1; i < SEA.length; i++) {
    assert.ok(SEA[i].height > SEA[i - 1].height && SEA[i].period > SEA[i - 1].period);
    assert.ok(1 / SEA[i].period >= 0.1 - 1e-9 && 1 / SEA[i].period <= 0.4, 'sea waves run at 0.1–0.4 Hz');
  }
});

await test('the surf: louder, brighter and more uneven the higher the sea', () => {
  const range = (s) => { let lo = Infinity, hi = 0, bright = 0; for (let t = 0; t < 120; t += 0.1) { const x = surfAt(t, s); lo = Math.min(lo, x.gain); hi = Math.max(hi, x.gain); bright = Math.max(bright, x.bright); } return { lo, hi, bright }; };
  const all = SEA.map(range);
  for (let i = 1; i < all.length; i++) {
    assert.ok(all[i].hi > all[i - 1].hi && all[i].hi - all[i].lo > all[i - 1].hi - all[i - 1].lo && all[i].bright > all[i - 1].bright, SEA[i].id);
  }
  assert.ok(all.at(-1).hi < 0.35, 'a storm stays under the instrument');
});

await test('ABRACADABRA has the cooler, CUORE the cooler and the sea, and Panic stops them', () => {
  const abra = read('abracadabra/src/abracadabra-main.js'), cuore = read('cuore/src/cuore-main.js');
  const call = (s) => s.match(/attachVibrations\(shell, \{[\s\S]*?\n\}\);/)[0];
  assert.match(call(abra), /\n {2}cooler: '/); assert.doesNotMatch(call(abra), /\n {2}sea: '/);
  assert.match(call(cuore), /\n {2}cooler: '/); assert.match(call(cuore), /\n {2}sea: '/);
  for (const page of [abra, cuore]) assert.match(page, /onPanic: [^\n]*vibrations\.stop\(\)/);
});

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
