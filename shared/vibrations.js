// vibrations.js — "Background vibrations": the two sounds from outside that shake ABRACADABRA's and
// CUORE's detectors, in a group after the instrument's own, each with a switch of its own. The
// pulse-tube cooler that keeps the detector cold: its rotary valve's thunk, the helium's hiss into the
// cold head and its sigh out, 1.4 times a second. And (CUORE) the sea, whose waves its crystals hear
// as microseisms: surf that rises, falls and brightens with the swell.
//
// Page only: the sound is made with Web Audio nodes on the page's AudioContext, straight into the
// output's limiter (after the instrument's volume and room), and its settings are kept in this
// browser, in no preset or link. Both are off when a page opens.
//
//   const vibrations = attachVibrations(shell, { id, cooler: 'what its ⓘ says', sea: '…' })   (either may be left out)
//   vibrations.stop()   from the page's onPanic
//
// The pure parts (COOLER, coolerHits, SEA, swell, surfAt) are exported for test/vibrations-tests.mjs.

import { unfocus } from './focus.js';

// ---- the cooler ----------------------------------------------------------------------------------
export const RATE = { min: 0.5, max: 4, def: 1.4 }; // cycles a second; ABRACADABRA's and CUORE's turn at 1.4
// one cycle: [sound, when (of the cycle), how loud]. The valve opens to the compressor's high side at 0
// and to its low side half way round.
/** @type {[string, number, number][]} */
export const COOLER = [['thunk', 0, 0.9], ['inhale', 0, 0.75], ['valve', 0.25, 0.45], ['exhale', 0.5, 0.75], ['valve', 0.75, 0.45]];
// the hits of the cycle that starts at t (s), at a rate (Hz): [sound, time, how loud]
export const coolerHits = (t, rate) => COOLER.map(([name, at, v]) => [name, t + at / rate, v]);

// ---- the sea -------------------------------------------------------------------------------------
// The sea states (the Douglas scale's): the waves' height, in metres, and the swell's period. Sea
// waves run at 0.1–0.4 Hz, longer as they grow; CUORE's noise near 0.6 Hz grows with their height.
export const SEA = [
  { id: 'calm', name: 'Calm (0.1 m)', height: 0.1, period: 3 },
  { id: 'slight', name: 'Slight (1 m)', height: 1, period: 5 },
  { id: 'moderate', name: 'Moderate (2 m)', height: 2, period: 6.5 },
  { id: 'rough', name: 'Rough (3.5 m)', height: 3.5, period: 8 },
  { id: 'storm', name: 'Storm (5 m)', height: 5, period: 10 },
];
// The swell at time t (s): 0 in a trough, 1 on a crest; two trains of waves, the second a little
// longer, so no two crests are alike.
export function swell(t, period) {
  const a = Math.sin((2 * Math.PI * t) / period), b = Math.sin((2 * Math.PI * t) / (period * 1.37) + 1.1);
  return Math.min(1, Math.max(0, 0.5 + 0.35 * a + 0.15 * b));
}
// the surf then: its loudness, and how bright it is (its low-pass, Hz)
export function surfAt(t, sea) {
  const w = swell(t, sea.period);
  return { gain: 0.04 + 0.05 * sea.height * (0.2 + 0.8 * w), bright: 300 + 250 * sea.height * w };
}

