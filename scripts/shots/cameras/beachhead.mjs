// The landing's fixed cameras (docs/ASSAULT.md: Landfall in the mode 'assault', its own map; the
// sea at x < 24, the beach to the seawall at x 70, the hill to the crest at x 138, the bunkers at
// (104, 36) and (104, 84) on their floor at y 17.5, the command post at (143, 60) at y 28.2; since 2026-12-22 the hill is cliffs, the bunkers'
// floor at y 30, the command post at y 37.5: the cameras placed before that stay where they were,
// 'slit', 'gully', 'front', 'summit', 'trench' and 'back' in the rock or the ground; y up):
// never moved to flatter a result; add a camera under a new name instead. Eyes 1.6 m over the feet.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

/**
 * The bunkers' banners at a runner's eye: the south facade from its own height 15 m off, from the sand
 * before the seawall, the north one from there, from where the barges land; the whole hill with both;
 * and from the south gunner's place out through the slit, level and at the gun's lowest aim.
 */
const banners = round =>
  Object.fromEntries(
    Object.entries({
      banner15: free([85, 28, 32], [100.5, 27.5, 36], 60),
      bannersand: free([58, 4, 44], [100, 28, 37], 50),
      bannernorth: free([58, 4, 76], [100, 28, 83], 50),
      bannerfar: free([-24, 1.9, 52], [100, 20, 58], 60),
      bannerhill: free([20, 24, 60], [100, 24, 60], 70),
      bannerslit: free([101.6, 31.6, 36], [40, 28, 36], 80),
      bannerslitlow: free([101.6, 31.6, 36], [90, 21, 36], 80),
    }).map(([name, cam]) => [name + round, { ...cam, holder: round ? 0 : 1 }]),
  );

