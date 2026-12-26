// 2dcft-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { INSTRUMENT } from './2dcft-instrument.js';
import { MINIMALS, ISINGS, BEYONDS, ISOLATED as ISOLATED_NAMES, C1_IDS, KNOWN, SERIES, theoryId, member, controlsOf, mOf, lOf, radiusOf, primaryList, earLines, asFraction, massOn, massive, fluxOn, gauged, minimalFlow, seriesFlow, primaryAt, familyHead, opened, stripEnds, endName, chargeOf, keptQuench, boundaryStates, quenchEnd, pickupsOf, keyed, arpeggio, byPrimary, fusing, canon, mirroring, turnOf, upright, primaryCount, keyName, branchOf, lockOf, massNow, gaugeOn, dualOn, strikeOf, warmth } from './2dcft-params.js';
import { tunedFreq } from '../../shared/tuning.js';
import { wasmModel } from './2dcft-wasm.js';
import { handles } from '../../shared/handles.js';
import { probeDensity, seed, fieldState, fieldGrid, openString } from './2dcft-sheet.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly, and
// the rings the engine says are ringing (its frames, thirty times a second).
const model = await wasmModel();

// the Primary control's list of each theory's primaries (its readout, its stops, Named primary's list), from the
// engine: before the shell builds the controls
const listed = new Map();
// (at a radius R a family pins, a point of the orbifold line, that point's: its Primaries keyboard's after the identity's,
// each alone, without its mirror image)
primaryList.of = (t, R) => {
  const name = R ? `${t} ${R}` : t;
  if (!listed.has(name)) listed.set(name, R ? model.pointPrimaries(t, R) : model.primaries(t));
  return listed.get(name);
};
// and what each pickup's operator hears of T + T̄, for the list to name one silent with the settings
earLines.of = (o) => model.probeLines(o);

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers

const now = () => performance.now() / 1000;
const LINES = 96;
const OMEGA_MAX = 0.9999; // the fastest rim, as the engine turns it (2dcft-model.h): Rotation's 100 % is a hair short of v
const ISOLATED = { tetrahedral: 'T', octahedral: 'O', icosahedral: 'I' };
// the minimal models by id (A3 …), their m, series and name (2dcft-params.js MINIMALS)
const MINIMAL = new Map(MINIMALS.map(([id, name]) => [id, { m: +id.slice(1), series: id[0], name }]));
// the theories past c = 1: Ising × each minimal model (IA3 …) and the others (Z5 …), by id, with their names
const PAST = new Map([...ISINGS, ...BEYONDS]);
// the branches of the settings' tree (2dcft-params.js branchOf) the moduli space draws, and the minimal models' ladder
const C1_BRANCHES = ['circle', 'orbifold', 'isolated', 'gauged', 'dirac'];
const BELOW_BRANCHES = ['minimal', 'ising'];
// the theory the controls name (2dcft-params.js member): its model's id
const theoryOf = theoryId;
// a theory's name in the views' readouts
const nameOf = (t) => ISOLATED[t] ?? MINIMAL.get(t)?.name ?? PAST.get(t) ?? (t === 'generic' ? 'the generic theory' : t);
// the generic theory's c as written (2dcft-params.js Central charge c), and its ring's black-hole share as a readout
const cText = (c) => (c < 9.995 ? c.toFixed(2) : c < 99.95 ? c.toFixed(1) : c.toFixed(0));
const blackText = (b) => (b < 0.005 ? 'thermal AdS' : b > 0.995 ? 'a black hole' : `the black hole ${(100 * b).toFixed(0)} %`);
// a theory's central charge (kept: the views ask every frame)
const charges = new Map();
const cOf = (t) => charges.get(t) ?? charges.set(t, model.centralCharge(t)).get(t);
const onLine = (t) => t === 'circle' || t === 'orbifold'; // (of a theory's id)
// the radius the controls give the next ring (2dcft-params.js radiusOf): the family's point of the lines, or the
// Radius drawn onto the rational radii by the Rational lock (as the engine does); and the rationals the lock holds,
// R² = p/q
let held = { N: 0, list: [] };
const heldTo = (P) => (['circle', 'orbifold', 'gauged'].includes(branchOf(P)) ? lockOf(P) : 0); // (where there is a Radius to hold)
const rationalsOf = (N) => (held.N === N ? held.list : (held = { N, list: N > 0 ? model.rationals(N) : [] }).list);
// R² = p/q that R sits on, if the lock holds one there
const rationalAt = (R, N) => rationalsOf(N).find(({ p, q }) => Math.abs((R * R * q) / p - 1) < 1e-9);

// Modes: Virasoro and Extended primaries (2dcft-keys.h): one ring, and a primary on each key from middle C up, the identity's first; the keys
// at the controls' radius (made again only when the mode, the theory or the radius changes), a key's, and the keyboard's names
const KEY_FIRST = 60;
const KEYS = 49;
let keyMemo = { a: null, t: null, R: NaN, keys: [] };
const keysOf = (P) => {
  const a = P.mode === 'virasoro' ? 'virasoro' : 'extended', t = theoryOf(P), R = radiusOf(P);
  if (keyMemo.a !== a || keyMemo.t !== t || keyMemo.R !== R) keyMemo = { a, t, R, keys: model.keys(t, R, a) };
  return keyMemo.keys;
};
const keyOf = (P, key) => keysOf(P)[key - KEY_FIRST] ?? null;
// and how many of them past the identity the Arpeggio climbs (the generic theory's T + T̄ alone)
primaryCount.of = (P) => Math.max(1, keysOf(P).length - 1);
const keyNames = (P) => (keyed(P) ? new Map(keysOf(P).map((k, i) => [KEY_FIRST + i, keyName(theoryOf(P), k)])) : null);
// what a press on a key past the last says
const silentKey = (P) => {
  const n = keysOf(P).length, t = theoryOf(P), R = radiusOf(P), last = noteName(KEY_FIRST + n - 1);
  // (the theory by name: on the lines with its radius, R² = p/q where it is one)
  const pq = onLine(t) ? model.rationalSquare(R) : null;
  const name = onLine(t) ? `the ${t} at ${pq ? `R² = ${pq.p}${pq.q > 1 ? `/${pq.q}` : ''}` : `R = ${R.toFixed(3)}`}` : nameOf(t).replace(/:.*$/, '');
  if (n === 1) return `Only ${noteName(KEY_FIRST)}, 𝟙, plays here: the primaries of ${name} are a continuum, none of them a key’s.`;
  const kind = P.mode === 'virasoro' ? 'Virasoro' : 'extended';
  return `${n < KEYS ? `The ${kind} primaries of ${name} have ${n} keys, ${noteName(KEY_FIRST)} to ${last}` : `The lightest ${kind} primaries of ${name} are on the keys from ${noteName(KEY_FIRST)} to ${last}`}: this one plays nothing.`;
};

let focus = 60;                     // the last key struck
let struck = { at: 0, seed: seed() }; // when it was struck, and what its String's sample keeps
let frame = { at: 0, rings: [] };   // every ringing ring, from the engine
const live = () => (now() - frame.at < 0.5 ? frame.rings : []); // (frames stop when the audio does)

// a step of the Arpeggio taken since the last frame: the key and the primary it struck, the views' until the next
let lastStep = '';
function stepped(r) {
  const name = r ? `${r.key} ${r.f.toFixed(1)}` : '';
  if (r && name !== lastStep) { focus = r.key; struck = { at: now(), seed: seed() }; }
  lastStep = name;
}

// Mode: Fusion (2dcft-fusion.h): the last thing said, a strike or its answer: the primary the ring held (a), the one struck
// (b), the one it answered with (c, none yet), and what the two could have made, each with its odds; and the names of them
let said = null;
const saidField = (t, R, k) => (k.probe === 'primary' ? { ...k, ...model.primary(t, R, k.primary) } : k.probe === 'modulus' ? { ...k, h: 1, hb: 1 } : { ...k, h: 0, hb: 0 });
const samePrimary = (a, b) => a.probe === b.probe && Math.abs(a.h - b.h) < 1e-6 && Math.abs(a.hb - b.hb) < 1e-6 && (a.probe !== 'primary' || a.primary.sector === b.primary.sector);
function hear(m) {
  const P = shell.P, t = theoryOf(P), R = radiusOf(P);
  if (m.what === 'emptied') { said = null; shell.keys?.focus(null); return; }
  const a = saidField(t, R, m.a), b = saidField(t, R, m.b), c = m.what === 'answered' ? saidField(t, R, m.c) : null;
  said = { at: now(), t, a, b, c, odds: model.fuse(t, R, a, b, P.pulse) };
  shell.keys?.focus(c && m.c.key >= 0 ? KEY_FIRST + m.c.key : null);
}

// Mode: Canon (2dcft-canon.h): what you played and what the ring gives back, each note with when it starts (now()'s seconds), its
// length (null: not known yet), its frequency and its climb
let roll = [];
const ROLL_S = 6; // s: how far back and how far ahead the Ring view shows it
function jot(m) {
  if (m.what === 'cleared') { roll = roll.filter((n) => !n.ring && n.length !== null); return; }
  if (m.what === 'yours' || m.what === 'answer') {
    roll = roll.filter((n) => n.length === null || n.at + n.length > now() - ROLL_S - 1);
    roll.push({ ring: m.what === 'answer', id: m.id, at: now() + m.in, length: m.length, f: m.f, climb: m.climb, until: m.until });
  } else { const n = roll.findLast((x) => x.id === m.id && x.ring === (m.what === 'answerEnds')); if (n) n.length = m.length; }
}
const climbed = (n, t) => n.f / (1 - n.climb * Math.min(t, n.until)) ** 2;
// the views follow the ring last struck, a note or its answer (the key nearest it, which the keyboard marks while it sounds)
let answered = null;
function follow(r) {
  const n = roll.findLast((x) => x.ring && x.at <= now() && (x.length === null || x.at + x.length > now())) ?? null;
  if (n && n !== answered) struck = { at: now(), seed: seed() };
  answered = n;
  if (r) focus = r.key;
  shell.keys?.focus(n && r ? r.key : null);
}

// Mode: Mirror (2dcft-mirror.h): the last strike's torus and its answer; the views follow the ring last struck, and the keyboard
// marks the answer's key while it is that one
let torus = null;
function faceTo(r) {
  stepped(r);
  shell.keys?.focus(r && torus && now() > torus.at - 0.05 && Math.abs(r.f / torus.to - 1) < 0.03 ? r.key : null);
}

const shell = createShell({
  ...INSTRUMENT,
  keyNames, silentKey,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; play = null; struck = { at: now(), seed: seed() }; },
  onParam: () => { play = null; },
  onPanic: () => { frame = { at: now(), rings: [] }; said = null; roll = []; torus = null; },
  // (the engine's rings come last struck first: in the Arpeggio the views follow its steps from key to key, and in Fusion,
  // Canon and Mirror the ring's answers)
  onMessage: (m) => { if (m.type === 'frame') { frame = { at: now(), rings: m.rings }; if (arpeggio(shell.P) || fusing(shell.P)) stepped(m.rings[0]); if (canon(shell.P)) follow(m.rings[0]); if (mirroring(shell.P)) faceTo(m.rings[0]); play = null; } else if (m.type === 'said') hear(m); else if (m.type === 'note') jot(m); else if (m.type === 'turned') torus = { ...m, at: now() + m.in }; },
});


const PROBE_NAMES = { energy: 'T + T̄', lambda: 'Λ', modulus: 'the modulus', lightest: 'the lightest operator', quench: 'a quench', primary: 'a primary' };
// a primary probe's operator, as the controls name it, and the probe's name in the readouts
// (on the Primaries keyboard, the last key's own: the identity's past the last; in the Arpeggio, its first step's, the
// lightest's)
const modeKey = (P) => (keyed(P) ? keyOf(P, focus) ?? keysOf(P)[0] : keysOf(P)[1] ?? keysOf(P)[0]);
const askedPrimary = (P) => (byPrimary(P) ? modeKey(P) : strikeOf(P)).primary;
const probeName = (r) => {
  if (r.probe !== 'primary') return PROBE_NAMES[r.probe];
  const f = model.primary(r.theory, r.R, r.primary), h = asFraction(f.h), hb = asFraction(f.hb);
  return r.primary.pair ? `the primaries (${h}, ${hb}) + (${hb}, ${h})` : `the primary h = ${h}, h̄ = ${hb}`;
};
// a hot ring under a probe, where the engine computes it (2dcft-model.h probeHot): T + T̄ in every theory; every probe
// on the circle; on the orbifold the modulus, the lightest, σ and the cosines up to h, h̄ ≤ 3/2; on the Ising model σ and ε
const heatable = (r) => model.probeHot(r.probe, r.theory, r.R, r.primary);
// the primary a Primary strike puts into the ring (the lightest too: a scalar whose Δ is its note), as (h, h̄); none for
// another probe; pair: with its mirror image (h̄, h), the two's sum. States circles it, and the Kac table (Theory space)
// its cells
const struckField = (probe, t, R, primary) => {
  if (probe === 'primary') return { ...model.primary(t, R, primary), pair: !!primary.pair };
  if (probe !== 'lightest') return null;
  const note = model.probeNote('lightest', t, R);
  return { h: note / 2, hb: note / 2 };
};
// what a strike with these controls does (2dcft-params.js strikeOf; a primary that is the identity strikes T + T̄)
const probeOf = (P) => (byPrimary(P) ? modeKey(P) : strikeOf(P)).probe;
// the free fermion a heated ring of theory t at radius R is, if any (2dcft-massive.h), and the mass the controls give
// it: a ringing one's too (the frames carry none), the Mass alone (a note's own slide moves it too, unseen here)
const fermionOf = (t, R) => model.massive.kind(t, R);
const massOf = (P, probe, t, R) => (probe === 'heat' && fermionOf(t, R) ? massNow(P) : 0);
// and how far a heated circle is gauged to its orbifold (Gauge, 2dcft-gauge.h): the control's (the frames carry none)
const gaugeOf = (P, probe, t) => (probe === 'heat' && t === 'circle' && gauged(P) ? P.gauge : 0);
// a quench's boundary state by name: a brane (on the circle every point alike), a minimal model's (2dcft-params.js
// endName), or past c = 1 the identity's Cardy state, the one built there
const quenchName = (t, b = {}) => (t === 'circle' ? `a ${b.neumann ? 'Neumann' : 'Dirichlet'} brane` : t === 'orbifold' || /^[ADE]\d+$/.test(t) ? endName(t, b) : 'the identity’s Cardy state');
const gaugeName = (g) => (g >= 1 ? 'gauged all the way: the orbifold' : `gauged g = ${g.toFixed(2)} of the way to the orbifold`);

