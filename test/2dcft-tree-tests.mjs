// The 2d CFTs' settings are a tree (2dcft/src/2dcft-params.js, native/instruments/2dcft/2dcft-tree.h): the menus choose
// the configuration, and the sliders move within it.
// Run: node test/2dcft-tree-tests.mjs
//
// So in every configuration the menus make: no slider, at any value, shows or hides another setting or changes what a menu
// offers; the engine reads the settings as the page does; a setting that is hidden does nothing to the sound; and no
// slider makes the sound jump. The last is a search: each slider is stepped through its travel, and wherever the sound of
// two steps differs the step is halved, and halved again, until the two are alike or a jump is left.

import assert from 'node:assert/strict';
import { INSTRUMENT, DEFAULTS } from '../2dcft/src/2dcft-instrument.js';
import * as C from '../2dcft/src/2dcft-params.js';
import { wasmModel, SECTORS } from '../2dcft/src/2dcft-wasm.js';
import { loadEngine } from '../tools/engine.mjs';

const Engine = await loadEngine(INSTRUMENT), M = await wasmModel(), FS = 48000, BL = 128;
let failures = 0;
function test(name, fn) { const t0 = performance.now(); try { fn(); console.log('  ok  ', name, `(${((performance.now() - t0) / 1000).toFixed(1)} s)`); } catch (e) { failures++; console.log('  FAIL', name, '\n       ', e.message); } }

// each theory's primaries, as the page gives them to the controls (2dcft-main.js)
const listed = new Map();
C.primaryList.of = (t, R) => { const k = `${t} ${R}`; if (!listed.has(k)) listed.set(k, R ? M.pointPrimaries(t, R) : M.primaries(t)); return listed.get(k); };

// The controls of the ring (the page's own and the shared ones aside), menus and sliders
const params = C.GROUPS.flatMap((g) => g.params).filter((p) => !C.PAGE_ONLY.includes(p.id) && !/^(venue|room|volume|pitch|temperament|tuning|cents)/.test(p.id));
const isMenu = (p) => p.type === 'select' && !p.slider;
const menus = params.filter(isMenu), sliders = params.filter((p) => !isMenu(p));
const shown = (p, P) => !p.showIf || p.showIf(P);
// what a menu offers (Probe its A primary too, where it lists it with the lightest operator, as one entry: Named primary)
const offered = (p, v, P) => !p.offers || p.offers(p.id === 'probe' && v === 'primary' ? 'lightest' : v, P);
// Every configuration the menus make from the settings `base`: down the list, each menu that shows takes each choice it
// offers; `only`: a menu's choices to those given
function* configurations(base, only = {}, P = { ...DEFAULTS, ...base }, i = 0) {
  while (i < menus.length && !shown(menus[i], P)) i++;
  if (i === menus.length) { yield P; return; }
  const p = menus[i];
  for (const [v] of p.options) if ((!only[p.id] || only[p.id].includes(v)) && offered(p, v, P)) yield* configurations(base, only, { ...P, [p.id]: v }, i + 1);
}
const LOCKS = { lock: ['off', 'n24'] };
// what tells a configuration in words: its menus off their defaults, where they show
const named = (P) => JSON.stringify(Object.fromEntries(menus.filter((p) => shown(p, P) && P[p.id] !== DEFAULTS[p.id]).map((p) => [p.id, P[p.id]])));
// numbers at random, the same each run
let state = 1;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const anywhere = (p) => {
  if (p.type === 'select') return p.options[Math.floor(random() * p.options.length)][0];
  const v = p.min + (p.max - p.min) * random();
  return p.step ? Math.min(p.max, Math.max(p.min, Math.round(v / p.step) * p.step)) : v;
};

