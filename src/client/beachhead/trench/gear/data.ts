// The rounds' equipment's colours and tuned numbers (gear/, the user, 2026-12-22: "military equipment
// (scenery)"; modern, not WWII). Colours are linear RGB; matt, none glows: the game's own packs, racks and
// guns do (render/props.ts, assault/gun/), and nobody takes or mans any of this.

export const PAINTS = {
  olive: [0.17, 0.19, 0.095],
  drab: [0.105, 0.115, 0.06],
  sand: [0.4, 0.32, 0.2],
  steel: [0.2, 0.21, 0.21],
  dark: [0.045, 0.047, 0.045],
  rubber: [0.035, 0.034, 0.033],
  brass: [0.45, 0.31, 0.1],
  band: [0.5, 0.36, 0.05],
  canvas: [0.33, 0.29, 0.18],
  tarp: [0.17, 0.2, 0.1],
  linen: [0.55, 0.52, 0.45],
  blanket: [0.27, 0.12, 0.07],
  pale: [0.5, 0.5, 0.46],
  cable: [0.03, 0.03, 0.03],
  rope: [0.42, 0.36, 0.25],
};
/** A crate's wood on TEX.WOOD, and its battens'. */
export const CRATE = { light: 0.75, batten: 0.6, thick: 0.022 };

/**
 * The howitzer: the barrel's elevation (radians), its trunnions over the floor, how far the breech is behind
 * them and the muzzle ahead, its radius there; the wheels' radius and half width, how far they are to a side.
 */
export const GUN = {
  up: 0.7,
  trunnion: 1.2,
  back: 0.72,
  ahead: 3.5,
  r: [0.1, 0.062],
  wheel: { r: 0.48, half: 0.15, x: -0.22, z: 0.91 },
};
/**
 * The camouflage net over the gun: the ground it covers (x0, z0, x1, z1), `high` m over the floor at its middle,
 * its poles' tops at the edges, a scrap in each `cell` m but `open` of them, `scrap` m across; its greens and browns.
 */
export const NET = {
  over: [134.1, 97.3, 140.7, 106.9],
  high: 3.35,
  edge: 2.55,
  cell: 0.46,
  open: 0.24,
  scrap: [0.3, 0.52],
  tones: [
    [0.17, 0.22, 0.08],
    [0.2, 0.22, 0.09],
    [0.27, 0.22, 0.12],
    [0.11, 0.14, 0.055],
  ],
};
/** The aid post's awning: the ground it covers, its height at the back and at the front, its sag. */
export const AWNING = { over: [146.2, 91.9, 151.9, 95.6], back: 2.35, front: 2.75, sag: 0.22 };
/** The radio's mast over the floor. */
export const MAST = { high: 6.8, r: [0.05, 0.025], guys: 2.6 };