// The last key's ring as it is now (from the frames), or as the next strike would leave it.
function focusRing() {
  const P = shell.P, mine = live().find((r) => r.key === focus);
  // (the generic theory's c: the control's, which a ringing ring glides to; the frames carry none)
  const c = chargeOf(P);
  if (mine) return { ...mine, mass: massOf(P, mine.probe, mine.theory, mine.R), gauge: gaugeOf(P, mine.probe, mine.theory), c, live: true };
  const boundary = quenchEnd(P); // a quench's, as the controls name it (2dcft-params.js quenchEnd)
  const probe = probeOf(P), t = theoryOf(P), R = radiusOf(P);
  // a strip: its ends as it keeps them (2dcft-strip.h kept), with no rotation, flux or mass
  if (opened(P)) {
    const { a, b } = stripEnds(P);
    return { key: focus, theory: t, probe, R, eps: P.energy * P.velocity * P.velocity, cooled: 0, f: tunedFreq(P, focus), omega: 0, boundary, primary: askedPrimary(P), flux: 0, mass: 0, strip: model.stripKept(t, a, b), live: false };
  }
  // (on the Primaries keyboard the key's note is Δ × the Ring note, its ring the one ring: no flux, mass or gauge)
  if (keyed(P)) return { key: focus, theory: t, probe, R, eps: P.energy * P.velocity * P.velocity, cooled: 0, f: P.ringNote * model.probeNote(probe, t, R, askedPrimary(P)), omega: Math.max(-OMEGA_MAX, Math.min(OMEGA_MAX, P.rotation)), boundary, primary: askedPrimary(P), flux: 0, mass: 0, gauge: 0, c, live: false };
  return { key: focus, theory: t, probe, R, eps: P.energy * P.velocity * P.velocity, cooled: 0, f: tunedFreq(P, focus), omega: upright(P) ? 0 : Math.max(-OMEGA_MAX, Math.min(OMEGA_MAX, P.rotation)), boundary, primary: askedPrimary(P), flux: fluxOn(P) ? P.flux : 0, mass: massOf(P, probe, t, R), gauge: gaugeOf(P, probe, t), c, live: false };
}
// what it plays, as the engine lists it (computed again when a frame or a control changes); beta:
// the ring's own, in units of the energy per unit Δ (a quenched ring's 2τ₀; an operator's ring's: its
// temperature's, or ∞)
let play = null;
// The controls as a ring's note has them: the Ring temperature as warm as the strike finds the ring (2dcft-params.js
// warmth: 0 where a primary strikes a cold one); and on the Primaries keyboard, where the Probe time is in periods of the
// Ring note and the Ring temperature in its quanta, in the note's own (as the views read them, and as the engine plays
// them, 2dcft-engine.cpp pulseOf), the pulse Δ times as long and the ring Δ times as cold
function inNote(P, r) {
  if (r.probe === 'heat' || r.probe === 'quench') return P;
  const share = warmth(P, r, r.probe === 'primary' ? model.primary(r.theory, r.R, r.primary) : null), ringTemp = share * P.ringTemp;
  if (!byPrimary(P)) return share === 1 ? P : { ...P, ringTemp };
  // (in the Arpeggio every step's ring is as warm in the lightest's quanta, the orbifold's ∂X∂̄X's too)
  if (arpeggio(P)) return { ...P, ringTemp: r.probe === 'modulus' ? (ringTemp * model.gapOf(r.theory, r.R)) / model.kTUnit(r.probe, r.theory, r.R, r.primary) : ringTemp };
  const R = onLine(r.theory) ? r.R : 1, note = model.probeNote(r.probe, r.theory, R, r.primary);
  return { ...P, pulse: P.pulse * note, ringTemp: ringTemp / model.kTUnit(r.probe, r.theory, R, r.primary) };
}
function playing() {
  if (play) return play;
  // (a heated or quenched ring's pickups hear its states each at a phase of its own: only how far apart they are matters)
  const r = focusRing(), P = inNote(shell.P, r), pk = pickupsOf(P, r.probe), theta = ((pk.atL + pk.atR) * Math.PI) / 180;
  // (a flux threads the circle, and the Dirac point under its mass below 0: 2dcft-params.js fluxOn)
  const threaded = r.theory === 'circle' && !(r.mass > 0) && model.fluxOf(r.flux ?? 0) > 0 ? ` · Φ = ${(r.flux ?? 0).toFixed(2)} Φ₀` : '';
  // Channel: S-dual, the ring the same torus turned on its side is (2dcft-engine.h Ring), where it has one; what it
  // plays is drawn, a quench's strip (B, B) as a strip and a strip (a, a)'s quench as a quench, marked dual
  const dual = dualOn(P);
  // τ₀ = β/2, in periods of the note (its angular frequency is Δ_gap in these units)
  const tau0 = (beta) => (beta * model.gapOf(r.theory, r.R)) / (4 * Math.PI);
  if (r.strip) {
    // a strip: heated, its states the open strings between its ends (2dcft-strip.h)
    const got = model.stripRing({ theory: r.theory, R: r.R, f: r.f, eps: r.eps, fmax: 20000, K: LINES, a: r.strip.a, b: r.strip.b, dual });
    if (got.crossed) {
      play = { ring: { ...r, strip: null, probe: 'quench', boundary: r.strip.a, dual: true }, ...got };
      $('#lines-read').textContent = `${noteName(focus)} · S-dual: a strip, ${endName(r.theory, r.strip.a)} at both ends, heard as the quench of it · ${r.eps.toFixed(2)} quanta · τ₀ = ${tau0(got.beta).toFixed(3)} periods`;
    } else {
      play = { ring: r, ...got };
      $('#lines-read').textContent = `${noteName(focus)} · a strip, ${endName(r.theory, r.strip.a)} to ${endName(r.theory, r.strip.b)} · ${r.eps.toFixed(2)} quanta · kT = ${got.kT.toFixed(2)} quanta`;
    }
  } else if (r.probe === 'heat') {
    const got = model.ring({ theory: r.theory, R: r.R, omega: r.omega, f: r.f, eps: r.eps, fmax: 20000, K: LINES, theta, flux: r.gauge ? 0 : r.flux, mass: r.mass, dual, gauge: r.gauge ?? 0 });
    play = { ring: got.crossed ? { ...r, omega: -r.omega, dual: true } : r, ...got };
    const massed = r.mass ? ` · mL = ${(2 * Math.PI * Math.abs(r.mass)).toFixed(2)}` : r.gauge ? ` · ${gaugeName(r.gauge)}` : '';
    const temp = got.crossed ? `S-dual: the ring at kT = ${got.kT.toFixed(2)} quanta, struck at ${(1 / (got.direct * model.gapOf(r.theory, r.R))).toFixed(2)}` : `kT = ${got.kT.toFixed(2)} quanta`;
    $('#lines-read').textContent = `${noteName(focus)} · ${r.eps.toFixed(2)} quanta · ${temp}${massed}${threaded}`;
  } else if (r.probe === 'quench') {
    const got = model.quench({ theory: r.theory, R: r.R, f: r.f, eps: r.eps, fmax: 20000, K: LINES, theta, boundary: r.boundary, flux: r.flux, dual });
    if (got.crossed) {
      const ends = model.stripKept(r.theory, r.boundary, r.boundary);
      play = { ring: { ...r, probe: 'heat', strip: ends, dual: true }, ...got };
      $('#lines-read').textContent = `${noteName(focus)} · S-dual: a quench from ${endName(r.theory, ends.a)}, heard as the strip with it at both ends · ${r.eps.toFixed(2)} quanta · kT = ${got.kT.toFixed(2)} quanta`;
    } else {
      play = { ring: r, ...got };
      $('#lines-read').textContent = `${noteName(focus)} · a quench from ${quenchName(r.theory, r.boundary)} · ${r.eps.toFixed(2)} quanta · τ₀ = ${tau0(got.beta).toFixed(3)} periods${threaded}`;
    }
  } else {
    const hot = heatable(r) && P.ringTemp > 0;
    const got = model.probeLines({ probe: r.probe, theory: r.theory, R: r.R, kT: P.ringTemp, omega: r.omega, f: r.f, eps: r.eps, cooled: r.cooled, pulse: P.pulse, K: LINES, primary: r.primary, flux: r.flux,
      theta: (pk.atR * Math.PI) / 180, thetaL: (pk.atL * Math.PI) / 180, readL: pk.readL, readR: pk.readR, earL: pk.earL, earR: pk.earR, flipR: pk.flipR, c: r.c });
    play = { ring: r, lines: got.lines, kT: hot ? P.ringTemp : 0, beta: hot ? 1 / (P.ringTemp * model.kTUnit(r.probe, r.theory, r.R, r.primary) * (1 - Math.abs(r.omega))) : Infinity };
    // (the generic theory: its c, and whether the ring is thermal AdS or a black hole, 2dcft-generic.h)
    const gen = r.theory === 'generic' ? ` · c = ${cText(r.c)} · ${blackText(play.beta < Infinity ? model.ensemble('generic', 1, play.beta, r.omega, 0, r.c).black : 0)}` : '';
    const warm = keyed(P) ? `the ring at kT = ${shell.P.ringTemp.toFixed(2)} quanta of the Ring note` : `the ring at kT = ${P.ringTemp.toFixed(2)} quanta${r.probe === 'primary' ? ' of the lightest state' : ''}`;
    $('#lines-read').textContent = `${noteName(focus)} · ${probeName(r)} · ${r.eps.toFixed(2)} quanta · ${hot ? warm : 'a cold ring'}${gen}${threaded}`;
  }
  spectrum.set(r.f, play.lines.map((l) => ({ f: l.f, alpha: Math.min(0.85, 0.15 + 0.7 * Math.min(1, l.amp)) })));
  return play;
}

// ---- Choosing in the views (shared/handles.js): a tap on a theory in Theory space plays it; on a cell of its Kac table,
// or a state in States, strikes with that primary. Each view lists its targets as it draws them: a point (x, y), a line
// of theories (seg: x0, y0, x1, y1, whose pick(x, y) takes the point tapped) or a box (l, t, r, b).
const targets = { space: [] };
const spaceHands = handles(shell, $('#space')), ringHands = handles(shell, $('#ring')), stateHands = handles(shell, $('#states'));
// the controls that play theory id (at radius R; exactly there, so the Rational lock lets go where it would move it),
// in the family on show where that has it (an All family: its own list)
const go = (id, R = null, exact = false) => {
  const P = shell.P;
  let c = id === 'circle' || id === 'orbifold' ? { theory: id } : controlsOf(id);
  if (P.theory === 'gauged' && id === 'circle') c = { theory: 'gauged' };
  if (P.theory === 'fermions' && id === 'A3') c = { theory: 'fermions', fermion: 'ising' };
  if (P.theory === 'allBelow' && MINIMAL.has(id)) c = { below: id };
  else if (P.theory === 'allOne' && C1_IDS.includes(id)) c = { one: id };
  else if (P.theory === 'allAbove' && KNOWN.some(([x]) => x === id)) c = { above: id };
  if (R) { c.radius = R; if (exact && lockOf(P) > 0 && Math.abs(radiusOf({ ...P, ...c }) - R) > 1e-9) c.lock = 'off'; }
  return c;
};
// the controls that strike theory t with its primary of weights (h, h̄) (2dcft-params.js primaryAt), or with the primary
// whose family holds a state (familyHead; at a point of the orbifold line that a family pins, of that point's list): none
// off criticality, gauged or on a strip, which every strike heats
// (in the modes that pick the operator none: each key, or each step, strikes its own)
const strikes = (P) => !massOn(P) && !gaugeOn(P) && !opened(P) && !byPrimary(P) && !mirroring(P);
const strikeWith = (t, h, hb = null) => (strikes(shell.P) ? primaryAt(t, h, hb) : null);
const headOf = (t, R, h, hb) => (strikes(shell.P) ? familyHead(t, R, h, hb, branchOf(shell.P) === 'series') : null);

// ---- Theory space: where the controls' theory is, a map for each family ----------------------------------
// The minimal models: m across and series down, and the Kac table of the one chosen; the circle, the orbifold and T,
// O, I: the moduli space, the circle line, the orbifold line and T, O, I; the families that run across c = 1: an
// axis of c, one row for each. The ring marks the controls' theory; each ringing key there glows where its ring is.
const SPECIAL = {
  // [R, name, rank]: names are placed by rank, lowest first, as room allows
  circle: [[1, 'SU(2)²', 1], [Math.sqrt(1.5), 'N = 2', 6], [Math.sqrt(2), 'Dirac', 2], [2, 'KT', 0], [Math.sqrt(6), 'N = 2', 7], [3], [4], [6], [8]],
  orbifold: [[Math.sqrt(1.5), 'N = 2', 8], [Math.sqrt(2), 'Ising²', 3], [Math.sqrt(3), 'ℤ₄ pf', 5], [2, '4-Potts', 4], [Math.sqrt(6), 'N = 2', 9], [3], [4], [8]],
};
const RMAX = 8;
// Off criticality (a mass on the Ising model or the Dirac point): the flow the mass starts, drawn as the effective
// central charge c_eff (from the ring's ground state, −12 E₀ per Majorana: 2dcft-massive.h) going from the
// critical theory's c down to 0, the massive theory's, as mL grows. A bar from 0 (left) to c, filled to c_eff.
function massGauge(ctx, x0, x1, y, P, kind) {
  const c = kind === 'ising' ? 0.5 : 1, ce = model.massive.cEff(kind, massNow(P)), X = (v) => x0 + ((x1 - x0) * v) / c;
  ctx.save();
  ctx.font = '10px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = css('--muted'); ctx.textAlign = 'left';
  ctx.fillText(`c_eff = ${ce.toFixed(3)}`, x0, y);
  ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.moveTo(x0, y + 9); ctx.lineTo(x1, y + 9); ctx.stroke();
  ctx.strokeStyle = css('--accent'); ctx.beginPath(); ctx.moveTo(x0, y + 9); ctx.lineTo(X(ce), y + 9); ctx.stroke();
  ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(X(ce), y + 9, 4, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = css('--muted'); ctx.textAlign = 'left'; ctx.fillText('0', x0, y + 24); ctx.textAlign = 'right'; ctx.fillText(c === 1 ? 'c = 1' : 'c = ½', x1, y + 24);
  ctx.restore();
  return ce;
}
function drawModuli(ctx, w, h, P) {
  const pad = 14, x0 = pad + 40, x1 = w - pad, yC = h - pad - 14, yTop = pad + 4;
  // the circle line from R = 1 (left) to 8, logarithmic; the orbifold line up from its R = 1 at the
  // circle's R = 2, to 8
  const X = (R) => x0 + ((x1 - x0) * Math.log(R)) / Math.log(RMAX);
  const xKT = X(2), Y = (R) => yC - ((yC - yTop) * Math.log(R)) / Math.log(RMAX);
  // a tap on a line plays its theory at the radius there, on a special point there exactly, on T, O or I that theory
  const radius = (u) => Math.min(RMAX, Math.max(1, Math.exp(u * Math.log(RMAX))));
  targets.space.push({ seg: [X(1), yC, x1, yC], pick: (x) => go('circle', radius((x - x0) / (x1 - x0))) });
  targets.space.push({ seg: [xKT, yC, xKT, yTop], pick: (x, y) => go('orbifold', radius((yC - y) / (yC - yTop))) });
  const at = (theory, R) => {
    const r = R < 1 ? 1 / R : R; // T-duality: R and 1/R are one theory
    if (theory === 'circle') return [X(Math.min(r, RMAX)), yC];
    if (theory === 'orbifold') return [xKT, Y(Math.min(r, RMAX))];
    const i = ['tetrahedral', 'octahedral', 'icosahedral'].indexOf(theory);
    return [x0 - 10 + 30 * i, yTop + 18];
  };
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.strokeStyle = css('--grid');
  ctx.beginPath(); ctx.moveTo(X(1), yC); ctx.lineTo(x1, yC); ctx.moveTo(xKT, yC); ctx.lineTo(xKT, yTop); ctx.stroke();
  ctx.lineWidth = 1;
  // the rationals the Rational lock holds (R ≥ 1 stands for 1/R too): a tick across each line, longer the fewer primaries
  if (heldTo(P) > 0) {
    ctx.strokeStyle = css('--muted');
    for (const { p, q } of rationalsOf(heldTo(P))) {
      if (p < q || p > RMAX * RMAX * q) continue;
      const len = 3 + 6 / Math.sqrt(p * q), R = Math.sqrt(p / q);
      const [cx_, cy_] = at('circle', R), [ox, oy] = at('orbifold', R);
      ctx.beginPath(); ctx.moveTo(cx_, cy_ - len); ctx.lineTo(cx_, cy_ + len); ctx.moveTo(ox - len, oy); ctx.lineTo(ox + len, oy); ctx.stroke();
    }
  }
  ctx.font = '10px system-ui, sans-serif'; ctx.fillStyle = css('--muted');
  // the special points, then their names: each name goes in the first of its places where it
  // covers no dot and no other name, most famous first, and is left out where none has room
  const taken = [];
  const free = (b) => b.l >= 0 && b.r <= w && b.t >= 0 && b.b <= h
    && taken.every((o) => b.r < o.l || b.l > o.r || b.b < o.t || b.t > o.b);
  const box = (x, y, width, align) => {
    const l = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
    return { l: l - 2, r: l + width + 2, t: y - 9, b: y + 2 };
  };
  const place = (label, spots) => {
    const width = ctx.measureText(label).width;
    for (const [x, y, align] of spots) {
      const b = box(x, y, width, align);
      if (!free(b)) continue;
      taken.push(b); ctx.textAlign = align; ctx.fillText(label, x, y); return;
    }
  };
  const names = [];
  for (const theory of ['circle', 'orbifold']) {
    for (const [R, label, rank] of SPECIAL[theory]) {
      const [x, y] = at(theory, R);
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 2 * Math.PI); ctx.fill();
      taken.push({ l: x - 4, r: x + 4, t: y - 4, b: y + 4 });
      targets.space.push({ x, y, pick: () => go(theory, R, true) });
      if (label) names.push({ x, y, label, rank, theory });
    }
  }
  for (const t of Object.keys(ISOLATED)) {
    const [x, y] = at(t, 1);
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fill();
    targets.space.push({ x, y, pick: () => go(t) });
    taken.push({ l: x - 5, r: x + 5, t: y - 5, b: y + 5 });
    place(ISOLATED[t], [[x, y - 8, 'center']]);
  }
  place('circle', [[x1, yC + 14, 'right']]);
  place('orbifold', [[xKT + 7, yTop + 3, 'left']]);
  names.sort((a, b) => a.rank - b.rank);
  for (const { x, y, label, theory } of names) {
    place(label, theory === 'circle'
      ? [[x, y + 14, 'center'], [x, y - 8, 'center']]
      : [[x + 7, y + 3, 'left'], ...(y < yC - 24 ? [[x - 7, y + 3, 'right']] : [])]);
  }
  ctx.textAlign = 'left';
  // gauged part of the way (Gauge, 2dcft-gauge.h): between the circle at R and its orbifold, g of the way along a
  // dashed arc joining the two, bowed up off the lines (the orbifold at R = 1 is the circle at R = 2, on the circle's
  // line), which mixes them; the controls' theory there
  const Rc = radiusOf(P), g = gauged(P) ? P.gauge : 0;
  const arc = (R) => {
    const [ax, ay] = at('circle', R), [bx, by] = at('orbifold', R), len = Math.hypot(bx - ax, by - ay) || 1;
    // (its control point 0.4 of its length off the chord, on the side away from where the two lines meet)
    const k = 0.4 * len, nx = (by - ay) / len, ny = -(bx - ax) / len, mx = (ax + bx) / 2, my = (ay + by) / 2;
    const s = (mx + nx - xKT) ** 2 + (my + ny - yC) ** 2 >= (mx - nx - xKT) ** 2 + (my - ny - yC) ** 2 ? 1 : -1;
    return [ax, ay, mx + s * k * nx, my + s * k * ny, bx, by];
  };
  const between = (R) => {
    const [ax, ay, qx, qy, bx, by] = arc(R), u = 1 - g;
    return [u * u * ax + 2 * g * u * qx + g * g * bx, u * u * ay + 2 * g * u * qy + g * g * by];
  };
  if (g > 0) {
    const [ax, ay, qx, qy, bx, by] = arc(Rc);
    ctx.strokeStyle = css('--accent'); ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(qx, qy, bx, by); ctx.stroke(); ctx.setLineDash([]);
  }
  // the controls' theory: a ring
  const [cx, cy] = g > 0 ? between(Rc) : at(theoryOf(P), Rc);
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
  // each ringing key: a glow, as big and bright as it is hot (a heated circle's where the Gauge puts it)
  for (const r of live()) {
    if (!C1_IDS.includes(r.theory)) continue;
    const [x, y] = gaugeOf(P, r.probe, r.theory) > 0 ? between(r.R < 1 ? 1 / r.R : r.R) : at(r.theory, r.R), glow = Math.min(1, Math.log1p(r.eps) / Math.log1p(16));
    const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + 18 * glow);
    g.addColorStop(0, css('--accent-2')); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.35 + 0.65 * glow; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 6 + 18 * glow, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const t = theoryOf(P), fr = heldTo(P) > 0 ? rationalAt(Rc, heldTo(P)) : null;
  // off the Dirac point by a mass: its flow, top right (clear of the orbifold line's names)
  const ce = massOn(P) ? massGauge(ctx, Math.max(xKT + 56, x1 - 120), x1 - 4, yTop + 6, P, 'dirac') : null;
  return !onLine(t) ? `c = 1 · ${ISOLATED_NAMES.find(([id]) => id === t)?.[1] ?? t}: no radius`
    : `c = 1 · ${t} · R = ${Rc.toFixed(3)}${fr ? ` · R² = ${fr.q === 1 ? fr.p : `${fr.p}/${fr.q}`}, rational` : ''}${ce !== null ? ` · massive Dirac fermion, c_eff = ${ce.toFixed(3)}` : ''}${g > 0 ? ` · ${gaugeName(g)}` : ''}`;
}