console.log('the tree of settings');
test('menus choose, sliders move: in every configuration of the menus, no slider at any value shows or hides a setting, or changes what a menu offers or shows', () => {
  const signature = (P) => params.map((p) => (!shown(p, P) ? '-' : isMenu(p) ? `${p.shows ? p.shows(P) : P[p.id]}:${p.options.filter(([v]) => !p.offers || p.offers(v, P)).map(([v]) => v)}` : '+')).join(' ');
  // a slider's values: every step of one with a few, else its ends, its middle, about 0, and the radii where theories meet
  const values = (p) => {
    if (p.type === 'select') return p.options.map(([v]) => v);
    if (p.step >= 1 && p.max - p.min < 60) return Array.from({ length: Math.round(p.max - p.min) + 1 }, (_, i) => p.min + i);
    return [p.min, 0.77 * p.min + 0.23 * p.max, (p.min + p.max) / 2, 0.23 * p.min + 0.77 * p.max, p.max, ...(p.min < 0 ? [-0.02, 0, 0.02] : []), ...(p.id === 'radius' ? [1, Math.SQRT2, Math.sqrt(3), 2, 2.01] : [])];
  };
  // (Ring sizes with the pickups as they are, and the pickups' own menus once)
  const reads = ['read', 'ear'], rest = Object.fromEntries(reads.map((id) => [id, [DEFAULTS[id]]]));
  let moves = 0, n = 0;
  const all = function* () {
    yield* configurations({}, { ...LOCKS, ...rest });
    yield* configurations({}, { lock: ['off'], mode: ['rings'], theory: ['circle', 'orbifold', 'minimal', 'fermions', 'generic'], shape: ['ring'], channel: ['direct'], slideTo: ['spin'], probe: ['energy', 'lightest'], series: ['A'], read: ['o', 'd'] });
  };
  for (const P of all()) {
    n++;
    const before = signature(P);
    for (const p of sliders) if (shown(p, P)) for (const v of values(p)) {
      moves++;
      const Q = { ...P, [p.id]: v };
      if (signature(Q) === before) continue;
      const changed = params.filter((q) => shown(q, P) !== shown(q, Q)).map((q) => q.id);
      assert.fail(`${named(P)}: ${p.id} at ${v} ${changed.length ? `shows or hides ${changed.join(', ')}` : 'changes a menu'}`);
    }
  }
  assert.ok(n > 400 && moves > 20000, `${n} configurations, ${moves} moves`);
  console.log(`       (${moves} moves in ${n} configurations)`);
});

// Minimal and Basic (shared/layout.js) show some of the settings. Jesse, 2026-12-27: Named theory, which lists the names in
// the Family, was on Minimal without it
test('Minimal and Basic: in every configuration of the menus a setting is on show only with the menus its list or its range goes by, after them; Minimal has the menu and the numbers that pick the theory, in a row at most, and Basic two rows at most', () => {
  const all = new Map(C.GROUPS.flatMap((g) => g.params.map((p) => [p.id, p]))), { main, basic } = INSTRUMENT;
  // what a control can be set to: what a menu lists, the stops of a slider
  const reach = (p, P) => JSON.stringify(p.type === 'select' ? p.options.map(([v]) => v).filter((v) => !p.offers || p.offers(v, P)) : typeof p.stops === 'function' ? p.stops(P) : null);
  const on = (ids, P) => ids.filter((id) => { const p = all.get(id); return shown(p, P) && (!p.mainIf || p.mainIf(P)); });
  const fewest = { shape: ['ring'], channel: ['direct'], slideTo: ['spin'], read: ['o'], ear: ['same'], lock: ['off'] };
  const most = { main: 0, basic: 0 }, seen = new Set();
  for (const P of configurations({}, { ...LOCKS, read: ['o'], ear: ['same'], slideTo: ['spin'] })) {
    for (const [level, ids] of [['main', main], ['basic', basic]]) most[level] = Math.max(most[level], 1 + on(ids, P).length); // (and the volume)
    assert.ok(1 + on(main, P).length <= 6, `${named(P)}: ${on(main, P)} is more than Minimal's row`);
    assert.ok(1 + on(basic, P).length <= 12, `${named(P)}: ${on(basic, P)} is more than Basic's two rows`);
    seen.add(P.theory);
    for (const id of ['isolated', 'fermion', 'series', 'm', 'k', 'p', 'ck', 'cl', 'radius', 'gauge', 'charge']) if (shown(all.get(id), P)) assert.ok(on(main, P).includes(id) && on(basic, P).includes(id), `${named(P)}: ${id} picks the theory`);
  }
  for (const P of configurations({}, fewest)) for (const menu of menus) {
    if (!shown(menu, P)) continue;
    for (const [v] of menu.options) {
      if (v === P[menu.id] || !offered(menu, v, P)) continue;
      const Q = { ...P, [menu.id]: v };
      for (const [level, ids] of [['Minimal', main], ['Basic', basic]]) {
        const at = ids.indexOf(menu.id), now = on(ids, P), then = on(ids, Q);
        for (const [k, id] of ids.entries()) {
          if (id === menu.id) continue;
          const p = all.get(id), stays = now.includes(id) && then.includes(id);
          if (stays && reach(p, P) !== reach(p, Q)) assert.ok(at >= 0 && at < k, `${level}: ${id} goes by ${menu.id}, which is ${at < 0 ? 'not there' : 'after it'}: ${named(P)}, then ${v}`);
          else if (at >= 0 && now.includes(id) !== then.includes(id)) assert.ok(at < k, `${level}: ${menu.id}, after ${id}, shows or hides it: ${named(P)}, then ${v}`);
        }
      }
    }
  }
  assert.equal(seen.size, C.FAMILIES.length, 'every family');
  console.log(`       (with the volume, up to ${most.main} on Minimal and ${most.basic} on Basic)`);
});

