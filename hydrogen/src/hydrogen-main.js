// hydrogen-main.js — the page: wires the shell to the engine and draws the views.

import { createShell, noteName } from '../../shared/shell.js';
import { SpectrumView, SpectrogramView, fit, css, animate } from '../../shared/views.js';
import { frame, number, say, viewLevel, viewTools } from '../../shared/plot.js';
import { handles } from '../../shared/handles.js';
import { INSTRUMENT } from './hydrogen-instrument.js';
import { wasmModel } from './hydrogen-wasm.js';

// The views draw what the engine plays: its model, from the same C++, built as WebAssembly.
const model = await wasmModel();

const $ = (s) => document.querySelector(s);
const spectrum = new SpectrumView($('#spectrum'));
new SpectrogramView($('#spectrogram'), { spectrum }); // its analyser, range and markers
let focus = 57;

// What the engine reports: the lines heard now, and the levels' populations.
let heard = new Map(); // line index → power
let levels = null;
const shell = createShell({
  ...INSTRUMENT,
  arrows: { param: 'velocity', step: 0.05 },
  onAudio: (a) => spectrum.setAnalyser(a.analyser),
  onNoteOn: (key) => { focus = key; update(); },
  onParam: () => update(),
  onMessage: (m) => {
    if (m.type === 'lines') heard = new Map(m.lines.map((l) => [l.line, l.power]));
    else if (m.type === 'levels') levels = m.lit || m.pops.some((p) => p > 0) ? m.pops : null;
  },
  onPanic: () => { heard = new Map(); levels = null; },
});

// Names: Lyman, Balmer (Hα …), Paschen, Brackett, Pfund, Humphreys; α … ε for n − m = 1 … 5.
const SERIES = ['Ly', 'H', 'Pa', 'Br', 'Pf', 'Hu'];
const GREEK = ['α', 'β', 'γ', 'δ', 'ε'];
function lineName(n, m) {
  const s = SERIES[m - 1] ?? `n=${m}`;
  return n - m <= 5 ? `${s}${GREEK[n - m - 1]}` : `${s}${n}`;
}
// A helium level's name, 3³D, from its code ((S·100 + n)·100 + L); a helium line's: D₃ for
// 2³P–3³D, else its wavelength.
const LETTERS = 'SPDFGHIKLMNOQRTUV', SUPER = { 0: '¹', 1: '³' };
const heLevel = (c) => `${Math.floor(c / 100) % 100}${SUPER[Math.floor(c / 10000)]}${LETTERS[c % 100]}`;
// An H₂ level from its code (MOLECULE + state·10⁴ + v·100 + J: X, B, C⁺, C⁻, d⁺, d⁻, a), and a
// line's name: the ground state's own lines by their branch, v′–v″ S(J″) (J′ = J″ + 2), Q (J′ = J″)
// or O (J′ = J″ − 2); the bands into X and Fulcher's (d → a) as B, C or d v′–v″ and R (J′ = J″ + 1),
// Q or P (J′ = J″ − 1); the atoms' as hydrogen's.
const MOLECULE = 1e6, H2_STATES = ['X', 'B', 'C', 'C', 'd', 'd', 'a'];
const h2Level = (c) => { const k = c - MOLECULE; return { state: Math.floor(k / 1e4), v: Math.floor(k / 100) % 100, J: k % 100 }; };
function h2Name(g, l) {
  const cu = g.states[l.upper].code, cl = g.states[l.lower].code;
  if (cu < MOLECULE) return lineName(Math.floor(cu / 100), Math.floor(cl / 100));
  const u = h2Level(cu), d = h2Level(cl), dJ = u.J - d.J;
  if (u.state === 0) return `${u.v}–${d.v} ${{ 2: 'S', 0: 'Q', '-2': 'O' }[dJ]}(${d.J})`;
  return `${H2_STATES[u.state]}${u.v}–${d.v} ${{ 1: 'R', 0: 'Q', '-1': 'P' }[dJ]}(${d.J})`;
}
// Each line of the gas: { nm, ratio, upper, lower } and its name, for the views.
function gasLines(gas) {
  const g = model.gas(gas);
  if (!g.named) {
    g.named = g.lines.map((l, i) => {
      if (gas === 'hydrogen') { const { n, m } = model.levels(i); return lineName(n, m); }
      if (gas === 'molecular') return h2Name(g, l);
      const u = heLevel(g.states[l.upper].code), d = heLevel(g.states[l.lower].code);
      if (u === '3³D' && d === '2³P') return 'D₃';
      return l.nm < 1000 ? l.nm.toFixed(1) : `${(l.nm / 1000).toFixed(2)} µm`;
    });
  }
  return g;
}