// 0 < c < 1: the minimal models, m across and the series A, D, E down; beside them the Kac table of the one chosen,
// h_{r,s} for 1 ≤ r ≤ m − 1 (down) and 1 ≤ s ≤ m (across), a cell lit where the theory has that representation:
// mint where it pairs with itself (a scalar), orange where it pairs with another (a spinning field), both where
// both. (r, s) and (m − r, m + 1 − s) are one representation, so the table is the same turned half round.
const kacs = new Map();
const kacOf = (t) => {
  if (kacs.has(t)) return kacs.get(t);
  const mm = model.minimal(t), pairs = mm.pairs(), m = mm.m, labels = [];
  for (let a = 0; a < mm.labels; a++) labels.push({ h: mm.h(a), self: false, other: false });
  for (const { a, b } of pairs) { if (a === b) labels[a].self = true; else labels[a].other = labels[b].other = true; }
  const labelOf = (hh) => labels.findIndex((l) => Math.abs(l.h - hh) < 1e-9);
  const cells = [];
  for (let r = 1; r < m; r++) for (let s = 1; s <= m; s++) {
    const n = ((m + 1) * r - m * s) ** 2 - 1, d = 4 * m * (m + 1), a = labelOf(n / d);
    cells.push({ r, s, n, d, a, self: a >= 0 && labels[a].self, other: a >= 0 && labels[a].other, lightest: a === mm.lightest });
  }
  const k = { m, series: mm.series, cells, primaries: pairs.reduce((x, p) => x + p.mult, 0) };
  kacs.set(t, k);
  return k;
};
const fracText = (n, d) => { const g = gcdOf(Math.abs(n), d); return n === 0 ? '0' : d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a);
// A flow drawn from (xa, ya) to (xb, yb), bowed by `bow` px to the left of its way (a quadratic curve), its head at
// the end it flows to
function flowArrow(ctx, xa, ya, xb, yb, bow, head) {
  const mx = (xa + xb) / 2, my = (ya + yb) / 2, dx = xb - xa, dy = yb - ya, d = Math.hypot(dx, dy) || 1;
  const qx = mx - (dy / d) * bow, qy = my + (dx / d) * bow;
  ctx.beginPath(); ctx.moveTo(xa, ya); ctx.quadraticCurveTo(qx, qy, xb, yb); ctx.stroke();
  if (!head) return;
  const ux = xb - qx, uy = yb - qy, u = Math.hypot(ux, uy) || 1, ax = ux / u, ay = uy / u;
  ctx.beginPath(); ctx.moveTo(xb - head * (ax - 0.6 * ay), yb - head * (ay + 0.6 * ax)); ctx.lineTo(xb, yb); ctx.lineTo(xb - head * (ax + 0.6 * ay), yb - head * (ay - 0.6 * ax)); ctx.stroke();
}
function drawMinimal(ctx, w, h, P) {
  const t = theoryOf(P), mm = MINIMAL.get(t), k = kacOf(t), pad = 14, split = Math.round(w * 0.46);
  ctx.font = '10px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
  // the ladder: m from 3 to 30 across, A, D and E down
  const lx0 = pad + 14, lx1 = split - pad, X = (m) => lx0 + ((lx1 - lx0) * (m - 3)) / 27;
  const rows = { A: h * 0.34, D: h * 0.52, E: h * 0.7 };
  ctx.fillStyle = css('--muted'); ctx.textAlign = 'right';
  for (const [sr, y] of Object.entries(rows)) ctx.fillText(sr, lx0 - 8, y + 3);
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(3), rows.A); ctx.lineTo(X(30), rows.A); ctx.moveTo(X(5), rows.D); ctx.lineTo(X(30), rows.D); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = css('--muted');
  for (const [id] of MINIMALS) {
    const m = +id.slice(1), y = rows[id[0]];
    ctx.beginPath(); ctx.arc(X(m), y, 2.2, 0, 2 * Math.PI); ctx.fill();
    targets.space.push({ x: X(m), y, pick: () => go(id) });
  }
  ctx.textAlign = 'center';
  for (const m of [3, 10, 20, 30]) ctx.fillText(m, X(m), rows.E + 26);
  ctx.fillText('m', (lx0 + lx1) / 2, rows.E + 40);
  // c along the top: ½ at the Ising model, crowding up to 1
  for (const [m, c] of [[3, '½'], [10, '52/55'], [30, '→ 1']]) ctx.fillText(c, X(m), rows.A - 16);
  ctx.textAlign = 'right'; ctx.fillText('c', lx0 - 8, rows.A - 16);
  // the RG flows (2dcft-params.js minimalFlow): each model's φ₁,₃ takes it a step down the ladder, a small arc under
  // its row to its neighbour (the Potts model's up to the tricritical Ising model's); the chosen one's, larger, lit
  const step = X(4) - X(3), place = (id) => { const f = MINIMAL.get(id); return [X(f.m), rows[f.series]]; };
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
  for (const [id] of MINIMALS) {
    const f = minimalFlow(id);
    if (!f?.to) continue;
    const [xa, ya] = place(id), [xb, yb] = place(f.to);
    if (ya === yb) flowArrow(ctx, xa, ya + 2.5, xb, yb + 2.5, -Math.min(5, 0.45 * step), step >= 9 ? 2.5 : 0);
    else flowArrow(ctx, xa, ya - 3, xb + 2, yb + 3, -4, 2.5);
  }
  const flow = minimalFlow(t);
  if (flow?.to) {
    const [xa, ya] = place(t), [xb, yb] = place(flow.to);
    ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 1; ctx.lineWidth = 1.5;
    if (ya === yb) flowArrow(ctx, xa + 3, ya + 8, xb - 2, yb + 4, -Math.max(12, 0.6 * step), 5);
    else flowArrow(ctx, xa - 4, ya - 6, xb + 4, yb + 6, -10, 5);
    ctx.lineWidth = 1;
  }
  ctx.globalAlpha = 1;
  for (const r of live()) {
    const lm = MINIMAL.get(r.theory);
    if (!lm) continue;
    const x = X(lm.m), y = rows[lm.series], glow = Math.min(1, Math.log1p(r.eps) / Math.log1p(16));
    const g = ctx.createRadialGradient(x, y, 0, x, y, 5 + 12 * glow);
    g.addColorStop(0, css('--accent-2')); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.35 + 0.65 * glow; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 5 + 12 * glow, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(X(mm.m), rows[mm.series], 7, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
  // the Kac table
  const kx0 = split + 18, ky0 = pad + 14, cell = Math.min((w - pad - kx0) / k.m, (h - pad - ky0) / (k.m - 1));
  ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
  ctx.fillText('s →', kx0 + (cell * k.m) / 2, ky0 - 5);
  ctx.save(); ctx.translate(kx0 - 6, ky0 + (cell * (k.m - 1)) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('← r', 0, 0); ctx.restore();
  const mint = css('--accent'), orange = css('--accent-2'), grid = css('--grid');
  // the cells' fractions, at the largest size up to 10px at which the widest fits its cell (none under 7px)
  ctx.font = '10px system-ui, sans-serif';
  const widest = Math.max(...k.cells.map((c) => ctx.measureText(fracText(c.n, c.d)).width));
  const chosen = struckField(probeOf(P), t, 1, askedPrimary(P));
  const fit10 = Math.floor((10 * (cell - 4)) / widest), label = cell >= 19 && fit10 >= 7 ? Math.min(10, fit10) : 0;
  for (const c of k.cells) {
    const x = kx0 + (c.s - 1) * cell, y = ky0 + (c.r - 1) * cell, inset = cell > 6 ? 1 : 0;
    // a tap on a representation the theory has strikes with its primary (the scalar where there is one)
    if ((c.self || c.other) && c.n > 0) targets.space.push({ box: [x, y, x + cell, y + cell], pick: () => strikeWith(t, c.n / c.d) });
    ctx.globalAlpha = c.self || c.other ? 0.85 : 0.35;
    ctx.fillStyle = c.self && c.other ? mint : c.self ? mint : c.other ? orange : grid;
    ctx.fillRect(x + inset, y + inset, cell - 2 * inset, cell - 2 * inset);
    if (c.self && c.other) { ctx.fillStyle = orange; ctx.beginPath(); ctx.moveTo(x + cell - inset, y + inset); ctx.lineTo(x + cell - inset, y + cell - inset); ctx.lineTo(x + inset, y + cell - inset); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (c.lightest) { ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3); ctx.lineWidth = 1; }
    // the primary a strike puts in, circled: the cells of its h and of its h̄
    if (chosen && (c.self || c.other) && [chosen.h, chosen.hb].some((v) => Math.abs(v - c.n / c.d) < 1e-7)) {
      ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, Math.max(2.5, cell / 2 - 3), 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
    }
    // the field that starts the flow, φ₁,₃ (and its twin (m − 1, m − 2)), dashed in the flow's colour
    if (flow && c.self && ((c.r === 1 && c.s === 3) || (c.r === k.m - 1 && c.s === k.m - 2))) {
      ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5; ctx.setLineDash([3, 2]);
      ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6); ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    if (label) { ctx.font = `${label}px system-ui, sans-serif`; ctx.fillStyle = c.self || c.other ? '#0b0c0f' : css('--muted'); ctx.fillText(fracText(c.n, c.d), x + cell / 2, y + cell / 2 + label / 3); }
  }
  ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'left';
  // off the Ising model's critical point by a mass: its flow, above the ladder
  const ce = massOn(P) ? massGauge(ctx, lx0, lx1, pad + 2, P, 'ising') : null;
  // its name (or its m and series where it has none), c and how many primary fields it has, and where it flows
  const to = flow ? (flow.to ? (MINIMAL_NAMES[flow.to] ? `the ${MINIMAL_NAMES[flow.to]}` : MINIMAL.get(flow.to).name.replace(/: .*$/, '')) : 'a gapped theory (its mass)') : null;
  return `${mm.name.replace(/ \((m = [^)]*)\)/, '').replace(': ', ' · ')} · ${k.primaries} primaries${ce !== null ? ` · off T_c, c_eff = ${ce.toFixed(3)}` : ''}${to ? ` · φ₁,₃ flows it to ${to}` : ''}`;
}

// The families that run across c = 1 (ℤ_k, N = 1, W₃, the cosets, Ising ×, tricritical²): an axis of c from ½ to
// 3/2, a row for each family, the Family's row lit and its members marked; the line c = 1, where a member is a point
// of the orbifold line, and the stretch past it to 8/7, where none is known, shaded. A line through the chosen
// theory's c meets the other rows there. All 1 < c < 3/2: the same rows from c = 1 to 3/2, every one lit, each
// theory past c = 1 where its families have it (an N = 1 model also among the cosets).
const SERIES_ROWS = [['ℤ_k', 'parafermions'], ['N = 1', 'superconformal'], ['W₃', 'w3'], ['cosets', 'coset'], ['Ising ×', 'ising'], ['tricritical²', 'tt']];
const SUB = (n) => String(n).replace(/\d/g, (x) => '₀₁₂₃₄₅₆₇₈₉'[x]);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const frac = ([n, d]) => { const g = gcd(n, d); return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };
const whole = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));
// a member's controls, as the controls P name it (the coset's levels low first, l as it plays)
const effective = (P) => {
  const k = whole(P.ck, 1, 4), l = lOf(P);
  return { k: whole(P.k, 2, 9), m: mOf(P), p: whole(P.p, 4, 6), series: P.series, ck: Math.min(k, l), cl: Math.max(k, l) };
};
const chosenOf = (P) => { const e = effective(P); return SERIES[P.theory].find(({ controls }) => Object.entries(controls).every(([k, v]) => e[k] === v)); };
// a member's place: its family's row, and Ising × a minimal model's A, D and E (and the cosets by their lower
// level) a little apart
const offset = (family, controls) => (family === 'ising' ? { A: -3, D: 1, E: 5 }[controls.series] : family === 'coset' ? [0, -3, 1, 5][controls.ck] : 0);
// its name in the readout, and what it is where it is a theory met elsewhere
const seriesName = (family, c, P) => {
  if (family === 'parafermions') return `ℤ${SUB(c.k)} parafermions`;
  if (family === 'superconformal') return `N = 1, m = ${c.m}`;
  if (family === 'w3') return `W₃(${c.p}, ${c.p + 1})`;
  if (family === 'coset') return `SU(2)${SUB(c.ck)} × SU(2)${SUB(c.cl)} / SU(2)${SUB(c.ck + c.cl)}`;
  if (family === 'ising') return (PAST.get(theoryOf(P)) ?? '').replace(/:.*$/, '').replace(/ \((m = [^)]*)\)/, '');
  return 'Tricritical Ising²';
};
// where a flow past c = 1 goes, named
const flowName = ({ family, controls }) => {
  if (!family) return 'the Ising model';
  if (family === 'coset' && controls.ck <= 2) { const m = controls.cl + 2, id = `A${m}`; return `${seriesName(family, controls)} = ${controls.ck === 1 ? (MINIMAL_NAMES[id] ? `the ${MINIMAL_NAMES[id]}` : `the minimal model m = ${m}`) : `the N = 1 model m = ${m}`}`; }
  if (family !== 'ising') return seriesName(family, controls);
  const id = `I${controls.series}${controls.m}`;
  return id === 'IA3' ? 'Ising², the orbifold at R = √2' : (PAST.get(id) ?? id).replace(/:.*$/, '').replace(/ \((m = [^)]*)\)/, '');
};
const MINIMAL_NAMES = { A3: 'Ising model', A4: 'tricritical Ising model', A5: 'tetracritical Ising model', D5: 'three-state Potts model', A6: 'pentacritical Ising model', D6: 'tricritical three-state Potts model' };
const metElsewhere = (P) => {
  const { id, R } = member(P);
  if (R) return ` = the orbifold at R = √${Math.round(R * R)}`;
  if (id === 'IA3') return ' = Ising², the orbifold at R = √2';
  if (MINIMAL.has(id)) { const { m, series } = MINIMAL.get(id); return MINIMAL_NAMES[id] ? ` = the ${MINIMAL_NAMES[id]}` : ` = the minimal model m = ${m}, ${series}`; }
  if (P.theory === 'coset' && /^N/.test(id)) return ` = the N = 1 model m = ${id.slice(1)}`;
  return '';
};
const TICKS = [[0.5, '½'], [0.7, '7/10'], [0.8, '4/5'], [1, '1'], [8 / 7, '8/7'], [1.25, '5/4'], [4 / 3, '4/3'], [1.5, '3/2']];
const TICKS_ABOVE = [[1, '1'], [8 / 7, '8/7'], [6 / 5, '6/5'], [5 / 4, '5/4'], [4 / 3, '4/3'], [7 / 5, '7/5'], [1.5, '3/2']];
function drawSeries(ctx, w, h, shown) {
  // All 1 < c < 3/2: the chosen theory's controls in its first family, every row lit
  const all = shown.theory === 'allAbove', P = all ? { ...shown, ...controlsOf(shown.above) } : shown;
  const lo = all ? 1 : 0.5, past = (s) => !all || s.c[0] > s.c[1];
  const pad = 14, x0 = pad + 62, x1 = w - pad - 6, yTop = pad + 22, yBot = h - pad - 18;
  const X = (c) => x0 + ((x1 - x0) * (c - lo)) / (1.5 - lo), rowY = (i) => yTop + ((yBot - yTop) * i) / (SERIES_ROWS.length - 1);
  const at = (family, { controls, c }) => [X(c[0] / c[1]), rowY(SERIES_ROWS.findIndex(([, f]) => f === family)) + offset(family, controls)];
  ctx.font = '10px system-ui, sans-serif';
  // c = 1, and past it to 8/7, where none is known
  ctx.fillStyle = css('--grid'); ctx.globalAlpha = 0.35; ctx.fillRect(X(1), yTop - 10, X(8 / 7) - X(1), yBot - yTop + 20); ctx.globalAlpha = 1;
  ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
  ctx.save(); ctx.translate((X(1) + X(8 / 7)) / 2 + 3, (yTop + yBot) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('none known', 0, 0); ctx.restore();
  ctx.strokeStyle = css('--muted'); ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.moveTo(X(1), yTop - 10); ctx.lineTo(X(1), yBot + 10); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.textAlign = 'right';
  SERIES_ROWS.forEach(([name, family], i) => { ctx.fillStyle = css(all || family === P.theory ? '--text' : '--muted'); ctx.fillText(name, x0 - 10, rowY(i) + 3); });
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1;
  SERIES_ROWS.forEach((_, i) => { ctx.beginPath(); ctx.moveTo(X(lo), rowY(i)); ctx.lineTo(X(1.5), rowY(i)); ctx.stroke(); });
  ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
  for (const [c, text] of all ? TICKS_ABOVE : TICKS) {
    ctx.fillText(text, X(c), yBot + 18);
    ctx.beginPath(); ctx.moveTo(X(c), yBot + 6); ctx.lineTo(X(c), yBot + 9); ctx.stroke();
  }
  ctx.textAlign = 'right'; ctx.fillText('c', x0 - 10, yBot + 18); ctx.textAlign = 'center';
  const chosen = chosenOf(P), [cx, cy] = at(P.theory, chosen);
  ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.5; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(cx, yTop - 8); ctx.lineTo(cx, yBot + 4); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  // every family's members, the Family's lit (every one, for All) and labelled by its slider where there is room
  for (const [, family] of SERIES_ROWS) {
    const lit = all || family === P.theory;
    let last = -Infinity;
    for (const s of SERIES[family].filter(past)) {
      const [x, y] = at(family, s);
      targets.space.push({ x, y, pick: () => (all ? go(member({ ...P, theory: family, ...s.controls }).id) : family === P.theory ? { ...s.controls } : { theory: family, ...s.controls }) });
      ctx.fillStyle = css(lit ? '--text' : '--muted'); ctx.globalAlpha = lit ? 0.9 : 0.55;
      ctx.beginPath(); ctx.arc(x, y, lit ? 2.2 : 2, 0, 2 * Math.PI); ctx.fill();
      const label = family === 'parafermions' ? s.controls.k : family === 'w3' ? s.controls.p : family === 'superconformal' ? s.controls.m : null;
      if (family === P.theory && label != null && x - last >= 16) { ctx.globalAlpha = 0.8; ctx.fillText(String(label), x, y + 14); last = x; }
    }
  }
  ctx.globalAlpha = 1;
  // the chosen theory's RG flow (2dcft-params.js seriesFlow), to its member on these rows or off them at its c
  const flow = all ? undefined : seriesFlow(P.theory, chosen.controls);
  if (flow) {
    const [xb, yb] = flow.family ? at(flow.family, { controls: flow.controls, c: flow.c }) : [X(flow.c[0] / flow.c[1]), cy];
    ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 1.5;
    flowArrow(ctx, cx - 7, cy + (yb > cy ? 4 : yb < cy ? -4 : 3), xb + 4, yb + (yb > cy ? -5 : yb < cy ? 5 : 3), yb === cy ? -10 : -8, 5);
    ctx.lineWidth = 1;
  }
  // each ringing key of the Family's theories (of every family, for All): a glow where its member is
  const places = (all ? SERIES_ROWS.map(([, f]) => f) : [P.theory]).flatMap((family) => SERIES[family].filter(past)
    .map((s) => ({ family, s, m: member({ ...P, theory: family, ...s.controls }) })));
  for (const r of live()) for (const hit of places.filter(({ m }) => m.id === r.theory && (!m.R || Math.abs(m.R - r.R) < 1e-6))) {
    const [x, y] = at(hit.family, hit.s), glow = Math.min(1, Math.log1p(r.eps) / Math.log1p(16));
    const g = ctx.createRadialGradient(x, y, 0, x, y, 5 + 12 * glow);
    g.addColorStop(0, css('--accent-2')); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.35 + 0.65 * glow; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 5 + 12 * glow, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
  ctx.textAlign = 'left';
  if (all) { const i = KNOWN.findIndex(([id]) => id === shown.above); return `${KNOWN[i][1]} · ${i + 1} of the ${KNOWN.length} known`; }
  const to = flow === null ? ' · flows to a gapped theory' : flow ? ` · flows to ${flowName(flow)}, c = ${frac(flow.c)}` : '';
  return `${seriesName(P.theory, chosen.controls, P)} · c = ${frac(chosen.c)}${metElsewhere(P)}${to}`;
}

// The generic theory (2dcft-generic.h): c across (1 to 1000, as Central charge c goes) and the Ring temperature up, on a
// scale with the Hawking–Page point kT = 1/2π halfway up and kT = 4 at the top; each place shaded by the black hole's
// share of the ring there (blue thermal AdS to orange BTZ), at the controls' Rotation, and the line where it is half
// dashed: β_L β_R = 4π², at every c (the vacuum and its S image weigh alike there), so flat across. A turning ring's
// hotter movers are at kT, the other side colder, so the line rises with Rotation (√((1 + |Ω|)/(1 − |Ω|))/2π).
const K_HP = 1 / (2 * Math.PI), KT_TOP = 4, C_TOP = 1000;
const GENERIC_COLD = [96, 165, 250], GENERIC_HOT = [251, 146, 60];
const omegaOf = (P) => Math.max(-OMEGA_MAX, Math.min(OMEGA_MAX, P.rotation));
// the black hole's share of a ring at central charge c, kT (its hotter movers'), turning at Ω
const blackAt = (c, kT, omega) => {
  if (!(kT > 0)) return 0;
  const beta = 1 / (kT * (1 - Math.abs(omega)));
  return model.generic.ensemble(c, beta * (1 - omega), beta * (1 + omega)).black;
};
const hawkingPage = (omega) => K_HP * Math.sqrt((1 + Math.abs(omega)) / (1 - Math.abs(omega)));
let genericShade = null;
function drawGeneric(ctx, w, h, P) {
  const pad = 14, x0 = pad + 30, x1 = w - pad - 6, yTop = pad + 4, yBot = h - pad - 18;
  const X = (c) => x0 + ((x1 - x0) * Math.log(c)) / Math.log(C_TOP), cAt = (x) => Math.exp((Math.log(C_TOP) * (x - x0)) / (x1 - x0));
  const U = (kT) => kT / (kT + K_HP), uTop = U(KT_TOP);
  const Y = (kT) => yBot - ((yBot - yTop) * U(Math.min(KT_TOP, kT))) / uTop;
  const kTAt = (y) => { const u = Math.min(uTop, Math.max(0, ((yBot - y) / (yBot - yTop)) * uTop)); return (K_HP * u) / (1 - u); };
  const omega = omegaOf(P), c = chargeOf(P);
  // the shading, a cell at a time, kept until the Rotation or the size changes; drawn smoothed
  const NX = Math.max(16, Math.min(72, Math.round((x1 - x0) / 5))), NY = Math.max(12, Math.min(48, Math.round((yBot - yTop) / 4)));
  const key = `${NX} ${NY} ${omega}`;
  if (!genericShade || genericShade.key !== key) {
    const img = document.createElement('canvas'); img.width = NX; img.height = NY;
    const g = img.getContext('2d'), data = g.createImageData(NX, NY);
    for (let j = 0; j < NY; j++) {
      const u = (uTop * (NY - 1 - j + 0.5)) / NY, kT = (K_HP * u) / (1 - u);
      for (let i = 0; i < NX; i++) {
        const b = blackAt(Math.exp((Math.log(C_TOP) * (i + 0.5)) / NX), kT, omega), at = 4 * (j * NX + i);
        for (let k = 0; k < 3; k++) data.data[at + k] = Math.round(GENERIC_COLD[k] + (GENERIC_HOT[k] - GENERIC_COLD[k]) * b);
        data.data[at + 3] = Math.round(255 * (0.16 + 0.22 * b));
      }
    }
    g.putImageData(data, 0, 0);
    genericShade = { key, img };
  }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(genericShade.img, x0, yTop, x1 - x0, yBot - yTop); ctx.restore();
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted'); ctx.lineWidth = 1;
  // (each tick's label where there is room for it beside the last)
  ctx.textAlign = 'center';
  let last = -Infinity;
  for (const v of [1, 3, 10, 30, 100, 300, 1000]) {
    const x = X(v), text = v === 1 ? 'c = 1' : `${v}`, half = ctx.measureText(text).width / 2;
    ctx.beginPath(); ctx.moveTo(x, yBot); ctx.lineTo(x, yBot + 4); ctx.stroke();
    if (x - half > last + 4) { ctx.fillText(text, x, yBot + 15); last = x + half; }
  }
  ctx.textAlign = 'right';
  last = Infinity;
  for (const [v, text] of [[0, '0'], [0.05, '0.05'], [0.1, '0.1'], [0.3, '0.3'], [1, '1'], [4, '4']]) {
    const y = Y(v); ctx.beginPath(); ctx.moveTo(x0 - 4, y); ctx.lineTo(x0, y); ctx.stroke();
    if (y < last - 11) { ctx.fillText(text, x0 - 6, y + 3); last = y; }
  }
  ctx.save(); ctx.translate(pad - 4, (yTop + yBot) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('kT, quanta', 0, 0); ctx.restore();
  // the Hawking–Page line, where the black hole is half the ring
  // (and the two phases named above and under it, where they clear its label)
  const hp = hawkingPage(omega), yHP = hp <= KT_TOP ? Y(hp) : -Infinity;
  if (hp <= KT_TOP) {
    ctx.strokeStyle = css('--text'); ctx.globalAlpha = 0.7; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x0, yHP); ctx.lineTo(x1, yHP); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    // (its label on the side away from the controls' place)
    const right = X(c) < (x0 + x1) / 2;
    ctx.fillStyle = css('--text'); ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(omega ? `Hawking–Page, kT = ${hp.toFixed(3)}` : 'Hawking–Page, kT = 1/2π', right ? x1 - 4 : x0 + 6, yHP - 4);
  }
  ctx.fillStyle = css('--text'); ctx.textAlign = 'left'; ctx.globalAlpha = 0.85;
  const wide = x1 - x0 > 300;
  if (yHP - 4 - (yTop + 12) > 13) ctx.fillText(wide ? 'a BTZ black hole: Cardy’s primaries' : 'a black hole', x0 + 6, yTop + 12);
  if (yBot - 6 - yHP > 13) ctx.fillText(wide ? 'thermal AdS₃: the vacuum’s family' : 'thermal AdS', x0 + 6, yBot - 6);
  ctx.globalAlpha = 1;
  targets.space.push({ box: [x0, yTop, x1, yBot], pick: (x, y) => ({ charge: Number(cAt(x).toPrecision(3)), ringTemp: Math.round(100 * kTAt(y)) / 100 }) });
  // the controls' place, and a glow there for each of the theory's ringing keys (they glide to its c)
  const cx = X(c), cy = Y(P.ringTemp);
  for (const r of live()) {
    if (r.theory !== 'generic') continue;
    const glow = Math.min(1, Math.log1p(r.eps) / Math.log1p(16)), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 5 + 12 * glow);
    g.addColorStop(0, css('--accent-2')); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.35 + 0.65 * glow; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 5 + 12 * glow, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1;
  const b = blackAt(c, P.ringTemp, omega);
  return `the generic theory, c = ${cText(c)} · ${P.ringTemp > 0 ? `kT = ${P.ringTemp.toFixed(2)}: ${blackText(b)}` : 'a cold ring: thermal AdS'} · Hawking–Page at ${hp.toFixed(3)}`;
}

animate(() => {
  const { ctx, w, h } = fit($('#space'));
  ctx.clearRect(0, 0, w, h);
  spaceHands.begin(ctx);
  const P = shell.P;
  targets.space = [];
  $('#space-read').textContent = P.theory === 'generic' ? drawGeneric(ctx, w, h, P) : BELOW_BRANCHES.includes(branchOf(P)) ? drawMinimal(ctx, w, h, P) : C1_BRANCHES.includes(branchOf(P)) ? drawModuli(ctx, w, h, P) : drawSeries(ctx, w, h, P);
  for (const { pick, ...t } of targets.space) spaceHands.choice({ name: t.box && P.theory !== 'generic' ? 'a primary' : 'a theory', ...t, params: [], set: pick });
}, $('#space'));

// ---- The energy round the last key's ring (String and Ring draw it) -------------------------------------
// energyAt(σ), 0–1 (1 at the hardest strike's fresh peak) at σ round the ring from where it was struck, a turn a
// second since the strike: a probe's energy is its family's density (2dcft-sheet.js probeDensity), leaving where it
// struck both ways at v, as the engine has it now (cooled), pulseAt(σ) alone; a warm ring's own heat, and a heated or
// quenched ring's energy where heat shows (heatGlow), even round it (glow). Each view keeps its own (by).
const pulses = {};
function energyRound(ring, beta, P, heatGlow, by) {
  const t = ring.theory, R = onLine(t) ? ring.R : 1, since = (now() - struck.at) * 2 * Math.PI;
  const operator = ring.probe !== 'heat' && ring.probe !== 'quench';
  const note = operator ? model.probeNote(ring.probe, t, R, ring.primary) : model.gapOf(t, R);
  const full = (P.energy * note) / (2 * Math.PI); // the hardest strike's energy, spread round the ring
  const glowOf = (rho) => 1 - Math.exp(-rho / full);
  let pulse = null, glow = 0, peak = 1;
  if (operator) {
    const field = ring.probe === 'primary' ? struckField('primary', t, R, ring.primary) : null, was = pulses[by];
    const c = t === 'generic' ? ring.c ?? chargeOf(P) : cOf(t); // (Λ's shape is c's)
    const delta = ring.probe === 'lightest' || field ? note : 2, base = `${ring.probe} ${t} ${R.toFixed(4)} ${P.pulse} ${field ? `${field.h} ${field.hb} ${field.pair}` : ''} ${ring.probe === 'lambda' ? c : ''}`, key = `${base} ${(Math.round((ring.cooled || 0) * 20) / 20).toFixed(2)}`;
    if (!was || was.key !== key) {
      const fresh = was?.base === base ? was.fresh : probeDensity(ring.probe, delta, note, P.pulse, 0, { G: 256, c }, field);
      const top = fresh.mean > 0 ? Math.max(...fresh.left.map((v, i) => v + fresh.right[i])) / fresh.mean : 1;
      pulses[by] = { key, base, fresh, top, ...probeDensity(ring.probe, delta, note, P.pulse, Math.round((ring.cooled || 0) * 20) / 20, { G: 256, c }, field) };
    }
    pulse = pulses[by];
    peak = P.energy * note * pulse.top;
    if (beta < Infinity && !field) glow = glowOf(model.ensemble(t, R, beta, ring.omega || 0, ring.flux ?? 0, ring.c).mean / (2 * Math.PI));
  } else if (heatGlow) glow = glowOf((ring.eps * note) / (2 * Math.PI));
  const E = ring.eps * note;
  const lookup = (v, x) => { const n = v.length, y = ((((x / (2 * Math.PI)) % 1) + 1) % 1) * n, i = Math.floor(y), f = y - i; return v[i % n] * (1 - f) + v[(i + 1) % n] * f; };
  const pulseAt = (sigma) => (pulse && since >= 0 && pulse.mean > 0 ? Math.min(1, (E * (lookup(pulse.left, sigma + since) + lookup(pulse.right, sigma - since))) / (pulse.mean * peak)) : 0);
  const energyAt = (sigma) => Math.max(glow, pulseAt(sigma));
  return { energyAt, pulseAt, operator, note, glow };
}

// ---- Ring: the last key's ring from above ---------------------------------------------------------------
// Where it is struck and where it is heard, how hot it is, how it turns, the flux through it and, under a mass, its
// correlation length. The strike point is at the top (an operator's; heat and a quench take the whole ring); the right
// pickup listens Right pickup round the ring from it clockwise, the left Left pickup anticlockwise: drag either, or tap
// the ring where one should go (the right half for the right). The ring is coloured by its temperature, blue when cold through violet to orange (kT in quanta of the note, up to
// 4), and a probe's energy runs round it in white, a turn a second, as in String. Arrows: Rotation, clockwise for the spin
// it favours. Ticks: one correlation length ξ = 1/m apart (mL of them round the ring). A quench's light cone, in white
// inside the ring, spreads from halfway between the pickups to them. The boundary conditions are drawn where they act,
// and changed there (below). Below the ring: its energy over the last ten seconds.
const HOT = [[96, 165, 250], [167, 139, 250], [251, 146, 60]]; // blue, violet, orange
const hotColour = (kT) => {
  const u = 2 * Math.min(1, Math.log1p(Math.max(0, kT)) / Math.log1p(4)), i = Math.min(1, Math.floor(u)), f = u - i;
  return `rgb(${HOT[i].map((a, k) => Math.round(a + (HOT[i + 1][k] - a) * f)).join(', ')})`;
};
// The boundary conditions, drawn where they act and changed there: an open strip's ends a and b at its cut, and the
// boundary state |B⟩ a quench lets the ring go from in its middle (and as a dashed ring round it, until the strike lets
// it go). Each tag is the controls', which a ringing ring follows (2dcft-engine.cpp CftEngine::follow). A
// brane on the two lines is a small dial of its target at its end (the circle; the orbifold's segment, its upper half,
// its fixed points the ends, as String draws them), its place the angle φ = X/R round it, from the right anticlockwise
// (Brane position): a Dirichlet brane a needle to φ, a Neumann brane the whole rim lit with its Wilson line θ a ring on
// it. Drag a dial round to move its brane, and tap a brane's tag for the other kind (the orbifold's ends are of one
// kind: either tag turns both). On a minimal model a tag names the boundary state: tap it, or › for the next and ‹ for
// the one before.
const TAG_H = 18, TAG_STEP = 15;
const tagWidth = (ctx, text, steps) => { ctx.font = '11px system-ui, sans-serif'; return ctx.measureText(text).width + 14 + (steps ? 2 * TAG_STEP : 0); };
// a tag: its text in a box beside x (align: 'right' ends it there, 'left' starts it there, 'center' centres it), centred
// on y; a tap on its text sets the controls tap() gives, on ‹ and › either side of it step(±1)'s
function ringTag(ctx, x, y, text, align, { tap = null, step = null, tagged = [] } = {}) {
  const steps = !!step, bw = tagWidth(ctx, text, steps), l = align === 'right' ? x - bw : align === 'center' ? x - bw / 2 : x, t = y - TAG_H / 2;
  const acts = tap || step;
  ctx.save();
  ctx.fillStyle = css('--panel'); ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.roundRect(l + 0.5, t + 0.5, bw - 1, TAG_H - 1, TAG_H / 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = acts ? css('--accent-2') : css('--line');
  ctx.stroke();
  ctx.fillStyle = css('--text'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, l + bw / 2, y + 0.5);
  if (steps) {
    ctx.fillStyle = css('--accent-2'); ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('‹', l + TAG_STEP / 2 + 2, y); ctx.fillText('›', l + bw - TAG_STEP / 2 - 2, y);
    ringHands.choice({ box: [l - 4, t - 5, l + TAG_STEP + 2, t + TAG_H + 5], params: tagged, set: () => step(-1) });
    ringHands.choice({ box: [l + bw - TAG_STEP - 2, t - 5, l + bw + 4, t + TAG_H + 5], params: tagged, set: () => step(1) });
  }
  if (acts) ringHands.choice({ box: [l + (steps ? TAG_STEP + 2 : -4), t - 5, l + bw - (steps ? TAG_STEP + 2 : -4), t + TAG_H + 5], params: tagged, set: tap ?? (() => step(1)) });
  ctx.restore();
}
// a brane on a dial of its target, centred at (x, y), radius r; a drag round it sets the controls turn(φ°) gives (0 to
// 180°, the upper half: past either end, the nearer end)
function ringDial(ctx, x, y, r, end, orbifold, { turn, turned } = {}) {
  const phi = Math.PI * Math.max(0, Math.min(1, end.at)), [px, py] = [x + r * Math.cos(phi), y - r * Math.sin(phi)];
  const rim = () => { ctx.beginPath(); if (orbifold) ctx.arc(x, y, r, Math.PI, 2 * Math.PI); else ctx.arc(x, y, r, 0, 2 * Math.PI); };
  ctx.save();
  ctx.strokeStyle = css('--muted'); ctx.lineWidth = 1.5; rim(); ctx.stroke();
  if (orbifold) { ctx.fillStyle = css('--muted'); for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.arc(x + r * Math.cos(a), y, 2, 0, 2 * Math.PI); ctx.fill(); } }
  ctx.strokeStyle = css('--accent-2');
  if (end.neumann) { ctx.lineWidth = 3; rim(); ctx.stroke(); } // (wrapped round it)
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = end.neumann ? css('--panel') : css('--accent-2');
  ctx.beginPath(); ctx.arc(px, py, 3, 0, 2 * Math.PI); ctx.fill(); if (end.neumann) ctx.stroke();
  ctx.restore();
  if (turn) {
    ringHands.handle({ x: px, y: py, params: turned, area: (ax, ay) => Math.hypot(ax - x, ay - y) <= r + 9, set: (nx, ny) => {
      const a = (Math.atan2(y - ny, nx - x) * 180) / Math.PI;
      return turn(a >= 0 ? Math.round(a) : a > -90 ? 0 : 180);
    } });
  }
}
// What the view shows of the boundary conditions, from the controls: ends (a strip's a and b) or all (a quench's one
// boundary state), each with the controls it sets, drawn as the ring is: an S-dual quench is a strip with its state at
// both ends, and an S-dual strip (a, a) a quench of a. None where the ring
// drawn is not the controls' kind of strike, or is another theory's.
// (a strip's ends, End a and End b in The ring; a quench's boundary state, in The key)
const END_A = { brane: 'braneA', place: 'placeA', at: 'braneAtA', r: 'cardyRA', s: 'cardySA' }, END_B = { brane: 'braneB', place: 'placeB', at: 'braneAtB', r: 'cardyRB', s: 'cardySB' };
const QUENCH = { brane: 'brane', place: 'place', at: 'braneAt', r: 'cardyR', s: 'cardyS' };
function boundaryShown(P, ring) {
  const t = ring.theory;
  if (t !== theoryOf(P) || ring.mass || ring.gauge) return null;
  const keysB = t === 'orbifold' ? { ...END_B, brane: 'braneA' } : END_B;
  if (opened(P)) {
    const { a, b } = stripEnds(P), kept = model.stripKept(t, a, b);
    if (ring.strip) return { ends: [{ end: kept.a, keys: [END_A] }, { end: kept.b, keys: [keysB] }], quench: false };
    if (ring.probe === 'quench') return { all: { end: kept.a, keys: [END_A] }, quench: false }; // (its end b is its end a: 2dcft-params.js stripEnds)
    return null;
  }
  if (probeOf(P) !== 'quench') return null;
  const B = keptQuench(P);
  if (ring.strip) return { ends: [{ end: B, keys: [QUENCH] }, { end: B, keys: [QUENCH] }], quench: true };
  if (ring.probe === 'quench') return { all: { end: B, keys: [QUENCH] }, quench: true };
  return null;
}
// what a slot's tag and dial do: on the lines its tag turns the brane to the other kind, and its dial moves it (not a
// quench's on the circle, where every point is alike); on a minimal model its tag steps through the boundary states
function slotActions(P, t, slot, quench) {
  const every = (key, v) => Object.fromEntries(slot.keys.map((k) => [k[key], v])), ids = (...keys) => keys.flatMap((key) => slot.keys.map((k) => k[key]));
  if (onLine(t)) {
    return {
      tagged: ids('brane'), tap: () => every('brane', slot.end.neumann ? 'dirichlet' : 'neumann'),
      // (on the orbifold turning it frees a brane stuck at a fixed point; in the S-dual channel, where it is stuck, it goes
      // to the nearer one)
      turned: t === 'orbifold' ? ids('at', 'place') : ids('at'),
      turn: quench && t === 'circle' ? null : t !== 'orbifold' ? (deg) => every('at', deg)
        : dualOn(P) ? (deg) => every('place', deg > 90 ? 'pi' : 'zero') : (deg) => ({ ...every('at', deg), ...every('place', 'free') }),
    };
  }
  if (!/^[ADE]\d+$/.test(t)) return {}; // (past c = 1 the identity's alone)
  return {
    tagged: ids('r', 's'), step: (d) => {
      const list = boundaryStates(shell.P, quench), i = list.findIndex((k) => k.r === slot.end.r && k.s === slot.end.s), next = list[(((i < 0 ? 0 : i + d) % list.length) + list.length) % list.length];
      return { ...every('r', next.r), ...every('s', next.s) };
    },
  };
}
// a slot's name on its tag: a brane by its kind and place (a quench's on the circle by its kind alone)
const slotText = (t, end, quench) => (quench && t === 'circle' ? (end.neumann ? 'Neumann' : 'Dirichlet') : /^[ADE]\d+$/.test(t) || onLine(t) ? endName(t, end, true) : 'the identity’s');
// Mode: Fusion, the last thing said: a × b, and what the ring answered (… until it has)
const saidText = (t) => `${keyName(t, said.a)} × ${keyName(t, said.b)} → ${said.c ? keyName(t, said.c) : '…'}`;
// Mode: Fusion, under the ring: the strike's fusion, a × b, and a bar of all it can make, each as wide as its odds, with
// the one the ring answered with filled; before the first strike, what to do
function drawFusion(ctx, box, t) {
  const W = box.r - box.l, name = (k) => keyName(t, k);
  ctx.save();
  ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = css('--muted');
  if (!said || said.t !== t) {
    const text = !model.fuses(t) ? 'its fusion rules are not built here: the ring gives no answer' : 'the ring holds 𝟙: strike a key, and it answers';
    ctx.fillText(text, box.l + 4, (box.t + box.b) / 2 + 4, W - 8); ctx.restore(); return;
  }
  const { c, odds } = said, hit = c && odds.find((o) => samePrimary(o, c));
  ctx.fillStyle = css('--text');
  ctx.fillText(saidText(t), box.l + 1, box.t + 7);
  if (hit) { ctx.fillStyle = css('--muted'); ctx.textAlign = 'right'; ctx.fillText(`${(100 * hit.p).toFixed(hit.p < 0.0995 ? 1 : 0)} %`, box.r - 1, box.t + 7); }
  const top = box.t + 12, H = box.b - top;
  let x = box.l;
  ctx.textAlign = 'center';
  for (const o of odds) {
    const wide = W * o.p, lit = o === hit;
    ctx.fillStyle = lit ? css('--accent') : css('--grid');
    ctx.fillRect(x + 0.5, top, Math.max(0.5, wide - 1), H);
    const label = name(o);
    if (ctx.measureText(label).width < wide - 4) { ctx.fillStyle = lit ? '#0b0c0f' : css('--text'); ctx.fillText(label, x + wide / 2, top + H / 2 + 4); }
    x += wide;
  }
  ctx.restore();
}
// Mode: Canon, under the ring: the last seconds and the next, now in the middle: your notes, each as long as it was held and as
// high as it sounded, and the ring's, still to come and as they sound
function drawRoll(ctx, box) {
  const mid = (box.l + box.r) / 2, per = (box.r - mid) / ROLL_S, t0 = now();
  const seen = roll.filter((n) => n.at < t0 + ROLL_S && n.at + (n.length ?? t0 - n.at) > t0 - ROLL_S);
  ctx.save();
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1; ctx.strokeRect(box.l, box.t, box.r - box.l, box.b - box.t);
  ctx.fillStyle = css('--grid'); ctx.fillRect(mid, box.t, 1, box.b - box.t);
  ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = css('--muted'); ctx.textAlign = 'left';
  if (!seen.length) { ctx.fillText('play a phrase, and pause: the ring gives it back', box.l + 4, (box.t + box.b) / 2 + 4, box.r - box.l - 8); ctx.restore(); return; }
  const oct = seen.flatMap((n) => [Math.log2(n.f), Math.log2(climbed(n, n.length ?? 0))]), lo = Math.min(...oct), hi = Math.max(...oct, lo + 1);
  ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${ROLL_S} s ahead`, box.r - 4, box.t + 11);
  ctx.textAlign = 'left'; ctx.fillStyle = css('--text'); ctx.fillText('you', box.l + 4, box.t + 11);
  ctx.fillStyle = css('--accent'); ctx.fillText('the ring', box.l + 26, box.t + 11);
  const top = box.t + 18, y = (f) => box.b - 5 - ((box.b - top - 5) * (Math.log2(f) - lo)) / (hi - lo);
  ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const n of seen) {
    const long = n.length ?? Math.max(0, t0 - n.at), sounding = n.at <= t0 && n.at + long >= t0;
    ctx.strokeStyle = css(n.ring ? '--accent' : '--text'); ctx.globalAlpha = sounding ? 1 : 0.55;
    ctx.beginPath();
    for (let i = 0; i <= (n.climb ? 12 : 1); i++) { const t = (long * i) / (n.climb ? 12 : 1), x = mid + (n.at + t - t0) * per; if (i) ctx.lineTo(x + 0.01, y(climbed(n, t))); else ctx.moveTo(x, y(climbed(n, t))); }
    ctx.stroke();
  }
  ctx.restore();
}
// Mode: Mirror, under the ring: the torus the last strike's ring sweeps, L across and its inverse temperature up, with the
// ring along the bottom and the loop that answers it in mint; and beside it how far off the answer is
const TURN_SAID = { s: 'S: the loop up it', st: 'ST: the diagonal', sti: 'ST⁻¹: the other diagonal', t: 'T-dual' };
function drawTorus(ctx, box, t) {
  const turn = turnOf(shell.P), H = box.b - box.t - 12;
  ctx.save();
  ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = css('--muted');
  if (!torus || torus.turn !== turn) { ctx.fillText('strike a key: the same torus, turned, answers', box.l + 4, (box.t + box.b) / 2 + 4, box.r - box.l - 8); ctx.restore(); return; }
  const on = now() >= torus.at, up = 12 * Math.log2(torus.to / torus.f);
  let x = box.l + 4;
  if (torus.y > 0) {
    // (to scale, within a third of the width: one hotter or colder than fits is drawn at the edge of it)
    const most = (box.r - box.l) / 3, y = Math.max(H / most, Math.min(H / 6, torus.y)), W = Math.min(most, H / y), h = Math.min(H, W * y), top = box.b - 6 - h, base = box.b - 6;
    const line = (x0, y0, x1, y1, colour, wide) => { ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1; ctx.strokeRect(x, top, W, h);
    line(x, base, x + W, base, css('--text'), 2.5);
    ctx.globalAlpha = on ? 1 : 0.5;
    if (turn === 's') line(x, base, x, top, css('--accent'), 2.5);
    else if (turn === 'st') line(x, base, x + W, top, css('--accent'), 2.5);
    else line(x + W, base, x, top, css('--accent'), 2.5);
    ctx.globalAlpha = 1;
    x += W + 12;
  }
  const wide = box.r - x - 2, { probe, primary: q } = strikeOf(shell.P);
  // (by T-duality: a vertex operator and its partner; a twist field, or T + T̄ where m = n = 0, its own)
  const own = probe === 'energy' ? 'T + T̄' : { sigma: 'σ', tau: 'τ' }[q.sector];
  ctx.fillStyle = css('--text'); ctx.fillText(torus.y > 0 ? `the ring, ${torus.f.toFixed(1)} Hz · β = ${torus.y.toFixed(2)} L/v` : `${own ?? `(${q.m}, ${q.n})`}, ${torus.f.toFixed(1)} Hz`, x, box.t + 16, wide);
  ctx.fillStyle = css('--accent'); ctx.fillText(`${torus.y > 0 ? TURN_SAID[turn] : `T-dual ${own ?? `(${q.n}, ${q.m})`}`}, ${torus.to.toFixed(1)} Hz`, x, box.t + 32, wide);
  ctx.fillStyle = css('--muted'); ctx.fillText(`${up < -0.005 ? '−' : '+'}${Math.abs(up).toFixed(2)} semitones`, x, box.t + 48, wide);
  ctx.restore();
}
const ringTrace = [];
let ringSpin = 0, ringLast = now(), ringGeom = null;
// the angle of a point from the top, clockwise, in degrees (−180 … 180)
const angleOf = (x, y) => (Math.atan2(x - ringGeom.cx, ringGeom.cy - y) * 180) / Math.PI;
animate(() => {
  const cv = $('#ring'), { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  ringHands.begin(ctx);
  const { ring, beta, kT } = playing(), P = inNote(shell.P, ring), t = ring.theory, dt = Math.min(0.1, now() - ringLast);
  ringLast = now();
  const strip = Math.round(canon(shell.P) || mirroring(shell.P) ? Math.max(44, Math.min(96, h * 0.3)) : Math.max(26, Math.min(48, h * 0.18))), cx = w / 2, cy = (h - strip) / 2 + 2;
  const R = Math.max(14, Math.min(w * 0.36, (h - strip) / 2 - 24));
  ringGeom = { cx, cy, R };
  // the ring's temperature: a heated ring's, or the warm ring an operator strikes (Ring temperature)
  const heated = ring.probe === 'heat' || ring.probe === 'quench';
  const temp = heated ? (ring.live ? ring.kT : kT) ?? 0 : (beta < Infinity ? P.ringTemp : 0);
  const colour = hotColour(temp);
  ctx.save();
  ctx.shadowColor = colour; ctx.shadowBlur = 3 + 16 * Math.min(1, Math.log1p(temp) / Math.log1p(4));
  ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.globalAlpha = ring.live ? 1 : 0.55;
  // a strip: the ring cut open at the bottom, end a on the left of the cut and end b on the right (on the lines it stops
  // short of each end's dial)
  const DIAL = 11, cut = ring.strip ? Math.min(0.6, (onLine(t) ? 26 : 16) / R) : 0, short = ring.strip && onLine(t) ? DIAL / R : 0;
  // (a pickup lives on the strip: its 0 to 180° run from the strip's middle, at the top, to an end, drawn on the arc that
  // stops at a and b, and dragged there: past an end there is no strip)
  ringGeom.span = (Math.PI - cut - short) / Math.PI;
  ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI / 2 + cut + short, Math.PI / 2 - cut - short + 2 * Math.PI); ctx.stroke();
  ctx.restore();
  // the boundary conditions (as the controls name them, where the view shows them: boundaryShown)
  const shown = R >= 40 ? boundaryShown(P, ring) : null;
  if (ring.strip) {
    for (const [i, sgn, name] of [[0, 1, 'a'], [1, -1, 'b']]) {
      const ang = Math.PI / 2 + sgn * cut, ex = cx + R * Math.cos(ang), ey = cy + R * Math.sin(ang);
      const slot = shown?.ends[i], end = slot ? slot.end : ring.strip[name], acts = slot ? slotActions(P, t, slot, shown.quench) : {};
      if (onLine(t)) ringDial(ctx, ex, ey, DIAL, end, t === 'orbifold', acts);
      else { ctx.fillStyle = css('--accent-2'); ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, 2 * Math.PI); ctx.fill(); }
      if (R >= 40) ringTag(ctx, ex - sgn * (onLine(t) ? DIAL + 5 : 9), ey + 13, `${name}: ${slotText(t, end, shown?.quench)}`, sgn > 0 ? 'right' : 'left', acts);
    }
  }
  // a quench: held all round in its boundary state, until the strike lets it go
  if (ring.probe === 'quench' && !ring.strip) {
    const held = ring.live ? Math.max(0, 1 - (now() - struck.at) / 0.6) : 1;
    if (held > 0) {
      ctx.save(); ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.75 * held;
      ctx.beginPath(); ctx.arc(cx, cy, R - 7, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
    }
  }
  // a probe's energy running round it, white (its heat is the colour)
  const { pulseAt, operator } = energyRound(ring, beta, P, false, 'ring'), N = 180;
  if (ring.live && operator) {
    ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff';
    for (let i = 0; i < N; i++) {
      const e = Math.sqrt(pulseAt((2 * Math.PI * (i + 0.5)) / N)); // (brighter than String's: a soft strike shows)
      if (e < 0.1) continue;
      ctx.globalAlpha = Math.min(1, 1.2 * e);
      ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2 + (2 * Math.PI * i) / N, -Math.PI / 2 + (2 * Math.PI * (i + 1)) / N); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
  const on = (sigma, r = R) => [cx + r * Math.sin(sigma), cy - r * Math.cos(sigma)];
  // turning: arrows round it, moving with the rim
  const omega = ring.omega || 0;
  ringSpin += dt * 2 * Math.PI * 0.25 * omega;
  if (Math.abs(omega) > 0.005) {
    ctx.strokeStyle = css('--muted'); ctx.fillStyle = css('--muted'); ctx.lineWidth = 1.5;
    const sgn = Math.sign(omega), rr = R + 13;
    for (let k = 0; k < 6; k++) {
      const a0 = ringSpin + (k * Math.PI) / 3, a1 = a0 + 0.35 * sgn;
      ctx.beginPath(); ctx.arc(cx, cy, rr, a0 - Math.PI / 2, a1 - Math.PI / 2, sgn < 0); ctx.stroke();
      const [tx, ty] = on(a1, rr), ux = Math.cos(a1) * sgn, uy = Math.sin(a1) * sgn;
      ctx.beginPath(); ctx.moveTo(tx + 6 * ux, ty + 6 * uy); ctx.lineTo(tx - 3 * uy, ty + 3 * ux); ctx.lineTo(tx + 3 * uy, ty - 3 * ux); ctx.fill();
    }
  }
  // under a mass: a tick each correlation length round it, mL = 2π|μ| of them
  const mu = Math.abs(ring.mass || 0);
  if (mu > 0) {
    ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
    for (let k = 0; k / mu < 2 * Math.PI - 0.5 / mu; k++) {
      const [ax, ay] = on(k / mu, R - 9), [bx, by] = on(k / mu, R - 4);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // a flux through it, at the centre
  const threaded = t === 'circle' && !(ring.mass > 0) && model.fluxOf(ring.flux ?? 0) > 0;
  const rf = Math.min(14, R * 0.22);
  if (threaded) {
    ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, rf, 0, 2 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#a78bfa'; ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, 2 * Math.PI); ctx.fill();
  }
  // the note it is sized to
  ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = css('--text');
  // (its frequency too, where the ring is wide enough to hold it clear of a pickup on its rim)
  // (in Fusion the primary it sounds: an answer has no key of its own to name)
  const one = fusing(shell.P) && ring.live ? keyName(t, saidField(t, ring.R, ring)) : noteName(focus), label = `${one} · ${ring.f.toFixed(1)} Hz`;
  ctx.fillText(ctx.measureText(label).width <= 2 * R - 28 ? label : one, cx, threaded ? cy - rf - 6 : cy + 4);
  ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = css('--muted');
  if (threaded) ctx.fillText(`Φ = ${(ring.flux ?? 0).toFixed(2)} Φ₀`, cx, cy + rf + 14);
  // a quench's boundary state, under the note (a brane on the orbifold with its dial), inside the ring where it fits,
  // else under it
  if (shown?.all) {
    const slot = shown.all, acts = slotActions(P, t, slot, shown.quench), text = `|B⟩: ${slotText(t, slot.end, shown.quench)}`;
    const dial = onLine(t) && acts.turn, tw = tagWidth(ctx, text, !!acts.step), gw = tw + (dial ? 2 * DIAL + 6 : 0);
    const inside = threaded ? cy + rf + 32 : cy + 24, fits = gw <= 2 * Math.sqrt(Math.max(0, (R - 9) ** 2 - (inside - cy + TAG_H / 2 + 2) ** 2));
    const ty = fits ? inside : cy + R + 14;
    if (dial) ringDial(ctx, cx - gw / 2 + DIAL, ty + (t === 'orbifold' ? DIAL / 2 : 0), DIAL, slot.end, t === 'orbifold', acts);
    ringTag(ctx, cx + gw / 2, ty, text, 'right', acts);
  }
  ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
  // the strike, and the pickups: the right Right pickup clockwise from it, the left Left pickup anticlockwise
  const pk = pickupsOf(P, ring.probe), thL = (pk.atL * Math.PI) / 180, thR = (pk.atR * Math.PI) / 180, [sx, sy] = on(0);
  // a quench's light cone (Light cone, slowed: 2dcft-engine.cpp quenchCorrelation): from halfway between the pickups
  // the shorter way round, a pair each way at the slowed v, a quarter of the ring in Light cone's time, inside the
  // ring; it meets them at t* = Tθ/π, and fades a second after
  const apart = Math.min(thL + thR, 2 * Math.PI - thL - thR), T = P.lightCone ?? 0;
  let cone = '';
  if (ring.live && ring.probe === 'quench' && !ring.dual && !ring.strip && apart > 0 && T >= 0.025) {
    const ts = now() - struck.at, tStar = (T * apart) / Math.PI, mid = (thR - thL) / 2 + (thL + thR > Math.PI ? Math.PI : 0);
    const s = Math.min(apart / 2, (Math.PI / 2) * (ts / T)), fade = Math.max(0, Math.min(1, 2 + tStar - ts));
    if (fade > 0 && s > 0) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85 * fade;
      ctx.beginPath(); ctx.arc(cx, cy, R - 10, mid - s - Math.PI / 2, mid + s - Math.PI / 2); ctx.stroke();
      for (const e of [mid - s, mid + s]) { const [ax, ay] = on(e, R - 15), [bx, by] = on(e, R - 5); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    cone = ts < tStar ? ` · its light cone meets them ${tStar.toFixed(2)} s after the strike` : ' · they are inside its light cone';
  }
  if (operator) { ctx.fillStyle = css('--accent-2'); ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 2 * Math.PI); ctx.fill(); }
  ctx.font = '600 11px system-ui, sans-serif';
  // (each dragged round, or put where the ring is tapped, 0 to 180° each: the right half of the ring the right pickup's,
  // the left half the left's; a dragged one takes its nearer end when the pointer crosses the top or the bottom. With
  // Pickups on Duplicate or Mirrored either drags the left, and the right follows it. On a strip, the arc between the
  // middle and an end is the pickup's 0 to 180°: no further)
  const linked = P.pickupLink === 'duplicate' || P.pickupLink === 'mirrored', { span } = ringGeom;
  for (const [name, sigma] of [['L', -thL * span], ['R', thR * span]]) {
    const [x, y] = on(sigma), near = Math.abs(sigma) < 0.2 && operator, sgn = name === 'L' ? -1 : 1;
    ringHands.handle({ id: `pickup${name}`, x, y, params: [linked ? 'pickupL' : `pickup${name}`],
      area: (ax, ay) => Math.abs(Math.hypot(ax - cx, ay - cy) - R) <= 16 && (angleOf(ax, ay) >= 0) === (sgn > 0),
      set: (nx, ny) => { const a = angleOf(nx, ny), v = (linked ? Math.abs(a) : sgn * a) / (span || 1); return { [linked ? 'pickupL' : `pickup${name}`]: v > 180 ? 180 : v >= 0 ? Math.round(v) : v > -90 ? 0 : 180 }; } });
    ctx.fillStyle = css('--accent'); ctx.strokeStyle = '#0b0c0f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    // (beside each other at the top, each to its own side)
    const both = pk.atL < 8 && pk.atR < 8, [tx, ty] = on(both ? (name === 'L' ? -0.25 : 0.25) : sigma, R + (near ? 20 : 16));
    ctx.fillText(name, tx, ty + 4);
  }
  if (operator) { ctx.fillStyle = css('--accent-2'); ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('strike', sx, sy + 22); }
  // its energy over the last ten seconds (quanta of the note); in Fusion, what the ring was asked and what it answered; in
  // Canon, the phrase and its answer; in Mirror, the strike's torus and the loop that answers it
  ringTrace.push({ at: now(), eps: ring.live ? ring.eps : 0 });
  while (ringTrace.length && ringTrace[0].at < now() - 10) ringTrace.shift();
  const box = { l: 8, r: w - 8, t: h - strip + 4, b: h - 4 };
  if (fusing(shell.P)) drawFusion(ctx, box, t);
  else if (canon(shell.P)) drawRoll(ctx, box);
  else if (mirroring(shell.P) && t !== 'generic') drawTorus(ctx, box, t);
  else {
    const top = Math.max(P.energy, ...ringTrace.map((p) => p.eps)) * 1.1;
    ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1; ctx.strokeRect(box.l, box.t, box.r - box.l, box.b - box.t);
    ctx.strokeStyle = colour; ctx.lineWidth = 1.5; ctx.beginPath();
    ringTrace.forEach((p, i) => { const x = box.r - ((box.r - box.l) * (now() - p.at)) / 10, y = box.b - ((box.b - box.t) * p.eps) / top; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.fillStyle = css('--muted'); ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('energy, the last 10 s', box.l + 4, box.t + 11);
    ctx.textAlign = 'right'; ctx.fillText(`${top.toFixed(1)} quanta`, box.r - 4, box.t + 11);
    ctx.textAlign = 'left';
  }
  const what = (ring.dual ? 'S-dual, ' : '') + (ring.strip ? 'a strip, heated' : ring.probe === 'heat' ? 'heated' : ring.probe === 'quench' ? `quenched from ${quenchName(t, ring.boundary)}` : `${probeName(ring)} at the top`);
  const turning = Math.abs(omega) > 0.005 ? ` · turning at ${(omega * 100).toFixed(0)} % of v` : '';
  const xi = mu > 0 ? ` · mL = ${(2 * Math.PI * mu).toFixed(2)}` : '';
  $('#ring-read').textContent = `${fusing(shell.P) && said?.t === t ? saidText(t) : noteName(focus)} · ${what} · ${temp > 0 ? `kT = ${temp.toFixed(2)} quanta` : 'cold'} · ${ring.strip ? 'both pickups hear it alike' : heard(ring, P)}${cone}${turning}${xi}`;
}, $('#ring'));
// what each pickup hears, for the readout: where it sits, and what it reads (an operator's ring)
const READ_NAME = { dt: '∂ₜO', dth: '∂_θO', d: '∂O', db: '∂̄O' }, EAR_NAME = { tmt: 'T − T̄', t: 'T', tb: 'T̄', mod: '∂X∂̄X', j: '∂X', jb: '∂̄X', eps: 'ε' };
function heard(ring, P) {
  const op = ring.probe !== 'heat' && ring.probe !== 'quench', pk = pickupsOf(P, ring.probe);
  const one = (side, at) => {
    const ear = op ? EAR_NAME[pk[`ear${side}`]] : null, read = op ? READ_NAME[pk[`read${side}`]] : null, minus = side === 'R' && pk.flipR ? '−' : '';
    const what = ear && read ? ` reads ${minus}${read.replace('O', ear)}` : ear ? ` reads ${minus}${ear}` : read ? ` reads ${minus}${read}` : '';
    return `${side} ${at.toFixed(0)}°${what}`;
  };
  const link = P.pickupLink === 'mirrored' ? ' (mirrored)' : P.pickupLink === 'duplicate' ? ' (duplicated)' : '';
  return `${one('L', pk.atL)}, ${one('R', pk.atR)}${link}`;
}
// ---- Lines: the last ring's lines now ----------------------------------------------------------------
// A line's or a state's colour: its phase ψ between the two pickups, mint (--accent) in phase and
// blending toward orange (--accent-2) as ψ goes to +π, blue as it goes to −π, by sin(|ψ|/2) =
// |1 − e^(iψ)|/2, how far apart the two pickups' signals are. Lines and States share it.
const rgbOf = (c) => { const v = parseInt(c.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const palette = () => ({ mid: rgbOf(css('--accent')), plus: rgbOf(css('--accent-2')), minus: rgbOf('#9fb4ff') });
const phaseColour = (psi, pal) => {
  const to = psi > 0 ? pal.plus : pal.minus, t = Math.sin(Math.min(Math.PI, Math.abs(psi)) / 2);
  return `rgb(${pal.mid.map((x, i) => Math.round(x + (to[i] - x) * t)).join(',')})`;
};
// ψ of a state of spin s with the pickups θ apart, wrapped to (−π, π]
const spinPhase = (s, theta) => { const a = (s * theta) % (2 * Math.PI); return a > Math.PI ? a - 2 * Math.PI : a <= -Math.PI ? a + 2 * Math.PI : a; };

const DB_LO = -70, DB_HI = 10;
animate(() => {
  const { ctx, w, h } = fit($('#lines'));
  ctx.clearRect(0, 0, w, h);
  const { ring, lines } = playing(), P = inNote(shell.P, ring);
  const top = Math.max(8, Math.min(64, 20000 / ring.f)), lo = lines.some((l) => l.f < 0.99 * ring.f) ? 0.5 : 1; // (a hot ring's probe can sound under the note)
  const padL = 30, padR = 8, padT = 8, padB = 18, y0 = h - padB, H = y0 - padT;
  const X = (ratio) => padL + ((w - padL - padR) * Math.log(ratio / lo)) / Math.log(top / lo);
  const Y = (db) => y0 - (H * (Math.max(DB_LO, Math.min(DB_HI, db)) - DB_LO)) / (DB_HI - DB_LO);
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted');
  ctx.textAlign = 'center';
  for (const r of [0.5, 1, 2, 4, 8, 16, 32, 64]) {
    if (r < lo) continue;
    if (r > top) break;
    const x = X(r); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.fillText(`${r}×`, x, h - 5);
  }
  ctx.textAlign = 'right';
  for (const db of [0, -20, -40, -60]) { const y = Y(db); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(`${db}`, padL - 4, y + 3); }
  const pal = palette();
  for (const l of lines) {
    const ratio = l.f / ring.f;
    if (ratio > top || ratio < lo) continue;
    // an operator's ring: each pickup's weight on the line (its height the louder's); a heated one's: the right's turn
    const [gl, gr] = l.gl ? [l.gl, l.gr] : [[1, 0], [l.cpsi, l.spsi]], loud = Math.max(Math.hypot(...gl), Math.hypot(...gr));
    const x = X(ratio), db = 20 * Math.log10(Math.max(l.amp * loud, 1e-9));
    // where it sits between the ears: ψ, the right's phase over the left's, from −π to π, left to right
    const psi = Math.atan2(gr[1] * gl[0] - gr[0] * gl[1], gr[0] * gl[0] + gr[1] * gl[1]);
    ctx.strokeStyle = phaseColour(psi, pal);
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, Y(db)); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
}, $('#lines'));

// ---- Spectral flow: Δ/Δ_gap of the lightest families against R ---------------------------------
const FLOW_TOP = 40;
let flowFamilies = null;
animate(() => {
  const { ctx, w, h } = fit($('#flow'));
  ctx.clearRect(0, 0, w, h);
  const P = shell.P, t = theoryOf(P);
  const padL = 30, padR = 8, padT = 8, padB = 18, y0 = h - padB;
  // R from 1 out (R and 1/R are one theory: T-duality), as the Radius knob goes
  const X = (R) => padL + ((w - padL - padR) * Math.log(R)) / Math.log(RMAX);
  // (S-dual, a quench is heard as the strip with its boundary at both ends, and a strip (a, a) as a quench: Channel)
  const crossed = dualOn(P), quenched = quenchEnd(P);
  const flowEnds = opened(P) ? (crossed ? null : stripEnds(P)) : crossed && probeOf(P) === 'quench' ? { a: quenched, b: quenched } : null;
  const kept = flowEnds && model.stripKept(t, flowEnds.a, flowEnds.b);
  // (from two octaves under the note: gauged, the twisted ground state is ⅛, the note ½ at R = 1 and ⅛ at R = 2; and a
  // strip between two branes apart, whose string is the lighter the further they are: 2dcft-strip.h gap)
  const apart = !!kept && onLine(t) && kept.a.neumann === kept.b.neumann && (kept.a.at !== kept.b.at || (t === 'orbifold' && kept.a.at > 0 && kept.a.at < 1));
  const gauge = t === 'circle' && gauged(P) ? P.gauge : 0, low = gauge > 0 || apart ? 0.25 : 1;
  const Y = (v) => y0 - ((y0 - padT) * Math.log(v / low)) / Math.log(FLOW_TOP / low);
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted');
  ctx.textAlign = 'center';
  const kind = massOn(P) ? fermionOf(t, radiusOf(P)) : null;
  if (kind) flowMass(ctx, w, h, P, kind, { padL, padR, padT, y0, Y });
  else if (t === 'generic') flowGeneric(ctx, w, h, P, { padL, padR, padT, y0 });
  else {
  for (const [R, label] of [[1, '1'], [1.5, '1.5'], [2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']]) { const x = X(R); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.fillText(R === 1 ? 'R = 1' : label, x, h - 5); }
  ctx.textAlign = 'right';
  for (const v of [...(low < 1 ? [0.25, 0.5] : []), 1, 2, 4, 9, 16, 25]) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(v === 0.25 ? '¼' : v === 0.5 ? '½' : `${v}`, padL - 4, y + 3); }
  ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, w - padL - padR, y0 - padT); ctx.clip();
  if (flowEnds) {
    // a strip: its open strings' levels over its note's, against R on the two lines (dots, each R's levels), or flat
    const { a, b } = kept, key = `strip ${t} ${JSON.stringify([a, b])}`;
    const N = onLine(t) ? Math.max(40, Math.floor((w - padL - padR) / 4)) : 0;
    if (!flowFamilies || flowFamilies.theory !== key) {
      flowFamilies = { theory: key, columns: Array.from({ length: N + 1 }, (_, i) => {
        const R = RMAX ** (i / Math.max(1, N)), g = model.strip(t, R, a, b).gap;
        return { R, levels: model.stripLines(t, R, 25 * g, a, b, 400).filter((l) => l.d > 0).map((l) => l.d / g) };
      }) };
    }
    ctx.fillStyle = css('--accent'); ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.7;
    if (onLine(t)) for (const c of flowFamilies.columns) for (const v of c.levels) { ctx.beginPath(); ctx.arc(X(c.R), Y(v), 1.2, 0, 2 * Math.PI); ctx.fill(); }
    else for (const v of flowFamilies.columns[0].levels) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (onLine(t)) {
      ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 4]);
      const xr = X(Math.min(RMAX, Math.max(1, radiusOf(P)))); ctx.beginPath(); ctx.moveTo(xr, padT); ctx.lineTo(xr, y0); ctx.stroke(); ctx.setLineDash([]);
    }
    $('#flow-read').textContent = `a strip, ${endName(t, a)} to ${endName(t, b)} · its levels over its note${onLine(t) ? ' against R' : ': no radius to move'}`;
  } else if (onLine(t)) {
    // the families (from the model's list at R = 1: m, n, N) and the fixed lines, each Δ(R)/Δ_gap(R)
    if (!flowFamilies || flowFamilies.theory !== t) {
      flowFamilies = { theory: t, moving: model.movingFamilies(t, 1, 6).filter((f) => f.m <= 6 && f.n <= 6 && f.d0 <= 2), fixed: model.fixedLines(t, 4) };
    }
    const N = Math.max(40, Math.floor((w - padL - padR) / 3));
    const curve = (delta, color, alpha) => {
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const R = RMAX ** (i / N), v = delta(R) / model.gapOf(t, R);
        if (i) ctx.lineTo(X(R), Y(Math.max(low, v))); else ctx.moveTo(X(R), Y(Math.max(low, v)));
      }
      ctx.stroke();
    };
    for (const F of flowFamilies.fixed) if (F.d0 > 0) curve(() => F.d0, css('--muted'), 0.6);
    for (const F of flowFamilies.moving) curve((R) => F.d0 + (F.m * F.m) / (2 * R * R) + (F.n * F.n * R * R) / 2, F.n ? css('--accent-2') : css('--accent'), 0.7);
    // gauged (Gauge, 2dcft-gauge.h): the twisted sectors' lines, Δ = ⅛ + k at every radius, dashed, as bright as g
    if (gauge > 0) {
      ctx.setLineDash([4, 3]);
      for (let k = 0; k < 6; k++) curve(() => 0.125 + k, css('--text'), 0.25 + 0.6 * gauge);
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
    // the controls' radius, and the last ring's
    ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 4]);
    const xr = X(Math.min(RMAX, Math.max(1, radiusOf(P)))); ctx.beginPath(); ctx.moveTo(xr, padT); ctx.lineTo(xr, y0); ctx.stroke(); ctx.setLineDash([]);
    const r = playing().ring;
    if (r.live && r.theory === t) { ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; const x = X(r.R); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.lineWidth = 1; }
    $('#flow-read').textContent = `${t} line · lines: momentum, winding, oscillators${gauge > 0 ? ', and the twisted sectors (dashed)' : ''}`;
  } else {
    // no radius: the theory's own lines across
    const g = model.gapOf(t, 1);
    if (!flowFamilies || flowFamilies.theory !== t) flowFamilies = { theory: t, spectrum: model.spectrum(t, 1, FLOW_TOP * g) };
    for (const l of flowFamilies.spectrum) {
      if (l.delta <= 0) continue;
      const y = Y(l.delta / g); ctx.strokeStyle = css('--accent'); ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    $('#flow-read').textContent = `${nameOf(t)}: no radius to move`;
  }
  ctx.restore();
  }
}, $('#flow'));

// The generic theory (2dcft-generic.h): its states against c, from 1 to 1000. The vacuum's family holds the same
// dimensions at every c, Δ = 2, 3, 4 … (T and T̄ at 2, its gap), flat across; its primaries fill everything from
// Δ = (c − 1)/12 up (S₀'s threshold, h = h̄ = (c − 1)/24), shaded, which passes T at c = 25. Δ over T's 2, as other
// theories' over their gap, from ⅛ of it.
const FLOW_LOW = 0.125;
function flowGeneric(ctx, w, h, P, { padL, padR, padT, y0 }) {
  const X = (c) => padL + ((w - padL - padR) * Math.log(c)) / Math.log(C_TOP);
  const Y = (v) => y0 - ((y0 - padT) * Math.log(v / FLOW_LOW)) / Math.log(FLOW_TOP / FLOW_LOW);
  // (each tick's label where it clears the last)
  let last = -Infinity;
  for (const c of [1, 3, 10, 25, 100, 300, 1000]) {
    const x = X(c), text = c === 1 ? 'c = 1' : `${c}`, half = ctx.measureText(text).width / 2;
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke();
    if (x - half > last + 4) { ctx.fillText(text, Math.min(x, w - padR - half), h - 5); last = x + half; }
  }
  ctx.textAlign = 'right';
  last = Infinity;
  for (const v of [0.125, 0.5, 1, 2, 4, 9, 16, 25]) {
    const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    if (y < last - 10) { ctx.fillText(v === 0.125 ? '⅛' : v === 0.5 ? '½' : `${v}`, padL - 4, y + 3); last = y; }
  }
  ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, w - padL - padR, y0 - padT); ctx.clip();
  // the primaries above their threshold, Δ/2 = (c − 1)/24
  const N = Math.max(40, Math.floor((w - padL - padR) / 3)), edge = [];
  for (let i = 0; i <= N; i++) { const c = C_TOP ** (i / N); edge.push([X(c), Y(Math.max(FLOW_LOW / 2, (c - 1) / 24))]); }
  ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.18;
  ctx.beginPath(); ctx.moveTo(edge[0][0], padT); for (const [x, y] of edge) ctx.lineTo(x, y); ctx.lineTo(edge[N][0], padT); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 0.9; ctx.lineWidth = 1.5;
  ctx.beginPath(); edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.lineWidth = 1;
  // the vacuum's family, every Δ from 2 (T's, the brightest) up, while they are 3 px apart (above, too close to draw)
  ctx.strokeStyle = css('--accent');
  for (let d = 2; d / 2 <= FLOW_TOP && Y(d / 2) - Y((d + 1) / 2) >= 3; d++) { const y = Y(d / 2); ctx.globalAlpha = d === 2 ? 0.9 : 0.5; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.fillStyle = css('--accent'); ctx.textAlign = 'left';
  ctx.fillText('T, T̄', padL + 4, Y(1) + 12);
  // the controls' c, and the last ring's (it glides there)
  const c = chargeOf(P), xc = X(c);
  ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xc, padT); ctx.lineTo(xc, y0); ctx.stroke(); ctx.setLineDash([]);
  const r = playing().ring;
  if (r.live && r.theory === 'generic') { ctx.strokeStyle = css('--accent'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xc, padT); ctx.lineTo(xc, y0); ctx.stroke(); ctx.lineWidth = 1; }
  ctx.restore();
  $('#flow-read').textContent = `the generic theory · the vacuum’s family (T, T̄ at 2) and its primaries from Δ = (c − 1)/12 = ${cText((c - 1) / 12)} up, against c`;
}

// Under a mass (the Ising model, the Dirac point): each pattern of particles' E/E_gap against mL = 2πμ, on an
// asinh scale so the crossover near criticality has room. Each sign of the mass has its own states (the Ising
// model's ordered side and the Dirac point's left keep the Ramond sector's even states, 2dcft-massive.h), so each
// side is drawn alone; the Dirac point's left under the controls' flux, which it takes (E over the gap with none).
const FLOW_MU = 4, FLOW_MU0 = 0.25, FLOW_LEVEL = 4;
let flowMasses = null;
function flowMass(ctx, w, h, P, kind, { padL, padR, padT, y0, Y }) {
  const S = (mu) => Math.asinh(mu / FLOW_MU0) / Math.asinh(FLOW_MU / FLOW_MU0);
  const X = (mu) => padL + ((w - padL - padR) * (1 + S(mu))) / 2;
  for (const mL of [-20, -10, -5, -2, 0, 2, 5, 10, 20]) {
    const x = X(mL / (2 * Math.PI)); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke();
    ctx.fillText(mL ? `${Math.abs(mL)}` : 'mL = 0', x, h - 5);
  }
  ctx.textAlign = 'right';
  for (const v of [1, 2, 4, 9, 16, 25]) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(`${v}`, padL - 4, y + 3); }
  ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, w - padL - padR, y0 - padT); ctx.clip();
  const flux = fluxOn(P) ? model.fluxOf(P.flux) : 0;
  // per side, the patterns up to level 4 at N masses out from criticality (the same patterns, in the same order); each
  // side kept until its kind or flux changes (the right side takes none)
  const side = (sign) => {
    const key = `${kind} ${sign < 0 ? flux : 0}`, old = flowMasses?.[sign];
    if (old && old.key === key) return old;
    const N = 96, mus = [], rows = [];
    for (let i = 0; i <= N; i++) {
      const mu = sign * FLOW_MU * Math.sinh((i / N) * Math.asinh(FLOW_MU / FLOW_MU0)) * (FLOW_MU0 / FLOW_MU) || sign * 1e-7;
      const g = model.massive.gap(kind, mu);
      mus.push(mu); rows.push(model.massive.patterns(kind, mu, FLOW_LEVEL, 4000, sign < 0 ? flux : 0).map((p) => ({ v: p.E / g, ramond: p.ramond })));
    }
    return { key, mus, rows };
  };
  flowMasses = { [-1]: side(-1), 1: side(1) };
  for (const { mus, rows } of [flowMasses[-1], flowMasses[1]]) {
    for (let j = 0; j < rows[0].length; j++) {
      if (!(rows[0][j].v > 0)) continue;
      ctx.strokeStyle = rows[0][j].ramond ? css('--accent-2') : css('--accent'); ctx.globalAlpha = 0.7; ctx.beginPath();
      for (let i = 0; i < mus.length; i++) {
        const x = X(mus[i]), y = Y(Math.max(1, Math.min(FLOW_TOP * 2, rows[i][j].v)));
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = css('--text'); ctx.setLineDash([3, 4]);
  const xm = X(Math.max(-FLOW_MU, Math.min(FLOW_MU, massNow(P)))); ctx.beginPath(); ctx.moveTo(xm, padT); ctx.lineTo(xm, y0); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  {
    // each side's name in its top corner, on a backing so the curves under it don't hide it
    const names = kind === 'ising' ? ['T < T_c, ordered', 'T > T_c, disordered'] : [`two vacua${flux ? `, Φ = ${P.flux.toFixed(2)} Φ₀` : ''}`, 'one vacuum'];
    for (const [text, align, x] of [[names[0], 'left', padL + 4], [names[1], 'right', w - padR - 4]]) {
      const tw = ctx.measureText(text).width, x0 = align === 'left' ? x : x - tw;
      ctx.fillStyle = 'rgba(11, 12, 15, 0.8)'; ctx.fillRect(x0 - 3, padT + 1, tw + 6, 14);
      ctx.fillStyle = css('--muted'); ctx.textAlign = align; ctx.fillText(text, x, padT + 11);
    }
  }
  $('#flow-read').textContent = `${kind === 'ising' ? 'Ising model off T_c' : 'Dirac fermion off criticality'} · E/E_gap of its states against mL`;
}

// ---- States: each state at its spin and energy, lit by what the strike put in it ---------------------
const STATES_TOP = 24;
let statesOf = null, quenchOf = null;
const at = (h, hb) => `${Math.round(h * 1e6)} ${Math.round(hb * 1e6)}`;
// An operator's family over the vacuum (a cold ring): the states it reaches, (h, h̄) → weight. A scalar
// of weight h on both sides reaches h + a, h + b with (2h)_a (2h)_b/(a! b!) (2dcft-model.h); T + T̄ the
// Virasoro modes, (k, 0) and (0, k) with (k³ − k)/12.
// A primary's (field: { h, hb }) family: h + a, h̄ + b with (2h)_a (2h̄)_b/(a! b!); with its mirror image (pair), half
// of it and half of its image's, h̄ + b, h + a.
// Under a flux on the circle (tw: { a, R, primary }: a = fluxOf, 2dcft-model.h), from the twisted ground state
// (h0, h0), h0 = a²/4r²: T + T̄'s modes (h0 + k, h0) and (h0, h0 + k) with 2k h0 + (k³ − k)/12; the modulus's
// (h0 + i, h0) and (h0, h0 + j) with 2h0·i (2h0·j), and (h0 + i, h0 + j) with i·j; a vertex operator's (mq, nq)
// from (a, 0) to (mq + a, nq) with its own (2h)_i (2h̄)_j over it; cos(X/r) half each of mq = ±1. top: Δ above h0's.
// Λ (2dcft-lambda.h, c the theory's central charge): its modes A₋ₖ, (k, 0) and (0, k) with W_k (from (h0, h0) under a
// flux, ⟨h0|[A_k, A₋ₖ]|h0⟩).
function family(probe, g, top, field, tw, c = 1) {
  const out = new Map();
  if (tw && tw.a) {
    const r = tw.R >= 1 ? tw.R : 1 / tw.R, h0 = (tw.a / r) ** 2 / 4, add = (h, hb, w) => { if (h + hb - 2 * h0 <= top + 1e-9) out.set(at(h, hb), (out.get(at(h, hb)) ?? 0) + w); };
    if (probe === 'lambda') { for (let k = 1; k <= top; k++) { const w = Math.max(0, model.lambda.highest(c, h0, k)); add(h0 + k, h0, w); add(h0, h0 + k, w); } return out; }
    if (probe === 'energy') { for (let k = 1; k <= top; k++) { const w = 2 * k * h0 + (k ** 3 - k) / 12; add(h0 + k, h0, w); add(h0, h0 + k, w); } return out; }
    if (probe === 'modulus') {
      for (let i = 1; i <= top; i++) { add(h0 + i, h0, 2 * h0 * i); add(h0, h0 + i, 2 * h0 * i); for (let j = 1; i + j <= top; j++) add(h0 + i, h0 + j, i * j); }
      return out;
    }
    // (in the frame of R ≥ 1, where the flux shifts the momentum)
    const ops = probe === 'lightest' ? [[1, 0, 0.5], [-1, 0, 0.5]] : [[tw.R >= 1 ? tw.primary.m : tw.primary.n, tw.R >= 1 ? tw.primary.n : tw.primary.m, 1]];
    for (const [mq, nq, share] of ops) {
      const h = (mq / r + nq * r) ** 2 / 4, hb = (mq / r - nq * r) ** 2 / 4, x = mq + tw.a, ht = (x / r + nq * r) ** 2 / 4, hbt = (x / r - nq * r) ** 2 / 4;
      const poch = (y) => { const c = [1]; for (let i = 1; i <= top + 1; i++) c.push((c[i - 1] * (2 * y + i - 1)) / i); return c; };
      const pa = poch(h), pb = poch(hb);
      for (let i = 0; ht + hbt - 2 * h0 + i <= top; i++) for (let j = 0; ht + hbt - 2 * h0 + i + j <= top; j++) add(ht + i, hbt + j, share * pa[i] * pb[j]);
    }
    return out;
  }
  if (probe === 'energy') {
    for (let k = 2; k <= top; k++) { out.set(at(k, 0), (k ** 3 - k) / 12); out.set(at(0, k), (k ** 3 - k) / 12); }
    return out;
  }
  if (probe === 'lambda') {
    for (let k = 2; k <= top; k++) { const w = model.lambda.closed(c, k); out.set(at(k, 0), w); out.set(at(0, k), w); }
    return out;
  }
  const h = field ? field.h : probe === 'modulus' ? 1 : g / 2, hb = field ? field.hb : h;
  const poch = (x) => { const c = [1]; for (let a = 1; a <= top + 1; a++) c.push((c[a - 1] * (2 * x + a - 1)) / a); return c; };
  const pa = poch(h), pb = poch(hb);
  for (let a = 0; h + hb + a <= top; a++) for (let b = 0; h + hb + a + b <= top; b++) {
    if (field?.pair) { for (const st of [at(h + a, hb + b), at(hb + b, h + a)]) out.set(st, (out.get(st) ?? 0) + (pa[a] * pb[b]) / 2); } else out.set(at(h + a, hb + b), pa[a] * pb[b]);
  }
  return out;
}
// A strip's states: the open strings between its ends, which have no spin. Across, where each kind belongs (2dcft-strip.h
// column): on a minimal model the representation it is in, at its h; on the two lines how far its string is stretched,
// w + δ times round (in the frame of R ≥ 1; the twisted strings between a Dirichlet and a Neumann end, and the
// orbifold's even oscillations, at 0). Up, Δ over the gap. Lit by its heat, count Δ e^(−βΔ), as a ring's.
let stripStatesOf = null;
function drawStripStates(ctx, w, h, ring, beta) {
  const t = ring.theory, R = onLine(t) ? ring.R : 1, { a, b } = ring.strip;
  const key = `${t} ${R.toFixed(4)} ${JSON.stringify(ring.strip)}`;
  if (!stripStatesOf || stripStatesOf.key !== key) {
    const g = model.strip(t, R, a, b).gap;
    stripStatesOf = { key, g, states: model.stripStates(t, R, STATES_TOP * g, a, b, 6000) };
  }
  const { g, states } = stripStatesOf, minimal = !onLine(t);
  const cols = states.map((st) => st.column), lo = minimal ? 0 : Math.min(-1, ...cols), hi = Math.max(1, ...cols);
  const padL = 30, padR = 8, padT = 8, padB = 18, y0 = h - padB, span = hi - lo || 1;
  const X = (c) => padL + 6 + ((w - padL - padR - 12) * (c - lo)) / span, Y = (v) => y0 - ((y0 - padT) * v) / STATES_TOP;
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted');
  ctx.textAlign = 'center';
  // across: each representation's h (a minimal model), or the whole stretches (the lines)
  const ticks = minimal ? [...new Map(cols.map((c) => [Math.round(c * 1e6), c])).values()].sort((p, q) => p - q) : [];
  if (minimal) { let last = -Infinity; for (const c of ticks) { const x = X(c); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); if (x - last > 26) { ctx.fillText(asFraction(c), x, h - 5); last = x; } } }
  else { const step = span > 12 ? Math.ceil(span / 6) : 1; for (let c = Math.ceil(lo / step) * step; c <= hi; c += step) { const x = X(c); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.fillText(`${c}`, x, h - 5); } }
  ctx.textAlign = 'right';
  for (const v of [1, 5, 10, 15, 20]) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(`${v}`, padL - 4, y + 3); }
  const weight = (st) => st.count * st.d * Math.exp(-beta * st.d);
  let most = 0;
  for (const st of states) if (st.d > 1e-12) most = Math.max(most, weight(st));
  for (const st of states) {
    if (st.d > STATES_TOP * g) continue;
    const share = st.d > 1e-12 && most > 0 ? weight(st) / most : 0, ground = st.d <= 1e-12;
    ctx.globalAlpha = ground ? 0.9 : 0.15 + 0.85 * Math.min(1, Math.max(0, 1 + Math.log10(Math.max(share, 1e-9)) / 4));
    ctx.fillStyle = ground ? css('--text') : share > 1e-4 ? css('--accent') : css('--muted');
    ctx.beginPath(); ctx.arc(X(st.column), Y(st.d / g), 1.5 + Math.min(3, Math.log10(1 + st.count)), 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  $('#states-read').textContent = `${noteName(focus)} · a strip: its open strings, ${minimal ? 'by representation (its h)' : 'by stretch w + δ'} across, Δ/Δ_gap up`;
}
// The generic theory's states (2dcft-generic.h): the vacuum's family, h and h̄ each 0 or 2, 3, 4 … with p(n) − p(n − 1)
// states at level n (Virasoro's vacuum module: L₋₁ kills the vacuum), dots, Δ over T's 2; and its primaries, a continuum
// filling h, h̄ ≥ (c − 1)/24, the wedge Δ ≥ (c − 1)/12 + |s|, shaded as much as the black hole holds of the ring. A cold
// ring lights what T + T̄ reaches, (k, 0) and (0, k); a warm one the vacuum's family by its heat, Δ e^(−β(Δ − Ωs)).
const VACUUM_LEVELS = (() => {
  const top = 2 * STATES_TOP + 2, p = [1];
  for (let n = 1; n <= top; n++) p.push(0);
  for (let k = 1; k <= top; k++) for (let n = k; n <= top; n++) p[n] += p[n - k];
  return p.map((x, n) => (n === 0 ? 1 : n === 1 ? 0 : x - p[n - 1]));
})();
let genericStates = null;
function drawGenericStates(ctx, w, h, ring, beta, P) {
  const g = 2, top = STATES_TOP * g;
  if (!genericStates) {
    genericStates = [];
    for (let a = 0; a <= top; a++) for (let b = 0; a + b <= top; b++) {
      const count = VACUUM_LEVELS[a] * VACUUM_LEVELS[b];
      if (count > 0) genericStates.push({ h: a, hb: b, count });
    }
  }
  const S = Math.ceil(top + 1), padL = 30, padR = 8, padT = 8, padB = 18, y0 = h - padB;
  const X = (s) => padL + ((w - padL - padR) * (s + S)) / (2 * S), Y = (v) => y0 - ((y0 - padT) * v) / STATES_TOP;
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted');
  ctx.textAlign = 'center';
  const step = Math.ceil(S / 6);
  for (let s = -Math.floor(S / step) * step; s <= S; s += step) { const x = X(s); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.fillText(`${s}`, x, h - 5); }
  ctx.textAlign = 'right';
  for (const v of [1, 5, 10, 15, 20]) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(`${v}`, padL - 4, y + 3); }
  // the primaries' wedge, from (c − 1)/12 at s = 0
  const c = ring.c ?? chargeOf(P), d0 = (c - 1) / 12, black = beta < Infinity ? model.generic.ensemble(c, beta * (1 - ring.omega), beta * (1 + ring.omega)).black : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, w - padL - padR, y0 - padT); ctx.clip();
  if (d0 < top) {
    const spread = top + S - d0;
    ctx.fillStyle = css('--accent-2'); ctx.globalAlpha = 0.1 + 0.4 * black;
    ctx.beginPath(); ctx.moveTo(X(-spread), Y((d0 + spread) / g)); ctx.lineTo(X(0), Y(d0 / g)); ctx.lineTo(X(spread), Y((d0 + spread) / g)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = css('--accent-2'); ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(X(-spread), Y((d0 + spread) / g)); ctx.lineTo(X(0), Y(d0 / g)); ctx.lineTo(X(spread), Y((d0 + spread) / g)); ctx.stroke();
  }
  ctx.restore();
  // the vacuum's family, lit by the strike (cold) or by the heat (warm)
  let weight;
  if (beta === Infinity) {
    const fam = family(ring.probe === 'lambda' ? 'lambda' : 'energy', g, top, null, null, c);
    weight = (st) => { const d = st.h + st.hb; return (fam.get(at(st.h, st.hb)) ?? 0) * d * Math.exp(-((2 * Math.PI * d * P.pulse) ** 2) - (Math.max(d, 0.5) - 1) * (ring.cooled || 0)); };
  } else weight = (st) => st.count * (st.h + st.hb) * Math.exp(-beta * (st.h + st.hb - ring.omega * (st.h - st.hb)));
  let most = 0;
  for (const st of genericStates) if (st.h + st.hb > 0) most = Math.max(most, weight(st));
  const pal = palette(), pk = pickupsOf(P), theta = ((pk.atL + pk.atR) * Math.PI) / 180;
  for (const st of genericStates) {
    const d = st.h + st.hb;
    if (d <= 0) continue;
    const share = most > 0 ? weight(st) / most : 0;
    ctx.globalAlpha = 0.15 + 0.85 * Math.min(1, Math.max(0, 1 + Math.log10(Math.max(share, 1e-9)) / 4));
    ctx.fillStyle = share > 1e-4 ? phaseColour(spinPhase(st.h - st.hb, theta), pal) : css('--muted');
    ctx.beginPath(); ctx.arc(X(st.h - st.hb), Y(d / g), 1.5 + Math.min(3, Math.log10(1 + st.count)), 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const lit = beta === Infinity ? `lit by ${ring.probe === 'lambda' ? 'Λ' : 'T + T̄'}` : `lit by its own heat · ${blackText(black)}`;
  $('#states-read').textContent = `${noteName(focus)} · c = ${cText(c)} · the vacuum’s family, ${lit}; its primaries from Δ = ${cText(d0)} (shaded) · spin across, Δ/2 up`;
}
animate(() => {
  const { ctx, w, h } = fit($('#states'));
  ctx.clearRect(0, 0, w, h);
  stateHands.begin(ctx);
  const { ring, beta } = playing(), P = inNote(shell.P, ring), t = ring.theory, R = onLine(t) ? ring.R : 1;
  if (ring.strip) { drawStripStates(ctx, w, h, ring, beta); return; }
  if (t === 'generic') { drawGenericStates(ctx, w, h, ring, beta, P); return; }
  // under a mass, the free fermion's states, h and h̄ (E ± P)/2 (2dcft-massive.h)
  const kind = ring.mass ? fermionOf(t, R) : null, g = kind ? model.massive.gap(kind, ring.mass) : model.gapOf(t, R);
  // under a flux (the circle's), the twisted sector's states, each Δ from its ground state's, d0 (2dcft-model.h); and
  // the Dirac fermion's below 0, whose states the flux moves (2dcft-massive.h)
  const a = t === 'circle' && !kind ? model.fluxOf(ring.flux ?? 0) : 0, d0 = a ? (a / (R >= 1 ? R : 1 / R)) ** 2 / 2 : 0;
  const mflux = kind === 'dirac' && ring.mass < 0 ? model.fluxOf(ring.flux ?? 0) : 0;
  // gauged (Gauge, 2dcft-gauge.h), the circle's states and its orbifold's, (1 − g) and g of each: the states the reflection
  // turns over fade, and the twisted sectors' come in
  const gauge = ring.gauge ?? 0;
  const key = kind ? `${kind} ${ring.mass} ${mflux.toFixed(4)}` : `${t} ${R.toFixed(4)} ${a.toFixed(4)} ${gauge}`;
  if (!statesOf || statesOf.key !== key) {
    let states;
    if (kind) states = model.massive.states(kind, ring.mass, STATES_TOP * g, 6000, mflux).map((st) => ({ h: (st.E + st.P) / 2, hb: (st.E - st.P) / 2, count: st.count }));
    else if (gauge > 0) {
      const mixed = new Map();
      for (const [theory, share] of [['circle', 1 - gauge], ['orbifold', gauge]]) {
        if (share > 0) for (const st of model.states(theory, R, STATES_TOP * g, 6000)) {
          const k = at(st.h, st.hb), was = mixed.get(k);
          if (was) was.count += share * st.count; else mixed.set(k, { h: st.h, hb: st.hb, count: share * st.count });
        }
      }
      states = [...mixed.values()];
    } else states = model.states(t, R, STATES_TOP * g + d0, 6000, a);
    statesOf = { key, states };
  }
  const S = Math.max(4, Math.ceil(STATES_TOP * g + 1));
  const padL = 30, padR = 8, padT = 8, padB = 18, y0 = h - padB;
  const X = (s) => padL + ((w - padL - padR) * (s + S)) / (2 * S), Y = (v) => y0 - ((y0 - padT) * v) / STATES_TOP;
  ctx.font = '10px system-ui, sans-serif'; ctx.strokeStyle = css('--grid'); ctx.fillStyle = css('--muted');
  ctx.textAlign = 'center';
  const step = S > 12 ? Math.ceil(S / 6) : S > 4 ? 2 : 1;
  for (let s = -Math.floor(S / step) * step; s <= S; s += step) { const x = X(s); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, y0); ctx.stroke(); ctx.fillText(`${s}`, x, h - 5); }
  ctx.textAlign = 'right';
  for (const v of [1, 5, 10, 15, 20]) { const y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); ctx.fillText(`${v}`, padL - 4, y + 3); }
  // each state's share of what the strike put in, against the most any holds. Heat (and the warm ring
  // an operator strikes): its heat, c Δ e^(−β(Δ − Ωs)). A quench: the boundary state's weight on its
  // spinless states, w Δ e^(−βΔ). An operator on a cold ring: the states its family reaches, each as
  // loud as its line, as the pulse reaches it and cooled since.
  let weight, what = '';
  if (ring.probe === 'quench') {
    const b = ring.boundary ?? {}, bkey = `${key} ${b.neumann ? 1 : 0} ${b.at ?? 0} ${b.r ?? 1} ${b.s ?? 1}`;
    // (a Neumann brane keeps its state without the flux, whose spinless states the flux does not hold: nothing is lit then)
    if (!quenchOf || quenchOf.key !== bkey) {
      const m = new Map();
      for (const l of model.quenchLines(t, R, STATES_TOP * g, 8000, b, a)) { const h = (l.d + (b.neumann ? 0 : d0)) / 2; m.set(at(h, h), (m.get(at(h, h)) ?? 0) + l.w); }
      quenchOf = { key: bkey, weights: m };
    }
    weight = (st) => { const d = st.h + st.hb - d0; return (quenchOf.weights.get(at(st.h, st.hb)) ?? 0) * d * Math.exp(-beta * d); };
    what = ' · lit by its boundary state';
  } else if (ring.probe !== 'heat' && beta === Infinity) {
    const note = model.probeNote(ring.probe, t, R, ring.primary), fam = family(ring.probe, g, STATES_TOP * g, ring.probe === 'primary' ? struckField('primary', t, R, ring.primary) : null, { a, R, primary: ring.primary }, cOf(t));
    weight = (st) => {
      const d = st.h + st.hb - d0, a = d / note;
      return (fam.get(at(st.h, st.hb)) ?? 0) * d * Math.exp(-((2 * Math.PI * a * P.pulse) ** 2) - (Math.max(a, 0.5) - 1) * (ring.cooled || 0));
    };
    what = ` · lit by ${probeName(ring)}`;
  } else {
    weight = (st) => st.count * (st.h + st.hb - d0) * Math.exp(-beta * (st.h + st.hb - d0 - ring.omega * (st.h - st.hb)));
    if (ring.probe !== 'heat') what = ' · lit by its own heat';
  }
  // a tap on a state strikes with the primary whose family it is in (the theory the controls name, uncharged by a
  // flux or a mass: their states are not a primary's family)
  const pickable = !kind && !a && !gauge && t === theoryOf(P);
  let most = 0;
  for (const st of statesOf.states) if (st.h + st.hb - d0 > 1e-12) most = Math.max(most, weight(st));
  const pal = palette(), pk = pickupsOf(P), theta = ((pk.atL + pk.atR) * Math.PI) / 180;
  for (const st of statesOf.states) {
    const d = st.h + st.hb - d0;
    if (d <= 1e-12 || d > STATES_TOP * g) continue;
    const share = most > 0 ? weight(st) / most : 0, x = X(st.h - st.hb), y = Y(d / g);
    ctx.globalAlpha = 0.15 + 0.85 * Math.min(1, Math.max(0, 1 + Math.log10(Math.max(share, 1e-9)) / 4));
    ctx.fillStyle = share > 1e-4 ? phaseColour(spinPhase(st.h - st.hb, theta), pal) : css('--muted');
    ctx.beginPath(); ctx.arc(x, y, 1.5 + Math.min(3, Math.log10(1 + st.count)), 0, 2 * Math.PI); ctx.fill();
    if (pickable) stateHands.choice({ x, y, name: 'a state’s primary', params: [], set: () => headOf(t, R, st.h, st.hb) });
  }
  ctx.globalAlpha = 1;
  // the primary that struck it (Probe: a primary, the lightest too), circled: its own state, h − h̄ across and Δ up (on
  // the circle under a flux its twisted states, as family has them: the lightest's two, m = ±1; a pair, both)
  const field = kind || gauge ? null : struckField(ring.probe, t, R, ring.primary);
  if (field) {
    let heads = field.pair ? [[field.h, field.hb], [field.hb, field.h]] : [[field.h, field.hb]];
    if (a) {
      const r = R >= 1 ? R : 1 / R, ops = ring.probe === 'lightest' ? [[1, 0], [-1, 0]] : [[R >= 1 ? ring.primary.m : ring.primary.n, R >= 1 ? ring.primary.n : ring.primary.m]];
      heads = ops.map(([mq, nq]) => [((mq + a) / r + nq * r) ** 2 / 4, ((mq + a) / r - nq * r) ** 2 / 4]);
    }
    ctx.strokeStyle = css('--text'); ctx.lineWidth = 1.5;
    for (const [hh, hb] of heads) {
      const d = hh + hb - d0;
      if (d <= 1e-12 || d > STATES_TOP * g + 1e-9) continue;
      ctx.beginPath(); ctx.arc(X(hh - hb), Y(d / g), 7, 0, 2 * Math.PI); ctx.stroke();
    }
    ctx.lineWidth = 1;
  }
  $('#states-read').textContent = kind ? `${noteName(focus)} · mL = ${(2 * Math.PI * Math.abs(ring.mass)).toFixed(2)} · momentum across, E/E_gap up`
    : `${noteName(focus)}${what}${gauge > 0 ? ` · the circle’s states × ${(1 - gauge).toFixed(2)}, its orbifold’s × ${gauge.toFixed(2)}` : ''} · spin across, Δ/Δ_gap up`;
}, $('#states'));

// ---- String: the last ring as a closed string on its target (2dcft-sheet.js) --------------------------
// At each moment the ring's field X(σ) puts each point σ of it somewhere on its target: the circle of radius R
// (X ≡ X + 2πR), or on the orbifold (X ≡ −X) the segment from X = 0 to πR, drawn as the circle folded onto its
// upper half, its two fixed points the ends. The view draws the target, and the string on it now, slowed so that a
// wave goes round the ring once a second: each point σ drawn a little way off its place, round a small circle once
// as σ goes round the ring, so the string shows as the loop it is (one sitting at a point is a small ring there; a
// winding n wraps n times round, its strands apart). Momentum slides it round, heat sets it wiggling, a
// twisted string is pinned at a fixed point. A probe's energy runs along it in white, thickening it; the dot is
// σ = 0, where the probe struck. A theory without a boson (all but the two lines) has no target here: the
// ring itself is drawn, a circle, with its energy.
const fold = (phi) => { const a = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return a > Math.PI ? 2 * Math.PI - a : a; };
const STRING_POINTS = 256;
// A strip: an open string between its ends' branes on the two lines (2dcft-sheet.js openString), a sample of its state:
// its sector (how far it is stretched, w + δ, or on two Neumann branes its momentum) drawn from its states' heat, and
// each standing wave's from its own; drawn from σ = 0 (inside the target) to σ = π (outside it), so a string sitting
// at a point shows as a short stroke across it. A Dirichlet brane is a dot where it stands, a Neumann brane the whole
// target. On a minimal model, no target: the strip itself, cut open, with its ends.
let stripDraw = null;
function drawStripString(ctx, w, h, ring, beta, P) {
  const t = ring.theory, R = onLine(t) ? ring.R : 1, { a, b } = ring.strip, since = (now() - struck.at) * 2 * Math.PI;
  const g = model.strip(t, R, a, b).gap, trip = (1000 * g) / ring.f, { energyAt } = energyRound(ring, beta, P, true, 'strip');
  const orbifold = t === 'orbifold', pad = 16, line = onLine(t);
  const most = orbifold ? Math.min(w / 2 - pad - 34, h - 2 * pad - 30) : Math.min(w, h - 22) / 2 - pad;
  const rho = Math.max(20, most * (line ? 0.62 + (0.38 * Math.log(Math.max(R, 1 / R))) / Math.log(8) : 0.8)), loop = Math.max(12, 0.2 * rho);
  const cx = w / 2, cy = orbifold ? pad + 10 + rho : (h - 22) / 2 + 4;
  const at = (angle, r) => [cx + r * Math.cos(angle), cy - r * Math.sin(angle)];
  const accent = rgbOf(css('--accent')), e = energyAt(0), shade = `rgb(${accent.map((x) => Math.round(x + (255 - x) * Math.sqrt(e))).join(',')})`;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.font = '10px system-ui, sans-serif';
  let text;
  if (!line) {
    // the strip, cut open at the bottom, its ends named
    const cut = 0.35;
    ctx.strokeStyle = shade; ctx.lineWidth = 2 + 8 * e;
    ctx.beginPath(); ctx.arc(cx, cy, rho, Math.PI / 2 + cut, Math.PI / 2 - cut + 2 * Math.PI); ctx.stroke();
    ctx.fillStyle = css('--muted');
    for (const [sgn, name, end] of [[1, 'a', a], [-1, 'b', b]]) {
      const ang = Math.PI / 2 + sgn * cut, [x, y] = [cx + rho * Math.cos(ang), cy + rho * Math.sin(ang)];
      ctx.fillStyle = css('--accent-2'); ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = css('--muted'); ctx.textAlign = sgn > 0 ? 'right' : 'left'; ctx.fillText(`${name}: ${endName(t, end)}`, x - sgn * 8, y + 14);
    }
    ctx.textAlign = 'center'; ctx.fillText('the strip, σ from 0 to π (no target to draw)', cx, h - 6);
    text = `a strip, ${endName(t, a)} to ${endName(t, b)}`;
  } else {
    const r = Math.max(R, 1 / R), dn = t === 'circle' && a.neumann !== b.neumann, ends = dn ? 'DN' : a.neumann ? 'NN' : 'DD';
    // its sector, drawn from its states' heat with the strike's own number (kept until the strip or β changes much)
    const key = `${t} ${R.toFixed(4)} ${JSON.stringify(ring.strip)} ${struck.seed.U}`;
    if (!stripDraw || stripDraw.key !== key) {
      const D = Math.min(60, 8 + 30 / Math.max(beta, 1e-3)), states = model.stripStates(t, R, D, a, b, 6000);
      let total = 0;
      for (const st of states) total += st.count * Math.exp(-beta * st.d);
      let acc = 0, pick = states[0];
      for (const st of states) { acc += st.count * Math.exp(-beta * st.d); if (struck.seed.U * total < acc) { pick = st; break; } }
      stripDraw = { key, stretch: dn ? 0 : pick?.column ?? 0 };
    }
    const d = dn ? (a.neumann ? b : a) : a, phiA = ends === 'NN' ? struck.seed.phi0 : Math.PI * d.at;
    const phi = openString({ ends, phiA, stretch: stripDraw.stretch, kappa: r * r, beta, seed: struck.seed }, since, STRING_POINTS);
    // the target, and the branes on it
    ctx.strokeStyle = css('--grid'); ctx.lineWidth = 7; ctx.beginPath();
    if (orbifold) ctx.arc(cx, cy, rho, Math.PI, 2 * Math.PI); else ctx.arc(cx, cy, rho, 0, 2 * Math.PI);
    ctx.stroke();
    if (a.neumann || b.neumann) { ctx.strokeStyle = css('--accent-2'); ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.beginPath(); if (orbifold) ctx.arc(cx, cy, rho, Math.PI, 2 * Math.PI); else ctx.arc(cx, cy, rho, 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.fillStyle = css('--accent-2');
    for (const [name, end] of [['a', a], ['b', b]]) {
      if (end.neumann) continue;
      const v = orbifold ? fold(Math.PI * end.at) : Math.PI * end.at, [x, y] = at(v, rho);
      ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * Math.PI); ctx.fill();
      const [lx, ly] = at(v, rho + 16); ctx.textAlign = 'center'; ctx.fillText(name, lx, ly + 4);
    }
    // the string
    ctx.strokeStyle = shade; ctx.lineWidth = 2 + 8 * e;
    ctx.beginPath();
    for (let i = 0; i <= STRING_POINTS; i++) {
      const v = orbifold ? fold(phi[i]) : phi[i], [x, y] = at(v, rho + loop * (i / STRING_POINTS - 0.5));
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = css('--muted'); ctx.textAlign = 'center';
    ctx.fillText(orbifold ? `target: the segment X ≡ −X, the circle of radius R = ${r.toFixed(3)} folded` : `target: the circle of radius R = ${r.toFixed(3)} √α′`, cx, h - 6);
    text = ends === 'DN' ? 'a strip held at one end, free at the other (its waves half-integer)'
      : ends === 'NN' ? `a strip on two Neumann branes, moving round (w + δ = ${stripDraw.stretch.toFixed(2)})` : `a strip stretched w + δ = ${stripDraw.stretch.toFixed(2)} times round`;
  }
  ctx.lineCap = 'butt'; ctx.lineWidth = 1; ctx.textAlign = 'left';
  $('#string-read').textContent = `${noteName(focus)} · ${text} · a trip across and back ${trip < 10 ? trip.toFixed(2) : trip.toFixed(1)} ms, here 1 s`;
}
animate(() => {
  const cv = $('#string'), { ctx, w, h } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const { ring, beta } = playing(), P = inNote(shell.P, ring), t = ring.theory, R = onLine(t) ? ring.R : 1;
  if (w < 40 || h < 40) return;
  if (ring.strip) { drawStripString(ctx, w, h, ring, beta, P); return; }
  // the field: a sample of the ring's state (a quench leaves it flat, at the brane's place: on average it stays there)
  let field = null, fieldText = 'no boson: the ring itself';
  if (onLine(t)) {
    const b = ring.probe === 'quench' ? Infinity : beta, om = ring.omega || 0;
    field = fieldState(t, R, b * (1 - om), b * (1 + om), struck.seed, ring.flux ?? 0);
    // (a Dirichlet brane on the orbifold stands where Brane position puts it, X = πR·at; one on the circle, and a
    // Neumann brane's X, anywhere: the strike's own draw)
    if (ring.probe === 'quench') field.phi0 = t === 'orbifold' && !ring.boundary?.neumann ? Math.PI * (ring.boundary?.at ?? 0) : struck.seed.phi0;
    fieldText = field.sector === 'twisted' ? `twisted at X = ${field.fixed ? 'πR' : '0'}`
      : Number.isInteger(field.m) && Number.isInteger(field.w) ? `${t === 'orbifold' ? 'untwisted, ' : ''}momentum m = ${Math.abs(field.m)}, winding n = ${Math.abs(field.w)}`
        : `momentum m + Φ/Φ₀ = ${field.m.toFixed(2)}, winding n = ${field.w.toFixed(2)}`;
  }
  const since = (now() - struck.at) * 2 * Math.PI; // time on the string, in radians of a trip round the ring (2π a trip)
  const phi = field ? fieldGrid(field, [since], STRING_POINTS) : null;
  // (the field's wiggle shows the heat of a heated ring on the lines: no glow for it)
  const { energyAt, operator, note } = energyRound(ring, beta, P, !field || ring.probe === 'quench', 'string');
  // the target: the circle round the middle, or the segment as its upper half; its size grows with R (1 to 8)
  const orbifold = t === 'orbifold', pad = 16;
  const most = orbifold ? Math.min(w / 2 - pad - 34, h - 2 * pad - 30) : Math.min(w, h - 22) / 2 - pad;
  const rho = Math.max(20, most * (onLine(t) ? 0.62 + (0.38 * Math.log(R)) / Math.log(8) : 0.8)), loop = Math.max(12, 0.2 * rho);
  const cx = w / 2, cy = orbifold ? pad + 10 + rho : (h - 22) / 2 + 4;
  const at = (angle, r) => [cx + r * Math.cos(angle), cy - r * Math.sin(angle)];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = css('--grid'); ctx.lineWidth = 7;
  ctx.beginPath();
  if (orbifold) ctx.arc(cx, cy, rho, Math.PI, 2 * Math.PI); else ctx.arc(cx, cy, rho, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.font = '10px system-ui, sans-serif'; ctx.fillStyle = css('--muted');
  if (orbifold) { // the fixed points, the segment's ends
    for (const [angle, text, align] of [[0, 'X = 0', 'left'], [Math.PI, 'X = πR', 'right']]) {
      const [x, y] = at(angle, rho);
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.textAlign = align; ctx.fillText(text, x + (align === 'left' ? 8 : -8), y + 4);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillText(field ? (orbifold ? `target: the segment X ≡ −X, the circle of radius R = ${R.toFixed(3)} folded` : `target: the circle of radius R = ${R.toFixed(3)} √α′`) : 'the ring, σ once round (no target to draw)', cx, h - 6);
  // the string now: each piece as thick and white as the energy there
  const accent = rgbOf(css('--accent')), place = (i) => {
    const sigma = (2 * Math.PI * i) / STRING_POINTS;
    if (!phi) return at(sigma, rho);
    const v = orbifold ? fold(phi[i % STRING_POINTS]) : phi[i % STRING_POINTS], [x, y] = at(v, rho);
    return [x + loop * Math.cos(sigma), y - loop * Math.sin(sigma)];
  };
  let a = place(0);
  for (let i = 1; i <= STRING_POINTS; i++) {
    const b = place(i), e = energyAt((2 * Math.PI * (i - 0.5)) / STRING_POINTS);
    ctx.strokeStyle = `rgb(${accent.map((x) => Math.round(x + (255 - x) * Math.sqrt(e))).join(',')})`;
    ctx.lineWidth = 2 + 8 * e;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    a = b;
  }
  const [x0, y0] = place(0);
  ctx.fillStyle = css('--accent-2'); ctx.beginPath(); ctx.arc(x0, y0, 3.5, 0, 2 * Math.PI); ctx.fill();
  ctx.lineCap = 'butt'; ctx.lineWidth = 1; ctx.textAlign = 'left';
  const trip = (1000 * note) / ring.f;
  const lasts = operator ? ` · its pulse ${(P.pulse / note).toPrecision(2)} of one` : '';
  $('#string-read').textContent = `${noteName(focus)} · ${fieldText} · a trip round ${trip < 10 ? trip.toFixed(2) : trip.toFixed(1)} ms, here 1 s${lasts}`;
}, $('#string'));

playing();
