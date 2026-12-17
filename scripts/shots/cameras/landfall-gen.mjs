// The generated Landfall's fixed cameras (src/shared/gen/beach/, `--seed <n>`): the hand-made
// map's frame (the sea at x 0, the waterline at x 30, the first palms at x 90, z 0..250, the
// centre line z = 125), its camps, headlands, forest and spires kept; the sand between the camps
// (z 127..199 on red's side), its boulders, debris, palms and the lagoon's islets are drawn. Blue's
// flag is at (60, 1.3, 39), its camp's sand level at y 1.25. Never moved to flatter a result; add a
// camera under a new name instead. A forest seed (1 in 3) moves the play inland: a plaza round a
// pyramid in ruins at x 118..148 on the centre line, clearings and paths on red's side.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'landfall', seed: 1, park: true },
  cams: {
    // The whole beach from high over the lagoon, looking inland across the field.
    wide: free([-40, 45, 125], [62, 2, 125], 80),
    // From high behind blue's camp, down the length of the beach: both fields and the centre line.
    along: free([55, 60, -40], [60, 0, 140], 70),
    // Blue's camp: in front of its flag at eye height, looking down its field to the centre line.
    camp_blue: free([60, 2.95, 46], [60, 2, 125], 75),
    // A forest seed's plaza (gen/beach/forest/): from its west side, red's half, at eye height
    // over the forest floor (about 4.5 m there), looking at the pyramid on the centre line. On a
    // beach seed, the forest's mass.
    clearing: free([121, 6.3, 141], [139, 7, 125], 75),
  },
  defaults: ['wide', 'along', 'camp_blue', 'clearing'],
};
