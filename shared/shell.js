// shell.js — everything a Forte instrument page has in common, so an
// instrument's own main.js only contains its physics and its views.
//
//   import { createShell } from '../../shared/shell.js';
//   const shell = createShell({ … });   // see the config notes below
//
// Expected DOM (copy docs/template/index.html):
//   #start #midi-btn #midi #cpu #panic   header buttons / status pills (#latency follows #cpu: latency.js)
//   #preset #reset #groups               sidebar: presets (shared/layout.js moves them to the controls' bar) and parameter groups
//   #keyboard #oct #toast                keys, octave readout, toast
//   optional: #ctl-read (readout of the ↑/↓ parameter), #hold (Space indicator)
//
// Config: the instrument's descriptor (<slug>/src/<slug>-instrument.js: id, groups, presets, keep,
// range, space, modWheel, wasm, noteData, chain), spread in, plus the page's own:
//   id            instrument slug (its settings are kept in localStorage as forte/<id>/params/v1)
//   groups        parameter groups: [{ title, open?, empty?, bank?, params: [{ id, label, min, max, def, step?, log?,
//                 fmt?(v, P?), hint?, type?: 'select' | 'checkbox', options?: [[value, name]…], showIf?(P),
//                 mainIf?(P), perform?, strip?, stops? }] }]   perform: true marks a control you'd play with (the plugins'
//                 window shows those first); strip: true puts it in the page's strip right above the
//                 keys, which keeps to the few that matter mid-phrase (a pedal, a mute): the rest stay in the
//                 Controls panel, in their groups; empty: what the group says while showIf hides every one of its
//                 controls; bank: true, a row of like sliders (a manual's stops), which stand together in Minimal
//                 and Basic too; stops: true (or stops(P), the values the settings allow) on a slider that picks
//                 one of a few values clicks it into each, on a scale that marks them
//   main          ids of Minimal's controls, which the page opens on, in order: those of the real instrument (its
//                 stops, levers, pedals), then the few that most change its physics. With the volume, which is always
//                 the first, and a control surface (the organ's drawbars), about one row on a desktop.
//                 One with a mainIf(P) is among them only while that holds, and in Advanced always
//   basic         ids of the controls Basic adds to those, in order: the next few, about another row. Advanced
//                 has every control
//   presets       [{ name, p: { …overrides }, group?, pedal? }]   (group: its heading in the menu, where there are
//                 many; pedal: true, played with the pedal down: choosing it presses Sustain and the next one lets
//                 it go; and your own, and links: shared/user-presets.js)
//   keep          param ids kept when switching presets (e.g. ['volume', 'room'])
//   range         [lowest MIDI key, highest MIDI key]   (default [36, 96])
//   compass       { keys: [lo, hi], param }: a historical compass inside `range`, the keys that play
//                 until the checkbox `param` opens the whole range
//   keyNames(P)   for keys that are not all notes (2d CFTs' Primaries keyboard, a primary on each key): the keys
//                 that play with the settings P, Map key → its name, which the key shows; every other key is
//                 dimmed and plays nothing, and a press on one toasts silentKey(P, key). null: every key plays
//   base          MIDI note of the lower-row "Z" key    (default 48)
//   wasm          { name: 'XWasmEngine', module: URL of src/x-wasm.js, binary: URL of wasm/x.wasm }:
//                 the engine, the C++ in native/instruments/<slug> built as WebAssembly
//                 (shared/wasm.js), run by shared/worklet.js (the engine contract is there)
//   chain         the output chain (shared/chain.js): { volume, room?, tone?, body?, … }
//                 node → [tone low-pass] → [body] → master (+ room reverb) → limiter → speakers; analyser before the body
//   midiVelocity(v)  a note's velocity (0..1, after the velocity curve) in the engine's units, for an
//                 engine that wants its own (MIDI and the on-screen keys)
//   keyVelocity   the velocity the computer keys play when there is no `velocity` parameter (0.75)
//   console       { groups, defaults, get(P), put(values, P) }: state the page keeps in P in its own
//                 shape (the organ's drawbars and switches, organ-params.js), and as plugin parameters
//                 (its groups) through get and put: saved, in presets and links, the plugin's window
//                 and the faders. shell.set(changes) changes it, or several parameters at once
//   noteData(key, vel, P, fs)  extra data attached to each noteOn message: what the page offers the
//                 engine so the audio thread needn't build it (e.g. a key's model, from its WebAssembly model)
//   space         'sustain' (Space / CC64 = damper pedal, sent to the engine) | 'hold' (keys latch
//                 while Space is down; shell sends the noteOffs on release) | null
//   partPedal     true when the engine takes the pedal part way down (native/core forte/damper.h:
//                 its felts rest lightly on what they damp), not only up or down from half way
//   arrows        { param: id, step } — ↑/↓ nudge that parameter (by `step`; a log parameter by 1/24 of its range)
//   modWheel      param id driven by MIDI CC1 (wheel at rest = where the control stands, as a preset or a hand
//                 set it, fully up = the maximum), or { param, max } to stop short of the slider's maximum
//   holdHint      { text, ms } for an instrument that speaks only while a key is held: the first
//                 time a key is let go within `ms` (default 300), `text` shows as a toast
// Hooks (all optional, all in addition to the default engine messages):
//   onAudio(audio)  once, with { ctx, node, tone, master, roomGain, analyser, chain }
//   onMessage(msg)  messages from the engine ('stats' already updates #cpu and #latency)
//   onNoteOn(key, vel)  onNoteOff(key)  onSustain(on)  onPanic()  onCC(cc, value)
//   onPressure(value, key|null)  onBend(value)   (MIDI aftertouch 0..1 and pitch bend −1..1; the
//                   engine also receives { type: 'pressure', value, key } and { type: 'bend', value })
//   (MPE, shared/mpe.js: a member channel's bend, slide and pressure go to its note's engine as
//   { type: 'noteBend', key, value }, { type: 'slide', key, value } and pressure: midi.js pageMpe)
//   onParam(id, value, P, param, dragging)   id = '*' after a preset or reset
// A shortcut: a page-only dropdown (pageOnly) that sets other parameters and names what they are,
// with sets(value, P), the changes choosing it makes, shows(P), the option it names now, and
// optionally offers(value, P), whether it lists an option with the settings as they are, and
// optionName(value, P), its name with them (2d CFTs' Named theory lists the family's, each with its
// place in it). The shell applies it and keeps it following; the plugins'
// window draws it too, from the page's own code (native/plugin/editor.html), setting the
// parameters it names. A parameter's dropdown may have offers(value, P) too, and shows(P), the option it
// names when the settings leave no room for the one chosen (2d CFTs' A slide moves, which shows Rotation
// where the theory has no mass to slide): the parameter keeps its value, for settings that have room again.