test('the engine reads the settings as the page does, whatever the hidden ones are left at: the theory and its radius, what a strike does and its operator, its boundary states, the mass, flux, gauge and channel, what a slide moves, what the pickups hear and how warm the ring is', () => {
  let n = 0;
  for (let round = 0; round < 3; round++) {
    const base = round ? Object.fromEntries(params.map((p) => [p.id, anywhere(p)])) : {};
    for (const P of configurations(base, { ...LOCKS, read: ['o'] })) {
      n++;
      const id = C.theoryId(P), R = C.radiusOf(P), t = M.tree(P, R), what = () => `${named(P)} ${JSON.stringify(Object.fromEntries(sliders.filter((p) => shown(p, P)).map((p) => [p.id, P[p.id]])))}`;
      const same = (name, page, engine) => assert.ok(typeof page === 'number' ? Math.abs(page - engine) < 1e-9 : JSON.stringify(page) === JSON.stringify(engine), `${name}: the page ${JSON.stringify(page)}, the engine ${JSON.stringify(engine)}: ${what()}`);
      for (const [name, page, engine] of [['theory', id, t.theory], ['radius', C.member(P).R ?? 0, t.fixedR], ['branch', C.branchOf(P), t.branch], ['strip', C.opened(P), t.open], ['S-dual', C.dualOn(P), t.dual], ['off criticality', C.massOn(P), t.massive], ['gauged', C.gaugeOn(P), t.gauged],
        ['slide', C.slideTarget(P), t.slides], ['mass', C.massNow(P), t.mass], ['flux', C.fluxOn(P) ? P.flux : 0, t.flux], ['gauge', C.gaugeOn(P) ? P.gauge : 0, t.gauge], ['lock', C.lockOf(P), t.lock]]) same(name, page, engine);
      if (C.keyed(P)) continue; // (each key's operator is its own)
      const s = C.strikeOf(P);
      same('probe', s.probe, t.probe);
      same('the pickups’ operator', C.pickupsOf(P).earL, t.probe === 'energy' ? t.ear : 'same');
      if (s.probe === 'primary') {
        const f = M.primary(id, R, s.primary), g = M.primary(id, R, t.primary);
        same('h', f.h, g.h); same('h̄', f.hb, g.hb);
        same('sector', typeof s.primary.sector === 'string' ? SECTORS.indexOf(s.primary.sector) : s.primary.sector, t.primary.sector);
        same('warmth', C.warmth(P, s, f), t.warmth);
      }
      // (a brane's place as the engine keeps it, to 1/1024 of the segment; one stuck at a fixed point exactly there)
      const ends = (name, page, engine) => { same(name, [!!page.neumann, page.at <= 0 || page.at >= 1], [engine.neumann, engine.at <= 0 || engine.at >= 1]); assert.ok(Math.abs(page.at - engine.at) <= 1 / 1024, `${name}: at ${page.at}, ${engine.at}: ${what()}`); };
      if (s.probe === 'quench') { const k = C.keptQuench(P); if (/^[ADE]/.test(id)) same('|B⟩', [k.r, k.s], [t.bound.r, t.bound.s]); else ends('|B⟩', { at: 0, ...k }, t.bound); }
      if (C.opened(P)) { const e = C.stripEnds(P), k = M.stripKept(id, e.a, e.b); for (const end of ['a', 'b']) { ends(`End ${end}`, k[end], t[end]); same(`End ${end}`, [k[end].r, k[end].s], [t[end].r, t[end].s]); } }
    }
  }
  assert.ok(n > 1200, `${n} configurations`);
});