export default {
  kind: 'map',
  page: { map: 'landfall', mode: 'assault' },
  cams: {
    // The demo's map card in the landing (--target beachhead-card --size 720x405 --pixel, then 256
    // colours; demo/maps/landing.png): from offshore and low, a barge and its riders running in, the
    // beach, the two bunkers on the cliffs' lip and the command post on the skyline.
    card: { ...free([-84, 5, 20], [104, 14, 44], 27), landing: 348, riders: 0 },
    // From a barge's deck out at sea, the middle lane: the beach, the seawall and the hill ahead.
    sea: free([-20, 2.6, 60], [100, 12, 60], 70),
    // On the beach between the second and third rows, looking along the cover up the beach.
    beach: free([36, 2.3, 46], [50, 1.6, 58]),
    // At the bunker's gun, behind its slit, looking down at the beach the attackers cross.
    slit: free([101.6, 19.1, 36], [40, 2, 52], 80),
    // Climbing the south gully (z 20) on its floor, looking up it at the bunker's spur.
    gully: free([84, 5.7, 20], [110, 14, 24]),
    // On the plateau's edge by the trench, looking at the command post.
    summit: free([128, 26.6, 52], [143, 29.5, 60]),
    // The south casemate from the front and below, on the spur's flank: its slit, visor and wings.
    bunker: free([90, 7.5, 26], [103, 18.5, 36]),
    // The seawall's gap at z 60 from the beach: its pier heads and the gully behind.
    seawall: free([62, 4.2, 54], [74, 4, 60]),
    // The south casemate's front from the spur below it, at a runner's eye: slit, visor, apron, wings.
    front: free([94, 13.4, 36], [103, 18.6, 36]),
    // Crouched by a sandbag arc on the beach (row 2, z 70), a hedgehog beyond: the cover close.
    cover: free([38, 2.2, 64], [43, 1.2, 69]),
    // Over the trench under the crest, south of the middle, looking down its zigzag and the passage to the bunker.
    trench: free([128, 28, 30], [120, 19, 42]),
    // High over the sea, the whole landing: rows, seawall, gullies, bunkers, crest.
    over: free([-10, 50, 60], [100, 8, 60], 70),
    // From the plateau behind the command post, looking down the hill's back to the rear's wall.
    back: free([148, 30.5, 40], [185, 18, 70], 75),
    // From the beach's back, past the seawall's middle gap, up at the south bunker's headland.
    cliff: free([74, 5.4, 49], [97, 21, 38], 85),
    // Part-way up the middle climb, off the second ledge: the columns against the third wall, the lip above.
    climb: free([91.5, 20.5, 67], [99, 21.5, 56], 85),
    // The clifftop: the wire, the south bunker's back and its passage.
    top: free([117.5, 35.5, 53], [107, 30.5, 38], 80),
    // At the south gun behind its slit, on the floor at y 30: what it sees of the beach.
    slit2: free([101.6, 31.6, 36], [40, 2, 44], 80),
    // High over the sea, the whole cliffs in view (over's place is lower than them).
    over2: free([-6, 66, 60], [100, 18, 60], 70),
    // The middle bay from the sand before it: the climb from its foot to the lip.
    bay: free([74, 7, 66], [96, 17, 59], 85),
    // From the clifftop's lip over the middle climb, down it at the beach.
    down: free([104.6, 31, 66], [90, 12, 55], 85),
    // The 90 m beach (2026-12-22): a runner's eye at the new shore, and from the belt before the bank.
    beach2: free([-18, 1.7, 66], [100, 22, 56], 75),
    beach3: free([10, 2.5, 66], [60, 6, 48], 80),
    // Crouched (0.7 m) in the hollow of the clusters' concrete barrier at (43, 58), looking up at the two
    // bunkers over it (the user, 2026-12-22: "one is easily hit behind them, even crouched").
    crouched: free([42.35, 2.52, 57.97], [101, 31.4, 57], 85),
    // The same barrier from the sea's side at a standing runner's eye: its height against a man's.
    barrier: free([37.5, 3.3, 55.5], [43, 2.4, 58.3], 70),
    // The trenches behind the bunkers (the user, 2026-12-22), from high over them, north to the right
    // and the sea at the bottom: the front trench, the five rounds, the zigzags between.
    trenches: free([118, 112, 60], [133, 35, 60], 62),
    // A defender on the front trench's floor at z 42, south of the middle, looking north along its bay.
    trenchbay: free([125.3, 34.2, 41.6], [124.6, 33.7, 49], 85),
    // The mortar pit's round from its north entrance.
    round: free([135, 36.6, 27.6], [134.6, 35.4, 20], 85),
    // Each round zone's equipment from one of its entrances, at a standing man's eye (1.6 m over the
    // floor): the mortar pit from the west, the ammunition dump from the east, the radio post from the
    // north, the field gun from the south, the aid post from the south.
    roundmortar: free([131.4, 36.1, 21.2], [136, 35.2, 21.6], 80),
    roundammo: free([151, 37, 31.4], [146.4, 36.1, 32.4], 85),
    roundradio: free([131, 36.5, 86.4], [133.8, 35.8, 81], 80),
    roundgun: free([137, 36.1, 96.6], [135.9, 35.7, 101.6], 85),
    roundaid: free([149, 36.9, 87.2], [149.2, 36, 93], 85),
    // The five from above: the south two and the north three.
    roundsouth: free([137, 58, 27], [141, 35, 27.5], 50),
    roundnorth: free([136, 62, 93], [140.5, 35, 93], 55),
    // The trenches' mouths (the user, 2027-01-01: "some entrances have gaps where they meet the ground"): each
    // of the ten ramps (trenches.ts RAMPS, in order) from 3 m outside its top, at a standing eye, looking down it.
    ramp0: free([123.8, 34.4, 3], [125, 32.5, 11], 80),
    ramp1: free([128.2, 35.3, 117], [127, 33, 109], 80),
    ramp2: free([107, 30.7, 22.2], [115, 30.2, 21], 80),
    ramp3: free([113.2, 32.6, 72], [112, 29.7, 64], 80),
    ramp4: free([155, 36.4, 13.8], [147, 34.8, 15], 80),
    ramp5: free([159, 35.8, 29.8], [152, 35.8, 31], 80),
    ramp6: free([146.2, 38.9, 43], [145, 35.9, 36], 80),
    ramp7: free([147.8, 38.8, 78], [149, 35.8, 87], 80),
    ramp8: free([159, 35.9, 87.8], [152, 35.7, 89], 80),
    ramp9: free([155, 36.3, 107.8], [147, 34.5, 109], 80),
    // The wider, deeper trenches (the user, 2027-01-01): the ramps whose tops moved past the eyes above, from 3 m
    // outside them; the front trench's bay from the middle of its new floor, a fire step close, the mud at
    // one's feet, and a marine's eye on the upper tread, over the bank.
    ramp5b: free([161, 34.9, 30.6], [152, 35.2, 32], 80),
    ramp6b: free([147.6, 38.9, 43.6], [146, 35.9, 35], 80),
    ramp7b: free([148.8, 38.9, 77], [150, 35.8, 86], 80),
    ramp8b: free([163, 34.1, 86.8], [154, 35.3, 88], 80),
    // The gun's, the radio's and the aid post's rounds from the middles of their entrances, moved with the trenches.
    roundgun2: free([134, 35.55, 96.2], [135.9, 35.2, 101.6], 85),
    roundradio2: free([130.4, 36.1, 86.3], [133.8, 35.3, 81], 80),
    roundaid2: free([150, 36.4, 87.4], [149.2, 35.5, 93], 85),
    bay2: free([124, 33.9, 41.4], [124, 33.1, 49], 85),
    mud: free([124, 33.9, 45.5], [123.4, 31.8, 48.5], 75),
    // The walls' panels close by (the user, 2027-01-02: "no plain texture on the trenches' panels"): cloth and sheets, 1.5 m off.
    clothnear: free([124.2, 33.7, 43], [121.6, 33.2, 44.6], 80),
    sheetnear: free([124.2, 33.7, 47.6], [126.4, 33.2, 49.2], 80),
    // The gabions outside the trenches, in the same cloth: round the north nest's gun and the command post.
    nestcells: free([107.6, 32.6, 73.4], [103.6, 30.4, 70], 70),
    ringcells: free([135, 39.4, 54], [143, 37.6, 60], 70),
    parados: free([121.5, 35.05, 45.7], [110, 31, 47], 80),
    // The hill's ground (the user, 2027-01-02: "hill, grass and mud"): a standing eye on the grass before the command post,
    // where it gives way to sand and to the trenches' earth; and its edge at one's feet.
    turfedge: free([138, 39.03, 51], [128, 35.6, 54], 80),
    turfnear: free([133.5, 38.5, 52], [131, 36.6, 53.2], 75),
    // The bunkers' passages: from the back door toward the front trench, and back from there.
    passsouth: free([111, 31.7, 36], [121, 31.5, 36], 85),
    passnorth: free([111, 31.7, 84], [119, 31, 84], 85),
    doorsouth: free([119.5, 33, 36], [110, 31, 36], 80),
    // The barbed wire as an attacker meets it on the clifftop: the south bunker's flank, the middle lane.
    wireflank: free([112, 32.9, 50], [110, 31, 45], 80),
    wirelane: free([106.5, 31.8, 58], [111, 30.6, 64], 80),
    // The middle climb's first ledges from a climber's eye, and the fallen boulders at the south headland.
    ledges: free([84, 7.5, 62], [93, 10, 57], 80),
    // The south casemate close by (the user, 2027-01-01: "improve the rendering of the bunkers"): its slit from before it,
    // the same from the south horn's side, its flank and back from the clifftop, its back door from the
    // passage, and inside it from the door, the gun's side wall and the slit.
    bunkfront: free([96.4, 31.3, 36], [102, 31.2, 36], 85),
    bunkslant: free([97.6, 32.4, 39.4], [101.4, 31, 34.5], 80),
    bunkflank: free([108, 35, 27], [103.5, 31.5, 34], 75),
    bunkdoor: free([113.4, 31.7, 37], [109.6, 31.2, 35.6], 80),
    bunkin: free([107.4, 31.7, 38.6], [101, 30.9, 33.6], 85),
    // The frigate far out at sea (the user, 2026-12-31): from the sand at a runner's eye, from the south
    // and the north bunkers' guns, from a barge's deck in the middle lane, and close by a long lens from
    // the sand and from the south bunker.
    shipsand: free([-4, 2.2, 58], [-350, 12, -70], 70),
    shipslit: free([101.6, 31.6, 36], [-350, 8, -90], 70),
    shipslitnorth: free([101.6, 31.6, 84], [-350, 8, -90], 70),
    shipdeck: free([-90, 2.6, 60], [-350, 12, -90], 70),
    shipzoom: free([-4, 2.2, 58], [-350, 16, -125], 14),
    shipzoomslit: free([101.6, 31.6, 36], [-350, 14, -125], 12),
    // The defenders' banners on the bunkers (the user, 2026-12-23), each view in round one (blue holds)
    // and, under its name and '2', in round two (red does).
    ...banners(''),
    // The storm (the user, 2026-12-31): low over the sea for the drops' rings, from a standing eye at the
    // water's edge, from a swimmer's eye at the water's level, from inside a bunker through its slit, and the wet
    // sand at one's feet.
    rings: free([-30, 1.5, 60], [-36, 0, 62], 75),
    surf: free([-14, 1.7, 60], [-60, 1, 72], 80),
    swim: free([-40, 0.3, 60], [-20, 0.6, 60], 80),
    shelter: free([105.5, 31.7, 36], [90, 30, 38], 85),
    wetsand: free([10, 1.6, 60], [16, -0.6, 63], 75),
    // From a barge still out at sea, the sunbeam on the bunkers; under it on the crest; and from the south bunker's
    // slit, level, over the beach and to the north one.
    hope: free([-70, 1.9, 60], [110, 40, 60], 70),
    crest: free([112, 32.6, 60], [143, 38, 60], 80),
    slitnorth: free([105.5, 31.7, 36], [92, 29, 62], 85),
    // A strike ahead of a player who looks at the hill (slot 12: 870 m off at 134.07 s): from the sand, from the
    // sea with the barges running in, and a motion's start for the whole of that one.
    ahead: { ...free([-8, 2.2, 60], [100, 24, 60], 75), clock: 134.09 },
    aheadsea: { ...free([-86, 2.8, 51], [100, 34, 60], 70), landing: 200, clock: 134.09 },
    aheadrun: { ...free([-86, 2.8, 51], [100, 34, 60], 70), landing: 120, sail: true, clock: 133 },
    // Out to sea from the beach as a near strike lights it, at its first stroke (weather/strikes.ts, slot 20:
    // 520 m off at 223.52 s), just before it, and a motion's start for the whole of it.
    strike: { ...free([0, 3, 60], [-60, 14, 64], 85), clock: 223.54 },
    prestrike: { ...free([0, 3, 60], [-60, 14, 64], 85), clock: 223.4 },
    strikerun: { ...free([-6, 2.4, 60], [-60, 10, 65], 85), clock: 222.4 },
    ...banners(2),
  },
};