import { createChain, ringing } from './chain.js';
import { createKeyboard } from './keyboard.js';
import { presetOptions } from './dropdown.js';
import { trimGain, paramsStore } from './registry.js';
import { controlOwns, unfocus } from './focus.js';
import { startMIDI, resumeMIDI, pageMIDI, volumePedal, pedalVolume, wheelMove, SOFT_PEDAL, touched, createSostenuto, pageMpe, controlled, tellFader, rangeWarning, shiftOf } from './midi.js';
import { attachPresets } from './user-presets.js';
import { choosePreset } from './presets.js';
import { connectQuality, qualityControl, cpuReadout } from './quality.js';
import { showLatency } from './latency.js';
import { dress, faceOf } from './faces.js';
import { EXPRESSION_IDS, responds, slideOf } from './expression.js'; // the Expression switches
import { createMoves, markSlider, pageMoves, sliderAt, sliderValue } from './moves.js'; // what the faders and MPE move, and its marks
import { host, pluginAudio, pageValue, keysFrom } from './in-plugin.js';

const $ = (s) => document.querySelector(s);
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const keyFreq = (m) => 440 * 2 ** ((m - 69) / 12);

const LOW = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'];
const LOW_LBL = ['z', 's', 'x', 'd', 'c', 'v', 'g', 'b', 'h', 'n', 'j', 'm', ',', 'l', '.', ';', '/'];
const HIGH = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP', 'BracketLeft', 'Equal', 'BracketRight'];
const HIGH_LBL = ['q', '2', 'w', '3', 'e', 'r', '5', 't', '6', 'y', '7', 'u', 'i', '9', 'o', '0', 'p', '[', '=', ']'];

let toastTimer = 0;
// a note over the keys; with an action ([label, run]), a button that does it, and longer to reach
export function toast(msg, action) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg; t.hidden = false;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-action'; b.textContent = action[0];
    b.addEventListener('click', () => { t.hidden = true; action[1](); });
    t.append(' ', b);
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 9000 : 3500);
}

