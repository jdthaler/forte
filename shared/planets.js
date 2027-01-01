// planets.js — the planets themselves: what their ground is made of, how it is drawn, and which one each
// instrument has. shared/world.js puts one under the page and turns it.
//
// A ground is a strip that closes on itself: 2048 px of the page round the planet, and 2560 px from the
// horizon towards you. The graphics processor draws it once, from the numbers below, when the page has
// loaded: nothing is downloaded, and every instrument has a planet of its own. Everything on it is made
// of random smooth hills (noise) whose cells close round the planet; `seed` picks them, so a planet is
// the same each time and on every machine. The light comes from over the horizon, a little from the right.
//
//   planetOf(world, id)              the numbers of an instrument's planet
//   planet(canvas, gl, numbers, accent, width)   { load(), draw() }; `width` is of the ground's picture, in
//                                    pixels: the wider, the finer
//
// Six kinds of ground, each with its own numbers (KINDS has what each is unless a planet says otherwise):
//   giant   a gas giant's bands: `bands` px from one to the next, how far the `wind` bends them, how much
//           they `curl` into each other, how fine-grained they are (`grain`: like wood), and its `storms`,
//           the first `storm` px across and the others smaller
//   rock    hills `size` px across, `sea` (where the water stands: 0 covers half, −9 none), `craters`
//           and `clouds` (0 to 1), mountain chains (`ridges`), and how high it all is (`hills`)
//   molten  `plates` of basalt round the planet and finer `cracks`, lit from inside in the instrument's
//           colour, over more of it the higher the `heat`
//   ice     long double ridges, `lines` of them, that lie along the bands or lean (`lean`); `craters`
//   dunes   crests of sand `wave` px apart, that `wander`
//   light   no ground, only light in the instrument's colour, one `look` of LOOKS

export const KINDS = {
  giant: { bands: 150, wind: 17, curl: 5, grain: 1, storms: 6, storm: 170, land: '#100805 #462414 #8c522d #cd925c #f6d6a4', air: '#ffd9a6' },
  rock: { size: 150, sea: 0, craters: 0, clouds: 0, ridges: 0, hills: 1, land: '#100806 #70361e #ce7646 #ffc494', water: '#031011 #0e3e3a #287a6c #96dcc4', cloud: '#e8eef0', air: '#8ff0dc' },
  molten: { plates: 16, cracks: 52, heat: 0.25, bent: 22, land: '#a5a7b4', air: '#ffc27a' },
  ice: { lines: 44, lean: 0.42, craters: 0, size: 120, land: '#101c2a #5c829e #b0d2e4 #faffff', stain: '#66362a', air: '#a9dcff' },
  dunes: { wave: 118, wander: 1, land: '#0c0808 #3e261a #96623c #e8b27a', air: '#ffcf9c' },
  light: { look: 'rings', air: 'accent' },
};
export const LOOKS = ['rings', 'swirl', 'granules', 'mottle', 'fringes', 'curtains', 'weave', 'filaments', 'crust'];

