// The generated Landfall's fixed cameras (src/shared/gen/beach/, `--seed <n>`): the hand-made
// map's frame (the sea at x 0, the waterline at x 30, the first palms at x 90, z 0..250, the
// centre line z = 125), its camps, headlands, forest and spires kept; the sand between the camps
// (z 127..199 on red's side), its boulders, debris, palms and the lagoon's islets are drawn. Blue's
// flag is at (60, 1.3, 39), its camp's sand level at y 1.25. Never moved to flatter a result; add a
// camera under a new name instead. A forest seed (1 in 3) moves the play inland: a plaza round a
// pyramid in ruins at x 118..148 on the centre line, clearings and paths on red's side. Since
// 2026-12-18 (two seeds in three inland) a forest seed's flags and spawns stand in a home clearing
// of each half, about x 100..125, z 180..210 on red's (seed 3: red's flag at 114, 3.26, 191, blue's
// at z 59), and terraces of three tiers stand in its clearings and plaza. The new cameras below are
// set on seed 3 (`--seed 3`); seed 1 is a beach seed since then.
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
    // High over the strand, west of the centre line, down onto the forest: both homes' flags (a
    // forest seed's, z 59 and 191 on seed 3), the plaza and the clearings between.
    flags: free([55, 95, 125], [116, 0, 125], 80),
    // In red's home clearing at eye height (1.7 m over its level floor, 3.26 m on seed 3), behind
    // its spawns, looking past the flag down the link to the first clearing.
    home: free([114, 4.96, 200], [114, 4.2, 170], 75),
    // The same in seed 2's home (x 101.5..124.5, z 176.5..195.5, its floor 3.44 m, red's flag at
    // 113, 184): `home` is seed 3's and stands in seed 2's trees.
    home_b: free([113, 5.14, 193.5], [113, 4.4, 160], 75),
    // Standing on the top tier of seed 3's terrace in the deeper clearing (its top 8.125 m at
    // x 145.75, z 175.6), looking down its tiers toward the plaza.
    tier: free([145.75, 9.83, 176.3], [145.75, 5, 158], 75),
    // Who holds each home (client/landfall/crest.ts, 2026-12-23), on seed 3: on red's way in from the
    // plaza at 20 m, at the flag, and the statue close; blue's home the same.
    crest_link: free([112, 4.95, 184], [113, 6, 203], 70),
    crest_flag: free([114, 4.96, 189], [117, 6, 203], 75),
    crest_statue: free([117, 5, 196], [119, 6.2, 203.6], 60),
    crest_link_blue: free([112, 4.95, 66], [113, 6, 47], 70),
    crest_flag_blue: free([114, 4.96, 61], [117, 6, 47], 75),
    // On seed 11, a home whose statue a trunk pierced (2026-12-23): red's and blue's from the flag, wide
    // enough for any place along the edge.
    crest_edge: free([113, 5, 186], [113, 6, 200], 85),
    crest_edge_blue: free([113, 5, 64], [113, 6, 50], 85),
    // A beach seed's camp (seed 1): the banner on its tent's mast and the statue past the headland.
    crest_sand: free([60, 2.95, 206], [54, 6, 266], 75),
    // Red's camp on a beach seed from behind its tarpaulins, over the hearth, toward its buggy
    // parked by the east crate (79, 222; the user, 2026-12-19) and the field beyond.
    buggy_red: free([64, 3.4, 231], [79, 1.4, 220], 70),
  },
  defaults: ['wide', 'along', 'camp_blue', 'clearing'],
};
