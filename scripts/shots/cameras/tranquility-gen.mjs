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
  },
  defaults: ['wide', 'along', 'camp_blue'],
};
