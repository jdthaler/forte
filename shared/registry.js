// registry.js — every Forte instrument, for the landing page and the header
// switcher, in five sections (SECTIONS; `short` names the landing page's tabs),
// ready instruments first in each. `ready: false` instruments are listed as
// "in the workshop".
//
// The order here is the order they are shown in: the most striking or best known first in each
// section (Jesse, 2026-12-26). A new instrument goes where it belongs among them, not at the end;
// the first four are the section's top row on a computer.
//
// `world` is the planet an instrument's controls stand over (WORLDS), by what the instrument is made of
// and not by its section: the glass armonica is as much wood and brass as a harpsichord. Its page
// says the same (<body data-world>; test/site-tests.mjs checks). It comes with the instrument:
// never a setting, and it never moves a control or changes how one works.
//
// Versions follow semantic versioning (https://semver.org), one for Forte
// itself (the site and shared/) and one per instrument. 0.x is pre-release.
// Keep FORTE_VERSION equal to package.json's, and log every bump in
// CHANGELOG.md (test/site-tests.mjs checks both).
//
// `plugin.code` is the instrument's Audio Unit subtype (four characters, unique; the
// manufacturer is Frte), for its native plugin (docs/PLUGINS.md). Never change it: hosts
// find saved projects' plugins by it. The VST3 class ids are in native/ids.json.
// `plugin.ready` marks an instrument whose native port is built and released as plugins (it has
// a native/instruments/<id>/ folder). The plugins are stashed (docs/ROADMAP.md): no page offers them.

export const FORTE_VERSION = '0.68.0';

// Where each instrument's page keeps its settings in the browser.
export const paramsStore = (id) => `forte/${id}/params/v1`;

// The worlds (shared/planets.js has each instrument's own planet; docs/INSTRUMENT_GUIDE.md, "The worlds").
export const WORLDS = {
  giant: 'a banded giant, its clouds like the grain of wood: strings, pipes, reeds, bars and bowed glass',
  copper: 'rock and ore, with seas, craters or clouds: bells, brass, steam and flame',
  molten: 'a dark crust with light in its cracks: pickups, valves and loudspeakers',
  ice: 'cracked ice, or what a device looks at: the devices of physics',
  dunes: 'sand in long dunes, or sea, land, air and moon dust: sand, soap, birds, wind and springs',
  rings: 'no ground, only light in the instrument’s colour, moving as the physics does: black holes, stars, atoms and fields',
};

// What only Forte has comes first (Jesse, 2026-12-26), on the front page and in every page's menu.
export const SECTIONS = [
  { id: 'phenomena', title: 'Physical phenomena', short: 'Phenomena',
    blurb: 'Keyboards made of phenomena rather than mechanisms: synchronising oscillators, nonlinear plates, black holes, wavefunctions, bubbles, chirping springs, stars, strings sung by the wind, lightning’s whistlers, the early universe’s sound and the ringing of whole planets, each played from the keys. Several have been modelled or sonified before; see the prior art and credits.' },
  { id: 'devices', title: 'Devices built to study physics', short: 'Devices',
    blurb: 'Keyboards made of the apparatus physicists build to study nature: an accelerator’s storage ring and its RF cavities, a collider’s calorimeter crystals, the trap that weighs the neutrino and the magnet that listens for dark matter, each heard through the pickups and antennas that read it out.' },
  { id: 'experimental', title: 'Experiments from history', short: 'Experimental',
    blurb: 'Inventions that came and went: strings bowed by wheels, singing glass, flames in tubes, an arc lamp that sings and a voice.' },
  { id: 'electric', title: 'Electric instruments', short: 'Electric',
    blurb: 'Pianos and organs that vibrate metal and listen to it with pickups: tonewheels, tines, reeds, strings and sticky pads, with their electronics modelled too.' },
  { id: 'traditional', title: 'Traditional instruments', short: 'Traditional',
    blurb: 'Acoustic keyboards of strings, pipes, reeds and bars, rebuilt from their physics with every mechanism exposed as a knob.' },
];

// The front page's Start here row: a few instruments for a first visit, easy to like and far apart
// in sound, each with why in a line.
export const START = [
  { id: 'piano', why: 'The familiar one: a concert grand, until you swap its strings for ribbons.' },
  { id: 'tines', why: 'The stage piano: a bell when you play softly, a bark when you dig in.' },
  { id: 'bowed', why: 'Leonardo’s bowed keyboard: strings that sing for as long as you hold them.' },
  { id: 'gongs', why: 'A bell when you strike softly, a crash when you strike hard.' },
  { id: 'blackhole', why: 'Every key a spinning black hole, ringing down like the ones LIGO hears.' },
  { id: 'cavity', why: 'A particle accelerator’s cavities, rung like bells by the beam.' },
];

// `added` is the day an instrument was first released (tools/release.mjs writes it), and the front
// page marks it New for the six weeks after.
const NEW_DAYS = 42;
export const isNew = ({ added }, now = Date.now()) => !!added && now - Date.parse(added) < NEW_DAYS * 86400e3;