// What each family's planets are (`world` in shared/registry.js), and each instrument's own.
const FAMILIES = {
  giant: { kind: 'giant' }, copper: { kind: 'rock' }, molten: { kind: 'molten' },
  ice: { kind: 'ice' }, dunes: { kind: 'dunes' }, rings: { kind: 'light' },
};
const EACH = {
  // Traditional: giants, their bands the grain and colour of what the instrument is made of
  ribbon: { seed: 11 },
  organista: { seed: 12, bands: 120, wind: 24, land: '#140804 #58220e #a04e1e #da8e46 #fad496' },
  glass: { seed: 13, bands: 230, grain: 0.35, curl: 16, storms: 5, land: '#0a1216 #274049 #5f8a90 #a9c9c4 #eef3df', air: '#c8f0ff' },
  voice: { seed: 14, bands: 190, wind: 30, grain: 0.6, curl: 14, land: '#170709 #5a2426 #a45a52 #dba08c #fbe0cf', air: '#ffc9b8' },
  hurdygurdy: { seed: 15, bands: 105, storms: 8, storm: 130, land: '#140706 #5a2216 #9c4a2c #cf8a5a #f2cfa2' },
  cristal: { seed: 16, bands: 260, grain: 0.3, wind: 34, curl: 14, storms: 5, land: '#08100e #274038 #5d8577 #a8c8b4 #f0f4e0', air: '#cffbe6' },
  clavicylinder: { seed: 17, bands: 130, grain: 0.7, curl: 12, storms: 8, land: '#0b0d0c #33413a #70836f #b5bf9c #f2edcf', air: '#dff0c8' },
  harpsichord: { seed: 18, bands: 95, wind: 14, storms: 9, storm: 130, land: '#171006 #5e4118 #a87e3c #dcb974 #fdebb8' },
  pipes: { seed: 19, bands: 170, grain: 0.6, curl: 14, land: '#0b0c14 #333850 #6b7391 #aab1c8 #eceef5', air: '#ccd8ff' },
  fortepiano: { seed: 20, bands: 135, wind: 14, storm: 200, land: '#160905 #6a2f17 #b0643a #dda271 #f9dcb4' },
  clavichord: { seed: 21, bands: 80, wind: 12, storms: 8, storm: 110, land: '#120d06 #4f3c1c #8f7140 #c9ab73 #f2e0b2' },
  marimba: { seed: 22, bands: 140, wind: 26, land: '#140504 #5c1c12 #a3402a #d28054 #f0c294', air: '#ffc09a' },
  timpani: { seed: 23, bands: 210, curl: 16, storms: 6, storm: 190, land: '#150c07 #5d3a20 #a27246 #d4ab7c #f6e4c2' },
  celesta: { seed: 24, bands: 180, grain: 0.4, curl: 16, storm: 210, land: '#0e0b16 #3d3558 #7a6d98 #b8adcb #f1ebf4', air: '#dccfff' },
  cimbalom: { seed: 25, bands: 110, wind: 20, storms: 5, land: '#120704 #4e2410 #93501f #cd8a45 #f6cd8c' },
  freereed: { seed: 26, bands: 160, wind: 28, curl: 12, grain: 0.7, land: '#170809 #5f2a2c #a05c58 #d49c8c #f8d9c4', air: '#ffcfc4' },
  hydraulis: { seed: 27, bands: 200, wind: 36, curl: 18, grain: 0.5, land: '#0d0d08 #41402a #7f7a52 #bcb185 #efe6c2', air: '#f0eac0' },
  kalimba: { seed: 28, bands: 125, wind: 22, storms: 5, storm: 230, land: '#140c06 #5b3a18 #a1712f #d7a85a #f9dfa0' },
  regal: { seed: 29, bands: 70, wind: 15, storms: 10, storm: 100, land: '#120c05 #503514 #93682a #cf9f50 #f7dc98' },

  // metal and steam: worlds of ore, with seas, craters and clouds
  gongs: { seed: 31 },
  pyrophone: { seed: 32, size: 120, sea: -0.55, ridges: 0.6, land: '#0e0605 #54201a #a8482c #ffb68a', water: '#3a0d05 #a3300c #ff7a22 #ffd98a', air: '#ff9a6a' },
  clavecin: { seed: 33, size: 170, sea: -0.2, clouds: 0.6, land: '#0a0a10 #40405c #8a86a4 #e6dcec', water: '#04061a #131a4c #35479a #aebcff', cloud: '#c9d2ff', air: '#aebfff' },
  calliope: { seed: 34, size: 140, sea: -0.3, clouds: 0.75, cloud: '#f3ece2', air: '#ffe2b8' },
  carillon: { seed: 35, size: 190, sea: -0.7, craters: 0.8, hills: 0.55, land: '#0d0a06 #4c3a1e #9a7a42 #f0d698' },
  gamelan: { seed: 36, size: 100, sea: 0.25, ridges: 0.5, land: '#0a0d06 #3a4218 #9c8436 #f6d88c', water: '#02100f #0a3436 #1c6a66 #8edcc0', clouds: 0.2 },
  steelpan: { seed: 37, size: 70, sea: 0.75, land: '#0d0d06 #4c5a28 #b8a45c #fff0b8', water: '#02141c #065064 #14a0a8 #a8fff0', clouds: 0.35, cloud: '#ffffff', air: '#9ff0ff' },
  vibraphone: { seed: 38, size: 160, sea: 0.1, land: '#0a0d0f #465459 #96a7a9 #eef6f4', water: '#03151a #0d4a52 #2c9090 #a6efe6' },
  brass: { seed: 39, size: 210, sea: -0.9, ridges: 0.7, land: '#120b03 #6a4712 #c8932e #ffe39a', water: '#0a0d12 #1c3444 #3a7286 #b6e6ec', air: '#ffe0a0' },
  tubular: { seed: 40, size: 130, sea: -0.35, ridges: 0.35, land: '#0e0b07 #57492a #b09a62 #fbeec0', water: '#06100c #1a3a2c #42785c #c2ecc8', clouds: 0.25, air: '#e6f4c8' },
  saw: { seed: 41, size: 180, sea: -9, craters: 1, hills: 0.22, land: '#080a0d #36424e #7f91a0 #e6f0f8', air: '#bfe0ff' },

  // electric: basalt, lit from inside in the instrument's colour
  huygens: { seed: 51, plates: 30, cracks: 80, heat: 0.35 },
  arc: { seed: 52, plates: 9, cracks: 40, heat: 0.55, bent: 40 },
  tines: { seed: 53, plates: 13, heat: 0.4, land: '#a89f9d', air: '#ff9a80' },
  tonewheel: { seed: 54 },
  reeds: { seed: 55, plates: 22, cracks: 60, heat: 0.35, land: '#a9a2b0', air: 'accent' },
  tangent: { seed: 56, plates: 18, cracks: 90, heat: 0.3, bent: 10, land: '#a0a89c', air: 'accent' },
  ondes: { seed: 57, plates: 11, heat: 0.2, bent: 60 },
  telharmonium: { seed: 58, plates: 26, cracks: 70, heat: 0.1, bent: 8, land: '#aca79b' },
  trautonium: { seed: 59, plates: 8, cracks: 30, heat: 0.3, bent: 34, land: '#98a4b4', air: 'accent' },
  resonator: { seed: 60, plates: 14, cracks: 64, heat: 0.45, bent: 48 },
  electricgrand: { seed: 61, plates: 10, cracks: 44, heat: 0.25, land: '#8f96aa', air: 'accent' },
  stickypad: { seed: 62, plates: 20, cracks: 46, heat: 0.5 },
  cellulophone: { seed: 63, plates: 34, cracks: 100, heat: 0.35, bent: 14 },

  // devices: ice, and worlds their physics looks at
  cavity: { seed: 71 },
  storagering: { seed: 72, lines: 16, craters: 0.9, size: 160, land: '#0c1826 #46708e #96c4dc #f4ffff' },
  cyclotron: { seed: 80, kind: 'giant', bands: 150, wind: 58, curl: 44, grain: 0.2, storms: 9,
    storm: 260, land: '#0e0822 #43307e #8a6cc8 #e0a878 #fff0e0', air: '#c9b0ff' }, // all whirlpools
  ionchain: { seed: 73, lines: 52, lean: 0.8, land: '#141226 #5c5890 #b0a8dc #fbf8ff', stain: '#4a2a66', air: '#cbb8ff' },
  nmr: { seed: 74, lines: 60, lean: 0.12, craters: 0.3, land: '#0a1a2a #3e7098 #8cc0e4 #f2fcff', stain: '#24506e' },
  showers: { seed: 75, kind: 'rock', size: 230, sea: 0.35, clouds: 0.55, ridges: 0.4, land: '#0a0d08 #3e4a2a #94845a #f4e8c8', water: '#020814 #08264a #14508a #7cc4f0', cloud: '#ffffff', air: '#8ec8ff' }, // an Earth: the colliders are on it somewhere
  abracadabra: { seed: 76, lines: 34, craters: 0.4, land: '#0c1e20 #3f7a78 #92cabe #f2fff8', stain: '#6a5a2a', air: '#a6f4e2' },
  project8: { seed: 77, lines: 24, lean: 0.6, size: 200, land: '#161022 #604e86 #b49cd2 #fdf6ff', stain: '#30184e', air: '#dcbcff' },
  cuore: { seed: 78, lines: 16, lean: 0.7, size: 260, land: '#16283a #7ba2be #cfe6f2 #ffffff', stain: '#7c4a34' }, // the coldest: hardly a mark on it
  tess: { seed: 79, kind: 'giant', bands: 240, wind: 40, curl: 26, grain: 0.3, storms: 6, storm: 230, land: '#120406 #5a1a1a #b0483a #f0946c #ffe0b8', air: '#ffa890' }, // a hot Jupiter

  // air, sand and water
  dunes: { seed: 81 },
  chladni: { seed: 82, wave: 74, wander: 2.1, land: '#0d0a06 #4a3818 #a88640 #f6d88a', air: '#ffe2a0' },
  birdsong: { seed: 83, kind: 'rock', size: 110, sea: -0.35, ridges: 0.5, clouds: 0.4, land: '#070c05 #2c421a #6c8838 #dce69a', water: '#03100f #0c3a3c #2a7a78 #a8e8d8', air: '#e8f4a8' },
  windharp: { seed: 84, kind: 'giant', bands: 170, wind: 44, curl: 30, grain: 0.25, storms: 5, land: '#070f0c #20463a #558a70 #a4ceac #f0f8e0', air: '#c4f4d0' },
  bubbles: { seed: 85, kind: 'rock', size: 60, sea: 1.5, clouds: 0.6, land: '#0a0f10 #37605c #8cc0a8 #f0ffe0', water: '#020a1c #072e64 #1a6ab4 #a0e0ff', cloud: '#f4fbff', air: '#94d0ff' }, // all sea
  springs: { seed: 86, kind: 'rock', size: 140, sea: -9, craters: 0.85, hills: 0.3, land: '#0a0a0d #3f3f4a #8c8c9c #f0f0fa', air: '#d4d4f0' },

  // phenomena: light, moving as the physics does
  blackhole: { seed: 91, look: 'swirl' },
  '2dcft': { seed: 92, look: 'weave' }, // left- and right-movers
  quantum: { seed: 93, look: 'fringes' },
  universe: { seed: 94, look: 'mottle' },
  hydrogen: { seed: 95, look: 'filaments' },
  stars: { seed: 96, look: 'granules' },
  pulsars: { seed: 97, look: 'crust' },
  planets: { seed: 98, kind: 'giant', bands: 165, wind: 26, curl: 22, grain: 0.45, storms: 7, storm: 200, land: '#04100f #14443e #3a867a #8accb8 #ecfff0', air: '#8ff0dc' },
  whistlers: { seed: 99, look: 'curtains' },
  breitwigner: { seed: 100, look: 'rings' },
};