// ---- the sounds -----------------------------------------------------------------------------------
// Every hit is a few Web Audio nodes, scheduled at its time, gone when it ends.
function voices(ctx, out) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, peak, attack, decay) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(0, t + attack, decay / 4);
    return g;
  };
  const end = (t, decay) => t + decay * 1.5 + 0.05;
  const hiss = (t, v, { type = 'bandpass', f, f2 = null, q = 1, attack = 0.001, decay, gain }) => {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + attack + decay);
    const g = env(t, gain * v, attack, decay);
    src.connect(flt).connect(g).connect(out);
    src.start(t, Math.random() * 0.5); src.stop(end(t, attack + decay));
  };
  const tone = (t, v, { type = 'sine', f, f2 = null, sweep = 0.05, attack = 0.001, decay, gain, filter = null }) => {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sweep);
    const g = env(t, gain * v, attack, decay);
    if (filter) { const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = filter; flt.Q.value = 3; o.connect(flt).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(end(t, attack + decay));
  };
  return {
    // the valve turning to high pressure, the cold head knocked
    thunk: (t, v) => { tone(t, v, { f: 70, f2: 48, sweep: 0.06, decay: 0.22, gain: 0.8 }); hiss(t, v, { type: 'lowpass', f: 900, decay: 0.03, gain: 0.25 }); },
    // the helium rushing in, the pressure rising to ~2 MPa
    inhale: (t, v) => hiss(t, v, { f: 700, f2: 2600, q: 1.2, attack: 0.12, decay: 0.16, gain: 0.35 }),
    // and out to the compressor's low side, a softer, darker sigh
    exhale: (t, v) => hiss(t, v, { type: 'lowpass', f: 1400, f2: 300, attack: 0.03, decay: 0.32, gain: 0.4 }),
    // the valve's motor ticking round
    valve: (t, v) => tone(t, v, { type: 'square', f: 3200, decay: 0.006, gain: 0.07, filter: 3200 }),
    surf: () => {
      const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 500; flt.Q.value = 0.5;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(flt).connect(g).connect(out); src.start();
      return { flt, g, stop: (t) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.4); src.stop(t + 3); } };
    },
  };
}