console.log('its sound');
const L = new Float32Array(BL), R = new Float32Array(BL);
// a few configurations of every kind, for what plays the sound: the menus that only pick another of the same kind at one
const KINDS = { lock: ['off'], slideTo: ['spin'], isolated: ['octahedral'], series: ['A'], read: ['o'], ear: ['same'],
  theory: ['circle', 'orbifold', 'minimal', 'isolated', 'gauged', 'fermions', 'parafermions', 'generic'] };
test('a hidden setting does nothing: every setting that does not show, moved anywhere, leaves a chord’s sound the same, bit for bit', () => {
  const sound = (P) => {
    const e = new Engine(FS), out = [];
    try { e.setParams(P); e.noteOn(57, 0.8); e.noteOn(64, 0.5); for (let b = 0; b < 12; b++) { if (b === 6) e.setParams({ ...P, energy: P.energy }); e.process(L, R, BL); out.push(...L, ...R); } } finally { e.destroy?.(); }
    return out;
  };
  let n = 0;
  for (const P of configurations({}, KINDS)) {
    const hidden = params.filter((p) => !shown(p, P)), plain = sound(P);
    if (!hidden.length) continue;
    const moved = (ids) => { const Q = { ...P }; for (const p of ids) Q[p.id] = anywhere(p); return Q; };
    const Q = moved(hidden), other = sound(Q);
    n++;
    if (other.every((v, i) => v === plain[i])) continue;
    const one = hidden.filter((p) => !sound({ ...P, [p.id]: Q[p.id] }).every((v, i) => v === plain[i])).map((p) => `${p.id} = ${Q[p.id]}`);
    assert.fail(`${named(P)}: ${one.join(', ') || 'together'}`);
  }
  assert.ok(n > 150, `${n} configurations`);
});

