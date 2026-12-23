// The generated Seraphfall's fixed cameras (src/shared/gen/seraph/, `--seed <n>`): the hand-made
// map's frame (x 0..80, the centre line z = 100, red's perch z 176..192 at y 16, Hell's crust at
// y -14, the river of lava z 85..115), its camps and ruins kept; the three lanes between a camp and
// the centre line (high over feathers to y 22, middle to the sternum at y 12, low down a stair to
// the chains at y -6 and the guard at y -4) and the floors on the line are drawn. A nave seed (1 in
// 3) lays a broad floor at y 12 across the line with a gallery at y 18 along it. Never moved to
// flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

// Who holds each camp (client/seraph/crest/, 2026-12-23), the hand-made map's cameras of the same
// names: the camp's front edge, and the lanes over the void toward red's camp.
const crests = {
  crest_ribs: free([40, 17.7, 177], [43, 19.5, 192]),
  crest_halo: free([55, 17.7, 177], [48, 19.5, 192]),
  crest_lane: free([48, 24, 150], [43, 20, 192], 60),
  crest_ribs_blue: free([40, 17.7, 23], [43, 19.5, 8]),
};

export default {
  kind: 'map',
  page: { map: 'seraphfall', seed: 1 },
  cams: {
    ...crests,
    // The whole map from beyond the tail, high, looking along the centre line: both camps and the lanes.
    wide: free([-45, 55, 100], [45, 4, 100], 80),
    // From high behind blue's camp, down the length of the map toward red's.
    along: free([40, 50, -35], [40, 4, 120], 70),
    // Red's perch's front edge at eye height, looking down the lanes to the centre line.
    camp_red: free([40, 17.7, 180], [40, 12, 120]),
    // Over the centre line from the head's side, at the sternum's height: the floors there.
    centre: free([78, 16, 125], [40, 10, 100]),
    // On the nave's floor at the line, eye height over y 12, looking at blue's side: its cover and
    // gallery. Nave seeds only (asked by name, --cams): on a spine seed it stands in the void.
    nave: free([40, 13.7, 112], [40, 12.5, 92]),
    // Under the wing, on the low lane's height, looking along the chains toward the guard.
    chains: free([12, -3, 150], [42, -6, 105]),
    // Halfway from red's camp to the line, from high over the low edge: the lanes and their
    // terraces (gen/seraph/terraces.ts, 2026-12-18) at their heights.
    midway: free([6, 32, 152], [42, 14, 128]),
    // Seed 1's high lane: standing on its feather at z 149 (y 20), eye height, 8 m from the
    // terrace beside it (a shelf at y 21.3, a pillar at y 23.5, x 19..26.5). Seed 1 only.
    terrace: free([29.25, 21.7, 149], [23, 21.5, 143.3]),
    // Seed 1: on that pillar's top (y 23.5), eye height, looking over the lanes to the line.
    pillar: free([20.9, 25.2, 143.5], [45, 18, 115]),
  },
  defaults: ['wide', 'along', 'camp_red', 'centre', 'chains'],
};
