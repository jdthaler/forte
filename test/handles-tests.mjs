// Handles checks: shared/handles.js, the views you can change. What a pointer takes (a ring before what it is on, a
// point before a line, a ring's area last), that a drag moves its control through the page's own set, on its step and
// within its range, that a tap chooses and a slip of the finger doesn't, that a note plays while it is pressed, and
// that a double click goes back to the default. The document and the canvas are stand-ins; tools/check-pages.mjs
// drags every page's own.
// Run: node test/handles-tests.mjs

import assert from 'node:assert/strict';

const element = () => ({ style: {}, classList: { add() {}, contains: () => false }, setAttribute() {}, append() {}, replaceChildren() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 80, height: 20 }) });
globalThis.document = { body: element(), createElement: element, documentElement: { dataset: {} } };
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '#fff' });
globalThis.innerWidth = 1000;
const { tidy, distance, take, say, handles } = await import('../shared/handles.js');

let failures = 0;
function test(name, fn) {
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}

const strike = { id: 'strike', label: 'Strike point', min: 0, max: 0.5, step: 0.05, def: 0.1, fmt: (v) => `${(100 * v).toFixed(0)} %` };
const figure = { id: 'figure', label: 'Figure', type: 'select', def: 'a', options: [['a', 'A cross'], ['b', 'A ring']] };
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });

// a page with one view: handles(shell, canvas), the pointer's events and what each frame draws
function view(draw) {
  const on = {}, sets = [], played = [], P = { strike: 0.1, figure: 'a' };
  const canvas = { ...element(), closest: () => null, getBoundingClientRect: () => ({ left: 10, top: 20, width: 200, height: 100 }), addEventListener: (k, f) => { on[k] = f; }, setPointerCapture() {} };
  const shell = { P, ALL: [strike, figure], DEFAULTS: { strike: 0.1, figure: 'a' }, set: (c) => { sets.push(c); Object.assign(P, c); }, noteOn: (k, v) => played.push([k, v]), noteOff: (k) => played.push([k, 0]) };
  const hands = handles(shell, canvas), frame = () => { hands.begin(ctx); draw(hands, P); };
  frame();
  const send = (type, x, y, pointerType = 'mouse') => { on[type]({ type, pointerId: 1, pointerType, button: 0, clientX: x + 10, clientY: y + 20, stopImmediatePropagation() {} }); frame(); };
  const touch = () => { let stopped = false; on.touchstart({ cancelable: true, preventDefault() { stopped = true; } }); return stopped; };
  return { P, sets, played, send, touch, canvas };
}
const ringAt = (P) => 400 * P.strike; // 0 to 0.5 over 200 px
const bar = (h, P) => h.handle({ x: ringAt(P), y: 50, params: ['strike'], area: [0, 0, 200, 100], set: (x) => ({ strike: x / 400 }) });

test('a value is kept on its step and within its range', () => {
  assert.equal(tidy(strike, 0.231), 0.25);
  assert.equal(tidy(strike, 9), 0.5);
  assert.equal(tidy(strike, -1), 0);
  assert.equal(tidy(strike, NaN), undefined);
  assert.equal(tidy(figure, 'b'), 'b');
  assert.equal(say(strike, 0.25, {}), '25 %');
  assert.equal(say(figure, 'b', {}), 'A ring');
});

test('how far a choice is', () => {
  assert.equal(distance({ box: [0, 0, 10, 10] }, 5, 5), 0);
  assert.equal(distance({ box: [0, 0, 10, 10] }, 11, 5), Infinity);
  assert.equal(distance({ x: 0, y: 0 }, 3, 4), 5);
  assert.equal(distance({ x: 0, y: 0 }, 30, 40), Infinity, 'out of reach');
  assert.equal(distance({ x: 0, y: 0, r: 60 }, 30, 40), 50, 'a big one reaches further');
  assert.equal(distance({ seg: [0, 0, 100, 0] }, 50, 4), 10, 'a line gives way to a point on it by 6 px');
  assert.equal(distance({ band: [50, 50, 20, 30] }, 50, 75), 0, 'on a ring drawn round a point');
  assert.equal(distance({ band: [50, 50, 20, 30] }, 50, 60), Infinity, 'inside it');
});

test('a ring is taken before what it is on, a point before its line, an area last', () => {
  const ring = { how: 'handle', x: 50, y: 50, params: ['strike'], area: [0, 0, 100, 100] }, point = { how: 'choice', x: 68, y: 50 }, line = { how: 'choice', seg: [0, 50, 100, 50] }, key = { how: 'note', box: [0, 0, 20, 20], key: 60 };
  const list = [line, point, key, ring], got = (x, y, reach) => { const g = take(list, x, y, reach); return g && [g.t, g.how]; };
  assert.deepEqual(got(56, 50), [ring, 'grab']);
  assert.deepEqual(got(66, 50), [point, 'pick']);
  assert.deepEqual(got(90, 52), [line, 'pick']);
  assert.deepEqual(got(10, 10), [key, 'play']);
  assert.deepEqual(got(80, 90), [ring, 'place']);
  assert.equal(got(150, 90), null);
  assert.deepEqual(got(70, 65, 26), [ring, 'grab'], 'a finger reaches further');
});

