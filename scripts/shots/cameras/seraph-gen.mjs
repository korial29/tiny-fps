// The generated Seraphfall's fixed cameras (src/shared/gen/seraph/, `--seed <n>`): the hand-made
// map's frame (x 0..80, the centre line z = 100, red's perch z 176..192 at y 16, Hell's crust at
// y -14, the river of lava z 85..115), its camps and ruins kept; the three lanes between a camp and
// the centre line (high over feathers to y 22, middle to the sternum at y 12, low down a stair to
// the chains at y -6 and the guard at y -4) and the floors on the line are drawn. A nave seed (1 in
// 3) lays a broad floor at y 12 across the line with a gallery at y 18 along it. Never moved to
// flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'seraphfall', seed: 1 },
  cams: {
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
  },
  defaults: ['wide', 'along', 'camp_red', 'centre', 'chains'],
};
