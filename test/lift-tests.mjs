// Lift on every instrument (native/core/include/forte/lift.h): how fast a key comes up, the release
// velocity a Seaboard's Lift or a keyboard's note-off sends. A key let go with none (−1: the
// computer keys, the pedal) or a middling one (0.5) plays exactly as it always did; a slow or a fast
// lift changes the release; a slow one never ends it sooner, but where it drags a damper on.
// Run: node test/lift-tests.mjs

import assert from 'node:assert/strict';
import { INSTRUMENTS } from '../shared/registry.js';
import { player } from '../tools/headless.mjs';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}

const fs = 24000;
// How long the note is held: a second, but on the clavichord until it has died. While it sounds, its string
// and the falling tangent's flick meet in or out of step, louder or softer as the key has it.
const HOLD = { clavichord: 8 };
const held = (id) => HOLD[id] ?? 1;
// What each instrument plays for the test: a note held for T s and let go, or (the hurdy-gurdy,
// whose melody string a lift lets go only to the key still held under it) a second key over a first.
const SCENES = {
  hurdygurdy: (key, v) => [[0, 'on', key - 4, 0.7], [0.3, 'on', key, 0.7], [held('hurdygurdy'), 'off', key, v]],
};
// Those that took release velocity before every instrument did, each with a release of its own for
// none (the harpsichord's jack as at 0.6, a pipe's pallet closing in 8 ms): not a middling one's.
const OWN_NONE = ['harpsichord', 'pipes', 'harmonium', 'regal', 'windharp'];
// Those where a slow lift damps more: the clavichord's and the clavier's tangents letting the strings down
// gently (a quick one plucks them as it leaves), and a bow dragged off the saw's blade or the Chladni plate
// (a fast lift springs it clear and rings on).
const SLOW_DAMPS = ['clavichord', 'clavier', 'saw', 'chladni'];
// Those whose neighbouring notes, tied and in tune, hand the sound to and fro 2 to 4 times a second
// (the steel pan): how loud one tail is depends on where in that beat the hand lands, so theirs is
// taken over releases across half a second, not at one moment.
const BEATS = ['steelpan'];
const scene = (id, key, v, t) => (SCENES[id] ?? ((k, x) => [[0, 'on', k, 0.7], [t, 'off', k, x]]))(key, v);

async function render(id, v, t = held(id)) {
  const p = await player(id, fs);
  const [lo, hi] = p.I.range || [36, 96];
  const key = Math.min(hi, Math.max(lo + 4, 64));
  return p.render(t + 2, scene(id, key, v, t));
}
const same = (a, b) => a[0].every((x, i) => Object.is(x, b[0][i])) && a[1].every((x, i) => Object.is(x, b[1][i]));
const tail = ([L, R]) => { let s = 0; for (let i = L.length - 2 * fs; i < L.length; i++) s += L[i] * L[i] + R[i] * R[i]; return s; };
// a slow lift's tail against a middling one's (their energies' ratio; over a beat, its geometric mean)
async function slowTail(id, slow, mid) {
  if (!BEATS.includes(id)) return tail(slow) / tail(mid);
  let sum = 0;
  for (let n = 0; n < 8; n++) { const t = 0.75 + n / 16; sum += Math.log(tail(await render(id, 0.05, t)) / tail(await render(id, 0.5, t))); }
  return Math.exp(sum / 8);
}

console.log('lift');

await test('every instrument: no release velocity plays as a middling one, sample for sample; a slow or a fast lift plays otherwise; a slow one never ends sooner (but where it drags a damper on)', async () => {
  const wrong = [];
  for (const { id } of INSTRUMENTS) {
    const none = await render(id, -1), mid = await render(id, 0.5), slow = await render(id, 0.05), fast = await render(id, 0.95);
    if (!OWN_NONE.includes(id) && !same(none, mid)) wrong.push(`${id}: −1 and 0.5 differ`);
    if (same(slow, mid) && same(fast, mid)) wrong.push(`${id}: neither a slow nor a fast lift changes anything`);
    const longer = await slowTail(id, slow, mid);
    if (SLOW_DAMPS.includes(id) ? longer > 1 : longer < 0.95) wrong.push(`${id}: a slow lift's tail is ${longer.toFixed(3)} of a middling one's`);
  }
  assert.deepEqual(wrong, []);
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall passed');
