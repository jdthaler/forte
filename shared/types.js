// types.js — what an instrument is, for the type check (npm run types) and for an editor to show. No code: no page
// loads this file. The guide (docs/INSTRUMENT_GUIDE.md) says what each part is for and how to choose it.
//
//   /** @type {import('../../shared/types.js').Instrument} */
//   export const INSTRUMENT = { … };      <slug>/src/<slug>-instrument.js, which the check then holds to this
//
// The check finds a key misspelt, one that is missing, and a value of the wrong kind, in the descriptors and in what
// shared/ makes of them. `any` stands where a value is an instrument's own business (what a parameter's value is).

/**
 * An instrument's settings: each parameter's value by its id, and a console's state (P throughout).
 * @typedef {Record<string, any>} Params
 */

/**
 * One of an instrument's parameters: a slider, or by its `type` a menu ('select') or a box ('checkbox').
 * @typedef {object} Param
 * @property {string} id
 * @property {string} label its name; brackets that end it show only in its ⓘ
 * @property {any} def where it starts
 * @property {'select' | 'checkbox'} [type]
 * @property {number} [min] a slider's lowest value
 * @property {number} [max]
 * @property {number} [step]
 * @property {boolean} [log] the slider moves in log(value)
 * @property {boolean | ((P: Params) => number[])} [stops] a slider that picks one of a few values clicks into each
 * @property {(v: any, P?: Params) => string} [fmt] the value as its readout has it, with its unit
 * @property {any[][]} [options] a menu's: [value, name]
 * @property {string[]} [shortLabels] the options' names on push buttons
 * @property {string} [hint] what its ⓘ says it does to the sound
 * @property {(P: Params) => boolean} [showIf] whether it shows with these settings
 * @property {(P: Params) => boolean} [mainIf] whether it is among Minimal's and Basic's
 * @property {boolean} [perform] a control one plays with
 * @property {boolean} [strip] a switch that stands above the keys
 * @property {boolean} [pedal] a switch that is a pedal
 * @property {false} [control] no control on the page: only a preset, a link or a file sets it
 * @property {string} [kind] 'mix': the output chain's, not the engine's
 * @property {string} [face] the control drawn as the instrument has it (shared/faces.js)
 * @property {string} [faceLabel]
 * @property {(v: any, P: Params) => boolean} [offers] whether a menu lists this option with these settings
 * @property {(v: any, P: Params) => string} [optionName] an option's name with these settings
 * @property {(P: Params) => any} [shows] the option a menu names with these settings
 * @property {(v: any, P: Params) => Params} [sets] a shortcut's: the settings that choosing this option changes
 */

/**
 * Parameters that stand together under a title.
 * @typedef {object} Group
 * @property {string} title
 * @property {Param[]} params
 * @property {string} [id]
 * @property {boolean} [open] false: folded at first
 * @property {string} [empty] what it says while every control in it is hidden
 * @property {boolean} [bank] a row of like sliders, a manual's stops
 */

/**
 * @typedef {object} Preset
 * @property {string} name
 * @property {Params} p the settings that aren't the defaults
 * @property {string} [group] its heading in the menu
 * @property {boolean} [pedal] played with the pedal down
 */

/**
 * The output chain (shared/chain.js): each a parameter's id, but for the numbers.
 * @typedef {object} Chain
 * @property {string} volume
 * @property {string} [room]
 * @property {string} [venue]
 * @property {number} [roomSeconds]
 * @property {number} [roomGain]
 * @property {string} [tone]
 * @property {{ param: string, seconds: number, dry: number, wet: number }} [body]
 * @property {{ threshold?: number, knee?: number, ratio?: number, attack?: number, release?: number }} [limiter]
 */

/**
 * Settings the page keeps in its own shape beside the groups (the organ's drawbars), and as parameters.
 * @typedef {object} Console
 * @property {Group[]} groups
 * @property {Params} defaults
 * @property {(P: Params) => Params} get the parameters' values from the page's state
 * @property {(values: Params, P: Params) => Params} put the page's state from the parameters' values
 */

/**
 * What a MIDI controller moves: a parameter, one of two of its values, or a switch each press flips.
 * @typedef {string | { param: string, values?: [any, any], toggle?: [any, any] }} Controller
 */

/**
 * Where a finger's press, glide or slide comes to moving a slider (shared/moves.js).
 * @typedef {(x: number, P: Params) => Params} Shown
 */

