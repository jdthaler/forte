// latency.js — how long a page's sound takes to reach the speakers, in the header beside the CPU
// readout: the browser's audio buffer (AudioContext.baseLatency) and the audio device's share
// (outputLatency: the system's mixer, the interface or sound card, Bluetooth's radio link). Chrome
// and Firefox report both, and Safari from 18.4; an older Safari only its buffer, which the readout
// marks "≥". The device's share settles once sound flows and changes with the output (headphones
// plugged in, Bluetooth connecting), so the readout follows every CPU report. In a plugin's window
// the host's buffer sets the delay and the host shows it: the page reports none, and shows none.
//
//   latencyOf(ctx)    { ms, device }: the delay in whole ms, and whether the device's share is in it
//   latencyReadout()  the readout (#latency) after the CPU readout (#cpu), a dash until the audio
//                     plays; its digits keep the room three take (data-widest, shared/layout.css)
//   showLatency(ctx)  what it says once it does
//   readoutText(el, label, widest, unit)  a header readout's spans (the CPU's too: quality.js)

export const LATE_MS = 80; // more than everything but Bluetooth adds up to: a page warns once (layout.js)

export function latencyOf(ctx) {
  const device = typeof ctx?.outputLatency === 'number';
  return { ms: Math.round(1000 * ((ctx?.baseLatency || 0) + (ctx?.outputLatency || 0))), device };
}

// What the readout's tooltip says: the two shares, and what else delays a key.
export function latencyHint(ctx) {
  const { ms, device } = latencyOf(ctx);
  const buffer = Math.round(1000 * (ctx?.baseLatency || 0));
  const shares = device
    ? `the browser’s audio buffer (${buffer} ms) and the audio device (${ms - buffer} ms)`
    : `the browser’s audio buffer alone: this browser doesn’t report the audio device’s share`;
  return `Latency: the sound leaves the speakers about ${ms} ms after the instrument makes it, counting ${shares}. A key or a MIDI note takes a few ms more to reach the audio. Bluetooth headphones and speakers add 100–200 ms; wired ones far less.`;
}

// A readout's text: its label, its number in the room the widest takes (data-widest,
// shared/layout.css), and its unit, as spans, so the header can set them on one line or, stacked,
// in columns. Returns the number's span.
export function readoutText(el, label, widest, unit) {
  const span = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; };
  const num = span('forte-num', '');
  num.dataset.widest = widest;
  const text = span('forte-readout', ''); // one run of text in the pill's flex box, its spaces kept
  text.append(span('forte-label', label), ' ', num, ' ', span('forte-unit', unit));
  el.replaceChildren(text);
  return num;
}

export function latencyReadout() {
  let el = document.getElementById('latency');
  if (el) return el;
  const by = document.querySelector('#cpu');
  if (!by) return null;
  el = document.createElement('span');
  el.id = 'latency';
  el.className = 'pill';
  readoutText(el, 'Latency', '999', 'ms').textContent = '–';
  by.after(el);
  return el;
}

export function showLatency(ctx) {
  const { ms, device } = latencyOf(ctx);
  if (!ms || typeof document === 'undefined') return null; // nothing reported: a plugin's window
  const el = latencyReadout();
  if (!el) return null;
  if (!device) el.querySelector('.forte-label').textContent = 'Latency ≥';
  const num = el.querySelector('.forte-num');
  if (num.textContent !== String(ms)) num.textContent = ms;
  el.title = latencyHint(ctx);
  el.classList.toggle('late', ms >= LATE_MS);
  return el;
}