/** The numbers of an instrument's planet: its kind's, its family's and its own. */
export function planetOf(world, id) {
  if (!FAMILIES[world]) return null;
  const own = { ...FAMILIES[world], ...EACH[id] };
  return { seed: [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), ...KINDS[own.kind], ...own };
}

// ---- the grounds -------------------------------------------------------------------------------
const ROUND = 2048, DEEP = 2560;
const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 texel; // how many px of the strip one of its picture is
uniform int seed;
const float ROUND = ${ROUND}., TAU = 6.2831853;

uint stir(uint v) { uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float chance(ivec3 c) { return float(stir(uint(c.x) + stir(uint(c.y) + stir(uint(c.z) + uint(seed) * 1013u))) >> 8) / 16777216.; } // 0 to 1, the same for the same c
int around(int i, int n) { return ((i % n) + n) % n; }
float corner(ivec2 c, vec2 f, int n, int k) { float a = chance(ivec3(around(c.x, n), c.y, k)) * TAU; return f.x * cos(a) + f.y * sin(a); }
/* smooth random hills, n cells round the planet: mean 0, deviation about 1 */
float noise(vec2 p, int n, int k) {
  vec2 i = floor(p), f = p - i, w = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 c = ivec2(i);
  return 4. * mix(mix(corner(c, f, n, k), corner(c + ivec2(1, 0), f - vec2(1., 0.), n, k), w.x),
    mix(corner(c + ivec2(0, 1), f - vec2(0., 1.), n, k), corner(c + ivec2(1, 1), f - vec2(1., 1.), n, k), w.x), w.y);
}
/* hills about \`size\` px across, along the horizon and towards you */
float field(vec2 at, vec2 size, int k) {
  float n = max(1., round(ROUND / size.x));
  return noise(vec2(at.x * n / ROUND, at.y / size.y + chance(ivec3(k, 5, 5))), int(n), k);
}
/* hills, and hills on them half the size, each \`gain\` as high */
float rough(vec2 at, float size, int octaves, float gain, int k) {
  float a = 0., high = 1., all = 0.;
  for (int i = 0; i < octaves; i++) { a += high * field(at, vec2(size), k + i); all += high * high; high *= gain; size *= .5; }
  return a / sqrt(all);
}
/* a Voronoi pattern, n cells round: how far to the nearest edge (in cells), and a number of the cell itself */
vec2 plates(vec2 at, int n, int k) {
  vec2 p = at * float(n) / ROUND, i = floor(p), f = p - i, near = vec2(0.); ivec2 c = ivec2(i); float d = 9., own = 0., edge = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec3 q = ivec3(around(c.x + x, n), c.y + y, k);
    vec2 v = vec2(x, y) + .5 + .95 * (vec2(chance(q), chance(q + ivec3(0, 0, 50))) - .5) - f;
    if (dot(v, v) < d) { d = dot(v, v); near = v; own = chance(q + ivec3(0, 0, 90)); }
  }
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec3 q = ivec3(around(c.x + x, n), c.y + y, k);
    vec2 v = vec2(x, y) + .5 + .95 * (vec2(chance(q), chance(q + ivec3(0, 0, 50))) - .5) - f, w = v - near;
    if (dot(w, w) > 1e-6) edge = min(edge, dot(v + near, w) * .5 / length(w));
  }
  return vec2(edge, own);
}
/* from here to (x, s) the short way round */
vec2 from(vec2 at, vec2 c) { return vec2(mod(at.x - c.x + ROUND * .5, ROUND) - ROUND * .5, at.y - c.y); }
vec3 ramp(vec3 c[4], float t) { t = clamp(t, 0., 1.) * 3.; return t < 1. ? mix(c[0], c[1], t) : t < 2. ? mix(c[1], c[2], t - 1.) : mix(c[2], c[3], t - 2.); }
/* how high the rims and bowls of craters are here, in px, where \`much\` of the places for one have one */
float pits(vec2 at, float much) {
  if (much <= 0.) return 0.;
  float high = 0., size = 330.;
  for (int o = 0; o < 4; o++) {
    int n = int(round(ROUND / size)); float cell = ROUND / float(n); ivec2 c = ivec2(floor(at / cell));
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec3 q = ivec3(around(c.x + x, n), c.y + y, 300 + o);
      if (chance(q) > much * .75) continue;
      vec2 v = at - (vec2(c + ivec2(x, y)) + .3 + .4 * vec2(chance(q + ivec3(0, 0, 10)), chance(q + ivec3(0, 0, 20)))) * cell;
      float R = cell * (.16 + .26 * chance(q + ivec3(0, 0, 30))), r = length(v) / R;
      if (r < 2.4) high += R * .20 * (r < 1. ? mix(-.75, .55, smoothstep(.35, 1., r)) + .35 * exp(-r * r * 60.) : .55 * exp(-(r - 1.) * 4.) * (1. - smoothstep(1.6, 2.4, r)));
    }
    size *= .47;
  }
  return high;
}
`;
// A ground with hills is drawn twice: first how high it is at each place (heights: in px, and two more
// numbers a ground keeps for itself), then its colours, lit by how it slopes from place to place.
const HIGH = `out uvec4 heights;
uvec4 keep(float high, float a, float b) { return uvec4(floatBitsToUint(high), packHalf2x16(vec2(a, b)), 0u, 0u); }
`;
const LIT = `uniform highp usampler2D heights;
out vec4 colour; // the ground, and how much light is in it
uvec2 kept(vec2 off) { ivec2 n = textureSize(heights, 0), at = ivec2(gl_FragCoord.xy) + ivec2(round(off)); return texelFetch(heights, ivec2(around(at.x, n.x), clamp(at.y, 0, n.y - 1)), 0).rg; }
float high(float x, float y) { return uintBitsToFloat(kept(vec2(x, y)).r); }
vec2 other(vec2 px) { return unpackHalf2x16(kept(px / texel).g); }
/* how much of the light the ground here turns to it */
float slope() { return (high(0., 1.) - high(0., -1.)) / (2. * texel.y) * .9 - (high(1., 0.) - high(-1., 0.)) / (2. * texel.x) * .45; }
`;
const GROUNDS = {
  giant: { own: `uniform float bands, wind, curl, grain, storms, storm; uniform vec3 land[5];
