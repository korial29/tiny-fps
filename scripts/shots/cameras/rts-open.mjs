// The tactics' open maps on Highline (src/shared/gen/open/, the user, 2026-12-22, `--seed <n>`): 136 to
// 152 m wide (x), 214 to 228 m long, red's flag at high z, the ground at y 12, point B at the middle
// (about 73, 111). Never moved to flatter a result; add a camera under a new name instead. A ref
// from before draws Highline's own map.
const free = (eye, at, fov = 50) => ({ eye, at, fov });

export default {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: { map: 'highline', open: 1, rts: true, owners: [0, -1, 1] },
  cams: {
    // The whole map from high over its west side, its length across the picture.
    'open-above': free([-48, 175, 111], [66, 0, 111], 62),
    // The tactics view's own height (45 m up) and tilt over the middle, then over red's end.
    'open-tactics': free([73, 57, 150], [73, 12, 113], 60),
    'open-base': free([73, 57, 226], [73, 12, 184], 60),
    // A player's eye in the middle plaza: on the ground, and on the raised one (the crown plan, seed 12).
    'open-plaza': free([62, 13.7, 126], [80, 13, 90], 75),
    'open-plaza-high': free([58, 16.7, 124], [84, 15.6, 92], 75),
    // A player's eye before a ramp or a bridge, by plan: boulevards (seed 8), crown (12), diagonal (6), canals (1).
    'ramp-boulevards': free([120, 13.7, 199], [128, 14.8, 165], 75),
    'ramp-crown': free([57, 13.7, 156], [64, 15, 120], 75),
    'ramp-diagonal': free([127, 13.7, 189], [122, 14.8, 150], 75),
    'bridge-canals': free([22, 13.7, 166], [24, 12.6, 125], 75),
  },
  defaults: ['open-above', 'open-tactics'],
};