test('of two rings on one spot, the one whose side it is', () => {
  const left = { how: 'handle', x: 50, y: 50, area: [0, 0, 50, 100] }, right = { how: 'handle', x: 50, y: 50, area: [50, 0, 100, 100] };
  assert.equal(take([left, right], 45, 50).t, left);
  assert.equal(take([left, right], 55, 50).t, right);
});

test('a drag moves the control with the pointer, wherever on the ring it took hold', () => {
  const v = view(bar);
  v.send('pointerdown', 45, 50); // the ring is at 40
  v.send('pointermove', 85, 60);
  assert.equal(v.P.strike, 0.2, 'at 80');
  v.send('pointermove', 900, 60);
  assert.equal(v.P.strike, 0.5, 'and no further than its range');
  v.send('pointerup', 900, 60);
  v.send('pointermove', 60, 50);
  assert.equal(v.P.strike, 0.5, 'let go');
  v.send('dblclick', 200, 50);
  assert.equal(v.P.strike, 0.1, 'a double click: its default');
});

test('a view that fits its scale holds it still while a ring is dragged', () => {
  const x = (P, top) => (200 * P.strike) / top; // the ring always at the same place, whatever its value
  const fitted = (h, P) => { const top = h.steady('top', 2 * P.strike); h.handle({ x: x(P, top), y: 50, params: ['strike'], set: (px) => ({ strike: (px * top) / 200 }) }); };
  const v = view(fitted), at = () => v.canvas.handles.list()[0].x;
  assert.equal(at(), 100);
  v.send('pointerdown', 100, 50);
  v.send('pointermove', 150, 50);
  assert.equal(v.P.strike, 0.15);
  assert.ok(Math.abs(at() - 150) < 1e-9, 'under the pointer');
  v.send('pointermove', 200, 50);
  v.send('pointermove', 150, 50);
  assert.equal(v.P.strike, 0.15, 'and back again to the same value');
  v.send('pointerup', 150, 50);
  assert.equal(at(), 100, 'fitted again once it is let go');
  v.send('pointerdown', 100, 50);
  v.send('pointermove', 900, 50);
  assert.equal(v.P.strike, 0.3, 'no farther than the picture’s edge');
  v.send('pointerup', 900, 50);
});

test('a view that draws only on a change is woken for its hands, and rests after', () => {
  const v = view(bar), awake = () => v.canvas.handles.awake();
  assert.equal(awake(), true, 'at first');
  v.send('pointerdown', 40, 50);
  assert.equal(awake(), true, 'held');
  v.send('pointerup', 40, 50);
  v.send('pointerleave', 300, 50);
  assert.equal(awake(), true, 'once more, to take the ring’s glow away');
  assert.equal(awake(), false, 'then at rest');
});

test('a press in its area puts the ring there; a finger only when it taps', () => {
  const v = view(bar);
  v.send('pointerdown', 160, 20);
  assert.equal(v.P.strike, 0.4);
  v.send('pointerup', 160, 20);
  v.send('pointerdown', 80, 20, 'touch');
  assert.equal(v.touch(), false, 'the page may scroll');
  assert.equal(v.P.strike, 0.4, 'not yet');
  v.send('pointerup', 80, 40, 'touch');
  assert.equal(v.P.strike, 0.4, 'a finger that moved was scrolling');
  v.send('pointerdown', 80, 20, 'touch'); v.send('pointerup', 81, 21, 'touch');
  assert.equal(v.P.strike, 0.2);
  v.send('pointerdown', 82, 50, 'touch');
  assert.equal(v.touch(), true, 'a finger on the ring holds it, and the page still');
  v.send('pointercancel', 82, 50, 'touch');
});

test('a tap chooses, and what chooses nothing sets nothing', () => {
  const v = view((h) => {
    h.choice({ box: [0, 0, 50, 100], params: ['figure'], set: () => ({ figure: 'b' }) });
    h.choice({ box: [60, 0, 100, 100], params: ['figure'], set: () => null });
  });
  v.send('pointermove', 80, 50);
  assert.equal(v.canvas.style.cursor, '');
  v.send('pointerdown', 80, 50); v.send('pointerup', 80, 50);
  assert.deepEqual(v.sets, []);
  v.send('pointermove', 20, 50);
  assert.equal(v.canvas.style.cursor, 'pointer');
  v.send('pointerdown', 20, 50); v.send('pointerup', 20, 50);
  assert.deepEqual(v.sets, [{ figure: 'b' }]);
});

test('a note drawn plays while it is pressed', () => {
  const v = view((h) => h.note({ box: [0, 0, 50, 100], key: 64 }));
  v.send('pointerdown', 20, 50, 'touch');
  assert.deepEqual(v.played, [[64, 0.7]]);
  assert.equal(v.touch(), true);
  v.send('pointerup', 120, 50, 'touch');
  assert.deepEqual(v.played, [[64, 0.7], [64, 0]]);
  assert.deepEqual(v.sets, []);
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall handles tests passed');