`, ground: `
vec4 ground(vec2 at) {
  vec2 u = at; float eye = 0., ring = 0.;
  for (int i = 0; i < int(storms); i++) { // the bands wound round a point, and parted by it
    float big = storm * (i == 0 ? 1. : .22 + .45 * chance(ivec3(i, 3, 90)));
    vec2 d = from(at, vec2((float(i) + .7 * chance(ivec3(i, 1, 90))) * ROUND / storms + 340., i == 0 ? 460. + 420. * chance(ivec3(0, 2, 90)) : 300. + 1250. * chance(ivec3(i, 2, 90)))) * vec2(1., 1.7);
    float r = length(d) / big, a = 2.6 * exp(-r * r);
    vec2 w = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) - d;
    u += w * vec2(1., 1. / 1.7);
    u.y -= big * .38 * exp(-r * r / 2.25) * sign(d.y) * (1. - exp(-pow(d.y / (big * .4), 2.)));
    eye = max(eye, exp(-pow(r / .20, 2.))); ring = max(ring, exp(-pow((r - .42) / .13, 2.)));
  }
  float wide = field(u, vec2(1024., 200.), 11), small = field(u + vec2(0., 16. * wide), vec2(410., 70.), 12);
  float eddies = rough(vec2(u.x, u.y * 1.8), 170., 5, .6, 20);
  float band = u.y + wind * wide + wind * .35 * small + curl * eddies;
  float fibre = field(vec2(u.x, band), vec2(680., 12.), 13), fine = field(vec2(u.x, band), vec2(340., 4.6), 14);
  float own = noise(vec2(.5, band / bands * .8), 1, 15);
  float t = .5 + .15 * sin(TAU * band / bands + .9 * wide) + .07 * own + grain * (.10 * fibre + .055 * fine) + .05 * small + (.055 + .004 * curl) * eddies + .12 * ring - .30 * eye;
  t = clamp(t, 0., 1.) * 4.; int i = min(int(t), 3);
  return vec4(mix(land[i], land[i + 1], t - float(i)), 0.);
}` },
  rock: { own: `uniform float size, sea, craters, clouds, ridges, hills; uniform vec3 land[4], water[4], cloud;