export const INSTRUMENTS = [
  {
    id: 'blackhole', name: 'Black-Hole Keyboard', section: 'phenomena', world: 'rings', ready: true, version: '0.15.0', trim: 14,
    plugin: { code: 'BHol', ready: true },
    tagline: 'Every key a Kerr black hole, ringing in quasinormal modes computed from the Teukolsky equation.',
    physics: 'General relativity · quasinormal modes',
    accent: '#b18cff',
  },
  {
    id: '2dcft', name: '2d CFTs', section: 'phenomena', world: 'rings', ready: true, version: '0.16.0', added: '2026-12-12', trim: -2,
    plugin: { code: 'Ckey', ready: true, ns: 'cft' },
    tagline: 'Every key a ring of a two-dimensional conformal field theory, from the Ising model through the whole catalog with central charge 1 to the known theories past it, sized so its lightest state is the note: a strike heats it, every state sounds at its energy as loud as the heat it holds, and the radius moves the lines from a harmonic series to a bell.',
    physics: 'Conformal field theory · minimal models · the c = 1 catalog · thermal equilibrium on a ring · T-duality · spin and rotation',
    accent: '#8ef0d2',
  },
  {
    id: 'quantum', name: 'Quantum Keyboard', section: 'phenomena', world: 'rings', ready: true, version: '0.14.1', trim: 9.5,
    plugin: { code: 'Qntm', ready: true },
    tagline: 'Each key a wavepacket in a potential well: notes that collapse, return an octave up as the packet splits, and revive on the beat.',
    physics: 'Schrödinger equation · quantum revivals',
    accent: '#73e2b8',
  },
  {
    id: 'gongs', name: 'Gong Keyboard', section: 'phenomena', world: 'copper', ready: true, version: '0.17.0', trim: 7,
    plugin: { code: 'Gong', ready: true },
    tagline: 'Thin plates whose stiffness grows with amplitude: strike softly for a bell, hard for a crash.',
    physics: 'Von Kármán plates · wave turbulence',
    accent: '#e6c15a',
  },
  {
    id: 'huygens', name: 'Huygens Keyboard', section: 'phenomena', world: 'molten', ready: true, version: '0.14.0', trim: 9.5,
    plugin: { code: 'Huyg', ready: true },
    tagline: 'Relaxation oscillators that pull each other into just intonation — Arnold tongues you can play.',
    physics: 'Pulse-coupled oscillators · mode locking',
    accent: '#ff8a3d',
  },
  {
    id: 'universe', name: 'Early Universe', section: 'phenomena', world: 'rings', ready: true, version: '0.9.0', trim: 2,
    plugin: { code: 'Univ', ready: true },
    tagline: 'Every key a young universe, its plasma ringing with the sound waves the microwave background shows: baryons make the odd harmonics louder, diffusion fades the high ones.',
    physics: 'Cosmology · acoustic oscillations of the photon–baryon fluid · recombination and Silk damping',
    accent: '#ff9a62',
  },
  {
    id: 'hydrogen', name: 'Hydrogen Lamp', section: 'phenomena', world: 'rings', ready: true, version: '0.8.1', trim: 1,
    plugin: { code: 'Hydr', ready: true },
    tagline: 'Every key a tube of glowing hydrogen, its spectral lines played at their exact ratios with the red Hα line on the note: the atoms cascade down the levels in slow motion, so the lines light one after another, each as wide as its levels’ lifetimes, the atoms’ heat and the ions’ fields make it.',
    physics: 'Atomic physics · Einstein coefficients and the radiative cascade · recombination · Stark and Doppler broadening · fine structure',
    accent: '#ff5a6e',
  },
  {
    id: 'dunes', name: 'Singing Dunes', section: 'phenomena', world: 'dunes', ready: true, version: '0.5.1', trim: -7,
    plugin: { code: 'Dune', ready: true },
    tagline: 'Every key an avalanche down a desert dune’s slip face, booming as the dunes of Morocco, Chile and Nevada do: the sheared grains fall into step, their note set by their size, or a buried layer rings as a waveguide. How dunes sing is still argued over, so it plays both.',
    physics: 'Granular flow · synchronisation (Kuramoto) · seismic waveguides',
    accent: '#e8a65c',
  },
  {
    id: 'chladni', name: 'Chladni Plate', section: 'phenomena', world: 'dunes', ready: true, version: '0.6.1', trim: -3.5,
    plugin: { code: 'Chla', ready: true },
    tagline: 'Every key a square brass plate clamped at its centre and bowed at its edge, as Chladni bowed his: a finger on a nodal line picks the figure, and sand on the plate runs to the lines that stay still.',
    physics: 'Kirchhoff plates · Rayleigh–Ritz modes · stick–slip bowing · Chladni figures',
    accent: '#e0b65a',
  },
  {
    id: 'stars', name: 'Star Keyboard', section: 'phenomena', world: 'rings', ready: true, version: '0.11.0', trim: 7,
    plugin: { code: 'Star', ready: true },
    tagline: 'Every key a star whose oscillations are rung continuously by convection, from dwarfs like the Sun to red giants: combs of modes that breathe rather than strike.',
    physics: 'Asteroseismology · stochastically driven modes',
    accent: '#ff6f91',
  },
  {
    id: 'pulsars', name: 'Pulsars', section: 'phenomena', world: 'rings', ready: true, version: '0.6.1', trim: -0.5,
    plugin: { code: 'Puls', ready: true },
    tagline: 'Every key a spinning neutron star whose radio beam sweeps past the Earth at the note, as fast as the millisecond pulsars spin: the shape of the beam and where our sightline cuts it set the tone, and the Galaxy’s plasma smears and sweeps each pulse on its way.',
    physics: 'Neutron stars · the rotating vector model · interstellar dispersion and scattering · dedispersion',
    accent: '#7fc7ff',
  },
  {
    id: 'planets', name: 'Ringing Planets', section: 'phenomena', world: 'rings', ready: true, version: '0.6.1', trim: 12.5,
    plugin: { code: 'Plnt', ready: true },
    after: 'the free oscillations of the Earth',
    tagline: 'Every key the whole Earth, Mars or Moon ringing after a great quake, sped up until its gravest tone, the hour-long football mode, is the note: hundreds of standing waves of the planet, each split by its spin into tones that beat.',
    physics: 'Self-gravitating elastic spheres · spheroidal and toroidal normal modes · PREM · rotational splitting · moment tensors',
    accent: '#5fb3a1',
  },
  {
    id: 'birdsong', name: 'Birdsong', section: 'phenomena', world: 'dunes', ready: true, version: '0.5.1', trim: -2,
    plugin: { code: 'Bird', ready: true },
    tagline: 'Every key a songbird: air from its air sacs sets the labia of its syrinx swinging, one nonlinear oscillator whose pure Hopf whistles and buzzy saddle-node calls are a canary’s and a zebra finch’s, sung through its trachea and a mouth it tunes to the note.',
    physics: 'Nonlinear dynamics · the normal form of the syrinx · Hopf and saddle-node bifurcations · the vocal tract',
    accent: '#f4d438',
  },
  {
    id: 'windharp', name: 'Wind Harp', section: 'phenomena', world: 'dunes', ready: true, version: '0.11.0', trim: -4,
    plugin: { code: 'WHrp', ready: true },
    tagline: 'Strings sung by the wind: the vortices they shed lock onto one of their harmonics, and hop up the series as the wind rises.',
    physics: 'Vortex shedding · lock-in · wake oscillators',
    accent: '#a8e6a1',
  },
  {
    id: 'bubbles', name: 'Bubble Organ', section: 'phenomena', world: 'dunes', ready: true, version: '0.12.0', trim: 1.5,
    plugin: { code: 'Bubl', ready: true },
    tagline: 'Every note a bubble ringing at its Minnaert frequency; depth, gas and pressure retune it.',
    physics: 'Bubble acoustics · Minnaert resonance',
    accent: '#6fb8ff',
  },
  {
    id: 'whistlers', name: 'Whistlers', section: 'phenomena', world: 'rings', ready: true, version: '0.8.0', trim: 4.5,
    plugin: { code: 'Whis', ready: true },
    tagline: 'Lightning’s radio crack, drawn out along the Earth’s magnetic field into falling tones: every key a field line, its whistler’s nose the note.',
    physics: 'Magnetospheric physics · whistler-mode dispersion · the plasmasphere',
    accent: '#7dffb0',
  },
  {
    id: 'breitwigner', name: 'Breit-Wigner Keyboard', section: 'phenomena', world: 'rings', ready: true, version: '0.5.0', trim: -2,
    plugin: { code: 'Brei', ready: true },
    tagline: 'Every key an unstable particle, the plainest resonance there is: one mass, the note, and one width. Struck, it rings at its mass and dies in its lifetime, so its spectrum is the Breit–Wigner line: a ρ meson’s thud, a Z boson’s knock, a J/ψ’s needle that rings for minutes.',
    physics: 'Unstable states · the Breit–Wigner line · exponential decay · Γτ = ħ · time dilation',
    accent: '#ff6ad5',
  },
  {
    id: 'springs', name: 'Spring Keyboard', section: 'phenomena', world: 'dunes', ready: true, version: '0.12.0', trim: 11.5,
    plugin: { code: 'Sprg', ready: true },
    tagline: 'Struck steel coils, each cut to sound its note; their waves travel at different speeds by pitch, so every echo arrives as a chirp.',
    physics: 'Helical rods (Wittrick) · dispersion · chirped echoes',
    accent: '#c0c0d8',
  },
  {
    id: 'cavity', name: 'RF Cavity Bells', section: 'devices', world: 'ice', ready: true, version: '0.8.0', trim: 4,
    plugin: { code: 'Rfca', ready: true },
    tagline: 'Every key a superconducting accelerator cavity, rung by the bunch that crosses it: nine coupled cells that beat, higher-order modes for a bell’s partials.',
    physics: 'RF cavities · coupled-cell passbands · beam loading',
    accent: '#9fb4ff',
  },
  {
    id: 'ring', name: 'Storage Ring', section: 'devices', world: 'ice', ready: true, version: '0.9.0', trim: -0.5,
    plugin: { code: 'Stor', ready: true },
    tagline: 'Every key a particle accelerator’s storage ring, heard through a beam pickup: kicked bunches whose oscillation fades and recoheres.',
    physics: 'Accelerator physics · betatron decoherence · synchrotron motion',
    accent: '#6ec6ff',
  },
  {
    id: 'ionchain', name: 'Ion Chain', section: 'devices', world: 'ice', ready: true, version: '0.5.0', trim: 1.5,
    plugin: { code: 'Ionc', ready: true },
    tagline: 'Every key a radio-frequency trap holding a string of ions, the crystal of a trapped-ion quantum computer: a laser pulse kicks them, they ring together in their normal modes (1, √3, √(29/5) … of the trap’s frequency, more with every ion), and the trap’s electrodes hear the current they drive.',
    physics: 'Paul traps · Coulomb crystals and their normal modes · the linear–zigzag transition · image-current detection',
    accent: '#a98bff',
  },
  {
    id: 'nmr', name: 'NMR Spin Echo', section: 'devices', world: 'ice', ready: true, version: '0.7.1', trim: 6.5,
    plugin: { code: 'Nmrs', ready: true },
    tagline: 'Every key a tube of liquid in an NMR magnet, its field set so the sample’s lowest line is the note: a pulse tips the protons’ spins, each chemical group rings at its own shift, so ethanol is a chord whose J couplings beat, the note fades as the spins drift out of step, and the pedal’s π pulse calls them back as Hahn’s echo.',
    physics: 'Nuclear magnetic resonance · chemical shifts and J couplings, solved exactly · Hahn echoes and CPMG trains · T₁ and T₂',
    accent: '#6fc3ff',
  },
  {
    id: 'showers', name: 'Collider Showers', section: 'devices', world: 'ice', ready: true, version: '0.8.0', trim: 4,
    plugin: { code: 'Shwr', ready: true },
    tagline: 'Every key a crystal of a collider’s calorimeter, rung by the heat of the particle shower inside it: deeper showers for higher energies, a darker note.',
    physics: 'Calorimetry · electromagnetic and hadronic showers · the thermo-acoustic effect',
    accent: '#8fd4ff',
  },
  {
    id: 'abracadabra', name: 'ABRACADABRA', section: 'devices', world: 'ice', ready: true, version: '0.10.0', trim: 3,
    plugin: { code: 'Abra', ready: true },
    tagline: 'Every key a universe whose dark matter is an axion of that key’s mass, heard as the ABRACADABRA experiment would hear it: a toroidal magnet turns the axion into a faint flux through a pickup loop, a tone that swells and fades as the halo’s waves drift in and out of step, over the hiss of the SQUID.',
    physics: 'Axion electrodynamics · the Standard Halo Model · SQUID readout',
    accent: '#7fd8c4',
  },
  {
    id: 'project8', name: 'Project 8', section: 'devices', world: 'ice', ready: true, version: '0.8.0', trim: -2,
    plugin: { code: 'Proj', ready: true },
    tagline: 'Every key a magnetic trap holding one electron, heard by its cyclotron radiation as the Project 8 neutrino-mass experiment hears it: a tone that chirps up as the electron cools, wavers as it bounces, and stops when it escapes.',
    physics: 'Cyclotron radiation emission spectroscopy · relativistic radiation reaction · magnetic bottles',
    accent: '#c99bff',
  },
  {
    id: 'cuore', name: 'CUORE', section: 'devices', world: 'ice', ready: true, version: '0.8.0', trim: 15,
    plugin: { code: 'Cuor', ready: true },
    tagline: 'Every key one of CUORE’s tellurium dioxide crystals, ten thousandths of a degree above absolute zero under the Gran Sasso: its heater fires pulses of heat at the note’s rate, sped up, and a germanium thermistor turns each into a voltage, rising as the electrons warm and fading as the crystal cools through its Teflon holders.',
    physics: 'Cryogenic calorimetry · Debye’s T³ heat capacity · hopping conduction in NTD germanium · electrothermal feedback',
    accent: '#7ab8ff',
  },
  {
    id: 'tess', name: 'TESS', section: 'devices', world: 'ice', ready: true, version: '0.7.0', trim: 7,
    plugin: { code: 'Tess', ready: true },
    tagline: 'Every key a planet crossing its star, its light played as NASA’s Transiting Exoplanet Survey Satellite records it, sped up until each year is a note: the dips are the waveform, the star’s limb darkening rounds them, and the photon noise hisses under faint stars.',
    physics: 'Exoplanet transits · Kepler’s third law · limb darkening · photon-counting noise',
    accent: '#ff7b6b',
  },
  {
    id: 'bowed', name: 'Viola Organista', section: 'experimental', world: 'giant', ready: true, version: '0.15.0', trim: 3,
    plugin: { code: 'Viol', ready: true },
    after: "Leonardo da Vinci’s design (1488)",
    tagline: 'Rosined wheels bow the strings while you hold the keys: stick–slip friction, from scratch.',
    physics: 'Friction · Helmholtz motion',
    accent: '#d79a62',
  },
  {
    id: 'glass', name: 'Glass Armonica', section: 'experimental', world: 'giant', ready: true, version: '0.14.0', trim: 0.5,
    plugin: { code: 'Glas', ready: true },
    after: "Benjamin Franklin’s armonica (1761)",
    tagline: 'Wet fingers on spinning glass bowls: stick–slip friction drives the shell modes, and rotation makes the doublets warble.',
    physics: 'Shell modes · friction · fluid loading',
    accent: '#9fe7ff',
  },
  {
    id: 'pyrophone', name: 'Pyrophone', section: 'experimental', world: 'copper', ready: true, version: '0.14.0', trim: -3.5,
    plugin: { code: 'Pyro', ready: true },
    after: "Frédéric Kastner’s flame organ (1873)",
    tagline: 'Flames in glass tubes sing by themselves once they cross a threshold — and remember having sung.',
    physics: 'Thermoacoustics · Hopf bifurcation',
    accent: '#ff7a45',
  },
  {
    id: 'arc', name: 'Singing Arc', section: 'experimental', world: 'molten', ready: true, version: '0.12.0', trim: 20.5,
    plugin: { code: 'SArc', ready: true },
    after: "William Duddell’s singing arc (1900)",
    tagline: 'An electric arc lamp that sings: its negative resistance drives an LC circuit, and the arc itself is the loudspeaker.',
    physics: 'Negative resistance · LC oscillator · plasma heating',
    accent: '#ffe36b',
  },
  {
    id: 'voice', name: 'Singing Voice', section: 'experimental', world: 'giant', ready: true, version: '0.6.1', trim: -1.5,
    plugin: { code: 'Sing', ready: true },
    after: 'the human voice, and Bell Labs’ Voder (1939), the keyboard that spoke',
    tagline: 'Breath sets two vocal folds flapping and a tube from the throat to the lips shapes their buzz into a vowel: the mod wheel moves the tongue and jaw from oo to ee, and every key is sung by its own singer, listening to their own pitch.',
    physics: 'Two-mass vocal folds · Kelly–Lochbaum vocal tract · lip radiation · breath noise',
    accent: '#f08a8a',
  },
  {
    id: 'clavecin', name: 'Clavecin électrique', section: 'experimental', world: 'copper', ready: true, version: '0.3.1', added: '2026-12-19', trim: 0,
    plugin: { code: 'ClEl', ready: true },
    after: 'Jean-Baptiste Delaborde’s electric harpsichord (1759)',
    tagline: 'An electric keyboard of 1759: each key sets a clapper shuttling charge between two bells, so they ring in a tremolo for as long as it is held, sparks flying at every stroke.',
    physics: 'Electrostatics · a charge shuttle · sparks in air · hemispherical bells by finite elements',
    accent: '#9fb8ff',
  },
  {
    id: 'calliope', name: 'Steam Calliope', section: 'experimental', world: 'copper', ready: true, version: '0.3.1', added: '2026-12-19', trim: -3,
    plugin: { code: 'Call', ready: true },
    after: 'Joshua Stoddard’s steam calliope (1855) and the Delta Queen’s (1923)',
    tagline: 'Whistles blown by a boiler’s steam: cold bells sound flat until the steam warms them, chords sag the pressure, and far across the water the air takes the top off.',
    physics: 'Steam jets · whistles as stopped flue pipes · the speed of sound in a warming bell · boiler and line',
    accent: '#e3c06b',
  },
  {
    id: 'hurdygurdy', name: 'Hurdy-Gurdy', section: 'experimental', world: 'giant', ready: true, version: '0.6.1', trim: -4,
    plugin: { code: 'Hrdy', ready: true },
    after: 'the French vielle à roue (18th century), in G/C',
    tagline: 'A cranked, rosined wheel bows the melody strings and the drones; turn it faster and the trompette lifts its loose bridge, the chien, which buzzes on the soundboard in time with the hand.',
    physics: 'Friction · tangent-stopped strings · a buzzing bridge',
    accent: '#e08a5f',
  },
  {
    id: 'cristal', name: 'Cristal Baschet', section: 'experimental', world: 'giant', ready: true, version: '0.6.0', trim: 0,
    plugin: { code: 'Cris', ready: true },
    after: 'Bernard and François Baschet’s cristal (Paris, 1952)',
    tagline: 'Wet fingers stroke glass rods, and stick–slip friction bends the steel stem each rod is clamped on at its note; the stems’ collector carries it to fibreglass cones, a cut-steel flame and long steel whiskers that ring in sympathy.',
    physics: 'Stick–slip friction · beam modes of a loaded stem · piston radiators · sympathetic whiskers',
    accent: '#a8e6cf',
  },
  {
    id: 'clavicylinder', name: 'Clavicylinder', section: 'experimental', world: 'giant', ready: true, version: '0.8.1', trim: 2,
    plugin: { code: 'Clcy', ready: true },
    after: "Ernst Chladni’s clavicylinder (1800)",
    tagline: 'Iron bars pressed by their keys against a turning wet glass cylinder: cloth sticks and slips on the glass and keeps each bar singing as long as the key is down.',
    physics: 'Free–free bars · friction · regulation',
    accent: '#9fd8c4',
  },
  {
    id: 'tines', name: 'Tine Piano', section: 'electric', world: 'molten', ready: true, version: '0.18.1', trim: -3,
    plugin: { code: 'Tine', ready: true },
    after: 'the Fender Rhodes',
    tagline: 'Each key an asymmetric tuning fork of steel tine and tone bar, heard through a nonlinear magnetic pickup.',
    physics: 'Coupled cantilevers · pickup nonlinearity',
    accent: '#ef5a4a',
  },
  {
    id: 'organ', name: 'Tonewheel Organ', section: 'electric', world: 'molten', ready: true, version: '0.17.1', trim: 2,
    plugin: { code: 'Tonw', ready: true },
    after: 'the Hammond B-3 and Leslie',
    tagline: '91 spinning gear-driven wheels, bouncing key contacts, a scanner on an LC delay line and a rotating Doppler horn.',
    physics: 'Gear ratios · shared wheels · Doppler',
    accent: '#f0b35a',
  },
  {
    id: 'reeds', name: 'Reed Piano', section: 'electric', world: 'molten', ready: true, version: '0.17.1', trim: 0,
    plugin: { code: 'Reed', ready: true },
    after: 'the Wurlitzer 200A',
    tagline: 'Struck steel reeds tuned with solder, sensed as one plate of a charged capacitor.',
    physics: 'Cantilever reeds · electrostatic pickup',
    accent: '#e8a0c8',
  },
  {
    id: 'clavier', name: 'Tangent Clavier', section: 'electric', world: 'molten', ready: true, version: '0.13.0', trim: 4.5,
    plugin: { code: 'Clav', ready: true },
    after: 'the Hohner Clavinet',
    tagline: 'A rubber tangent pins the string to an anvil; two magnetic pickups comb-filter the twang.',
    physics: 'Impact on an anvil · pickup position',
    accent: '#c6e36a',
  },
  {
    id: 'ondes', name: 'Ondes Martenot', section: 'electric', world: 'molten', ready: true, version: '0.5.1', trim: -4.5,
    plugin: { code: 'Onde', ready: true },
    after: 'Maurice Martenot’s ondes musicales (1928), with its keyboard, ribbon and diffuseurs',
    tagline: 'Two radio-frequency oscillators beating together, pulling on each other as they near: a keyboard and a ribbon for the pitch, a powder-filled key for the loudness, timbre switches, and loudspeakers with springs, a tam-tam and sympathetic strings.',
    physics: 'Heterodyne oscillators with injection pulling (Adler) · powder-resistance intensity key · spring, tam-tam and string diffuseurs',
    accent: '#ffc46b',
  },
  {
    id: 'telharmonium', name: 'Telharmonium', section: 'electric', world: 'molten', ready: true, version: '0.6.1', trim: -4.5,
    plugin: { code: 'Telh', ready: true },
    after: 'Thaddeus Cahill’s Telharmonium (1906), the electric music plant on Broadway',
    tagline: 'Alternators on twelve geared shafts make every note and its harmonics, stops mix them on shared buses that rob one another, and telephone lines carry the music to receivers with paper horns.',
    physics: 'Inductor alternators · relay switching transients · robbing buses · telegrapher’s line · magnetic receiver',
    accent: '#e9b860',
  },
  {
    id: 'trautonium', name: 'Trautonium', section: 'electric', world: 'molten', ready: true, version: '0.8.1', trim: -4,
    plugin: { code: 'Trau', ready: true },
    after: 'Friedrich Trautwein’s Trautonium (1930) and Oskar Sala’s Mixtur-Trautonium',
    tagline: 'A neon lamp flashing as its capacitor charges through a wire pressed onto a rail: the finger slides the pitch, lamps that fire on every n-th flash add the subharmonics, and every flash rings fixed resonant circuits like a voice’s formants.',
    physics: 'Neon relaxation oscillator · pulse-synchronised frequency dividers · shock-excited resonant circuits',
    accent: '#7ee0ff',
  },
  {
    id: 'resonator', name: 'Magnetic Resonator Piano', section: 'electric', world: 'molten', ready: true, version: '0.5.1', trim: 6.5,
    plugin: { code: 'Magn', ready: true },
    after: 'Andrew McPherson’s Magnetic Resonator Piano (2009)',
    tagline: 'An electromagnet over every string of a grand piano, fed from a pickup on the soundboard through a phase-locked loop: notes swell out of silence, sustain while the key is held, and sing a single harmonic.',
    physics: 'Electromagnetic string actuation · phase-locked feedback · coupled unison strings',
    accent: '#e8b25c',
  },
  {
    id: 'grand', name: 'Electric Grand', section: 'electric', world: 'molten', ready: true, version: '0.17.1', trim: 3.5,
    plugin: { code: 'EGrd', ready: true },
    after: 'the Yamaha CP-70',
    tagline: 'A real piano action with no soundboard: piezo pickups under the bridge hear the strings directly.',
    physics: 'Bridge force · piezoelectric pickup',
    accent: '#7fb2ff',
  },
  {
    id: 'pianet', name: 'Sticky-Pad Piano', section: 'electric', world: 'molten', ready: true, version: '0.16.0', trim: -4.5,
    plugin: { code: 'Pnet', ready: true },
    after: 'the Hohner Pianet',
    tagline: 'No hammers at all: tacky pads grab each reed and let it go.',
    physics: 'Adhesion and release · reed pickup',
    accent: '#ffcf70',
  },
  {
    id: 'cellulophone', name: 'Cellulophone', section: 'electric', world: 'molten', ready: true, version: '0.6.1', trim: -7,
    plugin: { code: 'Cell', ready: true },
    after: 'Pierre Toulon’s Cellulophone (Paris, 1927), the photoelectric organ',
    tagline: 'A lamp shines through discs of slots turning on one motor, one disc an octave and one ring of slots a note; drawn screens in the windows shape the light into a flute, a clarinet or a horn, and a photocell turns it into sound.',
    physics: 'Optical tone wheels with whole-slot tuning · screens as waveforms, averaged by the slot · photoelectric cells (potassium or selenium) · lamp flicker',
    accent: '#f0c46a',
  },
  {
    id: 'piano', name: 'Ribbon Piano', section: 'traditional', world: 'giant', ready: true, version: '0.20.0', trim: 3,
    plugin: { code: 'Ribn', ready: true },
    after: 'the concert grand',
    tagline: 'Stiff strings, felt hammers and a shared bridge — then swap the strings for square bars, triangular bars or twisting ribbons.',
    physics: 'Modal strings · nonlinear hammers · torsion',
    accent: '#5aa9ff',
  },
  {
    id: 'harpsichord', name: 'Harpsichord', section: 'traditional', world: 'giant', ready: true, version: '0.15.0', trim: 1,
    plugin: { code: 'Hrps', ready: true },
    after: 'the Flemish double-manual harpsichord and virginals (Ruckers, 1600s), and Bach’s gut-strung lute-harpsichord',
    tagline: 'A quill bends, slips off the string and plucks it; stops change where and how it plucks.',
    physics: 'Plectrum contact and release · plucked stiff strings',
    accent: '#f4d39b',
  },
  {
    id: 'pipes', name: 'Pipe Organ', section: 'traditional', world: 'giant', ready: true, version: '0.13.0', trim: 2,
    plugin: { code: 'Pipe', ready: true },
    after: 'the Baroque pipe organ',
    tagline: 'Air jets flutter against the pipe mouths: each note starts with a chiff, overblows when pushed, and sags when the wind runs short.',
    physics: 'Jet–edge feedback · flue pipes · shared wind',
    accent: '#9fb4ff',
  },
  {
    id: 'fortepiano', name: 'Fortepiano', section: 'traditional', world: 'giant', ready: true, version: '0.3.0', added: '2026-12-19', trim: -0.5,
    plugin: { code: 'Fort', ready: true },
    after: 'the Viennese fortepiano of Anton Walter, Mozart’s piano (about 1790)',
    tagline: 'Light hammers covered in leather strike thin brass and iron strings on a thin soundboard: a quick, clear, speaking tone. A knee lever slides a strip of cloth between hammers and strings.',
    physics: 'Hysteretic leather hammers · cloth in series (moderator) · stiff strings on a plate soundboard',
    accent: '#d9a35b',
  },
  {
    id: 'clavichord', name: 'Clavichord', section: 'traditional', world: 'giant', ready: true, version: '0.5.1', trim: 3.5,
    plugin: { code: 'Clvd', ready: true },
    after: 'the German clavichord of C. P. E. Bach’s day (18th century)',
    tagline: 'A brass tangent strikes the strings and stays on them, holding the note for as long as the finger does: press harder and it goes sharp, rock the finger and it sings with a vibrato.',
    physics: 'Tangent-stopped strings · pressure tuning (Bebung) · fretting',
    accent: '#d9b77e',
  },
  {
    id: 'carillon', name: 'Carillon', section: 'traditional', world: 'copper', ready: true, version: '0.12.0', trim: 3.5,
    plugin: { code: 'Carl', ready: true },
    after: 'the Flemish carillon (Hemony bells, 1650s)',
    tagline: 'Bronze bells tuned partial by partial; the note you hear, the strike note, is a virtual pitch made by partials an octave and more above it.',
    physics: 'Bell modes by finite elements · Hertz clapper · virtual pitch',
    accent: '#d9b45f',
  },
  {
    id: 'gamelan', name: 'Gamelan', section: 'traditional', world: 'copper', ready: true, version: '0.6.0', trim: 1.5,
    plugin: { code: 'Gmln', ready: true },
    after: 'the gamelan of Java and Bali',
    tagline: 'Bronze bars over bamboo tubes and bossed gongs, in pélog and sléndro; in Bali every bar has a partner tuned a few hertz away, so each note shimmers as the pair beats.',
    physics: 'Timoshenko bars · tube resonators · bossed gongs whose curvature beats · paired tuning (ombak)',
    accent: '#e0a43c',
  },
  {
    id: 'steelpan', name: 'Steel Pan', section: 'traditional', world: 'copper', ready: true, version: '0.10.0', trim: 2.5,
    plugin: { code: 'Stee', ready: true },
    after: 'the Trinidad steelpan (1940s)',
    tagline: 'Domed note areas sunk into an oil drum, hammered until octave and twelfth ring true; struck hard, the dome pumps the octave out of the fundamental.',
    physics: 'Tuned shallow shells · 1 : 2 : 3 internal resonance · coupled notes',
    accent: '#ffb347',
  },
  {
    id: 'vibraphone', name: 'Vibraphone', section: 'traditional', world: 'copper', ready: true, version: '0.16.0', trim: 6.5,
    plugin: { code: 'Vibe', ready: true },
    after: 'the Deagan vibraharp (1927)',
    tagline: 'Undercut aluminium bars over tuned tubes, with motor-driven discs that open and close the resonators.',
    physics: 'Tuned bars · coupled resonators · rotating valves',
    accent: '#5fd0c8',
  },
  {
    id: 'marimba', name: 'Marimba and Xylophone', section: 'traditional', world: 'giant', ready: true, version: '0.6.2', trim: 4.5,
    plugin: { code: 'Mrmb', ready: true },
    after: 'the concert marimba and the orchestral xylophone',
    tagline: 'Rosewood bars, undercut so their partials land on a chord (1 : 4 : 10 for the marimba, a twelfth for the xylophone), over stopped tubes that drink the sound out of them. Roll a held note to sustain it.',
    physics: 'Undercut wooden bars by finite elements · quarter-wave resonators and their second mode · mallet contact',
    accent: '#c8784a',
  },
  {
    id: 'drums', name: 'Timpani and Tabla', section: 'traditional', world: 'giant', ready: true, version: '0.5.0', trim: 8,
    plugin: { code: 'Drum', ready: true },
    tagline: 'Every key a drumhead: a timpani whose kettle and air pull its Bessel modes into a near-harmonic series, or a tabla whose black syahi patch does the same, as Raman found. Press into the bayan to make it swoop.',
    physics: 'Circular membranes · air loading and radiation · kettle air · loaded membranes (Raman) · felt and finger contact',
    accent: '#d9874a',
  },
  {
    id: 'brass', name: 'Brass', section: 'traditional', world: 'copper', ready: true, version: '0.5.1', trim: 2.5,
    plugin: { code: 'Bras', ready: true },
    after: 'the tenor trombone, the trumpet and the flugelhorn',
    tagline: 'A player’s lips buzz into a mouthpiece and a bore of travelling waves: play loud and the wave steepens into a shock on its way down the tubing, which is where brass gets its blare.',
    physics: 'Lip reed · bore and bell as travelling waves · nonlinear steepening into shocks',
    accent: '#e8b23a',
  },
  {
    id: 'celesta', name: 'Celesta', section: 'traditional', world: 'giant', ready: true, version: '0.11.0', trim: 0.5,
    plugin: { code: 'Cele', ready: true },
    after: 'the Mustel celesta (Paris, 1886)',
    tagline: 'Felt hammers strike thin steel bars, each over a wooden box tuned to it: the bell-like sugar-plum sound.',
    physics: 'Timoshenko bars · bar–box air coupling · felt hammers',
    accent: '#b9a4ff',
  },
  {
    id: 'tubular', name: 'Tubular Bells', section: 'traditional', world: 'copper', ready: true, version: '0.6.0', trim: 7.5,
    plugin: { code: 'Tubu', ready: true },
    after: 'orchestral chimes',
    tagline: 'Brass tubes hung from a frame and struck on their caps. The pitch you hear is played by no mode of the tube: it is the note whose harmonics modes 4, 5 and 6 nearly are, an octave below the fourth.',
    physics: 'Timoshenko tubes with a capped end · Hertzian mallet · line-dipole radiation · virtual pitch',
    accent: '#e8cf7a',
  },
  {
    id: 'cimbalom', name: 'Cimbalom', section: 'traditional', world: 'giant', ready: true, version: '0.5.1', trim: 7,
    plugin: { code: 'Cimb', ready: true },
    after: 'Schunda’s concert cimbalom (Budapest, 1874) and the hammered dulcimer',
    tagline: 'Courses of four strings struck by hammers thrown from the player’s hands: their slight mistuning makes each note bloom and fade in two stages, and on the dulcimer the bridge splits each string into two notes a fifth apart.',
    physics: 'Hand-held hammers · unison strings coupled at the bridge (Weinreich) · divided strings · damper bar and sympathetic strings',
    accent: '#e0955a',
  },
  {
    id: 'harmonium', name: 'Free-Reed Organ', section: 'traditional', world: 'giant', ready: true, version: '0.13.0', trim: -1.5,
    plugin: { code: 'Harm', ready: true },
    after: 'the harmonium and the accordion',
    tagline: 'Brass reeds driven by the airflow they choke; paired reeds tuned a little apart give the musette shimmer.',
    physics: 'Self-excited free reeds · bellows pressure',
    accent: '#ff9fb0',
  },
  {
    id: 'hydraulis', name: 'Hydraulis', section: 'traditional', world: 'giant', ready: true, version: '0.5.2', trim: 11.5,
    plugin: { code: 'Hdls', ready: true },
    after: "Ctesibius’s water organ (3rd century BC), and the organs of Dion and Aquincum",
    tagline: 'The first keyboard: hand pumps fill a bowl standing in water, whose weight holds the wind steady, while the pump strokes and the water’s bounce still make it breathe.',
    physics: 'Hydrostatic wind regulator · water bouncing on the air · flue pipes on slides',
    accent: '#c9a46a',
  },
  {
    id: 'kalimba', name: 'Kalimba', section: 'traditional', world: 'giant', ready: true, version: '0.10.0', trim: -4.5,
    plugin: { code: 'Kali', ready: true },
    after: 'the African mbira and Hugh Tracey’s kalimba (1950s)',
    tagline: 'Steel tines clamped behind a bridge and plucked by the thumbs, over a wooden box whose sound hole a finger can cover.',
    physics: 'Clamped–supported–free beams · Helmholtz box · rattling caps',
    accent: '#d9a066',
  },
  {
    id: 'saw', name: 'Musical Saw', section: 'traditional', world: 'copper', ready: true, version: '0.5.1', trim: 0,
    plugin: { code: 'Musi', ready: true },
    after: 'the singing saw of vaudeville and folk players',
    tagline: 'A steel blade bent into an S and bowed on its edge: the note is a wave trapped where the bend turns over, so it rings on untouched by the hands, and bending the blade slides it.',
    physics: 'Curved thin shell · a mode trapped at the inflection · tunnelling to the hands · bow stick and slip',
    accent: '#9cc8e8',
  },
  {
    id: 'regal', name: 'Regal', section: 'traditional', world: 'giant', ready: true, version: '0.4.1', trim: 2,
    plugin: { code: 'Rega', ready: true },
    after: 'the Renaissance reed organ of Praetorius and of Charon in Monteverdi’s Orfeo',
    tagline: 'Brass tongues beat on their shallots under short resonators, blown from two hand-worked wedge bellows: the tongue sets the pitch, so the wind gives, sinks and shakes in every chord.',
    physics: 'Beating reeds · short resonators · wedge bellows and a tremulant',
    accent: '#d9a441',
  },
];

// The template (docs/template/), the starting point for new instruments: not listed, but it
// is built as a plugin too, so it has a code.
export const TEMPLATE = {
  id: 'template', name: 'Template Bars', world: 'molten', accent: '#e6c15a', plugin: { code: 'Tmpl' },
  tagline: 'The starting point for a new instrument: struck free–free bars.',
};

export const byId = (id) => INSTRUMENTS.find((i) => i.id === id);

// Output trim (`trim`, dB) so that instruments sit at about the same loudness at their
// defaults (tools/loudness.mjs measures them; test/level-tests.mjs keeps them there).
export const trimGain = (id) => 10 ** ((byId(id)?.trim ?? 0) / 20);