export function createShell(cfg) {
  const RANGE = cfg.range || [36, 96];
  let LO, HI; // the keys that play now: the compass, or the whole range once it is opened
  const ALL = cfg.groups.flatMap((g) => g.params);
  // the shortcuts: one chosen sets the others; after any change each names what they are now
  const SHORTCUTS = ALL.filter((p) => p.sets && p.shows);
  let following = false;
  const follow = (id, v) => {
    if (following || !SHORTCUTS.length) return;
    following = true;
    try {
      const s = SHORTCUTS.find((p) => p.id === id);
      if (s) shell.set(s.sets(v, shell.P));
      shell.set(Object.fromEntries(SHORTCUTS.map((p) => [p.id, p.shows(shell.P)])));
    } finally { following = false; }
  };
  if (SHORTCUTS.length) {
    const onParam = cfg.onParam;
    cfg = { ...cfg, onParam: (id, v, ...rest) => { follow(id, v); onParam?.(id, v, ...rest); } };
  }
  const CON = cfg.console ?? null, CON_PARAMS = CON ? CON.groups.flatMap((g) => g.params) : [];
  const DEFAULTS = { ...Object.fromEntries(ALL.map((p) => [p.id, p.def])), ...structuredClone(CON?.defaults ?? {}) };
  // a console's state as P keeps it: a stored value of the same shape as its default
  const sameShape = (v, d) => typeof v === typeof d && Array.isArray(v) === Array.isArray(d) && (!Array.isArray(d) || v.length === d.length);
  const STORE = paramsStore(cfg.id);
  // Stored settings may name parameters that are gone or values out of range: keep only known ids, with valid values.
  const valid = (p, v) => {
    if (p.type === 'select') return p.options.some(([k]) => k === v) ? v : p.def;
    if (p.type === 'checkbox') return typeof v === 'boolean' ? v : p.def;
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.def;
  };
  // Settings the page froze at (a sum that never ends, say) would freeze it again at every load. So settings
  // are kept with a mark (UNSURE) that a timer takes off a second later, once the page has run on; the page
  // takes it off too as it goes (pagehide) or goes out of sight, where a phone may end it. A load that finds it
  // (the page stopped within that second and was reloaded or closed) starts from the defaults instead, unless the
  // mark is fresh: then another tab of this instrument put it there just now (a browser reopening its tabs), for
  // nobody closes a frozen page that fast. (Not in a plugin's window: the host keeps its settings.)
  const UNSURE = `${STORE}/unsure`;
  let sureTimer = 0, distrusted = false;
  const unsure = () => {
    if (host) return;
    try { localStorage.setItem(UNSURE, String(Date.now())); } catch { return; }
    clearTimeout(sureTimer);
    sureTimer = setTimeout(sure, 1000);
  };
  const sure = () => { clearTimeout(sureTimer); try { localStorage.removeItem(UNSURE); } catch { /* storage unavailable */ } };
  const load = () => {
    let s = null;
    try {
      const mark = localStorage.getItem(UNSURE);
      if (!host && mark && !(Math.abs(Date.now() - +mark) < 1500) && localStorage.getItem(STORE)) { distrusted = true; localStorage.removeItem(STORE); }
      s = JSON.parse(localStorage.getItem(STORE) || 'null');
    } catch { /* corrupt */ }
    const P = Object.fromEntries(ALL.map((p) => [p.id, s && p.id in s ? valid(p, s[p.id]) : p.def]));
    for (const [k, d] of Object.entries(CON?.defaults ?? {})) P[k] = structuredClone(s && sameShape(s[k], d) ? s[k] : d);
    if (s) unsure(); else sure();
    return P;
  };
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(shell.P)); unsure(); } catch { /* storage unavailable */ } };
  const forget = () => { try { localStorage.removeItem(STORE); } catch { /* storage unavailable */ } sure(); };
  addEventListener('pagehide', sure);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sure(); });

  const shell = { P: load(), DEFAULTS, ALL, audio: null, base: cfg.base ?? 48, sustain: false, pedal: 0 };
  const bounds = () => (cfg.compass && !shell.P[cfg.compass.param] ? cfg.compass.keys : RANGE);
  [LO, HI] = bounds();
  // never a whole row of computer keys out of range at the start either (as shiftOctave and rebound keep it)
  if (shell.base + 11 < LO || shell.base > HI - 12) shell.base = Math.min(Math.ceil(LO / 12) * 12, Math.max(LO, HI - 12));
  const held = new Map(), sounding = new Map(), latched = new Set();
  const sost = createSostenuto(); // CC66
  let soft = false;               // CC67

  // ---- audio ---------------------------------------------------------------
  let starting = null;
  shell.startAudio = () => {
    if (shell.audio) { if (shell.audio.ctx.state !== 'running') shell.audio.ctx.resume(); return Promise.resolve(shell.audio); }
    if (starting) return starting;
    let ctx = null;
    if (host) { // in the plugin's window: the plugin plays, and the views hear it (shared/in-plugin.js)
      starting = (async () => {
        const audio = await pluginAudio(cfg.wasm, (u) => shell.fromPlugin(u));
        audio.node.port.onmessage = (e) => { if (e.data.type !== 'stats' && e.data.type !== 'error') cfg.onMessage?.(e.data); };
        shell.audio = audio;
        cfg.onAudio?.(audio);
        return audio;
      })();
      return starting;
    }
    starting = (async () => {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      if (!ctx.audioWorklet) throw new Error(window.isSecureContext ? 'this browser has no AudioWorklet support' : 'audio needs a secure page — open it with https://');
      // the engine's WebAssembly: its bytes go to the worklet, which compiles them
      const bytes = await (await fetch(cfg.wasm.binary)).arrayBuffer();
      await ctx.audioWorklet.addModule(cfg.wasm.module);
      await ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url)); // forte-processor, and the chain's limiter
      const node = new AudioWorkletNode(ctx, 'forte-processor', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
        processorOptions: { wasm: { name: cfg.wasm.name, bytes }, keyVelocity: cfg.keyVelocity },
      });
      const chain = createChain(ctx, node, cfg.chain || {});
      const analyser = ctx.createAnalyser(); analyser.fftSize = 8192; analyser.smoothingTimeConstant = 0.55;
      chain.tap.connect(analyser);
      node.port.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'stats') {
          const el = $('#cpu');
          if (el) {
            const pct = (x) => `${(x * 100).toFixed(0)} %`;
            cpuReadout(el, m.load); // the rest on hover
            el.title = `${pct(m.load)} of the time available, on average${m.peak !== undefined ? `; the worst block ${pct(m.peak)}` : ''}${m.voices !== undefined ? `. ${m.voices} voices sounding` : ''}. A block over 100 % is an audible dropout.`;
            el.classList.toggle('hot', (m.peak ?? m.load) > 0.8);
          }
          showLatency(ctx); // beside it: the sound's delay, as the browser reports it now (shared/latency.js)
        }
        else if (m.type === 'error') {
          // the engine failed at these settings (shared/guard.js): the page stops keeping them, so a reload
          // starts from the defaults; changing any setting keeps the new ones again
          if (m.failed) {
            forget();
            toast(`${m.message} This page won’t keep these settings.`, $('#reset') && ['Default settings', () => $('#reset').click()]);
          } else toast(m.message);
        }
        cfg.onMessage?.(m);
      };
      node.onprocessorerror = () => toast('The audio engine stopped. Reload the page to restart it.');
      // Params go first, straight to the port. Everything else waits for `starting` and is
      // posted in order (shell.post), so a quick note-off can never overtake its note-on.
      node.port.postMessage(paramsMessage());
      connectQuality(node, { toast }); // the device's Quality (shared/quality.js)
      if (cfg.space === 'sustain') node.port.postMessage({ type: 'sustain', value: shell.pedal });
      if (ctx.state !== 'running') await ctx.resume();
      shell.audio = { ctx, node, tone: chain.tone, master: chain.master, roomGain: chain.roomGain, analyser, chain };
      shell.applyMix();
      cfg.onAudio?.(shell.audio);
      if ($('#start')) {
        const btn = $('#start');
        btn.textContent = `Audio on · ${(ctx.sampleRate / 1000).toFixed(1)} kHz`; btn.classList.add('running');
      }
      return shell.audio;
    })();
    starting.catch((err) => { toast(`Audio failed to start: ${err.message}`); ctx?.close?.().catch(() => {}); starting = null; });
    return starting;
  };
  // swap: a preset's change, which the processor fades across so it doesn't click (shared/worklet.js)
  // … as they are played: with what a fader-like dimension has moved, moved (shared/moves.js)
  const paramsMessage = (swap = false) => ({ type: 'params', P: { ...moves.apply(shell.P) }, ...(swap && { swap }) });
  const sendParams = (swap) => shell.post(paramsMessage(swap));
  shell.sendParams = sendParams;
  shell.post = (m) => { if (host) return; if (shell.audio) shell.audio.node.port.postMessage(m); else if (starting) starting.then((a) => a.node.port.postMessage(m), () => {}); };
  shell.applyMix = () => { if (shell.audio) shell.audio.chain.apply(moves.apply(shell.P), trimGain(cfg.id)); };

  // ---- notes ---------------------------------------------------------------
  // MPE: a member channel's bend, slide and pressure are its note's (a note-on's go with it)
  // What a controller's faders and pad, and the notes' Strike, Glide, Slide, Press and Lift move, as the player
  // chose it (shared/moves.js), with the marks on the sliders MPE has moved
  let painting = 0;
  const moves = createMoves({
    I: cfg, P: () => (CON ? { ...shell.P, ...CON.get(shell.P) } : shell.P),
    shown: (id) => !controls.get(id)?.wrap.hidden,
    set: (id, v) => shell.setParam(id, v),
    changed: () => { shell.applyMix(); sendParams(); },
    paint: () => { painting ||= requestAnimationFrame(() => { painting = 0; showMarks(); }); },
  });
  const notes = pageMpe({ post: (m) => shell.post(m), params: () => shell.P, slide: slideOf(cfg), groups: cfg.groups, moves });
  shell.mpe = notes.mpe;
  // an instrument that speaks only while held says so the first time a key is let go too soon
  const pressedAt = new Map();
  let holdHinted = false;
  // a key outside the keys that play (a MIDI key, or a computer key past the end) says so; a
  // historical compass says what opens it
  function outside(key, midi) {
    const closed = cfg.compass && !shell.P[cfg.compass.param] && key >= RANGE[0] && key <= RANGE[1];
    toast(rangeWarning(key, LO, HI, { ...(midi && shiftOf()), open: closed ? ALL.find((p) => p.id === cfg.compass.param)?.label : '' }));
  }
  // the keys held that play nothing (past the ends, or without a name) and how many hands hold each:
  // the keyboard marks them, so a player sees where their hands are
  const quiet = new Map();
  function hush(key) { quiet.set(key, (quiet.get(key) || 0) + 1); shell.keys.silent(key, true); }
  // own: the note's own expression (MPE), posted just before it; without, a key that had some
  // starts plain again; midi: from a MIDI key
  // hard: the strike, 0…1, where vel is in the engine's units
  const velocityP = ALL.find((p) => p.id === 'velocity');
  async function down(key, vel, own, midi = false, hard = velocityP ? sliderAt(velocityP, vel) : vel) {
    if (key < LO || key > HI) { hush(key); outside(key, midi); return; }
    if (named && !named.has(key)) { hush(key); toast(cfg.silentKey?.(shell.P, key) ?? 'This key plays nothing with these settings.'); return; }
    if (cfg.holdHint) pressedAt.set(key, performance.now());
    latched.delete(key); sost.strike(key);
    // (hands already on it, silent until a setting gave it a sound, hold its note too)
    sounding.set(key, (sounding.get(key) || 0) + (quiet.get(key) || 0) + 1);
    if (quiet.delete(key)) shell.keys.silent(key, false);
    shell.keys.set(key, true);
    if (shell.audio) shell.startAudio(); // resumes a suspended context; no await, so order is kept
    else try { await shell.startAudio(); } catch { return; }
    moves.strike(key, hard); moves.flush(); // (the engine has what the strike moved before the note)
    for (const m of notes.strike(key, own)) shell.post(m);
    shell.post({ type: 'noteOn', key, velocity: vel, data: cfg.noteData?.(key, vel, moves.apply(shell.P), shell.audio.ctx.sampleRate) });
    cfg.onNoteOn?.(key, vel);
  }
  function up(key, velocity) { // velocity: a MIDI note-off's release velocity (0..1), if it sent one
    if (quiet.has(key)) { // a key that never sounded (past the ends, or silent): Hold mustn't latch it
      const n = quiet.get(key) - 1;
      if (n > 0) { quiet.set(key, n); return; }
      quiet.delete(key); shell.keys.silent(key, false);
      if (!sounding.has(key)) moves.lift(key);
      return;
    }
    if (!sounding.has(key)) { moves.lift(key); return; } // (Panic let it go already)
    const n = (sounding.get(key) || 0) - 1;
    if (n > 0) { sounding.set(key, n); return; }
    sounding.delete(key);
    moves.lift(key, velocity);
    if (cfg.holdHint && !holdHinted && !shell.sustain && performance.now() - (pressedAt.get(key) ?? -Infinity) < (cfg.holdHint.ms ?? 300)) {
      holdHinted = true; toast(cfg.holdHint.text);
    }
    if (sost.holds(key)) return;
    release(key, velocity);
  }
  // a key no hand or sostenuto holds: Hold latches it, else its note ends
  function release(key, velocity) {
    if (cfg.space === 'hold' && shell.sustain) { latched.add(key); return; }
    shell.keys.set(key, false);
    const off = () => { shell.post({ type: 'noteOff', key, velocity }); cfg.onNoteOff?.(key); };
    if (shell.audio) off(); else if (starting) starting.then(off, () => {});
  }
  // a reload into a new release of Forte (shared/boot.js) waits while a key or the pedal is held, or the sound rings
  document.addEventListener('forte-can-reload', (e) => {
    if (sounding.size || latched.size || shell.sustain || ringing(shell.audio?.ctx, shell.audio?.analyser)) e.preventDefault();
  });
  const setSostenuto = (on) => { for (const k of sost.set(on, [...sounding.keys(), ...latched])) if (!sounding.has(k)) release(k); };
  shell.noteOn = down; shell.noteOff = up;
  shell.activeKeys = () => [...new Set([...sounding.keys(), ...latched, ...sost.keys()])].sort((a, b) => a - b);
  // the pedal, down (true) or up (false), or where a continuous one stands, 0 … 1: an engine whose
  // dampers can rest part way takes that (native/core forte/damper.h); all else is on from half way
  // kept: it stays down, as after a tap on its button, until the next one (presetPedal)
  function setSustain(at, kept = false) {
    const on = at >= 0.5, turned = on !== shell.sustain;
    shell.pedal = +at; shell.sustain = on;
    if (!on) byPreset = false;
    if (cfg.space === 'sustain') shell.post({ type: 'sustain', value: shell.pedal });
    document.dispatchEvent(new CustomEvent('forte-sustain', { detail: { on, at: shell.pedal, kept } })); // the on-screen pedal follows
    if (!turned) return;
    const el = $('#hold');
    if (el) { el.textContent = on ? 'on' : 'off'; el.className = on ? 'on' : 'off'; }
    if (cfg.space === 'hold' && !on) { for (const k of latched) { shell.keys.set(k, false); shell.post({ type: 'noteOff', key: k }); cfg.onNoteOff?.(k); } latched.clear(); }
    cfg.onSustain?.(on);
  }
  // a preset played with the pedal down (pedal: true) presses it, and the next one chosen lets it go again
  let byPreset = false;
  function presetPedal(down) {
    if (!cfg.space) return;
    if (down) { setSustain(1, true); byPreset = true; } else if (byPreset) setSustain(0);
  }
  // Panic lets go of everything, the pedal included
  shell.panic = () => { sounding.clear(); quiet.clear(); latched.clear(); held.clear(); sost.clear(); soft = false; shell.keys.clearAll(); if (shell.pedal) setSustain(false); shell.post({ type: 'panic' }); moves.panic(); cfg.onPanic?.(); };

  // ---- computer keyboard -----------------------------------------------------
  const codeToKey = (code) => { let i = LOW.indexOf(code); if (i >= 0) return shell.base + i; i = HIGH.indexOf(code); return i >= 0 ? shell.base + 12 + i : null; };
  const labels = () => { const m = new Map(); LOW_LBL.forEach((l, i) => m.set(shell.base + i, l)); HIGH_LBL.forEach((l, i) => { if (!m.has(shell.base + 12 + i)) m.set(shell.base + 12 + i, l); }); return m; };
  const typing = (t) => t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['range', 'checkbox'].includes(t.type)));
  let spaceHeld = false; // the real Space bar (the on-screen pedal sends synthetic events)
  const kbVel = () => shell.P.velocity ?? cfg.keyVelocity ?? 0.75;
  const engineVelocity = (v) => (cfg.midiVelocity ? cfg.midiVelocity(v) : v);
  window.addEventListener('keydown', (e) => {
    // macOS sends no keyup for a key let go while ⌘ is down, and its note would hang: ⌘ lets the keys go
    if (e.key === 'Meta') letGo();
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    // a control reached with Tab keeps its own keys (Space ticks a stop, arrows move a slider);
    // one last touched with the mouse or a finger hands them back (shared/focus.js)
    if (controlOwns(e)) return;
    // a <select> picked from with the pointer would swallow note keys, or step to the next preset
    // on an arrow: hand them back
    if (e.target?.tagName === 'SELECT') { if (e.code === 'Space' || e.code.startsWith('Arrow') || codeToKey(e.code) !== null) e.target.blur(); else return; }
    if (e.code === 'Space' && cfg.space) { e.preventDefault(); if (e.isTrusted) spaceHeld = true; if (!e.repeat) setSustain(true); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); shiftOctave(e.code === 'ArrowLeft' ? -12 : 12); return; }
    if (cfg.arrows && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
      e.preventDefault();
      const p = ALL.find((q) => q.id === cfg.arrows.param), dir = e.code === 'ArrowUp' ? 1 : -1;
      // linear parameters step by `step`; log parameters by 1/24 of the slider's travel
      let v = p.log ? shell.P[p.id] * (p.max / p.min) ** (dir / 24) : shell.P[p.id] + dir * cfg.arrows.step;
      if (p.step) v = Math.round(v / p.step) * p.step;
      shell.setParam(p.id, Math.min(p.max, Math.max(p.min, v)));
      return;
    }
    const key = codeToKey(e.code);
    if (key === null) return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    held.set(e.code, key);
    down(key, kbVel());
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && cfg.space && !controlOwns(e)) { if (e.isTrusted) spaceHeld = false; setSustain(false); return; }
    const key = held.get(e.code);
    if (key !== undefined) { held.delete(e.code); up(key); }
  });
  // Losing focus means no keyup will come: release held keys and a held Space bar.
  const letGo = () => { for (const k of held.values()) up(k); held.clear(); if (spaceHeld) { spaceHeld = false; setSustain(false); } };
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
  function shiftOctave(d) {
    const nb = shell.base + d;
    if (nb + 11 < LO || nb > HI - 12) return; // never a whole row of computer keys out of range
    for (const k of held.values()) up(k);
    held.clear(); shell.base = nb; shell.keys.labels(labels()); updateHelp();
  }
  function updateHelp() {
    if ($('#oct')) $('#oct').textContent = `${noteName(Math.max(LO, shell.base))}–${noteName(Math.min(HI, shell.base + 31))}`;
    if ($('#ctl-read') && cfg.arrows) {
      const p = ALL.find((q) => q.id === cfg.arrows.param);
      $('#ctl-read').textContent = p.fmt ? p.fmt(shell.P[p.id]) : String(shell.P[p.id]);
    }
  }

  // aftertouch, a key's or (null) the channel's
  function press(key, value) {
    moves.press(key, value);
    if (!moves.takes('press')) shell.post({ type: 'pressure', value, key });
    cfg.onPressure?.(value, key);
  }

  // ---- on-screen keyboard (multi-touch; shared/keyboard.js) ----------------------
  if (cfg.partPedal) document.body.dataset.partPedal = '';
  if (cfg.space && !document.body.dataset.space) document.body.dataset.space = cfg.space === 'hold' ? 'Hold' : 'Sustain';
  shell.keys = createKeyboard($('#keyboard'), {
    lo: LO, hi: HI, onDown: (k, f) => down(k, engineVelocity(0.2 + 0.8 * f), undefined, false, 0.2 + 0.8 * f), onUp: up,
    onPressure: press, // as MIDI poly aftertouch
  });

  // ---- MIDI ----------------------------------------------------------------------
  function initMIDI() {
    startMIDI({ onMIDI, status: (t) => { if ($('#midi')) $('#midi').textContent = t; }, button: $('#midi-btn'), controllers: ccs });
  }
  const ccs = moves.map, ccLast = {}; // the descriptor's controllers, and the faders as the player has them
  pageMIDI({ onMIDI, controllers: ccs }); // for what plays the page as a keyboard would (shared/fc300.js)
  // a volume pedal (CC7) moves the Volume control, as the mod wheel moves its control (shared/midi.js)
  const volumeP = cfg.chain?.volume && ALL.find((q) => q.id === cfg.chain.volume);
  if (volumeP) volumePedal((v) => shell.setParam(volumeP.id, pedalVolume(volumeP, v)));
  // the mod wheel's rest and what it set (wheelMove), kept with the settings: a page left with the
  // wheel up comes back to the same rest
  const WHEEL = `${STORE}/wheel`;
  let wheel = null;
  try { wheel = JSON.parse(localStorage.getItem(WHEEL) || 'null'); } catch { /* corrupt */ }
  function onMIDI(ev) {
    const [st, d1, d2] = ev.data, cmd = st & 0xf0;
    const { own: its, with: own } = notes.midi(ev.data);
    if (its) return;
    if (cmd === 0x90 && d2 > 0) { const hard = touched(d2 / 127) * (soft ? SOFT_PEDAL : 1); down(d1, engineVelocity(hard), own, true, hard); } // the velocity curve, the soft pedal
    else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) up(d1, cmd === 0x80 ? d2 / 127 : undefined);
    else if (cmd === 0xb0) {
      if (d1 === 64 && cfg.space) setSustain(d2 / 127);
      else if (d1 === 66 && !(66 in ccs)) setSostenuto(d2 >= 64);
      else if (d1 === 67 && !(67 in ccs)) soft = d2 >= 64; // unless the descriptor gives it a parameter (the Regal's tremulant), as the plugins do
      else if (d1 === 1 && cfg.modWheel) {
        // The wheel rests at 0, so rest = where the control stands and full = its maximum (a resting
        // wheel must neither drag the instrument to the bottom of its range nor undo its preset).
        const mw = typeof cfg.modWheel === 'string' ? { param: cfg.modWheel } : cfg.modWheel;
        const p = ALL.find((q) => q.id === mw.param);
        wheel = wheelMove(p, d2, mw.max ?? p.max, shell.P[p.id], wheel);
        try { localStorage.setItem(WHEEL, JSON.stringify(wheel)); } catch { /* storage unavailable */ }
        shell.setParam(p.id, wheel.set);
      } else if (d1 === 120) shell.panic(); // (All Notes Off, 123, comes as note-offs: createInput)
      else {
        const set = controlled(ccs, [...ALL, ...CON_PARAMS], CON ? { ...shell.P, ...CON.get(shell.P) } : shell.P, d1, d2, ccLast);
        const desk = set && CON_PARAMS.find((q) => q.id === set[0]); // a console's: through its state
        if (desk) { shell.set(CON.put({ ...CON.get(shell.P), [set[0]]: set[1] }, shell.P)); tellFader(d1, desk); }
        else if (set) { shell.setParam(...set); tellFader(d1, ALL.find((q) => q.id === set[0])); }
      }
      cfg.onCC?.(d1, d2);
    } else if (cmd === 0xd0 || cmd === 0xa0) { // channel / polyphonic aftertouch
      const value = (cmd === 0xd0 ? d1 : d2) / 127, key = cmd === 0xa0 ? d1 : null;
      press(key, value);
    } else if (cmd === 0xe0) { // pitch bend, −1 … 1
      const value = Math.max(-1, ((d2 << 7) + d1 - 8192) / 8191);
      shell.post({ type: 'bend', value });
      cfg.onBend?.(value);
    }
  }

  // ---- parameters ------------------------------------------------------------------
  const controls = new Map(), marked = new Set(); // marked: those MPE is moving now
  const toSlider = (p, v) => 1000 * sliderAt(p, v), fromSlider = (p, t) => sliderValue(p, t / 1000);
  // the widest values a slider shows, across its travel, ends and default included: shared/
  // layout.css keeps the room the widest takes (data-widest), so the value doesn't grow and
  // shrink, nor move what sits beside it. A few of the longest (digits counted alike: they are tabular)
  const widest = (p) => {
    const seen = new Set();
    for (let t = 0; t <= 1000; t++) { // every place its slider stops
      for (const v of t === 0 ? [p.min, p.max, p.def, fromSlider(p, t)] : [fromSlider(p, t)]) {
        try { seen.add(String(p.fmt ? p.fmt(v) : v)); } catch { /* a format that needs more than the value */ }
      }
    }
    const shape = (x) => x.replace(/[0-9]/g, '0');
    const longest = [...new Map([...seen].map((x) => [shape(x), x])).values()].sort((x, y) => y.length - x.length);
    return longest.slice(0, 12).join('\n');
  };
  // A readout's gloss, the brackets that end "600 Pa (61 mm of water)": above the keys of a phone
  // held sideways there is no room for it (shared/layout.css leaves it to the control's twin in
  // the Controls), so a strip control's value keeps it in a span of its own, with the room the
  // widest value takes without it (data-widest-short).
  const GLOSS = /^(.*\S)(\s+\([^()]*\))$/;
  const unglossed = (list) => list.split('\n').map((x) => x.replace(GLOSS, '$1')).join('\n');
  const readout = (c, text) => {
    const m = c.p.strip ? GLOSS.exec(text) : null;
    if (!m) { c.val.textContent = text; return; }
    const gloss = document.createElement('span');
    gloss.className = 'gloss'; gloss.textContent = m[2];
    c.val.replaceChildren(m[1], gloss);
  };
  // A slider that picks one of a few values (stops: true, every step from min to max; or stops(P), the values the
  // other settings allow, in order): a position for each, one apart, which its cap clicks into and its scale marks
  // (data-stops, --stops: shared/layout.css). A value between them shows at the nearest; the value stays as it is.
  const stopsOf = (p) => {
    if (typeof p.stops === 'function') return p.stops(shell.P);
    return Array.from({ length: Math.round((p.max - p.min) / p.step) + 1 }, (_, i) => +(p.min + i * p.step).toFixed(9));
  };
  const nearest = (list, v) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);
  const restop = (c) => {
    const list = stopsOf(c.p);
    if (c.stops && list.join() === c.stops.join()) return false;
    c.stops = list;
    c.input.max = list.length - 1;
    c.input.style.setProperty('--stops', Math.max(1, list.length - 1));
    return true;
  };
  const groupNotes = [];
  const slides = cfg.mpe?.slide?.choice; // the dropdown for what a slide moves: in the MIDI panel, as Slide's (shared/moves.js)
  for (const g of cfg.groups) {
    if (g.params.every((p) => p.id === slides)) continue;
    const det = document.createElement('details');
    det.className = 'group'; det.open = g.open !== false;
    det.innerHTML = `<summary>${g.title}</summary>`;
    if (g.id) det.dataset.group = g.id;
    if (g.bank) det.dataset.bank = '';
    // faces first, side by side, then the rest (the page's order, not the parameters')
    for (const p of [...g.params].sort((a, b) => !!faceOf(b) - !!faceOf(a))) {
      if (EXPRESSION_IDS.includes(p.id) && !responds(cfg, p.id)) continue; // a switch for what this instrument doesn't answer to (yet)
      if (p.id === slides) continue;
      const wrap = document.createElement('div');
      wrap.className = 'param';
      if (p.strip) wrap.dataset.perform = ''; // in the strip above the keys (shared/layout.js)
      let input, val = null;
      if (p.type === 'select') {
        wrap.innerHTML = `<label for="p-${p.id}">${p.label}</label>`;
        input = document.createElement('select'); input.id = `p-${p.id}`;
        for (const [k, name] of p.options) input.add(new Option(name, k));
        input.addEventListener('change', () => { shell.setParam(p.id, typeof p.def === 'number' ? +input.value : input.value); unfocus(input); });
        wrap.appendChild(input);
      } else if (p.type === 'checkbox') {
        wrap.classList.add('check');
        input = document.createElement('input'); input.type = 'checkbox'; input.id = `p-${p.id}`;
        input.addEventListener('change', () => { shell.setParam(p.id, input.checked); unfocus(input); });
        const lab = document.createElement('label'); lab.htmlFor = input.id; lab.textContent = p.label;
        wrap.append(input, lab);
      } else {
        wrap.innerHTML = `<div class="row"><label for="p-${p.id}">${p.label}</label><span class="val"></span></div>`;
        val = wrap.querySelector('.val');
        val.dataset.widest = widest(p); // its room for the widest value it shows (shared/layout.css)
        if (p.strip && unglossed(val.dataset.widest) !== val.dataset.widest) val.dataset.widestShort = unglossed(val.dataset.widest);
        input = document.createElement('input');
        input.type = 'range'; input.min = 0; input.max = 1000; input.step = 1; input.id = `p-${p.id}`;
        if (p.stops) input.dataset.stops = '';
        input.addEventListener('input', () => {
          const c = controls.get(p.id);
          shell.setParam(p.id, c.stops ? c.stops[+input.value] : fromSlider(p, +input.value), true);
        });
        input.addEventListener('dblclick', () => shell.setParam(p.id, p.def));
        wrap.appendChild(input);
      }
      // a face: the control drawn as the instrument has it (shared/faces.js), named without the
      // explanation; the whole label stays its accessible name
      const face = dress(wrap, p, input, { reset: () => shell.setParam(p.id, p.def), toSlider });
      // the brackets that end a name, "Strike point (from centre)", in a span of their own: among the
      // main controls it is Strike point (shared/layout.css), and the whole to a screen reader
      const lab = wrap.dataset.face ? null : wrap.querySelector('label'), of = lab && GLOSS.exec(p.label);
      if (of) { const gloss = document.createElement('span'); gloss.className = 'gloss'; gloss.textContent = of[2]; lab.replaceChildren(of[1], gloss); }
      if (p.hint) { const h = document.createElement('div'); h.className = 'hint'; h.textContent = p.hint; wrap.appendChild(h); }
      det.appendChild(wrap);
      controls.set(p.id, { p, input, val, wrap, face });
      if (p.stops && input.type === 'range') restop(controls.get(p.id));
    }
    // a group whose every control is hidden by the others' settings says so, not just its title
    const none = document.createElement('p');
    none.className = 'muted group-empty'; none.hidden = true;
    none.textContent = g.empty ?? 'Nothing to set here with the other settings as they are.';
    det.appendChild(none);
    groupNotes.push([none, g.params.map((p) => p.id)]);
    $('#groups').appendChild(det);
  }
  // Minimal's controls, the volume first, and those Basic adds (shared/layout.js shows them, in this order)
  for (const [which, ids] of [['main', ['volume', ...(cfg.main ?? [])]], ['basic', cfg.basic ?? []]]) ids.forEach((id, i) => { const c = controls.get(id); if (c) c.wrap.dataset[which] = i; });
  pageMoves(moves); // what the faders and MPE move, for the MIDI panel (shared/midi-panel.js, shared/rise.js)
  // one just chosen (or let go): the notes held let go of what the engine had of it
  document.addEventListener('forte-moves', (e) => { if (e.detail && moves.takes(e.detail)) notes.settle(e.detail); });
  qualityControl(); // the device's Quality, after the instrument's groups
  function refresh(id, dragging = false) {
    const c = controls.get(id);
    if (!c) return;
    if (EXPRESSION_IDS.includes(id)) tellSwitches(); // a Seaboard's panel shows it too
    const v = shell.P[id];
    if (c.p.type === 'select') { c.input.value = c.p.shows ? c.p.shows(shell.P) : v; c.face?.show(); }
    else if (c.p.type === 'checkbox') c.input.checked = !!v;
    else {
      if (!dragging) c.input.value = c.stops ? nearest(c.stops, v) : toSlider(c.p, v);
      c.face?.show();
      readout(c, c.p.fmt ? c.p.fmt(v, shell.P) : String(v)); // a format may read the other settings (fmt(v, P))
      c.input.setAttribute('aria-valuetext', c.val.textContent);
      if (marked.has(id)) showMarks(); // (its readout is where it is moved to)
    }
  }
  // Where MPE has the sliders now (moves.marks): a mark on each for each finger that moves it, and its readout there
  // while one does; its cap stays where it is set (shared/layout.css --marks, --trail, --ring)
  function showMarks() {
    const now = moves.marks();
    for (const id of marked) {
      if (now.has(id)) continue;
      marked.delete(id);
      const c = controls.get(id);
      for (const v of ['--marks', '--trail', '--ring']) c.wrap.style.removeProperty(v);
      delete c.wrap.dataset.moved;
      refresh(id);
    }
    for (const [id, m] of now) {
      const c = controls.get(id);
      if (c?.input.type !== 'range' || !c.val) continue;
      marked.add(id);
      markSlider(c.wrap, m.at, sliderAt(c.p, shell.P[id]));
      readout(c, c.p.fmt ? c.p.fmt(m.value, { ...shell.P, [id]: m.value }) : String(m.value));
    }
  }
  // a dropdown's list, a shortcut's or a parameter's that offers(value, P): the options it offers with the settings as
  // they are, and the one it shows, shows(P) where it has one (what a choice the settings leave no room for comes to)
  const offer = ({ p, input }) => {
    const now = p.shows ? p.shows(shell.P) : shell.P[p.id];
    const list = p.options.filter(([k]) => k === now || p.offers(k, shell.P)).map(([k, name]) => [k, p.optionName?.(k, shell.P) ?? name]);
    if (list.map((o) => o.join('\t')).join('\n') !== [...input.options].map((o) => `${o.value}\t${o.textContent}`).join('\n')) {
      input.replaceChildren(...list.map(([k, name]) => new Option(name, k)));
    }
    input.value = now;
  };
  // a readout whose format reads the other settings (fmt(v, P), two arguments) is written again when they change
  const readOthers = (ids) => {
    for (const [id, c] of controls) if (!ids.includes(id) && c.p.fmt?.length > 1 && c.p.type !== 'select' && c.p.type !== 'checkbox') refresh(id);
  };
  // the keys that play and their names, where an instrument's keys are not all notes (keyNames)
  let named = null;
  const rename = () => { if (!cfg.keyNames) return; named = cfg.keyNames(shell.P); shell.keys.names(named); };
  // the compass opened or closed: the keyboard follows, and keys now outside it let go
  const rebound = () => {
    [LO, HI] = bounds();
    shell.keys.setBounds(LO, HI);
    for (const k of shell.activeKeys()) {
      if (k >= LO && k <= HI) continue;
      const hands = sounding.get(k); // still on it, though it plays nothing now
      if (hands) { quiet.set(k, hands); shell.keys.silent(k, true); }
      sounding.delete(k); latched.delete(k); sost.strike(k); shell.keys.set(k, false);
      shell.post({ type: 'noteOff', key: k }); cfg.onNoteOff?.(k);
    }
    if (shell.base + 11 < LO || shell.base > HI - 12) shiftOctave(Math.min(Math.ceil(LO / 12) * 12, Math.max(LO, HI - 12)) - shell.base);
  };
  const refreshVisibility = () => {
    for (const { p, wrap } of controls.values()) {
      wrap.hidden = p.showIf ? !p.showIf(shell.P) : false;
      if (p.mainIf) wrap.classList.toggle('more-only', !p.mainIf(shell.P));
    }
    for (const c of controls.values()) if (typeof c.p.stops === 'function' && c.stops && restop(c)) refresh(c.p.id);
    for (const c of controls.values()) if (c.p.offers) offer(c);
    for (const [note, ids] of groupNotes) note.hidden = ids.some((id) => !controls.get(id)?.wrap.hidden);
    // MPE and faders lists the controls that show, and follows the switches
    const key = [...controls.values()].map((c) => +c.wrap.hidden).join('') + [...EXPRESSION_IDS, slides].map((id) => shell.P[id]).join() + (slides ? ALL.find((p) => p.id === slides).shows?.(shell.P) : '');
    if (key !== listed) { listed = key; moves.tell(); }
  };
  let listed = '';
  // a control moved: the menu names the preset the sound is now, or says Custom configuration
  // (shared/user-presets.js), unless it was one a preset keeps as it was (the volume, the room:
  // cfg.keep) and the chosen preset doesn't set it, as a volume pedal moves it
  const kept = new Set(cfg.keep ?? []);
  const unchoose = (ids) => {
    const ps = $('#preset');
    if (!ps) return;
    const sets = /^\d+$/.test(ps.value) ? cfg.presets?.[+ps.value]?.p : null;
    if (!ids.some((k) => !kept.has(k) || (sets && k in sets))) return;
    if (shell.presets) shell.presets.moved(); else ps.value = '';
  };
  shell.setParam = (id, v, dragging = false) => {
    if (shell.P[id] === v) return;
    shell.P[id] = v; moves.rest(id);
    if (id === cfg.compass?.param) rebound();
    refresh(id, dragging); readOthers([id]); refreshVisibility(); rename(); save(); updateHelp();
    unchoose([id]);
    shell.applyMix(); sendParams();
    cfg.onParam?.(id, v, shell.P, ALL.find((q) => q.id === id), dragging);
  };
  // several values at once, a console's state among them (arrays as a whole)
  shell.set = (changes, dragging = false) => {
    const ids = Object.keys(changes).filter((k) => JSON.stringify(shell.P[k]) !== JSON.stringify(changes[k]));
    if (!ids.length) return;
    for (const k of ids) { shell.P[k] = structuredClone(changes[k]); moves.rest(k); if (k === cfg.compass?.param) rebound(); refresh(k, dragging); }
    readOthers(ids); refreshVisibility(); rename(); save(); updateHelp();
    unchoose(ids);
    shell.applyMix(); sendParams();
    if (ids.length === 1) cfg.onParam?.(ids[0], shell.P[ids[0]], shell.P, ALL.find((q) => q.id === ids[0]) ?? null, dragging);
    else cfg.onParam?.('*', null, shell.P, null, dragging);
  };
  // what the preset chosen last borrowed of the parameters a preset leaves alone (cfg.keep), which the
  // next one puts back (shared/presets.js choosePreset); remembered with the settings
  const LENT = `${STORE}/lent`;
  let lent = {};
  try { lent = JSON.parse(localStorage.getItem(LENT) || 'null') ?? {}; } catch { /* corrupt */ }
  const lend = (l) => { lent = l; try { if (Object.keys(l).length) localStorage.setItem(LENT, JSON.stringify(l)); else localStorage.removeItem(LENT); } catch { /* storage unavailable */ } };
  shell.setAll = (np, { swap = false, lent: l = {}, pedal = false } = {}) => {
    if (swap) { lend(l); presetPedal(pedal); } // a preset, or the defaults
    shell.P = structuredClone({ ...DEFAULTS, ...np });
    wheel = null; // the wheel starts from the preset's value
    moves.rest();
    for (const id of controls.keys()) refresh(id);
    if (cfg.compass) rebound();
    refreshVisibility(); rename(); save(); updateHelp(); shell.applyMix(); sendParams(swap);
    cfg.onParam?.('*', null, shell.P, null, false);
    if (swap) document.dispatchEvent(new CustomEvent('forte-preset', { detail: { ...shell.P } })); // a preset: the RISE's panel shows its faders (shared/rise.js)
  };
  if ($('#preset')) {
    const ps = $('#preset');
    ps.add(new Option('Custom configuration', '')); // the settings are no preset's (shared/user-presets.js)
    ps.append(...presetOptions(cfg.presets || [], (pr, i) => new Option(pr.name, i), cfg.picks));
    ps.addEventListener('change', () => {
      if (ps.value === '') return;
      const pr = cfg.presets[+ps.value], got = choosePreset(cfg, pr, shell.P, DEFAULTS, lent);
      shell.setAll(got.P, { swap: true, lent: got.lent, pedal: pr.pedal });
      unfocus(ps);
    });
  }
  $('#reset')?.addEventListener('click', () => { shell.setAll({ ...DEFAULTS }, { swap: true }); if ($('#preset')) $('#preset').value = ''; });
  // your own presets and shared links, in the same menu (shared/user-presets.js)
  // (a console's state goes in as its parameters, and comes back through put)
  shell.presets = attachPresets({
    instrument: cfg, get: () => shell.P, defaults: DEFAULTS, toast,
    ...(CON && { values: (P) => ({ ...P, ...CON.get(P) }) }),
    set: (v, o) => shell.setAll(CON ? { ...shell.P, ...Object.fromEntries(ALL.filter((p) => p.id in v).map((p) => [p.id, v[p.id]])), ...CON.put({ ...CON.get(shell.P), ...v }, shell.P) } : { ...shell.P, ...v }, o),
  });
  $('#start')?.addEventListener('click', (e) => { shell.startAudio(); unfocus(e.currentTarget); });
  $('#midi-btn')?.addEventListener('click', (e) => { initMIDI(); unfocus(e.currentTarget); });
  if (distrusted) setTimeout(() => toast('This page stopped responding at its last settings, so it has started from its defaults.'), 600); // (load's UNSURE)
  if (!host) resumeMIDI(initMIDI); // MIDI was on before and the browser still grants it: on again, no click (in a plugin, the host has the MIDI)
  $('#panic')?.addEventListener('click', (e) => { shell.panic(); unfocus(e.currentTarget); });

  // ---- in the plugin's window (shared/in-plugin.js): its values, keys and pedal ----------------
  // The plugin's parameters, by its index: the page's own (a console's or the plugin's own, such as
  // the velocity curve, are not)
  const pluginParams = host ? host.describe.params.map((q) => [...ALL, ...CON_PARAMS].find((p) => p.id === q.id) ?? null) : [];
  const pluginKeys = keysFrom({
    on: (key, vel) => { shell.keys.set(key, true); cfg.onNoteOn?.(key, vel); },
    off: (key) => { shell.keys.set(key, false); cfg.onNoteOff?.(key); },
    pedal: (on) => { shell.sustain = on; shell.pedal = +on; cfg.onSustain?.(on); document.dispatchEvent(new CustomEvent('forte-sustain', { detail: { on, at: shell.pedal } })); },
  });
  shell.fromPlugin = (u) => {
    const changed = [], desk = {};
    for (const [i, , , v] of u.p || []) {
      const p = pluginParams[i];
      if (!p || v === undefined) continue;
      const value = pageValue(p, v);
      if (CON_PARAMS.includes(p)) { if (CON.get(shell.P)[p.id] !== value) desk[p.id] = value; continue; }
      if (shell.P[p.id] === value) continue;
      shell.P[p.id] = value;
      if (p.id === cfg.compass?.param) rebound();
      refresh(p.id);
      changed.push(p);
    }
    if (Object.keys(desk).length) { Object.assign(shell.P, structuredClone(CON.put({ ...CON.get(shell.P), ...desk }, shell.P))); changed.push(null, null); }
    if (changed.length) {
      refreshVisibility(); updateHelp();
      if (changed.length === 1) cfg.onParam?.(changed[0].id, shell.P[changed[0].id], shell.P, changed[0], false);
      else cfg.onParam?.('*', null, shell.P, null, false);
    }
    pluginKeys(u);
  };

  // ---- the Expression switches in the MIDI panel (shared/midi-panel.js) -------------------------
  // The panel asks for them ('forte-switches?') once it is up, and the shell answers with
  // 'forte-switches' ({ id: on } for each switch this instrument answers to), and again whenever
  // one changes, whatever changed it; the panel turns one with 'forte-switch' ({ id, on }), as its
  // checkbox here would.
  function tellSwitches() {
    if (shell.tellingSwitches) return;
    shell.tellingSwitches = true;
    queueMicrotask(() => {
      shell.tellingSwitches = false;
      const detail = Object.fromEntries(EXPRESSION_IDS.filter((id) => controls.has(id)).map((id) => [id, !!shell.P[id]]));
      document.dispatchEvent(new CustomEvent('forte-switches', { detail }));
    });
  }
  document.addEventListener('forte-switches?', tellSwitches);
  document.addEventListener('forte-switch', (e) => {
    const { id, on } = e.detail ?? {};
    if (EXPRESSION_IDS.includes(id) && controls.has(id)) shell.setParam(id, !!on);
  });

  for (const p of SHORTCUTS) shell.P[p.id] = p.shows(shell.P); // each shortcut names the settings it starts with
  for (const id of controls.keys()) refresh(id);
  refreshVisibility();
  rename();
  shell.keys.labels(labels());
  updateHelp();
  if (host) shell.startAudio();
  return shell;
}