`, high: `
float cover(vec2 at) {
  if (clouds <= 0.) return 0.;
  vec2 w = at + 90. * vec2(field(at, vec2(500., 260.), 61), field(at, vec2(500., 260.), 62));
  float c = rough(vec2(w.x, w.y * 1.7), 420., 6, .58, 63);
  return smoothstep(1.1 - 1.9 * clouds, 2.5 - 1.9 * clouds, c + .25 * abs(rough(vec2(w.x, w.y * 1.4), 150., 4, .6, 70)));
}
uvec4 high(vec2 at) {
  float h = rough(at, size * 3.2, 7, .52, 21), rocks = rough(at, size * .68, 5, .55, 31);
  if (ridges > 0.) h = mix(h, 2.2 - 3.4 * abs(rough(at + 40. * field(at, vec2(300.), 28), size * 2.6, 6, .5, 40)), ridges * .6);
  return keep(hills * (h * size / 10. + 4.2 * rocks) + pits(at, craters), h + .16 * rocks, cover(at));
}`, ground: `
vec4 ground(vec2 at) {
  vec2 mine = other(vec2(0.)); float h = mine.x - sea;
  float dry = clamp(h * 5. + .5, 0., 1.), shore = exp(-pow((h + .06) / .09, 2.)), lit = clamp(.45 + slope() * .9, 0., 1.8);
  vec3 c = mix(ramp(water, clamp(.24 + .06 * rough(at, 90., 4, .5, 35) + .10 * clamp(h + 1.2, 0., 1.) + .5 * shore, 0., 1.)), ramp(land, lit * .6), dry);
  if (clouds > 0.) {
    c *= 1. - .55 * other(vec2(9., -14.)).y; // their shadows
    float top = clamp(.72 + 1.1 * (other(vec2(0., 5.)).y - mine.y) + .10 * rough(at, 60., 4, .6, 80), .35, 1.1);
    c = mix(c, cloud * top, mine.y * .92);
  }
  return vec4(c, 0.);
}` },
  molten: { own: `uniform float plates_, cracks, heat, bent; uniform vec3 land[1];
`, high: `
uvec4 high(vec2 at) { return keep(7. * rough(at, 200., 6, .55, 41), 0., 0.); }`, ground: `
vec4 ground(vec2 at) {
  vec2 u = at + bent * vec2(field(at, vec2(90.), 61), field(at, vec2(90.), 62));
  vec2 plate = plates(u, int(plates_), 5); float edge = plate.x, wide = 16. / plates_;
  float hot = clamp(heat + .6 * field(at, vec2(820., 580.), 81), 0., 1.), lip = exp(-pow((edge / wide - .055) / .03, 2.));
  float rock = clamp(.30 + .55 * slope() + .16 * (plate.y - .5) + .16 * lip, 0., 1.5) * (1. - .7 * exp(-pow(edge / wide / .03, 2.)));
  float light = exp(-pow(max(edge, 0.) / wide / (.012 + .03 * hot), 1.5)) * (.25 + .9 * hot);
  light += .35 * exp(-pow(max(plates(u, int(cracks), 6).x, 0.) / .05, 1.4)) * exp(-pow(max(edge, 0.) / wide / .16, 1.3)) * hot + .30 * exp(-max(edge, 0.) / wide / .13) * hot;
  return vec4(land[0] * rock, light);
}` },
  ice: { own: `uniform float lines, lean, craters, size; uniform vec3 land[4], stain;
