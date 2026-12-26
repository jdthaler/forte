// timbre.js — the Clavecin électrique's bell as a shape: a hemispherical shell of even wall, open at
// the lip, with a hole at the crown for its wire (Delaborde 1761, pl. II fig. 5, draws bowls). Shared by
// tools/clavecin-timbre.mjs, which solves it by the Carillon's FEM, and the tests. Units of D, the
// bell's outer diameter at the lip.

export const T_D = 0.02;   // the wall, a fiftieth of the diameter (2.1 mm on the 10.7 cm c² bell)
export const HOLE = 0.03;  // the crown's hole, for the brass wire or silk cord it hangs by
export const NU = 0.33;    // bell bronze's Poisson's ratio (as the Carillon's)
export const R_MAX = 24;   // modes tabulated up to this × the fundamental
export const R_CONTACT = 40; // and up to this for the clapper's contact, which feels modes too high to be heard
// heights above the lip, as fractions of the bell's height, where the clapper may strike
export const STRIKE_GRID = [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5];

// The wall's mid-surface walked from the crown's hole (u = 0) to the lip (u = 1), for
// carillon/src/bell-fem.js meshWall: a quarter circle of radius ½ − t/2 about the lip's centre.
export function timbreGeom(t = T_D, hole = HOLE) {
  const R = 0.5 - t / 2, phi0 = Math.asin(hole / R), at = (u) => phi0 + u * (Math.PI / 2 - phi0);
  return {
    mid: (u) => [R * Math.sin(at(u)), R * Math.cos(at(u))],
    tan: (u) => [Math.cos(at(u)), -Math.sin(at(u))],
    t: () => t,
    sGrid: (ns) => Array.from({ length: ns + 1 }, (_, i) => i / ns),
  };
}
