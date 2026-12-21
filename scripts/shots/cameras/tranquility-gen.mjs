// The generated Tranquility's fixed cameras (src/shared/gen/moon/, `--seed <n>`): the hand-made
// map's frame (x 0..160, z 0..280, the crater floor at y 0, the rille on z = 140), its bases and
// domes kept; the field between each base and the rille (z 150..205 on red's side) and the rille's
// crossings are drawn. Blue's dome door is at (80, 65.3). Never moved to flatter a result; add a
// camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'tranquility', seed: 1, park: true },
  cams: {
    // The whole crater from a high point over the west rim, looking along the field (Tranquility's own wide).
    wide: free([-30, 60, 140], [80, 4, 140], 80),
    // From high behind blue's base, down the length of the map: both fields and the rille between.
    along: free([80, 75, -45], [80, 0, 150], 70),
    // Blue's camp: in front of its dome's door at eye height, looking down its field to the rille.
    camp_blue: free([80, 1.7, 67], [80, 1, 140], 75),
    // Red's field from 30 m over its dome, looking down it to the rille: the rock shelves
    // (gen/moon/shelves.ts) and what stands round them (2026-12-18).
    field: free([80, 30, 228], [80, 0, 168], 90),
    // At eye height on the trunk out of red's dome (kept clear on every seed), looking down the
    // field to the rille: the shelves' tiers as a runner on his way out sees them.
    mid: free([80, 1.7, 196], [80, 2.5, 150], 90),
    // Rock shelves of two seeds (gen/moon/shelves.ts, 2026-12-18), at eye height about 8 m off
    // their side: seed 1's three tiers (x 131-147, z 162-170, run-up from the east) and seed
    // 142543's (x 142-149, z 197-213, run-up from the rille's side). On another seed they look at
    // whatever stands there. Then from the east edge of seed 1's top tier (5.6 m) over it back to red's camp.
    shelf: free([140, 1.7, 154], [139, 2.5, 166], 75),
    shelf_b: free([134, 1.7, 203], [146, 3, 205], 75),
    perch: free([137.3, 7.3, 164], [80, 2, 236], 75),
    // Seed 1's jump ramps over the cracks (gen/moon/kickers.ts, 2026-12-21), red's field: at eye
    // height 13 m short of the one at (130, 178), running up to it toward the rille; that one and
    // its neighbour at (142, 178) from 13 m up behind them; and the pair facing each other over the
    // crack at (10, 187), from the side.
    ramp_run: free([130, 1.7, 191], [130, 0.8, 172], 75),
    ramps: free([134, 13, 202], [136, 0, 176], 75),
    ramp_pair: free([22, 6, 202], [10, 0, 186], 75),
  },
  defaults: ['wide', 'along', 'camp_blue'],
};