`, high: `
uvec4 high(vec2 at) { float plain = rough(at, size * 3.4, 6, .42, 91); return keep(9. * plain + 3.4 * rough(at, 116., 5, .5, 77) + pits(at, craters), plain, 0.); }`, ground: `
vec4 ground(vec2 at) {
  float line = 0., ridge = 0., bend = field(at, vec2(1024., 1100.), 100), swerve = field(at, vec2(700., 800.), 101), fade = field(at, vec2(680., 900.), 140);
  for (int i = 0; i < int(lines); i++) { // a dark line, and a ridge on each side of it
    ivec3 q = ivec3(i, 7, 200);
    float g = sqrt(-2. * log(max(chance(q), 1e-4))) * cos(TAU * chance(q + ivec3(0, 1, 0))), a = clamp(g * lean * (i % 3 == 0 ? 1.5 : 1.), -.95, .95);
    float width = 2.4 + 8. * pow(chance(q + ivec3(0, 2, 0)), 1.6), far = 460. + 460. * chance(q + ivec3(0, 3, 0)), strong = clamp(.85 + .4 * sin(float(i) * 2.4 + fade * 2.), 0., 1.) * (.6 + .4 * chance(q + ivec3(0, 4, 0)));
    vec2 d = from(at, vec2(chance(q + ivec3(0, 5, 0)) * ROUND, 20. + 2280. * chance(q + ivec3(0, 6, 0))));
    float across = -d.x * sin(a) + d.y * cos(a) + (26. + 30. * chance(q + ivec3(0, 8, 0))) * mix(bend, swerve, chance(q + ivec3(0, 9, 0))) * 1.6, along = d.x * cos(a) + d.y * sin(a);
    if (abs(across) > 50.) continue;
    float s = strong * exp(-pow(along / far, 6.)) * (1. - smoothstep(850., 1000., abs(d.x)));
    line = max(line, s * exp(-across * across / width / width)); ridge = max(ridge, s * exp(-pow((abs(across) - 1.9 * width) / (.7 * width), 2.)));
  }
  float lit = clamp(.50 + slope() * .9, 0., 1.6);
  return vec4(ramp(land, lit * .60 + .09 * other(vec2(0.)).x + .46 * ridge) * (1. - .95 * line) + stain * line, 0.);
}` },
  dunes: { own: `uniform float wave, wander; uniform vec3 land[4];
`, high: `
uvec4 high(vec2 at) {
  float a = wander * field(at, vec2(1024., 660.), 3) * .9, b = field(at, vec2(240., 175.), 4);
  float p = fract((at.y * .94 + at.x * wave * 3. / ROUND) / wave + a + .16 * b); // (3 whole crests are lost round the planet)
  p = p < .72 ? p / .72 * .5 : .5 + (p - .72) / .28 * .5;                       // a long slope up, a short one down
  return keep(wave * .17 * (.5 - .5 * cos(TAU * p)) + .42 * sin(TAU * (at.y / 9.5 + at.x * 108. / ROUND + 3.2 * a + 1.1 * b)), 0., 0.);
}`, ground: `
vec4 ground(vec2 at) {
  float lit = clamp(.42 + .85 * slope(), 0., 1.6) + .05 * rough(at, 420., 5, .6, 9) + .02 * noise(at * .5, 1024, 5);
  return vec4(ramp(land, lit * .62) * 1.5, 0.);
}` },
  light: { own: '', ground: `
