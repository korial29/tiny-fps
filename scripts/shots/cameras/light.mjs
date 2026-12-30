// The pixel mode's light (render/pixel/bands.ts, the soft one of 2026-12-29), one target a map: `wide` out in it,
// `corner` a room or a lamp-lit corner, `man` a marine at 3 m with his face, from his front:
// `npm run shots -- --target light-<map> --pixel --dpr 2`. `_turn` turns a camera slowly, for a
// strip of frames (`--frames 12`). `shafts` and `shafts_across` of a map are where the sun's light shows in the air (src/client/shafts/,
// Details' High, 2026-12-30): toward the sun, and across its beams with it off the screen. Never move a camera: add one
// under a new name.
const free = (eye, at, fov = 70) => ({ eye, at, fov });
/** Turning (degrees a second) and walking aside (metres a second) slowly: the art pixels cross every edge. */
const turning = cam => ({ ...cam, drift: [0.4, 0, 0.15, 4] });

const scene = (map, man, cams, more = {}) => ({
  kind: 'map',
  page: { map, squad: [[...man, 0, 200]], ...more },
  cams: {
    ...cams,
    ...Object.fromEntries(Object.entries(cams).map(([k, c]) => [`${k}_turn`, turning(c)])),
  },
  defaults: Object.keys(cams),
});

export const lightHighline = scene('highline', [16, 27, 217], {
  wide: free([32, 30, 236], [32, 25.5, 205]),
  corner: free([33.5, 22, 203.5], [29.5, 22.6, 211.4]),
  man: free([14.8, 27.7, 219.8], [15.95, 27.3, 217], 26),
});
export const lightTranquility = scene(
  'tranquility',
  [70, 2, 265],
  {
    wide: free([68.6, 1.7, 275], [68.8, 0.8, 262]),
    corner: free([80, 1.7, 217.5], [74, 2.6, 227], 60),
    // The station's command room, the sun through its round window: toward it, and from the foot of the stair.
    shafts: free([106, 602, 131], [120, 604, 142]),
    shafts_across: free([112, 602, 148], [114, 603, 130]),
    // Red's base, the sun through its windows (moonbase/sunbeams.ts): across the hall from its floor and from the mezzanine, and the
    // first module from its door.
    beams_hall: free([80, 1.7, 226.5], [97, 3, 239], 85),
    beams_across: free([87, 1.7, 248.5], [90, 2.6, 240], 85),
    beams_deck: free([82, 5.2, 252.5], [97, 3.6, 236], 85),
    beams_module: free([112.2, 1.7, 228.8], [124, 1.6, 224.5], 85),
    man: free([68.6, 1.7, 268], [69.95, 1.3, 265], 26),
  },
  { park: true },
);
export const lightLandfall = scene('landfall', [60, 6, 200], {
  wide: free([60, 6, 236], [58, 1.5, 205]),
  corner: free([152.3, 7.4, 125], [160, 2.2, 125]),
  man: free([59.5, 3, 203], [59.95, 2.5, 200], 26),
  // On the forest's path: out toward the lagoon and the sun, then in, the sun behind.
  shafts: free([112, 4.9, 187.5], [90, 10, 196]),
  shafts_across: free([100, 4.42, 187.5], [122, 6, 187.5]),
});
export const lightSeraphfall = scene('seraphfall', [40, 18, 180], {
  wide: free([42, 17.7, 176.5], [42, 21.5, 193]),
  corner: free([39, 13.7, 127], [38, 13, 108]),
  man: free([39.5, 17.7, 183], [39.95, 17.3, 180], 26),
  // On Hell's crust under the wing, and on the sternum: the sun is overhead, never on the screen.
  shafts: free([72, -12.3, 190], [50, -4, 170]),
  shafts_across: free([40.5, 13.7, 102], [47, 14, 125]),
  // Beside a wing's great shadow, and under the skull down the body.
  shafts_wing: free([20, -12.3, 170], [45, 0, 190]),
  shafts_skull: free([40, -12.3, 215], [40, 2, 185]),
});
export const lightCaves = scene(
  'caves',
  [15.6, 21, 28.4],
  {
    wide: free([-6.4, 36.6, 46.6], [10, 36.6, 53], 75),
    corner: free([4.6, 10.6, -46.2], [20, 12.4, -41], 85),
    // In the gorge between the canyon and the clearing: down it, and back at its arch of rock.
    shafts: free([22, 36.6, 53], [50, 41, 54], 85),
    shafts_across: free([68, 36.6, 54], [48, 42, 54], 85),
    // Out of the arch into the clearing.
    shafts_glade: free([54.6, 36.6, 55.4], [78, 38, 52], 85),
    // The two wells of daylight: the pit's hole from where he wakes, the great shaft's as he comes in at its foot (a man past the beam).
    well_pit: free([-24.6, 1.6, 51], [-16, 3.8, 43], 85),
    well_shaft: free([-3, 21.9, 34.4], [11, 26.5, 29.5], 85),
    man: free([14.4, 21.7, 31.2], [15.55, 21.3, 28.4], 26),
  },
  { mode: 'survival' },
);
/** A generated Seraphfall (seed 1): under its platforms by the chains, and in its nave. */
export const lightSeraphGen = scene(
  'seraphfall',
  [40, 13, 100],
  {
    shafts: free([12, -3, 150], [42, -6, 105], 75),
    nave: free([40, 13.7, 112], [40, 12.5, 92], 75),
  },
  { seed: 1 },
);
/** A generated Tranquility (seed 1), whose sun stands in the west: red's hall, a foe among the beams, and its second module. */
export const lightMoonGen = scene(
  'tranquility',
  [66.5, 0, 247.5],
  {
    beams_west: free([73, 1.7, 251], [64, 2.4, 244.5], 85),
    beams_lab: free([108.6, 1.7, 203], [97, 1.6, 198.5], 85),
  },
  { seed: 1, park: true },
);
/** Landfall's path as `shafts` sees it, a foe 10 m ahead in the beams: he must read as well as without them. */
export const lightFoe = scene('landfall', [101.7, 6, 188.4], {
  shafts: free([112, 4.9, 187.5], [90, 10, 196]),
  far: free([122, 5.5, 187.5], [90, 8, 191.5]),
});
