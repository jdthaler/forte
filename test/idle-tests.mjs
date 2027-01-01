// A setting that is hidden does nothing: `showIf` in a descriptor hides a control only while no value of
// it changes a note. Run: node test/idle-tests.mjs
//
// Every hidden control of every instrument, at its lowest and its highest (every choice of a menu), on
// a note struck under its defaults and under the settings below that hide more. It sounds the same: the same
// samples but for rounding (60 dB down), or the same spectrum from moment to moment (40 dB down), where all
// that moves is a phase nobody hears (the level spread of a quantum packet in a harmonic well).

import { INSTRUMENTS } from '../shared/registry.js';
import { player, paramsOf, defaultsOf } from '../tools/headless.mjs';
import { fft } from '../tools/audio-util.mjs';

const fs = 24000;
// Settings that hide controls the defaults show.
const HIDING = {
  vibraphone: [{ tubes: false }],
  carillon: [{ asym: 0 }],
  gongs: [{ strike: 0 }],
  dunes: [{ theory: 'layer' }],
  storagering: [{ pickup: 'delta' }],
  quantum: [{ potential: 'harmonic' }],
  birdsong: [{ syllable: 'trill' }, { syllable: 'warble' }],
};
const values = (p) => (p.type === 'checkbox' ? [true, false] : p.type === 'select' ? p.options.map(([v]) => v) : [p.min, p.max]);
// how far b is from a, as a share of a's energy
const apart = (a, b) => { let d = 0, e = 0; a.forEach((x, i) => { d += (x - b[i]) ** 2; e += x * x; }); return d / (e + 1e-30); };
const N = 1024;
const spectra = (x) => {
  const out = [];
  for (let s = 0; s + N <= x.length; s += N / 2) {
    const re = Float64Array.from({ length: N }, (_, i) => x[s + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))), im = new Float64Array(N);
    fft(re, im);
    for (let k = 0; k < N / 2; k++) out.push(Math.hypot(re[k], im[k]));
  }
  return out;
};
const same = (a, b) => a.every((ch, c) => apart(ch, b[c]) < 1e-6 || apart(spectra(ch), spectra(b[c])) < 1e-4);

let failures = 0, tried = 0;
console.log('hidden settings');
for (const { id } of INSTRUMENTS) {
  const { I, engine } = await player(id, fs), defaults = defaultsOf(I), wrong = [];
  engine.destroy();
  const render = async (set) => {
    const p = await player(id, fs, { ...defaults, ...set }), [lo, hi] = p.I.range || [36, 96], key = Math.min(hi, Math.max(lo + 4, 64));
    const y = p.render(0.6, [[0, 'on', key, 0.7], [0.45, 'off', key]]);
    p.engine.destroy();
    return y;
  };
  for (const more of [{}, ...(HIDING[id] ?? [])]) {
    const P = { ...defaults, ...more }, hidden = paramsOf(I).filter((p) => p.showIf && !p.showIf(P));
    if (!hidden.length) continue;
    const plain = await render(more);
    for (const p of hidden) for (const v of values(p)) {
      if (v === P[p.id]) continue;
      tried++;
      if (!same(plain, await render({ ...more, [p.id]: v }))) wrong.push(`${p.label} (${p.id}) at ${v}${Object.keys(more).length ? ` with ${JSON.stringify(more)}` : ''}`);
    }
  }
  if (wrong.length) { failures++; console.log('  FAIL', id, '\n       ', wrong.join('\n        ')); }
}
console.log(`  ${tried} values of hidden settings tried`);
console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
