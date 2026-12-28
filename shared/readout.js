// readout.js — a slider's value: one value, the one it sets (Jesse, 2026-12-27, of the Quantum Keyboard's
// dephasing: "just one is needed"), though its format may give a second after it, "0.50 rev/s · 30 rpm" or
// "4.0·10⁻⁴ (Q 2500)". It is on the line its name is on (shared/layout.css: among Minimal's and Basic's
// controls, on a line of its own under the slider). It has the room the name leaves, right-aligned in it, so
// nothing beside it moves as it changes, and never a second line, which would push the slider out of line with
// the controls beside it (Jesse, 2026-12-27). Where the longest text it can show doesn't fit in that room, it says
// less of it, at every place on its travel alike: "10 % of the radius" is "10 %".
// The whole is in its ⓘ and its tooltip, and is what a screen reader says.
//
//   oneValue(text)               a format's text without its second value. Brackets with no number in them say what
//                                the value means, "200 GPa (iron)", and stay, as a condition does, "12 ms at velocity 0.7"
//   forms(text)                  what it may say, the most first and then less and less
//   readout(val, texts, hint)    texts: every text its travel shows, or a function that gives them, asked once the
//                                value is first in sight (a slider has a thousand places, and most of a page's
//                                sliders are on Advanced); hint: the ⓘ's, or null. Returns say(text), which writes it

const SECOND = /^(.*?\d.*?)\s*(?: \((?=[^()]*\d)[^()]*\)| [·→] .*\d.*|, .*\d.*)$/;
export const oneValue = (text) => SECOND.exec(text)?.[1] ?? text;

// the words that go on after a number and its unit
const AFTER = /^(.*?\d.*?) (?:a|across|after|apart|at|behind|below|by|down|from|in|of|off|on|over|per|short|to|toward|up)(?: .*)?$/;
const UNIT = /^(.*\d (?:%|¢|×|Hz)) (?![\d×]).*$/, TIMES = /^(× [\d.]+) .*$/; // "40 % random", "6.0 × speaking threshold"; "× 1.0 real air"

export function forms(text) {
  const out = [text], add = (t) => { if (t && t.length < out.at(-1).length) out.push(t); };
  // its explanations: in brackets, after a colon or a comma, or the same thing said another way
  let t = text.replace(/\s+\([^()]*\)(?=\s|$)/g, '').replace(/^([^\d:]+): .*$/, '$1').replace(/^(.*\d.*?) → .*$/, '$1');
  const parts = t.split(/ · |, /);
  add(t = (parts.find((s) => /\d/.test(s)) ?? parts[0]).trim());
  add(t = t.replace(AFTER, '$1').replace(UNIT, '$1').replace(TIMES, '$1'));
  // what leads up to the number: "Q = 2.0×10⁸", "up to 47 strokes/min"
  const words = t.split(' '), i = words.findIndex((w) => /^[-+±−]?\d/.test(w));
  add(words.slice(Math.max(0, words[i - 1] === '×' ? i - 1 : i)).join(' '));
  return out;
}

const all = new Map(); // by its .val
let gauge = null;
// how wide each one's longest texts are, in each form: written out of sight all at once, then read
function measure(some) {
  if (!some.length) return;
  if (!gauge) { gauge = document.createElement('div'); gauge.className = 'forte-gauge'; gauge.setAttribute('aria-hidden', 'true'); }
  document.body.append(gauge);
  gauge.style.font = getComputedStyle(some[0].val).font;
  const lines = some.map((r) => (r.longest ??= r.find()).map((texts) => { const s = document.createElement('span'); s.textContent = texts.join('\n'); return s; }));
  gauge.replaceChildren(...lines.flat());
  some.forEach((r, i) => { r.widths = lines[i].map((s) => s.getBoundingClientRect().width); });
  gauge.remove();
}
const room = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((seen) => {
  const due = seen.filter((e) => e.contentRect.width > 0).map((e) => Object.assign(all.get(e.target), { room: e.contentRect.width }));
  measure(due.filter((r) => !r.widths));
  for (const r of due) r.fit();
});
if (room) document.fonts?.ready.then(() => { const on = [...all.values()].filter((r) => r.room); measure(on); for (const r of on) r.fit(); });

const shape = (t) => t.replace(/\d/g, '0'); // digits are all as wide (tabular)
export function readout(val, texts, hint = null) {
  const says = (t) => forms(oneValue(t)), at = (f, k) => f[Math.min(k, f.length - 1)];
  const find = () => {
    const every = [...(typeof texts === 'function' ? texts() : texts)].map(says);
    return Array.from({ length: Math.max(1, ...every.map((f) => f.length)) }, (_, k) => [...new Map(every.map((f) => [shape(at(f, k)), at(f, k)])).values()].sort((a, b) => b.length - a.length).slice(0, 12));
  };
  let whole = '', k = 0, tight = false, line = null; // tight: even the shortest doesn't fit, and ends in …
  const write = () => {
    const text = at(says(whole), k), cut = tight || text !== whole;
    val.textContent = text;
    if (cut) val.title = whole; else val.removeAttribute('title');
    if (!hint || (!cut && !line)) return;
    if (!line) { line = document.createElement('div'); line.className = 'whole'; line.setAttribute('aria-hidden', 'true'); hint.prepend(line); } // (the slider says it)
    line.textContent = whole; line.hidden = !cut;
  };
  const r = { val, find, longest: null, widths: null, room: 0, fit() {
    const fits = r.widths.findIndex((w) => w <= r.room + 0.5), to = fits < 0 ? r.widths.length - 1 : fits;
    if (to !== k || tight !== fits < 0) { k = to; tight = fits < 0; write(); }
  } };
  all.set(val, r);
  room?.observe(val);
  return (text) => { whole = text; write(); };
}
