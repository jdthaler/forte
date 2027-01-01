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
//                 window shows those first); strip: true puts a switch that is a pedal, or stands in for one
//                 (a mute, a let-ring), in the page's strip right above the keys: sliders, menus and every other
//                 switch stay in the Controls panel; empty: what the group says while showIf hides every one of its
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
//                 shape (the organ's drawbars and switches, tonewheel-params.js), and as plugin parameters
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
// A parameter with control: false has no control on the page: only a preset, a link or a file sets it (the
// notes of a preset's own scale, shared/tuning.js).
//
// Its parts, each in a file of its own: shell-settings.js (what this browser keeps), shell-audio.js (the sound),
// shell-notes.js (keys and pedals), shell-typing.js (the computer's keyboard), shell-midi.js, shell-controls.js (the
// sliders, menus and boxes) and shell-plugin.js. createShell puts them together, and holds what they share: the
// settings (shell.P), which change only through setParam, set and setAll.

import { createKeyboard } from './keyboard.js';
import { presetOptions } from './dropdown.js';
import { unfocus } from './focus.js';
import { resumeMIDI, pageMpe } from './midi.js';
import { attachPresets } from './user-presets.js';
import { choosePreset } from './presets.js';
import { qualityControl } from './quality.js';
import { slideOf } from './expression.js';
import { oneValue } from './readout.js';
import { createMoves, pageMoves } from './moves.js'; // what the faders and MPE move
import { host } from './in-plugin.js';
import { noteName, keyFreq } from './dsp.js';
import { toast } from './toast.js';
import { createSettings } from './shell-settings.js';
import { createAudio } from './shell-audio.js';
import { createNotes } from './shell-notes.js';
import { createTyping } from './shell-typing.js';
import { createMidi } from './shell-midi.js';
import { createControls } from './shell-controls.js';
import { createFollower } from './shell-plugin.js';
/** @import { Config, Param, Shell } from './types.js' */

export { noteName, keyFreq, toast };

const $ = (s) => document.querySelector(s);

// The shortcuts (above) followed: one chosen sets the others, and after any change each names what they are now.
// Returns the config with that done before the page's own onParam.
/** @type {(cfg: Config, shortcuts: Param[], shell: Shell) => Config} */
function withShortcuts(cfg, shortcuts, shell) {
  if (!shortcuts.length) return cfg;
  let following = false;
  const follow = (id, v) => {
    if (following) return;
    following = true;
    try {
      const s = shortcuts.find((p) => p.id === id);
      if (s) shell.set(s.sets(v, shell.P));
      shell.set(Object.fromEntries(shortcuts.map((p) => [p.id, p.shows(shell.P)])));
    } finally { following = false; }
  };
  return { ...cfg, onParam: (id, v, ...rest) => { follow(id, v); cfg.onParam?.(id, v, ...rest); } };
}

/**
 * @param {Config} config
 * @returns {Shell}
 */