// ---- the panel ------------------------------------------------------------------------------------
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** @type {(shell: any, how?: { id?: string, cooler?: string, sea?: string }) => any} */
export function attachVibrations(shell, { id, cooler, sea } = {}) {
  const STORE = `forte/${id}/vibrations/v1`, DEF = { rate: RATE.def, sea: 'moderate', volume: 0.6 };
  let S = { ...DEF };
  try { S = { ...DEF, ...JSON.parse(localStorage.getItem(STORE) || 'null') }; } catch { /* corrupt or unavailable */ }
  const within = (v, lo, hi, def) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : def);
  S.rate = within(S.rate, RATE.min, RATE.max, DEF.rate);
  S.volume = within(S.volume, 0, 1, DEF.volume);
  if (!SEA.some((x) => x.id === S.sea)) S.sea = DEF.sea;
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* storage unavailable */ } };

  // the group, built as shell.js builds the instrument's (shared/layout.js gives it its ⓘs)
  const det = el('details', 'group'); det.open = true;
  det.append(el('summary', '', 'Background vibrations'));
  const toggle = (name, label, hint) => {
    const wrap = el('div', 'param check'), input = el('input'), lab = el('label', '', label);
    input.type = 'checkbox'; input.id = `vib-${name}`; lab.htmlFor = input.id;
    wrap.append(input, lab, el('div', 'hint', hint));
    det.append(wrap);
    input.addEventListener('change', () => { turn(name, input.checked); unfocus(input); });
    return input;
  };
  /**
   * @type {(name: string, label: string, how: { min: number, max: number, step: number, hint: string,
   *   fmt: (v: number) => string, set?: () => void }) => void}
   */
  const slider = (name, label, { min, max, step, hint, fmt, set }) => {
    const wrap = el('div', 'param'), row = el('div', 'row'), lab = el('label', '', label), val = el('span', 'val'), input = el('input');
    Object.assign(input, { type: 'range', id: `vib-${name}`, min, max, step });
    lab.htmlFor = input.id;
    row.append(lab, val); wrap.append(row, input, el('div', 'hint', hint));
    det.append(wrap);
    const show = () => { input.value = S[name]; val.textContent = fmt(S[name]); input.setAttribute('aria-valuetext', val.textContent); };
    const to = (v) => { S[name] = v; save(); show(); set?.(); };
    input.addEventListener('input', () => to(+input.value));
    input.addEventListener('dblclick', () => to(DEF[name]));
    input.addEventListener('change', () => unfocus(input));
    show();
  };

  const switches = {};
  if (cooler) {
    switches.cooler = toggle('cooler', 'Pulse-tube cooler', cooler);
    slider('rate', 'Cooler’s rate', { min: RATE.min, max: RATE.max, step: 0.05, fmt: (v) => `${v.toFixed(2)} Hz`,
      hint: 'How many times a second the valve goes round. The experiment’s turns at 1.4; double-click to go back to it.' });
  }
  if (sea) {
    switches.sea = toggle('sea', 'The sea', sea);
    const wrap = el('div', 'param'), sel = el('select'), lab = el('label', '', 'Sea state');
    sel.id = 'vib-state'; lab.htmlFor = sel.id;
    for (const s of SEA) sel.add(new Option(s.name, s.id));
    sel.value = S.sea;
    sel.addEventListener('change', () => { S.sea = sel.value; save(); unfocus(sel); });
    wrap.append(lab, sel, el('div', 'hint', 'How high the waves run, on the Douglas scale, and so how long the swell is: from 3 s when calm to 10 s in a storm (sea waves run at 0.1–0.4 Hz). The higher they are, the louder the surf and the more it rises and falls.'));
    det.append(wrap);
  }
  const dB = (v) => (v <= 0.001 ? 'off' : `${(20 * Math.log10(v / DEF.volume)).toFixed(1)} dB`);
  slider('volume', 'Vibrations’ volume', { min: 0, max: 1, step: 0.001, fmt: dB,
    hint: 'How loud they are beside the instrument, whose own Volume leaves them alone.', set: () => bus?.gain.setTargetAtTime(S.volume, bus.context.currentTime, 0.02) });
  document.querySelector('#groups')?.appendChild(det);

  // ---- a look-ahead clock that schedules both on the audio clock ------------------------------------
  let bus = null, kit = null, surf = null, timer = 0, nextCycle = 0, nextSwell = 0, t0 = 0;
  const on = { cooler: false, sea: false };
  // a reload into a new release of Forte (shared/boot.js) waits while they sound
  document.addEventListener('forte-can-reload', (e) => { if (on.cooler || on.sea) e.preventDefault(); });
  async function turn(name, want) {
    if (want) {
      let audio;
      try { audio = await shell.startAudio(); } catch { switches[name].checked = false; return; }
      if (!switches[name].checked) return; // off again before the sound was
      if (!bus) {
        bus = audio.ctx.createGain(); bus.gain.value = S.volume;
        bus.connect(audio.chain?.limiter ?? audio.master);
        kit = voices(audio.ctx, bus);
      }
      const now = bus.context.currentTime + 0.06;
      if (name === 'cooler') nextCycle = now; else { nextSwell = t0 = now; surf ??= kit.surf(); }
    } else if (name === 'sea') { surf?.stop(bus.context.currentTime); surf = null; }
    on[name] = want;
    clearInterval(timer); timer = 0;
    if (on.cooler || on.sea) { timer = setInterval(tick, 25); tick(); }
  }
  function tick() {
    const now = bus.context.currentTime, until = now + (document.hidden ? 1.5 : 0.12); // a hidden page's timers run once a second
    if (on.cooler) {
      if (nextCycle < now - 0.2) nextCycle = now + 0.02; // the clock was held up: catch up
      for (; nextCycle < until; nextCycle += 1 / S.rate) for (const [name, t, v] of coolerHits(nextCycle, S.rate)) kit[name](t, v);
    }
    if (on.sea) {
      if (nextSwell < now - 0.2) nextSwell = now + 0.02;
      for (const state = SEA.find((x) => x.id === S.sea); nextSwell < until; nextSwell += 0.1) {
        const { gain, bright } = surfAt(nextSwell - t0, state);
        surf.g.gain.linearRampToValueAtTime(gain, nextSwell); surf.flt.frequency.linearRampToValueAtTime(bright, nextSwell);
      }
    }
  }
  return {
    stop() { for (const [name, s] of Object.entries(switches)) if (s.checked || on[name]) { s.checked = false; turn(name, false); } },
    get running() { return on.cooler || on.sea; },
  };
}