// The window, by wavelength (nm), as the engine's (hydrogen-engine.cpp windowGain), for the views
// (helium's resonance lines reach down to 50 nm).
// (helium's resonance lines reach down to 50 nm, H₂'s rotational lines up to 28 µm).
const BANDS = { visible: [375, 760, false], ultraviolet: [88, 400, true], infrared: [700, 8000, true], all: [88, 8000, true] };
const bandOf = (P) => {
  const b = BANDS[P.window] ?? BANDS.all;
  if (P.gas === 'helium' && b[2] && b[0] < 100) return [48, b[1], true];
  if (P.gas === 'molecular' && b[2] && b[1] > 1000) return [b[0], 30000, true];
  return b;
};
function inWindow(nm, w) {
  if (w === 'visible') return nm >= 380 && nm <= 750;
  if (w === 'ultraviolet') return nm < 380;
  if (w === 'infrared') return nm > 750;
  return true;
}

// The colour of light of wavelength nm, as the eye sees it (outside the visible: a dim violet or red).
function colour(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 380) return [150, 120, 255];
  if (nm > 750) return [170, 40, 40];
  if (nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
  else r = 1;
  const f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (750 - nm)) / 50 : 1;
  return [r, g, b].map((c) => Math.round(255 * Math.pow(c * f, 0.8)));
}

let steady = null; // the focus key's lines through the window, steady: [{ line, name, nm, f, p }]

// What each gas puts on the note, and the level whose life the slow motion is told by.
const REFERENCE = {
  hydrogen: { name: 'Hα', life: (g) => ['2p', g.states[model.stateOf(2, 1)].gamma] },
  helium: { name: 'D₃', life: (g) => ['2¹P', g.states.find((s) => s.code === 201).gamma] },
  // the ground state's lines run on the slow clock, 10¹⁴ times faster than the rest (SLOW_CLOCK)
  molecular: { name: '1–0 S(1)', life: (g) => ['X v=1, J=3', g.states.find((s) => s.code === MOLECULE + 103).gamma / 1e-14] },
};

function update() {
  const P = shell.P, all = model.steadyLines(P), g = gasLines(P.gas);
  const fKey = 440 * 2 ** ((focus - 69) / 12);
  const lines = [];
  g.lines.forEach((l, i) => {
    const p = all[i];
    if (!(p > 0) || !inWindow(l.nm, P.window)) return;
    lines.push({ line: i, name: g.named[i], nm: l.nm, f: fKey * l.ratio, p });
  });
  const top = Math.max(1e-300, ...lines.map((l) => l.p));
  lines.forEach((l) => { l.rel = l.p / top; });
  steady = lines.filter((l) => l.rel > 1e-4);
  spectrum.set(fKey, steady.filter((l) => l.f >= 16 && l.f <= 20000).map((l) => ({ f: l.f, alpha: 0.2 + 0.7 * Math.sqrt(l.rel) })));
  $('#focus-name').textContent = noteName(focus);
  const ref = REFERENCE[P.gas] ?? REFERENCE.hydrogen, [level, gamma] = ref.life(g);
  const scale = g.refHz / fKey, nm = 299792458 / g.refHz * 1e9;
  $('#levels-sub').textContent = P.gas === 'molecular' ? 'by electronic state and rotation' : 'by angular momentum';
  $('#scope-read').textContent = `${ref.name} (${nm.toFixed(1)} nm, ${(g.refHz / 1e12).toFixed(1)} THz) on ${noteName(focus)} = ${fKey.toFixed(1)} Hz: frequencies ÷ ${scale.toExponential(2)}, time × ${P.slowmo.toExponential(1)} (${level} lives ${(P.slowmo / gamma * 1e3).toPrecision(2)} ms)`;
}