/**
 * An instrument's descriptor: everything a host needs to play it, without its page.
 * @typedef {object} Instrument
 * @property {string} id its slug
 * @property {Group[]} groups
 * @property {Preset[]} presets
 * @property {string[]} [picks] the eight presets its menu opens on
 * @property {string[]} keep the parameters a preset leaves as they are
 * @property {[number, number]} range its lowest and highest MIDI key
 * @property {{ keys: [number, number], param: string }} [compass] the keys that play until the box `param` opens the range
 * @property {'sustain' | 'hold' | null} space what Space and CC64 do
 * @property {boolean} [partPedal] its dampers can rest part way
 * @property {string | { param: string, max: number }} [modWheel] what CC1 moves
 * @property {{ bend: number, way?: 'up' | 'down', press?: boolean,
 *   slide?: boolean | string | { param?: string, max?: number, min?: number, choice?: string, oneWay?: boolean } }} [mpe] what a note's own expression does
 * @property {string} [glide] what each does, in words: a note's own bend,
 * @property {string} [aftertouch] a press into a held key,
 * @property {string} [lift] a slow or a fast release,
 * @property {string | false} [strike] and velocity, where it isn't how loud
 * @property {{ press?: ShownBy, glide?: ShownBy, slide?: ShownBy }} [shows]
 * @property {Record<number, Controller>} [controllers] other MIDI controllers
 * @property {string[]} main Minimal's controls, after the volume
 * @property {string[]} basic those Basic adds
 * @property {string[]} faders a controller's three faders, then its pad's X and Y
 * @property {Console} [console]
 * @property {{ name: string, module: string, binary: string }} wasm the engine: its class, its module and its build
 * @property {(v: number) => number} [midiVelocity] a velocity 0 … 1 in the engine's units
 * @property {number} [keyVelocity] what the computer keys play without a `velocity` parameter
 * @property {string[]} [pageOnly] the parameters the engine doesn't take
 * @property {Chain} chain
 * @property {() => Promise<any>} [load] data to load before the first note
 * @property {(script: any) => object} [reference] how far its renders may stray from the saved ones (tools/render-reference.mjs)
 */
/** @typedef {Shown | { of: 'hardest' | 'newest', at?: Shown }} ShownBy one finger's, or every note's, as `of` says */

/**
 * What a page adds to its instrument for createShell (shared/shell.js says when each hook is called).
 * @typedef {object} PageConfig
 * @property {number} [base] the note the Z key plays
 * @property {{ param: string, step?: number }} [arrows] what ↑ and ↓ move
 * @property {{ text: string, ms?: number }} [holdHint]
 * @property {(key: number, velocity: number, P: Params, fs: number) => any} [noteData] what the engine is given with a note
 * @property {(P: Params) => Map<number, string> | null} [keyNames] the keys that play, where not all are notes
 * @property {(P: Params, key: number) => string} [silentKey]
 * @property {(audio: Audio) => void} [onAudio]
 * @property {(m: any) => void} [onMessage]
 * @property {(key: number, velocity: number) => void} [onNoteOn]
 * @property {(key: number) => void} [onNoteOff]
 * @property {(on: boolean) => void} [onSustain]
 * @property {() => void} [onPanic]
 * @property {(cc: number, value: number) => void} [onCC]
 * @property {(value: number, key: number | null) => void} [onPressure]
 * @property {(value: number) => void} [onBend]
 * @property {(id: string, value: any, P: Params, param: Param | null, dragging: boolean) => void} [onParam] '*': a preset
 */
/** @typedef {Instrument & PageConfig} Config */

/**
 * A page's sound, once it is on.
 * @typedef {object} Audio
 * @property {AudioContext} ctx
 * @property {AudioWorkletNode} node the engine
 * @property {AudioNode} [tone]
 * @property {AudioNode} [master]
 * @property {AudioNode} [roomGain]
 * @property {AnalyserNode} analyser
 * @property {any} [chain] createChain's (shared/chain.js)
 */

/**
 * What createShell gives a page.
 * @typedef {object} Shell
 * @property {Params} P the settings now; changed only through setParam, set and setAll
 * @property {Params} DEFAULTS
 * @property {Param[]} ALL
 * @property {Audio | null} audio
 * @property {number} base
 * @property {boolean} sustain
 * @property {number} pedal 0 (up) … 1 (down)
 * @property {any} keys the keyboard (shared/keyboard.js)
 * @property {any} mpe
 * @property {any} presets
 * @property {() => Params} values the settings by parameter, a console's state among them
 * @property {() => Promise<Audio>} startAudio
 * @property {(m: Message) => void} post to the engine
 * @property {(swap?: boolean) => void} sendParams
 * @property {() => void} applyMix
 * @property {(key: number, velocity: number, own?: Message[], midi?: boolean, hard?: number) => Promise<void>} noteOn
 * @property {(key: number, velocity?: number) => void} noteOff
 * @property {() => number[]} activeKeys
 * @property {() => void} panic
 * @property {(id: string, value: any, dragging?: boolean) => void} setParam
 * @property {(changes: Params, dragging?: boolean) => void} set
 * @property {(P: Params, how?: { swap?: boolean, lent?: Params, pedal?: boolean }) => void} setAll
 * @property {(update: any) => void} fromPlugin
 */

/**
 * A message to the engine (shared/worklet.js).
 * @typedef {{ type: string, key?: number, value?: any, velocity?: number, data?: any, P?: Params, swap?: boolean,
 *   own?: boolean, [more: string]: any }} Message
 */

/**
 * The engine contract: what the class in <slug>-wasm.js does, in the AudioWorklet and in Node.
 * @typedef {object} Engine
 * @property {(P: Params) => void} setParams every parameter
 * @property {(key: number, velocity: number, data?: any) => void} noteOn velocity 0 … 1; data: the page's noteData
 * @property {(key: number, velocity?: number) => void} noteOff
 * @property {(L: Float32Array, R: Float32Array, n: number) => void} process fills n samples
 * @property {(at: number) => void} [setSustain] the pedal, 0 (up) … 1 (down)
 * @property {() => void} [allNotesOff]
 * @property {(m: Message) => void} [handle] any other message
 * @property {(level: 'high' | 'medium' | 'low') => void} [setQuality]
 * @property {() => number} [voiceCount]
 * @property {() => object} [stats] more for the page's stats message
 * @property {() => void} [destroy]
 * @property {(m: any) => void} [post] to the page, set by the worklet
 */

export {};
