// types.d.ts: what the type check (npm run types) takes for granted beyond the browser's own types.

// An element found in a page is what the script that looks for it knows it to be, and an event's target too.
interface ParentNode {
  querySelector(selector: string): any;
  querySelectorAll(selector: string): NodeListOf<any>;
}
interface Element { closest(selector: string): any }
interface EventTarget { closest?(selector: string): any; readonly tagName?: string }
interface Node { contains(other: any): boolean }
interface SVGScriptElement { readonly src?: string }
interface Event { detail?: any }
interface HTMLOptionElement { motion?: string } // (shared/quality.js)

// What Forte's own scripts leave on the window: shared/boot.js's releases, and a plugin's window's views.
interface Window { forteRelease?: any; forteViews?: any }

// An AudioWorklet's globals (shared/worklet.js).
declare class AudioWorkletProcessor {
  constructor(options?: any);
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void;
declare const sampleRate: number;

// Node's, in the modules the tools import too.
declare const process: any;
declare module 'node:fs';

// What not every browser has, or its types don't yet.
interface PermissionDescriptor { sysex?: boolean }
interface Navigator { audioSession?: { type: string } }