// The spectroscope: the window's band, every line at its real wavelength in its colour, as bright
// as it is heard now (and the steady lines of the last key, faintly, behind).
const scopeTools = viewTools($('#scope'), { unit: { label: 'Light by', options: { nm: 'Wavelength', thz: 'Frequency', ev: 'eV' } }, shade: { label: 'Brightness', options: { root: '√', log: 'Log' } } });
animate(() => {
  const { ctx, w, h } = fit($('#scope'));
  ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, h);
  if (!steady) return;
  const [lo, hi, log] = bandOf(shell.P), gas = gasLines(shell.P.gas);
  const adv = viewLevel() === 2, unit = adv ? scopeTools.unit : 'nm', of = { nm: (nm) => nm, thz: (nm) => 299792.458 / nm, ev: (nm) => 1239.842 / nm }[unit];
  const F = frame(ctx, w, h - 8, { top: 8, lines: false, x: { lo: of(lo), hi: of(hi), scale: log ? 'log' : 'linear', name: { nm: 'wavelength', thz: 'frequency', ev: 'photon energy' }[unit], unit: { nm: 'nm', thz: 'THz', ev: 'eV' }[unit], words: log ? ['ultraviolet', 'infrared'] : ['violet', 'red'] } });
  const X = (nm) => F.X(of(nm)), { t: top, b: bottom } = F.box, bright = adv && scopeTools.shade === 'log' ? (v) => Math.max(0, 1 + Math.log10(Math.max(v, 1e-9)) / 4) : Math.sqrt;
  // the faint steady spectrum
  for (const l of steady) {
    const x = X(l.nm);
    if (x < 0 || x > w) continue;
    const [r, g, b] = colour(l.nm);
    ctx.fillStyle = `rgba(${r},${g},${b},${0.12 + 0.25 * bright(l.rel)})`;
    ctx.fillRect(x - 0.5, top, 1, bottom - top);
  }
  // what is heard now
  let max = 0;
  for (const p of heard.values()) max = Math.max(max, p);
  if (max > 0) {
    for (const [line, p] of heard) {
      const nm = gas.lines[line]?.nm, x = X(nm);
      if (!(x >= 0 && x <= w)) continue;
      const a = bright(p / max), [r, g, b] = colour(nm);
      ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.15 + a)})`;
      const width = 1.5 + 4 * a;
      ctx.fillRect(x - width / 2, top, width, bottom - top);
      ctx.shadowColor = `rgb(${r},${g},${b})`; ctx.shadowBlur = 14 * a;
      ctx.fillRect(x - 0.5, top, 1, bottom - top);
      ctx.shadowBlur = 0;
    }
  }
  // the brightest lines' names
  ctx.font = '10.5px "Forte Sans", system-ui, sans-serif';
  const named = [...steady].sort((a, b) => b.rel - a.rel).slice(0, 10);
  let lastX = -1e9, lastW = 0;
  if (adv) for (const l of named.sort((a, b) => X(a.nm) - X(b.nm))) {
    const x = X(l.nm);
    if (x < 0 || x > w || x - lastX < Math.max(26, lastW + 6)) continue;
    say(ctx, { advanced: l.name }, x - 8, 12, { color: css('--muted') });
    lastX = x; lastW = ctx.measureText(l.name).width;
  }
  F.read(({ x }) => { const nm = of(x); return `${nm.toPrecision(4)} nm · ${(299792.458 / nm).toPrecision(4)} THz · ${(1239.842 / nm).toPrecision(3)} eV`; });
}, $('#scope'));

// The energy levels (a Grotrian diagram): each nl up to n = 7, higher for more energy, lit by its
// population, and the lines heard drawn between the levels they join. (Helium's: drawLevels.)
const levelTools = viewTools($('#levels'), { spacing: { label: 'Hydrogen’s levels', options: { even: 'Spread out', true: 'To scale' }, title: 'Hydrogen’s, drawn by 1 − 1/n so that the upper ones are apart, or by their energy, 1 − 1/n²' } });
const LEFT = () => [10, 14, 88][viewLevel()]; // px beside the levels, for their names
const levelHands = handles(shell, $('#levels'));
animate(() => {
  const { ctx, w, h } = fit($('#levels'));
  ctx.clearRect(0, 0, w, h);
  levelHands.begin(ctx);
  if (shell.P.gas === 'molecular') { drawMolecule(ctx, w, h); return; }
  if (shell.P.gas !== 'hydrogen') { drawLevels(ctx, w, h); return; }
  const NL = 6, N = 7, x0 = LEFT(), scaled = viewLevel() === 2 && levelTools.spacing === 'true', colW = (w - x0 - 10) / NL, y0 = h - 16, y1 = 18;
  const Y = (n) => y0 - (scaled ? (1 - 1 / (n * n)) * (y0 - y1 + 2) : ((1 - 1 / n) / (1 - 1 / 8)) * (y0 - y1)); // by 1 − 1/n: the upper levels crowd less than in energy
  const X = (l) => x0 + (l + 0.5) * colW;
  const muted = { color: css('--muted') };
  ['s', 'p', 'd', 'f', 'g', 'h'].forEach((s, l) => say(ctx, { advanced: s }, X(l) - 3, 11, muted));
  say(ctx, { advanced: 'free: 0 eV' }, 2, 11, muted);
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(x0, y1 - 2); ctx.lineTo(w - 8, y1 - 2); ctx.stroke(); ctx.setLineDash([]);
  let pmax = 0;
  if (levels) for (let s = 1; s < levels.length; s++) pmax = Math.max(pmax, levels[s]);
  // the lines heard, between their levels (each l → l ± 1, lit as the upper level is)
  let hmax = 0;
  for (const p of heard.values()) hmax = Math.max(hmax, p);
  if (hmax > 0 && levels) {
    for (const [line, p] of heard) {
      const { n, m } = model.levels(line);
      if (n > N) continue;
      const nm = model.wavelength(n, m), [r, g, b] = colour(nm), a = Math.sqrt(p / hmax);
      let shell = 0;
      for (let l = 0; l < n; l++) shell += levels[model.stateOf(n, l)] ?? 0;
      for (let l = 0; l < Math.min(n, NL); l++) {
        const share = shell > 0 ? (levels[model.stateOf(n, l)] ?? 0) / shell : 0;
        for (const k of [l - 1, l + 1]) {
          if (k < 0 || k >= m || k >= NL || share <= 0) continue;
          ctx.strokeStyle = `rgba(${r},${g},${b},${Math.min(1, 0.9 * a * Math.sqrt(share))})`;
          ctx.lineWidth = 1 + 2 * a * share;
          ctx.beginPath(); ctx.moveTo(X(l), Y(n)); ctx.lineTo(X(k), Y(m)); ctx.stroke();
        }
      }
    }
    ctx.lineWidth = 1;
  }
  for (let n = 2; n <= N; n++) levelHands.choice({ seg: [X(0) - colW * 0.32, Y(n), X(Math.min(n, NL) - 1) + colW * 0.32, Y(n)], params: ['excitation', 'laserLevel'], set: () => ({ excitation: 'laser', laserLevel: n }) }); // a laser tuned to it
  let label = Infinity; // the last label's y: the crowded upper levels are named only where there is room
  for (let n = 1; n <= N; n++) {
    for (let l = 0; l < Math.min(n, NL); l++) {
      const pop = levels && pmax > 0 && n > 1 ? Math.sqrt((levels[model.stateOf(n, l)] ?? 0) / pmax) : 0;
      ctx.strokeStyle = pop > 0.01 ? `rgba(255, 236, 170, ${0.35 + 0.65 * pop})` : css('--grid');
      ctx.lineWidth = 2 + 3 * pop;
      ctx.beginPath(); ctx.moveTo(X(l) - colW * 0.32, Y(n)); ctx.lineTo(X(l) + colW * 0.32, Y(n)); ctx.stroke();
    }
    ctx.lineWidth = 1;
    if ((n <= 5 || n === N) && label - Y(n) >= 11) { say(ctx, { advanced: `n=${n}  ${number(-13.5983 / (n * n), 2)} eV` }, 2, Y(n) + 3, muted); label = Y(n); }
  }
  plainLevels(ctx, x0, y0, y1, w);
}, $('#levels'));

// What the diagram says to someone who has not met one.
function plainLevels(ctx, x0, y0, y1, w) {
  const muted = { color: css('--muted') };
  say(ctx, { basic: 'an electron knocked up to here…' }, w - 12, y1 + 0.34 * (y0 - y1), { align: 'right', ...muted });
  say(ctx, { basic: '…falls back, and gives out light ↓' }, w - 12, y0 - 4, { align: 'right', ...muted });
}

// Another gas's diagram: the states it shows (model.gas(…).display, whose populations the engine
// reports in that order) in columns, higher for more energy, each lit by its population, and the
// lines heard between them. Helium: S P D F of the singlets, then of the triplets, with the
// ground state 1¹S far below (drawn at the foot).
function drawLevels(ctx, w, h) {
  const g = gasLines(shell.P.gas), shown = g.display, slot = new Map(shown.map((s, i) => [s, i]));
  const cols = 9, x0 = LEFT(), colW = (w - x0 - 10) / cols, y0 = h - 16, y1 = 18;
  const col = (c) => (c >= 10000 ? 5 : 0) + (c % 100), X = (s) => x0 + (col(g.states[s].code) + 0.5) * colW;
  const excited = shown.filter((s) => g.states[s].E > 1);
  const eLo = Math.min(...excited.map((s) => g.states[s].E)), eHi = 1.8071; // the ionisation limit, Rydbergs
  const Y = (s) => (g.states[s].E < 1 ? y0 : y0 - 14 - ((g.states[s].E - eLo) / (eHi - eLo)) * (y0 - 14 - y1));
  const muted = { color: css('--muted') };
  ['S', 'P', 'D', 'F'].forEach((L, i) => { say(ctx, { advanced: `¹${L}` }, x0 + (i + 0.5) * colW - 4, 11, muted); say(ctx, { advanced: `³${L}` }, x0 + (i + 5.5) * colW - 4, 11, muted); });
  say(ctx, { advanced: 'free: 0 eV' }, 2, 11, muted);
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(x0, y1 - 2); ctx.lineTo(w - 8, y1 - 2); ctx.stroke(); ctx.setLineDash([]);
  let pmax = 0;
  if (levels) shown.forEach((s, i) => { if (g.states[s].E > 0) pmax = Math.max(pmax, levels[i] ?? 0); });
  let hmax = 0;
  for (const p of heard.values()) hmax = Math.max(hmax, p);
  if (hmax > 0 && levels) {
    for (const [line, p] of heard) {
      const l = g.lines[line];
      if (!l || !slot.has(l.upper) || !slot.has(l.lower)) continue;
      const [r, gg, b] = colour(l.nm), a = Math.sqrt(p / hmax);
      ctx.strokeStyle = `rgba(${r},${gg},${b},${Math.min(1, 0.15 + 0.85 * a)})`;
      ctx.lineWidth = 1 + 2 * a;
      ctx.beginPath(); ctx.moveTo(X(l.upper), Y(l.upper)); ctx.lineTo(X(l.lower), Y(l.lower)); ctx.stroke();
    }
    ctx.lineWidth = 1;
  }
  let label = Infinity; // the last label's y: the crowded upper levels are named only where there is room
  shown.forEach((s, i) => {
    const pop = levels && pmax > 0 && g.states[s].E > 0 ? Math.sqrt((levels[i] ?? 0) / pmax) : 0;
    ctx.strokeStyle = pop > 0.01 ? `rgba(255, 236, 170, ${0.35 + 0.65 * pop})` : css('--grid');
    ctx.lineWidth = 2 + 3 * pop;
    ctx.beginPath(); ctx.moveTo(X(s) - colW * 0.32, Y(s)); ctx.lineTo(X(s) + colW * 0.32, Y(s)); ctx.stroke();
    ctx.lineWidth = 1;
    const c = g.states[s].code, n = Math.floor(c / 100) % 100;
    if (c % 100 === 0 && c < 10000 && label - Y(s) >= 11) { say(ctx, { advanced: `${n === 1 ? '1¹S' : `n=${n}`}  ${number((g.states[s].E - eHi) * 13.6057, 2)} eV` }, 2, Y(s) + 3, muted); label = Y(s); }
  });
  plainLevels(ctx, x0, y0, y1, w);
}

// H₂'s diagram: the ground state's ladder below (v = 0 … 4, J = 0 … 3, a column each J), and above,
// on its own scale (the gap between is 90 000 cm⁻¹), the electronic states the lamp lights (B, C,
// d, a: their lowest levels with J = 1), and the lines heard between the levels shown.
function drawMolecule(ctx, w, h) {
  const g = gasLines('molecular'), shown = g.display, slot = new Map(shown.map((s, i) => [s, i]));
  const x0 = LEFT(), cols = 9, colW = (w - x0 - 10) / cols, y0 = h - 12, y1 = 18, split = y1 + 0.42 * (y0 - y1);
  const cm = (s) => g.states[s].E * 109737.316;
  const COL = { 1: 5, 2: 6, 3: 6, 4: 7, 5: 7, 6: 8 };
  const X = (s) => { const L = h2Level(g.states[s].code); return x0 + ((L.state === 0 ? L.J : COL[L.state]) + 0.5) * colW; };
  const upper = shown.filter((s) => h2Level(g.states[s].code).state > 0).map(cm);
  const uLo = Math.min(...upper) - 1500, uHi = Math.max(...upper) + 1500;
  const Y = (s) => { const e = cm(s), L = h2Level(g.states[s].code); return L.state === 0 ? y0 - (e / 17000) * (y0 - split - 12) : split - 8 - ((e - uLo) / (uHi - uLo)) * (split - 8 - y1); };
  const muted = { color: css('--muted') };
  for (let J = 0; J < 4; J++) say(ctx, { advanced: `J=${J}` }, x0 + (J + 0.5) * colW - 8, h - 1, muted);
  [['B', 5], ['C', 6], ['d', 7], ['a', 8]].forEach(([n, c]) => say(ctx, { advanced: n }, x0 + (c + 0.5) * colW - 3, 11, muted));
  say(ctx, { advanced: 'X; above: another scale' }, x0 + 4.5 * colW - 3, split + 13, muted);
  say(ctx, { basic: 'above: its electrons lifted' }, w - 12, split - 6, { align: 'right', ...muted });
  say(ctx, { basic: 'below: it spins and shakes' }, w - 12, split + 16, { align: 'right', ...muted });
  ctx.strokeStyle = css('--grid'); ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(x0, split); ctx.lineTo(w - 8, split); ctx.stroke(); ctx.setLineDash([]);
  // each panel lit on its own scale (the ground state's slow levels hold far more molecules), and
  // the lines heard on two scales too: the fast bands', and the ground state's own
  const pmax = [0, 0], hmax = [0, 0], up = (s) => (h2Level(g.states[s].code).state > 0 ? 1 : 0);
  if (levels) shown.forEach((s, i) => { if (g.states[s].E > 0) pmax[up(s)] = Math.max(pmax[up(s)], levels[i] ?? 0); });
  for (const [line, p] of heard) if (g.lines[line]) hmax[up(g.lines[line].upper)] = Math.max(hmax[up(g.lines[line].upper)], p);
  if (levels) {
    for (const [line, p] of heard) {
      const l = g.lines[line];
      if (!l || !slot.has(l.upper) || !slot.has(l.lower)) continue;
      const [r, gg, b] = colour(l.nm), a = Math.sqrt(p / hmax[up(l.upper)]);
      ctx.strokeStyle = `rgba(${r},${gg},${b},${Math.min(1, 0.15 + 0.85 * a)})`;
      ctx.lineWidth = 1 + 2 * a;
      ctx.beginPath(); ctx.moveTo(X(l.upper), Y(l.upper)); ctx.lineTo(X(l.lower), Y(l.lower)); ctx.stroke();
    }
    ctx.lineWidth = 1;
  }
  shown.forEach((s, i) => {
    const m = pmax[up(s)], pop = levels && m > 0 && g.states[s].E > 0 ? Math.sqrt((levels[i] ?? 0) / m) : 0;
    ctx.strokeStyle = pop > 0.01 ? `rgba(255, 236, 170, ${0.35 + 0.65 * pop})` : css('--grid');
    ctx.lineWidth = 2 + 3 * pop;
    ctx.beginPath(); ctx.moveTo(X(s) - colW * 0.32, Y(s)); ctx.lineTo(X(s) + colW * 0.32, Y(s)); ctx.stroke();
    ctx.lineWidth = 1;
    const L = h2Level(g.states[s].code);
    if (L.state === 0 && L.J === 0) say(ctx, { advanced: `v=${L.v}  ${Math.round(cm(s))} cm⁻¹` }, 2, Y(s) + 3, muted);
  });
}

update();
