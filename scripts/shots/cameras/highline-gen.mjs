// The generated Highline's fixed cameras (src/shared/gen/highline/, `--seed <n>`): a map 70 to 90 m
// wide and 150 to 210 m long, its centre line between z 75 and 105, blue's tower always at z 0 to
// 26 over the middle column (x 22 to 52), its deck at 24 m. Never moved to flatter a result; add a
// camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'highline', seed: 1 },
  cams: {
    // The whole map from high over the west edge, looking across its middle.
    wide: free([-55, 95, 90], [45, 10, 90], 80),
    // From high behind blue's tower, down the length of the map.
    along: free([40, 70, -45], [40, 12, 80], 70),
    // Blue's camp: from the back of its deck, looking down the map at eye height.
    camp_blue: free([40, 25.7, 3], [40, 21, 50], 75),
    // The middle third from over red's side, low enough to read the roofs' terraces and decks
    // (2026-12-18).
    middle: free([8, 36, 135], [45, 17, 95], 70),
    // Close over red's first rows by the plaza, as from a high perch: the terraces' shapes (2026-12-18).
    perch: free([30, 31, 108], [48, 17, 128], 70),
    // Seed 1's blue base and its faction's emblem (client/highline/crest.ts, 2026-12-23): the banner on
    // the tower's slab (x 14 to 20, z 26.3) from 11 and 20 m, the statue behind from the flag (17, 24, 16),
    // and the base whole.
    crest_banner: free([20, 25, 37], [17, 21, 26.3], 60),
    crest_banner_far: free([21, 25.5, 46], [17, 21, 26.3], 60),
    crest_statue: free([17, 25.7, 16], [17, 28, -55], 75),
    crest_base: free([50, 42, 72], [15, 20, 8], 70),
  },
  defaults: ['wide', 'along', 'camp_blue'],
};
