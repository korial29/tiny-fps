// The tactics view's cut-away (render/cut/, 2026-12-20): fighters standing where Landfall's palms
// and canopy and Seraphfall's chains and floors hide them, seen as the tactics camera sees them
// (demo/rts/data.ts: 50° of field, pitched 40° to 60° down, 15 to 70 m over the fights), from red's
// side (yaw 0 faces -z). Each camera's `-cut` twin cuts the scenery open 4.5 m round each fighter
// (demo/rts/data.ts CUTAWAY); a ref from before the cut-away draws it whole: the before. Never
// moved to flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 50) => ({ eye, at, fov });
/** An eye `h` metres over `at`, pitched `deg` down, from red's side (+z). */
const over = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] + h / Math.tan((deg * Math.PI) / 180)], at);
const CUT = 4.5;

/** The tactics view's three zooms over `at`, each whole and cut. */
const zooms = at => {
  const cams = {
    near: over(at, 15, 40),
    mid: over(at, 30, 50),
    high: over(at, 60, 60),
  };
  return Object.fromEntries(
    Object.entries(cams).flatMap(([k, c]) => [
      [k, c],
      [`${k}-cut`, { ...c, cut: CUT }],
    ]),
  );
};

/** Fighters [x, y over its floor, z, team, yaw in degrees]. */
const RED = 0;
const BLUE = 1;

// Landfall: red's fire team on the forest path's second leg (FOREST.path, x 117 to 122, z 160 to
// 190, under the crowns), blue's coming along the third leg (x 117 to 150, z 160 to 165).
export const rtsLandfall = {
  kind: 'map',
  page: {
    map: 'landfall',
    squad: [
      [119, 20, 180, RED, 180],
      [120.8, 20, 177.5, RED, 160],
      [118.6, 20, 174, RED, 200],
      [120.2, 20, 171, RED, 150],
      [128, 20, 162.5, BLUE, 90],
      [131.5, 20, 161.5, BLUE, 80],
      [134.5, 20, 163.2, BLUE, 100],
    ],
  },
  cams: zooms([124, 4, 168]),
  defaults: ['near', 'near-cut', 'mid', 'mid-cut', 'high', 'high-cut'],
};

// A forest seed of the generated Landfall (seed 3, gen/beach/forest/): red's fighters on the link
// from the first clearing to the deeper one (x 129 to 140.5, z 165.5 to 175.5), blue's coming up
// the link from the plaza's side (x 137 to 147, z 151 to 164), both under the crowns.
export const rtsLandfallGen = {
  kind: 'map',
  page: {
    map: 'landfall',
    seed: 3,
    squad: [
      [132, 20, 170, RED, 160],
      [135, 20, 172, RED, 180],
      [138, 20, 169, RED, 200],
      [134, 20, 174.5, RED, 170],
      [140, 20, 156, BLUE, 10],
      [143, 20, 158, BLUE, 350],
      [142, 20, 153, BLUE, 0],
    ],
  },
  cams: zooms([137, 4, 164]),
  defaults: ['near', 'near-cut', 'mid', 'mid-cut', 'high', 'high-cut'],
};

// Seraphfall: red's fighters on the chains' anchor and the stair's landing under red's wing (x 26
// to 30, y -6 and 4, seraph/chains.ts), blue's on the facing deck (x 36 to 44, y -6.25), the wing's
// floors and the chain to Heaven over them.
export const rtsSeraph = {
  kind: 'map',
  page: {
    map: 'seraphfall',
    squad: [
      [28, -5, 140, RED, 180],
      [27, -5, 143, RED, 170],
      [29, -5, 137, RED, 190],
      [28, 5, 160, RED, 180],
      [38, -5, 150, BLUE, 0],
      [41, -5, 153, BLUE, 350],
      [39.5, -5, 157, BLUE, 10],
    ],
  },
  cams: zooms([33, -6, 147]),
  defaults: ['near', 'near-cut', 'mid', 'mid-cut', 'high', 'high-cut'],
};

// Seed 1 of the generated Seraphfall (gen/seraph/): its low lane down the stair at x 51 to 55
// under red's wing, red's fighters on its anchor (x 48 to 58, z 137 to 146.5, y -6) and the stair,
// blue's on the next stone (z 124 to 132.5).
export const rtsSeraphGen = {
  kind: 'map',
  page: {
    map: 'seraphfall',
    seed: 1,
    squad: [
      [52, -5, 141, RED, 180],
      [55, -5, 143.5, RED, 170],
      [50, -5, 139, RED, 190],
      [53, 3, 156, RED, 180],
      [52, -5, 129, BLUE, 0],
      [54.5, -5, 126.5, BLUE, 350],
    ],
  },
  cams: zooms([53, -6, 138]),
  defaults: ['near', 'near-cut', 'mid', 'mid-cut', 'high', 'high-cut'],
};
