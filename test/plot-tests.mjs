// Checks of shared/plot.js, how much a view says: what Minimal, Basic and Advanced write; axes whose numbers stand
// where the picture puts them; words that stay in the picture and off each other; a scale bar as long as it says; and,
// in every instrument's own views, plain words that are plain. The document and the canvas are stand-ins;
// tools/check-pages.mjs turns the switch on every page.
// Run: node test/plot-tests.mjs

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { INSTRUMENTS } from '../shared/registry.js';

const element = (tag) => {
  const on = {}, classes = new Set(), e = {
    tag, children: [], attributes: {}, dataset: {}, style: {}, textContent: '', nextElementSibling: null,
    classList: { add: (c) => classes.add(c), contains: (c) => classes.has(c) },
    set className(c) { for (const k of c.split(' ')) classes.add(k); },
    append: (...n) => e.children.push(...n), after: (n) => { e.nextElementSibling = n; },
    setAttribute: (k, v) => { e.attributes[k] = v; }, addEventListener: (k, f) => { (on[k] ??= []).push(f); },
    fire: (k, event = {}) => { for (const f of on[k] ?? []) f(event); },
    getBoundingClientRect: () => ({ x: 0, y: 0, width: e.width, height: e.height }),
  };
  return e;
};
globalThis.document = { documentElement: element('html'), createElement: element };
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '#fff' });
const kept = {};
globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); } };
const { VIEW_LEVELS, viewLevel, setViewLevel, onViews, niceTicks, logTicks, number, roundLength, frame, say, scaleBar, colourKey, textOnAdvanced, viewTools } = await import('../shared/plot.js');

