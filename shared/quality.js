// quality.js — the Quality setting: how much of its physics an instrument plays (forte/engine.h,
// Quality). High plays everything, as the instruments always have; Medium and Low trim what costs
// the most and is heard the least, for phones and older computers. It belongs to the device, not
// the sound: one choice for every page in this browser, kept in localStorage, in no preset or link.
// The plugins have it as a parameter of their own (native/plugin/plugin.cpp).
//
//   connectQuality(node, { toast })  a page's engine (its forte-processor node): sent the choice
//                                    now and whenever it changes; its CPU reports, watched for
//                                    dropouts, suggest a lower setting (once a visit)
//   qualityControl()                 the choice, in the header: what the CPU and latency readouts open, with
//                                    how the world behind the page moves (shared/world.js) under it
//   cpuReadout(el, load)             the CPU readout's text, "CPU 12 %", at a width that holds
//                                    (the latency's beside it: shared/latency.js)

import { unfocus } from './focus.js';
import { QUALITY_LEVELS } from './wasm.js';
import { latencyReadout, readoutText } from './latency.js';
import { MOTIONS, motion, setMotion, onMotion } from './world.js';
import { inPlugin } from './in-plugin.js';

export const QUALITIES = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
const KEY = 'forte.quality';
export const QUALITY_HINT = 'How much of the physics this device plays. If the sound crackles or drops out, Medium and Low play fewer voices, partials and optional effects (each instrument’s notes say which), and cost less. It applies to every instrument in this browser; presets and links leave it alone.';

let level = read();
const nodes = new Set(), listeners = new Set();
let suggested = false;

function read() {
  try { const q = localStorage.getItem(KEY); return QUALITY_LEVELS.includes(q) ? q : 'high'; } catch { return 'high'; }
}
export const quality = () => level;
export function setQuality(q) {
  if (!QUALITY_LEVELS.includes(q) || q === level) return;
  try { localStorage.setItem(KEY, q); } catch { /* private mode: for this page only */ }
  take(q);
}
function take(q) {
  if (q === level) return;
  level = q;
  for (const n of nodes) n.port.postMessage({ type: 'quality', level });
  for (const f of listeners) f(level);
}
// another tab changed it: this one follows
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) take(read()); });

// The engine's node: its quality now and on every change, and its CPU reports watched. Over budget
// in three of the last six reports (about 1.5 s): the worst block took longer than the block lasts,
// or the engine averaged over 70 % of it, which a phone's audio thread rarely survives.
/** @type {(node: AudioWorkletNode, how?: { toast?: (text: string) => void }) => () => void} */
export function connectQuality(node, { toast = () => {} } = {}) {
  nodes.add(node);
  node.port.postMessage({ type: 'quality', level });
  const recent = [];
  node.port.addEventListener('message', (e) => {
    const m = e.data;
    if (m?.type !== 'stats' || suggested || level === 'low') return;
    recent.push((m.peak ?? 0) > 1 || m.load > 0.7);
    if (recent.length > 6) recent.shift();
    if (recent.filter(Boolean).length < 3) return;
    suggested = true;
    const next = level === 'high' ? 'Medium' : 'Low';
    toast(`The audio is struggling on this device. Press CPU at the top and choose Quality: ${next}.`);
  });
  node.port.start?.();
  return () => { nodes.delete(node); };
}

// The CPU readout: "CPU 12 %", its number in the room three digits take (data-widest,
// shared/layout.css), so neither the pill nor what is beside it moves as the load changes.
export function cpuReadout(el, load) {
  const num = el.querySelector('.forte-num') ?? readoutText(el, 'CPU', '100', '%');
  const text = (load * 100).toFixed(0);
  if (num.textContent !== text) num.textContent = text;
}

// The choice is behind the readouts, in the header: "CPU 12 % | Latency 21 ms" is one button (dashes until
// the audio plays), the page's audio load and what to do about it in one place, and pressing it opens the
// three choices, and the Background motion's three after them (the ones on are ticked: data-on, shared/dropdown.js). It is a <select> laid over the readouts, out of sight, so a finger, a keyboard and a
// screen reader have it as they have any menu; its tooltip says what each readout would.
const WHAT = { high: 'High: all of the physics', medium: 'Medium: less of it, if the sound crackles', low: 'Low: the least, for a slow device' };
export function qualityControl() {
  if (document.querySelector('#quality')) return null;
  const cpu = document.querySelector('#cpu');
  if (!cpu) return null;
  const sel = document.createElement('select'), list = document.createElement('optgroup');
  sel.id = 'quality';
  sel.className = 'forte-quality';
  sel.setAttribute('aria-label', 'CPU, latency, Quality and Background motion');
  list.label = 'Quality';
  for (const [id] of QUALITIES) list.append(new Option(WHAT[id], id));
  sel.append(list);
  sel.value = level;
  // the motion's choices stand in the same menu, whose value is the Quality: picking one leaves that as it was
  const moves = document.createElement('optgroup');
  moves.label = 'Background motion';
  for (const [id, name] of MOTIONS) moves.append(Object.assign(new Option(name, `motion:${id}`), { motion: id }));
  const ticks = () => {
    for (const [i, o] of /** @type {HTMLOptionElement[]} */ ([...moves.children]).entries()) {
      const on = o.motion === motion();
      o.toggleAttribute('data-on', on); o.label = MOTIONS[i][1] + (on ? ' ✓' : '');
    }
  };
  if (!inPlugin) { sel.append(moves); ticks(); onMotion(ticks); }
  sel.addEventListener('change', () => {
    const m = sel.selectedOptions[0]?.motion;
    if (m) { sel.value = level; setMotion(m); } else setQuality(sel.value);
    unfocus(sel);
  });
  listeners.add((q) => { sel.value = q; });
  const pill = document.createElement('span'); // the readouts, with the choice over them
  pill.className = 'forte-load';
  const readouts = document.createElement('span'); // the CPU's, and the latency's after it (shared/latency.js)
  readouts.className = 'forte-readouts';
  cpu.before(pill);
  readouts.append(cpu);
  pill.append(readouts, sel);
  readoutText(cpu, 'CPU', '100', '%').textContent = '–';
  latencyReadout();
  const says = () => { sel.title = [cpu.title, document.querySelector('#latency')?.title, `Quality is ${QUALITIES.find(([id]) => id === level)[1]}. ${QUALITY_HINT}`].filter(Boolean).join('\n\n'); };
  sel.addEventListener('pointerenter', says);
  says();
  return sel;
}
