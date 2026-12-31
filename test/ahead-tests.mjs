// What a page builds ahead of its notes (shared/ahead.js): every key that plays, nearest first, once
// for each way the keys are cut. Run: node test/ahead-tests.mjs

import assert from 'node:assert/strict';
import { buildAhead } from '../shared/ahead.js';
import { TUNING_KEEP } from '../shared/tuning.js';
import { test, done } from './suite.mjs';

// time by hand: the timers set, run one by one
let timers = [];
globalThis.setTimeout = (fn, ms) => { const t = { fn, ms }; timers.push(t); return t; };
globalThis.clearTimeout = (t) => { timers = timers.filter((x) => x !== t); };
const runs = (n = Infinity) => { let i = 0; while (timers.length && i++ < n) timers.shift().fn(); };

const page = (o = {}) => {
  const P = { depth: 0.5, volume: 1, fullRange: false, ...o }, built = [];
  timers = [];
  const ahead = buildAhead({
    instrument: { range: [21, 108], compass: { keys: [60, 72], param: 'fullRange' } },
    cut: ['depth'], build: (key, p) => { built.push(key); return { key, depth: p.depth }; }, now: () => ({ P, key: 66 }),
  });
  return { P, built, ahead };
};

test('every key of the compass is built once, from the last one played outwards', () => {
  const { built, ahead } = page();
  ahead.start(); runs();
  assert.deepEqual([...built].sort((a, b) => a - b), Array.from({ length: 13 }, (_, i) => 60 + i));
  const far = built.map((k) => Math.abs(k - 66));
  assert.deepEqual(far, [...far].sort((a, b) => a - b));
  ahead.start(); runs();
  assert.equal(built.length, 13);
});

test('a note takes what was built, and builds its own when it comes first', () => {
  const { P, built, ahead } = page();
  assert.deepEqual(ahead.noteData(70, 0.5, P), { key: 70, depth: 0.5 });
  ahead.start(); runs();
  assert.equal(built.length, 13);
  assert.equal(ahead.noteData(70, 1, P), ahead.noteData(70, 0.2, P));
  assert.equal(built.length, 13);
});

test('a control that cuts the keys, their tuning, the compass or a preset starts again; another doesn’t', () => {
  for (const id of ['depth', 'fullRange', '*', ...TUNING_KEEP]) { const { ahead } = page(); ahead.changed(id); assert.equal(timers.length, 1, id); }
  const { ahead } = page(); ahead.changed('volume');
  assert.equal(timers.length, 0);
});

test('a change on the way leaves the old cut at once, and the new one is built whole', () => {
  const { P, built, ahead } = page();
  ahead.start(); runs(3);
  assert.equal(built.length, 3);
  P.depth = 0.7; runs();
  assert.equal(built.length, 3);
  ahead.changed('depth'); runs();
  assert.equal(built.length, 16);
  assert.equal(ahead.noteData(60, 1, P).depth, 0.7);
});

test('an opened compass builds the whole keyboard', () => {
  const { P, built, ahead } = page();
  P.fullRange = true; ahead.changed('fullRange'); runs();
  assert.equal(built.length, 88);
});

await done();