test('no slider makes the sound jump: in every kind of configuration, each slider’s whole travel, halved wherever the sound of a strike changes until a step of a millionth of it changes nothing over 3 % of its energy', () => {
  // The sound of a strike as it is struck: the power of its lines at each pickup, by pitch, each spread over a couple of
  // semitones (a line that glides is not one that jumps) and counted less from 14 kHz up, to nothing at 20
  const e = new Engine(FS);
  const heard = (P) => {
    e.allNotesOff(); e.setParams(P); e.noteOn(57, 0.8); e.process(L, R, BL);
    const q = new Float64Array(280);
    let all = 0;
    for (const l of e.sounding) {
      const at = 12 * Math.log2(Math.max(l.f, 1e-3) / 20) + 5, ear = Math.min(1, Math.max(0, (20000 - l.f) / 6000));
      for (let c = 0; c < 2; c++) {
        const g = c ? l.R : l.L, w = ear * l.amp * l.amp * (g[0] ** 2 + g[1] ** 2);
        all += w;
        if (at > -4) for (let j = Math.max(0, Math.floor(at) - 4); j <= Math.min(139, Math.floor(at) + 5); j++) q[140 * c + j] += (w * Math.exp(-0.5 * (j - at) ** 2)) / 2.5066;
      }
    }
    return { all, q };
  };
  // how much of the louder's power lies elsewhere in the other (or of a strike 30 dB under the energy's, if both are quieter)
  const apart = (a, b, P) => { let d = 0; for (let j = 0; j < 280; j++) d += Math.abs(a.q[j] - b.q[j]); return d / 2 / Math.max(a.all, b.all, 1.3e-3 * P.energy); };
  // the settings the sliders are searched from: warm, turning, threaded, and at the points where theories meet
  const FROM = [{ ringTemp: 1.3, rotation: 0.4, pickup: 45, flux: 0.37, radius: 1.37, braneAtA: 60, braneAtB: 130, braneAt: 40, mass: 0.8, gauge: 0.4, momentum: 1, winding: 1 },
    { radius: Math.SQRT2, flux: 0.2, ringTemp: 0.3, energy: 0.5, momentum: 2, winding: 1, mass: -2, braneAtA: 180, braneAtB: 0, pulse: 0.02, charge: 900 },
    { radius: 2, flux: 0.45, ringTemp: 2, rotation: 0.7, energy: 16, momentum: 0, winding: 0, mass: 2, braneAtA: 30, braneAtB: 30, braneAt: 120, pulse: 0.03, pickup: 90, charge: 12 }];
  const LEFT_OUT = ['energy', 'press', 'damper', 'cooling', 'lightCone', 'ringNote'];
  // (whole numbers step, a primary to the next, and Rotation stops at 99 % of v: past it a warm ring's lines run together)
  const moving = sliders.filter((p) => !LEFT_OUT.includes(p.id) && !(p.step >= 1 && !/^braneAt|^pickup$/.test(p.id)));
  const jumps = [];
  let i = 0;
  // (Ring sizes: on Primaries' keyboard a strike of a key is another primary's wherever two change places as the radius
  // moves, and a held key keeps its own, 2dcft-tests.mjs)
  const kinds = { ...KINDS, mode: ['rings'] };
  const all = function* () {
    for (const P of configurations({}, kinds)) if (P.probe !== 'primary') yield { ...P, ...FROM[i++ % FROM.length] };
    for (const P of configurations({}, { ...kinds, shape: ['ring'], probe: ['primary'] })) for (const from of FROM) yield { ...P, ...from };
  };
  for (const P of all()) {
    for (const p of moving) {
      if (!shown(p, P)) continue;
      const [min, max] = p.id === 'rotation' ? [-0.99, 0.99] : [p.min, p.max], value = (u) => (p.log ? min * (max / min) ** u : min + (max - min) * u), hear = (u) => heard({ ...P, [p.id]: value(u) });
      let a = hear(0);
      for (let k = 1; k <= 10; k++) {
        const b = hear(k / 10);
        let lo = (k - 1) / 10, hi = k / 10, x = a, y = b;
        while (hi - lo > 1e-6 && apart(x, y, P) > 0.03) { const mid = (lo + hi) / 2, m = hear(mid); if (apart(x, m, P) > apart(m, y, P)) { hi = mid; y = m; } else { lo = mid; x = m; } }
        a = b;
        if (hi - lo > 1e-6) continue;
        // (where two lines meet they are one, at that point alone: two a hair apart beat, over minutes, about what the one
        // is. So a jump is one that is still there from a little before it to a little after)
        const across = apart(hear(Math.max(0, lo - 2e-4)), hear(Math.min(1, hi + 2e-4)), P);
        if (across > 0.03) jumps.push(`${p.id} at ${value(lo).toFixed(5)}, ${(100 * across).toFixed(0)} %: ${named(P)}`);
      }
    }
  }
  e.destroy?.();
  assert.equal(jumps.length, 0, `${jumps.length} jumps\n          ${jumps.slice(0, 12).join('\n          ')}`);
});

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