vec4 ground(vec2 at) {
  float t = 0., wide = field(at, vec2(700., 420.), 1);
#if LOOK == 0 // rings: arcs of light, with spokes across them and knots in them
  float arcs = .55 * field(at, vec2(1024., 35.), 2) + .30 * field(at, vec2(512., 9.), 3), spokes = field(vec2(at.x + .35 * at.y, at.y), vec2(150., 900.), 4) + .5 * field(vec2(at.x + .35 * at.y, at.y), vec2(52., 700.), 5);
  t = (.40 + .26 * arcs) * clamp(.86 + .36 * spokes, .12, 1.7) + .35 * smoothstep(1.5, 3., field(at, vec2(110., 26.), 6) + .6 * arcs);
#elif LOOK == 1 // swirl: gas falling in, wound up as it goes
  vec2 u = vec2(at.x + 1.1 * at.y + 90. * wide, at.y), knot = vec2(at.x + .5 * at.y, at.y);
  float arms = field(u, vec2(410., 1500.), 3) + .6 * field(u, vec2(190., 900.), 4), threads = field(u, vec2(76., 700.), 5) + .6 * field(u, vec2(33., 500.), 6), clumps = rough(knot, 230., 5, .6, 7);
  t = (.32 + .18 * arms + .07 * threads) * clamp(1. + .38 * clumps, .2, 2.) + .30 * pow(clamp(arms * .6 + .25 * clumps, 0., 1.4), 2.) * (.75 + .25 * threads);
#elif LOOK == 2 // granules: the top of a star, boiling, and its spots
  vec2 u = at + 9. * vec2(field(at, vec2(60.), 7), field(at, vec2(60.), 8));
  t = (.40 + .30 * smoothstep(.0, .28, plates(u, 58, 5).x) + .08 * (plates(u, 58, 5).y - .5) + .10 * rough(at, 330., 4, .6, 9));
  for (int i = 0; i < 9; i++) {
    float big = 24. + 74. * pow(chance(ivec3(i, 3, 90)), 2.); vec2 d = from(at, vec2((float(i) + .8 * chance(ivec3(i, 1, 90))) * ROUND / 9., 330. + 1100. * chance(ivec3(i, 2, 90)))) * vec2(1., 1.25);
    float r = length(d) / big + .10 * field(at, vec2(50.), 12), a = atan(d.y, d.x), rays = .5 + .5 * sin(a * 38. + 3. * field(at, vec2(36.), 13));
    t *= mix(1., mix(.10, .55 + .25 * rays, smoothstep(.42, .55, r)), 1. - smoothstep(.95, 1.12, r)); t += .10 * exp(-pow((r - 1.5) / .5, 2.));
  }
#elif LOOK == 3 // mottle: warm and cool patches, as in the first light
  t = .40 + .21 * rough(at + 30. * vec2(field(at, vec2(300.), 7), field(at, vec2(300.), 8)), 210., 5, .52, 2);
#elif LOOK == 4 // fringes: waves from a few places, added up
  vec2 sum = vec2(0.); float all = 0.;
  for (int i = 0; i < 7; i++) {
    vec2 d = from(at, vec2((float(i) + .8 * chance(ivec3(i, 1, 90))) * ROUND / 7., 200. + 1500. * chance(ivec3(i, 2, 90)))); float r = length(d), a = exp(-r * r / 230000.) * (1. - smoothstep(850., 1000., abs(d.x)));
    sum += a * vec2(cos(r * TAU / 62.), sin(r * TAU / 62.)); all += a;
  }
  t = .13 + .50 * dot(sum, sum) / max(all * all, .25) * clamp(.62 + .34 * rough(at, 520., 4, .5, 20), .15, 1.2) + .09 * rough(at, 300., 4, .55, 2);
#elif LOOK == 5 // curtains: an aurora
  vec2 u = at + vec2(0., 70. * wide);
  for (int i = 0; i < 3; i++) {
    float n = rough(vec2(u.x, u.y * .8), 560. - 120. * float(i), 3, .42, 2 + 9 * i), rays = .62 + .38 * field(at + vec2(.5 * at.y, 0.), vec2(17., 400.), 40 + i);
    t += (n > 0. ? exp(-n * 3.4) : exp(n * 34.)) * rays * (.62 - .13 * float(i)) * clamp(.75 + .5 * field(at, vec2(500.), 50 + i), 0., 1.3);
  }
  t = .11 + 1.05 * t + .06 * rough(at, 260., 4, .55, 30);
#elif LOOK == 6 // weave: pulses that all run one way, and pulses that all run the other
  float left = field(vec2(at.x + at.y, 0.), vec2(170., 1.), 2) + .6 * field(vec2(at.x + at.y, 0.), vec2(47., 1.), 3), right = field(vec2(at.x - at.y, 0.), vec2(170., 1.), 4) + .6 * field(vec2(at.x - at.y, 0.), vec2(47., 1.), 5);
  t = .16 + .34 * pow(clamp(left * .5 + .35, 0., 1.3), 2.) + .34 * pow(clamp(right * .5 + .35, 0., 1.3), 2.) + .05 * rough(at, 300., 4, .55, 6);
#elif LOOK == 7 // filaments: a cloud of glowing gas
  vec2 u = at + 70. * vec2(rough(at, 420., 3, .5, 7), rough(at, 420., 3, .5, 17));
  t = .10 + .24 * exp(-7. * abs(rough(u, 420., 5, .5, 2))) + .34 * exp(-9. * abs(rough(u, 260., 5, .5, 22))) + .14 * clamp(rough(u, 520., 4, .5, 32) + .4, 0., 2.);
#else // crust: of a neutron star, in cells, with the hot spots where its magnetic poles are
  vec2 u = at + 14. * vec2(field(at, vec2(120.), 7), field(at, vec2(120.), 8)), cell = plates(u, 22, 5);
  t = .20 + .10 * rough(at, 300., 5, .6, 2) + .10 * (cell.y - .5) + .30 * exp(-cell.x / .035) + .10 * exp(-cell.x / .16);
  for (int i = 0; i < 6; i++) {
    float r = length(from(u, vec2((float(i) + .7 * chance(ivec3(i, 1, 90))) * ROUND / 6., 330. + 1000. * chance(ivec3(i, 2, 90)))) / (40. + 60. * chance(ivec3(i, 4, 90))));
    t += .75 * exp(-r * r * 1.6) + .22 * exp(-r * .8);
  }
#endif
  return vec4(vec3(pow(clamp(t, 0., 1.2), 1.4) * .784), 0.);
}` },
};

// ---- the planet, from where you are ---------------------------------------------------------------
// Every length is in CSS pixels. Seen from above its pole, a ring of ground at a distance s
// from the limb is a circle about the pole, so the ground turns by sliding along its strip.
const VIEW = `#version 300 es
precision highp float;
uniform vec2 size;       // of the canvas, in its pixels
uniform float dpr, R, horizon, turn, up; // up: 0 to 1 as it first appears
uniform bool lit_;       // made of light
uniform sampler2D strip;
uniform vec3 air, accent;
uniform vec4 pane[2];    // what is under glass: x, y, width, height
out vec4 colour;
const vec3 SPACE = vec3(5., 6., 10.) / 255.;
const float NEAR = 4600.; // how far off the ground is, for how it narrows towards the limb
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
  float W = size.x / dpr, glass = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 h = pane[i].zw * .5, d = abs(p - pane[i].xy - h) - h + 16.; // corners rounded as shared/layout.css has them
    glass = max(glass, clamp(.5 - (length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 16.) * dpr, 0., 1.));
  }
  vec2 q = vec2(p.x - W * .5, p.y - horizon - R);
  float r = length(q), s = acos(min(r / R, .999995)) * NEAR, soft = mix(1., 9., glass), blur = glass * 3.3;
  float lit = exp(-pow((p.x / W - .68) / .42, 2.));             // the light comes over the horizon, right of the middle
  vec2 at = vec2((atan(q.x, -q.y) * NEAR + turn) / ${ROUND}., s / ${DEEP}.);
  vec4 tx = texture(strip, at, blur);
  vec3 v = lit_ ? mix(accent, vec3(1.), .18) * tx.r * (2.6 * exp(-s / 340.) + .55) * (.40 + .75 * lit) + SPACE
    : tx.rgb * (.34 + 1.30 * exp(-s / 420.) * (.35 + .65 * lit)) + accent * tx.a * (.55 + .75 * exp(-s / 620.));
  float in_ = max(R - r, 0.), out_ = max(r - R, 0.), glow = .16 + .84 * exp(-pow((p.x / W - .68) / .50, 2.));
  v += air * (.55 * exp(-in_ / (1.2 + soft)) + .20 * exp(-in_ / 12.)) * (.25 + .75 * lit);
  vec3 sky = SPACE + (mix(air, vec3(1.), .55) * .80 * exp(-out_ / (.8 + soft)) + air * (.42 * exp(-out_ / 11.) + .20 * exp(-out_ / 38.) + .05 * exp(-out_ / 100.)))
    * glow * smoothstep(300., 200., out_);
  v = mix(sky, v, smoothstep(-soft * .5, soft * .5, (R - r) * (glass > 0. ? 1. : dpr)));
  colour = vec4(mix(SPACE, v, up) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
const FLAT = '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }';

const frame = () => new Promise((done) => requestAnimationFrame(done));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** A program, compiled without holding up the page where the browser can; and its uniforms' places. */
async function build(gl, source) {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, FLAT], [gl.FRAGMENT_SHADER, source]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  const later = gl.getExtension('KHR_parallel_shader_compile');
  while (later && !gl.isContextLost() && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) await frame();
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const why = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(program);
    throw new Error(`the planet’s shader: ${why}`);
  }
  const places = {};
  return { program, at: (name) => (places[name] ??= gl.getUniformLocation(program, name)) };
}