let failures = 0;
function test(name, fn) {
  try { fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not ${b}`);

// a canvas that notes the words and the lines drawn on it, a letter 6 px wide; `turned` words stand on end
function paper(w = 400, h = 200) {
  const canvas = Object.assign(element('canvas'), { width: w, height: h, said: [] }), wrote = [], lines = [], saved = [];
  let m = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, from = null;
  const proto = {
    canvas, save() { saved.push([{ ...m }, this.textAlign]); }, restore() { [m, this.textAlign] = saved.pop(); },
    getTransform: () => ({ ...m }), setTransform: (a, b, c, d, e, f) => { m = { a, b, c, d, e, f }; },
    translate: (x, y) => { m.e += m.a * x + m.c * y; m.f += m.b * x + m.d * y; },
    rotate: (t) => { const c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t)); m = { a: m.a * c + m.c * s, b: m.b * c + m.d * s, c: -m.a * s + m.c * c, d: -m.b * s + m.d * c, e: m.e, f: m.f }; },
    measureText: (t) => ({ width: 6 * String(t).length }),
    fillText(t, x, y) {
      const n = 6 * String(t).length, l = x - { left: 0, center: n / 2, right: n }[this.textAlign ?? 'left'], turned = !!m.b;
      wrote.push(turned ? { t: String(t), turned } : { t: String(t), l: m.a * l + m.e, r: m.a * (l + n) + m.e, y: m.d * y + m.f });
    },
    moveTo: (x, y) => { from = [x + m.e, y + m.f]; }, lineTo: (x, y) => { lines.push([...from, x + m.e, y + m.f]); from = [x + m.e, y + m.f]; },
    strokeText() {}, beginPath() {}, stroke() {}, fill() {}, fillRect() {}, clearRect() {}, setLineDash() {}, arc() {}, roundRect() {},
  };
  const ctx = Object.create(proto);
  return { ctx, canvas, wrote, lines, words: () => wrote.map((q) => q.t) };
}
const at = (level, f) => { setViewLevel(level); try { return f(); } finally { setViewLevel('basic'); } };
const PITCH = { lo: 20, hi: 20000, scale: 'log', name: 'frequency', unit: 'Hz', words: ['low notes', 'high notes'] };
const LEVEL = { lo: -60, hi: 0, name: 'level', unit: 'dB', words: ['quiet', 'loud'] };

console.log('the level');
test('a page opens on Basic, and the choice is kept for the next one', () => {
  assert.equal(viewLevel(), 1); assert.equal(document.documentElement.dataset.views, 'basic');
  let told = 0; onViews(() => told++);
  setViewLevel('advanced');
  assert.equal(viewLevel(), 2); assert.equal(document.documentElement.dataset.views, 'advanced'); assert.equal(kept['forte/view-level'], 'advanced'); assert.equal(told, 1, 'the views are told');
  setViewLevel('basic');
  assert.deepEqual(VIEW_LEVELS, ['minimal', 'basic', 'advanced']);
});

console.log('numbers');
test('the numbers on an axis are 1, 2 or 5 × 10ⁿ apart, inside its ends, and tell each other apart', () => {
  for (const [lo, hi] of [[0, 1], [-60, 0], [3, 3.4], [0, 1e-6], [-5e4, 2e5], [10, -10], [246.9, 247.1]]) for (const n of [2, 5, 9]) {
    const t = niceTicks(lo, hi, n), step = t[1] - t[0], lead = Number((step / 10 ** Math.floor(Math.log10(step) + 1e-9)).toPrecision(3));
    assert.ok(t.length >= 2 && [1, 2, 5, 10].includes(lead), `${lo}…${hi}: a step of ${step}`);
    assert.ok(t[0] >= Math.min(lo, hi) - 1e-9 * step && t.at(-1) <= Math.max(lo, hi) + 1e-6 * step);
    assert.equal(new Set(t.map((v) => number(v, t.digits))).size, t.length, `${lo}…${hi}: ${t.map((v) => number(v, t.digits))}`);
  }
});
test('on a logarithmic axis they are 1, 2 and 5 of each decade, or the decades alone', () => {
  assert.deepEqual([...logTicks(90, 1100, 8)], [100, 200, 500, 1000]);
  assert.deepEqual([...logTicks(1e-7, 1e-2, 5)], [1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2]);
});
test('a number is written as a book would: a true minus, and powers of ten for the very small and large', () => {
  assert.deepEqual([0, -40, 0.05, 1e-6, 2.5e7, -3e-9].map((v) => number(v)), ['0', '−40', '0.05', '10⁻⁶', '2.5×10⁷', '−3×10⁻⁹']);
});

console.log('a frame');
test('Minimal draws no word and no line, and Basic its plain words, without a number', () => {
  const none = paper(); at('minimal', () => frame(none.ctx, 400, 200, { x: PITCH, y: LEVEL }));
  assert.deepEqual([none.words(), none.lines], [[], []]);
  const plain = paper(); frame(plain.ctx, 400, 200, { x: PITCH, y: LEVEL });
  assert.deepEqual(plain.words(), ['low notes', 'high notes →', 'quiet', 'loud →']); assert.equal(plain.lines.length, 0);
});
test('Advanced names each axis with its unit, and says so on the canvas for a check to read', () => {
  const p = paper(); at('advanced', () => frame(p.ctx, 400, 200, { x: PITCH, y: LEVEL }));
  for (const t of ['frequency (Hz)', 'level (dB)', '1k', '10k', '−40']) assert.ok(p.words().includes(t), `no ${t} in ${p.words()}`);
  assert.equal(p.canvas.dataset.axes, 'frequency (Hz) | level (dB)');
});
test('each number stands at its value: under its line on the axis, linear and logarithmic, either way round', () => {
  for (const x of [PITCH, { ...PITCH, lo: 20000, hi: 20 }, { lo: 0, hi: 20, name: 'time', unit: 'ms' }, { lo: 0, hi: 9, scale: 'sqrt', name: 'power', unit: 'W' }]) {
    const p = paper(600, 200), F = at('advanced', () => frame(p.ctx, 600, 200, { x, y: LEVEL }));
    let n = 0;
    for (const q of p.wrote) {
      if (q.turned || !/^[\d.]+k?$/.test(q.t) || Math.abs(q.y - (F.box.b + 14)) > 0.1) continue;
      near((q.l + q.r) / 2, F.X(q.t.endsWith('k') ? 1000 * parseFloat(q.t) : Number(q.t)), 0.6, `${x.name}: ${q.t} at`); n++;
    }
    assert.ok(n >= 3, `${x.name}: only ${n} numbers`);
  }
});
test('its scales run back: unX(X(v)) is v, over the whole picture', () => {
  for (const lv of VIEW_LEVELS) at(lv, () => {
    const F = frame(paper().ctx, 400, 200, { x: PITCH, y: LEVEL, y2: { lo: 0, hi: 2, name: 'gain' }, left: 30, top: 10 });
    for (const f of [20, 440, 20000]) near(F.unX(F.X(f)) / f, 1, 1e-9);
    for (const d of [-60, -7, 0]) near(F.unY(F.Y(d)), d, 1e-9);
    near(F.unY2(F.Y2(1.3)), 1.3, 1e-9);
    near(F.X(20), F.box.l, 1e-9); near(F.Y(0), F.box.t, 1e-9);
  });
});
test('`equal` makes a unit as long both ways', () => {
  const F = frame(paper().ctx, 400, 200, { equal: true, x: { lo: -1, hi: 1, name: 'x' }, y: { lo: -1, hi: 1, name: 'y' } });
  near(F.X(1) - F.X(0), F.Y(0) - F.Y(1), 1e-9); assert.ok(F.X(1) <= F.box.r && F.Y(1) >= F.box.t - 1e-9);
});
test('no word of a frame leaves a small picture, and no two of its numbers touch', () => {
  for (const [w, h] of [[227, 150], [300, 230], [120, 120]]) for (const lv of ['basic', 'advanced']) {
    const p = paper(w, h); at(lv, () => frame(p.ctx, w, h, { x: { ...PITCH, name: 'frequency above the axion’s own' }, y: LEVEL }));
    const flat = p.wrote.filter((q) => !q.turned);
    for (const q of flat) assert.ok(q.l >= -0.5 && q.r <= w + 0.5 && q.y <= h, `${lv} ${w}×${h}: “${q.t}” from ${q.l} to ${q.r}`);
    for (const a of flat) for (const b of flat) if (a !== b && a.y === b.y) assert.ok(a.r <= b.l || b.r <= a.l, `${lv} ${w}×${h}: “${a.t}” on “${b.t}”`);
  }
});

console.log('words on a picture');
test('they are the level’s: none, the plain ones, the physicist’s', () => {
  const words = { basic: 'it rings on', advanced: 'τ = 3.1 s' }, of = (lv) => at(lv, () => { const p = paper(); say(p.ctx, words, 50, 50); return p.words(); });
  assert.deepEqual(VIEW_LEVELS.map(of), [[], ['it rings on'], ['τ = 3.1 s']]);
});
test('a drawing full of symbols shows them on Advanced alone, and what is said shows all the same', () => {
  for (const [lv, want] of [['minimal', []], ['basic', ['plain']], ['advanced', ['c = 1', 'exact']]]) at(lv, () => {
    const p = paper(); textOnAdvanced(p.ctx); p.ctx.fillText('c = 1', 10, 20); say(p.ctx, { basic: 'plain', advanced: 'exact' }, 10, 60);
    assert.deepEqual(p.words(), want);
  });
});
test('they stay in the picture, on two lines when one is too long', () => {
  for (const align of ['left', 'center', 'right']) for (const [x, y] of [[-20, 5], [390, 100], [200, 198], [2, 2]]) {
    const p = paper(); say(p.ctx, { basic: 'to the soundboard' }, x, y, { align });
    const [q] = p.wrote; assert.ok(q.l >= 0 && q.r <= 400 && q.y >= 9 && q.y <= 198, `${align} at ${x}, ${y}: ${JSON.stringify(q)}`);
  }
  const p = paper(200, 200); say(p.ctx, { basic: 'five ions in a line · their motion slowed' }, 8, 190);
  assert.deepEqual(p.words(), ['five ions in a line', 'their motion slowed']); assert.ok(p.wrote[1].y <= 198 && p.wrote[1].y - p.wrote[0].y === 14);
});
test('they stay off each other and off the axes, except the ones that must stay where they are', () => {
  const p = paper(), F = frame(p.ctx, 400, 200, { x: PITCH });
  say(p.ctx, { basic: 'the first' }, 100, 60); say(p.ctx, { basic: 'the second' }, 110, 62); say(p.ctx, { basic: 'on the axis' }, F.box.l, 193); say(p.ctx, { basic: 'fixed' }, 100, 60, { fixed: true });
  const y = Object.fromEntries(p.wrote.map((q) => [q.t, q.y]));
  assert.equal(y['the first'], 60); assert.equal(y['the second'], 75); assert.ok(y['on the axis'] <= 182, `on the axis at ${y['on the axis']}`); assert.equal(y.fixed, 60);
  p.canvas.said = []; say(p.ctx, { basic: 'the next picture' }, 100, 60); assert.equal(p.wrote.at(-1).y, 60, 'a new picture starts empty');
});
test('a scale bar is as long as it says, a round number of units, and shows on Advanced alone', () => {
  for (const [perPx, want] of [[0.013, 70], [2.5e-4, 50], [37, 90]]) for (const vertical of [false, true]) at('advanced', () => {
    const p = paper(); scaleBar(p.ctx, 100, 150, perPx, 'cm', { want, vertical });
    const [, long] = p.lines, px = Math.hypot(long[2] - long[0], long[3] - long[1]), says = roundLength(perPx, want);
    near((px * perPx) / says, 1, 1e-9); assert.ok(px <= want + 1e-9 && px > want / 2.6); assert.equal(p.words()[0], `${number(says)} cm`);
  });
  const p = paper(); scaleBar(p.ctx, 100, 150, 0.1, 'cm'); assert.deepEqual(p.words(), []);
});
test('a colour key says its unit and ends on Advanced, and only its plain words on Basic', () => {
  const key = { at: () => '#fff', lo: -60, hi: 0, name: 'level', unit: 'dB', words: ['quiet', 'loud'] }, of = (lv, k = key) => at(lv, () => { const p = paper(); colourKey(p.ctx, 100, 50, k); return p.words(); });
  assert.deepEqual([of('minimal'), of('basic'), of('advanced')], [[], ['quiet', 'loud'], ['level (dB)', '−60', '0']]);
  assert.deepEqual(of('basic', { ...key, words: null }), []);
});

console.log('a view’s tools');
test('they hold their first choice, change at a press, show which is on, and never move a control', () => {
  const canvas = element('canvas'), seen = [], T = viewTools(canvas, { scale: { label: 'Level', options: { db: 'dB', lin: 'Linear' } }, span: { label: 'Time', options: { a: '2 s', b: '8 s' }, value: 'b' } }, { hold: true, changed: (id, v) => seen.push([id, v]) });
  assert.deepEqual([T.scale, T.span, T.held], ['db', 'b', false]);
  const [scale, , hold] = canvas.nextElementSibling.children, [db, lin] = scale.children[1].children;
  lin.fire('click'); assert.equal(T.scale, 'lin'); assert.deepEqual([db.attributes['aria-pressed'], lin.attributes['aria-pressed']], ['false', 'true']);
  hold.fire('click'); assert.equal(T.held, true);
  assert.deepEqual(seen, [['scale', 'lin'], ['held', true]]); assert.equal(scale.attributes['aria-label'], 'Level');
});
test('the pointer reads the axes’ values on Advanced, with their units', () => {
  const p = paper(); at('advanced', () => {
    const F = frame(p.ctx, 400, 200, { x: { lo: 0, hi: 10, name: 'time', unit: 'ms' }, y: LEVEL }); F.read();
    p.canvas.fire('pointermove', { clientX: F.X(5), clientY: F.Y(-30) }); F.read();
  });
  assert.equal(p.words().at(-1), 'time 5 ms · level −30 dB');
  const n = p.wrote.length, F = frame(p.ctx, 400, 200, { y: LEVEL }), had = p.wrote.length; F.read(); assert.equal(p.wrote.length, had, 'nothing on Basic'); assert.ok(had > n);
});

// Every instrument's own views. Basic is for someone who has never read an axis: no symbol, unit or formula.
console.log('the instruments’ views');
const root = new URL('../', import.meta.url), SYMBOL = /[=±×°µμΩαβγδεζηθκλνξπρστφχψω∝√∑₀-₉⁰¹²³⁴-⁹⁻]|\b(k?Hz|dB|ms|[mckµn]m|[kMGT]?eV|m?V|Pa|kg)\b/;
for (const i of INSTRUMENTS.filter((q) => q.ready)) test(`${i.name}: plain words on Basic`, () => {
  const html = readFileSync(new URL(`${i.id}/index.html`, root), 'utf8'), said = [];
  for (const [, t] of html.matchAll(/class="plain-line"[^>]*>(.*?)<\/span>/g)) { assert.ok(!/\d/.test(t), `“${t}” has a number`); said.push(t); }
  for (const [, t] of html.matchAll(/class="legend plain"[^>]*>(.*?)<\/div>/gs)) said.push(t.replace(/<[^>]*>/g, ' '));
  for (const f of readdirSync(new URL(`${i.id}/src/`, root)).filter((q) => q.endsWith('.js') && !/tour|wasm/.test(q))) {
    const s = readFileSync(new URL(`${i.id}/src/${f}`, root), 'utf8').replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '…'); // (a value written into the words)
    for (const [, , t] of s.matchAll(/\bbasic: (?:[^,'`{}]*\? )?(['`])(.*?)\1/g)) said.push(t);
    for (const [, list] of s.matchAll(/\bwords: \[([^\]]*)\]/g)) said.push(...[...list.matchAll(/'([^']*)'/g)].map((q) => q[1]));
  }
  assert.ok(said.length >= 3, 'the views say too little');
  for (const t of said) assert.ok(!SYMBOL.test(t), `“${t}”`);
});

if (failures) { console.log(`\n${failures} failed`); process.exit(1); }
console.log('\nall plot tests passed');
