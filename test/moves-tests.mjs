// What a controller's faders and the five dimensions of a held key move (shared/moves.js): the choices and
// what they come to, what the engine is sent, the marks on the sliders, and what each instrument's `shows`
// says of its own press, against its engine.
// Run: node test/moves-tests.mjs

import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { createMoves, moveAll, sliderAt, sliderValue, farEnd, SLOTS, DIMENSIONS, GLIDE_REACH } from '../shared/moves.js';
import { FADERS, ccValue, controlled, controllersOf, pageMpe, setMpeMode } from '../shared/midi.js';
import { EXPRESSION_IDS, responds, slideOf } from '../shared/expression.js';
import { player, defaultsOf, loadInstrument, paramsOf } from '../tools/headless.mjs';

let failures = 0;
async function test(name, fn) {
  try { await fn(); console.log('  ok  ', name); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); }
}
const near = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} against ${b}`);

// a page's storage and clock, as far as the moves use them
const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const slugs = readdirSync(new URL('../', import.meta.url)).filter((d) => existsSync(new URL(`../${d}/src/${d}-instrument.js`, import.meta.url)));
const instruments = await Promise.all(slugs.map(loadInstrument));
const I2 = instruments.find((I) => I.id === '2dcft'), organ = instruments.find((I) => I.id === 'organ');
function page(I, values = {}, o = {}) {
  const P = { ...defaultsOf(I), ...values }, sent = [];
  const m = createMoves({ I, P: () => (I.console ? { ...P, ...I.console.get(P) } : P), set: (id, v) => { P[id] = v; }, changed: () => sent.push(m.apply(P)), ...o });
  return { m, P, sent };
}

console.log('moves');

await test('a slider’s place and its value undo each other, on a linear and a log slider, on its step', () => {
  const lin = { min: -1, max: 3, step: 0.5 }, log = { min: 10, max: 1000, log: true };
  assert.equal(sliderAt(lin, 1), 0.5); near(sliderAt(log, 100), 0.5, 1e-12, 'log');
  assert.equal(sliderValue(lin, 0.52), 1); near(sliderValue(log, 0.25), 10 * 100 ** 0.25, 1e-9, 'log');
  assert.equal(farEnd(lin, 2), -1); assert.equal(farEnd(lin, 0), 3); assert.equal(farEnd(lin, 1), 3);
});

await test('a control goes from where it stands to its end by the amount, the other way for a negative one, and several add up', () => {
  const p = { id: 'a', min: 0, max: 10 }, q = { id: 'b', min: 1, max: 100, log: true };
  assert.deepEqual(moveAll([[p, 4, 10, 0.5]]), { a: 7 });
  near(moveAll([[p, 4, 10, -0.5]]).a, 1, 1e-9, 'the other way');
  assert.deepEqual(moveAll([[p, 4, 10, -1]]), { a: 0 }, 'no further than the slider goes');
  assert.deepEqual(moveAll([[p, 4, 2, 1]]), { a: 2 }, 'an end below it');
  near(moveAll([[q, 10, 100, 0.5]]).b, 10 ** 1.5, 1e-9, 'log');
  assert.deepEqual(moveAll([[p, 4, 10, 0.5], [p, 4, 2, 0.5]]), { a: 6 });
  assert.deepEqual(moveAll([[p, 4, 10, 0]]), {}, 'at rest nothing moves');
});

await test('where the slider has no room the other way, down takes it as up does, or with One-way slide on Up only stays', () => {
  const p = { id: 'a', min: 0, max: 10 };
  assert.deepEqual(moveAll([[p, 0, 10, -0.5]]), { a: 5 });
  assert.deepEqual(moveAll([[p, 0, 10, -0.5]], 'up'), { a: 0 });
  assert.deepEqual(moveAll([[p, 10, 0, -0.5]]), { a: 5 }, 'at its other end');
});

await test('every instrument: the ten slots start as its descriptor has them, their lists hold what they show, and nothing is stored', () => {
  kept.clear();
  for (const I of instruments) {
    const { m, P } = page(I);
    assert.deepEqual(m.map, controllersOf(I), I.id);
    assert.equal(m.apply(P), P, `${I.id}: what the engine is sent, as it is`);
    for (const s of SLOTS) {
      const all = m.options(s.id).flatMap(([, os]) => os.map(([v]) => v)), at = m.value(s.id);
      assert.ok(all.includes(at), `${I.id}: ${s.id} shows ${at}`);
      assert.equal(new Set(all).size, all.length, `${I.id}: ${s.id} lists each once`);
      assert.ok(!all.some((v) => EXPRESSION_IDS.includes(v) || I.pageOnly?.includes(v)), `${I.id}: ${s.id} leaves the switches and the page’s own out`);
      assert.ok(all.includes(''), `${I.id}: ${s.id} can move nothing`);
      if (s.dim) assert.ok(m.says(s.id).length > 3, `${I.id}: ${s.id} says what it does`);
      if (s.dim) for (const v of all) if (v && !v.startsWith('own')) { const p = m.byId.get(v); assert.ok(!p.type && p.max > p.min, `${I.id}: ${s.id} moves the slider ${v}`); }
    }
  }
  assert.equal(kept.size, 0);
});

await test('every control a slot lists can be chosen for it, and then moves from where it stands, within its range', () => {
  for (const I of instruments) {
    kept.clear();
    const { m, P } = page(I);
    for (const v of m.options('press').flatMap(([, os]) => os.map(([x]) => x))) {
      if (!v || v.startsWith('own')) continue;
      m.choose('press', v);
      assert.deepEqual(m.live(), {}, `${I.id}: ${v} at rest`);
      m.press(null, 1);
      const p = m.byId.get(v), to = m.live()[v];
      near(sliderAt(p, to), sliderAt(p, m.reach('press')), 0.02 + (p.step ? p.step / (p.max - p.min) : 0), `${I.id}: a full press takes ${v} to its end`);
      const Q = m.apply(P), now = I.console ? { ...Q, ...I.console.get(Q) } : Q;
      near(now[v], to, 1e-9 + Math.abs(to) * 1e-9, `${I.id}: ${v} is what the engine is sent`);
      m.panic();
    }
    m.reset();
  }
});

await test('2d CFTs: Slide’s own choices are its rings’ (Rotation, Flux, Mass, as the theory has them), and choosing one sets what the engine slides', () => {
  kept.clear();
  const { m, P } = page(I2);
  assert.deepEqual(m.options('slide')[0][1].map(([v]) => v), ['own:spin', 'own:flux', '']);
  assert.equal(m.value('slide'), 'own:spin');
  m.choose('slide', 'own:flux');
  assert.equal(P.slideTo, 'flux'); assert.equal(m.value('slide'), 'own:flux'); assert.equal(kept.size, 0);
  m.choose('slide', ''); assert.equal(P.slideOn, false); assert.equal(m.value('slide'), '');
  m.choose('slide', 'own:spin'); assert.equal(P.slideOn, true); assert.equal(P.slideTo, 'spin');
  assert.ok(!SLOTS.some((s) => m.options(s.id).some(([, os]) => os.some(([v]) => v === 'slideTo'))), 'the dropdown it stands for isn’t listed itself');
});

await test('the choices are kept in the browser, and come back; a stored one that is no control here is left out', () => {
  kept.clear();
  let { m } = page(I2);
  m.choose('fader1', 'damper'); m.choose('padY', ''); m.choose('slide', 'radius'); m.setReach('slide', 4);
  m = page(I2).m;
  assert.equal(m.map[107], 'damper'); assert.ok(!(114 in m.map)); assert.equal(m.now('slide'), 'radius'); assert.equal(m.reach('slide'), 4); assert.ok(m.any());
  m.choose('fader1', I2.faders[0]); assert.ok(!('fader1' in m.chosen), 'its own again: nothing to keep');
  m.reset(); assert.equal(kept.size, 0); assert.deepEqual(m.map, controllersOf(I2));
  kept.set('forte/2dcft/moves/v1', JSON.stringify({ fader1: 'gone', slide: { param: 'theory', to: 1 }, press: { param: 'cooling', to: 1e9 }, nothing: 'x' }));
  m = page(I2).m;
  assert.deepEqual(m.chosen, { press: { param: 'cooling', to: m.byId.get('cooling').max } });
  kept.set('forte/2dcft/moves/v1', '{'); assert.deepEqual(page(I2).m.chosen, {});
});

await test('through a Seaboard’s own messages: a chosen Slide moves its control and sends no slide, Press the hardest finger, the newest finger leading', () => {
  kept.clear();
  setMpeMode('on'); kept.clear();
  const { m, P } = page(I2), out = [];
  const notes = pageMpe({ post: (x) => out.push(x), params: () => P, slide: slideOf(I2), groups: I2.groups, moves: m });
  const on = (ch, key, vel) => { notes.midi([0xb0 | ch, 74, 64]); const r = notes.midi([0x90 | ch, key, vel]); m.strike(key, vel / 127); return r; };
  const off = (ch, key) => { notes.midi([0x80 | ch, key, 64]); m.lift(key, 0.5); };
  notes.midi([0xb0, 101, 0]); notes.midi([0xb0, 100, 6]); notes.midi([0xb0, 6, 15]);
  m.choose('slide', 'radius'); m.choose('press', 'flux'); out.length = 0;
  on(1, 57, 90); on(2, 61, 90);
  notes.midi([0xb1, 74, 127]); assert.deepEqual(m.live(), {}, 'the older finger’s slide waits');
  notes.midi([0xb2, 74, 127]); near(m.live().radius, 8, 1e-9, 'the newest finger at the key’s top');
  notes.midi([0xb2, 74, 0]);
  near(sliderAt(m.byId.get('radius'), m.live().radius), 0, 1e-9, 'and at its bottom, as far the other way as there is room');
  notes.midi([0xd1, 127]); notes.midi([0xd2, 20]); near(m.live().flux, 1, 1e-9, 'the hardest press');
  assert.deepEqual(out.filter((x) => x.type !== 'noteBend'), [], 'the engine isn’t sent the slide or the press');
  off(2, 61); near(m.live().radius, 8, 1e-9, 'the finger left leads again');
  off(1, 57); near(m.live().radius, 8, 1e-9, 'and its slide stays when it leaves'); assert.ok(!('flux' in m.live()), 'its press doesn’t');
  m.rest('cooling'); assert.ok('radius' in m.live()); m.rest('radius'); assert.deepEqual(m.live(), {}, 'until its slider is moved by hand');
  m.choose('slide', 'own:spin'); m.choose('press', 'own'); out.length = 0;
  on(1, 57, 90); notes.midi([0xb1, 74, 127]); notes.midi([0xd1, 127]);
  assert.deepEqual(out.filter((x) => x.type !== 'noteBend').map((x) => [x.type, x.key, x.value]), [['slide', 57, 0.6], ['pressure', 57, 1]], 'each note’s own again');
});

await test('Glide takes its control all the way by six semitones; Strike and Lift stay until the next', () => {
  kept.clear();
  const { m } = page(I2);
  m.choose('glide', 'rotation'); m.choose('strike', 'cooling'); m.choose('lift', 'damper');
  m.strike(60, 1); m.glide(60, GLIDE_REACH / 2); near(m.live().rotation, 0.5, 1e-9, 'half way'); m.glide(60, -2 * GLIDE_REACH); near(m.live().rotation, -1, 1e-9, 'no further than its end');
  const c = m.byId.get('cooling'); near(m.live().cooling, m.reach('strike'), 1e-9, 'the hardest strike');
  m.lift(60, 1); near(m.live().damper, m.reach('lift'), 1e-9, 'the fastest lift');
  m.strike(62, 0.5); assert.ok(m.live().cooling < c.max && !('rotation' in m.live()) && 'damper' in m.live());
  assert.deepEqual(DIMENSIONS.map(([d]) => m.takes(d)), [false, true, false, false, false], 'a control on Strike or Lift is as well as what the note does itself');
});

await test('the engine is sent a moved value at most every 8 ms, the last of them always, and at once before a note', async () => {
  kept.clear();
  const { m, sent } = page(I2);
  m.choose('press', 'flux'); await new Promise((r) => setTimeout(r, 30)); sent.length = 0;
  const t0 = performance.now(); let n = 0;
  while (performance.now() - t0 < 60) { m.press(null, (n++ % 100) / 100); await new Promise((r) => setTimeout(r, 0)); }
  m.press(null, 1); await new Promise((r) => setTimeout(r, 30));
  assert.ok(sent.length <= (performance.now() - t0) / 8 + 2 && sent.length >= 3, `${sent.length} sent of ${n}`);
  assert.equal(sent.at(-1).flux, 1);
  m.press(null, 0.5); m.press(null, 0.25); m.flush(); assert.equal(sent.at(-1).flux, 0.25);
});

await test('the organ’s drawbars, which its page keeps its own way, are a fader’s and a press’s too', () => {
  kept.clear();
  const { m, P } = page(organ), bar = organ.console.groups.flatMap((g) => g.params).find((p) => !p.type && !p.stops);
  m.choose('press', bar.id); m.press(60, 1);
  const Q = m.apply(P); assert.equal(organ.console.get(Q)[bar.id], m.reach('press')); assert.notDeepEqual(Q, P);
  assert.deepEqual(P, defaultsOf(organ), 'its own settings stay');
});

await test('the marks: each finger’s own slide where it has its control, the control chosen for a dimension where it is, the slider’s own place unmarked', () => {
  kept.clear();
  const { m, P } = page(I2, { rotation: 0.1 });
  m.strike(57, 0.7); m.strike(61, 0.7); assert.equal(m.marks().size, 0);
  m.slide(57, 0.5, 0.3); m.slide(61, -0.5, -0.3);
  const at = m.marks().get('rotation');
  near(at.at[0], 0.7, 1e-9, 'on top of the Rotation'); near(at.at[1], 0.4, 1e-9, 'and the other way'); near(at.value, -0.2, 1e-9, 'the newest’s value');
  P.slideTo = 'flux'; near(m.marks().get('flux').value, 0, 1e-9, 'a flux: no lower than its slider'); near(m.marks().get('flux').at[0], 0.25, 1e-9, 'a flux: up to half a quantum');
  P.slideOn = false; assert.equal(m.marks().size, 0, 'with Slide off'); P.slideOn = true;
  m.choose('slide', 'radius'); const r = m.marks(); assert.deepEqual([...r.keys()], ['radius']); near(r.get('radius').value, m.live().radius, 0, 'where it is');
  m.lift(57); m.lift(61); m.panic(); assert.equal(m.marks().size, 0);
});

await test('a fader on a dropdown goes through the options the settings leave it, and on a stopped slider through its stops', () => {
  const p = { id: 'a', type: 'select', options: [['x', 'X'], ['y', 'Y'], ['z', 'Z']], offers: (v, P) => v !== P.no }, s = { id: 'b', min: 0, max: 9, stops: (P) => P.stops };
  assert.deepEqual([0, 64, 127].map((v) => ccValue(p, v, { no: 'y' })), ['x', 'z', 'z']);
  assert.deepEqual([0, 64, 127].map((v) => ccValue(p, v)), ['x', 'y', 'z']);
  assert.deepEqual([0, 64, 127].map((v) => ccValue(s, v, { stops: [1, 4, 9] })), [1, 4, 9]);
  assert.deepEqual(controlled({ 107: 'a' }, [p], { no: 'x' }, 107, 0, {}), ['a', 'y']);
  assert.equal(SLOTS.filter((x) => x.cc).map((x) => x.cc).join(), FADERS.map(([cc]) => cc).join());
});

await test('in a plugin’s window: a choice goes to the plugin and nowhere else, what the plugin says is followed, and its slots are these (native/plugin/moves.h)', () => {
  kept.clear();
  const P = { ...defaultsOf(I2), rotation: 0.1 }, told = [];
  const m = createMoves({ I: I2, P: () => P, store: '', chose: (id) => told.push([id, structuredClone(m.chosen[id])]), mode: () => 'off', oneWay: () => 'up' });
  m.choose('fader1', ''); m.choose('slide', 'radius'); m.setReach('slide', 4); m.reset();
  assert.deepEqual(told.map(([id]) => id), ['fader1', 'slide', 'slide', 'fader1', 'slide']);
  assert.equal(told[0][1], ''); assert.equal(told[2][1].to, 4); assert.equal(told[4][1], undefined);
  assert.equal(kept.size, 0, 'nothing in the browser');
  assert.match(m.says('glide'), /MPE is off/);
  m.follow({ choices: { slide: { param: 'radius', to: 8 }, fader2: 'cooling' } });
  assert.equal(m.now('slide'), 'radius'); assert.equal(m.now('fader2'), 'cooling'); assert.equal(m.map[109], 'cooling');
  m.follow({ touch: { f: [[0, 0.2, 0, 0.12], [0, 1, 0.5, 0.6]], a: [0.7, 0, 1, 0.5, 0], ch: 0 } });
  near(m.marks().get('radius').value, 8, 1e-9, 'the slider at its end'); assert.equal(m.marks().get('rotation'), undefined, 'its own slide isn’t played');
  m.follow({ choices: {} }); assert.equal(m.marks().get('rotation').at.length, 2, 'its own again: one a finger');
  m.follow({ touch: null }); assert.equal(m.marks().size, 0);
  const h = readFileSync(new URL('../native/plugin/moves.h', import.meta.url), 'utf8'), list = (name) => h.match(new RegExp(`${name}\\[[^\\]]*\\] = \\{([^}]*)\\}`))[1].split(',').map((x) => x.trim().replace(/"/g, ''));
  assert.deepEqual(list('kIds'), SLOTS.map((x) => x.id));
  assert.deepEqual(list('kCc').map(Number), FADERS.map(([cc]) => cc));
  assert.equal(+h.match(/kGlideReach = ([\d.]+)/)[1], GLIDE_REACH);
});

// What a press comes to on a control (`shows`): a held note pressed sounds as one played with the control
// there. The energy from 0.6 s on, at a press of 0.4 (a full one takes some past their range, or a pipe into
// its octave, by another road), within 1 dB, 2 for those whose sound is random.
const RANDOM = ['showers', 'whistlers', 'bubbles', 'project8', 'windharp'];
const shown = instruments.filter((I) => I.shows);
await test(`what \`shows\` says a press comes to is what the engine plays: ${shown.filter((I) => I.shows.press).map((I) => I.id).join(', ')}`, async () => {
  const fs = 24000, END = 2.5, x = 0.4, wrong = [];
  const energy = ([L, R]) => { let s = 0; for (let i = Math.round(0.6 * fs); i < END * fs; i++) s += L[i] * L[i] + R[i] * R[i]; return s; };
  for (const I of shown) {
    const s = I.shows.press;
    if (!s) continue;
    const at = typeof s === 'function' ? s : s.at, [lo, hi] = I.compass?.keys ?? I.range ?? [36, 96];
    let key = 60; while (key < lo) key += 12; while (key > hi) key -= 12;
    const base = { ...defaultsOf(I), ...(I.id === 'saw' ? { excite: 'bow' } : {}) }, values = at(x, base);
    for (const [id, v] of Object.entries(values)) { const p = paramsOf(I).find((q) => q.id === id); assert.ok(p && !p.type, `${I.id}: ${id} is a slider`); assert.ok(v > base[id], `${I.id}: a press moves ${id}`); }
    assert.deepEqual(at(0, base), Object.fromEntries(Object.keys(values).map((k) => [k, base[k]])), `${I.id}: none leaves it`);
    const play = async (P, ev = []) => energy((await player(I.id, fs, P)).render(END, [[0, 'on', key, 0.7], ...ev]));
    const pressed = await play(base, [[0.01, 'pressure', x, key]]), set = await play({ ...base, ...values });
    const dB = 10 * Math.log10(pressed / set);
    if (!(Math.abs(dB) < (RANDOM.includes(I.id) ? 2 : 1))) wrong.push(`${I.id}: ${dB.toFixed(2)} dB`);
  }
  assert.deepEqual(wrong, []);
});

await test('and what it says of a glide is a slider in its range, the control’s own at none', () => {
  for (const I of shown.filter((J) => J.shows.glide)) {
    const P = defaultsOf(I);
    for (const [id, v] of Object.entries(I.shows.glide(0, P))) near(v, P[id], 1e-12, `${I.id}: ${id}`);
    const up = I.shows.glide(1, P); assert.ok(Object.entries(up).every(([id, v]) => v > P[id]), I.id);
  }
  for (const I of shown.filter((J) => J.shows.press)) assert.ok(responds(I, 'pressOn'), I.id);
});

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