export function planet(canvas, gl, numbers, accent, width = 3072) {
  let view = null;
  const height = width / 2, pieces = Math.ceil(height / 48);

  /** One picture of the whole strip, drawn a piece a frame so the page's own drawing never waits for it. */
  async function drawn(format, source, heights) {
    const { program, at } = await build(gl, COMMON.replace('\n', `\n#define LOOK ${LOOKS.indexOf(numbers.look)}\n`) + source);
    const picture = gl.createTexture(), into = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texStorage2D(gl.TEXTURE_2D, format === gl.RGBA8 ? Math.floor(Math.log2(width)) + 1 : 1, format, width, height);
    if (format !== gl.RGBA8) for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    gl.bindTexture(gl.TEXTURE_2D, heights ?? null);
    gl.useProgram(program);
    gl.uniform2f(at('texel'), ROUND / width, DEEP / height);
    gl.uniform1i(at('seed'), numbers.seed); gl.uniform1i(at('heights'), 0);
    for (const [name, value] of Object.entries(numbers)) {
      if (typeof value === 'number' && name !== 'seed') gl.uniform1f(at(name === 'plates' ? 'plates_' : name), value);
      else if (typeof value === 'string' && value[0] === '#' && name !== 'air') gl.uniform3fv(at(name), value.split(' ').flatMap(rgb));
    }
    gl.viewport(0, 0, width, height);
    gl.enable(gl.SCISSOR_TEST);
    for (let i = 0; i < pieces; i++) {
      if (i) await frame();
      if (gl.isContextLost()) throw new Error('the context was lost');
      gl.scissor(0, 48 * i, width, 48);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(into); gl.deleteProgram(program);
    return picture;
  }
  async function strip() {
    const { own, high, ground } = GROUNDS[numbers.kind];
    const heights = high && await drawn(gl.RG32UI, `${HIGH}${own}${high}
void main() { heights = high(gl_FragCoord.xy * texel); }`);
    const picture = await drawn(gl.RGBA8, `${LIT}${own}${ground}
void main() { colour = clamp(ground(gl_FragCoord.xy * texel), 0., 1.); }`, heights);
    if (heights) gl.deleteTexture(heights);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    const fine = gl.getExtension('EXT_texture_filter_anisotropic');
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }

  return {
    async load() {
      await strip();
      const { program, at } = await build(gl, VIEW);
      gl.useProgram(program);
      gl.uniform1i(at('strip'), 0); gl.uniform1i(at('lit_'), numbers.kind === 'light' ? 1 : 0);
      gl.uniform3fv(at('accent'), rgb(accent)); gl.uniform3fv(at('air'), rgb(numbers.air === 'accent' ? accent : numbers.air));
      view = at;
    },
    draw({ horizon, R, turn, up, panes, scale }) {
      const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
      if (!w || !h || !view) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(5 / 255, 6 / 255, 10 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const top = Math.max(0, Math.floor((horizon - 300) * scale)); // above this is only space
      if (top >= h) return;
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h - top);
      gl.uniform2f(view('size'), w, h); gl.uniform1f(view('dpr'), scale); gl.uniform1f(view('R'), R); gl.uniform1f(view('horizon'), horizon);
      gl.uniform1f(view('turn'), turn); gl.uniform1f(view('up'), up); gl.uniform4fv(view('pane[0]'), panes.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
