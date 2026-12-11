// Seraphfall's fixed cameras (red's half at z 100 to 200, blue's mirrored across z = 100, y up;
// docs/SERAPH.md): never moved to flatter a result; add a camera under a new name instead. Eyes
// stand 1.7 m over the floor, as a runner's.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'seraphfall' },
  cams: {
    // On red's shoulder (y 12) at the rib arcade's start, looking along the first rib (x 35.5 to
    // 37.5, its blade past z 118) to the second rib and the sternum beyond the void.
    arcade: free([39, 13.7, 127], [38, 13, 108]),
    // On red's sternum's edge (y 12, z 103) at the arcade's far end, looking back across the void
    // past the second rib (x 42.5 to 44.5, z 104 to 110.5) to the first rib's blade toward it.
    sternum: free([40.5, 13.7, 102], [37, 15, 117]),
  },
  defaults: ['arcade', 'sternum'],
};
