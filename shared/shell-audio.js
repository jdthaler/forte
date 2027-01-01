// shell-audio.js — an instrument page's sound (shared/shell.js): the AudioContext, the engine in its worklet
// (shared/worklet.js), the output chain (shared/chain.js), and what the engine says back.

import { createChain } from './chain.js';
import { trimGain } from './registry.js';
import { connectQuality, cpuReadout } from './quality.js';
import { showLatency } from './latency.js';
import { host, pluginAudio } from './in-plugin.js';
import { loadBytes } from './wasm.js';
import { toast } from './toast.js';
/** @import { Config, Params, Shell } from './types.js' */

const $ = (s) => document.querySelector(s);
const pct = (x) => `${(x * 100).toFixed(0)} %`;

// the engine's load, about four times a second: the CPU readout, and the rest on hover
function showLoad({ load, peak, voices }) {
  const el = $('#cpu');
  if (!el) return;
  cpuReadout(el, load);
  el.title = `${pct(load)} of the time available, on average`
    + (peak !== undefined ? `; the worst block ${pct(peak)}` : '')
    + (voices !== undefined ? `. ${voices} voices sounding` : '')
    + '. A block over 100 % is an audible dropout.';
  el.classList.toggle('hot', (peak ?? load) > 0.8);
}

/**
 * Gives the shell its startAudio, post, sendParams and applyMix. `played()` is the settings as they are played:
 * with what a fader-like dimension has moved, moved (shared/moves.js).
 * Returns whenOn(fn), which runs fn now, or once the audio that is starting is on, in order; never while it is off.
 * @param {{ cfg: Config, shell: Shell, settings: any, played: () => Params }} how
 */
export function createAudio({ cfg, shell, settings, played }) {
  let starting = null;
  const whenOn = (fn) => { if (shell.audio) fn(); else if (starting) starting.then(fn, () => {}); };
  // swap: a preset's change, which the processor fades across so it doesn't click (shared/worklet.js)
  const paramsMessage = (swap = false) => ({ type: 'params', P: { ...played() }, ...(swap && { swap }) });

  // the engine failed at these settings (shared/guard.js): the page stops keeping them, so a reload
  // starts from the defaults; changing any setting keeps the new ones again
  function failed(m) {
    if (!m.failed) { toast(m.message); return; }
    settings.forget();
    toast(`${m.message} This page won’t keep these settings.`, $('#reset') && ['Default settings', () => $('#reset').click()]);
  }

  async function open(ctx) {
    if (!ctx.audioWorklet) throw new Error(window.isSecureContext ? 'this browser has no AudioWorklet support' : 'audio needs a secure page — open it with https://');
    // the engine's WebAssembly: its bytes go to the worklet, which compiles them
    const bytes = await loadBytes(cfg.wasm.binary);
    await ctx.audioWorklet.addModule(cfg.wasm.module);
    await ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url)); // forte-processor, and the chain's limiter
    const node = new AudioWorkletNode(ctx, 'forte-processor', {
      numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2],
      processorOptions: { wasm: { name: cfg.wasm.name, bytes }, keyVelocity: cfg.keyVelocity },
    });
    const chain = createChain(ctx, node, cfg.chain || {});
    const analyser = ctx.createAnalyser(); analyser.fftSize = 8192; analyser.smoothingTimeConstant = 0.55;
    chain.tap.connect(analyser);
    node.port.onmessage = ({ data: m }) => {
      if (m.type === 'stats') {
        showLoad(m);
        showLatency(ctx); // beside it: the sound's delay, as the browser reports it now (shared/latency.js)
      } else if (m.type === 'error') failed(m);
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
    const btn = $('#start');
    if (btn) { btn.textContent = `Audio on · ${(ctx.sampleRate / 1000).toFixed(1)} kHz`; btn.classList.add('running'); }
    return shell.audio;
  }

  // in the plugin's window: the plugin plays, and the views hear it (shared/in-plugin.js)
  async function follow() {
    const audio = await pluginAudio(cfg.wasm, (u) => shell.fromPlugin(u));
    audio.node.port.onmessage = (e) => { if (e.data.type !== 'stats' && e.data.type !== 'error') cfg.onMessage?.(e.data); };
    shell.audio = audio;
    cfg.onAudio?.(audio);
    return audio;
  }

  shell.startAudio = () => {
    if (shell.audio) { if (shell.audio.ctx.state !== 'running') shell.audio.ctx.resume(); return Promise.resolve(shell.audio); }
    if (starting) return starting;
    if (host) { starting = follow(); return starting; }
    let ctx = null;
    starting = (async () => { ctx = new AudioContext({ latencyHint: 'interactive' }); return open(ctx); })();
    starting.catch((err) => { toast(`Audio failed to start: ${err.message}`); ctx?.close?.().catch(() => {}); starting = null; });
    return starting;
  };
  shell.post = (m) => { if (!host) whenOn(() => shell.audio.node.port.postMessage(m)); };
  shell.sendParams = (swap) => shell.post(paramsMessage(swap));
  shell.applyMix = () => { if (shell.audio) shell.audio.chain.apply(played(), trimGain(cfg.id)); };
  return whenOn;
}