export function createShell(config) {
  const RANGE = config.range || [36, 96];
  const ALL = config.groups.flatMap((g) => g.params), SHORTCUTS = ALL.filter((p) => p.sets && p.shows);
  const CON = config.console ?? null, DESK = CON ? CON.groups.flatMap((g) => g.params) : [];
  const DEFAULTS = { ...Object.fromEntries(ALL.map((p) => [p.id, p.def])), ...structuredClone(CON?.defaults ?? {}) };
  const settings = createSettings({ id: config.id, params: ALL, desk: CON?.defaults });
  const shell = /** @type {Shell} */ ({ P: settings.P, DEFAULTS, ALL, audio: null, base: config.base ?? 48, sustain: false, pedal: 0 });
  const cfg = withShortcuts(config, SHORTCUTS, shell);
  /** The settings by parameter, a console's state among them. */
  shell.values = () => (CON ? { ...shell.P, ...CON.get(shell.P) } : shell.P);

  // the keys that play now (the compass, or the whole range once it is opened), and their names where an
  // instrument's keys are not all notes (keyNames)
  const plays = { lo: 0, hi: 0, names: null };
  const bound = () => { [plays.lo, plays.hi] = cfg.compass && !shell.P[cfg.compass.param] ? cfg.compass.keys : RANGE; };
  bound();

  // ---- the parts -------------------------------------------------------------------
  const whenOn = createAudio({ cfg, shell, settings, played: () => moves.apply(shell.P) });
  // What a controller's faders and pad, and the notes' Strike, Glide, Slide, Press and Lift move, as the player
  // chose it (shared/moves.js), with the marks on the sliders MPE has moved
  let painting = 0;
  const moves = createMoves({
    I: cfg, P: shell.values,
    shown: (id) => controls.shown(id),
    set: (id, v) => shell.setParam(id, v),
    changed: () => { shell.applyMix(); shell.sendParams(); },
    paint: () => { painting ||= requestAnimationFrame(() => { painting = 0; controls.showMarks(); }); },
  });
  // MPE: a member channel's bend, slide and pressure are its note's (a note-on's go with it)
  const mpe = pageMpe({ post: (m) => shell.post(m), params: () => shell.P, slide: slideOf(cfg), groups: cfg.groups, moves });
  shell.mpe = mpe.mpe;
  const notes = createNotes({ cfg, shell, params: ALL, range: RANGE, plays, moves, mpe, whenOn });
  shell.noteOn = notes.down; shell.noteOff = notes.up;
  const typing = createTyping({ cfg, shell, params: ALL, plays, notes, moved: () => updateHelp() });
  const velocity = (v) => (cfg.midiVelocity ? cfg.midiVelocity(v) : v); // in the engine's units

  // the on-screen keyboard (multi-touch; shared/keyboard.js), struck harder nearer a key's front end
  if (cfg.partPedal) document.body.dataset.partPedal = '';
  if (cfg.space && !document.body.dataset.space) document.body.dataset.space = cfg.space === 'hold' ? 'Hold' : 'Sustain';
  shell.keys = createKeyboard($('#keyboard'), {
    lo: plays.lo, hi: plays.hi,
    onDown: (k, f) => { const hard = 0.2 + 0.8 * f; return notes.down(k, velocity(hard), undefined, false, hard); }, onUp: notes.up,
    onPressure: notes.press, // as MIDI poly aftertouch
  });

  const midi = createMidi({ cfg, shell, settings, params: ALL, desk: DESK, notes, mpe, moves, velocity });
  const controls = createControls({ cfg, shell, moves });
  pageMoves(moves); // for the MIDI panel (shared/midi-panel.js, shared/rise.js)
  // one just chosen (or let go): the notes held let go of what the engine had of it
  document.addEventListener('forte-moves', (e) => { if (e.detail && moves.takes(e.detail)) mpe.settle(e.detail); });
  qualityControl(); // the device's Quality, after the instrument's groups

  // Panic lets go of everything, the pedal included, and nothing sounds until the next key: not what needs no key
  // either, a hurdy-gurdy's turning drones or an arc's hiss (Jesse, 2026-12-27)
  shell.panic = () => {
    typing.clear(); midi.clear(); notes.clear();
    shell.post({ type: 'panic' });
    shell.audio?.chain?.silence(true);
    moves.panic();
    cfg.onPanic?.();
  };

  // ---- the settings, and what follows them -----------------------------------------
  function updateHelp() {
    if ($('#oct')) $('#oct').textContent = `${noteName(Math.max(plays.lo, shell.base))}–${noteName(Math.min(plays.hi, shell.base + 31))}`;
    if ($('#ctl-read') && cfg.arrows) {
      const p = ALL.find((q) => q.id === cfg.arrows.param);
      $('#ctl-read').textContent = p.fmt ? oneValue(p.fmt(shell.P[p.id])) : String(shell.P[p.id]);
    }
  }
  const rename = () => { if (!cfg.keyNames) return; plays.names = cfg.keyNames(shell.P); shell.keys.names(plays.names); };
  // the compass opened or closed: the keyboard follows, and keys now outside it let go
  const rebound = () => { bound(); shell.keys.setBounds(plays.lo, plays.hi); notes.confine(); typing.confine(); };
  // the settings have changed: the page shows them and keeps them
  const settled = () => { controls.show(); rename(); settings.save(shell.P); updateHelp(); };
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
  const change = (id, v, dragging) => {
    shell.P[id] = v; moves.rest(id);
    if (id === cfg.compass?.param) rebound();
    controls.refresh(id, dragging);
  };
  const changed = (ids) => { controls.refreshOthers(ids); settled(); unchoose(ids); shell.applyMix(); shell.sendParams(); };
  shell.setParam = (id, v, dragging = false) => {
    if (shell.P[id] === v) return;
    change(id, v, dragging);
    changed([id]);
    cfg.onParam?.(id, v, shell.P, ALL.find((q) => q.id === id), dragging);
  };
  // several values at once, a console's state among them (arrays as a whole)
  shell.set = (changes, dragging = false) => {
    const ids = Object.keys(changes).filter((k) => JSON.stringify(shell.P[k]) !== JSON.stringify(changes[k]));
    if (!ids.length) return;
    for (const k of ids) change(k, structuredClone(changes[k]), dragging);
    changed(ids);
    if (ids.length === 1) cfg.onParam?.(ids[0], shell.P[ids[0]], shell.P, ALL.find((q) => q.id === ids[0]) ?? null, dragging);
    else cfg.onParam?.('*', null, shell.P, null, dragging);
  };
  // what the preset chosen last borrowed of the parameters a preset leaves alone (cfg.keep), which the
  // next one puts back (shared/presets.js choosePreset); remembered with the settings
  let lent = settings.recall('lent') ?? {};
  // every value at once; swap: a preset, or the defaults
  shell.setAll = (np, { swap = false, lent: l = {}, pedal = false } = {}) => {
    if (swap) { lent = l; settings.remember('lent', Object.keys(l).length ? l : null); notes.presetPedal(pedal); }
    shell.P = structuredClone({ ...DEFAULTS, ...np });
    midi.restWheel();
    moves.rest();
    controls.refreshAll();
    if (cfg.compass) rebound();
    settled(); shell.applyMix(); shell.sendParams(swap);
    cfg.onParam?.('*', null, shell.P, null, false);
    if (swap) document.dispatchEvent(new CustomEvent('forte-preset', { detail: { ...shell.P } })); // the RISE's panel shows its faders (shared/rise.js)
  };

  // ---- the presets, and the header's buttons ----------------------------------------
  const ps = $('#preset');
  if (ps) {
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
  const fromValues = (v) => (CON
    ? { ...shell.P, ...Object.fromEntries(ALL.filter((p) => p.id in v).map((p) => [p.id, v[p.id]])), ...CON.put({ ...CON.get(shell.P), ...v }, shell.P) }
    : { ...shell.P, ...v });
  shell.presets = attachPresets({
    instrument: cfg, get: () => shell.P, defaults: DEFAULTS, toast,
    ...(CON && { values: (P) => ({ ...P, ...CON.get(P) }) }),
    set: (v, o) => shell.setAll(fromValues(v), o),
  });
  $('#start')?.addEventListener('click', (e) => { shell.startAudio(); unfocus(e.currentTarget); });
  $('#midi-btn')?.addEventListener('click', (e) => { midi.start(); unfocus(e.currentTarget); });
  if (settings.distrusted) setTimeout(() => toast('This page stopped responding at its last settings, so it has started from its defaults.'), 600);
  if (!host) resumeMIDI(midi.start); // MIDI was on before and the browser still grants it: on again, no click (in a plugin, the host has the MIDI)
  $('#panic')?.addEventListener('click', (e) => { shell.panic(); unfocus(e.currentTarget); });
  shell.fromPlugin = createFollower({ cfg, shell, params: ALL, desk: DESK, controls, rebound, updateHelp });

  for (const p of SHORTCUTS) shell.P[p.id] = p.shows(shell.P); // each shortcut names the settings it starts with
  controls.refreshAll();
  controls.show();
  rename();
  shell.keys.labels(typing.labels());
  updateHelp();
  if (host) shell.startAudio();
  return shell;
}
